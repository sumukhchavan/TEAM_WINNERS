import { motion, useInView } from 'framer-motion'
import {
  ArrowRight,
  Compass,
  CheckCircle2,
  Layers,
  Sparkles,
  TrendingUp,
  Wifi,
  Globe,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LanguageSwitcher from '../components/LanguageSwitcher'
import OfflineBanner from '../components/OfflineBanner'
import { Button, DemoFooter } from '../components/ui'
import { useApp } from '../context/AppContext'
import KarnatakaExplorer from './KarnatakaExplorer'

/* ── Animated counter ──────────────────────────────────────────────── */
function Counter({ to, suffix = '' }) {
  const [n, setN] = useState(0)
  const ref = useRef(null)
  const vis = useInView(ref, { once: true })
  useEffect(() => {
    if (!vis) return
    const start = performance.now()
    const tick = (t) => {
      const p = Math.min(1, (t - start) / 1200)
      const ease = 1 - Math.pow(1 - p, 3)
      setN(Math.round(to * ease))
      if (p < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [vis, to])
  return (
    <span ref={ref} className="font-display text-4xl font-bold">
      {n.toLocaleString('en-IN')}{suffix}
    </span>
  )
}

/* ── Floating leaf background particles ────────────────────────────── */
function FloatingLeaves() {
  const leaves = [
    { top: '8%',  left: '5%',  delay: '0s',    dur: '7s',  size: 18 },
    { top: '20%', left: '90%', delay: '1.5s',  dur: '9s',  size: 14 },
    { top: '55%', left: '3%',  delay: '3s',    dur: '8s',  size: 20 },
    { top: '70%', left: '88%', delay: '0.5s',  dur: '11s', size: 12 },
    { top: '35%', left: '95%', delay: '2.5s',  dur: '6s',  size: 16 },
    { top: '85%', left: '15%', delay: '4s',    dur: '10s', size: 10 },
  ]
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {leaves.map((l, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: l.top,
            left: l.left,
            animationDelay: l.delay,
            animationDuration: l.dur,
            animation: `float-leaf ${l.dur} ease-in-out infinite`,
            opacity: 0.18,
          }}
        >
          <svg width={l.size} height={l.size} viewBox="0 0 24 24" fill="#1a6b4a">
            <path d="M12 3c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7z" />
            <path d="M7 20c1-4 3-6 5-6s4 2 5 6H7z" />
          </svg>
        </div>
      ))}
      {/* Pollen particles */}
      {[...Array(5)].map((_, i) => (
        <div
          key={`p${i}`}
          style={{
            position: 'absolute',
            top: `${20 + i * 15}%`,
            left: `${10 + i * 18}%`,
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: '#e8a000',
            opacity: 0.15,
            animation: `pollen-float ${5 + i}s ease-in-out infinite`,
            animationDelay: `${i * 0.8}s`,
          }}
        />
      ))}
    </div>
  )
}

const roles = [
  {
    id: 'farmer',
    name: 'Farmer Portal',
    emoji: '🌾',
    desc: 'Live APMC rates, Best-Market ranking by net profit, 10-option Sell Advisor, WhatsApp inquiry, pooling',
    gradient: 'linear-gradient(135deg, #083526 0%, #1a6b4a 100%)',
    accent: '#4da67c',
    demoUser: 'Balwinder Singh (Karnal / KA)',
  },
  {
    id: 'buyer',
    name: 'Buyer Portal',
    emoji: '🏢',
    desc: 'Post requirements, procure direct from farmers & pools, weather rain alerts, deals ledger',
    gradient: 'linear-gradient(135deg, #6e4100 0%, #9a5b00 100%)',
    accent: '#e8a000',
    demoUser: 'Green Valley Traders',
  },
  {
    id: 'transporter',
    name: 'Transporter Portal',
    emoji: '🚛',
    desc: 'Fleet registration with image, booking management, route pricing, weekly earnings',
    gradient: 'linear-gradient(135deg, #064a5a 0%, #0b6e8a 100%)',
    accent: '#4db8d4',
    demoUser: 'Ramesh Logistics',
  },
  {
    id: 'admin',
    name: 'Admin / FPO Portal',
    emoji: '🛡️',
    desc: 'Verify users & crowd data, CSV rate upload, MSP table, 160c SMS templates, stale monitor',
    gradient: 'linear-gradient(135deg, #18226a 0%, #26337a 100%)',
    accent: '#8899e8',
    demoUser: 'Official / FPO Desk',
  },
]

const features = [
  { icon: TrendingUp, title: 'Net Profit First',   desc: 'Ranks markets by true take-home cash after freight & mandi fees' },
  { icon: Wifi,       title: 'Offline-First PWA',  desc: 'Full functionality even with no internet via IndexedDB caching' },
  { icon: Globe,      title: '6 Languages',         desc: 'English, Hindi, Marathi, Punjabi, Tamil, Telugu native support' },
  { icon: Sparkles,   title: 'SMS / USSD / IVR',   desc: 'Feature phones get identical market intelligence via 160-char SMS' },
]

export default function Landing() {
  const { t, dark, setDark, data } = useApp()
  const nav = useNavigate()
  const [activeTab, setActiveTab] = useState('portals')
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  /* Cursor glow */
  useEffect(() => {
    const el = document.getElementById('ks-cursor-glow')
    if (!el) return
    const move = (e) => {
      el.style.left = e.clientX + 'px'
      el.style.top  = e.clientY + 'px'
    }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [])

  const handleQuickEnter = (roleId) => {
    nav(`/login/${roleId}`)
  }

  return (
    <div className="ks-gradient min-h-svh relative overflow-x-hidden">
      {/* Cursor glow */}
      <div id="ks-cursor-glow" aria-hidden />

      <OfflineBanner />

      {/* ── Sticky Navbar ─────────────────────────────────────────────── */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'ks-navbar-scroll'
            : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl p-2 shadow-md" style={{ background: 'var(--primary)', color: 'var(--text-on-primary)' }}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <path d="M12 3c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7z" />
                <path d="M7 20c1-4 3-6 5-6s4 2 5 6H7z" />
              </svg>
            </div>
            <div>
              <p className="font-display text-xl font-bold" style={{ color: 'var(--text-primary)' }}>KisanSetu</p>
              <p className="text-xs leading-tight" style={{ color: 'var(--text-muted)' }}>{t('tagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              onClick={() => setDark(!dark)}
              className="touch-target rounded-xl border px-3 py-2 text-xs font-semibold transition-all"
              style={{
                background: 'var(--surface)',
                color: 'var(--text-primary)',
                borderColor: 'var(--border-strong)',
              }}
            >
              {dark ? '☀️ Light' : '🌙 Dark'}
            </button>
          </div>
        </div>
      </header>

      {/* ── Hero Section ──────────────────────────────────────────────── */}
      <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
        <FloatingLeaves />

        <div className="relative z-10">
          <motion.span
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold"
            style={{ background: 'var(--primary-soft)', color: 'var(--text-primary)', borderColor: 'var(--border-strong)' }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} /> Hackathon Problem A4 · Smart Market Advisor
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="mt-4 font-display text-[42px] leading-[1.1] md:text-[58px]"
            style={{ color: 'var(--text-primary)', fontWeight: 900 }}
          >
            {t('landing.heroTitle')}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mt-5 text-[17px] leading-relaxed font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            {t('landing.heroSub')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-7 flex flex-wrap gap-3"
          >
            <Link to="/farmer/register">
              <Button className="rounded-2xl px-6 py-3 text-sm font-bold shadow-lg">
                {t('landing.ctaFarmer')} <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/login/farmer">
              <Button variant="ghost" className="rounded-2xl px-6 py-3 font-bold">Farmer Login</Button>
            </Link>
            <Button
              variant="ghost"
              onClick={() => setActiveTab('karnataka')}
              className="rounded-2xl px-6 py-3 font-bold"
            >
              <Compass className="h-4 w-4" /> Karnataka Explorer
            </Button>
          </motion.div>

          <p className="mt-5 text-xs" style={{ color: 'var(--text-muted)' }}>
            {t('demoData')} · PWA &amp; IndexedDB Offline-Ready
          </p>
        </div>

        {/* Hero Visual Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.7, ease: 'easeOut' }}
          className="relative z-10"
        >
          <div className="glass overflow-hidden rounded-3xl p-6 shadow-2xl">
            {/* Inner dark card */}
            <div
              className="overflow-hidden rounded-2xl p-5 text-white"
              style={{ background: 'linear-gradient(135deg, #083526 0%, #155a3c 60%, #1a6b4a 100%)' }}
            >
              <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3 text-xs">
                <span className="opacity-90">🌾 Wheat / Tomato (Karnal &amp; KA Mandis)</span>
                <span className="rounded-full bg-[#e8a000] px-2.5 py-0.5 text-[10px] font-bold text-[#1a1300]">
                  Best Choice: Net Profit ✓
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-white/80">Local APMC</p>
                  <p className="font-display text-2xl font-bold mt-1">₹2,450/q</p>
                  <p className="text-[10px] text-[#86efac] mt-0.5">↑ Rising</p>
                </div>
                <div className="rounded-xl bg-white/10 p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-white/80">Transport</p>
                  <p className="font-display text-2xl font-bold mt-1">₹18/q</p>
                  <p className="text-[10px] text-white/70 mt-0.5">Shared Truck</p>
                </div>
                <div className="rounded-xl border border-[#4da67c]/40 bg-[#4da67c]/20 p-3">
                  <p className="text-[9px] font-semibold uppercase tracking-widest text-[#b4f0cc] opacity-80">Net Profit</p>
                  <p className="font-display text-2xl font-bold text-[#e8a000] mt-1">₹2,428/q</p>
                  <p className="text-[10px] text-[#b4f0cc] mt-0.5">+₹48/q Δ</p>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-black/30 p-3 font-mono text-[11px] text-[#4da67c]">
                <span className="block text-[9px] uppercase tracking-widest text-white/40 mb-1">Feature-Phone SMS / 160c</span>
                Wheat Karnal ₹2,450/q ↑ (Agmarknet, 2h ago). Best: Ludhiana. Sell in 2 days.
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--primary)' }}>
                <CheckCircle2 className="h-4 w-4" /> Source: Agmarknet · Updated 2 hrs ago
              </span>
              <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                    style={{ background: 'var(--primary)', color: '#ffffff' }}>
                📶 Cached &amp; Offline Capable
              </span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ── Animated Stats Strip ───────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-3xl px-6 py-8 text-white shadow-2xl"
          style={{ background: 'linear-gradient(135deg, #083526 0%, #1a6b4a 60%, #2d8a60 100%)' }}
        >
          {/* Background shimmer */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{ background: 'radial-gradient(ellipse 60% 60% at 80% 50%, rgba(232,160,0,0.4), transparent)' }}
          />
          <div className="relative grid grid-cols-2 gap-6 md:grid-cols-4">
            {[
              { value: data?.stats?.farmers || 1284, suffix: '+', label: t('landing.statsFarmers') },
              { value: 16,    suffix: '',  label: 'APMC Mandis Tracked' },
              { value: 7,     suffix: '',  label: 'Languages Supported' },
              { value: data?.stats?.smsSent || 18740, suffix: '', label: 'SMS Alerts Sent' },
            ].map((s, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
              >
                <Counter to={s.value} suffix={s.suffix} />
                <p className="mt-1 text-xs text-white/70 leading-snug">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Feature Highlights ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              viewport={{ once: true }}
              className="ks-card p-5 hover:scale-[1.02] transition-transform"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf5ef] text-[#1a6b4a]">
                <f.icon className="h-5 w-5" />
              </div>
              <p className="font-display font-bold text-[#1c2e22] dark:text-[#d4edd9] text-[15px]">{f.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#4d6b58] dark:text-[#7ab394]">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Tab Nav ────────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pt-6">
        <div className="flex items-center gap-2 border-b border-[#1a6b4a]/12 pb-3 dark:border-white/10">
          <button
            onClick={() => setActiveTab('portals')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all ${
              activeTab === 'portals'
                ? 'bg-[#1a6b4a] text-white shadow-md'
                : 'bg-[#eaf5ef] text-[#1c2e22] hover:bg-[#d4eedd] dark:bg-[#0d4a32]/30 dark:text-[#d4edd9]'
            }`}
          >
            <Layers className="h-4 w-4" /> Four Ecosystem Portals
          </button>
          <button
            onClick={() => setActiveTab('karnataka')}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all ${
              activeTab === 'karnataka'
                ? 'bg-[#1a6b4a] text-white shadow-md'
                : 'bg-[#eaf5ef] text-[#1c2e22] hover:bg-[#d4eedd] dark:bg-[#0d4a32]/30 dark:text-[#d4edd9]'
            }`}
          >
            <Compass className="h-4 w-4" /> Karnataka 31-District Explorer
          </button>
        </div>
      </section>

      {/* ── Portals Grid ───────────────────────────────────────────────── */}
      {activeTab === 'portals' && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <h2 className="font-display text-2xl font-bold text-[#0d4a32] dark:text-[#c8e8d6]">
              Four Specialized Ecosystem Portals
            </h2>
            <p className="text-xs text-[#4d6b58] dark:text-[#7ab394] mt-1">
              Protected role-based routing with custom accent color themes
            </p>
          </motion.div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {roles.map((r, i) => (
              <motion.div
                key={r.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                viewport={{ once: true }}
                className="group relative overflow-hidden rounded-3xl p-6 text-white flex flex-col justify-between shadow-xl hover:-translate-y-2 transition-all duration-300"
                style={{ background: r.gradient }}
              >
                {/* Shimmer on hover */}
                <div
                  aria-hidden
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  style={{ background: `radial-gradient(ellipse 70% 60% at 80% 20%, ${r.accent}30, transparent)` }}
                />
                <div className="relative">
                  <span className="text-3xl">{r.emoji}</span>
                  <p className="font-display text-xl font-bold mt-2">{r.name}</p>
                  <p className="mt-1 text-[11px] opacity-60 font-mono">Demo: {r.demoUser}</p>
                  <p className="mt-3 text-xs leading-relaxed opacity-85">{r.desc}</p>
                </div>
                <div className="relative mt-5 flex gap-2">
                  <Link
                    to={`/login/${r.id}`}
                    className="flex-1 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#1c2e22] shadow hover:bg-white/90 transition-all text-center"
                  >
                    Login with OTP →
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {activeTab === 'karnataka' && (
        <section className="mx-auto max-w-6xl px-4 py-8">
          <KarnatakaExplorer />
        </section>
      )}

      <DemoFooter />
    </div>
  )
}
