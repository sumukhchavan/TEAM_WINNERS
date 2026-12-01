/**
 * SourceBadge.jsx
 * Freshness + source tag. Explicit colours ensure visibility in all themes.
 */
import { freshnessLevel, formatFreshness } from '../lib/freshness'
import { useApp } from '../context/AppContext'

/* Each level: semantic token bg + accessible text */
const STYLES = {
  fresh: { background: 'var(--success-soft)', color: 'var(--success-text)', borderColor: 'var(--success)' },
  aging: { background: 'var(--warning-soft)', color: 'var(--warning-text)', borderColor: 'var(--warning)' },
  stale: { background: 'var(--danger-soft)',  color: 'var(--danger-text)',  borderColor: 'var(--danger)' },
}
const DOT_COLOR = { fresh: 'var(--success)', aging: 'var(--warning)', stale: 'var(--danger)' }

export default function SourceBadge({ source, updatedAt, cached = false, compact = false }) {
  const { t } = useApp()
  const level = freshnessLevel(updatedAt)
  const s = STYLES[level]

  return (
    <span
      className="inline-flex flex-wrap items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-semibold"
      style={s}
      title={level === 'stale' ? t('staleWarn') : `${t('source')}: ${source}`}
    >
      <span aria-hidden style={{ color: DOT_COLOR[level], fontSize: 10 }}>●</span>
      <span>{t('source')}: {source}</span>
      <span aria-hidden>·</span>
      <span>{t('updated')} {formatFreshness(updatedAt, t)}</span>
      {cached && (
        <span
          className="rounded-full px-1.5 font-bold"
          style={{ background: 'rgba(0,0,0,0.12)', color: 'inherit' }}
        >
          {t('cached')}
        </span>
      )}
      {level === 'stale' && !compact && <span>— {t('staleWarn')}</span>}
    </span>
  )
}
