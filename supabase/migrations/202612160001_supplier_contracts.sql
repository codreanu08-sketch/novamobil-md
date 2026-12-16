alter table public.nova_suppliers
 add column representative text not null default '' check(length(representative)<=150),
 add column contract_ref text not null default '' check(length(contract_ref)<=150),
 add column terms text not null default '' check(length(terms)<=3000);
alter table public.nova_purchase_costs
 add column transport_bani bigint not null default 0 check(transport_bani>=0),
 add column assembly_bani bigint not null default 0 check(assembly_bani>=0),
 add column ads_bani bigint not null default 0 check(ads_bani>=0),
 add constraint nova_cost_split check(transport_bani+assembly_bani+ads_bani<=extra_bani);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values ('nova-supplier-contracts','nova-supplier-contracts',false,5242880,array['application/pdf']);

