import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, Info } from 'lucide-react'
import { AppProvider, useApp } from './context/AppContext'
import Protected from './components/Protected'
import RoleLayout from './components/RoleLayout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import AboutData from './pages/AboutData'

// Farmer Pages
import FarmerDashboard from './pages/farmer/Dashboard'
import FarmerRegister from './pages/farmer/Register'
import FarmerPrices from './pages/farmer/Prices'
import BestMarket from './pages/farmer/BestMarket'
import Profit from './pages/farmer/Profit'
import Advisor from './pages/farmer/Advisor'
import Msp from './pages/farmer/Msp'
import Alerts from './pages/farmer/Alerts'
import WeatherPage from './pages/farmer/Weather'
import Buyers from './pages/farmer/Buyers'
import Transport from './pages/farmer/Transport'
import Storage from './pages/farmer/Storage'
import Pooling from './pages/farmer/Pooling'
import Schemes from './pages/farmer/Schemes'
import Payments from './pages/farmer/Payments'
import Contribute from './pages/farmer/Contribute'
import SmsSim from './pages/farmer/SmsSim'
import KarnatakaExplorer from './pages/KarnatakaExplorer'
import LiveBidding from './pages/farmer/LiveBidding'
import Rewards from './pages/farmer/Rewards'
import Equipment from './pages/farmer/Equipment'
import ProfitMaximizer from './pages/farmer/ProfitMaximizer'
import PricePrediction from './pages/farmer/PricePrediction'
import QualityGrader from './pages/farmer/QualityGrader'
import WhatIfSimulator from './pages/farmer/WhatIfSimulator'
import LogisticsOptimizer from './pages/farmer/LogisticsOptimizer'
import MarketRadar from './pages/farmer/MarketRadar'
import VoiceTrade from './pages/farmer/VoiceTrade'
import WorldProduction from './pages/farmer/WorldProduction'

// Buyer Pages
import BuyerDashboard from './pages/buyer/Dashboard'
import BuyerRegister from './pages/buyer/Register'
import {
  BuyerRequirements,
  BuyerCrops,
  BuyerTrends,
  BuyerWeather,
  BuyerPools,
  BuyerDeals,
} from './pages/buyer/Pages'
import BidRoom from './pages/buyer/BidRoom'
import Wallet from './pages/buyer/Wallet'

// Transporter Pages
import TransporterRegister from './pages/transporter/Register'
import {
  TransporterHome,
  TransporterVehicles,
  TransporterBookings,
  TransporterEarnings,
} from './pages/transporter/Pages'

// Admin Pages
import {
  AdminOverview,
  AdminVerify,
  AdminMandiMsp,
  AdminTemplates,
  AdminBroadcast,
  AdminFpo,
  AdminDataQuality,
} from './pages/admin/AdminPages'
import AIAssistant from './components/AIAssistant'
import VoiceTradeAI from './components/VoiceTradeAI'

function ToastNotification() {
  const { toast } = useApp()
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.18 }}
          className="fixed top-4 right-4 z-50 flex items-center gap-2 rounded-lg bg-paddy-deep px-4 py-3 text-sm font-medium text-rice shadow-[var(--shadow-ks)]"
        >
          <CheckCircle2 className="h-4 w-4 text-turmeric" />
          <span>{toast}</span>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function AppRoutes() {
  return (
    <>
      <ToastNotification />
      <AIAssistant />
      <VoiceTradeAI />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login/:role" element={<Login />} />
        <Route path="/about-data" element={<AboutData />} />

        {/* Farmer Portal */}
        <Route
          path="/farmer"
          element={
            <Protected role="farmer">
              <RoleLayout role="farmer" />
            </Protected>
          }
        >
          <Route index element={<FarmerDashboard />} />
          <Route path="register" element={<FarmerRegister />} />
          <Route path="prices" element={<FarmerPrices />} />
          <Route path="best-market" element={<BestMarket />} />
          <Route path="profit" element={<Profit />} />
          <Route path="advisor" element={<Advisor />} />
          <Route path="msp" element={<Msp />} />
          <Route path="alerts" element={<Alerts />} />
          <Route path="weather" element={<WeatherPage />} />
          <Route path="buyers" element={<Buyers />} />
          <Route path="transport" element={<Transport />} />
          <Route path="storage" element={<Storage />} />
          <Route path="pooling" element={<Pooling />} />
          <Route path="schemes" element={<Schemes />} />
          <Route path="payments" element={<Payments />} />
          <Route path="contribute" element={<Contribute />} />
          <Route path="sms" element={<SmsSim />} />
          <Route path="karnataka" element={<KarnatakaExplorer />} />
          <Route path="bidding" element={<LiveBidding />} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="shop" element={<Equipment />} />
          <Route path="profit-ai" element={<ProfitMaximizer />} />
          <Route path="forecast" element={<PricePrediction />} />
          <Route path="quality-ai" element={<QualityGrader />} />
          <Route path="simulator" element={<WhatIfSimulator />} />
          <Route path="logistics-ai" element={<LogisticsOptimizer />} />
          <Route path="radar" element={<MarketRadar />} />
          <Route path="voice-trade" element={<VoiceTrade />} />
          <Route path="world-production" element={<WorldProduction />} />
          <Route path="about" element={<AboutData />} />
        </Route>

        {/* Buyer Portal */}
        <Route
          path="/buyer"
          element={
            <Protected role="buyer">
              <RoleLayout role="buyer" />
            </Protected>
          }
        >
          <Route index element={<BuyerDashboard />} />
          <Route path="register" element={<BuyerRegister />} />
          <Route path="requirements" element={<BuyerRequirements />} />
          <Route path="crops" element={<BuyerCrops />} />
          <Route path="trends" element={<BuyerTrends />} />
          <Route path="weather" element={<BuyerWeather />} />
          <Route path="pools" element={<BuyerPools />} />
          <Route path="deals" element={<BuyerDeals />} />
          <Route path="bidroom" element={<BidRoom />} />
          <Route path="wallet" element={<Wallet />} />
          <Route path="about" element={<AboutData />} />
        </Route>

        {/* Transporter Portal */}
        <Route
          path="/transporter"
          element={
            <Protected role="transporter">
              <RoleLayout role="transporter" />
            </Protected>
          }
        >
          <Route index element={<TransporterHome />} />
          <Route path="register" element={<TransporterRegister />} />
          <Route path="vehicles" element={<TransporterVehicles />} />
          <Route path="bookings" element={<TransporterBookings />} />
          <Route path="earnings" element={<TransporterEarnings />} />
          <Route path="about" element={<AboutData />} />
        </Route>

        {/* Admin Portal */}
        <Route
          path="/admin"
          element={
            <Protected role="admin">
              <RoleLayout role="admin" />
            </Protected>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="verify" element={<AdminVerify />} />
          <Route path="mandi" element={<AdminMandiMsp />} />
          <Route path="templates" element={<AdminTemplates />} />
          <Route path="broadcast" element={<AdminBroadcast />} />
          <Route path="fpo" element={<AdminFpo />} />
          <Route path="quality" element={<AdminDataQuality />} />
          <Route path="about" element={<AboutData />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  )
}
