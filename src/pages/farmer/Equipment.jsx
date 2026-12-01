import { useState } from 'react'
import { motion } from 'framer-motion'
import { useApp } from '../../context/AppContext'
import { Card, Button, Input, Select, Field, PageTitle, Kpi } from '../../components/ui'

const EQUIPMENT_DATA = [
  {
    id: 'eq-1', name: 'Rotavator / Power Tiller (7 HP)', category: 'Machinery', brand: 'Mahindra',
    price: 95000, discountPrice: 82000, rating: 4.6, reviews: 128, image: '🚜', photo: '/images/equipment/eq-1.jpg',
    description: 'Fuel-efficient rotary tiller / rotavator for small farms. Ideal for 1-5 acre holdings.',
    specs: ['7 HP Diesel Engine', '24-inch tilling width', 'Fuel: 1.2L/hr', 'Weight: 85kg'],
    sponsorDiscount: '15% off (Sponsored by Mahindra Agri)',
  },
  {
    id: 'eq-11', name: 'Farm Tractor (45 HP 4WD)', category: 'Machinery', brand: 'Mahindra Arjun',
    price: 720000, discountPrice: 645000, rating: 4.9, reviews: 310, image: '🚜', photo: '/images/equipment/eq-11.jpg',
    description: 'Heavy-duty 45 HP agricultural tractor for ploughing, hauling, and PTO implements.',
    specs: ['45 HP 4-Cylinder Engine', '1800 kg hydraulic lift', 'Dual-clutch PTO', 'Power steering'],
    sponsorDiscount: '₹75,000 off + SMAM subsidy eligible',
  },
  {
    id: 'eq-12', name: 'Reversible Mouldboard Plough', category: 'Machinery', brand: 'Fieldking',
    price: 48000, discountPrice: 39500, rating: 4.7, reviews: 145, image: '⚙️', photo: '/images/equipment/eq-12.jpg',
    description: 'Heavy-duty tractor-mounted reversible plough for deep primary tillage and soil inversion.',
    specs: ['2-furrow hydraulic reversible', '35-50 HP tractor compatible', 'High-carbon steel blades', 'Depth up to 30 cm'],
    sponsorDiscount: '18% off (Fieldking Partner)',
  },
  {
    id: 'eq-13', name: 'Laser Land Leveller', category: 'Machinery', brand: 'Trimble / Apogee',
    price: 340000, discountPrice: 285000, rating: 4.8, reviews: 86, image: '📐', photo: '/images/equipment/eq-13.jpg',
    description: 'Precision laser-guided land leveller that cuts irrigation water use by 25-30%.',
    specs: ['7 ft scraper bucket', '360° laser receiver', '45-60 HP compatible', '±2 mm accuracy'],
    sponsorDiscount: '16% off + 40% Govt subsidy',
  },
  {
    id: 'eq-14', name: 'Zero-Till Seed Drill / Planter', category: 'Machinery', brand: 'Dasmesh',
    price: 68000, discountPrice: 54000, rating: 4.6, reviews: 192, image: '🌱', photo: '/images/equipment/eq-14.jpg',
    description: 'Multi-crop tractor-mounted seed-cum-fertilizer drill for uniform row sowing.',
    specs: ['9-11 row adjustable', 'Seed + fertilizer hopper', '35+ HP tractor', 'Wheat, soybean & pulses'],
    sponsorDiscount: '21% off (SMAM Eligible)',
  },
  {
    id: 'eq-15', name: 'Walk-Behind Paddy Transplanter', category: 'Machinery', brand: 'Kubota / Yanmar',
    price: 265000, discountPrice: 215000, rating: 4.7, reviews: 74, image: '🌾', photo: '/images/equipment/eq-15.jpg',
    description: '4-row paddy transplanter that plants 1 acre in under 2 hours, saving 60% labour.',
    specs: ['4-row 30 cm spacing', '4.3 HP petrol engine', 'Adjustable hill spacing', 'Mat-type nursery'],
    sponsorDiscount: '19% off + 50% State Subsidy',
  },
  {
    id: 'eq-16', name: 'Pro-Tray Nursery Trays (Pack of 50)', category: 'Seeds', brand: 'KisanKraft',
    price: 1500, discountPrice: 1100, rating: 4.5, reviews: 420, image: '🪴', photo: '/images/equipment/eq-16.jpg',
    description: '98-cell UV-stabilized seedling nursery trays for healthy vegetable and paddy seedlings.',
    specs: ['98 cavities per tray', 'Pack of 50 trays', 'Reusable virgin PP', 'Drainage holes'],
    sponsorDiscount: '27% off (Horticulture Pack)',
  },
  {
    id: 'eq-2', name: 'Solar / Electric Pump Set (3 HP)', category: 'Irrigation', brand: 'Tata Power',
    price: 125000, discountPrice: 85000, rating: 4.8, reviews: 256, image: '☀️', photo: '/images/equipment/eq-2.jpg',
    description: 'Government-subsidized solar & electric pump set. PM-KUSUM scheme applicable.',
    specs: ['3 HP Motor', '30m head', '90% subsidy eligible', 'Solar panel included'],
    sponsorDiscount: '32% off + PM-KUSUM 60% subsidy',
  },
  {
    id: 'eq-6', name: 'Drip Irrigation System (1 Acre)', category: 'Irrigation', brand: 'Jain Irrigation',
    price: 25000, discountPrice: 18000, rating: 4.9, reviews: 178, image: '🚿', photo: '/images/equipment/eq-6.jpg',
    description: 'Complete micro-drip system with timer. 40% water savings.',
    specs: ['Covers 1 acre', '16mm laterals', 'Auto timer', 'Filter included'],
    sponsorDiscount: '28% off + PMKSY 55% subsidy',
  },
  {
    id: 'eq-17', name: 'Sprinkler System / Rain Gun Kit', category: 'Irrigation', brand: 'Netafim / Finolex',
    price: 32000, discountPrice: 24500, rating: 4.7, reviews: 164, image: '💦', photo: '/images/equipment/eq-17.jpg',
    description: 'High-throw agricultural rain gun & portable sprinkler set for 1.5 acres.',
    specs: ['30-40m throw radius', 'Tripod stand included', '1.5-inch HDPE pipes', '360° / part-circle'],
    sponsorDiscount: '23% off + PMKSY Eligible',
  },
  {
    id: 'eq-3', name: 'Knapsack / Power Sprayer (16L)', category: 'Tools', brand: 'Aspee',
    price: 2800, discountPrice: 2200, rating: 4.3, reviews: 342, image: '💧', photo: '/images/equipment/eq-3.jpg',
    description: 'Manual & battery-assisted knapsack sprayer for pesticide and foliar application.',
    specs: ['16L capacity', 'Brass nozzle', '4m spray range', 'Weight: 5.2kg'],
    sponsorDiscount: '21% off (KisanSetu Exclusive)',
  },
  {
    id: 'eq-18', name: 'Cono / Wheel Hoe Weeder', category: 'Tools', brand: 'KisanKraft',
    price: 2400, discountPrice: 1850, rating: 4.5, reviews: 275, image: '🌿', photo: '/images/equipment/eq-18.jpg',
    description: 'Ergonomic push-type wheel weeder for fast inter-row weeding without herbicides.',
    specs: ['6-inch hardened blade', 'Adjustable handle', 'Light 4.8 kg frame', 'Zero fuel cost'],
    sponsorDiscount: '23% off (Eco Farming)',
  },
  {
    id: 'eq-19', name: 'Fencing & Anti-Bird Net (100m Roll)', category: 'Tools', brand: 'Garware',
    price: 4200, discountPrice: 3300, rating: 4.6, reviews: 138, image: '🥅', photo: '/images/equipment/eq-19.jpg',
    description: 'UV-stabilized HDPE crop protection & anti-bird netting for orchards and vegetable plots.',
    specs: ['100m × 3m roll', '25mm mesh size', 'UV-stabilized 5-yr life', 'Tear-resistant'],
    sponsorDiscount: '21% off (Orchard Guard)',
  },
  {
    id: 'eq-20', name: 'Sickle & Pruning Shears Combo', category: 'Tools', brand: 'Falcon',
    price: 950, discountPrice: 690, rating: 4.7, reviews: 512, image: '✂️', photo: '/images/equipment/eq-20.jpg',
    description: 'Serrated carbon-steel harvesting sickle paired with heavy-duty bypass pruning shears.',
    specs: ['SK5 steel blades', 'Non-slip grip', 'Serrated harvest sickle', 'Safety lock'],
    sponsorDiscount: '27% off (Harvest Essentials)',
  },
  {
    id: 'eq-21', name: 'Reaper / Mini Combine Harvester', category: 'Harvesting', brand: 'Claas / Preet',
    price: 1150000, discountPrice: 980000, rating: 4.8, reviews: 62, image: '🌾', photo: '/images/equipment/eq-21.jpg',
    description: 'Self-propelled track combine harvester for wheat, paddy, and soybean in wet or dry fields.',
    specs: ['7 ft cutter bar', '1-1.5 acre/hour', 'Low grain loss < 1.5%', 'Rubber track drive'],
    sponsorDiscount: '₹1.7L off + Custom Hiring Subsidy',
  },
  {
    id: 'eq-22', name: 'Harvest Crates & Baskets (Set of 10)', category: 'Harvesting', brand: 'Nilkamal',
    price: 4500, discountPrice: 3600, rating: 4.6, reviews: 290, image: '🧺', photo: '/images/equipment/eq-22.jpg',
    description: 'Ventilated food-grade HDPE harvest crates that prevent bruising of tomatoes and fruits.',
    specs: ['25 kg capacity each', 'Stackable & ventilated', 'Food-grade virgin HDPE', 'Set of 10 crates'],
    sponsorDiscount: '20% off (Zero-Bruise Pack)',
  },
  {
    id: 'eq-23', name: 'Multi-Crop Thresher / Winnower', category: 'Harvesting', brand: 'Vishwakarma',
    price: 145000, discountPrice: 122000, rating: 4.7, reviews: 114, image: '🌪️', photo: '/images/equipment/eq-23.jpg',
    description: 'High-output tractor PTO thresher & winnower for wheat, mustard, gram, and soybean.',
    specs: ['12-15 q/hr output', '35 HP PTO driven', 'Dual blower cleaning', '99% clean grain'],
    sponsorDiscount: '16% off (FPO Bulk Rate)',
  },
  {
    id: 'eq-24', name: 'Digital Weighing Scale & Moisture Meter', category: 'Tools', brand: 'Essae / Kett',
    price: 9800, discountPrice: 7900, rating: 4.8, reviews: 205, image: '⚖️', photo: '/images/equipment/eq-24.jpg',
    description: '100 kg platform weighing scale + instant digital grain moisture meter for mandi-ready checks.',
    specs: ['100 kg scale (±10g)', 'Moisture 5-40% range', '16 grain calibrations', 'Rechargeable battery'],
    sponsorDiscount: '19% off (Fair Trade Bundle)',
  },
  {
    id: 'eq-25', name: 'Cold Storage / Hermetic Grain Bags (20x)', category: 'Storage', brand: 'GrainPro / EcoFrost',
    price: 3800, discountPrice: 2950, rating: 4.8, reviews: 167, image: '❄️', photo: '/images/equipment/eq-25.jpg',
    description: 'Triple-layer hermetic storage bags (50 kg each) + mini cold-room voucher for zero-pest storage.',
    specs: ['20 × 50 kg capacity', 'Oxygen-barrier inner liner', 'Zero chemical fumigation', 'Cold-room partner discount'],
    sponsorDiscount: '22% off (Post-Harvest Care)',
  },
  {
    id: 'eq-26', name: 'Hydraulic Tractor Trolley / Mini Truck', category: 'Transport', brand: 'Tata Ace / Mahindra',
    price: 185000, discountPrice: 158000, rating: 4.7, reviews: 134, image: '🚛', photo: '/images/equipment/eq-26.jpg',
    description: '3-ton hydraulic tipping tractor trolley for fast mandi transport and farm haulage.',
    specs: ['3-ton payload', 'Hydraulic tipping', 'Heavy-duty axle', 'LED tail lights'],
    sponsorDiscount: '15% off + Easy EMI',
  },
  {
    id: 'eq-4', name: 'Hybrid Tomato Seeds (500g)', category: 'Seeds', brand: 'Syngenta',
    price: 450, discountPrice: 350, rating: 4.7, reviews: 890, image: '🌱', photo: '/images/equipment/eq-4.jpg',
    description: 'High-yield, disease-resistant hybrid. 40-45 ton/hectare output.',
    specs: ['Variety: Abhilasha', 'Duration: 110 days', 'Disease resistant', '500g packet'],
    sponsorDiscount: '22% off + extra ₹50 off with reward points',
  },
  {
    id: 'eq-5', name: 'DAP Fertilizer (50kg)', category: 'Fertilizer', brand: 'IFFCO',
    price: 1350, discountPrice: 1200, rating: 4.5, reviews: 1200, image: '🧪', photo: '/images/equipment/eq-5.jpg',
    description: 'Di-ammonium phosphate for all crops. Government-controlled price.',
    specs: ['18% N, 46% P2O5', '50kg bag', 'MRP controlled', 'Universal application'],
    sponsorDiscount: '11% off (IFFCO direct)',
  },
  {
    id: 'eq-7', name: 'Digital Soil Testing Kit', category: 'Tools', brand: 'mySoilTest',
    price: 3500, discountPrice: 2800, rating: 4.4, reviews: 95, image: '🔬', photo: '/images/equipment/eq-7.jpg',
    description: 'Instant pH, NPK, and moisture readings. Bluetooth connected.',
    specs: ['pH, NPK, Moisture', 'Bluetooth app', '500+ tests/probe', 'USB rechargeable'],
    sponsorDiscount: '20% off (AgriTech Startup)',
  },
  {
    id: 'eq-8', name: 'Neem Oil Organic Pesticide (5L)', category: 'Pesticide', brand: 'Paras Bio',
    price: 1200, discountPrice: 950, rating: 4.6, reviews: 445, image: '🌿', photo: '/images/equipment/eq-8.jpg',
    description: 'Cold-pressed neem oil. NPOP certified organic.',
    specs: ['5L can', '1500 ppm Azadirachtin', 'Organic certified', 'Multi-pest control'],
    sponsorDiscount: '21% off (Green India Partner)',
  },
  {
    id: 'eq-9', name: 'Farm Drone (10L Payload)', category: 'Machinery', brand: 'IoTechWorld',
    price: 450000, discountPrice: 350000, rating: 4.7, reviews: 34, image: '🛩️', photo: '/images/equipment/eq-9.jpg',
    description: 'Agricultural spray drone with GPS autopilot. DGCA approved.',
    specs: ['10L tank', '1 hectare/10 min', 'GPS autopilot', 'DGCA Type-Certified'],
    sponsorDiscount: '22% off + Govt subsidy up to ₹5L',
  },
  {
    id: 'eq-10', name: 'Vermicompost Unit (200kg/month)', category: 'Fertilizer', brand: 'GreenGold',
    price: 8500, discountPrice: 6500, rating: 4.5, reviews: 112, image: '🪱', photo: '/images/equipment/eq-10.jpg',
    description: 'Complete vermicomposting setup with worms. 200kg/month output.',
    specs: ['4 tray system', 'Eisenia fetida worms', '200kg/month', 'Leachate collector'],
    sponsorDiscount: '24% off (Swachh Bharat Partner)',
  },
]

const CATEGORIES = ['All', 'Machinery', 'Irrigation', 'Tools', 'Harvesting', 'Storage', 'Transport', 'Seeds', 'Fertilizer', 'Pesticide']

function StarRating({ rating }) {
  return (
    <span className="flex items-center gap-0.5 text-sm">
      {[1, 2, 3, 4, 5].map(i => (
        <span key={i} className={i <= Math.floor(rating) ? 'text-turmeric' : 'text-mist'}>★</span>
      ))}
      <span className="ml-1 text-xs text-muted">{rating}</span>
    </span>
  )
}

export default function Equipment() {
  const { data, notify, persist } = useApp()
  const [category, setCategory] = useState('All')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('popular')
  const [cart, setCart] = useState([])
  const [detail, setDetail] = useState(null)

  const rewardPoints = (data?.farmerPoints || 0) + 215

  const filtered = EQUIPMENT_DATA
    .filter(e => category === 'All' || e.category === category)
    .filter(e => !search || e.name.toLowerCase().includes(search.toLowerCase()) || e.brand.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sort === 'price-low') return a.discountPrice - b.discountPrice
      if (sort === 'price-high') return b.discountPrice - a.discountPrice
      if (sort === 'rating') return b.rating - a.rating
      return b.reviews - a.reviews
    })

  const addToCart = (item) => {
    setCart(prev => [...prev, item])
    notify(`🛒 ${item.name} added to cart!`)
  }

  const cartTotal = cart.reduce((s, item) => s + item.discountPrice, 0)

  return (
    <div>
      <PageTitle title="🛒 Agricultural Equipment Shop" subtitle="Seeds, fertilizers, tools & machinery with exclusive discounts and reward point redemption." />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Products" value={EQUIPMENT_DATA.length} hint="Available items" />
        <Kpi label="Your Points" value={rewardPoints} hint="Use for extra discounts" />
        <Kpi label="Cart Items" value={cart.length} hint={cart.length > 0 ? `₹${cartTotal.toLocaleString('en-IN')}` : 'Empty'} />
        <Kpi label="Avg Savings" value="23%" hint="vs MRP" />
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 overflow-x-auto">
          {CATEGORIES.map(c => (
            <button key={c} onClick={() => setCategory(c)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition ${category === c ? 'bg-paddy text-white' : 'bg-mist text-muted hover:text-ink dark:bg-stone-800'}`}>
              {c}
            </button>
          ))}
        </div>
        <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search products..." className="w-48" />
        <Select value={sort} onChange={e => setSort(e.target.value)} className="w-40">
          <option value="popular">Most Popular</option>
          <option value="rating">Top Rated</option>
          <option value="price-low">Price: Low → High</option>
          <option value="price-high">Price: High → Low</option>
        </Select>
      </div>

      {/* Product Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(item => (
          <motion.div key={item.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            <Card className="flex h-full flex-col hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setDetail(item)}>
              <div className="mb-3 h-44 w-full overflow-hidden rounded-xl bg-mist/50 dark:bg-stone-800">
                <img
                  src={item.photo}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  onError={e => { e.currentTarget.style.display = 'none' }}
                />
              </div>
              <div className="flex-1">
                <div className="mb-1 flex items-start justify-between">
                  <h3 className="font-medium text-ink dark:text-rice leading-tight">{item.name}</h3>
                </div>
                <p className="text-xs text-muted">{item.brand} · {item.category}</p>
                <StarRating rating={item.rating} />
                <p className="text-[10px] text-muted">{item.reviews} reviews</p>

                <div className="mt-2 flex items-baseline gap-2">
                  <span className="font-display text-xl text-paddy">₹{item.discountPrice.toLocaleString('en-IN')}</span>
                  <span className="text-sm text-muted line-through">₹{item.price.toLocaleString('en-IN')}</span>
                  <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] font-bold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                    {Math.round((1 - item.discountPrice / item.price) * 100)}% OFF
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-turmeric font-medium">🏷️ {item.sponsorDiscount}</p>
              </div>

              <div className="mt-3 flex gap-2">
                <Button variant="gold" className="flex-1 text-xs" onClick={e => { e.stopPropagation(); addToCart(item) }}>
                  🛒 Add to Cart
                </Button>
                <Button variant="ghost" className="text-xs" onClick={e => { e.stopPropagation(); setDetail(item) }}>
                  Details
                </Button>
              </div>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Detail Modal */}
      {detail && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setDetail(null)}>
          <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-stone-900 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="mb-4 h-56 w-full overflow-hidden rounded-xl bg-mist/50 dark:bg-stone-800">
              <img
                src={detail.photo}
                alt={detail.name}
                className="h-full w-full object-cover"
                onError={e => { e.currentTarget.style.display = 'none' }}
              />
            </div>
            <h2 className="font-display text-xl text-ink dark:text-rice">{detail.name}</h2>
            <p className="text-sm text-muted">{detail.brand} · {detail.category}</p>
            <StarRating rating={detail.rating} />
            <p className="mt-2 text-sm text-ink/80 dark:text-rice/80">{detail.description}</p>

            <div className="mt-4 rounded-lg bg-mist/50 p-3 dark:bg-stone-800">
              <p className="text-xs font-semibold uppercase text-muted">Specifications</p>
              <ul className="mt-1 space-y-1">
                {detail.specs.map((s, i) => <li key={i} className="text-sm text-ink dark:text-rice">• {s}</li>)}
              </ul>
            </div>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="font-display text-2xl text-paddy">₹{detail.discountPrice.toLocaleString('en-IN')}</span>
              <span className="text-lg text-muted line-through">₹{detail.price.toLocaleString('en-IN')}</span>
            </div>
            <p className="text-sm text-turmeric">🏷️ {detail.sponsorDiscount}</p>

            {rewardPoints >= 50 && (
              <p className="mt-2 text-xs text-green-600 dark:text-green-400">
                💰 Use 50 reward points for extra ₹{Math.round(detail.discountPrice * 0.05)} off!
              </p>
            )}

            <div className="mt-5 flex gap-3">
              <Button variant="ghost" onClick={() => setDetail(null)} className="flex-1">Close</Button>
              <Button variant="gold" className="flex-1" onClick={() => { addToCart(detail); setDetail(null) }}>🛒 Add to Cart</Button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Cart Floating Bar */}
      {cart.length > 0 && (
        <motion.div
          initial={{ y: 100 }} animate={{ y: 0 }}
          className="fixed bottom-20 left-4 right-4 z-40 flex items-center justify-between rounded-2xl bg-paddy-deep p-4 text-rice shadow-2xl lg:bottom-4"
        >
          <div>
            <p className="text-sm font-medium">{cart.length} items in cart</p>
            <p className="font-display text-xl">₹{cartTotal.toLocaleString('en-IN')}</p>
          </div>
          <Button variant="gold" onClick={() => notify('🚚 Order placed! Delivery in 3-5 days. Track in Payments tab.')}>
            ✅ Checkout
          </Button>
        </motion.div>
      )}
    </div>
  )
}

