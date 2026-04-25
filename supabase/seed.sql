-- Demo seed data for the concept demo.
-- Safe to run multiple times: uses upserts and guarded inserts where possible.

-- ---------------------------------------------------------------------
-- Settings — populate the singleton with demo company info
-- ---------------------------------------------------------------------
update settings set
  company_name = 'Northwind IT Services',
  company_address = '742 Evergreen Terrace, Springfield, OR 97477',
  company_phone = '(541) 555-0147',
  company_email = 'hello@northwind-it.example',
  default_markup_percent = 25.00,
  default_tax_rate_percent = 8.00,
  default_quote_terms = 'Prices valid for 30 days. Net 30 payment terms. All hardware covered by manufacturer warranty. Installation and migration services quoted separately.',
  default_quote_expiration_days = 30
where id = 1;

-- ---------------------------------------------------------------------
-- Spec templates (3)
-- ---------------------------------------------------------------------
insert into spec_templates (name, cpu, ram_gb, storage_gb, storage_type, screen_size, gpu, form_factor, make, model, notes)
values
  ('Standard Office', 'Intel Core i5-1340P', 16, 512, 'nvme', 14.0, 'Intel Iris Xe', 'laptop', 'Lenovo', 'ThinkPad E14 Gen 5', 'Day-to-day productivity laptop for office staff'),
  ('Engineer Laptop', 'Intel Core i7-13700H', 32, 1024, 'nvme', 16.0, 'NVIDIA RTX 3050', 'laptop', 'Dell', 'Precision 5680', 'Mobile workstation for CAD and dev work'),
  ('Executive Ultrabook', 'Intel Core i7-1365U', 16, 512, 'nvme', 13.5, 'Intel Iris Xe', 'laptop', 'Microsoft', 'Surface Laptop 5', 'Premium ultraportable for executives')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- Clients (2)
-- ---------------------------------------------------------------------
insert into clients (company_name, contact_name, contact_email, contact_phone, billing_address, notes)
values
  ('Acme Legal LLP', 'Dana Whitley', 'dana@acmelegal.example', '(541) 555-0188',
   jsonb_build_object('line1', '100 Courthouse Square', 'city', 'Eugene', 'state', 'OR', 'postal_code', '97401'),
   'Long-term client, quarterly refreshes'),
  ('Pinecrest Architects', 'Miguel Ortiz', 'miguel@pinecrestarch.example', '(541) 555-0210',
   jsonb_build_object('line1', '45 Cascade Ave, Suite 3', 'city', 'Bend', 'state', 'OR', 'postal_code', '97701'),
   'Needs high-spec workstations; invoices to AP at the Portland office')
on conflict do nothing;

-- ---------------------------------------------------------------------
-- A purchase with 3 received inventory items
-- ---------------------------------------------------------------------
do $$
declare
  v_purchase_id uuid;
  v_template_id uuid;
  v_item_1 uuid;
  v_item_2 uuid;
  v_item_3 uuid;
  v_client_id uuid;
  v_quote_id uuid;
begin
  -- Only seed if we haven't already
  if exists (select 1 from purchases where source_name = 'CDW') then
    return;
  end if;

  insert into purchases (source_name, source_url, purchased_at, quantity, unit_cost_cents, shipping_cost_cents, tax_cents, notes)
  values ('CDW', 'https://www.cdw.com', current_date - interval '12 days', 3, 129900, 4500, 10395, 'Standard refresh cycle')
  returning id into v_purchase_id;

  select id into v_template_id from spec_templates where name = 'Standard Office' limit 1;

  insert into inventory_items (purchase_id, spec_template_id, make, model, cpu, ram_gb, storage_gb, storage_type, screen_size, gpu, form_factor, serial_number, status, unit_cost_cents, received_at)
  values
    (v_purchase_id, v_template_id, 'Lenovo', 'ThinkPad E14 Gen 5', 'Intel Core i5-1340P', 16, 512, 'nvme', 14.0, 'Intel Iris Xe', 'laptop', 'PF3K8A01', 'available', 129900, now() - interval '3 days')
    returning id into v_item_1;
  insert into inventory_items (purchase_id, spec_template_id, make, model, cpu, ram_gb, storage_gb, storage_type, screen_size, gpu, form_factor, serial_number, status, unit_cost_cents, received_at)
  values
    (v_purchase_id, v_template_id, 'Lenovo', 'ThinkPad E14 Gen 5', 'Intel Core i5-1340P', 16, 512, 'nvme', 14.0, 'Intel Iris Xe', 'laptop', 'PF3K8A02', 'available', 129900, now() - interval '3 days')
    returning id into v_item_2;
  insert into inventory_items (purchase_id, spec_template_id, make, model, cpu, ram_gb, storage_gb, storage_type, screen_size, gpu, form_factor, serial_number, status, unit_cost_cents, received_at)
  values
    (v_purchase_id, v_template_id, 'Lenovo', 'ThinkPad E14 Gen 5', 'Intel Core i5-1340P', 16, 512, 'nvme', 14.0, 'Intel Iris Xe', 'laptop', 'PF3K8A03', 'available', 129900, now() - interval '3 days')
    returning id into v_item_3;

  insert into audit_log (entity_type, entity_id, from_status, to_status, action)
  values
    ('inventory_item', v_item_1, 'ordered', 'available', 'receive'),
    ('inventory_item', v_item_2, 'ordered', 'available', 'receive'),
    ('inventory_item', v_item_3, 'ordered', 'available', 'receive');

  -- A draft quote for Acme Legal with 2 of the 3 items
  select id into v_client_id from clients where company_name = 'Acme Legal LLP' limit 1;

  insert into quotes (client_id, status, default_markup_percent, tax_rate_percent, expires_at, terms_text)
  values (v_client_id, 'draft', 25.00, 8.00, current_date + interval '30 days',
          'Prices valid for 30 days. Net 30 payment terms.')
  returning id into v_quote_id;

  insert into quote_line_items (quote_id, inventory_item_id, markup_percent, display_description, sort_order)
  values
    (v_quote_id, v_item_1, 25.00, 'Lenovo ThinkPad E14 — Office laptop', 0),
    (v_quote_id, v_item_2, 25.00, 'Lenovo ThinkPad E14 — Office laptop', 1);

  update inventory_items set status = 'reserved' where id in (v_item_1, v_item_2);

  insert into audit_log (entity_type, entity_id, from_status, to_status, action)
  values
    ('inventory_item', v_item_1, 'available', 'reserved', 'added_to_quote'),
    ('inventory_item', v_item_2, 'available', 'reserved', 'added_to_quote'),
    ('quote', v_quote_id, null, 'draft', 'quote_created');
end$$;
