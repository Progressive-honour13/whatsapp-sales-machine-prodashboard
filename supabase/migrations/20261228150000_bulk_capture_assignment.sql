-- Bulk changes, enquiries from the public shop page, and conversation assignment.
begin;
-- Runs with the caller's own rights: row security, limits, link checks, audit and automations all apply to each record.
create function public.wsm_bulk(p_workspace uuid,p_table text,p_ids uuid[],p_action text,p_value text default null) returns jsonb language plpgsql set search_path=pg_catalog,public as $$ declare n integer; begin
 if coalesce(cardinality(p_ids),0) not between 1 and 200 then return jsonb_build_object('ok',false,'code','BULK_SIZE'); end if;
 if p_table not in ('contacts','opportunities','tasks') then return jsonb_build_object('ok',false,'code','BULK_NOT_AVAILABLE'); end if;
 if not public.wsm_can(p_workspace,p_table,case when p_action='delete' then 'delete' else 'write' end) then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if p_action='delete' then execute format('delete from public.%I where workspace_id=$1 and id=any($2)',p_table) using p_workspace,p_ids;
 elsif p_action='stage' and p_table in ('contacts','opportunities') then if p_value is null or p_value not in ('new_lead','interested','qualified','proposal','follow_up','won','lost') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
  execute format('update public.%I set stage=$3 where workspace_id=$1 and id=any($2)',p_table) using p_workspace,p_ids,p_value;
 elsif p_action='status' and p_table='tasks' then if p_value is null or p_value not in ('open','in_progress','done','cancelled') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if; update public.tasks set status=p_value where workspace_id=p_workspace and id=any(p_ids);
 elsif p_action='assign' and p_table='tasks' then update public.tasks set assigned_to=nullif(p_value,'')::uuid where workspace_id=p_workspace and id=any(p_ids);
 else return jsonb_build_object('ok',false,'code','BULK_NOT_AVAILABLE'); end if;
 get diagnostics n=row_count; return jsonb_build_object('ok',true,'changed',n); end $$;

-- An enquiry becomes a contact with a note. It never changes a choice the customer already made about messages, and one shop cannot be flooded.
create table public.wsm_enquiries(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,contact_id uuid references public.contacts(id) on delete set null,created_at timestamptz not null default now());
create index wsm_enquiries_idx on public.wsm_enquiries(workspace_id,created_at desc); create index wsm_enquiries_contact_idx on public.wsm_enquiries(contact_id);
alter table public.wsm_enquiries enable row level security; revoke all on public.wsm_enquiries from public,anon,authenticated; grant all on public.wsm_enquiries to service_role;
create function public.wsm_capture_enquiry(p_slug text,p_name text,p_phone text,p_email text,p_message text,p_consent boolean) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare w public.workspaces; k text; c public.contacts; begin
 select * into w from public.workspaces where store_slug=p_slug and store_enabled; if w.id is null then return jsonb_build_object('ok',false,'code','SHOP_NOT_FOUND'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-enquiry:'||w.id::text,0));
 if (select count(*) from public.wsm_enquiries where workspace_id=w.id and created_at>now()-interval '1 day')>=100 then return jsonb_build_object('ok',false,'code','SHOP_BUSY'); end if;
 k:=public.wsm_phone_key(p_phone,w.country); if k is null and nullif(btrim(p_email),'') is null then return jsonb_build_object('ok',false,'code','CONTACT_DETAILS_NEEDED'); end if;
 select * into c from public.contacts where workspace_id=w.id and (k is not null and phone_key=k or k is null and lower(email)=lower(btrim(p_email))) order by created_at limit 1;
 if c.id is null then begin insert into public.contacts(workspace_id,name,phone_e164,email,source,consent_status,consent_source) values(w.id,left(btrim(p_name),160),case when k is not null then '+'||k end,nullif(btrim(p_email),''),'website',case when p_consent then 'opted_in' else 'unknown' end,case when p_consent then 'Ticked on the shop page' end) returning * into c;
   exception when raise_exception then if sqlerrm like 'PLAN_LIMIT_REACHED%' then return jsonb_build_object('ok',false,'code','SHOP_BUSY'); end if; raise; end;
 elsif p_consent and c.consent_status='unknown' then update public.contacts set consent_status='opted_in',consent_source='Ticked on the shop page',consent_at=now() where id=c.id; end if;
 insert into public.record_notes(workspace_id,contact_id,body) values(w.id,c.id,left('Enquiry from the shop page: '||btrim(p_message),5000)); insert into public.wsm_enquiries(workspace_id,contact_id) values(w.id,c.id);
 insert into public.wsm_notifications(workspace_id,user_id,kind,title,view,entity_id) select w.id,user_id,'enquiry',left('New enquiry from '||c.name,220),'contacts',c.id from public.workspace_members where workspace_id=w.id and role in ('owner','admin','sales');
 return jsonb_build_object('ok',true); end $$;

create function public.wsm_notify_conversation() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if new.assigned_to is not null and new.assigned_to is distinct from auth.uid() and coalesce((select notify_assigned from public.user_preferences where user_id=new.assigned_to),true) then
  insert into public.wsm_notifications(workspace_id,user_id,kind,title,view,entity_id) select new.workspace_id,new.assigned_to,'assigned',left('Conversation with '||name,220),'inbox',new.id from public.contacts where id=new.contact_id; end if; return null; end $$;
create trigger wsm_notify_conversation after update of assigned_to on public.conversations for each row when(new.assigned_to is distinct from old.assigned_to) execute function public.wsm_notify_conversation();
drop function public.wsm_inbox(uuid,text,integer,integer);
create function public.wsm_inbox(p_workspace uuid,p_q text default null,p_limit integer default 50,p_offset integer default 0,p_assigned uuid default null) returns jsonb language sql stable set search_path=pg_catalog,public as $$
 with x as (select v.id,v.contact_id,v.status,v.last_message_at,v.last_inbound_at,v.unread_count,v.last_preview,v.assigned_to,c.name,c.phone_e164,c.consent_status from public.conversations v join public.contacts c on c.id=v.contact_id where v.workspace_id=p_workspace and (p_assigned is null or v.assigned_to=p_assigned) and (nullif(btrim(p_q),'') is null or c.name ilike '%'||replace(replace(p_q,'\','\\'),'%','\%')||'%' or (p_q !~ '[^0-9+() .-]' and length(ltrim(regexp_replace(p_q,'\D','','g'),'0'))>=4 and c.phone_key like '%'||ltrim(regexp_replace(p_q,'\D','','g'),'0')||'%')))
 select jsonb_build_object('total',(select count(*) from x),'data',(select coalesce(jsonb_agg(y),'[]') from (select * from x order by last_message_at desc nulls last,id limit least(p_limit,100) offset p_offset) y)) $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_bulk','wsm_capture_enquiry','wsm_notify_conversation','wsm_inbox')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); if f.proname in ('wsm_bulk','wsm_inbox') then execute format('grant execute on function %s to authenticated',f.s); end if; end loop; end $$;
commit;
