import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { buildSeed, DEMO_USERS } from '../data/seed'
import { translate } from '../data/i18n'
import { idbGet, idbSet } from '../lib/db'
import { cropById } from '../data/catalog'
import { handleSmsCommand } from '../lib/smsEngine'
import {
  supabase,
  isSupabaseConfigured,
  fetchSupabaseData,
  approveContributionRpc,
  subscribeToRealtimeChanges,
} from '../lib/supabase'
import {
  hasLiveKey,
  fetchAllLiveMandiPrices,
  fetchLiveWeather,
  LIVE_MSP,
  fetchMandiStats,
} from '../api/liveData'

const Ctx = createContext(null)
const LS_SESSION = 'ks:session'

export function AppProvider({ children }) {
  const [ready, setReady] = useState(false)
  const [data, setData] = useState(null)
  const [user, setUser] = useState(null)
  const [lang, setLang] = useState('en')
  const [dark, setDark] = useState(() => {
    // Respect prefers-color-scheme on very first load (before any saved pref)
    const saved = localStorage.getItem('ks:session')
    if (saved) {
      try { return !!JSON.parse(saved).dark } catch { /* ignore */ }
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  })
  const [forceOffline, setForceOffline] = useState(false)
  const [netOnline, setNetOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine)
  const [cachedAt, setCachedAt] = useState(null)
  const [toast, setToast] = useState(null)
  const [supabaseConnected, setSupabaseConnected] = useState(false)
  const [liveConnected, setLiveConnected] = useState(false)

  // Network online/offline monitor
  useEffect(() => {
    const on = () => setNetOnline(true)
    const off = () => setNetOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  // Dark mode: toggle .dark class AND data-theme attribute
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
  }, [dark])

  // Initialize: Load IDB cache first, then sync with Supabase in background
  useEffect(() => {
    ;(async () => {
      // 1. Instant local IndexedDB load (Offline First)
      const stored = await idbGet('app-data')
      const seed = stored?.value?.seedVersion === 2 ? stored.value : buildSeed()
      if (!stored || stored.value?.seedVersion !== 2) await idbSet('app-data', seed)
      setData(seed)
      setCachedAt(stored?.value?.seedVersion === 2 ? stored.cachedAt : Date.now())

      // Restore session
      const sess = localStorage.getItem(LS_SESSION)
      if (sess) {
        try {
          const parsed = JSON.parse(sess)
          setUser(parsed.user)
          setLang(parsed.lang || parsed.user?.language || 'en')
          setDark(!!parsed.dark)
          setForceOffline(!!parsed.forceOffline)
        } catch (e) {
          console.error('Session restore error:', e)
        }
      }

      setReady(true)

      // 2b. Validate existing JWT token (if any) and auto-restore session
      const jwt = localStorage.getItem('ks:jwt')
      if (jwt && !parsed?.user) {
        try {
          // Decode payload (not verify — that happens server-side)
          const payload = JSON.parse(atob(jwt.split('.')[1]))
          if (payload.exp * 1000 > Date.now()) {
            // Token still valid — restore user from JWT payload
            if (!parsed?.user) {
              setUser((prev) => prev || {
                id:        `${payload.role}-${payload.mobile}`,
                role:      payload.role,
                mobile:    payload.mobile,
                name:      '',
                onboarded: false,
                language:  'hi',
              })
            }
          } else {
            // Token expired — clear it
            localStorage.removeItem('ks:jwt')
          }
        } catch {
          localStorage.removeItem('ks:jwt')
        }
      }

      // 2. Background sync with Supabase if online
      if (isSupabaseConfigured && navigator.onLine) {
        try {
          const remote = await fetchSupabaseData()
          if (remote && remote.mandiPrices?.length > 0) {
            setData((prev) => ({
              ...prev,
              mandiPrices: remote.mandiPrices.length ? remote.mandiPrices : prev.mandiPrices,
              mandis: remote.mandis.length ? remote.mandis : prev.mandis,
              buyers: remote.buyers.length ? remote.buyers : prev.buyers,
              transporters: remote.transporters.length ? remote.transporters : prev.transporters,
              storages: remote.storages.length ? remote.storages : prev.storages,
              pools: remote.pools.length ? remote.pools : prev.pools,
              contributions: remote.contributions.length ? remote.contributions : prev.contributions,
              notifications: remote.notifications.length ? remote.notifications : prev.notifications,
            }))
            setSupabaseConnected(true)
          }
        } catch (err) {
          console.warn('[Supabase Sync Warning]:', err)
        }
      }

      // 3. Live data.gov.in Agmarknet feed (runs regardless of Supabase)
      if (hasLiveKey() && navigator.onLine) {
        try {
          // 3a. Live Mandi Prices
          const livePrices = await fetchAllLiveMandiPrices()
          if (livePrices && livePrices.length > 0) {
            setData((prev) => ({ ...prev, mandiPrices: livePrices, dataMode: 'LIVE' }))
            setLiveConnected(true)
          }

          // 3b. Live MSP (static GoI circular values, clearly marked live)
          setData((prev) => ({
            ...prev,
            msp: LIVE_MSP.map(m => ({
              ...m,
              updatedAt: Date.now(),
            })),
          }))

          // 3c. Live Mandi Stats
          const stats = await fetchMandiStats()
          if (stats) {
            setData((prev) => ({
              ...prev,
              liveMandiStats: stats,
            }))
          }

          // 3d. Live Weather for key districts (background, non-blocking)
          const KEY_DISTRICTS = ['karnal', 'hisar', 'ludhiana', 'nashik', 'pune',
            'bengaluru_urban', 'mysuru', 'belagavi', 'dharwad', 'mangaluru']
          const weatherUpdates = await Promise.allSettled(
            KEY_DISTRICTS.map(d => fetchLiveWeather(d).then(w => [d, w]))
          )
          const liveWeather = {}
          for (const r of weatherUpdates) {
            if (r.status === 'fulfilled' && r.value?.[1]) {
              liveWeather[r.value[0]] = r.value[1]
            }
          }
          if (Object.keys(liveWeather).length > 0) {
            setData((prev) => ({
              ...prev,
              weather: { ...prev.weather, ...liveWeather },
            }))
          }

        } catch (err) {
          console.warn('[LiveData Warning]:', err)
        }
      }
    })()
  }, [])

  // Supabase Realtime Listener
  useEffect(() => {
    if (!isSupabaseConfigured || forceOffline || !netOnline) return

    const unsubscribe = subscribeToRealtimeChanges((table, payload) => {
      console.log(`[Supabase Realtime] ${table} event:`, payload)
      if (payload.eventType === 'INSERT') {
        setData((prev) => ({
          ...prev,
          [table]: [payload.new, ...(prev[table] || [])],
        }))
      } else if (payload.eventType === 'UPDATE') {
        setData((prev) => ({
          ...prev,
          [table]: (prev[table] || []).map((row) => (row.id === payload.new.id ? payload.new : row)),
        }))
      } else if (payload.eventType === 'DELETE') {
        setData((prev) => ({
          ...prev,
          [table]: (prev[table] || []).filter((row) => row.id !== payload.old.id),
        }))
      }
    })

    return () => unsubscribe()
  }, [forceOffline, netOnline])

  // Persist updated app data to IndexedDB
  useEffect(() => {
    if (!ready || !data) return
    idbSet('app-data', data)
    setCachedAt(Date.now())
  }, [data, ready])

  // Persist UI preferences
  useEffect(() => {
    if (!ready) return
    localStorage.setItem(LS_SESSION, JSON.stringify({ user, lang, dark, forceOffline }))
  }, [user, lang, dark, forceOffline, ready])

  const online = netOnline && !forceOffline

  const t = (key, vars) => translate(lang, key, vars)

  const persist = (patch) => setData((d) => ({ ...d, ...patch }))

  const loginFarmer = (profile) => {
    setUser({ ...profile, role: 'farmer' })
    setLang(profile.language || lang)
  }

  const quickLogin = (role) => {
    const u = DEMO_USERS[role]
    setUser(u)
    if (u.language) setLang(u.language)
    notify(t('quickDemo') + ` · ${u.name || u.username}`)
  }

  const logout = async () => {
    if (supabase && user?.isSupabaseAuth) {
      await supabase.auth.signOut().catch(() => {})
    }
    localStorage.removeItem('ks:jwt')
    setUser(null)
  }

  const notify = (msg) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 3200)
  }

  const pushSms = (body, to) => {
    const row = { id: `sms-${Date.now()}`, to: to || user?.mobile, body, at: Date.now() }
    setData((d) => ({ ...d, smsLog: [row, ...(d.smsLog || [])] }))
    setData((d) => ({
      ...d,
      notifications: [
        { id: `n-${Date.now()}`, title: 'SMS', body, at: Date.now(), role: user?.role || 'farmer' },
        ...(d.notifications || []),
      ],
    }))
    return row
  }

  const runSms = (cmd) => {
    const body = handleSmsCommand(cmd, { data, user, t, lang })
    pushSms(body)
    return body
  }

  // Atomic contribution approval calling Supabase RPC + Local State
  const approveContribution = async (contribId) => {
    // 1. Always update local state immediately so UI across all portals reflects approval
    setData((d) => {
      const contrib = (d.contributions || []).find((c) => c.id === contribId)
      const farmerName = contrib?.farmer_name || contrib?.farmerName || 'Verified Transporter'
      const vehicleNo = contrib?.vehicle_no || contrib?.vehicleNo || contrib?.transporterHint || 'KA-25-TR-4412'
      const mobile = contrib?.mobile || '9845012345'
      const perQ = Number(contrib?.charge_per_q || contrib?.chargePerQ || contrib?.charges || 22)
      const route = contrib?.route || 'Farm Gate to APMC Hubballi'

      const newTpt = {
        id: `tpt-${Date.now()}`,
        name: farmerName,
        mobile: mobile,
        vehicleNo: vehicleNo,
        vehicleType: 'Tata Ace (Chota Hathi)',
        image: 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=640&h=360',
        capacityQ: 25,
        perQ: perQ,
        charge: perQ,
        chargeType: 'perQ',
        serviceArea: route,
        route: route,
        verified: true,
        available: true,
        pooling: true,
        km: 12,
        status: 'approved',
        source: 'Admin Approved (Farmer Contribution)',
        updatedAt: Date.now(),
      }

      const updatedContribs = (d.contributions || []).map((c) =>
        c.id === contribId ? { ...c, status: 'approved' } : c
      )

      return {
        ...d,
        contributions: updatedContribs,
        transporters: [newTpt, ...(d.transporters || [])],
        notifications: [
          {
            id: `n-${Date.now()}`,
            role: 'all',
            title: '✅ Transporter Approved & Published Live',
            body: `${newTpt.name} (${newTpt.vehicleNo}) has been approved by Admin and is now live in the Transportation Marketplace for ₹${newTpt.perQ}/q.`,
            at: Date.now(),
          },
          ...(d.notifications || []),
        ],
      }
    })

    notify('Transporter contribution approved & published to Marketplace!')

    // 2. Also call Supabase RPC in background if online
    if (isSupabaseConfigured && online) {
      try {
        await approveContributionRpc(contribId)
        if (supabase) {
          await supabase.from('contributions').update({ status: 'approved' }).eq('id', contribId)
        }
      } catch (err) {
        console.warn('[Supabase Sync Warning]:', err)
      }
    }
  }

  const cropName = (id) => cropById(id)?.name?.[lang] || cropById(id)?.name?.en || id

  const value = useMemo(
    () => ({
      ready,
      data,
      setData,
      persist,
      user,
      setUser,
      lang,
      setLang,
      dark,
      setDark,
      forceOffline,
      setForceOffline,
      online,
      cachedAt,
      t,
      loginFarmer,
      quickLogin,
      logout,
      notify,
      toast,
      pushSms,
      runSms,
      cropName,
      supabaseConnected,
      liveConnected,
      approveContribution,
    }),
    [ready, data, user, lang, dark, forceOffline, online, cachedAt, toast, supabaseConnected, liveConnected],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside provider')
  return v
}
