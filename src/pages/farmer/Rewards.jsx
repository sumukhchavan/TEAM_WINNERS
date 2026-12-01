/**
 * Rewards.jsx — Eye-Catching Farmer Rewards & Loyalty Hub
 * All colours use semantic theme tokens for crisp Light & Dark mode contrast.
 */
import { useState } from 'react'
import { motion } from 'framer-motion'
import { Trophy, Gift, Star, History, CheckCircle2, Sparkles, Flame, Ticket } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { Card, Button, PageTitle, Kpi, Badge } from '../../components/ui'

const POINT_RULES = [
  { action: 'Registration Complete', points: 50, icon: '📝', earned: true },
  { action: 'First Produce Listed', points: 20, icon: '📦', earned: true },
  { action: 'Profile Photo Added', points: 10, icon: '📷', earned: false },
  { action: 'Successful Transaction', points: 100, icon: '🤝', earned: true },
  { action: 'Accurate Product Info', points: 15, icon: '✅', earned: true },
  { action: 'Invite Another Farmer', points: 50, icon: '👥', earned: false },
  { action: 'Monthly Active User', points: 30, icon: '📅', earned: true },
  { action: 'Bid Accepted', points: 100, icon: '🏆', earned: false },
  { action: '5-Star Buyer Review', points: 25, icon: '⭐', earned: false },
  { action: 'Complete KYC Verification', points: 75, icon: '🪪', earned: false },
]

const POINT_HISTORY = [
  { id: 'ph-1', action: 'Registration Complete', points: 50, date: '2026-11-01', type: 'earned' },
  { id: 'ph-2', action: 'First Produce Listed', points: 20, date: '2026-11-05', type: 'earned' },
  { id: 'ph-3', action: 'Monthly Active User', points: 30, date: '2026-11-15', type: 'earned' },
  { id: 'ph-4', action: 'Successful Transaction', points: 100, date: '2026-11-20', type: 'earned' },
  { id: 'ph-5', action: 'Accurate Product Info', points: 15, date: '2026-11-22', type: 'earned' },
  { id: 'ph-6', action: 'Redeemed: Seeds Discount', points: -50, date: '2026-11-25', type: 'redeemed' },
]

const REWARDS_CATALOG = [
  { id: 'rw-1', name: 'Hybrid Tomato Seeds (500g)', points: 50, originalPrice: 450, discountPrice: 250, photo: '/images/equipment/eq-4.jpg', category: 'Seeds' },
  { id: 'rw-2', name: 'DAP Fertilizer (5kg)', points: 75, originalPrice: 680, discountPrice: 400, photo: '/images/equipment/eq-5.jpg', category: 'Fertilizer' },
  { id: 'rw-3', name: 'Knapsack Sprayer Discount', points: 100, originalPrice: 2800, discountPrice: 1850, photo: '/images/equipment/eq-3.jpg', category: 'Tools' },
  { id: 'rw-4', name: 'Neem Oil Pesticide (1L)', points: 40, originalPrice: 350, discountPrice: 200, photo: '/images/equipment/eq-8.jpg', category: 'Pesticide' },
  { id: 'rw-5', name: 'Drip Irrigation Kit Voucher', points: 150, originalPrice: 2500, discountPrice: 1500, photo: '/images/equipment/eq-6.jpg', category: 'Equipment' },
  { id: 'rw-6', name: 'Digital Soil Testing Kit', points: 120, originalPrice: 3500, discountPrice: 2400, photo: '/images/equipment/eq-7.jpg', category: 'Tools' },
]

function TierHero({ points, available }) {
  const tiers = [
    { name: 'Bronze Farmer', min: 0, max: 199, icon: '🥉', gradient: 'linear-gradient(135deg, #6b3b12 0%, #9a5b1e 100%)' },
    { name: 'Silver Farmer', min: 200, max: 499, icon: '🥈', gradient: 'linear-gradient(135deg, #0b4c35 0%, #176646 55%, #2d9366 100%)' },
    { name: 'Gold Farmer', min: 500, max: 999, icon: '🥇', gradient: 'linear-gradient(135deg, #7a4900 0%, #c47b00 60%, #e69d00 100%)' },
    { name: 'Platinum Farmer', min: 1000, max: Infinity, icon: '💎', gradient: 'linear-gradient(135deg, #1b285e 0%, #2d4299 100%)' },
  ]
  const tier = tiers.find(t => points >= t.min && points <= t.max) || tiers[0]
  const nextTier = tiers.find(t => t.min > points)
  const progress = nextTier ? Math.min(100, Math.round(((points - tier.min) / (nextTier.min - tier.min)) * 100)) : 100

  return (
    <div
      className="relative overflow-hidden rounded-3xl p-6 md:p-8 shadow-xl border"
      style={{ background: tier.gradient, color: '#ffffff', borderColor: 'rgba(255,255,255,0.18)' }}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 text-[110px] opacity-15 select-none">
        {tier.icon}
      </div>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur">
            <Flame className="h-3.5 w-3.5 text-amber-300" />
            7-Day Active Streak · +15% Bonus Points
          </div>
          <h2 className="font-display text-3xl md:text-4xl font-bold text-white">
            {tier.icon} {tier.name}
          </h2>
          <p className="text-sm text-white/85">
            You have <strong className="text-amber-300 text-base">{available} redeemable points</strong> ready for seeds, fertilizers, and farm tools!
          </p>
        </div>

        <div className="rounded-2xl bg-black/25 backdrop-blur px-5 py-4 text-center min-w-[160px] border border-white/15">
          <p className="text-xs uppercase tracking-widest text-white/75 font-semibold">Lifetime Score</p>
          <p className="font-display text-4xl font-extrabold text-amber-300 mt-1 ks-price">{points}</p>
          <p className="text-xs text-white/80 mt-0.5">pts earned</p>
        </div>
      </div>

      {nextTier && (
        <div className="relative z-10 mt-6">
          <div className="flex justify-between text-xs font-semibold text-white/85 mb-1.5">
            <span>{tier.name} ({tier.min} pts)</span>
            <span>{nextTier.name} ({nextTier.min} pts) — {nextTier.min - points} pts to go!</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-black/30 p-0.5">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #fcd34d 0%, #ffffff 100%)' }}
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.9, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

export default function Rewards() {
  const { data, notify } = useApp()
  const [tab, setTab] = useState('overview')
  const [history, setHistory] = useState(POINT_HISTORY)
  const [vouchers, setVouchers] = useState([])

  const totalPoints = (data?.farmerPoints || 0) + 215
  const redeemed = history.filter(h => h.type === 'redeemed').reduce((s, h) => s + Math.abs(h.points), 0)
  const available = Math.max(0, totalPoints - redeemed)

  const redeem = (item) => {
    if (available < item.points) {
      notify('⚠️ Not enough points! Earn more by listing produce and completing deals.')
      return
    }
    const code = `KS-${item.id.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`
    setHistory(prev => [{
      id: `ph-${Date.now()}`,
      action: `Redeemed: ${item.name} (${code})`,
      points: -item.points,
      date: new Date().toISOString().slice(0, 10),
      type: 'redeemed',
    }, ...prev])
    setVouchers(prev => [{ code, name: item.name, discount: item.originalPrice - item.discountPrice }, ...prev])
    notify(`🎁 Redeemed ${item.name}! Voucher: ${code}`)
  }

  const tabs = [
    { id: 'overview', label: 'Overview', Icon: Trophy },
    { id: 'earn', label: 'Earn Points', Icon: Star },
    { id: 'redeem', label: 'Redeem Rewards', Icon: Gift },
    { id: 'history', label: 'History', Icon: History },
  ]

  return (
    <div className="space-y-6">
      <PageTitle
        title="🌟 Farmer Rewards & Loyalty"
        subtitle="Earn points for every crop listing, quality scan, and trade. Redeem for real discounts in the Equipment Shop!"
      />

      <TierHero points={totalPoints} available={available} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Total Earned" value={totalPoints} hint="All-time points" />
        <Kpi label="Available" value={available} hint="Ready to redeem" />
        <Kpi label="Redeemed" value={redeemed} hint="Points spent" />
        <Kpi label="Vouchers" value={vouchers.length} hint="Active coupons" />
      </div>

      {/* Active Vouchers */}
      {vouchers.length > 0 && (
        <Card style={{ background: 'var(--success-soft)', borderColor: 'var(--success)' }} className="border-2">
          <p className="font-display font-bold text-sm mb-2 flex items-center gap-2" style={{ color: 'var(--success-text)' }}>
            <Ticket className="h-4 w-4" /> Your Unlocked Discount Vouchers
          </p>
          <div className="flex flex-wrap gap-2">
            {vouchers.map(v => (
              <Badge key={v.code} tone="success">
                {v.code} · Save ₹{v.discount} on {v.name}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, Icon }) => (
          <Button
            key={id}
            variant={tab === id ? 'primary' : 'secondary'}
            onClick={() => setTab(id)}
            className="text-xs py-2"
          >
            <Icon className="h-4 w-4" /> {label}
          </Button>
        ))}
      </div>

      {/* Overview & Redeem Catalog */}
      {(tab === 'overview' || tab === 'redeem') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Sparkles className="h-5 w-5" style={{ color: 'var(--accent)' }} />
              Redeem for Farm Inputs &amp; Equipment
            </h3>
            <Badge tone="accent">{available} pts available</Badge>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {REWARDS_CATALOG.map(item => {
              const canAfford = available >= item.points
              return (
                <Card key={item.id} className="flex flex-col justify-between overflow-hidden p-0">
                  <div className="h-40 w-full overflow-hidden relative" style={{ background: 'var(--surface-muted)' }}>
                    <img src={item.photo} alt={item.name} className="h-full w-full object-cover transition-transform duration-300 hover:scale-105" />
                    <span className="absolute top-2 left-2 rounded-full px-2.5 py-0.5 text-xs font-bold shadow"
                      style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}>
                      {item.points} pts
                    </span>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <p className="text-xs font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>{item.category}</p>
                      <h4 className="font-display text-base font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{item.name}</h4>
                      <div className="mt-2 flex items-baseline gap-2">
                        <span className="font-display text-xl font-bold ks-price" style={{ color: 'var(--primary)' }}>
                          ₹{item.discountPrice}
                        </span>
                        <span className="text-xs line-through" style={{ color: 'var(--text-muted)' }}>
                          ₹{item.originalPrice}
                        </span>
                        <Badge tone="success" icon={false}>Save ₹{item.originalPrice - item.discountPrice}</Badge>
                      </div>
                    </div>
                    <Button
                      onClick={() => redeem(item)}
                      disabled={!canAfford}
                      variant={canAfford ? 'primary' : 'secondary'}
                      className="w-full text-xs"
                    >
                      <Gift className="h-4 w-4" />
                      {canAfford ? `Redeem for ${item.points} pts` : `Need ${item.points - available} more pts`}
                    </Button>
                  </div>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {/* Earn Points */}
      {tab === 'earn' && (
        <Card className="space-y-3">
          <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            ⭐ How to Earn More Points
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {POINT_RULES.map(r => (
              <div key={r.action} className="flex items-center justify-between rounded-xl border p-3"
                style={{
                  background: r.earned ? 'var(--success-soft)' : 'var(--surface-muted)',
                  borderColor: r.earned ? 'var(--success)' : 'var(--border)',
                }}>
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{r.icon}</span>
                  <div>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{r.action}</p>
                    <p className="text-xs font-bold" style={{ color: 'var(--accent-text)' }}>+{r.points} pts</p>
                  </div>
                </div>
                {r.earned ? (
                  <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" /> Earned</Badge>
                ) : (
                  <Badge tone="neutral" icon={false}>Pending</Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* History */}
      {tab === 'history' && (
        <Card className="space-y-2.5">
          <h3 className="font-display text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            📜 Points Activity
          </h3>
          {history.map(h => (
            <div key={h.id} className="flex items-center justify-between rounded-xl border p-3"
              style={{ background: 'var(--surface-raised)', borderColor: 'var(--border)' }}>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{h.action}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{h.date}</p>
              </div>
              <span className="font-display text-base font-bold ks-price"
                style={{ color: h.points > 0 ? 'var(--success-text)' : 'var(--danger-text)' }}>
                {h.points > 0 ? `+${h.points}` : h.points} pts
              </span>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}
