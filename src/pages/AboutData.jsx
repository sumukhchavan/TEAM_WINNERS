import { Card, PageTitle } from '../components/ui'
import { ARCHITECTURE_NOTE } from '../api/mockApi'
import SourceBadge from '../components/SourceBadge'
import { hoursAgo } from '../lib/freshness'
import { useApp } from '../context/AppContext'

export default function AboutData() {
  const { t } = useApp()
  return (
    <div className="space-y-4">
      <PageTitle title={t('nav.about')} subtitle="How transport and market data is collected — and how live APIs plug in." />
      <Card>
        <h2 className="font-semibold">Three ways transport data is collected</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
          <li>
            <strong>Transporter self-registration</strong> — vehicle number, contact, capacity, charges, photo, route, cold-chain flag.
          </li>
          <li>
            <strong>Admin-verified registration</strong> — project admin collects verified transporter details from local villages.
          </li>
          <li>
            <strong>Farmer contribution</strong> — farmers share transporter contacts and report updated charges, subject to admin verification.
          </li>
        </ol>
      </Card>
      <Card>
        <h2 className="font-semibold">Mandatory constraints</h2>
        <p className="mt-2 text-sm">Every price, buyer, vehicle and weather card uses a reusable SourceBadge with source + freshness colour (green &lt;3h, amber 3–24h, red &gt;24h).</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <SourceBadge source="Agmarknet" updatedAt={hoursAgo(2)} />
          <SourceBadge source="IMD (demo)" updatedAt={hoursAgo(8)} />
          <SourceBadge source="Farmer contribution" updatedAt={hoursAgo(30)} cached />
        </div>
        <p className="mt-3 text-sm">Offline-first: last fetch lives in IndexedDB. Toggle Demo Offline in the top bar — the UI keeps working from cache.</p>
      </Card>
      <Card>
        <h2 className="font-semibold">Architecture note (real feeds)</h2>
        <pre className="mt-2 overflow-auto whitespace-pre-wrap rounded-xl bg-stone-100 p-3 text-xs dark:bg-stone-950">{ARCHITECTURE_NOTE}</pre>
      </Card>
    </div>
  )
}
