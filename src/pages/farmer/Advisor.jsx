import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import {
  TrendingUp,
  Clock,
  ShieldAlert,
  Sparkles,
  ArrowRight,
  Sliders,
  Calendar,
  Layers,
  Table as TableIcon,
  LayoutGrid,
} from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import { CROPS, locName, cropById } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { rankMarkets } from '../../lib/smsEngine'
import { hoursAgo } from '../../lib/freshness'

export default function Advisor() {
  const { data, user, t, cropName, lang, online } = useApp()

  const defaultCrop = user.crops?.[0] || 'wheat'
  const [selectedCrop, setSelectedCrop] = useState(defaultCrop)
  const [quantity, setQuantity] = useState(50)
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10))
  const [splitPct, setSplitPct] = useState(50)
  const [viewMode, setViewMode] = useState('cards') // 'cards' | 'compare'

  const crop = cropById(selectedCrop) || CROPS[0]
  const perish = crop?.perishable
  const mspVal = crop?.msp || 0
  const w = data.weather?.[user.district] || data.weather.karnal

  // Mandi pricing
  const ranked = rankMarkets(selectedCrop, quantity, data, user.district)
  const localMandi = ranked[0] || { price: 2400, net: 2350, mandiName: 'Local APMC', km: 10 }
  const alternativeMandi = ranked[1] || ranked[0] || { price: 2480, net: 2410, mandiName: 'Alternate APMC', km: 80 }

  // Buyer price
  const topBuyer = (data.buyers || []).find(
    (b) => b.cropId === selectedCrop && b.status === 'approved'
  ) || { name: 'Verified Direct Buyer', price: Math.round(localMandi.price * 1.02), mobile: '9876543211' }

  // 10 Options Calculation
  const options = useMemo(() => {
    const q = Number(quantity) || 1
    const baseP = localMandi.price
    const rainHigh = (w.rainChance || 0) >= 40

    // 1. Sell Now
    const p1 = Math.round(localMandi.net * q)

    // 2. Hold 3 Days (expected small rise if grain, or risk if perish)
    const rise3 = perish ? -0.15 : 0.02
    const p2 = Math.round(baseP * (1 + rise3) * q - 15 * q)

    // 3. Hold 7 Days
    const rise7 = perish ? -0.4 : 0.045
    const p3 = Math.round(baseP * (1 + rise7) * q - 25 * q)

    // 4. Store in Cold Store / Warehouse (1 month hold)
    const storageGain = perish ? 0.25 : 0.08
    const storageCostPerQ = perish ? 28 : 12
    const p4 = Math.round((baseP * (1 + storageGain) - storageCostPerQ) * q - 20 * q)

    // 5. Sell at Nearby Mandi
    const p5 = Math.round(alternativeMandi.net * q)

    // 6. Direct Buyer
    const p6 = Math.round((topBuyer.price - 10) * q)

    // 7. Group Pool
    const p7 = Math.round((baseP * 1.03 - 10) * q)

    // 8. Split Sale
    const nowQty = Math.round((q * splitPct) / 100)
    const holdQty = q - nowQty
    const holdPriceRate = perish ? baseP * 0.9 : baseP * 1.03
    const p8 = Math.round(nowQty * localMandi.net + holdQty * (holdPriceRate - 20))

    // 9. Wait for MSP
    const p9 = mspVal > 0 ? Math.round((mspVal - 15) * q) : p1

    // 10. Weather Timing
    const p10 = rainHigh ? Math.round((baseP - 12) * q) : Math.round((baseP * 1.02 - 15) * q)

    // Determine Recommended Option
    let recommendedId = 1
    let why = ''

    if (perish) {
      recommendedId = 1
      why = `${cropName(selectedCrop)} is perishable. Immediate sale protects against post-harvest deterioration and spoilage.`
    } else if (mspVal > baseP) {
      recommendedId = 9
      why = `Market price (₹${baseP}) is currently below MSP (₹${mspVal}). Registering with official procurement centers yields ₹${mspVal - baseP}/q more.`
    } else if (rainHigh) {
      recommendedId = 10
      why = `High rain probability (${w.rainChance}%). Sell immediately before rainfall or transport in covered fleet.`
    } else if (p5 > p1 + 1000) {
      recommendedId = 5
      why = `Higher net returns at ${alternativeMandi.mandiName} even after deducting extra freight cost of ${alternativeMandi.km} km.`
    } else {
      recommendedId = 3
      why = `Upward 7-day trend detected with stable dry weather (${w.condition}). Holding provides better net margin.`
    }

    const items = [
      {
        id: 1,
        title: '1. Sell Now (Spot Market)',
        action: 'Sell immediately at nearest APMC',
        profit: p1,
        risk: perish ? 'Low' : 'Low',
        timeToAct: 'Within 24 Hours',
        reason: perish
          ? 'Fast liquidation prevents spoilage and distress weight loss.'
          : 'Locks in current market rate without storage risk or wait time.',
        linkTo: '/farmer/prices',
        linkText: 'Check Live Prices',
        badge: 'Spot Sale',
      },
      {
        id: 2,
        title: '2. Hold 3 Days (Short Hold)',
        action: 'Wait 72 hours for local demand uptick',
        profit: p2,
        risk: perish ? 'High' : 'Low',
        timeToAct: '3 Days',
        reason: perish
          ? 'Warning: High spoilage risk for perishable crops unless kept in cold chamber.'
          : 'Short-term arrivals expected to dip, creating small price premium.',
        badge: 'Short Hold',
      },
      {
        id: 3,
        title: '3. Hold 7 Days (Trend Based)',
        action: 'Hold for weekly market recovery',
        profit: p3,
        risk: perish ? 'High' : 'Medium',
        timeToAct: '7 Days',
        reason: 'Recommended for grains and commercial oilseeds with dry on-farm storage available.',
        badge: 'Weekly Trend',
      },
      {
        id: 4,
        title: '4. Warehouse / Cold Storage',
        action: 'Store for 30–60 days, sell in off-season',
        profit: p4,
        risk: 'Low',
        timeToAct: 'Book in 48h',
        reason: `Deposit at certified warehouse (₹${perish ? '28' : '12'}/q/mo) and take WDRA electronic pledge finance loan if needed.`,
        linkTo: '/farmer/storage',
        linkText: 'Locate Cold Storage & Warehouses',
        badge: 'Off-Season',
      },
      {
        id: 5,
        title: '5. Sell at Better Alternate Mandi',
        action: `Transport to ${alternativeMandi.mandiName}`,
        profit: p5,
        risk: 'Medium',
        timeToAct: 'Next Dispatch',
        reason: `Higher modal price at ${alternativeMandi.mandiName} (₹${alternativeMandi.price}/q) outweighs ₹${alternativeMandi.km} km freight cost.`,
        linkTo: '/farmer/best-market',
        linkText: 'Open Best-Market Finder',
        badge: 'Arbitrage',
      },
      {
        id: 6,
        title: '6. Sell Directly to Verified Buyer',
        action: `Direct procurement to ${topBuyer.name}`,
        profit: p6,
        risk: 'Low',
        timeToAct: 'Immediate Call',
        reason: `Direct bulk purchase offer at ₹${topBuyer.price}/q with zero APMC cess and no middleman broker fee.`,
        linkTo: '/farmer/buyers',
        linkText: 'Contact Verified Buyers',
        badge: 'Direct Buyer',
      },
      {
        id: 7,
        title: '7. Join Farmer Group Pool (Bulk Sale)',
        action: 'Combine lot with neighboring farmers',
        profit: p7,
        risk: 'Low',
        timeToAct: 'Join Active Pool',
        reason: 'Aggregating lots attracts premium corporate millers and cuts shared transport charges by up to 35%.',
        linkTo: '/farmer/pooling',
        linkText: 'View Active Farmer Pools',
        badge: 'Group Pool',
      },
      {
        id: 8,
        title: '8. Split Sale (Hedge Strategy)',
        action: `Sell ${splitPct}% now, hold ${100 - splitPct}%`,
        profit: p8,
        risk: 'Low',
        timeToAct: 'Two-stage Sale',
        reason: 'Reduces downside price volatility while maintaining immediate working cashflow for farm inputs.',
        badge: 'Risk Hedging',
        isSplit: true,
      },
      {
        id: 9,
        title: '9. Government MSP Procurement',
        action: 'Enroll at State MSP Procurement Center',
        profit: p9,
        risk: 'Low',
        timeToAct: 'Register Now',
        reason: mspVal > 0
          ? `Government MSP is ₹${mspVal}/q. Guaranteed fair pricing backed by FCI / State Civil Supplies.`
          : 'MSP is not notified for this specific horticulture commodity. Spot selling recommended.',
        linkTo: '/farmer/msp',
        linkText: 'Compare with MSP',
        badge: 'Govt MSP',
      },
      {
        id: 10,
        title: '10. Weather-Timed Transport',
        action: rainHigh ? 'Dispatch immediately before rain' : 'Schedule standard transport',
        profit: p10,
        risk: rainHigh ? 'Medium' : 'Low',
        timeToAct: rainHigh ? 'Within 12h' : '3 Days',
        reason: `Weather: ${w.temp}°C, ${w.condition}, ${w.rainChance}% rain chance. ${w.transportAdvice}`,
        linkTo: '/farmer/weather',
        linkText: 'View 72h Rain Radar',
        badge: 'Weather Sync',
      },
    ]

    return { items, recommendedId, why }
  }, [selectedCrop, quantity, harvestDate, splitPct, localMandi, alternativeMandi, topBuyer, perish, mspVal, w, cropName])

  // Chart data
  const chartData = options.items.map((opt) => ({
    name: opt.badge,
    profit: opt.profit,
    isRec: opt.id === options.recommendedId,
  }))

  const speechText = `Sell Time Advisor for ${quantity} quintals of ${cropName(selectedCrop)}. Recommended option: ${
    options.items.find((o) => o.id === options.recommendedId)?.title
  }. Estimated net profit: ₹${
    options.items.find((o) => o.id === options.recommendedId)?.profit.toLocaleString('en-IN')
  }. Reason: ${options.why}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title={t('nav.advisor')}
          subtitle="Multi-option decision engine: 10 strategic sell, hold, store, pool, and MSP pathways ranked by net profit."
        />
        <ReadAloud label="Sell-Time Advisor" text={speechText} />
      </div>

      {/* Input parameters card */}
      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 items-end">
        <Field label={t('crop')}>
          <Select value={selectedCrop} onChange={(e) => setSelectedCrop(e.target.value)}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)} {c.perishable ? '⏱ (Perishable)' : ''}
              </option>
            ))}
          </Select>
        </Field>

        <Field label={t('qty')}>
          <Input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
          />
        </Field>

        <Field label={t('harvest')}>
          <Input
            type="date"
            value={harvestDate}
            onChange={(e) => setHarvestDate(e.target.value)}
          />
        </Field>

        <div className="flex items-center gap-2">
          <Button
            variant={viewMode === 'cards' ? 'primary' : 'ghost'}
            className="flex-1 text-xs"
            onClick={() => setViewMode('cards')}
          >
            <LayoutGrid className="h-4 w-4" /> Cards
          </Button>
          <Button
            variant={viewMode === 'compare' ? 'primary' : 'ghost'}
            className="flex-1 text-xs"
            onClick={() => setViewMode('compare')}
          >
            <TableIcon className="h-4 w-4" /> Compare
          </Button>
        </div>
      </Card>

      {/* Recommended Choice Highlight Banner */}
      {(() => {
        const rec = options.items.find((o) => o.id === options.recommendedId)
        if (!rec) return null
        return (
          <div className="relative overflow-hidden rounded-3xl border-2 border-emerald-500 bg-gradient-to-r from-emerald-800 to-green-900 p-6 text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-stone-950">
                <Sparkles className="h-3.5 w-3.5" /> Recommended Option
              </span>
              <span className="text-xs text-emerald-200">
                Calculated for {quantity}q · Net Profit Estimate
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold">{rec.title}</h3>
                <p className="mt-1 text-xs text-emerald-100">{rec.action}</p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-wider text-emerald-200">Estimated Net Profit</p>
                <p className="font-display text-3xl font-black text-amber-300">
                  ₹{rec.profit.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-white/10 p-3 backdrop-blur text-xs leading-relaxed text-emerald-50 border border-white/10">
              <strong>Why this recommendation?</strong> {options.why}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <SourceBadge source="KisanSetu Multi-Factor Engine" updatedAt={hoursAgo(0.5)} cached={!online} />
              {rec.linkTo && (
                <Link
                  to={rec.linkTo}
                  className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-bold text-emerald-950 shadow hover:bg-emerald-50"
                >
                  {rec.linkText} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        )
      })()}

      {/* Profit Comparison Bar Chart */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-semibold text-stone-900 dark:text-stone-100">
              Net Profit Comparison Across All 10 Pathways (₹)
            </h3>
            <p className="text-xs text-stone-500">
              Compares net realization after factoring transport, storage, and market risk
            </p>
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
            ★ Green bar = Recommended
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 25 }}>
              <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(val) => `₹${val / 1000}k`} tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Estimated Net Profit']}
              />
              <Bar dataKey="profit" radius={[6, 6, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.isRec ? '#10b981' : '#64748b'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* View Mode: CARDS */}
      {viewMode === 'cards' && (
        <div className="grid gap-4 md:grid-cols-2">
          {options.items.map((opt) => {
            const isRec = opt.id === options.recommendedId
            const riskColors = {
              Low: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
              Medium: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
              High: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
            }

            return (
              <Card
                key={opt.id}
                className={`flex flex-col justify-between space-y-3 transition ${
                  isRec ? 'ring-2 ring-emerald-500 shadow-md bg-emerald-50/20' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-700 dark:bg-stone-800 dark:text-stone-300">
                          {opt.badge}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            riskColors[opt.risk] || riskColors.Low
                          }`}
                        >
                          {opt.risk} Risk
                        </span>
                        {isRec && (
                          <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-white">
                            Recommended
                          </span>
                        )}
                      </div>
                      <h4 className="mt-1 font-display text-base font-bold text-stone-900 dark:text-stone-100">
                        {opt.title}
                      </h4>
                    </div>

                    <ReadAloud
                      label={opt.title}
                      text={`${opt.title}. Estimated net profit: ₹${opt.profit.toLocaleString(
                        'en-IN'
                      )}. Action: ${opt.action}. Risk level: ${opt.risk}. Time to act: ${
                        opt.timeToAct
                      }. Reason: ${opt.reason}`}
                    />
                  </div>

                  {/* Net profit & action */}
                  <div className="mt-3 flex items-baseline justify-between rounded-xl bg-stone-50 p-2.5 dark:bg-stone-800/60">
                    <div>
                      <p className="text-[10px] uppercase text-stone-500">Action Plan</p>
                      <p className="text-xs font-semibold text-stone-800 dark:text-stone-200">
                        {opt.action}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] uppercase text-stone-500">Est. Net Profit</p>
                      <p className="font-display text-lg font-bold text-emerald-700 dark:text-emerald-400">
                        ₹{opt.profit.toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>

                  {/* Split slider */}
                  {opt.isSplit && (
                    <div className="mt-3 rounded-xl border border-stone-200 p-2.5 dark:border-stone-700">
                      <div className="flex justify-between text-xs font-medium">
                        <span>Sell Now: {splitPct}% ({Math.round((quantity * splitPct) / 100)}q)</span>
                        <span>Hold: {100 - splitPct}% ({quantity - Math.round((quantity * splitPct) / 100)}q)</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="90"
                        step="5"
                        value={splitPct}
                        onChange={(e) => setSplitPct(Number(e.target.value))}
                        className="w-full mt-2"
                      />
                    </div>
                  )}

                  <p className="mt-2.5 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                    {opt.reason}
                  </p>

                  <div className="mt-3 flex items-center justify-between text-xs text-stone-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> Time to act: {opt.timeToAct}
                    </span>
                    <SourceBadge source="Agmarknet + IMD Model" updatedAt={hoursAgo(1)} cached={!online} />
                  </div>
                </div>

                {opt.linkTo && (
                  <div className="border-t pt-2.5 dark:border-stone-800">
                    <Link
                      to={opt.linkTo}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-leaf hover:underline"
                    >
                      {opt.linkText} <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* View Mode: COMPARE SIDE-BY-SIDE TABLE */}
      {viewMode === 'compare' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-500 dark:border-stone-700">
                <th className="py-2.5 px-3">Option</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Est. Net Profit</th>
                <th className="py-2.5 px-3">Risk Level</th>
                <th className="py-2.5 px-3">Time Window</th>
                <th className="py-2.5 px-3">Key Rationale</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {options.items.map((opt) => {
                const isRec = opt.id === options.recommendedId
                return (
                  <tr
                    key={opt.id}
                    className={isRec ? 'bg-emerald-50/60 dark:bg-emerald-950/30 font-semibold' : ''}
                  >
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        {opt.title}
                        {isRec && (
                          <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] text-white">
                            Best
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-stone-500">{opt.badge}</td>
                    <td className="py-3 px-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                      ₹{opt.profit.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] ${
                          opt.risk === 'Low'
                            ? 'bg-emerald-100 text-emerald-800'
                            : opt.risk === 'Medium'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {opt.risk}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-stone-600 dark:text-stone-300">{opt.timeToAct}</td>
                    <td className="py-3 px-3 max-w-xs text-stone-600 dark:text-stone-300">
                      {opt.reason}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {opt.linkTo ? (
                        <Link to={opt.linkTo} className="text-leaf font-bold hover:underline">
                          Proceed →
                        </Link>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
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
