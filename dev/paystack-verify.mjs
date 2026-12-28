// The owner's own check against Paystack's real TEST system. It costs nothing and moves no money.
//   PAYSTACK_TEST_KEY=sk_test_... node dev/paystack-verify.mjs
// It starts this application on your own computer with a throw-away database, asks Paystack for a test checkout, waits while you pay
// with Paystack's published test card, and then checks that the server records it as a test payment. A live key is refused.
// The key is read from the environment, is never printed or stored, and nothing here touches Render or Supabase.
import crypto from 'node:crypto';import fs from 'node:fs';import {startRig} from './rig.mjs';import {uid} from './db.mjs';
const key=process.env.PAYSTACK_TEST_KEY||'',practice=process.argv.includes('--practice'),stop=m=>{console.error(m);process.exit(1)};
if(/^sk_live_/.test(key))stop('REFUSED: this is a live key. Real money could move. Use the key that starts with sk_test_.');
if(!practice&&!/^sk_test_[A-Za-z0-9]{10,}$/.test(key))stop('Set PAYSTACK_TEST_KEY to your Paystack test secret key (Paystack dashboard, switch to Test Mode, Settings, API Keys). To see the steps without Paystack, add --practice.');
const secret=practice?'local-paystack':key,results=[],check=(what,ok,seen='')=>{results.push({what,ok:Boolean(ok),seen:String(seen)});console.log(`${ok?'PASS':'FAIL'}  ${what}${seen!==''?` (${seen})`:''}`)};
const r=await startRig({env:{WSM_PLATFORM_ADMIN_USER_IDS:uid(5),WSM_CHECKOUT_ENABLED:'true',PAYSTACK_SECRET_KEY:secret,...(practice?{}:{MOCK_PAYSTACK:'off'})}}),one=async(s,a)=>(await r.db.query(s,a)).rows[0],A='/api/admin/commerce';let code=1;
try{
 const must=async(u,m,p,b)=>{const x=await r.call(u,m,p,b);if(x.status>299)throw Error(`${p}: ${x.status} ${x.json?.error?.message||''}`);return x.json};
 await must(5,'PUT',A+'/settings/lines',{membership:true,advertising:false,directory:false,academy:false,product:false,affiliate:false});await must(5,'PUT',A+'/tiers/premium',{title:'Premium member',benefits:['Test'],downloads_per_month:null,reports_per_month:0});const offer=(await must(5,'POST',A+'/items/offers',{line:'membership',title:'Test membership',level:'premium',duration_days:30,amount_kobo:350000,refund_days:7,status:'active'})).id;
 const s=await must(1,'POST','/api/commerce/checkout',{offer_id:offer,subject_id:null,expected_kobo:350000});check('Paystack opened a checkout page',/^https:\/\//.test(s.authorizationUrl),new URL(s.authorizationUrl).host);
 if(!practice)console.log(`\nOpen this page and pay with Paystack's test card 4084 0840 8408 4081, any future date, CVV 408:\n\n  ${s.authorizationUrl}\n\nWaiting up to 15 minutes…`);
 let paid;for(let i=0;i<180&&!paid;i++){const x=await r.call(1,'POST','/api/billing/verify',{reference:s.reference},{fresh:Date.now()});if(x.status===200)paid=x.json;else if(x.status!==429)await new Promise(z=>setTimeout(z,practice?50:5000))}
 if(!paid)throw Error('No finished payment was seen in 15 minutes.');const o=await one('select * from wsm_billing_orders where reference=$1',[s.reference]);
 check('the server confirmed it with Paystack',o.status==='paid',o.status);check('it is recorded as a test payment, not income',o.live===false,`live=${o.live}`);check('the amount is right',Number(o.amount_kobo)===350000,o.amount_kobo);check('access was opened once',Number((await one('select count(*) n from com_grants where user_id=$1',[uid(1)])).n)===1);
 await r.call(1,'POST','/api/billing/verify',{reference:s.reference});check('confirming again changes nothing',Number((await one('select count(*) n from com_ledger where order_id=$1',[o.id])).n)===1);
 const v=(await must(5,'GET','/api/admin/console/overview')).money;check('the owner’s collected total stays at zero',!v.some(x=>x.live&&Number(x.net)),'test money is shown apart');
 const body=JSON.stringify({event:'charge.success',data:{reference:s.reference}}),send=k=>fetch(r.base+'/api/webhooks/paystack',{method:'POST',headers:{'content-type':'application/json','x-paystack-signature':crypto.createHmac('sha512',k).update(body).digest('hex')},body});check('a message signed with this key is accepted',(await send(secret)).status===200);check('a message signed with another key is refused',(await send('someone-else')).status===401);
 code=results.every(x=>x.ok)?0:1;
}catch(e){console.error('STOPPED: '+e.message)}finally{await r.stop()}
const file='paystack-test-result.json';fs.writeFileSync(file,JSON.stringify({at:new Date().toISOString(),contacted_paystack:!practice,results},null,1));console.log(`\n${practice?'PRACTICE RUN: Paystack was not contacted. This proves only that the script works.':code?'Not everything passed.':'All passed against Paystack’s real test system.'} Saved in ${file} (no key inside).`);process.exit(code);
