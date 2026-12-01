/**
 * SellCropModal.jsx — Free Farmer Selling Option (Direct Listing or Live Auction)
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, Tag, Gavel, CheckCircle2, Sparkles } from 'lucide-react'
import { Button, Field, Input, Select, Badge } from './ui'
import { CROPS, locName } from '../data/catalog'
import { useApp } from '../context/AppContext'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth').replace(/\/api\/auth.*$/, '')

export default function SellCropModal({ isOpen, onClose }) {
  const { user, lang, setData, notify, cropName } = useApp()
  const nav = useNavigate()

  const [sellMode, setSellMode] = useState('direct') // direct | auction
  const [cropId, setCropId] = useState(user?.crops?.[0] || 'tomato')
  const [qtyQ, setQtyQ] = useState('20')
  const [pricePerQ, setPricePerQ] = useState('2000')
  const [quality, setQuality] = useState('Grade A')
  const [location, setLocation] = useState(user?.district || 'Bengaluru')
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10))
  const [busy, setBusy] = useState(false)

  if (!isOpen) return null

  async function handlePublish(e) {
    e.preventDefault()
    const qty = Number(qtyQ)
    const price = Number(pricePerQ)
    if (!qty || qty <= 0 || !price || price < 100) {
      notify('⚠️ Enter valid quantity and price (min ₹100/q).')
      return
    }
    setBusy(true)
    try {
      if (sellMode === 'auction') {
        const token = localStorage.getItem('ks:jwt')
        const res = await fetch(`${API_BASE}/api/bidding/auctions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            cropId,
            qtyQ: qty,
            quality,
            minPricePerQ: price,
            location,
            farmerName: user?.name || 'Farmer',
          }),
        })
        const json = await res.json()
        if (!res.ok) throw new Error(json.error || 'Could not publish auction.')
        notify(`🏛️ Live auction published for ${qty}q ${cropName(cropId)}!`)
        onClose()
        nav('/farmer/bidding')
      } else {
        const newListing = {
          id: `l-sell-${Date.now()}`,
          farmerId: user?.id || user?.mobile,
          farmerName: user?.name || 'Farmer',
          cropId,
          qty,
          price,
          quality,
          district: location,
          harvestDate,
          source: 'Farmer Direct Sale',
          updatedAt: Date.now(),
        }
        setData(d => ({ ...d, listings: [newListing, ...(d.listings || [])] }))
        notify(`✅ ${cropName(cropId)} (${qty}q) listed at ₹${price}/q for FREE!`)
        onClose()
      }
    } catch (err) {
      notify(`⚠️ ${err.message}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-2xl border p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
        style={{ background: 'var(--surface)', color: 'var(--text-primary)', borderColor: 'var(--border)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <Badge tone="success"><Sparkles className="h-3.5 w-3.5" /> 100% Free for Farmers</Badge>
            <h2 className="font-display text-2xl font-bold mt-2" style={{ color: 'var(--text-primary)' }}>
              🌾 Sell Your Crop
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Choose direct fixed-price listing or live competitive buyer bidding.
            </p>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg" style={{ color: 'var(--text-muted)' }}>
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setSellMode('direct')}
            className="flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition"
            style={sellMode === 'direct'
              ? { background: 'var(--primary-soft)', borderColor: 'var(--primary)', color: 'var(--primary)' }
              : { background: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            <Tag className="h-4 w-4" /> Direct Sale
          </button>
          <button
            type="button"
            onClick={() => setSellMode('auction')}
            className="flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold transition"
            style={sellMode === 'auction'
              ? { background: 'var(--accent-soft)', borderColor: 'var(--accent)', color: 'var(--accent-text)' }
              : { background: 'var(--surface-muted)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            <Gavel className="h-4 w-4" /> Live Bidding
          </button>
        </div>

        <form onSubmit={handlePublish} className="grid gap-3 sm:grid-cols-2">
          <Field label="Crop">
            <Select value={cropId} onChange={e => setCropId(e.target.value)}>
              {CROPS.map(c => <option key={c.id} value={c.id}>{locName(c.name, lang)}</option>)}
            </Select>
          </Field>
          <Field label="Quantity (Quintals)">
            <Input type="number" min="1" value={qtyQ} onChange={e => setQtyQ(e.target.value)} required />
          </Field>
          <Field label={sellMode === 'auction' ? 'Min Ask Price (₹/q)' : 'Selling Price (₹/q)'}>
            <Input type="number" min="100" value={pricePerQ} onChange={e => setPricePerQ(e.target.value)} required />
          </Field>
          <Field label="Quality Grade">
            <Select value={quality} onChange={e => setQuality(e.target.value)}>
              <option value="Grade A+ (Export)">Grade A+ (Export)</option>
              <option value="Grade A">Grade A</option>
              <option value="Grade B+">Grade B+</option>
              <option value="Standard FAQ">Standard FAQ</option>
            </Select>
          </Field>
          <Field label="Pickup Location">
            <Input value={location} onChange={e => setLocation(e.target.value)} required />
          </Field>
          <Field label="Harvest Date">
            <Input type="date" value={harvestDate} onChange={e => setHarvestDate(e.target.value)} />
          </Field>

          <div className="sm:col-span-2 flex gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" disabled={busy} className="flex-1">
              <CheckCircle2 className="h-4 w-4" />
              {busy ? 'Publishing…' : sellMode === 'auction' ? 'Start Live Auction' : 'Publish Crop Listing'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
