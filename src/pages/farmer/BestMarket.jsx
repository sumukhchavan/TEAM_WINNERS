import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Award,
  Sparkles,
  Truck,
  TrendingUp,
  MapPin,
  Calendar,
  Layers,
  ArrowRight,
} from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import { CROPS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { rankMarkets } from '../../lib/smsEngine'

export default function BestMarket() {
  const { data, t, lang, user, cropName, online } = useApp()
  const [crop, setCrop] = useState(user.crops?.[0] || 'wheat')
  const [qty, setQty] = useState(50)
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))

  const ranked = useMemo(
    () => rankMarkets(crop, Number(qty) || 1, data, user.district),
    [crop, qty, data, user.district],
  )

  const topChoice = ranked[0]

  const speechPage = topChoice
    ? `Best Market Finder for ${qty} quintals of ${cropName(crop)}. Top choice: ${topChoice.mandiName}. Distance: ${topChoice.km} km. Modal price: ₹${topChoice.price} per quintal. Deducted transport: ₹${topChoice.transport}. Net take-home profit: ₹${topChoice.netTotal.toLocaleString('en-IN')}.`
    : `Best Market Finder for ${cropName(crop)}.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title={t('bestMarket.title')}
          subtitle={t('bestMarket.subtitle')}
        />
        <ReadAloud label={t('nav.best')} text={speechPage} />
      </div>

      {/* Inputs Form */}
      <Card className="grid gap-4 md:grid-cols-4">
        <Field label={t('crop')}>
          <Select value={crop} onChange={(e) => setCrop(e.target.value)}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)}
              </option>
            ))}
          </Select>
        </Field>

        <Field label={t('qty')}>
          <Input
            type="number"
            min="1"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="e.g. 50"
          />
        </Field>

        <Field label={t('harvest')}>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        <div className="flex items-end">
          <Button className="w-full">
            <Sparkles className="h-4 w-4" /> {t('bestMarket.recalculate')}
          </Button>
        </div>
      </Card>

      {/* Top Best Choice Highlight Banner */}
      {topChoice && (
        <div
          className="rounded-3xl border-2 p-5"
          style={{
            borderColor: 'var(--accent)',
            background: 'var(--accent-soft)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold shadow-sm"
                  style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  <Award className="h-3.5 w-3.5" /> {t('bestChoice')}
                </span>
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  {t('bestMarket.highestNet')}
                </span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-black" style={{ color: 'var(--text-primary)' }}>
                {topChoice.mandiName}
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {t('bestMarket.distance')}: {topChoice.km} km · {t('bestMarket.mandiPrice')}: ₹{topChoice.price}/q · {t('bestMarket.transportCost')}: ₹{topChoice.transport} ({topChoice.tpt?.name || 'Local Tempo'})
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs uppercase tracking-wider font-bold" style={{ color: 'var(--text-muted)' }}>
                  {t('bestMarket.netRealizedTotal')}
                </span>
                <p className="font-display text-3xl font-extrabold" style={{ color: 'var(--primary)' }}>
                  ₹{topChoice.netTotal.toLocaleString('en-IN')}
                </p>
                <p className="text-xs font-semibold" style={{ color: 'var(--success-text)' }}>
                  {t('bestMarket.netInPocket', { net: topChoice.net })}
                </p>
              </div>
              <Link to="/farmer/transport">
                <Button className="text-xs py-2">
                  <Truck className="h-4 w-4" /> {t('bestMarket.bookTransport')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Comparison Chart */}
      <Card>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {t('bestMarket.chartTitle')}
          </h3>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{t('bestMarket.chartSub')}</span>
        </div>
        <div className="h-56">
          <ResponsiveContainer>
            <BarChart
              data={ranked.slice(0, 6).map((r) => ({
                name: r.mandiName.split(' ')[0],
                net: r.netTotal,
                gross: r.gross,
              }))}
            >
              <XAxis dataKey="name" stroke="#888" fontSize={12} />
              <YAxis stroke="#888" fontSize={12} />
              <Tooltip formatter={(val) => `₹${Number(val).toLocaleString('en-IN')}`} />
              <Bar dataKey="net" name="Net Realized (Take Home)" fill="#1b6b3a" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Ranked Mandi List Cards */}
      <div className="space-y-3">
        {ranked.map((r, i) => {
          const cardSpeech = `#${i + 1} option: ${r.mandiName}. Distance: ${r.km} km. Price ₹${r.price}/q. Freight: ₹${r.transport}. Net profit: ₹${r.netTotal.toLocaleString('en-IN')}.`

          return (
            <Card
              key={r.id}
              className={`transition ${
                i === 0
                  ? 'ring-2 ring-amber-400 bg-amber-50/20 dark:bg-amber-950/10'
                  : 'hover:border-stone-400'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-stone-100 text-xs font-bold text-stone-700 dark:bg-stone-800 dark:text-stone-200">
                      #{i + 1}
                    </span>
                    <p className="font-display text-lg font-bold text-stone-900 dark:text-stone-100">
                      {r.mandiName}
                    </p>
                    {i === 0 && (
                      <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-stone-900">
                        {t('bestChoice')}
                      </span>
                    )}
                    <ReadAloud label={r.mandiName} text={cardSpeech} />
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 dark:text-stone-400">
                    <span>Distance: <strong>{r.km} km</strong></span>
                    <span>Mandi Price: <strong>₹{r.price}/q</strong></span>
                    <span>Transport Freight: <strong className="text-red-600">− ₹{r.transport}</strong></span>
                    <span>Handling/Cess: <strong className="text-amber-700">− ₹{r.other}</strong></span>
                    <span>Demand: <strong className="capitalize">{r.demand}</strong></span>
                  </div>

                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs text-stone-500">
                      Matched carrier: {r.tpt ? `${r.tpt.name} (${r.tpt.vehicleType})` : 'Standard Cartage'}
                    </span>
                    <SourceBadge source={r.source} updatedAt={r.updatedAt} cached={!online} compact />
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-stone-500">{t('netProfit')}</p>
                  <p className="font-display text-2xl font-black text-leaf">
                    ₹{r.netTotal.toLocaleString('en-IN')}
                  </p>
                  <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                    ₹{r.net}/q net
                  </p>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
