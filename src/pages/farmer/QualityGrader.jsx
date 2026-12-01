/**
 * AI Crop Quality Grader — Anti-Fake, Geo-Verified Multi-Photo Capture
 * -------------------------------------------------------------------
 * - Captures photos ONLY through the in-app camera (getUserMedia).
 * - Gallery upload removed; keeps a clearly labelled "Demo Sample Images (Unverified)" mode.
 * - Requests a one-time challenge code from POST /api/quality/session (10-min expiry).
 * - Requires high-accuracy GPS (<= 100 m) on every photo capture; blocks if denied or > 100 m.
 * - Sends photos + metadata to POST /api/quality/analyze for 7 anti-fake checks + Gemini Vision grading.
 * - Indicative grades only — not official certification.
 */
import { useState, useRef, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Camera, RotateCcw, AlertTriangle, CheckCircle2, XCircle,
  ShieldCheck, ShieldAlert, MapPin, Clock, Trash2, Lock, RefreshCw, Sparkles
} from 'lucide-react'
import { Card, Button, Select, Field, PageTitle } from '../../components/ui'
import { CROPS, KARNATAKA_DISTRICTS } from '../../data/catalog'
import { useApp } from '../../context/AppContext'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth').replace(/\/api\/auth.*$/, '')
const SESSION_API = `${API_BASE}/api/quality/session`
const ANALYZE_API = `${API_BASE}/api/quality/analyze`

const COPY = {
  en: {
    title: '🔬 Geo-Verified AI Crop Quality Grader',
    subtitle: 'Take live camera photos with GPS & challenge code for trusted quality grading. Indicative only.',
    disclaimer: 'Indicative only: AI visual grading estimates quality. Official certification requires APMC/FSSAI lab testing.',
    startSession: 'Start Verified Camera Session',
    challengeTitle: 'One-Time Challenge Code',
    challengeHint: 'Write this number on paper and show it clearly in your 1st photo.',
    openCamera: 'Open Live Camera',
    capturePhoto: 'Capture Geo-Tagged Photo',
    capturingGps: 'Checking GPS accuracy…',
    stopCamera: 'Close Camera',
    analyzeBtn: 'Run Anti-Fake & Quality Analysis',
    analyzing: 'Verifying authenticity & grading crop…',
    gpsDenied: 'Location permission was denied. Turn on GPS/Location in your browser settings to capture verified photos.',
    gpsWeak: 'GPS accuracy is too weak (> 100 m). Move to an open area with clear sky and try again.',
    gpsUnavailable: 'Could not get your GPS location. Please enable device location and try again.',
    cameraHttps: 'Camera requires HTTPS or localhost. Please open KisanSetu over HTTPS and allow camera access.',
    cameraDenied: 'Camera permission was denied. Allow camera access in your browser to take live crop photos.',
    demoLabel: 'Demo Sample Images (Marked Unverified)',
    demoNote: 'No camera? Try sample images below — results are always marked Unverified.',
    locationOk: 'Location OK',
    reset: 'Start New Session',
  },
  hi: {
    title: '🔬 भू-सत्यापित AI फसल गुणवत्ता ग्रेडर',
    subtitle: 'भरोसेमंद ग्रेडिंग के लिए GPS और चैलेंज कोड के साथ लाइव कैमरे से फोटो लें।',
    disclaimer: 'केवल संकेतक: AI ग्रेडिंग अनुमान है। आधिकारिक प्रमाणन के लिए APMC/FSSAI लैब जांच जरूरी है।',
    startSession: 'सत्यापित कैमरा सत्र शुरू करें',
    challengeTitle: 'वन-टाइम चैलेंज कोड',
    challengeHint: 'यह नंबर कागज पर लिखें और पहली फोटो में साफ दिखाएं।',
    openCamera: 'लाइव कैमरा खोलें',
    capturePhoto: 'GPS फोटो लें',
    capturingGps: 'GPS सटीकता जांच रहे हैं…',
    stopCamera: 'कैमरा बंद करें',
    analyzeBtn: 'असली-नकली जांच और ग्रेडिंग करें',
    analyzing: 'फोटो की जांच और ग्रेडिंग हो रही है…',
    gpsDenied: 'लोकेशन की अनुमति नहीं मिली। सत्यापित फोटो लेने के लिए ब्राउज़र में GPS/लोकेशन चालू करें।',
    gpsWeak: 'GPS सटीकता कम है (> 100 मीटर)। खुले आसमान के नीचे जाकर फिर प्रयास करें।',
    gpsUnavailable: 'GPS लोकेशन नहीं मिल सकी। कृपया डिवाइस लोकेशन चालू करें।',
    cameraHttps: 'कैमरा के लिए HTTPS या localhost जरूरी है। कृपया HTTPS पर खोलें।',
    cameraDenied: 'कैमरा अनुमति अस्वीकार की गई। लाइव फोटो लेने के लिए कैमरा अनुमति दें।',
    demoLabel: 'डेमो सैंपल फोटो (असत्यापित)',
    demoNote: 'कैमरा नहीं है? नीचे सैंपल आज़माएं — परिणाम हमेशा Unverified दिखेंगे।',
    locationOk: 'लोकेशन ठीक',
    reset: 'नया सत्र शुरू करें',
  },
  kn: {
    title: '🔬 ಭೂ-ಪರಿಶೀಲಿತ AI ಬೆಳೆ ಗುಣಮಟ್ಟ ಗ್ರೇಡರ್',
    subtitle: 'ವಿಶ್ವಾಸಾರ್ಹ ಗ್ರೇಡಿಂಗ್‌ಗಾಗಿ GPS ಮತ್ತು ಚಾಲೆಂಜ್ ಕೋಡ್‌ನೊಂದಿಗೆ ಲೈವ್ ಕ್ಯಾಮೆರಾ ಫೋಟೋ ತೆಗೆಯಿರಿ.',
    disclaimer: 'ಸೂಚಕ ಮಾತ್ರ: AI ಗ್ರೇಡಿಂಗ್ ಅಂದಾಜು ಮಾತ್ರ. ಅಧಿಕೃತ ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ APMC/FSSAI ಪರೀಕ್ಷೆ ಅಗತ್ಯ.',
    startSession: 'ಪರಿಶೀಲಿತ ಕ್ಯಾಮೆರಾ ಸೆಷನ್ ಪ್ರಾರಂಭಿಸಿ',
    challengeTitle: 'ಒಂದು-ಬಾರಿಯ ಚಾಲೆಂಜ್ ಕೋಡ್',
    challengeHint: 'ಈ ಸಂಖ್ಯೆಯನ್ನು ಕಾಗದದ ಮೇಲೆ ಬರೆದು 1ನೇ ಫೋಟೋದಲ್ಲಿ ಸ್ಪಷ್ಟವಾಗಿ ತೋರಿಸಿ.',
    openCamera: 'ಲೈವ್ ಕ್ಯಾಮೆರಾ ತೆರೆಯಿರಿ',
    capturePhoto: 'GPS ಫೋಟೋ ತೆಗೆಯಿರಿ',
    capturingGps: 'GPS ನಿಖರತೆ ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…',
    stopCamera: 'ಕ್ಯಾಮೆರಾ ಮುಚ್ಚಿ',
    analyzeBtn: 'ನಕಲಿ-ತಡೆ ಮತ್ತು ಗುಣಮಟ್ಟ ಪರೀಕ್ಷೆ ನಡೆಸಿ',
    analyzing: 'ಫೋಟೋಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಗ್ರೇಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ…',
    gpsDenied: 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಪರಿಶೀಲಿತ ಫೋಟೋ ತೆಗೆಯಲು ಬ್ರೌಸರ್‌ನಲ್ಲಿ GPS ಆನ್ ಮಾಡಿ.',
    gpsWeak: 'GPS ನಿಖರತೆ ಕಡಿಮೆ ಇದೆ (> 100 ಮೀ). ಬಯಲು ಪ್ರದೇಶಕ್ಕೆ ಹೋಗಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    gpsUnavailable: 'GPS ಸ್ಥಳ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಸಾಧನದ ಸ್ಥಳವನ್ನು ಆನ್ ಮಾಡಿ.',
    cameraHttps: 'ಕ್ಯಾಮೆರಾಕ್ಕೆ HTTPS ಅಥವಾ localhost ಅಗತ್ಯವಿದೆ.',
    cameraDenied: 'ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನೀಡಿ.',
    demoLabel: 'ಡೆಮೋ ಮಾದರಿ ಚಿತ್ರಗಳು (ಪರಿಶೀಲಿಸದ)',
    demoNote: 'ಕ್ಯಾಮೆರಾ ಇಲ್ಲವೇ? ಕೆಳಗಿನ ಮಾದರಿಗಳನ್ನು ಪ್ರಯತ್ನಿಸಿ — ಫಲಿತಾಂಶವು ಯಾವಾಗಲೂ Unverified ಆಗಿರುತ್ತದೆ.',
    locationOk: 'ಸ್ಥಳ ಸರಿ',
    reset: 'ಹೊಸ ಸೆಷನ್ ಪ್ರಾರಂಭಿಸಿ',
  },
}

const CROP_GRADING_TIPS = {
  tomato: ['Even red color = higher grade', 'No blemishes or cracks', 'Firm texture preferred', 'Uniform size scores better'],
  onion: ['Dry outer skin = Grade A', 'No sprouting or rotting', 'Hard and compact bulb', 'Even golden-brown color'],
  potato: ['Smooth skin, no green patches', 'No sprouting or cuts', 'Uniform oval shape', 'Dry, not muddy surface'],
  soybean: ['Bright yellow-green pods', 'No discoloration', 'Minimal broken seeds', 'Low moisture content'],
  chana: ['Even cream/yellow color', 'Large, uniform size', 'No insect damage', 'Low moisture'],
  cotton: ['White, fluffy fiber', 'No leaf or soil contamination', 'Dry, not damp', 'Long fiber staple'],
  default: ['Uniform color and size', 'No visible defects', 'Fresh and undamaged', 'Clean, no contamination'],
}

const SAMPLE_IMAGES = [
  { label: 'Healthy Tomatoes', emoji: '🍅', expectedGrade: 'A+', crop: 'tomato' },
  { label: 'Mixed Quality Onion', emoji: '🧅', expectedGrade: 'B+', crop: 'onion' },
  { label: 'Premium Wheat', emoji: '🌾', expectedGrade: 'A', crop: 'wheat' },
]

function gradeColors(grade) {
  if (grade === 'A+') return { color: 'var(--success-text)', bg: 'var(--success-soft)' }
  if (grade === 'A')  return { color: 'var(--info-text)',    bg: 'var(--info-soft)' }
  if (grade === 'B+') return { color: 'var(--warning-text)', bg: 'var(--warning-soft)' }
  if (grade === 'B')  return { color: 'var(--accent-text)',  bg: 'var(--accent-soft)' }
  return { color: 'var(--danger-text)', bg: 'var(--danger-soft)' }
}

function verificationBadgeStyle(level) {
  if (level === 'Verified') {
    return { bg: 'var(--success-soft)', text: 'var(--success-text)', border: 'var(--success)', icon: ShieldCheck }
  }
  if (level === 'Partially verified') {
    return { bg: 'var(--warning-soft)', text: 'var(--warning-text)', border: 'var(--warning)', icon: ShieldAlert }
  }
  return { bg: 'var(--danger-soft)', text: 'var(--danger-text)', border: 'var(--danger)', icon: AlertTriangle }
}

export default function QualityGrader() {
  const { user, data, cropName, notify, lang } = useApp()
  const txt = COPY[lang] || COPY.en

  const [crop, setCrop] = useState('tomato')
  const [selectedMandiId, setSelectedMandiId] = useState('')
  const [session, setSession] = useState(null) // { sessionId, challengeCode, expiresAt }
  const [secondsLeft, setSecondsLeft] = useState(0)

  const [cameraOn, setCameraOn] = useState(false)
  const [capturingGps, setCapturingGps] = useState(false)
  const [captureError, setCaptureError] = useState('')
  const [weakGpsDetected, setWeakGpsDetected] = useState(false)
  const [allowWeakGps, setAllowWeakGps] = useState(false)
  const [photos, setPhotos] = useState([]) // [{ id, dataUrl, lat, lng, accuracy, capturedAt }]

  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState(null)
  const [usedSample, setUsedSample] = useState(null)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const canvasRef = useRef(null)

  // Countdown timer for active session
  useEffect(() => {
    if (!session?.expiresAt) { setSecondsLeft(0); return }
    const tick = () => {
      const rem = Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000))
      setSecondsLeft(rem)
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [session])

  // Cleanup camera stream on unmount
  useEffect(() => {
    return () => stopCameraStream()
  }, [])

  function stopCameraStream() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop())
      streamRef.current = null
    }
    setCameraOn(false)
  }

  // Resolve farmer's registered district coords
  const registeredLocation = useMemo(() => {
    const distId = String(user?.district || '').toLowerCase()
    const found = KARNATAKA_DISTRICTS.find(d => d.id === distId || d.name.en.toLowerCase() === distId)
    return {
      village: user?.village || '',
      district: found?.name?.en || user?.district || 'Karnal',
      lat: found?.lat ?? null,
      lng: found?.lng ?? null,
    }
  }, [user])

  const selectedMandi = useMemo(() => {
    if (!selectedMandiId) return null
    const m = (data?.mandis || []).find(x => x.id === selectedMandiId)
    return m ? { id: m.id, name: m.name, lat: m.lat, lng: m.lng } : null
  }, [selectedMandiId, data])

  // ── 1. Request one-time challenge session from backend ─────────────────────
  async function startSession() {
    setCaptureError('')
    setResult(null)
    setUsedSample(null)
    const jwtToken = localStorage.getItem('ks:jwt')
    if (!jwtToken) {
      setCaptureError('Please log in first to start a verified capture session.')
      return
    }
    try {
      const res = await fetch(SESSION_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwtToken}` },
      })
      const json = await res.json()
      if (!res.ok) {
        setCaptureError(json.error || 'Could not start capture session.')
        return
      }
      setSession(json)
      setPhotos([])
      notify(`Challenge code ready: ${json.challengeCode}`)
    } catch {
      setCaptureError('Network error: make sure the KisanSetu server is running.')
    }
  }

  // ── 2. Open in-app camera (getUserMedia only) ──────────────────────────────
  async function openCamera() {
    setCaptureError('')
    if (typeof window !== 'undefined' && !window.isSecureContext && window.location.hostname !== 'localhost') {
      setCaptureError(txt.cameraHttps)
      return
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCaptureError(txt.cameraHttps)
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      })
      streamRef.current = stream
      setCameraOn(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play().catch(() => {})
        }
      }, 60)
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCaptureError(txt.cameraDenied)
      } else {
        setCaptureError(`Camera error: ${err.message || 'No camera available.'}`)
      }
    }
  }

  // ── 3. Capture photo + require high-accuracy GPS (<= 100 m) ────────────────
  function getGeoPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error(txt.gpsUnavailable))
        return
      }
      navigator.geolocation.getCurrentPosition(
        pos => resolve(pos),
        err => {
          if (err.code === 1) reject(new Error(txt.gpsDenied))
          else reject(new Error(txt.gpsUnavailable))
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      )
    })
  }

  async function captureGeoPhoto() {
    if (!videoRef.current || !canvasRef.current) return
    if (photos.length >= 5) {
      notify('Maximum 5 photos per session.')
      return
    }
    setCaptureError('')
    setWeakGpsDetected(false)
    setCapturingGps(true)

    try {
      const pos = await getGeoPosition()
      const { latitude: lat, longitude: lng, accuracy } = pos.coords

      // Block capture if GPS accuracy > 100 m (unless laptop demo override is enabled)
      if (!Number.isFinite(accuracy) || (accuracy > 100 && !allowWeakGps)) {
        setWeakGpsDetected(true)
        setCaptureError(`${txt.gpsWeak} (Current accuracy: ±${Math.round(accuracy)} m)`)
        return
      }

      const video = videoRef.current
      const canvas = canvasRef.current
      canvas.width = video.videoWidth || 960
      canvas.height = video.videoHeight || 720
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
      const dataUrl = canvas.toDataURL('image/jpeg', 0.86)

      setPhotos(prev => [
        ...prev,
        {
          id: `ph-${Date.now()}`,
          dataUrl,
          lat,
          lng,
          accuracy: Math.round(accuracy),
          capturedAt: Date.now(),
        },
      ])
      notify(`Photo #${photos.length + 1} captured (±${Math.round(accuracy)} m GPS)`)
    } catch (err) {
      setCaptureError(err.message)
    } finally {
      setCapturingGps(false)
    }
  }

  // ── 4. Send captured photos to backend for 7 checks + Gemini Vision ────────
  async function runVerifiedAnalysis() {
    if (!session || photos.length === 0) return
    setCaptureError('')
    setAnalyzing(true)
    stopCameraStream()

    const jwtToken = localStorage.getItem('ks:jwt')
    try {
      const res = await fetch(ANALYZE_API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${jwtToken}`,
        },
        body: JSON.stringify({
          sessionId: session.sessionId,
          cropId: crop,
          language: lang || 'en',
          registeredLocation,
          selectedMandi,
          photos: photos.map(p => ({
            imageBase64: p.dataUrl,
            lat: p.lat,
            lng: p.lng,
            accuracy: p.accuracy,
            capturedAt: p.capturedAt,
          })),
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setCaptureError(json.error || 'Analysis failed.')
        return
      }
      setResult({ ...json, ...gradeColors(json.grade), isDemo: false })
    } catch {
      setCaptureError('Network error while analyzing photos.')
    } finally {
      setAnalyzing(false)
    }
  }

  // ── 5. Demo Sample Images mode (explicitly marked Unverified) ──────────────
  function useSampleImage(sample) {
    stopCameraStream()
    setSession(null)
    setPhotos([])
    setCaptureError('')
    setUsedSample(sample)
    setCrop(sample.crop)
    setResult(null)
    setAnalyzing(true)
    setTimeout(() => {
      setResult({
        grade: sample.expectedGrade,
        label: sample.expectedGrade === 'A+' ? 'Premium' : sample.expectedGrade === 'A' ? 'Standard' : 'Good',
        pricePremium: sample.expectedGrade === 'A+' ? 8 : sample.expectedGrade === 'A' ? 3 : 0,
        ...gradeColors(sample.expectedGrade),
        isDemo: true,
        verificationLevel: 'Unverified',
        trustScore: 0,
        publicLocation: { village: '', district: registeredLocation.district },
        checks: [
          { id: 'demo_mode', name: 'Live Camera & GPS Capture', passed: false, detail: 'Demo sample image used — no live camera, GPS, or challenge code.' },
        ],
        findings: ['✅ Demo visual analysis complete', `🌱 Sample: ${sample.label}`],
        recommendations: ['Use Live Camera with GPS & Challenge Code to earn a Verified badge.'],
      })
      setAnalyzing(false)
    }, 900)
  }

  function resetAll() {
    stopCameraStream()
    setSession(null)
    setPhotos([])
    setResult(null)
    setUsedSample(null)
    setCaptureError('')
  }

  const tips = CROP_GRADING_TIPS[crop] || CROP_GRADING_TIPS.default

  return (
    <div>
      <PageTitle title={txt.title} subtitle={txt.subtitle} />

      {/* Disclaimer */}
      <div className="mb-4 flex items-start gap-2 rounded-lg border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-800 dark:border-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <p><strong>Indicative only:</strong> {txt.disclaimer}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Camera + Geo Capture */}
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Crop Type">
              <Select value={crop} onChange={e => setCrop(e.target.value)} disabled={analyzing}>
                {CROPS.map(c => (
                  <option key={c.id} value={c.id}>{c.name.en}</option>
                ))}
              </Select>
            </Field>
            <Field label="Target Mandi (optional)">
              <Select value={selectedMandiId} onChange={e => setSelectedMandiId(e.target.value)} disabled={analyzing}>
                <option value="">Use Registered District ({registeredLocation.district})</option>
                {(data?.mandis || []).map(m => (
                  <option key={m.id} value={m.id}>{m.name} ({m.district})</option>
                ))}
              </Select>
            </Field>
          </div>

          {/* Step 1: Challenge Session Banner */}
          {!session ? (
            <Card className="space-y-3 border-2 border-dashed border-paddy/40 text-center py-6">
              <Lock className="mx-auto h-8 w-8 text-paddy" />
              <div>
                <p className="font-semibold text-ink dark:text-rice">Anti-Fake Geo-Verified Capture</p>
                <p className="text-xs text-muted mt-1">
                  Gallery uploads are disabled. Start a session to get your one-time challenge code and unlock the live camera.
                </p>
              </div>
              <Button onClick={startSession} className="mx-auto">
                <Camera className="h-4 w-4 mr-2" /> {txt.startSession}
              </Button>
            </Card>
          ) : (
            <Card className="space-y-4">
              {/* Challenge Code Box */}
              <div className="flex items-center justify-between rounded-xl px-4 py-3"
                style={{ background: 'var(--surface-2, var(--surface))', border: '2px solid var(--primary)' }}>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{txt.challengeTitle}</p>
                  <p className="font-mono text-3xl font-black tracking-widest" style={{ color: 'var(--primary)' }}>
                    {session.challengeCode}
                  </p>
                  <p className="text-xs text-muted mt-0.5">{txt.challengeHint}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
                    style={{ background: secondsLeft > 60 ? '#dcfce7' : '#fee2e2', color: secondsLeft > 60 ? '#14532d' : '#7f1d1d' }}>
                    <Clock className="h-3.5 w-3.5" />
                    {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                  </span>
                </div>
              </div>

              {/* Camera Viewport */}
              {cameraOn ? (
                <div className="space-y-3">
                  <div className="relative overflow-hidden rounded-xl bg-black">
                    <video ref={videoRef} playsInline muted className="w-full max-h-72 object-cover" />
                    <div className="absolute top-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white">
                      {photos.length === 0 ? `Photo 1: Show code ${session.challengeCode}` : `Photo ${photos.length + 1} of 5`}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={captureGeoPhoto} disabled={capturingGps || photos.length >= 5} className="flex-1">
                      <Camera className="h-4 w-4 mr-2" />
                      {capturingGps ? txt.capturingGps : txt.capturePhoto}
                    </Button>
                    <Button variant="ghost" onClick={stopCameraStream}>
                      {txt.stopCamera}
                    </Button>
                  </div>
                </div>
              ) : (
                <Button onClick={openCamera} className="w-full" disabled={secondsLeft === 0}>
                  <Camera className="h-4 w-4 mr-2" /> {txt.openCamera}
                </Button>
              )}

              {/* Captured Thumbnails with Time & Location-OK Badge */}
              {photos.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                    Captured Photos ({photos.length}/5 · min 2 for Verified)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {photos.map((p, idx) => (
                      <div key={p.id} className="relative overflow-hidden rounded-xl border border-paddy/20">
                        <img src={p.dataUrl} alt={`Capture ${idx + 1}`} className="h-24 w-full object-cover" />
                        <button
                          onClick={() => setPhotos(prev => prev.filter(x => x.id !== p.id))}
                          className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white hover:bg-red-600"
                          title="Remove photo"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                        <div className="absolute inset-x-0 bottom-0 bg-black/75 px-1.5 py-1 text-[10px] text-white flex items-center justify-between">
                          <span>{new Date(p.capturedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                          <span className="inline-flex items-center gap-0.5 text-green-300 font-semibold">
                            <MapPin className="h-2.5 w-2.5" /> ±{p.accuracy}m
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Analyze Button */}
              {photos.length > 0 && (
                <div className="flex gap-2">
                  <Button onClick={runVerifiedAnalysis} disabled={analyzing || secondsLeft === 0} className="flex-1">
                    <Sparkles className="h-4 w-4 mr-2" /> {txt.analyzeBtn}
                  </Button>
                  <Button variant="ghost" onClick={resetAll}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </Card>
          )}

          {/* Error Banner */}
          {captureError && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-800 space-y-2">
              <div className="flex items-start gap-2">
                <XCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{captureError}</span>
              </div>
              {weakGpsDetected && !allowWeakGps && (
                <div className="pl-6 space-y-1.5 text-xs text-red-700">
                  <p>Testing on a laptop indoors? Windows Wi-Fi location is usually ±100–150 m. You can either press <strong>F12 → Ctrl+Shift+P → Sensors</strong> to simulate GPS, or allow weak GPS for demo (result will be marked <strong>Unverified</strong>):</p>
                  <button
                    type="button"
                    onClick={() => { setAllowWeakGps(true); setCaptureError(''); setWeakGpsDetected(false); notify('Laptop weak GPS allowed (Unverified demo mode)') }}
                    className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800 transition"
                  >
                    Allow Weak Laptop GPS (Demo — Unverified)
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Demo Sample Images (Unverified) */}
          <Card>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-1">{txt.demoLabel}</p>
            <p className="text-xs text-muted mb-2">{txt.demoNote}</p>
            <div className="flex gap-2">
              {SAMPLE_IMAGES.map(s => (
                <button key={s.label} onClick={() => useSampleImage(s)}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-lg border p-2.5 text-xs transition ${usedSample?.label === s.label ? 'border-paddy bg-paddy-soft/50' : 'border-paddy/10 hover:border-paddy/30'}`}>
                  <span className="text-2xl">{s.emoji}</span>
                  <span className="font-medium text-center leading-tight">{s.label}</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-800 font-semibold">Unverified</span>
                </button>
              ))}
            </div>
          </Card>

          {/* Quality Tips */}
          <Card>
            <p className="mb-2 font-semibold text-sm text-ink dark:text-rice">📸 Tips for better grading of {cropName(crop)}</p>
            <ul className="space-y-1 text-xs text-muted">
              {tips.map((tip, i) => <li key={i}>• {tip}</li>)}
            </ul>
          </Card>
        </div>

        {/* Right: Verification & Grading Result */}
        <div>
          <canvas ref={canvasRef} className="hidden" />

          {analyzing && (
            <Card className="flex flex-col items-center gap-4 py-12 text-center">
              <div className="relative h-20 w-20">
                <div className="absolute inset-0 rounded-full border-4 border-paddy/20" />
                <div className="absolute inset-0 animate-spin rounded-full border-4 border-paddy border-t-transparent" />
                <span className="absolute inset-0 flex items-center justify-center text-2xl">🛡️</span>
              </div>
              <div>
                <p className="font-display text-lg text-ink dark:text-rice">{txt.analyzing}</p>
                <p className="text-xs text-muted mt-1">Checking GPS, timestamp, pHash, challenge code & crop quality…</p>
              </div>
            </Card>
          )}

          <AnimatePresence>
            {result && !analyzing && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                {/* Verification Level Banner */}
                {(() => {
                  const badge = verificationBadgeStyle(result.verificationLevel)
                  const Icon = badge.icon
                  return (
                    <Card style={{ background: badge.bg, borderColor: badge.border, color: badge.text }} className="border-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Icon className="h-6 w-6 shrink-0" />
                          <div>
                            <p className="text-xs font-bold uppercase tracking-wider opacity-80">Verification Level</p>
                            <p className="text-xl font-extrabold">{result.verificationLevel}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold uppercase opacity-80">Trust Score</p>
                          <p className="text-2xl font-black">{result.trustScore}/100</p>
                        </div>
                      </div>
                      {result.publicLocation?.district && (
                        <p className="mt-2 text-xs font-medium opacity-90 flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          Location shown to buyers: {result.publicLocation.village ? `${result.publicLocation.village}, ` : ''}{result.publicLocation.district} (exact GPS kept private)
                        </p>
                      )}
                    </Card>
                  )
                })()}

                {/* Anti-Fake Checks Breakdown */}
                <Card>
                  <p className="mb-2.5 font-semibold text-ink dark:text-rice">Verification Checks</p>
                  <div className="space-y-2">
                    {(result.checks || []).map(chk => (
                      <div key={chk.id} className="flex items-start gap-2 text-xs rounded-lg p-2"
                        style={{ background: chk.passed ? 'rgba(22,163,74,0.08)' : 'rgba(220,38,38,0.08)' }}>
                        {chk.passed
                          ? <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                          : <XCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />}
                        <div>
                          <p className="font-semibold text-ink dark:text-rice">{chk.name}</p>
                          <p className="text-muted">{chk.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Grade Result */}
                <Card className="text-center" style={{ background: result.bg, color: result.color }}>
                  <div className="mb-3">
                    <p className="text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>AI Quality Grade</p>
                    <p className="font-display text-6xl" style={{ color: result.color }}>{result.grade}</p>
                    <p className="text-lg font-semibold" style={{ color: result.color }}>{result.label}</p>
                  </div>
                  <div className="flex justify-center gap-6 text-sm">
                    <div>
                      <p className="text-muted text-xs">Market Impact</p>
                      <p className={`font-semibold ${result.pricePremium >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                        {result.pricePremium >= 0 ? '+' : ''}{result.pricePremium}% vs standard
                      </p>
                    </div>
                    <div>
                      <p className="text-muted text-xs">Buyer Appeal</p>
                      <p className="font-semibold text-ink dark:text-rice">
                        {result.grade === 'A+' ? 'Export Quality' : result.grade === 'A' ? 'Premium Market' : result.grade === 'B+' ? 'Local Mandi' : result.grade === 'B' ? 'Processing Units' : 'Distressed Sale'}
                      </p>
                    </div>
                  </div>
                </Card>

                {/* Findings & Recommendations */}
                <Card>
                  <p className="mb-2 font-semibold text-ink dark:text-rice">Analysis Findings</p>
                  <ul className="space-y-1.5 text-sm">
                    {(result.findings || []).map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </Card>

                <Card>
                  <p className="mb-2 font-semibold text-ink dark:text-rice">💡 Recommendations</p>
                  <ul className="space-y-1.5 text-sm text-muted">
                    {(result.recommendations || []).map((r, i) => <li key={i}>• {r}</li>)}
                  </ul>
                </Card>

                <Button variant="ghost" className="w-full" onClick={resetAll}>
                  <RotateCcw className="h-4 w-4 mr-2" /> {txt.reset}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {!result && !analyzing && (
            <Card className="flex flex-col items-center gap-3 py-12 text-center text-muted">
              <span className="text-5xl opacity-30">🛡️</span>
              <p>Start a verified camera session or try a demo sample to see AI quality & anti-fake checks</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
