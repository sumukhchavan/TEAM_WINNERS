import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import { VEHICLE_TYPES } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { hoursAgo } from '../../lib/freshness'

export default function TransporterRegister() {
  const { user, setUser, setData } = useApp()
  const nav = useNavigate()
  const [f, setF] = useState({
    name: user?.name || '',
    mobile: user?.mobile || '',
    vehicleNo: '',
    vehicleType: 'Truck',
    capacityQ: 80,
    availableDate: new Date().toISOString().slice(0, 10),
    chargeType: 'perKm',
    charge: 35,
    perQ: 20,
    serviceArea: 'Karnal–Ludhiana',
    route: 'Karnal → Ludhiana',
    coldChain: false,
  })
  const [preview, setPreview] = useState('')

  const save = () => {
    const profile = {
      ...(user || {}),
      id: user?.id || `t-${Date.now()}`,
      ...f,
      role: 'transporter',
      onboarded: true,
      verified: false,
    }
    setUser(profile)
    setData((d) => ({
      ...d,
      transporters: [
        {
          id: profile.id,
          ownerId: profile.id,
          ...f,
          image: preview || 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=640&h=360',
          verified: false,
          available: true,
          km: 20,
          source: 'Transporter self-registration',
          updatedAt: hoursAgo(0),
          status: 'pending',
        },
        ...(d.transporters || []),
      ],
    }))
    nav('/transporter')
  }

  return (
    <div>
      <PageTitle title="Transporter registration" subtitle="Self-register vehicles. Admin verifies before the marketplace badge." />
      <Card className="grid gap-3 md:grid-cols-2">
        <Field label="Name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Mobile">
          <Input value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} />
        </Field>
        <Field label="Vehicle number">
          <Input value={f.vehicleNo} onChange={(e) => setF({ ...f, vehicleNo: e.target.value })} />
        </Field>
        <Field label="Vehicle type">
          <Select value={f.vehicleType} onChange={(e) => setF({ ...f, vehicleType: e.target.value })}>
            {VEHICLE_TYPES.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </Select>
        </Field>
        <Field label="Vehicle image">
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              const reader = new FileReader()
              reader.onload = () => setPreview(String(reader.result))
              reader.readAsDataURL(file)
            }}
          />
          {preview && <img src={preview} alt="Vehicle preview" className="mt-2 h-28 rounded-xl object-cover" />}
        </Field>
        <Field label="Capacity (quintals)">
          <Input type="number" value={f.capacityQ} onChange={(e) => setF({ ...f, capacityQ: Number(e.target.value) })} />
        </Field>
        <Field label="Available date">
          <Input type="date" value={f.availableDate} onChange={(e) => setF({ ...f, availableDate: e.target.value })} />
        </Field>
        <Field label="Charge type">
          <Select value={f.chargeType} onChange={(e) => setF({ ...f, chargeType: e.target.value })}>
            <option value="perKm">Per km</option>
            <option value="perQ">Per quintal</option>
          </Select>
        </Field>
        <Field label="Charge amount">
          <Input type="number" value={f.charge} onChange={(e) => setF({ ...f, charge: Number(e.target.value), perQ: f.chargeType === 'perQ' ? Number(e.target.value) : f.perQ })} />
        </Field>
        <Field label="Service area / route">
          <Input value={f.route} onChange={(e) => setF({ ...f, route: e.target.value, serviceArea: e.target.value })} />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.coldChain} onChange={(e) => setF({ ...f, coldChain: e.target.checked })} />
          Cold-chain available
        </label>
        <div className="md:col-span-2 flex flex-wrap gap-3">
          <Button onClick={save}>Register vehicle</Button>
          <Button
            variant="ghost"
            type="button"
            onClick={() => {
              setUser({ ...(user || {}), id: user?.id || `t-${Date.now()}`, role: 'transporter', name: f.name || 'Transporter', mobile: f.mobile || '9876543212', onboarded: true })
              nav('/transporter')
            }}
          >
            Skip to Transporter Hub
          </Button>
        </div>
      </Card>
    </div>
  )
}
