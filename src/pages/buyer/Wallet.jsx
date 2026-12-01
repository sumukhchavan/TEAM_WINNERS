/**
 * Wallet.jsx — Exclusive Buyer Prepaid Wallet
 * -------------------------------------------
 * - Optional until purchase / accepted-bid payment (farmers always free).
 * - Clearly distinguishes SANDBOX payments from live payments.
 * - Uses server-side HMAC webhook verification, idempotency, digital receipts,
 *   low-balance alerts, and refund handling.
 */
import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Wallet as WalletIcon, Plus, Receipt, RotateCcw, AlertTriangle,
  CheckCircle2, ShieldCheck, Loader2, ArrowUpRight, ArrowDownLeft, X
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Card, Button, Input, Field, PageTitle, Kpi, Badge, EmptyState } from '../../components/ui'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth').replace(/\/api\/auth.*$/, '')
const WALLET_API = `${API_BASE}/api/wallet`
const BIDDING_API = `${API_BASE}/api/bidding/auctions`

function AddFundsModal({ onClose, onSuccess }) {
  const [amount, setAmount] = useState('5000')
  const [method, setMethod] = useState('UPI (Sandbox)')
  const [upiId, setUpiId] = useState('')
  const [step, setStep] = useState('form') // form | processing | success
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(null)

  async function handleSandboxPay() {
    const amt = Number(amount)
    if (!amt || amt < 100) { setError('Minimum top-up is ₹100.'); return }
    const token = localStorage.getItem('ks:jwt')
    if (!token) { setError('Please log in as a buyer first.'); return }

    setError('')
    setStep('processing')
    try {
      const idem = `topup_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      const initRes = await fetch(`${WALLET_API}/topup/initiate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          amount: amt,
          method: method.startsWith('UPI') && upiId ? `UPI (${upiId})` : method,
          idempotencyKey: idem,
        }),
      })
      const order = await initRes.json()
      if (!initRes.ok) throw new Error(order.error || 'Could not initiate payment.')

      // Simulate gateway confirmation webhook with HMAC signature
      await new Promise(r => setTimeout(r, 900))
      const whRes = await fetch(`${WALLET_API}/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-webhook-signature': order.signature,
        },
        body: JSON.stringify({
          orderId: order.orderId,
          paymentId: order.paymentId,
          buyerId: order.buyerId,
          amount: order.amount,
          signature: order.signature,
        }),
      })
      const settled = await whRes.json()
      if (!whRes.ok) throw new Error(settled.error || 'Webhook verification failed.')

      setReceipt(settled.receipt)
      setStep('success')
      onSuccess(settled)
      setTimeout(onClose, 1600)
    } catch (err) {
      setError(err.message)
      setStep('form')
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }}
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl border"
        style={{ background: 'var(--surface)', color: 'var(--text-primary)', borderColor: 'var(--border)' }}
        onClick={e => e.stopPropagation()}>

        {step === 'success' ? (
          <div className="py-8 text-center space-y-2">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
              style={{ background: 'var(--success-soft)', color: 'var(--success-text)' }}>
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="font-display text-xl font-bold" style={{ color: 'var(--success-text)' }}>
              Sandbox Payment Verified!
            </h3>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              ₹{Number(amount).toLocaleString('en-IN')} credited to your wallet ledger.
            </p>
            {receipt && (
              <p className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                Receipt: {receipt.receiptId}
              </p>
            )}
          </div>
        ) : step === 'processing' ? (
          <div className="py-12 text-center space-y-3">
            <Loader2 className="mx-auto h-10 w-10 animate-spin" style={{ color: 'var(--primary)' }} />
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              Verifying Sandbox Payment…
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Checking HMAC-SHA256 gateway webhook signature &amp; idempotency
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <Badge tone="warning">SANDBOX TEST PAYMENT</Badge>
                <h2 className="font-display text-xl font-bold mt-2" style={{ color: 'var(--text-primary)' }}>
                  Add Funds to Buyer Wallet
                </h2>
              </div>
              <button onClick={onClose} className="p-1 rounded-lg" style={{ color: 'var(--text-muted)' }}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mb-4 text-xs" style={{ color: 'var(--text-muted)' }}>
              Optional until you pay for an accepted bid or crop purchase. No real money is charged in Sandbox mode.
            </p>

            <div className="mb-4 grid grid-cols-4 gap-2">
              {[1000, 5000, 10000, 25000].map(a => (
                <button key={a} type="button" onClick={() => setAmount(String(a))}
                  className="rounded-xl border py-2 text-xs font-bold transition"
                  style={String(a) === amount
                    ? { background: 'var(--primary-soft)', borderColor: 'var(--primary)', color: 'var(--primary)' }
                    : { background: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                  ₹{a.toLocaleString('en-IN')}
                </button>
              ))}
            </div>

            <Field label="Amount (₹)">
              <Input type="number" min="100" value={amount} onChange={e => setAmount(e.target.value)} placeholder="Min ₹100" />
            </Field>

            <div className="mt-4 space-y-2">
              <p className="text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>Sandbox Payment Method</p>
              {['UPI (Sandbox)', 'Net Banking (Sandbox)', 'Card (Sandbox)'].map(m => (
                <button key={m} type="button" onClick={() => setMethod(m)}
                  className="flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm font-medium transition"
                  style={method === m
                    ? { background: 'var(--primary-soft)', borderColor: 'var(--primary)', color: 'var(--text-primary)' }
                    : { background: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
                  <span>{m}</span>
                  {method === m && <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--primary)' }} />}
                </button>
              ))}
            </div>

            {method.startsWith('UPI') && (
              <div className="mt-3">
                <Field label="Sandbox UPI ID (optional)">
                  <Input value={upiId} onChange={e => setUpiId(e.target.value)} placeholder="buyer@okaxis" />
                </Field>
              </div>
            )}

            {error && (
              <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--danger-text)' }}>⚠️ {error}</p>
            )}

            <div className="mt-5 flex gap-3">
              <Button variant="ghost" onClick={onClose} className="flex-1">Cancel</Button>
              <Button className="flex-1" onClick={handleSandboxPay} disabled={!amount || Number(amount) < 100}>
                Simulate Pay ₹{amount ? Number(amount).toLocaleString('en-IN') : '0'}
              </Button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  )
}

function ReceiptModal({ receipt, onClose }) {
  if (!receipt) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl p-6 shadow-2xl border space-y-4"
        style={{ background: 'var(--surface)', color: 'var(--text-primary)', borderColor: 'var(--border)' }}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <Badge tone="info">{receipt.mode || 'SANDBOX'} RECEIPT</Badge>
          <button onClick={onClose} style={{ color: 'var(--text-muted)' }}><X className="h-5 w-5" /></button>
        </div>
        <div className="text-center py-2 border-y" style={{ borderColor: 'var(--border)' }}>
          <p className="text-xs uppercase" style={{ color: 'var(--text-muted)' }}>{receipt.type}</p>
          <p className="font-display text-3xl font-bold ks-price mt-1" style={{ color: 'var(--primary)' }}>
            ₹{Number(receipt.amount).toLocaleString('en-IN')}
          </p>
        </div>
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Receipt ID</span><span className="font-mono font-bold">{receipt.receiptId}</span></div>
          <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Transaction ID</span><span className="font-mono">{receipt.txId}</span></div>
          {receipt.orderId && <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Order ID</span><span className="font-mono">{receipt.orderId}</span></div>}
          {receipt.description && <div className="flex justify-between gap-4"><span style={{ color: 'var(--text-muted)' }}>Details</span><span className="text-right">{receipt.description}</span></div>}
          <div className="flex justify-between"><span style={{ color: 'var(--text-muted)' }}>Issued</span><span>{new Date(receipt.issuedAt).toLocaleString('en-IN')}</span></div>
        </div>
        <Button className="w-full" onClick={() => window.print()}>Print / Save Receipt</Button>
      </div>
    </div>
  )
}

export default function Wallet() {
  const { user, notify, cropName } = useApp()
  const [wallet, setWallet] = useState(null)
  const [acceptedBids, setAcceptedBids] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddFunds, setShowAddFunds] = useState(false)
  const [activeReceipt, setActiveReceipt] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const loadWallet = useCallback(async () => {
    const token = localStorage.getItem('ks:jwt')
    if (!token) { setLoading(false); return }
    try {
      const [wRes, bRes] = await Promise.all([
        fetch(WALLET_API, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(BIDDING_API, { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (wRes.ok) setWallet(await wRes.json())
      if (bRes.ok) {
        const bJson = await bRes.json()
        const mine = (bJson.transactions || []).filter(tx => tx.buyerId === user?.mobile)
        setAcceptedBids(mine)
      }
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { loadWallet() }, [loadWallet])

  async function handlePayAcceptedBid(tx) {
    const token = localStorage.getItem('ks:jwt')
    setBusyId(tx.id)
    try {
      const res = await fetch(`${WALLET_API}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          referenceId: tx.id,
          amount: tx.totalAmount,
          description: `${cropName(tx.cropId)} ${tx.qtyQ}q from ${tx.farmerName}`,
          idempotencyKey: `bidpay_${tx.id}`,
        }),
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      notify(`✅ Paid ₹${tx.totalAmount.toLocaleString('en-IN')}! Receipt ${json.receipt.receiptId}`)
      loadWallet()
    } finally {
      setBusyId(null)
    }
  }

  async function handleRefund(txId) {
    const token = localStorage.getItem('ks:jwt')
    setBusyId(txId)
    try {
      const res = await fetch(`${WALLET_API}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ txId, reason: 'Cancelled purchase refund' }),
      })
      const json = await res.json()
      if (!res.ok) { notify(`⚠️ ${json.error}`); return }
      notify(`↩️ Refunded ₹${json.entry.amount.toLocaleString('en-IN')} to your wallet!`)
      loadWallet()
    } finally {
      setBusyId(null)
    }
  }

  const ledger = wallet?.ledger || []
  const receipts = wallet?.receipts || []
  const balance = wallet?.balance ?? 0
  const totalIn = ledger.filter(t => t.type === 'credit').reduce((s, t) => s + t.amount, 0)
  const totalOut = ledger.filter(t => t.type === 'debit').reduce((s, t) => s + t.amount, 0)

  return (
    <div className="space-y-6">
      <PageTitle
        title="💳 Buyer Prepaid Wallet"
        subtitle="Optional prepaid balance for instant accepted-bid settlements, digital receipts & automatic refunds. Farmers always use KisanSetu free."
        action={
          <div className="flex items-center gap-2">
            <Badge tone="warning">{wallet?.paymentMode || 'SANDBOX'} MODE</Badge>
            <Button onClick={() => setShowAddFunds(true)}>
              <Plus className="h-4 w-4" /> Add Funds
            </Button>
          </div>
        }
      />

      {/* Low-Balance Alert */}
      {wallet?.isLowBalance && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4"
          style={{ background: 'var(--warning-soft)', borderColor: 'var(--warning)', color: 'var(--warning-text)' }}>
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>
              Low wallet balance (₹{balance.toLocaleString('en-IN')}). Funding is optional until you pay for a bid or purchase.
            </span>
          </div>
          <Button variant="gold" onClick={() => setShowAddFunds(true)} className="text-xs py-2">
            Top Up Now
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Wallet Balance" value={`₹${balance.toLocaleString('en-IN')}`} hint={wallet?.paymentMode || 'SANDBOX'} />
        <Kpi label="Total Credited" value={`₹${totalIn.toLocaleString('en-IN')}`} hint="Top-ups & refunds" />
        <Kpi label="Total Paid" value={`₹${totalOut.toLocaleString('en-IN')}`} hint="Crop settlements" />
        <Kpi label="Digital Receipts" value={receipts.length} hint="Verified ledger entries" />
      </div>

      {/* Accepted Bids Ready for Wallet Payment */}
      {acceptedBids.length > 0 && (
        <Card className="space-y-3">
          <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            🏛️ Accepted Live Bids (Pay via Wallet)
          </h3>
          <div className="space-y-2">
            {acceptedBids.map(tx => {
              const paidEntry = ledger.find(e => e.referenceId === tx.id && e.type === 'debit')
              return (
                <div key={tx.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                  style={{ background: 'var(--surface-muted)', borderColor: 'var(--border)' }}>
                  <div>
                    <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                      {cropName(tx.cropId)} · {tx.qtyQ}q @ ₹{tx.pricePerQ}/q
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Seller: {tx.farmerName} · Settlement ID: {tx.id}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-display text-lg font-bold ks-price" style={{ color: 'var(--primary)' }}>
                      ₹{tx.totalAmount.toLocaleString('en-IN')}
                    </span>
                    {paidEntry ? (
                      <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" /> Paid</Badge>
                    ) : (
                      <Button onClick={() => handlePayAcceptedBid(tx)} disabled={busyId === tx.id} className="text-xs py-2">
                        Pay with Wallet
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
      )}

      {/* Notifications */}
      {(wallet?.notifications || []).length > 0 && (
        <Card className="space-y-2">
          <h3 className="font-display text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            🔔 Wallet Alerts &amp; Confirmations
          </h3>
          <div className="space-y-1.5">
            {wallet.notifications.slice(0, 4).map(n => (
              <div key={n.id} className="flex items-center justify-between text-xs rounded-xl px-3 py-2"
                style={{ background: 'var(--surface-muted)', color: 'var(--text-secondary)' }}>
                <span>{n.message}</span>
                <span style={{ color: 'var(--text-muted)' }}>{new Date(n.createdAt).toLocaleTimeString('en-IN')}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Ledger History */}
      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            📜 Wallet Ledger &amp; Receipts
          </h3>
          <Badge tone="info"><ShieldCheck className="h-3.5 w-3.5" /> HMAC Verified</Badge>
        </div>

        {loading ? (
          <p className="text-sm py-6 text-center" style={{ color: 'var(--text-muted)' }}>Loading wallet ledger…</p>
        ) : ledger.length === 0 ? (
          <EmptyState
            title="No wallet transactions yet"
            body="Funding is optional until you pay for a bid or crop purchase. Click 'Add Funds' to test the Sandbox payment flow."
            action={<Button onClick={() => setShowAddFunds(true)}><Plus className="h-4 w-4" /> Add Sandbox Funds</Button>}
          />
        ) : (
          <div className="space-y-2">
            {ledger.map(entry => {
              const rcpt = receipts.find(r => r.receiptId === entry.receiptId)
              return (
                <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5"
                  style={{ background: 'var(--surface-raised)', borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full"
                      style={{
                        background: entry.type === 'credit' ? 'var(--success-soft)' : 'var(--danger-soft)',
                        color: entry.type === 'credit' ? 'var(--success-text)' : 'var(--danger-text)',
                      }}>
                      {entry.type === 'credit' ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                    </div>
                    <div>
                      <p className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>{entry.note}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {entry.method} · {new Date(entry.createdAt).toLocaleString('en-IN')} · Bal: ₹{entry.balanceAfter.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-bold ks-price"
                      style={{ color: entry.type === 'credit' ? 'var(--success-text)' : 'var(--danger-text)' }}>
                      {entry.type === 'credit' ? '+' : '-'}₹{entry.amount.toLocaleString('en-IN')}
                    </span>
                    {rcpt && (
                      <Button variant="ghost" className="text-xs py-1.5 px-2.5" onClick={() => setActiveReceipt(rcpt)}>
                        <Receipt className="h-3.5 w-3.5" /> Receipt
                      </Button>
                    )}
                    {entry.type === 'debit' && !entry.refunded && (
                      <Button variant="secondary" className="text-xs py-1.5 px-2.5" onClick={() => handleRefund(entry.id)} disabled={busyId === entry.id}>
                        <RotateCcw className="h-3.5 w-3.5" /> Refund
                      </Button>
                    )}
                    {entry.refunded && <Badge tone="info" icon={false}>Refunded</Badge>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      <AnimatePresence>
        {showAddFunds && <AddFundsModal onClose={() => setShowAddFunds(false)} onSuccess={loadWallet} />}
      </AnimatePresence>
      <ReceiptModal receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  )
}
