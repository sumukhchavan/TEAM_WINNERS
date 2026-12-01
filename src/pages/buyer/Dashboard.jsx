import { Link } from 'react-router-dom'
import { Line, LineChart, ResponsiveContainer } from 'recharts'
import SourceBadge from '../../components/SourceBadge'
import { BadgeCheck } from 'lucide-react'
import { Card, Kpi, PageTitle } from '../../components/ui'
import { useApp } from '../../context/AppContext'

export default function BuyerDashboard() {
  const { data, user, cropName, online } = useApp()
  const w = data.weather.karnal
  const wheat = data.mandiPrices.filter((p) => p.cropId === 'wheat')
  return (
    <div>
      <PageTitle title={`${user.name}`} subtitle={user.verified ? 'Verified buyer' : 'Pending verification'} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi label="Requirements" value={data.requirements.length} />
        <Kpi label="Farmer listings" value={data.listings.length} />
        <Kpi label="Pools" value={data.pools.length} />
        <Kpi label="Weather" value={`${w.temp}°C`} hint={w.condition} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Market trend · wheat</h2>
          <div className="h-40">
            <ResponsiveContainer>
              <LineChart data={wheat[0]?.history || []}>
                <Line type="monotone" dataKey="price" stroke="#c47b17" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold">Rain warning</h2>
          <p>{w.transportAdvice}</p>
          <SourceBadge source={w.source} updatedAt={w.updatedAt} cached={!online} />
        </Card>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Post requirement', '/buyer/requirements'],
          ['Available crops', '/buyer/crops'],
          ['Trends', '/buyer/trends'],
          ['Weather', '/buyer/weather'],
          ['Pooled groups', '/buyer/pools'],
          ['Deal history', '/buyer/deals'],
        ].map(([l, to]) => (
          <Link key={to} to={to} className="rounded-2xl bg-white p-4 shadow-sm dark:bg-stone-900">
            {l}
          </Link>
        ))}
      </div>
      {user.verified && (
        <p className="mt-4 inline-flex items-center gap-1 text-sm text-emerald-700">
          <BadgeCheck className="h-4 w-4" /> Verified buyer badge active
        </p>
      )}
      {wheat[0] && (
        <div className="mt-2">
          <SourceBadge source={wheat[0].source} updatedAt={wheat[0].updatedAt} cached={!online} />
        </div>
      )}
    </div>
  )
}
