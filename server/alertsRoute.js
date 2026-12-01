'use strict'
/**
 * alertsRoute.js — Live Weather, Storage & Pre-Alert Notification Delivery
 * -------------------------------------------------------------------------
 * - Stores per-farmer notification preferences (in-app, push, WhatsApp opt-in, language).
 * - Dispatches WhatsApp Business Cloud API template messages when configured.
 * - NEVER claims an alert was delivered unless Meta Graph API confirms 200 OK + message ID.
 * - Persists full alert history & delivery status in server/data/alertsStore.json.
 */

const express = require('express')
const crypto  = require('crypto')
const fs      = require('fs')
const path    = require('path')
const jwt     = require('jsonwebtoken')

const router = express.Router()

const DATA_DIR   = path.join(__dirname, 'data')
const STORE_PATH = path.join(DATA_DIR, 'alertsStore.json')

function readStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  if (!fs.existsSync(STORE_PATH)) {
    const initial = { prefs: {}, history: [] }
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2))
    return initial
  }
  return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'))
}

function writeStore(store) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  const tmp = STORE_PATH + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2))
  fs.renameSync(tmp, STORE_PATH)
}

function requireJwt(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Authentication required.' })
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session.' })
  }
}

function getPrefs(store, userId) {
  return store.prefs[userId] || {
    userId,
    inApp: true,
    push: false,
    whatsappOptIn: false,
    whatsappNumber: userId,
    language: 'en',
    updatedAt: Date.now(),
  }
}

// ── GET /api/alerts/preferences ─────────────────────────────────────────────
router.get('/preferences', requireJwt, (req, res) => {
  const store = readStore()
  const prefs = getPrefs(store, req.user.mobile)
  const history = store.history.filter(h => h.userId === req.user.mobile).slice(0, 30)
  return res.json({
    prefs,
    history,
    whatsappConfigured: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID),
  })
})

// ── POST /api/alerts/preferences ────────────────────────────────────────────
router.post('/preferences', requireJwt, (req, res) => {
  const { inApp, push, whatsappOptIn, whatsappNumber, language } = req.body || {}
  const store = readStore()
  const cur = getPrefs(store, req.user.mobile)
  store.prefs[req.user.mobile] = {
    ...cur,
    inApp: inApp !== undefined ? Boolean(inApp) : cur.inApp,
    push: push !== undefined ? Boolean(push) : cur.push,
    whatsappOptIn: whatsappOptIn !== undefined ? Boolean(whatsappOptIn) : cur.whatsappOptIn,
    whatsappNumber: whatsappNumber ? String(whatsappNumber).replace(/\D/g, '').slice(-10) : cur.whatsappNumber,
    language: language || cur.language,
    updatedAt: Date.now(),
  }
  writeStore(store)
  return res.json({ prefs: store.prefs[req.user.mobile] })
})

// ── POST /api/alerts/dispatch ───────────────────────────────────────────────
// Sends alert via requested channels and records HONEST provider delivery status.
router.post('/dispatch', requireJwt, async (req, res) => {
  const { category = 'weather', cropId = 'tomato', title, message, channel = 'whatsapp', language = 'en' } = req.body || {}
  if (!message) return res.status(400).json({ error: 'Alert message is required.' })

  const store = readStore()
  const prefs = getPrefs(store, req.user.mobile)

  let deliveryStatus = 'recorded'
  let providerDetail = 'In-app notification recorded'
  let providerMessageId = null

  if (channel === 'whatsapp') {
    if (!prefs.whatsappOptIn) {
      deliveryStatus = 'skipped_opt_out'
      providerDetail = 'User has not opted in to WhatsApp alerts.'
    } else if (!process.env.WHATSAPP_TOKEN || !process.env.WHATSAPP_PHONE_ID) {
      deliveryStatus = 'not_configured'
      providerDetail = 'WhatsApp Business Cloud API credentials (WHATSAPP_TOKEN / WHATSAPP_PHONE_ID) not set in server/.env.'
    } else {
      const toPhone = `91${prefs.whatsappNumber || req.user.mobile}`
      const templateName = process.env.WHATSAPP_TEMPLATE_NAME || 'kisansetu_agro_alert'
      const langCode = language === 'hi' ? 'hi' : language === 'kn' ? 'kn' : 'en_US'
      try {
        const waRes = await fetch(`https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_ID}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: toPhone,
            type: 'template',
            template: {
              name: templateName,
              language: { code: langCode },
              components: [
                {
                  type: 'body',
                  parameters: [{ type: 'text', text: String(message).slice(0, 1000) }],
                },
              ],
            },
          }),
        })
        const waJson = await waRes.json()
        if (waRes.ok && waJson.messages?.[0]?.id) {
          deliveryStatus = 'delivered_to_provider'
          providerMessageId = waJson.messages[0].id
          providerDetail = `Accepted by Meta WhatsApp Cloud API (ID: ${providerMessageId})`
        } else {
          deliveryStatus = 'failed'
          providerDetail = waJson.error?.message || `WhatsApp API HTTP ${waRes.status}`
        }
      } catch (err) {
        deliveryStatus = 'failed'
        providerDetail = `Network error calling WhatsApp Cloud API: ${err.message}`
      }
    }
  } else if (channel === 'push') {
    deliveryStatus = 'browser_push_triggered'
    providerDetail = 'Browser/device Web Push triggered locally'
  }

  const entry = {
    id: `alt-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    userId: req.user.mobile,
    category,
    cropId,
    title: title || 'KisanSetu Advisory',
    message,
    channel,
    language,
    deliveryStatus,
    providerMessageId,
    providerDetail,
    createdAt: Date.now(),
  }

  store.history.unshift(entry)
  if (store.history.length > 300) store.history = store.history.slice(0, 300)
  writeStore(store)

  return res.json({ entry })
})

module.exports = router
