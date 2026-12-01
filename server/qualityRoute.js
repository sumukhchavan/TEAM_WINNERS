'use strict'
/**
 * qualityRoute.js — Anti-Fake, Geo-Verified AI Crop Quality Grader API
 * ---------------------------------------------------------------------
 * Endpoints:
 *   POST /api/quality/session — Create a 10-min challenge-code capture session (JWT required)
 *   POST /api/quality/analyze — Validate 1-5 geo-tagged camera photos, run 7 anti-fake checks,
 *                               strip EXIF, compute pHash, call Gemini Vision, save audit log.
 */

const express   = require('express')
const crypto    = require('crypto')
const fs        = require('fs')
const path      = require('path')
const jwt       = require('jsonwebtoken')
const rateLimit = require('express-rate-limit')
const sharp     = require('sharp')

const router = express.Router()

// ── Load verification thresholds ─────────────────────────────────────────────
const CONFIG_PATH = path.join(__dirname, 'config', 'verification.json')
function loadConfig() {
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'))
}

// ── Persistent JSON Store (sessions, hashes, results, auditLog) ──────────────
const DATA_DIR   = path.join(__dirname, 'data')
const STORE_PATH = path.join(DATA_DIR, 'qualityStore.json')

function readStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  if (!fs.existsSync(STORE_PATH)) {
    const initial = { sessions: {}, photoHashes: [], analyses: [], auditLog: [] }
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2))
    return initial
  }
  return JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'))
}

function writeStore(store) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
  const tmp = STORE_PATH + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2))
  fs.renameSync(tmp, STORE_PATH)
}

function appendAudit(store, event, details) {
  store.auditLog.push({
    id: `aud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
    event,
    ...details,
  })
  // Keep audit log bounded to last 1000 entries
  if (store.auditLog.length > 1000) {
    store.auditLog = store.auditLog.slice(-1000)
  }
}

// ── Rate limiting ────────────────────────────────────────────────────────────
const qualityLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many quality check requests. Please wait a few minutes.' },
})
router.use(qualityLimiter)

// ── JWT Middleware ───────────────────────────────────────────────────────────
function requireJwt(req, res, next) {
  const header = req.headers.authorization || ''
  const token  = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ error: 'Authentication required. Please log in first.' })
  try {
    req.farmerPayload = jwt.verify(token, process.env.JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ error: 'Session expired. Please log in again.' })
  }
}

// ── Geo helpers (Haversine) ──────────────────────────────────────────────────
function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000
  const toRad = d => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// ── Image re-encode (strips EXIF) + 64-bit dHash (perceptual hash) ───────────
async function reencodeAndHash(base64Str) {
  const match = String(base64Str || '').match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i)
  if (!match) throw new Error('Invalid image format. Only JPEG, PNG, or WebP base64 is accepted.')

  const inputBuffer = Buffer.from(match[2], 'base64')
  const cfg = loadConfig()
  if (inputBuffer.length === 0 || inputBuffer.length > cfg.maxImageBytes) {
    throw new Error(`Image size must be under ${Math.round(cfg.maxImageBytes / 1048576)} MB.`)
  }

  // Re-encode to clean JPEG without .withMetadata() → strips ALL EXIF/IPTC/XMP
  const cleanJpegBuffer = await sharp(inputBuffer)
    .rotate() // apply orientation before stripping EXIF
    .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toBuffer()

  // Compute 64-bit perceptual difference hash (9x8 grayscale)
  const raw = await sharp(cleanJpegBuffer)
    .grayscale()
    .resize(9, 8, { fit: 'fill' })
    .raw()
    .toBuffer()

  let hashBits = ''
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const left  = raw[row * 9 + col]
      const right = raw[row * 9 + col + 1]
      hashBits += left > right ? '1' : '0'
    }
  }
  const phash = BigInt('0b' + hashBits).toString(16).padStart(16, '0')
  return { cleanJpegBuffer, phash }
}

function hammingDistanceHex(h1, h2) {
  let x = BigInt('0x' + h1) ^ BigInt('0x' + h2)
  let dist = 0
  while (x > 0n) {
    dist += Number(x & 1n)
    x >>= 1n
  }
  return dist
}

// ── Gemini Vision helper ─────────────────────────────────────────────────────
let genAIClient = null
function getGenAI() {
  if (genAIClient) return genAIClient
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY not set in server/.env')
  const { GoogleGenerativeAI } = require('@google/generative-ai')
  genAIClient = new GoogleGenerativeAI(apiKey)
  return genAIClient
}

async function analyzeWithGeminiVision({ cleanImages, challengeCode, cropId, language }) {
  const genAI = getGenAI()
  const primary = process.env.GEMINI_MODEL || 'gemini-3.5-flash'
  const modelsToTry = Array.from(new Set([primary, 'gemini-3.5-flash', 'gemini-3.1-flash-lite']))

  const prompt = `You are KisanSetu's anti-fraud crop quality inspector AI.
Analyze the attached ${cleanImages.length} crop photo(s) for crop "${cropId}".
The farmer was given a one-time challenge code "${challengeCode}" to write on paper and include in the FIRST photo.

Return ONLY valid JSON (no markdown, no backticks) with this exact structure:
{
  "challengeVisible": true or false,
  "challengeReason": "short explanation in ${language || 'en'}",
  "screenOrPrintSuspected": true or false,
  "spoofReason": "short explanation if screen/moiré/print borders detected, else empty string",
  "cropMatchesSelected": true or false,
  "grade": "A+" | "A" | "B+" | "B" | "C",
  "label": "Premium" | "Standard" | "Good" | "Average" | "Below Average",
  "pricePremium": number (e.g. 8, 3, 0, -3, -8),
  "findings": ["3-4 concise bullet observations about color, defects, uniformity, moisture/freshness in ${language || 'en'}"],
  "recommendations": ["2-3 practical next-step tips for the farmer in ${language || 'en'}"]
}`

  const parts = [
    { text: prompt },
    ...cleanImages.map(buf => ({
      inlineData: {
        mimeType: 'image/jpeg',
        data: buf.toString('base64'),
      },
    })),
  ]

  let lastErr = null
  for (const modelName of modelsToTry) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName })
      const res = await model.generateContent(parts)
      const rawText = res.response.candidates?.[0]?.content?.parts?.[0]?.text || ''
      const cleaned = rawText.replace(/```json\s*/gi, '').replace(/```/g, '').trim()
      return JSON.parse(cleaned)
    } catch (err) {
      lastErr = err
      const msg = err.message || ''
      if (msg.includes('503') || msg.includes('404') || msg.includes('high demand') || msg.includes('fetch failed')) {
        continue
      }
      if (err instanceof SyntaxError) {
        // Retry next model if JSON parse failed
        continue
      }
      throw err
    }
  }
  throw lastErr || new Error('Gemini Vision failed')
}

// ── POST /api/quality/session ────────────────────────────────────────────────
router.post('/session', requireJwt, (req, res) => {
  const farmerId = req.farmerPayload.mobile
  const cfg = loadConfig()
  const now = Date.now()
  const expiresAt = now + cfg.sessionExpiryMinutes * 60 * 1000
  const challengeCode = String(crypto.randomInt(100000, 1000000))
  const sessionId = `qs-${now}-${crypto.randomBytes(4).toString('hex')}`

  const store = readStore()
  store.sessions[sessionId] = {
    sessionId,
    farmerId,
    challengeCode,
    createdAt: now,
    expiresAt,
    status: 'pending',
  }
  appendAudit(store, 'SESSION_CREATED', { sessionId, farmerId })
  writeStore(store)

  return res.json({
    sessionId,
    challengeCode,
    expiresAt,
    expiresInSeconds: cfg.sessionExpiryMinutes * 60,
  })
})

// ── POST /api/quality/analyze ────────────────────────────────────────────────
router.post('/analyze', requireJwt, async (req, res) => {
  const farmerId = req.farmerPayload.mobile
  const serverNow = Date.now()
  const cfg = loadConfig()

  const {
    sessionId,
    cropId = 'tomato',
    language = 'en',
    registeredLocation = {},
    selectedMandi = null,
    photos = [],
  } = req.body || {}

  // Validate session
  const store = readStore()
  const session = store.sessions[sessionId]
  if (!session || session.farmerId !== farmerId) {
    return res.status(400).json({ error: 'Invalid or unknown capture session. Please start a new session.' })
  }
  if (serverNow > session.expiresAt) {
    session.status = 'expired'
    appendAudit(store, 'SESSION_EXPIRED', { sessionId, farmerId })
    writeStore(store)
    return res.status(400).json({ error: 'Capture session expired (10 min limit). Please start a new session.' })
  }
  if (session.status === 'completed') {
    return res.status(400).json({ error: 'This capture session was already used. Start a new session for fresh photos.' })
  }

  // Validate photos array
  if (!Array.isArray(photos) || photos.length === 0) {
    return res.status(400).json({ error: 'At least 1 camera photo is required.' })
  }
  if (photos.length > cfg.maxPhotosPerAnalysis) {
    return res.status(400).json({ error: `Maximum ${cfg.maxPhotosPerAnalysis} photos allowed per analysis.` })
  }

  // ── Re-encode every photo (strip EXIF) + compute pHash ──────────────────────
  const processedPhotos = []
  try {
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i]
      const { cleanJpegBuffer, phash } = await reencodeAndHash(p.imageBase64)
      processedPhotos.push({
        index: i,
        cleanJpegBuffer,
        phash,
        lat: Number(p.lat),
        lng: Number(p.lng),
        accuracy: Number(p.accuracy),
        capturedAt: Number(p.capturedAt),
      })
    }
  } catch (err) {
    return res.status(400).json({ error: err.message })
  }

  // ── Run the 7 Anti-Fake Checks ──────────────────────────────────────────────
  const checks = []

  // Check 1: Server-time vs client capture time difference < 2 minutes
  const maxTimeDiffMs = cfg.maxClientServerTimeDiffSeconds * 1000
  const timeViolations = processedPhotos.filter(
    p => !Number.isFinite(p.capturedAt) || Math.abs(serverNow - p.capturedAt) > maxTimeDiffMs
  )
  checks.push({
    id: 'server_client_time',
    name: 'Fresh Capture Time',
    passed: timeViolations.length === 0,
    critical: true,
    detail: timeViolations.length === 0
      ? `All photos captured within ${cfg.maxClientServerTimeDiffSeconds}s of server time.`
      : `${timeViolations.length} photo(s) have a clock mismatch > ${cfg.maxClientServerTimeDiffSeconds}s from server time.`,
  })

  // Check 2: GPS accuracy <= 100 m for every photo
  const badGps = processedPhotos.filter(
    p => !Number.isFinite(p.lat) || !Number.isFinite(p.lng) || !Number.isFinite(p.accuracy) || p.accuracy <= 0 || p.accuracy > cfg.maxGpsAccuracyMeters
  )
  checks.push({
    id: 'gps_accuracy',
    name: 'GPS Accuracy (≤ 100 m)',
    passed: badGps.length === 0,
    critical: true,
    detail: badGps.length === 0
      ? `All photos have high-accuracy GPS (max ±${Math.round(Math.max(...processedPhotos.map(p => p.accuracy)))} m).`
      : `${badGps.length} photo(s) had missing or low GPS accuracy (> ${cfg.maxGpsAccuracyMeters} m).`,
  })

  // Check 3: All photos within 150 m of each other AND within 15-minute window
  let maxInterDist = 0
  let clusterValid = badGps.length === 0
  if (clusterValid && processedPhotos.length > 1) {
    for (let i = 0; i < processedPhotos.length; i++) {
      for (let j = i + 1; j < processedPhotos.length; j++) {
        const d = haversineMeters(
          processedPhotos[i].lat, processedPhotos[i].lng,
          processedPhotos[j].lat, processedPhotos[j].lng
        )
        if (d > maxInterDist) maxInterDist = d
      }
    }
    if (maxInterDist > cfg.maxInterPhotoDistanceMeters) clusterValid = false
  }
  const captureTimes = processedPhotos.map(p => p.capturedAt).filter(Number.isFinite)
  const spanMs = captureTimes.length > 1 ? Math.max(...captureTimes) - Math.min(...captureTimes) : 0
  const spanOk = captureTimes.length === processedPhotos.length && spanMs <= cfg.maxCaptureWindowMinutes * 60 * 1000
  checks.push({
    id: 'spatial_temporal_cluster',
    name: 'Same Place & Time Window',
    passed: clusterValid && spanOk,
    critical: true,
    detail: (clusterValid && spanOk)
      ? `Photos taken within ${Math.round(maxInterDist)} m and ${Math.round(spanMs / 1000)}s of each other.`
      : !clusterValid
        ? `Photos are ${Math.round(maxInterDist)} m apart (limit ${cfg.maxInterPhotoDistanceMeters} m) or GPS invalid.`
        : `Photos span more than ${cfg.maxCaptureWindowMinutes} minutes.`,
  })

  // Check 4: Distance between photo centroid and registered location or selected mandi
  const refLoc = (selectedMandi && Number.isFinite(Number(selectedMandi.lat)) && Number.isFinite(Number(selectedMandi.lng)))
    ? { lat: Number(selectedMandi.lat), lng: Number(selectedMandi.lng), label: selectedMandi.name || 'selected mandi' }
    : (Number.isFinite(Number(registeredLocation?.lat)) && Number.isFinite(Number(registeredLocation?.lng)))
      ? { lat: Number(registeredLocation.lat), lng: Number(registeredLocation.lng), label: registeredLocation.district || 'registered location' }
      : null

  let radiusPassed = false
  let radiusDetail = 'No reference farm/mandi coordinates available to verify location radius.'
  if (refLoc && badGps.length === 0) {
    const avgLat = processedPhotos.reduce((s, p) => s + p.lat, 0) / processedPhotos.length
    const avgLng = processedPhotos.reduce((s, p) => s + p.lng, 0) / processedPhotos.length
    const distKm = haversineMeters(avgLat, avgLng, refLoc.lat, refLoc.lng) / 1000
    radiusPassed = distKm <= cfg.maxRegisteredLocationRadiusKm
    radiusDetail = radiusPassed
      ? `Photos taken ${distKm.toFixed(1)} km from ${refLoc.label} (within ${cfg.maxRegisteredLocationRadiusKm} km limit).`
      : `Photos taken ${distKm.toFixed(1)} km away from ${refLoc.label} (exceeds ${cfg.maxRegisteredLocationRadiusKm} km limit).`
  }
  checks.push({
    id: 'location_radius',
    name: 'Near Farm / Selected Mandi',
    passed: radiusPassed,
    critical: false,
    detail: radiusDetail,
  })

  // Check 5: Perceptual Hash (pHash) anti-reuse check across ALL farmers
  const duplicates = []
  for (const p of processedPhotos) {
    for (const stored of store.photoHashes) {
      const dist = hammingDistanceHex(p.phash, stored.phash)
      if (dist <= cfg.phashHammingThreshold) {
        duplicates.push({ photoIndex: p.index + 1, matchedFarmer: stored.farmerId === farmerId ? 'you' : 'another farmer', dist })
        break
      }
    }
  }
  checks.push({
    id: 'phash_uniqueness',
    name: 'Original Photo (No Reuse)',
    passed: duplicates.length === 0,
    critical: true,
    detail: duplicates.length === 0
      ? 'No matching photo hashes found in KisanSetu database.'
      : `Photo #${duplicates[0].photoIndex} matches a previously submitted photo (${duplicates[0].matchedFarmer}).`,
  })

  // Check 6: Gemini Vision (challenge code in Photo 1 + screen/print spoof + crop grade)
  let visionResult = null
  let visionError = null
  try {
    visionResult = await analyzeWithGeminiVision({
      cleanImages: processedPhotos.map(p => p.cleanJpegBuffer),
      challengeCode: session.challengeCode,
      cropId,
      language,
    })
  } catch (err) {
    visionError = err.message
    console.error('[QualityAI Vision Error]', err.message)
  }

  const challengePassed = Boolean(visionResult?.challengeVisible)
  const notSpoofed = visionResult ? !visionResult.screenOrPrintSuspected : false

  checks.push({
    id: 'challenge_code_vision',
    name: `Challenge Code (${session.challengeCode}) Visible`,
    passed: challengePassed,
    critical: false,
    detail: visionError
      ? 'AI vision check could not run — challenge code unverified.'
      : challengePassed
        ? `Challenge code ${session.challengeCode} confirmed in first photo.`
        : (visionResult?.challengeReason || `Challenge code ${session.challengeCode} was not clearly visible in the first photo.`),
  })

  checks.push({
    id: 'anti_screen_spoof',
    name: 'Live Crop (Not Screen / Print)',
    passed: notSpoofed,
    critical: true,
    detail: visionError
      ? 'AI anti-spoof check unavailable.'
      : notSpoofed
        ? 'No screen glare, moiré pattern, or printed photo detected.'
        : (visionResult?.spoofReason || 'Photo appears to be taken of a screen or printed image.'),
  })

  // Check 7: Server re-encoding & EXIF stripped (always enforced on upload)
  checks.push({
    id: 'exif_stripped',
    name: 'EXIF Stripped & App Metadata Verified',
    passed: true,
    critical: false,
    detail: 'Images re-encoded server-side; EXIF stripped; verified using live app GPS & server timestamp.',
  })

  // ── Combine checks into Trust Score & Verification Level ────────────────────
  const passedCount = checks.filter(c => c.passed).length
  const trustScore = Math.round((passedCount / checks.length) * 100)
  const criticalFailed = checks.some(c => c.critical && !c.passed)
  const enoughPhotos = processedPhotos.length >= cfg.minPhotosForVerified

  let verificationLevel = 'Unverified'
  if (!criticalFailed && passedCount === checks.length && enoughPhotos) {
    verificationLevel = 'Verified'
  } else if (!criticalFailed && passedCount >= 5) {
    verificationLevel = 'Partially verified'
  } else {
    verificationLevel = 'Unverified'
  }

  // ── Persist session, hashes, coordinates (server-only), results, audit log ─
  session.status = 'completed'
  session.completedAt = serverNow

  for (const p of processedPhotos) {
    store.photoHashes.push({
      phash: p.phash,
      sessionId,
      farmerId,
      cropId,
      lat: p.lat,
      lng: p.lng,
      accuracy: p.accuracy,
      capturedAt: p.capturedAt,
      storedAt: serverNow,
    })
  }

  const publicLocation = {
    village: registeredLocation?.village || '',
    district: registeredLocation?.district || 'Unknown',
  }

  const analysisRecord = {
    id: `qa-${serverNow}`,
    sessionId,
    farmerId,
    cropId,
    photoCount: processedPhotos.length,
    verificationLevel,
    trustScore,
    checks,
    publicLocation,
    grade: visionResult?.grade || 'B',
    label: visionResult?.label || 'Indicative',
    createdAt: serverNow,
  }
  store.analyses.push(analysisRecord)

  appendAudit(store, 'QUALITY_ANALYZED', {
    sessionId,
    farmerId,
    cropId,
    verificationLevel,
    trustScore,
    passedChecks: checks.filter(c => c.passed).map(c => c.id),
    failedChecks: checks.filter(c => !c.passed).map(c => c.id),
  })
  writeStore(store)

  // Return response (NEVER expose exact coordinates to buyer/public summary)
  return res.json({
    sessionId,
    cropId,
    verificationLevel,
    trustScore,
    enoughPhotos,
    minPhotosForVerified: cfg.minPhotosForVerified,
    checks,
    publicLocation,
    grade: visionResult?.grade || 'B',
    label: visionResult?.label || 'Indicative (AI Vision Unavailable)',
    pricePremium: typeof visionResult?.pricePremium === 'number' ? visionResult.pricePremium : 0,
    findings: visionResult?.findings || ['⚠️ AI vision grading unavailable; capture checks completed.'],
    recommendations: visionResult?.recommendations || ['Capture 2+ clear photos with your challenge code visible for Verified status.'],
  })
})

module.exports = router
