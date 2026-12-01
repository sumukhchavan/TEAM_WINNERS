/**
 * Dashboard.jsx — Farmer Dashboard
 * All text uses CSS token vars. Cards own their own text colour.
 * No opacity-based text. Readable in both light and dark mode.
 */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LineChart, Line, ResponsiveContainer } from 'recharts'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import OutboundIvrModal from '../../components/OutboundIvrModal'
import SellCropModal from '../../components/SellCropModal'
import { Card, Kpi, PageTitle, TrendBadge } from '../../components/ui'
import { useApp } from '../../context/AppContext'
import { trendFromHistory } from '../../lib/freshness'
import { rankMarkets } from '../../lib/smsEngine'
import { speak } from '../../lib/speech'
import {
  Mic, TrendingUp, MapPin, IndianRupee, Truck, CloudSun,
  ShieldAlert, Users, Box, FileText, PhoneCall, Sparkles, Compass,
} from 'lucide-react'

const tiles = [
  ['nav.prices',       '/farmer/prices',       IndianRupee],
  ['nav.Karnataka Map','/farmer/karnataka',    Compass],
  ['nav.best',         '/farmer/best-market',  MapPin],
  ['nav.profit',       '/farmer/profit',       TrendingUp],
  ['nav.advisor',      '/farmer/advisor',      Sparkles],
  ['nav.msp',          '/farmer/msp',          ShieldAlert],
  ['nav.alerts',       '/farmer/alerts',       IndianRupee],
  ['nav.weather',      '/farmer/weather',      CloudSun],
  ['nav.buyers',       '/farmer/buyers',       Users],
  ['nav.transport',    '/farmer/transport',    Truck],
  ['nav.storage',      '/farmer/storage',      Box],
  ['nav.pooling',      '/farmer/pooling',      Users],
  ['nav.schemes',      '/farmer/schemes',      FileText],
  ['nav.payments',     '/farmer/payments',     IndianRupee],
  ['nav.contribute',   '/farmer/contribute',   FileText],
  ['nav.sms',          '/farmer/sms',          PhoneCall],
]

export default function FarmerDashboard() {
  const { user, data, t, cropName, lang, online, cachedAt, liveConnected } = useApp()
  const [showIvrModal, setShowIvrModal] = useState(false)
  const [showSellModal, setShowSellModal] = useState(false)

  const userCrops   = user.crops?.length ? user.crops : ['wheat', 'rice', 'tomato']
  const mine        = (data.mandiPrices || []).filter((p) => userCrops.includes(p.cropId))
  const displayPrices = mine.length > 0 ? mine : (data.mandiPrices || []).slice(0, 4)
  const wheat       = rankMarkets('wheat', 50, data, user.district)[0]
  const w           = data.weather?.[user.district] || data.weather.karnal

  const spokenPriceText = () => {
    const p    = displayPrices[0]?.price || 2450
    const crop = cropName(displayPrices[0]?.cropId || 'wheat')
    const mandi = data.mandis.find((m) => m.id === (displayPrices[0]?.mandiId || 'karnal'))?.name || 'Mandi'
    if (lang === 'hi') return `${crop} ${mandi} भाव ${p} रुपये प्रति क्विंटल`
    if (lang === 'kn') return `${crop} ${mandi} ದರ ${p} ರೂಪಾಯಿ ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್`
    return `${crop} at ${mandi} is ${p} rupees per quintal`
  }

  const speechDashboard =
    `Welcome ${user.name || 'Farmer'}. Tracking ${userCrops.length} crops. ` +
    `Best net wheat: ₹${wheat?.net || 2428}/q at ${wheat?.mandiName || 'Ludhiana'}. ` +
    `Weather: ${w.temp}°C, ${w.condition}.`

  return (
    <div className="space-y-6">
      {/* ── Greeting + action buttons ────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle
          title={t('dash.greeting', { name: user.name?.split(' ')[0] || 'Kisan' })}
          subtitle={`${user.village || 'Village Center'} · ${(user.district || 'District').toUpperCase()}, ${user.state || 'KA'}`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSellModal(true)}
            className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold shadow-md transition hover:-translate-y-0.5"
            style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            🌾 Sell Crop (Free)
          </button>
          <button
            onClick={() => setShowIvrModal(true)}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold shadow-md transition hover:-translate-y-0.5"
            style={{ background: 'var(--primary)', color: 'var(--text-on-primary)' }}
          >
            <PhoneCall className="h-3.5 w-3.5" /> 📞 {t('dash.callPhone')}
          </button>
          <ReadAloud label={t('dash.read')} text={speechDashboard} />
          <button
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm transition hover:opacity-90"
            style={{ background: 'var(--role)', color: '#ffffff' }}
            aria-label="Read prices aloud"
            onClick={() => speak(spokenPriceText(), lang)}
          >
            <Mic className="h-4 w-4" /> {t('dash.voiceBtn', { lang: lang.toUpperCase() })}
          </button>
        </div>
      </div>

      {/* ── KPI Cards ────────────────────────────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label={t('dash.trackedCrops')} value={userCrops.length} hint={userCrops.map(cropName).join(', ')} />
        <Kpi label={t('dash.bestWheatNet')} value={wheat ? `₹${wheat.net}/q` : '—'} hint={t('dash.bestApmc', { name: wheat?.mandiName || 'Ludhiana' })} />
        <Kpi label={t('dash.districtWeather')} value={`${w.temp}°C`} hint={`${w.condition} · ${t('dash.rain')} ${w.rainChance}%`} />
        <Kpi label={t('dash.dataFeed')} value={(data.mandiPrices || [])[0]?.demo === false ? t('dash.liveFeed') : t('dash.demoFeed')} hint={online ? 'Agmarknet / data.gov.in' : t('dash.cachedFeed')} />
      </div>

      {/* ── Prices + Map ─────────────────────────────────────────────── */}
      <div className="grid gap-4 lg:grid-cols-3">

        {/* Live prices card */}
        <Card className="lg:col-span-2 space-y-3">
          <div
            className="flex items-center justify-between border-b pb-3"
            style={{ borderColor: 'var(--border)' }}
          >
            <div>
              <h2 className="font-display text-[17px] font-bold" style={{ color: 'var(--text-primary)' }}>
                {t('dash.liveMandiTitle')}
              </h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {(data.mandiPrices || [])[0]?.demo === false
                  ? t('dash.liveAgmarknet')
                  : t('dash.liveMandiSub')}
              </p>
            </div>
            <Link
              to="/farmer/prices"
              className="text-xs font-semibold transition hover:underline"
              style={{ color: 'var(--primary)' }}
            >
              {t('dash.viewAll')}
            </Link>
          </div>

          <div className="space-y-2.5">
            {displayPrices.slice(0, 4).map((p) => {
              const mandiName = p.mandiName || data.mandis.find((m) => m.id === p.mandiId)?.name || p.market || p.mandiId
              return (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 transition"
                  style={{
                    background: 'var(--surface-2)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',   /* ← own colour, never inherit dark */
                  }}
                >
                  <div className="min-w-40">
                    <p className="font-bold" style={{ color: 'var(--text-primary)' }}>
                      {cropName(p.cropId)}{' '}
                      <span className="font-normal" style={{ color: 'var(--text-muted)' }}>
                        · {mandiName}
                      </span>
                    </p>
                    <div className="mt-1">
                      <SourceBadge source={p.source} updatedAt={p.updatedAt} cached={!online} compact />
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="font-display text-xl font-extrabold" style={{ color: 'var(--text-primary)' }}>
                      ₹{p.price.toLocaleString('en-IN')}
                      <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>/q</span>
                    </p>
                    <TrendBadge trend={trendFromHistory(p.history)} t={t} />
                  </div>

                  <div className="h-10 w-24">
                    <ResponsiveContainer>
                      <LineChart data={p.history}>
                        <Line type="monotone" dataKey="price" stroke="var(--primary)" dot={false} strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Proximity map card */}
        <Card className="flex flex-col justify-between">
          <div>
            <h2 className="font-display text-[16px] font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
              {t('dash.proximityMap')}
            </h2>
            <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
              {t('dash.proximitySub')}
            </p>

            {/* Dark SVG map — always has light text inside */}
            <div className="relative overflow-hidden rounded-2xl p-4 text-white shadow-inner"
                 style={{ background: 'linear-gradient(135deg, #083526 0%, #0d4a32 100%)' }}>
              <svg viewBox="0 0 200 130" className="w-full">
                <ellipse cx="100" cy="65" rx="85" ry="50" fill="#04221a" stroke="#2d9064" strokeWidth="0.5" strokeDasharray="3 3" />
                {data.mandis.slice(0, 6).map((m, i) => {
                  const cx = 35 + (i % 3) * 65
                  const cy = 35 + Math.floor(i / 3) * 55
                  return (
                    <g key={m.id}>
                      <circle cx={cx} cy={cy} r="6"  fill="#f0c060" stroke="#fff" strokeWidth="1.5" />
                      <circle cx={cx} cy={cy} r="11" fill="#f0c060" opacity="0.22" />
                      <text x={cx} y={cy + 16} fontSize="7" fill="#ffffff" fontWeight="700" textAnchor="middle">
                        {m.name.split(' ')[0]} ({m.kmFromDemo}km)
                      </text>
                    </g>
                  )
                })}
              </svg>
              <div className="mt-2 flex justify-between text-[11px]" style={{ color: '#c8dece' }}>
                <span>Center: {user.district || 'Karnal'}</span>
                <span>{cachedAt ? 'Offline cache ✓' : 'Live GPS'}</span>
              </div>
            </div>
          </div>

          <div
            className="mt-3 rounded-xl p-3 text-xs"
            style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)' }}
          >
            <span className="font-bold" style={{ color: 'var(--text-primary)' }}>Top Choice Today: </span>
            Ludhiana gives +₹48/q net profit even after ₹18/q transport.
          </div>
        </Card>
      </div>

      {/* ── Quick Access Tiles ───────────────────────────────────────── */}
      <div>
        <h3 className="font-display text-[16px] font-bold mb-3" style={{ color: 'var(--text-primary)' }}>
          Quick Access Services
        </h3>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {tiles.map(([key, to, Icon]) => (
            <Link
              key={to}
              to={to}
              className="flex items-center gap-2.5 rounded-2xl border p-3.5 text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-md"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)'
                e.currentTarget.style.background = 'var(--primary-soft)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)'
                e.currentTarget.style.background = 'var(--surface)'
              }}
            >
              <div
                className="rounded-lg p-2 flex-shrink-0"
                style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span className="leading-tight" style={{ color: 'var(--text-primary)' }}>{t(key)}</span>
            </Link>
          ))}
        </div>
      </div>

      <OutboundIvrModal isOpen={showIvrModal} onClose={() => setShowIvrModal(false)} />
      <SellCropModal isOpen={showSellModal} onClose={() => setShowSellModal(false)} />
    </div>
  )
}
