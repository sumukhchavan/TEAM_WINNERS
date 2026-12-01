# KisanSetu – Smart Market Advisor for Farmers
> **SMS + Local Language + Offline-First Market Linkage Platform**  
> Developed for Hackathon Problem **A4: Connecting Farmers to Better Market Opportunities**.

---

## 🌟 Executive Summary

Indian farmers routinely lose **15% to 35% of their real crop realization** to middleman commissions, asymmetric mandi pricing, distress selling of perishables, and opaque freight expenses. Moreover, the majority of smallholders rely on basic feature phones (2G/3G), face intermittent connectivity in rural fields, and require communication in their native regional language.

**KisanSetu** bridges this divide by delivering:
1. **Source & Freshness Transparency** (Mandatory Constraint A): Every single price, buyer requirement, transporter rate, weather report, and scheme is tagged with an authoritative source (Agmarknet, eNAM, IMD, WDRA, Local Mandi Secretary) and color-coded freshness (`< 3h` green, `3–24h` amber, `> 24h` red warning).
2. **Offline-First Resilience** (Mandatory Constraint B): Fully functioning Progressive Web App (PWA) with Service Worker and IndexedDB local caching. When the network drops or the interactive "Demo Offline" toggle is enabled, cached snapshots render instantly with a clear *"Offline mode – showing cached data from [time]"* banner.
3. **Omnichannel Feature-Phone Access**: Interactive Nokia feature-phone simulator executing SMS keyword queries (`PRICE WHEAT`, `SELL TOMATO 5Q`, `MARKET RICE`, `TRANSPORT`, `WEATHER`), USSD `*123#` menus, and IVR voice readouts strictly within the **160-character telecom limit**.
4. **Net-Profit Driven Marketplace**: Mandis ranked by true net profit **after deducting actual transporter freight and handling costs**, rather than deceptive headline prices.
5. **Full Regional Localization (i18n)**: English, हिन्दी (Hindi), मराठी (Marathi), ਪੰਜਾਬੀ (Punjabi), தமிழ் (Tamil), and తెలుగు (Telugu) across UI, SMS engines, and speech synthesis.

---

## 🚀 Quick Run Instructions (Local Setup)

### Prerequisites
- Node.js 18+ (tested on Node.js 20/22/24)
- npm

### 1. Environment Configuration (Never commit `.env`)
Copy the example files and fill in your API keys:
```bash
# Frontend env
cp .env.example .env

# Backend env
cp server/.env.example server/.env
```
Key variables in `server/.env`:
- `JWT_SECRET` — random 64-char hex string
- `GEMINI_API_KEY` & `GEMINI_MODEL=gemini-3.5-flash` — from [Google AI Studio](https://aistudio.google.com/app/apikey)
- `TEXTBEE_API_KEY`, `TEXTBEE_DEVICE_ID`, `ALLOW_OTP_FALLBACK=true`
- `PAYMENT_MODE=sandbox` & `PAYMENT_WEBHOOK_SECRET`
- `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` *(optional — Meta Cloud API)*

### 2. Install & Run Frontend + Backend Together
```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server && npm install && cd ..

# Run both Vite frontend (localhost:5173) and Express + WebSocket backend (localhost:5000)
npm run dev:all
```

Visit **`http://localhost:5173`** in your browser.

### Production PWA Build & WCAG Contrast Audit
```bash
# Verify WCAG AA contrast across all light & dark theme tokens
node scripts/check-contrast.mjs

# Compile and bundle with VitePWA Service Worker generation
npm run build
```

---

## 🔑 1-Click Quick Demo Credentials

All four roles have pre-seeded accounts and a visible **"Quick demo login"** button on both the Landing Page and Login screen:

| Role | Demo Entity | Mobile / Username | OTP / Password | Role Highlights |
| :--- | :--- | :--- | :--- | :--- |
| **Farmer** | Balwinder Singh (Karnal, HR) | `9876543210` | `1234` | Live prices, Best-Market net profit, Net profit calculator, Transporters, Pooling, Voice assistant, 160c SMS simulator |
| **Buyer** | Green Valley Traders | `9876543211` | `1234` | Post requirements, procure from farmers & pools, weather rain alerts, contract history |
| **Transporter** | Ramesh Logistics | `9876543212` | `1234` | Vehicle fleet management with image upload, booking requests, route charges, earnings |
| **Admin / FPO** | KisanSetu Official Desk | `admin` | `kisansetu` | Entity approvals, Mandi CSV import, MSP table, 160c SMS templates, broadcast alerts, stale data monitor |

---

## 🏛️ System Architecture

```mermaid
flowchart TD
  subgraph AccessChannels ["📱 Access Channels"]
    PWA["Modern Smartphone PWA<br/>(React 19 + Tailwind 4)"]
    BasicPhone["Basic ₹500 Feature Phone<br/>(SMS / USSD *123# / IVR)"]
    Voice["Web Speech Voice Engine<br/>(TTS / Speech Recognition)"]
  end

  subgraph LocalStorageEngine ["💾 Offline-First Client Architecture"]
    SW["Service Worker<br/>(injectManifest + Workbox)"]
    IDB["IndexedDB Persistent Storage<br/>(idb key-value store)"]
    OfflineBanner["OfflineBanner State<br/>(Live vs Cached Snapshot)"]
  end

  subgraph MockDataLayer ["⚡ KisanSetu Data & Mock API Layer"]
    API["src/api/mockApi.js<br/>(Swap-Ready Facade)"]
    Freshness["src/lib/freshness.js<br/>(Green <3h / Amber 3-24h / Red >24h)"]
    SMSEngine["src/lib/smsEngine.js<br/>(Strict ≤160 Char Parser & USSD)"]
    Catalog["src/data/catalog.js & seed.js<br/>(25 Crops, 10 Mandis, 16 Buyers, 13 Trucks)"]
  end

  subgraph ExternalAPIs ["🌐 Live Integration Swap Points"]
    AGMARKNET["Agmarknet / data.gov.in API<br/>(Commodity Spot Arrivals)"]
    IMD["IMD National Weather Service<br/>(Rain Forecast & Harvest Advisory)"]
    WDRA["WDRA Godown & Cold Storage Registry"]
    GovMSP["Department of Agriculture MSP Circulars"]
  end

  PWA --> SW
  SW --> IDB
  PWA --> OfflineBanner
  BasicPhone --> SMSEngine
  Voice --> SMSEngine
  PWA --> API
  SMSEngine --> API
  API --> Freshness
  API --> Catalog
  API -. "Swap in prod (getMandiPrices)" .-> AGMARKNET
  API -. "Swap in prod (getWeather)" .-> IMD
  API -. "Swap in prod (getStorage)" .-> WDRA
  API -. "Swap in prod (getMsp)" .-> GovMSP
```

---

## 🎯 Mandatory Hackathon Constraints Checklist

### (a) Mandatory Source & Freshness Metadata
- **Every piece of information** (Mandi prices, buyer requirements, transporter fleet cards, weather warnings, government schemes, and cold storage listings) displays a `<SourceBadge />`.
- **Three-Tier Freshness Color Coding**:
  - 🟢 **Green** (`< 3 hours`): Fresh real-time data.
  - 🟡 **Amber** (`3–24 hours`): Standard trading day quote.
  - 🔴 **Red** (`> 24 hours`): Stale data with explicit warning: *"Stale – verify before selling"*.
- **Offline Indication**: Cached items rendered without internet access append a high-contrast `[Cached]` pill to the badge.

### (b) Offline-First Resilience (No Continuous Internet)
- Uses **IndexedDB** (`idb`) to persist all mandi prices, buyer bids, transporter listings, weather forecasts, farmer profiles, and notifications locally.
- Service Worker precaches core static bundles, stylesheets, and offline assets.
- Includes a live **"Demo Offline"** switch in the global header so hackathon judges can simulate instant network disconnects and verify that all calculations, cached prices, and rankings remain 100% operational.

---

## 📦 Detailed Feature Breakdown

### 1. Farmer Portal
- **First-Time Registration**:
  - 5-step interactive stepper form with validation.
  - Voice-input microphone button for hands-free field dictation.
  - Dependent location dropdowns: **State** (Haryana, Punjab, Maharashtra) → **District** → **Village**.
  - Crop category selection (Cereals, Pulses, Vegetables, Fruits, Commercial) → specific crops.
  - Channel selection: Smartphone App, SMS keyword `JOIN`, or Missed Call to `1800-KISAN`.
  - Registration completion screen with simulated welcome SMS in selected language.
- **Crop-Wise Live Mandi Prices**:
  - Card view with 7-day sparkline charts, current price per quintal, trend badges (`↑ Rising`, `↓ Falling`, `→ Stable`), demand index, and SourceBadge.
  - Full tabular view with responsive scrolling.
- **Best-Market Finder (Net-Profit Optimization)**:
  - Input: Crop, Quantity (quintals), Harvest Date.
  - Ranks nearby APMCs by **net realized take-home cash** after subtracting transporter freight and handling cess.
  - Displays distance (km), price, transport deduction, demand, and an amber `Best choice` badge.
- **Net-Profit Calculator (Worked Demo Case)**:
  - Exact hackathon worked case preloaded:
    - Crop quantity = **50 quintals**
    - Market selling price = **₹2,500 / quintal**
    - Total selling amount = **₹1,25,000**
    - Transportation cost = **₹4,000**
    - Other costs (mandi cess & handling) = **₹1,000**
    - **Estimated Net Profit = ₹1,20,000**
  - All inputs editable with real-time recalculation, itemized financial statement, and dynamic Recharts waterfall deductions chart.
- **Sell-Time Advisor**:
  - Perishables (tomato, onion, fruits) trigger immediate **"Sell now"** alerts with 48h spoilage warnings.
  - Grains (wheat, rice, pulses) trigger **"Hold or Sell"** advice based on price trend momentum, weather rain forecast, and demand.
  - Plain language reasoning localized across 6 Indian languages.
- **MSP Comparison**:
  - Compares market prices against official Government Minimum Support Price.
  - Displays prominent red alert: *"You may be underpaid"* with delta ₹/q when market price is below MSP.
- **Price Target Alerts**:
  - Farmer sets target selling price for a crop; triggers in-app notification and simulated SMS when reached.
- **Weather & Rain Warnings**:
  - Current temperature, 24h precipitation forecast (mm), rain chance %, humidity, wind.
  - Actionable harvest and transport timing advice (e.g. *"Cover harvested wheat; plan covered transport"*).
- **Nearby Buyers**:
  - Filterable by crop and quantity with `Call`, `WhatsApp`, and `SMS` direct contact buttons.
  - Verified buyer badge, offered spot price, source, and freshness stamp.
- **Transporter Marketplace**:
  - Vehicle cards with real vehicle photos, capacity in quintals, availability date, rate per quintal/km, and route.
  - 5 interactive filters: **Vehicle type**, **Min capacity**, **Need by date**, **Max rate (₹/q)**, and **Max distance (km)**.
  - One-click "Request Booking" flow.
  - **Shared-Truck Pooling**: Displays split cost per quintal for small farmers sharing a single haul.
- **Storage & Cold-Chain Finder**:
  - Directory of nearby WDRA-registered warehouses, cold storages, and pack houses with licensed capacity, monthly rate, and direct phone contact.
- **Farmer Group Pooling**:
  - Small farmers combine lots to attract institutional bulk buyers.
  - Interactive progress bar showing combined quantity vs pool target (e.g., 148 / 200 quintals) and "Join Pool" action.
- **Government Schemes & Loan Alerts**:
  - Curated schemes (PM-KISAN, PMFBY Crop Insurance, KCC, eNAM, MIDH Cold-Chain Subsidy) with deadlines and eligibility criteria.
- **Payment & Contract Records**:
  - Audit trail of closed and pending deals with buyers.
  - Generates downloadable commercial settlement `.txt` receipt memos and printable receipt view.
- **Contribute Data**:
  - Crowdsourcing pipeline where farmers share local village transporter numbers and reported freight charges (sent to Admin for verification).
- **Voice Assistant**:
  - Hands-free voice button in header and dashboard reading out mandi prices and advisory via the Web Speech API.

### 2. SMS / USSD / IVR Feature-Phone Simulator
- High-fidelity **Nokia feature-phone UI mockup** with tactile 12-key hardware keypad, LCD monochrome screen, and signal/battery indicators.
- **Keyword SMS commands**:
  - `PRICE WHEAT` → *"Wheat Karnal ₹2,450/q ↑ (Agmarknet, 2h ago). Best: Ludhiana. Sell in 2 days."*
  - `SELL TOMATO 5Q` → *"Tomato 5Q → Karnal APMC ₹1,850/q. 1-2 din me bechen (Local mandi officer, 1h ago)."*
  - `MARKET RICE`, `TRANSPORT`, `WEATHER`, `HELP`.
- Strict **≤ 160 character compliance counter** with visual over-limit indicator.
- Interactive **USSD menu simulator (`*123#`)**: Press `1` for Price, `2` for Best Market, `3` for Transport, `4` for Weather, `5` for Advisor.
- Interactive **IVR simulator (1800-KISAN)**: Press telephone keys `1-9` with real local language audio synthesis readout.

### 3. Buyer Portal
- Buyer registration with company name, mobile, location, required crop, quantity, and offered price.
- Dashboard with posted requirements, available farmer crops sorted by price or quantity, market demand charts, and procurement rain warnings.
- Bulk order requests on pooled farmer groups.
- Verified Buyer Badge and deal transaction history.

### 4. Transporter Portal
- Transporter registration with vehicle number, vehicle type (Tempo, Mini truck, Truck, Tractor-trolley, Cold-chain vehicle), **vehicle image upload with preview**, capacity, charges (/km or /q), route, and cold-chain toggle.
- Transporter dashboard with vehicle fleet CRUD, availability toggling, incoming booking request review (`Accept` / `Reject`), and weekly earnings statement.
- "How transport data is collected" documentation:
  1. *Transporter self-registration*
  2. *Admin-verified registration*
  3. *Farmer contribution*

### 5. Admin & FPO Portal
- **Overview Analytics**: Total farmers, buyers, transporters, active listings, outbound SMS logs, and district market heatmap.
- **Entity Approvals**: Queue to verify/approve/reject new buyers, transporters, and farmer-contributed transporter updates.
- **Mandi Price Ingestion & MSP Manager**:
  - Single record manual entry.
  - Batch CSV upload (`crop,mandi,price,source,demand`).
  - Government MSP table editor with live autosave.
- **SMS Templates & Localization Engine**:
  - Manage SMS templates with variable tags (`{crop}`, `{mandi}`, `{price}`, `{source}`, `{fresh}`).
  - Strict 160-char length verification with Nokia phone preview.
- **Emergency Broadcast System**:
  - Dispatch targeted weather, price spike, or scheme alerts by district and crop category via simulated SMS and in-app notifications.
- **FPO Aggregation Dashboard**: Regional supply vs demand balance and collective pool status.
- **Data-Quality Monitor**:
  - Automated watchdog classifying data points into Fresh (<3h), Aging (3-24h), and Stale (>24h).
  - One-click batch refresh and force feed re-fetch.

---

## 🎬 3-Minute Live Judge Demo Script

Follow this step-by-step walkthrough during the hackathon evaluation:

| Time | Screen / Flow | Action to Perform | Key Message for Judges |
| :--- | :--- | :--- | :--- |
| **0:00 - 0:25** | **Landing Page** | 1. Open Landing page.<br/>2. Toggle language switcher to **हिन्दी** (Hindi).<br/>3. Point out stats strip and hero card with `Source: Agmarknet · Updated 2h ago`. | *"KisanSetu solves Problem A4 by bringing trusted, source-stamped mandi intelligence to smallholders in their mother tongue."* |
| **0:25 - 0:55** | **Farmer Registration** | 1. Click **"Enter as farmer"**.<br/>2. Walk through the 5-step stepper: Balwinder Singh, phone `9876543210`, Haryana / Karnal / Taraori, select Wheat + Tomato.<br/>3. Select Channel: *"SMS or missed call"*.<br/>4. Show confirmation SMS on the green feature-phone card. | *"Registration is accessible via smartphone app, SMS, or missed call without requiring digital literacy."* |
| **0:55 - 1:25** | **Live Mandi Prices & Best Market** | 1. Go to **Mandi Prices**: Show Wheat Karnal ₹2,450/q with green `Source: Agmarknet` badge and 7-day sparkline.<br/>2. Navigate to **Best Market Finder**: Select Wheat, 50 quintals.<br/>3. Show how Ludhiana Mandi is ranked #1 by **Net Profit** (+₹48/q higher take-home) despite being further away. | *"We rank markets by true take-home cash after freight deduction, not deceptive headline rates."* |
| **1:25 - 1:55** | **Net-Profit Calculator & Transporter Booking** | 1. Go to **Net Profit**: Show worked demo case: 50q × ₹2,500 = ₹1,25,000 − ₹4,000 − ₹1,000 = **₹1,20,000**.<br/>2. Adjust transport slider live and show the Recharts waterfall update.<br/>3. Go to **Transporters**: Show Ramesh Logistics with verified badge and shared-truck pooling rate.<br/>4. Click **"Request Booking"**. | *"Farmers gain complete transparency over logistics costs before harvesting."* |
| **1:55 - 2:30** | **SMS / USSD / IVR Simulator** | 1. Go to **SMS / USSD / IVR**.<br/>2. Click preset `PRICE WHEAT`.<br/>3. Observe response in Hindi under 160 characters with source and freshness tag.<br/>4. Click `*` for USSD `*123#` and press `1`.<br/>5. Click IVR `1` to trigger speech synthesis readout. | *"Basic ₹500 phones receive the identical intelligence via 160-character telecom gateway."* |
| **2:30 - 3:00** | **Offline Mode Verification & Admin** | 1. In top header, toggle **"Demo Offline"** switch ON.<br/>2. Note banner: *"Offline mode – showing cached data from [time]"*.<br/>3. Browse prices and buyers: Data remains fully accessible from IndexedDB with `[Cached]` tags.<br/>4. Quick login to **Admin**: Show Data Quality monitor flagging stale feeds >24h. | *"Zero dependence on continuous 4G. When rural internet drops, farmers remain fully informed."* |

---

## 📊 5-Slide Pitch Outline

### Slide 1: The Problem
- **Problem A4**: 140 million Indian farmers lose 15–35% of crop value to middlemen.
- **Asymmetric Information**: Farmers cannot compare nearby mandis or calculate freight deductions.
- **Distress Spoilage**: Lack of timing advice leads to rush selling of perishables during arrival gluts.
- **Digital Exclusion**: 65% of rural cultivators use basic feature phones without continuous 4G or English literacy.
- **Unverified Data**: Existing apps show numbers without data origin, provenance, or freshness timestamps.

### Slide 2: The KisanSetu Approach
- **Net Profit First**: Ranks markets by net realized cash (Headline Price − Vehicle Freight − Mandi Fees).
- **Omnichannel Architecture**: Identical advisory delivered via responsive Smartphone PWA, 160-character SMS, USSD `*123#`, and interactive local language IVR.
- **Mandatory Provenance**: Every quote stamped with source (`Agmarknet`, `eNAM`, `IMD`) and 3-color freshness tags.
- **Local Language Native**: Full localization across English, Hindi, Marathi, Punjabi, Tamil, and Telugu.
- **Shared Logistics**: Crowd-pooled freight reducing per-quintal transportation costs by up to 40%.

### Slide 3: Overcoming Technical Challenges
| Hackathon Challenge | KisanSetu Technical Implementation |
| :--- | :--- |
| **No continuous internet** | IndexedDB persistent storage (`idb`) + PWA Service Worker precaching + live demo offline toggle. |
| **Source & freshness tracking** | Reusable `<SourceBadge />` component across all cards with automated age calculation (<3h green, 3-24h amber, >24h red). |
| **Basic ₹500 feature phones** | NLP keyword parser for SMS ≤160 chars, USSD session state engine, and Web Speech API IVR telephony simulation. |
| **Opaque freight costs** | Integrated transport marketplace with 5 filters, per-quintal cost calculator, and shared-truck pooling. |
| **Low literacy** | High-contrast visual cards, voice input/output dictation, and complete Indic font typography. |

### Slide 4: Platform Features & Ecosystem Portals
- **Farmer Portal**: Mandi prices, Best-Market finder, Net-Profit calculator, Sell-Time advisor, MSP warnings, Transporter marketplace, Storage finder, Pooling, Schemes, Payment receipts, Voice assistant.
- **Buyer Portal**: Requirement posting, direct farmer lot procurement, weather rain alerts, bulk pool purchasing, verified badge.
- **Transporter Portal**: Fleet self-registration with image upload, booking management, route rates, weekly earnings.
- **Admin / FPO Portal**: User approvals, batch CSV mandi rates, MSP table, 160-char SMS template manager, emergency broadcasts, stale data monitor.

### Slide 5: Future Scope & Roadmap
1. **Live Government Feeds**: Direct REST API integration with `data.gov.in` (Agmarknet), eNAM national auction engine, and IMD city weather API via our swap-ready `mockApi.js` architecture.
2. **AI Predictive Price Forecasting**: Multi-horizon LSTM / Prophet models trained on 10-year historical mandi arrival seasonality to forecast 14-day price spikes.
3. **Smart Legal Contracts**: Digital escrow settlement and smart contracts between farmers and corporate buyers with automated payment release on APMC gate receipt.
4. **Dialect-Aware Voice AI**: Multimodal Indic speech models (Bhashini / Whisper Indic) supporting rural local dialects for seamless missed-call interactive registrations.

---

## 📁 Repository Structure

```
winners/
├── public/
│   ├── favicon.svg                # KisanSetu brand icon
│   ├── icon-192.svg               # PWA 192x192 maskable icon
│   ├── icon-512.svg               # PWA 512x512 maskable icon
│   └── sample-mandi.csv           # Sample CSV for admin batch upload
├── src/
│   ├── api/
│   │   └── mockApi.js             # Swap-ready API layer with live endpoint documentation
│   ├── components/
│   │   ├── LanguageSwitcher.jsx   # 6-language switcher (EN, HI, MR, PA, TA, TE)
│   │   ├── OfflineBanner.jsx      # Live vs Cached mode indicator & offline toggle
│   │   ├── Protected.jsx          # Role-based route guard & onboarding redirect
│   │   ├── RoleLayout.jsx         # Distinct layout, bottom nav & accent themes per role
│   │   ├── SourceBadge.jsx        # Reusable source & freshness tag (<3h, 3-24h, >24h)
│   │   └── ui.jsx                 # Glassmorphic Card, Button, KPI, TrendBadge, VoiceField
│   ├── context/
│   │   └── AppContext.jsx         # Global state, IndexedDB sync, SMS dispatcher, auth
│   ├── data/
│   │   ├── catalog.js             # 25 crops, 5 categories, 3 states, 10 mandis, vehicles
│   │   ├── i18n.js                # Full dictionaries for English, Hindi, Marathi, Punjabi, Tamil, Telugu
│   │   └── seed.js                # Realistic demo dataset (farmers, buyers, transporters, prices, MSP)
│   ├── lib/
│   │   ├── db.js                  # IndexedDB persistent storage wrapper
│   │   ├── freshness.js           # Freshness age calculator and 7-day sparkline generator
│   │   ├── smsEngine.js           # Strict 160-char SMS parser, USSD *123#, and market ranker
│   │   └── speech.js              # Web Speech API TTS and voice recognition
│   ├── pages/
│   │   ├── admin/
│   │   │   └── AdminPages.jsx     # Overview, Verify, Mandi CSV/MSP, Templates, Broadcast, FPO, Quality
│   │   ├── buyer/
│   │   │   ├── Dashboard.jsx      # Buyer overview, procurement alerts, weather warnings
│   │   │   ├── Pages.jsx          # Requirements, Crops, Trends, Weather, Pools, Deals
│   │   │   └── Register.jsx       # Buyer onboarding profile
│   │   ├── farmer/
│   │   │   ├── Advisor.jsx        # Sell-Time advisor (perishable vs non-perishable)
│   │   │   ├── Alerts.jsx         # Price threshold target alerts
│   │   │   ├── BestMarket.jsx     # Best-Market ranking by net profit after transport
│   │   │   ├── Buyers.jsx         # Nearby verified buyers with Call/WhatsApp/SMS
│   │   │   ├── Contribute.jsx     # Crowdsourced transporter contact and freight submissions
│   │   │   ├── Dashboard.jsx      # Farmer home, prices sparkline, regional proximity map
│   │   │   ├── Msp.jsx            # Government MSP vs market price with underpaid alert
│   │   │   ├── Payments.jsx       # Contracts ledger, downloadable TXT memo & printable receipt
│   │   │   ├── Pooling.jsx        # Group produce pooling with visual progress bar
│   │   │   ├── Prices.jsx         # Live mandi prices table + cards with 7-day sparkline
│   │   │   ├── Profit.jsx         # Net-profit calculator with worked demo case & waterfall chart
│   │   │   ├── Register.jsx       # 5-step stepper onboarding with voice input & SMS confirmation
│   │   │   ├── Schemes.jsx        # Government agricultural schemes and loan deadlines
│   │   │   ├── SmsSim.jsx         # Nokia feature-phone simulator with SMS, USSD, and IVR
│   │   │   ├── Storage.jsx        # Cold storage and WDRA warehouse finder
│   │   │   ├── Transport.jsx      # Transporter marketplace with 5 filters & shared-truck pooling
│   │   │   └── Weather.jsx        # IMD weather forecast, rain chance, and harvest timing
│   │   ├── transporter/
│   │   │   ├── Pages.jsx          # Transporter dashboard, vehicles CRUD, bookings, earnings
│   │   │   └── Register.jsx       # Vehicle fleet registration with image preview & cold-chain
│   │   ├── AboutData.jsx          # How transport data is collected & live API architecture
│   │   ├── Landing.jsx            # High-conversion hero, 3 steps, stats strip, 4 portal cards
│   │   └── Login.jsx              # Mobile + OTP simulation and Admin credentials
│   ├── sw.js                      # Custom Service Worker with Workbox caching rules
│   ├── App.jsx                    # Application root with all routes and Toast manager
│   ├── index.css                  # Tailwind CSS 4 theme tokens, fonts, and glassmorphism
│   └── main.jsx                   # React 19 entry point
├── docs/
│   ├── DEMO.md                    # 3-minute live demonstration script
│   └── PITCH.md                   # 5-slide hackathon presentation outline
├── index.html                     # HTML5 shell with Google Indic webfonts
├── package.json                   # Dependencies and build scripts
└── vite.config.js                 # Vite configuration with Tailwind 4 & VitePWA injectManifest
```

---

## 🤖 AI/ML & Agent Workflows

1. **22-Language Voice Trade AI (`server/voiceRoute.js`, `server/voiceTools.js`, `src/components/VoiceTradeAI.jsx`):**
   - Uses **Google Gemini (`gemini-3.5-flash` with `gemini-3.1-flash-lite` fallback)** function-calling across 22 scheduled Indian languages + English.
   - Extracts crop, quantity, price (auto-normalized kg → quintal), location, and harvest date; asks follow-up questions for missing parameters; requires explicit confirmation before executing listings, live auctions, bid acceptances, transport bookings, or alerts.
2. **Anti-Fake, Geo-Verified Crop Quality Grader (`server/qualityRoute.js`, `server/config/verification.json`, `src/pages/farmer/QualityGrader.jsx`):**
   - Live `getUserMedia` camera capture + high-accuracy GPS (`<= 100 m`) + 10-minute one-time challenge code.
   - Server-side `sharp` JPEG re-encoding (strips EXIF), 64-bit perceptual difference hash (`dHash` / `pHash`) duplicate detection across all farmers, Haversine clustering, and **Gemini Vision** challenge-code + anti-screen-spoof + crop quality grading (`A+` to `C`).
3. **Interactive Leaflet Map & Location-Based Mandi Prices (`src/components/InteractiveMandiMap.jsx`):**
   - Clickable/draggable OpenStreetMap pin, Nominatim forward & reverse geocoding, GPS detection, Haversine distance ranking, and live `api.data.gov.in` mandi price comparison.

---

## 🗄️ Database Schema & Sample Data

- **Supabase PostgreSQL** (`src/lib/supabase.js`): Tables `mandi_prices`, `mandis`, `buyers`, `transporters`, `storages`, `pools`, `contributions`, `notifications`.
- **Offline Cache**: IndexedDB (`src/lib/db.js`) seeded from `src/data/seed.js` & `src/data/catalog.js` (25 crops, 31 Karnataka districts, 16 mandis, buyers, transporters, MSP).
- **Backend Persistent Stores** (`server/data/`): Atomic mutex-guarded JSON stores for `biddingStore.json`, `walletStore.json`, `qualityStore.json`, and `alertsStore.json`.

---

## 📡 API Documentation

| Method & Endpoint | Auth | Description |
|---|---|---|
| `GET /api/health` | Public | Backend health & status |
| `POST /api/auth/send-otp` | Public | Send 6-digit OTP via TextBee (or local fallback preview) |
| `POST /api/auth/verify-otp` | Public | Verify OTP and issue 7-day JWT |
| `POST /api/voice/command` | JWT | Gemini function-calling Voice AI (`{ text, language, context }`) |
| `POST /api/quality/session` | JWT | Issue 10-min one-time challenge code for live camera capture |
| `POST /api/quality/analyze` | JWT | Run 7 anti-fake checks, EXIF strip, pHash, and Gemini Vision grading |
| `GET /api/bidding/auctions` | JWT | List open/closed auctions, order book bids & settled transactions |
| `POST /api/bidding/auctions` | JWT (Farmer) | Publish crop lot to WebSocket Live Bidding Exchange (`ws://localhost:5000/ws/bidding`) |
| `POST /api/bidding/auctions/:id/bid` | JWT (Buyer) | Place/update bid with anti-duplicate protection |
| `DELETE /api/bidding/auctions/:id/bid` | JWT (Buyer) | Withdraw active bid |
| `POST /api/bidding/auctions/:id/accept` | JWT (Farmer) | Atomically accept bid & create settlement transaction |
| `GET /api/wallet` | JWT (Buyer) | Get buyer prepaid wallet balance, ledger & receipts |
| `POST /api/wallet/topup/initiate` | JWT (Buyer) | Initiate sandbox top-up order |
| `POST /api/wallet/webhook` | HMAC Sig | Verify gateway HMAC-SHA256 signature & credit wallet idempotently |
| `POST /api/wallet/pay` | JWT (Buyer) | Pay for accepted bid/purchase from wallet |
| `POST /api/wallet/refund` | JWT (Buyer) | Refund eligible cancelled debit transaction |
| `GET/POST /api/alerts/preferences` | JWT | Read/save In-App, Web Push, and WhatsApp opt-in preferences |
| `POST /api/alerts/dispatch` | JWT | Dispatch Push/WhatsApp alert & record honest provider delivery status |

---

## 📚 Dataset Sources & Attribution

- **Mandi Prices**: Agmarknet / Government of India Open Data (`https://api.data.gov.in`)
- **Live Weather**: Open-Meteo Forecast API (`https://open-meteo.com`, CC BY 4.0) & IMD advisory patterns
- **Maps & Geocoding**: OpenStreetMap contributors (`https://www.openstreetmap.org`) & Nominatim
- **Equipment Photography**: Wikimedia Commons (CC-licensed / public domain agricultural photographs in `public/images/equipment/`)
- **AI Models & Libraries**: Google Gemini API (`@google/generative-ai`), React 19, Vite, Tailwind CSS v4, Leaflet, Recharts, Framer Motion, Lucide Icons, `sharp`, `ws`, `express`.

---

## 📸 Screenshots & Demo

| | | |
|---|---|---|
| ![Screenshot 1](screenshots/Screenshot%20(463).png) | ![Screenshot 2](screenshots/Screenshot%20(480).png) | ![Screenshot 3](screenshots/Screenshot%20(481).png) |
| ![Screenshot 4](screenshots/Screenshot%20(482).png) | ![Screenshot 5](screenshots/Screenshot%20(483).png) | ![Screenshot 6](screenshots/Screenshot%20(484).png) |
| ![Screenshot 7](screenshots/Screenshot%20(485).png) | ![Screenshot 8](screenshots/Screenshot%20(486).png) | ![Screenshot 9](screenshots/Screenshot%20(487).png) |

---

## 🏆 Hackathon Submission Verification

- [x] **Working, demo-ready code**: Compiles and bundles cleanly with `npm run build`.
- [x] **PWA service worker + manifest**: Installs and operates offline.
- [x] **Offline storage**: IndexedDB persistent cache + "Demo Offline" toggle.
- [x] **Source & Freshness badge**: Color-coded (<3h green, 3-24h amber, >24h red) across all data views.
- [x] **i18n Localization**: English, Hindi, Marathi, Punjabi, Tamil, Telugu.
- [x] **Landing page + 4 Login sections**: Farmer, Buyer, Transporter, Admin with quick demo buttons.
- [x] **Farmer Section**: 15+ sub-features including Stepper registration, Net-profit calculator, Best-Market finder, Advisor, MSP, Alerts, Weather, Buyers, Transporters, Storage, Pooling, Schemes, Payments, Contribute, Voice assistant.
- [x] **SMS / USSD / IVR Simulator**: Nokia feature phone with ≤160-char responses, USSD `*123#`, and IVR voice.
- [x] **Buyer Section**: Post requirement, available crops, trends, weather panel, pools, deals.
- [x] **Transporter Section**: Self-registration with photo preview, vehicles CRUD, bookings, earnings, 3 data collection methods.
- [x] **Admin Section**: Analytics KPIs, approval queues, CSV upload, MSP table, SMS templates with 160c preview, broadcasts, FPO dashboard, data-quality monitor.
- [x] **Realistic Demo Data**: 25 crops, 10 mandis, 16 buyers, 13 transporters, MSP table, weather forecasts.
- [x] **3-minute Demo Script & 5-Slide Pitch**: Detailed in `docs/DEMO.md` and `docs/PITCH.md`.

---
*Built with ❤️ for Indian Farmers · KisanSetu 2026*
