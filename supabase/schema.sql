-- WSM Pro fresh schema v0.2. Run in a NEW development Supabase project first.
-- Core tenant-aware schema. Review and test policies before production.
create extension if not exists pgcrypto;

create table if not exists public.workspaces(
 id uuid primary key default gen_random_uuid(), name text not null,
 business_type text not null default 'general', currency text not null default 'NGN',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.workspace_members(
 workspace_id uuid not null references public.workspaces(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'owner' check(role in ('owner','admin','manager','sales','support','finance','educator','department_head','auditor','data_protection')),
 created_at timestamptz not null default now(), primary key(workspace_id,user_id)
);
create table if not exists public.contacts(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null, phone_e164 text, email text, contact_type text not null default 'individual',
 organisation text, department text, source text, stage text not null default 'new_lead',
 estimated_value numeric(14,2) not null default 0 check(estimated_value>=0), currency text not null default 'NGN',
 consent_status text not null default 'unknown' check(consent_status in ('unknown','opted_in','opted_out','not_required')),
 consent_source text, consent_at timestamptz, notes text, owner_user_id uuid references auth.users(id) on delete set null,
 last_contact_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists contacts_ws_created_idx on public.contacts(workspace_id,created_at desc);
create index if not exists contacts_ws_phone_idx on public.contacts(workspace_id,phone_e164);

create table if not exists public.tasks(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 contact_id uuid references public.contacts(id) on delete set null, title text not null, details text,
 category text not null default 'sales', priority text not null default 'medium' check(priority in ('low','medium','high','urgent')),
 status text not null default 'open' check(status in ('open','in_progress','done','cancelled')),
 due_at timestamptz, assigned_to uuid references auth.users(id) on delete set null, created_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), completed_at timestamptz
);
create index if not exists tasks_ws_due_idx on public.tasks(workspace_id,due_at);

create table if not exists public.products(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null, category text, sku text, description text, price numeric(14,2) not null default 0 check(price>=0),
 currency text not null default 'NGN', checkout_url text, status text not null default 'active' check(status in ('active','draft','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.message_templates(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 name text not null, category text, language text not null default 'en', body text not null, provider_template_name text,
 approval_status text not null default 'draft' check(approval_status in ('draft','submitted','approved','rejected')),
 created_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.opportunities(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 title text not null, contact_id uuid references public.contacts(id) on delete set null, product_id uuid references public.products(id) on delete set null,
 stage text not null default 'new_lead' check(stage in ('new_lead','interested','qualified','proposal','follow_up','won','lost')),
 estimated_value numeric(14,2) not null default 0 check(estimated_value>=0), probability integer not null default 10 check(probability between 0 and 100),
 expected_close_date date, source text, notes text, owner_user_id uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists opp_ws_stage_idx on public.opportunities(workspace_id,stage);
create table if not exists public.conversations(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 contact_id uuid not null references public.contacts(id) on delete cascade, channel text not null default 'whatsapp',
 assigned_to uuid references auth.users(id) on delete set null, status text not null default 'open', last_message_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.messages(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 conversation_id uuid not null references public.conversations(id) on delete cascade, provider_message_id text,
 direction text not null check(direction in ('inbound','outbound')), message_type text not null default 'text',
 body text, delivery_status text, sent_by uuid references auth.users(id) on delete set null, created_at timestamptz not null default now()
);
create table if not exists public.orders(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 contact_id uuid references public.contacts(id) on delete set null, product_id uuid references public.products(id) on delete set null,
 source text, external_order_id text, amount numeric(14,2) not null check(amount>=0), currency text not null default 'NGN',
 status text not null default 'pending' check(status in ('pending','paid','failed','refunded','cancelled')),
 payment_provider text, paid_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.subscriptions(
 id uuid primary key default gen_random_uuid(), workspace_id uuid not null references public.workspaces(id) on delete cascade,
 plan_code text not null, status text not null default 'pending' check(status in ('pending','active','past_due','cancelled','expired')),
 provider text not null default 'paystack', provider_customer_code text, provider_subscription_code text,
 current_period_end timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.audit_events(
 id bigint generated always as identity primary key, workspace_id uuid references public.workspaces(id) on delete set null,
 actor_user_id uuid references auth.users(id) on delete set null, action text not null, entity_type text, entity_id text,
 metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.workspace_members wm where wm.workspace_id=target_workspace and wm.user_id=auth.uid()) $$;

-- This first version supports one workspace per user. Multi-workspace switching is a later phase.
create or replace function public.set_workspace_id_from_membership()
returns trigger language plpgsql security definer set search_path=public
as $$
declare chosen uuid; memberships integer;
begin
 select count(*) into memberships from public.workspace_members where user_id=auth.uid();
 if memberships <> 1 then raise exception 'Exactly one workspace membership is required in this release.'; end if;
 select workspace_id into chosen from public.workspace_members where user_id=auth.uid() limit 1;
 new.workspace_id := chosen;
 return new;
end;
$$;
do $$
declare tbl text;
begin
 foreach tbl in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions','audit_events'] loop
  execute format('drop trigger if exists %I_set_workspace on public.%I',tbl,tbl);
  execute format('create trigger %I_set_workspace before insert on public.%I for each row execute function public.set_workspace_id_from_membership()',tbl,tbl);
 end loop;
end $$;

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.contacts enable row level security;
alter table public.tasks enable row level security;
alter table public.products enable row level security;
alter table public.message_templates enable row level security;
alter table public.opportunities enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.orders enable row level security;
alter table public.subscriptions enable row level security;
alter table public.audit_events enable row level security;

drop policy if exists workspace_member_read on public.workspaces;
create policy workspace_member_read on public.workspaces for select using(public.is_workspace_member(id));
drop policy if exists member_read_own_memberships on public.workspace_members;
create policy member_read_own_memberships on public.workspace_members for select using(user_id=auth.uid());
do $$
declare tbl text;
begin
 foreach tbl in array array['contacts','tasks','products','message_templates','opportunities','conversations','messages','orders','subscriptions'] loop
  execute format('drop policy if exists %I_member_select on public.%I',tbl,tbl);
  execute format('create policy %I_member_select on public.%I for select using(public.is_workspace_member(workspace_id))',tbl,tbl);
  execute format('drop policy if exists %I_member_insert on public.%I',tbl,tbl);
  execute format('create policy %I_member_insert on public.%I for insert with check(public.is_workspace_member(workspace_id))',tbl,tbl);
  execute format('drop policy if exists %I_member_update on public.%I',tbl,tbl);
  execute format('create policy %I_member_update on public.%I for update using(public.is_workspace_member(workspace_id)) with check(public.is_workspace_member(workspace_id))',tbl,tbl);
  execute format('drop policy if exists %I_member_delete on public.%I',tbl,tbl);
  execute format('create policy %I_member_delete on public.%I for delete using(public.is_workspace_member(workspace_id))',tbl,tbl);
 end loop;
end $$;
drop policy if exists audit_member_select on public.audit_events;
create policy audit_member_select on public.audit_events for select using(workspace_id is not null and public.is_workspace_member(workspace_id));

-- IMPORTANT: trusted SQL/admin process provisions first workspace + owner membership.
-- Never let a public user grant themselves an owner role. Add fine-grained role policies before launch.
