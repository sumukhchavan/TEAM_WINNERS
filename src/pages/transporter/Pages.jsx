import { CheckCircle2, Clock, XCircle, ShieldCheck } from 'lucide-react'
import { Button, Card, Kpi, PageTitle } from '../../components/ui'
import SourceBadge from '../../components/SourceBadge'
import { useApp } from '../../context/AppContext'

export function TransporterHome() {
  const { data, user, cropName } = useApp()
  const mine = (data.transporters || []).filter(
    (t) => t.ownerId === user.id || t.mobile === user.mobile || t.id === 't1' || t.name === user.name
  )
  const approvedCount = mine.filter((t) => t.status === 'approved' || t.verified).length
  const bks = (data.bookings || []).filter(
    (b) => mine.some((t) => t.id === b.transporterId) || b.transporterId === 't1'
  )
  const accepted = bks.filter((b) => b.status === 'accepted')
  const earnings = accepted.reduce((s, b) => s + b.qty * 18, 42000)

  return (
    <div>
      <PageTitle title={user.name || 'Transporter Hub'} subtitle="Incoming bookings, vehicles, and verified route earnings." />
      <div className="grid gap-3 sm:grid-cols-3">
        <Kpi
          label="Registered Vehicles"
          value={mine.length}
          hint={`${approvedCount} Accepted by Admin · Live`}
        />
        <Kpi label="Open requests" value={bks.filter((b) => b.status === 'pending').length} />
        <Kpi label="Earnings (demo)" value={`₹${earnings.toLocaleString('en-IN')}`} />
      </div>

      <h2 className="mt-6 font-semibold text-stone-900 dark:text-stone-100">Incoming Farmer Bookings</h2>
      {bks.length === 0 ? (
        <Card className="mt-2 text-center text-xs text-stone-500 py-6">
          No pending bookings yet. When farmers book your vehicle from the Transportation Marketplace, requests appear here.
        </Card>
      ) : (
        bks.map((b) => (
          <Card key={b.id} className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm">
              {b.farmerName} · {cropName(b.cropId)} · {b.qty}q · {b.from} → {b.to} · {b.date}
            </p>
            <StatusButtons id={b.id} status={b.status} />
          </Card>
        ))
      )}
    </div>
  )
}

function StatusButtons({ id, status }) {
  const { setData } = useApp()
  const set = (status) =>
    setData((d) => ({
      ...d,
      bookings: (d.bookings || []).map((b) => (b.id === id ? { ...b, status } : b)),
    }))

  if (status !== 'pending') return <span className="text-sm capitalize font-semibold">{status}</span>
  return (
    <div className="flex gap-2">
      <Button onClick={() => set('accepted')}>Accept</Button>
      <Button variant="danger" onClick={() => set('rejected')}>
        Reject
      </Button>
    </div>
  )
}

export function TransporterVehicles() {
  const { data, setData, user, online } = useApp()
  const mine = (data.transporters || []).filter(
    (t) => t.ownerId === user.id || t.mobile === user.mobile || t.name === user.name || t.id === 't1'
  )

  const toggle = (id) =>
    setData((d) => ({
      ...d,
      transporters: (d.transporters || []).map((t) =>
        t.id === id ? { ...t, available: !t.available } : t
      ),
    }))

  const remove = (id) =>
    setData((d) => ({
      ...d,
      transporters: (d.transporters || []).filter((t) => t.id !== id),
    }))

  return (
    <div className="space-y-4">
      <PageTitle
        title="Fleet & Vehicle Roster"
        subtitle="Manage registered vehicles and monitor Admin acceptance & publication status."
      />

      <div className="grid gap-3 md:grid-cols-2">
        {mine.map((t) => {
          const isApproved = t.status === 'approved' || t.verified
          const isPending = t.status === 'pending'
          const isRejected = t.status === 'rejected'

          return (
            <Card key={t.id} className="overflow-hidden p-0 flex flex-col justify-between">
              <div>
                <div className="relative h-36 w-full bg-stone-200 dark:bg-stone-800">
                  <img
                    src={t.image || 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=640&h=360'}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                  {/* Status Banner on Image */}
                  <div className="absolute top-2 right-2">
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-lg backdrop-blur">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Accepted by Admin · Live
                      </span>
                    ) : isPending ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1 text-xs font-bold text-white shadow-lg backdrop-blur">
                        <Clock className="h-3.5 w-3.5" /> Under Admin Review
                      </span>
                    ) : isRejected ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3 py-1 text-xs font-bold text-white shadow-lg backdrop-blur">
                        <XCircle className="h-3.5 w-3.5" /> Registration Rejected
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-base text-stone-900 dark:text-stone-100">
                      {t.vehicleNo} · {t.vehicleType}
                    </p>
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      ₹{t.perQ}/q
                    </span>
                  </div>

                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    Capacity: <strong>{t.capacityQ}q</strong> · Route: {t.route}
                  </p>

                  <SourceBadge source={t.source} updatedAt={t.updatedAt} cached={!online} />

                  {isApproved && (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-2 text-[11px] font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>This vehicle is accepted by Admin and visible to farmers in the Transportation Marketplace.</span>
                    </div>
                  )}

                  {isPending && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 p-2 text-[11px] font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>Submitted for Admin verification. Once approved, it will automatically publish to all farmers.</span>
                    </div>
                  )}

                  <div className="mt-3 flex gap-2 pt-2 border-t dark:border-stone-800">
                    <Button variant="ghost" className="text-xs" onClick={() => toggle(t.id)}>
                      {t.available ? 'Set unavailable' : 'Set available'}
                    </Button>
                    <Button variant="danger" className="text-xs" onClick={() => remove(t.id)}>
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export function TransporterBookings() {
  return <TransporterHome />
}

export function TransporterEarnings() {
  const rows = [
    { week: 'W1', v: 12000 },
    { week: 'W2', v: 15400 },
    { week: 'W3', v: 9800 },
    { week: 'W4', v: 17200 },
  ]
  return (
    <div>
      <PageTitle title="Earnings summary" subtitle="Demo weekly cartage." />
      <Card>
        {rows.map((r) => (
          <div key={r.week} className="flex justify-between py-1 border-b dark:border-stone-800 text-xs">
            <span>{r.week}</span>
            <span className="font-bold">₹{r.v.toLocaleString('en-IN')}</span>
          </div>
        ))}
      </Card>
    </div>
  )
}
