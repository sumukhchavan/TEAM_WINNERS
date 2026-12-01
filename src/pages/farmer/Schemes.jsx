import { useState } from 'react'
import { ExternalLink, Filter, HelpCircle, ShieldCheck, CheckCircle2, AlertTriangle } from 'lucide-react'
import { Button, Card, PageTitle } from '../../components/ui'
import { useApp } from '../../context/AppContext'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import schemesData from '../../data/schemes.json'

export default function Schemes() {
  const { user, cropName, online } = useApp()
  const [filter, setFilter] = useState('All')
  const [search, setSearch] = useState('')

  const farmerState = user.state || 'KA'
  const farmerCrops = user.crops || ['wheat', 'rice']

  const filtered = schemesData.filter((s) => {
    const matchFilter =
      filter === 'All'
        ? true
        : filter === 'Central'
        ? s.level === 'Central'
        : filter === 'State'
        ? s.level === 'State'
        : s.category === filter

    const matchSearch =
      search === '' ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.benefit.toLowerCase().includes(search.toLowerCase()) ||
      s.eligibility.toLowerCase().includes(search.toLowerCase())

    return matchFilter && matchSearch
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Government Schemes, Subsidies & Direct Benefits"
          subtitle="Direct links to official portals (Central & State). Verified eligibility, benefit norms, and helplines."
        />
        <ReadAloud
          label="Schemes Page"
          text={`Government Schemes and Subsidies. Showing ${filtered.length} verified schemes. You can apply directly through official portals.`}
        />
      </div>

      {/* Security notice */}
      <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
        <span>
          <strong>Important security notice:</strong> Never pay any agent or third party for government schemes. KisanSetu links only to official .gov.in portals. Check URL before entering OTP or Aadhaar.
        </span>
      </div>

      {/* Filter Chips & Search Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {['All', 'Central', 'State', 'Subsidy', 'Loan', 'Insurance'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filter === f
                  ? 'bg-leaf text-white shadow'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="Search by scheme name or keyword..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs outline-none focus:ring-2 focus:ring-leaf dark:border-stone-700 dark:bg-stone-900"
        />
      </Card>

      {/* Schemes Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((s) => {
          const isRecommended =
            (s.states.includes('All') || s.states.includes(farmerState)) &&
            (s.crops.length === 0 || s.crops.some((c) => farmerCrops.includes(c)))

          const speechContent = `${s.name}. Level: ${s.level}. Category: ${s.category}. Benefit: ${s.benefit}. Eligibility: ${s.eligibility}. Official helpline: ${s.helpline}.`

          return (
            <Card
              key={s.id}
              className={`flex flex-col justify-between space-y-3 ${
                isRecommended ? 'ring-2 ring-emerald-500/40 bg-emerald-50/20' : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-bold text-stone-600 dark:bg-stone-800 dark:text-stone-400">
                        {s.level}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {s.category}
                      </span>
                      {isRecommended && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                          Recommended for You ⭐
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-stone-900 dark:text-stone-100">
                      {s.name}
                    </h3>
                  </div>
                  <ReadAloud label={s.name} text={speechContent} />
                </div>

                <p className="mt-2 text-xs font-medium text-stone-700 leading-relaxed dark:text-stone-300">
                  {s.benefit}
                </p>

                <div className="mt-3 space-y-1.5 rounded-xl bg-stone-50 p-2.5 text-[11px] text-stone-600 dark:bg-stone-800/60 dark:text-stone-300">
                  <p>
                    <strong className="text-stone-800 dark:text-stone-200">Eligibility:</strong> {s.eligibility}
                  </p>
                  <p>
                    <strong className="text-stone-800 dark:text-stone-200">Required Documents:</strong> {s.documents}
                  </p>
                  <p>
                    <strong className="text-stone-800 dark:text-stone-200">Official Helpline:</strong>{' '}
                    <span className="font-mono text-emerald-700 dark:text-emerald-400">{s.helpline}</span>
                  </p>
                </div>

                <div className="mt-3">
                  <SourceBadge
                    source="Official Ministry Portal"
                    updatedAt={new Date(s.lastVerified).getTime()}
                    cached={!online}
                  />
                </div>
              </div>

              {/* Action row */}
              <div className="border-t pt-3 dark:border-stone-800 flex items-center justify-between">
                <span className="text-[11px] text-stone-500">Last verified: {s.lastVerified}</span>
                <a
                  href={s.applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-leaf px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:opacity-90 transition"
                >
                  Apply on Portal <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
