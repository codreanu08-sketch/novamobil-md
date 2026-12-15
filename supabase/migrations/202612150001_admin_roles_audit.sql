-- Additive admin identity/permission/audit foundation.
-- Does not remove or rewrite catalog, orders, leads, or customer data.

-- Do not change legacy public.orders grants/RLS here: live schema and external
-- consumers are not inspectable from this repository. Verify them in staging first.

create table if not exists public.nova_admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text not null default '',
  role text not null check (role in (
    'super_admin','admin','sales_manager','product_manager','marketing_manager',
    'seo_specialist','accountant','warehouse_operator','driver','installer'
  )),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists nova_admin_users_role_idx
  on public.nova_admin_users(role) where is_active;

create table if not exists public.nova_role_permissions (
  role text not null,
  permission text not null,
  created_at timestamptz not null default now(),
  primary key (role, permission)
);

insert into public.nova_role_permissions(role, permission)
select roles.role, permissions.permission
from (values
  ('super_admin'), ('admin'), ('sales_manager'), ('product_manager'),
  ('marketing_manager'), ('seo_specialist'), ('accountant'),
  ('warehouse_operator'), ('driver'), ('installer')
) as roles(role)
cross join unnest(array[
  'dashboard.read','orders.read','orders.write','orders.status.write',
  'products.read','products.write','categories.write','suppliers.read',
  'inventory.read','inventory.write','customers.read','customers.write',
  'leads.read','leads.write','offers.read','offers.write','marketing.read',
  'promotions.read','promotions.write','seo.read','seo.write','analytics.read',
  'delivery.read','delivery.write','installation.read','installation.write',
  'warranty.read','warranty.write','finance.read','reports.read',
  'storefront.write','employees.read','employees.write','settings.write',
  'audit.read','exports.create','imports.create','profit.read','profit.write'
]) as permissions(permission)
where roles.role = 'super_admin'
on conflict do nothing;

insert into public.nova_role_permissions(role, permission)
select roles.role, permissions.permission
from (values
  ('admin','dashboard.read'),('admin','orders.read'),('admin','orders.write'),
  ('admin','orders.status.write'),('admin','products.read'),('admin','products.write'),
  ('admin','categories.write'),('admin','suppliers.read'),('admin','inventory.read'),
  ('admin','inventory.write'),('admin','customers.read'),('admin','customers.write'),
  ('admin','leads.read'),('admin','leads.write'),('admin','offers.read'),
  ('admin','offers.write'),('admin','marketing.read'),('admin','promotions.read'),
  ('admin','promotions.write'),('admin','seo.read'),('admin','seo.write'),
  ('admin','analytics.read'),('admin','delivery.read'),('admin','delivery.write'),
  ('admin','installation.read'),('admin','installation.write'),('admin','warranty.read'),
  ('admin','warranty.write'),('admin','reports.read'),('admin','storefront.write'),
  ('admin','exports.create'),('admin','imports.create'),
  ('sales_manager','dashboard.read'),('sales_manager','orders.read'),
  ('sales_manager','orders.write'),('sales_manager','orders.status.write'),
  ('sales_manager','customers.read'),('sales_manager','customers.write'),
  ('sales_manager','leads.read'),('sales_manager','leads.write'),
  ('sales_manager','offers.read'),('sales_manager','offers.write'),
  ('sales_manager','delivery.read'),('sales_manager','delivery.write'),
  ('sales_manager','installation.read'),('sales_manager','installation.write'),
  ('product_manager','dashboard.read'),('product_manager','products.read'),
  ('product_manager','products.write'),('product_manager','categories.write'),
  ('product_manager','suppliers.read'),('product_manager','inventory.read'),
  ('product_manager','inventory.write'),('product_manager','imports.create'),
  ('marketing_manager','dashboard.read'),('marketing_manager','marketing.read'),
  ('marketing_manager','promotions.read'),('marketing_manager','promotions.write'),
  ('marketing_manager','analytics.read'),('marketing_manager','leads.read'),
  ('seo_specialist','dashboard.read'),('seo_specialist','seo.read'),
  ('seo_specialist','seo.write'),('seo_specialist','analytics.read'),
  ('accountant','dashboard.read'),('accountant','orders.read'),
  ('accountant','finance.read'),('accountant','profit.read'),
  ('accountant','reports.read'),('accountant','exports.create'),
  ('warehouse_operator','dashboard.read'),('warehouse_operator','orders.read'),
  ('warehouse_operator','inventory.read'),('warehouse_operator','inventory.write'),
  ('warehouse_operator','delivery.read'),('driver','delivery.read'),
  ('driver','delivery.write'),('installer','installation.read'),
  ('installer','installation.write')
) as roles(role, permission)
on conflict do nothing;

create table if not exists public.nova_admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_type text not null default 'system'
    check (actor_type in ('user','shared_token','system')),
  action text not null,
  entity text not null,
  entity_id text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists nova_admin_audit_logs_created_at_idx
  on public.nova_admin_audit_logs(created_at desc);
create index if not exists nova_admin_audit_logs_entity_idx
  on public.nova_admin_audit_logs(entity, entity_id, created_at desc);

alter table public.nova_admin_users enable row level security;
alter table public.nova_role_permissions enable row level security;
alter table public.nova_admin_audit_logs enable row level security;
revoke all on public.nova_admin_users, public.nova_role_permissions,
  public.nova_admin_audit_logs from public, anon, authenticated;
grant select, insert, update, delete on public.nova_admin_users to service_role;
grant select, insert, update, delete on public.nova_role_permissions to service_role;
grant select, insert on public.nova_admin_audit_logs to service_role;
grant usage, select on sequence public.nova_admin_audit_logs_id_seq to service_role;

create or replace function public.nova_admin_has_permission(
  p_user_id uuid,
  p_permission text
) returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select exists (
    select 1
    from public.nova_admin_users u
    join public.nova_role_permissions rp on rp.role = u.role
    where u.user_id = p_user_id
      and u.is_active
      and (u.role = 'super_admin' or rp.permission = p_permission)
  );
$$;
revoke all on function public.nova_admin_has_permission(uuid,text)
  from public, anon, authenticated;
grant execute on function public.nova_admin_has_permission(uuid,text)
  to service_role;
