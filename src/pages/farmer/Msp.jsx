import { useState } from 'react'
import { LayoutGrid, Table as TableIcon, AlertTriangle, CheckCircle2, TrendingUp, TrendingDown } from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, PageTitle } from '../../components/ui'
import { cropById, locName, CROPS } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { hoursAgo } from '../../lib/freshness'
import { LIVE_MSP, hasLiveKey } from '../../api/liveData'

const CROP_ICONS = {
  wheat: '🌾',
  rice: '🍚',
  maize: '🌽',
  bajra: '🌾',
  jowar: '🌾',
  moong: '🌱',
  toor: '🍲',
  chana: '🧆',
  urad: '🥣',
  masoor: '🍲',
  cotton: '☁️',
  sugarcane: '🎋',
  soybean: '🌱',
  groundnut: '🥜',
  mustard: '🌼',
  tomato: '🍅',
  onion: '🧅',
  potato: '🥔',
  brinjal: '🍆',
  okra: '🥬',
  mango: '🥭',
  banana: '🍌',
  apple: '🍎',
  grapes: '🍇',
  turmeric: '🧂',
}

export default function Msp() {
  const { data, t, cropName, lang, online, liveConnected } = useApp()
  const [view, setView] = useState('cards') // 'cards' | 'table'

  // Use live MSP when key is configured, fall back to seed MSP
  const mspSource = hasLiveKey() ? LIVE_MSP : (data.msp || [])

  const rows = mspSource.map((m) => {
    // Best price from live mandi data
    const market = (data.mandiPrices || [])
      .filter((p) => p.cropId === m.cropId)
      .sort((a, b) => b.price - a.price)[0]
    return {
      ...m,
      market,
      source: hasLiveKey() ? 'CCEA / DA&FW (GoI 2025-26)' : (m.source || 'GoI MSP (demo)'),
      updatedAt: hasLiveKey() ? Date.now() : m.updatedAt,
    }
  })

  const underpaidCount = rows.filter((r) => r.market && r.market.price < r.msp).length

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title={t('nav.msp')}
          subtitle={
            hasLiveKey()
              ? 'Official CCEA / DA&FW MSP 2025-26 vs Live Agmarknet Mandi Price. Alerts when market price lags official floor.'
              : 'Government Minimum Support Price (MSP) vs Highest Live Mandi Price. Alerts when market price lags official floor price.'
          }
        />
        <div className="flex items-center gap-2">
          <ReadAloud
            label="MSP Comparison"
            text={`Government MSP Comparison. ${underpaidCount} crops currently trading below government MSP. ${
              rows.length - underpaidCount
            } crops trading above MSP.`}
          />
          <div className="flex rounded-xl border border-stone-200 bg-white p-1 dark:border-stone-700 dark:bg-stone-900">
            <button
              onClick={() => setView('cards')}
              className={`flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold ${
                view === 'cards'
                  ? 'bg-leaf text-white shadow'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Cards
            </button>
            <button
              onClick={() => setView('table')}
              className={`flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold ${
                view === 'table'
                  ? 'bg-leaf text-white shadow'
                  : 'text-stone-600 dark:text-stone-300'
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" /> Table
            </button>
          </div>
        </div>
      </div>

      {underpaidCount > 0 && (
        <div className="flex items-center gap-2 rounded-2xl border border-red-300 bg-red-50 p-3 text-xs text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200">
          <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
          <span>
            <strong>Warning:</strong> {underpaidCount} crop{underpaidCount > 1 ? 's are' : ' is'} trading below government MSP. You may be underpaid if selling in local private yards. Consider official procurement centers or holding.
          </span>
        </div>
      )}

      {/* Cards View */}
      {view === 'cards' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => {
            const hasMarket = Boolean(r.market)
            const marketPrice = r.market?.price || 0
            const mspPrice = r.msp
            const under = hasMarket && marketPrice < mspPrice
            const diff = marketPrice - mspPrice
            const diffPct = Math.round((Math.abs(diff) / mspPrice) * 100)
            const icon = CROP_ICONS[r.cropId] || '🌾'
            const mandiObj = data.mandis.find((m) => m.id === r.market?.mandiId)

            // Progress bar calculation (Market price as % of MSP)
            const gaugePct = Math.min(150, Math.round((marketPrice / mspPrice) * 100))

            const speechText = `${cropName(r.cropId)}. Government MSP: ₹${mspPrice} per quintal. Market price: ₹${
              marketPrice || 'not available'
            } per quintal at ${mandiObj?.name || 'mandi'}. Status: ${
              under ? `Below MSP by ₹${Math.abs(diff)} (${diffPct}%). You may be underpaid.` : `Above MSP by ₹${diff} (${diffPct}%). Fair rate.`
            }`

            return (
              <Card
                key={r.cropId}
                className={`flex flex-col justify-between space-y-3 transition ${
                  under ? 'ring-2 ring-red-400 bg-red-50/20' : 'ring-1 ring-emerald-500/30'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{icon}</span>
                      <div>
                        <h3 className="font-display text-base font-bold text-stone-900 dark:text-stone-100">
                          {cropName(r.cropId)}
                        </h3>
                        <p className="text-[11px] text-stone-500">
                          {mandiObj ? mandiObj.name : 'Regional APMC'}
                        </p>
                      </div>
                    </div>
                    <ReadAloud label={cropName(r.cropId)} text={speechText} />
                  </div>

                  {/* Status Badge */}
                  <div className="mt-3">
                    {under ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                        <AlertTriangle className="h-3 w-3" /> Below MSP – You may be underpaid ⚠️
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" /> Above MSP ✅
                      </span>
                    )}
                  </div>

                  {/* Price Comparison Grid */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl bg-stone-50 p-2 dark:bg-stone-800/60">
                      <p className="text-[10px] uppercase text-stone-500">Govt MSP</p>
                      <p className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">
                        ₹{mspPrice}
                      </p>
                      <p className="text-[10px] text-stone-400">per quintal</p>
                    </div>

                    <div className="rounded-xl bg-stone-50 p-2 dark:bg-stone-800/60">
                      <p className="text-[10px] uppercase text-stone-500">Market Modal</p>
                      <p
                        className={`font-display text-lg font-bold ${
                          under
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {hasMarket ? `₹${marketPrice}` : '—'}
                      </p>
                      <p className="text-[10px] text-stone-400">per quintal</p>
                    </div>
                  </div>

                  {/* Visual Gauge Bar */}
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[10px] text-stone-500">
                      <span>0%</span>
                      <span className="font-semibold text-stone-700 dark:text-stone-300">
                        {gaugePct}% of MSP
                      </span>
                      <span>150%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                      <div
                        className={`h-full transition-all duration-500 ${
                          under ? 'bg-red-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, (gaugePct / 150) * 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Difference Pill */}
                  <div className="mt-3 flex items-center justify-between text-xs">
                    <span className="text-stone-500">Gap from MSP:</span>
                    <span
                      className={`font-bold inline-flex items-center gap-0.5 ${
                        under ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    >
                      {under ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
                      {under ? `-₹${Math.abs(diff)}/q (-${diffPct}%)` : `+₹${diff}/q (+${diffPct}%)`}
                    </span>
                  </div>
                </div>

                <div className="border-t pt-2.5 dark:border-stone-800">
                  <SourceBadge source={r.source} updatedAt={r.updatedAt || hoursAgo(72)} cached={!online} />
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Table View */}
      {view === 'table' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-stone-700">
                <th className="py-2.5 px-3">Crop</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Govt MSP (₹/q)</th>
                <th className="py-2.5 px-3 text-right">Highest Market (₹/q)</th>
                <th className="py-2.5 px-3 text-right">Difference</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Mandi</th>
                <th className="py-2.5 px-3">Data Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {rows.map((r) => {
                const under = r.market && r.market.price < r.msp
                const diff = (r.market?.price || 0) - r.msp
                const mandiObj = data.mandis.find((m) => m.id === r.market?.mandiId)
                return (
                  <tr
                    key={r.cropId}
                    className={under ? 'bg-red-50/50 dark:bg-red-950/20' : ''}
                  >
                    <td className="py-3 px-3 font-semibold text-stone-900 dark:text-stone-100">
                      {CROP_ICONS[r.cropId] || '🌾'} {cropName(r.cropId)}
                    </td>
                    <td className="py-3 px-3 text-stone-500 capitalize">
                      {cropById(r.cropId)?.category}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold">₹{r.msp}</td>
                    <td className="py-3 px-3 text-right font-mono font-semibold">
                      {r.market ? `₹${r.market.price}` : '—'}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono font-bold ${
                        under ? 'text-red-600' : 'text-emerald-600'
                      }`}
                    >
                      {r.market ? `${diff >= 0 ? '+' : ''}₹${diff}` : '—'}
                    </td>
                    <td className="py-3 px-3">
                      {under ? (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-800">
                          Below MSP ⚠️
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                          Above MSP ✅
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-stone-600 dark:text-stone-300">
                      {mandiObj?.name || '—'}
                    </td>
                    <td className="py-3 px-3 text-stone-500">{r.source}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
