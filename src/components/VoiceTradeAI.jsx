/**
 * VoiceTradeAI.jsx — Floating Voice + Text AI agent for KisanSetu farmers
 * -------------------------------------------------------------------------
 * - Floating mic FAB (bottom-right, above AIAssistant)
 * - Chat panel with message history
 * - Web Speech API for STT; speechSynthesis for TTS
 * - Confirmation step for all write operations
 * - Calls POST /api/voice/command on the Express server
 */

import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { speak, listenOnce, canSpeak, canListen, LANG_BCP } from '../lib/speech'
import { Mic, MicOff, X, Send, ChevronDown, Loader2, CheckCircle, XCircle, MessageCircle } from 'lucide-react'

// ── API base ─────────────────────────────────────────────────────────────────
const VITE_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth'
const API_BASE = VITE_API_URL.replace(/\/api\/auth.*$/, '')  // → 'http://localhost:5000'
const VOICE_API = `${API_BASE}/api/voice/command`
const BIDDING_API = `${API_BASE}/api/bidding/auctions`

// ── All 22 Scheduled Indian Languages + English ──────────────────────────────
const VOICE_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'हिन्दी (Hindi)' },
  { code: 'kn-IN', label: 'ಕನ್ನಡ (Kannada)' },
  { code: 'te-IN', label: 'తెలుగు (Telugu)' },
  { code: 'ta-IN', label: 'தமிழ் (Tamil)' },
  { code: 'ml-IN', label: 'മലയാളം (Malayalam)' },
  { code: 'mr-IN', label: 'मराठी (Marathi)' },
  { code: 'bn-IN', label: 'বাংলা (Bengali)' },
  { code: 'gu-IN', label: 'ગુજરાતી (Gujarati)' },
  { code: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)' },
  { code: 'or-IN', label: 'ଓଡ଼ିଆ (Odia)' },
  { code: 'as-IN', label: 'অসমীয়া (Assamese)' },
  { code: 'ur-IN', label: 'اردو (Urdu)' },
  { code: 'ne-IN', label: 'नेपाली (Nepali)' },
  { code: 'kok-IN', label: 'कोंकणी (Konkani)' },
  { code: 'mai-IN', label: 'मैथिली (Maithili)' },
  { code: 'doi-IN', label: 'डोगरी (Dogri)' },
  { code: 'mni-IN', label: 'মৈতৈলোন্ (Manipuri)' },
  { code: 'brx-IN', label: 'बड़ो (Bodo)' },
  { code: 'sat-IN', label: 'ᱥᱟᱱᱛᱟᱲᱤ (Santali)' },
  { code: 'sd-IN', label: 'सिन्धी (Sindhi)' },
  { code: 'ks-IN', label: 'कॉशुर (Kashmiri)' },
  { code: 'sa-IN', label: 'संस्कृतम् (Sanskrit)' },
]

// ── Crop display names ───────────────────────────────────────────────────────
const CROP_NAMES = {
  wheat:'Wheat', rice:'Rice', maize:'Maize', bajra:'Bajra', jowar:'Jowar',
  moong:'Moong', toor:'Toor Dal', chana:'Chana', urad:'Urad Dal', masoor:'Masoor',
  tomato:'Tomato', onion:'Onion', potato:'Potato', brinjal:'Brinjal', okra:'Okra',
  mango:'Mango', banana:'Banana', apple:'Apple', grapes:'Grapes',
  cotton:'Cotton', sugarcane:'Sugarcane', soybean:'Soybean',
  turmeric:'Turmeric', groundnut:'Groundnut', mustard:'Mustard',
}

// ── Minimal context snapshot (only what AI needs) ────────────────────────────
function buildContext(data, user) {
  if (!data || !user) return {}
  const userCrops = user.crops || []
  return {
    user: { id: user.id, district: user.district, crops: userCrops, name: user.name },
    mandiPrices: (data.mandiPrices || [])
      .filter(p => userCrops.includes(p.cropId) || userCrops.length === 0)
      .slice(0, 25),
    listings: (data.listings || []).filter(l => String(l.farmerId) === String(user.id)),
    contracts: (data.contracts || []).filter(c => String(c.farmerId) === String(user.id)),
    alerts: data.alerts || [],
    buyers: (data.buyers || []).filter(b => b.status === 'approved' || b.verified).slice(0, 10),
    transporters: (data.transporters || []).filter(t => t.available !== false).slice(0, 8),
    weather: data.weather || {},
    msp: data.msp || [],
    mandis: (data.mandis || []).slice(0, 20),
  }
}

// ── Message bubble ───────────────────────────────────────────────────────────
function Bubble({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-2`}>
      <div
        className="max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed"
        style={isUser
          ? { background: 'var(--primary)', color: '#fff', borderBottomRightRadius: 4 }
          : { background: 'var(--surface-2, var(--surface))', color: 'var(--text-primary)', borderBottomLeftRadius: 4, border: '1px solid var(--border)' }
        }
      >
        {msg.action && (
          <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider opacity-70">
            🔧 {msg.action.replace(/_/g, ' ')}
          </span>
        )}
        {msg.text}
        <span className="ml-1 text-[10px] opacity-50">
          {new Date(msg.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  )
}

// ── Listening animation ──────────────────────────────────────────────────────
function ListeningDots() {
  return (
    <div className="flex items-center gap-1 px-3 py-2">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="h-2 w-2 rounded-full"
          style={{
            background: 'var(--primary)',
            animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
          }}
        />
      ))}
      <span className="ml-1 text-xs" style={{ color: 'var(--text-muted)' }}>Listening…</span>
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
export default function VoiceTradeAI() {
  const { user, data, setData, notify, lang } = useApp()
  const nav = useNavigate()

  const [open, setOpen]           = useState(false)
  const [messages, setMessages]   = useState([])  // {id, role, text, action?, time}
  const [input, setInput]         = useState('')
  const [listening, setListening] = useState(false)
  const [loading, setLoading]     = useState(false)
  const [pending, setPending]     = useState(null) // { reply, action, actionData }
  const [transcript, setTranscript] = useState('')
  const [voiceLang, setVoiceLang] = useState(() => LANG_BCP[lang] || 'en-IN')

  const chatEndRef = useRef(null)
  const inputRef   = useRef(null)

  // Sync voiceLang when global app language changes
  useEffect(() => {
    if (LANG_BCP[lang]) setVoiceLang(LANG_BCP[lang])
  }, [lang])

  // ── ALL hooks must come before any conditional return ──────────────────
  const langCode = voiceLang || LANG_BCP[lang] || 'en-IN'
  const shortLang = langCode.split('-')[0]

  // Auto-scroll
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, pending, listening, loading])

  // Focus input on open
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150)
  }, [open])

  // ── Add message ──────────────────────────────────────────────────────────
  function addMsg(role, text, action) {
    setMessages(prev => [...prev, { id: Date.now() + Math.random(), role, text, action, time: Date.now() }])
  }

  // ── Send command to server ───────────────────────────────────────────────
  const sendCommand = useCallback(async (text) => {
    if (!text?.trim()) return
    const trimmed = text.trim()
    addMsg('user', trimmed)
    setInput('')
    setTranscript('')
    setLoading(true)
    setPending(null)

    try {
      const jwtToken = localStorage.getItem('ks:jwt')
      if (!jwtToken) {
        addMsg('ai', 'Please log in first to use Voice Trade AI.')
        return
      }

      const context = buildContext(data, user)

      const res = await fetch(VOICE_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({ text: trimmed, language: langCode, context }),
      })

      const result = await res.json()

      if (!res.ok) {
        const errMsg = result.error || 'Something went wrong. Please try again.'
        addMsg('ai', '⚠️ ' + errMsg)
        if (canSpeak()) speak(errMsg, langCode)
        return
      }

      // Navigate action
      if (result.navigateTo) {
        addMsg('ai', result.reply || `Going to ${result.navigateTo}…`)
        if (canSpeak()) speak(result.reply || 'Opening page', langCode)
        setTimeout(() => nav(result.navigateTo), 300)
        return
      }

      // Confirmation needed
      if (result.needsConfirm && result.action) {
        setPending(result)
        addMsg('ai', result.reply)
        if (canSpeak()) speak(result.reply, langCode, () => {
          // After speaking, listen for confirmation in any Indian language
          if (canListen()) {
            listenOnce(langCode).then(spokenReply => {
              if (spokenReply && /^(yes|haan|ha|confirm|ok|theek|seri|haa|yep|sure|haudu|houdu|sari|avunu|aam|ama|ho|hyan|ji|ಹೌದು|हाँ|ஆம்|అవును|होय|হ্যাঁ)/i.test(spokenReply.trim())) {
                setPending(p => { if (p) executeConfirmed(p); return null })
              }
            }).catch(() => {})
          }
        })
        return
      }

      // Plain reply
      const replyText = result.reply || 'Done!'
      addMsg('ai', replyText)
      if (canSpeak()) speak(replyText, langCode)

    } catch (err) {
      const errMsg = 'Network error. Make sure the KisanSetu server is running.'
      addMsg('ai', '⚠️ ' + errMsg)
    } finally {
      setLoading(false)
    }
  }, [data, user, lang, langCode, nav])

  // ── Execute confirmed write action ───────────────────────────────────────
  async function executeConfirmed(pendingAction) {
    const { action, actionData } = pendingAction
    setPending(null)
    const jwtToken = localStorage.getItem('ks:jwt')

    switch (action) {
      case 'create_listing': {
        const { cropId, pricePerQ, qtyQ, location, harvestDate } = actionData
        const newListing = {
          id: `l-voice-${Date.now()}`,
          farmerId: user.id,
          farmerName: user.name || user.mobile,
          cropId,
          price: pricePerQ,
          qty: qtyQ || 10,
          district: location || user.district,
          harvestDate: harvestDate || null,
          source: 'Voice AI',
          updatedAt: Date.now(),
        }
        setData(d => ({ ...d, listings: [newListing, ...(d.listings || [])] }))
        const msg = `✅ ${CROP_NAMES[cropId] || cropId} listed at ₹${pricePerQ}/q`
        addMsg('ai', msg, action)
        notify(msg)
        if (canSpeak()) speak(msg, shortLang)
        break
      }
      case 'create_live_auction': {
        const { cropId, qtyQ, minPricePerQ, quality, location } = actionData
        try {
          const res = await fetch(BIDDING_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwtToken}` },
            body: JSON.stringify({ cropId, qtyQ, minPricePerQ, quality, location, farmerName: user.name || 'Farmer' }),
          })
          const json = await res.json()
          if (!res.ok) throw new Error(json.error || 'Failed to publish auction')
          const msg = `✅ Live auction published: ${qtyQ}q ${CROP_NAMES[cropId] || cropId} (min ₹${minPricePerQ}/q)`
          addMsg('ai', msg, action)
          notify(msg)
          if (canSpeak()) speak(msg, shortLang)
          setTimeout(() => nav('/farmer/bidding'), 400)
        } catch (err) {
          addMsg('ai', `⚠️ ${err.message}`)
        }
        break
      }
      case 'accept_highest_bid': {
        const { auctionId, bidId, cropId, pricePerQ, buyerName } = actionData
        try {
          const res = await fetch(`${BIDDING_API}/${auctionId}/accept`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwtToken}` },
            body: JSON.stringify({ bidId }),
          })
          const json = await res.json()
          if (!res.ok) throw new Error(json.error || 'Failed to accept bid')
          const msg = `🎉 Accepted ₹${pricePerQ}/q from ${buyerName} for ${CROP_NAMES[cropId] || cropId}!`
          addMsg('ai', msg, action)
          notify(msg)
          if (canSpeak()) speak(msg, shortLang)
          setTimeout(() => nav('/farmer/bidding'), 400)
        } catch (err) {
          addMsg('ai', `⚠️ ${err.message}`)
        }
        break
      }
      case 'book_transport': {
        const { cropId, qtyQ, destination } = actionData
        const booking = {
          id: `tb-${Date.now()}`,
          farmerId: user.id,
          cropId,
          qty: qtyQ,
          destination,
          status: 'requested',
          createdAt: Date.now(),
        }
        setData(d => ({ ...d, transportBookings: [booking, ...(d.transportBookings || [])] }))
        const msg = `✅ Transport requested for ${qtyQ}q ${CROP_NAMES[cropId] || cropId} to ${destination}`
        addMsg('ai', msg, action)
        notify(msg)
        if (canSpeak()) speak(msg, shortLang)
        setTimeout(() => nav('/farmer/transport'), 400)
        break
      }
      case 'update_listing_price': {
        const { cropId, pricePerQ } = actionData
        setData(d => ({
          ...d,
          listings: (d.listings || []).map(l =>
            String(l.farmerId) === String(user.id) && l.cropId === cropId
              ? { ...l, price: pricePerQ, updatedAt: Date.now() }
              : l
          ),
        }))
        const msg = `✅ ${CROP_NAMES[cropId] || cropId} price updated to ₹${pricePerQ}/q`
        addMsg('ai', msg, action)
        notify(msg)
        if (canSpeak()) speak(msg, lang)
        break
      }
      case 'remove_listing': {
        const { cropId } = actionData
        setData(d => ({
          ...d,
          listings: (d.listings || []).filter(
            l => !(String(l.farmerId) === String(user.id) && l.cropId === cropId)
          ),
        }))
        const msg = `✅ ${CROP_NAMES[cropId] || cropId} listing removed`
        addMsg('ai', msg, action)
        notify(msg)
        if (canSpeak()) speak(msg, lang)
        break
      }
      case 'mark_sold_out': {
        const { cropId } = actionData
        setData(d => ({
          ...d,
          listings: (d.listings || []).map(l =>
            String(l.farmerId) === String(user.id) && l.cropId === cropId
              ? { ...l, soldOut: true, updatedAt: Date.now() }
              : l
          ),
        }))
        const msg = `✅ ${CROP_NAMES[cropId] || cropId} marked as sold out`
        addMsg('ai', msg, action)
        notify(msg)
        if (canSpeak()) speak(msg, lang)
        break
      }
      case 'set_price_alert': {
        const { cropId, targetPricePerQ, condition } = actionData
        const newAlert = {
          id: `al-voice-${Date.now()}`,
          cropId,
          target: targetPricePerQ,
          condition: condition || 'above',
          active: true,
        }
        setData(d => ({ ...d, alerts: [newAlert, ...(d.alerts || [])] }))
        const msg = `✅ Alert set: ${CROP_NAMES[cropId] || cropId} ${condition || 'above'} ₹${targetPricePerQ}/q`
        addMsg('ai', msg, action)
        notify(msg)
        if (canSpeak()) speak(msg, lang)
        break
      }
      default:
        addMsg('ai', '✅ Done!')
    }
  }

  // ── Start voice listening ────────────────────────────────────────────────
  async function startListening() {
    if (!canListen()) {
      addMsg('ai', 'Voice input is not supported in this browser. Please type your command below.')
      return
    }
    if (listening) return
    setListening(true)
    setTranscript('')
    try {
      const spokenText = await listenOnce(langCode)
      setTranscript(spokenText)
      if (spokenText?.trim()) {
        await sendCommand(spokenText)
      } else {
        setTranscript('(Could not hear you — please try again or type below)')
      }
    } catch (err) {
      setTranscript('(Microphone error — please check permissions)')
    } finally {
      setListening(false)
    }
  }

  // ── Handle form submit ───────────────────────────────────────────────────
  function handleSubmit(e) {
    e.preventDefault()
    if (input.trim() && !loading) sendCommand(input)
  }

  // ── Sample commands ──────────────────────────────────────────────────────
  const SAMPLES = [
    'Show my listings',
    'What is wheat price today?',
    'List tomatoes for 20 rupees per kg',
    'Open weather page',
  ]

  // Guard: only show for logged-in farmers (after all hooks)
  if (!user || user.role !== 'farmer') return null

  return (
    <>
      {/* ── Chat Panel ──────────────────────────────────────────────────── */}
      {open && (
        <div
          className="fixed z-40 flex flex-col overflow-hidden rounded-2xl shadow-2xl"
          style={{
            bottom: '5.5rem',
            right: '1rem',
            width: 'min(390px, calc(100vw - 1rem))',
            height: 'min(540px, 80vh)',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
          }}
        >
          {/* Header */}
          <div
            className="flex items-center gap-2 px-4 py-3"
            style={{ background: 'var(--primary)', color: 'var(--text-on-primary)' }}
          >
            <span className="text-lg">🎤</span>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm leading-tight">Voice Trade AI (22 Languages)</p>
              <select
                value={voiceLang}
                onChange={e => setVoiceLang(e.target.value)}
                aria-label="Voice language"
                className="mt-1 w-full rounded-lg px-2 py-0.5 text-xs font-semibold"
                style={{ background: 'var(--surface)', color: 'var(--text-primary)' }}
              >
                {VOICE_LANGUAGES.map(l => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="rounded-full p-1 hover:bg-white/20 transition"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
            {messages.length === 0 && (
              <div className="text-center py-6">
                <p className="text-3xl mb-2">🌾</p>
                <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>
                  Voice Trade AI
                </p>
                <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
                  Speak or type a command in English, Hindi, or Kannada
                </p>
                <div className="space-y-1">
                  {SAMPLES.map(s => (
                    <button
                      key={s}
                      onClick={() => sendCommand(s)}
                      className="block w-full text-left rounded-lg px-3 py-1.5 text-xs font-medium transition hover:opacity-80"
                      style={{ background: 'var(--surface-2, var(--surface))', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
                    >
                      "{s}"
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map(msg => <Bubble key={msg.id} msg={msg} />)}

            {listening && <ListeningDots />}
            {transcript && !listening && (
              <div className="text-center text-xs italic py-1" style={{ color: 'var(--text-muted)' }}>
                Heard: "{transcript}"
              </div>
            )}
            {loading && (
              <div className="flex items-center gap-2 px-3 py-2">
                <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--primary)' }} />
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>AI is thinking…</span>
              </div>
            )}

            {/* Confirmation card */}
            {pending && (
              <div
                className="rounded-xl p-3 mx-1"
                style={{ background: 'var(--surface-2, var(--surface))', border: '2px solid var(--primary)' }}
              >
                <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  {pending.reply}
                </p>
                <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                  Say "Yes" / "Haan" or tap to confirm
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => executeConfirmed(pending)}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold text-white transition hover:opacity-90"
                    style={{ background: 'var(--primary)' }}
                  >
                    <CheckCircle className="h-4 w-4" />
                    Confirm
                  </button>
                  <button
                    onClick={() => {
                      setPending(null)
                      addMsg('ai', 'Cancelled. What else can I help you with?')
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition hover:opacity-90"
                    style={{ background: '#fee2e2', color: '#7f1d1d' }}
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 px-3 py-3"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Type a command…"
              disabled={loading || listening}
              className="flex-1 rounded-xl px-3 py-2 text-sm outline-none"
              style={{
                background: 'var(--surface-2, var(--surface))',
                color: 'var(--text-primary)',
                border: '1px solid var(--border)',
              }}
            />
            <button
              type="button"
              onClick={startListening}
              disabled={loading}
              title={canListen() ? 'Tap to speak' : 'Speech not supported'}
              className="flex h-9 w-9 items-center justify-center rounded-xl transition"
              style={{
                background: listening ? '#dc2626' : 'var(--primary)',
                color: '#fff',
                opacity: loading ? 0.5 : 1,
              }}
            >
              {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="flex h-9 w-9 items-center justify-center rounded-xl transition"
              style={{
                background: 'var(--primary)',
                color: '#fff',
                opacity: (!input.trim() || loading) ? 0.4 : 1,
              }}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* ── Floating Action Button ───────────────────────────────────────── */}
      <button
        onClick={() => setOpen(o => !o)}
        title="Voice Trade AI"
        className="fixed z-40 flex h-13 w-13 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-110 active:scale-95"
        style={{
          bottom: '1.5rem',
          right: '5rem',   /* right-20 — avoids AIAssistant at right-4 */
          width: 52,
          height: 52,
          background: open
            ? 'var(--primary-dark, #0f4a2e)'
            : 'linear-gradient(135deg, var(--primary) 0%, #1a7a3a 100%)',
          color: '#fff',
          boxShadow: '0 4px 20px rgba(26,106,74,0.4)',
          animation: listening ? 'voicePulse 1s ease-in-out infinite' : 'none',
        }}
        aria-label={open ? 'Close Voice AI' : 'Open Voice AI'}
      >
        {open
          ? <ChevronDown className="h-5 w-5" />
          : <MessageCircle className="h-5 w-5" />
        }
      </button>

      {/* Pulse keyframe */}
      <style>{`
        @keyframes voicePulse {
          0%, 100% { box-shadow: 0 4px 20px rgba(26,106,74,0.4), 0 0 0 0 rgba(26,106,74,0.4); }
          50% { box-shadow: 0 4px 20px rgba(26,106,74,0.6), 0 0 0 10px rgba(26,106,74,0); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scaleY(0.5); }
          50% { opacity: 1; transform: scaleY(1.2); }
        }
      `}</style>
    </>
  )
}
