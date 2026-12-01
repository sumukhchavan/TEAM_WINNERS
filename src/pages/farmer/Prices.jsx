/**
 * Prices.jsx — Live Mandi Prices (Agmarknet / data.gov.in)
 * Uses real-time data when VITE_DATAGOV_API_KEY is set.
 * Falls back to seed data when offline or key missing.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Card, PageTitle, Select, TrendBadge } from '../../components/ui'
import { CROPS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { trendFromHistory } from '../../lib/freshness'
import { fetchCropMandiPrices, hasLiveKey } from '../../api/liveData'

export default function FarmerPrices() {
  const { data, t, cropName, lang, online, liveConnected } = useApp()
  const [crop, setCrop] = useState('wheat')

  // Live per-crop fetch state
  const [liveRows, setLiveRows]     = useState(null)
  const [loading,  setLoading]      = useState(false)
  const [error,    setError]        = useState(null)
  const [lastFetchCrop, setLastFetchCrop] = useState(null)

  const fetchLive = useCallback(async (cropId) => {
    if (!hasLiveKey() || !online) return
    setLoading(true)
    setError(null)
    try {
      const rows = await fetchCropMandiPrices(cropId, 100)
      if (rows && rows.length > 0) {
        setLiveRows(rows)
        setLastFetchCrop(cropId)
      } else {
        setError('No live records returned — showing cached data.')
        setLiveRows(null)
      }
    } catch (e) {
      setError('Live fetch failed — showing cached data.')
      setLiveRows(null)
    } finally {
      setLoading(false)
    }
  }, [online])

  // Fetch when crop changes (if key is set and online)
  useEffect(() => {
    if (hasLiveKey() && online) fetchLive(crop)
    else setLiveRows(null)
  }, [crop, online, fetchLive])

  // Active rows: live data takes priority over context seed data
  const contextRows = useMemo(() =>
    (data.mandiPrices || []).filter((p) => p.cropId === crop), [data, crop]
  )
  const rows      = (liveRows && lastFetchCrop === crop) ? liveRows : contextRows
  const isLive    = !!(liveRows && lastFetchCrop === crop && liveRows[0]?.demo === false)
  const totalRecs = rows.length

  const speechPage = `${isLive ? 'Live' : 'Demo'} Mandi Prices for ${cropName(crop)}. Tracking ${totalRecs} APMC markets.`

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div>
          <PageTitle
            title={t('nav.prices')}
            subtitle={
              isLive
                ? `Live Agmarknet data · ${totalRecs} APMCs · Today's arrivals`
                : 'Every price stamped with source and freshness.'
            }
          />
        </div>
        <div className="flex items-center gap-2">
          {/* Live / Demo badge */}
          <span style={{
            fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 999,
            background: isLive ? '#dff0e8' : '#fef3c7',
            color:      isLive ? '#1a5c30' : '#7a5000',
            border:     isLive ? '1px solid #2d7d4660' : '1px solid #c47e0060',
          }}>
            {isLive ? '🟢 Live — Agmarknet' : '🟡 Demo data'}
          </span>
          {hasLiveKey() && online && (
            <button
              onClick={() => fetchLive(crop)}
              disabled={loading}
              style={{
                fontSize: 12, fontWeight: 700, padding: '5px 12px', borderRadius: 999,
                background: 'var(--primary)', color: 'var(--primary-contrast)',
                border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? '⟳ Fetching…' : '↻ Refresh'}
            </button>
          )}
          <ReadAloud label="Mandi Prices" text={speechPage} />
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div style={{
          background: '#fef3c7', color: '#7a5000', border: '1px solid #c47e0050',
          borderRadius: 10, padding: '8px 14px', fontSize: 13, fontWeight: 600, marginBottom: 12,
        }}>
          ⚠ {error}
        </div>
      )}

      {/* Stats bar */}
      {isLive && (
        <div style={{
          background: '#dff0e8', border: '1px solid #2d7d4650', borderRadius: 10,
          padding: '8px 14px', marginBottom: 14, fontSize: 13,
          display: 'flex', gap: 20, flexWrap: 'wrap',
        }}>
          <span style={{ color: '#1a5c30', fontWeight: 700 }}>
            📊 {totalRecs} live APMC records
          </span>
          <span style={{ color: '#1a6b4a' }}>
            ₹{Math.min(...rows.map(r => r.price)).toLocaleString('en-IN')} min →
            ₹{Math.max(...rows.map(r => r.price)).toLocaleString('en-IN')} max
          </span>
          <span style={{ color: '#1a6b4a' }}>
            Avg ₹{Math.round(rows.reduce((s, r) => s + r.price, 0) / rows.length).toLocaleString('en-IN')}/q
          </span>
        </div>
      )}

      {/* Crop selector */}
      <Select value={crop} onChange={(e) => setCrop(e.target.value)}>
        {CROPS.map((c) => (
          <option key={c.id} value={c.id}>{locName(c.name, lang)}</option>
        ))}
      </Select>

      {/* Loading spinner */}
      {loading && (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)', fontWeight: 600 }}>
          ⟳ Fetching live Agmarknet data…
        </div>
      )}

      {/* Price cards */}
      {!loading && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {rows.map((p) => {
            // For live records, use mandiName directly; for seed, look up from mandis
            const mandiName = p.mandiName || data.mandis.find((m) => m.id === p.mandiId)?.name || p.market || p.mandiId
            const tr        = trendFromHistory(p.history)
            const cardSpeech = `${mandiName}. ${cropName(p.cropId)} price: ₹${p.price} per quintal. Trend: ${tr}.`
            return (
              <Card key={p.id}>
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {mandiName}
                    </p>
                    {p.state && (
                      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                        {p.district && `${p.district} · `}{p.state}
                      </p>
                    )}
                    <TrendBadge trend={tr} t={t} />
                  </div>
                  <ReadAloud label={mandiName} text={cardSpeech} />
                </div>

                {/* Modal price */}
                <p className="mt-2 font-display text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>
                  ₹{p.price.toLocaleString('en-IN')}
                  <span className="text-base font-normal" style={{ color: 'var(--text-muted)' }}>/q</span>
                </p>

                {/* Min / Max for live records */}
                {p.minPrice != null && p.maxPrice != null && (
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                    Min ₹{p.minPrice.toLocaleString('en-IN')} · Max ₹{p.maxPrice.toLocaleString('en-IN')}
                  </p>
                )}

                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Demand: {p.demand}
                  {p.arrivalDate && ` · Arrival: ${p.arrivalDate}`}
                  {p.variety && p.variety !== 'Other' && ` · ${p.variety}`}
                </p>

                <div className="mt-2">
                  <SourceBadge source={p.source} updatedAt={p.updatedAt} cached={!online} />
                </div>

                <div className="mt-3 h-28">
                  <ResponsiveContainer>
                    <LineChart data={p.history}>
                      <XAxis dataKey="label" hide />
                      <YAxis hide domain={['dataMin - 20', 'dataMax + 20']} />
                      <Tooltip
                        contentStyle={{
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-primary)',
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                      <Line type="monotone" dataKey="price" stroke="var(--primary)" strokeWidth={2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Table view */}
      {!loading && rows.length > 0 && (
        <div
          className="mt-6 overflow-x-auto rounded-2xl border"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <table className="w-full min-w-[640px] text-left text-sm" style={{ color: 'var(--text-primary)' }}>
            <thead style={{ background: 'var(--surface-2)' }}>
              <tr>
                {['Mandi / Market', 'District', 'State', '₹/q (Modal)', 'Min', 'Max', 'Trend', 'Arrival', 'Source'].map((h) => (
                  <th
                    key={h}
                    className="p-3 text-xs font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p, i) => (
                <tr
                  key={p.id}
                  className="border-t"
                  style={{
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',
                    background: i % 2 === 0 ? 'var(--surface)' : 'var(--surface-2)',
                  }}
                >
                  <td className="p-3 font-medium">
                    {p.mandiName || data.mandis.find((m) => m.id === p.mandiId)?.name || p.market || p.mandiId}
                  </td>
                  <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{p.district || '—'}</td>
                  <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{p.state || '—'}</td>
                  <td className="p-3 font-bold font-display">₹{p.price.toLocaleString('en-IN')}</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>{p.minPrice ? `₹${p.minPrice.toLocaleString('en-IN')}` : '—'}</td>
                  <td className="p-3" style={{ color: 'var(--text-muted)' }}>{p.maxPrice ? `₹${p.maxPrice.toLocaleString('en-IN')}` : '—'}</td>
                  <td className="p-3"><TrendBadge trend={trendFromHistory(p.history)} t={t} /></td>
                  <td className="p-3" style={{ color: 'var(--text-muted)', fontSize: 12 }}>{p.arrivalDate || '—'}</td>
                  <td className="p-3">
                    <SourceBadge source={p.source} updatedAt={p.updatedAt} cached={!online} compact />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length > 0 && (
        <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
          Showing {cropName(crop)} · {totalRecs} records ·{' '}
          {isLive ? 'Live Agmarknet (data.gov.in)' : 'Demo seed data'}
        </p>
      )}
    </div>
  )
}
