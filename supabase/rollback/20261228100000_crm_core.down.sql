-- Undoes the CRM step. Contact notes and saved preferences are lost, so it refuses if any notes exist.
begin;
do $$ begin if exists(select 1 from public.record_notes) then raise exception 'Contact notes exist. Fix forward instead.'; end if; end $$;
do $$ declare t record; begin for t in select tgname,tgrelid::regclass r from pg_trigger where not tgisinternal and tgname in ('wsm_contact_defaults','wsm_opportunity_defaults','wsm_task_defaults','zz_wsm_currency','wsm_audit_delete','wsm_audit_stage') loop execute format('drop trigger %I on %s',t.tgname,t.r); end loop; end $$;
drop function public.create_workspace_for_current_user(text,text,text,text,text);
create function public.create_workspace_for_current_user(workspace_name text, workspace_business_type text default 'general', workspace_currency text default 'NGN') returns uuid language plpgsql security definer set search_path=public,auth
as $$ DECLARE caller UUID := auth.uid(); new_workspace_id UUID; cleaned_name TEXT := BTRIM(workspace_name); cleaned_currency TEXT := UPPER(BTRIM(workspace_currency)); owned_count INTEGER; has_paid_access BOOLEAN := FALSE;
BEGIN IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 PERFORM pg_advisory_xact_lock( hashtextextended(caller::TEXT, 0) );
 IF cleaned_name IS NULL OR CHAR_LENGTH(cleaned_name) < 2 OR CHAR_LENGTH(cleaned_name) > 100 THEN RAISE EXCEPTION 'Workspace name must be between 2 and 100 characters'; END IF;
 IF workspace_business_type IS NULL OR workspace_business_type NOT IN ( 'general', 'retail', 'services', 'education', 'freelance' ) THEN RAISE EXCEPTION 'Unsupported business type'; END IF;
 IF cleaned_currency IS NULL OR cleaned_currency NOT IN ( 'NGN', 'USD', 'GBP', 'EUR', 'CAD', 'AUD' ) THEN RAISE EXCEPTION 'Unsupported currency'; END IF;
 SELECT COUNT(*) INTO owned_count FROM public.workspace_members WHERE user_id = caller AND role = 'owner';
 SELECT EXISTS ( SELECT 1 FROM public.workspace_entitlements WHERE user_id = caller AND status = 'active' AND ( expires_at IS NULL OR expires_at > NOW() ) ) INTO has_paid_access;
 IF owned_count >= 2 AND NOT has_paid_access THEN RAISE EXCEPTION 'FREE_WORKSPACE_LIMIT: Your two free workspaces have been used. Upgrade to create additional workspaces.'; END IF;
 INSERT INTO public.workspaces ( name, business_type, currency ) VALUES ( cleaned_name, workspace_business_type, cleaned_currency ) RETURNING id INTO new_workspace_id;
 INSERT INTO public.workspace_members ( workspace_id, user_id, role ) VALUES ( new_workspace_id, caller, 'owner' );
 RETURN new_workspace_id; END; $$;
revoke all on function public.create_workspace_for_current_user(text,text,text) from public,anon; grant execute on function public.create_workspace_for_current_user(text,text,text) to service_role,authenticated;
drop table public.record_notes,public.user_preferences;
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_dial_code','wsm_phone_key','wsm_contact_defaults','wsm_opportunity_defaults','wsm_task_defaults','wsm_check_currency','wsm_update_workspace','wsm_audit_change','wsm_find_duplicates','wsm_duplicate_groups','wsm_merge_contacts','wsm_merge_more','wsm_list','wsm_search','wsm_permissions','wsm_import_contacts') loop execute format('drop function %s',f.s); end loop; end $$;
create or replace function public.set_workspace_id_from_membership() returns trigger language plpgsql security definer set search_path=public,auth as $$
begin
 if auth.uid() is null and coalesce(auth.role(),'')='service_role' then
  if new.workspace_id is null and tg_table_name<>'audit_events' then raise exception 'Please select a workspace before creating this record.'; end if; return new; end if;
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 if new.workspace_id is null then raise exception 'Please select a workspace before creating this record.'; end if;
 if not exists(select 1 from public.workspace_members wm where wm.workspace_id=new.workspace_id and wm.user_id=auth.uid()) then raise exception 'You do not have access to the selected workspace.'; end if;
 return new; end $$;
delete from public.wsm_role_permissions where resource='record_notes';
drop index public.contacts_ws_phone_key_idx,public.contacts_ws_email_idx,public.contacts_ws_stage_idx;
alter table public.contacts drop column phone_key; alter table public.opportunities drop column currency,drop column closed_at,drop column lost_reason; alter table public.tasks drop column remind_at;
alter table public.workspaces drop column country,drop column timezone,drop column phone,drop column address,drop column store_slug,drop column store_enabled,drop column store_intro;
drop table public.wsm_currencies;
commit;
