-- A single snapshot per request. No data edits or new client privileges.
create or replace function public.nova_storefront_read(
  known_revision text, category_key integer, filters jsonb, ordering text, page_number integer
) returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare
  revision text;
  catalog_data jsonb;
  page_data jsonb;
begin
  select c.xmin::text || '/' || c.ctid::text into revision
  from public.nova_catalog c where c.id=1;
  if revision is null then return null; end if;
  if revision is distinct from known_revision then
    select content into catalog_data from public.nova_catalog where id=1;
  end if;
  if category_key is not null then
    with discounts as (
      select distinct on ((d->>'product')::int) (d->>'product')::int as pid,
        (d->>'percent')::numeric as pct
      from public.nova_catalog c cross join lateral jsonb_array_elements(c.content->'discounts') with ordinality disc(d,i)
      where c.id=1 order by (d->>'product')::int,i
    ), candidates as (
      select (p->>'id')::int as pid, pos,
        round((p->>'price')::numeric * (100-coalesce(d.pct,0))/100) as amount
      from public.nova_catalog c cross join lateral jsonb_array_elements(c.content->'products') with ordinality it(p,pos)
      left join discounts d on d.pid=(p->>'id')::int
      where c.id=1 and (p->>'category')::int=category_key
        and (coalesce(filters->>'sizes','')='' or filters->>'sizes'=any(string_to_array(p->>'sizes',';')))
        and (coalesce(filters->>'colors','')='' or filters->>'colors'=any(string_to_array(p->>'colors',';')))
        and (coalesce(filters->>'material','')='' or filters->>'material'=any(string_to_array(p->>'material',';')))
        and not exists (
          select 1 from jsonb_each_text(filters->'attributes') attr
          where attr.value<>'' and not coalesce(p->'features','[]'::jsonb)
            @> jsonb_build_array(jsonb_build_object('name',attr.key,'value',attr.value))
        )
    ), hits as materialized (
      select * from candidates where amount between coalesce((filters->>'min')::numeric,0) and coalesce((filters->>'max')::numeric,9007199254740991)
    ), page_items as (
      select pid from hits order by case ordering when 'up' then amount when 'down' then -amount end, pos
      limit 24 offset ((greatest(page_number,1)::bigint-1)*24)
    )
    select jsonb_build_object('count',(select count(*) from hits),
      'ids',coalesce((select jsonb_agg(pid) from page_items),'[]'::jsonb))
      into page_data;
  end if;
  return jsonb_build_object('revision',revision,'content',catalog_data,'page',page_data);
end;
$$;
revoke all on function public.nova_storefront_read(text,integer,jsonb,text,integer) from public, anon, authenticated;
grant execute on function public.nova_storefront_read(text,integer,jsonb,text,integer) to service_role;
