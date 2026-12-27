-- Undoes the WhatsApp inbox. Connected numbers and delivery details are lost; conversations and messages stay.
begin;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_open_conversation','wsm_receive_whatsapp','wsm_whatsapp_status','wsm_prepare_whatsapp','wsm_inbox') loop execute format('drop function %s',f.s); end loop; end $$;
create or replace function public.wsm_enforce_record_limit() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare cap integer; held bigint;
begin
 perform pg_advisory_xact_lock(hashtextextended('wsm-limit:'||tg_table_name||new.workspace_id::text,0));
 select (to_jsonb(l)->>tg_table_name)::integer into cap from public.wsm_plan_limits l where l.tier=public.wsm_workspace_tier(new.workspace_id);
 execute format('select count(*) from public.%I where workspace_id=$1',tg_table_name) into held using new.workspace_id;
 if held>=cap then raise exception 'PLAN_LIMIT_REACHED:%:%',tg_table_name,cap using errcode='P0001'; end if;
 return new; end $$;
drop index public.messages_provider_id_idx,public.messages_client_key_idx,public.messages_conversation_idx,public.conversations_recent_idx;
alter table public.messages drop column client_key,drop column error_detail,drop column status_at;
alter table public.conversations drop column last_inbound_at,drop column unread_count,drop column last_preview;
drop table public.wsm_whatsapp_channels;
commit;
