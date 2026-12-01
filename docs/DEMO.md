# 3-minute demo script — KisanSetu

Goal: farmer registers → checks prices → finds best market → books transporter → receives Hindi SMS → goes offline and still sees cached data with freshness labels.

1. **Landing (20s)**  
   Language switcher → Hindi. Point at the stats strip and “source + freshness” on the hero card. Mention SMS for feature phones.

2. **Register (30s)**  
   Farmer card → *not* quick login. Enter name (mic if Chrome), mobile, Haryana / Karnal / Taraori, wheat+tomato. Channel: “SMS or missed call”. Show confirmation SMS on the green feature-phone card.

   *Shortcut if time is tight:* Quick demo login (Balwinder Singh).

3. **Prices (20s)**  
   Open Mandi prices. Wheat Karnal ₹2,450/q with **Source: Agmarknet · Updated ~2 hrs ago** (green). 7-day sparkline + Rising/Falling badge.

4. **Best market (25s)**  
   Crop wheat, **50 quintals**, harvest today. Ranked by **net profit after transport**, not headline price. Ludhiana may beat a nearer mandi. **Best choice** badge. Tie to transporter ₹/q.

5. **Net profit (15s)**  
   Show the hardcoded worked example: 50q × ₹2,500 = ₹1,25,000 − ₹4,000 − ₹1,000 = **₹1,20,000**. Change transport live; waterfall/bar updates.

6. **Book transporter (20s)**  
   Vehicle cards with photo, capacity, verified badge. Filter by quintals. **Request booking**. Mention three data sources (self / admin / farmer contribution).

7. **Hindi SMS (25s)**  
   SMS / USSD / IVR. Command `PRICE WHEAT`. Reply under 160 characters, Hindi if language is हिन्दी, with source tag and last-updated. Character counter. USSD `*123#` press 1. IVR press 1 (speech if allowed).

8. **Offline (25s)**  
   Toggle **Demo Offline** in the top bar. Banner: “Offline mode – showing cached data from …”. Navigate prices / buyers — data remains, **Cached** tag on badges. Stale rows stay red.

Close: “Judges can sell without English, without 4G, without trusting a number that has no source.”
