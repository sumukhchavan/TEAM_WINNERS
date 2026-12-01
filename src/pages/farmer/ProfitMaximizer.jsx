/**
 * AI Farmer Profit Maximizer
 * Compares actual net profit across bids considering transport, packaging, wastage, buyer reliability.
 * NEW PAGE — does not modify existing Profit.jsx
 */
import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine,
} from 'recharts'
import { useApp } from '../../context/AppContext'
import { Card, Button, Input, Field, Select, PageTitle, Kpi } from '../../components/ui'
import { CROPS } from '../../data/catalog'
import { speak } from '../../lib/speech'

// Demo buyer bids with metadata
const DEMO_BIDS = [
  {
    id: 'bd-1',
    buyerName: 'Suresh Agrotech Pvt Ltd',
    location: 'Hubballi Industrial Area',
    district: 'Dharwad',
    distanceKm: 12,
    bidPrice: 4720,
    qty: 25,
    deliveryTerms: 'Buyer picks up at farm gate',
    paymentMode: 'UPI within 24 hrs',
    trustScore: 94,
    transactions: 148,
    cancellations: 2,
    verified: true,
  },
  {
    id: 'bd-2',
    buyerName: 'Kalyan Dal Mill',
    location: 'Gadag Road, Hubballi',
    district: 'Dharwad',
    distanceKm: 18,
    bidPrice: 4800,
    qty: 25,
    deliveryTerms: 'Farmer delivers to mill',
    paymentMode: 'NEFT within 48 hrs',
    trustScore: 78,
    transactions: 63,
    cancellations: 8,
    verified: true,
  },
  {
    id: 'bd-3',
    buyerName: 'Malaprabha Fresh Exports',
    location: 'APMC Belagavi',
    district: 'Belagavi',
    distanceKm: 76,
    bidPrice: 4950,
    qty: 25,
    deliveryTerms: 'Farmer delivers to Belagavi APMC',
    paymentMode: 'Cheque within 7 days',
    trustScore: 65,
    transactions: 22,
    cancellations: 5,
    verified: false,
  },
]

const TRANSPORT_RATE_PER_KM_PER_Q = 0.8   // ₹/km/quintal
const PACKAGING_PER_Q = 35                 // ₹/quintal
const WASTAGE_RATES = { 'A+': 0.01, A: 0.02, 'B+': 0.03, B: 0.05, C: 0.08 }

function calcNetProfit(bid, qty, quality) {
  const wastage = WASTAGE_RATES[quality] || 0.02
  const effectiveQty = qty * (1 - wastage)
  const grossRevenue = effectiveQty * bid.bidPrice
  const transportCost = bid.distanceKm * qty * TRANSPORT_RATE_PER_KM_PER_Q
  const packagingCost = qty * PACKAGING_PER_Q
  const reliabilityDiscount = bid.trustScore < 70 ? grossRevenue * 0.03 : bid.trustScore < 85 ? grossRevenue * 0.01 : 0
  const net = grossRevenue - transportCost - packagingCost - reliabilityDiscount
  return {
    gross: Math.round(grossRevenue),
    transport: Math.round(transportCost),
    packaging: Math.round(packagingCost),
    reliabilityRisk: Math.round(reliabilityDiscount),
    net: Math.round(net),
    perQ: Math.round(net / qty),
    effectiveQty: Math.round(effectiveQty * 10) / 10,
    wastageKg: Math.round(wastage * qty * 100),
  }
}

function TrustBadge({ score }) {
  const color = score >= 90 ? 'bg-green-100 text-green-700' : score >= 75 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
  const label = score >= 90 ? '⭐ Excellent' : score >= 75 ? '👍 Good' : '⚠️ Caution'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${color}`}>
      {label} ({score}%)
    </span>
  )
}

export default function ProfitMaximizer() {
  const { lang, notify, persist, data } = useApp()
  const [qty, setQty] = useState(25)
  const [quality, setQuality] = useState('A')
  const [crop, setCrop] = useState('soybean')
  const [bids, setBids] = useState(DEMO_BIDS)
  const [accepted, setAccepted] = useState(null)
  const [showDetail, setShowDetail] = useState(null)

  const analyses = useMemo(() =>
    bids.map(bid => ({ ...bid, ...calcNetProfit(bid, qty, quality) }))
      .sort((a, b) => b.net - a.net),
    [bids, qty, quality]
  )

  const best = analyses[0]

  const chartData = analyses.map(a => ({
    name: a.buyerName.split(' ')[0] + '\n₹' + a.bidPrice,
    'Gross Revenue': a.gross,
    'Transport Cost': -a.transport,
    'Packaging': -a.packaging,
    'Reliability Risk': -a.reliabilityRisk,
    net: a.net,
    id: a.id,
  }))

  const acceptBid = (bid) => {
    setAccepted(bid.id)
    const pts = (data?.farmerPoints || 0) + 100
    persist({ farmerPoints: pts })
    notify(`✅ Bid accepted from ${bid.buyerName}! Net profit: ₹${bid.net.toLocaleString('en-IN')} · +100 reward points`)
    speak(`Bid accepted from ${bid.buyerName.split(' ')[0]}. Your net profit is ₹${bid.net.toLocaleString('en-IN')}. 100 reward points credited.`, lang)
  }

  return (
    <div>
      <PageTitle
        title="🧠 AI Profit Maximizer"
        subtitle="Don't just accept the highest bid — see your REAL net profit after all costs and buyer risk."
      />

      {/* Controls */}
      <Card className="mb-6">
        <h3 className="mb-3 font-display text-lg text-ink dark:text-rice">Your Produce Details</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Crop">
            <Select value={crop} onChange={e => setCrop(e.target.value)}>
              {CROPS.map(c => <option key={c.id} value={c.id}>{c.name.en}</option>)}
            </Select>
          </Field>
          <Field label="Quantity (quintals)">
            <Input type="number" value={qty} onChange={e => setQty(Number(e.target.value))} />
          </Field>
          <Field label="Quality Grade">
            <Select value={quality} onChange={e => setQuality(e.target.value)}>
              {['A+', 'A', 'B+', 'B', 'C'].map(q => <option key={q} value={q}>{q}</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-3 rounded-lg bg-mist/50 p-3 text-xs text-muted dark:bg-stone-800">
          📊 Cost assumptions: Transport ₹{TRANSPORT_RATE_PER_KM_PER_Q}/km/q · Packaging ₹{PACKAGING_PER_Q}/q · Wastage {(WASTAGE_RATES[quality] * 100).toFixed(0)}% for Grade {quality}
        </div>
      </Card>

      {/* AI Recommendation Banner */}
      <motion.div
        initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
        className="mb-6 rounded-2xl bg-gradient-to-r from-paddy-deep to-paddy p-5 text-rice"
      >
        <div className="flex items-start gap-3">
          <span className="text-3xl">🤖</span>
          <div>
            <p className="font-display text-lg">AI Recommendation: Accept {best?.buyerName}</p>
            <p className="mt-1 text-sm text-rice/80">
              Although {analyses[analyses.length-1]?.buyerName?.split(' ')[0]} offers the highest bid (₹{analyses[analyses.length-1]?.bidPrice}/q), 
              after {analyses[analyses.length-1]?.distanceKm}km transport cost (₹{analyses[analyses.length-1]?.transport?.toLocaleString('en-IN')}), 
              {analyses[analyses.length-1]?.trustScore < 85 ? ' payment reliability risk,' : ''} your net profit is 
              ₹{analyses[analyses.length-1]?.net?.toLocaleString('en-IN')} — 
              <strong className="text-turmeric"> ₹{(best?.net - analyses[analyses.length-1]?.net)?.toLocaleString('en-IN')} LESS</strong> than {best?.buyerName?.split(' ')[0]}'s offer.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Comparison Chart */}
      <Card className="mb-6">
        <h3 className="mb-3 font-semibold text-ink dark:text-rice">Net Profit Comparison (₹)</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={analyses} margin={{ top: 5, right: 10, bottom: 5, left: 10 }}>
            <XAxis dataKey="buyerName" tick={{ fontSize: 11 }} tickFormatter={v => v.split(' ')[0]} />
            <YAxis tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => `₹${Number(v).toLocaleString('en-IN')}`} />
            <Bar dataKey="net" radius={[6, 6, 0, 0]} name="Net Profit">
              {analyses.map((a, i) => (
                <Cell key={a.id} fill={i === 0 ? '#1b6b3a' : i === 1 ? '#d97706' : '#dc2626'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Bid Cards */}
      <div className="space-y-4">
        {analyses.map((bid, rank) => {
          const isAccepted = accepted === bid.id
          const isBest = rank === 0
          return (
            <motion.div
              key={bid.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: rank * 0.1 }}
            >
              <Card className={`relative ${isBest ? 'ring-2 ring-paddy' : ''} ${isAccepted ? 'ring-2 ring-green-500' : ''}`}>
                {isBest && !isAccepted && (
                  <span className="absolute -top-3 left-4 rounded-full bg-paddy px-3 py-0.5 text-xs font-bold text-white">
                    🏆 AI RECOMMENDS
                  </span>
                )}
                {isAccepted && (
                  <span className="absolute -top-3 left-4 rounded-full bg-green-500 px-3 py-0.5 text-xs font-bold text-white">
                    ✅ ACCEPTED
                  </span>
                )}

                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-lg text-ink dark:text-rice">
                      #{rank + 1} · {bid.buyerName}
                    </h3>
                    <p className="text-sm text-muted">📍 {bid.location} · {bid.distanceKm} km away</p>
                    <div className="mt-1 flex flex-wrap gap-2">
                      <TrustBadge score={bid.trustScore} />
                      {bid.verified && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">✓ Verified</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted">Bid Price</p>
                    <p className="font-display text-2xl text-ink dark:text-rice">₹{bid.bidPrice.toLocaleString('en-IN')}/q</p>
                  </div>
                </div>

                {/* Cost Breakdown */}
                <div className="mb-3 grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
                  {[
                    { label: 'Gross Revenue', value: bid.gross, color: 'text-green-600' },
                    { label: 'Transport Cost', value: -bid.transport, color: 'text-red-500' },
                    { label: 'Packaging', value: -bid.packaging, color: 'text-orange-500' },
                    { label: 'Reliability Risk', value: -bid.reliabilityRisk, color: 'text-yellow-600' },
                  ].map(item => (
                    <div key={item.label} className="rounded-lg bg-mist/40 p-2 dark:bg-stone-800">
                      <p className="text-[10px] text-muted">{item.label}</p>
                      <p className={`font-semibold ${item.color}`}>
                        {item.value >= 0 ? '+' : ''}₹{Math.abs(item.value).toLocaleString('en-IN')}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Net Profit */}
                <div className={`flex items-center justify-between rounded-xl p-3 ${isBest ? 'bg-paddy-soft dark:bg-paddy/20' : 'bg-mist/50 dark:bg-stone-800'}`}>
                  <div>
                    <p className="text-xs text-muted">{bid.paymentMode} · {bid.deliveryTerms}</p>
                    <p className="mt-1 text-sm font-semibold text-ink dark:text-rice">
                      NET PROFIT: <span className={isBest ? 'text-paddy' : 'text-ink dark:text-rice'}>
                        ₹{bid.net.toLocaleString('en-IN')} (₹{bid.perQ}/q)
                      </span>
                    </p>
                  </div>
                  {!accepted && (
                    <Button variant={isBest ? 'primary' : 'ghost'} onClick={() => acceptBid(bid)}>
                      {isBest ? '✅ Accept (Best)' : 'Accept'}
                    </Button>
                  )}
                </div>
              </Card>
            </motion.div>
          )
        })}
      </div>

      {/* Wastage Info */}
      <Card className="mt-6 text-sm text-muted">
        <p className="font-semibold text-ink dark:text-rice">📋 Assumptions</p>
        <ul className="mt-2 space-y-1">
          <li>• Wastage: {(WASTAGE_RATES[quality] * 100).toFixed(0)}% for Grade {quality} → effective qty {analyses[0]?.effectiveQty}q of {qty}q</li>
          <li>• Transport: ₹{TRANSPORT_RATE_PER_KM_PER_Q}/km/q (variable by distance)</li>
          <li>• Packaging: ₹{PACKAGING_PER_Q}/quintal (standard jute bags)</li>
          <li>• Reliability risk: 3% discount for TrustScore &lt;70, 1% for 70–85, 0% for 85+</li>
          <li>• All figures are estimates. Actual costs may vary.</li>
        </ul>
      </Card>
    </div>
  )
}

