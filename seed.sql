-- ============================================================
-- KisanSetu Seed Data for Supabase
-- Paste and Run in Supabase SQL Editor
-- ============================================================

-- 1. Insert Mandis
insert into public.mandis (id, name, district, state, lat, lng, km_from_demo) values
  ('mandi-hubballi', 'Hubballi APMC (Amargol)', 'Dharwad', 'Karnataka', 15.3647, 75.1240, 12),
  ('mandi-dharwad', 'Dharwad Mandi', 'Dharwad', 'Karnataka', 15.4589, 75.0078, 18),
  ('mandi-gadag', 'Gadag APMC', 'Gadag', 'Karnataka', 15.4298, 75.6310, 58),
  ('mandi-belagavi', 'Belagavi APMC', 'Belagavi', 'Karnataka', 15.8497, 74.4977, 76),
  ('mandi-haveri', 'Haveri APMC', 'Haveri', 'Karnataka', 14.7952, 75.3995, 72)
on conflict (id) do nothing;

-- 2. Insert Live Mandi Prices with 7-day sparkline history
insert into public.mandi_prices (id, crop_id, mandi_id, price, prev_price, demand, source, history) values
  ('p-chana-hubballi', 'chana', 'mandi-hubballi', 5450, 5200, 'high', 'Agmarknet Hubballi', '[5100, 5200, 5150, 5300, 5380, 5400, 5450]'::jsonb),
  ('p-soybean-hubballi', 'soybean', 'mandi-hubballi', 4620, 4550, 'medium', 'Agmarknet Hubballi', '[4400, 4450, 4500, 4520, 4580, 4600, 4620]'::jsonb),
  ('p-cotton-hubballi', 'cotton', 'mandi-hubballi', 7350, 7100, 'high', 'Agmarknet Hubballi', '[6900, 7000, 7050, 7150, 7200, 7280, 7350]'::jsonb),
  ('p-onion-hubballi', 'onion', 'mandi-hubballi', 1850, 1950, 'low', 'Agmarknet Hubballi', '[2100, 2050, 2000, 1980, 1950, 1900, 1850]'::jsonb),
  ('p-tomato-hubballi', 'tomato', 'mandi-hubballi', 1400, 1550, 'low', 'Agmarknet Hubballi', '[1800, 1750, 1650, 1600, 1550, 1480, 1400]'::jsonb),
  ('p-chana-gadag', 'chana', 'mandi-gadag', 5520, 5300, 'high', 'Agmarknet Gadag', '[5200, 5250, 5300, 5380, 5420, 5480, 5520]'::jsonb),
  ('p-soybean-dharwad', 'soybean', 'mandi-dharwad', 4580, 4550, 'medium', 'Agmarknet Dharwad', '[4350, 4400, 4450, 4500, 4520, 4550, 4580]'::jsonb),
  ('p-cotton-belagavi', 'cotton', 'mandi-belagavi', 7420, 7250, 'high', 'Agmarknet Belagavi', '[7000, 7100, 7150, 7200, 7300, 7380, 7420]'::jsonb)
on conflict (id) do nothing;

-- 3. Insert Verified Buyers
insert into public.buyers (name, mobile, location, district, crop_id, qty, price, verified, source, status) values
  ('Suresh Agrotech Pvt Ltd', '+91 98450 11223', 'Hubballi Industrial Area', 'Dharwad', 'soybean', 50, 4700, true, 'KisanSetu Verified Trader', 'approved'),
  ('Kalyan Dal Mill', '+91 98860 33445', 'Gadag Road, Hubballi', 'Dharwad', 'chana', 40, 5550, true, 'KisanSetu Verified Trader', 'approved'),
  ('Karnatak Cotton Ginning Corp', '+91 94481 55667', 'Ranebennur, Haveri', 'Haveri', 'cotton', 80, 7450, true, 'State Ginning Federation', 'approved'),
  ('Malaprabha Fresh Exports', '+91 97410 77889', 'APMC Belagavi Yard 4', 'Belagavi', 'onion', 30, 1920, true, 'KisanSetu Verified Trader', 'approved');

-- 4. Insert Transporters
insert into public.transporters (name, mobile, vehicle_no, vehicle_type, capacity_q, charge_type, charge, per_q, service_area, route, cold_chain, pooling, verified, km, source, status) values
  ('Basavaraj Patil', '+91 98440 12345', 'KA-25-B-4412', 'Tata Ace (Chota Hathi)', 15, 'perKm', 24, 18, 'Dharwad, Hubballi, Gadag', 'Farm gate to APMC Hubballi', false, true, true, 8, 'Gram Panchayat verified', 'approved'),
  ('Ramesh Hugar', '+91 99010 67890', 'KA-25-C-8821', 'Bolero Maxi Truck', 25, 'perKm', 32, 22, 'Hubballi rural, Kundgol, Navalgund', 'Any farm within 40 km to APMC Hubballi/Dharwad', false, true, true, 12, 'Gram Panchayat verified', 'approved'),
  ('Siddeshwar Transport', '+91 94480 34567', 'KA-26-A-9901', 'Eicher 14ft Canter', 60, 'perKm', 48, 28, 'Gadag, Haveri, Belagavi, Hubballi', 'Inter-district APMC routes', false, true, true, 15, 'Hubballi Goods Transport Association', 'approved'),
  ('Shree Cold Logistics', '+91 98800 78901', 'KA-22-D-1102', 'Reefer Cold Van (2-8°C)', 40, 'perKm', 65, 45, 'Belagavi, Dharwad, Hubballi', 'Cold-chain for tomato, onion, perishables', true, true, true, 20, 'KisanSetu Cold Fleet Partner', 'approved');

-- 5. Insert Certified Warehouses & Cold Storages
insert into public.storages (id, name, type, district, capacity, rate, contact, source) values
  ('cs-hubballi', 'Hubballi Agro Cold Store', 'Cold storage', 'Dharwad', '1,200 Tonnes (380 Avail)', '₹55 / quintal / month', '+91 98451 22334', 'MIDH 35% Govt Subsidy Applicable'),
  ('wh-dharwad', 'Karnataka State Warehouse (WDRA)', 'Warehouse', 'Dharwad', '5,000 Tonnes (1,450 Avail)', '₹22 / quintal / month', '+91 94482 44556', 'e-NWR pledge loan at 7% available'),
  ('wh-gadag', 'Gadag District Cooperative Godown', 'Warehouse', 'Gadag', '3,000 Tonnes (820 Avail)', '₹20 / quintal / month', '+91 99012 66778', 'NABARD subsidised storage scheme')
on conflict (id) do nothing;

-- 6. Insert Group Produce Pools
insert into public.pools (crop_id, district, target, joined, price_hint, lead, members) values
  ('soybean', 'Dharwad', 50, 32, 4650, 'Mallikarjun G. (+91 98440 98765)', array['Mallikarjun G.', 'Basavaraj H.', 'Prakash K.']),
  ('chana', 'Dharwad', 40, 28, 5500, 'Ningappa Hadapad (+91 99011 45678)', array['Ningappa H.', 'Shivanand T.']),
  ('onion', 'Gadag', 60, 45, 1900, 'Veeresh Patil (+91 94483 12345)', array['Veeresh P.', 'Kallappa M.', 'Ravi B.', 'Suresh N.']);

