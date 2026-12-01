/**
 * AI Buyer Discovery & Market Radar
 * Interactive market radar showing nearby buyers, distance, transport cost, TrustScore & estimated net return.
 * NEW PAGE — does not modify existing Buyers.jsx
 */
import { useState, useMemo } from 'react'
import { Radar, MapPin, ShieldCheck, Navigation, TrendingUp, AlertTriangle } from 'lucide-react'
import { Card, Button, Field, Input, Select, PageTitle, Kpi } from '../../components/ui'
import { CROPS } from '../../data/catalog'
import { useApp } from '../../context/AppContext'

const RADAR_BUYERS = [
  {
    id: 'rb-1',
    name: 'Suresh Agrotech Pvt Ltd',
    type: 'Processor & Exporter',
    district: 'Dharwad (Hubballi)',
    lat: 15.3647,
    lng: 75.1240,
    distanceKm: 12,
    crops: ['tomato', 'soybean', 'onion'],
    offerPrice: { tomato: 1580, soybean: 4720, onion: 1960 },
    demand: 'High',
    trustScore: 95,
    completedTxns: 148,
    onTimePayPct: 98,
    cancellations: 1,
    verified: true,
    pickupAvailable: true,
  },
  {
    id: 'rb-2',
    name: 'Kalyan Dal & Agro Mill',
    type: 'Wholesale Mill',
    district: 'Dharwad',
    lat: 15.4589,
    lng: 75.0078,
    distanceKm: 20,
    crops: ['chana', 'soybean', 'tomato'],
    offerPrice: { chana: 5580, soybean: 4780, tomato: 1520 },
    demand: 'Medium',
    trustScore: 84,
    completedTxns: 63,
    onTimePayPct: 91,
    cancellations: 4,
    verified: true,
    pickupAvailable: false,
  },
  {
    id: 'rb-3',
    name: 'Gadag Fresh Wholesale Hub',
    type: 'Retail Chain Buyer',
    district: 'Gadag',
    lat: 15.4298,
    lng: 75.6310,
    distanceKm: 58,
    crops: ['tomato', 'onion', 'chana'],
    offerPrice: { tomato: 1680, onion: 2050, chana: 5620 },
    demand: 'High',
    trustScore: 89,
    completedTxns: 92,
    onTimePayPct: 94,
    cancellations: 2,
    verified: true,
    pickupAvailable: false,
  },
  {
    id: 'rb-4',
    name: 'Malaprabha Exports',
    type: 'Bulk Exporter',
    district: 'Belagavi',
    lat: 15.8497,
    lng: 74.4977,
    distanceKm: 76,
    crops: ['tomato', 'onion', 'cotton'],
    offerPrice: { tomato: 1740, onion: 2100, cotton: 7450 },
    demand: 'High',
    trustScore: 71,
    completedTxns: 19,
    onTimePayPct: 82,
    cancellations: 4,
    verified: false,
    pickupAvailable: false,
  },
  {
    id: 'rb-5',
    name: 'NavaKrishi Mart (New Buyer)',
    type: 'Direct Retailer',
    district: 'Haveri',
    lat: 14.7952,
    lng: 75.3995,
    distanceKm: 65,
    crops: ['tomato', 'soybean'],
    offerPrice: { tomato: 1620, soybean: 4750 },
    demand: 'Medium',
    trustScore: null, // New buyer: avoid misleading score
    completedTxns: 2,
    onTimePayPct: null,
    cancellations: 0,
    verified: true,
    pickupAvailable: true,
  },
]

export default function MarketRadar() {
  const { cropName, notify } = useApp()
  const [crop, setCrop] = useState('tomato')
  const [qtyKg, setQtyKg] = useState(500)
  const [maxDist, setMaxDist] = useState(80)
  const [selected, setSelected] = useState('rb-1')

  const qtyQ = qtyKg / 100

  const matchedBuyers = useMemo(() => {
    return RADAR_BUYERS
      .filter(b => b.crops.includes(crop) && b.distanceKm <= maxDist)
      .map(b => {
        const price = b.offerPrice[crop] || 1500
        const gross = Math.round(qtyQ * price)
        const transport = b.pickupAvailable ? 0 : Math.round(b.distanceKm * qtyQ * 0.9)
        const net = gross - transport
        return { ...b, price, gross, transport, net }
      })
      .sort((a, b) => b.net - a.net)
  }, [crop, qtyQ, maxDist])

  const activeBuyer = matchedBuyers.find(b => b.id === selected) || matchedBuyers[0]

  return (
    <div>
      <PageTitle
        title="📡 AI Buyer Discovery & Market Radar"
        subtitle="Discover nearby verified buyers ranked by real net return, distance, and transparent Buyer TrustScore."
      />

      <Card className="mb-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Target Crop">
            <Select value={crop} onChange={e => setCrop(e.target.value)}>
              {['tomato', 'onion', 'soybean', 'chana', 'cotton'].map(c => (
                <option key={c} value={c}>{cropName(c)}</option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity (kg)">
            <Input type="number" min={100} step={50} value={qtyKg} onChange={e => setQtyKg(Number(e.target.value) || 100)} />
          </Field>
          <Field label={`Radar Radius: ${maxDist} km`}>
            <input type="range" min={20} max={100} step={5} value={maxDist} onChange={e => setMaxDist(Number(e.target.value))} className="mt-2 w-full accent-paddy" />
          </Field>
        </div>
      </Card>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Buyers Found" value={matchedBuyers.length} hint={`Within ${maxDist} km`} />
        <Kpi label="Top Net Return" value={matchedBuyers[0] ? `₹${matchedBuyers[0].net.toLocaleString('en-IN')}` : '—'} hint={matchedBuyers[0]?.name.split(' ')[0] || ''} />
        <Kpi label="Closest Buyer" value={matchedBuyers.length ? `${Math.min(...matchedBuyers.map(b => b.distanceKm))} km` : '—'} hint="Lowest freight" />
        <Kpi label="Verified Buyers" value={matchedBuyers.filter(b => b.verified).length} hint="KYC checked" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Interactive Market Radar SVG + OpenStreetMap link */}
        <Card className="lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-semibold text-ink dark:text-rice">
              <Radar className="h-4 w-4 text-paddy" /> Live Buyer Radar (Dharwad Hub)
            </h3>
            <span className="text-[11px] text-muted">{maxDist} km range</span>
          </div>

          <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-paddy-deep/95 p-4 text-rice">
            <svg viewBox="0 0 240 240" className="h-full w-full">
              {/* Radar rings */}
              <circle cx="120" cy="120" r="35" fill="none" stroke="rgba(255,255,255,0.15)" strokeDasharray="3 3" />
              <circle cx="120" cy="120" r="70" fill="none" stroke="rgba(255,255,255,0.15)" strokeDasharray="3 3" />
              <circle cx="120" cy="120" r="105" fill="none" stroke="rgba(255,255,255,0.2)" />
              <line x1="120" y1="10" x2="120" y2="230" stroke="rgba(255,255,255,0.1)" />
              <line x1="10" y1="120" x2="230" y2="120" stroke="rgba(255,255,255,0.1)" />

              {/* Farmer center */}
              <circle cx="120" cy="120" r="6" fill="#F5B82E" />
              <text x="120" y="135" textAnchor="middle" fill="#F5B82E" fontSize="8" fontWeight="bold">YOU</text>

              {/* Buyer pins */}
              {matchedBuyers.map((b, i) => {
                const angle = (i * 1.4 + 0.5)
                const distRatio = Math.min(0.92, b.distanceKm / maxDist)
                const x = 120 + Math.cos(angle) * distRatio * 95
                const y = 120 + Math.sin(angle) * distRatio * 95
                const isSel = activeBuyer?.id === b.id
                return (
                  <g key={b.id} className="cursor-pointer" onClick={() => setSelected(b.id)}>
                    <circle cx={x} cy={y} r={isSel ? 10 : 7} fill={i === 0 ? '#22c55e' : '#ffffff'} opacity={isSel ? 1 : 0.85} />
                    <text x={x} y={y - 11} textAnchor="middle" fill="#ffffff" fontSize="8">
                      {b.name.split(' ')[0]} ({b.distanceKm}km)
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          {activeBuyer && (
            <div className="mt-3 rounded-lg bg-mist/60 p-3 text-xs dark:bg-stone-800">
              <p className="font-semibold text-ink dark:text-rice">{activeBuyer.name}</p>
              <p className="text-muted">{activeBuyer.district} · {activeBuyer.distanceKm} km</p>
              <a
                href={`https://www.openstreetmap.org/?mlat=${activeBuyer.lat}&mlon=${activeBuyer.lng}#map=12/${activeBuyer.lat}/${activeBuyer.lng}`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 font-medium text-paddy underline"
              >
                <Navigation className="h-3 w-3" /> Open in OpenStreetMap
              </a>
            </div>
          )}
        </Card>

        {/* Ranked Buyers with TrustScore */}
        <div className="space-y-3 lg:col-span-3">
          {matchedBuyers.map((b, idx) => (
            <Card
              key={b.id}
              onClick={() => setSelected(b.id)}
              className={`cursor-pointer transition ${activeBuyer?.id === b.id ? 'ring-2 ring-paddy' : ''}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-lg text-ink dark:text-rice">#{idx + 1} {b.name}</span>
                    {idx === 0 && <span className="rounded-full bg-green-600 px-2 py-0.5 text-[10px] font-bold text-white">BEST NET RETURN</span>}
                    {b.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                        <ShieldCheck className="h-3 w-3" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">{b.type} · <MapPin className="inline h-3 w-3" /> {b.district} ({b.distanceKm} km)</p>
                </div>

                <div className="text-right">
                  <p className="font-display text-xl text-paddy">₹{b.price}/q</p>
                  <p className="text-xs font-semibold text-ink dark:text-rice">Net: ₹{b.net.toLocaleString('en-IN')}</p>
                </div>
              </div>

              {/* Buyer TrustScore */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-mist/50 px-3 py-2 text-xs dark:bg-stone-800">
                <div>
                  {b.trustScore !== null ? (
                    <span className="font-semibold">
                      Buyer TrustScore: <span className={b.trustScore >= 85 ? 'text-green-600' : 'text-amber-600'}>{b.trustScore}/100</span>
                      {' '}· {b.completedTxns} txns · {b.onTimePayPct}% on-time pay · {b.cancellations} cancels
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 font-medium text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" /> New Buyer ({b.completedTxns} txns) — TrustScore pending 5 completed trades
                    </span>
                  )}
                </div>
                <span className="text-muted">
                  {b.pickupAvailable ? '🚚 Free Farm Pickup' : `Freight: -₹${b.transport}`}
                </span>
              </div>

              <div className="mt-3 flex justify-end">
                <Button variant="gold" onClick={(e) => { e.stopPropagation(); notify(`📩 Direct offer request sent to ${b.name} for ${qtyKg}kg ${cropName(crop)}!`) }}>
                  Request Offer
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}

