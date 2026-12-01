export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

export function canListen() {
  return typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)
}

export const LANG_BCP = {
  en: 'en-IN', hi: 'hi-IN', kn: 'kn-IN', mr: 'mr-IN', pa: 'pa-IN', ta: 'ta-IN', te: 'te-IN',
  ml: 'ml-IN', bn: 'bn-IN', gu: 'gu-IN', or: 'or-IN', as: 'as-IN', ur: 'ur-IN', ne: 'ne-IN',
  kok: 'kok-IN', mai: 'mai-IN', doi: 'doi-IN', mni: 'mni-IN', brx: 'brx-IN', sat: 'sat-IN',
  sd: 'sd-IN', ks: 'ks-IN', sa: 'sa-IN',
}

export function resolveBcp47(lang = 'hi') {
  if (!lang) return 'hi-IN'
  return lang.includes('-') ? lang : (LANG_BCP[lang] || 'hi-IN')
}

export function speak(text, lang = 'hi', onEnd = null) {
  if (!canSpeak()) return false
  try {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = resolveBcp47(lang)
    u.rate = 0.92
    u.pitch = 1.05
    if (onEnd) {
      u.onend = onEnd
    }
    window.speechSynthesis.speak(u)
    return true
  } catch (e) {
    console.warn('Speech error:', e)
    return false
  }
}

export function stopSpeaking() {
  if (canSpeak()) {
    try {
      window.speechSynthesis.cancel()
    } catch (e) {}
  }
}

/**
 * Standard DTMF Keypad Audio Frequencies (dual-tone multi-frequency)
 * Row: 697, 770, 852, 941 Hz
 * Col: 1209, 1336, 1477 Hz
 */
const DTMF_FREQS = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
}

let audioCtx = null

export function playDtmfTone(char, durationMs = 150) {
  if (typeof window === 'undefined') return
  const freqs = DTMF_FREQS[String(char)]
  if (!freqs) return

  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!audioCtx) {
      audioCtx = new AudioContext()
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume()
    }

    const [f1, f2] = freqs
    const now = audioCtx.currentTime

    const osc1 = audioCtx.createOscillator()
    const osc2 = audioCtx.createOscillator()
    const gain = audioCtx.createGain()

    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(f1, now)

    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(f2, now)

    gain.gain.setValueAtTime(0.08, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000)

    osc1.connect(gain)
    osc2.connect(gain)
    gain.connect(audioCtx.destination)

    osc1.start(now)
    osc2.start(now)
    osc1.stop(now + durationMs / 1000)
    osc2.stop(now + durationMs / 1000)
  } catch (e) {
    // AudioContext blocked or unsupported
  }
}

export function playRingTone() {
  if (typeof window === 'undefined') return () => {}
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!audioCtx) audioCtx = new AudioContext()
    if (audioCtx.state === 'suspended') audioCtx.resume()

    const now = audioCtx.currentTime
    const osc1 = audioCtx.createOscillator()
    const osc2 = audioCtx.createOscillator()
    const gain = audioCtx.createGain()

    // Indian telephone ringback tone: 400Hz + 450Hz modulation
    osc1.type = 'sine'
    osc1.frequency.setValueAtTime(400, now)

    osc2.type = 'sine'
    osc2.frequency.setValueAtTime(450, now)

    gain.gain.setValueAtTime(0.06, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2)

    osc1.connect(gain)
    osc2.connect(gain)
    gain.connect(audioCtx.destination)

    osc1.start(now)
    osc2.start(now)
    osc1.stop(now + 1.2)
    osc2.stop(now + 1.2)
  } catch (e) {}
}

export function listenOnce(lang = 'hi') {
  return new Promise((resolve, reject) => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Ctor) {
      reject(new Error('no-speech'))
      return
    }
    const rec = new Ctor()
    rec.lang = resolveBcp47(lang)
    rec.interimResults = false
    rec.onresult = (e) => resolve(e.results[0][0].transcript)
    rec.onerror = () => reject(new Error('speech-error'))
    rec.start()
  })
}
