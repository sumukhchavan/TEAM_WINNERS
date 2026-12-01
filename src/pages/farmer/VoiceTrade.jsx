/**
 * Kannada Voice-to-Trade, Spoilage Early Warning, Negotiation Copilot & Unified Agentic AI
 * Covers Requirements #8, #9, #10, #11, #16, and #20 (End-to-End Hackathon Demo).
 * NEW PAGE — does not modify existing files.
 */
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mic, Volume2, CheckCircle2, AlertTriangle, Sparkles, ShieldCheck,
  MessageSquare, Truck, Award, Wallet, ArrowRight, Bot,
} from 'lucide-react'
import { Card, Button, Input, Field, Select, PageTitle, Kpi } from '../../components/ui'
import { useApp } from '../../context/AppContext'
import { speak, listenOnce } from '../../lib/speech'

// 22 Constitutionally Scheduled Indian Languages architecture
const SCHEDULED_22_LANGUAGES = [
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)', active: true },
  { code: 'hi', name: 'Hindi (हिन्दी)', active: true },
  { code: 'en', name: 'English', active: true },
  { code: 'mr', name: 'Marathi (मराठी)', active: true },
  { code: 'ta', name: 'Tamil (தமிழ்)', active: true },
  { code: 'te', name: 'Telugu (తెలుగు)', active: true },
  { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)', active: true },
  { code: 'bn', name: 'Bengali (বাংলা)', active: false },
  { code: 'gu', name: 'Gujarati (ગુજરાતી)', active: false },
  { code: 'ml', name: 'Malayalam (മലയാളം)', active: false },
  { code: 'or', name: 'Odia (ଓଡ଼ିଆ)', active: false },
  { code: 'as', name: 'Assamese (অসমীয়া)', active: false },
  { code: 'ur', name: 'Urdu (اردو)', active: false },
  { code: 'ks', name: 'Kashmiri (कॉशुर)', active: false },
  { code: 'kok', name: 'Konkani (कोंकणी)', active: false },
  { code: 'mai', name: 'Maithili (मैथिली)', active: false },
  { code: 'mni', name: 'Manipuri (মৈতৈলোন্)', active: false },
  { code: 'ne', name: 'Nepali (नेपाली)', active: false },
  { code: 'sa', name: 'Sanskrit (संस्कृतम्)', active: false },
  { code: 'sat', name: 'Santali (ᱥᱟᱱᱛᱟᱲᱤ)', active: false },
  { code: 'sd', name: 'Sindhi (سنڌي)', active: false },
  { code: 'doi', name: 'Dogri (डोगरी)', active: false },
  { code: 'brx', name: 'Bodo (बड़ो)', active: false },
]

const AGENT_PIPELINE = [
  { id: 'voice', name: 'Voice Assistant Agent', desc: 'Speech-to-Text & Kannada Intent Extraction' },
  { id: 'listing', name: 'Crop Listing Agent', desc: 'Structured Lot & Spoilage Urgency Check' },
  { id: 'quality', name: 'Quality Assessment Agent', desc: 'Indicative Grade & Wastage Estimation' },
  { id: 'discovery', name: 'Buyer Discovery Agent', desc: 'Matches 3 Nearby Verified Buyers' },
  { id: 'market', name: 'Market Intelligence Agent', desc: 'Mandi Price Benchmark & Trend' },
  { id: 'profit', name: 'Profit Optimization Agent', desc: 'Net Return After Freight & Risk' },
  { id: 'negotiation', name: 'Negotiation Agent', desc: 'Counteroffer Draft in Kannada/English' },
  { id: 'logistics', name: 'Logistics Agent', desc: 'Post-Sale Vehicle & Shared Dispatch' },
]

function parseKannadaTradeIntent(text) {
  const lower = text.toLowerCase()
  let crop = 'tomato'
  if (/ಟೊಮೇಟೊ|ಟೊಮ್ಯಾಟೊ|tomato|tamatar/.test(lower)) crop = 'tomato'
  else if (/ಈರುಳ್ಳಿ|onion|pyaz/.test(lower)) crop = 'onion'
  else if (/ಸೋಯಾಬೀನ್|soybean/.test(lower)) crop = 'soybean'
  else if (/ಕಡಲೆ|chana/.test(lower)) crop = 'chana'
  else if (/ಹತ್ತಿ|cotton/.test(lower)) crop = 'cotton'

  const numMatch = text.match(/(\d+)/)
  const qtyKg = numMatch ? Number(numMatch[1]) : 500
  const isQuintal = /ಕ್ವಿಂಟಲ್|quintal|q\b/.test(lower)
  const finalKg = isQuintal ? qtyKg * 100 : qtyKg

  return { crop, qtyKg: finalKg, expectedPricePerQ: crop === 'tomato' ? 1500 : 4600 }
}

const INITIAL_COMPETING_BIDS = [
  {
    id: 'eb-1',
    buyerId: 'by-1',
    buyerName: 'Suresh Agrotech Pvt Ltd',
    distanceKm: 12,
    pricePerQ: 1580,
    trustScore: 95,
    txns: 148,
    pickup: true,
    freightCost: 0,
    payment: 'UPI Instant',
  },
  {
    id: 'eb-2',
    buyerId: 'by-2',
    buyerName: 'Gadag Fresh Wholesale',
    distanceKm: 58,
    pricePerQ: 1680,
    trustScore: 89,
    txns: 92,
    pickup: false,
    freightCost: 290,
    payment: 'NEFT 24h',
  },
  {
    id: 'eb-3',
    buyerId: 'by-3',
    buyerName: 'Malaprabha Exports',
    distanceKm: 76,
    pricePerQ: 1420,
    trustScore: 71,
    txns: 19,
    pickup: false,
    freightCost: 380,
    payment: 'Cheque 7d',
  },
]

export default function VoiceTrade() {
  const { data, persist, notify } = useApp()
  const [selectedLang, setSelectedLang] = useState('kn')
  const [transcript, setTranscript] = useState('ನನ್ನ ಬಳಿ 500 ಕೆಜಿ ಟೊಮೇಟೊ ಇದೆ. ಮಾರಾಟಕ್ಕೆ ಹಾಕು.')
  const [listening, setListening] = useState(false)
  const [step, setStep] = useState(1) // 1: Voice Input, 2: Confirm Listing & Spoilage, 3: Live Bidding + Profit + Negotiation, 4: Completed
  const [activeAgentIdx, setActiveAgentIdx] = useState(-1)
  const [draft, setDraft] = useState({ crop: 'tomato', qtyKg: 500, quality: 'A', expectedPricePerQ: 1500, harvestDaysAgo: 2, coldStorage: false })
  const [bids, setBids] = useState(INITIAL_COMPETING_BIDS)
  const [counterDraft, setCounterDraft] = useState('')
  const [selectedBidId, setSelectedBidId] = useState('eb-1')
  const [counterSent, setCounterSent] = useState(false)
  const [txComplete, setTxComplete] = useState(null)

  const buyerWalletBalance = data?.buyerWallet?.balance ?? 50000
  const farmerPoints = (data?.farmerPoints || 0) + 215

  // Spoilage urgency calculation (Requirement #11)
  const spoilageRisk = draft.crop === 'tomato' && !draft.coldStorage
    ? draft.harvestDaysAgo >= 2
      ? { level: 'HIGH URGENCY', color: 'text-red-600 bg-red-50 border-red-200', hoursLeft: 36, msg: 'Tomatoes harvested 2 days ago without cold storage. Rain forecast in 36h. Priority sale recommended!' }
      : { level: 'MODERATE', color: 'text-amber-600 bg-amber-50 border-amber-200', hoursLeft: 72, msg: 'Sell within 72 hours for Grade A freshness.' }
    : { level: 'LOW', color: 'text-green-700 bg-green-50 border-green-200', hoursLeft: 240, msg: 'Good shelf life remaining.' }

  const handleVoiceCapture = async () => {
    setListening(true)
    try {
      const spoken = await listenOnce(selectedLang)
      if (spoken) setTranscript(spoken)
    } catch {
      notify('Microphone unavailable — using Kannada sample command.')
    } finally {
      setListening(false)
    }
  }

  const runAgenticPipeline = () => {
    const parsed = parseKannadaTradeIntent(transcript)
    setDraft(d => ({ ...d, ...parsed }))
    setActiveAgentIdx(0)

    let idx = 0
    const timer = setInterval(() => {
      idx += 1
      if (idx >= AGENT_PIPELINE.length) {
        clearInterval(timer)
        setStep(2)
        speak(
          selectedLang === 'kn'
            ? `ನಿಮ್ಮ ${parsed.qtyKg} ಕೆಜಿ ಟೊಮೇಟೊ ಮಾರಾಟ ಪಟ್ಟಿ ಸಿದ್ಧವಾಗಿದೆ. ದಯವಿಟ್ಟು ಖಚಿತಪಡಿಸಿ.`
            : `Your listing for ${parsed.qtyKg} kg ${parsed.crop} is ready. Please confirm.`,
          selectedLang
        )
      } else {
        setActiveAgentIdx(idx)
      }
    }, 350)
  }

  const confirmListingAndStartBidding = () => {
    setStep(3)
    notify('✅ Listing live! 3 verified buyers matched and bidding.')
    // Simulate a live competing bid bump after 2.5s
    setTimeout(() => {
      setBids(prev => prev.map(b => b.id === 'eb-1' ? { ...b, pricePerQ: 1640 } : b))
      notify('🔔 Live Bid Update: Suresh Agrotech raised bid to ₹1,640/q!')
    }, 2500)
  }

  const qtyQ = draft.qtyKg / 100
  const rankedBids = bids.map(b => {
    const gross = Math.round(qtyQ * b.pricePerQ)
    const packaging = Math.round(qtyQ * 35)
    const riskPenalty = b.trustScore < 75 ? Math.round(gross * 0.03) : 0
    const netProfit = gross - b.freightCost - packaging - riskPenalty
    return { ...b, gross, packaging, riskPenalty, netProfit }
  }).sort((a, b) => b.netProfit - a.netProfit)

  const bestOffer = rankedBids[0]

  const generateNegotiationMsg = (bid) => {
    const targetPrice = Math.max(bid.pricePerQ + 80, 1700)
    const msg = selectedLang === 'kn'
      ? `ನಮಸ್ಕಾರ ${bid.buyerName}, ನನ್ನ ಬಳಿ ಉತ್ತಮ ದರ್ಜೆಯ ${draft.qtyKg} ಕೆಜಿ ಟೊಮೇಟೊ ಇದೆ. ಮಾರುಕಟ್ಟೆ ದರ ₹1,680 ಇರುವುದರಿಂದ ₹${targetPrice}/ಕ್ವಿಂಟಾಲ್ ದರಕ್ಕೆ ಖರೀದಿಸಲು ವಿನಂತಿ.`
      : `Hello ${bid.buyerName}, my ${draft.qtyKg} kg Grade ${draft.quality} ${draft.crop} is freshly harvested. Given current mandi demand, I propose a counteroffer of ₹${targetPrice}/q.`
    setCounterDraft(msg)
  }

  const completeTransaction = (offer) => {
    const totalValue = offer.gross
    persist({
      farmerPoints: (data?.farmerPoints || 0) + 100,
      buyerWallet: { balance: Math.max(0, buyerWalletBalance - totalValue) },
    })
    setTxComplete({
      offer,
      totalValue,
      pointsEarned: 100,
      newFarmerPoints: farmerPoints + 100,
      newBuyerWallet: Math.max(0, buyerWalletBalance - totalValue),
      txId: `TXN-${Date.now().toString().slice(-6)}`,
    })
    setStep(4)
    notify(`🎉 Deal closed with ${offer.buyerName}! +100 Reward Points credited.`)
    speak(
      selectedLang === 'kn'
        ? `ಅಭಿನಂದನೆಗಳು! ${offer.buyerName} ಅವರೊಂದಿಗೆ ವ್ಯಾಪಾರ ಪೂರ್ಣಗೊಂಡಿದೆ. 100 ರಿವಾರ್ಡ್ ಪಾಯಿಂಟ್‌ಗಳು ಜಮೆಯಾಗಿವೆ.`
        : `Congratulations! Transaction complete. 100 reward points credited.`,
      selectedLang
    )
  }

  return (
    <div>
      <PageTitle
        title="🎙️ Kannada Voice-to-Trade & Unified AI Flow"
        subtitle="End-to-end agentic trading: Speak in Kannada → AI Listing → Spoilage Check → 3-Buyer Live Bidding → Profit Maximizer → Wallet & Rewards."
      />

      {/* Top KPIs */}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Demo Stage" value={`Step ${step}/4`} hint={step === 4 ? 'Transaction Complete' : 'Interactive Flow'} />
        <Kpi label="Farmer Rewards" value={`${txComplete ? txComplete.newFarmerPoints : farmerPoints} pts`} hint={txComplete ? '+100 pts earned!' : 'Gold tier at 500'} />
        <Kpi label="Buyer Wallet" value={`₹${(txComplete ? txComplete.newBuyerWallet : buyerWalletBalance).toLocaleString('en-IN')}`} hint="Auto-updates on trade" />
        <Kpi label="Language Support" value="22 Scheduled" hint="Kannada Priority + Bhashini" />
      </div>

      {/* 22 Scheduled Languages Pill Strip */}
      <Card className="mb-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
          🌐 Multilingual Architecture (22 Scheduled Indian Languages · Bhashini / Whisper Ready)
        </p>
        <div className="flex flex-wrap gap-1.5">
          {SCHEDULED_22_LANGUAGES.map(l => (
            <button
              key={l.code}
              onClick={() => l.active && setSelectedLang(l.code)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                selectedLang === l.code
                  ? 'bg-paddy text-white'
                  : l.active
                    ? 'bg-paddy-soft text-paddy hover:bg-paddy/20'
                    : 'bg-mist/60 text-muted opacity-70'
              }`}
            >
              {l.name} {l.active ? '●' : ''}
            </button>
          ))}
        </div>
      </Card>

      {/* STEP 1: KANNADA VOICE INPUT */}
      <Card className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl text-ink dark:text-rice">1. Voice-First Trade Command (Kannada Priority)</h2>
          <Button variant="ghost" onClick={() => speak(transcript, selectedLang)}>
            <Volume2 className="h-4 w-4" /> Read Aloud
          </Button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            value={transcript}
            onChange={e => setTranscript(e.target.value)}
            placeholder="Speak or type in Kannada..."
            className="flex-1 text-base"
          />
          <Button variant={listening ? 'danger' : 'gold'} onClick={handleVoiceCapture}>
            <Mic className="h-4 w-4" /> {listening ? 'Listening...' : 'Speak Kannada'}
          </Button>
          <Button onClick={runAgenticPipeline}>
            <Sparkles className="h-4 w-4" /> Run AI Agents
          </Button>
        </div>

        {/* Agentic AI Pipeline Visualization (Requirement #16) */}
        {activeAgentIdx >= 0 && (
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {AGENT_PIPELINE.map((ag, i) => {
              const done = i <= activeAgentIdx
              return (
                <div
                  key={ag.id}
                  className={`rounded-lg border p-2.5 text-xs transition ${
                    done ? 'border-paddy bg-paddy-soft/40 text-ink dark:text-rice' : 'border-paddy/10 opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Bot className={`h-3.5 w-3.5 ${done ? 'text-paddy' : 'text-muted'}`} />
                    {ag.name}
                    {done && <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-green-600" />}
                  </div>
                  <p className="mt-1 text-[11px] text-muted">{ag.desc}</p>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* STEP 2: AI PREPARED LISTING + SPOILAGE WARNING + CONFIRMATION */}
      {step >= 2 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="mb-6">
            <h2 className="mb-3 font-display text-xl text-ink dark:text-rice">2. AI-Prepared Listing & Spoilage Early Warning</h2>

            {/* Spoilage Alert */}
            <div className={`mb-4 flex items-start gap-3 rounded-xl border p-3 ${spoilageRisk.color}`}>
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="text-sm">
                <p className="font-bold">Spoilage Early Warning: {spoilageRisk.level} (~{spoilageRisk.hoursLeft}h window)</p>
                <p>{spoilageRisk.msg}</p>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <Field label="Extracted Crop">
                <Input value={draft.crop.toUpperCase()} readOnly />
              </Field>
              <Field label="Extracted Quantity (kg)">
                <Input type="number" value={draft.qtyKg} onChange={e => setDraft(d => ({ ...d, qtyKg: Number(e.target.value) }))} />
              </Field>
              <Field label="AI Quality Grade">
                <Select value={draft.quality} onChange={e => setDraft(d => ({ ...d, quality: e.target.value }))}>
                  <option value="A+">A+ (Indicative)</option>
                  <option value="A">A (Indicative)</option>
                  <option value="B+">B+ (Indicative)</option>
                </Select>
              </Field>
              <Field label="Min Expected Price (₹/q)">
                <Input type="number" value={draft.expectedPricePerQ} onChange={e => setDraft(d => ({ ...d, expectedPricePerQ: Number(e.target.value) }))} />
              </Field>
            </div>

            {step === 2 && (
              <div className="mt-4 flex justify-end">
                <Button variant="gold" onClick={confirmListingAndStartBidding}>
                  ✅ Confirm & Publish to 3 Matched Buyers <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </Card>
        </motion.div>
      )}

      {/* STEP 3: 3 BUYERS LIVE BIDDING + PROFIT MAXIMIZER + NEGOTIATION COPILOT */}
      {step >= 3 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="mb-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl text-ink dark:text-rice">3. Live 3-Buyer Bidding, Profit Comparison & Negotiation Copilot</h2>
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-600">● LIVE EXCHANGE</span>
            </div>

            <div className="space-y-3">
              {rankedBids.map((b, idx) => (
                <div
                  key={b.id}
                  onClick={() => setSelectedBidId(b.id)}
                  className={`cursor-pointer rounded-xl border p-4 transition ${
                    idx === 0 ? 'border-paddy bg-paddy-soft/30 ring-1 ring-paddy' : 'border-paddy/15'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg">{b.buyerName}</span>
                        {idx === 0 && <span className="rounded-full bg-paddy px-2 py-0.5 text-[10px] font-bold text-white">AI BEST NET PROFIT</span>}
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          <ShieldCheck className="h-3 w-3" /> TrustScore {b.trustScore}/100 ({b.txns} txns)
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        Distance: {b.distanceKm} km · {b.pickup ? 'Free Farm Pickup' : `Freight -₹${b.freightCost}`} · Packaging -₹{b.packaging} · {b.payment}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-muted">Bid: ₹{b.pricePerQ}/q (Gross ₹{b.gross.toLocaleString('en-IN')})</p>
                      <p className="font-display text-2xl text-paddy">Net: ₹{b.netProfit.toLocaleString('en-IN')}</p>
                    </div>
                  </div>

                  {step === 3 && (
                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <Button variant="ghost" onClick={(e) => { e.stopPropagation(); generateNegotiationMsg(b) }}>
                        <MessageSquare className="h-4 w-4" /> AI Counteroffer
                      </Button>
                      <Button variant={idx === 0 ? 'primary' : 'gold'} onClick={(e) => { e.stopPropagation(); completeTransaction(b) }}>
                        ✅ Accept Offer (₹{b.netProfit.toLocaleString('en-IN')} Net)
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* AI Negotiation Copilot Box */}
            {counterDraft && step === 3 && (
              <div className="mt-4 rounded-xl border border-turmeric bg-amber-50/60 p-4 dark:bg-stone-800">
                <p className="mb-2 text-xs font-bold uppercase text-amber-800 dark:text-turmeric">
                  🤝 AI Negotiation Copilot (Farmer Approval Required)
                </p>
                <textarea
                  rows={3}
                  value={counterDraft}
                  onChange={e => setCounterDraft(e.target.value)}
                  className="w-full rounded-lg border border-paddy/20 bg-white p-2.5 text-sm text-ink dark:bg-stone-900 dark:text-rice"
                />
                <div className="mt-2 flex items-center justify-between">
                  <Button variant="ghost" onClick={() => speak(counterDraft, selectedLang)}>
                    <Volume2 className="h-4 w-4" /> Listen
                  </Button>
                  <Button
                    variant="gold"
                    onClick={() => {
                      setCounterSent(true)
                      notify('📨 Approved counteroffer sent to buyer!')
                    }}
                  >
                    {counterSent ? '✓ Counteroffer Sent' : 'Approve & Send Counteroffer'}
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </motion.div>
      )}

      {/* STEP 4: COMPLETED TRANSACTION, REWARDS & WALLET SETTLEMENT */}
      {step === 4 && txComplete && (
        <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="border-2 border-green-500 bg-green-50/40 dark:bg-green-900/10">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-8 w-8 text-green-600" />
              <div>
                <h2 className="font-display text-2xl text-green-700 dark:text-green-400">
                  End-to-End Trade Completed! ({txComplete.txId})
                </h2>
                <p className="text-sm text-muted">
                  Sold {draft.qtyKg} kg {draft.crop} to {txComplete.offer.buyerName} · Net Profit ₹{txComplete.offer.netProfit.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-stone-900">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Award className="h-4 w-4 text-turmeric" /> Farmer Rewards</p>
                <p className="mt-1 font-display text-xl text-paddy">+{txComplete.pointsEarned} pts Credited</p>
                <p className="text-xs text-muted">New Balance: {txComplete.newFarmerPoints} pts</p>
              </div>
              <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-stone-900">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Wallet className="h-4 w-4 text-paddy" /> Buyer Prepaid Wallet</p>
                <p className="mt-1 font-display text-xl text-chilli">-₹{txComplete.totalValue.toLocaleString('en-IN')}</p>
                <p className="text-xs text-muted">Remaining: ₹{txComplete.newBuyerWallet.toLocaleString('en-IN')}</p>
              </div>
              <div className="rounded-xl bg-white p-3 shadow-sm dark:bg-stone-900">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Truck className="h-4 w-4 text-blue-600" /> AI Logistics</p>
                <p className="mt-1 font-display text-xl text-ink dark:text-rice">
                  {txComplete.offer.pickup ? 'Buyer Farm Pickup' : 'Tata Ace Dispatched'}
                </p>
                <p className="text-xs text-muted">Distance: {txComplete.offer.distanceKm} km</p>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <Button variant="ghost" onClick={() => { setStep(1); setActiveAgentIdx(-1); setTxComplete(null); setCounterDraft(''); setCounterSent(false) }}>
                Run Demo Again
              </Button>
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  )
}

