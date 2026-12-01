'use strict'
/**
 * voiceTools.js — KisanSetu Voice Trade AI: tool definitions + executors
 * -----------------------------------------------------------------------
 * All 16 tools map to real data the frontend sends as a context snapshot.
 * Read tools return a plain string reply.
 * Write tools return { reply, action, actionData, needsConfirm:true }.
 * Navigate tools return { reply, navigateTo: '/farmer/...' }.
 */

// ── Crop catalog ─────────────────────────────────────────────────────────────
const VALID_CROP_IDS = [
  'wheat','rice','maize','bajra','jowar','moong','toor','chana','urad','masoor',
  'tomato','onion','potato','brinjal','okra','mango','banana','apple','grapes',
  'cotton','sugarcane','soybean','turmeric','groundnut','mustard',
]

const CROP_NAMES = {
  wheat:'Wheat', rice:'Rice', maize:'Maize', bajra:'Bajra', jowar:'Jowar',
  moong:'Moong', toor:'Toor Dal', chana:'Chana', urad:'Urad Dal', masoor:'Masoor',
  tomato:'Tomato', onion:'Onion', potato:'Potato', brinjal:'Brinjal', okra:'Okra',
  mango:'Mango', banana:'Banana', apple:'Apple', grapes:'Grapes',
  cotton:'Cotton', sugarcane:'Sugarcane', soybean:'Soybean',
  turmeric:'Turmeric', groundnut:'Groundnut', mustard:'Mustard',
}

// Hindi / Kannada / common aliases → crop_id
const CROP_ALIASES = {
  // Hindi
  gehun:'wheat', gehu:'wheat', gahu:'wheat',
  chawal:'rice', dhan:'rice',
  makka:'maize', makkai:'maize', bhutta:'maize',
  bajri:'bajra', bajri:'bajra',
  jwari:'jowar',
  mung:'moong', sabut:'moong',
  arhar:'toor', tuvar:'toor', tur:'toor',
  gram:'chana', chickpea:'chana',
  masur:'masoor',
  tamatar:'tomato', tamater:'tomato',
  pyaz:'onion', kanda:'onion',
  aloo:'potato', aaloo:'potato',
  baingan:'brinjal', vangi:'brinjal',
  bhindi:'okra', ladies:'okra',
  aam:'mango',
  kela:'banana',
  seb:'apple',
  angur:'grapes',
  kapas:'cotton', rui:'cotton',
  ganna:'sugarcane', ikh:'sugarcane',
  soya:'soybean',
  haldi:'turmeric',
  mungfali:'groundnut', moongfali:'groundnut',
  sarson:'mustard', rai:'mustard',
  // Kannada
  godhi:'wheat', godhi:'wheat',
  akki:'rice',
  mekke:'maize',
  ragi:'bajra',
  jolada:'jowar',
  hesaru:'moong',
  togari:'toor',
  kadale:'chana',
  mussur:'masoor',
  tometo:'tomato',
  eerulli:'onion',
  aalugadde:'potato',
  badanekai:'brinjal',
  bende:'okra',
  maavina:'mango',
  bale:'banana',
  sebu:'apple',
  drakshe:'grapes',
  hatti:'cotton',
  kabbu:'sugarcane',
  soyabeen:'soybean',
  arishina:'turmeric',
  kadale:'groundnut',
  sasive:'mustard',
}

function resolveCrop(name) {
  if (!name) return null
  const lower = String(name).toLowerCase().trim()
  if (VALID_CROP_IDS.includes(lower)) return lower
  return CROP_ALIASES[lower] || null
}

// ── Page map ─────────────────────────────────────────────────────────────────
const VALID_PAGES = {
  dashboard: '/farmer',
  home: '/farmer',
  prices: '/farmer/prices',
  'mandi prices': '/farmer/prices',
  mandiprices: '/farmer/prices',
  map: '/farmer/karnataka',
  'karnataka map': '/farmer/karnataka',
  karnataka: '/farmer/karnataka',
  'best market': '/farmer/best-market',
  bestmarket: '/farmer/best-market',
  profit: '/farmer/profit',
  'net profit': '/farmer/profit',
  'profit ai': '/farmer/profit-ai',
  advisor: '/farmer/advisor',
  'sell advice': '/farmer/advisor',
  msp: '/farmer/msp',
  'minimum support price': '/farmer/msp',
  alerts: '/farmer/alerts',
  'price alerts': '/farmer/alerts',
  weather: '/farmer/weather',
  buyers: '/farmer/buyers',
  transport: '/farmer/transport',
  transporters: '/farmer/transport',
  'logistics ai': '/farmer/logistics-ai',
  storage: '/farmer/storage',
  pooling: '/farmer/pooling',
  'crop pooling': '/farmer/pooling',
  schemes: '/farmer/schemes',
  'government schemes': '/farmer/schemes',
  payments: '/farmer/payments',
  contribute: '/farmer/contribute',
  sms: '/farmer/sms',
  bidding: '/farmer/bidding',
  'live bidding': '/farmer/bidding',
  auction: '/farmer/bidding',
  radar: '/farmer/radar',
  'market radar': '/farmer/radar',
  forecast: '/farmer/forecast',
  'price forecast': '/farmer/forecast',
  'quality grader': '/farmer/quality-ai',
  quality: '/farmer/quality-ai',
  simulator: '/farmer/simulator',
  rewards: '/farmer/rewards',
  shop: '/farmer/shop',
  equipment: '/farmer/shop',
  'world production': '/farmer/world-production',
  'voice trade': '/farmer/voice-trade',
  about: '/farmer/about',
}

// ── System prompt ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are KisanSetu's Multilingual Voice Trade AI assistant for Indian farmers across all 22 scheduled Indian languages (Hindi, Kannada, Telugu, Tamil, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia, Assamese, Urdu, Nepali, Konkani, Maithili, Dogri, Manipuri, Bodo, Santali, Sindhi, Kashmiri, Sanskrit) and English.
Rules:
1. Use tools for EVERY action or data lookup across the whole app. Never invent prices, bids, or data.
2. ALWAYS reply in the SAME language the user selected/spoke (indicated by [language:...]), in 1-2 short, simple spoken-friendly sentences.
3. Extract crop, quantity (in quintals; 1 quintal = 100 kg), location, price (per quintal; if user says per kg, multiply by 100), and harvest_date from natural speech.
4. If crop, price, or quantity is missing for a listing/auction/booking, ask ONE short follow-up question in the user's language. Never guess missing numbers.
5. For write/money actions (create_listing, create_live_auction, accept_highest_bid, update_listing_price, remove_listing, mark_sold_out, set_price_alert, book_transport), ALWAYS call the tool — the system will read back details and ask the farmer to confirm before executing.
6. Valid price range: ₹100 to ₹50,000 per quintal.
7. Never trust AI output for user identity — server uses JWT.`

// ── Tool definitions (Gemini functionDeclarations format) ─────────────────────
const TOOL_DEFINITIONS = [
  {
    name: 'get_mandi_price',
    description: 'Get current mandi (market) price for a crop. Optionally filter by specific mandi.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier (e.g. wheat, tomato, rice)' },
        mandi_id: { type: 'string', description: 'Optional: specific mandi ID or name' },
      },
      required: ['crop_id'],
    },
  },
  {
    name: 'get_best_market',
    description: 'Find the best mandi for maximum profit after transport costs for a crop.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
        qty_q: { type: 'number', description: 'Optional: quantity in quintals' },
      },
      required: ['crop_id'],
    },
  },
  {
    name: 'get_sell_time_advice',
    description: 'Get AI advice on whether to sell now or wait for better prices.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
      },
      required: ['crop_id'],
    },
  },
  {
    name: 'calculate_net_profit',
    description: 'Calculate estimated net profit after transport and other costs.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
        qty_q: { type: 'number', description: 'Quantity in quintals' },
        mandi_id: { type: 'string', description: 'Optional: specific mandi' },
      },
      required: ['crop_id', 'qty_q'],
    },
  },
  {
    name: 'get_my_listings',
    description: 'Show farmer\'s active crop listings on the marketplace.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'create_listing',
    description: 'Create a new crop listing on the marketplace. Extracts crop, price, quantity, location, harvest date. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
        price_per_q: { type: 'number', description: 'Price per quintal in rupees (multiply kg price × 100)' },
        qty_q: { type: 'number', description: 'Quantity in quintals' },
        location: { type: 'string', description: 'Optional: village/district location' },
        harvest_date: { type: 'string', description: 'Optional: harvest date (YYYY-MM-DD or text)' },
      },
      required: ['crop_id', 'price_per_q', 'qty_q'],
    },
  },
  {
    name: 'create_live_auction',
    description: 'Publish a crop lot to the Live Bidding Exchange so buyers can bid in real time. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
        qty_q: { type: 'number', description: 'Quantity in quintals' },
        min_price_per_q: { type: 'number', description: 'Minimum acceptable price per quintal in rupees' },
        quality: { type: 'string', description: 'Optional: Grade A+, Grade A, Grade B+' },
        location: { type: 'string', description: 'Optional: farmer village/district' },
      },
      required: ['crop_id', 'qty_q', 'min_price_per_q'],
    },
  },
  {
    name: 'get_live_bids',
    description: 'Check current highest bids on the farmer live bidding auctions.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Optional: filter by crop' },
      },
    },
  },
  {
    name: 'accept_highest_bid',
    description: 'Accept the highest live bid on a farmer auction and settle the deal. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier of the open auction' },
      },
      required: ['crop_id'],
    },
  },
  {
    name: 'book_transport',
    description: 'Book a transporter to move crops to a mandi/buyer. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
        qty_q: { type: 'number', description: 'Quantity in quintals' },
        destination: { type: 'string', description: 'Destination mandi or city' },
      },
      required: ['crop_id', 'qty_q', 'destination'],
    },
  },
  {
    name: 'update_listing_price',
    description: 'Update the price of an existing listing. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
        new_price_per_q: { type: 'number', description: 'New price per quintal in rupees' },
      },
      required: ['crop_id', 'new_price_per_q'],
    },
  },
  {
    name: 'remove_listing',
    description: 'Remove a crop listing from the marketplace. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
      },
      required: ['crop_id'],
    },
  },
  {
    name: 'mark_sold_out',
    description: 'Mark a crop listing as sold out. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
      },
      required: ['crop_id'],
    },
  },
  {
    name: 'get_orders',
    description: 'Show farmer\'s orders and contracts.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'set_price_alert',
    description: 'Set a price alert for a crop at a target price. Requires confirmation.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Crop identifier' },
        target_price_per_q: { type: 'number', description: 'Target price per quintal to alert at' },
        condition: { type: 'string', enum: ['above', 'below'], description: 'Alert when price goes above or below target' },
      },
      required: ['crop_id', 'target_price_per_q'],
    },
  },
  {
    name: 'get_weather',
    description: 'Get weather forecast for farmer\'s district or a specified district.',
    parameters: {
      type: 'object',
      properties: {
        district: { type: 'string', description: 'Optional: district name (defaults to farmer\'s district)' },
      },
    },
  },
  {
    name: 'find_transporters',
    description: 'Find available transporters near the farmer.',
    parameters: {
      type: 'object',
      properties: {
        district: { type: 'string', description: 'Optional: district to search in' },
      },
    },
  },
  {
    name: 'find_buyers',
    description: 'Find approved buyers for a crop.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Optional: filter buyers by crop' },
      },
    },
  },
  {
    name: 'navigate',
    description: 'Navigate to a page in the KisanSetu app.',
    parameters: {
      type: 'object',
      properties: {
        page: {
          type: 'string',
          description: 'Page to navigate to: dashboard, prices, best-market, profit, advisor, msp, alerts, weather, buyers, transport, storage, pooling, schemes, payments, bidding',
        },
      },
      required: ['page'],
    },
  },
  {
    name: 'get_msp',
    description: 'Get Minimum Support Price (MSP) set by government for crops.',
    parameters: {
      type: 'object',
      properties: {
        crop_id: { type: 'string', description: 'Optional: specific crop (omit for all crops)' },
      },
    },
  },
]

// ── Read-only tool executor ───────────────────────────────────────────────────
function executeReadTool(toolName, args, context, farmerId) {
  const ctx = context || {}
  const mandiPrices = ctx.mandiPrices || []
  const listings = ctx.listings || []
  const contracts = ctx.contracts || []
  const alerts = ctx.alerts || []
  const buyers = ctx.buyers || []
  const transporters = ctx.transporters || []
  const weather = ctx.weather || {}
  const msp = ctx.msp || []
  const mandis = ctx.mandis || []
  const user = ctx.user || {}

  switch (toolName) {
    case 'get_mandi_price': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      let prices = mandiPrices.filter(p => p.cropId === cropId || p.crop_id === cropId)
      if (args.mandi_id) {
        prices = prices.filter(p =>
          String(p.mandiId || p.mandi_id || '').toLowerCase().includes(String(args.mandi_id).toLowerCase()) ||
          String(p.mandiName || '').toLowerCase().includes(String(args.mandi_id).toLowerCase())
        )
      }
      if (!prices.length) return `No mandi price data found for ${CROP_NAMES[cropId] || cropId}. Try the Mandi Prices page for live data.`
      const top = prices.slice(0, 3)
      return top.map(p => `${p.mandiName || p.mandi || 'Unknown mandi'}: ₹${p.price}/q`).join(', ') +
        `. (Updated: ${prices[0].updatedAt ? new Date(prices[0].updatedAt).toLocaleDateString('en-IN') : 'today'})`
    }

    case 'get_best_market': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      const qty = args.qty_q || 10
      const prices = mandiPrices.filter(p => p.cropId === cropId || p.crop_id === cropId)
      if (!prices.length) return `No market data for ${CROP_NAMES[cropId] || cropId}. Check the Best Market page.`
      // Sort by price descending (higher is better for seller)
      const sorted = [...prices].sort((a, b) => b.price - a.price)
      const best = sorted[0]
      const second = sorted[1]
      let reply = `Best market for ${CROP_NAMES[cropId] || cropId}: ${best.mandiName || 'Top mandi'} at ₹${best.price}/q`
      if (second) reply += `, followed by ${second.mandiName || 'second mandi'} at ₹${second.price}/q`
      return reply + '.'
    }

    case 'get_sell_time_advice': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      const prices = mandiPrices.filter(p => p.cropId === cropId || p.crop_id === cropId)
      const cropMsp = msp.find(m => m.cropId === cropId || m.crop_id === cropId)
      const perishable = ['tomato','onion','potato','brinjal','okra','mango','banana','apple','grapes'].includes(cropId)
      if (perishable) {
        const topPrice = prices.length ? Math.max(...prices.map(p => p.price)) : null
        return topPrice
          ? `${CROP_NAMES[cropId]} is perishable — sell now. Best price today: ₹${topPrice}/q.`
          : `${CROP_NAMES[cropId] || cropId} is perishable. Sell as soon as possible to avoid losses.`
      }
      if (!prices.length) return `No recent price data for ${CROP_NAMES[cropId] || cropId}. Check the Advisor page for detailed advice.`
      const topPrice = Math.max(...prices.map(p => p.price))
      const mspVal = cropMsp ? cropMsp.msp : null
      if (mspVal && topPrice < mspVal) {
        return `Current price ₹${topPrice}/q is below MSP ₹${mspVal}/q. Consider waiting or selling to government procurement.`
      }
      return `Current best price for ${CROP_NAMES[cropId] || cropId} is ₹${topPrice}/q${mspVal ? ` (MSP: ₹${mspVal}/q)` : ''}. Market is favorable — a good time to sell.`
    }

    case 'calculate_net_profit': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      const qty = args.qty_q || 1
      const prices = mandiPrices.filter(p => p.cropId === cropId || p.crop_id === cropId)
      if (!prices.length) return `No price data for ${CROP_NAMES[cropId] || cropId} to calculate profit.`
      const best = [...prices].sort((a, b) => b.price - a.price)[0]
      const gross = best.price * qty
      const transport = (best.km || 50) * 2 * qty * 0.1 // rough ₹10/q/km estimate
      const net = Math.round(gross - transport)
      return `For ${qty} quintal(s) of ${CROP_NAMES[cropId] || cropId} at ${best.mandiName || 'best mandi'} (₹${best.price}/q): gross ₹${gross}, estimated net profit ₹${net} after transport.`
    }

    case 'get_my_listings': {
      const myListings = listings.filter(l => String(l.farmerId) === String(farmerId))
      if (!myListings.length) return 'You have no active listings on the marketplace. Say "List tomatoes for 20 rupees per kg" to create one.'
      return myListings.map(l => `${CROP_NAMES[l.cropId] || l.cropId}: ₹${l.price}/q, ${l.qty || l.quantity || '?'} q${l.soldOut ? ' (Sold Out)' : ''}`).join('; ')
    }

    case 'get_orders': {
      const myOrders = contracts.filter(c => String(c.farmerId) === String(farmerId))
      if (!myOrders.length) return 'No orders yet. Your confirmed sales contracts will appear here.'
      const recent = myOrders.slice(0, 5)
      return `You have ${myOrders.length} order(s). Recent: ` +
        recent.map(o => `${CROP_NAMES[o.cropId] || o.cropId} ${o.qty || '?'}q @ ₹${o.price || '?'}/q (${o.status || 'pending'})`).join('; ')
    }

    case 'get_weather': {
      const district = args.district || user.district || 'default'
      const w = weather[district] || weather[Object.keys(weather)[0]]
      if (!w) return 'Weather data not available. Please check the Weather page.'
      return `Weather in ${district}: ${w.temp || '?'}°C, ${w.condition || 'unknown'}. Rain chance: ${w.rainChance || 0}%. ${w.harvestAdvice || ''}`
    }

    case 'find_transporters': {
      const avail = transporters.filter(t => t.available !== false)
      if (!avail.length) return 'No available transporters found. Check the Transport page.'
      return `${avail.length} transporter(s) available. Top: ${avail.slice(0,3).map(t => `${t.name} (${t.vehicleType || 'truck'}, ₹${t.perQ || '?'}/q)`).join('; ')}`
    }

    case 'find_buyers': {
      let b = buyers.filter(b => b.status === 'approved' || b.verified)
      if (args.crop_id) {
        const cropId = resolveCrop(args.crop_id) || args.crop_id
        b = b.filter(byr => byr.cropId === cropId || byr.crop_id === cropId)
      }
      if (!b.length) return 'No approved buyers found for that crop. Check the Buyers page.'
      return `${b.length} buyer(s) found: ${b.slice(0,3).map(byr => `${byr.name} (${CROP_NAMES[byr.cropId] || byr.cropId || 'any'}, ₹${byr.price || '?'}/q)`).join('; ')}`
    }

    case 'get_msp': {
      if (args.crop_id) {
        const cropId = resolveCrop(args.crop_id) || args.crop_id
        const entry = msp.find(m => m.cropId === cropId || m.crop_id === cropId)
        return entry
          ? `MSP for ${CROP_NAMES[cropId] || cropId}: ₹${entry.msp}/q (Source: ${entry.source || 'Government'})`
          : `MSP data not available for ${CROP_NAMES[cropId] || cropId}.`
      }
      if (!msp.length) return 'MSP data not available. Check the MSP page.'
      return msp.slice(0, 5).map(m => `${CROP_NAMES[m.cropId] || m.cropId}: ₹${m.msp}/q`).join(', ') + '...'
    }

    case 'get_live_bids': {
      const fs = require('fs')
      const path = require('path')
      const storePath = path.join(__dirname, 'data', 'biddingStore.json')
      if (!fs.existsSync(storePath)) return 'No live auctions found right now.'
      const store = JSON.parse(fs.readFileSync(storePath, 'utf8'))
      let open = (store.auctions || []).filter(a => a.status === 'open')
      if (args.crop_id) {
        const cropId = resolveCrop(args.crop_id) || args.crop_id
        open = open.filter(a => a.cropId === cropId)
      }
      if (!open.length) return 'No open live auctions found for that crop.'
      return open.slice(0, 3).map(a =>
        `${CROP_NAMES[a.cropId] || a.cropId} (${a.qtyQ}q): ${a.highestBid ? `highest ₹${a.highestBid.pricePerQ}/q by ${a.highestBid.buyerName}` : `min ₹${a.minPricePerQ}/q, no bids yet`}`
      ).join('; ')
    }

    default:
      return `Tool ${toolName} is not a read-only tool. Please try again.`
  }
}

// ── Write-action builder ─────────────────────────────────────────────────────
function buildWriteAction(toolName, args, context, farmerId) {
  const ctx = context || {}
  const listings = ctx.listings || []
  const alerts = ctx.alerts || []

  switch (toolName) {
    case 'create_listing': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      if (!VALID_CROP_IDS.includes(cropId)) {
        throw new Error(`Unknown crop: "${args.crop_id}". Supported crops: ${VALID_CROP_IDS.slice(0,5).join(', ')}, etc.`)
      }
      const price = Number(args.price_per_q)
      if (!price || price < 100 || price > 50000) {
        throw new Error(`Invalid price ₹${price}/q. Must be between ₹100 and ₹50,000 per quintal.`)
      }
      const qty = args.qty_q ? Number(args.qty_q) : null
      const location = args.location || ctx.user?.district || 'Local'
      const harvestDate = args.harvest_date || null
      const cropName = CROP_NAMES[cropId] || cropId
      return {
        reply: `List ${qty ? `${qty} quintals of ` : ''}${cropName} at ₹${price}/quintal${location ? ` in ${location}` : ''}${harvestDate ? ` (harvest: ${harvestDate})` : ''}. Confirm?`,
        action: 'create_listing',
        actionData: { cropId, pricePerQ: price, qtyQ: qty, location, harvestDate },
        needsConfirm: true,
      }
    }

    case 'create_live_auction': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      if (!VALID_CROP_IDS.includes(cropId)) throw new Error(`Unknown crop: "${args.crop_id}".`)
      const qty = Number(args.qty_q)
      const minP = Number(args.min_price_per_q)
      if (!qty || qty <= 0) throw new Error('Please tell me the quantity in quintals.')
      if (!minP || minP < 100 || minP > 50000) throw new Error(`Invalid minimum price ₹${minP}/q.`)
      const quality = args.quality || 'Grade A'
      const location = args.location || ctx.user?.district || 'Karnataka'
      const cropName = CROP_NAMES[cropId] || cropId
      return {
        reply: `Publish live auction: ${qty} quintals of ${cropName} (${quality}) with min ₹${minP}/q in ${location}. Confirm?`,
        action: 'create_live_auction',
        actionData: { cropId, qtyQ: qty, minPricePerQ: minP, quality, location },
        needsConfirm: true,
      }
    }

    case 'accept_highest_bid': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      if (!VALID_CROP_IDS.includes(cropId)) throw new Error(`Unknown crop: "${args.crop_id}".`)
      const fs = require('fs')
      const path = require('path')
      const storePath = path.join(__dirname, 'data', 'biddingStore.json')
      if (!fs.existsSync(storePath)) throw new Error('No open auctions found.')
      const store = JSON.parse(fs.readFileSync(storePath, 'utf8'))
      const auction = (store.auctions || []).find(a => a.farmerId === farmerId && a.cropId === cropId && a.status === 'open')
      if (!auction) throw new Error(`No open ${CROP_NAMES[cropId] || cropId} auction found under your account.`)
      if (!auction.highestBid) throw new Error(`No bids placed yet on your ${CROP_NAMES[cropId] || cropId} auction.`)
      return {
        reply: `Accept highest bid of ₹${auction.highestBid.pricePerQ}/q from ${auction.highestBid.buyerName} for ${auction.qtyQ}q ${CROP_NAMES[cropId] || cropId} (Total ₹${(auction.highestBid.pricePerQ * auction.qtyQ).toLocaleString('en-IN')}). Confirm?`,
        action: 'accept_highest_bid',
        actionData: { auctionId: auction.id, bidId: auction.highestBid.id, cropId, pricePerQ: auction.highestBid.pricePerQ, buyerName: auction.highestBid.buyerName },
        needsConfirm: true,
      }
    }

    case 'book_transport': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      const qty = Number(args.qty_q)
      const dest = String(args.destination || '').trim()
      if (!VALID_CROP_IDS.includes(cropId)) throw new Error(`Unknown crop: "${args.crop_id}".`)
      if (!qty || qty <= 0) throw new Error('Please specify quantity in quintals.')
      if (!dest) throw new Error('Please specify the destination mandi or city.')
      return {
        reply: `Book transport for ${qty} quintals of ${CROP_NAMES[cropId] || cropId} to ${dest}. Confirm?`,
        action: 'book_transport',
        actionData: { cropId, qtyQ: qty, destination: dest },
        needsConfirm: true,
      }
    }

    case 'update_listing_price': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      if (!VALID_CROP_IDS.includes(cropId)) {
        throw new Error(`Unknown crop: "${args.crop_id}".`)
      }
      const price = Number(args.new_price_per_q)
      if (!price || price < 100 || price > 50000) {
        throw new Error(`Invalid price ₹${price}/q. Must be between ₹100 and ₹50,000 per quintal.`)
      }
      const existing = listings.find(l => String(l.farmerId) === String(farmerId) && l.cropId === cropId)
      if (!existing) {
        throw new Error(`No listing found for ${CROP_NAMES[cropId] || cropId}. Create one first.`)
      }
      const cropName = CROP_NAMES[cropId] || cropId
      return {
        reply: `Change ${cropName} price to ₹${price}/quintal (₹${Math.round(price/100)}/kg). Confirm?`,
        action: 'update_listing_price',
        actionData: { cropId, pricePerQ: price },
        needsConfirm: true,
      }
    }

    case 'remove_listing': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      if (!VALID_CROP_IDS.includes(cropId)) {
        throw new Error(`Unknown crop: "${args.crop_id}".`)
      }
      const existing = listings.find(l => String(l.farmerId) === String(farmerId) && l.cropId === cropId)
      if (!existing) {
        throw new Error(`No listing found for ${CROP_NAMES[cropId] || cropId}. Nothing to remove.`)
      }
      const cropName = CROP_NAMES[cropId] || cropId
      return {
        reply: `Remove ${cropName} listing from marketplace. Confirm?`,
        action: 'remove_listing',
        actionData: { cropId },
        needsConfirm: true,
      }
    }

    case 'mark_sold_out': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      if (!VALID_CROP_IDS.includes(cropId)) {
        throw new Error(`Unknown crop: "${args.crop_id}".`)
      }
      const existing = listings.find(l => String(l.farmerId) === String(farmerId) && l.cropId === cropId)
      if (!existing) {
        throw new Error(`No listing found for ${CROP_NAMES[cropId] || cropId}.`)
      }
      const cropName = CROP_NAMES[cropId] || cropId
      return {
        reply: `Mark ${cropName} as sold out? Confirm?`,
        action: 'mark_sold_out',
        actionData: { cropId },
        needsConfirm: true,
      }
    }

    case 'set_price_alert': {
      const cropId = resolveCrop(args.crop_id) || args.crop_id
      if (!VALID_CROP_IDS.includes(cropId)) {
        throw new Error(`Unknown crop: "${args.crop_id}".`)
      }
      const target = Number(args.target_price_per_q)
      if (!target || target < 100 || target > 50000) {
        throw new Error(`Invalid target price ₹${target}/q.`)
      }
      const condition = args.condition || 'above'
      const cropName = CROP_NAMES[cropId] || cropId
      return {
        reply: `Set alert for ${cropName} when price goes ${condition} ₹${target}/quintal. Confirm?`,
        action: 'set_price_alert',
        actionData: { cropId, targetPricePerQ: target, condition },
        needsConfirm: true,
      }
    }

    default:
      throw new Error(`Unknown write tool: ${toolName}`)
  }
}

// ── Navigate handler ─────────────────────────────────────────────────────────
function buildNavigateAction(args) {
  const page = String(args.page || '').toLowerCase().trim()
  const route = VALID_PAGES[page]
  if (!route) {
    const availablePages = Object.keys(VALID_PAGES).slice(0, 8).join(', ')
    throw new Error(`Unknown page "${page}". Available: ${availablePages}, etc.`)
  }
  return {
    reply: `Opening ${args.page} page…`,
    navigateTo: route,
  }
}

// ── Write tool names ─────────────────────────────────────────────────────────
const WRITE_TOOLS = new Set(['create_listing','update_listing_price','remove_listing','mark_sold_out','set_price_alert','create_live_auction','accept_highest_bid','book_transport'])
const READ_TOOLS  = new Set(['get_mandi_price','get_best_market','get_sell_time_advice','calculate_net_profit','get_my_listings','get_orders','get_weather','find_transporters','find_buyers','get_msp','get_live_bids'])

module.exports = {
  TOOL_DEFINITIONS,
  SYSTEM_PROMPT,
  VALID_CROP_IDS,
  CROP_NAMES,
  WRITE_TOOLS,
  READ_TOOLS,
  resolveCrop,
  executeReadTool,
  buildWriteAction,
  buildNavigateAction,
}
