-- TECHZONE Egypt — Supabase PostgreSQL & Storage Schema
-- Paste and run this script inside your Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- 1. User Profiles (Customers & Admins)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  full_name text not null,
  phone text not null default '',
  governorate text not null default 'Cairo',
  city text not null default '',
  address text not null default '',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Product Inventory Catalog (Bilingual EN / AR, EGP Pricing)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique,
  name_en text not null,
  name_ar text not null,
  description_en text not null default '',
  description_ar text not null default '',
  category text not null,
  brand text not null,
  price_egp numeric(12, 2) not null check (price_egp >= 0),
  previous_price_egp numeric(12, 2),
  stock integer not null default 0 check (stock >= 0),
  rating numeric(3, 2) not null default 4.7,
  review_count integer not null default 0,
  image_url text not null default '',
  gallery_urls jsonb not null default '[]'::jsonb,
  artwork_key text not null default 'smartphone',
  variants jsonb not null default '[]'::jsonb,
  specifications jsonb not null default '{}'::jsonb,
  warranty_en text not null default '12-Month Local Egypt Warranty',
  warranty_ar text not null default 'ضمان محلي لمدة 12 شهراً في مصر',
  featured boolean not null default false,
  is_deal boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Orders & Real-Time Delivery Tracking Milestones
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (
    status in ('pending', 'confirmed', 'packed', 'in_transit', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  payment_method text not null default 'cod' check (
    payment_method in ('cod', 'card', 'instapay', 'vodafone_cash')
  ),
  subtotal_egp numeric(12, 2) not null,
  shipping_egp numeric(12, 2) not null default 0,
  total_egp numeric(12, 2) not null,
  shipping_name text not null,
  shipping_phone text not null,
  shipping_governorate text not null,
  shipping_city text not null,
  shipping_address text not null,
  estimated_delivery text not null default '',
  tracking_history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Order Line Items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name_en text not null,
  product_name_ar text not null,
  image_url text not null default '',
  artwork_key text not null default 'smartphone',
  quantity integer not null check (quantity > 0),
  unit_price_egp numeric(12, 2) not null,
  selected_variants jsonb not null default '{}'::jsonb
);

-- 5. Customer Wishlist
create table if not exists public.wishlist_items (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- 6. Direct Customer Support Tickets
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  order_number text,
  subject text not null,
  status text not null default 'open' check (status in ('open', 'replied', 'resolved')),
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast storefront filtering and dashboard queries
create index if not exists idx_products_category on public.products (category);
create index if not exists idx_products_brand on public.products (brand);
create index if not exists idx_orders_user_id on public.orders (user_id);
create index if not exists idx_orders_status on public.orders (status);
create index if not exists idx_support_user_id on public.support_tickets (user_id);

-- 7. Supabase Storage Bucket for Product Photography
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Public read policy for product-images bucket
drop policy if exists "Public product images read access" on storage.objects;
create policy "Public product images read access"
on storage.objects for select
using (bucket_id = 'product-images');

-- Enable Realtime on orders & products
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
end $$;
