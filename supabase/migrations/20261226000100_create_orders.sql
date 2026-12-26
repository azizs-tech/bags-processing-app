-- BagFlow order storage. Designed for Supabase Postgres.
-- Apply once to the owner's intended Supabase project when following SUPABASE_SETUP.md.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (length(trim(platform)) between 1 and 120),
  delivery_company text not null check (length(trim(delivery_company)) between 1 and 120),
  bag_model text not null check (length(trim(bag_model)) between 1 and 160),
  order_date date not null,
  quantity integer not null check (quantity > 0),
  returned_quantity integer not null default 0
    check (returned_quantity >= 0 and returned_quantity <= quantity),
  purchase_price_kopecks bigint not null check (purchase_price_kopecks >= 0),
  selling_price_kopecks bigint not null check (selling_price_kopecks >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'in_transit', 'completed', 'returned', 'cancelled')),
  notes text not null default '' check (length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint returned_status_requires_all_units
    check (status <> 'returned' or returned_quantity = quantity)
);

create index orders_owner_order_date_idx
  on public.orders (owner_id, order_date desc);
create index orders_owner_status_idx
  on public.orders (owner_id, status);

alter table public.orders enable row level security;

create policy "Owners can read their own orders"
  on public.orders for select to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners can create their own orders"
  on public.orders for insert to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can update their own orders"
  on public.orders for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners can delete their own orders"
  on public.orders for delete to authenticated
  using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.orders to authenticated;
