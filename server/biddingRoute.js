'use strict'
/**
 * biddingRoute.js — Real Stock-Market-Style Agricultural Live Bidding Exchange
 * ----------------------------------------------------------------------------
 * Features:
 *  - Persistent JSON database with atomic transaction mutex (server/data/biddingStore.json)
 *  - WebSocket real-time broadcasts (ws://.../ws/bidding)
 *  - Role-based JWT permissions (farmer creates/accepts/rejects/closes; buyer places/updates/withdraws)
 *  - Anti-duplicate bidding protection & strict auction rule validation
 *  - Instant notification records for relevant farmers & buyers
 */

const express = require('express')
const crypto  = require('crypto')
const fs      = require('fs')
const path    = require('path')
const jwt     = require('jsonwebtoken')
const { WebSocketServer } = require('ws')

const router = express.Router()

const DATA_DIR   = path.join(__dirname, 'data')
const STORE_PATH = path.join(DATA_DIR, 'biddingStore.json')

// ── Atomic Transaction Mutex ────────────────────────────────────────────────
let txChain = Promise.resolve()
function withTransaction(fn) {
  const next = txChain.then(async () => {
    const store = readStore()
    const result = await fn(store)
    writeStore(store)
    return result
  })
  txChain = next.catch(() => {})
  return next
}

function readStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  if (!fs.existsSync(STORE_PATH)) {
    const now = Date.now()
    const initial = {
      auctions: [
        {
          id: 'auc-seed-1',
          farmerId: '9876543210',
          farmerName: 'Ramesh Kumar',
          cropId: 'wheat',
          qtyQ: 40,
          quality: 'Grade A (Moisture 11%)',
          minPricePerQ: 2350,
          location: 'Karnal, Haryana',
          createdAt: now - 3600 * 1000,
          expiresAt: now + 6 * 3600 * 1000,
          status: 'open', // open | accepted | closed | expired
          highestBid: {
            id: 'bid-seed-1',
            buyerId: '9818000001',
            buyerName: 'Green Valley Traders',
            pricePerQ: 2480,
            timestamp: now - 900 * 1000,
          },
          bids: [
            {
              id: 'bid-seed-0',
              buyerId: '9818000009',
              buyerName: 'Ambala Atta Mills',
              pricePerQ: 2410,
              status: 'outbid',
              timestamp: now - 1800 * 1000,
            },
            {
              id: 'bid-seed-1',
              buyerId: '9818000001',
              buyerName: 'Green Valley Traders',
              pricePerQ: 2480,
              status: 'active',
              timestamp: now - 900 * 1000,
            },
          ],
          acceptedBidId: null,
        },
        {
          id: 'auc-seed-2',
          farmerId: '9822220003',
          farmerName: 'Ganesh Patil',
          cropId: 'tomato',
          qtyQ: 25,
          quality: 'Grade A+ (Export)',
          minPricePerQ: 1800,
          location: 'Kolar, Karnataka',
          createdAt: now - 1800 * 1000,
          expiresAt: now + 4 * 3600 * 1000,
          status: 'open',
          highestBid: {
            id: 'bid-seed-2',
            buyerId: '9818000004',
            buyerName: 'Karnataka Fresh Packers',
            pricePerQ: 1950,
            timestamp: now - 300 * 1000,
          },
          bids: [
            {
              id: 'bid-seed-2',
              buyerId: '9818000004',
              buyerName: 'Karnataka Fresh Packers',
              pricePerQ: 1950,
              status: 'active',
              timestamp: now - 300 * 1000,
            },
          ],
          acceptedBidId: null,
        },
      ],
      transactions: [],
      notifications: [],
    }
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

// ── WebSocket Broadcaster ───────────────────────────────────────────────────
let wss = null
function attachBiddingWss(httpServer) {
  wss = new WebSocketServer({ server: httpServer, path: '/ws/bidding' })
  wss.on('connection', (ws) => {
    ws.send(JSON.stringify({ type: 'CONNECTED', timestamp: Date.now() }))
  })
  return wss
}

function broadcast(eventType, payload) {
  if (!wss) return
  const msg = JSON.stringify({ type: eventType, payload, timestamp: Date.now() })
  wss.clients.forEach((client) => {
    if (client.readyState === 1) client.send(msg)
  })
}

// ── Auth Middleware ─────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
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

function requireRole(role) {
  return (req, res, next) => {
    if (req.user?.role !== role) {
      return res.status(403).json({ error: `Only ${role}s can perform this action.` })
    }
    next()
  }
}

function syncExpiry(store) {
  const now = Date.now()
  for (const a of store.auctions) {
    if (a.status === 'open' && now > a.expiresAt) {
      a.status = 'expired'
    }
  }
}

function pushNotification(store, targetUserId, targetRole, message) {
  store.notifications.unshift({
    id: `ntf-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
    targetUserId,
    targetRole,
    message,
    createdAt: Date.now(),
    read: false,
  })
  if (store.notifications.length > 200) store.notifications = store.notifications.slice(0, 200)
}

// ── GET /api/bidding/auctions ───────────────────────────────────────────────
router.get('/auctions', (req, res) => {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  let userMobile = null
  if (token) {
    try { userMobile = jwt.verify(token, process.env.JWT_SECRET).mobile } catch { /* ignore */ }
  }

  const store = readStore()
  syncExpiry(store)
  const myNotifs = store.notifications.filter(
    n => (userMobile && n.targetUserId === userMobile) || n.targetRole === 'all'
  ).slice(0, 20)

  res.json({
    auctions: store.auctions.sort((a, b) => b.createdAt - a.createdAt),
    transactions: store.transactions.sort((a, b) => b.settledAt - a.settledAt),
    notifications: myNotifs,
    serverTime: Date.now(),
  })
})

// ── POST /api/bidding/auctions (Farmer creates listing) ─────────────────────
router.post('/auctions', requireAuth, requireRole('farmer'), async (req, res) => {
  const { cropId, qtyQ, quality = 'Grade A', minPricePerQ, location, durationHours = 6, farmerName } = req.body || {}
  const qty = Number(qtyQ)
  const minP = Number(minPricePerQ)
  const hrs = Math.min(72, Math.max(1, Number(durationHours) || 6))

  if (!cropId || !Number.isFinite(qty) || qty <= 0) {
    return res.status(400).json({ error: 'Valid crop and positive quantity (quintals) required.' })
  }
  if (!Number.isFinite(minP) || minP < 100 || minP > 50000) {
    return res.status(400).json({ error: 'Minimum price must be between ₹100 and ₹50,000 per quintal.' })
  }

  try {
    const auction = await withTransaction((store) => {
      const now = Date.now()
      const item = {
        id: `auc-${now}-${crypto.randomBytes(3).toString('hex')}`,
        farmerId: req.user.mobile,
        farmerName: farmerName || `Farmer ${req.user.mobile.slice(-4)}`,
        cropId: String(cropId).toLowerCase(),
        qtyQ: qty,
        quality: String(quality).slice(0, 60),
        minPricePerQ: minP,
        location: String(location || 'Karnataka').slice(0, 80),
        createdAt: now,
        expiresAt: now + hrs * 3600 * 1000,
        status: 'open',
        highestBid: null,
        bids: [],
        acceptedBidId: null,
      }
      store.auctions.unshift(item)
      pushNotification(store, 'all', 'buyer', `New live auction: ${qty}q ${cropId} (min ₹${minP}/q) in ${item.location}`)
      return item
    })

    broadcast('AUCTION_CREATED', { auction })
    return res.status(201).json({ auction })
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

// ── POST /api/bidding/auctions/:id/bid (Buyer places or updates bid) ────────
router.post('/auctions/:id/bid', requireAuth, requireRole('buyer'), async (req, res) => {
  const { pricePerQ, buyerName } = req.body || {}
  const price = Number(pricePerQ)
  if (!Number.isFinite(price) || price < 100 || price > 100000) {
    return res.status(400).json({ error: 'Invalid bid price.' })
  }

  try {
    const result = await withTransaction((store) => {
      syncExpiry(store)
      const auction = store.auctions.find(a => a.id === req.params.id)
      if (!auction) throw new Error('Auction not found.')
      if (auction.status !== 'open') throw new Error(`Auction is ${auction.status} and no longer accepting bids.`)
      if (price < auction.minPricePerQ) throw new Error(`Bid must be at least minimum price ₹${auction.minPricePerQ}/q.`)

      const currentHigh = auction.highestBid?.pricePerQ || 0
      if (price <= currentHigh) {
        throw new Error(`Bid must beat current highest bid of ₹${currentHigh}/q.`)
      }

      // Anti-duplicate bidding protection (same buyer within 3 seconds or identical amount)
      const recentSameBuyer = auction.bids.filter(b => b.buyerId === req.user.mobile && b.status === 'active')
      const lastBid = recentSameBuyer[recentSameBuyer.length - 1]
      if (lastBid && Date.now() - lastBid.timestamp < 3000) {
        throw new Error('Please wait 3 seconds before placing another bid.')
      }

      // Mark previous active bids as outbid
      auction.bids.forEach(b => {
        if (b.status === 'active') b.status = 'outbid'
      })

      const newBid = {
        id: `bid-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        buyerId: req.user.mobile,
        buyerName: buyerName || `Buyer ${req.user.mobile.slice(-4)}`,
        pricePerQ: price,
        status: 'active',
        timestamp: Date.now(),
      }
      auction.bids.push(newBid)
      auction.highestBid = {
        id: newBid.id,
        buyerId: newBid.buyerId,
        buyerName: newBid.buyerName,
        pricePerQ: newBid.pricePerQ,
        timestamp: newBid.timestamp,
      }

      pushNotification(
        store,
        auction.farmerId,
        'farmer',
        `New highest bid ₹${price}/q from ${newBid.buyerName} on your ${auction.qtyQ}q ${auction.cropId}!`
      )

      return { auction, bid: newBid }
    })

    broadcast('BID_PLACED', result)
    return res.json(result)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

// ── DELETE /api/bidding/auctions/:id/bid (Buyer withdraws own active bid) ───
router.delete('/auctions/:id/bid', requireAuth, requireRole('buyer'), async (req, res) => {
  try {
    const result = await withTransaction((store) => {
      syncExpiry(store)
      const auction = store.auctions.find(a => a.id === req.params.id)
      if (!auction) throw new Error('Auction not found.')
      if (auction.status !== 'open') throw new Error('Cannot withdraw bid after auction is closed.')

      const ownBids = auction.bids.filter(b => b.buyerId === req.user.mobile && b.status !== 'withdrawn' && b.status !== 'rejected')
      if (ownBids.length === 0) throw new Error('You have no active bid to withdraw on this auction.')

      auction.bids.forEach(b => {
        if (b.buyerId === req.user.mobile && b.status !== 'rejected') b.status = 'withdrawn'
      })

      // Recompute highest remaining valid bid
      const valid = auction.bids.filter(b => b.status === 'active' || b.status === 'outbid')
      valid.sort((a, b) => b.pricePerQ - a.pricePerQ)
      if (valid.length > 0) {
        valid[0].status = 'active'
        auction.highestBid = {
          id: valid[0].id,
          buyerId: valid[0].buyerId,
          buyerName: valid[0].buyerName,
          pricePerQ: valid[0].pricePerQ,
          timestamp: valid[0].timestamp,
        }
      } else {
        auction.highestBid = null
      }

      return { auction }
    })

    broadcast('BID_WITHDRAWN', result)
    return res.json(result)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

// ── POST /api/bidding/auctions/:id/accept (Farmer atomically accepts bid) ───
router.post('/auctions/:id/accept', requireAuth, requireRole('farmer'), async (req, res) => {
  const { bidId } = req.body || {}
  try {
    const result = await withTransaction((store) => {
      syncExpiry(store)
      const auction = store.auctions.find(a => a.id === req.params.id)
      if (!auction) throw new Error('Auction not found.')
      if (auction.farmerId !== req.user.mobile) throw new Error('You can only accept bids on your own listing.')
      if (auction.status !== 'open') throw new Error(`Auction is already ${auction.status}.`)

      const targetBid = bidId
        ? auction.bids.find(b => b.id === bidId && b.status !== 'withdrawn' && b.status !== 'rejected')
        : (auction.highestBid ? auction.bids.find(b => b.id === auction.highestBid.id) : null)

      if (!targetBid) throw new Error('No valid active bid to accept.')

      // Atomic settlement
      auction.status = 'accepted'
      auction.acceptedBidId = targetBid.id
      targetBid.status = 'accepted'
      auction.bids.forEach(b => {
        if (b.id !== targetBid.id && b.status === 'active') b.status = 'rejected'
      })

      const tx = {
        id: `tx-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        auctionId: auction.id,
        cropId: auction.cropId,
        qtyQ: auction.qtyQ,
        pricePerQ: targetBid.pricePerQ,
        totalAmount: targetBid.pricePerQ * auction.qtyQ,
        farmerId: auction.farmerId,
        farmerName: auction.farmerName,
        buyerId: targetBid.buyerId,
        buyerName: targetBid.buyerName,
        location: auction.location,
        settledAt: Date.now(),
      }
      store.transactions.unshift(tx)

      pushNotification(store, targetBid.buyerId, 'buyer', `Bid ACCEPTED! ${auction.qtyQ}q ${auction.cropId} @ ₹${targetBid.pricePerQ}/q (Total ₹${tx.totalAmount.toLocaleString('en-IN')}).`)
      pushNotification(store, auction.farmerId, 'farmer', `Sold ${auction.qtyQ}q ${auction.cropId} to ${targetBid.buyerName} for ₹${tx.totalAmount.toLocaleString('en-IN')}!`)

      return { auction, transaction: tx }
    })

    broadcast('AUCTION_ACCEPTED', result)
    return res.json(result)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

// ── POST /api/bidding/auctions/:id/reject (Farmer rejects a specific bid) ───
router.post('/auctions/:id/reject', requireAuth, requireRole('farmer'), async (req, res) => {
  const { bidId } = req.body || {}
  try {
    const result = await withTransaction((store) => {
      const auction = store.auctions.find(a => a.id === req.params.id)
      if (!auction) throw new Error('Auction not found.')
      if (auction.farmerId !== req.user.mobile) throw new Error('Not authorized.')
      if (auction.status !== 'open') throw new Error('Auction is not open.')

      const bid = auction.bids.find(b => b.id === bidId)
      if (!bid) throw new Error('Bid not found.')
      bid.status = 'rejected'

      // Recompute highest remaining bid
      const valid = auction.bids.filter(b => b.status === 'active' || b.status === 'outbid')
      valid.sort((a, b) => b.pricePerQ - a.pricePerQ)
      if (valid.length > 0) {
        valid[0].status = 'active'
        auction.highestBid = {
          id: valid[0].id,
          buyerId: valid[0].buyerId,
          buyerName: valid[0].buyerName,
          pricePerQ: valid[0].pricePerQ,
          timestamp: valid[0].timestamp,
        }
      } else {
        auction.highestBid = null
      }

      pushNotification(store, bid.buyerId, 'buyer', `Your bid of ₹${bid.pricePerQ}/q for ${auction.cropId} was rejected by the farmer.`)
      return { auction }
    })

    broadcast('BID_REJECTED', result)
    return res.json(result)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

// ── POST /api/bidding/auctions/:id/close (Farmer closes auction) ────────────
router.post('/auctions/:id/close', requireAuth, requireRole('farmer'), async (req, res) => {
  try {
    const result = await withTransaction((store) => {
      const auction = store.auctions.find(a => a.id === req.params.id)
      if (!auction) throw new Error('Auction not found.')
      if (auction.farmerId !== req.user.mobile) throw new Error('Not authorized.')
      if (auction.status !== 'open') throw new Error(`Auction is already ${auction.status}.`)
      auction.status = 'closed'
      return { auction }
    })

    broadcast('AUCTION_CLOSED', result)
    return res.json(result)
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }
})

module.exports = { router, attachBiddingWss }
