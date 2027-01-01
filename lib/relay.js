// Sends one email through a small script in the owner's own Google account, over ordinary HTTPS. It needs no domain and no paid service, and it works from a free Render service, which may not use the email ports.
// Each message is signed with a shared secret and carries the time and its own number, so nobody else can use the script and a copied message cannot be sent twice.
import crypto from 'node:crypto';
export function relaySettings(env=process.env){const url=String(env.MAIL_RELAY_URL||'').trim(),secret=String(env.WSM_HMAC_SECRET||env.MAIL_RELAY_SECRET||'').trim();if(!url&&!secret)return null;return (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,}\/exec$/.test(url)||env.NODE_ENV==='test'&&/^http:\/\/127\.0\.0\.1:\d+\//.test(url))&&secret.length>=32?{url,secret}:'wrong'}
// type: verification, password_reset, invitation, notice or test.
export async function relaySend({url,secret},{id,to,subject,text,html,type='notice'}){
 const body=JSON.stringify({id:String(id),at:Date.now(),type,to,subject,text,...(html?{html}:{})}),sign=crypto.createHmac('sha256',secret).update(body).digest('hex');let r;
 try{r=await fetch(url,{method:'POST',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},body:JSON.stringify({body,sign})})}catch(e){return {error:e.name==='TimeoutError'?'timeout':'unreachable'}}
 const d=await r.json().catch(()=>null);if(r.ok&&d?.ok)return {id:'relay-'+id};return {error:d?.error?String(d.error).slice(0,40):`refused_${r.status}`,final:['bad_address','invalid_email','unapproved_link'].includes(d?.error)}}
