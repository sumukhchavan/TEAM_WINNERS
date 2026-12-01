import { useState, useMemo } from 'react'
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import { CROPS, locName, CROP_CATEGORIES } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { hoursAgo } from '../../lib/freshness'

export function BuyerRequirements() {
  const { data, setData, user, lang, cropName, notify } = useApp()
  const [f, setF] = useState({ cropId: 'wheat', qty: 100, price: 2480, location: 'Karnal', delivery: new Date().toISOString().slice(0, 10) })
  const post = () => {
    setData((d) => ({
      ...d,
      requirements: [
        { id: `r-${Date.now()}`, buyerId: user.id, buyerName: user.name, ...f, qty: Number(f.qty), price: Number(f.price), source: 'Buyer listing', updatedAt: hoursAgo(0) },
        ...d.requirements,
      ],
    }))
    notify('Requirement visible to farmers')
  }
  const removeReq = (id) => {
    setData((d) => ({
      ...d,
      requirements: (d.requirements || []).filter((r) => r.id !== id),
    }))
    notify('Requirement removed successfully.')
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <PageTitle title="Post a requirement" subtitle="Farmers see crop, quantity, price, location, delivery date." />
        <ReadAloud label="Post requirement" text="Buyer post a procurement requirement. Specify crop, lot quantity in quintals, offered price, location and requested delivery date." />
      </div>
      <Card className="mb-4 grid gap-3 md:grid-cols-2">
        <Field label="Crop">
          <Select value={f.cropId} onChange={(e) => setF({ ...f, cropId: e.target.value })}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Quantity q">
          <Input type="number" value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} />
        </Field>
        <Field label="₹/q">
          <Input type="number" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
        </Field>
        <Field label="Location">
          <Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
        </Field>
        <Field label="Delivery date">
          <Input type="date" value={f.delivery} onChange={(e) => setF({ ...f, delivery: e.target.value })} />
        </Field>
        <div className="flex items-end">
          <Button onClick={post}>Publish</Button>
        </div>
      </Card>
      {(data.requirements || []).map((r) => (
        <Card key={r.id} className="mb-2 flex items-center justify-between">
          <div>
            <p className="font-semibold text-stone-900 dark:text-stone-100">
              {r.buyerName} · {cropName(r.cropId)} · {r.qty}q @ ₹{r.price}
            </p>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {r.location} by {r.delivery}
            </p>
            <SourceBadge source={r.source} updatedAt={r.updatedAt} />
          </div>
          <Button
            variant="ghost"
            onClick={() => removeReq(r.id)}
            className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            Remove
          </Button>
        </Card>
      ))}
    </div>
  )
}

export function BuyerCrops() {
  const { data, setData, user, cropName, online, notify } = useApp()
  const [sort, setSort] = useState('price')
  const rows = [...(data.listings || [])].sort((a, b) => (sort === 'price' ? a.price - b.price : b.qty - a.qty))

  const buyCrop = (l) => {
    const today = new Date().toISOString().slice(0, 10)
    const qty = Number(l.qty) || 10
    const invoiceNo = `INV-ORD-${String(Date.now()).slice(-6)}`
    const receipt = {
      id: `ct-ord-${Date.now()}`,
      invoiceNo,
      type: 'crop_sale',
      farmerId: l.farmerId || user?.id,
      buyer: user?.name || 'Verified Buyer',
      cropId: l.cropId,
      qty,
      price: l.price,
      date: today,
      status: 'Paid',
    }
    setData((d) => ({
      ...d,
      contracts: [receipt, ...(d.contracts || [])],
    }))
    notify(`✅ Purchased ${qty}q ${cropName(l.cropId)}! Receipt ${invoiceNo} auto-synced to Payments & Deals.`)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <PageTitle title="Available crops from farmers" subtitle="Filter/sort · source + freshness · buy & auto-generate receipt." />
        <ReadAloud label="Available crops" text={`Available crops listing from farmers. ${rows.length} harvest lots currently available for procurement.`} />
      </div>
      <Select value={sort} onChange={(e) => setSort(e.target.value)} className="mb-3">
        <option value="price">Sort by price</option>
        <option value="qty">Sort by quantity</option>
      </Select>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((l) => (
          <Card key={l.id} className="space-y-2">
            <p className="font-semibold">
              {cropName(l.cropId)} · {l.farmerName}
            </p>
            <p className="text-sm">
              {l.qty}q @ ₹{l.price} · {l.district}
            </p>
            <SourceBadge source={l.source} updatedAt={l.updatedAt} cached={!online} />
            <div className="flex flex-wrap gap-2 pt-1">
              <Button className="text-xs py-1.5" onClick={() => buyCrop(l)}>
                🛒 Buy &amp; Generate Receipt
              </Button>
              <a href="tel:9876543210">
                <Button variant="ghost" className="text-xs py-1.5">Contact farmer</Button>
              </a>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function BuyerTrends() {
  const { data } = useApp()
  const byCat = CROP_CATEGORIES.map((c) => ({
    name: c.name.en,
    n: data.mandiPrices.filter((p) => CROPS.find((x) => x.id === p.cropId)?.category === c.id).length,
  }))
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <PageTitle title="Market price trends & demand" subtitle="Visualizing arrival volumes and mandi rates." />
        <ReadAloud label="Market trends" text="Market price trends and demand analysis across agricultural districts." />
      </div>
      <Card className="h-64">
        <ResponsiveContainer>
          <BarChart data={data.districtCounts}>
            <XAxis dataKey="district" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="demand" fill="#c47b17" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card className="mt-4 h-56">
        <ResponsiveContainer>
          <LineChart data={data.mandiPrices.find((p) => p.cropId === 'onion')?.history || []}>
            <XAxis dataKey="label" />
            <YAxis />
            <Tooltip />
            <Line dataKey="price" stroke="#c47b17" />
          </LineChart>
        </ResponsiveContainer>
      </Card>
      <p className="mt-2 text-xs text-stone-500">Listings by category: {byCat.map((x) => `${x.name} (${x.n})`).join(' · ')}</p>
    </div>
  )
}

export function BuyerWeather() {
  const { data, online } = useApp()
  const [selectedDistrict, setSelectedDistrict] = useState('bengaluru_urban')

  const w = useMemo(() => {
    if (data.weather?.[selectedDistrict]) return data.weather[selectedDistrict]
    const hash = selectedDistrict.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)
    const rainChance = (hash * 7) % 85
    return {
      temp: 22 + (hash % 11),
      condition: rainChance > 45 ? 'Cloudy with Showers' : 'Clear Sky',
      rain24h: rainChance > 45 ? (hash % 25) + 5 : 0,
      rainChance,
      wind: 8 + (hash % 14),
      transportAdvice: rainChance > 45
        ? 'High rain forecast in procurement belt. Require covered fleet for incoming shipments.'
        : 'Clear transit corridor. Regular dispatch permitted.',
      source: 'IMD Agri Weather (demo)',
      updatedAt: hoursAgo(1),
    }
  }, [selectedDistrict, data])

  const speech = `Buyer Weather for ${selectedDistrict}. Temperature: ${w.temp}°C, condition: ${w.condition}, rain probability: ${w.rainChance}%. Advisory: ${w.transportAdvice}`

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PageTitle title="Buyer Sourcing Weather & Transit Radar" subtitle="Track weather conditions across procurement zones to avoid wet cargo." />
        <ReadAloud label="Buyer Weather" text={speech} />
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 bg-amber-50/30 dark:bg-amber-950/20 border border-amber-300/40">
        <div>
          <p className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300">Procurement Zone</p>
          <p className="font-display text-base font-bold text-stone-900 dark:text-stone-100">
            📍 {selectedDistrict.replace('_', ' ').toUpperCase()}, Karnataka
          </p>
        </div>
        <div className="w-56">
          <Select value={selectedDistrict} onChange={(e) => setSelectedDistrict(e.target.value)}>
            <optgroup label="Karnataka Districts">
              <option value="bengaluru_urban">Bengaluru Urban</option>
              <option value="mysuru">Mysuru</option>
              <option value="belagavi">Belagavi</option>
              <option value="dharwad">Dharwad</option>
              <option value="kalaburagi">Kalaburagi</option>
              <option value="shivamogga">Shivamogga</option>
              <option value="kolar">Kolar</option>
              <option value="hassan">Hassan</option>
            </optgroup>
            <optgroup label="North Procurement">
              <option value="karnal">Karnal (Haryana)</option>
              <option value="hisar">Hisar (Haryana)</option>
              <option value="ludhiana">Ludhiana (Punjab)</option>
              <option value="nashik">Nashik (Maharashtra)</option>
            </optgroup>
          </Select>
        </div>
      </Card>

      <div className="grid gap-3 md:grid-cols-4">
        <Card>
          <p className="text-[10px] uppercase text-stone-500">Temperature</p>
          <p className="font-display text-3xl font-bold">{w.temp}°C</p>
        </Card>
        <Card>
          <p className="text-[10px] uppercase text-stone-500">Rain Probability</p>
          <p className="font-display text-3xl font-bold text-blue-600">{w.rainChance}%</p>
          <p className="text-xs text-stone-500">{w.rain24h} mm</p>
        </Card>
        <Card>
          <p className="text-[10px] uppercase text-stone-500">Conditions</p>
          <p className="font-display text-lg font-bold">{w.condition}</p>
        </Card>
        <Card>
          <p className="text-[10px] uppercase text-stone-500">Wind</p>
          <p className="font-display text-lg font-bold">{w.wind} km/h</p>
        </Card>
      </div>

      <Card className="mt-3">
        <p className="font-semibold text-stone-900 dark:text-stone-100">Transit & Procurement Advice</p>
        <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">{w.transportAdvice}</p>
        <div className="mt-3">
          <SourceBadge source={w.source} updatedAt={w.updatedAt} cached={!online} />
        </div>
      </Card>
    </div>
  )
}

export function BuyerPools() {
  const { data, cropName } = useApp()
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <PageTitle title="Pooled farmer groups" subtitle="Bulk-order ready lots." />
        <ReadAloud label="Farmer Pools" text="Pooled farmer lots available for direct bulk procurement." />
      </div>
      {(data.pools || []).map((p) => (
        <Card key={p.id} className="mb-2">
          <p className="font-semibold">
            {cropName(p.cropId)} · {p.joined}/{p.target} q · {p.district}
          </p>
          <Button className="mt-2 text-xs py-1.5">Request bulk order</Button>
        </Card>
      ))}
    </div>
  )
}

export function BuyerDeals() {
  const { data, cropName } = useApp()
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <PageTitle title="Deal history & contracts" subtitle="Ledger of completed and active procurement contracts." />
        <ReadAloud label="Buyer Deals" text="Procurement deal history and active delivery contracts." />
      </div>
      {(data.contracts || []).map((c) => (
        <Card key={c.id} className="mb-2">
          {c.buyer} · {cropName(c.cropId)} · {c.qty}q · ₹{c.price} · {c.status} · {c.date}
        </Card>
      ))}
    </div>
  )
}
