import { useState } from 'react'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import { CROPS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { clip160 } from '../../lib/smsEngine'

export default function Alerts() {
  const { data, setData, lang, cropName, notify, pushSms, user } = useApp()
  const [cropId, setCropId] = useState('wheat')
  const [target, setTarget] = useState(2500)

  const add = () => {
    const alert = { id: `al-${Date.now()}`, cropId, target: Number(target), active: true }
    setData((d) => ({ ...d, alerts: [alert, ...(d.alerts || [])] }))
    const hit = (data.mandiPrices || []).find((p) => p.cropId === cropId && p.price >= Number(target))
    if (hit) {
      const sms = clip160(`ALERT ${cropName(cropId)} hit ₹${hit.price}/q at ${hit.mandiId}. (${hit.source}, live demo)`)
      pushSms(sms, user.mobile)
      notify('Target hit — in-app + simulated SMS')
    } else notify('Alert saved. Will fire when mandi price ≥ target.')
  }

  const toggleAlert = (id) => {
    setData((d) => ({
      ...d,
      alerts: (d.alerts || []).map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
    }))
    notify('Alert updated.')
  }

  const removeAlert = (id) => {
    setData((d) => ({
      ...d,
      alerts: (d.alerts || []).filter((a) => a.id !== id),
    }))
    notify('Alert deleted.')
  }

  const speechText = `Price alerts manager. Currently tracking ${(data.alerts || []).length} active price alerts. You can configure target threshold alerts per quintal.`

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <PageTitle title="Price alerts" subtitle="Set a target. When any mandi crosses it, we fire an in-app notice and a 160-char SMS." />
        <ReadAloud label="Price Alerts" text={speechText} />
      </div>
      <Card className="grid gap-3 md:grid-cols-3">
        <Field label="Crop">
          <Select value={cropId} onChange={(e) => setCropId(e.target.value)}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Target ₹/q">
          <Input type="number" value={target} onChange={(e) => setTarget(e.target.value)} />
        </Field>
        <div className="flex items-end">
          <Button className="w-full" onClick={add}>
            Save alert
          </Button>
        </div>
      </Card>
      <div className="mt-4 space-y-2">
        {(data.alerts || []).map((a) => (
          <Card key={a.id} className="flex justify-between items-center">
            <div>
              <p className="font-semibold text-stone-900 dark:text-stone-100">
                {cropName(a.cropId)} ≥ ₹{a.target}
              </p>
              <span className={`inline-block mt-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                a.active
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-stone-200 text-stone-700 dark:bg-stone-800 dark:text-stone-400'
              }`}>
                {a.active ? 'Active' : 'Disabled'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={() => toggleAlert(a.id)}
                className="text-xs"
              >
                {a.active ? 'Turn off' : 'Turn on'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => removeAlert(a.id)}
                className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                Delete
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
