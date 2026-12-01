import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapPin,
  Navigation,
  Compass,
  ArrowRight,
  TrendingUp,
  CloudSun,
  Truck,
  Users,
  Award,
  Search,
  CheckCircle2,
  AlertCircle,
  Wheat,
  Sparkles,
  Droplets,
  Layers,
  Sprout,
} from 'lucide-react'
import { Card, Button, Select, PageTitle } from '../components/ui'
import SourceBadge from '../components/SourceBadge'
import ReadAloud from '../components/ReadAloud'
import KarnatakaMap from '../components/KarnatakaMap'
import InteractiveMandiMap from '../components/InteractiveMandiMap'
import { KARNATAKA_DISTRICTS, locName, MANDIS } from '../data/catalog'
import { KARNATAKA_AGRO_ZONES, DISTRICT_AGRI_DATA } from '../data/karnatakaDistrictsData'
import { useApp } from '../context/AppContext'
import { hoursAgo } from '../lib/freshness'

// Haversine formula for offline geolocation distance
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371
  const dLat = (lat2 - lat1) * (Math.PI / 180)
  const dLon = (lon2 - lon1) * (Math.PI / 180)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c)
}

export default function KarnatakaExplorer() {
  const { lang, online, setUser } = useApp()
  const nav = useNavigate()

  // Load persisted district or default to Bengaluru Urban
  const [selectedId, setSelectedId] = useState(() => {
    return localStorage.getItem('ks_selected_ka_district') || 'dharwad'
  })
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState(null)
  const [detectedDist, setDetectedDist] = useState(null)
  const [activeTab, setActiveTab] = useState('all') // all | cash | cereals | pulses | horticulture

  useEffect(() => {
    localStorage.setItem('ks_selected_ka_district', selectedId)
  }, [selectedId])

  // Geolocation detector with Haversine nearest search
  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation not supported in this browser.')
      return
    }

    setLocating(true)
    setLocError(null)

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const { latitude, longitude } = pos.coords

        let nearest = KARNATAKA_DISTRICTS[0]
        let minDist = Infinity

        for (const dist of KARNATAKA_DISTRICTS) {
          const d = haversine(latitude, longitude, dist.lat, dist.lng)
          if (d < minDist) {
            minDist = d
            nearest = dist
          }
        }

        setSelectedId(nearest.id)
        setDetectedDist({ name: locName(nearest.name, lang), km: minDist })
      },
      (err) => {
        setLocating(false)
        setLocError('Could not acquire GPS position. Please select manually from the 31 districts.')
      },
      { timeout: 8000 }
    )
  }

  // Active district details from master catalog & comprehensive agri dataset
  const activeDistrict = KARNATAKA_DISTRICTS.find((d) => d.id === selectedId) || KARNATAKA_DISTRICTS[12]
  const agriInfo = DISTRICT_AGRI_DATA[selectedId] || {
    zone: 'central_transition',
    soil: 'Medium Black & Red Loam',
    rainfall: '750 mm',
    irrigation: 'River Basin & Wells',
    classifications: {
      cash: ['Sugarcane', 'Cotton'],
      cereals: ['Jowar', 'Maize', 'Paddy'],
      pulses: ['Chana', 'Toor'],
      horticulture: ['Tomato', 'Chilli', 'Onion'],
    },
    topCrop: 'Agriculture',
    apmc: `${locName(activeDistrict.name, lang)} APMC`,
    modalPrice: '₹2,250/q',
    buyersCount: 25,
    transportersCount: 16,
  }

  const zoneConfig = KARNATAKA_AGRO_ZONES[agriInfo.zone] || KARNATAKA_AGRO_ZONES.central_transition

  const handleRegisterDistrict = () => {
    setUser((u) => ({
      ...u,
      state: 'KA',
      district: activeDistrict.id,
      village: `${locName(activeDistrict.name, lang)} Taluk`,
    }))
    nav('/farmer/register')
  }

  const speechText = `Karnataka 31-District Agriculture Grid for ${locName(activeDistrict.name, lang)}. Agro-Climatic Zone: ${zoneConfig.name}. Soil: ${agriInfo.soil}. Annual Rainfall: ${agriInfo.rainfall}. Dominant cash crops include ${agriInfo.classifications.cash.join(', ')}. Principal APMC market is ${agriInfo.apmc} with modal price ${agriInfo.modalPrice}.`

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">
            <Compass className="h-3.5 w-3.5 text-emerald-600" /> Karnataka 31-District Agricultural Map & Classification
          </span>
          <h2 className="mt-2 font-display text-2xl font-black text-leaf-deep dark:text-emerald-100">
            Karnataka District Explorer & Crop Grid
          </h2>
          <p className="text-xs text-stone-600 dark:text-stone-300">
            Interactive map with animated zoom, district-wise crop classification, agro-climatic zones, and mandi rates.
          </p>
        </div>
        <ReadAloud label="Karnataka Explorer" text={speechText} />
      </div>

      {/* Geolocation Card & Manual District Dropdown */}
      <Card className="flex flex-wrap items-center justify-between gap-4 border-2 border-emerald-500/30 bg-white dark:bg-stone-900 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={handleDetectLocation}
            disabled={locating}
            className="bg-leaf hover:bg-leaf-deep text-xs font-bold flex items-center gap-2 shadow"
          >
            <Navigation className={`h-4 w-4 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Detecting via GPS...' : 'GPS Auto-Detect Nearest District'}
          </Button>

          {detectedDist && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" /> Nearest: <strong>{detectedDist.name}</strong> ({detectedDist.km} km away)
            </span>
          )}

          {locError && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-600">
              <AlertCircle className="h-4 w-4" /> {locError}
            </span>
          )}
        </div>

        {/* Dropdown Selector */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-stone-500 whitespace-nowrap">Selected District:</span>
          <div className="w-64">
            <Select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {KARNATAKA_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {locName(d.name, lang)} ({d.lat.toFixed(1)}°N, {d.lng.toFixed(1)}°E)
                </option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {/* Real Interactive OpenStreetMap + Location-Based Live Mandi Prices */}
      <InteractiveMandiMap
        initialLat={activeDistrict.lat}
        initialLng={activeDistrict.lng}
        onDistrictDetected={setSelectedId}
      />

      {/* Interactive Karnataka District Vector Explorer */}
      <KarnatakaMap
        selectedId={selectedId}
        onSelectDistrict={setSelectedId}
        lang={lang}
      />

      {/* Detailed District-Based Crop Classification Section */}
      <div className="space-y-4">
        {/* Section Title */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2 dark:border-stone-800">
          <div>
            <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Sprout className="h-5 w-5 text-emerald-600" />
              Agronomic & Crop Classification: {locName(activeDistrict.name, lang)}
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Categorized crop profile, soil characteristics, and APMC benchmark rates for this district.
            </p>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
            Zone: {zoneConfig.name}
          </span>
        </div>

        {/* 4 Classification Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Cash & Commercial Crops */}
          <Card className="border-t-4 border-t-amber-500 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider">
                  💰 High-Value Cash Crops
                </span>
                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                  {agriInfo.classifications.cash.length} Crops
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {agriInfo.classifications.cash.map((c) => (
                  <span
                    key={c}
                    className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[10px] text-stone-500 dark:text-stone-400">
              Industrial procurement & mill contract demand.
            </p>
          </Card>

          {/* 2. Cereals & Food Grains */}
          <Card className="border-t-4 border-t-emerald-600 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider">
                  🌾 Cereals & Millets
                </span>
                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                  {agriInfo.classifications.cereals.length} Crops
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {agriInfo.classifications.cereals.map((c) => (
                  <span
                    key={c}
                    className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-950 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[10px] text-stone-500 dark:text-stone-400">
              Staple foodgrains eligible for MSP & FCI procurement.
            </p>
          </Card>

          {/* 3. Pulses & Legumes */}
          <Card className="border-t-4 border-t-teal-600 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-teal-700 dark:text-teal-300 uppercase tracking-wider">
                  🌱 Pulses & Dal
                </span>
                <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-200">
                  {agriInfo.classifications.pulses.length} Crops
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {agriInfo.classifications.pulses.map((c) => (
                  <span
                    key={c}
                    className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-950 border border-teal-200 dark:bg-teal-950/40 dark:text-teal-200 dark:border-teal-800"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[10px] text-stone-500 dark:text-stone-400">
              Protein-rich legumes, nitrogen-fixing crops & dal mills.
            </p>
          </Card>

          {/* 4. Horticulture & Fruits */}
          <Card className="border-t-4 border-t-rose-500 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300 uppercase tracking-wider">
                  🍎 Horticulture & Spices
                </span>
                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                  {agriInfo.classifications.horticulture.length} Crops
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {agriInfo.classifications.horticulture.map((c) => (
                  <span
                    key={c}
                    className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-950 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-200 dark:border-rose-800"
                  >
                    {c}
                  </span>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[10px] text-stone-500 dark:text-stone-400">
              Perishables, GI-tagged varieties & cold-chain demand.
            </p>
          </Card>
        </div>

        {/* Agro-Climatic Environment & Soil Strip */}
        <Card className="bg-stone-50/70 dark:bg-stone-900/60 p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div className="flex items-start gap-2.5">
              <div className="rounded-lg bg-amber-500/10 p-2 text-amber-600 dark:text-amber-400">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <span className="text-stone-400 text-[10px] block font-medium">SOIL TYPE</span>
                <strong className="text-stone-800 dark:text-stone-200 text-xs">{agriInfo.soil}</strong>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="rounded-lg bg-blue-500/10 p-2 text-blue-600 dark:text-blue-400">
                <Droplets className="h-4 w-4" />
              </div>
              <div>
                <span className="text-stone-400 text-[10px] block font-medium">ANNUAL RAINFALL</span>
                <strong className="text-stone-800 dark:text-stone-200 text-xs">{agriInfo.rainfall}</strong>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <span className="text-stone-400 text-[10px] block font-medium">IRRIGATION SOURCE</span>
                <strong className="text-stone-800 dark:text-stone-200 text-xs">{agriInfo.irrigation}</strong>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="rounded-lg bg-purple-500/10 p-2 text-purple-600 dark:text-purple-400">
                <Users className="h-4 w-4" />
              </div>
              <div>
                <span className="text-stone-400 text-[10px] block font-medium">ECOSYSTEM UNITS</span>
                <strong className="text-stone-800 dark:text-stone-200 text-xs">
                  {agriInfo.buyersCount} Buyers · {agriInfo.transportersCount} Fleets
                </strong>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Action Footer: Quick Register in Selected District */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-800 to-green-900 p-4 text-white shadow-lg">
        <div>
          <h4 className="font-bold text-sm">
            Set {locName(activeDistrict.name, lang)} as Your Primary Production Hub
          </h4>
          <p className="text-xs text-emerald-200">
            Auto-prefills registration state, district, and APMC price target alerts.
          </p>
        </div>
        <Button
          onClick={handleRegisterDistrict}
          className="bg-amber-400 hover:bg-amber-300 text-stone-950 font-bold text-xs py-2 px-4 shadow"
        >
          Register in {locName(activeDistrict.name, lang)} <ArrowRight className="h-3.5 w-3.5 ml-1" />
        </Button>
      </div>
    </div>
  )
}
