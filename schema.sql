create table if not exists public.nova_catalog(id int primary key check(id=1), content jsonb not null);
alter table public.nova_catalog enable row level security;
revoke all on public.nova_catalog from public,anon,authenticated;
grant select,insert,update on public.nova_catalog to service_role;
alter table public.orders add column if not exists status text default 'Nouă';
grant select,update on public.orders to service_role;

create table if not exists public.nova_analytics_sessions(
	id uuid primary key,
	visitor_id uuid not null,
	started_at timestamptz not null default now(),
	last_seen_at timestamptz not null default now(),
	last_activity_at timestamptz not null default now(),
	duration_seconds integer not null default 0 check(duration_seconds >= 0),
	page_views integer not null default 0 check(page_views >= 0)
);
create index if not exists nova_analytics_sessions_started_at_idx
	on public.nova_analytics_sessions(started_at desc);
create index if not exists nova_analytics_sessions_visitor_id_idx
	on public.nova_analytics_sessions(visitor_id);

create table if not exists public.nova_analytics_events(
	id bigint generated always as identity primary key,
	session_id uuid not null references public.nova_analytics_sessions(id) on delete cascade,
	event_type text not null check(event_type in ('page_view','product_view')),
	product_id integer,
	path text not null default '/',
	occurred_at timestamptz not null default now()
);
create index if not exists nova_analytics_events_occurred_at_idx
	on public.nova_analytics_events(occurred_at desc);
create index if not exists nova_analytics_events_product_idx
	on public.nova_analytics_events(product_id, occurred_at desc)
	where product_id is not null;

create table if not exists public.nova_leads(
	id uuid primary key default gen_random_uuid(),
	name text not null,
	phone text not null default '',
	email text not null default '',
	message text not null,
	product_id integer,
	consent boolean not null default false,
	status text not null default 'Nouă'
		check(status in ('Nouă','Contactată','Rezolvată','Spam')),
	created_at timestamptz not null default now()
);
create index if not exists nova_leads_created_at_idx
	on public.nova_leads(created_at desc);

alter table public.nova_analytics_sessions enable row level security;
alter table public.nova_analytics_events enable row level security;
alter table public.nova_leads enable row level security;
revoke all on public.nova_analytics_sessions, public.nova_analytics_events,
	public.nova_leads from public, anon, authenticated;
grant select,insert,update on public.nova_analytics_sessions to service_role;
grant select,insert on public.nova_analytics_events to service_role;
grant select,insert,update on public.nova_leads to service_role;
grant usage,select on sequence public.nova_analytics_events_id_seq to service_role;

create or replace function public.nova_record_analytics(
	p_session_id uuid,
	p_visitor_id uuid,
	p_event_type text,
	p_product_id integer default null,
	p_path text default '/',
	p_duration_seconds integer default 0
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
	if p_session_id is null or p_visitor_id is null
		 or p_event_type not in ('page_view','product_view','heartbeat')
		 or (p_event_type = 'product_view' and p_product_id is null) then
		raise exception 'Invalid analytics event';
	end if;

	insert into public.nova_analytics_sessions(id, visitor_id)
	values (p_session_id, p_visitor_id)
	on conflict (id) do nothing;

	update public.nova_analytics_sessions
	set last_seen_at = now(),
			duration_seconds = least(
				duration_seconds + case
					when p_event_type = 'heartbeat'
						and now() - last_activity_at >= interval '15 seconds'
					then least(greatest(coalesce(p_duration_seconds, 0), 0), 30)
					else 0
				end,
				36000
			),
			page_views = page_views + case
				when p_event_type in ('page_view','product_view') then 1 else 0 end,
			last_activity_at = case
				when p_event_type <> 'heartbeat'
					or now() - last_activity_at >= interval '15 seconds'
				then now() else last_activity_at end
	where id = p_session_id;

	if p_event_type in ('page_view','product_view') then
		insert into public.nova_analytics_events(session_id,event_type,product_id,path)
		values (p_session_id,p_event_type,p_product_id,left(coalesce(p_path,'/'),200));
	end if;
end;
$$;
revoke all on function public.nova_record_analytics(uuid,uuid,text,integer,text,integer)
	from public, anon, authenticated;
grant execute on function public.nova_record_analytics(uuid,uuid,text,integer,text,integer)
	to service_role;

create or replace function public.nova_analytics_summary(p_days integer default 30)
returns jsonb
language sql
security definer
set search_path = public
as $$
	select jsonb_build_object(
		'visitors', coalesce((
			select count(distinct visitor_id)::integer
			from public.nova_analytics_sessions
			where started_at >= now() - make_interval(days => least(greatest(p_days,1),365))
		),0),
		'sessions', coalesce((
			select count(*)::integer
			from public.nova_analytics_sessions
			where started_at >= now() - make_interval(days => least(greatest(p_days,1),365))
		),0),
		'pageViews', coalesce((
			select count(*)::integer from public.nova_analytics_events
			where occurred_at >= now() - make_interval(days => least(greatest(p_days,1),365))
		),0),
		'avgDuration', coalesce((
			select round(avg(duration_seconds))::integer
			from public.nova_analytics_sessions
			where started_at >= now() - make_interval(days => least(greatest(p_days,1),365))
		),0),
		'products', coalesce((
			select jsonb_agg(jsonb_build_object(
				'productId', product_id, 'views', views, 'visitors', visitors
			) order by views desc)
			from (
				select e.product_id, count(*)::integer as views,
					count(distinct s.visitor_id)::integer as visitors
				from public.nova_analytics_events e
				join public.nova_analytics_sessions s on s.id = e.session_id
				where e.event_type = 'product_view'
					and e.occurred_at >= now() - make_interval(days => least(greatest(p_days,1),365))
				group by e.product_id order by count(*) desc limit 100
			) product_stats
		),'[]'::jsonb),
		'daily', coalesce((
			select jsonb_agg(jsonb_build_object('day', day, 'views', views) order by day)
			from (
				select to_char(date_trunc('day',occurred_at),'YYYY-MM-DD') as day,
					count(*)::integer as views
				from public.nova_analytics_events
				where occurred_at >= now() - make_interval(days => least(greatest(p_days,1),365))
				group by 1 order by 1
			) daily_stats
		),'[]'::jsonb)
	);
$$;
revoke all on function public.nova_analytics_summary(integer)
	from public, anon, authenticated;
grant execute on function public.nova_analytics_summary(integer) to service_role;

insert into storage.buckets(id,name,public)
values ('novamobil-media','novamobil-media',true)
on conflict (id) do update set public = excluded.public;
