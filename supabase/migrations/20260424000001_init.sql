-- MSP Inventory & Quoting — initial schema
-- TODO: Enable RLS and add policies when auth is added (v1 is a public concept demo)

-- =====================================================================
-- Extensions
-- =====================================================================
create extension if not exists "pgcrypto"; -- for gen_random_uuid()

-- =====================================================================
-- Enums
-- =====================================================================
create type inventory_status as enum (
  'ordered', 'available', 'reserved', 'quoted', 'sold', 'deployed', 'returned'
);
create type quote_status as enum (
  'draft', 'sent', 'accepted', 'rejected', 'expired'
);
create type form_factor as enum ('laptop', 'desktop', 'workstation');
create type storage_type as enum ('ssd', 'nvme', 'hdd');

-- =====================================================================
-- updated_at trigger helper
-- =====================================================================
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =====================================================================
-- settings (singleton, id=1)
-- =====================================================================
create table settings (
  id integer primary key default 1 check (id = 1),
  company_name text not null default '',
  company_address text not null default '',
  company_phone text not null default '',
  company_email text not null default '',
  logo_storage_path text,
  default_markup_percent numeric(6,2) not null default 20.00,
  default_tax_rate_percent numeric(6,2) not null default 0.00,
  default_quote_terms text not null default '',
  default_quote_expiration_days integer not null default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger settings_updated_at before update on settings
  for each row execute function set_updated_at();

-- Seed the singleton row so server actions can always upsert on id=1
insert into settings (id) values (1) on conflict (id) do nothing;

-- =====================================================================
-- spec_templates
-- =====================================================================
create table spec_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cpu text,
  ram_gb integer,
  storage_gb integer,
  storage_type storage_type,
  screen_size numeric(4,1),
  gpu text,
  form_factor form_factor,
  make text,
  model text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger spec_templates_updated_at before update on spec_templates
  for each row execute function set_updated_at();

-- =====================================================================
-- purchases
-- =====================================================================
create table purchases (
  id uuid primary key default gen_random_uuid(),
  source_name text not null,
  source_url text,
  purchased_at date not null default current_date,
  quantity integer not null check (quantity > 0),
  unit_cost_cents bigint not null check (unit_cost_cents >= 0),
  shipping_cost_cents bigint not null default 0 check (shipping_cost_cents >= 0),
  tax_cents bigint not null default 0 check (tax_cents >= 0),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger purchases_updated_at before update on purchases
  for each row execute function set_updated_at();
create index purchases_source_name_idx on purchases (source_name);

-- =====================================================================
-- clients
-- =====================================================================
create table clients (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  contact_name text,
  contact_email text,
  contact_phone text,
  billing_address jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger clients_updated_at before update on clients
  for each row execute function set_updated_at();
create index clients_company_name_idx on clients (company_name);

-- =====================================================================
-- inventory_items
-- =====================================================================
create table inventory_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases(id) on delete restrict,
  spec_template_id uuid references spec_templates(id) on delete set null,
  make text,
  model text,
  cpu text,
  ram_gb integer,
  storage_gb integer,
  storage_type storage_type,
  screen_size numeric(4,1),
  gpu text,
  form_factor form_factor,
  serial_number text,
  status inventory_status not null default 'ordered',
  unit_cost_cents bigint not null check (unit_cost_cents >= 0),
  received_at timestamptz,
  client_id uuid references clients(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger inventory_items_updated_at before update on inventory_items
  for each row execute function set_updated_at();
create index inventory_items_status_idx on inventory_items (status);
create index inventory_items_purchase_idx on inventory_items (purchase_id);
create index inventory_items_client_idx on inventory_items (client_id);
create index inventory_items_serial_idx on inventory_items (serial_number);
create index inventory_items_make_model_idx on inventory_items (make, model);

-- =====================================================================
-- quotes
-- =====================================================================
create sequence quote_number_seq start 1;

create table quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text unique,
  client_id uuid not null references clients(id) on delete restrict,
  status quote_status not null default 'draft',
  default_markup_percent numeric(6,2) not null default 20.00,
  tax_rate_percent numeric(6,2) not null default 0.00,
  expires_at date,
  terms_text text not null default '',
  pdf_storage_path text,
  sent_at timestamptz,
  accepted_at timestamptz,
  rejected_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger quotes_updated_at before update on quotes
  for each row execute function set_updated_at();
create index quotes_client_idx on quotes (client_id);
create index quotes_status_idx on quotes (status);

-- Auto-generate quote_number on insert: Q-YYYY-NNNN (monotonic)
create or replace function set_quote_number()
returns trigger
language plpgsql
as $$
begin
  if new.quote_number is null then
    new.quote_number := 'Q-' || to_char(now(), 'YYYY') || '-' ||
                        lpad(nextval('quote_number_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;
create trigger quotes_set_number before insert on quotes
  for each row execute function set_quote_number();

-- =====================================================================
-- quote_line_items
-- =====================================================================
create table quote_line_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes(id) on delete cascade,
  inventory_item_id uuid not null references inventory_items(id) on delete restrict,
  markup_percent numeric(6,2),
  markup_flat_cents bigint,
  display_description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Enforce mutually-exclusive markup override: at most one may be set
  constraint markup_exclusive check (markup_percent is null or markup_flat_cents is null),
  -- Prevent duplicate line items for the same inventory item within a quote
  constraint quote_line_unique unique (quote_id, inventory_item_id)
);
create trigger quote_line_items_updated_at before update on quote_line_items
  for each row execute function set_updated_at();
create index quote_line_items_quote_idx on quote_line_items (quote_id);
create index quote_line_items_inventory_idx on quote_line_items (inventory_item_id);

-- =====================================================================
-- audit_log
-- =====================================================================
create table audit_log (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,          -- 'inventory_item' | 'quote'
  entity_id uuid not null,
  from_status text,
  to_status text,
  action text not null,               -- free-form: 'receive', 'quote_sent', etc
  occurred_at timestamptz not null default now()
);
create index audit_log_entity_idx on audit_log (entity_type, entity_id, occurred_at desc);

-- =====================================================================
-- Storage buckets (public read for v1 — TODO: private + signed URLs in prod)
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('logos', 'logos', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('quote-pdfs', 'quote-pdfs', true)
on conflict (id) do nothing;

-- =====================================================================
-- Storage policies for anon access in v1
-- Buckets are public for read; anon can also upload/update because we have
-- no auth. TODO: tighten when auth lands.
-- =====================================================================
do $$
begin
  -- logos
  if not exists (select 1 from pg_policies where policyname = 'logos_anon_read') then
    create policy "logos_anon_read" on storage.objects for select
      using (bucket_id = 'logos');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'logos_anon_write') then
    create policy "logos_anon_write" on storage.objects for insert
      with check (bucket_id = 'logos');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'logos_anon_update') then
    create policy "logos_anon_update" on storage.objects for update
      using (bucket_id = 'logos');
  end if;
  -- quote-pdfs
  if not exists (select 1 from pg_policies where policyname = 'pdfs_anon_read') then
    create policy "pdfs_anon_read" on storage.objects for select
      using (bucket_id = 'quote-pdfs');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'pdfs_anon_write') then
    create policy "pdfs_anon_write" on storage.objects for insert
      with check (bucket_id = 'quote-pdfs');
  end if;
  if not exists (select 1 from pg_policies where policyname = 'pdfs_anon_update') then
    create policy "pdfs_anon_update" on storage.objects for update
      using (bucket_id = 'quote-pdfs');
  end if;
end$$;
