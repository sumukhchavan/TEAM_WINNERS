import { useState, useMemo } from 'react'
import { Phone, Warehouse, Snowflake, Box, MapPin } from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, PageTitle, Select } from '../../components/ui'
import { useApp } from '../../context/AppContext'

export default function Storage() {
  const { data, online } = useApp()
  const [filterType, setFilterType] = useState('all')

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
