import { useMemo, useState } from 'react'
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import SourceBadge from '../../components/SourceBadge'
import { Button, Card, Field, Input, Kpi, PageTitle, Select } from '../../components/ui'
import { CROPS, LANGS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { freshnessLevel, hoursAgo } from '../../lib/freshness'
import { clip160 } from '../../lib/smsEngine'

export function AdminHome() {
  const { data } = useApp()
  return (
    <div>
      <PageTitle title="Admin overview" subtitle="Farmers, buyers, transporters, listings, SMS, district heatmap." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Kpi label="Farmers" value={data.stats.farmers} />
        <Kpi label="Buyers" value={data.buyers.length} />
        <Kpi label="Transporters" value={data.transporters.length} />
        <Kpi label="Listings" value={data.listings.length} />
        <Kpi label="SMS sent" value={(data.smsLog || []).length + data.stats.smsSent} />
      </div>
      <Card className="mt-4 h-72">
        <h2 className="mb-2 font-semibold">District heatmap (counts)</h2>
        <ResponsiveContainer>
          <BarChart data={data.districtCounts}>
            <XAxis dataKey="district" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="farmers" fill="#3730a3" radius={[8, 8, 0, 0]} />
            <Bar dataKey="demand" fill="#c47b17" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  )
}

export function AdminVerify() {
  const { data, setData, notify } = useApp()
  const setStatus = (key, id, status) => {
    setData((d) => ({
      ...d,
      [key]: d[key].map((row) => (row.id === id ? { ...row, status, verified: status === 'approved' } : row)),
    }))
    notify(`${status} ${id}`)
  }
  const contrib = (id, status) => {
    setData((d) => ({ ...d, contributions: d.contributions.map((c) => (c.id === id ? { ...c, status } : c)) }))
  }
  return (
    <div>
      <PageTitle title="Verify users" subtitle="Approve/reject transporters, buyers, and farmer-contributed transporter data." />
      <h2 className="mb-2 font-semibold">Transporters</h2>
      {(data.transporters || []).map((t) => (
        <Card key={t.id} className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-semibold">
              {t.name} · {t.vehicleNo} · {t.status}
            </p>
            <SourceBadge source={t.source} updatedAt={t.updatedAt} compact />
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setStatus('transporters', t.id, 'approved')}>Approve</Button>
            <Button variant="danger" onClick={() => setStatus('transporters', t.id, 'rejected')}>
              Reject
            </Button>
          </div>
        </Card>
      ))}
      <h2 className="mb-2 mt-6 font-semibold">Buyers</h2>
      {(data.buyers || []).map((b) => (
        <Card key={b.id} className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p>
            {b.name} · {b.mobile} · {b.status}
          </p>
          <div className="flex gap-2">
            <Button onClick={() => setStatus('buyers', b.id, 'approved')}>Approve</Button>
            <Button variant="danger" onClick={() => setStatus('buyers', b.id, 'rejected')}>
              Reject
            </Button>
          </div>
        </Card>
      ))}
      <h2 className="mb-2 mt-6 font-semibold">Farmer contributions</h2>
      {(data.contributions || []).map((c) => (
        <Card key={c.id} className="mb-2 flex flex-wrap justify-between gap-2">
          <p className="text-sm">
            {c.farmerName}: {c.note} ({c.status})
          </p>
          <div className="flex gap-2">
            <Button onClick={() => contrib(c.id, 'approved')}>Verify</Button>
            <Button variant="danger" onClick={() => contrib(c.id, 'rejected')}>
              Reject
            </Button>
          </div>
        </Card>
      ))}
    </div>
  )
}

export function AdminMandi() {
  const { data, setData, cropName, notify, lang } = useApp()
  const [row, setRow] = useState({ cropId: 'wheat', mandiId: 'karnal', price: 2450, source: 'Agmarknet' })
  const [mspCrop, setMspCrop] = useState('wheat')
  const [mspVal, setMspVal] = useState(2275)

  const addPrice = () => {
    setData((d) => ({
      ...d,
      mandiPrices: [
        {
          id: `px-${Date.now()}`,
          cropId: row.cropId,
          mandiId: row.mandiId,
          price: Number(row.price),
          prev: Number(row.price),
          source: row.source,
          updatedAt: Date.now(),
          demand: 'medium',
          history: [{ day: 6, label: 'Today', price: Number(row.price) }],
          demo: true,
        },
        ...d.mandiPrices,
      ],
    }))
    notify('Price row saved with timestamp')
  }

  const onCsv = (file) => {
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result)
      const lines = text.trim().split(/\r?\n/).slice(1)
      const extra = lines
        .map((line, i) => {
          const [cropId, mandiId, price, source] = line.split(',').map((s) => s.trim())
          if (!cropId || !price) return null
          return {
            id: `csv-${Date.now()}-${i}`,
            cropId,
            mandiId: mandiId || 'karnal',
            price: Number(price),
            prev: Number(price),
            source: source || 'CSV upload',
            updatedAt: Date.now(),
            demand: 'medium',
            history: [{ day: 6, label: 'Today', price: Number(price) }],
            demo: true,
          }
        })
        .filter(Boolean)
      setData((d) => ({ ...d, mandiPrices: [...extra, ...d.mandiPrices] }))
      notify(`Imported ${extra.length} CSV rows`)
    }
    reader.readAsText(file)
  }

  const saveMsp = () => {
    setData((d) => ({
      ...d,
      msp: d.msp.map((m) => (m.cropId === mspCrop ? { ...m, msp: Number(mspVal), updatedAt: Date.now() } : m)),
    }))
  }

  return (
    <div>
      <PageTitle title="Mandi data & MSP" subtitle="Manual entry + CSV. Every row stores source + timestamp." />
      <Card className="grid gap-3 md:grid-cols-4">
        <Field label="Crop">
          <Select value={row.cropId} onChange={(e) => setRow({ ...row, cropId: e.target.value })}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Mandi">
          <Select value={row.mandiId} onChange={(e) => setRow({ ...row, mandiId: e.target.value })}>
            {data.mandis.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="₹/q">
          <Input type="number" value={row.price} onChange={(e) => setRow({ ...row, price: e.target.value })} />
        </Field>
        <Field label="Source">
          <Input value={row.source} onChange={(e) => setRow({ ...row, source: e.target.value })} />
        </Field>
        <Button onClick={addPrice}>Add row</Button>
        <Field label="CSV (cropId,mandiId,price,source)">
          <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && onCsv(e.target.files[0])} />
        </Field>
      </Card>
      <Card className="mt-4 grid gap-3 md:grid-cols-3">
        <Field label="MSP crop">
          <Select value={mspCrop} onChange={(e) => setMspCrop(e.target.value)}>
            {data.msp.map((m) => (
              <option key={m.cropId} value={m.cropId}>
                {cropName(m.cropId)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="MSP ₹">
          <Input type="number" value={mspVal} onChange={(e) => setMspVal(e.target.value)} />
        </Field>
        <div className="flex items-end">
          <Button onClick={saveMsp}>Update MSP</Button>
        </div>
      </Card>
      <p className="mt-3 text-xs">Latest {cropName(row.cropId)} at {row.source} · now</p>
    </div>
  )
}

export function AdminTemplates() {
  const { data, setData, lang } = useApp()
  const [preview, setPreview] = useState('')
  return (
    <div>
      <PageTitle title="Crops, languages & SMS templates" subtitle="160-character check on preview." />
      <Card>
        <p className="text-sm">Languages: {LANGS.map((l) => l.native).join(' · ')}</p>
        <p className="mt-1 text-sm">Crops: {CROPS.length} across 5 categories</p>
      </Card>
      {(data.smsTemplates || []).map((tpl) => (
        <Card key={tpl.id} className="mt-3">
          <p className="font-semibold">{tpl.name}</p>
          <textarea
            className="mt-2 w-full rounded-xl border p-2 text-sm dark:bg-stone-950"
            rows={3}
            value={tpl.body}
            onChange={(e) =>
              setData((d) => ({
                ...d,
                smsTemplates: d.smsTemplates.map((x) => (x.id === tpl.id ? { ...x, body: e.target.value } : x)),
              }))
            }
          />
          <Button
            className="mt-2"
            variant="ghost"
            onClick={() =>
              setPreview(
                clip160(
                  tpl.body
                    .replace('{crop}', 'Wheat')
                    .replace('{mandi}', 'Karnal')
                    .replace('{price}', '2450')
                    .replace('{trend}', '↑')
                    .replace('{source}', 'Agmarknet')
                    .replace('{fresh}', '2h ago')
                    .replace('{best}', 'Ludhiana')
                    .replace('{district}', 'Karnal')
                    .replace('{temp}', '24')
                    .replace('{cond}', 'Cloud')
                    .replace('{rain}', '40')
                    .replace('{advice}', 'Cover wheat'),
                ),
              )
            }
          >
            Preview ({lang})
          </Button>
        </Card>
      ))}
      {preview && (
        <p className={`mt-3 font-mono text-sm ${preview.length > 160 ? 'text-red-600' : 'text-emerald-700'}`}>
          {preview} — {preview.length}/160
        </p>
      )}
    </div>
  )
}

export function AdminBroadcast() {
  const { data, setData, notify, pushSms } = useApp()
  const [msg, setMsg] = useState('Rain warning Karnal — cover harvested wheat. (IMD demo, 1h)')
  const [district, setDistrict] = useState('karnal')
  const [crop, setCrop] = useState('wheat')
  const send = () => {
    const body = clip160(msg)
    setData((d) => ({
      ...d,
      broadcasts: [{ id: `br-${Date.now()}`, body, district, crop, at: Date.now() }, ...(d.broadcasts || [])],
    }))
    pushSms(body)
    notify('Broadcast queued to district/crop')
  }
  return (
    <div>
      <PageTitle title="Broadcast alerts" subtitle="Weather, price spike, scheme — by district and crop." />
      <Card className="space-y-3">
        <Field label="Message">
          <Input value={msg} onChange={(e) => setMsg(e.target.value)} />
        </Field>
        <p className="text-xs">{clip160(msg).length}/160</p>
        <Field label="District">
          <Select value={district} onChange={(e) => setDistrict(e.target.value)}>
            {data.mandis.map((m) => (
              <option key={m.district} value={m.district}>
                {m.district}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Crop">
          <Select value={crop} onChange={(e) => setCrop(e.target.value)}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name.en}
              </option>
            ))}
          </Select>
        </Field>
        <Button onClick={send}>Send broadcast</Button>
      </Card>
      {(data.broadcasts || []).map((b) => (
        <p key={b.id} className="mt-2 text-sm">
          {new Date(b.at).toLocaleString()} · {b.district}/{b.crop}: {b.body}
        </p>
      ))}
    </div>
  )
}

export function AdminFpo() {
  const { data } = useApp()
  const series = useMemo(
    () =>
      data.districtCounts.map((d) => ({
        ...d,
        supply: d.farmers,
        gap: d.demand - Math.round(d.farmers / 4),
      })),
    [data],
  )
  return (
    <div>
      <PageTitle title="FPO / officials dashboard" subtitle="Aggregated supply, demand and price trends by region." />
      <Card className="h-72">
        <ResponsiveContainer>
          <BarChart data={series}>
            <XAxis dataKey="district" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="supply" fill="#1b6b3a" />
            <Bar dataKey="demand" fill="#c47b17" />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card className="mt-4 h-56">
        <ResponsiveContainer>
          <LineChart data={data.mandiPrices.find((p) => p.cropId === 'wheat')?.history || []}>
            <XAxis dataKey="label" />
            <YAxis />
            <Tooltip />
            <Line dataKey="price" stroke="#3730a3" />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </div>
  )
}

export function AdminQuality() {
  const { data, online } = useApp()
  const items = [
    ...data.mandiPrices.map((p) => ({ ...p, kind: 'price', label: `${p.cropId} @ ${p.mandiId}` })),
    ...data.transporters.map((t) => ({ ...t, kind: 'transport', label: t.name })),
    ...data.buyers.map((b) => ({ ...b, kind: 'buyer', label: b.name })),
  ]
  const stale = items.filter((i) => freshnessLevel(i.updatedAt) === 'stale')
  return (
    <div>
      <PageTitle title="Data-quality monitor" subtitle="Red = older than 24h. Do not advise selling on stale rows." />
      <Kpi label="Stale records" value={stale.length} hint={`${items.length} total tracked`} />
      <div className="mt-4 space-y-2">
        {stale.map((s) => (
          <Card key={s.id}>
            <p className="font-semibold">
              {s.kind}: {s.label}
            </p>
            <SourceBadge source={s.source} updatedAt={s.updatedAt} cached={!online} />
          </Card>
        ))}
      </div>
    </div>
  )
}

export { hoursAgo }
