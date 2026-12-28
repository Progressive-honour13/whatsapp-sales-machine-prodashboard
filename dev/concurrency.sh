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
# Website sales
q "update com_settings set value='{\"membership\":true,\"advertising\":true,\"directory\":true,\"academy\":true,\"product\":true,\"affiliate\":true}' where key='lines'; insert into com_offers(id,line,code,title,status,amount_kobo,duration_days,level,refund_days) values('00000000-0000-4000-8000-000000000901','membership','race','Race membership','active',350000,30,'premium',7)"
O=00000000-0000-4000-8000-000000000901
order(){ q "$svc select com_order('00000000-0000-4000-8000-$(printf %012d "$1")','$O',null,'$2',350000)->>'ok'" | tail -1; }
[ "$(order 41 website-one)" = true ]
par 30 "$svc select wsm_activate_order('website-one',350000,'NGN',now(),false)"
ok "the same website payment reported 30 times at once opens one membership and is booked once" "$(q "select (select count(*) from com_grants where user_id='00000000-0000-4000-8000-000000000041')||'/'||(select count(*) from com_ledger l join wsm_billing_orders o on o.id=l.order_id where o.reference='website-one')")" 1/1
for i in $(seq 42 58); do order $i "website-$i" >/dev/null; done
for i in $(seq 42 58); do psql -XqAt -c "$svc select wsm_activate_order('website-$i',350000,'NGN',now(),false)" >/dev/null 2>&1 & done; wait
ok "17 buyers paying at once get receipt numbers without gaps or repeats" "$(q "select count(distinct o.invoice_no)=count(*) and max(right(o.invoice_no,5)::int)=(select n from com_counters where series like 'TEST%') and count(*)=(select n from com_counters where series like 'TEST%') from wsm_billing_orders o where o.invoice_no is not null")" t
par 20 "$svc select wsm_apply_refund('website-refund','website-one',350000)"
ok "the same website refund reported 20 times is booked once" "$(q "select sum(l.amount_kobo) from com_ledger l join wsm_billing_orders o on o.id=l.order_id where o.reference='website-one'")" 0
q "insert into com_products(id,slug,kind,title,category,min_rank) values('00000000-0000-4000-8000-000000000902','race-file','guide','Race file','sales',1); insert into com_files(product_id,name,mime,size,sha256,data) values('00000000-0000-4000-8000-000000000902','a.txt','text/plain',1,'x','a'); update com_products set status='published'; update com_tiers set downloads_per_month=5 where code='member'"
par 30 "$svc select com_take('00000000-0000-4000-8000-000000000059','race-file')"
ok "30 downloads at once on a limit of 5" "$(q "select count(*) from com_downloads where user_id='00000000-0000-4000-8000-000000000059'")" 5
q "insert into com_commissions(id,affiliate_user_id,order_id,line,base_kobo,percent,amount_kobo,live,status,due_at) select gen_random_uuid(),'00000000-0000-4000-8000-000000000060',id,'membership',350000,20,70000,false,'approved',now() from wsm_billing_orders where reference='website-42'; insert into com_commission_entries(commission_id,kind,amount_kobo) select id,'earned',70000 from com_commissions"
for i in $(seq 1 20); do psql -XqAt -c "$svc select com_payout('00000000-0000-4000-8000-000000000060',false,70000,'BANK-$i',null)" >/dev/null 2>&1 & done; wait
ok "one payout recorded 20 times at once with different references" "$(q "select count(*)||'/'||sum(amount_kobo) from com_payouts")" 1/70000
# Advert places: three places, twenty-five buyers
F=00000000-0000-4000-8000-000000000903; pad(){ printf '00000000-0000-4000-8000-%012d' "$1"; }
q "insert into com_offers(id,line,code,title,status,amount_kobo,duration_days,refund_days,format,placement,slots) values('$F','advertising','race-ad','Home page, three places','active',500000,30,7,'featured','home',3);
insert into com_advertisers(user_id,business_name,website,contact_name,about,status) select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'Buyer '||n,'https://race.test','Ada','We make boxes for shops.','approved' from generate_series(20,44) n;
insert into site_campaigns(id,advertiser,advertiser_user_id,offer_id,billing,format,placement,title,body,target_url,starts_on,ends_on,status,approval_reference,approval_holder,approval_issued_on,approval_expires_on,approval_checked_on) select ('00000000-0000-4000-8000-'||lpad((2000+n)::text,12,'0'))::uuid,'Buyer '||n,('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'$F','paid','featured','home','Advert number '||n,'Text','https://race.test/'||n,com_today(),com_today()+29,'approved','ASP/1','Buyer',com_today()-3,com_today()+300,com_today() from generate_series(20,44) n"
for i in $(seq 20 44); do psql -XqAt -c "$svc select com_order('$(pad $i)','$F','$(pad $((2000+i)))','advert-race-$i',500000)" >/dev/null 2>&1 & done; wait
ok "25 buyers open the payment page for 3 advert places at once: 3 hold a place" "$(q "select count(*) filter(where status='held')||'/'||count(*) from com_ad_reservations")" 3/3
ok "the 22 others have no order they could pay" "$(q "select count(*) from wsm_billing_orders where reference like 'advert-race-%'")" 3
q "update com_ad_reservations set expires_at=now()-interval '1 minute'"
for i in $(seq 20 44); do psql -XqAt -c "$svc select com_order('$(pad $i)','$F','$(pad $((2000+i)))','advert-late-$i',500000)" >/dev/null 2>&1 & done; wait
ok "after the holds end, three new buyers can hold the places" "$(q "select count(*) filter(where status='held')||'/'||count(*) filter(where status='expired') from com_ad_reservations")" 3/3
for ref in $(q "select reference from wsm_billing_orders where line='advertising'"); do for n in 1 2 3; do psql -XqAt -c "$svc select wsm_activate_order('$ref',500000,'NGN',now(),false)" >/dev/null 2>&1 & done; done; wait
ok "early and late buyers all pay at the same moment, three times each: 3 adverts run, never more" "$(q "select count(*) from site_campaigns where paid_order_id is not null")" 3
ok "every other payment waits for the owner, to be refunded" "$(q "select count(*) filter(where status='paid')||' paid, '||count(*) filter(where status='review')||' held' from wsm_billing_orders where line='advertising'")" "$(q "select '3 paid, '||(count(*)-3)||' held' from wsm_billing_orders where line='advertising'")"
ok "no day has more than three paid adverts" "$(q "select com_taken('$F',com_today(),com_today()+29)")" 3
ok "orders, money book and commissions agree after all of this" "$(q "select (r->>'commissions_wrong')||'/'||jsonb_array_length(r->'wrong') from (select adm_reconcile() r) x")" 0/0
# Pipeline stages: a list is saved while thirty people add records to the stage that is being removed
SW=$(q "select id from workspaces order by id limit 1"); SU=$(q "select user_id from workspace_members where workspace_id='$SW' and role='owner' limit 1")
q "alter table opportunities disable trigger user; alter table opportunities enable trigger wsm_check_stage"
for i in $(seq 1 30); do psql -XqAt -c "insert into opportunities(workspace_id,title,stage) values('$SW','stage race $i','qualified')" >/dev/null 2>&1 & [ $i = 12 ] && psql -XqAt -c "$svc select wsm_save_stages('$SW','$SU','[{\"code\":\"new_lead\",\"name\":\"New\"},{\"code\":\"interested\",\"name\":\"Interested\"},{\"code\":\"won\",\"name\":\"Won\"},{\"code\":\"lost\",\"name\":\"Lost\"}]','interested')" >/dev/null 2>&1 & done; wait
ok "no record stays on a removed stage" "$(q "select count(*) from opportunities where workspace_id='$SW' and not wsm_stage_ok('$SW',stage)")/$(q "select jsonb_array_length(wsm_stages('$SW'))")" 0/4
q "alter table opportunities enable trigger user"

# Customer payments: thirty colleagues record the same last payment, and a refund is sent twice at once
q "alter table orders disable trigger user; insert into orders(id,workspace_id,amount,currency,order_number) values('$(pad 9001)','$SW',900,'NGN',9001),('$(pad 9002)','$SW',500,'NGN',9002); alter table orders enable trigger user"
for i in $(seq 1 30); do psql -XqAt -c "$svc select wsm_record_payment('$SW','$SU','$(pad 9001)','{\"amount\":900,\"method\":\"transfer\",\"reference\":\"R$i\",\"confirmed\":true}')" >/dev/null 2>&1 & done; wait
ok "30 people record the same payment at once: it counts once" "$(q "select wsm_order_money('$(pad 9001)')->>'net'")/$(q "select status from orders where id='$(pad 9001)'")" 900.00/paid
for i in $(seq 1 20); do psql -XqAt -c "$svc select wsm_record_payment('$SW','$SU','$(pad 9001)','{\"kind\":\"refund\",\"amount\":900,\"method\":\"transfer\"}')" >/dev/null 2>&1 & done; wait
ok "20 refunds at once: the money goes back once" "$(q "select wsm_order_money('$(pad 9001)')->>'net'")/$(q "select status from orders where id='$(pad 9001)'")" 0.00/refunded
