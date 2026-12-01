/**
 * AI Logistics Optimizer
 * Post-bid delivery distance, cost, time, vehicle suitability, and shared transport suggestions.
 * NEW PAGE — does not modify existing Transport.jsx
 */
import { useState, useMemo } from 'react'
import { Truck, Clock, MapPin, Users, CheckCircle2, Sparkles } from 'lucide-react'
import { Card, Button, Field, Input, Select, PageTitle, Kpi } from '../../components/ui'
import { useApp } from '../../context/AppContext'

const VEHICLES = [
  {
    id: 'v-auto',
    name: '3-Wheeler Ape / Piaggio',
    capacityKg: 600,
    ratePerKm: 16,
    baseFee: 150,
    speedKmph: 32,
    suitableFor: 'Small lots up to 600 kg (5–6 quintals)',
    sharedEligible: true,
  },
  {
    id: 'v-ace',
    name: 'Tata Ace (Chota Hathi)',
    capacityKg: 1500,
    ratePerKm: 22,
    baseFee: 250,
    speedKmph: 42,
    suitableFor: 'Medium lots 600–1,500 kg (6–15 quintals)',
    sharedEligible: true,
  },
  {
    id: 'v-bolero',
    name: 'Mahindra Bolero Pik-Up',
    capacityKg: 2500,
    ratePerKm: 28,
    baseFee: 350,
    speedKmph: 48,
    suitableFor: 'Bulk lots 1,500–2,500 kg (15–25 quintals)',
    sharedEligible: true,
  },
  {
    id: 'v-reefer',
    name: 'Insulated Reefer Van (2–8°C)',
    capacityKg: 4000,
    ratePerKm: 45,
    baseFee: 600,
    speedKmph: 45,
    suitableFor: 'Perishables (Tomato, Mango, Grapes) over 40 km',
    sharedEligible: true,
  },
]

const ROUTES = [
  { id: 'r1', from: 'Dharwad Farm Gate', to: 'Hubballi APMC (Amargol)', km: 18 },
  { id: 'r2', from: 'Dharwad Farm Gate', to: 'Gadag APMC', km: 58 },
  { id: 'r3', from: 'Dharwad Farm Gate', to: 'Belagavi APMC', km: 76 },
  { id: 'r4', from: 'Haveri Farm Gate', to: 'Hubballi Industrial Area', km: 72 },
]

export default function LogisticsOptimizer() {
  const { notify } = useApp()
  const [routeId, setRouteId] = useState('r1')
  const [weightKg, setWeightKg] = useState(500)
  const [isPerishable, setIsPerishable] = useState(true)
  const [useSharedPool, setUseSharedPool] = useState(true)
  const [bookedId, setBookedId] = useState(null)

  const route = ROUTES.find(r => r.id === routeId) || ROUTES[0]

  const recommendations = useMemo(() => {
    return VEHICLES.map(v => {
      const fits = weightKg <= v.capacityKg
      const trips = Math.ceil(weightKg / v.capacityKg)
      const rawCost = (v.baseFee + route.km * v.ratePerKm) * trips
      const sharedDiscount = useSharedPool && v.sharedEligible && weightKg < v.capacityKg * 0.7 ? 0.35 : 0
      const finalCost = Math.round(rawCost * (1 - sharedDiscount))
      const estMinutes = Math.round((route.km / v.speedKmph) * 60 + 20)

      let aiScore = fits ? 80 : 30
      if (fits && weightKg >= v.capacityKg * 0.3 && weightKg <= v.capacityKg) aiScore += 15
      if (isPerishable && route.km > 40 && v.id === 'v-reefer') aiScore += 20
      if (!isPerishable && v.id === 'v-reefer') aiScore -= 25

      return {
        ...v,
        fits,
        trips,
        rawCost,
        sharedDiscountPct: Math.round(sharedDiscount * 100),
        finalCost,
        costPerKg: (finalCost / Math.max(weightKg, 1)).toFixed(2),
        estMinutes,
        aiScore,
      }
    }).sort((a, b) => b.aiScore - a.aiScore)
  }, [route, weightKg, isPerishable, useSharedPool])

  const best = recommendations[0]

  return (
    <div>
      <PageTitle
        title="🚚 AI Logistics Optimizer"
        subtitle="Smart vehicle matching, delivery cost & time estimation, and shared-truck pooling."
      />

      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Delivery Route">
            <Select value={routeId} onChange={e => setRouteId(e.target.value)}>
              {ROUTES.map(r => (
                <option key={r.id} value={r.id}>{r.from} → {r.to} ({r.km} km)</option>
              ))}
            </Select>
          </Field>
          <Field label="Load Weight (kg)">
            <Input type="number" min={50} step={50} value={weightKg} onChange={e => setWeightKg(Number(e.target.value) || 100)} />
          </Field>
          <Field label="Cargo Type">
            <button
              onClick={() => setIsPerishable(!isPerishable)}
              className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm font-semibold ${
                isPerishable ? 'border-chilli/40 bg-red-50 text-chilli' : 'border-paddy/30 bg-paddy-soft text-paddy'
              }`}
            >
              {isPerishable ? '🍅 Perishable Produce' : '🌾 Dry Grain / Pulses'}
            </button>
          </Field>
          <Field label="Shared Transport">
            <button
              onClick={() => setUseSharedPool(!useSharedPool)}
              className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm font-semibold ${
                useSharedPool ? 'border-paddy bg-paddy-soft text-paddy' : 'border-paddy/20 text-muted'
              }`}
            >
              {useSharedPool ? '🤝 Shared Pool: ON (-35%)' : '🚛 Dedicated Truck'}
            </button>
          </Field>
        </div>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="AI Recommended" value={best.name.split(' ')[0]} hint={best.name} />
        <Kpi label="Estimated Cost" value={`₹${best.finalCost}`} hint={`₹${best.costPerKg}/kg`} />
        <Kpi label="Distance & Time" value={`${route.km} km`} hint={`~${best.estMinutes} mins`} />
        <Kpi label="Pool Savings" value={`${best.sharedDiscountPct}%`} hint={best.sharedDiscountPct > 0 ? 'Shared with nearby farm' : 'Full load'} />
      </div>

      {/* AI Suggestion Banner */}
      <div className="mb-6 flex items-start gap-3 rounded-2xl bg-gradient-to-r from-paddy-deep to-paddy p-4 text-rice">
        <Sparkles className="mt-1 h-5 w-5 shrink-0 text-turmeric" />
        <div className="text-sm">
          <p className="font-display text-base">Optimal Dispatch Plan: {best.name}</p>
          <p className="mt-1 text-rice/80">
            For <strong>{weightKg} kg</strong> over <strong>{route.km} km</strong> ({route.to}), {best.name} gives the lowest per-kg freight at <strong>₹{best.costPerKg}/kg</strong>.
            {best.sharedDiscountPct > 0 && ' Shared pool matched with 1 nearby farmer on the same route (saving 35%).'}
          </p>
        </div>
      </div>

      {/* Vehicle Options */}
      <div className="space-y-3">
        {recommendations.map((v, idx) => (
          <Card key={v.id} className={idx === 0 ? 'ring-2 ring-paddy' : ''}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Truck className="h-5 w-5 text-paddy" />
                  <h3 className="font-display text-lg text-ink dark:text-rice">{v.name}</h3>
                  {idx === 0 && (
                    <span className="rounded-full bg-paddy px-2.5 py-0.5 text-[10px] font-bold text-white">
                      AI BEST FIT
                    </span>
                  )}
                  {!v.fits && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Requires {v.trips} trips
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">{v.suitableFor} · Max {v.capacityKg} kg</p>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {route.km} km</span>
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> ~{v.estMinutes} mins</span>
                  {v.sharedDiscountPct > 0 && (
                    <span className="flex items-center gap-1 font-semibold text-green-600">
                      <Users className="h-3.5 w-3.5" /> Shared Pool -{v.sharedDiscountPct}%
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  {v.sharedDiscountPct > 0 && (
                    <p className="text-xs text-muted line-through">₹{v.rawCost}</p>
                  )}
                  <p className="font-display text-2xl text-paddy">₹{v.finalCost}</p>
                  <p className="text-[11px] text-muted">₹{v.costPerKg}/kg</p>
                </div>
                <Button
                  variant={bookedId === v.id ? 'gold' : idx === 0 ? 'primary' : 'ghost'}
                  onClick={() => {
                    setBookedId(v.id)
                    notify(`🚚 Dispatched booking request for ${v.name} (₹${v.finalCost})`)
                  }}
                >
                  {bookedId === v.id ? <><CheckCircle2 className="h-4 w-4" /> Requested</> : 'Book Vehicle'}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

