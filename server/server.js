/**
 * server.js — KisanSetu OTP Authentication Backend
 * ─────────────────────────────────────────────────
 * TextBee (textbee.dev) is used as the SMS gateway through your Android phone.
 *
 * Endpoints:
 *   GET  /api/health           — health check
 *   POST /api/auth/send-otp    — generate & send 6-digit OTP via TextBee
 *   POST /api/auth/verify-otp  — verify OTP, return JWT
 */

'use strict'

require('dotenv').config()
const http       = require('http')
const express    = require('express')
const cors       = require('cors')
const crypto     = require('crypto')
const jwt        = require('jsonwebtoken')
const rateLimit  = require('express-rate-limit')

const app  = express()
const PORT = process.env.PORT || 5000

// ── Env validation ──────────────────────────────────────────────────────────
const REQUIRED = ['TEXTBEE_API_KEY', 'TEXTBEE_DEVICE_ID', 'JWT_SECRET']
for (const key of REQUIRED) {
  if (!process.env[key]) {
    console.error(`[ERROR] Missing env variable: ${key}. Copy .env.example → .env and fill values.`)
    process.exit(1)
  }
}

const TEXTBEE_API_KEY    = process.env.TEXTBEE_API_KEY
const TEXTBEE_DEVICE_ID  = process.env.TEXTBEE_DEVICE_ID
const JWT_SECRET         = process.env.JWT_SECRET
const ALLOW_OTP_FALLBACK = process.env.ALLOW_OTP_FALLBACK === 'true'
const CLIENT_ORIGIN    = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(' ')
  .map(s => s.trim())
  .concat(['http://localhost:5174', 'http://localhost:5175']) // always allow dev ports

// ── CORS ────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: (origin, cb) => {
    // Allow no-origin (curl, Postman) or whitelisted origins
    if (!origin || CLIENT_ORIGIN.includes(origin)) return cb(null, true)
    cb(new Error(`CORS: origin ${origin} not allowed`))
  },
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

app.use(express.json({ limit: '15mb' }))

// ── Rate limiting ───────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 50,                   // 50 requests per window per IP (increased for demo)
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a few minutes before trying again.' },
})
app.use('/api/auth', limiter)

// ── OTP Store (in-memory, keyed by mobile) ──────────────────────────────────
// { mobile → { hash, expiresAt, attempts } }
const OTP_STORE = new Map()

const OTP_TTL_MS    = 5 * 60 * 1000  // 5 minutes
const MAX_ATTEMPTS  = 5
const OTP_DIGITS    = 6

function hashOtp(otp, mobile) {
  // HMAC-SHA256 so a dictionary attack needs the mobile too
  return crypto.createHmac('sha256', mobile).update(otp).digest('hex')
}

function generateOtp() {
  // crypto.randomInt(min, max) — max is exclusive
  const n = crypto.randomInt(100000, 1000000)
  return String(n)
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function isValidIndianMobile(mobile) {
  return /^[6-9]\d{9}$/.test(mobile)
}

async function sendSmsViaTextBee(mobile, message) {
  // TextBee v1 endpoint: POST /api/v1/gateway/send-sms
  // deviceId goes in the JSON body (not in the URL path)
  const url = 'https://api.textbee.dev/api/v1/gateway/send-sms'
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': TEXTBEE_API_KEY,
    },
    body: JSON.stringify({
      deviceId: TEXTBEE_DEVICE_ID,
      recipients: [`+91${mobile}`],
      message,
    }),
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) {
    const body = await res.text()
    throw new Error(`TextBee HTTP ${res.status}: ${body}`)
  }
  return res.json()
}

// ── Routes ───────────────────────────────────────────────────────────────────

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'KisanSetu Auth', ts: new Date().toISOString() })
})

// POST /api/auth/send-otp
app.post('/api/auth/send-otp', async (req, res) => {
  const { mobile, role = 'farmer' } = req.body

  if (!mobile || !isValidIndianMobile(String(mobile).trim())) {
    return res.status(400).json({ error: 'Invalid Indian mobile number. Must be 10 digits starting with 6-9.' })
  }

  const mob = String(mobile).trim()

  // Throttle: if an un-expired OTP already exists, don't blast SMS again immediately
  const existing = OTP_STORE.get(mob)
  if (existing && Date.now() < existing.expiresAt - (OTP_TTL_MS - 30_000)) {
    // Less than 30s has passed since last send
    return res.status(429).json({ error: 'OTP already sent. Please wait 30 seconds before requesting again.' })
  }

  const otp = generateOtp()
  const hash = hashOtp(otp, mob)

  OTP_STORE.set(mob, {
    hash,
    expiresAt: Date.now() + OTP_TTL_MS,
    attempts: 0,
    role,
  })

  // Auto-cleanup after TTL
  setTimeout(() => OTP_STORE.delete(mob), OTP_TTL_MS + 1000)

  const message = `KisanSetu: Your OTP is ${otp}. Valid for 5 minutes. Do not share it with anyone.`

  try {
    await sendSmsViaTextBee(mob, message)
    console.log(`[OTP] Sent to +91${mob} via TextBee`) // only log the mobile, never the OTP
    return res.json({ success: true, message: `OTP sent to +91${mob.slice(0,2)}XXXXXXXX${mob.slice(-2)}` })
  } catch (err) {
    console.error('[TextBee Error]', err.message)
    if (ALLOW_OTP_FALLBACK) {
      console.warn(`[OTP Fallback] Returning local SMS preview for +91${mob}`)
      return res.json({
        success: true,
        fallback: true,
        fallbackOtp: otp,
        message: `OTP ready for +91${mob.slice(0,2)}XXXXXXXX${mob.slice(-2)} (local SMS preview)`,
      })
    }
    // Remove stored OTP if SMS failed so user can retry
    OTP_STORE.delete(mob)
    const msg = err.message.includes('401') || err.message.includes('AUTH_INVALID')
      ? 'TextBee API key is invalid (401 AUTH_INVALID). Generate a new key in TextBee → Manage API keys and update server/.env.'
      : err.message.includes('404') || err.message.includes('device')
        ? 'TextBee device not found. Check TEXTBEE_DEVICE_ID in server/.env.'
        : 'SMS sending failed. Check your TextBee device is online and app is running.'
    return res.status(502).json({ error: msg })
  }
})

// POST /api/auth/verify-otp
app.post('/api/auth/verify-otp', (req, res) => {
  const { mobile, otp, role = 'farmer' } = req.body

  if (!mobile || !otp) {
    return res.status(400).json({ error: 'Mobile and OTP are required.' })
  }

  const mob     = String(mobile).trim()
  const otpStr  = String(otp).trim()
  const record  = OTP_STORE.get(mob)

  if (!record) {
    return res.status(400).json({ error: 'No OTP found for this number. Please request a new one.' })
  }

  if (Date.now() > record.expiresAt) {
    OTP_STORE.delete(mob)
    return res.status(400).json({ error: 'OTP has expired. Please request a new one.' })
  }

  record.attempts += 1

  if (record.attempts > MAX_ATTEMPTS) {
    OTP_STORE.delete(mob)
    return res.status(429).json({ error: 'Too many wrong attempts. Please request a new OTP.' })
  }

  const inputHash = hashOtp(otpStr, mob)

  if (inputHash !== record.hash) {
    const remaining = MAX_ATTEMPTS - record.attempts
    return res.status(400).json({
      error: `Incorrect OTP. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
    })
  }

  // ✅ OTP correct — consume it immediately (prevent replay)
  OTP_STORE.delete(mob)

  const token = jwt.sign(
    { mobile: mob, role: record.role || role },
    JWT_SECRET,
    { expiresIn: '7d', issuer: 'kisansetu' }
  )

  console.log(`[Auth] Verified +91${mob} as ${record.role || role}`)
  return res.json({ success: true, token, role: record.role || role, mobile: mob })
})

// ── Voice Trade AI route ─────────────────────────────────────────────────────
const voiceRoute = require('./voiceRoute')
app.use('/api/voice', voiceRoute)

// ── Anti-Fake Geo-Verified Quality Grader route ─────────────────────────────
const qualityRoute = require('./qualityRoute')
app.use('/api/quality', qualityRoute)

// ── Real Stock-Market-Style Live Bidding Exchange ───────────────────────────
const { router: biddingRoute, attachBiddingWss } = require('./biddingRoute')
app.use('/api/bidding', biddingRoute)

// ── Exclusive Buyer Prepaid Wallet ──────────────────────────────────────────
const walletRoute = require('./walletRoute')
app.use('/api/wallet', walletRoute)

// ── Live Weather, Storage & Pre-Alert Notifications ─────────────────────────
const alertsRoute = require('./alertsRoute')
app.use('/api/alerts', alertsRoute)

// ── Global error handler ────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('[Server Error]', err.message)
  res.status(500).json({ error: 'Internal server error.' })
})

// ── Start HTTP + WebSocket Server ───────────────────────────────────────────
const server = http.createServer(app)
attachBiddingWss(server)

server.listen(PORT, () => {
  console.log(`\n🌾 KisanSetu Auth Server running at http://localhost:${PORT}`)
  console.log(`   Health: http://localhost:${PORT}/api/health`)
  console.log(`   TextBee device: ${TEXTBEE_DEVICE_ID.slice(0,8)}…`)
  console.log(`   Voice AI: http://localhost:${PORT}/api/voice/command`)
  console.log(`   Quality AI: http://localhost:${PORT}/api/quality/session`)
  console.log(`   Live Bidding WS: ws://localhost:${PORT}/ws/bidding`)
  console.log(`   CORS origins: ${CLIENT_ORIGIN.join(', ')}\n`)
})
