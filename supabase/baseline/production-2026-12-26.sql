-- WSM Pro production baseline. Structure only, no customer data.
-- Captured read-only from the live catalogue on 26 December 2026. Never run against production.
create table public.workspaces(
 id uuid primary key default gen_random_uuid(), name text not null, business_type text not null default 'general', currency text not null default 'NGN',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.workspace_members(
 workspace_id uuid not null references public.workspaces(id) on delete cascade, user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'owner' check(role in ('owner','admin','manager','sales','support','finance','educator','department_head','auditor','data_protection')),
 created_at timestamptz not null default now(), primary key(workspace_id,user_id));
create table public.contacts(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null, phone_e164 text, email text, contact_type text not null default 'individual', organisation text, department text, source text, stage text not null default 'new_lead',
 estimated_value numeric(14,2) not null default 0 check(estimated_value>=0), currency text not null default 'NGN',
 consent_status text not null default 'unknown' check(consent_status in ('unknown','opted_in','opted_out','not_required')),
 consent_source text, consent_at timestamptz, notes text, owner_user_id uuid references auth.users(id) on delete set null,
 last_contact_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index contacts_ws_created_idx on public.contacts(workspace_id,created_at desc);
create index contacts_ws_phone_idx on public.contacts(workspace_id,phone_e164);
create table public.tasks(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 contact_id uuid references public.contacts(id) on delete set null, title text not null, details text,
 category text not null default 'sales', priority text not null default 'medium' check(priority in ('low','medium','high','urgent')),
 status text not null default 'open' check(status in ('open','in_progress','done','cancelled')), due_at timestamptz,
 assigned_to uuid references auth.users(id) on delete set null, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), completed_at timestamptz,
 constraint tasks_assigned_to_auth_users_fkey foreign key(assigned_to) references auth.users(id) on delete set null);
create index tasks_ws_due_idx on public.tasks(workspace_id,due_at);
create index tasks_workspace_assigned_to_idx on public.tasks(workspace_id,assigned_to);
create table public.products(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null, category text, sku text, description text, price numeric(14,2) not null default 0 check(price>=0),
 currency text not null default 'NGN', checkout_url text, status text not null default 'active' check(status in ('active','draft','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.message_templates(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null, category text, language text not null default 'en', body text not null, provider_template_name text,
 approval_status text not null default 'draft' check(approval_status in ('draft','submitted','approved','rejected')),
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.opportunities(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 title text not null, contact_id uuid references public.contacts(id) on delete set null, product_id uuid references public.products(id) on delete set null,
 stage text not null default 'new_lead' check(stage in ('new_lead','interested','qualified','proposal','follow_up','won','lost')),
 estimated_value numeric(14,2) not null default 0 check(estimated_value>=0), probability integer not null default 10 check(probability>=0 and probability<=100),
 expected_close_date date, source text, notes text, owner_user_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index opp_ws_stage_idx on public.opportunities(workspace_id,stage);
create table public.conversations(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 contact_id uuid not null references public.contacts(id) on delete cascade, channel text not null default 'whatsapp',
 assigned_to uuid references auth.users(id) on delete set null, status text not null default 'open', last_message_at timestamptz, created_at timestamptz not null default now());
create table public.messages(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 conversation_id uuid not null references public.conversations(id) on delete cascade, provider_message_id text,
 direction text not null check(direction in ('inbound','outbound')), message_type text not null default 'text', body text, delivery_status text,
 sent_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now());
create table public.orders(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 contact_id uuid references public.contacts(id) on delete set null, product_id uuid references public.products(id) on delete set null,
 source text, external_order_id text, amount numeric(14,2) not null check(amount>=0), currency text not null default 'NGN',
 status text not null default 'pending' check(status in ('pending','paid','failed','refunded','cancelled')), payment_provider text, paid_at timestamptz, created_at timestamptz not null default now());
create table public.subscriptions(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 plan_code text not null, status text not null default 'pending' check(status in ('pending','active','past_due','cancelled','expired')),
 provider text not null default 'paystack', provider_customer_code text, provider_subscription_code text, current_period_end timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.audit_events(
 id bigint generated always as identity primary key, workspace_id uuid references public.workspaces(id) on delete set null,
 actor_user_id uuid references auth.users(id) on delete set null, action text not null, entity_type text, entity_id text, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
create table public.workspace_entitlements(
 user_id uuid primary key references auth.users(id) on delete cascade, plan_code text not null default 'additional_workspaces',
 status text not null default 'inactive' check(status in ('active','inactive','expired','cancelled')), expires_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.wsm_workspace_invites(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 invited_by uuid not null references auth.users(id) on delete cascade, token_hash text not null unique, role text not null default 'sales', expires_at timestamptz not null,
 max_uses integer not null default 1 check(max_uses>=1 and max_uses<=20), uses integer not null default 0 check(uses>=0), created_at timestamptz not null default now());
create index wsm_workspace_invites_workspace_idx on public.wsm_workspace_invites(workspace_id);
create table public.wsm_team_collaboration(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade, created_by uuid not null references auth.users(id) on delete restrict,
 kind text not null check(kind in ('task_comment','announcement','mention','customer_note','internal_message','file_link','calendar_event','team_channel','channel_message','activity_note')),
 title varchar(180) not null, body text not null default '', target_id uuid, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index wsm_team_collaboration_workspace_kind_created_idx on public.wsm_team_collaboration(workspace_id,kind,created_at desc);
create index wsm_team_collaboration_target_idx on public.wsm_team_collaboration(workspace_id,target_id) where target_id is not null;

create function public.is_workspace_member(target_workspace uuid) returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.workspace_members wm where wm.workspace_id=target_workspace and wm.user_id=auth.uid()) $$;
create function public.wsm_is_current_user_workspace_member(p_workspace_id uuid) returns boolean language sql stable security definer set search_path=pg_catalog,public,auth
as $$ select auth.uid() is not null and exists ( select 1 from public.workspace_members wm where wm.workspace_id = p_workspace_id and wm.user_id = auth.uid() ); $$;
create function public.wsm_task_assignee_is_workspace_member(p_workspace_id uuid, p_assignee_id uuid) returns boolean language sql stable security definer set search_path=pg_catalog,public
as $$ select exists ( select 1 from public.workspace_members wm where wm.workspace_id = p_workspace_id and wm.user_id = p_assignee_id ); $$;
create function public.wsm_validate_task_assignee_membership() returns trigger language plpgsql security definer set search_path=pg_catalog,public
as $$ begin if new.assigned_to is not null and not public.wsm_task_assignee_is_workspace_member( new.workspace_id, new.assigned_to ) then raise exception 'Task assignee must be a member of the task workspace.' using errcode = '23514'; end if; return new; end; $$;
create function public.wsm_guard_team_collaboration_write() returns trigger language plpgsql security definer set search_path=pg_catalog,public,auth
as $$ begin
 if tg_op = 'INSERT' then if auth.uid() is null or new.created_by is distinct from auth.uid() then raise exception 'Collaboration creator must be the authenticated user.' using errcode = '42501'; end if;
 elsif tg_op = 'UPDATE' then
  if new.workspace_id is distinct from old.workspace_id then raise exception 'A collaboration record cannot be moved to another workspace.' using errcode = '42501'; end if;
  if new.created_by is distinct from old.created_by then raise exception 'A collaboration record creator cannot be changed.' using errcode = '42501'; end if;
  new.updated_at := now(); end if;
 if auth.uid() is null or not public.wsm_is_current_user_workspace_member(new.workspace_id) then raise exception 'You must be an active member of this workspace.' using errcode = '42501'; end if;
 return new; end; $$;
create function public.set_workspace_id_from_membership() returns trigger language plpgsql security definer set search_path=public,auth
as $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 IF NEW.workspace_id IS NULL THEN RAISE EXCEPTION 'Please select a workspace before creating this record.'; END IF;
 IF NOT EXISTS ( SELECT 1 FROM public.workspace_members wm WHERE wm.workspace_id = NEW.workspace_id AND wm.user_id = auth.uid() ) THEN RAISE EXCEPTION 'You do not have access to the selected workspace.'; END IF;
 RETURN NEW; END; $$;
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
CREATE FUNCTION public.activate_wsm_paystack_payment(p_user_id uuid, p_reference text, p_product_code text, p_amount_kobo bigint, p_currency text, p_paid_at timestamptz DEFAULT now()) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $function$
DECLARE inserted_count integer; now_at timestamptz := now(); current_expiry timestamptz; next_expiry timestamptz;
BEGIN
 IF p_user_id IS NULL OR p_reference IS NULL OR length(p_reference)<5 THEN RAISE EXCEPTION 'Invalid verified payment details'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text,1));
 IF p_currency<>'NGN' THEN RAISE EXCEPTION 'Unsupported payment currency'; END IF;
 IF p_product_code NOT IN ('pro_monthly','pro_annual','pro_lifetime','lifetime_pro','basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual','workspace_monthly','workspace_annual') THEN RAISE EXCEPTION 'Unsupported billing product'; END IF;
 INSERT INTO public.wsm_payment_transactions(reference,user_id,product_code,amount_kobo,currency,payment_status,paid_at)
 VALUES(p_reference,p_user_id,p_product_code,p_amount_kobo,p_currency,'success',COALESCE(p_paid_at,now_at)) ON CONFLICT(reference) DO NOTHING;
 GET DIAGNOSTICS inserted_count=ROW_COUNT;
 IF inserted_count=0 THEN
  IF EXISTS(SELECT 1 FROM public.wsm_payment_transactions WHERE reference=p_reference AND user_id=p_user_id AND product_code=p_product_code AND amount_kobo=p_amount_kobo AND currency=p_currency) THEN RETURN jsonb_build_object('activated',true,'already_processed',true,'product_code',p_product_code); END IF;
  RAISE EXCEPTION 'Payment reference has already been used for a different transaction';
 END IF;
 IF p_product_code IN ('pro_monthly','pro_annual','pro_lifetime','lifetime_pro','basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual') THEN
  SELECT expires_at INTO current_expiry FROM public.wsm_billing_subscriptions WHERE user_id=p_user_id FOR UPDATE;
  IF p_product_code IN ('pro_lifetime','lifetime_pro') THEN next_expiry:=NULL;
  ELSIF p_product_code IN ('pro_monthly','basic_monthly','growth_monthly','business_monthly','enterprise_monthly') THEN next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 month';
  ELSE next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 year'; END IF;
  INSERT INTO public.wsm_billing_subscriptions(user_id,plan_code,status,started_at,expires_at,last_payment_reference,amount_kobo,currency,updated_at)
  VALUES(p_user_id,p_product_code,'active',now_at,next_expiry,p_reference,p_amount_kobo,p_currency,now_at)
  ON CONFLICT(user_id) DO UPDATE SET plan_code=EXCLUDED.plan_code,status='active',started_at=EXCLUDED.started_at,expires_at=EXCLUDED.expires_at,last_payment_reference=EXCLUDED.last_payment_reference,amount_kobo=EXCLUDED.amount_kobo,currency=EXCLUDED.currency,updated_at=now_at;
 ELSE
  SELECT expires_at INTO current_expiry FROM public.workspace_entitlements WHERE user_id=p_user_id FOR UPDATE;
  IF p_product_code='workspace_monthly' THEN next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 month'; ELSE next_expiry:=GREATEST(COALESCE(current_expiry,now_at),now_at)+interval '1 year'; END IF;
  INSERT INTO public.workspace_entitlements(user_id,plan_code,status,expires_at,updated_at) VALUES(p_user_id,p_product_code,'active',next_expiry,now_at)
  ON CONFLICT(user_id) DO UPDATE SET plan_code=EXCLUDED.plan_code,status='active',expires_at=EXCLUDED.expires_at,updated_at=now_at;
 END IF;
 RETURN jsonb_build_object('activated',true,'already_processed',false,'product_code',p_product_code,'expires_at',next_expiry);
END; $function$;

do $$ declare t text; begin
 foreach t in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions','audit_events'] loop
  execute format('create trigger %I before insert on public.%I for each row execute function public.set_workspace_id_from_membership()',t||'_set_workspace',t); end loop;
 foreach t in array array['workspaces','workspace_members','contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions','audit_events','workspace_entitlements','wsm_workspace_invites','wsm_team_collaboration'] loop
  execute format('alter table public.%I enable row level security',t); end loop;
 foreach t in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions'] loop
  execute format('create policy %I on public.%I for select using(public.is_workspace_member(workspace_id))',t||'_member_select',t);
  execute format('create policy %I on public.%I for insert with check(public.is_workspace_member(workspace_id))',t||'_member_insert',t);
  execute format('create policy %I on public.%I for update using(public.is_workspace_member(workspace_id)) with check(public.is_workspace_member(workspace_id))',t||'_member_update',t);
  execute format('create policy %I on public.%I for delete using(public.is_workspace_member(workspace_id))',t||'_member_delete',t); end loop;
end $$;
create trigger wsm_tasks_validate_assignee_membership before insert or update of assigned_to, workspace_id on public.tasks for each row execute function public.wsm_validate_task_assignee_membership();
create trigger wsm_team_collaboration_write_guard before insert or update on public.wsm_team_collaboration for each row execute function public.wsm_guard_team_collaboration_write();
create policy workspace_member_read on public.workspaces for select using(public.is_workspace_member(id));
create policy member_read_own_memberships on public.workspace_members for select using(user_id=auth.uid());
create policy audit_member_select on public.audit_events for select using(workspace_id is not null and public.is_workspace_member(workspace_id));
create policy "workspace members read collaboration" on public.wsm_team_collaboration for select to authenticated using(public.wsm_is_current_user_workspace_member(workspace_id));
create policy "workspace members create collaboration" on public.wsm_team_collaboration for insert to authenticated with check(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id));
create policy "authors update collaboration" on public.wsm_team_collaboration for update to authenticated using(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id)) with check(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id));
create policy "authors delete collaboration" on public.wsm_team_collaboration for delete to authenticated using(created_by=auth.uid() and public.wsm_is_current_user_workspace_member(workspace_id));
revoke all on public.workspace_entitlements,public.wsm_workspace_invites from anon,authenticated;
revoke all on public.wsm_team_collaboration from anon;
revoke all on all functions in schema public from public;
grant execute on all functions in schema public to service_role;
revoke all on function public.set_workspace_id_from_membership() from service_role;
grant execute on function public.is_workspace_member(uuid),public.wsm_is_current_user_workspace_member(uuid),public.create_workspace_for_current_user(text,text,text) to authenticated;
-- Supabase gives these roles every NEW function in public. The live project does so, and each later step takes back what it must. Without this line a private copy hides what a step leaves behind (WSM-226).
alter default privileges in schema public grant all on functions to anon,authenticated,service_role;
