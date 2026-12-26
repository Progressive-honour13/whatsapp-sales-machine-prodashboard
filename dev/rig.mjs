import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import net from 'node:net';
import {openDb,seed} from './db.mjs';import {startSupabase,token} from './fake-supabase.mjs';
const port=()=>new Promise(r=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p))})});
export const dir=process.env.SERVER_DIR||path.resolve(new URL('..',import.meta.url).pathname);
export async function startRig({env={},migrations=[],before}={}){
 const db=await openDb({migrations}),ids=await seed(db);if(before)await before(db,ids);
 const sb=await startSupabase(db),p=await port(),mock=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'wsm-')),'calls');fs.writeFileSync(mock,'');
 const child=spawn(process.execPath,['--import',new URL('./mock-providers.mjs',import.meta.url).href,'server.js'],{cwd:dir,env:{PATH:process.env.PATH,PORT:p,NODE_ENV:'production',MOCK_LOG:mock,SUPABASE_URL:sb.url,SUPABASE_ANON_KEY:'local-anon-key',SUPABASE_SERVICE_ROLE_KEY:sb.service,PAYSTACK_SECRET_KEY:'local-paystack',WHATSAPP_ACCESS_TOKEN:'local-wa',WHATSAPP_PHONE_NUMBER_ID:'1',TINYFISH_API_KEY:'local-tf',APP_ORIGIN:`https://wsm.example.test`,...env}});
 let logs='';child.stdout.on('data',d=>logs+=d);child.stderr.on('data',d=>logs+=d);
 const base=`http://127.0.0.1:${p}`;for(let i=0;i<100;i++){try{await fetch(base+'/api/health');break}catch{await new Promise(r=>setTimeout(r,80))}}
 const call=async(user,method,url,body,headers={})=>{const r=await fetch(base+url,{method,headers:{...(user?{authorization:`Bearer ${token(user)}`}:{}),...(body!==undefined?{'content-type':'application/json'}:{}),'x-workspace-id':user===4?ids.B:ids.A,...headers},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)});const text=await r.text();let json;try{json=JSON.parse(text)}catch{}return {status:r.status,json,text,headers:r.headers}};
 return {db,sb,base,call,...ids,logs:()=>logs,outside:()=>fs.readFileSync(mock,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse),stop:async()=>{child.kill();sb.close();await db.close()}};
}
export const BILLING_TABLES=async db=>{await db.exec(fs.readFileSync(new URL('./billing-tables.sql',import.meta.url),'utf8'))};
export const plan=(db,user,code,expires=null)=>db.query(`insert into wsm_billing_subscriptions(user_id,plan_code,status,expires_at,last_payment_reference,amount_kobo) values($1,$2,'active',$3,'ref-seed',1)`,[user,code,expires]);
