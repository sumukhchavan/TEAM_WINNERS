import { useState } from 'react'
import { Users, Plus, CheckCircle2, TrendingUp, Sparkles } from 'lucide-react'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import { CROPS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { supabase } from '../../lib/supabase'

export default function Pooling() {
  const { data, setData, user, lang, cropName, notify, online } = useApp()
  const [cropId, setCropId] = useState('wheat')
  const [target, setTarget] = useState(200)
  const [joinQty, setJoinQty] = useState(25)
  const [targetPrice, setTargetPrice] = useState(2520)

  const join = (p) => {
    const qtyToAdd = Number(joinQty) || 10
    const alreadyJoined = (p.members || []).includes(user.id)

    if (supabase && online && p.id && !p.id.startsWith('pool-')) {
      supabase.from('pools').update({
        joined: Math.min(p.target, p.joined + qtyToAdd),
      }).eq('id', p.id).then(({ error }) => {
        if (error) console.warn('[Supabase Pool Update Warning]:', error.message)
      })
    }

    setData((d) => ({
      ...d,
      pools: (d.pools || []).map((x) =>
        x.id === p.id
          ? {
            ...x,
            joined: Math.min(x.target, x.joined + qtyToAdd),
            members: alreadyJoined ? x.members : [...(x.members || []), user.id],
          }
          : x,
      ),
    }))
    notify(`Pledged ${qtyToAdd} quintals to ${cropName(p.cropId)} pool! Combined total updated.`)
  }

  const create = () => {
    const newPool = {
      id: `pool-${Date.now()}`,
      cropId,
      district: user.district || 'karnal',
      target: Number(target),
      joined: Number(joinQty) || 20,
      priceHint: Number(targetPrice) || 2500,
      lead: user.name || 'Balwinder Singh',
      members: [user.id],
    }

    if (supabase && online) {
      supabase.from('pools').insert([
        {
          crop_id: cropId,
          district: user.district || 'Dharwad',
          target: Number(target),
          joined: Number(joinQty) || 20,
          price_hint: Number(targetPrice) || 2500,
          lead: user.name || 'Farmer',
          members: [user.name || 'Farmer'],
        },
      ]).then(({ error }) => {
        if (error) console.warn('[Supabase Pool Insert Warning]:', error.message)
      })
    }

    setData((d) => ({
      ...d,
      pools: [newPool, ...(d.pools || [])],
    }))
    notify('Created new aggregation pool! Visible to village farmers.')
  }

  const speechPage = `Farmer Group Produce Pooling. ${(data.pools || []).length} active collective pools available. Pooling helps small and marginal farmers combine lots for bulk rates.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Farmer Group Produce Pooling & Collective Bargaining"
          subtitle="Small & marginal farmers combine harvested lots into bulk truckloads (100–500q) to bypass village middlemen and secure institutional premium prices."
        />
        <ReadAloud label="Produce Pooling" text={speechPage} />
      </div>

      {/* Create New Pool Card */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2 border-b pb-2 dark:border-stone-700">
          <Users className="h-5 w-5 text-leaf" />
          <h2 className="font-semibold text-stone-800 dark:text-stone-100">
            Start a New Village Lot Pool
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Commodity / Crop">
            <Select value={cropId} onChange={(e) => setCropId(e.target.value)}>
              {CROPS.map((c) => (
                <option key={c.id} value={c.id}>
                  {locName(c.name, lang)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Target Lot Size (Quintals)">
            <Input
              type="number"
              min="20"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="e.g. 200"
            />
          </Field>

          <Field label="Your Initial Contribution (q)">
            <Input
              type="number"
              min="1"
              value={joinQty}
              onChange={(e) => setJoinQty(e.target.value)}
              placeholder="e.g. 25"
            />
          </Field>

          <Field label="Target Selling Price (₹/q)">
            <Input
              type="number"
              min="100"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="e.g. 2520"
            />
          </Field>
        </div>

        <div className="flex justify-end">
          <Button onClick={create} className="bg-leaf hover:bg-leaf-deep text-xs">
            <Plus className="h-4 w-4" /> Launch Aggregation Pool
          </Button>
        </div>
      </Card>

      {/* Active Pools List */}
      <div className="space-y-4">
        <h3 className="font-semibold text-stone-800 dark:text-stone-100">
          Active Local Village Pools ({(data.pools || []).length})
        </h3>

        <div className="grid gap-4 md:grid-cols-2">
          {(data.pools || []).map((p) => {
            const pct = Math.min(100, Math.round((p.joined / p.target) * 100))
            const isMember = (p.members || []).includes(user.id)
            const poolSpeech = `${cropName(p.cropId)} Collective Pool. Target: ${p.target} quintals. Currently pledged: ${p.joined} quintals, which is ${pct} percent. Target price: ₹${p.priceHint || 2480} per quintal.`

            return (
              <Card key={p.id} className="flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs uppercase font-bold text-stone-500">
                        {p.district?.toUpperCase()} DISTRICT
                      </span>
                      <h4 className="font-display text-xl font-bold text-stone-900 dark:text-stone-100">
                        {cropName(p.cropId)} Collective Pool
                      </h4>
                      <p className="text-xs text-stone-500 mt-0.5">Pool Lead: {p.lead}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span className="text-[10px] text-stone-500 uppercase">Target Rate</span>
                        <p className="font-display text-lg font-bold text-leaf">
                          ₹{p.priceHint || 2480}/q
                        </p>
                      </div>
                      <ReadAloud label={`${cropName(p.cropId)} Pool`} text={poolSpeech} />
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Combined Quantity: {p.joined} q</span>
                      <span>Target: {p.target} q ({pct}%)</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-600 to-green-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-stone-600 dark:text-stone-400 mt-2">
                    {pct >= 100
                      ? '🎉 Full truckload quota filled! Contract offer submitted to institutional buyers.'
                      : `${p.target - p.joined} quintals remaining to complete bulk lot order.`}
                  </p>
                </div>

                <div className="border-t pt-3 dark:border-stone-700 flex items-center justify-between">
                  {isMember ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" /> You are participating in this pool
                    </span>
                  ) : (
                    <span className="text-xs text-stone-500">
                      {(p.members || []).length} farmers participating
                    </span>
                  )}

                  <Button
                    variant={isMember ? 'ghost' : 'primary'}
                    className="text-xs py-1.5"
                    onClick={() => join(p)}
                  >
                    {isMember ? '+ Add More Quintals' : 'Join Pool (Pledge Lot)'}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
