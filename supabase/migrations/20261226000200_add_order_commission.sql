-- Add optional per-unit marketplace commission to existing orders.
-- Existing orders default to zero commission.
alter table public.orders
  add column if not exists commission_kopecks bigint not null default 0
  check (commission_kopecks >= 0);
