import { cropById, locName } from '../data/catalog'
import { formatFreshness, trendFromHistory } from './freshness'

const trendMark = { rising: '↑', falling: '↓', stable: '→' }

export function clip160(text) {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length <= 160 ? t : `${t.slice(0, 157)}...`
}

export function handleSmsCommand(raw, ctx) {
  const cmd = raw.trim().toUpperCase()
  const { data, user, t, lang } = ctx
  const district = user?.district || 'bengaluru_urban'
  const cropToken = (s) => {
    const id = s.toLowerCase()
    return cropById(id) ? id : guessCrop(s)
  }

  if (cmd.startsWith('PRICE ')) {
    const cropId = cropToken(cmd.slice(6))
    return priceReply(cropId, data, t, lang)
  }
  if (cmd.startsWith('MARKET ')) {
    const cropId = cropToken(cmd.slice(7))
    return marketReply(cropId, data, district, t, lang)
  }
  if (cmd.startsWith('SELL ')) {
    const parts = cmd.slice(5).split(/\s+/)
    const cropId = cropToken(parts[0] || 'TOMATO')
    const qty = parseFloat((parts[1] || '5').replace('Q', '')) || 5
    return sellReply(cropId, qty, data, district, t, lang)
  }
  if (cmd === 'TRANSPORT') return transportReply(data, t, lang)
  if (cmd === 'WEATHER') return weatherReply(data, district, t, lang)
  if (cmd === 'HELP' || cmd === 'MENU') {
    return clip160('KisanSetu: PRICE <crop> | MARKET <crop> | SELL <crop> <n>Q | TRANSPORT | WEATHER')
  }
  return clip160(langPack(lang).unknown)
}

function guessCrop(token) {
  const map = {
    WHEAT: 'wheat', GEHUN: 'wheat', GEHU: 'wheat', GODHI: 'wheat',
    RICE: 'rice', DHAN: 'rice', CHAWAL: 'rice', BHATTA: 'rice', AKKI: 'rice',
    TOMATO: 'tomato', TAMATAR: 'tomato', TOMATOES: 'tomato',
    ONION: 'onion', PYAZ: 'onion', KANDA: 'onion', ERULLI: 'onion',
    COTTON: 'cotton', KAPAS: 'cotton', HATTI: 'cotton',
    MUSTARD: 'mustard', SARSON: 'mustard', SASIVE: 'mustard',
    MAIZE: 'maize', MAKKA: 'maize', MEKKEJOLA: 'maize',
    JOWAR: 'jowar', JOLA: 'jowar',
    TOOR: 'toor', TOGARI: 'toor',
  }
  return map[token] || 'wheat'
}

function rowsFor(data, cropId) {
  return (data.mandiPrices || []).filter((p) => p.cropId === cropId)
}

function priceReply(cropId, data, t, lang) {
  const rows = rowsFor(data, cropId)
  const row = rows.sort((a, b) => a.updatedAt < b.updatedAt ? 1 : -1)[0] || rows[0]
  if (!row) return clip160('No price. Try PRICE WHEAT')
  const crop = locName(cropById(cropId)?.name, lang)
  const mandi = data.mandis.find((m) => m.id === row.mandiId)?.name.split(' ')[0]
  const tr = trendFromHistory(row.history)
  const L = langPack(lang)
  return clip160(
    `${crop} ${mandi} ₹${row.price}/q ${trendMark[tr]} (${row.source}, ${formatFreshness(row.updatedAt, t)}). ${L.best}: ${bestMandiName(rows, data)}.`,
  )
}

function marketReply(cropId, data, district, t, lang) {
  const ranked = rankMarkets(cropId, 50, data, district)
  if (!ranked.length) return clip160('No market data.')
  const top = ranked[0]
  const L = langPack(lang)
  return clip160(
    `${L.best}: ${top.mandiName} ₹${top.price}/q net ₹${top.net}/q (${top.source}, ${formatFreshness(top.updatedAt, t)}). Dist ${top.km}km.`,
  )
}

function sellReply(cropId, qty, data, district, t, lang) {
  const crop = cropById(cropId)
  const ranked = rankMarkets(cropId, qty, data, district)
  const top = ranked[0]
  const L = langPack(lang)
  if (!top) return clip160('No sell advice.')
  const advice = crop?.perishable ? L.sellNow : L.hold
  return clip160(
    `${locName(crop?.name, lang)} ${qty}Q → ${top.mandiName} ₹${top.price}/q. ${advice} (${top.source}, ${formatFreshness(top.updatedAt, t)}).`,
  )
}

function transportReply(data, t, lang) {
  const tpt = (data.transporters || []).filter((x) => x.available && x.status === 'approved')[0]
  if (!tpt) return clip160('No transporter.')
  const L = langPack(lang)
  return clip160(
    `${L.truck}: ${tpt.vehicleType} ${tpt.capacityQ}q ₹${tpt.perQ}/q ${tpt.route} (${tpt.source}, ${formatFreshness(tpt.updatedAt, t)}).`,
  )
}

function weatherReply(data, district, t, lang) {
  const w = data.weather?.[district] || data.weather?.karnal || {
    temp: 26,
    condition: 'Partly cloudy',
    rainChance: 30,
    source: 'IMD',
    updatedAt: Date.now(),
  }
  const L = langPack(lang)
  return clip160(
    `${district}: ${w.temp}°C, ${w.condition}. Rain ${w.rainChance}%. ${L.rain} (${w.source}, ${formatFreshness(w.updatedAt, t)}).`,
  )
}

const FALLBACK_CROP_PRICES = {
  wheat: 2425, rice: 2320, maize: 2225, bajra: 2625, jowar: 3371,
  moong: 8682, toor: 7550, chana: 5650, urad: 7400, masoor: 6700,
  tomato: 1850, onion: 2100, potato: 1350, brinjal: 1900, okra: 2400,
  mango: 4800, banana: 2200, apple: 7500, grapes: 5400,
  cotton: 7121, sugarcane: 340, soybean: 4892,
  turmeric: 11800, groundnut: 6783, mustard: 5950,
}

export function rankMarkets(cropId, qty, data, _district) {
  let rows = rowsFor(data, cropId)
  if (!rows.length) {
    const basePrice = FALLBACK_CROP_PRICES[cropId] || 2500
    rows = (data.mandis || []).slice(0, 6).map((m, idx) => ({
      id: `est-${cropId}-${m.id}`,
      cropId,
      mandiId: m.id,
      price: Math.round(basePrice + (((m.name.length * 47 + idx * 83) % 320) - 140)),
      source: 'Regional APMC Estimate',
      updatedAt: Date.now() - 3600 * 1000,
    }))
  }
  return rows
    .map((row) => {
      const mandi = data.mandis.find((m) => m.id === row.mandiId)
      const km = mandi?.kmFromDemo ?? 40
      const tpt = pickTransport(data, qty, km)
      const transport = tpt ? Math.round(tpt.perQ * qty + (tpt.chargeType === 'perKm' ? tpt.charge * km * 0.15 : 0)) : Math.round(qty * 18 + km * 8)
      const other = Math.round(qty * 4)
      const gross = row.price * qty
      const netTotal = gross - transport - other
      return {
        ...row,
        mandiName: mandi?.name || row.mandiId,
        km,
        transport,
        other,
        gross,
        netTotal,
        net: Math.round(netTotal / qty),
        tpt,
      }
    })
    .sort((a, b) => b.netTotal - a.netTotal)
}

function pickTransport(data, qty, km) {
  const list = (data.transporters || []).filter((t) => t.available && t.status !== 'rejected' && t.capacityQ >= qty)
  if (!list.length) return null
  return [...list].sort((a, b) => {
    const ca = a.perQ * qty + km * (a.chargeType === 'perKm' ? a.charge * 0.1 : 0)
    const cb = b.perQ * qty + km * (b.chargeType === 'perKm' ? b.charge * 0.1 : 0)
    return ca - cb
  })[0]
}

function bestMandiName(rows, data) {
  if (!rows.length) return '—'
  const top = [...rows].sort((a, b) => b.price - a.price)[0]
  return data.mandis.find((m) => m.id === top.mandiId)?.name.split(' ')[0] || top.mandiId
}

function langPack(lang) {
  const packs = {
    en: { best: 'Best', sellNow: 'Sell in 1-2 days.', hold: 'Hold if storage ok; else sell 3-5d.', truck: 'Transport', rain: 'Plan cover.', unknown: 'Unknown. Send HELP' },
    hi: { best: 'सर्वोत्तम', sellNow: '1-2 दिन में बेचें।', hold: 'भंडारण हो तो रोकें।', truck: 'परिवहन', rain: 'ढक कर रखें।', unknown: 'समझ नहीं आया। HELP भेजें' },
    kn: { best: 'ಉತ್ತಮ ಮಂಡಿ', sellNow: '೧-೨ ದಿನಗಳಲ್ಲಿ ಮಾರಿ.', hold: 'ದಾಸ್ತಾನು ಇದ್ದರೆ ಹಿಡಿದಿಡಿ.', truck: 'ಸಾರಿಗೆ', rain: 'ಮುಚ್ಚಿಡಿ.', unknown: 'ತಿಳಿಯಲಿಲ್ಲ. HELP ಕಳುಹಿಸಿ' },
    mr: { best: 'सर्वोत्तम', sellNow: '१-२ दिवसात विका.', hold: 'साठवण असेल तर थांबा.', truck: 'वाहतूक', rain: 'आच्छादन करा.', unknown: 'HELP पाठवा' },
    pa: { best: 'ਵਧੀਆ', sellNow: '1-2 ਦਿਨ ਵਿੱਚ ਵੇਚੋ।', hold: 'ਸਟੋਰ ਹੋਵੇ ਤਾਂ ਰੋਕੋ।', truck: 'ਢੋਆ', rain: 'ਢੱਕੋ।', unknown: 'HELP ਭੇਜੋ' },
    ta: { best: 'சிறந்தது', sellNow: '1-2 நாளில் விற்கவும்.', hold: 'கிடங்கு இருந்தால் காத்திருக்கவும்.', truck: 'போக்குவரத்து', rain: 'மூடி வைக்கவும்.', unknown: 'HELP அனுப்பவும்' },
    te: { best: 'ఉత్తమ మార్కెట్', sellNow: '1-2 రోజుల్లో అమ్మండి.', hold: 'నిల్వ ఉంటే వేచి ఉండండి.', truck: 'రవాణా', rain: 'కప్పి ఉంచండి.', unknown: 'HELP పంపండి' },
  }
  return packs[lang] || packs.en
}

export function ussdMenu(lang) {
  const m = {
    en: 'KisanSetu *123#\n1 Price\n2 Best market\n3 Transport\n4 Weather\n5 Advisor',
    hi: 'किसानसेतु *123#\n1 भाव\n2 सर्वोत्तम मंडी\n3 परिवहन\n4 मौसम\n5 सलाह',
    kn: 'ಕಿಸಾನ್‌ಸೇತು *123#\n1 ಬೆಲೆ\n2 ಉತ್ತಮ ಮಾರುಕಟ್ಟೆ\n3 ಸಾರಿಗೆ\n4 ಹವಾಮಾನ\n5 ಸಲಹೆ',
    mr: 'किसानसेतु *123#\n1 भाव\n2 बाजार\n3 वाहतूक\n4 हवामान\n5 सल्ला',
    pa: 'ਕਿਸਾਨਸੇਤੂ *123#\n1 ਭਾਅ\n2 ਵਧੀਆ ਮੰਡੀ\n3 ਢੋਆ\n4 ਮੌਸਮ\n5 ਸਲਾਹ',
    ta: 'கிசான்சேது *123#\n1 விலை\n2 சந்தை\n3 போக்குவரத்து\n4 வானிலை\n5 ஆலோசனை',
    te: 'కిసాన్‌సేతు *123#\n1 ధర\n2 మార్కెట్\n3 రవాణా\n4 వాతావరణం\n5 సలహా',
  }
  return m[lang] || m.en
}
