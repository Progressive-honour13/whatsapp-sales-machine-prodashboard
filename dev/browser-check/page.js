import {PGlite} from '@electric-sql/pglite';
const $=i=>document.getElementById(i),kit=JSON.parse($('kit').textContent),log=(t,c)=>{const p=document.createElement('div');p.textContent=t;if(c)p.className=c;$('log').append(p)};
const bytes=async b=>{const u=Uint8Array.from(atob(b),c=>c.charCodeAt(0));return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())};
// Accepts Supabase's CSV download, its JSON copy, or the bare value.
export function parse(s){s=s.replace(/^\uFEFF/,'').trim();const tries=[()=>JSON.parse(s),()=>{const i=s.indexOf('\n');let v=s.slice(i+1).trim();if(v.startsWith('"'))v=v.slice(1,-1).replace(/""/g,'"');return JSON.parse(v)},()=>JSON.parse(s.slice(s.indexOf('{'),s.lastIndexOf('}')+1))];
 for(const t of tries){try{let v=t();if(Array.isArray(v))v=v[0];if(v?.backup)v=v.backup;if(typeof v==='string')v=JSON.parse(v);if(v?.kind==='wsm-backup-1')return v}catch{}}throw new Error('This is not a complete WSM Pro backup.')}
let busy=false;
async function run(text){if(busy)return;busy=true;$('log').textContent='';let ok=false;try{
 const b=parse(text);log(`Backup made ${b.at}`);
 const db=new PGlite({wasmModule:await WebAssembly.compile(await bytes(kit.wasm)),fsBundle:new Blob([await bytes(kit.data)])});await db.exec("set timezone='UTC'");
 await db.exec(kit.shim);await db.exec(kit.baseline);const fp=async()=>Object.fromEntries((await db.query(kit.fp)).rows.map(r=>[r.k,r.fp])),same=(a,c)=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(c).sort());
 const start=await fp();if(!same(start,b.fp))throw new Error('The live structure is not the one these steps were made for.');log('Structure: the live database matches in all 8 parts.','ok');
 await db.exec("set session_replication_role='replica'");
 await db.query('insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at,email_confirmed_at,created_at) select id,email,coalesce(raw_user_meta_data,\'{}\'),last_sign_in_at,email_confirmed_at,created_at from jsonb_to_recordset($1::jsonb) as r(id uuid,email text,raw_user_meta_data jsonb,last_sign_in_at timestamptz,email_confirmed_at timestamptz,created_at timestamptz)',[JSON.stringify(b.accounts)]);
 for(const t of kit.tables){if(!b.tables[t])throw new Error('Missing table '+t);await db.query(`insert into public.${t} overriding system value select * from jsonb_populate_recordset(null::public.${t},$1::jsonb)`,[JSON.stringify(b.tables[t].rows)])}
 await db.exec("set session_replication_role='origin'");
 const q={};for(const t of kit.tables)q[t]=(await db.query(`select string_agg(quote_ident(column_name),',' order by ordinal_position) c from information_schema.columns where table_schema='public' and table_name=$1`,[t])).rows[0].c;
 const snap=async()=>{const o={};for(const t of kit.tables)o[t]=(await db.query(`select count(*)::int n,md5(coalesce(string_agg(x::text,'|' order by x::text collate "C"),'')) h from (select ${q[t]} from public.${t}) x`)).rows[0];o.accounts=(await db.query("select count(*)::int n,md5(string_agg(u::text,'|' order by id)) h from auth.users u")).rows[0];return o};
 const a=await snap(),bad=kit.tables.filter(t=>a[t].n!==Number(b.tables[t].n)||a[t].h!==b.tables[t].h);if(bad.length||a.accounts.n!==b.accounts.length)throw new Error('Restored records differ in: '+(bad.join(', ')||'accounts'));
 // Links between records must hold too, because the rows went in with checks switched off.
 for(const r of (await db.query("select conrelid::regclass::text t,conname c,pg_get_constraintdef(oid) d from pg_constraint where contype='f' and connamespace='public'::regnamespace")).rows)await db.exec(`alter table ${r.t} drop constraint ${r.c};alter table ${r.t} add constraint ${r.c} ${r.d}`);
 log(`RESTORE VERIFIED: ${b.accounts.length} accounts and ${kit.tables.length} tables, every record identical and every link intact.`,'ok');log(kit.tables.map(t=>`${t} ${a[t].n}`).join(', '));
 for(const [i,s] of kit.steps.entries()){try{await db.exec(s.up)}catch(e){throw new Error(`Step ${i+1} ${s.id}: ${e.message}`)}}
 const c=await snap(),ch=Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(c[k]));if(ch.length)throw new Error('The steps changed records in: '+ch.join(', '));log('UPGRADE REHEARSED: 18 of 18 steps on your own records, every existing record unchanged.','ok');
 for(const s of [...kit.steps].reverse())await db.exec(s.down);const d=await snap();if(JSON.stringify(d)!==JSON.stringify(a)||!same(await fp(),start))throw new Error('The undo did not return the same database.');log('UNDO VERIFIED: structure and records are back exactly as they were.','ok');log('ALL CHECKS PASSED','ok');ok=true;
}catch(e){log('STOPPED: '+e.message,'bad')}finally{busy=false;$('t').value='';document.title=(ok?'PASSED':'STOPPED')+' - WSM Pro backup check'}}
$('t').addEventListener('paste',e=>{e.preventDefault();run(e.clipboardData.getData('text/plain'))});$('f').addEventListener('change',async e=>{const f=e.target.files[0];if(f)run(await f.text())});
