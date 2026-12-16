create table public.nova_operations (
 source text not null check(source in ('orders','nova_orders')),
 order_id uuid not null,
 version integer not null default 1,
 details jsonb not null,
 receipts jsonb not null default '[]',
 updated_at timestamptz not null default now(),
 primary key(source,order_id)
);
alter table public.nova_operations enable row level security;
revoke all on public.nova_operations from public,anon,authenticated,service_role;
grant select,insert,update on public.nova_operations to service_role;
create function public.nova_check_slot() returns trigger language plpgsql set search_path = public, pg_temp as $$
declare crew text := lower(trim(new.details->>'team'));
begin
 if coalesce(new.details->>'day','')<>'' then
  perform pg_advisory_xact_lock(hashtext(crew));
  if exists(select from public.nova_operations o where
   (o.source,o.order_id)<>(new.source,new.order_id)
   and lower(trim(o.details->>'team'))=crew
   and o.details->>'day'=new.details->>'day'
   and o.details->>'start'<new.details->>'end'
   and o.details->>'end'>new.details->>'start') then
    raise exception 'Slot ocupat' using errcode='23P01';
  end if;
 end if;
 return new;
end $$;
revoke all on function public.nova_check_slot() from public,anon,authenticated;
create trigger nova_slot_guard before insert or update on public.nova_operations for each row execute function public.nova_check_slot();

