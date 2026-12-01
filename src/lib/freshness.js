export function hoursAgo(hours) {
  return Date.now() - hours * 60 * 60 * 1000
}

export function freshnessLevel(updatedAt) {
  const h = (Date.now() - updatedAt) / 36e5
  if (h < 3) return 'fresh'
  if (h < 24) return 'aging'
  return 'stale'
}

export function formatFreshness(updatedAt, t) {
  const mins = Math.max(1, Math.round((Date.now() - updatedAt) / 60000))
  if (mins < 60) return t('fresh.mins', { n: mins })
  const h = Math.round(mins / 60)
  if (h < 48) return t('fresh.hours', { n: h })
  const d = Math.round(h / 24)
  return t('fresh.days', { n: d })
}

export function trendFromHistory(history = []) {
  if (history.length < 2) return 'stable'
  const first = history[0].price
  const last = history[history.length - 1].price
  const pct = ((last - first) / first) * 100
  if (pct > 2.5) return 'rising'
  if (pct < -2.5) return 'falling'
  return 'stable'
}

export function makeHistory(base, seed = 1) {
  return Array.from({ length: 7 }, (_, i) => {
    const wave = Math.sin((i + seed) / 2) * 0.035
    const drift = (i - 3) * 0.008 * (seed % 3 === 0 ? -1 : 1)
    return {
      day: i,
      label: ['-6d', '-5d', '-4d', '-3d', '-2d', '-1d', 'Today'][i],
      price: Math.max(80, Math.round(base * (1 + wave + drift))),
    }
  })
}
