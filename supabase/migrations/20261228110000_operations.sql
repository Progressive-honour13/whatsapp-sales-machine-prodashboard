-- WSM Pro Stage 7: orders with items, stock, documents, support tickets, automations, notifications, totals.
begin;
alter table public.products add column track_stock boolean not null default false,add column stock_quantity numeric(14,2) not null default 0,add column reorder_level numeric(14,2) not null default 0 check(reorder_level>=0),add column show_in_store boolean not null default false;
create table public.wsm_counters(workspace_id uuid not null references public.workspaces(id) on delete cascade,name text not null,value bigint not null default 0,primary key(workspace_id,name));
create function public.wsm_next_number(p_workspace uuid,p_name text) returns bigint language sql security definer set search_path=pg_catalog,public as $$ insert into public.wsm_counters values(p_workspace,p_name,1) on conflict(workspace_id,name) do update set value=wsm_counters.value+1 returning value $$;

alter table public.orders add column order_number bigint,add column fulfilment text not null default 'new' check(fulfilment in ('new','processing','shipped','completed','cancelled')),add column notes text check(length(notes)<=2000),
 add column discount numeric(14,2) not null default 0 check(discount>=0),add column tax numeric(14,2) not null default 0 check(tax>=0),add column created_by uuid references auth.users(id) on delete set null,add column updated_at timestamptz not null default now();
create index orders_ws_created_idx on public.orders(workspace_id,created_at desc);
create table public.order_items(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,order_id uuid not null references public.orders(id) on delete cascade,product_id uuid references public.products(id) on delete set null,
 name text not null check(length(name) between 1 and 220),quantity numeric(12,2) not null check(quantity>0),unit_price numeric(14,2) not null check(unit_price>=0),created_at timestamptz not null default now());
create index order_items_order_idx on public.order_items(order_id);
create table public.stock_movements(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,product_id uuid not null references public.products(id) on delete cascade,change numeric(14,2) not null check(change<>0),
 balance numeric(14,2) not null,reason text not null check(length(reason) between 1 and 200),order_id uuid references public.orders(id) on delete set null,created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now());
create index stock_movements_idx on public.stock_movements(workspace_id,created_at desc);

create function public.wsm_member_can(p_workspace uuid,p_user uuid,p_resource text,p_action text) returns boolean language sql stable security definer set search_path=pg_catalog,public
as $$ select exists(select 1 from public.workspace_members m join public.wsm_role_permissions r on r.role=m.role and r.resource=p_resource where m.workspace_id=p_workspace and m.user_id=p_user and case p_action when 'write' then r.can_write when 'delete' then r.can_delete else false end) $$;
create function public.wsm_move_stock(p_workspace uuid,p_actor uuid,p_product uuid,p_change numeric,p_reason text,p_order uuid) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare p public.products; begin
 select * into p from public.products where id=p_product and workspace_id=p_workspace for update; if not found then return jsonb_build_object('ok',false,'code','PRODUCT_NOT_FOUND'); end if;
 if not p.track_stock then return jsonb_build_object('ok',true,'untracked',true); end if;
 if p.stock_quantity+p_change<0 then return jsonb_build_object('ok',false,'code','NOT_ENOUGH_STOCK','name',p.name,'available',p.stock_quantity); end if;
 update public.products set stock_quantity=stock_quantity+p_change,updated_at=now() where id=p.id;
 insert into public.stock_movements(workspace_id,product_id,change,balance,reason,order_id,created_by) values(p_workspace,p.id,p_change,p.stock_quantity+p_change,p_reason,p_order,p_actor);
 return jsonb_build_object('ok',true,'balance',p.stock_quantity+p_change); end $$;
create function public.wsm_adjust_stock(p_workspace uuid,p_actor uuid,p_product uuid,p_change numeric,p_reason text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if not public.wsm_member_can(p_workspace,p_actor,'products','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if not exists(select 1 from public.products where id=p_product and workspace_id=p_workspace and track_stock) then return jsonb_build_object('ok',false,'code','STOCK_NOT_TRACKED'); end if;
 return public.wsm_move_stock(p_workspace,p_actor,p_product,p_change,p_reason,null); end $$;

-- The whole order is saved or none of it is. Prices come from the request (a seller may agree a price); the total is always worked out here.
create function public.wsm_create_customer_order(p_workspace uuid,p_actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare it jsonb; o uuid; sub numeric:=0; total numeric; cur text; mv jsonb; num bigint; begin
 if not public.wsm_member_can(p_workspace,p_actor,'orders','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if jsonb_typeof(p->'items')<>'array' or jsonb_array_length(p->'items') not between 1 and 100 then return jsonb_build_object('ok',false,'code','ITEMS_REQUIRED'); end if;
 cur:=coalesce(p->>'currency',(select currency from public.workspaces where id=p_workspace));
 for it in select * from jsonb_array_elements(p->'items') loop sub:=sub+round((it->>'quantity')::numeric*(it->>'unit_price')::numeric,2); end loop;
 total:=sub-coalesce((p->>'discount')::numeric,0)+coalesce((p->>'tax')::numeric,0); if total<0 then return jsonb_build_object('ok',false,'code','DISCOUNT_TOO_LARGE'); end if;
 num:=public.wsm_next_number(p_workspace,'order');
 insert into public.orders(workspace_id,contact_id,amount,currency,discount,tax,notes,source,order_number,created_by) values(p_workspace,(p->>'contact_id')::uuid,total,cur,coalesce((p->>'discount')::numeric,0),coalesce((p->>'tax')::numeric,0),p->>'notes',coalesce(p->>'source','manual'),num,p_actor) returning id into o;
 for it in select * from jsonb_array_elements(p->'items') loop
  insert into public.order_items(workspace_id,order_id,product_id,name,quantity,unit_price) values(p_workspace,o,(it->>'product_id')::uuid,it->>'name',(it->>'quantity')::numeric,(it->>'unit_price')::numeric);
  if it->>'product_id' is not null then mv:=public.wsm_move_stock(p_workspace,p_actor,(it->>'product_id')::uuid,-(it->>'quantity')::numeric,'Order '||num,o); if not (mv->>'ok')::boolean then raise exception 'ORDER_STOPPED:%',mv::text; end if; end if; end loop;
 return jsonb_build_object('ok',true,'id',o,'order_number',num,'amount',total,'currency',cur); end $$;
create function public.wsm_update_customer_order(p_workspace uuid,p_actor uuid,p_order uuid,p_status text,p_fulfilment text) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare o public.orders; it record; mv jsonb; begin
 if not public.wsm_member_can(p_workspace,p_actor,'orders','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 select * into o from public.orders where id=p_order and workspace_id=p_workspace for update; if not found then return jsonb_build_object('ok',false,'code','ORDER_NOT_FOUND'); end if;
 if p_status is not null and p_status not in ('pending','paid','failed','refunded','cancelled') or p_fulfilment is not null and p_fulfilment not in ('new','processing','shipped','completed','cancelled') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
 if o.fulfilment='cancelled' and coalesce(p_fulfilment,'cancelled')<>'cancelled' then return jsonb_build_object('ok',false,'code','ORDER_CANCELLED'); end if;
 if p_fulfilment='cancelled' and o.fulfilment<>'cancelled' then for it in select product_id,quantity from public.order_items where order_id=o.id and product_id is not null loop perform public.wsm_move_stock(p_workspace,p_actor,it.product_id,it.quantity,'Order '||coalesce(o.order_number,0)||' cancelled',o.id); end loop; end if;
 update public.orders set status=coalesce(p_status,status),fulfilment=coalesce(p_fulfilment,fulfilment),paid_at=case when p_status='paid' then coalesce(paid_at,now()) when p_status is not null and p_status<>'refunded' then null else paid_at end,updated_at=now() where id=o.id;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'order.updated','orders',o.id::text,jsonb_strip_nulls(jsonb_build_object('payment',p_status,'fulfilment',p_fulfilment)));
 return jsonb_build_object('ok',true); end $$;

-- A document keeps its own copy of what was agreed, so later price or name changes never alter an issued invoice.
create table public.wsm_documents(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,kind text not null check(kind in ('quotation','invoice','receipt')),number text not null,contact_id uuid references public.contacts(id) on delete set null,
 order_id uuid references public.orders(id) on delete set null,status text not null default 'issued' check(status in ('issued','void')),amount numeric(14,2) not null,currency text not null,content jsonb not null,created_by uuid references auth.users(id) on delete set null,created_at timestamptz not null default now(),unique(workspace_id,number));
create function public.wsm_issue_document(p_workspace uuid,p_actor uuid,p_order uuid,p_kind text,p_note text default null) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare o public.orders; w public.workspaces; c public.contacts; d uuid; n text; begin
 if not public.wsm_member_can(p_workspace,p_actor,'wsm_documents','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if p_kind not in ('quotation','invoice','receipt') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
 select * into o from public.orders where id=p_order and workspace_id=p_workspace; if not found then return jsonb_build_object('ok',false,'code','ORDER_NOT_FOUND'); end if;
 if p_kind='receipt' and o.status<>'paid' then return jsonb_build_object('ok',false,'code','ORDER_NOT_PAID'); end if;
 select * into w from public.workspaces where id=p_workspace; select * into c from public.contacts where id=o.contact_id;
 n:=case p_kind when 'quotation' then 'QUO-' when 'invoice' then 'INV-' else 'RCT-' end||lpad(public.wsm_next_number(p_workspace,p_kind)::text,5,'0');
 insert into public.wsm_documents(workspace_id,kind,number,contact_id,order_id,amount,currency,created_by,content) values(p_workspace,p_kind,n,o.contact_id,o.id,o.amount,o.currency,p_actor,jsonb_build_object('seller',jsonb_build_object('name',w.name,'phone',w.phone,'address',w.address),
  'buyer',jsonb_build_object('name',c.name,'organisation',c.organisation,'phone',c.phone_e164,'email',c.email),'order_number',o.order_number,'items',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'unit_price',unit_price,'total',round(quantity*unit_price,2)) order by created_at,id),'[]') from public.order_items where order_id=o.id),
  'discount',o.discount,'tax',o.tax,'total',o.amount,'note',left(p_note,1000),'paid_at',o.paid_at)) returning id into d;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'document.issued','wsm_documents',d::text,jsonb_build_object('number',n));
 return jsonb_build_object('ok',true,'id',d,'number',n); end $$;

create table public.support_tickets(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,contact_id uuid references public.contacts(id) on delete set null,subject text not null check(length(subject) between 1 and 220),description text check(length(description)<=5000),
 status text not null default 'open' check(status in ('open','waiting','resolved')),priority text not null default 'medium' check(priority in ('low','medium','high','urgent')),category text not null default 'general',assigned_to uuid references auth.users(id) on delete set null,created_by uuid default auth.uid() references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),resolved_at timestamptz);
create index support_tickets_idx on public.support_tickets(workspace_id,status,created_at desc);
create table public.ticket_replies(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,ticket_id uuid not null references public.support_tickets(id) on delete cascade,body text not null check(length(body) between 1 and 5000),kind text not null default 'note' check(kind in ('note','reply')),
 created_by uuid default auth.uid() references auth.users(id) on delete set null,created_at timestamptz not null default now());
create index ticket_replies_idx on public.ticket_replies(ticket_id,created_at);
create function public.wsm_ticket_defaults() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin new.resolved_at:=case when new.status='resolved' then coalesce(new.resolved_at,now()) end; if tg_op='UPDATE' then new.updated_at:=now(); end if; return new; end $$;
create trigger wsm_ticket_defaults before insert or update on public.support_tickets for each row execute function public.wsm_ticket_defaults();

create table public.wsm_notifications(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,user_id uuid not null references auth.users(id) on delete cascade,kind text not null,title text not null,view text not null default 'overview',entity_id uuid,read_at timestamptz,created_at timestamptz not null default now());
create index wsm_notifications_idx on public.wsm_notifications(user_id,workspace_id,created_at desc);
create function public.wsm_notify_assigned() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$ begin
 if new.assigned_to is not null and new.assigned_to is distinct from auth.uid() and (tg_op='INSERT' or new.assigned_to is distinct from old.assigned_to) and coalesce((select notify_assigned from public.user_preferences where user_id=new.assigned_to),true) then
  insert into public.wsm_notifications(workspace_id,user_id,kind,title,view,entity_id) values(new.workspace_id,new.assigned_to,'assigned',left(case when tg_table_name='tasks' then to_jsonb(new)->>'title' else to_jsonb(new)->>'subject' end,220),case when tg_table_name='tasks' then 'tasks' else 'support' end,new.id); end if; return null; end $$;
create trigger wsm_notify_assigned after insert or update on public.tasks for each row execute function public.wsm_notify_assigned();
create trigger wsm_notify_assigned after insert or update on public.support_tickets for each row execute function public.wsm_notify_assigned();

-- Automations create follow-up tasks. They never message customers. A failed automation is recorded and never blocks the save that started it.
create table public.automation_rules(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,name text not null check(length(name) between 1 and 120),event text not null check(event in ('contact_added','opportunity_stage','order_paid','ticket_opened')),
 stage text,task_title text not null check(length(task_title) between 1 and 200),days integer not null default 1 check(days between 0 and 365),priority text not null default 'medium' check(priority in ('low','medium','high','urgent')),assign_to uuid references auth.users(id) on delete set null,enabled boolean not null default true,created_by uuid default auth.uid() references auth.users(id) on delete set null,created_at timestamptz not null default now());
create table public.automation_runs(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,rule_id uuid not null references public.automation_rules(id) on delete cascade,task_id uuid references public.tasks(id) on delete set null,ok boolean not null,detail text,created_at timestamptz not null default now());
create index automation_runs_idx on public.automation_runs(workspace_id,created_at desc);
create function public.wsm_automate() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare r public.automation_rules; ev text; n jsonb:=to_jsonb(new); label text; tid uuid; begin
 ev:=case tg_table_name when 'contacts' then 'contact_added' when 'opportunities' then 'opportunity_stage' when 'orders' then 'order_paid' else 'ticket_opened' end;
 if not exists(select 1 from public.automation_rules where workspace_id=new.workspace_id and event=ev and enabled) or public.wsm_workspace_tier(new.workspace_id)<2 then return null; end if;
 -- {name} is the customer's name; without a customer, whatever best names the record.
 label:=coalesce(n->>'name',(select name from public.contacts where id=(n->>'contact_id')::uuid),n->>'title',n->>'subject','order '||(n->>'order_number'),'this order');
 for r in select * from public.automation_rules where workspace_id=new.workspace_id and event=ev and enabled and (ev<>'opportunity_stage' or stage is null or stage=n->>'stage') loop
  begin
   insert into public.tasks(workspace_id,contact_id,title,priority,due_at,assigned_to,category) values(new.workspace_id,case when tg_table_name='contacts' then new.id else (n->>'contact_id')::uuid end,left(replace(r.task_title,'{name}',label),220),r.priority,now()+make_interval(days=>r.days),(select user_id from public.workspace_members where workspace_id=new.workspace_id and user_id=r.assign_to),'automation') returning id into tid;
   insert into public.automation_runs(workspace_id,rule_id,task_id,ok) values(new.workspace_id,r.id,tid,true);
  exception when others then insert into public.automation_runs(workspace_id,rule_id,ok,detail) values(new.workspace_id,r.id,false,case when sqlerrm like 'PLAN_LIMIT_REACHED%' then 'The plan''s task limit was reached.' else 'The task could not be created.' end); end; end loop; return null; end $$;
create trigger wsm_automate after insert on public.contacts for each row execute function public.wsm_automate();
create trigger wsm_automate_new after insert on public.opportunities for each row execute function public.wsm_automate();
create trigger wsm_automate_stage after update on public.opportunities for each row when(old.stage is distinct from new.stage) execute function public.wsm_automate();
create trigger wsm_automate_paid after update on public.orders for each row when(old.status is distinct from new.status and new.status='paid') execute function public.wsm_automate();
create trigger wsm_automate after insert on public.support_tickets for each row execute function public.wsm_automate();

-- Totals for the dashboard, reports and insights, counted over every record. Amounts in different currencies stay apart.
create function public.wsm_summary(p_workspace uuid,p_actor uuid,p_timezone text default null) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$
declare tz text; d0 timestamptz; begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then return null; end if;
 tz:=(select timezone from public.workspaces where id=p_workspace); begin if p_timezone ~ '^[A-Za-z]' and now() at time zone p_timezone is not null then tz:=p_timezone; end if; exception when invalid_parameter_value then null; end; d0:=date_trunc('day',now() at time zone tz) at time zone tz;
 return jsonb_build_object('timezone',tz,
 'contacts',(select jsonb_build_object('total',count(*),'opted_in',count(*) filter(where consent_status='opted_in'),'opted_out',count(*) filter(where consent_status='opted_out'),'review',count(*) filter(where phone_key is null or consent_status='unknown'),'new_30d',count(*) filter(where created_at>now()-interval '30 days')) from public.contacts where workspace_id=p_workspace),
 'tasks',(select jsonb_build_object('total',count(*),'open',count(*) filter(where status in ('open','in_progress')),'overdue',count(*) filter(where status in ('open','in_progress') and due_at<now()),'today',count(*) filter(where status in ('open','in_progress') and due_at>=d0 and due_at<d0+interval '1 day'),'done',count(*) filter(where status='done')) from public.tasks where workspace_id=p_workspace),
 'products',(select count(*) from public.products where workspace_id=p_workspace),'low_stock',(select count(*) from public.products where workspace_id=p_workspace and track_stock and stock_quantity<=reorder_level),
 'tickets',(select jsonb_build_object('open',count(*) filter(where status='open'),'waiting',count(*) filter(where status='waiting'),'resolved',count(*) filter(where status='resolved')) from public.support_tickets where workspace_id=p_workspace),
 'stages',(select coalesce(jsonb_agg(jsonb_build_object('stage',stage,'currency',currency,'count',n,'value',v,'weighted',wv)),'[]') from (select stage,currency,count(*) n,sum(estimated_value) v,round(sum(estimated_value*probability/100.0),2) wv from public.opportunities where workspace_id=p_workspace group by 1,2) x),
 'orders',(select coalesce(jsonb_agg(jsonb_build_object('currency',currency,'count',n,'paid',paid,'unpaid',unpaid,'refunded',ref)),'[]') from (select currency,count(*) n,coalesce(sum(amount) filter(where status='paid'),0) paid,coalesce(sum(amount) filter(where status='pending' and fulfilment<>'cancelled'),0) unpaid,coalesce(sum(amount) filter(where status='refunded'),0) ref from public.orders where workspace_id=p_workspace group by 1) x),
 'months',(with g as (select g,to_char(g,'YYYY-MM') m from generate_series(date_trunc('month',now() at time zone tz)-interval '5 months',date_trunc('month',now() at time zone tz),interval '1 month') g),
   c as (select date_trunc('month',created_at at time zone tz) g,count(*) n from public.contacts where workspace_id=p_workspace and created_at>=(date_trunc('month',now() at time zone tz)-interval '5 months') at time zone tz group by 1),
   o as (select date_trunc('month',closed_at at time zone tz) g,count(*) filter(where stage='won') w,count(*) filter(where stage='lost') l from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at>=(date_trunc('month',now() at time zone tz)-interval '5 months') at time zone tz group by 1)
   select jsonb_agg(jsonb_build_object('month',g.m,'contacts',coalesce(c.n,0),'won',coalesce(o.w,0),'lost',coalesce(o.l,0)) order by g.m) from g left join c on c.g=g.g left join o on o.g=g.g),
 'sources',(select coalesce(jsonb_agg(jsonb_build_object('source',s,'contacts',n,'won',w)),'[]') from (select coalesce(nullif(source,''),'not recorded') s,count(*) n,count(*) filter(where stage='won') w from public.contacts where workspace_id=p_workspace group by 1 order by 2 desc limit 8) x),
 'stalled',(select coalesce(jsonb_agg(x),'[]') from (select o.id,o.title,o.stage,o.estimated_value value,o.currency,o.updated_at,c.name contact_name from public.opportunities o left join public.contacts c on c.id=o.contact_id where o.workspace_id=p_workspace and o.stage not in ('won','lost') and o.updated_at<now()-interval '14 days' order by o.estimated_value desc limit 10) x),
 'quiet',(select coalesce(jsonb_agg(x),'[]') from (select id,name,last_contact_at from public.contacts where workspace_id=p_workspace and stage not in ('won','lost') and coalesce(last_contact_at,created_at)<now()-interval '30 days' order by coalesce(last_contact_at,created_at) limit 10) x),
 'recent',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select 'contact' kind,name label,created_at at from public.contacts where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'opportunity',title,created_at from public.opportunities where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'task',title,created_at from public.tasks where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'order','Order '||coalesce(order_number::text,''),created_at from public.orders where workspace_id=p_workspace order by created_at desc limit 5)) u order by at desc limit 6) x)); end $$;

-- Public shop page: active, chosen products only. No customer, stock or team information.
create function public.wsm_store(p_slug text) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$ select jsonb_build_object('name',w.name,'intro',w.store_intro,'phone',regexp_replace(coalesce(w.phone,''),'\D','','g'),'products',(select coalesce(jsonb_agg(jsonb_build_object('name',p.name,'description',left(p.description,400),'price',p.price,'currency',p.currency,'category',p.category,'available',not p.track_stock or p.stock_quantity>0) order by p.name),'[]') from (select * from public.products where workspace_id=w.id and status='active' and show_in_store order by name limit 200) p)) from public.workspaces w where w.store_slug=p_slug and w.store_enabled $$;

insert into public.wsm_role_permissions(resource,role,can_write,can_delete) select x.n,role,true,can_delete from public.wsm_role_permissions r join (values('order_items','orders'),('stock_movements','products'),('support_tickets','tasks'),('ticket_replies','tasks')) x(n,src) on r.resource=x.src;
insert into public.wsm_role_permissions(resource,role,can_write,can_delete) select 'wsm_documents',x,true,x in ('owner','admin') from unnest(array['owner','admin','manager','sales','finance']) x union all select 'automation_rules',x,true,true from unnest(array['owner','admin','manager']) x;
create or replace function public.wsm_guard_links() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare n jsonb:=to_jsonb(new); o jsonb:=case when tg_op='UPDATE' then to_jsonb(old) else '{}'::jsonb end; c record; ok boolean; begin
 if tg_op='UPDATE' and new.workspace_id is distinct from old.workspace_id then raise exception 'A record cannot be moved to another workspace.' using errcode='42501'; end if;
 for c in select * from (values('contact_id','contacts'),('product_id','products'),('conversation_id','conversations'),('order_id','orders'),('ticket_id','support_tickets')) v(col,tbl) loop
  if n->>c.col is not null and n->>c.col is distinct from o->>c.col then execute format('select exists(select 1 from public.%I where id=$1 and workspace_id=$2)',c.tbl) into ok using (n->>c.col)::uuid,new.workspace_id;
   if not ok then raise exception 'The linked record is not in this workspace.' using errcode='23514'; end if; end if; end loop;
 for c in select unnest(array['owner_user_id','assigned_to','assign_to']) col loop
  if n->>c.col is not null and n->>c.col is distinct from o->>c.col and not exists(select 1 from public.workspace_members where workspace_id=new.workspace_id and user_id=(n->>c.col)::uuid) then raise exception 'That person is not in this workspace.' using errcode='23514'; end if; end loop;
 return new; end $$;
do $$ declare t text; begin
 foreach t in array array['order_items','stock_movements','wsm_documents','support_tickets','ticket_replies','automation_rules','automation_runs'] loop
  execute format('alter table public.%I enable row level security',t); execute format('revoke all on public.%I from public,anon,authenticated',t); execute format('grant all on public.%I to service_role',t); execute format('grant select on public.%I to authenticated',t);
  execute format('create policy %I on public.%I for select to authenticated using(public.is_workspace_member(workspace_id))',t||'_select',t); end loop;
 foreach t in array array['order_items','stock_movements','wsm_documents','support_tickets','ticket_replies','automation_rules'] loop execute format('create trigger wsm_guard_links before insert or update on public.%I for each row execute function public.wsm_guard_links()',t); end loop;
 -- Items, stock and documents change only through the functions above, so totals, balances and numbers always agree.
 foreach t in array array['support_tickets','ticket_replies','automation_rules'] loop execute format('grant insert,update,delete on public.%I to authenticated',t);
  execute format('create policy %I on public.%I for insert to authenticated with check(public.wsm_can(workspace_id,%L,''write''))',t||'_insert',t,t); execute format('create policy %I on public.%I for update to authenticated using(public.wsm_can(workspace_id,%L,''write'')) with check(public.wsm_can(workspace_id,%L,''write''))',t||'_update',t,t,t); execute format('create policy %I on public.%I for delete to authenticated using(public.wsm_can(workspace_id,%L,''delete''))',t||'_delete',t,t); end loop; end $$;
alter table public.wsm_counters enable row level security; alter table public.wsm_notifications enable row level security; revoke all on public.wsm_counters,public.wsm_notifications from public,anon,authenticated; grant all on public.wsm_counters,public.wsm_notifications to service_role;
grant select,update(read_at) on public.wsm_notifications to authenticated; create policy own_notifications on public.wsm_notifications for select to authenticated using(user_id=auth.uid() and public.is_workspace_member(workspace_id)); create policy own_notifications_read on public.wsm_notifications for update to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
-- Stock can no longer be typed over by hand: every change leaves a movement behind.
create function public.wsm_guard_stock() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin if current_user='authenticated' and (case when tg_op='INSERT' then new.stock_quantity<>0 else new.stock_quantity is distinct from old.stock_quantity end) then raise exception 'Change stock with a stock adjustment.' using errcode='42501'; end if; return new; end $$;
create trigger wsm_guard_stock before insert or update on public.products for each row execute function public.wsm_guard_stock();
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_next_number','wsm_member_can','wsm_move_stock','wsm_adjust_stock','wsm_create_customer_order','wsm_update_customer_order','wsm_issue_document','wsm_ticket_defaults','wsm_notify_assigned','wsm_automate','wsm_summary','wsm_store','wsm_guard_stock')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
commit;
