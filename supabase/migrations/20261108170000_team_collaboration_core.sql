-- WSM Pro 0.9.26: workspace-scoped collaboration core.
-- Apply to the EXISTING Supabase project; this does not replace existing tables.
create extension if not exists pgcrypto;

alter table public.tasks add column if not exists assigned_to uuid references auth.users(id) on delete set null;
create index if not exists tasks_workspace_assigned_to_idx on public.tasks(workspace_id, assigned_to);

create table if not exists public.wsm_team_collaboration (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  kind text not null check (kind in ('task_comment','announcement','mention','customer_note','internal_message','file_link','calendar_event','team_channel','channel_message','activity_note')),
  title varchar(180) not null,
  body text not null default '',
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wsm_team_collaboration_workspace_kind_created_idx
  on public.wsm_team_collaboration(workspace_id, kind, created_at desc);
create index if not exists wsm_team_collaboration_target_idx
  on public.wsm_team_collaboration(workspace_id, target_id) where target_id is not null;

alter table public.wsm_team_collaboration enable row level security;
revoke all on public.wsm_team_collaboration from anon, public;
grant select, insert, update, delete on public.wsm_team_collaboration to authenticated;
create policy "workspace members read collaboration" on public.wsm_team_collaboration
  for select to authenticated using (
    exists (select 1 from public.workspace_members wm where wm.workspace_id = wsm_team_collaboration.workspace_id and wm.user_id = auth.uid())
  );
create policy "workspace members create collaboration" on public.wsm_team_collaboration
  for insert to authenticated with check (
    created_by = auth.uid() and exists (select 1 from public.workspace_members wm where wm.workspace_id = wsm_team_collaboration.workspace_id and wm.user_id = auth.uid())
  );
create policy "authors update collaboration" on public.wsm_team_collaboration
  for update to authenticated using (created_by = auth.uid()) with check (created_by = auth.uid());
create policy "authors delete collaboration" on public.wsm_team_collaboration
  for delete to authenticated using (created_by = auth.uid());

-- Tasks remain workspace-scoped through the existing task policies. Assignment is
-- constrained to an existing workspace member by the API before it is written.
select to_regclass('public.wsm_team_collaboration') as collaboration_table;
