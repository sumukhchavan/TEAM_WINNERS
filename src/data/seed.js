import { CROPS, MANDIS } from './catalog'
import { hoursAgo, makeHistory } from '../lib/freshness'

const priceRows = [
  ['wheat', 'karnal', 2450, 2380, 'Agmarknet', 2, 'high'],
  ['wheat', 'hisar', 2390, 2410, 'Agmarknet', 4, 'medium'],
  ['wheat', 'ludhiana', 2510, 2460, 'eNAM', 1.5, 'high'],
  ['wheat', 'ambala', 2420, 2425, 'Local mandi officer', 6, 'medium'],
  ['rice', 'karnal', 2280, 2310, 'Agmarknet', 3, 'medium'],
  ['rice', 'ludhiana', 2360, 2290, 'eNAM', 2, 'high'],
  ['rice', 'amritsar', 2410, 2380, 'Agmarknet', 5, 'high'],
  ['maize', 'hisar', 2150, 2080, 'Agmarknet', 2, 'high'],
  ['maize', 'bathinda', 2110, 2140, 'eNAM', 8, 'low'],
  ['bajra', 'hisar', 2580, 2520, 'Agmarknet', 4, 'medium'],
  ['jowar', 'pune', 3320, 3200, 'Agmarknet', 7, 'medium'],
  ['moong', 'karnal', 8720, 8600, 'Agmarknet', 2, 'high'],
  ['toor', 'nagpur', 7180, 7050, 'eNAM', 3, 'high'],
  ['chana', 'hisar', 5380, 5450, 'Agmarknet', 26, 'low'],
  ['urad', 'ludhiana', 7520, 7400, 'Agmarknet', 5, 'medium'],
  ['masoor', 'ambala', 6120, 6050, 'eNAM', 4, 'medium'],
  ['tomato', 'karnal', 1850, 1420, 'Local mandi officer', 1, 'high'],
  ['tomato', 'nashik', 1620, 1710, 'Agmarknet', 2, 'medium'],
  ['tomato', 'pune', 1740, 1680, 'eNAM', 3, 'high'],
  ['onion', 'lasalgaon', 2100, 1980, 'Agmarknet', 1.2, 'high'],
  ['onion', 'nashik', 2050, 1990, 'Agmarknet', 2, 'high'],
  ['onion', 'karnal', 2480, 2600, 'Local mandi officer', 5, 'medium'],
  ['potato', 'karnal', 1280, 1210, 'Agmarknet', 3, 'medium'],
  ['potato', 'ludhiana', 1190, 1250, 'eNAM', 30, 'low'],
  ['brinjal', 'pune', 1640, 1500, 'Local mandi officer', 4, 'high'],
  ['okra', 'nashik', 2210, 2100, 'Agmarknet', 2, 'high'],
  ['mango', 'pune', 4200, 3900, 'Buyer listing', 6, 'high'],
  ['banana', 'nagpur', 1850, 1780, 'Agmarknet', 3, 'medium'],
  ['apple', 'karnal', 8600, 8400, 'Buyer listing', 8, 'medium'],
  ['grapes', 'nashik', 5400, 5100, 'Agmarknet', 2, 'high'],
  ['cotton', 'bathinda', 7280, 7100, 'Agmarknet', 2, 'high'],
  ['cotton', 'hisar', 7190, 7220, 'eNAM', 9, 'medium'],
  ['sugarcane', 'ahmednagar', 355, 348, 'Govt mill notice', 12, 'medium'],
  ['soybean', 'nagpur', 5020, 4880, 'Agmarknet', 3, 'high'],
  ['turmeric', 'nashik', 11200, 10800, 'eNAM', 5, 'high'],
  ['groundnut', 'pune', 6450, 6380, 'Agmarknet', 4, 'medium'],
  ['mustard', 'hisar', 5720, 5600, 'Agmarknet', 2, 'high'],
]

export function buildMandiPrices() {
  return priceRows.map(([cropId, mandiId, price, prev, source, hrs, demand], i) => ({
    id: `px-${i + 1}`,
    cropId,
    mandiId,
    price,
    prev,
    source,
    updatedAt: hoursAgo(hrs),
    demand,
    history: makeHistory(prev, i + 1),
    demo: true,
  }))
}

export const DEMO_USERS = {
  farmer: {
    id: 'u-farmer',
    role: 'farmer',
    name: 'Balwinder Singh',
    mobile: '9876543210',
    state: 'HR',
    district: 'karnal',
    village: 'Taraori',
    language: 'hi',
    crops: ['wheat', 'rice', 'tomato'],
    registeredVia: 'app',
    onboarded: true,
  },
  buyer: {
    id: 'u-buyer',
    role: 'buyer',
    name: 'Green Valley Traders',
    mobile: '9876543211',
    location: 'Karnal',
    district: 'karnal',
    cropRequired: 'wheat',
    requiredQty: 200,
    offeredPrice: 2480,
    verified: true,
    onboarded: true,
  },
  transporter: {
    id: 'u-transporter',
    role: 'transporter',
    name: 'Ramesh Logistics',
    mobile: '9876543212',
    onboarded: true,
    verified: true,
  },
  admin: {
    id: 'u-admin',
    role: 'admin',
    name: 'KisanSetu Admin',
    username: 'admin',
    password: 'kisansetu',
    onboarded: true,
  },
}

const TRUCK = (seed) =>
  `https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=640&h=360&q=60&sig=${seed}`
const TEMPO = (seed) =>
  `https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=640&h=360&q=60&sig=${seed}`
const TRACTOR = (seed) =>
  `https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=640&h=360&q=60&sig=${seed}`
const COLD = (seed) =>
  `https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=640&h=360&q=60&sig=${seed}`

export function buildSeed() {
  const mandiPrices = buildMandiPrices()
  return {
    dataMode: 'DEMO',
    seedVersion: 2,
    seededAt: Date.now(),
    farmers: [
      DEMO_USERS.farmer,
      { id: 'f2', role: 'farmer', name: 'Sunita Devi', mobile: '9811110002', state: 'HR', district: 'hisar', village: 'Barwala', language: 'hi', crops: ['mustard', 'wheat'], onboarded: true },
      { id: 'f3', role: 'farmer', name: 'Ganesh Patil', mobile: '9822220003', state: 'MH', district: 'nashik', village: 'Niphad', language: 'mr', crops: ['onion', 'grapes'], onboarded: true },
      { id: 'f4', role: 'farmer', name: 'Harpreet Kaur', mobile: '9833330004', state: 'PB', district: 'ludhiana', village: 'Khanna', language: 'pa', crops: ['rice', 'wheat'], onboarded: true },
      { id: 'f5', role: 'farmer', name: 'Murugan', mobile: '9844440005', state: 'MH', district: 'pune', village: 'Baramati', language: 'ta', crops: ['sugarcane', 'tomato'], onboarded: true },
    ],
    buyers: [
      { id: 'b1', name: 'Green Valley Traders', mobile: '9876543211', location: 'Karnal', district: 'karnal', cropId: 'wheat', qty: 200, price: 2480, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(1), status: 'approved' },
      { id: 'b2', name: 'Punjab Agro FPO', mobile: '9818000002', location: 'Ludhiana', district: 'ludhiana', cropId: 'rice', qty: 400, price: 2380, verified: true, source: 'Admin verified', updatedAt: hoursAgo(3), status: 'approved' },
      { id: 'b3', name: 'Nashik Onion Export Co', mobile: '9818000003', location: 'Lasalgaon', district: 'nashik', cropId: 'onion', qty: 800, price: 2150, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(2), status: 'approved' },
      { id: 'b4', name: 'Haryana Tomato Packers', mobile: '9818000004', location: 'Karnal', district: 'karnal', cropId: 'tomato', qty: 40, price: 1900, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(0.8), status: 'approved' },
      { id: 'b5', name: 'ITC e-Choupal Desk', mobile: '9818000005', location: 'Hisar', district: 'hisar', cropId: 'mustard', qty: 150, price: 5750, verified: true, source: 'Admin verified', updatedAt: hoursAgo(5), status: 'approved' },
      { id: 'b6', name: 'Cotton Mill Bathinda', mobile: '9818000006', location: 'Bathinda', district: 'bathinda', cropId: 'cotton', qty: 300, price: 7300, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(4), status: 'approved' },
      { id: 'b7', name: 'Pune Fruit Mandi Buyer', mobile: '9818000007', location: 'Pune', district: 'pune', cropId: 'grapes', qty: 60, price: 5500, verified: false, source: 'Buyer listing', updatedAt: hoursAgo(7), status: 'pending' },
      { id: 'b8', name: 'Nagpur Pulse Traders', mobile: '9818000008', location: 'Nagpur', district: 'nagpur', cropId: 'toor', qty: 90, price: 7200, verified: true, source: 'eNAM', updatedAt: hoursAgo(2), status: 'approved' },
      { id: 'b9', name: 'Ambala Atta Mills', mobile: '9818000009', location: 'Ambala', district: 'ambala', cropId: 'wheat', qty: 500, price: 2430, verified: true, source: 'Admin verified', updatedAt: hoursAgo(6), status: 'approved' },
      { id: 'b10', name: 'Karnal Vegetable Hub', mobile: '9818000010', location: 'Karnal', district: 'karnal', cropId: 'potato', qty: 80, price: 1300, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(3), status: 'approved' },
      { id: 'b11', name: 'Soy Processors Nagpur', mobile: '9818000011', location: 'Nagpur', district: 'nagpur', cropId: 'soybean', qty: 220, price: 5050, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(9), status: 'approved' },
      { id: 'b12', name: 'Turmeric Spices Nashik', mobile: '9818000012', location: 'Nashik', district: 'nashik', cropId: 'turmeric', qty: 25, price: 11400, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(2), status: 'approved' },
      { id: 'b13', name: 'Chana Dal Unit Hisar', mobile: '9818000013', location: 'Hisar', district: 'hisar', cropId: 'chana', qty: 70, price: 5420, verified: false, source: 'Farmer contribution', updatedAt: hoursAgo(28), status: 'pending' },
      { id: 'b14', name: 'Moong Mill Karnal', mobile: '9818000014', location: 'Karnal', district: 'karnal', cropId: 'moong', qty: 40, price: 8750, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(1.5), status: 'approved' },
      { id: 'b15', name: 'Banana Ripening Nagpur', mobile: '9818000015', location: 'Nagpur', district: 'nagpur', cropId: 'banana', qty: 50, price: 1900, verified: true, source: 'Buyer listing', updatedAt: hoursAgo(4), status: 'approved' },
      { id: 'b16', name: 'Groundnut Oil Pune', mobile: '9818000016', location: 'Pune', district: 'pune', cropId: 'groundnut', qty: 100, price: 6500, verified: true, source: 'Admin verified', updatedAt: hoursAgo(11), status: 'approved' },
    ],
    transporters: [
      { id: 't1', ownerId: 'u-transporter', name: 'Ramesh Logistics', mobile: '9876543212', vehicleNo: 'HR37 AB 4421', vehicleType: 'Truck', image: TRUCK(1), capacityQ: 120, availableDate: offsetDate(1), chargeType: 'perKm', charge: 38, perQ: 18, serviceArea: 'Karnal–Ludhiana–Hisar', route: 'Karnal → Ludhiana', coldChain: false, verified: true, available: true, km: 8, source: 'Transporter self-registration', updatedAt: hoursAgo(2), status: 'approved' },
      { id: 't2', name: 'Suresh Tempo Seva', mobile: '9900000002', vehicleNo: 'HR05 CD 1188', vehicleType: 'Tempo', image: TEMPO(2), capacityQ: 20, availableDate: offsetDate(0), chargeType: 'perQ', charge: 45, perQ: 45, serviceArea: 'Karnal local', route: 'Village → Karnal mandi', coldChain: false, verified: true, available: true, km: 6, source: 'Admin-verified registration', updatedAt: hoursAgo(5), status: 'approved' },
      { id: 't3', name: 'CoolMove Cold Chain', mobile: '9900000003', vehicleNo: 'PB10 EF 9001', vehicleType: 'Cold-chain vehicle', image: COLD(3), capacityQ: 80, availableDate: offsetDate(1), chargeType: 'perKm', charge: 52, perQ: 32, serviceArea: 'Punjab–Haryana', route: 'Karnal → Ludhiana', coldChain: true, verified: true, available: true, km: 128, source: 'Transporter self-registration', updatedAt: hoursAgo(3), status: 'approved' },
      { id: 't4', name: 'Kisan Tractor Union', mobile: '9900000004', vehicleNo: 'HR37 TR 2210', vehicleType: 'Tractor-trolley', image: TRACTOR(4), capacityQ: 35, availableDate: offsetDate(0), chargeType: 'perQ', charge: 22, perQ: 22, serviceArea: 'Taraori–Karnal', route: 'Farm → Karnal', coldChain: false, verified: true, available: true, km: 9, source: 'Farmer contribution', updatedAt: hoursAgo(7), status: 'approved' },
      { id: 't5', name: 'MiniHaul Ambala', mobile: '9900000005', vehicleNo: 'HR01 GH 3344', vehicleType: 'Mini truck', image: TEMPO(5), capacityQ: 40, availableDate: offsetDate(2), chargeType: 'perKm', charge: 28, perQ: 20, serviceArea: 'Ambala–Karnal', route: 'Karnal → Ambala', coldChain: false, verified: true, available: true, km: 86, source: 'Admin-verified registration', updatedAt: hoursAgo(4), status: 'approved' },
      { id: 't6', name: 'Maharashtra Onion Haul', mobile: '9900000006', vehicleNo: 'MH15 JK 7788', vehicleType: 'Truck', image: TRUCK(6), capacityQ: 160, availableDate: offsetDate(1), chargeType: 'perKm', charge: 42, perQ: 16, serviceArea: 'Nashik–Pune', route: 'Nashik → Pune', coldChain: false, verified: true, available: true, km: 180, source: 'Transporter self-registration', updatedAt: hoursAgo(6), status: 'approved' },
      { id: 't7', name: 'Bathinda Cotton Movers', mobile: '9900000007', vehicleNo: 'PB03 LM 5555', vehicleType: 'Truck', image: TRUCK(7), capacityQ: 140, availableDate: offsetDate(3), chargeType: 'perQ', charge: 19, perQ: 19, serviceArea: 'Bathinda–Hisar', route: 'Hisar → Bathinda', coldChain: false, verified: false, available: true, km: 180, source: 'Farmer contribution', updatedAt: hoursAgo(20), status: 'pending' },
      { id: 't8', name: 'FreshLeaf Reefer', mobile: '9900000008', vehicleNo: 'MH12 NP 2121', vehicleType: 'Cold-chain vehicle', image: COLD(8), capacityQ: 70, availableDate: offsetDate(0), chargeType: 'perKm', charge: 58, perQ: 36, serviceArea: 'Pune–Nashik', route: 'Nashik → Pune', coldChain: true, verified: true, available: true, km: 180, source: 'Admin-verified registration', updatedAt: hoursAgo(1), status: 'approved' },
      { id: 't9', name: 'Nagpur Pulse Freight', mobile: '9900000009', vehicleNo: 'MH31 QR 9090', vehicleType: 'Truck', image: TRUCK(9), capacityQ: 150, availableDate: offsetDate(2), chargeType: 'perKm', charge: 40, perQ: 17, serviceArea: 'Nagpur region', route: 'Village → Nagpur', coldChain: false, verified: true, available: false, km: 40, source: 'Transporter self-registration', updatedAt: hoursAgo(10), status: 'approved' },
      { id: 't10', name: 'Hisar Grain Cartage', mobile: '9900000010', vehicleNo: 'HR20 ST 6767', vehicleType: 'Mini truck', image: TEMPO(10), capacityQ: 50, availableDate: offsetDate(1), chargeType: 'perQ', charge: 24, perQ: 24, serviceArea: 'Hisar–Karnal', route: 'Karnal → Hisar', coldChain: false, verified: true, available: true, km: 142, source: 'Admin-verified registration', updatedAt: hoursAgo(8), status: 'approved' },
      { id: 't11', name: 'Ludhiana Shared Truck', mobile: '9900000011', vehicleNo: 'PB10 UV 4545', vehicleType: 'Truck', image: TRUCK(11), capacityQ: 110, availableDate: offsetDate(1), chargeType: 'perQ', charge: 15, perQ: 15, serviceArea: 'Karnal–Ludhiana', route: 'Karnal → Ludhiana', coldChain: false, verified: true, available: true, km: 128, pooling: true, source: 'Transporter self-registration', updatedAt: hoursAgo(2), status: 'approved' },
      { id: 't12', name: 'Taraori Village Tempo', mobile: '9900000012', vehicleNo: 'HR37 WX 1212', vehicleType: 'Tempo', image: TEMPO(12), capacityQ: 15, availableDate: offsetDate(0), chargeType: 'perQ', charge: 50, perQ: 50, serviceArea: 'Taraori', route: 'Farm → Karnal', coldChain: false, verified: false, available: true, km: 8, source: 'Farmer contribution', updatedAt: hoursAgo(32), status: 'pending' },
      { id: 't13', name: 'Patiala Agri Haul', mobile: '9900000013', vehicleNo: 'PB11 YZ 8080', vehicleType: 'Tractor-trolley', image: TRACTOR(13), capacityQ: 30, availableDate: offsetDate(2), chargeType: 'perQ', charge: 26, perQ: 26, serviceArea: 'Patiala–Ambala', route: 'Ambala → Patiala', coldChain: false, verified: true, available: true, km: 70, source: 'Admin-verified registration', updatedAt: hoursAgo(12), status: 'approved' },
    ],
    storages: [
      { id: 's1', name: 'Karnal Central Warehouse', type: 'Warehouse', district: 'karnal', capacity: '8,000 MT', rate: '₹12/q/month', contact: '0184-2201100', source: 'WDRA registry', updatedAt: hoursAgo(20) },
      { id: 's2', name: 'CoolStore Taraori', type: 'Cold storage', district: 'karnal', capacity: '2,400 MT', rate: '₹28/q/month', contact: '9876500011', source: 'Admin verified', updatedAt: hoursAgo(8) },
      { id: 's3', name: 'Hisar FCI Godown', type: 'Warehouse', district: 'hisar', capacity: '12,000 MT', rate: '₹10/q/month', contact: '01662-230011', source: 'FCI', updatedAt: hoursAgo(40) },
      { id: 's4', name: 'Ludhiana Reefer Park', type: 'Cold storage', district: 'ludhiana', capacity: '5,000 MT', rate: '₹32/q/month', contact: '0161-440220', source: 'State horticulture', updatedAt: hoursAgo(6) },
      { id: 's5', name: 'Nashik Onion Pack House', type: 'Pack house', district: 'nashik', capacity: '3,200 MT', rate: '₹18/q/month', contact: '0253-660011', source: 'APMC Nashik', updatedAt: hoursAgo(5) },
      { id: 's6', name: 'Pune Fruit CA Store', type: 'Cold storage', district: 'pune', capacity: '1,800 MT', rate: '₹40/q/month', contact: '020-2440011', source: 'Admin verified', updatedAt: hoursAgo(9) },
    ],
    pools: [
      { id: 'pool1', cropId: 'wheat', district: 'karnal', target: 200, joined: 148, priceHint: 2480, lead: 'Balwinder Singh', members: ['u-farmer', 'f2'] },
      { id: 'pool2', cropId: 'onion', district: 'nashik', target: 500, joined: 310, priceHint: 2150, lead: 'Ganesh Patil', members: ['f3'] },
      { id: 'pool3', cropId: 'tomato', district: 'karnal', target: 40, joined: 12, priceHint: 1900, lead: 'Village SHG', members: [] },
    ],
    schemes: [
      { id: 'sc1', name: 'PM-KISAN', deadline: '2026-12-31', districts: ['karnal', 'hisar', 'ludhiana'], crops: [], eligibility: 'Landholding farmer with Aadhaar-linked account', summary: '₹6,000/year in three instalments.' },
      { id: 'sc2', name: 'PMFBY Crop Insurance', deadline: '2026-11-15', districts: ['karnal', 'hisar'], crops: ['wheat', 'rice', 'mustard'], eligibility: 'Loanee and non-loanee farmers', summary: 'Premium subsidy for yield-loss cover.' },
      { id: 'sc3', name: 'Kisan Credit Card', deadline: '2026-12-01', districts: ['karnal', 'ludhiana', 'nashik'], crops: [], eligibility: 'Cultivator with land records', summary: 'Short-term credit at concessional rates.' },
      { id: 'sc4', name: 'eNAM onboarding', deadline: '2026-10-30', districts: ['karnal', 'nashik', 'pune'], crops: ['wheat', 'onion', 'tomato'], eligibility: 'Farmer with mandi registration', summary: 'Sell on electronic national market.' },
      { id: 'sc5', name: 'MIDH Cold-chain subsidy', deadline: '2026-11-30', districts: ['nashik', 'pune', 'karnal'], crops: ['grapes', 'mango', 'tomato'], eligibility: 'FPO / individual with project DPR', summary: 'Capital subsidy for pack houses and cold rooms.' },
    ],
    contracts: [
      { id: 'c1', buyer: 'Green Valley Traders', cropId: 'wheat', qty: 50, price: 2480, date: '2026-10-21', status: 'Paid', farmerId: 'u-farmer' },
      { id: 'c2', buyer: 'Haryana Tomato Packers', cropId: 'tomato', qty: 8, price: 1900, date: '2026-10-26', status: 'Pending', farmerId: 'u-farmer' },
      { id: 'c3', buyer: 'Punjab Agro FPO', cropId: 'rice', qty: 30, price: 2360, date: '2026-10-12', status: 'Paid', farmerId: 'u-farmer' },
    ],
    listings: [
      { id: 'l1', farmerId: 'u-farmer', farmerName: 'Balwinder Singh', cropId: 'wheat', qty: 50, price: 2460, district: 'karnal', source: 'Farmer listing', updatedAt: hoursAgo(2) },
      { id: 'l2', farmerId: 'f3', farmerName: 'Ganesh Patil', cropId: 'onion', qty: 120, price: 2080, district: 'nashik', source: 'Farmer listing', updatedAt: hoursAgo(4) },
      { id: 'l3', farmerId: 'f4', farmerName: 'Harpreet Kaur', cropId: 'rice', qty: 80, price: 2340, district: 'ludhiana', source: 'Farmer listing', updatedAt: hoursAgo(6) },
      { id: 'l4', farmerId: 'f2', farmerName: 'Sunita Devi', cropId: 'mustard', qty: 25, price: 5680, district: 'hisar', source: 'Farmer listing', updatedAt: hoursAgo(1) },
    ],
    requirements: [
      { id: 'r1', buyerId: 'b1', buyerName: 'Green Valley Traders', cropId: 'wheat', qty: 200, price: 2480, location: 'Karnal', delivery: offsetDate(5), source: 'Buyer listing', updatedAt: hoursAgo(1) },
      { id: 'r2', buyerId: 'b4', buyerName: 'Haryana Tomato Packers', cropId: 'tomato', qty: 40, price: 1900, location: 'Karnal', delivery: offsetDate(2), source: 'Buyer listing', updatedAt: hoursAgo(0.8) },
      { id: 'r3', buyerId: 'b3', buyerName: 'Nashik Onion Export Co', cropId: 'onion', qty: 800, price: 2150, location: 'Lasalgaon', delivery: offsetDate(4), source: 'Buyer listing', updatedAt: hoursAgo(2) },
    ],
    bookings: [
      { id: 'bk1', transporterId: 't1', farmerName: 'Balwinder Singh', cropId: 'wheat', qty: 50, date: offsetDate(1), status: 'pending', from: 'Taraori', to: 'Ludhiana' },
      { id: 'bk2', transporterId: 't1', farmerName: 'Sunita Devi', cropId: 'mustard', qty: 20, date: offsetDate(2), status: 'accepted', from: 'Hisar', to: 'Karnal' },
    ],
    contributions: [
      { id: 'ct1', farmerName: 'Balwinder Singh', note: 'Taraori Village Tempo now charges ₹50/q', transporterHint: 'HR37 WX 1212', status: 'pending', at: hoursAgo(6) },
    ],
    alerts: [
      { id: 'a1', cropId: 'wheat', target: 2500, active: true },
    ],
    notifications: [
      { id: 'n1', title: 'Tomato spike in Karnal', body: '₹1,850/q · Agmarknet · 1h ago. Perishable — sell now.', at: hoursAgo(1), role: 'farmer' },
      { id: 'n2', title: 'Rain warning', body: 'Light rain in 24h around Karnal. Cover harvested wheat.', at: hoursAgo(3), role: 'all' },
    ],
    smsLog: [
      { id: 'sms1', to: '9876543210', body: 'KisanSetu: Wheat Karnal ₹2,450/q ↑ (Agmarknet, 2h). Best: Ludhiana.', at: hoursAgo(2) },
    ],
    broadcasts: [],
    weather: {
      karnal: { temp: 24, condition: 'Partly cloudy', rain24h: 12, rainChance: 40, humidity: 58, wind: 12, harvestAdvice: 'Cover harvested wheat; tomato should move today.', transportAdvice: 'Roads open. Avoid uncovered tomato after 6pm.', source: 'IMD (demo)', updatedAt: hoursAgo(1.5) },
      hisar: { temp: 27, condition: 'Clear', rain24h: 0, rainChance: 10, humidity: 42, wind: 14, harvestAdvice: 'Good drying window for mustard.', transportAdvice: 'Daytime haul preferred.', source: 'IMD (demo)', updatedAt: hoursAgo(2) },
      nashik: { temp: 26, condition: 'Cloudy', rain24h: 22, rainChance: 65, humidity: 74, wind: 10, harvestAdvice: 'Onion packing under cover.', transportAdvice: 'Heavy rain expected in 24h – plan covered transport.', source: 'IMD (demo)', updatedAt: hoursAgo(1) },
      ludhiana: { temp: 23, condition: 'Haze', rain24h: 4, rainChance: 20, humidity: 61, wind: 8, harvestAdvice: 'Rice milling can continue.', transportAdvice: 'Fog late night.', source: 'IMD (demo)', updatedAt: hoursAgo(3) },
      pune: { temp: 25, condition: 'Light rain', rain24h: 18, rainChance: 55, humidity: 70, wind: 11, harvestAdvice: 'Hold grape harvest till afternoon dry spell.', transportAdvice: 'Reefer recommended.', source: 'IMD (demo)', updatedAt: hoursAgo(2.5) },
    },
    smsTemplates: [
      { id: 'price', name: 'Price ping', body: '{crop} {mandi} ₹{price}/q {trend} ({source}, {fresh}). Best: {best}.' },
      { id: 'weather', name: 'Weather', body: '{district}: {temp}°C, {cond}. Rain {rain}%. {advice} (IMD, {fresh})' },
      { id: 'alert', name: 'Price alert', body: 'ALERT {crop} hit ₹{price}/q at {mandi}. (Agmarknet, {fresh})' },
    ],
    mandiPrices,
    msp: CROPS.filter((c) => c.msp).map((c) => ({ cropId: c.id, msp: c.msp, source: 'GoI MSP 2025-26 (demo)', updatedAt: hoursAgo(72) })),
    stats: {
      farmers: 1284,
      buyers: 216,
      transporters: 94,
      listings: 340,
      smsSent: 18740,
    },
    districtCounts: [
      { district: 'Karnal', farmers: 310, demand: 88 },
      { district: 'Hisar', farmers: 240, demand: 54 },
      { district: 'Ludhiana', farmers: 220, demand: 71 },
      { district: 'Nashik', farmers: 190, demand: 96 },
      { district: 'Pune', farmers: 160, demand: 64 },
      { district: 'Bathinda', farmers: 164, demand: 40 },
    ],
    mandis: MANDIS,
  }
}

function offsetDate(days) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

export const ARCHITECTURE_NOTE = `
KisanSetu data layer is DEMO-labelled JSON served by src/api/mockApi.js.

To connect live feeds:
1. Agmarknet / data.gov.in mandi prices → replace getMandiPrices() with HTTP GET,
   map commodity, market, modal_price, arrival_date. Stamp source="Agmarknet"
   and updatedAt from arrival_date / API timestamp.
2. IMD / OpenWeather → replace getWeather(district) using lat/lng on MANDIS.
3. eNAM / MSP circulars → admin CSV remains as fallback when APIs lag.
4. Service worker caches last successful JSON in IndexedDB. UI always renders
   cache if navigator.onLine is false OR demo offline toggle is on.
`
