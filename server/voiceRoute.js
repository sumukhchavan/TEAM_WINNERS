'use strict'
/**
 * voiceRoute.js — POST /api/voice/command
 * ----------------------------------------
 * Receives { text, language, context } + farmer JWT.
 * Calls Gemini with function calling, runs the chosen tool,
 * returns { reply, action?, actionData?, needsConfirm?, navigateTo? }
 */

const express   = require('express')
const jwt       = require('jsonwebtoken')
const rateLimit = require('express-rate-limit')

const {
  TOOL_DEFINITIONS,
  SYSTEM_PROMPT,
  WRITE_TOOLS,
  READ_TOOLS,
  executeReadTool,
  buildWriteAction,
  buildNavigateAction,
} = require('./voiceTools')

const router = express.Router()

// ── Rate limit: 20 requests per 10 minutes per IP ───────────────────────────
const voiceLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many voice requests. Please wait a few minutes.' },
})
router.use(voiceLimiter)

// ── JWT middleware ───────────────────────────────────────────────────────────
function requireJwt(req, res, next) {
  const header = req.headers.authorization || ''
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Authentication required.' })
  try {
    req.farmerPayload = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Session expired. Please log in again.' })
  }
}

// ── Gemini client (lazy-loaded so missing key doesn't crash server) ──────────
let genAIClient = null

function getGenAI() {
  if (genAIClient) return genAIClient
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY not set in server/.env. Get a free key at https://aistudio.google.com/app/apikey')
  const { GoogleGenerativeAI } = require('@google/generative-ai')
  genAIClient = new GoogleGenerativeAI(apiKey)
  return genAIClient
}

async function sendWithFallback(userMessage) {
  const genAI = getGenAI()
  const primary = process.env.GEMINI_MODEL || 'gemini-3.5-flash'
  const modelsToTry = Array.from(new Set([primary, 'gemini-3.5-flash', 'gemini-3.1-flash-lite']))

  let lastErr = null
  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        tools: [{ functionDeclarations: TOOL_DEFINITIONS }],
        systemInstruction: SYSTEM_PROMPT,
      })
      return await model.startChat().sendMessage(userMessage)
    } catch (err) {
      lastErr = err
      const msg = err.message || ''
      if (msg.includes('503') || msg.includes('404') || msg.includes('high demand') || msg.includes('fetch failed')) {
        console.warn(`[VoiceAI] Model ${modelName} failed (${msg.slice(0, 80)}), trying fallback...`)
        continue
      }
      throw err
    }
  }
  throw lastErr
}

async function localizeReply(replyText, language) {
  if (!language || language.startsWith('en')) return replyText
  try {
    const genAI = getGenAI()
    const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-3.5-flash' })
    const res = await model.generateContent(
      `Translate this short farmer assistant message naturally into language code "${language}" (keep numbers, ₹ symbols, and crop names clear and spoken-friendly, 1-2 short sentences, output ONLY the translated text):\n${replyText}`
    )
    const out = res.response.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
    return out || replyText
  } catch {
    return replyText
  }
}

// ── POST /command ────────────────────────────────────────────────────────────
router.post('/command', requireJwt, async (req, res) => {
  const farmerId = req.farmerPayload.mobile  // identity from JWT, never from body

  const { text, language = 'en-IN', context = {} } = req.body

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    return res.status(400).json({ error: 'Please say or type a command.' })
  }
  if (text.trim().length > 500) {
    return res.status(400).json({ error: 'Command too long. Please keep it under 500 characters.' })
  }

  // Sanitize context — only plain object, not too large
  const safeContext = (context && typeof context === 'object' && !Array.isArray(context))
    ? context : {}

  try {
    const userMessage = `[language:${language}] ${text.trim()}`
    const result      = await sendWithFallback(userMessage)

    const candidate = result.response.candidates?.[0]
    if (!candidate) {
      return res.json({ reply: 'Sorry, I could not understand that. Please try again.' })
    }

    const parts = candidate.content?.parts || []

    // ── Check for function call ─────────────────────────────────────────────
    const funcPart = parts.find(p => p.functionCall)
    if (funcPart) {
      const { name: toolName, args } = funcPart.functionCall

      // Navigate action
      if (toolName === 'navigate') {
        try {
          const navAction = buildNavigateAction(args)
          navAction.reply = await localizeReply(navAction.reply, language)
          return res.json(navAction)
        } catch (err) {
          return res.json({ reply: await localizeReply(err.message, language) })
        }
      }

      // Read-only action
      if (READ_TOOLS.has(toolName)) {
        try {
          const rawReply = executeReadTool(toolName, args, safeContext, farmerId)
          const reply = await localizeReply(rawReply, language)
          return res.json({ reply })
        } catch (err) {
          console.error('[VoiceAI] Read tool error:', err.message)
          return res.json({ reply: await localizeReply(`Sorry, I could not get that data: ${err.message}`, language) })
        }
      }

      // Write action (requires confirmation)
      if (WRITE_TOOLS.has(toolName)) {
        try {
          const writeResult = buildWriteAction(toolName, args, safeContext, farmerId)
          writeResult.reply = await localizeReply(writeResult.reply, language)
          return res.json(writeResult)
        } catch (err) {
          return res.json({ reply: await localizeReply(err.message, language) })
        }
      }

      return res.json({ reply: `I understood you want to use ${toolName}, but that action is not available yet.` })
    }

    // ── Plain text response (no function call) ──────────────────────────────
    const textPart = parts.find(p => p.text)
    const replyText = textPart?.text || 'I could not process your request. Please try again.'
    return res.json({ reply: replyText })

  } catch (err) {
    console.error('[VoiceAI] Error:', err.message)

    // Friendly error messages
    if (err.message?.includes('GEMINI_API_KEY')) {
      return res.status(503).json({ error: 'Voice AI is not configured. Ask the admin to add the GEMINI_API_KEY.' })
    }
    if (err.message?.includes('quota') || err.message?.includes('429')) {
      return res.status(429).json({ error: 'AI quota exceeded. Please wait a minute and try again.' })
    }
    if (err.message?.includes('API_KEY_INVALID') || err.message?.includes('400')) {
      return res.status(503).json({ error: 'Invalid Gemini API key. Please check GEMINI_API_KEY in server/.env.' })
    }

    return res.status(500).json({ error: 'Voice AI is temporarily unavailable. Please try again.' })
  }
})

module.exports = router
