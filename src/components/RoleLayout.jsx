/**
 * RoleLayout.jsx — Portal shell with sidebar + header
 * All text uses CSS token variables. Sidebar always has light text on dark bg.
 * Header always has readable text on the surface token.
 */
import {
  Bell, Home, IndianRupee, Landmark, Menu, Moon, Sun, Truck, Wheat, X, Compass,
} from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import LanguageSwitcher from './LanguageSwitcher'
import OfflineBanner from './OfflineBanner'
import { Button, DemoFooter } from './ui'
import { speak } from '../lib/speech'
import { handleSmsCommand } from '../lib/smsEngine'
import { ReadPageButton } from './ReadAloud'

/* Per-role accent (--role CSS var is set inline) */
const ACCENT = {
  farmer:     { role: '#1a6b4a', soft: '#dff0e8', ink: '#083526' },
  buyer:      { role: '#8a5500', soft: '#fef3c7', ink: '#3d2200' },
  transporter:{ role: '#0b6e8a', soft: '#d0eef5', ink: '#063442' },
  admin:      { role: '#26337a', soft: '#e3e6f7', ink: '#12163a' },
}

const NAV = {
  farmer: [
    ['dashboard',    '/farmer',          Home],
    ['prices',       '/farmer/prices',    IndianRupee],
    ['Karnataka Map','/farmer/karnataka', Compass],
    ['best',         '/farmer/best-market', Landmark],
    ['profit',       '/farmer/profit',    IndianRupee],
    ['advisor',      '/farmer/advisor',   Wheat],
    ['msp',          '/farmer/msp',       Landmark],
    ['alerts',       '/farmer/alerts',    Bell],
    ['weather',      '/farmer/weather',   CloudIcon],
    ['buyers',       '/farmer/buyers',    UsersIcon],
    ['transport',    '/farmer/transport', Truck],
    ['storage',      '/farmer/storage',   BoxIcon],
    ['pooling',      '/farmer/pooling',   UsersIcon],
    ['schemes',      '/farmer/schemes',   Landmark],
    ['payments',     '/farmer/payments',  IndianRupee],
    ['contribute',   '/farmer/contribute',PenIcon],
    ['sms',          '/farmer/sms',       PhoneIcon],
    ['bidding',      '/farmer/bidding',   IndianRupee],
    ['Voice Trade AI','/farmer/voice-trade', PhoneIcon],
    ['Profit AI',    '/farmer/profit-ai', IndianRupee],
    ['Market Radar', '/farmer/radar',     Compass],
    ['Price Forecast','/farmer/forecast', Landmark],
    ['Quality Grader','/farmer/quality-ai', Wheat],
    ['What-If Sim',  '/farmer/simulator', PenIcon],
    ['Logistics AI', '/farmer/logistics-ai', Truck],
    ['rewards',      '/farmer/rewards',   Landmark],
    ['shop',         '/farmer/shop',      BoxIcon],
    ['about',        '/farmer/about',     InfoIcon],
    ['World Production', '/farmer/world-production', GlobeIcon],
  ],
  buyer: [
    ['dashboard',    '/buyer',            Home],
    ['requirements', '/buyer/requirements',PenIcon],
    ['available',    '/buyer/crops',       Wheat],
    ['prices',       '/buyer/trends',      IndianRupee],
    ['weather',      '/buyer/weather',     CloudIcon],
    ['pooling',      '/buyer/pools',       UsersIcon],
    ['deals',        '/buyer/deals',       Landmark],
    ['bidroom',      '/buyer/bidroom',     IndianRupee],
    ['wallet',       '/buyer/wallet',      Landmark],
    ['about',        '/buyer/about',       InfoIcon],
  ],
  transporter: [
    ['dashboard',  '/transporter',          Home],
    ['vehicles',   '/transporter/vehicles', Truck],
    ['bookings',   '/transporter/bookings', Bell],
    ['earnings',   '/transporter/earnings', IndianRupee],
    ['about',      '/transporter/about',    InfoIcon],
  ],
  admin: [
    ['dashboard',   '/admin',           Home],
    ['verify',      '/admin/verify',    UsersIcon],
    ['mandiEntry',  '/admin/mandi',     IndianRupee],
    ['templates',   '/admin/templates', PhoneIcon],
    ['broadcast',   '/admin/broadcast', Bell],
    ['fpo',         '/admin/fpo',       Landmark],
    ['quality',     '/admin/quality',   InfoIcon],
    ['about',       '/admin/about',     InfoIcon],
  ],
}

/* ── Inline SVG icons ───────────────────────────────────────────────── */
function CloudIcon(p)  { return <svg viewBox="0 0 24 24" className={p.className} fill="none" stroke="currentColor" strokeWidth="2"><path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11-2A4 4 0 0 0 7 18z" /></svg> }
function GlobeIcon(p)  { return <svg viewBox="0 0 24 24" className={p.className} fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg> }
function UsersIcon(p) { return <svg viewBox="0 0 24 24" className={p.className} fill="none" stroke="currentColor" strokeWidth="2"><circle cx="9" cy="8" r="3" /><path d="M3 19a6 6 0 0 1 12 0M17 11a3 3 0 1 0 0-6M21 19a5 5 0 0 0-4-4.9" /></svg> }
function BoxIcon(p)   { return <svg viewBox="0 0 24 24" className={p.className} fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7l9-4 9 4-9 4-9-4zM3 7v10l9 4 9-4V7" /></svg> }
function PenIcon(p)   { return <svg viewBox="0 0 24 24" className={p.className} fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" /></svg> }
function PhoneIcon(p) { return <svg viewBox="0 0 24 24" className={p.className} fill="none" stroke="currentColor" strokeWidth="2"><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></svg> }
function InfoIcon(p)  { return <svg viewBox="0 0 24 24" className={p.className} fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 8h.01M11 12h1v4h1" /></svg> }

export default function RoleLayout({ role }) {
  const { t, user, logout, dark, setDark, data, lang } = useApp()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const accent = ACCENT[role]
  const items = NAV[role]
  const notes = (data?.notifications || []).filter(
    (n) => n.role === role || n.role === 'all' || n.role === user?.role,
  )

  /* Sidebar link style — always white/light text on dark sidebar */
  const linkCls = ({ isActive }) =>
    `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-white/15 font-semibold before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-[var(--accent,#d48900)]'
        : 'hover:bg-white/8 hover:text-white/95'
    }`

  const readCurrentPage = () =>
    document.querySelector('main')?.innerText?.slice(0, 400) || `KisanSetu ${role} portal.`

  return (
    <div
      className="min-h-svh"
      style={{
        '--role': accent.role,
        '--role-soft': accent.soft,
        '--role-ink': accent.ink,
        background: 'var(--bg)',
        color: 'var(--text-primary)',
      }}
    >
      <OfflineBanner />

      <div className="flex">
        {/* ── Desktop Sidebar ─────────────────────────────────────────── */}
        <aside
          className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col overflow-y-auto p-4 lg:flex"
          style={{
            background: 'var(--sidebar-bg)',
            color: 'var(--sidebar-text)',   /* light text on dark */
          }}
        >
          {/* Logo */}
          <div className="flex items-center gap-2.5 mb-1">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
              aria-hidden
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
                <path d="M12 3c2 3 3 5 3 7a3 3 0 1 1-6 0c0-2 1-4 3-7z" />
                <path d="M7 20c1-4 3-6 5-6s4 2 5 6H7z" />
              </svg>
            </span>
            <div>
              <p className="font-display text-lg leading-tight font-bold text-white">KisanSetu</p>
              <p className="text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                {t(role)}
              </p>
            </div>
          </div>

          {/* Nav links */}
          <nav className="mt-6 flex flex-col gap-0.5" style={{ color: 'var(--sidebar-text)' }}>
            {items.map(([key, to, Icon]) => (
              <NavLink key={to} to={to} end={to.split('/').length <= 2} className={linkCls}>
                <Icon className="h-4 w-4 shrink-0 opacity-80" />
                <span style={{ color: 'inherit' }}>
                  {t(`nav.${key}`) === `nav.${key}` ? key : t(`nav.${key}`)}
                </span>
              </NavLink>
            ))}
          </nav>
        </aside>

        {/* ── Mobile Drawer ────────────────────────────────────────────── */}
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              className="absolute inset-0"
              style={{ background: 'rgba(5,30,18,0.6)' }}
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            />
            <div
              className="absolute left-0 top-0 h-full w-72 overflow-y-auto p-4"
              style={{ background: 'var(--sidebar-bg)', color: 'var(--sidebar-text)' }}
            >
              <button
                onClick={() => setOpen(false)}
                className="mb-4 p-1 rounded-lg"
                style={{ color: 'var(--sidebar-text)' }}
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
              <nav className="flex flex-col gap-0.5">
                {items.map(([key, to, Icon]) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setOpen(false)}
                    className={linkCls}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-80" />
                    <span>
                      {t(`nav.${key}`) === `nav.${key}` ? key : t(`nav.${key}`)}
                    </span>
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* ── Main content area ────────────────────────────────────────── */}
        <div className="min-w-0 flex-1 pb-20 lg:pb-0">
          {/* Top header */}
          <header
            className="sticky top-0 z-30 flex items-center justify-between gap-2 px-3 py-2.5 backdrop-blur"
            style={{
              background: 'rgba(var(--surface-rgb, 255,255,255), 0.90)',
              borderBottom: '1px solid var(--border)',
              backgroundColor: dark ? 'rgba(15,34,25,0.92)' : 'rgba(247,248,244,0.92)',
            }}
          >
            {/* Left: hamburger + user info */}
            <div className="flex items-center gap-2.5">
              <button
                className="touch-target lg:hidden rounded-lg p-2"
                style={{ color: 'var(--text-primary)' }}
                aria-label="Open menu"
                onClick={() => setOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <p
                  className="text-sm font-bold leading-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {user?.name}
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {user?.mobile || user?.username}
                </p>
              </div>
            </div>

            {/* Right: controls */}
            <div className="flex items-center gap-1.5">
              <LanguageSwitcher compact />
              <ReadPageButton getText={readCurrentPage} />

              {/* Theme toggle */}
              <button
                aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="touch-target rounded-full border p-2 transition-colors"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                  background: 'var(--surface)',
                }}
                onClick={() => setDark(!dark)}
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              {/* Voice (farmer only) */}
              {role === 'farmer' && (
                <button
                  aria-label={t('voice')}
                  className="touch-target rounded-full p-2"
                  style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
                  onClick={() => {
                    const text = handleSmsCommand('PRICE WHEAT', { data, user, t, lang })
                    speak(text, lang)
                  }}
                >
                  <Wheat className="h-4 w-4" />
                </button>
              )}

              {/* Notifications bell */}
              <button
                aria-label={t('notifications')}
                className="relative touch-target rounded-full border p-2 transition-colors"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                  background: 'var(--surface)',
                }}
                onClick={() => setBell(!bell)}
              >
                <Bell className="h-4 w-4" />
                {notes.length > 0 && (
                  <span
                    className="absolute right-1 top-1 h-2 w-2 rounded-full"
                    style={{ background: 'var(--danger)' }}
                  />
                )}
              </button>

              {/* Logout */}
              <Button variant="ghost" onClick={() => { logout(); nav('/') }}>
                {t('logout')}
              </Button>
            </div>
          </header>

          {/* Notification panel */}
          {bell && (
            <div
              className="border-b px-4 py-3 text-sm"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
            >
              {notes.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No notifications</p>
              ) : (
                notes.slice(0, 6).map((n) => (
                  <p
                    key={n.id}
                    className="border-b py-2 last:border-0"
                    style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                  >
                    <strong style={{ color: 'var(--text-primary)' }}>{n.title}</strong> — {n.body}
                  </p>
                ))
              )}
            </div>
          )}

          <main className="mx-auto max-w-6xl p-4 md:p-6">
            <Outlet />
          </main>
          <DemoFooter />
        </div>
      </div>

      {/* ── Mobile Bottom Nav ────────────────────────────────────────── */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 px-1 py-1 lg:hidden"
        style={{
          background: 'var(--surface)',
          borderTop: '1px solid var(--border)',
        }}
      >
        {items.slice(0, 4).map(([key, to, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to.split('/').length <= 2}
            className={({ isActive }) =>
              `flex flex-col items-center rounded-xl py-1 text-[10px] font-medium transition-colors ${
                isActive ? '' : ''
              }`
            }
            style={({ isActive }) => ({
              color: isActive ? 'var(--primary)' : 'var(--text-muted)',
              background: isActive ? 'var(--primary-soft)' : 'transparent',
            })}
          >
            <Icon className="h-5 w-5" />
            {t(`nav.${key}`) === `nav.${key}` ? key : t(`nav.${key}`)}
          </NavLink>
        ))}
        <button
          className="flex flex-col items-center py-1 text-[10px] font-medium"
          style={{ color: 'var(--text-muted)' }}
          onClick={() => setOpen(true)}
        >
          <Menu className="h-5 w-5" />
          {t('more')}
        </button>
      </nav>
    </div>
  )
}
