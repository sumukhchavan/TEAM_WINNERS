-- ============================================================
-- KisanSetu Hackathon Module Tables
-- Live Bidding, Wallet, Rewards, Equipment
-- Run in Supabase SQL Editor (after seed.sql)
-- ============================================================

-- 1. Product Listings (farmers list produce for bidding)
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  farmer_id text not null,
  farmer_name text not null,
  crop_id text not null,
  quantity numeric(10,2) not null,
  unit text default 'q',
  min_price numeric(10,2) not null,
  quality text check (quality in ('A+', 'A', 'B+', 'B', 'C')),
  harvest_date date,
  images text[] default '{}',
  status text default 'open' check (status in ('open', 'sold', 'expired', 'cancelled')),
  district text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Bids (buyers place competitive bids on listings)
create table if not exists public.bids (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete cascade,
  buyer_id text not null,
  buyer_name text not null,
  amount numeric(10,2) not null,
  status text default 'active' check (status in ('active', 'accepted', 'rejected', 'outbid')),
  created_at timestamptz default now()
);

-- 3. Buyer Wallets (prepaid digital wallet)
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  buyer_id text unique not null,
  balance numeric(12,2) default 0 check (balance >= 0),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 4. Wallet Transactions (credit/debit history)
create table if not exists public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid references public.wallets(id),
  buyer_id text not null,
  type text not null check (type in ('credit', 'debit', 'refund')),
  amount numeric(12,2) not null,
  method text,
  note text,
  status text default 'success' check (status in ('success', 'pending', 'failed')),
  created_at timestamptz default now()
);

-- 5. Farmer Points (reward system)
create table if not exists public.farmer_points (
  id uuid primary key default gen_random_uuid(),
  farmer_id text unique not null,
  total_points integer default 0,
  redeemed_points integer default 0,
  tier text default 'bronze' check (tier in ('bronze', 'silver', 'gold', 'platinum')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 6. Points History (earn/redeem log)
create table if not exists public.points_history (
  id uuid primary key default gen_random_uuid(),
  farmer_id text not null,
  action text not null,
  points integer not null,
  type text not null check (type in ('earned', 'redeemed')),
  created_at timestamptz default now()
);

-- 7. Equipment Catalog (agricultural tools marketplace)
create table if not exists public.equipment (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null,
  brand text,
  price numeric(12,2) not null,
  discount_price numeric(12,2),
  rating numeric(2,1) default 0,
  reviews integer default 0,
  description text,
  specs jsonb default '[]',
  image_url text,
  sponsor_discount text,
  in_stock boolean default true,
  created_at timestamptz default now()
);

-- 8. Orders (equipment purchases)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  farmer_id text not null,
  equipment_id uuid references public.equipment(id),
  quantity integer default 1,
  total_amount numeric(12,2) not null,
  points_used integer default 0,
  status text default 'placed' check (status in ('placed', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz default now()
);

-- ============================================================
-- Enable RLS on all new tables
-- ============================================================
alter table public.listings enable row level security;
alter table public.bids enable row level security;
alter table public.wallets enable row level security;
alter table public.wallet_transactions enable row level security;
alter table public.farmer_points enable row level security;
alter table public.points_history enable row level security;
alter table public.equipment enable row level security;
alter table public.orders enable row level security;

-- Allow public read access (demo/hackathon mode)
create policy "Public read listings" on public.listings for select using (true);
create policy "Public read bids" on public.bids for select using (true);
create policy "Public read wallets" on public.wallets for select using (true);
create policy "Public read wallet_transactions" on public.wallet_transactions for select using (true);
create policy "Public read farmer_points" on public.farmer_points for select using (true);
create policy "Public read points_history" on public.points_history for select using (true);
create policy "Public read equipment" on public.equipment for select using (true);
create policy "Public read orders" on public.orders for select using (true);

-- Allow public insert/update (demo/hackathon mode)
create policy "Public insert listings" on public.listings for insert with check (true);
create policy "Public update listings" on public.listings for update using (true);
create policy "Public insert bids" on public.bids for insert with check (true);
create policy "Public insert wallets" on public.wallets for insert with check (true);
create policy "Public update wallets" on public.wallets for update using (true);
create policy "Public insert wallet_transactions" on public.wallet_transactions for insert with check (true);
create policy "Public insert farmer_points" on public.farmer_points for insert with check (true);
create policy "Public update farmer_points" on public.farmer_points for update using (true);
create policy "Public insert points_history" on public.points_history for insert with check (true);
create policy "Public insert equipment" on public.equipment for insert with check (true);
create policy "Public insert orders" on public.orders for insert with check (true);
create policy "Public update orders" on public.orders for update using (true);

-- ============================================================
-- Seed sample data for demo
-- ============================================================

-- Sample listings
insert into public.listings (farmer_id, farmer_name, crop_id, quantity, min_price, quality, harvest_date, district) values
  ('f-001', 'Basavaraj Kulkarni', 'soybean', 25, 4600, 'A', '2026-11-25', 'Dharwad'),
  ('f-002', 'Ningappa Hadapad', 'chana', 40, 5400, 'A+', '2026-11-20', 'Dharwad'),
  ('f-003', 'Veeresh Patil', 'cotton', 60, 7200, 'B+', '2026-11-18', 'Gadag');

-- Sample equipment
insert into public.equipment (name, category, brand, price, discount_price, rating, reviews, description, sponsor_discount) values
  ('Mini Power Tiller (7 HP)', 'Machinery', 'Mahindra', 95000, 82000, 4.6, 128, 'Fuel-efficient rotary tiller for small farms', '15% off (Sponsored by Mahindra Agri)'),
  ('Solar Water Pump (3 HP)', 'Irrigation', 'Tata Power', 125000, 85000, 4.8, 256, 'Government-subsidized solar pump', '32% off + PM-KUSUM 60% subsidy'),
  ('Knapsack Sprayer (16L)', 'Tools', 'Aspee', 2800, 2200, 4.3, 342, 'Manual pressure sprayer', '21% off (KisanSetu Exclusive)'),
  ('Digital Soil Testing Kit', 'Tools', 'mySoilTest', 3500, 2800, 4.4, 95, 'Instant pH, NPK readings', '20% off (AgriTech Startup)'),
  ('Farm Drone (10L Payload)', 'Machinery', 'IoTechWorld', 450000, 350000, 4.7, 34, 'Agricultural spray drone with GPS autopilot', '22% off + Govt subsidy up to 5L');

