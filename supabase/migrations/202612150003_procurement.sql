-- Server-only procurement data. No prices or supplier contacts in nova_catalog.
create table public.nova_suppliers (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(btrim(name)) between 1 and 150),
 contact text not null default '' check (length(contact)<=250),
 lead_days int check(lead_days between 0 and 3650),
 updated_at timestamptz not null default now()
);
create unique index nova_suppliers_name on public.nova_suppliers(lower(btrim(name)));
create table public.nova_purchase_costs (
 supplier_id uuid not null references public.nova_suppliers(id),
 product_id bigint not null check(product_id>=0),
 product_title text not null,
 purchase_bani bigint not null check(purchase_bani between 1 and 9999999999),
 extra_bani bigint not null default 0 check(extra_bani between 0 and 9999999999),
 updated_at timestamptz not null default now(),
 primary key(supplier_id,product_id)
);
create index nova_purchase_by_product on public.nova_purchase_costs(product_id);
alter table public.nova_suppliers enable row level security;
alter table public.nova_purchase_costs enable row level security;
revoke all on public.nova_suppliers,public.nova_purchase_costs from public,anon,authenticated,service_role;
grant select,insert,update on public.nova_suppliers,public.nova_purchase_costs to service_role;
