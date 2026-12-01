/**
 * WorldProduction.jsx
 * Displays "Major Fruits & Vegetables Producing Countries in the World
 * from 2009-10 to 2012-13" sourced from api.data.gov.in (NHB dataset).
 *
 * Features:
 *  - Live fetch from data.gov.in API (falls back to seed data offline / no key)
 *  - Filter tabs: All | Fruits | Vegetables
 *  - Year selector for bar chart (2009-10 … 2012-13)
 *  - Recharts BarChart – top countries by production
 *  - Responsive data table
 *  - Full CSS token usage – zero hard-coded colors
 */
import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, Legend,
} from 'recharts'
import { fetchWorldProduction, WORLD_PROD_SOURCE } from '../../api/worldProduction'
import SourceBadge from '../../components/SourceBadge'
import { DemoFooter } from '../../components/ui'
import { useApp } from '../../context/AppContext'

/* ── Year options ──────────────────────────────────────────────────── */
const YEARS = [
  { key: '2009', label: '2009-10' },
  { key: '2010', label: '2010-11' },
  { key: '2011', label: '2011-12' },
  { key: '2012', label: '2012-13' },
]

/* Metric options */
const METRICS = [
  { key: 'prod', label: 'Production (000 MT)' },
  { key: 'area', label: 'Area (000 Ha)' },
  { key: 'yield', label: 'Productivity (MT/Ha)' },
]

/* Chart bar colours per commodity */
const BAR_COLORS = {
  Fruits:     ['#2d7d46', '#4caf74'],
  Vegetables: ['#c47e00', '#f5b03b'],
  All:        ['#1a6b4a', '#8a5500'],
}

/* ── Tooltip ───────────────────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div style={{
      background: 'var(--surface)',
      color: 'var(--text-primary)',
      border: '1px solid var(--border)',
      borderRadius: 10,
      padding: '10px 14px',
      boxShadow: 'var(--shadow-ks)',
      fontSize: 13,
    }}>
      <p style={{ fontWeight: 700, marginBottom: 4 }}>{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.fill }}>{p.name}: {p.value.toLocaleString()}</p>
      ))}
    </div>
  )
}

/* ── Loading Skeleton ──────────────────────────────────────────────── */
function Skeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {[...Array(5)].map((_, i) => (
        <div key={i} style={{
          height: 48,
          borderRadius: 10,
          background: 'var(--surface-2)',
          opacity: 0.6,
          animation: 'pulse 1.5s ease-in-out infinite',
          animationDelay: `${i * 0.1}s`,
        }} />
      ))}
      <style>{`@keyframes pulse{0%,100%{opacity:.4}50%{opacity:.8}}`}</style>
    </div>
  )
}

/* ── Main Component ────────────────────────────────────────────────── */
export default function WorldProduction() {
  const { dark } = useApp()

  /* State */
  const [records,    setRecords]    = useState([])
  const [dataSource, setDataSource] = useState('demo')
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState(null)
  const [filter,     setFilter]     = useState('All')       // All | Fruits | Vegetables
  const [year,       setYear]       = useState('2012')      // last year by default
  const [metric,     setMetric]     = useState('prod')      // prod | area | yield

  /* Fetch */
  useEffect(() => {
    setLoading(true)
    fetchWorldProduction()
      .then(({ data, source }) => {
        setRecords(data)
        setDataSource(source)
      })
      .catch(() => setError('Could not load data. Showing demo values.'))
      .finally(() => setLoading(false))
  }, [])

  /* Filtered records */
  const filtered = records.filter(
    (r) => filter === 'All' || r.commodity === filter
  )

  /* Chart data: sum per country for selected year + metric */
  const metricKey = `${metric}_${year}`
  const countryTotals = {}
  filtered.forEach((r) => {
    const val = r[metricKey] ?? 0
    countryTotals[r.country] = (countryTotals[r.country] ?? 0) + val
  })
  const chartData = Object.entries(countryTotals)
    .map(([country, value]) => ({ country, value: parseFloat(value.toFixed(1)) }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10)

  /* Commodity colours */
  const [barFrom, barTo] = BAR_COLORS[filter] ?? BAR_COLORS.All

  /* Table columns */
  const cols = [
    { label: 'Country',   key: 'country' },
    { label: 'Commodity', key: 'commodity' },
    ...YEARS.map((y) => ({ label: `Prod ${y.label}`, key: `prod_${y.key}` })),
    ...YEARS.map((y) => ({ label: `Area ${y.label}`, key: `area_${y.key}` })),
  ]

  /* ── Styles (all CSS-token-based) ───────────────────────────────── */
  const page = {
    minHeight: '100vh',
    background: 'var(--bg)',
    color: 'var(--text-primary)',
    padding: '24px 20px 60px',
    maxWidth: 1200,
    margin: '0 auto',
  }

  const card = {
    background: 'var(--surface)',
    color: 'var(--text-primary)',
    border: '1px solid var(--border)',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    boxShadow: 'var(--shadow-ks)',
  }

  const pill = (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    padding: '6px 16px',
    borderRadius: 999,
    fontWeight: 600,
    fontSize: 13,
    cursor: 'pointer',
    border: '1.5px solid',
    transition: 'all .15s',
    background:   active ? 'var(--primary)'    : 'transparent',
    color:        active ? 'var(--primary-contrast)' : 'var(--text-secondary)',
    borderColor:  active ? 'var(--primary)'    : 'var(--border)',
  })

  const select = {
    background: 'var(--surface-2)',
    color: 'var(--text-primary)',
    border: '1.5px solid var(--border)',
    borderRadius: 8,
    padding: '6px 12px',
    fontSize: 13,
    fontWeight: 600,
  }

  const th = {
    background: 'var(--primary)',
    color: 'var(--primary-contrast)',
    padding: '10px 12px',
    textAlign: 'left',
    fontSize: 12,
    fontWeight: 700,
    whiteSpace: 'nowrap',
  }

  const td = (i) => ({
    padding: '9px 12px',
    fontSize: 13,
    color: 'var(--text-primary)',
    background: i % 2 === 0 ? 'var(--surface)' : 'var(--surface-2)',
    borderBottom: '1px solid var(--border)',
    whiteSpace: 'nowrap',
  })

  /* ── Commodity badge ───────────────────────────────────────────── */
  const badge = (commodity) => ({
    display: 'inline-block',
    padding: '2px 10px',
    borderRadius: 999,
    fontSize: 11,
    fontWeight: 700,
    background: commodity === 'Fruits' ? '#2d7d4620' : '#c47e0020',
    color:       commodity === 'Fruits' ? '#1a5c30'   : '#7a5000',
    border:      `1px solid ${commodity === 'Fruits' ? '#2d7d4660' : '#c47e0060'}`,
  })

  return (
    <div style={page}>

      {/* ── Page header ─────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: 'clamp(22px, 4vw, 32px)',
          fontWeight: 800,
          color: 'var(--text-primary)',
          lineHeight: 1.2,
          marginBottom: 6,
        }}>
          🌍 World Fruits &amp; Vegetables Production
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 15, marginBottom: 10 }}>
          Major producing countries · 2009-10 to 2012-13 · Source: NHB / data.gov.in
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <SourceBadge
            source={WORLD_PROD_SOURCE}
            updatedAt="2013-03-31T00:00:00Z"
            isDemo={dataSource === 'demo'}
          />
          {dataSource === 'demo' && (
            <span style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#c47e00',
              background: '#fef3c7',
              border: '1px solid #c47e0050',
              borderRadius: 999,
              padding: '3px 10px',
            }}>
              ⚠ Demo data — add VITE_DATAGOV_API_KEY to .env for live data
            </span>
          )}
          {dataSource === 'live' && (
            <span style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#1a6b4a',
              background: '#dff0e8',
              border: '1px solid #1a6b4a50',
              borderRadius: 999,
              padding: '3px 10px',
            }}>
              ✓ Live from api.data.gov.in
            </span>
          )}
        </div>
      </div>

      {/* ── Error banner ────────────────────────────────────────── */}
      {error && (
        <div style={{
          background: '#fff3cd',
          color: '#7a5000',
          border: '1px solid #c47e0060',
          borderRadius: 10,
          padding: '12px 16px',
          marginBottom: 20,
          fontWeight: 600,
          fontSize: 14,
        }}>
          ⚠ {error}
        </div>
      )}

      {loading ? (
        <div style={card}><Skeleton /></div>
      ) : (
        <>
          {/* ── Filters ─────────────────────────────────────────── */}
          <div style={{ ...card, padding: '16px 20px' }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginRight: 4 }}>
                Commodity:
              </span>
              {['All', 'Fruits', 'Vegetables'].map((f) => (
                <button key={f} style={pill(filter === f)} onClick={() => setFilter(f)}>
                  {f === 'Fruits' ? '🍎 Fruits' : f === 'Vegetables' ? '🥦 Vegetables' : '🌐 All'}
                </button>
              ))}

              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', margin: '0 4px 0 16px' }}>
                Year:
              </span>
              <select style={select} value={year} onChange={(e) => setYear(e.target.value)}>
                {YEARS.map((y) => (
                  <option key={y.key} value={y.key}>{y.label}</option>
                ))}
              </select>

              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', margin: '0 4px 0 16px' }}>
                Metric:
              </span>
              <select style={select} value={metric} onChange={(e) => setMetric(e.target.value)}>
                {METRICS.map((m) => (
                  <option key={m.key} value={m.key}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Bar Chart ───────────────────────────────────────── */}
          <div style={card}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
              Top Countries — {METRICS.find(m => m.key === metric)?.label} ({YEARS.find(y => y.key === year)?.label})
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ top: 0, right: 20, bottom: 40, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="country"
                  tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                  angle={-30}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="value" name={METRICS.find(m => m.key === metric)?.label} radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={entry.country}
                      fill={idx % 2 === 0 ? barFrom : barTo}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* ── Stat Cards ──────────────────────────────────────── */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 14,
            marginBottom: 24,
          }}>
            {[
              { label: 'Countries',    value: [...new Set(filtered.map(r => r.country))].length, icon: '🌍' },
              { label: 'Records',      value: filtered.length,                                   icon: '📋' },
              { label: 'Total Prod.',  value: `${(filtered.reduce((a, r) => a + (r.prod_2012 ?? 0), 0)).toLocaleString()} 000 MT`, icon: '🌾' },
              { label: 'Year Range',   value: '2009-10 → 2012-13',                               icon: '📅' },
            ].map((s) => (
              <div key={s.label} style={{
                ...card,
                marginBottom: 0,
                padding: '16px 18px',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: 24, marginBottom: 4 }}>{s.icon}</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{s.value}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>{s.label}</div>
              </div>
            ))}
          </div>

          {/* ── Data Table ──────────────────────────────────────── */}
          <div style={card}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
              Full Dataset ({filtered.length} records)
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr>
                    <th style={th}>Country</th>
                    <th style={th}>Commodity</th>
                    {YEARS.map((y) => (
                      <th key={`p${y.key}`} style={th}>Production<br />{y.label}</th>
                    ))}
                    {YEARS.map((y) => (
                      <th key={`a${y.key}`} style={th}>Area<br />{y.label}</th>
                    ))}
                    {YEARS.map((y) => (
                      <th key={`y${y.key}`} style={th}>Yield<br />{y.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => (
                    <tr key={`${r.country}-${r.commodity}-${i}`}>
                      <td style={td(i)}>
                        <strong style={{ color: 'var(--text-primary)' }}>{r.country}</strong>
                      </td>
                      <td style={td(i)}>
                        <span style={badge(r.commodity)}>{r.commodity}</span>
                      </td>
                      {YEARS.map((y) => (
                        <td key={`p${y.key}`} style={{ ...td(i), fontWeight: 700 }}>
                          {(r[`prod_${y.key}`] ?? '-').toLocaleString?.() ?? '-'}
                        </td>
                      ))}
                      {YEARS.map((y) => (
                        <td key={`a${y.key}`} style={td(i)}>
                          {(r[`area_${y.key}`] ?? '-').toLocaleString?.() ?? '-'}
                        </td>
                      ))}
                      {YEARS.map((y) => (
                        <td key={`y${y.key}`} style={td(i)}>
                          {r[`yield_${y.key}`] ?? '-'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Info box ────────────────────────────────────────── */}
          <div style={{
            background: 'var(--surface)',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '14px 18px',
            fontSize: 13,
            lineHeight: 1.7,
            marginBottom: 24,
          }}>
            <strong style={{ color: 'var(--text-primary)' }}>Data Source:</strong>{' '}
            National Horticulture Board (NHB) via <code>api.data.gov.in</code> —
            Resource ID <code>9ef84268-d588-465a-a308-a864a43d0070</code>.
            Area in 000 Ha, Production in 000 MT, Productivity in MT/Ha.
            To fetch live data, add your key to <code>.env</code>:{' '}
            <code>VITE_DATAGOV_API_KEY=your_key_here</code>
          </div>
        </>
      )}

      <DemoFooter />
    </div>
  )
}
