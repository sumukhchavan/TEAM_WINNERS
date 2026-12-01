import { useState } from 'react'
import {
  Volume2,
  PhoneCall,
  PhoneOff,
  Send,
  MessageSquare,
  Sparkles,
  RefreshCw,
  Hash,
  AlertTriangle,
  Radio,
} from 'lucide-react'
import { Button, Card, PageTitle } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import OutboundIvrModal from '../../components/OutboundIvrModal'
import { useApp } from '../../context/AppContext'
import { clip160, handleSmsCommand, ussdMenu } from '../../lib/smsEngine'
import { speak } from '../../lib/speech'

const PRESETS = [
  'PRICE WHEAT',
  'SELL TOMATO 5Q',
  'MARKET RICE',
  'TRANSPORT',
  'WEATHER',
  'PRICE ONION',
  'SELL MUSTARD 20Q',
  'HELP',
]

export default function SmsSim() {
  const { data, user, t, lang, runSms, pushSms } = useApp()
  const [input, setInput] = useState('PRICE WHEAT')
  const [messages, setMessages] = useState([
    {
      from: 'system',
      text: 'KisanSetu Gateway active. Type a keyword or click a preset below.',
      time: '10:00 AM',
    },
    {
      from: 'phone',
      text: 'Wheat Karnal ₹2,450/q ↑ (Agmarknet, 2h ago). Best: Ludhiana. Sell in 2 days.',
      time: '10:01 AM',
    },
  ])
  const [ussdOpen, setUssdOpen] = useState(false)
  const [ussdInput, setUssdInput] = useState('1')
  const [ussdResponse, setUssdResponse] = useState('')
  const [ivrState, setIvrState] = useState({ active: false, log: '' })
  const [showOutboundModal, setShowOutboundModal] = useState(false)

  const currentPreview = clip160(handleSmsCommand(input, { data, user, t, lang }))
  const isUCS2 = /[\u0100-\uFFFF]/.test(currentPreview)
  const limit = isUCS2 ? 70 : 160
  const chars = currentPreview.length
  const isOverLimit = chars > limit

  const handleSend = (cmdToSend) => {
    const cmd = (cmdToSend || input).trim()
    if (!cmd) return
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    const body = runSms(cmd)
    setMessages((prev) => [
      ...prev,
      { from: 'user', text: cmd, time: timeNow },
      { from: 'phone', text: body, time: timeNow },
    ])
    setInput('')
  }

  const handleKeyPress = (char) => {
    if (ussdOpen) {
      setUssdInput((prev) => prev + char)
    } else {
      setInput((prev) => prev + char)
    }
  }

  const handleUssdSubmit = () => {
    const map = {
      1: 'PRICE WHEAT',
      2: 'MARKET WHEAT',
      3: 'TRANSPORT',
      4: 'WEATHER',
      5: 'SELL TOMATO 5Q',
    }
    const mapped = map[ussdInput.trim()] || 'HELP'
    const res = handleSmsCommand(mapped, { data, user, t, lang })
    setUssdResponse(res)
    pushSms(`USSD *123# [${ussdInput}]: ${res}`)
  }

  const startIvr = () => {
    setIvrState({ active: true, log: 'Calling KisanSetu Kisan Vani IVR (Toll-Free 1800-180-1551)...' })
    speak(
      lang === 'kn'
        ? 'ಕಿಸಾನ್‌ಸೇತು ಕೃಷಿ ಧ್ವನಿ ಸೇವೆಗೆ ಸ್ವಾಗತ. ಗೋಧಿ ಮಂಡಿ ಬೆಲೆ ತಿಳಿಯಲು ಒಂದನ್ನು ಒತ್ತಿರಿ. ಹತ್ತಿರದ ಸಾರಿಗೆಗೆ ಎರಡನ್ನು ಒತ್ತಿರಿ.'
        : 'Welcome to KisanSetu Voice Portal. Press 1 for Mandi prices. Press 2 for Transporters.',
      lang
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Feature-Phone Simulator: SMS, USSD (*123#) & IVR"
          subtitle="Works on ₹500 basic phones without 4G or smartphones. 160-char SMS and USSD protocol."
        />
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setShowOutboundModal(true)}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-3.5 shadow-md flex items-center gap-2"
          >
            <PhoneCall className="h-4 w-4 animate-bounce" /> Call My Phone (Outbound IVR)
          </Button>
          <ReadAloud
            label="Feature Phone Simulator"
            text="Feature phone simulator for KisanSetu. Offline SMS engine, USSD star 123 hash, and IVR speech support."
          />
        </div>
      </div>

      {isUCS2 && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>UCS-2 SMS Notice:</strong> Regional text (ಕನ್ನಡ / हिन्दी) uses 16-bit UCS-2 encoding. Single SMS is limited to 70 characters (or multi-part 67 chars/part). The gateway automatically chunks longer replies.
          </span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Nokia 3310 Style Phone Simulator (5 cols) */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[320px] rounded-[3rem] border-[10px] border-stone-800 bg-stone-900 p-4 shadow-2xl ring-4 ring-stone-950/20">
            {/* Phone Earpiece */}
            <div className="mx-auto mb-3 h-2 w-16 rounded-full bg-stone-800" />

            {/* LCD Screen */}
            <div className="relative rounded-2xl border-2 border-stone-700 bg-[#c2dcb0] p-3 font-mono text-stone-950 shadow-inner min-h-[260px] flex flex-col justify-between">
              <div>
                {/* Header Strip */}
                <div className="flex items-center justify-between border-b border-stone-700/30 pb-1 text-[10px] font-bold">
                  <span>📶 BSNL 2G</span>
                  <span>KisanSetu</span>
                  <span>100% 🔋</span>
                </div>

                {/* USSD Modal Mode */}
                {ussdOpen ? (
                  <div className="mt-2 text-xs">
                    <p className="font-bold bg-stone-800 text-[#c2dcb0] px-1 py-0.5 rounded">
                      USSD *123#
                    </p>
                    <pre className="mt-1 whitespace-pre-wrap text-[11px] font-mono leading-tight">
                      {ussdMenu(lang)}
                    </pre>
                    {ussdResponse ? (
                      <div className="mt-2 rounded bg-stone-900/10 p-1.5 text-[11px] leading-tight">
                        <strong>Reply:</strong> {ussdResponse}
                      </div>
                    ) : (
                      <div className="mt-2 flex items-center gap-1">
                        <span className="text-[11px]">Enter:</span>
                        <input
                          type="text"
                          value={ussdInput}
                          onChange={(e) => setUssdInput(e.target.value)}
                          className="w-12 rounded border border-stone-600 bg-white/60 px-1 text-center font-bold"
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  /* Normal SMS Inbox Stream */
                  <div className="mt-2 space-y-1.5 max-h-[175px] overflow-y-auto pr-0.5 text-xs">
                    {messages.slice(-4).map((m, idx) => (
                      <div
                        key={idx}
                        className={`rounded-lg p-1.5 text-[11px] leading-tight ${m.from === 'user'
                          ? 'bg-stone-800/15 text-stone-900 text-right ml-4'
                          : 'bg-stone-900/10 text-stone-950 mr-2 border-l-2 border-stone-800'
                          }`}
                      >
                        <p>{m.text}</p>
                        <span className="text-[9px] opacity-60 block mt-0.5">{m.time}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Character Limit Badge */}
              <div className="border-t border-stone-700/30 pt-1 text-[10px] flex justify-between items-center">
                <span>Lang: {lang.toUpperCase()}</span>
                <span
                  className={`font-bold ${isOverLimit ? 'text-red-700 font-extrabold' : 'text-stone-800'
                    }`}
                >
                  {chars} / {limit} chars {isUCS2 ? '(UCS-2)' : '(GSM-7)'}
                </span>
              </div>
            </div>

            {/* Input Bar */}
            <div className="mt-3 flex gap-1.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type command..."
                className="w-full rounded-xl bg-stone-800 px-3 py-1.5 text-xs text-white placeholder-stone-400 outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
              <button
                onClick={() => handleSend()}
                className="rounded-xl bg-leaf px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-leaf-deep transition"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Hardware Keypad */}
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {/* Call Buttons */}
              <button
                onClick={() => {
                  setUssdOpen(!ussdOpen)
                  setUssdResponse('')
                }}
                className={`rounded-lg py-1.5 font-bold text-xs flex justify-center items-center ${ussdOpen ? 'bg-amber-600 text-white' : 'bg-emerald-700 text-white'
                  }`}
                title="Toggle USSD / Call"
              >
                <PhoneCall className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => {
                  setUssdOpen(false)
                  setUssdResponse('')
                  setIvrState({ active: false, log: '' })
                }}
                className="rounded-lg bg-red-700 py-1.5 text-white font-bold text-xs flex justify-center items-center"
                title="End / Clear"
              >
                <PhoneOff className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => {
                  const lastMsg = messages.filter((m) => m.from === 'phone').slice(-1)[0]?.text
                  if (lastMsg) speak(lastMsg, lang)
                }}
                className="rounded-lg bg-stone-700 py-1.5 text-white text-xs flex justify-center items-center"
                title="Voice Readout"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>

              {/* Number Keys */}
              {[
                ['1', '.,'],
                ['2', 'ABC'],
                ['3', 'DEF'],
                ['4', 'GHI'],
                ['5', 'JKL'],
                ['6', 'MNO'],
                ['7', 'PQRS'],
                ['8', 'TUV'],
                ['9', 'WXYZ'],
                ['*', 'USSD'],
                ['0', ' '],
                ['#', 'SEND'],
              ].map(([key, sub]) => (
                <button
                  key={key}
                  onClick={() => {
                    if (key === '*') {
                      setUssdOpen(true)
                      setUssdInput('')
                    } else if (key === '#') {
                      ussdOpen ? handleUssdSubmit() : handleSend()
                    } else {
                      handleKeyPress(key)
                    }
                  }}
                  className="rounded-lg bg-stone-800 py-1.5 text-center text-white transition active:bg-stone-700"
                >
                  <span className="block text-xs font-bold leading-none">{key}</span>
                  <span className="block text-[8px] text-stone-400 leading-none mt-0.5">{sub}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Control Panels: Presets, USSD *123#, and IVR Voice (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Quick Keyword Presets */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between border-b pb-2 dark:border-stone-700">
              <h2 className="font-semibold text-stone-800 dark:text-stone-100 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-leaf" />
                Judges Interactive SMS Keywords
              </h2>
              <span className="text-xs text-stone-500">1-click test</span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Click any keyword command below to test immediate offline-first parser and localized response:
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setInput(p)
                    handleSend(p)
                  }}
                  className="rounded-xl border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-mono font-medium hover:border-emerald-600 hover:bg-emerald-50 dark:border-stone-700 dark:bg-stone-800 dark:hover:bg-emerald-950"
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Live Preview Box */}
            <div className="mt-3 rounded-xl bg-stone-100 p-3 dark:bg-stone-800 text-xs font-mono">
              <div className="flex justify-between items-center text-[10px] text-stone-500 uppercase tracking-wider mb-1 font-sans">
                <span>Next Response Payload:</span>
                <span>{chars}/{limit} chars</span>
              </div>
              <p className="text-stone-900 dark:text-stone-100">{currentPreview}</p>
            </div>
          </Card>

          {/* Interactive USSD *123# Simulator */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between border-b pb-2 dark:border-stone-700">
              <h3 className="font-semibold text-stone-800 dark:text-stone-100 flex items-center gap-2">
                <Hash className="h-4 w-4 text-gold" />
                USSD Menu Simulator (*123#)
              </h3>
              <span className="text-xs text-stone-500">Zero data required</span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              Telco USSD protocol works on any 2G connection without an active internet package.
            </p>
            <pre className="whitespace-pre-wrap rounded-xl bg-black p-3 font-mono text-xs text-emerald-400 shadow-inner">
              {ussdMenu(lang)}
            </pre>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium">Select Option:</span>
              {[1, 2, 3, 4, 5].map((digit) => (
                <Button
                  key={digit}
                  variant="ghost"
                  className="px-3 py-1 text-xs"
                  onClick={() => {
                    setUssdOpen(true)
                    setUssdInput(String(digit))
                    const map = {
                      1: 'PRICE WHEAT',
                      2: 'MARKET WHEAT',
                      3: 'TRANSPORT',
                      4: 'WEATHER',
                      5: 'SELL TOMATO 5Q',
                    }
                    const res = handleSmsCommand(map[digit], { data, user, t, lang })
                    setUssdResponse(res)
                    pushSms(`USSD *123# [${digit}]: ${res}`)
                  }}
                >
                  Option {digit}
                </Button>
              ))}
            </div>
          </Card>

          {/* IVR Voice Simulator & Outbound Phone Call */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between border-b pb-2 dark:border-stone-700">
              <h3 className="font-semibold text-stone-800 dark:text-stone-100 flex items-center gap-2">
                <PhoneCall className="h-4 w-4 text-emerald-600" />
                KisanSetu Outbound Voice IVR (Indian Helpline)
              </h3>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                🇮🇳 Caller ID: +91 80 4719 3300
              </span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400">
              KisanSetu calls your Indian mobile phone directly. Listen to voice prompts: <em>"Press 1 for Hindi, 2 for English, 3 for Kannada"</em> $\rightarrow$ <em>"Press 1 for Cereals, 2 for Pulses, 3 for Vegetables"</em> $\rightarrow$ Hear live APMC mandi rates spoken naturally!
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                onClick={() => setShowOutboundModal(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2.5 px-4 shadow-md flex items-center gap-2"
              >
                <PhoneCall className="h-4 w-4" /> 📞 Call My Phone (Live IVR)
              </Button>
              <Button
                variant="outline"
                onClick={startIvr}
                className="text-xs font-semibold py-2"
              >
                In-Browser Audio Test
              </Button>
              {ivrState.active && (
                <span className="animate-pulse text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Audio active · Speaking in {lang.toUpperCase()}...
                </span>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Outbound IVR Interactive Call Modal */}
      <OutboundIvrModal
        isOpen={showOutboundModal}
        onClose={() => setShowOutboundModal(false)}
      />
    </div>
  )
}
