import { useState, useMemo } from 'react'
import {
  MapPin,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Sparkles,
  Layers,
  Search,
  CheckCircle2,
  TrendingUp,
  Info,
} from 'lucide-react'
import { KARNATAKA_DISTRICTS, locName } from '../data/catalog'
import { KARNATAKA_AGRO_ZONES, DISTRICT_AGRI_DATA } from '../data/karnatakaDistrictsData'

// SVG Projection parameters (600w x 750h)
const MIN_LNG = 73.8
const MAX_LNG = 78.6
const MIN_LAT = 11.5
const MAX_LAT = 18.6

function projectPoint(lat, lng) {
  const x = Math.round(((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 500 + 50)
  const y = Math.round(((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * 650 + 50)
  return { x, y }
}

export default function KarnatakaMap({ selectedId, onSelectDistrict, lang = 'en' }) {
  const [hoveredId, setHoveredId] = useState(null)
  const [isZoomed, setIsZoomed] = useState(false)
  const [filterZone, setFilterZone] = useState('all') // all | north_dry | coastal_malnad | central_transition | south_dry
  const [cropCategoryFilter, setCropCategoryFilter] = useState('all') // all | cash | cereals | pulses | horticulture
  const [searchQuery, setSearchQuery] = useState('')

  // Pre-calculate positions
  const districtNodes = useMemo(() => {
    return KARNATAKA_DISTRICTS.map((d) => {
      const { x, y } = projectPoint(d.lat, d.lng)
      const agri = DISTRICT_AGRI_DATA[d.id] || {}
      return {
        ...d,
        x,
        y,
        zone: agri.zone || 'central_transition',
        topCrop: agri.topCrop || 'Agriculture',
        apmc: agri.apmc || `${d.name.en} APMC`,
        modalPrice: agri.modalPrice || '₹2,200/q',
        classifications: agri.classifications || {
          cash: ['Sugarcane'],
          cereals: ['Paddy'],
          pulses: ['Chana'],
          horticulture: ['Tomato'],
        },
      }
    })
  }, [])

  // Find currently selected district point for zoom origin
  const activeDistrictNode = useMemo(() => {
    return districtNodes.find((d) => d.id === selectedId) || districtNodes[4] // default Bengaluru Urban
  }, [districtNodes, selectedId])

  // Filtered districts
  const visibleDistricts = useMemo(() => {
    return districtNodes.filter((d) => {
      const matchesZone = filterZone === 'all' || d.zone === filterZone
      const matchesSearch =
        !searchQuery ||
        d.name.en.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.name.kn && d.name.kn.includes(searchQuery)) ||
        d.topCrop.toLowerCase().includes(searchQuery.toLowerCase())
      return matchesZone && matchesSearch
    })
  }, [districtNodes, filterZone, searchQuery])

  // Calculate dynamic transform for smooth zoom-in centered on selected district
  const zoomTransform = useMemo(() => {
    if (!isZoomed || !activeDistrictNode) {
      return {
        transform: 'scale(1) translate(0px, 0px)',
        transformOrigin: '50% 50%',
      }
    }
    // Zoom factor 2.2x centered around district's SVG coordinate
    const originX = (activeDistrictNode.x / 600) * 100
    const originY = (activeDistrictNode.y / 750) * 100

    return {
      transform: 'scale(2.2)',
      transformOrigin: `${originX}% ${originY}%`,
    }
  }, [isZoomed, activeDistrictNode])

  const handleSelect = (distId) => {
    onSelectDistrict(distId)
    setIsZoomed(true)
  }

  const handleResetZoom = () => {
    setIsZoomed(false)
  }

  return (
    <div className="relative rounded-3xl border border-stone-200/90 bg-white dark:border-stone-800 dark:bg-stone-900 shadow-md overflow-hidden">
      {/* Map Header & Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-200/80 bg-stone-50/80 p-3.5 dark:border-stone-800 dark:bg-stone-950/60">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
              <MapPin className="h-3.5 w-3.5" />
            </span>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              Interactive Karnataka 31-District Agronomic Map
            </h3>
            {isZoomed && (
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 animate-fade-in">
                Zoomed: {locName(activeDistrictNode.name, lang)}
              </span>
            )}
          </div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Click any district node to zoom in and inspect soil, agro-zone, and crop classifications.
          </p>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          {isZoomed ? (
            <button
              onClick={handleResetZoom}
              className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 transition"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-500" />
              Reset View (Full Map)
            </button>
          ) : (
            <button
              onClick={() => setIsZoomed(true)}
              className="flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-sm hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700 transition"
            >
              <ZoomIn className="h-3.5 w-3.5 text-emerald-600" />
              Zoom In District
            </button>
          )}
        </div>
      </div>

      {/* Regional Zone Filters Bar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-stone-200/60 bg-white px-3.5 py-2 text-xs dark:border-stone-800 dark:bg-stone-900">
        <span className="text-[11px] font-semibold text-stone-500 mr-1">Agro-Climatic Zone:</span>
        <button
          onClick={() => setFilterZone('all')}
          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
            filterZone === 'all'
              ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
              : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300'
          }`}
        >
          All 31 Districts
        </button>
        {Object.entries(KARNATAKA_AGRO_ZONES).map(([k, z]) => (
          <button
            key={k}
            onClick={() => setFilterZone(k)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              filterZone === k
                ? 'bg-emerald-600 text-white shadow'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300'
            }`}
          >
            {z.name}
          </button>
        ))}
      </div>

      {/* Main Map Canvas Area */}
      <div className="relative h-[480px] sm:h-[540px] w-full overflow-hidden bg-gradient-to-b from-stone-50 via-emerald-50/20 to-stone-100/50 dark:from-stone-950 dark:via-stone-900/40 dark:to-stone-950">
        {/* Decorative Grid Lines */}
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle, currentColor 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* SVG Map Graphic with Smooth Animated Zoom */}
        <svg
          viewBox="0 0 600 750"
          className="h-full w-full select-none"
          style={{
            ...zoomTransform,
            transition: 'transform 750ms cubic-bezier(0.2, 0.8, 0.2, 1)',
          }}
        >
          <defs>
            {/* Glowing Drop Shadows */}
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <radialGradient id="karnatakaBg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Stylized Karnataka State Perimeter Boundary */}
          <path
            d="M 438,113 L 490,165 L 470,225 L 485,310 L 450,380 L 480,480 L 510,550 L 470,610 L 390,665 L 340,650 L 290,620 L 230,580 L 150,500 L 90,440 L 70,360 L 95,290 L 123,302 L 180,240 L 250,220 L 340,160 Z"
            fill="url(#karnatakaBg)"
            stroke="#10b981"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            className="opacity-40"
          />

          {/* District Interactive Nodes and Inter-APMC Connectors */}
          {visibleDistricts.map((d) => {
            const isSelected = d.id === selectedId
            const isHovered = d.id === hoveredId
            const zoneInfo = KARNATAKA_AGRO_ZONES[d.zone] || KARNATAKA_AGRO_ZONES.central_transition

            return (
              <g
                key={d.id}
                transform={`translate(${d.x}, ${d.y})`}
                onClick={() => handleSelect(d.id)}
                onMouseEnter={() => setHoveredId(d.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer transition-all duration-300"
              >
                {/* Radar Ripple Animation on Selected District */}
                {isSelected && (
                  <>
                    <circle
                      r="26"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="2"
                      className="animate-ping opacity-60"
                    />
                    <circle
                      r="18"
                      fill="#10b981"
                      fillOpacity="0.2"
                      stroke="#10b981"
                      strokeWidth="1.5"
                    />
                  </>
                )}

                {/* District Pin Circle */}
                <circle
                  r={isSelected ? 11 : isHovered ? 9 : 6.5}
                  fill={isSelected ? '#10b981' : isHovered ? '#f59e0b' : zoneInfo.color}
                  stroke="#ffffff"
                  strokeWidth={isSelected ? 3 : 1.5}
                  className="transition-all duration-200 shadow-lg"
                  filter={isSelected ? 'url(#glow)' : undefined}
                />

                {/* District Center Dot */}
                <circle r={isSelected ? 3.5 : 2} fill="#ffffff" />

                {/* District Label Text */}
                <text
                  y={isSelected ? -16 : 14}
                  textAnchor="middle"
                  className={`text-[9.5px] font-sans font-bold transition-all duration-200 pointer-events-none ${
                    isSelected
                      ? 'fill-emerald-700 dark:fill-emerald-300 text-[11px] font-black'
                      : isHovered
                      ? 'fill-amber-600 dark:fill-amber-300 text-[10px]'
                      : 'fill-stone-700 dark:fill-stone-300 opacity-90'
                  }`}
                  style={{ textShadow: '0 1px 3px rgba(0,0,0,0.4)' }}
                >
                  {locName(d.name, lang)}
                </text>

                {/* Lead Crop Badge (when zoomed or hovered) */}
                {(isSelected || isHovered) && (
                  <text
                    y={isSelected ? 22 : 24}
                    textAnchor="middle"
                    className="text-[8px] font-medium fill-stone-500 dark:fill-stone-400 pointer-events-none bg-black"
                  >
                    🌱 {d.topCrop.split('&')[0]}
                  </text>
                )}
              </g>
            )
          })}
        </svg>

        {/* Floating Quick Info Card on Hover/Active */}
        <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-xs rounded-2xl border border-stone-200 bg-white/95 p-3 shadow-xl backdrop-blur-md dark:border-stone-700 dark:bg-stone-900/95 animate-fade-in">
          <div className="flex items-center justify-between border-b border-stone-200 pb-1.5 dark:border-stone-800">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100">
                {locName(activeDistrictNode.name, lang)}
              </h4>
            </div>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              {KARNATAKA_AGRO_ZONES[activeDistrictNode.zone]?.name || 'Agro Zone'}
            </span>
          </div>

          <div className="mt-2 space-y-1 text-[11px] text-stone-600 dark:text-stone-300">
            <p>
              <strong>Primary Hub:</strong> {activeDistrictNode.apmc}
            </p>
            <p>
              <strong>Benchmark Price:</strong>{' '}
              <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">
                {activeDistrictNode.modalPrice}
              </span>
            </p>
            <p className="truncate">
              <strong>Dominant Crops:</strong> {activeDistrictNode.topCrop}
            </p>
          </div>
        </div>

        {/* Compass Rose Badge */}
        <div className="absolute top-3 right-3 flex flex-col items-center rounded-xl border border-stone-200 bg-white/80 p-2 shadow-sm backdrop-blur-sm dark:border-stone-800 dark:bg-stone-900/80 text-[10px] font-bold text-stone-500">
          <span className="text-emerald-600 font-black">N</span>
          <span className="text-[9px] font-mono">↑</span>
          <span className="text-[8px] opacity-60">KA</span>
        </div>
      </div>
    </div>
  )
}

