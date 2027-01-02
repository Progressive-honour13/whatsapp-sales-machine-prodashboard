// Email through Resend, or through a script in the owner's Google account (lib/relay.js). Without either nothing is queued or sent, and the pages say so. The key and the webhook secret stay on this server.
import crypto from 'node:crypto';import {relaySettings,relaySend} from './relay.js';import {plainMail,SENDER,logoBytes,LOGO_ID} from './mail-design.js';
const FROM=/^(?:[^<>\r\n"]{1,80} <)?[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>?$/;
export function registerMail({app,rpc,log,safe,appOrigin}){
 const key=()=>String(process.env.RESEND_API_KEY||'').trim(),from=()=>String(process.env.MAIL_FROM||'').trim(),relay=()=>{const r=relaySettings();return r&&r!=='wrong'?r:null},on=()=>Boolean(key()&&FROM.test(from())||relay());
 async function send(m){
  const look=plainMail(m.subject,m.body);
  if(!key())return relaySend(relay(),{id:m.id,to:m.to_email,subject:m.subject,text:look.text,html:look.html,type:m.kind==='invitation'?'invitation':'notice'});
  let r;try{r=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(15000),headers:{Authorization:`Bearer ${key()}`,'Content-Type':'application/json','Idempotency-Key':m.id},body:JSON.stringify({from:from().includes('<')?from():`${SENDER} <${from()}>`,to:[m.to_email],subject:m.subject,text:look.text,html:look.html,attachments:[{filename:'wsm-pro.png',content:logoBytes.toString('base64'),content_id:LOGO_ID}],...(process.env.MAIL_REPLY_TO?{reply_to:process.env.MAIL_REPLY_TO}:{})})})}
  catch(e){return {error:e.name==='TimeoutError'?'timeout':'unreachable'}}
  const d=await r.json().catch(()=>({}));if(r.ok&&d.id)return {id:String(d.id)};
  // Too many requests, a used-up daily allowance and faults on their side pass. A refused address or sender does not.
  return {error:`refused_${r.status}`,final:r.status>=400&&r.status<500&&![401,403,408,409,429].includes(r.status)};
 }
 let busy=false;
 async function flush(){if(!on()||busy)return 0;busy=true;let n=0;try{for(;;){const due=await rpc('wsm_mail_take',{p_limit:10});for(const m of due){const x=await send(m);await rpc('wsm_mail_done',{p_id:m.id,p_ok:Boolean(x.id),p_provider_id:x.id||null,p_error:x.error||null,p_final:Boolean(x.final)});if(x.id)n++;else log('warn','mail_not_sent',{mail:m.id,kind:m.kind,error:x.error})}if(due.length<10)break}}catch(e){log('error','mail_queue_failed',{error:e.reason||e})}finally{busy=false}return n}
 const plans=()=>on()&&appOrigin()?rpc('wsm_mail_plans',{p_origin:appOrigin()}).then(flush).catch(e=>log('error','mail_plans_failed',{error:e.reason||e})):null;
 const every=Number(process.env.WSM_MAIL_EVERY_MS)||60000;setInterval(flush,every).unref();setTimeout(plans,every).unref();setInterval(plans,36e5).unref();
 // Resend signs its reports: HMAC-SHA256 over id.time.body with the secret after "whsec_". Old reports are refused, so a copied one cannot be replayed later.
 app.post('/api/webhooks/resend',async(req,res)=>{
  const secret=String(process.env.RESEND_WEBHOOK_SECRET||'').trim();if(!/^whsec_/.test(secret))return safe(res,503,'MAIL_WEBHOOK_NOT_CONFIGURED','Email reports are not configured.');
  const id=String(req.get('svix-id')||''),at=String(req.get('svix-timestamp')||''),want=crypto.createHmac('sha256',Buffer.from(secret.slice(6),'base64')).update(`${id}.${at}.`).update(req.rawBody||Buffer.alloc(0)).digest(),given=String(req.get('svix-signature')||'').split(' ').slice(0,10).map(s=>s.split(',')).filter(([v])=>v==='v1').map(([,s])=>Buffer.from(s||'','base64'));
  if(!id||!(Math.abs(Date.now()/1000-Number(at))<300)||!given.some(g=>g.length===want.length&&crypto.timingSafeEqual(g,want)))return safe(res,401,'INVALID_WEBHOOK_SIGNATURE','The report could not be verified.');
  const what={'email.delivered':'delivered','email.bounced':'bounced','email.complained':'complained'}[req.body?.type],mail=req.body?.data?.email_id;
  if(what&&mail)try{await rpc('wsm_mail_event',{p_provider_id:String(mail).slice(0,100),p_event:what})}catch(e){log('error','mail_report_failed',{error:e.reason||e});return safe(res,503,'TRY_AGAIN','Please send this again.')}
  res.json({received:true});
 });
 const add=async(kind,to,subject,body,workspace,once)=>{if(!on())return 'off';const r=await rpc('wsm_mail_add',{p_kind:kind,p_to:to,p_subject:subject,p_body:body,p_workspace:workspace||null,p_key:once||null});if(r==='queued')setImmediate(flush);return r};
 // Registered again with a known address: the mailbox is told, the page is not. Without an email service or the database step nothing happens, as before.
 const alreadyHere=async email=>{if(!on()||!appOrigin())return;try{await rpc('wsm_account_known_mail',{p_to:email,p_subject:'You already have a WSM PRO account',p_body:`Somebody, we hope you, tried to register at WSM PRO with this address. It already has an account, so nothing was changed and no new account was made.\n\nSign in here with your usual password:\n${appOrigin()}/login\n\nYou do not remember the password? Choose “Forgot password?” on that page, and we send you a link for a new one. It was not you? Then you need to do nothing.`});flush()}catch(e){if(!/PGRST202|42883/.test(e.reason?.code||e.code||e.message||''))log('warn','known_address_mail_failed',{error:e.reason||e})}};
 return {on,add,alreadyHere,flush,plans,totals:()=>rpc('wsm_mail_totals',{})};
}
