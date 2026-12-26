-- Undoes step 2. AI usage history is lost; business records are not touched.
begin;
do $$ declare t text; begin foreach t in array array['contacts','tasks','products','message_templates','opportunities'] loop execute format('drop trigger zz_wsm_record_limit on public.%I',t); end loop; end $$;
drop function public.wsm_enforce_record_limit(); drop function public.wsm_usage(uuid,uuid); drop function public.wsm_ai_finish(uuid,boolean,text); drop function public.wsm_ai_reserve(uuid,uuid); drop function public.wsm_ai_used(uuid,date);
drop table public.wsm_ai_drafts,public.wsm_plan_limits; drop index public.products_workspace_idx,public.message_templates_workspace_idx;
commit;
