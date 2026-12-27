-- WSM Pro Stage 6: one WhatsApp number per workspace, saved conversations, delivery status and opt-outs.
begin;
create table public.wsm_whatsapp_channels(workspace_id uuid primary key references public.workspaces(id) on delete cascade,phone_number_id text not null unique check(phone_number_id ~ '^[0-9]{5,30}$'),display_phone text,
 -- Encrypted by the server before it gets here. The database never holds the readable token.
 token_cipher text not null,status text not null default 'active' check(status in ('active','paused')),connected_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
alter table public.wsm_whatsapp_channels enable row level security; revoke all on public.wsm_whatsapp_channels from public,anon,authenticated; grant all on public.wsm_whatsapp_channels to service_role;
alter table public.conversations add column last_inbound_at timestamptz,add column unread_count integer not null default 0,add column last_preview text;
alter table public.messages add column client_key text,add column error_detail text,add column status_at timestamptz;
create unique index messages_provider_id_idx on public.messages(workspace_id,provider_message_id) where provider_message_id is not null;
create unique index messages_client_key_idx on public.messages(workspace_id,client_key) where client_key is not null;
create index messages_conversation_idx on public.messages(conversation_id,created_at desc); create index conversations_recent_idx on public.conversations(workspace_id,last_message_at desc nulls last);

create or replace function public.wsm_enforce_record_limit() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare cap integer; held bigint; begin
 -- A customer who writes in is never lost because the contact list is full.
 if tg_table_name='contacts' and coalesce(auth.role(),'')='service_role' and current_setting('wsm.inbound',true)='on' then return new; end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-limit:'||tg_table_name||new.workspace_id::text,0));
 select (to_jsonb(l)->>tg_table_name)::integer into cap from public.wsm_plan_limits l where l.tier=public.wsm_workspace_tier(new.workspace_id);
 execute format('select count(*) from public.%I where workspace_id=$1',tg_table_name) into held using new.workspace_id;
 if held>=cap then raise exception 'PLAN_LIMIT_REACHED:%:%',tg_table_name,cap using errcode='P0001'; end if; return new; end $$;

create function public.wsm_open_conversation(p_workspace uuid,p_contact uuid) returns uuid language plpgsql security definer set search_path=pg_catalog,public as $$ declare c uuid; begin
 perform pg_advisory_xact_lock(hashtextextended('wsm-conv:'||p_contact::text,0)); select id into c from public.conversations where contact_id=p_contact and channel='whatsapp' order by created_at limit 1;
 if c is null then insert into public.conversations(workspace_id,contact_id,channel) values(p_workspace,p_contact,'whatsapp') returning id into c; end if; return c; end $$;
create function public.wsm_receive_whatsapp(p_number_id text,p_message_id text,p_from text,p_name text,p_type text,p_body text,p_at timestamptz) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare w uuid; c public.contacts; conv uuid; word text; stopped boolean:=false; begin
 select workspace_id into w from public.wsm_whatsapp_channels where phone_number_id=p_number_id; if w is null then return jsonb_build_object('saved',false,'code','NUMBER_NOT_CONNECTED'); end if;
 perform pg_advisory_xact_lock(hashtextextended('wsm-wa:'||w::text||p_from,0));
 if exists(select 1 from public.messages where workspace_id=w and provider_message_id=p_message_id) then return jsonb_build_object('saved',false,'duplicate',true); end if;
 select * into c from public.contacts where workspace_id=w and phone_key=regexp_replace(p_from,'\D','','g') order by created_at limit 1;
 if c.id is null then perform set_config('wsm.inbound','on',true); insert into public.contacts(workspace_id,name,phone_e164,source,consent_status) values(w,coalesce(nullif(left(btrim(p_name),160),''),'+'||p_from),'+'||p_from,'whatsapp','unknown') returning * into c; perform set_config('wsm.inbound','',true); end if;
 conv:=public.wsm_open_conversation(w,c.id);
 insert into public.messages(workspace_id,conversation_id,provider_message_id,direction,message_type,body,delivery_status,created_at) values(w,conv,p_message_id,'inbound',left(coalesce(p_type,'text'),40),left(p_body,4096),'received',least(coalesce(p_at,now()),now()));
 update public.conversations set last_message_at=greatest(coalesce(last_message_at,'-infinity'),coalesce(p_at,now())),last_inbound_at=greatest(coalesce(last_inbound_at,'-infinity'),least(coalesce(p_at,now()),now())),unread_count=unread_count+1,last_preview=left(p_body,120),status='open' where id=conv;
 word:=lower(regexp_replace(coalesce(p_body,''),'^[[:space:][:punct:]]+|[[:space:][:punct:]]+$','','g'));
 if word in ('stop','unsubscribe','stop all','opt out','optout','arret','arrêt','parar','sair','baja','stopp','abmelden','توقف','إيقاف') then stopped:=true; update public.contacts set consent_status='opted_out',consent_source='WhatsApp message: '||left(word,40),consent_at=now(),last_contact_at=now() where id=c.id; insert into public.audit_events(workspace_id,action,entity_type,entity_id) values(w,'contact.opted_out','contacts',c.id::text);
 else update public.contacts set last_contact_at=now() where id=c.id; end if;
 return jsonb_build_object('saved',true,'conversation_id',conv,'opted_out',stopped); end $$;
-- Statuses can arrive out of order; a message never goes backwards from read to delivered.
create function public.wsm_whatsapp_status(p_number_id text,p_message_id text,p_status text,p_at timestamptz,p_error text default null) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare w uuid; n integer; rank text[]:=array['queued','accepted','sent','delivered','read']; begin
 select workspace_id into w from public.wsm_whatsapp_channels where phone_number_id=p_number_id; if w is null or p_status not in ('sent','delivered','read','failed') then return jsonb_build_object('saved',false); end if;
 update public.messages set delivery_status=p_status,status_at=coalesce(p_at,now()),error_detail=left(p_error,300) where workspace_id=w and provider_message_id=p_message_id and direction='outbound' and delivery_status is distinct from 'failed' and (p_status='failed' and delivery_status not in ('delivered','read') or coalesce(array_position(rank,p_status),0)>coalesce(array_position(rank,delivery_status),0));
 get diagnostics n=row_count; return jsonb_build_object('saved',n>0); end $$;
-- Every rule about sending is checked here, in one step, before the server is allowed to call WhatsApp.
create function public.wsm_prepare_whatsapp(p_workspace uuid,p_actor uuid,p_contact uuid,p_body text,p_template text,p_key text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare c public.contacts; ch public.wsm_whatsapp_channels; conv public.conversations; m public.messages; id_new uuid; begin
 if not public.wsm_member_can(p_workspace,p_actor,'messages','write') then return jsonb_build_object('ok',false,'code','WHATSAPP_ROLE_REQUIRED'); end if;
 if public.wsm_workspace_tier(p_workspace)<2 then return jsonb_build_object('ok',false,'code','PLAN_UPGRADE_REQUIRED'); end if;
 select * into ch from public.wsm_whatsapp_channels where workspace_id=p_workspace; if ch.workspace_id is null or ch.status<>'active' then return jsonb_build_object('ok',false,'code','WHATSAPP_NOT_CONNECTED'); end if;
 select * into c from public.contacts where id=p_contact and workspace_id=p_workspace; if c.id is null then return jsonb_build_object('ok',false,'code','CONTACT_NOT_FOUND'); end if;
 if c.phone_key is null then return jsonb_build_object('ok',false,'code','INVALID_PHONE'); end if; if c.consent_status='opted_out' then return jsonb_build_object('ok',false,'code','CONTACT_OPTED_OUT'); end if;
 select * into conv from public.conversations where id=public.wsm_open_conversation(p_workspace,p_contact) for update;
 -- Inside 24 hours of the customer's last message a normal reply is allowed. Outside it, WhatsApp needs an approved template and the customer's opt-in.
 if coalesce(conv.last_inbound_at,'-infinity')<now()-interval '24 hours' then if p_template is null then return jsonb_build_object('ok',false,'code','TEMPLATE_REQUIRED'); end if; if c.consent_status<>'opted_in' then return jsonb_build_object('ok',false,'code','CONSENT_REQUIRED'); end if; end if;
 if p_template is not null and not exists(select 1 from public.message_templates where workspace_id=p_workspace and provider_template_name=p_template and approval_status='approved') then return jsonb_build_object('ok',false,'code','TEMPLATE_NOT_APPROVED'); end if;
 select * into m from public.messages where workspace_id=p_workspace and client_key=p_key; if m.id is not null then return jsonb_build_object('ok',true,'duplicate',true,'message_id',m.id,'status',m.delivery_status); end if;
 insert into public.messages(workspace_id,conversation_id,direction,message_type,body,delivery_status,sent_by,client_key) values(p_workspace,conv.id,'outbound',case when p_template is null then 'text' else 'template' end,p_body,'queued',p_actor,p_key) returning id into id_new;
 update public.conversations set last_message_at=now(),last_preview=left(p_body,120) where id=conv.id; update public.contacts set last_contact_at=now() where id=c.id;
 return jsonb_build_object('ok',true,'message_id',id_new,'to',c.phone_key,'phone_number_id',ch.phone_number_id,'token_cipher',ch.token_cipher,'language',(select language from public.message_templates where workspace_id=p_workspace and provider_template_name=p_template limit 1)); end $$;
create function public.wsm_inbox(p_workspace uuid,p_q text default null,p_limit integer default 50,p_offset integer default 0) returns jsonb language sql stable set search_path=pg_catalog,public as $$
 with x as (select v.id,v.contact_id,v.status,v.last_message_at,v.last_inbound_at,v.unread_count,v.last_preview,v.assigned_to,c.name,c.phone_e164,c.consent_status from public.conversations v join public.contacts c on c.id=v.contact_id where v.workspace_id=p_workspace and (nullif(btrim(p_q),'') is null or c.name ilike '%'||replace(replace(p_q,'\','\\'),'%','\%')||'%' or (p_q !~ '[^0-9+() .-]' and length(ltrim(regexp_replace(p_q,'\D','','g'),'0'))>=4 and c.phone_key like '%'||ltrim(regexp_replace(p_q,'\D','','g'),'0')||'%')))
 select jsonb_build_object('total',(select count(*) from x),'data',(select coalesce(jsonb_agg(y),'[]') from (select * from x order by last_message_at desc nulls last,id limit least(p_limit,100) offset p_offset) y)) $$;
do $$ declare f record; begin for f in select p.oid::regprocedure s,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_open_conversation','wsm_receive_whatsapp','wsm_whatsapp_status','wsm_prepare_whatsapp','wsm_inbox')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); if f.proname='wsm_inbox' then execute format('grant execute on function %s to authenticated',f.s); end if; end loop; end $$;
commit;
