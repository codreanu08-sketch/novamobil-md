create table public.nova_targets (
 month text primary key check(month ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
 sales bigint not null check(sales between 0 and 9999999999),
 margin integer not null check(margin between 0 and 9999)
);
create table public.nova_price_history (
 id uuid primary key default gen_random_uuid(), at_time timestamptz not null default now(),
 product_id bigint not null, title text not null, supplier uuid,
 kind text not null, previous numeric, amount numeric
);
create index nova_price_time on public.nova_price_history(at_time desc,id);
create index nova_price_product on public.nova_price_history(product_id,at_time desc);
alter table public.nova_targets enable row level security;
alter table public.nova_price_history enable row level security;
revoke all on public.nova_targets, public.nova_price_history from public,anon,authenticated,service_role;
grant select,insert,update on public.nova_targets to service_role;
grant select on public.nova_price_history to service_role;

create function public.nova_track_price() returns trigger language plpgsql security definer set search_path=pg_catalog,public,pg_temp as $$
begin
 if tg_table_name='nova_purchase_costs' then
  if tg_op='INSERT' or old.purchase_bani is distinct from new.purchase_bani then
    insert into public.nova_price_history(product_id,title,supplier,kind,previous,amount)
    values(new.product_id,new.product_title,new.supplier_id,'Achiziție',old.purchase_bani,new.purchase_bani);
  end if;
  if old.extra_bani is distinct from new.extra_bani then
    insert into public.nova_price_history(product_id,title,supplier,kind,previous,amount)
    values(new.product_id,new.product_title,new.supplier_id,'Costuri suplimentare',old.extra_bani,new.extra_bani);
  end if;
 else
  with versions as (select 0 n,old.content::jsonb c union all select 1,new.content::jsonb),
  discounts as (select distinct on(n,d->>'product') n,d->>'product' pid,(d->>'percent')::numeric pct from versions cross join lateral jsonb_array_elements(c->'discounts') with ordinality as x(d,pos) order by n,d->>'product',pos),
  prices as (select v.n,p->>'id' pid,p->>'title' title,(p->>'price')::numeric price,coalesce(pct,0) pct from versions v cross join lateral jsonb_array_elements(c->'products') p left join discounts d on d.n=v.n and d.pid=p->>'id'),
  changes as (select coalesce(b.pid,a.pid)::bigint pid,coalesce(b.title,a.title) title,a.price pa,b.price pb,a.pct da,b.pct db from (select * from prices where n=0) a full join (select * from prices where n=1) b using(pid))
  insert into public.nova_price_history(product_id,title,kind,previous,amount)
  select pid,title,'Preț de listă',round(pa*100),round(pb*100) from changes where pa is distinct from pb
  union all select pid,title,'Preț după reducere',round(pa*(100-da)/100)*100,round(pb*(100-db)/100)*100 from changes where (da>0 or db>0) and (pa is distinct from pb or da is distinct from db);
 end if;
 return new;
end $$;
revoke all on function public.nova_track_price() from public,anon,authenticated;
create trigger nova_catalog_prices after update of content on public.nova_catalog for each row execute function public.nova_track_price();
create trigger nova_purchase_prices after insert or update on public.nova_purchase_costs for each row execute function public.nova_track_price();

