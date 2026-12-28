#!/usr/bin/env bash
# Usage: PGHOST=.. PGPORT=.. PGUSER=.. dev/performance.sh [contacts]  (a disposable database, after dev/concurrency.sh or empty)
# Fills one workspace with a large synthetic data set plus 50 neighbours, then times what the pages ask for as a signed-in user.
set -euo pipefail
N=${1:-100000}; W=00000000-0000-4000-8000-00000000f101; U=00000000-0000-4000-8000-00000000f001
psql -Xq -v ON_ERROR_STOP=1 >/dev/null <<S
set session_replication_role=replica;
insert into auth.users(id,email) values('$U','big@example.test');insert into workspaces(id,name) values('$W','Big');insert into workspace_members values('$W','$U','owner');
insert into workspaces(id,name) select ('00000000-0000-4000-9000-'||lpad(i::text,12,'0'))::uuid,'Neighbour '||i from generate_series(1,50) i;
insert into contacts(workspace_id,name,phone_e164,phone_key,email,stage,consent_status,source,created_at) select case when i<=$N then '$W'::uuid else ('00000000-0000-4000-9000-'||lpad((i%50+1)::text,12,'0'))::uuid end,'Person '||md5(i::text),'+234'||(7000000000+i),'234'||(7000000000+i),'p'||i||'@example.test',(array['new_lead','interested','qualified','proposal','won'])[i%5+1],'opted_in','referral',now()-i*interval '1 minute' from generate_series(1,$N*3/2) i;
insert into opportunities(workspace_id,title,contact_id,estimated_value,currency,stage,created_at,updated_at) select workspace_id,'Deal '||id,id,100,'NGN',stage,created_at,created_at from contacts where name like 'Person %' and random()<.5;
insert into tasks(workspace_id,title,contact_id,due_at,created_at) select workspace_id,'Call '||id,id,now()+(random()*60-30)*interval '1 day',created_at from contacts where name like 'Person %' and random()<.5;
insert into orders(workspace_id,contact_id,amount,currency,status,order_number,created_at) select workspace_id,id,100,'NGN',case when random()<.5 then 'paid' else 'pending' end,row_number() over(partition by workspace_id),created_at from contacts where name like 'Person %' and random()<.3;
insert into wsm_payments(workspace_id,order_id,status,amount,currency,method,received_at,confirmed_at) select workspace_id,id,'confirmed',amount,currency,'transfer',created_at,created_at from orders where status='paid';
insert into wsm_documents(workspace_id,kind,number,order_id,contact_id,amount,currency,content,due_on,created_at) select workspace_id,'invoice','INV-'||order_number,id,contact_id,amount,currency,'{}',created_at::date+14,created_at from orders where status='pending';
insert into audit_events(workspace_id,action,entity_type,created_at) select workspace_id,'x','contacts',created_at from contacts;
set session_replication_role=origin;analyze;
S
t(){ local ms; ms=$(psql -XqAt -v ON_ERROR_STOP=1 <<S | awk '/^Time/{print $2}' | tail -5 | sort -n | sed -n 3p
select set_config('request.jwt.claim.sub','$U',false);${3:-set role authenticated;}
\timing on
$2;
$2;
$2;
$2;
$2;
S
); printf '%-52s %8.0f ms\n' "$1" "$ms"; }
t "First page of contacts" "select length(wsm_list('$W','contacts','','{}',null,50,0)::text)"
t "Last page of contacts" "select length(wsm_list('$W','contacts','','{}',null,50,$N-50)::text)"
t "Search contacts by part of a name" "select length(wsm_list('$W','contacts','abc12','{}',null,50,0)::text)"
t "Search contacts by phone" "select length(wsm_list('$W','contacts','7000012345','{}',null,50,0)::text)"
t "Contacts in one stage, by name" "select length(wsm_list('$W','contacts','','{\"stage\":\"won\"}','name',50,0)::text)"
t "Overdue tasks" "select length(wsm_list('$W','tasks','','{\"due\":\"overdue\"}','due',50,0)::text)"
t "One pipeline column" "select length(wsm_list('$W','opportunities','','{\"stage\":\"won\"}',null,20,0)::text)"
t "Search everything" "select length(wsm_search('$W','abc12')::text)"
t "Duplicate check while saving" "select length(coalesce(wsm_find_duplicates('$W','+2347000012345','p5@example.test',null)::text,''))"
svc="select set_config('request.jwt.claim.role','service_role',false);set role service_role;"
t "Dashboard and report totals" "select length(wsm_summary('$W','$U','Africa/Lagos')::text)" "$svc"
t "New dashboard: weeks, months, activity" "select length(wsm_dashboard('$W','$U','Africa/Lagos')::text)" "$svc"
t "Administrator overview" "select length(adm_overview()::text)" "$svc"
t "Administrator: workspaces list" "select length(adm_list('workspaces')::text)" "$svc"
t "Administrator: search users" "select length(adm_list('users',null,'big')::text)" "$svc"
t "Administrator: do the records agree" "select length(adm_reconcile()::text)" "$svc"
psql -Xq >/dev/null -c "set session_replication_role=replica" -c "update contacts set tags=array['tag'||(right(phone_key,3)::int%40)] where workspace_id='$W' and right(phone_key,1)::int<5" -c "analyze contacts"
t "Contacts with one tag" "select length(wsm_list('$W','contacts','','{\"tag\":\"tag7\"}',null,50,0)::text)"
t "Contacts quiet for 30 days" "select length(wsm_list('$W','contacts','','{\"quiet\":\"30\"}',null,50,0)::text)"
t "Search again, with tags included" "select length(wsm_list('$W','contacts','abc12','{}',null,50,0)::text)"
t "List of tags in use" "select length(wsm_tags('$W')::text)" "$svc"
t "Forecast" "select length(wsm_forecast('$W','Africa/Lagos')::text)" "$svc"
t "One contact with purchase and activity history" "select length(wsm_contact_history('$W',(select id from contacts where workspace_id='$W' limit 1))::text)" "$svc"
t "Payments, newest first" "select length(wsm_list('$W','wsm_payments','','{}',null,50,0)::text)"
t "Search payments by customer" "select length(wsm_list('$W','wsm_payments','abc12','{}',null,50,0)::text)"
t "What customers owe" "select length(wsm_receivables('$W','$U','Africa/Lagos')::text)" "$svc"
t "Report for 30 days" "select length(wsm_report('$W','$U',current_date-29,current_date,'Africa/Lagos')::text)" "$svc"
t "Report for 12 months" "select length(wsm_report('$W','$U',current_date-364,current_date,'Africa/Lagos')::text)" "$svc"
t "Activity record, first page" "select length(wsm_list('$W','audit_events','','{}',null,50,0)::text)" "set role service_role;"
