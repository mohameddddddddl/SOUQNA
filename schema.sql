-- SOUQNA starter database schema (Supabase / PostgreSQL)
-- Run this in Supabase SQL Editor. Review and test policies before public launch.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer','seller','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  description text,
  city text,
  phone text,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null unique
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  category_id bigint references public.categories(id),
  name text not null,
  description text,
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id),
  store_id uuid not null references public.stores(id),
  status text not null default 'pending'
    check (status in ('pending','accepted','preparing','shipped','completed','cancelled')),
  total numeric(12,2) not null check (total >= 0),
  customer_phone text,
  delivery_address text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0)
);

create index if not exists products_store_id_idx on public.products(store_id);
create index if not exists products_category_id_idx on public.products(category_id);
create index if not exists orders_customer_id_idx on public.orders(customer_id);
create index if not exists orders_store_id_idx on public.orders(store_id);

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Profiles: users can read/update only their own profile.
drop policy if exists "profile read own" on public.profiles;
create policy "profile read own" on public.profiles
for select to authenticated using (auth.uid() = id);
drop policy if exists "profile update own" on public.profiles;
create policy "profile update own" on public.profiles
for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Public can view approved stores and active products.
drop policy if exists "public read approved stores" on public.stores;
create policy "public read approved stores" on public.stores
for select to anon, authenticated using (is_approved = true or owner_id = auth.uid());
drop policy if exists "seller create own store" on public.stores;
create policy "seller create own store" on public.stores
for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "seller update own store" on public.stores;
create policy "seller update own store" on public.stores
for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "read categories" on public.categories;
create policy "read categories" on public.categories
for select to anon, authenticated using (true);

drop policy if exists "read active products" on public.products;
create policy "read active products" on public.products
for select to anon, authenticated using (
  is_active = true and exists (
    select 1 from public.stores s where s.id = store_id and s.is_approved = true
  )
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);
drop policy if exists "seller add products" on public.products;
create policy "seller add products" on public.products
for insert to authenticated with check (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);
drop policy if exists "seller edit products" on public.products;
create policy "seller edit products" on public.products
for update to authenticated using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
) with check (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);
drop policy if exists "seller delete products" on public.products;
create policy "seller delete products" on public.products
for delete to authenticated using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);

-- Orders are visible to the customer and the store owner.
drop policy if exists "order parties read" on public.orders;
create policy "order parties read" on public.orders
for select to authenticated using (
  customer_id = auth.uid() or exists (
    select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()
  )
);
drop policy if exists "customer create order" on public.orders;
create policy "customer create order" on public.orders
for insert to authenticated with check (customer_id = auth.uid());
drop policy if exists "seller update order status" on public.orders;
create policy "seller update order status" on public.orders
for update to authenticated using (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
) with check (
  exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())
);

drop policy if exists "order parties read items" on public.order_items;
create policy "order parties read items" on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (
    o.customer_id = auth.uid() or exists (
      select 1 from public.stores s where s.id = o.store_id and s.owner_id = auth.uid()
    )
  ))
);
drop policy if exists "customer add own order items" on public.order_items;
create policy "customer add own order items" on public.order_items
for insert to authenticated with check (
  exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid())
);

insert into public.categories(name) values
 ('إلكترونيات'),('ملابس'),('المنزل'),('جمال'),('رياضة')
on conflict (name) do nothing;

-- IMPORTANT:
-- Do not put the Supabase service_role key in website code.
-- Before real orders/payment go live, create a trusted server-side checkout
-- function that verifies product prices, stock, store ownership and totals.
-- This starter schema is not a complete production marketplace backend.
