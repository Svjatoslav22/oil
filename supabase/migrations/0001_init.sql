-- Llineom Oil — initial schema & RLS reference migration.
-- Note: This file documents the expected schema matching src/lib/supabase/database.types.ts
-- and Route Handlers. Apply via Supabase CLI or SQL Editor after reviewing against the live DB.

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  order_number text not null unique,
  customer_name text not null,
  phone text not null,
  city text not null,
  comment text not null default '',
  total_uah integer not null check (total_uah >= 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  telegram_message_id bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders (id) on delete cascade,
  product_id text not null,
  variant_id text not null,
  product_name text not null,
  variant_label text not null,
  unit_price_uah integer not null check (unit_price_uah >= 0),
  quantity integer not null check (quantity >= 1 and quantity <= 100),
  created_at timestamptz not null default now()
);

create index if not exists idx_order_items_order_id on public.order_items (order_id);

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  author text not null check (char_length(author) between 2 and 60),
  city text check (city is null or char_length(city) <= 60),
  rating integer not null check (rating between 1 and 5),
  product text check (product is null or char_length(product) <= 80),
  text text not null check (char_length(text) between 10 and 600),
  review_date date not null default current_date,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_reviews_published_date
  on public.reviews (review_date desc, id desc)
  where is_published = true;

-- Keep orders.updated_at in sync on updates.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_orders_updated_at on public.orders;
create trigger trg_orders_updated_at
  before update on public.orders
  for each row
  execute function public.set_updated_at();

-- Row Level Security: least privilege.
-- Server Route Handlers use SUPABASE_SECRET_KEY (bypasses RLS) for writes and webhook updates.
-- Public (anon / authenticated) clients may ONLY read published reviews.
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;

revoke all on table public.orders from anon, authenticated;
revoke all on table public.order_items from anon, authenticated;
revoke insert, update, delete on table public.reviews from anon, authenticated;
grant select on table public.reviews to anon, authenticated;

drop policy if exists "Public can read published reviews" on public.reviews;
create policy "Public can read published reviews"
  on public.reviews
  for select
  to anon, authenticated
  using (is_published = true);
