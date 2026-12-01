import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { Button } from './ui'
import { speak, listenOnce } from '../lib/speech'

const AI_RESPONSES = {
  price: (data, crop) => {
    const prices = data?.mandiPrices || []
    const match = prices.find(p => (p.cropId || p.crop_id) === crop)
    return match
      ? `Current ${crop} price at ${match.mandiId || match.mandi_id || 'nearest mandi'}: ₹${match.price}/quintal (previous: ₹${match.prev_price || match.prev}/q). ${match.price > (match.prev_price || match.prev) ? 'Prices are RISING 📈 — good time to sell!' : 'Prices dipping 📉 — consider holding for 3-5 days.'}`
      : `I don't have current ${crop} prices. Check the Prices tab for all live mandi rates.`
  },
  sell: () => 'Based on 7-day trend analysis: Soybean prices show upward momentum (+2.6%). My recommendation: HOLD for 5-7 days for ₹150-200/q better returns. However, if you need cash urgently, sell at current market — the price is already above MSP.',
  msp: () => 'Current MSP rates (2026-27 Kharif): Wheat ₹2,275/q, Rice ₹2,300/q, Chana ₹5,440/q, Cotton ₹7,121/q, Soybean ₹4,892/q. If mandi price < MSP, register at NAFED/FCI procurement center for guaranteed purchase.',
  weather: () => 'Dharwad district: Next 48 hours — Partly cloudy, 28°C. Light rain expected Tuesday evening. ⚠️ Harvest alert: Complete harvesting before Tuesday if crops are ready. Store harvested grain in ventilated sheds.',
  scheme: () => 'Active schemes for you:\n1. PM-KISAN: 16th installment ₹2,000 credited\n2. Karnataka Raitha Siri: ₹10,000/hectare for millet farmers\n3. PMFBY: Crop insurance deadline Dec 15\n4. KCC: Apply for Kisan Credit Card at any bank',
  bid: () => 'Your soybean listing has 3 active bids. Highest: ₹4,720/q from Malaprabha Exports. I recommend waiting 2 more hours — competition usually peaks in afternoon trading sessions (2-4 PM).',
  transport: () => 'Available transporters near you:\n1. Basavaraj Patil — Tata Ace ₹18/q (8 km away)\n2. Ramesh Hugar — Bolero ₹22/q (12 km away)\nBoth are verified and support pooling for lower costs.',
  points: () => 'You have 165 reward points (Silver Tier). Earn 35 more to reach Gold! Quick ways: List a new produce (+20 pts), complete a transaction (+100 pts), or invite a friend (+50 pts). Redeem points in the Rewards tab for seeds and tools.',
  hello: () => 'Namaste! 🙏 I am KisanSetu AI, your personal farming assistant. I can help with:\n• Live mandi prices\n• Sell vs Hold advice\n• MSP & scheme info\n• Weather alerts\n• Bidding tips\n• Transport booking\n\nAsk me anything!',
}

function getAIResponse(msg, data) {
  const lower = msg.toLowerCase()
  if (/price|bhav|rate|daam|ధరణ|ಧಾರಣೆ|dam/.test(lower)) {
    const crops = ['wheat', 'rice', 'soybean', 'chana', 'cotton', 'tomato', 'onion']
    const crop = crops.find(c => lower.includes(c)) || 'soybean'
    return AI_RESPONSES.price(data, crop)
  }
  if (/sell|hold|bech|wait|maaru|ಮಾರು/.test(lower)) return AI_RESPONSES.sell()
  if (/msp|support|samarthan|ಎಂಎಸ್ಪಿ/.test(lower)) return AI_RESPONSES.msp()
  if (/weather|mausam|havaman|ಹವಾಮಾನ|rain|barish/.test(lower)) return AI_RESPONSES.weather()
  if (/scheme|yojana|योजना|ಯೋಜನೆ|pm.?kisan|subsid/.test(lower)) return AI_RESPONSES.scheme()
  if (/bid|auction|tender|nakshi|ಬಿಡ್/.test(lower)) return AI_RESPONSES.bid()
  if (/transport|vahaan|gaadi|ವಾಹನ|truck|lorry/.test(lower)) return AI_RESPONSES.transport()
  if (/point|reward|puraskar|ಅಂಕ/.test(lower)) return AI_RESPONSES.points()
  if (/hi|hello|namaste|namaskar|ನಮಸ್ಕಾರ/.test(lower)) return AI_RESPONSES.hello()
  return `I understood your question about "${msg}". Here's what I suggest:\n\n1. Check the relevant section in KisanSetu for detailed info\n2. For crop-specific advice, mention the crop name\n3. I can help with: prices, sell/hold advice, MSP, weather, schemes, bidding, transport, and rewards\n\nTry asking: "What is soybean price?" or "Should I sell wheat now?"`
}

export default function AIAssistant() {
  const { data, lang, t } = useApp()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { id: 1, role: 'ai', text: 'Namaste! 🙏 I am KisanSetu AI Assistant. Ask me about mandi prices, sell/hold advice, weather, schemes, or anything farming-related!', time: Date.now() }
  ])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [voiceMode, setVoiceMode] = useState(false)
  const chatRef = useRef(null)

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight
  }, [messages])

  const sendMessage = (text) => {
    if (!text.trim()) return
    const userMsg = { id: Date.now(), role: 'user', text: text.trim(), time: Date.now() }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setTyping(true)

    setTimeout(() => {
      const response = getAIResponse(text, data)
      const aiMsg = { id: Date.now() + 1, role: 'ai', text: response, time: Date.now() }
      setMessages(prev => [...prev, aiMsg])
      setTyping(false)

      if (voiceMode) {
        speak(response, lang)
      }
    }, 800 + Math.random() * 1200)
  }

  const handleVoice = async () => {
    try {
      setVoiceMode(true)
      const transcript = await listenOnce(lang)
      if (transcript) sendMessage(transcript)
    } catch (e) {
      console.warn('Voice input error:', e)
    }
  }

  const quickQuestions = [
    '📊 Soybean price?',
    '💰 Should I sell now?',
    '🌾 MSP rates',
    '🌦️ Weather alert',
    '📋 Govt schemes',
    '🏷️ My bid status',
  ]

  return (
    <>
      {/* FAB */}
      <motion.button
        onClick={() => setOpen(!open)}
        className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-paddy to-paddy-deep text-white shadow-xl lg:bottom-6"
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.95 }}
      >
        {open ? '✕' : '🤖'}
      </motion.button>

      {/* Chat Panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-40 right-4 z-50 flex h-[500px] w-[380px] flex-col overflow-hidden rounded-2xl border border-paddy/10 bg-white shadow-2xl dark:bg-stone-900 lg:bottom-24"
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-paddy-deep to-paddy p-4 text-rice">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-turmeric text-lg">🤖</span>
                <div>
                  <p className="font-display text-lg leading-tight">KisanSetu AI</p>
                  <p className="flex items-center gap-1 text-xs text-rice/70">
                    <span className="h-2 w-2 rounded-full bg-green-400" /> Online · Multilingual
                  </p>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div ref={chatRef} className="flex-1 overflow-y-auto p-3 space-y-3">
              {messages.map(msg => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'rounded-br-md bg-paddy text-white'
                      : 'rounded-bl-md bg-mist dark:bg-stone-800 text-ink dark:text-rice'
                  }`}>
                    <p className="whitespace-pre-line">{msg.text}</p>
                    <p className={`mt-1 text-[10px] ${msg.role === 'user' ? 'text-white/50' : 'text-muted'}`}>
                      {new Date(msg.time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </motion.div>
              ))}
              {typing && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md bg-mist px-4 py-3 dark:bg-stone-800">
                    <div className="flex gap-1">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-paddy/50" style={{ animationDelay: '0ms' }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-paddy/50" style={{ animationDelay: '150ms' }} />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-paddy/50" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Questions */}
            <div className="border-t border-paddy/10 px-3 py-2">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {quickQuestions.map(q => (
                  <button
                    key={q}
                    onClick={() => sendMessage(q.replace(/^[^\s]+ /, ''))}
                    className="whitespace-nowrap rounded-full border border-paddy/15 px-3 py-1 text-[11px] font-medium text-paddy hover:bg-paddy-soft transition"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Input */}
            <div className="border-t border-paddy/10 p-3">
              <div className="flex gap-2">
                <button
                  onClick={handleVoice}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-paddy/20 text-lg hover:bg-paddy-soft transition"
                  title="Voice input"
                >
                  🎤
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                  placeholder="Ask about prices, weather, schemes..."
                  className="flex-1 rounded-full border border-paddy/20 bg-mist/50 px-4 py-2 text-sm text-ink outline-none focus:border-paddy dark:bg-stone-800 dark:text-rice"
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim()}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paddy text-white disabled:opacity-40"
                >
                  ➤
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

