// Sends one email through a small script in the owner's own Google account, over ordinary HTTPS. It needs no domain and no paid service, and it works from a free Render service, which may not use the email ports.
// Each message is signed with a shared secret and carries the time and its own number, so nobody else can use the script and a copied message cannot be sent twice.
import crypto from 'node:crypto';import {logoBytes,LOGO_ID} from './mail-design.js';
export function relaySettings(env=process.env){const url=String(env.MAIL_RELAY_URL||'').trim(),secret=String(env.WSM_HMAC_SECRET||env.MAIL_RELAY_SECRET||'').trim();if(!url&&!secret)return null;return (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(url)||env.NODE_ENV==='test'&&/^http:\/\/127\.0\.0\.1:\d+\//.test(url))&&secret.length>=32?{url,secret}:'wrong'}
// Sends one signed request to the script and gives back its answer.
async function ask({url,secret},message,wait=20000){
 const body=JSON.stringify({at:Date.now(),...message}),sign=crypto.createHmac('sha256',secret).update(body).digest('hex');let r;
 try{r=await fetch(url,{method:'POST',signal:AbortSignal.timeout(wait),headers:{'Content-Type':'application/json'},body:JSON.stringify({body,sign})})}catch(e){return {error:e.name==='TimeoutError'?'timeout':'unreachable'}}
 const d=await r.json().catch(()=>null);return r.ok&&d?.ok?d:{error:d?.error?String(d.error).slice(0,40):`refused_${r.status}`}}
// type: verification, password_reset, invitation, notice or test.
export async function relaySend(to,{id,to:address,subject,text,html,type='notice'}){
 const d=await ask(to,{id:String(id),type,to:address,subject,text,...(html?{html,...(html.includes('cid:'+LOGO_ID)?{logo:logoBytes.toString('base64')}:{})}:{})});
 return d.error?{error:d.error,final:['bad_address','invalid_email','unapproved_link'].includes(d.error)}:{id:'relay-'+id}}
// Tries again after a short breakdown. Every try carries the same number, and the script sends a number only once, so the customer never gets two.
export async function relayDeliver(to,m,waits=[2000,8000]){let x;for(let i=0;;i++){x=await relaySend(to,m);if(x.id||x.final||i>=waits.length||!/^(timeout|unreachable|delivery_failed|refused_(429|5\d\d))$/.test(x.error))return x;await new Promise(r=>setTimeout(r,waits[i]))}}
// The script can also keep one locked note for the staging site, whose own disk is emptied whenever it sleeps. What is in it is encrypted before it leaves the server.
export const relayKeep=(to,data)=>ask(to,{id:crypto.randomUUID(),type:'keep',data},30000);
export const relayKept=to=>ask(to,{id:crypto.randomUUID(),type:'kept'},30000);
