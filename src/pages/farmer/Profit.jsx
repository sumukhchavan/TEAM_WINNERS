import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Button, Card, Field, Input, PageTitle } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import { RotateCcw, Calculator, ArrowRight, TrendingUp } from 'lucide-react'

export default function Profit() {
  const [qty, setQty] = useState(50)
  const [price, setPrice] = useState(2500)
  const [transport, setTransport] = useState(4000)
  const [other, setOther] = useState(1000)

  const resetToWorkedDemo = () => {
    setQty(50)
    setPrice(2500)
    setTransport(4000)
    setOther(1000)
  }

  const q = Number(qty) || 0
  const p = Number(price) || 0
  const tr = Number(transport) || 0
  const o = Number(other) || 0
  const gross = q * p
  const net = gross - tr - o
  const perQuintalNet = q > 0 ? Math.round(net / q) : 0

  const chartData = useMemo(
    () => [
      { name: 'Gross Sale', amount: gross, fill: '#1b6b3a' },
      { name: 'Transport Cost', amount: -tr, fill: '#dc2626' },
      { name: 'Mandi / Other Fee', amount: -o, fill: '#ea580c' },
      { name: 'Net Take-Home', amount: net, fill: '#0f766e' },
    ],
    [gross, tr, o, net],
  )

  const speechText = `Net Profit Calculator. For ${q} quintals at ₹${p} per quintal: Gross sales ₹${gross.toLocaleString('en-IN')}. Transportation cost ₹${tr.toLocaleString('en-IN')}. Other mandi fees ₹${o.toLocaleString('en-IN')}. Estimated net take-home profit: ₹${net.toLocaleString('en-IN')}, or ₹${perQuintalNet} per quintal.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Net-Profit Calculator & Cost Breakdown"
          subtitle="Judges Worked Demo: 50q × ₹2,500 = ₹1,25,000 − ₹4,000 (Transport) − ₹1,000 (Other) = ₹1,20,000. All inputs live."
        />
        <div className="flex items-center gap-2">
          <ReadAloud label="Profit Calculator" text={speechText} />
          <Button variant="ghost" className="text-xs" onClick={resetToWorkedDemo}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Case
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editable Inputs Card */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b pb-2 dark:border-stone-700">
            <h2 className="font-semibold text-stone-800 dark:text-stone-100 flex items-center gap-2">
              <Calculator className="h-4 w-4 text-leaf" /> Live Calculation Variables
            </h2>
            <span className="text-xs text-stone-500">Auto recalculates</span>
          </div>

          <Field label="Crop Quantity (Quintals)">
            <Input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder="e.g. 50"
            />
          </Field>

          <Field label="Market Selling Price (₹ per Quintal)">
            <Input
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="e.g. 2500"
            />
          </Field>

          <Field label="Total Transportation Cost (₹)">
            <Input
              type="number"
              min="0"
              value={transport}
              onChange={(e) => setTransport(e.target.value)}
              placeholder="e.g. 4000"
            />
          </Field>

          <Field label="Other Expenses (Mandi Fee, Labor, Loading in ₹)">
            <Input
              type="number"
              min="0"
              value={other}
              onChange={(e) => setOther(e.target.value)}
              placeholder="e.g. 1000"
            />
          </Field>

          <div className="rounded-xl bg-stone-50 p-3 text-xs dark:bg-stone-800 space-y-1">
            <p className="font-semibold text-stone-700 dark:text-stone-300">Worked Formula:</p>
            <p className="font-mono text-stone-600 dark:text-stone-400">
              Net Profit = ({q}q × ₹{p.toLocaleString('en-IN')}) − ₹{tr.toLocaleString('en-IN')} (Freight) − ₹{o.toLocaleString('en-IN')} (Expenses)
            </p>
          </div>
        </Card>

        {/* Results & Waterfall Chart */}
        <Card className="space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs uppercase tracking-wider text-stone-500">Gross Sales Value</p>
                <p className="font-display text-2xl font-bold text-stone-800 dark:text-stone-200">
                  ₹{gross.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-wider text-stone-500">Net Realized / Quintal</p>
                <p className="font-display text-2xl font-bold text-leaf">
                  ₹{perQuintalNet.toLocaleString('en-IN')}
                  <span className="text-sm font-normal text-stone-500">/q</span>
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-emerald-50 p-4 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                    Estimated Net Profit
                  </span>
                  <p className="font-display text-4xl font-extrabold text-leaf-deep dark:text-emerald-200">
                    ₹{net.toLocaleString('en-IN')}
                  </p>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                    (estimated net profit before any other applicable personal farm expenses)
                  </p>
                </div>
                <div className="rounded-full bg-emerald-100 p-3 dark:bg-emerald-900/60">
                  <TrendingUp className="h-8 w-8 text-leaf" />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2">
            <p className="text-xs font-semibold text-stone-600 dark:text-stone-400 mb-2">
              Waterfall Deductions & Realization (₹)
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer>
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 20 }}>
                  <XAxis dataKey="name" fontSize={11} stroke="#888" interval={0} angle={-10} textAnchor="end" />
                  <YAxis fontSize={11} stroke="#888" />
                  <Tooltip
                    formatter={(val) => `₹${Math.abs(Number(val)).toLocaleString('en-IN')}`}
                  />
                  <ReferenceLine y={0} stroke="#999" />
                  <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>
      </div>

      {/* Breakdown Summary Grid */}
      <Card>
        <h3 className="font-semibold text-stone-800 dark:text-stone-100 mb-3">
          Itemized Financial Statement
        </h3>
        <div className="divide-y text-sm dark:divide-stone-700">
          <div className="flex justify-between py-2 text-stone-700 dark:text-stone-300">
            <span>Crop Quantity</span>
            <span className="font-semibold">{q} Quintals</span>
          </div>
          <div className="flex justify-between py-2 text-stone-700 dark:text-stone-300">
            <span>Headline Mandi Price</span>
            <span className="font-semibold">₹{p.toLocaleString('en-IN')} / q</span>
          </div>
          <div className="flex justify-between py-2 text-stone-700 dark:text-stone-300 font-medium">
            <span>Gross Revenue (Quantity × Price)</span>
            <span className="font-bold text-stone-900 dark:text-stone-100">
              + ₹{gross.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="flex justify-between py-2 text-red-600 dark:text-red-400">
            <span>Less: Freight / Transportation</span>
            <span className="font-semibold">− ₹{tr.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between py-2 text-amber-700 dark:text-amber-400">
            <span>Less: Mandi fee, unloading, labor</span>
            <span className="font-semibold">− ₹{o.toLocaleString('en-IN')}</span>
          </div>
          <div className="flex justify-between py-3 text-base font-bold text-leaf-deep dark:text-emerald-300 border-t-2 border-stone-300 dark:border-stone-600">
            <span>Total Realized Take-Home</span>
            <span className="font-display text-xl text-leaf">
              = ₹{net.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </Card>
    </div>
  )
}
