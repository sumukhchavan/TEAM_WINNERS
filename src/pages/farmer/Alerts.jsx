import { useState, useEffect, useCallback } from 'react'
import { Bell } from 'lucide-react'
import { Button, Card, Field, Input, PageTitle, Select, Badge } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import { CROPS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { clip160 } from '../../lib/smsEngine'

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/auth').replace(/\/api\/auth.*$/, '')
const ALERTS_API = `${API_BASE}/api/alerts`

export default function Alerts() {
  const { data, setData, lang, cropName, notify, pushSms, user } = useApp()
  const [cropId, setCropId] = useState('wheat')
  const [target, setTarget] = useState(2500)

  const [prefs, setPrefs] = useState({
    inApp: true,
    push: false,
    whatsappOptIn: false,
    whatsappNumber: user?.mobile || '',
    language: lang || 'en',
  })
  const [history, setHistory] = useState([])
  const [busy, setBusy] = useState(false)

  const loadPrefs = useCallback(async () => {
    const token = localStorage.getItem('ks:jwt')
    if (!token) return
    try {
      const res = await fetch(`${ALERTS_API}/preferences`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const json = await res.json()
        if (json.prefs) setPrefs(json.prefs)
        if (json.history) setHistory(json.history)
      }
    } catch { /* ignore */ }
  }, [])

  useEffect(() => { loadPrefs() }, [loadPrefs])

  const savePrefs = async (nextPrefs = prefs) => {
    setPrefs(nextPrefs)
    const token = localStorage.getItem('ks:jwt')
    if (!token) { notify('Preferences saved locally.'); return }
    try {
      const res = await fetch(`${ALERTS_API}/preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(nextPrefs),
      })
      if (res.ok) notify('✅ Notification preferences saved.')
    } catch { /* ignore */ }
  }

  const playAlertChime = () => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      const ctx = new Ctx()
      const now = ctx.currentTime
      ;[587.33, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now + i * 0.11)
        gain.gain.setValueAtTime(0.08, now + i * 0.11)
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.18)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + i * 0.11)
        osc.stop(now + i * 0.11 + 0.18)
      })
    } catch {}
  }

  const showPcNotification = async (title, body) => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      notify('⚠️ Browser Push Notifications are not supported here.')
      return false
    }
    let perm = Notification.permission
    if (perm === 'default') {
      perm = await Notification.requestPermission()
    }
    if (perm !== 'granted') {
      notify('⚠️ PC notifications blocked. Click the lock/site-info icon in the address bar and allow Notifications.')
      return false
    }
    playAlertChime()
    const opts = {
      body,
      icon: '/icon-192.svg',
      badge: '/icon-192.svg',
      tag: `kisansetu-alert-${Date.now()}`,
      requireInteraction: false,
    }
    try {
      if ('serviceWorker' in navigator) {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise((resolve) => setTimeout(() => resolve(null), 1200)),
        ])
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, opts)
          return true
        }
      }
      new Notification(title, opts)
      return true
    } catch {
      try {
        new Notification(title, opts)
        return true
      } catch {
        return false
      }
    }
  }

  const enablePush = async () => {
    const ok = await showPcNotification(
      'KisanSetu Price Alerts Enabled',
      'You will receive instant price & mandi alerts on your PC.'
    )
    if (ok) {
      await savePrefs({ ...prefs, push: true })
      notify('🔔 PC Push Notifications enabled & test alert sent!')
    }
  }

  const dispatchChannelAlert = async (channel, customMsg = null) => {
    const token = localStorage.getItem('ks:jwt')
    const message = customMsg || `${cropName(cropId)} alert: target ₹${target}/q configured.`
    setBusy(true)
    try {
      if (channel === 'push') {
        await showPcNotification(`KisanSetu: ${cropName(cropId)} Price Alert`, message)
      }
      if (!token) {
        setHistory(prev => [{
          id: `loc-${Date.now()}`,
          channel: channel.toUpperCase(),
          message,
          providerDetail: channel === 'whatsapp' ? 'Log in via OTP & configure WHATSAPP_TOKEN in server/.env' : 'In-app + PC notification delivered',
          deliveryStatus: channel === 'whatsapp' ? 'provider_not_configured' : 'delivered_in_app',
          createdAt: Date.now(),
        }, ...prev])
        notify(`🔔 ${message}`)
        return
      }
      const res = await fetch(`${ALERTS_API}/dispatch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          category: 'price',
          cropId,
          title: `${cropName(cropId)} Price Alert`,
          message,
          channel,
          language: prefs.language || lang || 'en',
        }),
      })
      const json = await res.json()
      if (res.ok && json.entry) {
        setHistory(prev => [json.entry, ...prev])
        notify(
          json.entry.deliveryStatus === 'delivered_to_provider'
            ? `✅ WhatsApp delivered (${json.entry.providerMessageId})`
            : `ℹ️ ${json.entry.deliveryStatus}: ${json.entry.providerDetail}`
        )
      }
    } finally {
      setBusy(false)
    }
  }

  const add = () => {
    const alert = { id: `al-${Date.now()}`, cropId, target: Number(target), active: true }
    setData((d) => ({ ...d, alerts: [alert, ...(d.alerts || [])] }))
    const hit = (data.mandiPrices || []).find((p) => p.cropId === cropId && p.price >= Number(target))
    const msg = `${cropName(cropId)} alert: target ₹${target}/q configured.`
    if (hit) {
      const hitMsg = `ALERT: ${cropName(cropId)} hit ₹${hit.price}/q at ${hit.mandiId} (target ₹${target}/q).`
      dispatchChannelAlert('push', hitMsg)
      const sms = clip160(`ALERT ${cropName(cropId)} hit ₹${hit.price}/q at ${hit.mandiId}. (${hit.source}, live demo)`)
      pushSms(sms, user.mobile)
      notify('Target hit — PC push + in-app + simulated SMS')
    } else if (prefs.push || (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted')) {
      dispatchChannelAlert('push', msg)
      notify('Alert saved — PC push notification sent. Will fire when mandi price ≥ target.')
    } else {
      dispatchChannelAlert('in_app', msg)
      notify('Alert saved. Will fire when mandi price ≥ target.')
    }
  }

  const toggleAlert = (id) => {
    setData((d) => ({
      ...d,
      alerts: (d.alerts || []).map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
    }))
    notify('Alert updated.')
  }

  const removeAlert = (id) => {
    setData((d) => ({
      ...d,
      alerts: (d.alerts || []).filter((a) => a.id !== id),
    }))
    notify('Alert deleted.')
  }

  const speechText = `Price alerts manager. Currently tracking ${(data.alerts || []).length} active price alerts. You can configure target threshold alerts per quintal.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle title="Price alerts" subtitle="Set a target. When any mandi crosses it, we fire an in-app notice and a 160-char SMS." />
        <ReadAloud label="Price Alerts" text={speechText} />
      </div>

      <Card className="grid gap-3 md:grid-cols-3">
        <Field label="Crop">
          <Select value={cropId} onChange={(e) => setCropId(e.target.value)}>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Target ₹/q">
          <Input type="number" value={target} onChange={(e) => setTarget(e.target.value)} />
        </Field>
        <div className="flex items-end">
          <Button className="w-full" onClick={add}>
            Save alert
          </Button>
        </div>
      </Card>

      <div className="space-y-2">
        {(data.alerts || []).map((a) => (
          <Card key={a.id} className="flex justify-between items-center">
            <div>
              <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                {cropName(a.cropId)} ≥ ₹{a.target}
              </p>
              <Badge tone={a.active ? 'success' : 'neutral'} icon={false} className="mt-1">
                {a.active ? 'Active' : 'Disabled'}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={() => toggleAlert(a.id)} className="text-xs">
                {a.active ? 'Turn off' : 'Turn on'}
              </Button>
              <Button
                variant="ghost"
                onClick={() => removeAlert(a.id)}
                className="text-xs"
                style={{ color: 'var(--danger-text)' }}
              >
                Delete
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Notification Preferences & Channels + Alert Delivery History */}
      <Card className="space-y-4">
        <h3 className="font-display text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <Bell className="h-5 w-5" style={{ color: 'var(--accent)' }} />
          Notification Preferences &amp; Channels
        </h3>

        <div className="grid gap-3 md:grid-cols-3 items-end">
          <Field label="Preferred Alert Language">
            <Select value={prefs.language} onChange={(e) => setPrefs(p => ({ ...p, language: e.target.value }))}>
              <option value="en">English (English)</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </Select>
          </Field>
          <Button variant="ghost" onClick={enablePush} className="w-full">
            {prefs.push ? 'Push Notifications Enabled ✓' : 'Enable Push Notifications'}
          </Button>
          <Button
            variant="ghost"
            onClick={() => savePrefs({ ...prefs, whatsappOptIn: !prefs.whatsappOptIn })}
            className="w-full"
          >
            {prefs.whatsappOptIn ? 'WhatsApp Alerts Opted-In ✓' : 'Opt-In to WhatsApp Alerts'}
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => savePrefs(prefs)}>
            Save Preferences
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => dispatchChannelAlert('push')}>
            Send In-App + Push Alert
          </Button>
          <Button
            variant="ghost"
            disabled={busy || !prefs.whatsappOptIn}
            onClick={() => dispatchChannelAlert('whatsapp')}
          >
            Send WhatsApp Template Alert
          </Button>
        </div>

        <div className="pt-2 space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Alert Delivery History (Verified Provider Status)
          </p>
          {history.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              No alerts dispatched yet. Save an alert or click "Send In-App + Push Alert" above.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {history.map(h => {
                const ok = h.deliveryStatus === 'delivered_to_provider' || h.deliveryStatus === 'browser_push_triggered' || h.deliveryStatus === 'recorded' || h.deliveryStatus === 'delivered_in_app'
                const label = h.deliveryStatus === 'recorded' ? 'delivered_in_app' : h.deliveryStatus === 'not_configured' ? 'provider_not_configured' : h.deliveryStatus
                return (
                  <div
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs"
                    style={{ background: 'var(--surface-muted)', borderColor: 'var(--border)' }}
                  >
                    <div>
                      <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {String(h.channel || 'IN_APP').toUpperCase()} · {h.message}
                      </p>
                      <p style={{ color: 'var(--text-muted)' }}>
                        Provider: {h.providerDetail}
                      </p>
                    </div>
                    <Badge tone={ok ? 'success' : h.deliveryStatus === 'failed' ? 'danger' : 'warning'} icon={false}>
                      {label}
                    </Badge>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
