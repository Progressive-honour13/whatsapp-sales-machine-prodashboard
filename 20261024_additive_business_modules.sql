-- WhatsApp Sales Machine Pro additive expansion migration.
-- Review in staging and take a verified backup before applying.
-- This migration deliberately does not drop, rename, truncate, or rewrite existing tables.

create table if not exists public.organisation_profiles (
  workspace_id uuid primary key references public.workspaces(id) on delete cascade,
  industry_code text not null default 'smb',
  legal_name text,
  description text,
  logo_url text,
  country text,
  region text,
  business_address text,
  business_email text,
  business_phone text,
  whatsapp_number text,
  website_url text,
  social_profiles jsonb not null default '{}'::jsonb,
  operating_hours jsonb not null default '{}'::jsonb,
  business_objectives text[] not null default '{}',
  employee_band text,
  sales_channels text[] not null default '{}',
  communication_preferences text[] not null default '{}',
  reporting_period text not null default 'monthly',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  description text,
  manager_user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id, name)
);
create index if not exists departments_workspace_idx on public.departments(workspace_id);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  phone text,
  avatar_url text,
  language_code text not null default 'en',
  timezone_name text not null default 'Africa/Lagos',
  date_format text not null default 'DD/MM/YYYY',
  currency_code text not null default 'NGN',
  notification_preferences jsonb not null default '{"email":true,"in_app":true,"reminders":true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.data_subject_requests (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete set null,
  requester_user_id uuid references auth.users(id) on delete set null,
  request_type text not null check(request_type in ('export','correction','deletion','access','restriction')),
  status text not null default 'received' check(status in ('received','identity_check','in_progress','completed','rejected')),
  details text,
  resolution_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists data_subject_requests_user_idx on public.data_subject_requests(requester_user_id,created_at desc);

create table if not exists public.consent_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  contact_id uuid references public.contacts(id) on delete set null,
  channel text not null,
  purpose text not null,
  decision text not null check(decision in ('granted','withdrawn','unknown')),
  source text,
  evidence_reference text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists consent_events_contact_idx on public.consent_events(workspace_id,contact_id,created_at desc);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  provider text not null,
  provider_reference text not null,
  event_type text not null,
  verification_status text not null default 'unverified' check(verification_status in ('unverified','verified','rejected')),
  amount numeric(14,2),
  currency text,
  provider_payload_hash text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique(provider,provider_reference,event_type)
);
create index if not exists payment_events_workspace_idx on public.payment_events(workspace_id,created_at desc);

create table if not exists public.integration_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_event_id text not null,
  event_type text not null,
  processing_status text not null default 'received' check(processing_status in ('received','processed','failed','ignored')),
  payload_hash text not null,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique(provider,provider_event_id)
);

-- Enable RLS. Policies intentionally require workspace membership; stricter role-specific
-- write policies and service-only webhook handling must be reviewed before production.
alter table public.organisation_profiles enable row level security;
alter table public.departments enable row level security;
alter table public.user_preferences enable row level security;
alter table public.data_subject_requests enable row level security;
alter table public.consent_events enable row level security;
alter table public.payment_events enable row level security;
alter table public.integration_webhook_events enable row level security;

drop policy if exists organisation_profiles_member_read on public.organisation_profiles;
create policy organisation_profiles_member_read on public.organisation_profiles for select using(public.is_workspace_member(workspace_id));
drop policy if exists departments_member_read on public.departments;
create policy departments_member_read on public.departments for select using(public.is_workspace_member(workspace_id));
drop policy if exists user_preferences_self_access on public.user_preferences;
create policy user_preferences_self_access on public.user_preferences for all using(user_id=auth.uid()) with check(user_id=auth.uid());
drop policy if exists data_subject_requests_self_read on public.data_subject_requests;
create policy data_subject_requests_self_read on public.data_subject_requests for select using(requester_user_id=auth.uid() or (workspace_id is not null and public.is_workspace_member(workspace_id)));
drop policy if exists consent_events_member_read on public.consent_events;
create policy consent_events_member_read on public.consent_events for select using(public.is_workspace_member(workspace_id));
drop policy if exists payment_events_member_read on public.payment_events;
create policy payment_events_member_read on public.payment_events for select using(public.is_workspace_member(workspace_id));
-- No client policies are granted to integration_webhook_events: process webhooks server-side only.
