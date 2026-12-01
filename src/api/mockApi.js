import { ARCHITECTURE_NOTE } from '../data/seed'
import { hoursAgo } from '../lib/freshness'

export const DATA_MODE = 'DEMO'
export { ARCHITECTURE_NOTE }

function delay(ms = 280) {
  return new Promise((r) => setTimeout(r, ms))
}

export async function fetchFeed(key, liveFn, { forceOffline, cacheGet, cacheSet }) {
  const cached = await cacheGet(key)
  if (forceOffline) {
    return { data: cached?.value, cachedAt: cached?.cachedAt, fromCache: true, mode: DATA_MODE }
  }
  try {
    await delay()
    const data = await liveFn()
    await cacheSet(key, data)
    return { data, cachedAt: Date.now(), fromCache: false, mode: DATA_MODE }
  } catch {
    return { data: cached?.value, cachedAt: cached?.cachedAt, fromCache: true, mode: DATA_MODE }
  }
}

export function stamp(source, hours = 1) {
  return { source, updatedAt: hoursAgo(hours), demo: true }
}

/**
 * Live swap points (keep signatures):
 * getMandiPrices() → Agmarknet / data.gov.in
 * getWeather(district) → IMD
 * getMsp() → GoI MSP circular
 */
export const LIVE_ENDPOINTS = {
  agmarknet:       'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070',
  imd:             'https://api.open-meteo.com/v1/forecast',
  msp:             'https://agricoop.nic.in/msp',
  worldProduction: 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070',
}
