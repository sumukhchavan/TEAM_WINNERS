import { useState, useMemo, useEffect } from 'react'
import { Phone, Warehouse, Snowflake, AlertTriangle, Bell } from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, PageTitle, Select, Badge } from '../../components/ui'
import { useApp } from '../../context/AppContext'
import { fetchLiveWeather } from '../../api/liveData'

export default function Storage() {
  const { data, user, online, notify } = useApp()
  const [filterType, setFilterType] = useState('all')
  const [weather, setWeather] = useState(null)

  useEffect(() => {
    const dist = user?.district || 'bengaluru_urban'
    if (online) {
      fetchLiveWeather(dist).then(w => { if (w) setWeather(w) }).catch(() => {})
    }
  }, [user, online])

  const spoilageRisk = useMemo(() => {
    const w = weather || data.weather?.[user?.district] || { temp: 28, humidity: 68, rainChance: 25 }
    if (w.humidity >= 72 || w.temp >= 30 || w.rainChance >= 45) {
      return {
        level: 'High Spoilage Risk',
        tone: 'danger',
        reason: `Current weather (${w.temp}°C, ${w.humidity}% humidity, ${w.rainChance}% rain chance) increases fungal & moisture spoilage. Prefer Cold Storage or Hermetic Bags.`,
      }
    }
    return {
      level: 'Moderate / Safe Storage',
      tone: 'success',
      reason: `Current weather (${w.temp}°C, ${w.humidity}% humidity) is suitable for dry WDRA godowns and ventilated pack houses.`,
    }
  }, [weather, data, user])

  const list = useMemo(() => {
    return (data.storages || []).filter((s) => {
      if (filterType !== 'all' && s.type !== filterType) return false
      return true
    })
  }, [data, filterType])

  const speechPage = `Cold Storage and Warehouse Locator. Showing ${list.length} certified storage facilities with WDRA registration and tariff rates.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Warehouses, Cold Storages & Pack Houses"
          subtitle="Avoid distress selling during arrival gluts: Secure nearby WDRA-registered godowns and cold rooms with verified rental rates."
        />
        <ReadAloud label="Storage Facilities" text={speechPage} />
      </div>

      {/* Live Weather-Linked Storage & Spoilage Risk Pre-Alert */}
      <Card className="flex flex-wrap items-center justify-between gap-3 border-2"
        style={{
          borderColor: spoilageRisk.tone === 'danger' ? 'var(--danger)' : 'var(--success)',
          background: spoilageRisk.tone === 'danger' ? 'var(--danger-soft)' : 'var(--success-soft)',
        }}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge tone={spoilageRisk.tone}>
              <AlertTriangle className="h-3.5 w-3.5" /> {spoilageRisk.level}
            </Badge>
          </div>
          <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
            {spoilageRisk.reason}
          </p>
        </div>
        <Button
          variant="secondary"
          className="text-xs py-2"
          onClick={() => {
            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification(`KisanSetu: ${spoilageRisk.level}`, { body: spoilageRisk.reason })
            }
            notify(`🔔 ${spoilageRisk.level}: ${spoilageRisk.reason}`)
          }}
        >
          <Bell className="h-3.5 w-3.5" /> Trigger Storage Alert
        </Button>
      </Card>

      {/* Filter by facility */}
      <Card className="flex items-center gap-3">
        <label className="text-xs font-semibold text-stone-500">Filter Facility Type:</label>
        <div className="w-56">
          <Select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="all">All Storage Facilities</option>
            <option value="Cold storage">Cold Storage (Fruits & Perishables)</option>
            <option value="Warehouse">Warehouse / Godown (Grains & Pulses)</option>
            <option value="Pack house">Pack House (Sorting & Grading)</option>
          </Select>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((s) => {
          const isCold = s.type.toLowerCase().includes('cold')
          const cardSpeech = `${s.name}. Type: ${s.type}. District: ${s.district}. Capacity: ${s.capacity}. Tariff: ${s.rate}. Contact: ${s.contact}.`

          return (
            <Card key={s.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className={`rounded-xl p-2.5 ${isCold ? 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950 dark:text-cyan-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'}`}>
                      {isCold ? <Snowflake className="h-5 w-5" /> : <Warehouse className="h-5 w-5" />}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                        {s.type}
                      </span>
                      <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-base">
                        {s.name}
                      </h3>
                    </div>
                  </div>
                  <ReadAloud label={s.name} text={cardSpeech} />
                </div>

                <div className="mt-3 rounded-xl bg-stone-50 p-2.5 dark:bg-stone-800 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-stone-500">Location:</span>
                    <strong className="capitalize">{s.district} District</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-stone-500">Licensed Capacity:</span>
                    <strong>{s.capacity}</strong>
                  </div>
                  <div className="flex justify-between font-bold text-leaf text-sm pt-0.5">
                    <span>Rental Tariff:</span>
                    <span>{s.rate}</span>
                  </div>
                </div>

                <div className="mt-3">
                  <SourceBadge source={s.source} updatedAt={s.updatedAt} cached={!online} />
                </div>
              </div>

              <div className="border-t pt-3 dark:border-stone-700">
                <a href={`tel:${s.contact}`}>
                  <Button variant="primary" className="w-full text-xs bg-leaf hover:bg-leaf-deep">
                    <Phone className="h-3.5 w-3.5" /> Call Warehouse ({s.contact})
                  </Button>
                </a>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
