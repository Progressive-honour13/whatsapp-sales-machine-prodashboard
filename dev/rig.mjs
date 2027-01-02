import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';
import crypto from 'node:crypto';
import {openDb,seed,uid,MIGRATIONS} from './db.mjs';import {startSupabase,token} from './fake-supabase.mjs';
const port=()=>new Promise(r=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p))})});
export const dir=process.env.SERVER_DIR||path.resolve(new URL('..',import.meta.url).pathname);
export async function startRig({env={},migrations=MIGRATIONS,before,fee,signIn,dates=false}={}){
 const db=await openDb({migrations,fee}),ids=await seed(db);
 // The tests of other things are written for the first offer. From 6 January 2027 its end is moved ahead for them; dates:true keeps the real schedule.
 if(!dates&&migrations.length>22&&Date.now()>Date.parse('2027-01-06T17:19:00Z'))await db.exec(`update wsm_plan_prices set valid_from=valid_from+interval '20 years',valid_until=valid_until+interval '20 years' where code='lifetime_pro' and valid_from>'2026-06-01';update wsm_plan_prices set valid_until=date_trunc('minute',now()+interval '5 days') where code='lifetime_pro' and valid_from<'2026-06-01'`);if(before)await before(db,ids);
 const sb=await startSupabase(db,signIn?{signIn:await signIn(db)}:{}),p=await port(),mock=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'wsm-')),'calls');fs.writeFileSync(mock,'');
 const child=spawn(process.execPath,['--import',new URL('./mock-providers.mjs',import.meta.url).href,'server.js'],{cwd:dir,env:{PATH:process.env.PATH,PORT:p,NODE_ENV:'production',MOCK_LOG:mock,SUPABASE_URL:sb.url,SUPABASE_ANON_KEY:'local-anon-key',SUPABASE_SERVICE_ROLE_KEY:sb.service,PAYSTACK_SECRET_KEY:'local-paystack',WHATSAPP_ACCESS_TOKEN:'local-wa',WHATSAPP_PHONE_NUMBER_ID:'1',TINYFISH_API_KEY:'local-tf',CLOUDFLARE_ACCOUNT_ID:'0123456789abcdef'.repeat(2),CLOUDFLARE_AI_TOKEN:'local-ai',WHATSAPP_VERIFY_TOKEN:'local-verify',META_APP_SECRET:'local-meta',WSM_CHANNEL_KEY:'ab'.repeat(32),APP_ORIGIN:`https://wsm.example.test`,WSM_LIFETIME_ON_SALE:'true',...env}});
 let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 const base=`http://127.0.0.1:${p}`;for(let i=0;i<100;i++){try{await fetch(base+'/api/health');break}catch{await new Promise(r=>setTimeout(r,80))}}
 const call=async(user,method,url,body,headers={})=>{const r=await fetch(base+url,{method,headers:{...(user?{authorization:`Bearer ${token(user,headers.fresh)}`}:{}),...(body!==undefined?{'content-type':'application/json'}:{}),'x-workspace-id':user===4?ids.B:ids.A,...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)});const text=await r.text();let json;try{json=JSON.parse(text)}catch{}return {status:r.status,json,text,headers:r.headers}};
 // A correctly signed Paystack message, exactly as Paystack would sign it.
 const hook=(event,data)=>{const body=JSON.stringify({event,data});return call(null,'POST','/api/webhooks/paystack',body,{'x-paystack-signature':crypto.createHmac('sha512','local-paystack').update(body).digest('hex')})};
 const meta=value=>{const body=JSON.stringify({object:'whatsapp_business_account',entry:[{changes:[{field:'messages',value}]}]});return call(null,'POST','/api/webhooks/whatsapp',body,{'x-hub-signature-256':'sha256='+crypto.createHmac('sha256','local-meta').update(body).digest('hex')})};
 const mockState=o=>fs.writeFileSync(mock+'.state',JSON.stringify(o));
 return {db,sb,base,call,hook,meta,mockState,...ids,logs:()=>logs,outside:()=>fs.readFileSync(mock,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),stop:async()=>{child.kill();sb.close();await db.close()}};
}
// Give a workspace a plan through the real order and activation functions.
let k=0;export const plan=async(db,workspace,user,product)=>{const reference=`seed_ref_${++k}_${Date.now()}`,as=(sql,a)=>db.as('',sql,a,'service_role');
 const o=(await as('select wsm_create_order(p_workspace=>$1,p_user=>$2,p_product=>$3,p_reference=>$4) v',[workspace,uid(user),product,reference])).rows[0].v;if(!o.ok)throw Error(JSON.stringify(o));
 const a=(await as('select wsm_activate_order(p_reference=>$1,p_amount_kobo=>$2,p_currency=>$3) v',[reference,o.totalKobo??o.chargeKobo,'NGN'])).rows[0].v;if(!a.activated)throw Error(JSON.stringify(a));return {...o,...a}};
