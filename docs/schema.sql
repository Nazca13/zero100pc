-- =====================================================================
-- White-Label Self-Order POS — skema Postgres / Supabase (multi-tenant)
-- Jalankan di Supabase SQL editor. Semua tabel dibatasi per tenant lewat RLS.
-- Nama kolom JSON (brand, settings, variants) mengikuti bentuk objek di frontend.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Enum ----------
create type user_role     as enum ('owner', 'kasir');
create type order_status  as enum ('PENDING_VERIFICATION', 'PREPARING', 'DELIVERING', 'COMPLETED', 'CANCELLED');
create type pay_method    as enum ('QRIS', 'CASH');
create type order_source  as enum ('CUSTOMER', 'KASIR');
create type table_zone    as enum ('reguler', 'vip', 'couple', 'team');

-- ---------- Tenant (satu pembeli white-label / outlet) ----------
create table tenants (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique,                 -- dipakai di URL QR: /order/{slug}/{table}
  brand         jsonb not null default '{}'::jsonb,   -- name, tagline, address, logoUrl, primary, mode, palette, radius, font, baseUrl, labels
  settings      jsonb not null default '{}'::jsonb,   -- lihat Settings di openapi.yaml
  qris_static   text,                                 -- string QRIS statis merchant
  order_seq     integer not null default 0,           -- counter nomor pesanan
  created_at    timestamptz not null default now()
);

-- ---------- Staff ----------
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  tenant_id   uuid not null references tenants(id) on delete cascade,
  name        text not null,
  role        user_role not null default 'kasir',
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index on profiles (tenant_id);

-- ---------- Meja / ruangan ----------
create table tables (
  tenant_id   uuid not null references tenants(id) on delete cascade,
  code        text not null,                          -- REG-01, VIP-04, CPL-01, TEAM-A
  zone        table_zone not null,
  created_at  timestamptz not null default now(),
  primary key (tenant_id, code)
);

-- ---------- Menu ----------
create table categories (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  name        text not null,
  sort        integer not null default 0,
  unique (tenant_id, name)
);

create table menu_items (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  category_id uuid not null references categories(id) on delete restrict,  -- kategori tidak bisa dihapus selama dipakai
  name        text not null,
  description text not null default '',
  price       integer not null check (price > 0),
  image_url   text,
  available   boolean not null default true,
  variants    jsonb not null default '[]'::jsonb,     -- [{id,label,required,options:[{id,label,price}]}]
  sort        integer not null default 0,
  updated_at  timestamptz not null default now()
);
create index on menu_items (tenant_id, category_id);

-- ---------- Sesi bayar QRIS (sebelum "Saya Sudah Bayar") ----------
create table checkout_sessions (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references tenants(id) on delete cascade,
  table_code   text not null,
  items        jsonb not null,                        -- snapshot item + harga hasil hitung server
  subtotal     integer not null,
  service_fee  integer not null default 0,
  tax          integer not null default 0,
  unique_code  integer not null default 0,
  total        integer not null,
  qris_payload text not null,
  expires_at   timestamptz not null,
  consumed_at  timestamptz,
  created_at   timestamptz not null default now()
);

-- ---------- Pesanan ----------
create table orders (
  id            text primary key,                     -- {prefix}-{seq}, contoh Z100-0154 (unik global: sertakan prefix tenant)
  tenant_id     uuid not null references tenants(id) on delete cascade,
  table_code    text not null,
  zone          table_zone not null,
  subtotal      integer not null,
  service_fee   integer not null default 0,
  tax           integer not null default 0,
  unique_code   integer not null default 0,
  total         integer not null,
  method        pay_method not null,
  source        order_source not null,
  proof_path    text,                                 -- path di bucket privat "proofs"
  status        order_status not null,
  void_reason   text not null default '',
  handled_by    uuid references profiles(id),
  handled_name  text not null default '',
  public_token  text not null default encode(gen_random_bytes(16), 'hex'),  -- akses tracker pelanggan
  checkout_id   uuid references checkout_sessions(id),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint void_needs_reason check (status <> 'CANCELLED' or length(void_reason) > 0)
);
create index on orders (tenant_id, status);
create index on orders (tenant_id, created_at desc);
-- Kode unik tidak boleh bentrok di antara QRIS yang masih menunggu verifikasi
create unique index orders_pending_unique_code on orders (tenant_id, total)
  where status = 'PENDING_VERIFICATION' and method = 'QRIS';

create table order_items (
  id             bigserial primary key,
  order_id       text not null references orders(id) on delete cascade,
  menu_item_id   uuid references menu_items(id) on delete set null,
  name           text not null,                       -- snapshot, laporan tetap benar walau menu dihapus
  qty            integer not null check (qty > 0),
  unit_price     integer not null,
  variants       jsonb not null default '{}'::jsonb,
  variant_label  text not null default '',
  note           text not null default ''
);
create index on order_items (order_id);

-- Audit (append-only): setiap perubahan status/void
create table order_events (
  id          bigserial primary key,
  order_id    text not null references orders(id) on delete cascade,
  tenant_id   uuid not null references tenants(id) on delete cascade,
  from_status order_status,
  to_status   order_status not null,
  reason      text,
  actor_id    uuid references profiles(id),
  actor_name  text,
  created_at  timestamptz not null default now()
);
create index on order_events (tenant_id, created_at desc);

-- Log cetak struk (append-only). Cetak ke-2 dst = salinan, muncul di audit cetak ulang Owner.
create table order_prints (
  id          bigserial primary key,
  order_id    text not null references orders(id) on delete cascade,
  tenant_id   uuid not null references tenants(id) on delete cascade,
  actor_id    uuid references profiles(id),
  actor_name  text not null,
  created_at  timestamptz not null default now()
);
create index on order_prints (order_id);

-- Rekap tutup kasir. Angka penjualan dihitung server dari orders, bukan dipercaya dari klien.
create table shifts (
  id             text primary key,
  tenant_id      uuid not null references tenants(id) on delete cascade,
  kasir_id       uuid references profiles(id),
  kasir_name     text not null,
  opened_at      timestamptz not null,
  closed_at      timestamptz not null default now(),
  order_count    integer not null,
  cash_count     integer not null,
  cash_total     integer not null,
  qris_count     integer not null,
  qris_total     integer not null,
  void_count     integer not null,
  void_total     integer not null,
  print_count    integer not null,
  reprint_count  integer not null,
  opening_cash   integer not null,
  expected_cash  integer not null,
  counted_cash   integer not null,
  diff           integer generated always as (counted_cash - expected_cash) stored,
  note           text not null default ''
);
create index on shifts (tenant_id, closed_at desc);

-- ---------- Helper untuk RLS ----------
create or replace function current_tenant_id() returns uuid
language sql stable security definer set search_path = public as $$
  select tenant_id from profiles where id = auth.uid() and active
$$;

create or replace function current_role_is(r user_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active and role = r)
$$;

-- Transisi status yang sah + catat audit
create or replace function guard_order_status() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if not (
      (old.status = 'PENDING_VERIFICATION' and new.status in ('PREPARING','CANCELLED')) or
      (old.status = 'PREPARING'            and new.status in ('DELIVERING','CANCELLED')) or
      (old.status = 'DELIVERING'           and new.status = 'COMPLETED')
    ) then
      raise exception 'Transisi status % -> % tidak diizinkan', old.status, new.status;
    end if;
    insert into order_events (order_id, tenant_id, from_status, to_status, reason, actor_id, actor_name)
    values (new.id, new.tenant_id, old.status, new.status, nullif(new.void_reason, ''), auth.uid(), new.handled_name);
    new.updated_at := now();
  end if;
  return new;
end $$;

create trigger orders_status_guard before update on orders
for each row execute function guard_order_status();

-- ---------- Row Level Security ----------
alter table tenants            enable row level security;
alter table profiles           enable row level security;
alter table tables             enable row level security;
alter table categories         enable row level security;
alter table menu_items         enable row level security;
alter table checkout_sessions  enable row level security;
alter table orders             enable row level security;
alter table order_items        enable row level security;
alter table order_events       enable row level security;
alter table order_prints       enable row level security;
alter table shifts             enable row level security;

-- Staff membaca data tenant sendiri
create policy staff_read_tenant   on tenants     for select using (id = current_tenant_id());
create policy owner_update_tenant on tenants     for update using (id = current_tenant_id() and current_role_is('owner'));

create policy staff_read_profiles on profiles    for select using (tenant_id = current_tenant_id());
create policy owner_write_profiles on profiles   for all    using (tenant_id = current_tenant_id() and current_role_is('owner'));

create policy staff_read_tables   on tables      for select using (tenant_id = current_tenant_id());
create policy owner_write_tables  on tables      for all    using (tenant_id = current_tenant_id() and current_role_is('owner'));

create policy staff_read_categories  on categories for select using (tenant_id = current_tenant_id());
create policy owner_write_categories on categories for all    using (tenant_id = current_tenant_id() and current_role_is('owner'));

create policy staff_read_menu    on menu_items for select using (tenant_id = current_tenant_id());
create policy owner_write_menu   on menu_items for all    using (tenant_id = current_tenant_id() and current_role_is('owner'));
-- Kasir hanya boleh mengubah ketersediaan (batasi kolom di API / via RPC set_menu_availability)
create policy kasir_toggle_stock on menu_items for update using (tenant_id = current_tenant_id());

create policy staff_read_orders   on orders      for select using (tenant_id = current_tenant_id());
create policy staff_update_orders on orders      for update using (tenant_id = current_tenant_id());
create policy staff_insert_orders on orders      for insert with check (tenant_id = current_tenant_id());

create policy staff_read_items    on order_items for select using (exists (select 1 from orders o where o.id = order_id and o.tenant_id = current_tenant_id()));
create policy staff_insert_items  on order_items for insert with check (exists (select 1 from orders o where o.id = order_id and o.tenant_id = current_tenant_id()));

create policy staff_read_events   on order_events for select using (tenant_id = current_tenant_id());
-- order_events tidak punya policy update/delete: append-only untuk semua user

create policy staff_read_prints   on order_prints for select using (tenant_id = current_tenant_id());
create policy staff_insert_prints on order_prints for insert with check (tenant_id = current_tenant_id());
create policy staff_read_shifts   on shifts       for select using (tenant_id = current_tenant_id());
create policy staff_insert_shifts on shifts       for insert with check (tenant_id = current_tenant_id());
-- order_prints & shifts juga append-only

-- Pelanggan (anon) TIDAK mengakses tabel langsung. Endpoint /public/* berjalan dengan service role,
-- memvalidasi slug + meja, menghitung harga, dan mengembalikan hanya kolom aman.

-- ---------- Realtime ----------
alter publication supabase_realtime add table orders;
alter publication supabase_realtime add table menu_items;
alter publication supabase_realtime add table tenants;

-- ---------- Storage (buat di dashboard) ----------
-- bucket "brand"  : public read  (logo)
-- bucket "menu"   : public read  (foto menu)
-- bucket "proofs" : private      (bukti transfer, akses via signed URL oleh staff)
