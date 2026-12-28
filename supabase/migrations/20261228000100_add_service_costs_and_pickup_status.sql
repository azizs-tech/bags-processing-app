-- Add the pickup-point stage to the order lifecycle.
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders
  add constraint orders_status_check
  check (status in ('pending', 'in_transit', 'at_pickup_point', 'completed', 'returned', 'cancelled'));

-- Service costs are private to the authenticated workspace owner.
create table public.service_costs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  platform text not null check (length(trim(platform)) between 1 and 120),
  service_name text not null check (length(trim(service_name)) between 1 and 160),
  cost_kopecks bigint not null check (cost_kopecks >= 0),
  description text not null check (length(trim(description)) between 1 and 2000),
  service_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index service_costs_owner_date_idx on public.service_costs (owner_id, service_date desc);
alter table public.service_costs enable row level security;

create policy "Owners can read their own service costs"
  on public.service_costs for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "Owners can create their own service costs"
  on public.service_costs for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Owners can update their own service costs"
  on public.service_costs for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "Owners can delete their own service costs"
  on public.service_costs for delete to authenticated
  using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.service_costs to authenticated;
