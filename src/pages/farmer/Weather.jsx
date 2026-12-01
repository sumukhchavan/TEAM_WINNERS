/**
 * Weather.jsx — Live Agro-Weather (Open-Meteo + IMD advisory)
 * Open-Meteo is free & needs no API key.
 * Falls back to deterministic seed weather when offline.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CloudRain, Wind, Droplets, Sun, AlertTriangle, MapPin, RefreshCw, Bell, Send, Smartphone, MessageSquare, CheckCircle2, XCircle } from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Card, Button, Input, PageTitle, Select, Badge } from '../../components/ui'
import { useApp } from '../../context/AppContext'
import { KARNATAKA_DISTRICTS, STATES, locName } from '../../data/catalog'
import { hoursAgo } from '../../lib/freshness'
import { fetchLiveWeather, DISTRICT_COORDS } from '../../api/liveData'

// ── Deterministic seed weather (unchanged) ───────────────────────────────────
function getSeedWeather(districtId, data) {
  if (data.weather?.[districtId]) return data.weather[districtId]
  const hash = districtId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
  const temp = 22 + (hash % 11)
  const rainChance = (hash * 7) % 85
  const rain24h = rainChance > 40 ? ((hash % 30) + 5) : 0
  const humidity = 45 + (hash % 45)
  const wind = 8 + (hash % 16)
  let condition = 'Partly Cloudy'
  let harvestAdvice = 'Favorable harvest window. Store produce in dry sheds.'
  let transportAdvice = 'Normal road transit conditions.'
  if (rainChance > 50) {
    condition = 'Rain & Thunderstorms'
    harvestAdvice = 'Postpone open-field harvesting. Move harvested lots to covered warehouse.'
    transportAdvice = 'Heavy rain expected in 24h – use covered trucks or tarp sheets.'
  } else if (temp > 30) {
    condition = 'Hot & Sunny'
    harvestAdvice = 'Harvest early morning or late afternoon to prevent moisture loss.'
    transportAdvice = 'Fast transit recommended for perishable horticulture.'
  }
  return { temp, condition, rain24h, rainChance, humidity, wind, harvestAdvice, transportAdvice,
    source: 'Demo (IMD advisory pattern)', updatedAt: hoursAgo(1.5), live: false }
}

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth').replace(/\/api\/auth.*$/, '')
const ALERTS_API = `${API_BASE}/api/alerts`

function generateCropAlerts(w, userCrops, data, cropName) {
  const alerts = []
  const crops = userCrops?.length ? userCrops : ['tomato', 'wheat']
  const primary = crops[0]

  // 1. Severe weather / harvesting
  if (w.rainChance >= 45 || w.wind >= 25) {
    alerts.push({
      id: 'al-harvest',
      category: 'harvest',
      tone: 'danger',
      title: `⛈️ Harvest & Weather Warning (${w.rainChance}% rain)`,
      message: `High rain/wind risk in your zone. Pause open-field harvesting of ${cropName(primary)} and cover cut produce.`,
    })
  } else {
    alerts.push({
      id: 'al-harvest-ok',
      category: 'harvest',
      tone: 'success',
      title: `🌾 Favorable Harvest Window (${w.temp}°C)`,
      message: `Clear conditions (${w.condition}). Ideal for harvesting and sun-drying ${cropName(primary)}.`,
    })
  }

  // 2. Irrigation
  if (w.rainChance < 25 && w.temp >= 28) {
    alerts.push({
      id: 'al-irrig',
      category: 'irrigation',
      tone: 'warning',
      title: '💧 Irrigation Advisory',
      message: `Dry heat (${w.temp}°C, ${w.humidity}% RH). Irrigate ${cropName(primary)} early morning or evening to cut evaporation.`,
    })
  }

  // 3. Storage & spoilage risk
  if (w.humidity >= 72 || w.temp >= 30) {
    const storages = (data.storages || []).slice(0, 1)[0]
    alerts.push({
      id: 'al-storage',
      category: 'storage',
      tone: 'warning',
      title: `📦 Storage & Spoilage Risk (${w.humidity}% Humidity)`,
      message: `Elevated spoilage risk for perishables. Use ventilated crates${storages ? ` or book cold storage (${storages.name})` : ''}.`,
    })
  }

  // 4. Price / selling opportunity
  const cropPrices = (data.mandiPrices || []).filter(p => crops.includes(p.cropId))
  if (cropPrices.length > 0) {
    const best = [...cropPrices].sort((a, b) => b.price - a.price)[0]
    alerts.push({
      id: 'al-price',
      category: 'price',
      tone: 'info',
      title: `📈 Selling Opportunity: ${cropName(best.cropId)} @ ₹${best.price}/q`,
      message: `${best.mandiName || best.mandiId} is offering ₹${best.price}/q. Compare net profit after freight before dispatching.`,
    })
  }
  return alerts
}

export default function WeatherPage() {
  const { data, user, lang, online, notify, cropName } = useApp()
  const defaultDistrict = user.district || 'bengaluru_urban'
  const [selectedDistrict, setSelectedDistrict] = useState(defaultDistrict)
  const [liveWeather, setLiveWeather] = useState(null)
  const [loading, setLoading] = useState(false)
  const [fetchedFor, setFetchedFor] = useState(null)

  // Notification Preferences & Delivery History
  const [prefs, setPrefs] = useState({ inApp: true, push: false, whatsappOptIn: false, whatsappNumber: user?.mobile || '', language: lang || 'en' })
  const [alertHistory, setAlertHistory] = useState([])
  const [waConfigured, setWaConfigured] = useState(false)
  const [dispatchingId, setDispatchingId] = useState(null)

  const loadAlertPrefs = useCallback(async () => {
    const token = localStorage.getItem('ks:jwt')
    if (!token) return
    try {
      const res = await fetch(`${ALERTS_API}/preferences`, { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const json = await res.json()
        if (json.prefs) setPrefs(json.prefs)
        setAlertHistory(json.history || [])
        setWaConfigured(Boolean(json.whatsappConfigured))
      }
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { loadAlertPrefs() }, [loadAlertPrefs])

  async function savePrefs(next) {
    setPrefs(next)
    const token = localStorage.getItem('ks:jwt')
    if (!token) return
    try {
      await fetch(`${ALERTS_API}/preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(next),
      })
      notify('Notification preferences saved.')
    } catch { /* ignore */ }
  }

  async function enablePushNotifications() {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      notify('⚠️ Browser Push Notifications are not supported in this browser.')
      return
    }
    const perm = await Notification.requestPermission()
    if (perm === 'granted') {
      savePrefs({ ...prefs, push: true })
      new Notification('KisanSetu Agro Alerts Enabled', { body: 'You will receive live weather, storage & price alerts.' })
    } else {
      notify('⚠️ Push notification permission was denied by browser.')
    }
  }

  async function dispatchAlert(alertObj, channel) {
    const token = localStorage.getItem('ks:jwt')
    setDispatchingId(alertObj.id + channel)
    try {
      if (channel === 'push') {
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(alertObj.title, { body: alertObj.message })
        } else {
          await enablePushNotifications()
        }
      }
      if (!token) {
        notify(`🔔 ${alertObj.title}: ${alertObj.message}`)
        return
      }
      const res = await fetch(`${ALERTS_API}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          category: alertObj.category,
          cropId: (user?.crops || ['tomato'])[0],
          title: alertObj.title,
          message: alertObj.message,
          channel,
          language: prefs.language || lang || 'en',
        }),
      })
      const json = await res.json()
      if (res.ok && json.entry) {
        setAlertHistory(prev => [json.entry, ...prev])
        if (json.entry.deliveryStatus === 'delivered_to_provider') {
          notify(`✅ WhatsApp alert accepted by Meta (${json.entry.providerMessageId})`)
        } else if (json.entry.deliveryStatus === 'browser_push_triggered') {
          notify('📱 Browser Push notification sent!')
        } else {
          notify(`ℹ️ Status: ${json.entry.deliveryStatus} — ${json.entry.providerDetail}`)
        }
      }
    } finally {
      setDispatchingId(null)
    }
  }

  const fetchWeather = useCallback(async (distId) => {
    if (!online) return
    setLoading(true)
    try {
      const w = await fetchLiveWeather(distId)
      if (w) { setLiveWeather(w); setFetchedFor(distId) }
      else setLiveWeather(null)
    } catch { setLiveWeather(null) }
    finally { setLoading(false) }
  }, [online])

  useEffect(() => {
    if (online) fetchWeather(selectedDistrict)
    else { setLiveWeather(null); setFetchedFor(null) }
  }, [selectedDistrict, online, fetchWeather])

  // Active weather: live if we have it for this district, else seed
  const isLive = !!(liveWeather && fetchedFor === selectedDistrict)
  const w      = isLive ? liveWeather : getSeedWeather(selectedDistrict, data)

  const distObj = KARNATAKA_DISTRICTS.find((d) => d.id === selectedDistrict) || {
    id: selectedDistrict,
    name: { en: selectedDistrict.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), kn: selectedDistrict },
  }
  const coords       = DISTRICT_COORDS[selectedDistrict]
  const locationHeader = `📍 ${locName(distObj.name, lang)}, ${coords?.state || 'India'}`
  const speechText   = `Weather for ${locationHeader}. Temperature ${w.temp} degrees. ${w.condition}. Rain chance ${w.rainChance} percent. Harvest advice: ${w.harvestAdvice}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Agro-Weather Forecast & Rain Advisory"
          subtitle={
            isLive
              ? 'Live Open-Meteo forecast · IMD grid coordinates · Updated now'
              : 'IMD agro-meteorological advisory patterns.'
          }
        />
        <div className="flex items-center gap-2">
          {/* Live badge */}
          <span style={{
            fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 999,
            background: isLive ? '#dff0e8' : '#fef3c7',
            color:      isLive ? '#1a5c30' : '#7a5000',
            border:     isLive ? '1px solid #2d7d4660' : '1px solid #c47e0060',
          }}>
            {loading ? '⟳ Fetching…' : isLive ? '🟢 Live — Open-Meteo' : '🟡 Demo pattern'}
          </span>
          {online && (
            <button
              onClick={() => fetchWeather(selectedDistrict)}
              disabled={loading}
              title="Refresh weather"
              style={{
                background: 'var(--primary)', color: 'var(--primary-contrast)',
                border: 'none', borderRadius: 8, padding: '5px 10px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700,
              }}
            >
              <RefreshCw size={13} /> Refresh
            </button>
          )}
          <ReadAloud label="Weather Advisory" text={speechText} />
        </div>
      </div>

      {/* Location Card */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-2 border-emerald-500/30 bg-emerald-50/20 dark:bg-emerald-950/20">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-leaf p-3 text-white shadow">
            <MapPin className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Selected Agricultural Zone
            </p>
            <h2 className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">
              {locationHeader}
            </h2>
            {coords && (
              <p className="text-xs text-stone-500">
                {coords.lat.toFixed(2)}°N, {coords.lon.toFixed(2)}°E ·{' '}
                {isLive ? 'Live Open-Meteo WMO forecast' : 'IMD advisory pattern'}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-stone-600 dark:text-stone-400">Change location:</label>
          <div className="w-56">
            <Select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)}>
              <optgroup label="Karnataka Districts (31)">
                {KARNATAKA_DISTRICTS.map((d) => (
                  <option key={d.id} value={d.id}>{locName(d.name, lang)}</option>
                ))}
              </optgroup>
              <optgroup label="Other Tracked Mandi Districts">
                <option value="karnal">Karnal (Haryana)</option>
                <option value="hisar">Hisar (Haryana)</option>
                <option value="ludhiana">Ludhiana (Punjab)</option>
                <option value="nashik">Nashik (Maharashtra)</option>
                <option value="pune">Pune (Maharashtra)</option>
                <option value="nagpur">Nagpur (Maharashtra)</option>
              </optgroup>
            </Select>
          </div>
        </div>
      </Card>

      {/* KPI Cards */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-secondary)', fontWeight: 600 }}>
          ⟳ Fetching live weather from Open-Meteo…
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-semibold text-stone-500">Temperature</p>
                <p className="font-display text-4xl font-black text-stone-900 dark:text-stone-100">{w.temp}°C</p>
                <p className="text-xs text-emerald-600">{w.temp < 15 ? 'Cold' : w.temp < 28 ? 'Optimal' : 'Hot'} range</p>
              </div>
              <Sun className="h-10 w-10 text-amber-500 opacity-80" />
            </Card>

            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-semibold text-stone-500">24h Rain Chance</p>
                <p className="font-display text-4xl font-black text-blue-600 dark:text-blue-400">{w.rainChance}%</p>
                <p className="text-xs text-stone-500">{w.rain24h} mm expected</p>
              </div>
              <CloudRain className="h-10 w-10 text-blue-500 opacity-80" />
            </Card>

            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-semibold text-stone-500">Conditions</p>
                <p className="font-display text-xl font-bold text-stone-800 dark:text-stone-200">{w.condition}</p>
                <p className="text-xs text-stone-500">Sky & precipitation</p>
              </div>
              <Droplets className="h-10 w-10 text-teal-500 opacity-80" />
            </Card>

            <Card className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase font-semibold text-stone-500">Wind & Humidity</p>
                <p className="font-display text-2xl font-bold text-stone-800 dark:text-stone-200">
                  {w.wind} <span className="text-sm font-normal text-stone-500">km/h</span>
                </p>
                <p className="text-xs text-stone-500">{w.humidity}% Relative Humidity</p>
              </div>
              <Wind className="h-10 w-10 text-stone-400 opacity-80" />
            </Card>
          </div>

          {/* Advisory */}
          <Card className="space-y-4">
            <div>
              <h3 className="font-display text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                🌾 Harvest Timing Recommendation
              </h3>
              <p className="mt-1 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{w.harvestAdvice}</p>
            </div>
            <div className="border-t pt-3 dark:border-stone-800">
              <h3 className="font-display text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                🚛 Transport & Logistics Advisory
              </h3>
              <p className="mt-1 text-sm text-stone-700 dark:text-stone-300 leading-relaxed">{w.transportAdvice}</p>
            </div>
            {w.rainChance >= 40 && (
              <div className="flex items-center gap-2 rounded-2xl bg-amber-100 p-3 text-xs font-semibold text-amber-950 dark:bg-amber-950/60 dark:text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Precipitation warning: Rain chance is {w.rainChance}%. Store grain in covered areas before dispatch.</span>
              </div>
            )}
            <div className="border-t pt-2 dark:border-stone-800">
              <SourceBadge source={w.source} updatedAt={w.updatedAt} cached={!online} />
            </div>
          </Card>

          {/* Crop-Specific Pre-Alerts & Multi-Channel Delivery */}
          {(() => {
            const generatedAlerts = generateCropAlerts(w, user?.crops, data, cropName)
            return (
              <div className="space-y-4">
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                        <Bell className="h-5 w-5" style={{ color: 'var(--primary)' }} />
                        Crop-Specific Pre-Alerts (Harvest, Irrigation, Storage &amp; Price)
                      </h3>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Generated live from Open-Meteo weather, storage humidity &amp; mandi price trends.
                      </p>
                    </div>
                    <Badge tone={waConfigured ? 'success' : 'warning'}>
                      WhatsApp Cloud API: {waConfigured ? 'Configured' : 'Not Configured (Honest Mode)'}
                    </Badge>
                  </div>

                  {/* Notification Preferences */}
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 rounded-xl p-3.5 border"
                    style={{ background: 'var(--surface-muted)', borderColor: 'var(--border)' }}>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input type="checkbox" checked={prefs.inApp} onChange={e => savePrefs({ ...prefs, inApp: e.target.checked })} />
                      In-App Alerts
                    </label>
                    <div className="flex items-center gap-2">
                      <Button variant="secondary" onClick={enablePushNotifications} className="text-xs py-1.5 px-3">
                        <Smartphone className="h-3.5 w-3.5" /> {prefs.push ? 'Push Enabled ✓' : 'Enable Push'}
                      </Button>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input type="checkbox" checked={prefs.whatsappOptIn} onChange={e => savePrefs({ ...prefs, whatsappOptIn: e.target.checked })} />
                      WhatsApp Opt-In
                    </label>
                    <Select value={prefs.language} onChange={e => savePrefs({ ...prefs, language: e.target.value })} aria-label="Alert language">
                      <option value="en">Alert Lang: English</option>
                      <option value="hi">Alert Lang: हिन्दी</option>
                      <option value="kn">Alert Lang: ಕನ್ನಡ</option>
                    </Select>
                  </div>

                  {prefs.whatsappOptIn && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        value={prefs.whatsappNumber}
                        onChange={e => setPrefs(p => ({ ...p, whatsappNumber: e.target.value }))}
                        placeholder="10-digit WhatsApp number"
                        className="max-w-xs"
                      />
                      <Button variant="secondary" onClick={() => savePrefs(prefs)} className="text-xs py-2">
                        Save WhatsApp Number
                      </Button>
                    </div>
                  )}

                  {/* Active Pre-Alerts List */}
                  <div className="grid gap-3 md:grid-cols-2">
                    {generatedAlerts.map(al => (
                      <div key={al.id} className="rounded-xl border p-3.5 space-y-2"
                        style={{ background: 'var(--surface-raised)', borderColor: 'var(--border)' }}>
                        <div className="flex items-start justify-between gap-2">
                          <Badge tone={al.tone} icon={false}>{al.category.toUpperCase()}</Badge>
                        </div>
                        <p className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{al.title}</p>
                        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{al.message}</p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button variant="secondary" className="text-xs py-1 px-2.5"
                            disabled={dispatchingId === al.id + 'push'}
                            onClick={() => dispatchAlert(al, 'push')}>
                            <Smartphone className="h-3.5 w-3.5" /> Send Push
                          </Button>
                          <Button variant="ghost" className="text-xs py-1 px-2.5"
                            disabled={dispatchingId === al.id + 'whatsapp'}
                            onClick={() => dispatchAlert(al, 'whatsapp')}>
                            <MessageSquare className="h-3.5 w-3.5" /> Send WhatsApp
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                {/* Alert Delivery History */}
                {alertHistory.length > 0 && (
                  <Card className="space-y-2.5">
                    <h3 className="font-display text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                      📋 Alert History &amp; Honest Provider Delivery Status
                    </h3>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {alertHistory.map(h => (
                        <div key={h.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-2.5 text-xs"
                          style={{ background: 'var(--surface-muted)', borderColor: 'var(--border)' }}>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold truncate" style={{ color: 'var(--text-primary)' }}>{h.title} ({h.channel})</p>
                            <p style={{ color: 'var(--text-muted)' }}>{h.providerDetail}</p>
                          </div>
                          <Badge tone={h.deliveryStatus === 'delivered_to_provider' || h.deliveryStatus === 'browser_push_triggered' ? 'success' : h.deliveryStatus === 'failed' ? 'danger' : 'warning'}>
                            {h.deliveryStatus}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </div>
            )
          })()}
        </>
      )}
    </div>
  )
}
