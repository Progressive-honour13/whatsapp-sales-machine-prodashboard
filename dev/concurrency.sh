#!/usr/bin/env bash
# Usage: PGHOST=.. PGPORT=.. PGUSER=.. dev/concurrency.sh  (a disposable local PostgreSQL with the shim, baseline and migrations applied)
# Fires truly parallel connections at the same workspace and checks that nothing is counted twice.
set -euo pipefail
W=00000000-0000-4000-8000-000000000101; U=00000000-0000-4000-8000-000000000001
q(){ psql -XqAt -v ON_ERROR_STOP=1 -c "$1"; }
svc="select set_config('request.jwt.claim.role','service_role',false);set role service_role;"
q "insert into auth.users(id,email) select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,n||'@example.test' from generate_series(1,60) n; insert into workspaces(id,name) values('$W','Race'); insert into workspace_members values('$W','$U','owner')"
par(){ for i in $(seq 1 "$1"); do psql -XqAt -c "$2" >/dev/null 2>&1 & done; wait; }
ok(){ [ "$2" = "$3" ] && echo "PASS $1: $2" || { echo "FAIL $1: got $2, expected $3"; exit 1; }; }
par 40 "$svc select wsm_ai_reserve('$W','$U')"
ok "40 drafts at once on a 10-draft allowance" "$(q "select count(*) from wsm_ai_drafts")" 10
par 40 "select set_config('request.jwt.claim.sub','$U',false);set role authenticated;insert into message_templates(workspace_id,name,body) values('$W','x','y')"
ok "40 templates at once on a limit of 10" "$(q "select count(*) from message_templates")" 10
q "$svc select wsm_create_order('$W','$U','growth_monthly','race-ref-0001')" >/dev/null
par 30 "$svc select wsm_activate_order('race-ref-0001',1500000,'NGN')"
ok "the same payment reported 30 times at once" "$(q "select count(*)||'/'||count(*) filter(where ends_at<now()+interval '32 days') from wsm_subscription_periods")" 1/1
par 30 "$svc select wsm_apply_refund('same-refund','race-ref-0001',500000)"
ok "the same refund reported 30 times at once" "$(q "select refunded_kobo from wsm_billing_orders where reference='race-ref-0001'")" 500000
for i in 1 2 3 4 5 6 7 8; do q "$svc select wsm_create_order('$W','$U','enterprise_annual','race-up-000$i')" >/dev/null; done
paid=$(q "select 1000000+sum(amount_kobo) from wsm_billing_orders where reference like 'race-up-%'")
for i in 1 2 3 4 5 6 7 8; do a=$(q "select amount_kobo from wsm_billing_orders where reference='race-up-000$i'"); psql -XqAt -c "$svc select wsm_activate_order('race-up-000$i',$a,'NGN')" >/dev/null 2>&1 & done; wait
v=$(q "select sum(value_kobo) from wsm_subscription_periods where status='active'")
[ $((v-paid)) -lt 20000 ] && [ $((paid-v)) -lt 20000 ] && echo "PASS 8 upgrades at once share one credit: value $v for $paid paid" || { echo "FAIL credit: value $v, paid $paid"; exit 1; }
q "$svc select wsm_create_invite('$W','$U','sales','race-invite')" >/dev/null
for n in $(seq 2 41); do psql -XqAt -c "$svc select wsm_redeem_invite('race-invite',('00000000-0000-4000-8000-'||lpad('$n',12,'0'))::uuid)" >/dev/null 2>&1 & done; wait
ok "40 people using one invitation at once (owner + 1)" "$(q "select count(*) from workspace_members")" 2
# Stage 4-7: orders, stock, documents, inbox and merging under the same pressure.
O="select set_config('request.jwt.claim.sub','$U',false);"
P=$(q "insert into products(workspace_id,name,price,currency,track_stock) values('$W','Last ten',100,'NGN',true) returning id"); q "$svc select wsm_adjust_stock('$W','$U','$P',10,'Opening')" >/dev/null
par 40 "$svc select wsm_create_customer_order('$W','$U','{\"currency\":\"NGN\",\"items\":[{\"product_id\":\"$P\",\"name\":\"Last ten\",\"quantity\":1,\"unit_price\":100}]}')"
ok "40 orders at once for the last 10 in stock" "$(q "select (select count(*) from orders)||' orders, '||trim_scale((select stock_quantity from products where id='$P'))||' left'")" "10 orders, 0 left"
ok "order numbers have no gaps or repeats" "$(q "select count(distinct order_number)||'/'||max(order_number) from orders")" 10/10
ok "the stock history adds up to the stock" "$(q "select trim_scale(sum(change)) from stock_movements where product_id='$P'")" 0
R=$(q "select id from orders limit 1"); par 20 "$svc select wsm_issue_document('$W','$U','$R','invoice')"
ok "20 invoices issued at once have different numbers" "$(q "select count(*)=count(distinct number) from wsm_documents")" t
par 20 "$svc select wsm_update_customer_order('$W','$U','$R',null,'cancelled')"
ok "the same order cancelled 20 times returns stock once" "$(q "select trim_scale(stock_quantity) from products where id='$P'")" 1
q "insert into wsm_whatsapp_channels(workspace_id,phone_number_id,access_token_enc) values('$W','555000111222','x')" 2>/dev/null || q "insert into wsm_whatsapp_channels(workspace_id,phone_number_id,$(q "select column_name from information_schema.columns where table_name='wsm_whatsapp_channels' and column_name like '%token%' limit 1")) values('$W','555000111222','x')"
par 30 "$svc select wsm_receive_whatsapp('555000111222','wamid.same','2348030000001','Ada','text','Hello',now())"
ok "one WhatsApp message delivered 30 times at once" "$(q "select (select count(*) from messages)||' message, '||(select count(*) from contacts where phone_e164 like '%8030000001')||' contact, '||(select unread_count from conversations limit 1)||' unread'")" "1 message, 1 contact, 1 unread"
for i in $(seq 1 30); do psql -XqAt -c "$svc select wsm_receive_whatsapp('555000111222','wamid.n$i','2348030000002','Bola','text','Hi $i',now())" >/dev/null 2>&1 & done; wait
ok "30 different first messages from one new customer at once" "$(q "select (select count(*) from contacts where phone_e164 like '%8030000002')||' contact, '||(select count(*) from messages m join conversations c on c.id=m.conversation_id join contacts x on x.id=c.contact_id where x.phone_e164 like '%8030000002')||' messages'")" "1 contact, 30 messages"
C=$(q "select id from contacts where phone_e164 like '%8030000001'"); q "update contacts set consent_status='opted_in' where id='$C'"
par 20 "$svc select wsm_prepare_whatsapp('$W','$U','$C','Reply',null,'same-click')"
ok "the same send button pressed 20 times prepares one message" "$(q "select count(*) from messages where direction='outbound'")" 1
q "update workspaces set store_slug='race-shop',store_enabled=true where id='$W'"
par 30 "$svc select wsm_capture_enquiry('race-shop','Chidi','+2348030000009',null,'Hello',true)"
ok "one person pressing Send 30 times on the shop form is one contact" "$(q "select count(*) from contacts where phone_e164 like '%8030000009'")" 1
# Public website
par 40 "$svc select site_count('[{\"metric\":\"view\",\"key\":\"/\",\"n\":3},{\"metric\":\"tool\",\"key\":\"a\",\"n\":1}]')"
ok "page counts saved 40 times at once" "$(q "select n from site_counts where metric='view'")" 120
q "insert into site_referrers(user_id,code) values('$U','abcdefgh')"
for n in $(seq 45 59); do psql -XqAt -c "$svc select site_welcome(('00000000-0000-4000-8000-'||lpad('$n',12,'0'))::uuid,'abcdefgh','one-network')" >/dev/null 2>&1 & done; wait
ok "15 new accounts from one network at once: 2 count, 13 wait for a check" "$(q "select count(*) filter(where status='counted')||'/'||count(*) filter(where status='held') from site_signups")" 2/13
