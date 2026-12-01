# Pitch outline — KisanSetu (5 slides)

## 1. Problem
Farmers sell to the nearest middleman because they cannot compare nearby mandis, do not know transport cost, and cannot wait. Produce spoils. Apps assume English, literacy and always-on internet. Prices appear with no **source** and no **freshness**, so they are not trusted.

## 2. Approach
Meet the farmer on the phone they already have. Smartphone PWA for those who have one; **SMS / USSD / IVR** (≤160 characters, local language) for those who do not. Rank markets by **net profit after transport**, not sticker price. Stamp every number with who said it and how old it is. **Offline-first**: last fetch lives on the device.

## 3. Implementation of challenges
| Challenge | What we built |
| --- | --- |
| No continuous internet | Service worker + IndexedDB + offline banner + demo toggle |
| Source & freshness (mandatory) | Reusable `SourceBadge` (green / amber / red + Cached) on prices, buyers, trucks, weather, MSP, schemes |
| Feature phones | Keyword SMS, `*123#` USSD, IVR keypad; all replies clipped to 160 chars |
| Hidden transport cost | Marketplace + per-quintal cost inside Best-Market Finder; three collection pipes (self, admin, farmer) |
| Low literacy | Icon-heavy UI, voice in/out, five languages including Hindi, Marathi, Punjabi, Tamil |

## 4. Features
Four role portals (Farmer, Buyer, Transporter, Admin) with RBAC. Best-market ranking, MSP underpaid warning, sell-time advisor, pooling, cold-chain finder, schemes, contracts, admin CSV/MSP, broadcasts, data-quality monitor. Demo logins for a 3-minute live path.

## 5. Future scope
- Live **Agmarknet / data.gov.in** mandi prices and **IMD** district weather (swap `mockApi.js` signatures).
- **AI price forecasting** from 7-day + seasonal arrivals.
- **Blockchain / e-sign contracts** between farmer, buyer and transporter.
- **IVR dialect voice assistant** (Punjabi, Marathi, Tamil ASR) for missed-call registration.
