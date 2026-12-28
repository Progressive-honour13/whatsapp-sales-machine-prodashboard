-- Real money records: every payment and refund on an order, invoices with a due date, quotations that are not orders, and reports for any period.
begin;
create table public.wsm_payments(id uuid primary key default gen_random_uuid(),workspace_id uuid not null references public.workspaces(id) on delete cascade,
 -- An order that carries payments cannot be deleted. Deleting the whole workspace still removes both.
 order_id uuid not null references public.orders(id),kind text not null default 'payment' check(kind in ('payment','refund')),status text not null default 'recorded' check(status in ('recorded','confirmed','void')),
 amount numeric(14,2) not null check(amount>0),currency text not null,method text not null check(method in ('cash','transfer','card','pos','mobile_money','cheque','other','earlier')),reference text check(length(reference)<=120),note text check(length(note)<=500),received_at timestamptz not null,
 recorded_by uuid references auth.users(id) on delete set null,confirmed_by uuid references auth.users(id) on delete set null,confirmed_at timestamptz,voided_by uuid references auth.users(id) on delete set null,voided_at timestamptz,void_reason text check(length(void_reason)<=300),created_at timestamptz not null default now(),
 check((status='confirmed')<=(confirmed_at is not null)),check((status='void')<=(voided_at is not null)));
create index wsm_payments_ws_idx on public.wsm_payments(workspace_id,created_at desc);create index wsm_payments_order_idx on public.wsm_payments(order_id);create index wsm_payments_received_idx on public.wsm_payments(workspace_id,received_at desc) where status='confirmed';
create unique index wsm_payments_no_twin on public.wsm_payments(order_id,kind,lower(btrim(reference))) where status<>'void' and btrim(coalesce(reference,''))<>'';
-- Orders already marked paid or refunded keep their figures: one record each, marked as an earlier record. The orders themselves are not changed.
insert into public.wsm_payments(workspace_id,order_id,kind,status,amount,currency,method,note,received_at,recorded_by,confirmed_at) select workspace_id,id,'payment','confirmed',amount,currency,'earlier','Marked as paid before payments were recorded one by one',coalesce(paid_at,created_at),created_by,now() from public.orders where status in ('paid','refunded') and amount>0;
insert into public.wsm_payments(workspace_id,order_id,kind,status,amount,currency,method,note,received_at,recorded_by,confirmed_at) select workspace_id,id,'refund','confirmed',amount,currency,'earlier','Marked as refunded before payments were recorded one by one',updated_at,created_by,now() from public.orders where status='refunded' and amount>0;

alter table public.wsm_documents add column due_on date,add column valid_until date;
alter table public.wsm_documents drop constraint wsm_documents_status_check,add constraint wsm_documents_status_check check(status in ('issued','void','accepted','declined') and (kind='quotation' or status in ('issued','void')));
create index wsm_documents_order_idx on public.wsm_documents(order_id,kind);

create function public.wsm_order_money(p_order uuid) returns jsonb language sql stable security definer set search_path=pg_catalog,public as $$ select jsonb_build_object('received',p,'refunded',r,'net',p-r,'waiting',w,'due',greatest(o.amount-(p-r),0)) from public.orders o,lateral(select coalesce(sum(amount) filter(where kind='payment' and status='confirmed'),0) p,coalesce(sum(amount) filter(where kind='refund' and status='confirmed'),0) r,coalesce(sum(amount) filter(where kind='payment' and status='recorded'),0) w from public.wsm_payments where order_id=o.id) x where o.id=p_order $$;
-- An order's payment state always follows its confirmed money.
create function public.wsm_settle_order(p_order uuid) returns void language plpgsql security definer set search_path=pg_catalog,public as $$ declare o public.orders; b jsonb; s text; begin
 select * into o from public.orders where id=p_order; b:=public.wsm_order_money(p_order);
 s:=case when (b->>'received')::numeric>0 and (b->>'net')::numeric<=0 then 'refunded' when (b->>'net')::numeric>0 and (b->>'due')::numeric=0 then 'paid' when o.status in ('paid','refunded') then 'pending' else o.status end;
 update public.orders set status=s,paid_at=case when s='paid' then (select max(received_at) from public.wsm_payments where order_id=o.id and kind='payment' and status='confirmed') when s='refunded' then paid_at end,updated_at=now() where id=o.id; end $$;
create function public.wsm_record_payment(p_workspace uuid,p_actor uuid,p_order uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$
declare o public.orders; b jsonb; k text:=coalesce(p->>'kind','payment'); a numeric:=round((p->>'amount')::numeric,2); sure boolean:=coalesce((p->>'confirmed')::boolean,false); at timestamptz:=coalesce((p->>'received_at')::timestamptz,now()); ref text:=nullif(btrim(p->>'reference'),''); i uuid; other bigint; begin
 if not public.wsm_member_can(p_workspace,p_actor,'wsm_payments','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if (sure or k='refund') and not public.wsm_member_can(p_workspace,p_actor,'wsm_payments','delete') then return jsonb_build_object('ok',false,'code','PAYMENT_RIGHT_REQUIRED'); end if;
 select * into o from public.orders where id=p_order and workspace_id=p_workspace for update; if not found then return jsonb_build_object('ok',false,'code','ORDER_NOT_FOUND'); end if;
 if a is null or a<=0 then return jsonb_build_object('ok',false,'code','AMOUNT_REQUIRED'); end if; if at>now()+interval '1 day' then return jsonb_build_object('ok',false,'code','DATE_IN_FUTURE'); end if;
 b:=public.wsm_order_money(o.id);
 if k='payment' then if o.fulfilment='cancelled' then return jsonb_build_object('ok',false,'code','ORDER_CANCELLED'); end if;
  if a>(b->>'due')::numeric-(b->>'waiting')::numeric then return jsonb_build_object('ok',false,'code','PAYMENT_TOO_LARGE','available',greatest((b->>'due')::numeric-(b->>'waiting')::numeric,0),'currency',o.currency); end if;
 elsif a>(b->>'net')::numeric then return jsonb_build_object('ok',false,'code','REFUND_TOO_LARGE','available',greatest((b->>'net')::numeric,0),'currency',o.currency); end if;
 begin insert into public.wsm_payments(workspace_id,order_id,kind,status,amount,currency,method,reference,note,received_at,recorded_by,confirmed_by,confirmed_at) values(p_workspace,o.id,k,case when sure or k='refund' then 'confirmed' else 'recorded' end,a,o.currency,p->>'method',ref,nullif(btrim(p->>'note'),''),at,p_actor,case when sure or k='refund' then p_actor end,case when sure or k='refund' then now() end) returning id into i;
 exception when unique_violation then return jsonb_build_object('ok',false,'code','PAYMENT_EXISTS'); end;
 select x.order_number into other from public.wsm_payments y join public.orders x on x.id=y.order_id where y.workspace_id=p_workspace and y.order_id<>o.id and y.status<>'void' and ref is not null and lower(btrim(y.reference))=lower(ref) limit 1;
 perform public.wsm_settle_order(o.id); insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,case when k='refund' then 'refund.recorded' when sure then 'payment.confirmed' else 'payment.recorded' end,'wsm_payments',i::text,jsonb_build_object('order',o.order_number,'amount',a,'currency',o.currency));
 return jsonb_build_object('ok',true,'id',i,'same_reference_on',other,'money',public.wsm_order_money(o.id)); end $$;
create function public.wsm_decide_payment(p_workspace uuid,p_actor uuid,p_payment uuid,p_action text,p_reason text default null) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare y public.wsm_payments; b jsonb; oid uuid; begin
 if not public.wsm_member_can(p_workspace,p_actor,'wsm_payments','delete') then return jsonb_build_object('ok',false,'code','PAYMENT_RIGHT_REQUIRED'); end if;
 select order_id into oid from public.wsm_payments where id=p_payment and workspace_id=p_workspace; if oid is null then return jsonb_build_object('ok',false,'code','PAYMENT_NOT_FOUND'); end if;
 perform 1 from public.orders where id=oid for update; select * into y from public.wsm_payments where id=p_payment for update; b:=public.wsm_order_money(oid);
 if p_action='confirm' then if y.status<>'recorded' then return jsonb_build_object('ok',false,'code','PAYMENT_DECIDED'); end if; if y.amount>(b->>'due')::numeric then return jsonb_build_object('ok',false,'code','PAYMENT_TOO_LARGE','available',b->'due','currency',y.currency); end if;
  update public.wsm_payments set status='confirmed',confirmed_by=p_actor,confirmed_at=now() where id=y.id;
 elsif p_action='void' then if y.status='void' then return jsonb_build_object('ok',false,'code','PAYMENT_DECIDED'); end if; if nullif(btrim(p_reason),'') is null then return jsonb_build_object('ok',false,'code','REASON_REQUIRED'); end if;
  if y.kind='payment' and y.status='confirmed' and (b->>'net')::numeric-y.amount<0 then return jsonb_build_object('ok',false,'code','REFUND_FIRST'); end if;
  if y.kind='refund' and y.amount>(b->>'due')::numeric then return jsonb_build_object('ok',false,'code','PAYMENT_TOO_LARGE','available',b->'due','currency',y.currency); end if;
  update public.wsm_payments set status='void',voided_by=p_actor,voided_at=now(),void_reason=left(btrim(p_reason),300) where id=y.id;
 else return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
 perform public.wsm_settle_order(oid); insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'payment.'||case p_action when 'void' then 'voided' else 'confirmed' end,'wsm_payments',y.id::text,jsonb_build_object('amount',y.amount,'currency',y.currency)); return jsonb_build_object('ok',true,'money',public.wsm_order_money(oid)); end $$;

-- What customers owe: orders with a valid invoice that are not fully paid. Two invoices for one order count once, and the earliest due date decides.
create function public.wsm_owed(p_workspace uuid,p_timezone text default null) returns table(order_id uuid,order_number bigint,contact_id uuid,contact_name text,currency text,total numeric,paid numeric,due numeric,number text,document_id uuid,issued_at timestamptz,due_on date,late integer) language sql stable security definer set search_path=pg_catalog,public as $$
 select o.id,o.order_number,o.contact_id,c.name,o.currency,o.amount,b.net,o.amount-b.net,d.number,d.id,d.created_at,d.due_on,greatest(0,(now() at time zone coalesce(p_timezone,'UTC'))::date-d.due_on)
 from public.orders o join lateral (select number,id,created_at,due_on from public.wsm_documents where order_id=o.id and kind='invoice' and status='issued' order by due_on nulls last,created_at limit 1) d on true
 left join lateral (select coalesce(sum(case when kind='payment' then amount else -amount end),0) net from public.wsm_payments where order_id=o.id and status='confirmed') b on true left join public.contacts c on c.id=o.contact_id
 where o.workspace_id=p_workspace and o.fulfilment<>'cancelled' and o.status not in ('cancelled','refunded') and o.amount>b.net $$;
create function public.wsm_receivables(p_workspace uuid,p_actor uuid,p_timezone text default null) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then return null; end if;
 return jsonb_build_object('totals',(select coalesce(jsonb_agg(x order by currency),'[]') from (select currency,count(*) n,sum(due) due,coalesce(sum(due) filter(where late=0),0) not_late,coalesce(sum(due) filter(where late between 1 and 30),0) d30,coalesce(sum(due) filter(where late between 31 and 60),0) d60,coalesce(sum(due) filter(where late>60),0) older from public.wsm_owed(p_workspace,p_timezone) group by 1) x),
  'data',(select coalesce(jsonb_agg(x),'[]') from (select * from public.wsm_owed(p_workspace,p_timezone) order by late desc,due_on nulls last,issued_at limit 200) x)); end $$;

-- A quotation is an offer. It takes nothing out of stock and is not an order until the customer accepts it.
create function public.wsm_create_quotation(p_workspace uuid,p_actor uuid,p jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare it jsonb; items jsonb:='[]'; sub numeric:=0; line numeric; total numeric; cur text; w public.workspaces; c public.contacts; n text; d uuid; begin
 if not public.wsm_member_can(p_workspace,p_actor,'wsm_documents','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if jsonb_typeof(p->'items')<>'array' or jsonb_array_length(p->'items') not between 1 and 100 then return jsonb_build_object('ok',false,'code','ITEMS_REQUIRED'); end if;
 select * into w from public.workspaces where id=p_workspace; cur:=coalesce(p->>'currency',w.currency);
 if p->>'contact_id' is not null then select * into c from public.contacts where id=(p->>'contact_id')::uuid and workspace_id=p_workspace; if not found then return jsonb_build_object('ok',false,'code','CONTACT_NOT_FOUND'); end if; end if;
 for it in select * from jsonb_array_elements(p->'items') loop
  if it->>'product_id' is not null and not exists(select 1 from public.products where id=(it->>'product_id')::uuid and workspace_id=p_workspace) then return jsonb_build_object('ok',false,'code','PRODUCT_NOT_FOUND'); end if;
  line:=round((it->>'quantity')::numeric*(it->>'unit_price')::numeric,2); sub:=sub+line; items:=items||jsonb_build_object('product_id',it->'product_id','name',it->>'name','quantity',(it->>'quantity')::numeric,'unit_price',(it->>'unit_price')::numeric,'total',line); end loop;
 total:=sub-coalesce((p->>'discount')::numeric,0)+coalesce((p->>'tax')::numeric,0); if total<0 then return jsonb_build_object('ok',false,'code','DISCOUNT_TOO_LARGE'); end if;
 n:='QUO-'||lpad(public.wsm_next_number(p_workspace,'quotation')::text,5,'0');
 insert into public.wsm_documents(workspace_id,kind,number,contact_id,amount,currency,created_by,valid_until,content) values(p_workspace,'quotation',n,c.id,total,cur,p_actor,(p->>'valid_until')::date,jsonb_build_object('seller',jsonb_build_object('name',w.name,'phone',w.phone,'address',w.address),'buyer',jsonb_build_object('name',c.name,'organisation',c.organisation,'phone',c.phone_e164,'email',c.email),'items',items,'discount',coalesce((p->>'discount')::numeric,0),'tax',coalesce((p->>'tax')::numeric,0),'total',total,'note',left(p->>'notes',1000))) returning id into d;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'document.issued','wsm_documents',d::text,jsonb_build_object('number',n)); return jsonb_build_object('ok',true,'id',d,'number',n,'amount',total,'currency',cur); end $$;
create function public.wsm_decide_quotation(p_workspace uuid,p_actor uuid,p_document uuid,p_accept boolean) returns jsonb language plpgsql security definer set search_path=pg_catalog,public as $$ declare d public.wsm_documents; r jsonb; begin
 if not public.wsm_member_can(p_workspace,p_actor,'wsm_documents','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 select * into d from public.wsm_documents where id=p_document and workspace_id=p_workspace and kind='quotation' for update; if not found then return jsonb_build_object('ok',false,'code','QUOTATION_NOT_FOUND'); end if;
 if d.status<>'issued' then return jsonb_build_object('ok',false,'code','QUOTATION_DECIDED'); end if;
 if p_accept and d.order_id is null then
  r:=public.wsm_create_customer_order(p_workspace,p_actor,jsonb_build_object('contact_id',d.contact_id,'currency',d.currency,'discount',d.content->'discount','tax',d.content->'tax','notes','From quotation '||d.number,'source','quotation','items',(select jsonb_agg(i||jsonb_build_object('product_id',(select id from public.products where id=(i->>'product_id')::uuid and workspace_id=p_workspace))) from jsonb_array_elements(d.content->'items') i)));
  if not (r->>'ok')::boolean then return r; end if; end if;
 update public.wsm_documents set status=case when p_accept then 'accepted' else 'declined' end,order_id=coalesce(order_id,(r->>'id')::uuid) where id=d.id;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'quotation.'||case when p_accept then 'accepted' else 'declined' end,'wsm_documents',d.id::text,jsonb_build_object('number',d.number));
 return jsonb_build_object('ok',true,'order_id',coalesce(d.order_id,(r->>'id')::uuid),'order_number',r->'order_number'); end $$;

-- Everything that happened between two dates, counted from saved records in the reader's own time zone.
create function public.wsm_report(p_workspace uuid,p_actor uuid,p_from date,p_to date,p_timezone text default null) returns jsonb language plpgsql stable security definer set search_path=pg_catalog,public as $$ declare tz text; a timestamptz; b timestamptz; begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then return null; end if;
 tz:=(select timezone from public.workspaces where id=p_workspace); begin if p_timezone ~ '^[A-Za-z]' and now() at time zone p_timezone is not null then tz:=p_timezone; end if; exception when invalid_parameter_value then null; end;
 a:=p_from::timestamp at time zone tz; b:=(p_to+1)::timestamp at time zone tz;
 return jsonb_build_object('from',p_from,'to',p_to,'timezone',tz,
 'leads',(select count(*) from public.contacts where workspace_id=p_workspace and created_at>=a and created_at<b),
 'sources',(select coalesce(jsonb_agg(x),'[]') from (select coalesce(nullif(source,''),'not recorded') source,count(*) n from public.contacts where workspace_id=p_workspace and created_at>=a and created_at<b group by 1 order by 2 desc,1 limit 10) x),
 'opportunities',jsonb_build_object('added',(select count(*) from public.opportunities where workspace_id=p_workspace and created_at>=a and created_at<b),'won',(select count(*) from public.opportunities where workspace_id=p_workspace and stage='won' and closed_at>=a and closed_at<b),'lost',(select count(*) from public.opportunities where workspace_id=p_workspace and stage='lost' and closed_at>=a and closed_at<b)),
 'won',(select coalesce(jsonb_agg(x order by currency),'[]') from (select currency,count(*) n,sum(estimated_value) value from public.opportunities where workspace_id=p_workspace and stage='won' and closed_at>=a and closed_at<b group by 1) x),
 'orders',(select coalesce(jsonb_agg(x order by currency),'[]') from (select currency,count(*) n,sum(amount) value from public.orders where workspace_id=p_workspace and fulfilment<>'cancelled' and status<>'cancelled' and created_at>=a and created_at<b group by 1) x),
 'cancelled_orders',(select count(*) from public.orders where workspace_id=p_workspace and (fulfilment='cancelled' or status='cancelled') and created_at>=a and created_at<b),
 'invoiced',(select coalesce(jsonb_agg(x order by currency),'[]') from (select currency,count(*) n,sum(amount) value from public.wsm_documents where workspace_id=p_workspace and kind='invoice' and status='issued' and created_at>=a and created_at<b group by 1) x),
 'money',(select coalesce(jsonb_agg(x order by currency),'[]') from (select currency,count(*) filter(where kind='payment') n,coalesce(sum(amount) filter(where kind='payment'),0) received,coalesce(sum(amount) filter(where kind='refund'),0) refunded,sum(case when kind='payment' then amount else -amount end) net from public.wsm_payments where workspace_id=p_workspace and status='confirmed' and received_at>=a and received_at<b group by 1) x),
 'methods',(select coalesce(jsonb_agg(x order by currency,value desc),'[]') from (select currency,method,count(*) n,sum(amount) value from public.wsm_payments where workspace_id=p_workspace and kind='payment' and status='confirmed' and received_at>=a and received_at<b group by 1,2) x),
 'products',(select coalesce(jsonb_agg(x),'[]') from (select i.name,o.currency,sum(i.quantity) quantity,sum(round(i.quantity*i.unit_price,2)) value from public.order_items i join public.orders o on o.id=i.order_id where o.workspace_id=p_workspace and o.fulfilment<>'cancelled' and o.status<>'cancelled' and o.created_at>=a and o.created_at<b group by 1,2 order by 4 desc,1 limit 10) x),
 'tasks',jsonb_build_object('added',(select count(*) from public.tasks where workspace_id=p_workspace and created_at>=a and created_at<b),'done',(select count(*) from public.tasks where workspace_id=p_workspace and status='done' and completed_at>=a and completed_at<b)),
 'tickets',jsonb_build_object('opened',(select count(*) from public.support_tickets where workspace_id=p_workspace and created_at>=a and created_at<b),'resolved',(select count(*) from public.support_tickets where workspace_id=p_workspace and status='resolved' and resolved_at>=a and resolved_at<b)),
 'messages',(select jsonb_build_object('received',count(*) filter(where direction='inbound'),'sent',count(*) filter(where direction='outbound' and coalesce(delivery_status,'')<>'failed')) from public.messages where workspace_id=p_workspace and created_at>=a and created_at<b),
 'people',(select coalesce(jsonb_agg(x),'[]') from (select m.user_id,(select count(*) from public.opportunities where workspace_id=p_workspace and owner_user_id=m.user_id and stage='won' and closed_at>=a and closed_at<b) won,(select count(*) from public.opportunities where workspace_id=p_workspace and owner_user_id=m.user_id and stage='lost' and closed_at>=a and closed_at<b) lost,
  (select coalesce(jsonb_agg(y order by currency),'[]') from (select currency,sum(estimated_value) value from public.opportunities where workspace_id=p_workspace and owner_user_id=m.user_id and stage='won' and closed_at>=a and closed_at<b group by 1) y) value,(select count(*) from public.tasks where workspace_id=p_workspace and assigned_to=m.user_id and status='done' and completed_at>=a and completed_at<b) tasks_done from public.workspace_members m where m.workspace_id=p_workspace order by 2 desc,5 desc,1 limit 100) x)); end $$;

drop function public.wsm_issue_document(uuid,uuid,uuid,text,text);
CREATE OR REPLACE FUNCTION public.wsm_list(p_workspace uuid, p_table text, p_q text DEFAULT NULL::text, p_filters jsonb DEFAULT '{}'::jsonb, p_sort text DEFAULT NULL::text, p_limit integer DEFAULT 50, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare cols text[]; sorts jsonb; w text:='t.workspace_id=$1'; f record; ord text; total bigint; rows jsonb; pat text; extra text:=''; begin
 cols:=case p_table when 'contacts' then array['name','phone_e164','email','organisation','source','tags'] when 'opportunities' then array['title','notes','source'] when 'tasks' then array['title','details','category'] when 'products' then array['name','sku','category','description']
  when 'message_templates' then array['name','category','body'] when 'orders' then array['order_number','notes'] when 'support_tickets' then array['subject','description'] when 'wsm_documents' then array['number'] when 'audit_events' then array['action','entity_type'] when 'stock_movements' then array['reason'] when 'wsm_payments' then array['reference','note'] end;
 if cols is null then raise exception 'Unknown list'; end if;
 for f in select key,value from jsonb_each_text(coalesce(p_filters,'{}')) loop
  if f.key='due' and p_table='tasks' then w:=w||case f.value when 'overdue' then ' and t.due_at<now() and t.status in (''open'',''in_progress'')' when 'open' then ' and t.status in (''open'',''in_progress'')' when 'week' then ' and t.due_at between now() and now()+interval ''7 days'' and t.status in (''open'',''in_progress'')' else '' end;
  elsif f.key='tag' and p_table='contacts' then w:=w||format(' and t.tags @> array[%L]::text[]',lower(btrim(f.value)));
  elsif f.key='quiet' and p_table='contacts' and f.value ~ '^[0-9]{1,3}$' then w:=w||format(' and coalesce(t.last_contact_at,t.created_at)<now()-make_interval(days=>%s)',f.value);
  elsif f.key='added' and p_table='contacts' and f.value ~ '^[0-9]{1,3}$' then w:=w||format(' and t.created_at>=now()-make_interval(days=>%s)',f.value);
  elsif f.key ~ '^cf_[0-9a-f-]{36}$' and p_table='contacts' then w:=w||format(' and lower(t.custom->>%L)=lower(%L)',substr(f.key,4),f.value);
  elsif f.key='low' and p_table='products' then w:=w||' and t.track_stock and t.stock_quantity<=t.reorder_level';
  elsif f.key='active' and p_table='opportunities' then w:=w||' and t.stage not in (''won'',''lost'')';
  elsif f.key in ('stage','status','priority','category','consent_status','source','contact_id','assigned_to','owner_user_id','product_id','kind','fulfilment','contact_type','track_stock','entity_type','order_id','method','currency') and exists(select 1 from pg_attribute where attrelid=('public.'||p_table)::regclass and attname=f.key and not attisdropped) then w:=w||format(' and t.%I::text=%L',f.key,f.value); end if; end loop;
 if nullif(btrim(p_q),'') is not null then pat:='%'||replace(replace(replace(btrim(left(p_q,100)),'\','\\'),'%','\%'),'_','\_')||'%';
  w:=w||' and ('||(select string_agg(format('t.%I::text ilike $2',c),' or ') from unnest(cols) c)||case when p_table='contacts' and p_q !~ '[^0-9+() .-]' and length(ltrim(regexp_replace(p_q,'\D','','g'),'0'))>=4 then format(' or t.phone_key like %L','%'||ltrim(regexp_replace(p_q,'\D','','g'),'0')||'%') else '' end
   ||case when p_table in ('opportunities','tasks','orders','support_tickets','wsm_documents') then ' or t.contact_id in (select c.id from public.contacts c where c.workspace_id=$1 and c.name ilike $2)' else '' end||case when p_table='wsm_payments' then ' or t.order_id in (select o.id from public.orders o left join public.contacts c on c.id=o.contact_id where o.workspace_id=$1 and (c.name ilike $2 or o.order_number::text ilike $2))' else '' end||')'; end if;
 ord:=case coalesce(p_sort,'') when 'name' then case when p_table in ('contacts','products','message_templates') then 'lower(t.name)' end when 'due' then case when p_table='tasks' then 't.due_at asc nulls last' end when 'value' then case when p_table in ('contacts','opportunities') then 't.estimated_value desc' end when 'oldest' then 't.created_at asc' end;
 extra:=case when p_table in ('opportunities','tasks','orders','support_tickets','wsm_documents') then '||jsonb_build_object(''contact_name'',(select name from public.contacts c where c.id=t.contact_id))' else '' end||case when p_table in ('opportunities','stock_movements') then '||jsonb_build_object(''product_name'',(select name from public.products p where p.id=t.product_id))' else '' end;
 if p_table='wsm_payments' then extra:=extra||'||(select jsonb_build_object(''order_number'',o.order_number,''contact_name'',(select name from public.contacts c where c.id=o.contact_id)) from public.orders o where o.id=t.order_id)'; end if;
 execute 'select count(*) from public.'||quote_ident(p_table)||' t where '||w into total using p_workspace,pat;
 execute 'select coalesce(jsonb_agg(r),''[]'') from (select to_jsonb(t)'||extra||' r from public.'||quote_ident(p_table)||' t where '||w||' order by '||coalesce(ord,case when p_table='wsm_payments' then 't.received_at desc,t.created_at desc' else 't.created_at desc' end)||',t.id limit '||least(greatest(p_limit,1),500)||' offset '||greatest(p_offset,0)||') x' into rows using p_workspace,pat;
 return jsonb_build_object('total',total,'data',rows); end $function$
;

CREATE OR REPLACE FUNCTION public.wsm_find_duplicates(p_workspace uuid, p_phone text, p_email text, p_except uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO 'pg_catalog', 'public'
AS $function$
 select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',name,'phone_e164',phone_e164,'email',email,'stage',stage) order by created_at),'[]') from (select c.* from public.contacts c where c.workspace_id=p_workspace and c.id is distinct from p_except
 and (c.phone_key=(select public.wsm_phone_key(p_phone,(select country from public.workspaces where id=p_workspace))) or (c.email<>'' and lower(c.email)=(select lower(nullif(btrim(p_email),''))))) order by created_at limit 10) c $function$
;

CREATE OR REPLACE FUNCTION public.wsm_update_customer_order(p_workspace uuid, p_actor uuid, p_order uuid, p_status text, p_fulfilment text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare b jsonb; full_right boolean; o public.orders; it record; mv jsonb; begin
 if not public.wsm_member_can(p_workspace,p_actor,'orders','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 select * into o from public.orders where id=p_order and workspace_id=p_workspace for update; if not found then return jsonb_build_object('ok',false,'code','ORDER_NOT_FOUND'); end if;
 if p_status is not null and p_status not in ('pending','paid','failed','refunded','cancelled') or p_fulfilment is not null and p_fulfilment not in ('new','processing','shipped','completed','cancelled') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
 if o.fulfilment='cancelled' and coalesce(p_fulfilment,'cancelled')<>'cancelled' then return jsonb_build_object('ok',false,'code','ORDER_CANCELLED'); end if;
 if p_fulfilment='cancelled' and o.fulfilment<>'cancelled' then for it in select product_id,quantity from public.order_items where order_id=o.id and product_id is not null loop perform public.wsm_move_stock(p_workspace,p_actor,it.product_id,it.quantity,'Order '||coalesce(o.order_number,0)||' cancelled',o.id); end loop; end if;
 -- "Paid" and "refunded" are results of recorded money, so choosing them writes the matching record first.
 if p_status is not null and p_status is distinct from o.status then
  full_right:=public.wsm_member_can(p_workspace,p_actor,'wsm_payments','delete'); b:=public.wsm_order_money(o.id);
  if p_status in ('paid','refunded') or (b->>'net')::numeric<>0 then if not full_right then return jsonb_build_object('ok',false,'code','PAYMENT_RIGHT_REQUIRED'); end if; end if;
  if p_status='paid' and (b->>'due')::numeric>0 then insert into public.wsm_payments(workspace_id,order_id,kind,status,amount,currency,method,note,received_at,recorded_by,confirmed_by,confirmed_at) values(p_workspace,o.id,'payment','confirmed',(b->>'due')::numeric,o.currency,'other','Marked as paid',now(),p_actor,p_actor,now());
  elsif p_status='refunded' then if (b->>'net')::numeric<=0 then return jsonb_build_object('ok',false,'code','NOTHING_TO_REFUND'); end if; insert into public.wsm_payments(workspace_id,order_id,kind,status,amount,currency,method,note,received_at,recorded_by,confirmed_by,confirmed_at) values(p_workspace,o.id,'refund','confirmed',(b->>'net')::numeric,o.currency,'other','Marked as refunded',now(),p_actor,p_actor,now());
  elsif p_status in ('pending','failed','cancelled') then update public.wsm_payments set status='void',void_reason='The order was marked as not paid',voided_by=p_actor,voided_at=now() where order_id=o.id and status='confirmed'; end if; end if;
 update public.orders set status=coalesce(p_status,status),fulfilment=coalesce(p_fulfilment,fulfilment),paid_at=case when p_status='paid' then coalesce(paid_at,now()) when p_status is not null and p_status<>'refunded' then null else paid_at end,updated_at=now() where id=o.id;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'order.updated','orders',o.id::text,jsonb_strip_nulls(jsonb_build_object('payment',p_status,'fulfilment',p_fulfilment)));
 return jsonb_build_object('ok',true); end $function$
;

CREATE FUNCTION public.wsm_issue_document(p_workspace uuid, p_actor uuid, p_order uuid, p_kind text, p_note text DEFAULT NULL::text, p_due date DEFAULT NULL::date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare o public.orders; w public.workspaces; c public.contacts; d uuid; n text; begin
 if not public.wsm_member_can(p_workspace,p_actor,'wsm_documents','write') then return jsonb_build_object('ok',false,'code','ROLE_NOT_ALLOWED'); end if;
 if p_kind not in ('quotation','invoice','receipt') then return jsonb_build_object('ok',false,'code','INVALID_STATUS'); end if;
 select * into o from public.orders where id=p_order and workspace_id=p_workspace; if not found then return jsonb_build_object('ok',false,'code','ORDER_NOT_FOUND'); end if;
 if p_kind='receipt' and o.status<>'paid' then return jsonb_build_object('ok',false,'code','ORDER_NOT_PAID'); end if;
 select * into w from public.workspaces where id=p_workspace; select * into c from public.contacts where id=o.contact_id;
 n:=case p_kind when 'quotation' then 'QUO-' when 'invoice' then 'INV-' else 'RCT-' end||lpad(public.wsm_next_number(p_workspace,p_kind)::text,5,'0');
 insert into public.wsm_documents(workspace_id,kind,number,contact_id,order_id,amount,currency,created_by,due_on,valid_until,content) values(p_workspace,p_kind,n,o.contact_id,o.id,o.amount,o.currency,p_actor,case when p_kind='invoice' then p_due end,case when p_kind='quotation' then p_due end,jsonb_build_object('seller',jsonb_build_object('name',w.name,'phone',w.phone,'address',w.address),
  'buyer',jsonb_build_object('name',c.name,'organisation',c.organisation,'phone',c.phone_e164,'email',c.email),'order_number',o.order_number,'items',(select coalesce(jsonb_agg(jsonb_build_object('name',name,'quantity',quantity,'unit_price',unit_price,'total',round(quantity*unit_price,2)) order by created_at,id),'[]') from public.order_items where order_id=o.id),
  'discount',o.discount,'tax',o.tax,'total',o.amount,'note',left(p_note,1000),'paid_at',o.paid_at,'paid',public.wsm_order_money(o.id)->'net')) returning id into d;
 insert into public.audit_events(workspace_id,actor_user_id,action,entity_type,entity_id,metadata) values(p_workspace,p_actor,'document.issued','wsm_documents',d::text,jsonb_build_object('number',n));
 return jsonb_build_object('ok',true,'id',d,'number',n); end $function$
;

CREATE OR REPLACE FUNCTION public.wsm_summary(p_workspace uuid, p_actor uuid, p_timezone text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare tz text; d0 timestamptz; begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then return null; end if;
 tz:=(select timezone from public.workspaces where id=p_workspace); begin if p_timezone ~ '^[A-Za-z]' and now() at time zone p_timezone is not null then tz:=p_timezone; end if; exception when invalid_parameter_value then null; end; d0:=date_trunc('day',now() at time zone tz) at time zone tz;
 return jsonb_build_object('timezone',tz,
 'contacts',(select jsonb_build_object('total',count(*),'opted_in',count(*) filter(where consent_status='opted_in'),'opted_out',count(*) filter(where consent_status='opted_out'),'review',count(*) filter(where phone_key is null or consent_status='unknown'),'new_30d',count(*) filter(where created_at>now()-interval '30 days')) from public.contacts where workspace_id=p_workspace),
 'tasks',(select jsonb_build_object('total',count(*),'open',count(*) filter(where status in ('open','in_progress')),'overdue',count(*) filter(where status in ('open','in_progress') and due_at<now()),'today',count(*) filter(where status in ('open','in_progress') and due_at>=d0 and due_at<d0+interval '1 day'),'done',count(*) filter(where status='done')) from public.tasks where workspace_id=p_workspace),
 'products',(select count(*) from public.products where workspace_id=p_workspace),'low_stock',(select count(*) from public.products where workspace_id=p_workspace and track_stock and stock_quantity<=reorder_level),
 'tickets',(select jsonb_build_object('open',count(*) filter(where status='open'),'waiting',count(*) filter(where status='waiting'),'resolved',count(*) filter(where status='resolved')) from public.support_tickets where workspace_id=p_workspace),
 'stages',(select coalesce(jsonb_agg(jsonb_build_object('stage',stage,'currency',currency,'count',n,'value',v,'weighted',wv)),'[]') from (select stage,currency,count(*) n,sum(estimated_value) v,round(sum(estimated_value*probability/100.0),2) wv from public.opportunities where workspace_id=p_workspace group by 1,2) x),
 -- Money comes from confirmed payments only. An order's price is not income until the money is confirmed.
 'orders',(select coalesce(jsonb_agg(jsonb_build_object('currency',currency,'count',n,'paid',paid,'unpaid',unpaid,'refunded',ref)),'[]') from (select o.currency,count(*) n,coalesce(sum(b.net),0) paid,coalesce(sum(greatest(o.amount-b.net,0)) filter(where o.status='pending' and o.fulfilment<>'cancelled'),0) unpaid,coalesce(sum(b.back),0) ref
   from public.orders o left join lateral (select coalesce(sum(case when kind='payment' then amount else -amount end),0) net,coalesce(sum(amount) filter(where kind='refund'),0) back from public.wsm_payments where order_id=o.id and status='confirmed') b on true where o.workspace_id=p_workspace group by 1) x),
 'months',(with g as (select g,to_char(g,'YYYY-MM') m from generate_series(date_trunc('month',now() at time zone tz)-interval '5 months',date_trunc('month',now() at time zone tz),interval '1 month') g),
   c as (select date_trunc('month',created_at at time zone tz) g,count(*) n from public.contacts where workspace_id=p_workspace and created_at>=(date_trunc('month',now() at time zone tz)-interval '5 months') at time zone tz group by 1),
   o as (select date_trunc('month',closed_at at time zone tz) g,count(*) filter(where stage='won') w,count(*) filter(where stage='lost') l from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at>=(date_trunc('month',now() at time zone tz)-interval '5 months') at time zone tz group by 1)
   select jsonb_agg(jsonb_build_object('month',g.m,'contacts',coalesce(c.n,0),'won',coalesce(o.w,0),'lost',coalesce(o.l,0)) order by g.m) from g left join c on c.g=g.g left join o on o.g=g.g),
 'sources',(select coalesce(jsonb_agg(jsonb_build_object('source',s,'contacts',n,'won',w)),'[]') from (select coalesce(nullif(source,''),'not recorded') s,count(*) n,count(*) filter(where stage='won') w from public.contacts where workspace_id=p_workspace group by 1 order by 2 desc limit 8) x),
 'stalled',(select coalesce(jsonb_agg(x),'[]') from (select o.id,o.title,o.stage,o.estimated_value value,o.currency,o.updated_at,c.name contact_name from public.opportunities o left join public.contacts c on c.id=o.contact_id where o.workspace_id=p_workspace and o.stage not in ('won','lost') and o.updated_at<now()-interval '14 days' order by o.estimated_value desc limit 10) x),
 'quiet',(select coalesce(jsonb_agg(x),'[]') from (select id,name,last_contact_at from public.contacts where workspace_id=p_workspace and stage not in ('won','lost') and coalesce(last_contact_at,created_at)<now()-interval '30 days' order by coalesce(last_contact_at,created_at) limit 10) x),
 'recent',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select 'contact' kind,name label,created_at at from public.contacts where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'opportunity',title,created_at from public.opportunities where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'task',title,created_at from public.tasks where workspace_id=p_workspace order by created_at desc limit 5) union all (select 'order','Order '||coalesce(order_number::text,''),created_at from public.orders where workspace_id=p_workspace order by created_at desc limit 5)) u order by at desc limit 6) x)); end $function$
;

CREATE OR REPLACE FUNCTION public.wsm_dashboard(p_workspace uuid, p_actor uuid, p_timezone text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$ declare tz text; m0 timestamp; w0 timestamp; begin
 if not exists(select 1 from public.workspace_members where workspace_id=p_workspace and user_id=p_actor) then return null; end if;
 tz:=(select timezone from public.workspaces where id=p_workspace); begin if p_timezone ~ '^[A-Za-z]' and now() at time zone p_timezone is not null then tz:=p_timezone; end if; exception when invalid_parameter_value then null; end;
 m0:=date_trunc('month',now() at time zone tz)-interval '5 months'; w0:=date_trunc('week',now() at time zone tz)-interval '11 weeks';
 return jsonb_build_object('timezone',tz,
 -- Each week is one short range on an index, so a large workspace stays quick.
 'weeks',(select jsonb_agg(jsonb_build_object('week',to_char(g,'YYYY-MM-DD'),'leads',(select count(*) from public.contacts where workspace_id=p_workspace and created_at>=a and created_at<b),'tasks_added',(select count(*) from public.tasks where workspace_id=p_workspace and created_at>=a and created_at<b),'tasks_done',(select count(*) from public.tasks where workspace_id=p_workspace and completed_at>=a and completed_at<b),
  'activity',(select count(*) from public.record_notes where workspace_id=p_workspace and created_at>=a and created_at<b)+(select count(*) from public.support_tickets where workspace_id=p_workspace and created_at>=a and created_at<b)+(select count(*) from public.messages where workspace_id=p_workspace and created_at>=a and created_at<b)+(select count(*) from public.orders where workspace_id=p_workspace and created_at>=a and created_at<b)) order by g)
  from (select g,g at time zone tz a,(g+interval '1 week') at time zone tz b from generate_series(w0,w0+interval '11 weeks',interval '1 week') g) w),
 'months',(select jsonb_agg(to_char(g,'YYYY-MM') order by g) from generate_series(m0,m0+interval '5 months',interval '1 month') g),
 -- Payments confirmed, less refunds, in the month the money moved.
 'revenue',(select coalesce(jsonb_agg(x order by currency,"month"),'[]') from (select currency,to_char(received_at at time zone tz,'YYYY-MM') "month",sum(case when kind='payment' then amount else -amount end) value,count(distinct order_id) filter(where kind='payment') n from public.wsm_payments where workspace_id=p_workspace and status='confirmed' and received_at>=m0 at time zone tz group by 1,2) x),
 'received_30d',(select coalesce(jsonb_agg(x order by currency),'[]') from (select currency,sum(case when kind='payment' then amount else -amount end) value,count(*) filter(where kind='payment') n from public.wsm_payments where workspace_id=p_workspace and status='confirmed' and received_at>now()-interval '30 days' group by 1) x),
 'to_confirm',(select count(*) from public.wsm_payments where workspace_id=p_workspace and status='recorded'),
 'owed',(select coalesce(jsonb_agg(x order by currency),'[]') from (select currency,count(*) n,sum(due) value,count(*) filter(where late>0) late_n,coalesce(sum(due) filter(where late>0),0) late from public.wsm_owed(p_workspace,tz) group by 1) x),
 'won',(select coalesce(jsonb_agg(x order by currency,"month"),'[]') from (select currency,to_char(closed_at at time zone tz,'YYYY-MM') "month",sum(estimated_value) value,count(*) n from public.opportunities where workspace_id=p_workspace and stage='won' and closed_at>=m0 at time zone tz group by 1,2) x),
 'closed_30d',(select jsonb_build_object('won',count(*) filter(where stage='won'),'lost',count(*) filter(where stage='lost')) from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at>now()-interval '30 days'),
 'won_30d',(select coalesce(jsonb_agg(x),'[]') from (select currency,sum(estimated_value) value from public.opportunities where workspace_id=p_workspace and stage='won' and closed_at>now()-interval '30 days' group by 1) x),
 'conversion',(select jsonb_build_object('won',count(*) filter(where stage='won' and closed_at>now()-interval '90 days'),'lost',count(*) filter(where stage='lost' and closed_at>now()-interval '90 days'),'won_before',count(*) filter(where stage='won' and closed_at<=now()-interval '90 days'),'lost_before',count(*) filter(where stage='lost' and closed_at<=now()-interval '90 days')) from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at>now()-interval '180 days'),
 'leads',(select jsonb_build_object('new_7d',count(*) filter(where created_at>now()-interval '7 days'),'new_30d',count(*) filter(where created_at>now()-interval '30 days'),'before_30d',count(*) filter(where created_at<=now()-interval '30 days')) from public.contacts where workspace_id=p_workspace and created_at>now()-interval '60 days'),
 'followups',(select jsonb_build_object('open',count(*),'overdue',count(*) filter(where due_at<now()),'mine',count(*) filter(where assigned_to=p_actor)) from public.tasks where workspace_id=p_workspace and contact_id is not null and status in ('open','in_progress')),
 'unread',(select coalesce(sum(unread_count),0) from public.conversations where workspace_id=p_workspace),
 'customers',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select 'note' kind,c.id contact_id,c.name label,n.created_at at from public.record_notes n join public.contacts c on c.id=n.contact_id where n.workspace_id=p_workspace order by n.created_at desc limit 6) union all (select 'message_'||m.direction,c.id,c.name,m.created_at from public.messages m join public.conversations v on v.id=m.conversation_id join public.contacts c on c.id=v.contact_id where m.workspace_id=p_workspace order by m.created_at desc limit 6) union all (select 'ticket',t.contact_id,coalesce(c.name,t.subject),t.created_at from public.support_tickets t left join public.contacts c on c.id=t.contact_id where t.workspace_id=p_workspace order by t.created_at desc limit 6) union all (select 'contact',id,name,created_at from public.contacts where workspace_id=p_workspace order by created_at desc limit 6)) u order by at desc limit 6) x),
 'sales',(select coalesce(jsonb_agg(x order by at desc),'[]') from (select * from ((select stage kind,id,title label,estimated_value value,currency,closed_at at from public.opportunities where workspace_id=p_workspace and stage in ('won','lost') and closed_at is not null order by closed_at desc limit 6) union all (select 'opportunity',id,title,estimated_value,currency,created_at from public.opportunities where workspace_id=p_workspace and stage not in ('won','lost') order by created_at desc limit 6) union all (select case y.kind when 'refund' then 'refund' else 'paid' end,o.id,'Order '||coalesce(o.order_number::text,''),y.amount,y.currency,y.received_at from public.wsm_payments y join public.orders o on o.id=y.order_id where y.workspace_id=p_workspace and y.status='confirmed' order by y.received_at desc limit 6)) u order by at desc limit 6) x)); end $function$
;

-- Compiling these large questions takes far longer than answering them.
alter function public.wsm_dashboard(uuid,uuid,text) set jit=off;alter function public.wsm_summary(uuid,uuid,text) set jit=off;alter function public.wsm_report(uuid,uuid,date,date,text) set jit=off;alter function public.wsm_receivables(uuid,uuid,text) set jit=off;
insert into public.wsm_role_permissions(resource,role,can_write,can_delete) select 'wsm_payments',x,true,x<>'sales' from unnest(array['owner','admin','manager','finance','sales']) x;
alter table public.wsm_payments enable row level security; revoke all on public.wsm_payments from public,anon,authenticated; grant all on public.wsm_payments to service_role; grant select on public.wsm_payments to authenticated;
create policy wsm_payments_select on public.wsm_payments for select to authenticated using(workspace_id in (select public.wsm_my_workspaces()));
create trigger wsm_guard_links before insert or update on public.wsm_payments for each row execute function public.wsm_guard_links();
-- A signed-in person can reach the database directly, past the application. An order's price and payment state may only change through the functions above.
create function public.wsm_guard_order() returns trigger language plpgsql set search_path=pg_catalog,public as $$ begin if current_user='authenticated' and (case when tg_op='INSERT' then new.status is distinct from 'pending' or new.paid_at is not null else (new.status,new.paid_at,new.amount,new.currency,new.discount,new.tax,new.fulfilment,new.order_number) is distinct from (old.status,old.paid_at,old.amount,old.currency,old.discount,old.tax,old.fulfilment,old.order_number) end) then raise exception 'Orders change through WSM Pro, not by hand.' using errcode='42501'; end if; return new; end $$;
create trigger wsm_guard_order before insert or update on public.orders for each row execute function public.wsm_guard_order();
do $$ declare f record; begin for f in select p.oid::regprocedure s from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('wsm_order_money','wsm_settle_order','wsm_record_payment','wsm_decide_payment','wsm_owed','wsm_receivables','wsm_create_quotation','wsm_decide_quotation','wsm_report','wsm_issue_document','wsm_guard_order')
 loop execute format('revoke all on function %s from public,anon,authenticated',f.s); execute format('grant execute on function %s to service_role',f.s); end loop; end $$;
commit;
