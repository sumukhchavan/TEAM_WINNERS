import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  Phone,
  MessageSquare,
  Truck,
  Users,
  Calendar,
  MapPin,
  Send,
  X,
} from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, Field, Input, PageTitle, Select } from '../../components/ui'
import { VEHICLE_TYPES } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { supabase } from '../../lib/supabase'

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
}

function getPrefilledTransportMessage(lang, { name, vehicle, route, qty, village }) {
  const tpls = {
    en: `Hello ${name}, I need transport for ${qty}q of harvest from ${village} along route: ${route} (${vehicle}). Please confirm availability & freight quote. - KisanSetu`,
    hi: `नमस्ते ${name}, मुझे ${village} से ${route} मार्ग पर ${qty} क्विंटल फसल ढुलाई के लिए ${vehicle} चाहिए। कृपया भाड़ा दर बताएं। - किसानसेतु`,
    kn: `ನಮಸ್ಕಾರ ${name}, ನನಗೆ ${village} ನಿಂದ ${route} ಮಾರ್ಗದಲ್ಲಿ ${qty} ಕ್ವಿಂಟಲ್ ಬೆಳೆ ಸಾಗಿಸಲು ${vehicle} ವಾಹನ ಬೇಕು. ದಯವಿಟ್ಟು ದರ ತಿಳಿಸಿ. - ಕಿಸಾನ್‌ಸೇತು`,
    mr: `नमस्कार ${name}, मला ${village} येथून ${route} मार्गावर ${qty} क्विंटल मालासाठी ${vehicle} वाहन हवे आहे. कृपया भाडे सांगा. - किसानसेतू`,
    pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${name}, ਮੈਨੂੰ ${village} ਤੋਂ ${route} ਰੂਟ 'ਤੇ ${qty} ਕੁਇੰਟਲ ਫਸਲ ਢੋਣ ਲਈ ${vehicle} ਚਾਹੀਦਾ ਹੈ। ਕਿਰਪਾ ਕਰਕੇ ਰੇਟ ਦੱਸੋ। - ਕਿਸਾਨਸੇਤੂ`,
    ta: `வணக்கம் ${name}, எனக்கு ${village} இலிருந்து ${route} வழித்தடத்தில் ${qty} குவிண்டால் கொண்டு செல்ல ${vehicle} வாகனம் தேவை. தயவுசெய்து கட்டணம் தெரிவிக்கவும். - கிசான்சேது`,
    te: `నమస్కారం ${name}, నాకు ${village} నుండి ${route} మార్గంలో ${qty} క్విಂಟాళ్ల పంట రవాణా కోసం ${vehicle} కావాలి. దయచేసి వివరాలు తెలపండి. - కిసాన్‌సేతు`,
  }
  return tpls[lang] || tpls.en
}

export default function Transport() {
  const { data, setData, user, lang, notify, online } = useApp()
  const [type, setType] = useState('all')
  const [cap, setCap] = useState(20)
  const [date, setDate] = useState('')
  const [maxPrice, setMaxPrice] = useState(60)
  const [maxDistance, setMaxDistance] = useState(500)

  // Transport inquiry modal
  const [activeTpt, setActiveTpt] = useState(null)
  const [targetPhone, setTargetPhone] = useState('')
  const [customMsg, setCustomMsg] = useState('')

  const list = useMemo(() => {
    return (data.transporters || []).filter((t) => {
      if (t.status === 'rejected') return false
      if (type !== 'all' && t.vehicleType !== type) return false
      if (t.capacityQ < Number(cap)) return false
      if (date && t.availableDate > date) return false
      if (t.perQ > Number(maxPrice)) return false
      if (t.km > Number(maxDistance)) return false
      return true
    })
  }, [data, type, cap, date, maxPrice, maxDistance])

  const validatePhone = (num) => {
    const clean = num.replace(/\D/g, '')
    return clean.length === 10 && /^[6-9]/.test(clean)
  }

  const openInquiryModal = (tpt) => {
    setActiveTpt(tpt)
    setTargetPhone(tpt.mobile || '9876543212')
    const msg = getPrefilledTransportMessage(lang, {
      name: tpt.name,
      vehicle: tpt.vehicleType,
      route: tpt.route,
      qty: cap,
      village: user.village || 'Taraori',
    })
    setCustomMsg(msg)
  }

  const logInquiry = (actionType) => {
    if (!validatePhone(targetPhone)) {
      notify('Invalid phone number. Must be a 10-digit Indian mobile starting with 6-9.')
      return false
    }

    const item = {
      id: `inq-${Date.now()}`,
      transporterId: activeTpt.id,
      name: activeTpt.name,
      mobile: targetPhone,
      message: customMsg,
      action: actionType,
      sentAt: Date.now(),
      status: 'Sent',
    }

    if (supabase && online) {
      supabase.from('inquiries').insert([
        {
          recipient_name: activeTpt.name,
          mobile: targetPhone,
          message: customMsg,
          action: actionType,
        },
      ]).then(({ error }) => {
        if (error) console.warn('[Supabase Transport Inquiry Warning]:', error.message)
      })
    }

    setData((prev) => ({
      ...prev,
      inquiries: [item, ...(prev.inquiries || [])],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          role: 'transporter',
          title: `New Booking Inquiry from Farmer ${user.name || 'Farmer'}`,
          body: `${activeTpt.vehicleType} · ${targetPhone} · "${customMsg.slice(0, 50)}..."`,
          at: Date.now(),
        },
        ...(prev.notifications || []),
      ],
    }))

    notify(`Inquiry sent via ${actionType}`)
    return true
  }

  const handleWhatsApp = () => {
    if (!logInquiry('WhatsApp')) return
    const encoded = encodeURIComponent(customMsg)
    window.open(`https://wa.me/91${targetPhone}?text=${encoded}`, '_blank')
    setActiveTpt(null)
  }

  const handleSms = () => {
    if (!logInquiry('SMS')) return
    const sep = isIOS() ? '&' : '?'
    const encoded = encodeURIComponent(customMsg)
    window.location.href = `sms:+91${targetPhone}${sep}body=${encoded}`
    setActiveTpt(null)
  }

  const handleCall = (phone) => {
    if (!validatePhone(phone)) {
      notify('Invalid phone number format')
      return
    }
    window.location.href = `tel:+91${phone}`
  }

  const book = (tpt) => {
    const bkDate = date || tpt.availableDate || new Date().toISOString().slice(0, 10)
    const dest = tpt.route.split('→').pop()?.trim() || 'Karnal APMC'
    const cropId = user.crops?.[0] || 'wheat'
    const bk = {
      id: `bk-${Date.now()}`,
      transporterId: tpt.id,
      farmerName: user.name || 'Farmer',
      cropId,
      qty: cap,
      date: bkDate,
      status: 'pending',
      from: user.village || user.district || 'Farm',
      to: dest,
    }
    const invoiceNo = `INV-TRN-${String(Date.now()).slice(-6)}`
    const contractReceipt = {
      id: `ct-trn-${Date.now()}`,
      invoiceNo,
      type: 'transport',
      farmerId: user.id || user.mobile,
      buyer: `${tpt.name} (${tpt.vehicleType} · ${dest})`,
      cropId,
      qty: cap,
      price: tpt.perQ || 20,
      date: bkDate,
      status: 'Paid',
      route: tpt.route,
    }
    setData((d) => ({
      ...d,
      bookings: [bk, ...(d.bookings || [])],
      contracts: [contractReceipt, ...(d.contracts || [])],
    }))
    notify(`✅ Transport booked with ${tpt.name}! Receipt ${invoiceNo} auto-synced to Payments tab.`)
  }

  const speechText = `Rural Transport Marketplace. Showing ${list.length} available transport vehicles. Minimum capacity filtered to ${cap} quintals. Average freight ₹${maxPrice} per quintal.`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Rural Transport Marketplace & Shared Trucks"
          subtitle="Transparent freight options: Filter by vehicle type, capacity, date, price, and distance. Includes shared-truck pooling per quintal."
        />
        <ReadAloud label="Transport Marketplace" text={speechText} />
      </div>

      {/* 5 Filters Grid */}
      <Card className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Vehicle Type">
          <Select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="all">All Vehicles</option>
            {VEHICLE_TYPES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Min Capacity (q)">
          <Input
            type="number"
            value={cap}
            onChange={(e) => setCap(Math.max(1, Number(e.target.value) || 1))}
          />
        </Field>

        <Field label="Available Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        <Field label={`Max Price: ₹${maxPrice}/q`}>
          <input
            type="range"
            min="10"
            max="100"
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            className="w-full mt-2"
          />
        </Field>

        <Field label={`Max Distance: ${maxDistance} km`}>
          <input
            type="range"
            min="10"
            max="1200"
            step="20"
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="w-full mt-2"
          />
        </Field>
      </Card>

      {/* Vehicle Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {list.map((t) => {
          const cardSpeech = `${t.name}. Vehicle: ${t.vehicleType}, registration ${t.vehicleNo}. Service area: ${
            t.serviceArea
          }. Route: ${t.route}. Capacity: ${t.capacityQ} quintals. Freight rate: ₹${t.perQ} per quintal.`

          return (
            <Card key={t.id} className="overflow-hidden p-0 flex flex-col justify-between">
              <div>
                <div className="relative h-44 w-full bg-stone-200 dark:bg-stone-800">
                  <img
                    src={t.image}
                    alt={t.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="absolute top-2 left-2 flex gap-1">
                    <span className="rounded-full bg-stone-900/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
                      {t.vehicleType}
                    </span>
                    {t.coldChain && (
                      <span className="rounded-full bg-blue-600/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
                        ❄️ Cold-Chain
                      </span>
                    )}
                  </div>
                  <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
                    {t.status === 'approved' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow-lg backdrop-blur ring-1 ring-white/20">
                        <BadgeCheck className="h-3.5 w-3.5 text-white" /> Accepted by Admin
                      </span>
                    ) : t.verified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
                        Pending Review
                      </span>
                    )}
                  </div>
                </div>

                {t.status === 'approved' && (
                  <div className="bg-emerald-600 text-white text-[10px] font-bold px-3.5 py-1 flex items-center justify-between shadow-sm">
                    <span>✓ ACCEPTED BY ADMIN · LIVE MARKETPLACE</span>
                    <span className="opacity-90">Instant Booking Ready</span>
                  </div>
                )}

                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-base">
                        {t.name}
                      </h3>
                      <p className="text-xs text-stone-500 flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {t.serviceArea} ({t.km} km away)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <span className="text-[10px] text-stone-500 uppercase">Effective Freight</span>
                        <p className="font-display text-xl font-bold text-leaf">₹{t.perQ}/q</p>
                      </div>
                      <ReadAloud label={t.name} text={cardSpeech} />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 dark:text-stone-300 py-1 border-y dark:border-stone-700">
                    <span>
                      Capacity: <strong>{t.capacityQ} Quintals</strong>
                    </span>
                    <span>
                      Available: <strong>{t.availableDate}</strong>
                    </span>
                    <span>
                      Base: ₹{t.charge} ({t.chargeType === 'perKm' ? 'per km' : 'per q'})
                    </span>
                    <span>
                      Route: <strong>{t.route}</strong>
                    </span>
                  </div>

                  {t.pooling && (
                    <div className="rounded-xl bg-teal-50 p-2 text-xs font-medium text-teal-900 dark:bg-teal-950/40 dark:text-teal-200 flex items-center gap-1.5">
                      <Users className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
                      <span>Shared-Truck Pooling Enabled: Split freight cost @ ₹{t.perQ}/q across farmers.</span>
                    </div>
                  )}

                  <div className="pt-1">
                    <SourceBadge source={t.source} updatedAt={t.updatedAt} cached={!online} />
                  </div>
                </div>
              </div>

              {/* Action Buttons: Call, WhatsApp, SMS, Booking */}
              <div className="border-t bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-850 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleCall(t.mobile)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                >
                  <Phone className="h-3.5 w-3.5 text-emerald-600" /> Call
                </button>
                <Button
                  variant="ghost"
                  onClick={() => openInquiryModal(t)}
                  className="text-xs py-1.5 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                >
                  WhatsApp
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => openInquiryModal(t)}
                  className="text-xs py-1.5"
                >
                  <MessageSquare className="h-3.5 w-3.5" /> SMS
                </Button>
                <Button
                  variant="primary"
                  className="text-xs py-1.5 ml-auto bg-leaf hover:bg-leaf-deep"
                  onClick={() => book(t)}
                >
                  Request Booking
                </Button>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Inquiry Customization Modal */}
      {activeTpt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-lg space-y-4 bg-white dark:bg-stone-900 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3 dark:border-stone-800">
              <div>
                <h3 className="font-display text-base font-bold text-stone-900 dark:text-stone-100">
                  Transport Freight Query: {activeTpt.name}
                </h3>
                <p className="text-xs text-stone-500">
                  {activeTpt.vehicleType} ({activeTpt.vehicleNo}) · Route: {activeTpt.route}
                </p>
              </div>
              <button
                onClick={() => setActiveTpt(null)}
                className="rounded-full p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-400 block mb-1">
                  Transporter Contact Number:
                </label>
                <Input
                  value={targetPhone}
                  onChange={(e) => setTargetPhone(e.target.value)}
                  placeholder="10-digit mobile"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-400 block mb-1">
                  Drafted Message ({lang.toUpperCase()}):
                </label>
                <textarea
                  rows={4}
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-2.5 text-xs outline-none focus:ring-2 focus:ring-leaf dark:border-stone-700 dark:bg-stone-950"
                />
                <p className="mt-1 text-[11px] text-stone-500">
                  Length: {customMsg.length} characters (Estimated {Math.ceil(customMsg.length / 160)} SMS)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t pt-3 dark:border-stone-800">
              <Button variant="ghost" onClick={() => setActiveTpt(null)}>
                Cancel
              </Button>
              <Button onClick={handleSms} className="bg-stone-800 hover:bg-stone-700 text-xs">
                <MessageSquare className="h-3.5 w-3.5 mr-1" /> Open SMS App
              </Button>
              <Button onClick={handleWhatsApp} className="bg-emerald-600 hover:bg-emerald-500 text-xs">
                <Send className="h-3.5 w-3.5 mr-1" /> Send via WhatsApp
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
