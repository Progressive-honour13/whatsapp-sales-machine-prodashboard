// The one public address of the hosted staging site. Everything behind it (the real WSM Pro server, the start page, the sign-in stand-in) listens inside the machine only.
// Visitors meet the website, registration and sign-in as on the live site, with no code. Only the owner's test desk under /test/ asks for one, because it shows the passwords of the test accounts and the links in everybody's test emails.
import http from 'node:http';import crypto from 'node:crypto';import {relaySettings} from '../../lib/relay.js';
export function settings(){
 const code=String(process.env.STAGING_ACCESS_CODE||'').trim(),origin=String(process.env.STAGING_ORIGIN||process.env.RENDER_EXTERNAL_URL||'').replace(/\/$/,''),stop=t=>{console.error(t);process.exit(1)};
 if(code.length<16)stop('Set STAGING_ACCESS_CODE to at least 16 characters.');if(!/^https?:\/\/[^/]+$/.test(origin))stop('Set STAGING_ORIGIN to the public address of this site.');
 // A staging copy must never be joined to a real service by mistake.
 for(const k of ['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','DATABASE_URL','PAYSTACK_SECRET_KEY','META_APP_SECRET','RESEND_API_KEY'])if(process.env[k])stop(`${k} is set. This staging site uses its own database and simulated services only. Remove the setting.`);
 // The one outside company it may talk to: Paystack's own test system, where no money moves. A live key is refused.
 const paystackTest=String(process.env.PAYSTACK_TEST_KEY||'').trim();if(paystackTest&&!/^sk_test_[A-Za-z0-9]{10,}$/.test(paystackTest))stop('PAYSTACK_TEST_KEY must be a Paystack TEST secret key. It starts with sk_test_. A live key is refused.');
 // Real sign-in emails, sent by a small script in the owner's own Google account (docs/EMAIL-RELAY.md). Both settings or neither.
 // Only the address has to be set. The secret comes from the owner's code, so nobody types or sends one; the test desk puts it into the script.
 const mac=t=>crypto.createHmac('sha256',code).update(t).digest('base64url'),ownSecret=String(process.env.WSM_HMAC_SECRET||process.env.MAIL_RELAY_SECRET||'').trim(),relaySecret=ownSecret||mac('mail script'),relay=process.env.MAIL_RELAY_URL?.trim()?relaySettings({...process.env,WSM_HMAC_SECRET:relaySecret}):null;if(relay==='wrong')stop('MAIL_RELAY_URL must be a Google script address ending in /exec.');
 return {code,origin,mac,paystackTest,relay,relaySecret,ownSecret:Boolean(ownSecret),realMail:Boolean(relay),port:Number(process.env.PORT)||10000,password:email=>'Test-'+mac('password:'+email).replace(/[-_]/g,'x').slice(0,12)+'7'};
}
export function openFront({code,origin,mac,port,paystackTest,realMail,limitMail=6},{site,desk,auth}){
 const pass=mac('door'),secure=origin.startsWith('https')?'; Secure':'',same=(a,b)=>{const x=crypto.createHash('sha256').update(a).digest(),y=crypto.createHash('sha256').update(b).digest();return crypto.timingSafeEqual(x,y)};let tries=[];const seen=new Map();
 // The stand-in for the sign-in service has no limits of its own. Per address: 30 tries in five minutes, as Supabase does; emails 6 an hour.
 const slow=(req,p)=>{const t=Date.now(),mail=/\/(signup|resend|recover)$/.test(p),k=(mail?'m ':'t ')+String(req.headers['cf-connecting-ip']||req.socket.remoteAddress),span=mail?36e5:3e5;if(seen.size>5000)seen.clear();const l=(seen.get(k)||[]).filter(x=>t-x<span);l.push(t);seen.set(k,l);return l.length>(mail?limitMail:30)};
 const door=(note='')=>`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>WSM Pro test desk</title><style>body{font:16px/1.55 system-ui,"Segoe UI",sans-serif;margin:0;background:#f8f7f3;color:#14213d}main{max-width:420px;margin:14vh auto 0;padding:24px}h1{font-size:26px;margin:0 0 8px}label{display:block;margin:20px 0 14px}input{display:block;width:100%;box-sizing:border-box;font:inherit;padding:11px;margin-top:6px;border:1px solid #8a8a80;border-radius:8px}button{font:inherit;background:#0e1b36;color:#fff;border:0;border-radius:8px;padding:12px 20px}.no{color:#a3271c}</style><main><h1>Test desk</h1><p>For the owner of this test site only. Visitors do not need it: <a href="/">open the website</a>.</p>${note?`<p class="no" role="alert">${note}</p>`:''}<form method="post" action="/test/enter"><label>Owner’s code<input name="code" type="password" autocomplete="off" required autofocus></label><button>Open the test desk</button></form></main></html>`;
 const page=(res,status,body,h={})=>{res.writeHead(status,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':'noindex, nofollow','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'",'referrer-policy':'no-referrer',...h});res.end(body)};
 const on=(req,res,to,path)=>{const h={...req.headers};delete h.cookie;if(to===desk)h.host=new URL(origin).host;const out=http.request({host:'127.0.0.1',port:to,method:req.method,path,headers:h},x=>{const o={...x.headers,'x-robots-tag':'noindex, nofollow'};if(to===auth)for(const k of Object.keys(o))if(k.startsWith('access-control-'))delete o[k];res.writeHead(x.statusCode,o);x.pipe(res)});out.on('error',()=>{if(!res.headersSent)page(res,502,door('The website is starting. Try again in a minute.'));else res.destroy()});req.pipe(out);res.on('close',()=>out.destroy())};
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://x'),p=u.pathname,inside=(req.headers.cookie||'').split(/; */).some(c=>c.startsWith('wsm_door=')&&same(c.slice(9),pass));
  if(p==='/test/enter'&&req.method==='POST'){let b='';req.on('data',d=>{b+=d;if(b.length>2000)req.destroy()});req.on('end',()=>{const t=Date.now();tries=tries.filter(x=>t-x<6e4);if(tries.length>=10)return page(res,429,door('Too many tries. Wait one minute.'));if(!same(new URLSearchParams(b).get('code')?.trim()||'',code)){tries.push(t);return page(res,401,door('That code is not right.'))}page(res,303,'',{location:'/test/','set-cookie':`wsm_door=${pass}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax${secure}`})});return}
  // Paystack has no access code. Its notices are checked by the server itself, which refuses any without the right signature.
  if(paystackTest&&p==='/api/webhooks/paystack'&&req.method==='POST')return on(req,res,site,'/api/webhooks/paystack');
  // The simulated payment page belongs to the customer's journey. Its address holds a reference nobody can guess.
  if(/^\/test\/pay\/[\w-]{6,80}$/.test(p))return on(req,res,desk,req.url.slice(5));
  if((p==='/test'||p.startsWith('/test/'))&&!inside)return page(res,401,door());
  if(p==='/test'){res.writeHead(303,{location:'/test/'});return res.end()}
  if(p.startsWith('/test/'))return on(req,res,desk,req.url.slice(5));
  // The browser signs in through this same address. The database part of the stand-in stays closed to the outside.
  if(p==='/config.js'){res.writeHead(200,{'content-type':'text/javascript; charset=utf-8','cache-control':'no-store'});return res.end(`window.WSM_CONFIG=${JSON.stringify({supabaseUrl:origin,supabaseAnonKey:'public-key',...(realMail?{}:{mailOff:true})})};`)}
  if(p.startsWith('/auth/v1/')&&!p.startsWith('/auth/v1/admin')){if(req.method==='POST'&&/\/(signup|resend|recover|token)$/.test(p)&&!/grant_type=refresh_token/.test(u.search)&&slow(req,p)){res.writeHead(429,{'content-type':'application/json'});return res.end('{"code":"over_request_rate_limit","error_code":"over_request_rate_limit","msg":"Too many requests"}')}return on(req,res,auth,req.url)}
  if(/^\/(auth|rest)\/v1(\/|$)/.test(p)){res.writeHead(404);return res.end()}
  on(req,res,site,req.url)});
 return new Promise(r=>server.listen(port,'0.0.0.0',()=>r(server)));
}
