/**
 * What-If Trading Simulator
 * Compare selling now, waiting N days, selling in another market, joining collective selling, or accepting different buyer offers.
 * NEW PAGE — does not modify existing code.
 */
import { useState, useMemo } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, CartesianGrid, Legend,
} from 'recharts'
import { Sliders, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react'
import { Card, Field, Input, Select, PageTitle, Kpi } from '../../components/ui'
import { CROPS } from '../../data/catalog'
import { useApp } from '../../context/AppContext'

const BASE_PRICES = {
  tomato: 1450,
  onion: 1900,
  soybean: 4650,
  chana: 5450,
  cotton: 7350,
  wheat: 2450,
  rice: 2300,
}

export default function WhatIfSimulator() {
  const { cropName } = useApp()
  const [crop, setCrop] = useState('tomato')
  const [qtyKg, setQtyKg] = useState(500)
  const [waitDays, setWaitDays] = useState(5)
  const [hasColdStorage, setHasColdStorage] = useState(false)

  const qtyQ = qtyKg / 100
  const basePrice = BASE_PRICES[crop] || 2500
  const isPerishable = ['tomato', 'onion', 'potato', 'mango', 'banana', 'grapes'].includes(crop)

  const scenarios = useMemo(() => {
    // 1. Sell Now (Local Hubballi APMC)
    const localTransport = qtyQ * 25
    const localNet = Math.round(qtyQ * basePrice - localTransport - qtyQ * 35)

    // 2. Wait N Days
    const dailySpoilageRate = isPerishable ? (hasColdStorage ? 0.008 : 0.045) : 0.002
    const spoilageLossFactor = Math.min(0.45, waitDays * dailySpoilageRate)
    const priceGrowth = isPerishable ? waitDays * 0.015 : waitDays * 0.008
    const futurePrice = Math.round(basePrice * (1 + priceGrowth))
    const storageCost = hasColdStorage ? qtyQ * 12 * waitDays : 0
    const waitNet = Math.round(qtyQ * (1 - spoilageLossFactor) * futurePrice - localTransport - storageCost - qtyQ * 35)

    // 3. Another Market (Bengaluru / Belagavi APMC)
    const otherMarketPrice = Math.round(basePrice * 1.16)
    const longTransport = qtyQ * 140
    const transitWastage = isPerishable ? 0.04 : 0.01
    const otherNet = Math.round(qtyQ * (1 - transitWastage) * otherMarketPrice - longTransport - qtyQ * 35)

    // 4. Collective Selling (FPO Pool)
    const bulkBonusPrice = Math.round(basePrice * 1.09)
    const sharedTransport = qtyQ * 14 // 44% transport saving
    const collectiveNet = Math.round(qtyQ * bulkBonusPrice - sharedTransport - qtyQ * 25)

    // 5. Direct Verified Buyer (Farm-gate pickup)
    const directBuyerPrice = Math.round(basePrice * 1.05)
    const directNet = Math.round(qtyQ * directBuyerPrice - qtyQ * 20) // zero transport

    return [
      {
        id: 'sell-now',
        name: 'Sell Now (Local)',
        gross: Math.round(qtyQ * basePrice),
        expenses: Math.round(localTransport + qtyQ * 35),
        net: localNet,
        risk: 'Low',
        riskScore: 10,
        note: 'Immediate cash, zero storage risk.',
      },
      {
        id: 'wait',
        name: `Wait ${waitDays} Days`,
        gross: Math.round(qtyQ * (1 - spoilageLossFactor) * futurePrice),
        expenses: Math.round(localTransport + storageCost + qtyQ * 35),
        net: waitNet,
        risk: isPerishable && !hasColdStorage ? 'High (Spoilage)' : 'Medium',
        riskScore: isPerishable && !hasColdStorage ? 75 : 35,
        note: `Est. ${Math.round(spoilageLossFactor * 100)}% spoilage loss.`,
      },
      {
        id: 'other-market',
        name: 'Bengaluru APMC',
        gross: Math.round(qtyQ * (1 - transitWastage) * otherMarketPrice),
        expenses: Math.round(longTransport + qtyQ * 35),
        net: otherNet,
        risk: 'Medium (Transit)',
        riskScore: 45,
        note: 'Higher price (+16%), high freight cost.',
      },
      {
        id: 'collective',
        name: 'Collective FPO Pool',
        gross: Math.round(qtyQ * bulkBonusPrice),
        expenses: Math.round(sharedTransport + qtyQ * 25),
        net: collectiveNet,
        risk: 'Low',
        riskScore: 15,
        note: 'Bulk buyer bonus (+9%) + shared truck.',
      },
      {
        id: 'direct-buyer',
        name: 'Direct Buyer Pickup',
        gross: Math.round(qtyQ * directBuyerPrice),
        expenses: Math.round(qtyQ * 20),
        net: directNet,
        risk: 'Very Low',
        riskScore: 5,
        note: 'Farm-gate pickup, zero freight.',
      },
    ].sort((a, b) => b.net - a.net)
  }, [crop, qtyQ, basePrice, waitDays, hasColdStorage, isPerishable])

  const best = scenarios[0]

  return (
    <div>
      <PageTitle
        title="🎛️ What-If Trading Simulator"
        subtitle="Simulate and compare 5 trading strategies before committing your produce."
      />

      {/* Simulation Controls */}
      <Card className="mb-6">
        <div className="mb-3 flex items-center gap-2 font-display text-lg text-ink dark:text-rice">
          <Sliders className="h-5 w-5 text-paddy" /> Simulation Parameters
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Crop">
            <Select value={crop} onChange={e => setCrop(e.target.value)}>
              {CROPS.filter(c => BASE_PRICES[c.id]).map(c => (
                <option key={c.id} value={c.id}>{c.name.en}</option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity (kg)">
            <Input type="number" min={100} step={50} value={qtyKg} onChange={e => setQtyKg(Number(e.target.value) || 100)} />
          </Field>
          <Field label={`Wait Horizon: ${waitDays} days`}>
            <input
              type="range" min={1} max={14} value={waitDays}
              onChange={e => setWaitDays(Number(e.target.value))}
              className="mt-2 w-full accent-paddy"
            />
          </Field>
          <Field label="Cold Storage Access">
            <button
              onClick={() => setHasColdStorage(!hasColdStorage)}
              className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                hasColdStorage ? 'border-paddy bg-paddy-soft text-paddy' : 'border-paddy/20 text-muted'
              }`}
            >
              {hasColdStorage ? '❄️ Cold Storage: YES' : '☀️ Open Shed: NO'}
            </button>
          </Field>
        </div>
      </Card>

      {/* KPI Strip */}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Best Strategy" value={best.name} hint={`Net ₹${best.net.toLocaleString('en-IN')}`} />
        <Kpi label="Quantity" value={`${qtyKg} kg`} hint={`${qtyQ.toFixed(1)} quintals`} />
        <Kpi label="Base Price" value={`₹${basePrice}/q`} hint={`${cropName(crop)}`} />
        <Kpi label="Max Net Gain" value={`₹${(best.net - scenarios[scenarios.length - 1].net).toLocaleString('en-IN')}`} hint="Best vs Worst option" />
      </div>

      {/* Chart */}
      <Card className="mb-6">
        <h3 className="mb-3 font-semibold text-ink dark:text-rice">Estimated Net Profit vs Expenses (₹)</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={scenarios} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={v => `₹${v}`} tick={{ fontSize: 11 }} />
            <Tooltip formatter={v => `₹${Number(v).toLocaleString('en-IN')}`} />
            <Legend />
            <Bar dataKey="net" name="Net Profit (₹)" fill="#1b6b3a" radius={[6, 6, 0, 0]} />
            <Bar dataKey="expenses" name="Expenses (₹)" fill="#dc2626" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Strategy Cards */}
      <div className="grid gap-3 md:grid-cols-2">
        {scenarios.map((sc, idx) => (
          <Card key={sc.id} className={idx === 0 ? 'ring-2 ring-paddy bg-paddy-soft/20' : ''}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg text-ink dark:text-rice">#{idx + 1} {sc.name}</span>
                  {idx === 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-paddy px-2 py-0.5 text-[10px] font-bold text-white">
                      <CheckCircle2 className="h-3 w-3" /> OPTIMAL
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">{sc.note}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted">Net Profit</p>
                <p className={`font-display text-2xl ${sc.net > 0 ? 'text-paddy' : 'text-chilli'}`}>
                  ₹{sc.net.toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-paddy/10 pt-2 text-xs">
              <span>Gross: ₹{sc.gross.toLocaleString('en-IN')}</span>
              <span className="text-red-500">Cost: -₹{sc.expenses.toLocaleString('en-IN')}</span>
              <span className={`font-semibold ${sc.riskScore > 50 ? 'text-red-600' : sc.riskScore > 25 ? 'text-yellow-600' : 'text-green-600'}`}>
                Risk: {sc.risk}
              </span>
            </div>
          </Card>
        ))}
      </div>

      <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
        <AlertCircle className="h-3.5 w-3.5" /> Simulated estimates for strategic planning. Actual freight, spoilage, and market prices may vary.
      </p>
    </div>
  )
}

