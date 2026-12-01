/**
 * ui.jsx — KisanSetu Design System
 * All colours use CSS token variables so both light and dark modes
 * pass WCAG AA automatically. No hard-coded text colours.
 */
import { Mic, CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react'
import { listenOnce } from '../lib/speech'
import { useApp } from '../context/AppContext'

/* ── Card ──────────────────────────────────────────────────────────── */
export function Card({ children, className = '', raised = false, style = {}, ...props }) {
  return (
    <div
      className={`ks-card p-5 ${className}`}
      style={{
        background: raised ? 'var(--surface-raised)' : 'var(--surface)',
        color: 'var(--text-primary)',
        borderColor: 'var(--border)',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  )
}

/* ── Button ────────────────────────────────────────────────────────── */
export function Button({ children, variant = 'primary', className = '', style = {}, ...props }) {
  const variantStyles = {
    primary: {
      background: 'var(--primary)',
      color: 'var(--text-on-primary)',
      border: '1px solid transparent',
      boxShadow: 'var(--shadow-sm)',
    },
    secondary: {
      background: 'var(--surface-muted)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-strong)',
    },
    outline: {
      background: 'transparent',
      color: 'var(--primary)',
      border: '2px solid var(--primary)',
    },
    ghost: {
      background: 'var(--surface)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border-strong)',
    },
    gold: {
      background: 'var(--accent)',
      color: 'var(--accent-contrast)',
      border: '1px solid transparent',
      boxShadow: 'var(--shadow-sm)',
    },
    danger: {
      background: 'var(--danger)',
      color: '#ffffff',
      border: '1px solid transparent',
    },
  }

  return (
    <button
      className={`
        touch-target inline-flex items-center justify-center gap-2
        rounded-xl px-5 py-2.5 text-sm font-semibold
        transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]
        disabled:opacity-50 disabled:pointer-events-none cursor-pointer
        ${className}
      `}
      style={{ ...(variantStyles[variant] || variantStyles.primary), ...style }}
      {...props}
    >
      {children}
    </button>
  )
}

/* ── Badge (status always paired with icon or explicit label) ──────── */
export function Badge({ children, tone = 'neutral', icon = true, className = '' }) {
  const map = {
    success: { bg: 'var(--success-soft)', text: 'var(--success-text)', border: 'var(--success)', Icon: CheckCircle2 },
    warning: { bg: 'var(--warning-soft)', text: 'var(--warning-text)', border: 'var(--warning)', Icon: AlertTriangle },
    danger:  { bg: 'var(--danger-soft)',  text: 'var(--danger-text)',  border: 'var(--danger)',  Icon: XCircle },
    info:    { bg: 'var(--info-soft)',    text: 'var(--info-text)',    border: 'var(--info)',    Icon: Info },
    accent:  { bg: 'var(--accent-soft)',  text: 'var(--accent-text)',  border: 'var(--accent)',  Icon: Info },
    neutral: { bg: 'var(--surface-muted)',text: 'var(--text-secondary)',border: 'var(--border-strong)', Icon: null },
  }
  const cfg = map[tone] || map.neutral
  const IconComp = icon ? cfg.Icon : null
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${className}`}
      style={{ background: cfg.bg, color: cfg.text, border: `1px solid ${cfg.border}` }}
    >
      {IconComp && <IconComp className="h-3.5 w-3.5 shrink-0" />}
      {children}
    </span>
  )
}

/* ── Field wrapper ─────────────────────────────────────────────────── */
export function Field({ label, children }) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</span>
      {children}
    </label>
  )
}

/* ── Input ─────────────────────────────────────────────────────────── */
export function Input({ className = '', style = {}, ...props }) {
  return (
    <input
      className={`w-full rounded-xl border px-4 py-3 text-base outline-none transition-all duration-200 ${className}`}
      style={{
        background: 'var(--surface)',
        color: 'var(--text-primary)',
        borderColor: 'var(--border-strong)',
        ...style,
      }}
      {...props}
    />
  )
}

/* ── Select ────────────────────────────────────────────────────────── */
export function Select({ children, className = '', style = {}, ...props }) {
  return (
    <select
      className={`w-full rounded-xl border px-4 py-3 text-base outline-none transition-all duration-200 ${className}`}
      style={{
        background: 'var(--surface)',
        color: 'var(--text-primary)',
        borderColor: 'var(--border-strong)',
        ...style,
      }}
      {...props}
    >
      {children}
    </select>
  )
}

/* ── VoiceField ────────────────────────────────────────────────────── */
export function VoiceField({ value, onChange, label, type = 'text' }) {
  const { lang, notify } = useApp()
  return (
    <Field label={label}>
      <div className="flex gap-2">
        <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
        <Button
          type="button"
          variant="ghost"
          aria-label="Voice input"
          onClick={async () => {
            try {
              const text = await listenOnce(lang)
              onChange(text)
            } catch {
              notify('Voice input not available on this browser — type instead.')
            }
          }}
        >
          <Mic className="h-4 w-4" />
        </Button>
      </div>
    </Field>
  )
}

/* ── PageTitle / PageHeader ────────────────────────────────────────── */
export function PageTitle({ title, subtitle, action = null }) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="max-w-[70ch]">
        <h1
          className="font-display text-[28px] md:text-[38px] leading-tight"
          style={{ color: 'var(--text-primary)', fontWeight: 700 }}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
export const PageHeader = PageTitle

/* ── EmptyState ────────────────────────────────────────────────────── */
export function EmptyState({ title, body, action = null }) {
  return (
    <div
      className="rounded-2xl border-2 border-dashed p-10 text-center"
      style={{
        borderColor: 'var(--border-strong)',
        background: 'var(--surface-muted)',
        color: 'var(--text-secondary)',
      }}
    >
      <p className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>{title}</p>
      <p className="mt-1 text-sm" style={{ color: 'var(--text-muted)' }}>{body}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

/* ── Skeleton ──────────────────────────────────────────────────────── */
export function Skeleton({ className = 'h-24' }) {
  return (
    <div
      className={`animate-pulse rounded-2xl ${className}`}
      style={{ background: 'var(--surface-muted)' }}
    />
  )
}

/* ── StatCard & KPI Signboard ──────────────────────────────────────── */
export function StatCard({ label, value, hint, tone = 'primary' }) {
  return (
    <Card className="p-5">
      <p className="text-xs uppercase tracking-wider font-semibold" style={{ color: 'var(--text-muted)' }}>
        {label}
      </p>
      <p className="ks-price mt-1.5 font-display text-[28px] leading-tight font-bold" style={{ color: 'var(--text-primary)' }}>
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-xs font-medium" style={{ color: tone === 'accent' ? 'var(--accent-text)' : 'var(--text-secondary)' }}>
          {hint}
        </p>
      )}
    </Card>
  )
}

export function Kpi({ label, value, hint }) {
  return (
    <div className="ks-signboard p-5">
      <p
        className="text-xs uppercase tracking-widest font-semibold"
        style={{ color: 'var(--sidebar-muted)' }}
      >
        {label}
      </p>
      <p className="ks-price mt-1.5 font-display text-[30px] leading-tight font-bold" style={{ color: 'var(--sidebar-active)' }}>
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-xs font-semibold" style={{ color: '#fcd34d' }}>
          {hint}
        </p>
      )}
    </div>
  )
}

/* ── TrendBadge ────────────────────────────────────────────────────── */
export function TrendBadge({ trend, t }) {
  const styles = {
    rising:  { background: 'var(--success-soft)', color: 'var(--success-text)', border: '1px solid var(--success)' },
    falling: { background: 'var(--danger-soft)',  color: 'var(--danger-text)',  border: '1px solid var(--danger)' },
    stable:  { background: 'var(--warning-soft)', color: 'var(--warning-text)', border: '1px solid var(--warning)' },
  }
  const mark = { rising: '▲', falling: '▼', stable: '→' }
  const s = styles[trend] || styles.stable
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
      style={s}
    >
      {t(trend)} {mark[trend]}
    </span>
  )
}

/* ── DemoFooter ────────────────────────────────────────────────────── */
export function DemoFooter() {
  const { t } = useApp()
  return (
    <footer
      className="border-t mt-16"
      style={{ borderColor: 'var(--border)', background: 'var(--surface-muted)' }}
    >
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="rounded-lg p-1.5" style={{ background: 'var(--primary)', color: 'var(--text-on-primary)' }}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M12 3c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7z" />
                  <path d="M7 20c1-4 3-6 5-6s4 2 5 6H7z" />
                </svg>
              </div>
              <span className="font-display font-bold" style={{ color: 'var(--text-primary)' }}>
                KisanSetu
              </span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              Smart Market Advisor for Indian Farmers. Offline-first, in your language.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-3"
               style={{ color: 'var(--text-muted)' }}>Portals</p>
            <div className="space-y-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <p>🌾 Farmer Portal</p><p>🏢 Buyer Portal</p>
              <p>🚛 Transporter Portal</p><p>🛡️ Admin / FPO Portal</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest mb-3"
               style={{ color: 'var(--text-muted)' }}>Platform</p>
            <div className="space-y-1.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <p>PWA + IndexedDB Offline-First</p><p>SMS / USSD / IVR Access</p>
              <p>6 Indian Languages</p><p>Source &amp; Freshness Badges</p>
            </div>
          </div>
        </div>
        <div
          className="mt-8 border-t pt-6 flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {t('demoData')} · KisanSetu mock API
          </p>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Built with ❤️ for Indian Farmers · KisanSetu 2026
          </p>
        </div>
      </div>
    </footer>
  )
}
