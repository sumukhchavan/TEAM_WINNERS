'use strict'
/**
 * walletRoute.js — Exclusive Buyer Prepaid Wallet (Optional until purchase)
 * -------------------------------------------------------------------------
 * - Exclusive to authenticated Buyers (Farmers always use KisanSetu for free).
 * - Persistent JSON ledger with atomic mutex (server/data/walletStore.json).
 * - HMAC-SHA256 webhook/gateway verification + idempotency keys.
 * - Clearly distinguishes SANDBOX payments from live payments.
 * - Supports Top-up, Bid/Order Payment, Digital Receipts, Refunds, and Low-Balance Alerts.
 */

const express = require('express')
const crypto  = require('crypto')
const fs      = require('fs')
const path    = require('path')
const jwt     = require('jsonwebtoken')

const router = express.Router()

const DATA_DIR   = path.join(__dirname, 'data')
const STORE_PATH = path.join(DATA_DIR, 'walletStore.json')
const LOW_BALANCE_THRESHOLD = 1000

function getWebhookSecret() {
  return process.env.PAYMENT_WEBHOOK_SECRET || 'ks_sandbox_fallback_secret'
}

// ── Atomic Wallet Mutex ─────────────────────────────────────────────────────
let walletChain = Promise.resolve()
function withWalletTx(fn) {
  const next = walletChain.then(async () => {
    const store = readStore()
    const out = await fn(store)
    writeStore(store)
    return out
  })
  walletChain = next.catch(() => {})
  return next
}

function readStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  if (!fs.existsSync(STORE_PATH)) {
    const initial = { wallets: {}, pendingOrders: {}, idempotency: {} }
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

function getOrCreateWallet(store, buyerId) {
  if (!store.wallets[buyerId]) {
    store.wallets[buyerId] = {
      buyerId,
      balance: 0,
      ledger: [],
      receipts: [],
      notifications: [],
      createdAt: Date.now(),
    }
  }
  return store.wallets[buyerId]
}

function signPayload(payloadStr) {
  return crypto.createHmac('sha256', getWebhookSecret()).update(payloadStr).digest('hex')
}

function verifySignature(payloadStr, sigHex) {
  const expected = signPayload(payloadStr)
  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(String(sigHex || ''), 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

// ── Auth Middleware (Buyer only) ────────────────────────────────────────────
function requireBuyer(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Authentication required.' })
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    if (payload.role !== 'buyer') {
      return res.status(403).json({ error: 'Prepaid wallet is exclusive to Buyers. Farmers use KisanSetu free.' })
    }
    req.buyerId = payload.mobile
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session.' })
  }
}

// ── GET /api/wallet ─────────────────────────────────────────────────────────
router.get('/', requireBuyer, (req, res) => {
  const store = readStore()
  const w = getOrCreateWallet(store, req.buyerId)
  return res.json({
    buyerId: w.buyerId,
    balance: w.balance,
    lowBalanceThreshold: LOW_BALANCE_THRESHOLD,
    isLowBalance: w.balance < LOW_BALANCE_THRESHOLD,
    ledger: [...w.ledger].sort((a, b) => b.createdAt - a.createdAt),
    receipts: [...w.receipts].sort((a, b) => b.issuedAt - a.issuedAt),
    notifications: [...w.notifications].sort((a, b) => b.createdAt - a.createdAt).slice(0, 15),
    paymentMode: (process.env.PAYMENT_MODE || 'sandbox').toUpperCase(),
  })
})

// ── POST /api/wallet/topup/initiate ─────────────────────────────────────────
router.post('/topup/initiate', requireBuyer, async (req, res) => {
  const { amount, method = 'UPI (Sandbox)', idempotencyKey } = req.body || {}
  const amt = Number(amount)
  if (!Number.isFinite(amt) || amt < 100 || amt > 500000) {
    return res.status(400).json({ error: 'Top-up amount must be between ₹100 and ₹5,00,000.' })
  }
  const idem = String(idempotencyKey || `idem-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`)

  const result = await withWalletTx((store) => {
    if (store.idempotency[idem]) return store.idempotency[idem]

    const orderId = `ord_sbx_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
    const paymentId = `pay_sbx_${crypto.randomBytes(5).toString('hex')}`
    const canonical = `${orderId}|${paymentId}|${req.buyerId}|${amt}`
    const signature = signPayload(canonical)

    const order = {
      orderId,
      paymentId,
      buyerId: req.buyerId,
      amount: amt,
      method: String(method).slice(0, 50),
      mode: (process.env.PAYMENT_MODE || 'sandbox').toUpperCase(),
      idempotencyKey: idem,
      signature,
      status: 'pending',
      createdAt: Date.now(),
    }
    store.pendingOrders[orderId] = order
    store.idempotency[idem] = order
    return order
  })

  return res.status(201).json(result)
})

// ── POST /api/wallet/webhook (Gateway confirmation & HMAC verification) ─────
router.post('/webhook', async (req, res) => {
  const { orderId, paymentId, buyerId, amount, signature } = req.body || {}
  const sig = req.headers['x-webhook-signature'] || signature
  const canonical = `${orderId}|${paymentId}|${buyerId}|${Number(amount)}`

  if (!verifySignature(canonical, sig)) {
    return res.status(401).json({ error: 'Invalid payment gateway signature. Transaction rejected.' })
  }

  try {
    const out = await withWalletTx((store) => {
      const order = store.pendingOrders[orderId]
      if (!order) throw new Error('Unknown payment order.')
      if (order.status === 'settled') {
        // Idempotent replay — return existing receipt without double-crediting
        const w = getOrCreateWallet(store, order.buyerId)
        return { duplicate: true, balance: w.balance, receipt: w.receipts.find(r => r.orderId === orderId) }
      }
      if (order.amount !== Number(amount) || order.buyerId !== buyerId) {
        throw new Error('Payment amount or buyer mismatch.')
      }

      order.status = 'settled'
      order.settledAt = Date.now()

      const w = getOrCreateWallet(store, order.buyerId)
      w.balance += order.amount

      const txId = `wtx_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
      const receiptId = `rcpt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`

      const entry = {
        id: txId,
        type: 'credit',
        amount: order.amount,
        balanceAfter: w.balance,
        method: order.method,
        note: `Wallet Top-Up (${order.mode})`,
        mode: order.mode,
        orderId,
        paymentId,
        receiptId,
        status: 'success',
        refunded: false,
        createdAt: Date.now(),
      }
      w.ledger.push(entry)

      const receipt = {
        receiptId,
        txId,
        orderId,
        paymentId,
        buyerId: w.buyerId,
        type: 'TOP_UP',
        mode: order.mode,
        amount: order.amount,
        method: order.method,
        issuedAt: Date.now(),
      }
      w.receipts.push(receipt)

      w.notifications.push({
        id: `wn_${Date.now()}`,
        tone: 'success',
        message: `✅ ₹${order.amount.toLocaleString('en-IN')} added via ${order.mode}. Receipt ${receiptId}`,
        createdAt: Date.now(),
      })

      return { duplicate: false, balance: w.balance, entry, receipt }
    })

    return res.json(out)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

// ── POST /api/wallet/pay (Pay for accepted bid / crop purchase) ─────────────
router.post('/pay', requireBuyer, async (req, res) => {
  const { referenceId, amount, description = 'Crop Purchase Payment', idempotencyKey } = req.body || {}
  const amt = Number(amount)
  if (!Number.isFinite(amt) || amt <= 0) {
    return res.status(400).json({ error: 'Positive payment amount required.' })
  }
  const idem = String(idempotencyKey || `pay_${referenceId || Date.now()}_${req.buyerId}`)

  try {
    const out = await withWalletTx((store) => {
      if (store.idempotency[idem]) {
        return { duplicate: true, ...store.idempotency[idem] }
      }

      const w = getOrCreateWallet(store, req.buyerId)
      if (w.balance < amt) {
        throw new Error(`Insufficient wallet balance (₹${w.balance.toLocaleString('en-IN')} available, ₹${amt.toLocaleString('en-IN')} required). Please add funds first.`)
      }

      w.balance -= amt
      const txId = `wtx_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
      const receiptId = `rcpt_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`

      const entry = {
        id: txId,
        type: 'debit',
        amount: amt,
        balanceAfter: w.balance,
        method: 'KisanSetu Prepaid Wallet',
        note: String(description).slice(0, 120),
        referenceId: referenceId || txId,
        receiptId,
        mode: (process.env.PAYMENT_MODE || 'sandbox').toUpperCase(),
        status: 'success',
        refunded: false,
        createdAt: Date.now(),
      }
      w.ledger.push(entry)

      const receipt = {
        receiptId,
        txId,
        referenceId: entry.referenceId,
        buyerId: w.buyerId,
        type: 'PURCHASE_PAYMENT',
        mode: entry.mode,
        amount: amt,
        description: entry.note,
        issuedAt: Date.now(),
      }
      w.receipts.push(receipt)

      w.notifications.push({
        id: `wn_${Date.now()}_p`,
        tone: 'success',
        message: `✅ Paid ₹${amt.toLocaleString('en-IN')} for ${entry.note}. Receipt ${receiptId}`,
        createdAt: Date.now(),
      })

      if (w.balance < LOW_BALANCE_THRESHOLD) {
        w.notifications.push({
          id: `wn_${Date.now()}_low`,
          tone: 'warning',
          message: `⚠️ Low wallet balance: ₹${w.balance.toLocaleString('en-IN')} remaining (below ₹${LOW_BALANCE_THRESHOLD}).`,
          createdAt: Date.now(),
        })
      }

      const payload = { balance: w.balance, entry, receipt, isLowBalance: w.balance < LOW_BALANCE_THRESHOLD }
      store.idempotency[idem] = payload
      return { duplicate: false, ...payload }
    })

    return res.json(out)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

// ── POST /api/wallet/refund (Refund eligible cancelled transaction) ─────────
router.post('/refund', requireBuyer, async (req, res) => {
  const { txId, reason = 'Cancelled order refund' } = req.body || {}
  if (!txId) return res.status(400).json({ error: 'Transaction ID is required.' })

  try {
    const out = await withWalletTx((store) => {
      const w = getOrCreateWallet(store, req.buyerId)
      const orig = w.ledger.find(e => e.id === txId && e.type === 'debit')
      if (!orig) throw new Error('Debit transaction not found.')
      if (orig.refunded) throw new Error('This transaction has already been refunded.')

      orig.refunded = true
      w.balance += orig.amount

      const refundTxId = `wtx_ref_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`
      const receiptId = `rcpt_ref_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`

      const entry = {
        id: refundTxId,
        type: 'credit',
        amount: orig.amount,
        balanceAfter: w.balance,
        method: 'Wallet Refund',
        note: `${reason} (Ref: ${orig.id})`,
        referenceId: orig.id,
        receiptId,
        mode: orig.mode,
        status: 'success',
        refunded: false,
        createdAt: Date.now(),
      }
      w.ledger.push(entry)

      const receipt = {
        receiptId,
        txId: refundTxId,
        referenceId: orig.id,
        buyerId: w.buyerId,
        type: 'REFUND',
        mode: orig.mode,
        amount: orig.amount,
        description: entry.note,
        issuedAt: Date.now(),
      }
      w.receipts.push(receipt)

      w.notifications.push({
        id: `wn_${Date.now()}_r`,
        tone: 'info',
        message: `↩️ Refunded ₹${orig.amount.toLocaleString('en-IN')} to your wallet (${receiptId}).`,
        createdAt: Date.now(),
      })

      return { balance: w.balance, entry, receipt }
    })

    return res.json(out)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

module.exports = router
