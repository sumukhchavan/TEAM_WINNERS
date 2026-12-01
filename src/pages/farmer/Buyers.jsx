import { useMemo, useState } from 'react'
import {
  BadgeCheck,
  Phone,
  MessageSquare,
  Building2,
  MapPin,
  Send,
  X,
  History,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import SourceBadge from '../../components/SourceBadge'
import ReadAloud from '../../components/ReadAloud'
import { Button, Card, PageTitle, Select, Input } from '../../components/ui'
import { CROPS, locName } from '../../data/catalog'
import { useApp } from '../../context/AppContext'
import { supabase } from '../../lib/supabase'

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
}

function getPrefilledMessage(lang, { name, crop, qty, price, village, district }) {
  const tpls = {
    en: `Hello ${name}, I have ${qty}q of ${crop} available from ${village}, ${district}. Expected rate: ₹${price}/q. Please share your delivery terms. - KisanSetu`,
    hi: `नमस्ते ${name}, मेरे पास ${village}, ${district} से ${qty} क्विंटल ${crop} उपलब्ध है। अपेक्षित दर: ₹${price}/क्विंटल। कृपया अपनी खरीद शर्तें बताएं। - किसानसेतु`,
    kn: `ನಮಸ್ಕಾರ ${name}, ನನ್ನ ಬಳಿ ${village}, ${district} ನಿಂದ ${qty} ಕ್ವಿಂಟಲ್ ${crop} ಲಭ್ಯವಿದೆ. ನಿರೀಕ್ಷಿತ ದರ: ₹${price}/ಕ್ವಿಂಟಲ್. ದಯವಿಟ್ಟು ನಿಯಮಗಳನ್ನು ತಿಳಿಸಿ. - ಕಿಸಾನ್‌ಸೇತು`,
    mr: `नमस्कार ${name}, माझ्याकडे ${village}, ${district} मधून ${qty} क्विंटल ${crop} उपलब्ध आहे. अपेक्षित दर: ₹${price}/क्विंटल. कृपया अटी सांगा. - किसानसेतू`,
    pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${name}, ਮੇਰੇ ਕੋਲ ${village}, ${district} ਤੋਂ ${qty} ਕੁਇੰਟਲ ${crop} ਉਪਲਬਧ ਹੈ। ਭਾਅ: ₹${price}/ਕੁਇੰਟਲ। ਕਿਰਪਾ ਕਰਕੇ ਸ਼ਰਤਾਂ ਦੱਸੋ। - ਕਿਸਾਨਸੇਤੂ`,
    ta: `வணக்கம் ${name}, என்னிடம் ${village}, ${district} இலிருந்து ${qty} குவிண்டால் ${crop} உள்ளது. விலை: ₹${price}/குவிண்டால். உங்கள் விதிமுறைகளை தெரிவிக்கவும். - கிசான்சேது`,
    te: `నమస్కారం ${name}, నా వద్ద ${village}, ${district} నుండి ${qty} క్విಂಟాళ్ల ${crop} ఉంది. ధర: ₹${price}/క్విಂಟాల్. దయచేసి వివరాలు తెలపండి. - కిసాన్‌సేతు`,
  }
  return tpls[lang] || tpls.en
}

export default function Buyers() {
  const { data, setData, lang, cropName, user, online, notify } = useApp()
  const [crop, setCrop] = useState(user.crops?.[0] || 'all')
  const [qty, setQty] = useState(20)

  // Inquiry modal state
  const [activeBuyer, setActiveBuyer] = useState(null)
  const [customMsg, setCustomMsg] = useState('')
  const [targetPhone, setTargetPhone] = useState('')
  const [showHistory, setShowHistory] = useState(false)

  const list = useMemo(
    () =>
      (data.buyers || []).filter(
        (b) =>
          b.status === 'approved' &&
          (crop === 'all' || b.cropId === crop) &&
          b.qty >= Number(qty || 0)
      ),
    [data, crop, qty]
  )

  const openInquiryModal = (b) => {
    setActiveBuyer(b)
    setTargetPhone(b.mobile || '9876543211')
    const msg = getPrefilledMessage(lang, {
      name: b.name,
      crop: cropName(b.cropId),
      qty: b.qty,
      price: b.price,
      village: user.village || 'Taraori',
      district: user.district || 'Karnal',
    })
    setCustomMsg(msg)
  }

  const validatePhone = (num) => {
    const clean = num.replace(/\D/g, '')
    return clean.length === 10 && /^[6-9]/.test(clean)
  }

  const logInquiry = (actionType) => {
    if (!validatePhone(targetPhone)) {
      notify('Invalid phone number. Must be a 10-digit Indian mobile starting with 6-9.')
      return false
    }

    const item = {
      id: `inq-${Date.now()}`,
      buyerId: activeBuyer.id,
      buyerName: activeBuyer.name,
      cropId: activeBuyer.cropId,
      mobile: targetPhone,
      message: customMsg,
      action: actionType,
      sentAt: Date.now(),
      status: 'Sent',
    }

    if (supabase && online) {
      supabase.from('inquiries').insert([
        {
          recipient_name: activeBuyer.name,
          mobile: targetPhone,
          crop_id: activeBuyer.cropId,
          message: customMsg,
          action: actionType,
        },
      ]).then(({ error }) => {
        if (error) console.warn('[Supabase Inquiry Insert Warning]:', error.message)
      })
    }

    setData((prev) => ({
      ...prev,
      inquiries: [item, ...(prev.inquiries || [])],
      notifications: [
        {
          id: `notif-${Date.now()}`,
          role: 'buyer',
          title: `New Inquiry from Farmer ${user.name || 'Farmer'}`,
          body: `${cropName(activeBuyer.cropId)} · ${targetPhone} · "${customMsg.slice(0, 50)}..."`,
          at: Date.now(),
        },
        ...(prev.notifications || []),
      ],
    }))

    notify(`Inquiry logged successfully via ${actionType}`)
    return true
  }

  const handleWhatsApp = () => {
    if (!logInquiry('WhatsApp')) return
    const encoded = encodeURIComponent(customMsg)
    window.open(`https://wa.me/91${targetPhone}?text=${encoded}`, '_blank')
    setActiveBuyer(null)
  }

  const handleSms = () => {
    if (!logInquiry('SMS')) return
    const sep = isIOS() ? '&' : '?'
    const encoded = encodeURIComponent(customMsg)
    window.location.href = `sms:+91${targetPhone}${sep}body=${encoded}`
    setActiveBuyer(null)
  }

  const handleCall = (phone) => {
    if (!validatePhone(phone)) {
      notify('Invalid phone number format')
      return
    }
    window.location.href = `tel:+91${phone}`
  }

  const inquiries = data.inquiries || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle
          title="Nearby Verified Buyers & Direct Procurement"
          subtitle="Direct procurement with verified corporate buyers, mills, and traders. Zero commission."
        />
        <div className="flex items-center gap-2">
          <ReadAloud
            label="Verified Buyers"
            text={`Verified corporate buyers list. Showing ${list.length} direct purchase offers matching your criteria. You can call, WhatsApp, or send SMS inquiries.`}
          />
          <Button
            variant={showHistory ? 'primary' : 'ghost'}
            onClick={() => setShowHistory(!showHistory)}
            className="text-xs py-1.5 flex items-center gap-1.5"
          >
            <History className="h-3.5 w-3.5" />
            Inquiry History ({inquiries.length})
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <Card className="flex flex-wrap items-center gap-3">
        <div className="w-48">
          <label className="text-xs font-semibold text-stone-500 block mb-1">Filter by Crop:</label>
          <Select value={crop} onChange={(e) => setCrop(e.target.value)}>
            <option value="all">All Crops</option>
            {CROPS.map((c) => (
              <option key={c.id} value={c.id}>
                {locName(c.name, lang)}
              </option>
            ))}
          </Select>
        </div>

        <div className="w-40">
          <label className="text-xs font-semibold text-stone-500 block mb-1">Minimum Lot Size:</label>
          <Select value={qty} onChange={(e) => setQty(e.target.value)}>
            {[0, 5, 20, 50, 100, 200].map((n) => (
              <option key={n} value={n}>
                {n === 0 ? 'Any Quantity' : `≥ ${n} Quintals`}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Inquiry History Section (Toggleable) */}
      {showHistory && (
        <Card className="border-2 border-emerald-500/40 bg-emerald-50/20">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-semibold text-stone-900 dark:text-stone-100 flex items-center gap-2 text-sm">
              <History className="h-4 w-4 text-leaf" /> My Outgoing Inquiries Ledger
            </h3>
            <span className="text-xs text-stone-500">{inquiries.length} total logged</span>
          </div>

          {inquiries.length === 0 ? (
            <p className="text-xs text-stone-500 py-3 text-center">
              No inquiries sent yet. Click 'WhatsApp' or 'SMS' on any buyer card to send a prefilled inquiry.
            </p>
          ) : (
            <div className="divide-y divide-stone-200 dark:divide-stone-700 max-h-60 overflow-y-auto">
              {inquiries.map((inq) => (
                <div key={inq.id} className="py-2.5 text-xs flex justify-between items-center gap-2">
                  <div>
                    <span className="font-bold text-stone-900 dark:text-stone-100">{inq.buyerName}</span>
                    <span className="text-stone-500 ml-2">({cropName(inq.cropId)})</span>
                    <p className="text-stone-600 dark:text-stone-400 mt-0.5 line-clamp-1 italic">
                      "{inq.message}"
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      {inq.action}
                    </span>
                    <p className="text-[10px] text-stone-400 mt-0.5">
                      {new Date(inq.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Buyers Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {list.length === 0 ? (
          <div className="col-span-2 py-10 text-center text-stone-500">
            No buyers currently seeking this specific lot size. Try selecting "All Crops" or lowering minimum lot size.
          </div>
        ) : (
          list.map((b) => {
            const speechText = `${b.name}. Located at ${b.location}. Seeking ${b.qty} quintals of ${cropName(
              b.cropId
            )}. Offered price: ₹${b.price} per quintal. Status: ${b.verified ? 'Verified Buyer' : 'Pending verification'}.`

            return (
              <Card key={b.id} className="flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-stone-900 dark:text-stone-100 text-base">
                        {b.name}
                      </h3>
                      <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" /> {b.location} ({b.district?.toUpperCase() || 'DISTRICT'})
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {b.status === 'approved' || b.verified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white shadow">
                          <BadgeCheck className="h-3.5 w-3.5" /> Accepted by Admin
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                          Under Review
                        </span>
                      )}
                      <ReadAloud label={b.name} text={speechText} />
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl bg-stone-50 p-2.5 dark:bg-stone-800 text-xs">
                    <div className="flex justify-between">
                      <span className="text-stone-500">Required Crop:</span>
                      <strong className="text-stone-800 dark:text-stone-200">{cropName(b.cropId)}</strong>
                    </div>
                    <div className="flex justify-between mt-1">
                      <span className="text-stone-500">Order Quantity:</span>
                      <strong>{b.qty} Quintals</strong>
                    </div>
                    <div className="flex justify-between mt-1 text-sm font-bold text-leaf">
                      <span>Offered Spot Price:</span>
                      <span>₹{b.price.toLocaleString('en-IN')}/q</span>
                    </div>
                  </div>

                  <div className="mt-2.5">
                    <SourceBadge source={b.source} updatedAt={b.updatedAt} cached={!online} />
                  </div>
                </div>

                {/* Direct Communication Buttons */}
                <div className="border-t pt-3 dark:border-stone-700 flex flex-wrap gap-2">
                  <button
                    onClick={() => handleCall(b.mobile)}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
                  >
                    <Phone className="h-3.5 w-3.5 text-emerald-600" /> Call ({b.mobile})
                  </button>
                  <Button
                    variant="ghost"
                    onClick={() => openInquiryModal(b)}
                    className="text-xs py-1.5 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                  >
                    WhatsApp Inquiry
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => openInquiryModal(b)}
                    className="text-xs py-1.5"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> SMS Draft
                  </Button>
                </div>
              </Card>
            )
          })
        )}
      </div>

      {/* Inquiry Customization Modal */}
      {activeBuyer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-lg space-y-4 bg-white dark:bg-stone-900 shadow-2xl">
            <div className="flex justify-between items-center border-b pb-3 dark:border-stone-800">
              <div>
                <h3 className="font-display text-base font-bold text-stone-900 dark:text-stone-100">
                  Send Direct Inquiry to {activeBuyer.name}
                </h3>
                <p className="text-xs text-stone-500">
                  Crop: {cropName(activeBuyer.cropId)} · Rate: ₹{activeBuyer.price}/q
                </p>
              </div>
              <button
                onClick={() => setActiveBuyer(null)}
                className="rounded-full p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-400 block mb-1">
                  Buyer Mobile Number:
                </label>
                <Input
                  value={targetPhone}
                  onChange={(e) => setTargetPhone(e.target.value)}
                  placeholder="10-digit mobile"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600 dark:text-stone-400 block mb-1">
                  Editable Message ({lang.toUpperCase()} template):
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
              <Button variant="ghost" onClick={() => setActiveBuyer(null)}>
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
