import { useEffect, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'

const LANG_BCP = {
  en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', mr: 'mr-IN', pa: 'pa-IN', ta: 'ta-IN', te: 'te-IN',
}
const LANG_FALLBACK = { kn: 'hi', mr: 'hi', pa: 'hi', ta: 'en', te: 'en' }

function getVoice(lang) {
  const voices = window.speechSynthesis.getVoices()
  const bcp = LANG_BCP[lang] || 'en-IN'
  return (
    voices.find((v) => v.lang === bcp) ||
    voices.find((v) => v.lang.startsWith(bcp.split('-')[0])) ||
    null
  )
}

export default function ReadAloud({ text, label = '' }) {
  const { lang, t } = useApp()
  const [status, setStatus] = useState('idle') // idle | playing | paused | no-voice
  const [speed, setSpeed] = useState(1)
  const [fallbackLang, setFallbackLang] = useState(null)
  const uttRef = useRef(null)

  // Wait for voices to load (async on some browsers)
  const [, forceUpdate] = useState(0)
  useEffect(() => {
    const onVoicesChanged = () => forceUpdate((n) => n + 1)
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged)
  }, [])

  const effectiveLang = fallbackLang || lang
  const voice = getVoice(effectiveLang)
  const noVoice = !voice

  const stop = () => {
    window.speechSynthesis.cancel()
    setStatus('idle')
    uttRef.current = null
  }

  useEffect(() => () => stop(), [])

  const play = (useLang = effectiveLang) => {
    stop()
    const utt = new SpeechSynthesisUtterance(text)
    utt.rate = speed
    const v = getVoice(useLang)
    if (v) utt.voice = v
    utt.lang = LANG_BCP[useLang] || 'en-IN'
    utt.onstart = () => setStatus('playing')
    utt.onend = () => setStatus('idle')
    utt.onerror = () => setStatus('idle')
    window.speechSynthesis.speak(utt)
    uttRef.current = utt
    setStatus('playing')
  }

  const pause = () => {
    window.speechSynthesis.pause()
    setStatus('paused')
  }

  const resume = () => {
    window.speechSynthesis.resume()
    setStatus('playing')
  }

  const handleFallback = (fl) => {
    setFallbackLang(fl)
    play(fl)
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-paddy/15 bg-paddy-soft/60 px-2 py-1 text-xs dark:border-white/10 dark:bg-stone-900">
      {/* Play/Pause/Stop */}
      {status === 'idle' && (
        <button
          title={label ? `Read aloud: ${label}` : 'Read aloud'}
          onClick={() => play()}
          className="rounded-full px-2.5 py-1 font-semibold hover:opacity-90"
          style={{ background: 'var(--primary)', color: 'var(--text-on-primary)' }}
        >
          🔊 {t('dash.read')}
        </button>
      )}
      {status === 'playing' && (
        <>
          <button onClick={pause} className="rounded-full bg-turmeric px-2 py-1 font-semibold text-[#1A1300]">⏸ Pause</button>
          <button onClick={stop} className="rounded-full bg-chilli px-2 py-1 font-semibold text-white">⏹ Stop</button>
        </>
      )}
      {status === 'paused' && (
        <>
          <button onClick={resume} className="rounded-full bg-paddy px-2 py-1 font-semibold text-white">▶ Resume</button>
          <button onClick={stop} className="rounded-full bg-chilli px-2 py-1 font-semibold text-white">⏹ Stop</button>
        </>
      )}

      {/* Speed slider */}
      {status !== 'idle' && (
        <label className="flex items-center gap-1 text-[10px] text-stone-500">
          Speed
          <input
            type="range" min="0.5" max="2" step="0.25"
            value={speed}
            onChange={(e) => {
              const s = parseFloat(e.target.value)
              setSpeed(s)
              if (uttRef.current) {
                stop()
                const newUtt = new SpeechSynthesisUtterance(text)
                newUtt.rate = s
                const v = getVoice(effectiveLang)
                if (v) newUtt.voice = v
                newUtt.lang = LANG_BCP[effectiveLang] || 'en-IN'
                newUtt.onstart = () => setStatus('playing')
                newUtt.onend = () => setStatus('idle')
                window.speechSynthesis.speak(newUtt)
                uttRef.current = newUtt
                setStatus('playing')
              }
            }}
            className="w-14"
          />
          {speed}x
        </label>
      )}

      {/* No-voice warning */}
      {noVoice && status === 'idle' && lang !== 'en' && (
        <span className="ml-1 text-[10px] text-amber-600 dark:text-amber-400">
          Voice not available –{' '}
          <button className="underline" onClick={() => handleFallback(LANG_FALLBACK[lang] || 'en')}>
            read in {LANG_FALLBACK[lang] === 'hi' ? 'Hindi' : 'English'}
          </button>
        </span>
      )}
    </div>
  )
}

/** Global "Read this page" button – placed in header */
export function ReadPageButton({ getText }) {
  const { lang } = useApp()
  const [status, setStatus] = useState('idle')

  const speak = () => {
    window.speechSynthesis.cancel()
    const text = typeof getText === 'function' ? getText() : getText
    if (!text) return
    const utt = new SpeechSynthesisUtterance(text)
    const bcp = LANG_BCP[lang] || 'en-IN'
    utt.lang = bcp
    const voices = window.speechSynthesis.getVoices()
    const v = voices.find((v) => v.lang === bcp) || voices.find((v) => v.lang.startsWith(bcp.split('-')[0]))
    if (v) utt.voice = v
    utt.onend = () => setStatus('idle')
    window.speechSynthesis.speak(utt)
    setStatus('playing')
  }

  const stop = () => {
    window.speechSynthesis.cancel()
    setStatus('idle')
  }

  return (
    <button
      title="Read this page aloud"
      onClick={status === 'playing' ? stop : speak}
      className="touch-target rounded-full border border-paddy/20 p-2 text-xs hover:bg-paddy-soft dark:border-white/15 dark:hover:bg-stone-800"
    >
      {status === 'playing' ? '⏹' : '🔊'}
    </button>
  )
}

