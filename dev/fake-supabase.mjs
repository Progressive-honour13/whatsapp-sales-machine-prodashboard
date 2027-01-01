// Small local stand-in for Supabase's web API, backed by the production-identical test database.
import http from 'node:http';
import {uid} from './db.mjs';
// fresh: signed in with a password just now. Otherwise the sign-in is a day old.
export const token=(n,fresh,more={})=>`eyJhbGciOiJub25lIn0.${Buffer.from(JSON.stringify({sub:uid(n),exp:4102444800,...(fresh?{amr:[{method:'password',timestamp:FRESH}]}:{}),...more})).toString('base64url')}.test`;const FRESH=Math.floor(Date.now()/1000);
const SERVICE='local-service-key';const q=s=>'"'+s.replace(/"/g,'""')+'"';
// signIn: a full local sign-in service (dev/test-site/sign-in.mjs) instead of the five fixed test users. port and secret: fixed values for a test site.
export async function startSupabase(db,{signIn,port=0,secret=SERVICE}={}){
 const state={unconfirmed:new Set(),down:false,calls:[],mails:[],waiting:new Set()};let chain=Promise.resolve();
 const handle=async(req,body)=>{
  const url=new URL(req.url,'http://x'),bearer=(req.headers.authorization||'').replace('Bearer ','');
  const s=(()=>{try{return JSON.parse(Buffer.from(String(bearer).split('.')[1],'base64url').toString()).session_id}catch{}})(),withSession=i=>s?token(i,false,{session_id:s}):'',more=(()=>{try{return +JSON.parse(Buffer.from(String(bearer).split('.')[1],'base64url').toString()).sub.slice(-12)||0}catch{return 0}})(),n=[1,2,3,4,5,6,7,8,9,more].find(i=>token(i)===bearer||token(i,true)===bearer||withSession(i)===bearer),service=bearer===secret;
  if(signIn){const x=await signIn.answer(req,url,body,bearer,service);if(x)return x}
  const user=signIn?await signIn.user(bearer):n&&{id:uid(n),aud:'authenticated',role:'authenticated',email:`user${n}@example.test`,user_metadata:{},app_metadata:{},created_at:'2026-01-01T00:00:00Z',email_confirmed_at:state.unconfirmed.has(n)?null:'2026-01-01T00:00:00Z'};
  if(url.pathname==='/auth/v1/user'&&req.method==='GET')return user&&(await db.query('select 1 from auth.users where id=$1',[user.id])).rows.length?[200,user]:[401,{message:'invalid token'}];
  // A new account must confirm its address first, like the real service. state.confirm is what opening the emailed link does.
  if(url.pathname==='/auth/v1/signup'){const b=JSON.parse(body||'{}'),m=/^user(\d)@/.exec(b.email||'');if(!m)return [400,{code:'validation_failed',message:'Unable to validate email address'}];state.waiting.add(+m[1]);state.mails.push(['signup',b.email]);await db.query('insert into auth.users(id,email) values($1,$2) on conflict do nothing',[uid(+m[1]),b.email]);return [200,{id:uid(+m[1]),aud:'authenticated',email:b.email,user_metadata:b.data||{},app_metadata:{},identities:[]}];}
  if(url.pathname==='/auth/v1/resend'){state.mails.push(['resend',JSON.parse(body||'{}').email]);return [200,{}];}
  if(url.pathname==='/auth/v1/token'&&state.waiting.has(+(/^user(\d)@/.exec(JSON.parse(body||'{}').email||'')||[])[1]))return [400,{code:'email_not_confirmed',message:'Email not confirmed'}];
  if(url.pathname==='/auth/v1/token'){const m=/^user(\d)@/.exec(JSON.parse(body||'{}').email||'');return m?[200,{access_token:token(+m[1],true),token_type:'bearer',expires_in:3600,expires_at:4102444800,refresh_token:'r',user:{id:uid(+m[1]),aud:'authenticated',role:'authenticated',email:`user${m[1]}@example.test`,user_metadata:{},app_metadata:{}}}]:[400,{message:'Invalid login'}];}
  if(/^\/auth\/v1\/admin\/users\//.test(url.pathname)&&req.method==='DELETE'){if(!service)return [403,{message:'no'}];await db.query('delete from auth.users where id=$1',[url.pathname.split('/').pop()]);return [200,{}];}
  if(url.pathname==='/auth/v1/user'&&req.method==='PUT')return [200,user];
  if(url.pathname==='/auth/v1/settings')return [200,{mailer_autoconfirm:Boolean(state.autoconfirm)}];
  if(url.pathname.startsWith('/auth/'))return [200,{}];
  if(state.down)return [503,{message:'database unavailable',code:'53300'}];
  const role=service?'service_role':user?'authenticated':'anon',run=(sql,p)=>db.as(user?.id||'',sql,p,role);
  const rpc=url.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/);
  if(rpc){const a=JSON.parse(body||'{}'),k=Object.keys(a);const r=await run(`select ${q(rpc[1])}(${k.map((x,i)=>`${q(x)}=>$${i+1}`).join(',')}) v`,k.map(x=>['p_ids','p_kinds','p_choices'].includes(x)?a[x]:a[x]&&typeof a[x]==='object'?JSON.stringify(a[x]):a[x]));return [200,r.rows[0].v];}
  const t=url.pathname.match(/^\/rest\/v1\/(\w+)$/)[1],params=[],where=[],bind=v=>{params.push(v);return `$${params.length}`};
  let select=url.searchParams.get('select')||'*',order='',limit='';
  for(const [k,v] of url.searchParams){if(['select','columns','on_conflict'].includes(k))continue;if(k==='order'){const [c,d]=v.split('.');order=` order by ${q(c)} ${d==='desc'?'desc':'asc'}`;continue}if(k==='limit'){limit+=` limit ${Number(v)}`;continue}if(k==='offset'){limit+=` offset ${Number(v)}`;continue}
   if(v==='is.null'){where.push(`${q(k)} is null`);continue}if(v.startsWith('in.(')){where.push(`${q(k)}::text in (${v.slice(4,-1).split(',').map(x=>bind(x.replace(/^"|"$/g,'')))})`);continue}
   const [,op,val]=v.match(/^(\w+)\.([\s\S]*)$/);where.push(`${q(k)}${op==='ilike'?'::text ilike':{eq:'::text =',gt:'>',lt:'<'}[op]} ${bind(val)}${op==='gt'?'::timestamptz':''}`);}
  const W=where.length?' where '+where.join(' and '):'';
  const embed=select.match(/,?workspaces\(([^)]*)\)/);if(embed)select=select.replace(embed[0],'');
  const cols=(select==='*'?'*':select.split(',').map(q).join(','))+(embed?`,(select row_to_json(w) from workspaces w where w.id=${q(t)}.workspace_id) as workspaces`:'');
  let rows;const count={};
  if(req.method==='HEAD'||/count=exact/.test(req.headers.prefer||''))count.n=(await run(`select count(*)::int c from ${q(t)}${W}`,params)).rows[0].c;
  if(req.method==='HEAD')return [200,null,{'content-range':`*/${count.n}`}];
  if(req.method==='GET')rows=(await run(`select ${cols} from ${q(t)}${W}${order}${limit}`,params)).rows;
  if(req.method==='POST'){const list=[JSON.parse(body)].flat();rows=[];for(const o of list){const k=Object.keys(o);rows.push(...(await run(`insert into ${q(t)}(${k.map(q)}) values(${k.map((_,i)=>'$'+(i+1))}) ${url.searchParams.get('on_conflict')?`on conflict(${url.searchParams.get('on_conflict').split(',').map(q)}) do update set ${k.map(x=>`${q(x)}=excluded.${q(x)}`)} `:''}returning *`,k.map(x=>x!=='tags'&&o[x]&&typeof o[x]==='object'?JSON.stringify(o[x]):o[x]))).rows);}}
  if(req.method==='PATCH'){const o=JSON.parse(body),k=Object.keys(o);rows=(await run(`update ${q(t)} set ${k.map(x=>`${q(x)}=${bind(o[x])}`)}${W} returning *`,params)).rows;}
  if(req.method==='DELETE')rows=(await run(`delete from ${q(t)}${W} returning *`,params)).rows;
  if(/vnd\.pgrst\.object/.test(req.headers.accept||''))return rows.length===1?[200,rows[0]]:[406,{code:'PGRST116',details:`The result contains ${rows.length} rows`,message:'not one row'}];
  return [req.method==='POST'?201:200,rows,count.n!==undefined?{'content-range':`0-${rows.length}/${count.n}`}:{}];
 };
 const server=http.createServer((req,res)=>{
  const cors={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'};
  if(req.method==='OPTIONS'){res.writeHead(204,cors);return res.end()}
  let b='';req.on('data',d=>b+=d).on('end',()=>{chain=chain.then(async()=>{let out;try{out=await handle(req,b)}catch(e){out=[e.code==='42P01'?404:e.code==='42501'?403:400,{code:e.code,message:e.message}]}
   state.calls.push(`${req.method} ${req.url.split('?')[0]} ${out[0]}`);res.writeHead(out[0],{'content-type':'application/json',...cors,...(out[2]||{})});res.end(out[1]===null?'':JSON.stringify(out[1]));});});
 });
 await new Promise(r=>server.listen(port,'127.0.0.1',r));
 return {url:`http://127.0.0.1:${server.address().port}`,state,service:secret,close:()=>server.close()};
}
