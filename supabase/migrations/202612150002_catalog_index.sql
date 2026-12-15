-- Additive read model. Keep the checkout RPC and original document authoritative.
-- Run in one transaction. Never grant storefront clients access to internal rows.
begin;
lock table public.nova_catalog in share row exclusive mode;
create table public.nova_categories (
 id bigint primary key, title text not null
);
create table public.nova_products (
 id bigint primary key, category_id bigint not null references public.nova_categories(id),
 title text not null, price numeric not null check(price>0),
 stock_count integer not null check(stock_count>=-1), position integer not null
);
create index nova_products_category_price on public.nova_products(category_id,price,id);
create index nova_products_position on public.nova_products(position,id);
alter table public.nova_categories enable row level security;
alter table public.nova_products enable row level security;
revoke all on public.nova_categories, public.nova_products from public,anon,authenticated,service_role;
grant select on public.nova_categories, public.nova_products to service_role;

create function public.nova_index_catalog(doc jsonb) returns void
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 if jsonb_typeof(doc->'products') is distinct from 'array' or
    jsonb_typeof(doc->'categories') is distinct from 'array' then
   raise exception 'Incomplete catalog';
 end if;
 insert into public.nova_categories as c(id,title)
 select (x->>'id')::bigint,x->>'title' from jsonb_array_elements(doc->'categories') x
 on conflict(id) do update set title=excluded.title where c.title is distinct from excluded.title;
 insert into public.nova_products as p(id,category_id,title,price,stock_count,position)
 select (x->>'id')::bigint,(x->>'category')::bigint,x->>'title',
 (x->>'price')::numeric,coalesce((x->>'stockCount')::int,-1),ord
 from jsonb_array_elements(doc->'products') with ordinality as src(x,ord)
 on conflict(id) do update set category_id=excluded.category_id,title=excluded.title,
 price=excluded.price,stock_count=excluded.stock_count,position=excluded.position
 where (p.category_id,p.title,p.price,p.stock_count,p.position) is distinct from
 (excluded.category_id,excluded.title,excluded.price,excluded.stock_count,excluded.position);
 delete from public.nova_products where id not in
 (select (x->>'id')::bigint from jsonb_array_elements(doc->'products') x);
 delete from public.nova_categories where id not in
 (select (x->>'id')::bigint from jsonb_array_elements(doc->'categories') x);
end $$;
create function public.nova_sync_catalog() returns trigger
language plpgsql security definer set search_path=pg_catalog,pg_temp as $$
begin
 perform public.nova_index_catalog(new.content);
 return new;
end $$;
revoke all on function public.nova_index_catalog(jsonb), public.nova_sync_catalog() from public,anon,authenticated,service_role;
select public.nova_index_catalog(content) from public.nova_catalog where id=1;
create trigger nova_catalog_projection after insert or update of content on public.nova_catalog
 for each row execute function public.nova_sync_catalog();
commit;
