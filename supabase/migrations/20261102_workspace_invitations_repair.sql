-- WSM Pro 0.9.12: workspace invitation table repair.
-- Run once in Supabase Dashboard > SQL Editor for the EXISTING project.
create extension if not exists pgcrypto;

create table if not exists public.wsm_workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  invited_by uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  role text not null default 'sales',
  expires_at timestamptz not null,
  max_uses integer not null default 1 check (max_uses between 1 and 20),
  uses integer not null default 0 check (uses >= 0),
  created_at timestamptz not null default now()
);

create index if not exists wsm_workspace_invites_workspace_idx
  on public.wsm_workspace_invites(workspace_id);
create index if not exists wsm_workspace_invites_expiry_idx
  on public.wsm_workspace_invites(expires_at);

alter table public.wsm_workspace_invites enable row level security;
revoke all on table public.wsm_workspace_invites from anon, authenticated, public;
grant all on table public.wsm_workspace_invites to service_role;

-- Confirm installation. Expected result: one row with table_name below.
select to_regclass('public.wsm_workspace_invites') as invitation_table;
