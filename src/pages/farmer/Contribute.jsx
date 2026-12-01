import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Send,
  MessageSquare,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Clock,
  RotateCw,
  Truck,
  ArrowRight,
  X,
} from 'lucide-react'
import { Button, Card, Field, Input, PageTitle } from '../../components/ui'
import ReadAloud from '../../components/ReadAloud'
import { useApp } from '../../context/AppContext'
import { supabase } from '../../lib/supabase'

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
}

export default function Contribute() {
  const { data, setData, user, notify, online } = useApp()
  const [vehicle, setVehicle] = useState('')
  const [mobile, setMobile] = useState('')
  const [charges, setCharges] = useState('')
  const [route, setRoute] = useState('')
  const [note, setNote] = useState('')
  const [consent, setConsent] = useState(false)
  const [dispatchStatus, setDispatchStatus] = useState(null) // null | 'sending' | 'sent' | 'queued' | 'failed'
  const [lastSmsId, setLastSmsId] = useState('')

  // Check if non-ASCII characters exist (UCS-2 encoding has 70 char limit)
  const isUCS2 = /[\u0100-\uFFFF]/.test(note)
  const charLimit = isUCS2 ? 70 : 160

  const previewText = `KisanSetu Transporter Verification: ${vehicle || 'HRXX XX XXXX'} (₹${charges || '0'}/q on ${route || 'Route'}). Reported by ${user.name || 'Farmer'}.`
  const charCount = previewText.length

  // Retry queued SMS on reconnect
  useEffect(() => {
    if (online && dispatchStatus === 'queued') {
      sendSmsRequest()
    }
  }, [online])

  const validateMobile = (num) => {
    const clean = num.replace(/\D/g, '')
    return clean.length === 10 && /^[6-9]/.test(clean)
  }

  const sendSmsRequest = async () => {
    if (!consent) {
      notify('Please confirm consent checkbox before dispatching SMS.')
      return
    }

    if (!validateMobile(mobile)) {
      notify('Please enter a valid 10-digit mobile number starting with 6-9.')
      return
    }

    setDispatchStatus('sending')

    // If offline, queue in client state / IndexedDB
    if (!online) {
      setDispatchStatus('queued')
      notify('Offline mode: SMS queued in local storage. Will sync when reconnected.')
      recordContribution('queued')
      return
    }

    try {
      const res = await fetch('/api/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: mobile,
          message: previewText,
          consent: true,
        }),
      })

      if (res.ok) {
        const json = await res.json()
        setDispatchStatus('sent')
        setLastSmsId(json.messageId)
        notify(`SMS successfully dispatched to +91${mobile}!`)
        recordContribution('sent', json.messageId)
      } else {
        // Fall back to queued or deep link
        setDispatchStatus('failed')
        notify('SMS Gateway returned error. You can retry or use device SMS deep link.')
      }
    } catch (e) {
      // Backend not running on same origin -> graceful fallback
      setDispatchStatus('queued')
      notify('SMS queued locally. You can also trigger via native SMS app.')
      recordContribution('queued')
    }
  }

  const recordContribution = (status, smsId = '') => {
    // 1. Direct Supabase write if connected
    if (supabase && online) {
      supabase.from('contributions').insert([
        {
          farmer_name: user?.name || 'Balwinder Singh',
          vehicle_no: vehicle || 'KA04 AB 1234',
          mobile: mobile,
          charge_per_q: Number(charges) || 25,
          route: route || 'Local APMC',
          notes: note || 'Reported via KisanSetu form',
          status: 'pending',
          sms_status: status,
        },
      ]).then(({ error }) => {
        if (error) console.warn('[Supabase Insert Error]:', error.message)
      })
    }

    const newEntry = {
      id: `ct-${Date.now()}`,
      farmerName: user.name,
      note: `${vehicle} (Mobile: ${mobile}) ₹${charges}/q along ${route} — ${note}`,
      transporterHint: vehicle,
      mobile,
      route,
      chargePerQ: charges,
      status: 'pending',
      smsStatus: status,
      smsId,
      at: Date.now(),
    }

    setData((d) => ({
      ...d,
      contributions: [newEntry, ...(d.contributions || [])],
      smsLog: [
        {
          id: `sms-${Date.now()}`,
          to: mobile,
          body: previewText,
          status,
          at: Date.now(),
        },
        ...(d.smsLog || []),
      ],
    }))
  }

  const handleDeviceSmsFallback = () => {
    const sep = isIOS() ? '&' : '?'
    const encoded = encodeURIComponent(previewText)
    window.location.href = `sms:+91${mobile}${sep}body=${encoded}`
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Contribute Transporter Data"
          subtitle="Crowdsource freight charges and verified fleet contacts. Admin verifies submissions before listing."
        />
        <ReadAloud
          label="Contribute Page"
          text="Contribute transporter data. Enter vehicle number, driver mobile, freight charges, and route. Data is verified by FPO admins before being made public."
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Form Card */}
        <Card className="space-y-4">
          <h3 className="font-display text-base font-bold text-stone-900 dark:text-stone-100">
            Transporter Submission Form
          </h3>

          <Field label="Vehicle Registration Number">
            <Input
              placeholder="e.g. KA04 AB 1234 or HR37 CD 5678"
              value={vehicle}
              onChange={(e) => setVehicle(e.target.value.toUpperCase())}
            />
          </Field>

          <Field label="Driver / Transporter Mobile Number">
            <Input
              type="tel"
              placeholder="10-digit mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Reported Freight (₹/q)">
              <Input
                type="number"
                placeholder="₹ per quintal"
                value={charges}
                onChange={(e) => setCharges(e.target.value)}
              />
            </Field>

            <Field label="Operating Route">
              <Input
                placeholder="e.g. Village → Mandi"
                value={route}
                onChange={(e) => setRoute(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Notes / Vehicle Details">
            <Input
              placeholder="Vehicle type, capacity, availability timing"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </Field>

          {/* Consent Checkbox */}
          <div className="flex items-start gap-2 pt-2">
            <input
              type="checkbox"
              id="consent"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-stone-300 text-leaf focus:ring-leaf"
            />
            <label htmlFor="consent" className="text-xs text-stone-600 dark:text-stone-300">
              I certify that this transporter contact and freight rate was quoted directly to me and consent to sending a confirmation ping via KisanSetu SMS gateway.
            </label>
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              onClick={sendSmsRequest}
              disabled={!consent || dispatchStatus === 'sending'}
              className="bg-leaf hover:bg-leaf-deep text-xs font-bold py-2 flex items-center gap-1.5"
            >
              <Send className="h-4 w-4" />
              {dispatchStatus === 'sending' ? 'Sending SMS...' : 'Submit & Dispatch SMS'}
            </Button>

            <Button
              variant="ghost"
              onClick={handleDeviceSmsFallback}
              disabled={!mobile}
              className="text-xs py-2 flex items-center gap-1.5"
            >
              <MessageSquare className="h-4 w-4" /> Native SMS Link
            </Button>
          </div>
        </Card>

        {/* Live SMS Preview & Status Card */}
        <div className="space-y-4">
          <Card className="space-y-3 bg-stone-900 text-white dark:bg-stone-950">
            <div className="flex justify-between items-center text-xs opacity-75 border-b border-white/20 pb-2">
              <span>SMS Gateway Preview (160c standard)</span>
              <span>DLT Registered</span>
            </div>

            <div className="rounded-2xl bg-white/10 p-4 font-mono text-xs text-emerald-300 leading-relaxed min-h-[90px]">
              {previewText}
            </div>

            <div className="flex justify-between items-center text-[11px] text-stone-400">
              <span>
                Length: <strong className={charCount > charLimit ? 'text-red-400' : 'text-emerald-300'}>{charCount}</strong>/{charLimit} chars
              </span>
              <span>{Math.ceil(charCount / charLimit)} SMS segment(s)</span>
            </div>

            {/* Status Chip */}
            {dispatchStatus && (
              <div className="mt-3 rounded-xl p-2.5 text-xs font-semibold flex items-center justify-between bg-white/10">
                <span className="flex items-center gap-1.5">
                  {dispatchStatus === 'sent' && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                  {dispatchStatus === 'queued' && <Clock className="h-4 w-4 text-amber-400" />}
                  {dispatchStatus === 'failed' && <AlertCircle className="h-4 w-4 text-red-400" />}
                  Status: {dispatchStatus.toUpperCase()}
                </span>
                {dispatchStatus === 'failed' && (
                  <button
                    onClick={sendSmsRequest}
                    className="flex items-center gap-1 text-amber-300 underline text-[11px]"
                  >
                    <RotateCw className="h-3 w-3" /> Retry
                  </button>
                )}
                {lastSmsId && <span className="text-[10px] opacity-75">{lastSmsId}</span>}
              </div>
            )}
          </Card>

          {/* Admin Verification Note */}
          <Card className="border border-emerald-500/30 bg-emerald-50/20 text-xs space-y-2">
            <p className="font-bold text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" /> Multi-Party Verification Protocol
            </p>
            <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
              All crowdsourced transporter submissions appear in the Admin Portal under "Pending Submissions". Admins cross-check vehicle RTO registration and rate benchmarks before approving.
            </p>
          </Card>
        </div>
      </div>

      {/* Track My Submissions & Approval Status */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between border-b pb-2 dark:border-stone-800">
          <h3 className="font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2 text-sm">
            <Truck className="h-4 w-4 text-emerald-600" />
            My Contributed Transporters & Admin Approval Status
          </h3>
          <span className="text-xs text-stone-500">
            {(data.contributions || []).length} submissions logged
          </span>
        </div>

        {(data.contributions || []).length === 0 ? (
          <Card className="text-center text-xs text-stone-500 py-6">
            No contributions submitted yet. Fill the form above to add a local driver or tempo quote.
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {(data.contributions || []).map((c) => {
              const isApproved = c.status === 'approved'
              const isRejected = c.status === 'rejected'
              const vNo = c.vehicle_no || c.vehicleNo || 'KA-25-TR-XXXX'
              const rate = c.charge_per_q || c.chargePerQ || c.charges || 22

              return (
                <Card
                  key={c.id}
                  className={`border flex flex-col justify-between ${
                    isApproved
                      ? 'border-emerald-300 bg-emerald-50/20 dark:border-emerald-800 dark:bg-emerald-950/20'
                      : isRejected
                      ? 'border-red-300 bg-red-50/20 dark:border-red-800'
                      : 'border-amber-300 bg-amber-50/20 dark:border-amber-800 dark:bg-amber-950/20'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs bg-stone-100 dark:bg-stone-800 px-2 py-0.5 rounded text-stone-800 dark:text-stone-200">
                        {vNo}
                      </span>
                      {isApproved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                          <CheckCircle2 className="h-3 w-3" /> Accepted by Admin
                        </span>
                      ) : isRejected ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <X className="h-3 w-3" /> Rejected
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                          <Clock className="h-3 w-3" /> Awaiting Admin Approval
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-stone-700 dark:text-stone-300">
                      Driver: <strong>{c.farmer_name || c.farmerName || 'Transporter'}</strong> · Freight: <strong>₹{rate}/q</strong>
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Route: {c.route || 'Farm Gate to APMC'}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-stone-200/80 dark:border-stone-800 flex items-center justify-between text-xs">
                    {isApproved ? (
                      <Link
                        to="/farmer/transport"
                        className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline flex items-center gap-1"
                      >
                        Live in Transportation Marketplace <ArrowRight className="h-3 w-3" />
                      </Link>
                    ) : (
                      <span className="text-[11px] text-stone-500">
                        Under Admin Review · Queued
                      </span>
                    )}
                    <span className="text-[10px] text-stone-400 font-mono">
                      {new Date(c.created_at || c.at || Date.now()).toLocaleDateString()}
                    </span>
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
