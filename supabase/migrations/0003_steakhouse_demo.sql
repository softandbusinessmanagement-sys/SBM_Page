-- SBM TECH · Demo aislada para THE STEAKHOUSE (Selva Central)
-- Vive en su propio esquema `demo_steakhouse` para no interferir con
-- ninguna tabla de plataforma en `public` (profiles, products, courses, etc.).

create schema if not exists demo_steakhouse;

create table if not exists demo_steakhouse.menu_overrides (
  item_key text primary key,
  item_name text not null,
  price numeric(10, 2) not null check (price > 0),
  sold_out boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists demo_steakhouse.orders (
  id uuid primary key default gen_random_uuid(),
  table_label text not null,
  source text not null default 'cliente' check (source in ('cliente', 'personal')),
  status text not null default 'Pendiente' check (status in ('Pendiente', 'En parrilla', 'Listo', 'Cobrado')),
  items jsonb not null default '[]'::jsonb,
  total numeric(10, 2) not null default 0 check (total >= 0),
  payment_method text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists steakhouse_orders_status_idx
  on demo_steakhouse.orders (status, created_at desc);

alter table demo_steakhouse.menu_overrides enable row level security;
alter table demo_steakhouse.orders enable row level security;

drop policy if exists "steakhouse_menu_public_read" on demo_steakhouse.menu_overrides;
create policy "steakhouse_menu_public_read"
  on demo_steakhouse.menu_overrides for select
  to anon, authenticated
  using (true);

drop policy if exists "steakhouse_orders_auth_read" on demo_steakhouse.orders;
create policy "steakhouse_orders_auth_read"
  on demo_steakhouse.orders for select
  to authenticated
  using (public.is_admin() or public.has_role('soporte'));

revoke all on schema demo_steakhouse from public, anon, authenticated;
grant usage on schema demo_steakhouse to service_role, authenticated;
grant select on demo_steakhouse.menu_overrides to anon, authenticated;
grant all on all tables in schema demo_steakhouse to service_role;
