alter table public.nova_leads
 add column crm_notes text not null default '' check(length(crm_notes)<=4000),
 add column follow_up date,
 add column value_mdl integer check(value_mdl between 0 and 99999999),
 add column stage text check(stage in ('Nou','În discuție','Ofertă trimisă','Câștigat','Pierdut','Spam'));

