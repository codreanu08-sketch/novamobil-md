create table if not exists public.nova_catalog(id int primary key check(id=1), content jsonb not null);
alter table public.nova_catalog enable row level security;
revoke all on public.nova_catalog from public,anon,authenticated;
grant select,insert,update on public.nova_catalog to service_role;
alter table public.orders add column if not exists status text default 'Nouă';
grant select,update on public.orders to service_role;
