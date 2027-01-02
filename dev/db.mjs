// Disposable in-memory copy of the production structure for tests. Synthetic data only.
import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
export const uid=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
// The one correct order. A test fails if a migration file is missing from this list.
export const MIGRATIONS=['20261227100000_workspace_billing','20261227110000_plan_limits_and_ai_usage','20261227120000_roles_and_team','20261228100000_crm_core','20261228110000_operations','20261228120000_whatsapp_inbox','20261228130000_account_and_academy','20261228140000_read_speed','20261228150000_bulk_capture_assignment','20261229100000_public_site','20261230100000_commerce','20261231100000_dashboards_and_reservations','20261231110000_crm_customisation','20261231120000_payments_quotations_reports','20261231130000_mail','20261231140000_true_history','20270101100000_service_fee','20270101110000_academy_courses','20270102100000_agreed_plans','20270103100000_sessions_and_security','20270104100000_approved_prices','20270105100000_lifetime_price_by_payment_history','20270106100000_lifetime_introductory_offers','20270107100000_account_known_mail'].map(m=>`supabase/migrations/${m}.sql`);
export async function openDb({migrations=[],folder,ready=false,fee=0}={}){ // folder: keep the data on disk. ready: the folder already holds the finished structure.
 const db=new PGlite(folder);
 if(!ready){await db.exec(read('dev/supabase-shim.sql'));await db.exec(read('supabase/baseline/production-2026-12-26.sql'));
 for(const m of migrations)await db.exec(read(m));
 // The older tests check prices, credit and refunds alone, so they run with the service fee at 0. fee:null keeps the real 20 percent, as the test site and the fee tests do.
 if(fee!==null&&migrations.some(m=>m.includes('service_fee')))await db.query(`update com_settings set value=jsonb_build_object('percent',$1::numeric) where key='service_fee'`,[fee]);}
 // Run one statement as a signed-in user, the way Supabase does.
 db.as=async(user,sql,params=[],role='authenticated')=>{
  await db.query(`select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)`,[user||'',role]);await db.exec(`set role ${role}`);
  try{return await db.query(sql,params)}finally{await db.exec('reset role');await db.query(`select set_config('request.jwt.claim.sub','',false),set_config('request.jwt.claim.role','',false)`)}
 };
 // Test records that only the server may write since the last migration. Before it, people wrote them.
 db.fill=async(user,sql,params)=>{try{return await db.as(user,sql,params)}catch(e){if(!/permission denied/.test(e.message))throw e;return db.query(sql,params)}};
 return db;
}
export const fingerprint=async db=>Object.fromEntries((await db.query(read('dev/fingerprint.sql'))).rows.map(r=>[r.k,r.fp]));
// Two synthetic companies. A: 1 owner, 2 sales, 3 auditor. B: 4 owner. 5 belongs to nobody.
export async function seed(db){
 const A=uid(101),B=uid(102);
 for(let i=1;i<=5;i++)await db.query('insert into auth.users(id,email) values($1,$2)',[uid(i),`user${i}@example.test`]);
 await db.query(`insert into workspaces(id,name) values($1,'Company A'),($2,'Company B')`,[A,B]);
 await db.query(`insert into workspace_members(workspace_id,user_id,role) values($1,$3,'owner'),($1,$4,'sales'),($1,$5,'auditor'),($2,$6,'owner')`,[A,B,uid(1),uid(2),uid(3),uid(4)]);
 for(const [u,w,t] of [[1,A,'A'],[4,B,'B']]){
  const id=(await db.as(uid(u),`insert into contacts(workspace_id,name) values($1,$2) returning id`,[w,`Contact ${t}`])).rows[0].id;
  await db.as(uid(u),`insert into tasks(workspace_id,title) values($1,$2)`,[w,`Task ${t}`]);
  await db.as(uid(u),`insert into products(workspace_id,name) values($1,$2)`,[w,`Product ${t}`]);
  await db.as(uid(u),`insert into message_templates(workspace_id,name,body) values($1,$2,'Hello')`,[w,`Template ${t}`]);
  await db.as(uid(u),`insert into opportunities(workspace_id,title,contact_id) values($1,$2,$3)`,[w,`Opportunity ${t}`,id]);
  await db.as(uid(u),`insert into orders(workspace_id,amount) values($1,100)`,[w]);
  const c=(await db.fill(uid(u),`insert into conversations(workspace_id,contact_id) values($1,$2) returning id`,[w,id])).rows[0].id;
  await db.fill(uid(u),`insert into messages(workspace_id,conversation_id,direction,body) values($1,$2,'inbound','hi')`,[w,c]);
  await db.fill(uid(u),`insert into subscriptions(workspace_id,plan_code) values($1,'x')`,[w]);
  await db.as(uid(u),`insert into wsm_team_collaboration(workspace_id,created_by,kind,title) values($1,$2,'announcement',$3)`,[w,uid(u),`Note ${t}`]);
 }
 return {A,B};
}
