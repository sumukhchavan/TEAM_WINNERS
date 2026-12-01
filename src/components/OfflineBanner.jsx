/**
 * OfflineBanner.jsx
 * Always-readable banner. Uses CSS tokens → never invisible.
 */
import { WifiOff } from 'lucide-react'
import { useApp } from '../context/AppContext'

export default function OfflineBanner() {
  const { online, cachedAt, t, forceOffline, setForceOffline } = useApp()
  const time = cachedAt ? new Date(cachedAt).toLocaleString() : '—'

  return (
    <div
      className="ks-offline-bar flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm"
      style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}
    >
      {/* Status dot + label */}
      <div className="flex items-center gap-2">
        <span
          className="h-2.5 w-2.5 rounded-full flex-shrink-0"
          style={{ background: online ? 'var(--success)' : 'var(--warning)' }}
          aria-hidden
        />
        {online ? (
          <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
            {t('online')}
          </span>
        ) : (
          <span
            className="flex items-center gap-1.5 font-semibold"
            style={{ color: 'var(--warning)' }}
          >
            <WifiOff className="h-4 w-4" />
            {t('offlineBanner', { time })}
          </span>
        )}
      </div>

      {/* Demo Offline toggle */}
      <label className="flex items-center gap-2 cursor-pointer select-none">
        <span
          className="text-xs font-semibold"
          style={{ color: 'var(--text-secondary)' }}
        >
          Demo {t('offline')}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={forceOffline}
          onClick={() => setForceOffline(!forceOffline)}
          className="relative h-6 w-11 rounded-full transition-all duration-200 focus-visible:ring-2"
          style={{
            background: forceOffline ? 'var(--warning)' : 'var(--primary)',
          }}
          aria-label={forceOffline ? 'Disable offline mode' : 'Enable offline mode'}
        >
          <span
            className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200"
            style={{ left: forceOffline ? '1.375rem' : '0.125rem' }}
          />
        </button>
      </label>
    </div>
  )
}
