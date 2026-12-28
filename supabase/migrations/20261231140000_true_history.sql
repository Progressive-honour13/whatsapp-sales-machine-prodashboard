-- What happened, when, and by whom is written by the database, never by the person's own browser.
begin;
-- Messages, conversations and old subscription rows come from WhatsApp, the server or Paystack. People could write them directly before, which allowed invented customer messages and a way round the 24-hour and consent rules.
revoke insert,update,delete on public.messages,public.subscriptions from authenticated;
revoke insert,update,delete on public.conversations from authenticated; grant update(status,assigned_to,unread_count) on public.conversations to authenticated;
-- The second lock: even if a restored copy hands the table rights back, no rule lets anyone through.
do $$ declare p record; begin for p in select policyname,tablename from pg_policies where schemaname='public' and (tablename in ('messages','subscriptions') and cmd<>'SELECT' or tablename='conversations' and cmd in ('INSERT','DELETE')) loop execute format('drop policy %I on public.%I',p.policyname,p.tablename); end loop; end $$;
create function public.wsm_true_history() returns trigger language plpgsql set search_path=pg_catalog,public as $$ declare n jsonb; o jsonb; k text; c jsonb:='{}'; begin
 if current_user<>'authenticated' then return new; end if; n:=to_jsonb(new); if tg_op='UPDATE' then o:=to_jsonb(old); end if;
 foreach k in array array['created_at','created_by','closed_at','completed_at','resolved_at','last_contact_at'] loop
  if n ? k then c:=c||jsonb_build_object(k,case when tg_op='UPDATE' then o->k when k='created_at' then to_jsonb(now()) when k='created_by' then to_jsonb(auth.uid()) end); end if; end loop;
 return jsonb_populate_record(new,c); end $$;
-- The name puts it first, so the ordinary rules that set these values run afterwards.
do $$ declare t text; begin foreach t in array array['contacts','opportunities','tasks','products','support_tickets','ticket_replies','record_notes','orders','message_templates','wsm_team_collaboration'] loop execute format('create trigger aa_wsm_true_history before insert or update on public.%I for each row execute function public.wsm_true_history()',t); end loop; end $$;
revoke all on function public.wsm_true_history() from public,anon,authenticated;
-- Three helpers must never answer strangers. In production they do not; in a project whose defaults are wider they would.
revoke all on function public.is_workspace_member(uuid),public.wsm_is_current_user_workspace_member(uuid),public.wsm_task_assignee_is_workspace_member(uuid,uuid) from public,anon;
-- The activity record is the table that grows without end, and had no index for reading one workspace.
create index audit_events_ws_idx on public.audit_events(workspace_id,created_at desc);
create index order_items_ws_idx on public.order_items(workspace_id);create index ticket_replies_ws_idx on public.ticket_replies(workspace_id);create index wsm_notifications_ws_idx on public.wsm_notifications(workspace_id);
create index tasks_assigned_idx on public.tasks(assigned_to) where assigned_to is not null;create index opportunities_owner_idx on public.opportunities(owner_user_id) where owner_user_id is not null;
commit;
