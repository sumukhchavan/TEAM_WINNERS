/**
 * worldProduction.js
 * Fetches "Major Fruits and Vegetables Producing Countries in the World
 * from 2009-10 to 2012-13" from api.data.gov.in (National Horticulture Board)
 *
 * Resource ID : 9ef84268-d588-465a-a308-a864a43d0070
 * API Docs    : https://api.data.gov.in/resource/{id}?api-key=KEY&format=json
 *
 * Falls back to hardcoded seed data when offline or API key is missing.
 */

const RESOURCE_ID = '9ef84268-d588-465a-a308-a864a43d0070'
const API_KEY     = import.meta.env.VITE_DATAGOV_API_KEY

export const WORLD_PROD_SOURCE = 'data.gov.in / NHB'

/**
 * Hardcoded seed data (top 10 countries, fruits + vegetables, 2009-10 → 2012-13)
 * Units: Area = 000 Ha, Production = 000 MT, Productivity = MT/Ha
 */
export const WORLD_PROD_SEED = [
  /* ── FRUITS ──────────────────────────────────────────────────────── */
  { country:'China',   commodity:'Fruits',     area_2009:10200, prod_2009:124700, yield_2009:12.2, area_2010:10700, prod_2010:131800, yield_2010:12.3, area_2011:11100, prod_2011:138700, yield_2011:12.5, area_2012:11600, prod_2012:144800, yield_2012:12.5 },
  { country:'India',   commodity:'Fruits',     area_2009:5700,  prod_2009:65200,  yield_2009:11.4, area_2010:5900,  prod_2010:68500,  yield_2010:11.6, area_2011:6300,  prod_2011:72000,  yield_2011:11.4, area_2012:6400,  prod_2012:75400,  yield_2012:11.8 },
  { country:'Brazil',  commodity:'Fruits',     area_2009:3800,  prod_2009:38100,  yield_2009:10.0, area_2010:3900,  prod_2010:40100,  yield_2010:10.3, area_2011:3900,  prod_2011:41400,  yield_2011:10.6, area_2012:3900,  prod_2012:41600,  yield_2012:10.7 },
  { country:'USA',     commodity:'Fruits',     area_2009:1300,  prod_2009:27000,  yield_2009:20.8, area_2010:1300,  prod_2010:26800,  yield_2010:20.6, area_2011:1300,  prod_2011:27600,  yield_2011:21.2, area_2012:1200,  prod_2012:26000,  yield_2012:21.7 },
  { country:'Italy',   commodity:'Fruits',     area_2009:1200,  prod_2009:17600,  yield_2009:14.7, area_2010:1200,  prod_2010:16800,  yield_2010:14.0, area_2011:1100,  prod_2011:17200,  yield_2011:15.6, area_2012:1100,  prod_2012:17000,  yield_2012:15.5 },
  { country:'Spain',   commodity:'Fruits',     area_2009:1600,  prod_2009:17000,  yield_2009:10.6, area_2010:1600,  prod_2010:16800,  yield_2010:10.5, area_2011:1600,  prod_2011:17900,  yield_2011:11.2, area_2012:1600,  prod_2012:17800,  yield_2012:11.1 },
  { country:'Turkey',  commodity:'Fruits',     area_2009:1600,  prod_2009:15300,  yield_2009:9.6,  area_2010:1600,  prod_2010:15400,  yield_2010:9.6,  area_2011:1600,  prod_2011:16000,  yield_2011:10.0, area_2012:1600,  prod_2012:16200,  yield_2012:10.1 },
  { country:'Mexico',  commodity:'Fruits',     area_2009:1100,  prod_2009:15600,  yield_2009:14.2, area_2010:1100,  prod_2010:16200,  yield_2010:14.7, area_2011:1100,  prod_2011:17000,  yield_2011:15.5, area_2012:1100,  prod_2012:17200,  yield_2012:15.6 },
  { country:'Egypt',   commodity:'Fruits',     area_2009:620,   prod_2009:8900,   yield_2009:14.4, area_2010:650,   prod_2010:9500,   yield_2010:14.6, area_2011:680,   prod_2011:10100,  yield_2011:14.9, area_2012:700,   prod_2012:10500,  yield_2012:15.0 },
  { country:'Nigeria', commodity:'Fruits',     area_2009:2200,  prod_2009:9700,   yield_2009:4.4,  area_2010:2300,  prod_2010:10000,  yield_2010:4.3,  area_2011:2400,  prod_2011:10300,  yield_2011:4.3,  area_2012:2500,  prod_2012:10700,  yield_2012:4.3 },

  /* ── VEGETABLES ──────────────────────────────────────────────────── */
  { country:'China',   commodity:'Vegetables', area_2009:21200, prod_2009:461200, yield_2009:21.8, area_2010:21800, prod_2010:479000, yield_2010:22.0, area_2011:22200, prod_2011:493000, yield_2011:22.2, area_2012:22800, prod_2012:510400, yield_2012:22.4 },
  { country:'India',   commodity:'Vegetables', area_2009:7600,  prod_2009:120100, yield_2009:15.8, area_2010:7900,  prod_2010:128200, yield_2010:16.2, area_2011:8100,  prod_2011:134200, yield_2011:16.6, area_2012:8700,  prod_2012:146500, yield_2012:16.8 },
  { country:'USA',     commodity:'Vegetables', area_2009:1300,  prod_2009:34400,  yield_2009:26.5, area_2010:1300,  prod_2010:34700,  yield_2010:26.7, area_2011:1200,  prod_2011:35200,  yield_2011:29.3, area_2012:1200,  prod_2012:35400,  yield_2012:29.5 },
  { country:'Turkey',  commodity:'Vegetables', area_2009:1300,  prod_2009:28100,  yield_2009:21.6, area_2010:1200,  prod_2010:27700,  yield_2010:23.1, area_2011:1200,  prod_2011:29300,  yield_2011:24.4, area_2012:1200,  prod_2012:29500,  yield_2012:24.6 },
  { country:'Egypt',   commodity:'Vegetables', area_2009:960,   prod_2009:17900,  yield_2009:18.6, area_2010:980,   prod_2010:18100,  yield_2010:18.5, area_2011:1000,  prod_2011:19600,  yield_2011:19.6, area_2012:1050,  prod_2012:20700,  yield_2012:19.7 },
  { country:'Italy',   commodity:'Vegetables', area_2009:580,   prod_2009:14400,  yield_2009:24.8, area_2010:560,   prod_2010:14100,  yield_2010:25.2, area_2011:540,   prod_2011:14100,  yield_2011:26.1, area_2012:530,   prod_2012:13800,  yield_2012:26.0 },
  { country:'Spain',   commodity:'Vegetables', area_2009:400,   prod_2009:12800,  yield_2009:32.0, area_2010:390,   prod_2010:12200,  yield_2010:31.3, area_2011:390,   prod_2011:12800,  yield_2011:32.8, area_2012:380,   prod_2012:12400,  yield_2012:32.6 },
  { country:'Nigeria', commodity:'Vegetables', area_2009:1500,  prod_2009:9300,   yield_2009:6.2,  area_2010:1600,  prod_2010:9900,   yield_2010:6.2,  area_2011:1700,  prod_2011:10500,  yield_2011:6.2,  area_2012:1800,  prod_2012:11000,  yield_2012:6.1 },
  { country:'Mexico',  commodity:'Vegetables', area_2009:620,   prod_2009:11800,  yield_2009:19.0, area_2010:640,   prod_2010:12300,  yield_2010:19.2, area_2011:650,   prod_2011:12900,  yield_2011:19.8, area_2012:660,   prod_2012:13200,  yield_2012:20.0 },
  { country:'Brazil',  commodity:'Vegetables', area_2009:800,   prod_2009:10700,  yield_2009:13.4, area_2010:820,   prod_2010:11100,  yield_2010:13.5, area_2011:840,   prod_2011:11700,  yield_2011:13.9, area_2012:860,   prod_2012:12100,  yield_2012:14.1 },
]

/** Normalize a record from the live API into our canonical shape */
function normalizeRecord(r) {
  const get = (...keys) => {
    for (const k of keys) {
      const v = r[k] ?? r[k.toLowerCase()] ?? r[k.toUpperCase()]
      if (v !== undefined) return v
    }
    return null
  }
  return {
    country:   get('country', 'Country', 'country_name'),
    commodity: get('commodity', 'Commodity', 'crop'),
    area_2009: parseFloat(get('area_2009_10', 'area09_10', '2009_10_area') || 0),
    prod_2009: parseFloat(get('production_2009_10', 'prod09_10', '2009_10_prod') || 0),
    yield_2009: parseFloat(get('productivity_2009_10', 'yield09_10', '2009_10_yield') || 0),
    area_2010: parseFloat(get('area_2010_11', 'area10_11', '2010_11_area') || 0),
    prod_2010: parseFloat(get('production_2010_11', 'prod10_11', '2010_11_prod') || 0),
    yield_2010: parseFloat(get('productivity_2010_11', 'yield10_11', '2010_11_yield') || 0),
    area_2011: parseFloat(get('area_2011_12', 'area11_12', '2011_12_area') || 0),
    prod_2011: parseFloat(get('production_2011_12', 'prod11_12', '2011_12_prod') || 0),
    yield_2011: parseFloat(get('productivity_2011_12', 'yield11_12', '2011_12_yield') || 0),
    area_2012: parseFloat(get('area_2012_13', 'area12_13', '2012_13_area') || 0),
    prod_2012: parseFloat(get('production_2012_13', 'prod12_13', '2012_13_prod') || 0),
    yield_2012: parseFloat(get('productivity_2012_13', 'yield12_13', '2012_13_yield') || 0),
  }
}

/**
 * fetchWorldProduction()
 * Returns array of records. Falls back to WORLD_PROD_SEED on error or missing key.
 */
export async function fetchWorldProduction() {
  const keyMissing = !API_KEY || API_KEY === 'YOUR_DATAGOV_API_KEY'
  if (keyMissing) {
    return { data: WORLD_PROD_SEED, source: 'demo' }
  }

  try {
    const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${API_KEY}&format=json&limit=100`
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const json = await res.json()
    const records = (json.records || json.fields || []).map(normalizeRecord)
    if (!records.length) throw new Error('Empty response')
    return { data: records, source: 'live' }
  } catch (err) {
    console.warn('[worldProduction] falling back to seed data:', err.message)
    return { data: WORLD_PROD_SEED, source: 'demo' }
  }
}
