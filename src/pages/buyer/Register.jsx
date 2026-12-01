import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import { CROPS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { hoursAgo } from '../../lib/freshness'

export default function BuyerRegister() {
  const { user, setUser, lang, setData } = useApp()
  const nav = useNavigate()
  const [f, setF] = useState({
    name: user?.name || '',
    mobile: user?.mobile || '',
    location: 'Karnal',
    cropRequired: 'wheat',
    requiredQty: 100,
    offeredPrice: 2400,
  })
  const save = () => {
    const profile = { ...user, ...f, role: 'buyer', onboarded: true, verified: false }
    setUser(profile)
    setData((d) => ({
      ...d,
      buyers: [
        {
          id: profile.id,
          name: f.name,
          mobile: f.mobile,
          location: f.location,
          district: 'karnal',
          cropId: f.cropRequired,
          qty: Number(f.requiredQty),
          price: Number(f.offeredPrice),
          verified: false,
          source: 'Buyer listing',
          updatedAt: hoursAgo(0.1),
          status: 'pending',
        },
        ...(d.buyers || []),
      ],
    }))
    nav('/buyer')
  }
  return (
    <div>
      <PageTitle title="Buyer profile" subtitle="Name, mobile, location, crop, quantity, offered price." />
      <Card className="space-y-3">
        <Field label="Buyer name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Mobile">
          <Input value={f.mobile} onChange={(e) => setF({ ...f, mobile: e.target.value })} />
        </Field>
        <Field label="Location">
          <Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
        </Field>
        <Field label="Crop required">
          <Select value={f.cropRequired} onChange={(e) => setF({ ...f, cropRequired: e.target.value })}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Required quantity (q)">
          <Input type="number" value={f.requiredQty} onChange={(e) => setF({ ...f, requiredQty: e.target.value })} />
        </Field>
        <Field label="Offered price ₹/q">
          <Input type="number" value={f.offeredPrice} onChange={(e) => setF({ ...f, offeredPrice: e.target.value })} />
        </Field>
        <Button onClick={save}>Save profile</Button>
      </Card>
    </div>
  )
}
