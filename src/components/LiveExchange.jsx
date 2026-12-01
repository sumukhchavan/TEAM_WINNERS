/**
 * LiveExchange.jsx — Real Stock-Market-Style Agricultural Live Bidding Exchange
 * -----------------------------------------------------------------------------
 * Shared by Farmer (LiveBidding.jsx) and Buyer (BidRoom.jsx).
 * Connects to ws://.../ws/bidding + REST /api/bidding/auctions (no fake frontend simulation).
 */
import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Gavel, TrendingUp, Clock, CheckCircle2, XCircle, Plus,
  RefreshCw, Wifi, WifiOff, Award, ArrowUpRight, Trash2, Lock
} from 'lucide-react'
import { Card, Button, Input, Select, Field, PageTitle, Badge, EmptyState } from './ui'
import { CROPS, locName } from '../data/catalog'
import { useApp } from '../context/AppContext'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth').replace(/\/api\/auth.*$/, '')
const BID_API = `${API_BASE}/api/bidding/auctions`
const WS_URL = API_BASE.replace(/^http/, 'ws') + '/ws/bidding'

function formatRemaining(expiresAt, now) {
  const diff = expiresAt - now
  if (diff <= 0) return 'Expired'
  const h = Math.floor(diff / 3600000)
  const m = Math.floor((diff % 3600000) / 60000)
  const s = Math.floor((diff % 60000) / 1000)
  return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`
}

export default function LiveExchange({ mode = 'farmer' }) {
  const { user, lang, cropName, notify } = useApp()
  const [auctions, setAuctions] = useState([])
  const [transactions, setTransactions] = useState([])
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [wsConnected, setWsConnected] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [tab, setTab] = useState('open') // open | history | transactions

  // Farmer create form
  const [showCreate, setShowCreate] = useState(false)
  const [cropId, setCropId] = useState(user?.crops?.[0] || 'tomato')
  const [qtyQ, setQtyQ] = useState('25')
  const [quality, setQuality] = useState('Grade A')
  const [minPricePerQ, setMinPricePerQ] = useState('1800')
  const [location, setLocation] = useState(user?.district || 'Bengaluru')
  const [durationHours, setDurationHours] = useState('6')

  // Buyer bid inputs keyed by auctionId
  const [bidInputs, setBidInputs] = useState({})
  const [busyId, setBusyId] = useState(null)

  const wsRef = useRef(null)

  const fetchAuctions = useCallback(async () => {
    const token = localStorage.getItem('ks:jwt')
    try {
      const res = await fetch(BID_API, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      const json = await res.json()
      if (res.ok) {
        setAuctions(json.auctions || [])
        setTransactions(json.transactions || [])
        setNotifications(json.notifications || [])
      }
    } catch {
      // Server offline
    } finally {
      setLoading(false)
    }
  }, [])

  // Live 1-second countdown ticker
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  // Initial fetch + WebSocket subscription with auto-reconnect + 5s sync fallback
  useEffect(() => {
    fetchAuctions()
    let ws
    let reconnectTimer
    let disposed = false

    function connectWs() {
      if (disposed) return
      try {
        ws = new WebSocket(WS_URL)
        wsRef.current = ws
        ws.onopen = () => setWsConnected(true)
        ws.onclose = () => {
          setWsConnected(false)
          if (!disposed) reconnectTimer = setTimeout(connectWs, 2500)
        }
        ws.onerror = () => setWsConnected(false)
        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(evt.data)
            if (msg.type === 'CONNECTED') return
            if (msg.payload?.auction) {
              setAuctions(prev => {
                const exists = prev.some(a => a.id === msg.payload.auction.id)
                if (exists) return prev.map(a => a.id === msg.payload.auction.id ? msg.payload.auction : a)
                return [msg.payload.auction, ...prev]
              })
            }
            if (msg.payload?.transaction) {
              setTransactions(prev => [msg.payload.transaction, ...prev])
            }
            if (msg.type === 'BID_PLACED') {
              notify(`📈 Live Bid: ₹${msg.payload.bid.pricePerQ}/q from ${msg.payload.bid.buyerName}`)
            } else if (msg.type === 'AUCTION_CREATED') {
              notify(`🏛️ New Live Auction: ${msg.payload.auction.qtyQ}q ${msg.payload.auction.cropId}`)
            } else if (msg.type === 'AUCTION_ACCEPTED') {
              notify(`✅ Deal Settled! ₹${msg.payload.transaction.totalAmount.toLocaleString('en-IN')}`)
            }
          } catch {
            // ignore malformed ws frame
          }
        }
      } catch {
        setWsConnected(false)
      }
    }

    connectWs()
    const pollId = setInterval(fetchAuctions, 5000)

    return () => {
      disposed = true
      clearTimeout(reconnectTimer)
      clearInterval(pollId)
      if (ws && ws.readyState < 2) ws.close()
    }
  }, [fetchAuctions, notify])

  // Farmer: create auction
  async function handleCreateAuction(e) {
    e.preventDefault()
    const token = localStorage.getItem('ks:jwt')
    if (!token) { notify('Please log in first.'); return }
    setBusyId('create')
    try {
      const res = await fetch(BID_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          cropId,
          qtyQ: Number(qtyQ),
          quality,
          minPricePerQ: Number(minPricePerQ),
          location,
          durationHours: Number(durationHours),
          farmerName: user?.name || 'Farmer',
        }),
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      setShowCreate(false)
      notify(`✅ Live auction created for ${qtyQ}q ${cropName(cropId)}!`)
      fetchAuctions()
    } finally {
      setBusyId(null)
    }
  }

  // Buyer: place / update bid
  async function handlePlaceBid(auction) {
    const token = localStorage.getItem('ks:jwt')
    if (!token) { notify('Please log in first.'); return }
    const val = Number(bidInputs[auction.id] || ((auction.highestBid?.pricePerQ || auction.minPricePerQ) + 25))
    setBusyId(auction.id)
    try {
      const res = await fetch(`${BID_API}/${auction.id}/bid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ pricePerQ: val, buyerName: user?.name || 'Verified Buyer' }),
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      setBidInputs(prev => ({ ...prev, [auction.id]: '' }))
      notify(`✅ Bid placed at ₹${val}/q!`)
    } finally {
      setBusyId(null)
    }
  }

  // Buyer: withdraw bid
  async function handleWithdrawBid(auctionId) {
    const token = localStorage.getItem('ks:jwt')
    setBusyId(auctionId)
    try {
      const res = await fetch(`${BID_API}/${auctionId}/bid`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      notify('Bid withdrawn.')
    } finally {
      setBusyId(null)
    }
  }

  // Farmer: accept highest or specific bid
  async function handleAcceptBid(auctionId, bidId = null) {
    const token = localStorage.getItem('ks:jwt')
    setBusyId(auctionId)
    try {
      const res = await fetch(`${BID_API}/${auctionId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ bidId }),
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      notify(`🎉 Bid accepted! Transaction ${json.transaction.id} settled.`)
    } finally {
      setBusyId(null)
    }
  }

  // Farmer: reject bid
  async function handleRejectBid(auctionId, bidId) {
    const token = localStorage.getItem('ks:jwt')
    setBusyId(auctionId)
    try {
      const res = await fetch(`${BID_API}/${auctionId}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ bidId }),
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      notify('Bid rejected.')
    } finally {
      setBusyId(null)
    }
  }

  // Farmer: close auction
  async function handleCloseAuction(auctionId) {
    const token = localStorage.getItem('ks:jwt')
    setBusyId(auctionId)
    try {
      const res = await fetch(`${BID_API}/${auctionId}/close`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      notify('Auction closed.')
    } finally {
      setBusyId(null)
    }
  }

  const openAuctions = auctions.filter(a => a.status === 'open')
  const closedAuctions = auctions.filter(a => a.status !== 'open')

  return (
    <div className="space-y-6">
      <PageTitle
        title={mode === 'farmer' ? '🏛️ Live Crop Trading Exchange' : '🏛️ Buyer Live Bid Room'}
        subtitle="Real-time WebSocket auction order book with atomic bid settlement, anti-duplicate protection & instant notifications."
        action={
          <div className="flex items-center gap-2">
            <Badge tone={wsConnected ? 'success' : 'warning'}>
              {wsConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {wsConnected ? 'Live WS Connected' : 'Reconnecting…'}
            </Badge>
            {mode === 'farmer' && (
              <Button onClick={() => setShowCreate(s => !s)}>
                <Plus className="h-4 w-4" /> New Auction
              </Button>
            )}
          </div>
        }
      />

      {/* Farmer Create Auction Form */}
      {mode === 'farmer' && showCreate && (
        <Card raised>
          <h3 className="font-display text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
            List Crop on Live Exchange
          </h3>
          <form onSubmit={handleCreateAuction} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Crop">
              <Select value={cropId} onChange={e => setCropId(e.target.value)}>
                {CROPS.map(c => <option key={c.id} value={c.id}>{locName(c.name, lang)}</option>)}
              </Select>
            </Field>
            <Field label="Quantity (Quintals)">
              <Input type="number" min="1" value={qtyQ} onChange={e => setQtyQ(e.target.value)} required />
            </Field>
            <Field label="Quality Grade">
              <Select value={quality} onChange={e => setQuality(e.target.value)}>
                <option value="Grade A+ (Export)">Grade A+ (Export)</option>
                <option value="Grade A">Grade A</option>
                <option value="Grade B+">Grade B+</option>
                <option value="Standard FAQ">Standard FAQ</option>
              </Select>
            </Field>
            <Field label="Minimum Price (₹ / Quintal)">
              <Input type="number" min="100" value={minPricePerQ} onChange={e => setMinPricePerQ(e.target.value)} required />
            </Field>
            <Field label="Location (Village / District)">
              <Input value={location} onChange={e => setLocation(e.target.value)} required />
            </Field>
            <Field label="Auction Duration">
              <Select value={durationHours} onChange={e => setDurationHours(e.target.value)}>
                <option value="1">1 Hour</option>
                <option value="6">6 Hours</option>
                <option value="12">12 Hours</option>
                <option value="24">24 Hours</option>
              </Select>
            </Field>
            <div className="sm:col-span-2 lg:col-span-3 flex gap-2 justify-end">
              <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit" disabled={busyId === 'create'}>Publish Live Auction</Button>
            </div>
          </form>
        </Card>
      )}

      {/* Notifications strip */}
      {notifications.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {notifications.slice(0, 3).map(n => (
            <Badge key={n.id} tone="info" className="whitespace-nowrap">
              {n.message}
            </Badge>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          ['open', `Live Auctions (${openAuctions.length})`],
          ['history', `Closed / Settled (${closedAuctions.length})`],
          ['transactions', `Completed Transactions (${transactions.length})`],
        ].map(([id, label]) => (
          <Button
            key={id}
            variant={tab === id ? 'primary' : 'secondary'}
            onClick={() => setTab(id)}
            className="text-xs py-2"
          >
            {label}
          </Button>
        ))}
        <Button variant="ghost" onClick={fetchAuctions} className="ml-auto text-xs py-2">
          <RefreshCw className="h-3.5 w-3.5" /> Sync
        </Button>
      </div>

      {/* Content */}
      {loading ? (
        <Card className="text-center py-10">Loading live exchange…</Card>
      ) : tab === 'transactions' ? (
        transactions.length === 0 ? (
          <EmptyState title="No completed transactions yet" body="When a farmer accepts a bid, the atomic settlement receipt appears here." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {transactions.map(tx => (
              <Card key={tx.id} className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" /> Settled</Badge>
                  <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{tx.id}</span>
                </div>
                <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  {cropName(tx.cropId)} · {tx.qtyQ} Quintals
                </h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Farmer: <strong>{tx.farmerName}</strong> → Buyer: <strong>{tx.buyerName}</strong>
                </p>
                <div className="flex items-baseline justify-between pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Rate: ₹{tx.pricePerQ}/q · {new Date(tx.settledAt).toLocaleString('en-IN')}
                  </span>
                  <span className="font-display text-xl font-bold ks-price" style={{ color: 'var(--success-text)' }}>
                    ₹{tx.totalAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        (() => {
          const list = tab === 'open' ? openAuctions : closedAuctions
          if (list.length === 0) {
            return (
              <EmptyState
                title={tab === 'open' ? 'No open auctions right now' : 'No closed auctions yet'}
                body={mode === 'farmer' ? 'Click "New Auction" to list your crop for live competitive bidding.' : 'Check back soon for new farmer lots.'}
              />
            )
          }
          return (
            <div className="grid gap-5 lg:grid-cols-2">
              {list.map(a => {
                const isOwner = a.farmerId === user?.mobile
                const myActiveBid = a.bids.find(b => b.buyerId === user?.mobile && (b.status === 'active' || b.status === 'outbid'))
                const nextMin = (a.highestBid?.pricePerQ || a.minPricePerQ) + 10

                return (
                  <Card key={a.id} className="space-y-4">
                    {/* Header */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge tone={a.status === 'open' ? 'success' : a.status === 'accepted' ? 'accent' : 'neutral'}>
                            {a.status.toUpperCase()}
                          </Badge>
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{a.quality}</span>
                        </div>
                        <h3 className="font-display text-xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>
                          {cropName(a.cropId)} · {a.qtyQ} Quintals
                        </h3>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Seller: {a.farmerName} · 📍 {a.location}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--warning-text)' }}>
                          <Clock className="h-3.5 w-3.5" />
                          {a.status === 'open' ? formatRemaining(a.expiresAt, now) : a.status}
                        </span>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                          Min Ask: <strong>₹{a.minPricePerQ}/q</strong>
                        </p>
                      </div>
                    </div>

                    {/* Highest Bid Ticker */}
                    <div className="rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2"
                      style={{ background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
                      <div>
                        <p className="text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Highest Live Bid</p>
                        {a.highestBid ? (
                          <p className="font-display text-2xl font-bold ks-price" style={{ color: 'var(--primary)' }}>
                            ₹{a.highestBid.pricePerQ}/q
                            <span className="ml-2 text-xs font-normal" style={{ color: 'var(--text-secondary)' }}>
                              by {a.highestBid.buyerName}
                            </span>
                          </p>
                        ) : (
                          <p className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>No bids placed yet</p>
                        )}
                      </div>
                      {a.highestBid && (
                        <div className="text-right">
                          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Total Lot Value</p>
                          <p className="font-bold text-base ks-price" style={{ color: 'var(--success-text)' }}>
                            ₹{(a.highestBid.pricePerQ * a.qtyQ).toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Bid History Order Book */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
                        Order Book / Bid History ({a.bids.length})
                      </p>
                      {a.bids.length === 0 ? (
                        <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>Waiting for first buyer offer…</p>
                      ) : (
                        <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                          {[...a.bids].reverse().map(b => (
                            <div key={b.id} className="flex items-center justify-between text-xs rounded-lg px-2.5 py-1.5"
                              style={{ background: 'var(--surface-raised)', border: '1px solid var(--border)' }}>
                              <div>
                                <span className="font-bold ks-price" style={{ color: 'var(--text-primary)' }}>₹{b.pricePerQ}/q</span>
                                <span className="ml-2" style={{ color: 'var(--text-secondary)' }}>{b.buyerName}</span>
                                <span className="ml-2" style={{ color: 'var(--text-muted)' }}>
                                  {new Date(b.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <Badge tone={b.status === 'active' || b.status === 'accepted' ? 'success' : b.status === 'rejected' || b.status === 'withdrawn' ? 'danger' : 'neutral'} icon={false}>
                                  {b.status}
                                </Badge>
                                {mode === 'farmer' && isOwner && a.status === 'open' && b.status === 'active' && (
                                  <>
                                    <button onClick={() => handleAcceptBid(a.id, b.id)} className="text-xs font-bold underline" style={{ color: 'var(--success-text)' }}>Accept</button>
                                    <button onClick={() => handleRejectBid(a.id, b.id)} className="text-xs font-bold underline" style={{ color: 'var(--danger-text)' }}>Reject</button>
                                  </>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Action Controls */}
                    {a.status === 'open' && (
                      mode === 'buyer' ? (
                        <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                          <Input
                            type="number"
                            min={nextMin}
                            placeholder={`Min ₹${nextMin}/q`}
                            value={bidInputs[a.id] ?? ''}
                            onChange={e => setBidInputs(prev => ({ ...prev, [a.id]: e.target.value }))}
                            className="flex-1 min-w-[140px]"
                          />
                          <Button onClick={() => handlePlaceBid(a)} disabled={busyId === a.id}>
                            <Gavel className="h-4 w-4" /> Place Bid
                          </Button>
                          {myActiveBid && (
                            <Button variant="danger" onClick={() => handleWithdrawBid(a.id)} disabled={busyId === a.id}>
                              <Trash2 className="h-4 w-4" /> Withdraw
                            </Button>
                          )}
                        </div>
                      ) : isOwner ? (
                        <div className="flex flex-wrap gap-2 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                          {a.highestBid && (
                            <Button onClick={() => handleAcceptBid(a.id)} disabled={busyId === a.id} className="flex-1">
                              <CheckCircle2 className="h-4 w-4" /> Accept Highest (₹{a.highestBid.pricePerQ}/q)
                            </Button>
                          )}
                          <Button variant="secondary" onClick={() => handleCloseAuction(a.id)} disabled={busyId === a.id}>
                            <Lock className="h-4 w-4" /> Close Auction
                          </Button>
                        </div>
                      ) : (
                        <p className="text-xs italic" style={{ color: 'var(--text-muted)' }}>
                          Listed by {a.farmerName} (only the listing owner can accept/close).
                        </p>
                      )
                    )}
                  </Card>
                )
              })}
            </div>
          )
        })()
      )}
    </div>
  )
}
