import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { log, requestLog } from './lib/log.js';
import { rateLimit, clientIp, byUser } from './lib/rate-limit.js';
import { registerSessions } from './lib/sessions.js';
import {registerSite} from './lib/site.js';import {PLAN_NAMES,planLabel} from './public/plan-names.js';import {registerSiteApi} from './lib/site-api.js';import {registerCommerce} from './lib/commerce.js';import {registerAdmin} from './lib/admin.js';import {registerAcademy} from './lib/academy-api.js';import {registerMail} from './lib/mail.js';
import { registerFeatures, currencyCode, extraSchemas } from './lib/features.js';
import { international, localPhone } from './lib/phones.js';

const app=express(), root=path.dirname(fileURLToPath(import.meta.url));
const PORT=Number(process.env.PORT||3000),VERSION='0.26.0-dev';
// Temporary owner-controlled verification mode. Enable only while testing; turn off before public launch.
const WSM_TEST_MODE=String(process.env.WSM_TEST_MODE||'').toLowerCase()==='true';
app.disable('x-powered-by');
// The browser may talk to this site and to its own Supabase project, nowhere else.
const supabaseOrigin=(()=>{try{return new URL(process.env.SUPABASE_URL).origin}catch{return 'https://*.supabase.co'}})();
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","https:"],connectSrc:["'self'",supabaseOrigin],fontSrc:["'self'","https:","data:"],mediaSrc:["'self'","https:"],frameSrc:["https://www.youtube-nocookie.com"],objectSrc:["'none'"],frameAncestors:["'none'"]}}}));
app.use('/api',requestLog);
// Signed webhooks from Paystack and Meta arrive from few addresses, so they get their own ceiling.
const generalLimit=rateLimit({name:'requests',max:600,windowMs:60000,key:clientIp}),webhookLimit=rateLimit({name:'webhook calls',max:3000,windowMs:60000,key:clientIp});
app.use('/api',(req,res,next)=>(req.path.startsWith('/webhooks/')?webhookLimit:generalLimit)(req,res,next));
app.use(express.json({limit:'200kb',verify:(req,_res,buf)=>{req.rawBody=Buffer.from(buf);}}));
// Authenticated API responses must never be served from a browser or shared cache.
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store, no-cache, must-revalidate, private');res.set('Pragma','no-cache');res.set('Expires','0');next();});
const configured=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY);
const billingAdminConfigured=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY);
// WSM-060: one quick retry for reads, then an honest error. The library's own retries kept people waiting 7 seconds.
const quickFetch=async(url,init={})=>{const go=()=>fetch(url,{...init,signal:init.signal||AbortSignal.timeout(20000)});let response;
 try{response=await go();}catch(err){if((init.method||'GET')!=='GET')throw err;response=null;}
 if((!response||response.status>=500)&&(init.method||'GET')==='GET'){await new Promise(done=>setTimeout(done,300));response=await go();}
 // Stop the library from repeating what was already repeated here.
 return response.status===503||response.status===520?new Response(await response.text(),{status:500,headers:response.headers}):response;};
const adminDb=billingAdminConfigured?createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{global:{fetch:quickFetch},auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}):null;
const safe=(res,status,code,message)=>{res.locals.errorCode=code;return res.status(status).json({error:{code,message}});};
const on=name=>String(process.env[name]||'').trim().toLowerCase()==='true';
const idList=name=>new Set(String(process.env[name]||'').split(',').map(x=>x.trim()).filter(Boolean));
// Platform administrators run WSM Pro itself. Owning a workspace does not make someone one.
const isPlatformAdmin=req=>idList('WSM_PLATFORM_ADMIN_USER_IDS').has(req.user?.id);
const requirePlatformAdmin=(req,res,next)=>isPlatformAdmin(req)?next():safe(res,403,'PLATFORM_ADMIN_REQUIRED','Only the WSM Pro platform administrator can use this.');
const limits={
 ai:rateLimit({name:'AI requests',max:10,windowMs:60000,key:byUser}),
 research:rateLimit({name:'web searches',max:10,windowMs:60000,key:byUser}),
 whatsapp:rateLimit({name:'WhatsApp messages',max:20,windowMs:60000,key:byUser}),
 billing:rateLimit({name:'billing requests',max:10,windowMs:60000,key:byUser}),
 invites:rateLimit({name:'invitation attempts',max:10,windowMs:600000,key:byUser}),
 workspaces:rateLimit({name:'workspace requests',max:5,windowMs:600000,key:byUser})
};
const schemas={
 contacts:z.object({name:z.string().trim().min(1).max(160),phone_e164:z.string().max(30).optional().nullable(),email:z.string().email().optional().or(z.literal('')).nullable(),contact_type:z.string().max(80).default('individual'),organisation:z.string().max(180).optional().nullable(),department:z.string().max(120).optional().nullable(),source:z.string().max(100).optional().nullable(),stage:z.string().max(80).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),currency:currencyCode.default('NGN'),consent_status:z.enum(['unknown','opted_in','opted_out','not_required']).default('unknown'),consent_source:z.string().max(200).optional().nullable(),tags:z.array(z.string().trim().max(40)).max(20).optional(),custom:z.record(z.string().uuid(),z.string().max(500)).optional(),owner_user_id:z.string().uuid().optional().nullable(),notes:z.string().max(5000).optional().nullable()}),
 tasks:z.object({title:z.string().trim().min(1).max(220),details:z.string().max(5000).optional().nullable(),category:z.string().max(80).default('sales'),priority:z.enum(['low','medium','high','urgent']).default('medium'),status:z.enum(['open','in_progress','done','cancelled']).default('open'),due_at:z.string().datetime({offset:true}).optional().nullable(),contact_id:z.string().uuid().optional().nullable(),assigned_to:z.string().uuid().optional().nullable(),remind_at:z.string().datetime({offset:true}).optional().nullable()}),
 products:z.object({name:z.string().trim().min(1).max(220),category:z.string().max(100).optional().nullable(),sku:z.string().max(100).optional().nullable(),description:z.string().max(5000).optional().nullable(),price:z.coerce.number().min(0).default(0),currency:currencyCode.default('NGN'),checkout_url:z.string().url().max(2000).optional().or(z.literal('')).nullable(),status:z.enum(['active','draft','archived']).default('active'),track_stock:z.boolean().default(false),reorder_level:z.coerce.number().min(0).default(0),show_in_store:z.boolean().default(false)}),
 message_templates:z.object({name:z.string().trim().min(1).max(180),category:z.string().max(100).optional().nullable(),language:z.string().max(20).default('en'),body:z.string().trim().min(1).max(10000),approval_status:z.enum(['draft','submitted','approved','rejected']).default('draft'),provider_template_name:z.string().trim().regex(/^[a-z0-9_]{1,512}$/,'Use the exact template name from WhatsApp').optional().or(z.literal('')).nullable()}),
 opportunities:z.object({title:z.string().trim().min(1).max(220),contact_id:z.string().uuid().optional().nullable(),product_id:z.string().uuid().optional().nullable(),stage:z.string().regex(/^[a-z0-9_]{2,40}$/).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),probability:z.coerce.number().int().min(0).max(100).default(10),expected_close_date:z.string().date().optional().nullable(),source:z.string().max(100).optional().nullable(),notes:z.string().max(5000).optional().nullable(),currency:currencyCode.optional().nullable(),lost_reason:z.string().max(300).optional().nullable(),owner_user_id:z.string().uuid().optional().nullable()}),
 ...extraSchemas
};
// These tables record when a row last changed.
const STAMPED=new Set(['products','message_templates']);
const tables=new Set(Object.keys(schemas));
function decodeURIComponentSafe(v){try{return decodeURIComponent(v)}catch{return '/.invalid'}}
app.get('/api/health',(_req,res)=>res.json({ok:true,name:'WhatsApp Sales Machine Pro',version:VERSION,backend:configured?'supabase-configured':'supabase-needs-configuration'}));
const NO_SESSION={persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},verified=new Map();
const tokenClaims=token=>{try{return JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString())}catch{return {}}};
async function auth(req,res,next){
 if(!configured)return safe(res,503,'BACKEND_NOT_CONFIGURED','Configure Supabase URL and anon key using SETUP.md.');
 const token=(req.headers.authorization||'').startsWith('Bearer ')?req.headers.authorization.slice(7):'';
 if(!token)return safe(res,401,'AUTH_REQUIRED','Please sign in to continue.');
 try{
  // A token that Supabase confirmed is trusted for one minute, which removes a remote call from almost every request.
  // The database still checks the token itself on every query.
  const key=crypto.createHash('sha256').update(token).digest('hex'),seen=verified.get(key);let data;
  if(seen&&seen.until>Date.now())data={user:seen.user};
  else{
   const result=await createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY,{auth:NO_SESSION}).auth.getUser(token);
   if(result.error||!result.data?.user){
    if(result.error&&(result.error.name==='AuthRetryableFetchError'||Number(result.error.status)>=500))throw result.error;
    return safe(res,401,'INVALID_SESSION','Your sign-in could not be verified. Refresh the page and sign in again.');}
   // Every person proves their own address first. Supabase normally refuses the sign-in itself; this holds even if that setting is ever switched off by mistake.
   if(!result.data.user.email_confirmed_at)return safe(res,403,'EMAIL_NOT_VERIFIED','Please confirm your email address first. Open the link in the email we sent you, or ask for a new one on the sign-in page.');
   data=result.data;if(verified.size>5000)verified.clear();verified.set(key,{user:data.user,until:Math.min(Date.now()+60000,(tokenClaims(token).exp||0)*1000)});
  }
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY,{global:{headers:{Authorization:`Bearer ${token}`},fetch:quickFetch},auth:NO_SESSION});
  req.token=token;req.tokenKey=key;
  req.user=data.user;
  req.db=db;
  return req.path==='/api/session/heartbeat'?next():await sessions.gate(req,res,next);
 }catch(err){
  log('error','auth_validation_failed',{requestId:req.id,error:err});
  return safe(res,503,'AUTH_SERVICE_UNAVAILABLE','Could not verify your sign-in right now. Please retry shortly.');
 }

}
app.get('/api/config-status',auth,async(req,res)=>{
 const providers=configuredAIProviders(),checkout=await checkoutState();
 // Ordinary users learn only what they can use, never which systems or keys are set up.
 const body={aiConfigured:Object.values(providers).some(Boolean),whatsappConfigured:whatsappSendingOn(),paystackConfigured:checkout.open,tinyFishConfigured:Boolean(process.env.TINYFISH_API_KEY?.trim())};
 if(isPlatformAdmin(req))body.platform={supabase:configured,billingAdmin:billingAdminConfigured,paystackKey:Boolean(process.env.PAYSTACK_SECRET_KEY),checkoutEnabled:on('WSM_CHECKOUT_ENABLED'),billingTables:checkout.healthy,whatsappKeys:/^[0-9a-f]{64}$/i.test(process.env.WSM_CHANNEL_KEY||''),whatsappSendingEnabled:on('WSM_WHATSAPP_SENDING_ENABLED'),whatsappWebhook:Boolean(process.env.WHATSAPP_VERIFY_TOKEN&&process.env.META_APP_SECRET),aiProviders:providers,elevenLabs:Boolean(process.env.ELEVENLABS_API_KEY),testMode:WSM_TEST_MODE};
 res.json(body);
});
// Prices, plans, limits and AI allowances live in the database only, so the page, the checkout and the rules cannot disagree.
const TIER_NAMES=PLAN_NAMES;
// "Unknown" is never treated as "Free": a database fault must not look like an unpaid account.
class PlanUnknownError extends Error{constructor(cause){super('Subscription could not be read');this.reason=cause;}}
const PLAN_UNKNOWN='We could not check your plan just now. This does not mean your payment failed. Please try again shortly.';
async function rpc(name,args){
 if(!adminDb)throw new PlanUnknownError('server database access not configured');
 const {data,error}=await adminDb.rpc(name,args);if(error)throw new PlanUnknownError(`${name}: ${error.code||'failed'}`);return data;
}
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Confirms the signed-in person belongs to the workspace named in the request.
async function requireWorkspace(req,res,next){
 const workspaceId=String(req.headers['x-workspace-id']||'');if(!workspaceId)return safe(res,400,'WORKSPACE_REQUIRED','Choose a workspace first.');
 if(!UUID.test(workspaceId))return safe(res,403,'WORKSPACE_ACCESS_DENIED','You do not have access to the selected workspace.');
 const {data,error}=await req.db.from('workspace_members').select('role').eq('user_id',req.user.id).eq('workspace_id',workspaceId).maybeSingle();
 if(error){log('error','membership_lookup_failed',{requestId:req.id,error:error.code});return safe(res,503,'WORKSPACE_CHECK_FAILED',PLAN_UNKNOWN);}
 if(!data)return safe(res,403,'WORKSPACE_ACCESS_DENIED','You do not have access to the selected workspace.');
 req.activeWorkspaceId=workspaceId;req.workspaceRole=data.role;next();
}
const requireBillingRole=(req,res,next)=>['owner','admin'].includes(req.workspaceRole)?next():safe(res,403,'BILLING_ROLE_REQUIRED','Only a workspace owner or administrator can manage plans.');
const activePlanFor=async workspaceId=>({tier:Number(await rpc('wsm_workspace_tier',{p_workspace:workspaceId}))});
// The numbers of workspaces came with a later database step. Until it is there the old rule holds (two workspaces, one plan for each) and checkout stays closed.
const missing=e=>/PGRST202|42883/.test(String(e.reason||''));
async function allowanceFor(userId){try{return await rpc('wsm_workspace_allowance',{p_user:userId})}catch(e){if(missing(e))return null;throw e}}
async function planScope(workspaceId,userId){try{return await rpc('wsm_plan_scope',{p_workspace:workspaceId,p_user:userId})}catch(e){if(missing(e))return {home:workspaceId,can_manage:true};throw e}}
const NOT_YOUR_PLAN={code:'PLAN_HELD_ELSEWHERE',message:'This workspace is covered by its owner’s plan, which is kept in another workspace. Ask the owner to renew or change it.'};
const requirePlan=tier=>[requireWorkspace,async(req,res,next)=>{
 if(WSM_TEST_MODE){req.activePlan={tier:4};return next();}
 let plan;try{plan=await activePlanFor(req.activeWorkspaceId);}
 catch(err){log('error','plan_lookup_failed',{requestId:req.id,error:err.reason||err});return safe(res,503,'PLAN_STATUS_UNAVAILABLE',PLAN_UNKNOWN);}
 if(plan.tier<tier)return safe(res,403,'PLAN_UPGRADE_REQUIRED',`This feature needs the ${TIER_NAMES[tier]} plan or a higher one.`);
 req.activePlan=plan;return next();
}];
// Checkout opens only when it is switched on AND the database can record the purchase.
let billingHealth={at:0,ok:false};
async function billingTablesHealthy(){
 if(!adminDb)return false;if(Date.now()-billingHealth.at<30000)return billingHealth.ok;
 try{const checks=await Promise.all([['wsm_billing_orders','id'],['wsm_subscription_periods','id'],['wsm_ai_drafts','id'],['workspace_entitlements','user_id'],['wsm_plan_settings','key']].map(([t,c])=>adminDb.from(t).select(c).limit(1)));const failed=checks.find(r=>r.error);if(failed)log('error','billing_tables_unavailable',{error:failed.error.code||failed.error.message});billingHealth={at:Date.now(),ok:!failed};}
 catch(err){log('error','billing_tables_unavailable',{error:err});billingHealth={at:Date.now(),ok:false};}
 return billingHealth.ok;
}
async function checkoutState(){const healthy=await billingTablesHealthy();return {healthy,open:healthy&&on('WSM_CHECKOUT_ENABLED')&&billingReady()};}
const CHECKOUT_CLOSED='Purchases are temporarily closed while we finish billing maintenance. You have not been charged.';
// An email address or a phone number in a search would hand a customer's details to an outside company.
const PRIVATE_WORDS=/[^\s@]+@[^\s@]+\.[a-z]{2,}|(?:\+|\b00|\b0)\d(?:[\s().-]?\d){8,}/i;
const webText=(v,n)=>typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,n):'';
const webDown=(res,r,code)=>r.status===429?safe(res,429,code,'The web service has reached its limit for now. Please try again later.'):safe(res,502,code,[401,402,403].includes(r.status)?'The web service does not accept our account at the moment. Nothing was charged.':'The web service could not answer. Please try again.');
const tinyFishHeaders=()=>({'X-API-Key':process.env.TINYFISH_API_KEY,'Accept':'application/json'});
app.get('/api/integrations/tinyfish/status',auth,requirePlatformAdmin,(_req,res)=>res.json({
 configured:Boolean(process.env.TINYFISH_API_KEY),
 searchFreeDailyLimit:12000,
 fetchFreeDailyLimit:1000,
 note:'TinyFish free request allowances are subject to TinyFish account terms and may change.'
}));
app.post('/api/integrations/tinyfish/search',auth,limits.research,requirePlan(3),async(req,res)=>{
 if(!process.env.TINYFISH_API_KEY)return safe(res,503,'TINYFISH_NOT_CONFIGURED','Web search is not available at the moment.');
 const query=String(req.body?.query||'').trim();
 if(query.length<2||query.length>500)return safe(res,422,'INVALID_SEARCH_QUERY','Enter a search query between 2 and 500 characters.');
 if(PRIVATE_WORDS.test(query))return safe(res,422,'PRIVATE_DETAILS','Leave out email addresses and phone numbers. Your search goes to an outside service.');
 const params=new URLSearchParams({query});
 const optional=['location','language','purpose','domain_type','after_date','before_date'];
 for(const key of optional){const value=String(req.body?.[key]||'').trim();if(value)params.set(key,value);}
 if(req.body?.recency_minutes!==undefined&&req.body?.recency_minutes!==null&&req.body?.recency_minutes!==''){
  const minutes=Number(req.body.recency_minutes);if(!Number.isInteger(minutes)||minutes<1||minutes>5256000)return safe(res,422,'INVALID_RECENCY','recency_minutes must be an integer between 1 and 5,256,000.');
  params.set('recency_minutes',String(minutes));
 }
 try{
  const response=await fetch(`https://api.search.tinyfish.ai?${params.toString()}`,{headers:tinyFishHeaders(),signal:AbortSignal.timeout(35000)});
  let payload={};try{payload=await response.json()}catch{}
  if(!response.ok)return webDown(res,response,'TINYFISH_SEARCH_FAILED');
  return res.json({results:(Array.isArray(payload?.results)?payload.results:[]).slice(0,20).map(x=>({title:webText(x?.title,300),url:webText(x?.url,2000),site:webText(x?.site_name,120),snippet:webText(x?.snippet,600)})).filter(x=>x.url)});
 }catch(err){return safe(res,504,'TINYFISH_SEARCH_TIMEOUT','TinyFish Search did not respond in time. Please retry.');}
});
app.post('/api/integrations/tinyfish/fetch',auth,limits.research,requirePlan(3),async(req,res)=>{
 if(!process.env.TINYFISH_API_KEY)return safe(res,503,'TINYFISH_NOT_CONFIGURED','Web search is not available at the moment.');
 const urls=Array.isArray(req.body?.urls)?req.body.urls.map(x=>String(x||'').trim()):[];
 if(urls.length<1||urls.length>10)return safe(res,422,'INVALID_FETCH_URLS','Provide between 1 and 10 URLs.');
 for(const raw of urls){
  let u;try{u=new URL(raw)}catch{return safe(res,422,'INVALID_FETCH_URL','Every URL must be a valid absolute web address.');}
  const host=u.hostname.toLowerCase();
  if(!['http:','https:'].includes(u.protocol)||!host||u.username||u.password||!host.includes('.')||host.startsWith('[')||/\.(local|localhost|internal|test|invalid)\.?$/.test(host)||/^(0|10|127)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host))
   return safe(res,422,'UNSAFE_FETCH_URL','Only public HTTP or HTTPS website URLs are allowed.');
 }
 const format=['markdown','html','json'].includes(req.body?.format)?req.body.format:'markdown';
 const body={urls,format};
 if(req.body?.ttl!==undefined){const ttl=Number(req.body.ttl);if(!Number.isInteger(ttl)||ttl<0||ttl>31536000)return safe(res,422,'INVALID_FETCH_TTL','TTL must be an integer from 0 to 31,536,000 seconds.');body.ttl=ttl;}
 const purpose=String(req.body?.purpose||'').trim();if(purpose)body.purpose=purpose.slice(0,2000);
 try{
  const response=await fetch('https://api.fetch.tinyfish.ai',{method:'POST',headers:{...tinyFishHeaders(),'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
  let payload={};try{payload=await response.json()}catch{}
  if(!response.ok)return webDown(res,response,'TINYFISH_FETCH_FAILED');
  const MAX=40000,say=v=>typeof v==='string'?v:v?JSON.stringify(v):'';return res.json({pages:[...(Array.isArray(payload?.results)?payload.results:[]).map(x=>{const text=say(x?.text??x?.content??x?.markdown).trim();return {url:webText(x?.final_url||x?.url,2000),title:webText(x?.title,300),text:text.slice(0,MAX),cut:text.length>MAX}}),...(Array.isArray(payload?.errors)?payload.errors:[]).map(x=>({url:webText(x?.url,2000),title:'',text:'',error:webText(x?.error,200)}))].slice(0,10)});
 }catch(err){return safe(res,504,'TINYFISH_FETCH_TIMEOUT','TinyFish Fetch did not respond in time. Please retry.');}
});
app.use('/api/data',auth,requireWorkspace);
const sessions=registerSessions({app,auth,requirePlatformAdmin,rpc,log,safe,rateLimit,byUser,clientIp,tokenClaims,forgetToken:key=>verified.delete(key)});
const features=registerFeatures({schemas,app,auth,requireWorkspace,requirePlan,requirePlatformAdmin,limits,rateLimit,byUser,clientIp,safe,rpc,adminDb,log,on,saveFailed,notChanged,dialled,providerJson:(...a)=>providerJson(...a),whatsappSendingOn,isPlatformAdmin,validZone,tokenClaims,forgetToken:key=>verified.delete(key),quickFetch});
function validZone(zone){try{new Intl.DateTimeFormat('en',{timeZone:zone});return zone.length<=60}catch{return false}}
app.post('/api/workspaces',auth,limits.workspaces,async(req,res)=>{
 const name=String(req.body?.name||'').trim();
 const business_type=String(req.body?.business_type||'general');
 const currency=String(req.body?.currency||'NGN').toUpperCase();
 if(name.length<2||name.length>100)return safe(res,422,'INVALID_WORKSPACE_NAME','Enter a workspace name between 2 and 100 characters.');
 if(!['general','retail','services','education','freelance'].includes(business_type))return safe(res,422,'INVALID_BUSINESS_TYPE','Choose a valid business type.');
 const country=String(req.body?.country||'NG').toUpperCase(),timezone=String(req.body?.timezone||'Africa/Lagos');
 if(!/^[A-Z]{2}$/.test(country)||!validZone(timezone))return safe(res,422,'INVALID_REGION','Choose a valid country and time zone.');
 if(!currencyCode.safeParse(currency).success)return safe(res,422,'INVALID_CURRENCY','Choose a supported workspace currency.');
 try{
  const {data,error}=await req.db.rpc('create_workspace_for_current_user',{workspace_name:name,workspace_business_type:business_type,workspace_currency:currency,workspace_country:country,workspace_timezone:timezone});
  if(error){log('error','workspace_creation_rpc_failed',{requestId:req.id,error:error.message});if(String(error.message||'').includes('FREE_WORKSPACE_LIMIT'))return safe(res,402,'FREE_WORKSPACE_LIMIT','You already own as many workspaces as your account allows. A higher plan or the extra-workspaces add-on gives you more.');return safe(res,400,'WORKSPACE_CREATE_FAILED','Could not create the workspace. Please try again.');}
  const workspaceId=typeof data==='string'?data:data?.workspace_id||data?.id;
  if(!workspaceId)return safe(res,500,'WORKSPACE_CREATE_UNCONFIRMED','The server could not confirm workspace creation. Refresh before trying again.');
  return res.status(201).json({workspace_id:workspaceId,name,business_type,currency});
 }catch(err){log('error','workspace_creation_failed',{requestId:req.id,error:err});return safe(res,500,'WORKSPACE_CREATE_FAILED','Workspace creation failed. Please retry.');}
});
const TEAM_ERRORS={
 WORKSPACE_ACCESS_DENIED:[403,'You do not have access to this workspace.'],MEMBER_NOT_FOUND:[404,'That person is not in this workspace.'],INVALID_ROLE:[422,'Choose a supported role.'],
 TEAM_ADMIN_REQUIRED:[403,'Only a workspace owner or administrator can manage the team.'],OWNER_REQUIRED:[403,'Only a workspace owner can add, change or remove owners and administrators.'],
 LAST_OWNER:[409,'A workspace needs at least one owner. Make someone else an owner first.'],INVITE_NOT_ALLOWED:[403,'Only a workspace owner or administrator can manage invitations.'],INVALID_INVITE_ROLE:[422,'Choose a supported team role.'],
 TOO_MANY_INVITES:[409,'This workspace has 50 open invitations. Cancel some before creating more.'],INVITE_NOT_FOUND:[404,'That invitation is already used, cancelled or expired.'],
 INVITE_INVALID_OR_EXPIRED:[404,'This invitation is invalid, expired or already used. Ask the workspace owner for a new code.']};
async function teamResult(req,res,work,done){
 let result;try{result=await work();}catch(err){log('error','team_change_failed',{requestId:req.id,error:err.reason||err});return safe(res,503,'TEAM_UNAVAILABLE','The team could not be updated just now. Nothing was changed. Please try again shortly.');}
 if(!result?.ok){const [status,message]=TEAM_ERRORS[result?.code]||[400,'That change could not be made.'];return safe(res,status,result?.code||'TEAM_CHANGE_FAILED',message);}
 return done(result);
}
const mail=registerMail({app,rpc,log,safe,appOrigin:()=>appOrigin()});
// Workspace invitations: short-lived one-time/multi-use invite codes, stored hashed.
app.post('/api/workspaces/invitations',auth,limits.invites,async(req,res)=>{
 if(!adminDb)return safe(res,503,'ADMIN_DATABASE_REQUIRED','Workspace invitations are not configured.');
 const workspaceId=String(req.body?.workspace_id||'');if(!UUID.test(workspaceId))return safe(res,403,'INVITE_NOT_ALLOWED','Only a workspace owner or administrator can manage invitations.');
 const to=String(req.body?.email||'').trim();if(to&&!z.string().email().max(200).safeParse(to).success)return safe(res,422,'INVALID_EMAIL','Enter a valid email address, or leave it empty.');
 const code=crypto.randomBytes(18).toString('hex');
 return teamResult(req,res,()=>rpc('wsm_create_invite',{p_workspace:workspaceId,p_actor:req.user.id,p_role:String(req.body?.role||'sales').toLowerCase(),p_hash:crypto.createHash('sha256').update(code).digest('hex')}),async r=>{let email=null;
  // The invitation exists either way. A mail problem is reported and never undoes it.
  if(to)try{const origin=appOrigin(),{data:w}=await adminDb.from('workspaces').select('name').eq('id',workspaceId).single(),name=String(w?.name||'a business').replace(/\s+/g,' ').slice(0,100);email=origin?await mail.add('invitation',to,`Invitation to join ${name} on WSM Pro`,`Hello,\n\nYou are invited to join the workspace of ${name} on WhatsApp Sales Machine Pro.\n\nOpen this link to accept. It works once, for 7 days:\n${origin}/app?invite=${code}\n\nIf you do not know this business, ignore this email. Nothing happens unless you open the link.\n\nWhatsApp Sales Machine Pro`,workspaceId):'off'}catch(err){log('error','invite_mail_failed',{requestId:req.id,error:err.reason||err});email='failed'}
  res.status(201).json({invite_code:code,id:r.id,expires_at:r.expires_at,workspace_id:workspaceId,role:r.role,email})});
});
app.post('/api/workspaces/join',auth,limits.invites,async(req,res)=>{
 if(!adminDb)return safe(res,503,'ADMIN_DATABASE_REQUIRED','Workspace joining is not configured.');
 const code=String(req.body?.invite_code||'').trim().toLowerCase();if(!/^[a-f0-9]{36}$/.test(code))return safe(res,422,'INVALID_INVITE_CODE','Enter the complete invitation code.');
 const tokenHash=crypto.createHash('sha256').update(code).digest('hex');
 return teamResult(req,res,()=>rpc('wsm_redeem_invite',{p_hash:tokenHash,p_user:req.user.id}),r=>res.json({joined:true,already_member:Boolean(r.already_member),workspace_id:r.workspace_id,role:r.role}));
});
app.get('/api/me',auth,async(req,res)=>{
 const {data,error}=await req.db.from('workspace_members').select('workspace_id,role,workspaces(id,name,business_type,currency,country,timezone,phone,address,store_slug,store_enabled,store_intro)').eq('user_id',req.user.id);
 if(error)return safe(res,400,'PROFILE_LOOKUP_FAILED','Could not load workspace membership.');
 const {data:preferences}=await req.db.from('user_preferences').select('language,locale,timezone,currency,notify_assigned,notify_due').eq('user_id',req.user.id).maybeSingle();
 res.json({user:{id:req.user.id,email:req.user.email,name:req.user.user_metadata?.full_name||null,avatar_url:req.user.user_metadata?.avatar_url||null},preferences:preferences||null,memberships:data||[],workspace_limit:2,platformAdmin:isPlatformAdmin(req)});
});
// Wallet is closed by owner decision (26 December 2026) until legal and regulatory requirements are established.
// There is deliberately no setting that reopens it.
app.use('/api/wallet',auth,(_req,res)=>safe(res,410,'WALLET_DISABLED','Wallet features are not available.'));
const providerJson=async(url,options={})=>{
 const response=await fetch(url,options);let body={};try{body=await response.json()}catch{}
 if(!response.ok||body.status===false)throw new Error(body.message||`Provider request failed (${response.status}).`);
 return body;
};
const billingReady=()=>Boolean(process.env.PAYSTACK_SECRET_KEY&&adminDb);
const appOrigin=()=>String(process.env.APP_ORIGIN||'').replace(/\/$/,'');
const billingFail=(status,code,message)=>Object.assign(new Error(message),{status,code});
const PAID_NOT_ACTIVE='Paystack confirmed this payment, but we could not open your plan yet. You will not be asked to pay again. Try again shortly, or contact support with your payment reference.';
const IN_REVIEW='Your payment was received but needs a manual check, so no plan was changed. Contact support with your payment reference for a refund or activation.';
const askPaystack=reference=>providerJson(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,{headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`},signal:AbortSignal.timeout(20000)});
// Access is given only here, and only after Paystack itself confirms the money. req is absent for webhooks.
async function verifyPaystackAndActivate(reference,req=null){
 if(!billingReady())throw billingFail(503,'BILLING_NOT_CONFIGURED',PLAN_UNKNOWN);
 if(!/^[A-Za-z0-9._=-]{5,120}$/.test(String(reference||'')))throw billingFail(422,'INVALID_REFERENCE','That does not look like a Paystack payment reference.');
 const {data:order,error}=await adminDb.from('wsm_billing_orders').select('id,workspace_id,user_id,product_code,status,amount_kobo,created_at,review_reason').eq('reference',reference).maybeSingle();
 if(error)throw billingFail(503,'BILLING_UNAVAILABLE',PLAN_UNKNOWN);
 if(req&&order&&order.user_id!==req.user.id){
  const {data:member}=order.workspace_id?await req.db.from('workspace_members').select('role').eq('user_id',req.user.id).eq('workspace_id',order.workspace_id).maybeSingle():{data:null};
  if(!['owner','admin'].includes(member?.role))throw billingFail(403,'PAYMENT_ACCOUNT_MISMATCH','This payment does not belong to your account.');
 }
 const tx=(await askPaystack(reference)).data||{},meta=tx.metadata||{};
 if(String(tx.reference||'')!==reference)throw billingFail(409,'REFERENCE_MISMATCH','Paystack returned a different payment.');
 if(tx.status!=='success')throw billingFail(409,'PAYMENT_NOT_SUCCESSFUL','This payment was not completed, so nothing has changed. If your card was refused, you can try again. If money left your account, contact support with your payment reference.');
 const amount=Number(tx.amount),currency=String(tx.currency||'').toUpperCase(),paidAt=tx.paid_at||new Date().toISOString(),live=tx.domain==='live';let result; // Only Paystack's own word makes money real.
 try{
  if(order)result=await rpc('wsm_activate_order',{p_reference:reference,p_amount_kobo:amount,p_currency:currency,p_paid_at:paidAt,p_live:live});
  else{ // A payment from before orders existed: the buyer and product are in Paystack's own record.
   const userId=String(meta.user_id||'');if(!UUID.test(userId)||!meta.product_code)throw billingFail(404,'PAYMENT_NOT_OURS','We have no purchase with this reference.');
   if(req&&userId!==req.user.id)throw billingFail(403,'PAYMENT_ACCOUNT_MISMATCH','This payment does not belong to your account.');
   const email=String(meta.customer_email||'').toLowerCase();if(!email||String(tx.customer?.email||'').toLowerCase()!==email)throw billingFail(409,'PAYMENT_EMAIL_MISMATCH',IN_REVIEW);
   result=await rpc('wsm_adopt_legacy_payment',{p_reference:reference,p_user:userId,p_product:String(meta.product_code),p_amount_kobo:amount,p_currency:currency,p_created:tx.created_at||paidAt,p_paid:paidAt,p_live:live});
  }
 }catch(err){if(err.code)throw err;log('error','paid_but_not_activated',{action:'activate this payment by reference',error:err.reason||err,reference});throw billingFail(503,'ENTITLEMENT_ACTIVATION_FAILED',PAID_NOT_ACTIVE);}
 if(result.line&&result.line!=='saas')site.forget();
 if(!result.activated){log('error','payment_needs_review',{action:'refund or activate this payment by hand',reference,code:result.code||result.status,reason:result.reason});throw billingFail(409,result.code||'ORDER_IN_REVIEW',result.status==='refunded'?'This payment was refunded.':/Lifetime PRO checkout was opened/.test(result.reason||order?.review_reason||'')?'This Lifetime PRO checkout was opened before you paid for a plan, so its price no longer applies. Your plan was not changed. Contact support with your payment reference for a refund. The price shown on the plans page is now right for you.':IN_REVIEW);}
 return {verified:true,activated:true,alreadyProcessed:Boolean(result.already_processed),reference,productCode:result.product_code,productName:result.title||String(result.product_code||'').replaceAll('_',' '),line:result.line||'saas',live,startsAt:result.starts_at||null,expiresAt:result.expires_at||null};
}
// Opens Paystack's page for an order that is already written down. Subscriptions and website purchases both use it.
async function startPaystack({req,res,email,order}){
 const origin=appOrigin();if(!origin||(!/^https:\/\//i.test(origin)&&process.env.NODE_ENV==='production')){log('error','app_origin_missing',{requestId:req.id});safe(res,503,'CHECKOUT_CLOSED',CHECKOUT_CLOSED);return null;}
 try{
  const result=await providerJson('https://api.paystack.co/transaction/initialize',{method:'POST',signal:AbortSignal.timeout(20000),headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({email,amount:order.totalKobo,currency:'NGN',reference:order.reference,callback_url:`${origin}/app?payment=complete`,metadata:{order_id:order.orderId,product_name:order.label,product:'WhatsApp Sales Machine Pro',price_kobo:order.chargeKobo,service_fee_percent:Number(order.feePercent),service_fee_kobo:order.feeKobo}})});
  if(!result.data?.authorization_url||result.data?.reference!==order.reference)throw new Error('unexpected Paystack response');return result.data.authorization_url;
 }catch(err){log('error','paystack_initialize_failed',{requestId:req.id,error:err});safe(res,502,'PAYSTACK_INITIALIZE_FAILED','Checkout could not be opened. You were not charged. Please try again shortly.');return null;}
}
app.get('/api/billing/status',auth,async(req,res)=>{
 const workspaceId=String(req.headers['x-workspace-id']||'');let role=null,overview={tier:0,orders:[],scheduled:[]},catalog=[],allowance=null,scope={};
 try{
  if(UUID.test(workspaceId)){const {data,error}=await req.db.from('workspace_members').select('role').eq('user_id',req.user.id).eq('workspace_id',workspaceId).maybeSingle();if(error)throw new PlanUnknownError(error.code);if(!data)return safe(res,403,'WORKSPACE_ACCESS_DENIED','You do not have access to the selected workspace.');role=data.role;}
  if(!(WSM_TEST_MODE&&!adminDb)){allowance=await allowanceFor(req.user.id);if(role){scope=await planScope(workspaceId,req.user.id);overview=await rpc('wsm_billing_overview',{p_workspace:workspaceId,p_user:req.user.id});
   // A covered workspace shows the plan that covers it. The payments stay with the people who manage that plan.
   if(scope.home!==workspaceId&&scope.covered){const h=await rpc('wsm_billing_overview',{p_workspace:scope.home,p_user:req.user.id});overview={...h,tier:overview.tier,orders:scope.can_manage?h.orders:overview.orders,scheduled:scope.can_manage?h.scheduled:[]};}}
   const list=(await rpc('wsm_catalog',{}))||[];catalog=list.filter(x=>onSale(x.code,list)).map(x=>({...x,label:planLabel(x.code,x.label)}));
   // Lifetime PRO is shown at the price this very customer pays.
   const life=catalog.find(x=>x.code==='lifetime_pro');if(life)Object.assign(life,await rpc('wsm_lifetime_price',{p_user:req.user.id,p_workspace:role?scope.home||workspaceId:null}));}
 }catch(err){log('error','billing_status_unavailable',{requestId:req.id,error:err.reason||err});return safe(res,503,'BILLING_UNAVAILABLE',PLAN_UNKNOWN);}
 const manager=['owner','admin'].includes(role),tier=WSM_TEST_MODE?4:Number(overview.tier),c=overview.current,addon=overview.addon;
 res.json({testMode:WSM_TEST_MODE,checkoutOpen:(await checkoutState()).open,canBuy:manager&&scope.can_manage!==false,tier,planName:WSM_TEST_MODE?'Verification Test Access':TIER_NAMES[tier],
  core:c?{status:'active',plan_code:c.plan_code,label:planLabel(c.plan_code,c.label),started_at:c.started_at,expires_at:c.lifetime?null:overview.paid_until||c.expires_at,lifetime:c.lifetime}:null,scheduled:c?.lifetime?[]:overview.scheduled||[],disputed:Boolean(overview.disputed),
  workspaceAddon:addon||null,workspaceLimit:WSM_TEST_MODE?999:allowance?allowance.limit:2,workspaceUnlimited:WSM_TEST_MODE||(allowance?allowance.unlimited:addon?.status==='active'),planWorkspaces:scope.has_plan?scope.workspaces:undefined,planMine:Boolean(scope.mine),covered:Boolean(scope.covered&&scope.home!==workspaceId),coveredBy:scope.covered&&scope.home!==workspaceId&&scope.mine?scope.home_name||undefined:undefined,additionalWorkspacesEnabled:WSM_TEST_MODE||addon?.status==='active',
  // Payment history is for the people who manage the workspace.
  payments:manager?overview.orders||[]:[],catalog,
  features:{aiDraft:true,whatsappSend:whatsappSendingOn()&&tier>=2,tinyFishSearch:tier>=3,tinyFishFetch:tier>=3,elevenLabs:tier>=3,advancedInsights:tier>=3}});
});
app.get('/api/billing/usage',auth,requireWorkspace,async(req,res)=>{
 try{const u=await rpc('wsm_usage',{p_workspace:req.activeWorkspaceId,p_user:req.user.id});return res.json(u&&{...u,plan:TIER_NAMES[u.tier]});}
 catch(err){log('error','usage_unavailable',{requestId:req.id,error:err.reason||err});return safe(res,503,'USAGE_UNAVAILABLE','Usage could not be read just now. Please try again shortly.');}
});
// Lifetime PRO is for sale at the price the owner approved on 1 January 2027. Since 2 January 2027 it has two prices: one for people without a verified payment for a plan, one after such a payment. The database has both since step 22 and decides. Without the step a wrong price could be charged, so it stays closed.
// WSM_LIFETIME_ON_SALE=false takes it off sale at once. People who own it keep it.
const onSale=(code,list)=>code!=='lifetime_pro'||String(process.env.WSM_LIFETIME_ON_SALE||'').toLowerCase()!=='false'&&Number(list?.find(x=>x.code===code)?.subscriber_kobo)>0,mayBuy=async code=>code!=='lifetime_pro'||onSale(code,await rpc('wsm_catalog',{})),NOT_ON_SALE={code:'PRODUCT_NOT_AVAILABLE',message:'Lifetime PRO is not on sale at the moment.'};
const quoteFail=(res,q)=>safe(res,q.code==='PRODUCT_NOT_AVAILABLE'?422:409,q.code,q.message);
// Shows exactly what will be charged and what will happen, before anyone goes to Paystack.
app.post('/api/billing/quote',auth,limits.billing,requireWorkspace,requireBillingRole,async(req,res)=>{
 try{const product=String(req.body?.product_code||'');if(!await mayBuy(product))return quoteFail(res,NOT_ON_SALE);
  if(product.startsWith('workspace_')){const item=(await rpc('wsm_catalog',{})).find(x=>x.code===product);if(!item)return quoteFail(res,{code:'PRODUCT_NOT_AVAILABLE',message:'This plan is not available.'});return res.json({ok:true,productCode:product,label:planLabel(product,item.label),kind:'addon',currency:'NGN',priceKobo:item.amount_kobo,creditKobo:0,chargeKobo:item.amount_kobo,feePercent:Number(item.fee_percent),feeKobo:item.fee_kobo,totalKobo:item.amount_kobo+item.fee_kobo});}
  const scope=await planScope(req.activeWorkspaceId,req.user.id);if(!scope.can_manage)return quoteFail(res,NOT_YOUR_PLAN);const q=await rpc('wsm_quote',{p_workspace:scope.home,p_product:product,...(product==='lifetime_pro'?{p_user:req.user.id}:{})});if(!q.ok)return quoteFail(res,q);delete q.sources;return res.json({...q,label:planLabel(product,q.label)});}
 catch(err){log('error','quote_failed',{requestId:req.id,error:err.reason||err});return safe(res,503,'BILLING_UNAVAILABLE',PLAN_UNKNOWN);}
});
app.post('/api/billing/initialize',auth,limits.billing,async(req,res,next)=>(await checkoutState()).open?next():safe(res,503,'CHECKOUT_CLOSED',CHECKOUT_CLOSED),requireWorkspace,requireBillingRole,async(req,res)=>{
 const email=String(req.user.email||'').trim();if(!email)return safe(res,400,'EMAIL_REQUIRED','Your account needs an email address before checkout.');
 const origin=appOrigin();if(!origin||(!/^https:\/\//i.test(origin)&&process.env.NODE_ENV==='production')){log('error','app_origin_missing',{requestId:req.id});return safe(res,503,'CHECKOUT_CLOSED',CHECKOUT_CLOSED);}
 const product=String(req.body?.product_code||''),reference=`wsm_${crypto.randomBytes(16).toString('hex')}`;let order;
 try{
  if(!await mayBuy(product))return quoteFail(res,NOT_ON_SALE);
  // The price may have moved since the page was opened. Nobody is charged an amount they did not see.
  // expected_kobo is the total on their screen, fee included, and quoted_at is when it was worked out. Both are only compared; the database works out the amount and refuses any difference.
  const seen=req.body?.expected_kobo,at=/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(req.body?.quoted_at)&&Date.parse(req.body.quoted_at);if(seen!==undefined&&!Number.isSafeInteger(seen))return safe(res,409,'PRICE_CHANGED','The price has changed since you opened this page. Please review it again.');
  // One person has one plan, kept in one workspace. A purchase made in any workspace it covers renews or raises that plan.
  const scope=product.startsWith('workspace_')?{home:req.activeWorkspaceId,can_manage:true}:await planScope(req.activeWorkspaceId,req.user.id);if(!scope.can_manage)return quoteFail(res,NOT_YOUR_PLAN);
  order=await rpc('wsm_create_order',{p_workspace:scope.home,p_user:req.user.id,p_product:product,p_reference:reference,...(at?{p_at:String(req.body.quoted_at)}:{}),...(seen===undefined?{}:{p_expected_kobo:seen})});
 }catch(err){log('error','order_failed',{requestId:req.id,error:err.reason||err});return safe(res,503,'BILLING_UNAVAILABLE',PLAN_UNKNOWN);}
 if(!order.ok)return quoteFail(res,order);order.label=planLabel(product,order.label);
 if(Number(order.chargeKobo)===0){ // Unused credit covers the whole price, so there is nothing to pay.
  try{const done=await rpc('wsm_activate_order',{p_reference:reference,p_amount_kobo:0,p_currency:'NGN',p_paid_at:new Date().toISOString()});if(!done.activated)throw new Error(done.code);return res.json({activated:true,reference,productCode:product,productName:order.label,amount:0,currency:'NGN',startsAt:done.starts_at,expiresAt:done.expires_at});}
  catch(err){log('error','credit_activation_failed',{requestId:req.id,error:err.reason||err,reference});return safe(res,503,'ENTITLEMENT_ACTIVATION_FAILED','The change could not be completed. You were not charged. Please try again shortly.');}
 }
 const url=await startPaystack({req,res,email,order});if(url)res.json({authorizationUrl:url,reference,productCode:product,productName:order.label,priceKobo:order.chargeKobo,feePercent:Number(order.feePercent),feeKobo:order.feeKobo,amount:order.totalKobo,currency:'NGN',renewal:'manual'});
});
app.post('/api/billing/verify',auth,limits.billing,async(req,res)=>{
 // Typed in by hand, a reference that was already counted is refused. The return from Paystack is not: the notice may have arrived first.
 try{const done=await verifyPaystackAndActivate(String(req.body?.reference||''),req);if(done.alreadyProcessed&&req.body?.by_hand===true)return safe(res,409,'DUPLICATE_REFERENCE','This payment reference has already been used. It was counted once, and nothing was added.');return res.json(done);}
 catch(err){log('error','paystack_billing_verification_failed',{requestId:req.id,code:err.code,error:err});return safe(res,err.status||502,err.code||'PAYSTACK_VERIFY_FAILED',err.code?err.message:'Paystack could not be reached to check this payment. Please try again shortly.');}
});
// Paystack retries for three days unless it gets a 200, so 200 means "dealt with or not ours" and anything else means "send it again".
app.post('/api/webhooks/paystack',async(req,res)=>{
 const signature=String(req.headers['x-paystack-signature']||'');
 if(!process.env.PAYSTACK_SECRET_KEY)return safe(res,503,'PAYSTACK_WEBHOOK_NOT_CONFIGURED','Not available.');
 const expected=crypto.createHmac('sha512',process.env.PAYSTACK_SECRET_KEY).update(req.rawBody||Buffer.alloc(0)).digest('hex');
 if(!safeTextEqual(signature,expected))return safe(res,401,'INVALID_WEBHOOK_SIGNATURE','Webhook signature could not be verified.');
 const type=String(req.body?.event||''),d=req.body?.data||{},done=extra=>res.status(200).json({received:true,...extra});
 try{
  if(type==='charge.success'){
   const reference=String(d.reference||'');
   if([true,'true'].includes(d.metadata?.wallet_deposit)){log('error','wallet_payment_received_while_disabled',{requestId:req.id,action:'refund this payment in Paystack',reference});return done({ignored:true});}
   try{await verifyPaystackAndActivate(reference);return done({activated:true});}
   catch(err){
    if(['PAYMENT_NOT_OURS','INVALID_REFERENCE'].includes(err.code)){log('info','webhook_not_ours',{requestId:req.id,reference});return done({ignored:true});}
    if(err.status===409&&err.code!=='PAYMENT_NOT_SUCCESSFUL')return done({review:true}); // Logged for a person to settle. Repeating cannot fix it.
    throw err;}
  }
  const reference=String(d.transaction_reference||d.transaction?.reference||'');
  if(type==='refund.processed'){
   const amount=Number(d.amount),key=`refund:${d.refund_reference||d.id||`${reference}:${amount}`}`;
   const r=await rpc('wsm_apply_refund',{p_event_key:key,p_reference:reference,p_amount_kobo:Number.isFinite(amount)?Math.round(amount):0});
   if(r.code)log('error','refund_not_applied',{requestId:req.id,reference,code:r.code});site.forget();return done(r);
  }
  if(type==='charge.dispute.create'||type==='charge.dispute.resolve'){
   const how=String(d.resolution||''),action=type==='charge.dispute.create'?'open':/accepted/.test(how)?'lost':how==='declined'?'won':null;
   if(!action){log('error','dispute_needs_review',{requestId:req.id,action:'settle this dispute by hand',reference,resolution:how});return done({review:true});}
   const amount=Number(d.refund_amount);const r=await rpc('wsm_apply_dispute',{p_event_key:`dispute:${d.id||reference}:${action}`,p_reference:reference,p_action:action,p_amount_kobo:amount>0?Math.round(amount):null});
   log(r.code?'error':'info','dispute_update',{requestId:req.id,reference,state:action,code:r.code});site.forget();return done(r);
  }
  return done({ignored:true});
 }catch(err){log('error','paystack_webhook_failed',{requestId:req.id,event:type,error:err.reason||err});return safe(res,err.status&&err.status>=500?err.status:503,err.code||'WEBHOOK_RETRY','Please send this again.');}
});
// WhatsApp Cloud API webhook: Meta calls GET once to verify the callback,
// then POSTs signed event notifications to this endpoint.
const safeTextEqual=(left,right)=>{
 const a=Buffer.from(String(left||''));
 const b=Buffer.from(String(right||''));
 return a.length===b.length&&crypto.timingSafeEqual(a,b);
};
app.get('/api/webhooks/whatsapp',(req,res)=>{
 const mode=String(req.query['hub.mode']||'');
 const token=String(req.query['hub.verify_token']||'');
 const challenge=String(req.query['hub.challenge']||'');
 const expected=String(process.env.WHATSAPP_VERIFY_TOKEN||'');
 if(mode==='subscribe'&&expected&&safeTextEqual(token,expected))return res.status(200).type('text/plain').send(challenge);
 return res.sendStatus(403);
});
app.post('/api/webhooks/whatsapp',(req,res)=>{
 const appSecret=String(process.env.META_APP_SECRET||'');
 if(!appSecret)return safe(res,503,'WHATSAPP_WEBHOOK_NOT_CONFIGURED','Configure META_APP_SECRET on the server.');
 const signature=String(req.get('x-hub-signature-256')||'');
 const expected=`sha256=${crypto.createHmac('sha256',appSecret).update(req.rawBody||Buffer.alloc(0)).digest('hex')}`;
 if(!safeTextEqual(signature,expected))return safe(res,401,'INVALID_WEBHOOK_SIGNATURE','WhatsApp webhook signature could not be verified.');
 const payload=req.body||{};
 if(payload.object!=='whatsapp_business_account')return res.status(200).json({received:true,ignored:true});
 return features.receiveWhatsapp(req,res,payload);
});

// Each workspace sends from its own connected number. This switch, off by default, turns sending on for the whole platform.
function whatsappSendingOn(){return on('WSM_WHATSAPP_SENDING_ENABLED')&&/^[0-9a-f]{64}$/i.test(process.env.WSM_CHANNEL_KEY||'');}
const WSM_AI_SYSTEM_PROMPT='You are the WSM PRO business assistant. Help with sales, customer service, marketing, education administration, business writing, planning and general questions. Be accurate, practical and clear. Do not invent facts, claim messages were sent, or claim payments occurred. Ask for missing information when necessary. Avoid unnecessary sensitive personal data.';
function llm7Endpoint(){
 const raw=(process.env.LLM7_BASE_URL||'https://api.llm7.io/v1').trim();
 let url;try{url=new URL(raw)}catch{throw Object.assign(new Error('LLM7_BASE_URL is not a valid URL.'),{provider:'llm7',code:'INVALID_ENDPOINT'});}
 if(url.protocol!=='https:'||url.username||url.password)throw Object.assign(new Error('LLM7 endpoint must be a valid HTTPS URL without embedded credentials.'),{provider:'llm7',code:'INVALID_ENDPOINT'});
 return `${url.origin}${url.pathname.replace(/\/$/,'')}/chat/completions`;
}
async function requestOpenAICompatible({provider,key,baseUrl,model,prompt,context,allowNoKey=false,more={max_tokens:1200}}){
 if(!allowNoKey&&!key?.trim())throw Object.assign(new Error(`${provider} is not configured.`),{provider,code:'NOT_CONFIGURED'});
 if(!model?.trim())throw Object.assign(new Error(`${provider} model is not configured.`),{provider,code:'MODEL_NOT_CONFIGURED'});
 const headers={'Content-Type':'application/json'};
 if(key?.trim())headers.Authorization=`Bearer ${key.trim()}`;
 const response=await fetch(baseUrl,{method:'POST',signal:AbortSignal.timeout(45000),headers,body:JSON.stringify({model,messages:[{role:'system',content:WSM_AI_SYSTEM_PROMPT},{role:'user',content:`Task:\n${prompt}\n\nOptional context:\n${context}`}],...more})});
 const body=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(body?.error?.message||body?.message||`${provider} request failed (${response.status}).`),{provider,status:response.status,code:body?.error?.code});
 const text=String(body?.choices?.[0]?.message?.content||'').trim();
 if(!text)throw Object.assign(new Error(`${provider} returned an empty response.`),{provider,code:'EMPTY'});
 return {text,model:body.model||model,provider};
}
async function requestLLM7(prompt,context,model=llm7Model()){
 const endpoint=llm7Endpoint();
 return requestOpenAICompatible({provider:'llm7',key:process.env.LLM7_API_KEY,baseUrl:endpoint,model,prompt,context,allowNoKey:String(process.env.LLM7_ALLOW_UNAUTHENTICATED??'true').toLowerCase()==='true'});
}
async function requestDeepSeek(prompt,context){
 return requestOpenAICompatible({provider:'deepseek',key:process.env.DEEPSEEK_API_KEY,baseUrl:'https://api.deepseek.com/chat/completions',model:process.env.DEEPSEEK_MODEL||'deepseek-flash',prompt,context});
}
// Groq has a standing free plan without a card. Its open models think before they write, so they get more room and are told to think briefly.
async function requestGroq(prompt,context){const model=process.env.GROQ_MODEL?.trim()||'openai/gpt-oss-120b';
 return requestOpenAICompatible({provider:'groq',key:process.env.GROQ_API_KEY,baseUrl:'https://api.groq.com/openai/v1/chat/completions',model,prompt,context,more:{max_completion_tokens:2000,...(/gpt-oss/.test(model)?{reasoning_effort:'low'}:{})}});
}
// A named model can disappear or belong to a paid tier. Then the service's own free model answers, instead of nobody.
async function llm7WithFallback(prompt,context){try{return await requestLLM7(prompt,context)}catch(e){if(llm7Model()==='default'||![400,402,403,404].includes(Number(e?.status)))throw e;return requestLLM7(prompt,context,'default')}}
const AI_PROVIDERS={llm7:llm7WithFallback,groq:requestGroq,deepseek:requestDeepSeek};
const AI_KEY_NAMES={llm7:'LLM7_API_KEY',groq:'GROQ_API_KEY',deepseek:'DEEPSEEK_API_KEY'};
// The free service takes requests without a key for its own free models only. A named model needs a key.
const llm7Model=()=>process.env.LLM7_API_KEY?.trim()?(process.env.LLM7_MODEL?.trim()||'default'):'default';
function configuredAIProviders(){
 const llm7Enabled=String(process.env.LLM7_ENABLED??'true').toLowerCase()!=='false';
 const llm7EndpointValid=(()=>{try{return new URL(process.env.LLM7_BASE_URL||'https://api.llm7.io/v1').protocol==='https:'}catch{return false}})();
 return {llm7:llm7Enabled&&llm7EndpointValid&&Boolean(llm7Model())&&(Boolean(process.env.LLM7_API_KEY?.trim())||String(process.env.LLM7_ALLOW_UNAUTHENTICATED??'true').toLowerCase()==='true'),groq:Boolean(process.env.GROQ_API_KEY?.trim()),deepseek:Boolean(process.env.DEEPSEEK_API_KEY?.trim())};
}
function aiProviderOrder(){
 const requested=String(process.env.AI_PROVIDER_ORDER||'llm7,groq,deepseek').split(',').map(x=>x.trim().toLowerCase()).filter(x=>Object.hasOwn(AI_PROVIDERS,x));
 const primary=String(process.env.AI_PRIMARY_PROVIDER||(process.env.GROQ_API_KEY?.trim()?'groq':'llm7')).trim().toLowerCase();
 return [...new Set([...(Object.hasOwn(AI_PROVIDERS,primary)?[primary]:[]),...requested,'llm7','groq','deepseek'])];
}
function providerErrorCategory(err){const status=Number(err?.status||0);if(err?.name==='TimeoutError'||err?.name==='AbortError')return 'timeout';if(status===401)return 'invalid_or_expired_api_key';if(status===403)return 'provider_permission_or_model_access';if(status===402)return 'billing_or_credit';if(status===404)return 'model_or_endpoint_not_found';if(status===429)return 'rate_limit_or_quota';if(status>=500)return 'provider_service_error';return err?.code||'request_failed';}
function providerNextStep(category){const steps={invalid_or_expired_api_key:'Check the provider key and account permissions. If LLM7 permits unauthenticated access, leave LLM7_API_KEY empty and keep LLM7_ALLOW_UNAUTHENTICATED=true.',provider_permission_or_model_access:'Check account access and whether this model is enabled for the provider endpoint.',billing_or_credit:'Check provider billing, credits and spending limits.',model_or_endpoint_not_found:'Check LLM7_MODEL or DEEPSEEK_MODEL against the model IDs available to your provider account.',rate_limit_or_quota:'Check provider quota and rate limits, then retry or allow the configured fallback provider to respond.',provider_service_error:'The provider returned an upstream error. Retry later and check its status.',timeout:'The provider did not respond within 45 seconds. Retry or use the fallback provider.',EMPTY:'The provider returned no usable text. Check model compatibility.',INVALID_ENDPOINT:'Set LLM7_BASE_URL to a valid HTTPS OpenAI-compatible API base URL.',request_failed:'Review provider diagnostics and server logs; secret keys are not returned.'};return steps[category]||steps.request_failed;}
function publicProviderError(err){const category=providerErrorCategory(err);const message=String(err?.message||'Provider request failed').replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi,'$1[REDACTED]').replace(/(sk-[A-Za-z0-9_-]{8,})/g,'[REDACTED]').replace(/(key[=: ]+)[^ ,;]+/gi,'$1[REDACTED]').slice(0,240);return {category,httpStatus:Number(err?.status||0)||null,message,nextStep:providerNextStep(category)};}
async function generateWithGateway(prompt,context){
 const failures=[];
 for(const provider of aiProviderOrder()){
  if(!configuredAIProviders()[provider])continue;
  try{return await AI_PROVIDERS[provider](prompt,context)}
  catch(err){failures.push({provider,...publicProviderError(err)});}
 }
 const error=Object.assign(new Error(failures.length?'No configured AI provider completed the request.':'No AI provider is configured.'),{code:'NO_PROVIDER_KEYS',failures});
 throw error;
}
async function testAIProviders(){
 const configured=configuredAIProviders(),results={},connected=[];
 for(const provider of Object.keys(AI_PROVIDERS)){
  if(!configured[provider]){results[provider]={configured:false,ok:false,status:'not_configured'};continue;}
  try{const r=await AI_PROVIDERS[provider]('Reply with exactly: WSM PRO AI connection test successful.','');results[provider]={configured:true,ok:true,status:'connected',model:r.model};connected.push(provider);}
  catch(err){results[provider]={configured:true,ok:false,status:'failed',error:publicProviderError(err)};}
 }
 const order=aiProviderOrder(),primary=order.find(p=>configured[p])||'llm7';
 return {results,connected,configured:Object.keys(configured).filter(p=>configured[p]),operational:connected.length>0,primary,providerOrder:order};
}
app.get('/api/integrations/ai/status',auth,(req,res)=>{const providers=configuredAIProviders();if(!isPlatformAdmin(req))return res.json({keysConfigured:Object.values(providers).some(Boolean),operational:null,platformManaged:true});res.json({primary:String(process.env.AI_PRIMARY_PROVIDER||'llm7').toLowerCase(),provider:'llm7',providers,...Object.fromEntries(Object.entries(providers).map(([name,ok])=>[`${name}Configured`,ok])),keysConfigured:Object.values(providers).some(Boolean),operational:null,keysStoredOnServer:true,llm7Model:process.env.LLM7_MODEL||'gemini-3-flash',llm7BaseUrl:process.env.LLM7_BASE_URL||'https://api.llm7.io/v1',llm7AuthMode:process.env.LLM7_API_KEY?.trim()?'api_key':(String(process.env.LLM7_ALLOW_UNAUTHENTICATED??'true').toLowerCase()==='true'?'unauthenticated':'api_key_required'),elevenLabsConfigured:Boolean(process.env.ELEVENLABS_API_KEY?.trim()),elevenLabsVoiceConfigured:Boolean(process.env.ELEVENLABS_VOICE_ID?.trim()),providerOrder:aiProviderOrder(),status:Object.values(providers).some(Boolean)?'provider_configured_test_required':'no_providers_configured'});});
app.post('/api/integrations/ai/test',auth,requirePlatformAdmin,limits.ai,async(_req,res)=>{try{const report=await testAIProviders();if(!report.configured.length)return safe(res,503,'AI_KEYS_NOT_CONFIGURED','No AI provider is enabled. Check LLM7_ENABLED or configure DEEPSEEK_API_KEY.');return res.json({...report,ok:report.operational,message:report.operational?`${report.connected.length} AI provider(s) completed a live generation test.`:'Configured AI providers did not complete a successful test. Review the provider-specific results.'});}catch(err){log('error','ai_diagnostics_failed',{error:err});return safe(res,500,'AI_DIAGNOSTICS_FAILED','Could not complete AI provider diagnostics. Check server logs.');}});
// ElevenLabs is a speech/audio provider, not a chat-completion provider.
// Keep it separate from the LLM fallback chain and keep its API key server-side.
function elevenLabsSafeError(status, body){
 const detail=String(body?.detail?.message||body?.detail||body?.message||'ElevenLabs request failed.').replace(/(xi-api-key|api[_ -]?key)[=: ]+[^ ,;]+/gi,'$1=[REDACTED]').slice(0,220);
 const category=status===401?'invalid_or_expired_api_key':status===403?'key_permission_or_account_access':status===429?'rate_limit_or_quota':status>=500?'provider_service_error':status===422?'invalid_voice_model_or_input':'request_failed';
 return {category,httpStatus:status||null,message:detail,nextStep:category==='invalid_or_expired_api_key'?'Create a new ElevenLabs API key, enable Text to Speech permission, and store it in Render as ELEVENLABS_API_KEY.':category==='key_permission_or_account_access'?'Edit the ElevenLabs key permissions and enable Text to Speech; check account/workspace access.':category==='rate_limit_or_quota'?'Check ElevenLabs credits, character quota and concurrency limits.':category==='invalid_voice_model_or_input'?'Check ELEVENLABS_VOICE_ID, model ID and input length.':'Check ElevenLabs service status and retry.'};
}
app.get('/api/integrations/elevenlabs/status',auth,requirePlatformAdmin,(_req,res)=>res.json({provider:'elevenlabs',configured:Boolean(process.env.ELEVENLABS_API_KEY?.trim()),voiceConfigured:Boolean(process.env.ELEVENLABS_VOICE_ID?.trim()),model:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',keysStoredOnServer:true,note:'ElevenLabs provides speech/audio generation and is tested separately from chat AI providers.'}));
app.post('/api/integrations/elevenlabs/test',auth,requirePlatformAdmin,limits.ai,async(_req,res)=>{
 const key=process.env.ELEVENLABS_API_KEY?.trim();if(!key)return safe(res,503,'ELEVENLABS_NOT_CONFIGURED','Add ELEVENLABS_API_KEY to Render environment variables.');
 const voice=process.env.ELEVENLABS_VOICE_ID?.trim();if(!voice)return safe(res,503,'ELEVENLABS_VOICE_NOT_CONFIGURED','Add ELEVENLABS_VOICE_ID to Render.');
 try{const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`,{method:'POST',signal:AbortSignal.timeout(45000),headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},body:JSON.stringify({text:'WSM Pro ElevenLabs connection test.',model_id:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',output_format:'mp3_44100_128'})});if(!response.ok){const body=await response.json().catch(()=>({}));return res.status(502).json({ok:false,provider:'elevenlabs',error:elevenLabsSafeError(response.status,body)});}const audio=Buffer.from(await response.arrayBuffer());return res.json({ok:true,provider:'elevenlabs',status:'connected',model:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',audioBytes:audio.length,note:'Test speech generated successfully. Audio was discarded after verification.'});}
 catch(err){const status=err?.name==='TimeoutError'?504:502;return res.status(status).json({ok:false,provider:'elevenlabs',error:{category:status===504?'timeout':'network_error',httpStatus:null,message:'Could not complete the ElevenLabs test request.',nextStep:'Check Render outbound connectivity and ElevenLabs availability, then retry.'}});}
});
app.post('/api/integrations/elevenlabs/speech',auth,limits.ai,requirePlan(3),async(req,res)=>{
 const key=process.env.ELEVENLABS_API_KEY?.trim();if(!key)return safe(res,503,'ELEVENLABS_NOT_CONFIGURED','Add ELEVENLABS_API_KEY to Render environment variables.');
 const voice=String(req.body?.voiceId||process.env.ELEVENLABS_VOICE_ID||'').trim();const text=String(req.body?.text||'').trim();
 if(!voice)return safe(res,422,'ELEVENLABS_VOICE_REQUIRED','Choose a valid ElevenLabs voice ID or configure ELEVENLABS_VOICE_ID in Render.');
 if(!text||text.length>10000)return safe(res,422,'INVALID_SPEECH_TEXT','Enter narration text of 1–10,000 characters.');
 try{const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`,{method:'POST',signal:AbortSignal.timeout(60000),headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},body:JSON.stringify({text,model_id:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',output_format:'mp3_44100_128'})});if(!response.ok){const body=await response.json().catch(()=>({}));const error=elevenLabsSafeError(response.status,body);return res.status(502).json({error:{code:'ELEVENLABS_GENERATION_FAILED',...error}});}const audio=Buffer.from(await response.arrayBuffer());res.set('Content-Type','audio/mpeg');res.set('Content-Disposition','attachment; filename="wsm-pro-voiceover.mp3"');res.set('Content-Length',String(audio.length));return res.send(audio);}
 catch(err){return safe(res,err?.name==='TimeoutError'?504:502,'ELEVENLABS_NETWORK_ERROR','ElevenLabs could not complete the speech request. Check provider availability and retry.');}
});
const aiResetDate=iso=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(iso));
app.post('/api/integrations/ai/draft',auth,limits.ai,requireWorkspace,async(req,res)=>{
 const prompt=String(req.body?.prompt||'').trim();const context=String(req.body?.context||'').trim();
 if(prompt.length<5||prompt.length>3000||context.length>3000)return safe(res,422,'INVALID_AI_INPUT','Enter a task of 5–3000 characters. Optional context must be 3000 characters or less.');
 let slot;try{slot=await rpc('wsm_ai_reserve',{p_workspace:req.activeWorkspaceId,p_user:req.user.id});}
 catch(err){log('error','ai_allowance_unavailable',{requestId:req.id,error:err.reason||err});return safe(res,503,'AI_ALLOWANCE_UNKNOWN','We could not check your AI allowance just now, so no draft was used. Please try again shortly.');}
 if(slot.code==='AI_ALLOWANCE_USED')return safe(res,402,'AI_ALLOWANCE_USED',`This workspace has used all ${slot.limit.toLocaleString('en')} AI drafts for this month. The allowance renews on ${aiResetDate(slot.resets_at)}. A higher plan includes more.`);
 if(!slot.ok)return safe(res,403,slot.code,'Your role in this workspace is read-only.');
 const finish=async(ok,provider)=>{for(let i=0;i<2;i++)try{return await rpc('wsm_ai_finish',{p_id:slot.id,p_ok:ok,p_provider:provider||null});}catch(err){if(i)log('error','ai_usage_not_recorded',{requestId:req.id,error:err.reason||err});}};
 let result;try{result=await generateWithGateway(prompt,context);}
 catch(err){await finish(false);log('error','ai_draft_failed',{requestId:req.id,code:err?.code,providers:(err?.failures||[]).map(f=>`${f.provider}:${f.category}`).join(',')});return safe(res,503,'AI_UNAVAILABLE',(err?.failures||[]).some(f=>f.category==='rate_limit_or_quota')?'The AI service has reached its limit for now. This did not use up a draft. Please try again in about an hour.':'AI drafting is not available right now. This did not use up a draft. Please try again shortly.');}
 await finish(true,result.provider);
 res.json({draft:result.text,model:result.model,provider:result.provider,usage:{used:slot.used,limit:slot.limit,resetsAt:slot.resets_at},note:'Review AI output before use. Do not submit confidential or sensitive data unless authorised.'});
});
// Workspace collaboration endpoints. Every request is authenticated and checked against the selected workspace.
app.use('/api/team',auth,requireWorkspace);
const teamKinds=new Set(['task_comment','announcement','mention','customer_note','internal_message','file_link','calendar_event','team_channel','channel_message','activity_note']);
const teamCanManage=role=>['owner','admin'].includes(role);
app.get('/api/team/members',async(req,res)=>{
 try{return res.json({data:await rpc('wsm_team_list',{p_workspace:req.activeWorkspaceId,p_actor:req.user.id})||[]});}
 catch(err){log('error','team_list_failed',{requestId:req.id,error:err.reason||err});return safe(res,503,'TEAM_UNAVAILABLE','Could not load workspace members. Please try again shortly.');}
});
const setMember=(req,res,role)=>UUID.test(req.params.id)?teamResult(req,res,()=>rpc('wsm_set_member',{p_workspace:req.activeWorkspaceId,p_actor:req.user.id,p_user:req.params.id,p_role:role}),()=>res.json({ok:true,role})):safe(res,404,'MEMBER_NOT_FOUND',TEAM_ERRORS.MEMBER_NOT_FOUND[1]);
app.patch('/api/team/members/:id',(req,res)=>typeof req.body?.role==='string'&&req.body.role?setMember(req,res,req.body.role):safe(res,422,'INVALID_ROLE',TEAM_ERRORS.INVALID_ROLE[1]));
app.delete('/api/team/members/:id',(req,res)=>setMember(req,res,null));
app.get('/api/team/invitations',async(req,res)=>{
 if(!teamCanManage(req.workspaceRole))return safe(res,403,'INVITE_NOT_ALLOWED',TEAM_ERRORS.INVITE_NOT_ALLOWED[1]);
 const {data,error}=await adminDb.from('wsm_workspace_invites').select('id,role,expires_at,created_at,uses,max_uses').eq('workspace_id',req.activeWorkspaceId).gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(200);
 if(error){log('error','invite_list_failed',{requestId:req.id,error:error.code});return safe(res,503,'TEAM_UNAVAILABLE','Invitations could not be loaded. Please try again shortly.');}
 res.json({data:data.filter(i=>i.uses<i.max_uses).map(({uses,max_uses,...i})=>i)});
});
app.delete('/api/team/invitations/:id',(req,res)=>UUID.test(req.params.id)?teamResult(req,res,()=>rpc('wsm_revoke_invite',{p_workspace:req.activeWorkspaceId,p_actor:req.user.id,p_id:req.params.id}),()=>res.json({ok:true})):safe(res,404,'INVITE_NOT_FOUND',TEAM_ERRORS.INVITE_NOT_FOUND[1]));
app.get('/api/team/collaboration',async(req,res)=>{
 const kind=String(req.query.kind||'').trim();let q=req.db.from('wsm_team_collaboration').select('*').eq('workspace_id',req.activeWorkspaceId).order('created_at',{ascending:false}).limit(250);
 if(kind){if(!teamKinds.has(kind))return safe(res,422,'INVALID_TEAM_ITEM_TYPE','Choose a supported collaboration item.');q=q.eq('kind',kind);}
 const {data,error}=await q;if(error)return safe(res,503,'TEAM_COLLABORATION_NOT_READY','Team updates could not be loaded. Please try again shortly.');
 res.json({data:data||[]});
});
app.post('/api/team/collaboration',async(req,res)=>{
 const kind=String(req.body?.kind||'').trim(),title=String(req.body?.title||'').trim(),body=String(req.body?.body||'').trim(),targetId=req.body?.target_id||null,metadata=req.body?.metadata&&typeof req.body.metadata==='object'&&!Array.isArray(req.body.metadata)?req.body.metadata:{};
 if(!teamKinds.has(kind))return safe(res,422,'INVALID_TEAM_ITEM_TYPE','Choose a supported collaboration item.');
 if(!title||title.length>180||body.length>10000)return safe(res,422,'INVALID_TEAM_CONTENT','Enter a title up to 180 characters and content up to 10,000 characters.');
 if(kind==='file_link'){let sharedUrl;try{sharedUrl=new URL(body)}catch{return safe(res,422,'INVALID_SHARED_FILE_LINK','Paste a valid HTTPS file-sharing link.');}if(sharedUrl.protocol!=='https:')return safe(res,422,'INVALID_SHARED_FILE_LINK','Shared file links must use HTTPS.');}
 if(kind==='calendar_event'&&metadata.event_at&&!Number.isFinite(Date.parse(metadata.event_at)))return safe(res,422,'INVALID_CALENDAR_DATE','Choose a valid calendar date and time.');
 if(['announcement','team_channel'].includes(kind)&&!teamCanManage(req.workspaceRole))return safe(res,403,'TEAM_ADMIN_REQUIRED','Only workspace owners and administrators can create announcements or channels.');
 const {data,error}=await req.db.from('wsm_team_collaboration').insert({workspace_id:req.activeWorkspaceId,created_by:req.user.id,kind,title,body,target_id:targetId,metadata}).select('*').single();
 if(error)return saveFailed(req,res,error,'share team updates');
 res.status(201).json({data});
});
app.delete('/api/team/collaboration/:id',async(req,res)=>{
 const {data,error}=await req.db.from('wsm_team_collaboration').delete().eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('id').maybeSingle();
 if(error)return safe(res,400,'TEAM_ITEM_DELETE_FAILED','Could not remove this item.');if(!data)return safe(res,404,'TEAM_ITEM_NOT_FOUND','Item not found or you do not have permission to remove it.');res.json({ok:true});
});
app.patch('/api/team/tasks/:id/assignment',async(req,res)=>{
 const assignedTo=req.body?.assigned_to||null;
 if(assignedTo){const {data:member,error:memberError}=await req.db.from('workspace_members').select('user_id').eq('workspace_id',req.activeWorkspaceId).eq('user_id',assignedTo).maybeSingle();if(memberError||!member)return safe(res,422,'ASSIGNEE_NOT_IN_WORKSPACE','Choose a member of this workspace.');}
 const {data,error}=await req.db.from('tasks').update({assigned_to:assignedTo,updated_at:new Date().toISOString()}).eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('*').maybeSingle();
 if(error)return saveFailed(req,res,error,'assign tasks');if(!data)return notChanged(req,res,'tasks',req.params.id,'assign tasks');res.json({data});
});
// Turns a refusal by the database into a plain answer.
function saveFailed(req,res,error,what){
 const limit=/PLAN_LIMIT_REACHED:(\w+):(\d+)/.exec(error.message||'');
 if(limit)return res.status(402).json({error:{code:'PLAN_RECORD_LIMIT_REACHED',message:`This workspace's plan allows ${Number(limit[2]).toLocaleString('en')} ${limit[1].replaceAll('_',' ')}. Everything already saved stays available. Upgrade to add more.`,limit:Number(limit[2])}});
 if(error.code==='42501')return safe(res,403,'ROLE_NOT_ALLOWED',`Your role in this workspace cannot ${what}.`);
 if(error.code==='23514'&&/not in this workspace|not supported/.test(error.message||''))return safe(res,422,'LINK_NOT_ALLOWED',error.message);
 log('error','save_failed',{requestId:req.id,error:error.code||error.message});return safe(res,400,'SAVE_FAILED','The record could not be saved. Check the details and try again.');
}
// Puts the country code on numbers typed the local way. The country is looked up only when there is such a number.
async function dialled(req,rows){
 if(!rows.some(r=>localPhone(r.phone_e164)))return rows;const {data}=await req.db.from('workspaces').select('country').eq('id',req.activeWorkspaceId).maybeSingle();
 return rows.map(r=>r.phone_e164?{...r,phone_e164:international(r.phone_e164,data?.country)}:r);
}
async function notChanged(req,res,table,id,what){
 const {data}=await req.db.from(table).select('id').eq('workspace_id',req.activeWorkspaceId).eq('id',id).maybeSingle();
 return data?safe(res,403,'ROLE_NOT_ALLOWED',`Your role in this workspace cannot ${what}.`):safe(res,404,'NOT_FOUND','Record not found.');
}
app.post('/api/data/:table',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const parsed=schemas[t].safeParse(req.body);if(!parsed.success)return res.status(422).json({error:{code:'VALIDATION_FAILED',message:'Review the submitted fields.',fields:parsed.error.flatten()}});
 // Plan limits and roles are enforced by the database, which counts and saves in one step.
 const row=t==='contacts'?(await dialled(req,[parsed.data]))[0]:parsed.data;
 const {data,error}=await req.db.from(t).insert({...row,workspace_id:req.activeWorkspaceId}).select('*').single();
 if(error)return saveFailed(req,res,error,`add ${t.replaceAll('_',' ')}`);
 res.status(201).json({data});
});
app.patch('/api/data/:table/:id',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const parsed=schemas[t].partial().safeParse(req.body);if(!parsed.success)return res.status(422).json({error:{code:'VALIDATION_FAILED',message:'Review the submitted fields.'}});
 // Change only the fields that were sent. Validation defaults must never overwrite saved values.
 let changes=Object.fromEntries(Object.entries(parsed.data).filter(([k])=>Object.hasOwn(req.body||{},k)));
 if(!Object.keys(changes).length)return safe(res,400,'EMPTY_UPDATE','Provide a field to update.');
 if(t==='contacts')[changes]=await dialled(req,[changes]);
 const {data,error}=await req.db.from(t).update({...changes,...(STAMPED.has(t)?{updated_at:new Date().toISOString()}:{})}).eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('*').maybeSingle();
 if(error)return saveFailed(req,res,error,`change ${t.replaceAll('_',' ')}`);
 if(!data)return notChanged(req,res,t,req.params.id,`change ${t.replaceAll('_',' ')}`);
 res.json({data});
});
app.delete('/api/data/:table/:id',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const {data,error}=await req.db.from(t).delete().eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('id').maybeSingle();
 if(error)return saveFailed(req,res,error,`delete ${t.replaceAll('_',' ')}`);
 if(!data)return notChanged(req,res,t,req.params.id,`delete ${t.replaceAll('_',' ')}`);
 res.json({ok:true});
});
const site=registerSite({app,rpc,adminDb,log,on,rateLimit,clientIp,appOrigin,safe,plansOpen:()=>on('WSM_CHECKOUT_ENABLED')});
const kit=registerSiteApi({app,auth,requirePlatformAdmin,rpc,adminDb,log,safe,rateLimit,byUser,clientIp,site,appOrigin});
registerCommerce({app,auth,requirePlatformAdmin,rpc,adminDb,log,safe,rateLimit,byUser,site,appOrigin,checkoutState,startPaystack,kit});
registerAcademy({app,auth,requireWorkspace,requirePlatformAdmin,rpc,adminDb,safe,rateLimit,byUser,kit,site});
registerAdmin({mail,app,auth,requirePlatformAdmin,rpc,adminDb,checkoutState,site,kit,version:VERSION,admins:()=>idList('WSM_PLATFORM_ADMIN_USER_IDS').size});
app.use('/api',(_req,res)=>safe(res,404,'API_ROUTE_NOT_FOUND','API route does not exist.'));
// The browser signs in to the same Supabase project as this server. A fixed file here once pointed every copy of the app, a test site too, at the live project.
app.get('/config.js',(_req,res)=>res.set('Cache-Control','no-store').type('text/javascript').send(`window.WSM_CONFIG=${JSON.stringify(configured?{supabaseUrl:process.env.SUPABASE_URL,supabaseAnonKey:process.env.SUPABASE_ANON_KEY}:{}).replace(/</g,'\\u003c')};`));
// The sign-in library comes from our own locked package, not from an outside address.
app.get('/vendor/supabase.js',(_req,res)=>res.sendFile(path.join(root,'node_modules/@supabase/supabase-js/dist/umd/supabase.js'),{maxAge:864e5}));
// Server code and project files are never public, even if one is copied into /public by mistake.
app.use((req,res,next)=>/^\/(server|billing-pricing)\.js$|^\/(lib|tests|dev|supabase|database|docs|node_modules)(\/|$)|(^|\/)\.(?!well-known\/)|\.(sql|md|env|log|sh|map|dump)$|^\/package(-lock)?\.json$/i.test(decodeURIComponentSafe(req.path))?res.status(404).type('text/plain').send('Not found'):next());
// Proof for Android and Apple that a store app belongs to this website. Empty until the app exists: the signing key's fingerprint is not known before.
app.get('/.well-known/assetlinks.json',(_req,res)=>{const name=process.env.WSM_ANDROID_PACKAGE,prints=String(process.env.WSM_ANDROID_SHA256||'').split(',').map(x=>x.trim().toUpperCase()).filter(x=>/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(x));if(!/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(name||'')||!prints.length)return res.status(404).type('text/plain').send('Not found');res.json([{relation:['delegate_permission/common.handle_all_urls'],target:{namespace:'android_app',package_name:name,sha256_cert_fingerprints:prints}}])});
app.get('/.well-known/apple-app-site-association',(_req,res)=>{const id=process.env.WSM_APPLE_APP_ID;if(!/^[A-Z0-9]{10}\.[A-Za-z0-9.-]+$/.test(id||''))return res.status(404).type('text/plain').send('Not found');res.json({applinks:{details:[{appIDs:[id],components:[{'/':'/app*'}]}]}})});
app.use(express.static(path.join(root,'public'),{dotfiles:'ignore',index:false}));
// Pages use the app shell. A missing file is a real 404.
app.get(['/app','/admin'],(_req,res)=>res.set('X-Robots-Tag','noindex').sendFile(path.join(root,'public','index.html')));
app.get('*',(req,res)=>path.extname(req.path)?res.status(404).type('text/plain').send('Not found'):site.missing(req,res));
app.use((err,req,res,_next)=>{if(res.headersSent)return;if(err?.type==='entity.parse.failed')return safe(res,400,'INVALID_JSON','The request could not be read.');if(err?.type==='entity.too.large')return safe(res,413,'REQUEST_TOO_LARGE','That is too much data for one request.');log('error','unhandled_error',{requestId:req.id,error:err});safe(res,500,'INTERNAL_ERROR','Something went wrong. Try again.');});
app.listen(PORT,'0.0.0.0',()=>log('info','started',{port:PORT}));
