begin;
drop trigger wsm_notify_conversation on public.conversations; drop function public.wsm_notify_conversation(),public.wsm_capture_enquiry(text,text,text,text,text,boolean),public.wsm_bulk(uuid,text,uuid[],text,text),public.wsm_inbox(uuid,text,integer,integer,uuid);
drop table public.wsm_enquiries;
create function public.wsm_inbox(p_workspace uuid,p_q text default null,p_limit integer default 50,p_offset integer default 0) returns jsonb language sql stable set search_path=pg_catalog,public as $$
 with x as (select v.id,v.contact_id,v.status,v.last_message_at,v.last_inbound_at,v.unread_count,v.last_preview,v.assigned_to,c.name,c.phone_e164,c.consent_status from public.conversations v join public.contacts c on c.id=v.contact_id where v.workspace_id=p_workspace and (nullif(btrim(p_q),'') is null or c.name ilike '%'||replace(replace(p_q,'\','\\'),'%','\%')||'%' or (p_q !~ '[^0-9+() .-]' and length(ltrim(regexp_replace(p_q,'\D','','g'),'0'))>=4 and c.phone_key like '%'||ltrim(regexp_replace(p_q,'\D','','g'),'0')||'%')))
 select jsonb_build_object('total',(select count(*) from x),'data',(select coalesce(jsonb_agg(y),'[]') from (select * from x order by last_message_at desc nulls last,id limit least(p_limit,100) offset p_offset) y)) $$;
revoke all on function public.wsm_inbox(uuid,text,integer,integer) from public,anon,authenticated; grant execute on function public.wsm_inbox(uuid,text,integer,integer) to authenticated,service_role;
commit;
