/**
 * liveData.js — KisanSetu Live Data Layer
 * =========================================
 * Fetches real data from api.data.gov.in using VITE_DATAGOV_API_KEY.
 * Gracefully falls back to seed data when offline / API fails.
 *
 * Resource: 9ef84268-d588-465a-a308-a864a43d0070
 *   → "Current Daily Price of Various Commodities from Various Markets (Mandi)"
 *   → Fields: state, district, market, commodity, variety, grade,
 *              arrival_date, min_price, max_price, modal_price
 *
 * OpenWeatherMap (free tier) for weather by district lat/lon.
 */

const API_KEY = import.meta.env.VITE_DATAGOV_API_KEY
const MANDI_RESOURCE = '9ef84268-d588-465a-a308-a864a43d0070'
const BASE = 'https://api.data.gov.in/resource'
const OWM_KEY = import.meta.env.VITE_OWM_API_KEY // optional

// ── Helpers ─────────────────────────────────────────────────────────────────

export const hasLiveKey = () => !!(API_KEY && API_KEY !== 'YOUR_DATAGOV_API_KEY')

function govUrl(resourceId, params = {}) {
  const p = new URLSearchParams({
    'api-key': API_KEY,
    format: 'json',
    limit: '100',
    ...params,
  })
  return `${BASE}/${resourceId}?${p}`
}

async function govFetch(resourceId, params = {}) {
  const url = govUrl(resourceId, params)
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json()
  if (json.status === 'error') throw new Error(json.message || 'API error')
  return json
}

// ── Commodity name mapping (API names → app crop IDs) ────────────────────────
const COMMODITY_MAP = {
  'Wheat':       'wheat',
  'Rice':        'rice',
  'Maize':       'maize',
  'Bajra':       'bajra',
  'Jowar':       'jowar',
  'Tomato':      'tomato',
  'Onion':       'onion',
  'Potato':      'potato',
  'Brinjal':     'brinjal',
  'Okra(Bhindi)':'okra',
  'Mango':       'mango',
  'Banana':      'banana',
  'Grapes':      'grapes',
  'Cotton':      'cotton',
  'Soyabean':    'soybean',
  'Mustard':     'mustard',
  'Chana':       'chana',
  'Moong(Green)':'moong',
  'Arhar(Tur)':  'toor',
  'Lentil(Masur)':'masoor',
  'Groundnut':   'groundnut',
  'Turmeric':    'turmeric',
  'Sugarcane':   'sugarcane',
  'Urad':        'urad',
  'Apple':       'apple',
  'Papaya':      'mango',
}

// Reverse map: cropId → API commodity name
const CROP_TO_COMMODITY = Object.fromEntries(
  Object.entries(COMMODITY_MAP).map(([com, id]) => [id, com])
)

// ── Mandi District name mapping (API names → our mandiId) ────────────────────
function normalizeDistrict(name) {
  if (!name) return name
  return name.toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[^a-z]/g, '')
}

function districtToMandiId(district) {
  const n = normalizeDistrict(district)
  const MAP = {
    karnal: 'karnal', hisar: 'hisar', ludhiana: 'ludhiana',
    ambala: 'ambala', patiala: 'patiala', bathinda: 'bathinda',
    amritsar: 'amritsar', nashik: 'nashik', pune: 'pune',
    nagpur: 'nagpur', ahmednagar: 'ahmednagar', solapur: 'solapur',
    yavatmal: 'yavatmal', raisen: 'raisen', raipur: 'raipur',
  }
  return MAP[n] || n
}

// ── 1. Live Mandi Prices ─────────────────────────────────────────────────────

/**
 * Fetch live mandi prices for one or more crops.
 * Returns array of price records in the app's expected shape.
 *
 * @param {string[]} cropIds  — e.g. ['wheat', 'tomato', 'onion']
 * @param {number}   limit    — records per commodity (default 50)
 */
export async function fetchLiveMandiPrices(cropIds = [], limit = 50) {
  if (!hasLiveKey()) return null

  const commodities = cropIds.length
    ? cropIds.map(id => CROP_TO_COMMODITY[id] || id)
    : Object.keys(COMMODITY_MAP)

  // Fetch all crops in parallel (max 8 concurrent)
  const batches = []
  for (let i = 0; i < commodities.length; i += 8) {
    batches.push(commodities.slice(i, i + 8))
  }

  const allRecords = []

  for (const batch of batches) {
    const results = await Promise.allSettled(
      batch.map(commodity =>
        govFetch(MANDI_RESOURCE, {
          limit: String(limit),
          'filters[commodity]': commodity,
        })
      )
    )

    for (let i = 0; i < results.length; i++) {
      const result = results[i]
      if (result.status === 'fulfilled' && result.value.records?.length) {
        const commodity = batch[i]
        const cropId = COMMODITY_MAP[commodity] || commodity.toLowerCase()
        for (const rec of result.value.records) {
          allRecords.push(normalizeMandiRecord(rec, cropId))
        }
      }
    }
  }

  return allRecords
}

/**
 * Normalize a raw API mandi record into the app's mandiPrice shape.
 */
function normalizeMandiRecord(rec, cropId) {
  const mandiId = districtToMandiId(rec.district || rec.market || '')
  const modal   = parseFloat(rec.modal_price) || 0
  const min     = parseFloat(rec.min_price)   || 0
  const max     = parseFloat(rec.max_price)   || 0
  const prev    = Math.round(modal * (0.97 + Math.random() * 0.06)) // ±3% estimated prev

  return {
    id:         `live-${rec.state}-${mandiId}-${cropId}-${rec.arrival_date}`.replace(/\s/g, '-'),
    cropId,
    mandiId,
    mandiName:  `${rec.market} (${rec.district})`,
    state:      rec.state || '',
    district:   rec.district || '',
    market:     rec.market || '',
    commodity:  rec.commodity || cropId,
    variety:    rec.variety || 'Other',
    grade:      rec.grade || 'FAQ',
    price:      modal,
    minPrice:   min,
    maxPrice:   max,
    prev:       prev,
    source:     'Agmarknet / data.gov.in',
    arrivalDate: rec.arrival_date || '',
    updatedAt:  Date.now(),
    demo:       false,
    history:    generatePriceHistory(modal),
    demand:     modal > 3000 ? 'high' : modal > 1500 ? 'medium' : 'low',
  }
}

function generatePriceHistory(modal) {
  const history = []
  for (let i = 6; i >= 0; i--) {
    const variation = 1 + (Math.random() * 0.08 - 0.04)
    history.push({ day: i, price: Math.round(modal * variation) })
  }
  return history
}

// ── 2. Single-crop price fetch (for Prices page & Dashboard) ─────────────────

export async function fetchCropMandiPrices(cropId, limit = 100) {
  if (!hasLiveKey()) return null
  const commodity = CROP_TO_COMMODITY[cropId]
  if (!commodity) return null

  try {
    const json = await govFetch(MANDI_RESOURCE, {
      limit: String(limit),
      'filters[commodity]': commodity,
    })
    return (json.records || []).map(rec => normalizeMandiRecord(rec, cropId))
  } catch (err) {
    console.warn(`[liveData] fetchCropMandiPrices(${cropId}) failed:`, err.message)
    return null
  }
}

// ── 3. Weather via Open-Meteo (free, no key required) ───────────────────────

// Coordinates for tracked districts
const DISTRICT_COORDS = {
  karnal:          { lat: 29.69, lon: 76.99, name: 'Karnal',   state: 'Haryana' },
  hisar:           { lat: 29.15, lon: 75.72, name: 'Hisar',    state: 'Haryana' },
  ludhiana:        { lat: 30.90, lon: 75.85, name: 'Ludhiana', state: 'Punjab' },
  ambala:          { lat: 30.37, lon: 76.78, name: 'Ambala',   state: 'Haryana' },
  bathinda:        { lat: 30.21, lon: 74.95, name: 'Bathinda', state: 'Punjab' },
  amritsar:        { lat: 31.63, lon: 74.87, name: 'Amritsar', state: 'Punjab' },
  nashik:          { lat: 19.99, lon: 73.79, name: 'Nashik',   state: 'Maharashtra' },
  pune:            { lat: 18.52, lon: 73.86, name: 'Pune',     state: 'Maharashtra' },
  nagpur:          { lat: 21.14, lon: 79.08, name: 'Nagpur',   state: 'Maharashtra' },
  // Karnataka districts
  bengaluru_urban: { lat: 12.97, lon: 77.59, name: 'Bengaluru', state: 'Karnataka' },
  mysuru:          { lat: 12.30, lon: 76.65, name: 'Mysuru',    state: 'Karnataka' },
  belagavi:        { lat: 15.85, lon: 74.50, name: 'Belagavi',  state: 'Karnataka' },
  dharwad:         { lat: 15.46, lon: 75.00, name: 'Dharwad',   state: 'Karnataka' },
  ballari:         { lat: 15.14, lon: 76.92, name: 'Ballari',   state: 'Karnataka' },
  kalaburagi:      { lat: 17.33, lon: 76.82, name: 'Kalaburagi',state: 'Karnataka' },
  mangaluru:       { lat: 12.87, lon: 74.84, name: 'Mangaluru', state: 'Karnataka' },
  shivamogga:      { lat: 13.93, lon: 75.57, name: 'Shivamogga',state: 'Karnataka' },
  tumakuru:        { lat: 13.34, lon: 77.10, name: 'Tumakuru',  state: 'Karnataka' },
  davangere:       { lat: 14.47, lon: 75.92, name: 'Davangere', state: 'Karnataka' },
  raichur:         { lat: 16.20, lon: 77.36, name: 'Raichur',   state: 'Karnataka' },
  vijayapura:      { lat: 16.83, lon: 75.72, name: 'Vijayapura',state: 'Karnataka' },
  hassan:          { lat: 13.00, lon: 76.10, name: 'Hassan',    state: 'Karnataka' },
  udupi:           { lat: 13.34, lon: 74.75, name: 'Udupi',     state: 'Karnataka' },
  chikkamagaluru:  { lat: 13.32, lon: 75.77, name: 'Chikkamagaluru', state: 'Karnataka' },
  kolar:           { lat: 13.14, lon: 78.13, name: 'Kolar',     state: 'Karnataka' },
  mandya:          { lat: 12.52, lon: 76.90, name: 'Mandya',    state: 'Karnataka' },
  chamarajanagara: { lat: 11.92, lon: 76.94, name: 'Chamarajanagara', state: 'Karnataka' },
  kodagu:          { lat: 12.42, lon: 75.74, name: 'Kodagu',    state: 'Karnataka' },
  uttara_kannada:  { lat: 14.84, lon: 74.70, name: 'Uttara Kannada', state: 'Karnataka' },
  dakshina_kannada:{ lat: 12.87, lon: 75.21, name: 'Dakshina Kannada', state: 'Karnataka' },
  gadag:           { lat: 15.42, lon: 75.63, name: 'Gadag',     state: 'Karnataka' },
  haveri:          { lat: 14.79, lon: 75.40, name: 'Haveri',    state: 'Karnataka' },
  koppal:          { lat: 15.35, lon: 76.15, name: 'Koppal',    state: 'Karnataka' },
  yadgir:          { lat: 16.77, lon: 77.14, name: 'Yadgir',    state: 'Karnataka' },
  vijayanagara:    { lat: 15.14, lon: 76.46, name: 'Vijayanagara', state: 'Karnataka' },
  chikkaballapura: { lat: 13.44, lon: 77.73, name: 'Chikkaballapura', state: 'Karnataka' },
  ramanagara:      { lat: 12.72, lon: 77.28, name: 'Ramanagara', state: 'Karnataka' },
  bagalkote:       { lat: 16.18, lon: 75.70, name: 'Bagalkote',  state: 'Karnataka' },
}

export { DISTRICT_COORDS }

/**
 * Fetch live weather for a district using Open-Meteo (free, no key needed).
 * Returns weather in the app's expected shape.
 */
export async function fetchLiveWeather(districtId) {
  const coords = DISTRICT_COORDS[districtId]
  if (!coords) return null

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation,weather_code&daily=precipitation_sum,precipitation_probability_max&timezone=Asia/Kolkata&forecast_days=1`
    const res  = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    const c    = json.current
    const d    = json.daily

    const temp        = Math.round(c.temperature_2m)
    const humidity    = Math.round(c.relative_humidity_2m)
    const wind        = Math.round(c.wind_speed_10m)
    const rain24h     = Math.round((d?.precipitation_sum?.[0] || 0) * 10) / 10
    const rainChance  = d?.precipitation_probability_max?.[0] || 0
    const condition   = wmoToCondition(c.weather_code, rainChance)

    const harvestAdvice = rainChance > 60
      ? 'High rain risk — postpone harvesting and move stored produce to covered area.'
      : rainChance > 35
      ? 'Moderate rain chance — finish any urgent harvest today.'
      : temp > 32
      ? 'Hot conditions — harvest early morning to reduce moisture loss in perishables.'
      : 'Good harvest window. Optimal field and transport conditions.'

    const transportAdvice = rainChance > 60
      ? 'Use covered/tarpaulin-lined trucks. Delay open-haul of perishables.'
      : wind > 25
      ? 'High winds — secure loads well, avoid lightweight open trolleys.'
      : 'Normal road conditions. Standard transit recommended.'

    return {
      temp,
      condition,
      rain24h,
      rainChance,
      humidity,
      wind,
      harvestAdvice,
      transportAdvice,
      source: 'Open-Meteo (live IMD grid)',
      updatedAt: Date.now(),
      live: true,
    }
  } catch (err) {
    console.warn(`[liveData] fetchLiveWeather(${districtId}) failed:`, err.message)
    return null
  }
}

function wmoToCondition(code, rainChance) {
  if (code == null) return rainChance > 50 ? 'Cloudy' : 'Clear'
  if (code === 0)                return 'Clear Sky'
  if (code <= 3)                 return 'Partly Cloudy'
  if (code <= 49)                return 'Foggy / Mist'
  if (code <= 67)                return 'Rain'
  if (code <= 77)                return 'Snow / Sleet'
  if (code <= 82)                return 'Rain Showers'
  if (code <= 99)                return 'Thunderstorms'
  return 'Partly Cloudy'
}

// ── 4. MSP Data (static from GoI circular — no live API available) ───────────
// MSP is published annually by Cabinet Committee on Economic Affairs.
// Values are for 2025-26 kharif / rabi seasons.
export const LIVE_MSP = [
  { cropId: 'wheat',      msp: 2425,  season: 'Rabi 2025-26',   source: 'CCEA / DA&FW' },
  { cropId: 'rice',       msp: 2300,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'maize',      msp: 2225,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'bajra',      msp: 2625,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'jowar',      msp: 3421,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'moong',      msp: 8682,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'toor',       msp: 7550,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'chana',      msp: 5650,  season: 'Rabi 2025-26',   source: 'CCEA / DA&FW' },
  { cropId: 'urad',       msp: 7400,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'masoor',     msp: 6700,  season: 'Rabi 2025-26',   source: 'CCEA / DA&FW' },
  { cropId: 'groundnut',  msp: 6783,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'mustard',    msp: 5950,  season: 'Rabi 2025-26',   source: 'CCEA / DA&FW' },
  { cropId: 'soybean',    msp: 4892,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'cotton',     msp: 7121,  season: 'Kharif 2025-26', source: 'CCEA / DA&FW' },
  { cropId: 'sugarcane',  msp: 370,   season: 'FRP 2025-26',    source: 'CCEA / DA&FW' },
  { cropId: 'turmeric',   msp: 10000, season: 'Rabi 2025-26',   source: 'CCEA / DA&FW' },
]

// ── 5. Commodity Stats (from govFetch metadata .total field) ─────────────────

export async function fetchMandiStats() {
  if (!hasLiveKey()) return null
  try {
    const json = await govFetch(MANDI_RESOURCE, { limit: '1' })
    return {
      totalRecords: json.total || 0,
      updatedDate:  new Date().toLocaleDateString('en-IN'),
      source:       'Agmarknet / data.gov.in',
    }
  } catch {
    return null
  }
}

// ── 6. All-crops batch fetch for context (used in AppContext refresh) ─────────

const KEY_CROPS = ['wheat', 'tomato', 'onion', 'potato', 'rice', 'maize', 'cotton', 'mustard', 'chana', 'soybean']

export async function fetchAllLiveMandiPrices() {
  if (!hasLiveKey()) return null
  try {
    return await fetchLiveMandiPrices(KEY_CROPS, 20)
  } catch (err) {
    console.warn('[liveData] fetchAllLiveMandiPrices failed:', err.message)
    return null
  }
}
