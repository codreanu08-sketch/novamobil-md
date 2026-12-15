create extension if not exists pgcrypto;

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
			where event_type = 'page_view'
				and occurred_at >= now() - make_interval(days => least(greatest(p_days,1),365))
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
				where event_type = 'page_view'
					and occurred_at >= now() - make_interval(days => least(greatest(p_days,1),365))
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

create table if not exists public.nova_coupons(
	id uuid primary key default gen_random_uuid(),
	code text not null unique,
	discount_percent integer not null check(discount_percent between 1 and 80),
	min_total numeric(12,2) not null default 0 check(min_total >= 0),
	max_uses integer check(max_uses is null or max_uses > 0),
	used_count integer not null default 0 check(used_count >= 0),
	expires_at timestamptz,
	active boolean not null default true,
	created_at timestamptz not null default now()
);

create table if not exists public.nova_orders(
	id uuid primary key default gen_random_uuid(),
	created_at timestamptz not null default now(),
	status text not null default 'Nouă'
		check(status in ('Nouă','Confirmată','Livrată','Anulată')),
	name text not null,
	phone text not null,
	email text not null default '',
	city text not null,
	address text not null default '',
	notes text not null default '',
	privacy_notice_ack boolean not null default false,
	items jsonb not null,
	subtotal numeric(12,2) not null,
	discount numeric(12,2) not null default 0,
	total numeric(12,2) not null,
	coupon_code text
);
alter table public.nova_orders
	add column if not exists privacy_notice_ack boolean not null default false;
create index if not exists nova_orders_created_at_idx
	on public.nova_orders(created_at desc);

create table if not exists public.nova_abandoned_carts(
	id uuid primary key,
	name text not null default '',
	email text not null default '',
	phone text not null default '',
	items jsonb not null,
	email_consent boolean not null default false,
	sms_consent boolean not null default false,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	email_sent_at timestamptz,
	sms_sent_at timestamptz,
	converted_at timestamptz
);
create index if not exists nova_abandoned_carts_pending_idx
	on public.nova_abandoned_carts(updated_at)
	where converted_at is null;

alter table public.nova_coupons enable row level security;
alter table public.nova_orders enable row level security;
alter table public.nova_abandoned_carts enable row level security;
revoke all on public.nova_coupons, public.nova_orders, public.nova_abandoned_carts
	from public, anon, authenticated;
grant select,insert,update,delete on public.nova_coupons to service_role;
grant select,insert,update on public.nova_orders to service_role;
grant select,insert,update,delete on public.nova_abandoned_carts to service_role;

create or replace function public.nova_place_order(
	p_name text,
	p_phone text,
	p_email text,
	p_city text,
	p_address text,
	p_notes text,
	p_items jsonb,
	p_privacy_notice boolean,
	p_coupon_code text default null,
	p_cart_id uuid default null
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
	v_catalog jsonb;
	v_product jsonb;
	v_line jsonb;
	v_normalized_items jsonb := '[]'::jsonb;
	v_quantities jsonb := '{}'::jsonb;
	v_new_products jsonb;
	v_product_id integer;
	v_quantity integer;
	v_total_quantity integer;
	v_stock integer;
	v_discount_percent numeric := 0;
	v_unit_price numeric;
	v_subtotal numeric := 0;
	v_coupon_discount numeric := 0;
	v_total numeric;
	v_coupon public.nova_coupons%rowtype;
	v_coupon_code text := upper(trim(coalesce(p_coupon_code,'')));
	v_order_id uuid := gen_random_uuid();
begin
	if length(trim(coalesce(p_name,''))) < 2 or length(p_name) > 100
		 or length(trim(coalesce(p_phone,''))) < 5 or length(p_phone) > 40
		 or length(coalesce(p_email,'')) > 254
		 or length(trim(coalesce(p_city,''))) < 2 or length(p_city) > 100
		 or length(coalesce(p_address,'')) > 300
		 or length(coalesce(p_notes,'')) > 1000
		or p_privacy_notice is not true
		or p_items is null
		or jsonb_typeof(p_items) <> 'array'
		 or jsonb_array_length(p_items) < 1
		 or jsonb_array_length(p_items) > 30 then
		raise exception 'INVALID_ORDER';
	end if;

	select content into v_catalog from public.nova_catalog where id = 1 for update;
	if v_catalog is null then raise exception 'CATALOG_NOT_READY'; end if;

	for v_line in select value from jsonb_array_elements(p_items) loop
		v_product_id := (v_line->>'id')::integer;
		v_quantity := (v_line->>'quantity')::integer;
		if v_quantity < 1 or v_quantity > 10 then raise exception 'INVALID_QUANTITY'; end if;
		select value into v_product
			from jsonb_array_elements(v_catalog->'products')
			where (value->>'id')::integer = v_product_id;
		if v_product is null then raise exception 'PRODUCT_NOT_FOUND'; end if;
		if not exists (
			select 1 from unnest(string_to_array(coalesce(v_product->>'sizes',''),';')) as sizes(size_value)
			where btrim(size_value) = coalesce(v_line->>'size','')
		) or not exists (
			select 1 from unnest(string_to_array(coalesce(v_product->>'colors',''),';')) as colors(color_value)
			where btrim(color_value) = coalesce(v_line->>'color','')
		) then raise exception 'INVALID_VARIANT'; end if;

		v_total_quantity := coalesce((v_quantities->>v_product_id::text)::integer,0) + v_quantity;
		v_quantities := jsonb_set(v_quantities,array[v_product_id::text],to_jsonb(v_total_quantity),true);
		v_stock := coalesce((v_product->>'stockCount')::integer,-1);
		if v_stock >= 0 and v_total_quantity > v_stock then raise exception 'OUT_OF_STOCK'; end if;

		v_discount_percent := 0;
		select (discount->>'percent')::numeric into v_discount_percent
			from jsonb_array_elements(coalesce(v_catalog->'discounts','[]'::jsonb)) as discounts(discount)
			where (discount->>'product')::integer = v_product_id limit 1;
		v_discount_percent := coalesce(v_discount_percent,0);
		if v_discount_percent < 0 or v_discount_percent >= 100 then raise exception 'INVALID_PRICE'; end if;
		v_unit_price := round(((v_product->>'price')::numeric * (100-v_discount_percent))/100);
		if v_unit_price <= 0 then raise exception 'INVALID_PRICE'; end if;
		v_subtotal := v_subtotal + (v_unit_price * v_quantity);
		v_normalized_items := v_normalized_items || jsonb_build_array(jsonb_build_object(
			'id',v_product_id,
			'title',v_product->>'title',
			'size',v_line->>'size',
			'color',v_line->>'color',
			'quantity',v_quantity,
			'unitPrice',v_unit_price
		));
	end loop;

	if v_coupon_code <> '' then
		select * into v_coupon from public.nova_coupons
			where code = v_coupon_code and active = true for update;
		if not found or (v_coupon.expires_at is not null and v_coupon.expires_at <= now())
			 or (v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses)
			 or v_subtotal < v_coupon.min_total then
			raise exception 'INVALID_COUPON';
		end if;
		v_coupon_discount := round(v_subtotal * v_coupon.discount_percent / 100);
		update public.nova_coupons set used_count = used_count + 1 where id = v_coupon.id;
	end if;
	v_total := greatest(0,v_subtotal-v_coupon_discount);

	insert into public.nova_orders(id,name,phone,email,city,address,notes,privacy_notice_ack,items,subtotal,discount,total,coupon_code)
	values(v_order_id,trim(p_name),trim(p_phone),trim(coalesce(p_email,'')),trim(p_city),
		trim(coalesce(p_address,'')),trim(coalesce(p_notes,'')),true,v_normalized_items,
		v_subtotal,v_coupon_discount,v_total,nullif(v_coupon_code,''));

	select coalesce(jsonb_agg(
		case
			when coalesce((product->>'stockCount')::integer,-1) >= 0
				and v_quantities ? (product->>'id')
			then jsonb_set(product,'{stockCount}',to_jsonb(
				(product->>'stockCount')::integer - (v_quantities->>(product->>'id'))::integer
			),true)
			else product
		end order by ordinal
	),'[]'::jsonb) into v_new_products
	from jsonb_array_elements(v_catalog->'products') with ordinality as catalog_products(product,ordinal);
	update public.nova_catalog set content = jsonb_set(v_catalog,'{products}',v_new_products,true) where id = 1;
	if p_cart_id is not null then
		update public.nova_abandoned_carts set converted_at = now(), updated_at = now() where id = p_cart_id;
	end if;

	return jsonb_build_object('id',v_order_id,'orderNumber',left(v_order_id::text,8),
		'subtotal',v_subtotal,'discount',v_coupon_discount,'total',v_total);
end;
$$;
revoke all on function public.nova_place_order(text,text,text,text,text,text,jsonb,boolean,text,uuid)
	from public, anon, authenticated;
grant execute on function public.nova_place_order(text,text,text,text,text,text,jsonb,boolean,text,uuid)
	to service_role;

create or replace function public.nova_update_order_status(p_order_id uuid,p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
	v_order public.nova_orders%rowtype;
	v_catalog jsonb;
	v_product jsonb;
	v_line jsonb;
	v_products jsonb;
	v_product_id integer;
	v_quantity integer;
	v_stock integer;
	v_next_stock integer;
	v_reserve boolean;
	v_release boolean;
begin
	if p_status not in ('Nouă','Confirmată','Livrată','Anulată') then
		raise exception 'INVALID_STATUS';
	end if;
	select * into v_order from public.nova_orders where id = p_order_id for update;
	if not found then raise exception 'ORDER_NOT_FOUND'; end if;
	v_reserve := v_order.status = 'Anulată' and p_status <> 'Anulată';
	v_release := v_order.status <> 'Anulată' and p_status = 'Anulată';
	if v_reserve or v_release then
		select content into v_catalog from public.nova_catalog where id = 1 for update;
		for v_line in select value from jsonb_array_elements(v_order.items) loop
			v_product_id := (v_line->>'id')::integer;
			v_quantity := (v_line->>'quantity')::integer;
			select value into v_product from jsonb_array_elements(v_catalog->'products')
				where (value->>'id')::integer = v_product_id;
			v_stock := coalesce((v_product->>'stockCount')::integer,-1);
			if v_stock >= 0 then
				if v_reserve and v_stock < v_quantity then raise exception 'OUT_OF_STOCK'; end if;
				v_next_stock := v_stock + case when v_release then v_quantity else -v_quantity end;
				select jsonb_agg(
					case when (product->>'id')::integer = v_product_id
						then jsonb_set(product,'{stockCount}',to_jsonb(v_next_stock),true)
						else product end order by ordinal
				) into v_products
				from jsonb_array_elements(v_catalog->'products') with ordinality as catalog_products(product,ordinal);
				v_catalog := jsonb_set(v_catalog,'{products}',v_products,true);
			end if;
		end loop;
		update public.nova_catalog set content = v_catalog where id = 1;
	end if;
	update public.nova_orders set status = p_status where id = p_order_id;
end;
$$;
revoke all on function public.nova_update_order_status(uuid,text)
	from public, anon, authenticated;
grant execute on function public.nova_update_order_status(uuid,text) to service_role;

create or replace function public.nova_purge_old_data(
	p_analytics_days integer,
	p_resolved_lead_days integer,
	p_cart_days integer
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
	v_events integer;
	v_sessions integer;
	v_leads integer;
	v_carts integer;
begin
	delete from public.nova_analytics_events
		where occurred_at < now() - make_interval(days => least(greatest(p_analytics_days,30),730));
	get diagnostics v_events = row_count;
	delete from public.nova_analytics_sessions s
		where last_seen_at < now() - make_interval(days => least(greatest(p_analytics_days,30),730));
	get diagnostics v_sessions = row_count;
	delete from public.nova_leads
		where status in ('Rezolvată','Spam')
			and created_at < now() - make_interval(days => least(greatest(p_resolved_lead_days,30),3650));
	get diagnostics v_leads = row_count;
	delete from public.nova_abandoned_carts
		where updated_at < now() - make_interval(days => least(greatest(p_cart_days,7),365));
	get diagnostics v_carts = row_count;
	return jsonb_build_object('events',v_events,'sessions',v_sessions,'leads',v_leads,'carts',v_carts);
end;
$$;
revoke all on function public.nova_purge_old_data(integer,integer,integer)
	from public, anon, authenticated;
grant execute on function public.nova_purge_old_data(integer,integer,integer) to service_role;
