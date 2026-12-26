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
import { billingProductAt, lifetimeAmountAt, LIFETIME_INTRO_END_AT } from './billing-pricing.js';

const app=express(), root=path.dirname(fileURLToPath(import.meta.url));
const PORT=Number(process.env.PORT||3000);
// Temporary owner-controlled verification mode. Enable only while testing; turn off before public launch.
const WSM_TEST_MODE=String(process.env.WSM_TEST_MODE||'').toLowerCase()==='true';
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'","https://esm.sh"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","https:"],connectSrc:["'self'","https://*.supabase.co","https://esm.sh"],fontSrc:["'self'","https:","data:"],objectSrc:["'none'"],frameAncestors:["'none'"]}}}));
app.use('/api',requestLog);
// Signed webhooks from Paystack and Meta arrive from few addresses, so they get their own ceiling.
const generalLimit=rateLimit({name:'requests',max:600,windowMs:60000,key:clientIp}),webhookLimit=rateLimit({name:'webhook calls',max:3000,windowMs:60000,key:clientIp});
app.use('/api',(req,res,next)=>(req.path.startsWith('/webhooks/')?webhookLimit:generalLimit)(req,res,next));
app.use(express.json({limit:'200kb',verify:(req,_res,buf)=>{req.rawBody=Buffer.from(buf);}}));
// Authenticated API responses must never be served from a browser or shared cache.
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store, no-cache, must-revalidate, private');res.set('Pragma','no-cache');res.set('Expires','0');next();});
const configured=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY);
const billingAdminConfigured=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY);
const adminDb=billingAdminConfigured?createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}):null;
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
 contacts:z.object({name:z.string().trim().min(1).max(160),phone_e164:z.string().max(30).optional().nullable(),email:z.string().email().optional().or(z.literal('')).nullable(),contact_type:z.string().max(80).default('individual'),organisation:z.string().max(180).optional().nullable(),department:z.string().max(120).optional().nullable(),source:z.string().max(100).optional().nullable(),stage:z.string().max(80).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),currency:z.string().length(3).default('NGN'),consent_status:z.enum(['unknown','opted_in','opted_out','not_required']).default('unknown'),consent_source:z.string().max(200).optional().nullable(),notes:z.string().max(5000).optional().nullable()}),
 tasks:z.object({title:z.string().trim().min(1).max(220),details:z.string().max(5000).optional().nullable(),category:z.string().max(80).default('sales'),priority:z.enum(['low','medium','high','urgent']).default('medium'),status:z.enum(['open','in_progress','done','cancelled']).default('open'),due_at:z.string().datetime({offset:true}).optional().nullable(),contact_id:z.string().uuid().optional().nullable()}),
 products:z.object({name:z.string().trim().min(1).max(220),category:z.string().max(100).optional().nullable(),sku:z.string().max(100).optional().nullable(),description:z.string().max(5000).optional().nullable(),price:z.coerce.number().min(0).default(0),currency:z.string().length(3).default('NGN'),checkout_url:z.string().url().max(2000).optional().or(z.literal('')).nullable(),status:z.enum(['active','draft','archived']).default('active')}),
 message_templates:z.object({name:z.string().trim().min(1).max(180),category:z.string().max(100).optional().nullable(),language:z.string().max(20).default('en'),body:z.string().trim().min(1).max(10000),approval_status:z.enum(['draft','submitted','approved','rejected']).default('draft')}),
 opportunities:z.object({title:z.string().trim().min(1).max(220),contact_id:z.string().uuid().optional().nullable(),product_id:z.string().uuid().optional().nullable(),stage:z.enum(['new_lead','interested','qualified','proposal','follow_up','won','lost']).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),probability:z.coerce.number().int().min(0).max(100).default(10),expected_close_date:z.string().date().optional().nullable(),source:z.string().max(100).optional().nullable(),notes:z.string().max(5000).optional().nullable()})
};
const tables=new Set(Object.keys(schemas));
function decodeURIComponentSafe(v){try{return decodeURIComponent(v)}catch{return '/.invalid'}}
app.get('/api/health',(_req,res)=>res.json({ok:true,name:'WhatsApp Sales Machine Pro',version:'0.9.49',backend:configured?'supabase-configured':'supabase-needs-configuration'}));
async function auth(req,res,next){
 if(!configured)return safe(res,503,'BACKEND_NOT_CONFIGURED','Configure Supabase URL and anon key using SETUP.md.');
 const token=(req.headers.authorization||'').startsWith('Bearer ')?req.headers.authorization.slice(7):'';
 if(!token)return safe(res,401,'AUTH_REQUIRED','Please sign in to continue.');
 try{
  // Validate the caller token with a clean Auth client, separate from the
  // database client that forwards the verified JWT for row-level security.
  const authClient=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY,{
   auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  });
  const {data,error}=await authClient.auth.getUser(token);
  if(error||!data?.user)return safe(res,401,'INVALID_SESSION','Your sign-in could not be verified. Refresh the page and sign in again.');
  const db=createClient(process.env.SUPABASE_URL,process.env.SUPABASE_ANON_KEY,{
   global:{headers:{Authorization:`Bearer ${token}`}},
   auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  });
  req.user=data.user;
  req.db=db;
  return next();
 }catch(err){
  log('error','auth_validation_failed',{requestId:req.id,error:err});
  return safe(res,503,'AUTH_SERVICE_UNAVAILABLE','Could not verify your sign-in right now. Please retry shortly.');
 }

}
app.get('/api/config-status',auth,async(req,res)=>{
 const providers=configuredAIProviders(),checkout=await checkoutState();
 // Ordinary users learn only what they can use, never which systems or keys are set up.
 const body={aiConfigured:Object.values(providers).some(Boolean),whatsappConfigured:whatsappSendingOn(),paystackConfigured:checkout.open,tinyFishConfigured:Boolean(process.env.TINYFISH_API_KEY?.trim())};
 if(isPlatformAdmin(req))body.platform={supabase:configured,billingAdmin:billingAdminConfigured,paystackKey:Boolean(process.env.PAYSTACK_SECRET_KEY),checkoutEnabled:on('WSM_CHECKOUT_ENABLED'),billingTables:checkout.healthy,whatsappKeys:Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_PHONE_NUMBER_ID),whatsappSendingEnabled:on('WSM_WHATSAPP_SENDING_ENABLED'),whatsappWebhook:Boolean(process.env.WHATSAPP_VERIFY_TOKEN&&process.env.META_APP_SECRET),aiProviders:providers,elevenLabs:Boolean(process.env.ELEVENLABS_API_KEY),testMode:WSM_TEST_MODE};
 res.json(body);
});
const billingProducts={
 // Recommended NGN pricing: annual plans are priced at ten monthly payments (two months free).
 basic_monthly:{amount:750000,currency:'NGN',kind:'core',tier:1,label:'Basic Monthly PRO',period:'one month'},
 growth_monthly:{amount:1500000,currency:'NGN',kind:'core',tier:2,label:'Growth Monthly PRO',period:'one month'},
 business_monthly:{amount:3000000,currency:'NGN',kind:'core',tier:3,label:'Business Monthly PRO',period:'one month'},
 enterprise_monthly:{amount:6000000,currency:'NGN',kind:'core',tier:4,label:'Enterprise Monthly PRO',period:'one month'},
 basic_annual:{amount:7500000,currency:'NGN',kind:'core',tier:1,label:'Basic Annual PRO',period:'one year'},
 growth_annual:{amount:15000000,currency:'NGN',kind:'core',tier:2,label:'Growth Annual PRO',period:'one year'},
 business_annual:{amount:30000000,currency:'NGN',kind:'core',tier:3,label:'Business Annual PRO',period:'one year'},
 enterprise_annual:{amount:60000000,currency:'NGN',kind:'core',tier:4,label:'Enterprise Annual PRO',period:'one year'},
 // Keep existing product codes valid for customers who already purchased an earlier release.
 pro_monthly:{amount:800000,currency:'NGN',kind:'core',tier:4,label:'Legacy WSM Pro Monthly',period:'one month'},
 pro_annual:{amount:2500000,currency:'NGN',kind:'core',tier:4,label:'Legacy WSM Pro Annual',period:'one year'},
 pro_lifetime:{amount:35000000,currency:'NGN',kind:'core',tier:4,label:'Legacy WSM Pro Lifetime',period:'lifetime'},
 lifetime_pro:{amount:100000000,currency:'NGN',kind:'core',tier:4,label:'Lifetime PRO',period:'lifetime'},
 workspace_monthly:{amount:250000,currency:'NGN',kind:'workspace',label:'Unlimited additional workspaces - monthly',period:'one month'},
 workspace_annual:{amount:2500000,currency:'NGN',kind:'workspace',label:'Unlimited additional workspaces - annual',period:'one year'}
};
const planTierFromCode=code=>{const product=billingProducts[String(code||'')];return product?.kind==='core'?Number(product.tier||1):0;};
// "Unknown" is never treated as "Free": a database fault must not look like an unpaid account.
class PlanUnknownError extends Error{constructor(cause){super('Subscription could not be read');this.reason=cause;}}
async function activePlanFor(userId){
 if(!adminDb)throw new PlanUnknownError('billing admin not configured');
 const {data,error}=await adminDb.from('wsm_billing_subscriptions').select('plan_code,status,expires_at').eq('user_id',userId).maybeSingle();
 if(error)throw new PlanUnknownError(error.code||'query failed');
 if(!data||data.status!=='active'||(data.expires_at&&new Date(data.expires_at).getTime()<=Date.now()))return {tier:0,planCode:null,status:'free'};
 return {tier:planTierFromCode(data.plan_code),planCode:data.plan_code,status:'active',expiresAt:data.expires_at||null};
}
const requirePlan=tier=>async(req,res,next)=>{
 if(WSM_TEST_MODE){req.activePlan={tier:4,planCode:'verification_test_access',status:'test_mode'};return next();}
 let plan;try{plan=await activePlanFor(req.user.id);}
 catch(err){log('error','plan_lookup_failed',{requestId:req.id,error:err.reason||err});return safe(res,503,'PLAN_STATUS_UNAVAILABLE','We could not check your plan just now. This does not mean your payment failed. Please try again shortly.');}
 if(plan.tier<tier)return safe(res,403,'PLAN_UPGRADE_REQUIRED',`This feature requires ${['Free','Basic','Growth','Business','Enterprise'][tier]} PRO or higher.`);
 req.activePlan=plan;return next();
};
// Checkout opens only when it is switched on AND the database can record the purchase.
let billingHealth={at:0,ok:false};
async function billingTablesHealthy(){
 if(!adminDb)return false;if(Date.now()-billingHealth.at<30000)return billingHealth.ok;
 try{const checks=await Promise.all(['wsm_billing_subscriptions','wsm_payment_transactions','workspace_entitlements'].map(t=>adminDb.from(t).select('user_id').limit(1)));const failed=checks.find(r=>r.error);if(failed)log('error','billing_tables_unavailable',{error:failed.error.code||failed.error.message});billingHealth={at:Date.now(),ok:!failed};}
 catch(err){log('error','billing_tables_unavailable',{error:err});billingHealth={at:Date.now(),ok:false};}
 return billingHealth.ok;
}
async function checkoutState(){const healthy=await billingTablesHealthy();return {healthy,open:healthy&&on('WSM_CHECKOUT_ENABLED')&&billingReady()};}
const CHECKOUT_CLOSED='Purchases are temporarily closed while we finish billing maintenance. You have not been charged.';
const recordLimits={
 free:{contacts:50,tasks:50,products:50,message_templates:10,opportunities:15},
 basic:{contacts:1000,tasks:1000,products:100,message_templates:100,opportunities:250},
 growth:{contacts:5000,tasks:5000,products:500,message_templates:500,opportunities:1500},
 business:{contacts:25000,tasks:25000,products:2500,message_templates:2500,opportunities:10000},
 enterprise:{contacts:100000,tasks:100000,products:10000,message_templates:10000,opportunities:50000}
};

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
  if(!response.ok)return safe(res,response.status===429?429:502,'TINYFISH_SEARCH_FAILED',response.status===429?'TinyFish rate limit reached. Try again later.':'TinyFish Search could not complete the request. Check the API key and account limits.');
  return res.json(payload);
 }catch(err){return safe(res,504,'TINYFISH_SEARCH_TIMEOUT','TinyFish Search did not respond in time. Please retry.');}
});
app.post('/api/integrations/tinyfish/fetch',auth,limits.research,requirePlan(3),async(req,res)=>{
 if(!process.env.TINYFISH_API_KEY)return safe(res,503,'TINYFISH_NOT_CONFIGURED','Web search is not available at the moment.');
 const urls=Array.isArray(req.body?.urls)?req.body.urls.map(x=>String(x||'').trim()):[];
 if(urls.length<1||urls.length>10)return safe(res,422,'INVALID_FETCH_URLS','Provide between 1 and 10 URLs.');
 for(const raw of urls){
  let u;try{u=new URL(raw)}catch{return safe(res,422,'INVALID_FETCH_URL','Every URL must be a valid absolute web address.');}
  const host=u.hostname.toLowerCase();
  if(!['http:','https:'].includes(u.protocol)||!host||host==='localhost'||host.endsWith('.local')||host==='0.0.0.0'||host==='127.0.0.1'||host==='::1'||/^10\./.test(host)||/^192\.168\./.test(host)||/^172\.(1[6-9]|2\d|3[01])\./.test(host))
   return safe(res,422,'UNSAFE_FETCH_URL','Only public HTTP or HTTPS website URLs are allowed.');
 }
 const format=['markdown','html','json'].includes(req.body?.format)?req.body.format:'markdown';
 const body={urls,format};
 if(req.body?.ttl!==undefined){const ttl=Number(req.body.ttl);if(!Number.isInteger(ttl)||ttl<0||ttl>31536000)return safe(res,422,'INVALID_FETCH_TTL','TTL must be an integer from 0 to 31,536,000 seconds.');body.ttl=ttl;}
 const purpose=String(req.body?.purpose||'').trim();if(purpose)body.purpose=purpose.slice(0,2000);
 try{
  const response=await fetch('https://api.fetch.tinyfish.ai',{method:'POST',headers:{...tinyFishHeaders(),'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(90000)});
  let payload={};try{payload=await response.json()}catch{}
  if(!response.ok)return safe(res,response.status===429?429:502,'TINYFISH_FETCH_FAILED',response.status===429?'TinyFish Fetch rate limit reached. Try again later.':'TinyFish Fetch could not complete the request. Check the API key and account limits.');
  return res.json(payload);
 }catch(err){return safe(res,504,'TINYFISH_FETCH_TIMEOUT','TinyFish Fetch did not respond in time. Please retry.');}
});
app.use('/api/data',auth,async(req,res,next)=>{
 const workspaceId=String(req.headers['x-workspace-id']||'');
 if(!workspaceId)return safe(res,400,'WORKSPACE_REQUIRED','Choose a workspace before accessing business records.');
 const {data,error}=await req.db.from('workspace_members').select('workspace_id').eq('user_id',req.user.id).eq('workspace_id',workspaceId).maybeSingle();
 if(error||!data)return safe(res,403,'WORKSPACE_ACCESS_DENIED','You do not have access to the selected workspace.');
 req.activeWorkspaceId=workspaceId;next();
});
app.post('/api/workspaces',auth,limits.workspaces,async(req,res)=>{
 const name=String(req.body?.name||'').trim();
 const business_type=String(req.body?.business_type||'general');
 const currency=String(req.body?.currency||'NGN').toUpperCase();
 if(name.length<2||name.length>100)return safe(res,422,'INVALID_WORKSPACE_NAME','Enter a workspace name between 2 and 100 characters.');
 if(!['general','retail','services','education','freelance'].includes(business_type))return safe(res,422,'INVALID_BUSINESS_TYPE','Choose a valid business type.');
 if(!['NGN','USD','GBP','EUR','CAD','AUD'].includes(currency))return safe(res,422,'INVALID_CURRENCY','Choose a supported workspace currency.');
 try{
  const {data,error}=await req.db.rpc('create_workspace_for_current_user',{workspace_name:name,workspace_business_type:business_type,workspace_currency:currency});
  if(error){log('error','workspace_creation_rpc_failed',{requestId:req.id,error:error.message});if(String(error.message||'').includes('FREE_WORKSPACE_LIMIT'))return safe(res,402,'FREE_WORKSPACE_LIMIT','Your two free owned workspaces are in use. Purchase the additional-workspace plan to create more.');return safe(res,400,'WORKSPACE_CREATE_FAILED','Could not create the workspace. Confirm the workspace migration and membership permissions, then retry.');}
  const workspaceId=typeof data==='string'?data:data?.workspace_id||data?.id;
  if(!workspaceId)return safe(res,500,'WORKSPACE_CREATE_UNCONFIRMED','The server could not confirm workspace creation. Refresh before trying again.');
  return res.status(201).json({workspace_id:workspaceId,name,business_type,currency});
 }catch(err){log('error','workspace_creation_failed',{requestId:req.id,error:err});return safe(res,500,'WORKSPACE_CREATE_FAILED','Workspace creation failed. Please retry.');}
});
// Workspace invitations: short-lived one-time/multi-use invite codes, stored hashed.
app.post('/api/workspaces/invitations',auth,limits.invites,async(req,res)=>{
 if(!adminDb)return safe(res,503,'ADMIN_DATABASE_REQUIRED','Workspace invitations are not configured.');
 const workspaceId=String(req.body?.workspace_id||'');
 const {data:membership,error:memberError}=await req.db.from('workspace_members').select('role').eq('workspace_id',workspaceId).eq('user_id',req.user.id).maybeSingle();
 if(memberError||!membership||!['owner','admin'].includes(String(membership.role||'').toLowerCase()))return safe(res,403,'INVITE_NOT_ALLOWED','Only a workspace owner or admin can create invitations.');
 const role=String(req.body?.role||'sales').toLowerCase();
 if(!['admin','manager','sales','support','finance','educator','department_head','auditor','data_protection','member'].includes(role))return safe(res,422,'INVALID_INVITE_ROLE','Choose a supported team role.');
 const code=crypto.randomBytes(18).toString('hex');const tokenHash=crypto.createHash('sha256').update(code).digest('hex');
 const {data,error}=await adminDb.from('wsm_workspace_invites').insert({workspace_id:workspaceId,invited_by:req.user.id,token_hash:tokenHash,role,expires_at:new Date(Date.now()+7*86400000).toISOString(),max_uses:1,uses:0}).select('id,expires_at').single();
 if(error){log('error','workspace_invitation_insert_failed',{requestId:req.id,code:error.code});const missingTable=error.code==='42P01'||error.code==='PGRST205'||/wsm_workspace_invites.*(not exist|schema cache)|relation .*wsm_workspace_invites/i.test(String(error.message||''));if(missingTable)return safe(res,503,'INVITE_MIGRATION_REQUIRED','Workspace invitations are not installed in this Supabase database. Apply supabase/migrations/20261102_workspace_invitations_repair.sql in the Supabase SQL Editor, then restart the Render service.');return safe(res,503,'INVITE_CREATE_FAILED',`Invitation could not be saved (${error.code||'DATABASE_ERROR'}). Check that the workspace exists and that the Render service role key is current.`);}
 res.status(201).json({invite_code:code,expires_at:data.expires_at,workspace_id:workspaceId,role});
});
app.post('/api/workspaces/join',auth,limits.invites,async(req,res)=>{
 if(!adminDb)return safe(res,503,'ADMIN_DATABASE_REQUIRED','Workspace joining is not configured.');
 const code=String(req.body?.invite_code||'').trim().toLowerCase();if(!/^[a-f0-9]{36}$/.test(code))return safe(res,422,'INVALID_INVITE_CODE','Enter the complete invitation code.');
 const tokenHash=crypto.createHash('sha256').update(code).digest('hex');
 const {data:invite,error}=await adminDb.from('wsm_workspace_invites').select('*').eq('token_hash',tokenHash).gt('expires_at',new Date().toISOString()).maybeSingle();
 if(error||!invite||Number(invite.uses)>=Number(invite.max_uses))return safe(res,404,'INVITE_INVALID_OR_EXPIRED','This invitation is invalid, expired or already used. Ask the workspace owner for a new code.');
 const {data:existing}=await adminDb.from('workspace_members').select('workspace_id').eq('workspace_id',invite.workspace_id).eq('user_id',req.user.id).maybeSingle();
 if(existing)return res.json({joined:true,already_member:true,workspace_id:invite.workspace_id});
 const {error:insertError}=await adminDb.from('workspace_members').insert({workspace_id:invite.workspace_id,user_id:req.user.id,role:invite.role});
 if(insertError)return safe(res,400,'WORKSPACE_JOIN_FAILED','Could not join this workspace. Ask its owner to check membership settings.');
 await adminDb.from('wsm_workspace_invites').update({uses:Number(invite.uses)+1}).eq('id',invite.id).eq('uses',invite.uses);
 res.json({joined:true,workspace_id:invite.workspace_id,role:invite.role});
});
app.get('/api/me',auth,async(req,res)=>{
 const {data,error}=await req.db.from('workspace_members').select('workspace_id,role,workspaces(id,name,business_type,currency)').eq('user_id',req.user.id);
 if(error)return safe(res,400,'PROFILE_LOOKUP_FAILED','Could not load workspace membership.');
 res.json({user:{id:req.user.id,email:req.user.email,avatar_url:req.user.user_metadata?.avatar_url||null},memberships:data||[],workspace_limit:2});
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
async function verifyPaystackAndActivate(reference,expectedUserId=null){
 if(!billingReady())throw Object.assign(new Error('Billing requires PAYSTACK_SECRET_KEY and SUPABASE_SERVICE_ROLE_KEY on the server.'),{status:503,code:'BILLING_NOT_CONFIGURED'});
 if(!/^[A-Za-z0-9._=-]{5,120}$/.test(String(reference||'')))throw Object.assign(new Error('Invalid Paystack transaction reference.'),{status:422,code:'INVALID_REFERENCE'});
 const result=await providerJson(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,{headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`}});
 const tx=result.data||{}, meta=tx.metadata||{};
 const createdAt=Date.parse(tx.created_at||'');
 const pricingTimestamp=Number.isFinite(createdAt)?createdAt:Date.now();
 const product=billingProductAt(billingProducts,String(meta.product_code||''),pricingTimestamp);
 if(tx.status!=='success')throw Object.assign(new Error('Paystack has not confirmed a successful payment.'),{status:409,code:'PAYMENT_NOT_SUCCESSFUL'});
 if(String(tx.reference||'')!==reference)throw Object.assign(new Error('Paystack returned a different transaction reference.'),{status:409,code:'REFERENCE_MISMATCH'});
 if(!product||Number(tx.amount)!==product.amount||String(tx.currency||'').toUpperCase()!==product.currency)throw Object.assign(new Error('The transaction amount, currency or product does not match WSM Pro pricing.'),{status:409,code:'PAYMENT_DETAILS_MISMATCH'});
 const userId=String(meta.user_id||'');
 if(!userId|| (expectedUserId&&userId!==expectedUserId))throw Object.assign(new Error('This payment does not belong to the signed-in account.'),{status:403,code:'PAYMENT_ACCOUNT_MISMATCH'});
 const expectedEmail=String(meta.customer_email||'').toLowerCase();
 if(!expectedEmail||String(tx.customer?.email||'').toLowerCase()!==expectedEmail)throw Object.assign(new Error('The verified customer email does not match the checkout account.'),{status:409,code:'PAYMENT_EMAIL_MISMATCH'});
 const {data,error}=await adminDb.rpc('activate_wsm_paystack_payment',{
  p_user_id:userId,p_reference:reference,p_product_code:meta.product_code,
  p_amount_kobo:product.amount,p_currency:product.currency,
  p_paid_at:tx.paid_at||new Date().toISOString()
 });
 if(error){log('error','paid_but_not_activated',{action:'activate this payment by reference',code:error.code,reference});throw Object.assign(new Error('Paystack confirmed this payment, but WSM Pro could not activate access yet. Your payment has not been requested again. Retry verification or contact support with the transaction reference.'),{status:503,code:'ENTITLEMENT_ACTIVATION_FAILED'});}
 return {verified:true,activated:true,reference,productCode:meta.product_code,productName:product.label,amount:tx.amount,currency:tx.currency,paidAt:tx.paid_at||null,activation:data};
}
app.get('/api/billing/status',auth,async(req,res)=>{
 if(WSM_TEST_MODE&&!adminDb)return res.json({testMode:true,core:null,tier:4,planName:'Verification Test Access',workspaceAddon:null,workspaceLimit:999,additionalWorkspacesEnabled:true,payments:[],features:{aiDraft:true,whatsappSend:true,tinyFishSearch:true,tinyFishFetch:true,elevenLabs:true,advancedInsights:true}});
 if(!adminDb)return safe(res,503,'BILLING_ADMIN_NOT_CONFIGURED','We could not check your plan just now. Please try again shortly.');
 try{
  const [{data:core,error:coreError},{data:addon,error:addonError},{data:payments,error:paymentsError}]=await Promise.all([
   adminDb.from('wsm_billing_subscriptions').select('plan_code,status,started_at,expires_at,last_payment_reference,amount_kobo,currency').eq('user_id',req.user.id).maybeSingle(),
   adminDb.from('workspace_entitlements').select('plan_code,status,expires_at').eq('user_id',req.user.id).maybeSingle(),
   adminDb.from('wsm_payment_transactions').select('reference,product_code,amount_kobo,currency,paid_at,payment_status').eq('user_id',req.user.id).order('created_at',{ascending:false}).limit(10)
  ]);
  if(coreError||addonError||paymentsError){log('error','billing_status_unavailable',{requestId:req.id,error:(coreError||addonError||paymentsError).code||'query failed'});return safe(res,503,'BILLING_UNAVAILABLE','We could not check your plan just now. This does not mean your payment failed. Please try again shortly.');}
  const now=Date.now();
  const coreActive=Boolean(core&&core.status==='active'&&(!core.expires_at||new Date(core.expires_at).getTime()>now));
  const addonActive=Boolean(addon&&addon.status==='active'&&(!addon.expires_at||new Date(addon.expires_at).getTime()>now));
  const activeCore=coreActive?{...core,status:'active'}:core?{...core,status:'expired'}:null;const tier=WSM_TEST_MODE?4:(coreActive?planTierFromCode(core.plan_code):0);res.json({testMode:WSM_TEST_MODE,checkoutOpen:(await checkoutState()).open,core:activeCore,tier,planName:WSM_TEST_MODE?'Verification Test Access':['Free','Basic','Growth','Business','Enterprise'][tier],workspaceAddon:addonActive?{...addon,status:'active'}:addon?{...addon,status:'expired'}:null,workspaceLimit:WSM_TEST_MODE?999:2,additionalWorkspacesEnabled:WSM_TEST_MODE||addonActive,payments:payments||[],lifetimeOffer:{productCode:'lifetime_pro',currency:'NGN',amountKobo:lifetimeAmountAt(Date.now()),introAmountKobo:100000000,standardAmountKobo:150000000,introEndsAt:new Date(LIFETIME_INTRO_END_AT).toISOString(),introActive:Date.now()<LIFETIME_INTRO_END_AT},features:{aiDraft:true,whatsappSend:whatsappSendingOn()&&(WSM_TEST_MODE||tier>=2),tinyFishSearch:WSM_TEST_MODE||tier>=3,tinyFishFetch:WSM_TEST_MODE||tier>=3,elevenLabs:WSM_TEST_MODE||tier>=3,advancedInsights:WSM_TEST_MODE||tier>=3}});
 }catch(err){log('error','billing_status_failed',{requestId:req.id,error:err});return safe(res,503,'BILLING_STATUS_FAILED','Could not load billing status.');}
});
app.post('/api/billing/initialize',auth,limits.billing,async(req,res)=>{
 if(!(await checkoutState()).open)return safe(res,503,'CHECKOUT_CLOSED',CHECKOUT_CLOSED);
 if(!billingReady())return safe(res,503,'BILLING_NOT_CONFIGURED',CHECKOUT_CLOSED);
 const productCode=String(req.body?.product_code||''), selected=billingProductAt(billingProducts,productCode);
 if(!selected)return safe(res,422,'INVALID_BILLING_PRODUCT','Choose a valid WSM Pro plan or workspace add-on.');
 const email=String(req.user.email||'').trim();if(!email)return safe(res,400,'EMAIL_REQUIRED','Your account needs an email address before checkout.');
 const origin=appOrigin();if(!origin||(!/^https:\/\//i.test(origin)&&process.env.NODE_ENV==='production'))return safe(res,503,'APP_ORIGIN_REQUIRED','Set APP_ORIGIN to the public HTTPS URL of WSM Pro in Render.');
 try{
  const result=await providerJson('https://api.paystack.co/transaction/initialize',{method:'POST',headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({email,amount:selected.amount,currency:selected.currency,callback_url:`${origin}/?payment=complete`,metadata:{user_id:req.user.id,customer_email:email,product_code:productCode,product_name:selected.label,product:'WhatsApp Sales Machine Pro'}})});
  if(!result.data?.authorization_url||!result.data?.reference)return safe(res,502,'PAYSTACK_BAD_RESPONSE','Paystack did not return a valid checkout session.');
  res.json({authorizationUrl:result.data.authorization_url,reference:result.data.reference,productCode,productName:selected.label,amount:selected.amount,currency:selected.currency,renewal:'manual'});
 }catch(err){log('error','paystack_initialize_failed',{requestId:req.id,error:err});return safe(res,502,'PAYSTACK_INITIALIZE_FAILED','Could not start Paystack checkout. Check the key mode and Paystack account.');}
});
app.post('/api/billing/verify',auth,limits.billing,async(req,res)=>{
 try{const result=await verifyPaystackAndActivate(String(req.body?.reference||''),req.user.id);return res.json(result);}
 catch(err){log('error','paystack_billing_verification_failed',{requestId:req.id,error:err});return safe(res,err.status||502,err.code||'PAYSTACK_VERIFY_FAILED',err.message||'Could not verify this transaction with Paystack.');}
});
app.post('/api/webhooks/paystack',async(req,res)=>{
 const signature=String(req.headers['x-paystack-signature']||'');
 if(!process.env.PAYSTACK_SECRET_KEY)return safe(res,503,'PAYSTACK_WEBHOOK_NOT_CONFIGURED','Configure PAYSTACK_SECRET_KEY on the server.');
 const crypto=await import('node:crypto');
 const expected=crypto.createHmac('sha512',process.env.PAYSTACK_SECRET_KEY).update(req.rawBody||Buffer.alloc(0)).digest('hex');
 const a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return safe(res,401,'INVALID_WEBHOOK_SIGNATURE','Webhook signature could not be verified.');
 const event=req.body||{};if(event.event!=='charge.success')return res.status(200).json({received:true,ignored:true});
 const reference=String(event.data?.reference||'');if([true,'true'].includes(event.data?.metadata?.wallet_deposit)){log('error','wallet_payment_received_while_disabled',{requestId:req.id,action:'refund this payment in Paystack',reference});return res.status(200).json({received:true,ignored:true});}
 try{const activated=await verifyPaystackAndActivate(reference,null);return res.status(200).json({received:true,activated:true,reference:activated.reference});}
 catch(err){log('error','paystack_webhook_activation_failed',{requestId:req.id,error:err});return safe(res,err.status||502,err.code||'WEBHOOK_ACTIVATION_FAILED',err.message||'Webhook processing failed.');}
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
 const entries=Array.isArray(payload.entry)?payload.entry:[];
 let messageEvents=0,statusEvents=0;
 for(const entry of entries){
  const changes=Array.isArray(entry?.changes)?entry.changes:[];
  for(const change of changes){
   if(change?.field!=='messages')continue;
   const value=change?.value||{};
   messageEvents+=Array.isArray(value.messages)?value.messages.length:0;
   statusEvents+=Array.isArray(value.statuses)?value.statuses.length:0;
  }
 }
 // Acknowledge promptly to Meta. This initial endpoint verifies and receives
 // events; it does not yet save message content to the WSM Pro inbox/database.
 return res.status(200).json({received:true,entries:entries.length,messageEvents,statusEvents});
});

// The platform has ONE WhatsApp number. Until each workspace can connect its own, sending is off unless it is
// switched on AND the workspace is named in WSM_WHATSAPP_WORKSPACE_IDS (workspaces run by the number's owner).
function whatsappSendingOn(){return on('WSM_WHATSAPP_SENDING_ENABLED')&&idList('WSM_WHATSAPP_WORKSPACE_IDS').size>0&&Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_PHONE_NUMBER_ID);}
async function requireWhatsappWorkspace(req,res,next){
 if(!whatsappSendingOn())return safe(res,503,'WHATSAPP_SENDING_DISABLED','Sending through the WhatsApp API is not available yet. You can still open a chat with a normal WhatsApp link.');
 const workspaceId=String(req.headers['x-workspace-id']||'');
 if(!idList('WSM_WHATSAPP_WORKSPACE_IDS').has(workspaceId))return safe(res,403,'WHATSAPP_NOT_CONNECTED','This workspace has not connected its own WhatsApp number.');
 const {data,error}=await req.db.from('workspace_members').select('role').eq('user_id',req.user.id).eq('workspace_id',workspaceId).maybeSingle();
 if(error||!data)return safe(res,403,'WORKSPACE_ACCESS_DENIED','You do not have access to the selected workspace.');
 if(!['owner','admin','manager','sales','support'].includes(data.role))return safe(res,403,'WHATSAPP_ROLE_REQUIRED','Your role cannot send WhatsApp messages.');
 req.activeWorkspaceId=workspaceId;next();
}
app.post('/api/integrations/whatsapp/send',auth,limits.whatsapp,requireWhatsappWorkspace,requirePlan(2),async(req,res)=>{
 const contactId=String(req.body?.contactId||'');const text=String(req.body?.text||'').trim();
 if(!/^[0-9a-f-]{36}$/i.test(contactId)||!text||text.length>1000)return safe(res,422,'INVALID_MESSAGE','Choose a saved contact and enter a message of 1–1000 characters.');
 const {data:contact,error}=await req.db.from('contacts').select('id,name,phone_e164,consent_status').eq('workspace_id',req.activeWorkspaceId).eq('id',contactId).maybeSingle();
 if(error||!contact)return safe(res,404,'CONTACT_NOT_FOUND','Contact not found or access denied.');
 if(contact.consent_status!=='opted_in')return safe(res,403,'CONSENT_REQUIRED','WhatsApp messages can only be sent from this screen to contacts marked opted_in. Confirm valid consent before updating that status.');
 const phone=String(contact.phone_e164||'').replace(/[^0-9]/g,'');if(phone.length<8||phone.length>15)return safe(res,422,'INVALID_PHONE','The contact needs a valid international phone number.');
 try{
  const version=process.env.WHATSAPP_GRAPH_VERSION||'v22.0';
  const result=await providerJson(`https://graph.facebook.com/${version}/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,{method:'POST',headers:{Authorization:`Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to:phone,type:'text',text:{preview_url:false,body:text}})});
  res.json({sent:true,contactName:contact.name,messageId:result.messages?.[0]?.id||null,status:'accepted_by_whatsapp_api',note:'API acceptance is not a guarantee of delivery. Respect WhatsApp policy, opt-in, templates and customer-service windows.'});
 }catch(err){log('error','whatsapp_send_failed',{requestId:req.id,error:err});safe(res,502,'WHATSAPP_SEND_FAILED','WhatsApp did not accept the message. Check token permissions, phone-number ID and messaging limits.');}
});
const WSM_AI_SYSTEM_PROMPT='You are the WSM PRO business assistant. Help with sales, customer service, marketing, education administration, business writing, planning and general questions. Be accurate, practical and clear. Do not invent facts, claim messages were sent, or claim payments occurred. Ask for missing information when necessary. Avoid unnecessary sensitive personal data.';
function llm7Endpoint(){
 const raw=(process.env.LLM7_BASE_URL||'https://api.llm7.io/v1').trim();
 let url;try{url=new URL(raw)}catch{throw Object.assign(new Error('LLM7_BASE_URL is not a valid URL.'),{provider:'llm7',code:'INVALID_ENDPOINT'});}
 if(url.protocol!=='https:'||url.username||url.password)throw Object.assign(new Error('LLM7 endpoint must be a valid HTTPS URL without embedded credentials.'),{provider:'llm7',code:'INVALID_ENDPOINT'});
 return `${url.origin}${url.pathname.replace(/\/$/,'')}/chat/completions`;
}
async function requestOpenAICompatible({provider,key,baseUrl,model,prompt,context,allowNoKey=false}){
 if(!allowNoKey&&!key?.trim())throw Object.assign(new Error(`${provider} is not configured.`),{provider,code:'NOT_CONFIGURED'});
 if(!model?.trim())throw Object.assign(new Error(`${provider} model is not configured.`),{provider,code:'MODEL_NOT_CONFIGURED'});
 const headers={'Content-Type':'application/json'};
 if(key?.trim())headers.Authorization=`Bearer ${key.trim()}`;
 const response=await fetch(baseUrl,{method:'POST',signal:AbortSignal.timeout(45000),headers,body:JSON.stringify({model,messages:[{role:'system',content:WSM_AI_SYSTEM_PROMPT},{role:'user',content:`Task:\n${prompt}\n\nOptional context:\n${context}`}],max_tokens:1200})});
 const body=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error(body?.error?.message||body?.message||`${provider} request failed (${response.status}).`),{provider,status:response.status,code:body?.error?.code});
 const text=String(body?.choices?.[0]?.message?.content||'').trim();
 if(!text)throw Object.assign(new Error(`${provider} returned an empty response.`),{provider,code:'EMPTY'});
 return {text,model:body.model||model,provider};
}
async function requestLLM7(prompt,context){
 const endpoint=llm7Endpoint();
 return requestOpenAICompatible({provider:'llm7',key:process.env.LLM7_API_KEY,baseUrl:endpoint,model:process.env.LLM7_MODEL||'gemini-3-flash',prompt,context,allowNoKey:String(process.env.LLM7_ALLOW_UNAUTHENTICATED??'true').toLowerCase()==='true'});
}
async function requestDeepSeek(prompt,context){
 return requestOpenAICompatible({provider:'deepseek',key:process.env.DEEPSEEK_API_KEY,baseUrl:'https://api.deepseek.com/chat/completions',model:process.env.DEEPSEEK_MODEL||'deepseek-flash',prompt,context});
}
const AI_PROVIDERS={llm7:requestLLM7,deepseek:requestDeepSeek};
const AI_KEY_NAMES={llm7:'LLM7_API_KEY',deepseek:'DEEPSEEK_API_KEY'};
function configuredAIProviders(){
 const llm7Enabled=String(process.env.LLM7_ENABLED??'true').toLowerCase()!=='false';
 const llm7EndpointValid=(()=>{try{return new URL(process.env.LLM7_BASE_URL||'https://api.llm7.io/v1').protocol==='https:'}catch{return false}})();
 return {llm7:llm7Enabled&&llm7EndpointValid&&Boolean((process.env.LLM7_MODEL||'gemini-3-flash').trim()),deepseek:Boolean(process.env.DEEPSEEK_API_KEY?.trim())};
}
function aiProviderOrder(){
 const requested=String(process.env.AI_PROVIDER_ORDER||'llm7,deepseek').split(',').map(x=>x.trim().toLowerCase()).filter(x=>Object.hasOwn(AI_PROVIDERS,x));
 const primary=String(process.env.AI_PRIMARY_PROVIDER||'llm7').trim().toLowerCase();
 return [...new Set([...(Object.hasOwn(AI_PROVIDERS,primary)?[primary]:[]),...requested,'llm7','deepseek'])];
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
app.post('/api/integrations/ai/draft',auth,limits.ai,async(req,res)=>{
 const prompt=String(req.body?.prompt||'').trim();const context=String(req.body?.context||'').trim();
 if(prompt.length<5||prompt.length>3000||context.length>3000)return safe(res,422,'INVALID_AI_INPUT','Enter a task of 5–3000 characters. Optional context must be 3000 characters or less.');
 try{const result=await generateWithGateway(prompt,context);res.json({draft:result.text,model:result.model,provider:result.provider,note:'Review AI output before use. Do not submit confidential or sensitive data unless authorised.'});}
 catch(err){log('error','ai_draft_failed',{requestId:req.id,code:err?.code,providers:(err?.failures||[]).map(f=>`${f.provider}:${f.category}`).join(',')});return safe(res,503,'AI_UNAVAILABLE','AI drafting is not available right now. Please try again shortly.');}
});
// Workspace collaboration endpoints. Every request is authenticated and checked against the selected workspace.
app.use('/api/team',auth,async(req,res,next)=>{
 const workspaceId=String(req.headers['x-workspace-id']||'');
 if(!workspaceId)return safe(res,400,'WORKSPACE_REQUIRED','Choose a workspace before using team collaboration.');
 const {data,error}=await req.db.from('workspace_members').select('workspace_id,role').eq('user_id',req.user.id).eq('workspace_id',workspaceId).maybeSingle();
 if(error||!data)return safe(res,403,'WORKSPACE_ACCESS_DENIED','You do not have access to this workspace.');
 req.activeWorkspaceId=workspaceId;req.workspaceRole=String(data.role||'').toLowerCase();next();
});
const teamKinds=new Set(['task_comment','announcement','mention','customer_note','internal_message','file_link','calendar_event','team_channel','channel_message','activity_note']);
const teamCanManage=role=>['owner','admin','administrator'].includes(role);
app.get('/api/team/members',async(req,res)=>{
 const {data,error}=await req.db.from('workspace_members').select('user_id,role,created_at').eq('workspace_id',req.activeWorkspaceId).order('created_at',{ascending:true});
 if(error)return safe(res,400,'TEAM_MEMBERS_LOOKUP_FAILED','Could not load workspace members.');
 res.json({data:data||[]});
});
app.get('/api/team/collaboration',async(req,res)=>{
 const kind=String(req.query.kind||'').trim();let q=req.db.from('wsm_team_collaboration').select('*').eq('workspace_id',req.activeWorkspaceId).order('created_at',{ascending:false}).limit(250);
 if(kind){if(!teamKinds.has(kind))return safe(res,422,'INVALID_TEAM_ITEM_TYPE','Choose a supported collaboration item.');q=q.eq('kind',kind);}
 const {data,error}=await q;if(error)return safe(res,503,'TEAM_COLLABORATION_NOT_READY','Apply the Team Collaboration database migration before using these tools.');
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
 if(error)return safe(res,503,'TEAM_COLLABORATION_SAVE_FAILED','Could not save this collaboration item. Confirm the collaboration migration is installed.');
 res.status(201).json({data});
});
app.delete('/api/team/collaboration/:id',async(req,res)=>{
 const {data,error}=await req.db.from('wsm_team_collaboration').delete().eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).eq('created_by',req.user.id).select('id').maybeSingle();
 if(error)return safe(res,400,'TEAM_ITEM_DELETE_FAILED','Could not remove this item.');if(!data)return safe(res,404,'TEAM_ITEM_NOT_FOUND','Item not found or you do not have permission to remove it.');res.json({ok:true});
});
app.patch('/api/team/tasks/:id/assignment',async(req,res)=>{
 const assignedTo=req.body?.assigned_to||null;
 if(assignedTo){const {data:member,error:memberError}=await req.db.from('workspace_members').select('user_id').eq('workspace_id',req.activeWorkspaceId).eq('user_id',assignedTo).maybeSingle();if(memberError||!member)return safe(res,422,'ASSIGNEE_NOT_IN_WORKSPACE','Choose a member of this workspace.');}
 const {data,error}=await req.db.from('tasks').update({assigned_to:assignedTo,updated_at:new Date().toISOString()}).eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('*').maybeSingle();
 if(error)return safe(res,400,'TASK_ASSIGNMENT_FAILED','Could not assign this task. Apply the collaboration migration and retry.');if(!data)return safe(res,404,'TASK_NOT_FOUND','Task not found in this workspace.');res.json({data});
});
app.get('/api/data/:table',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const limit=Math.min(Math.max(Number(req.query.limit||100),1),500);let q=req.db.from(t).select('*').eq('workspace_id',req.activeWorkspaceId).order('created_at',{ascending:false}).limit(limit);
 const search=String(req.query.search||'').trim().replace(/[%_,]/g,'').slice(0,100);
 if(search){const col=t==='tasks'?'title':t==='opportunities'?'title':'name';q=q.ilike(col,`%${search}%`);}
 const {data,error}=await q;if(error)return safe(res,400,'QUERY_FAILED','Could not load records. Check schema and membership.');
 res.json({data:data||[]});
});
app.post('/api/data/:table',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const parsed=schemas[t].safeParse(req.body);if(!parsed.success)return res.status(422).json({error:{code:'VALIDATION_FAILED',message:'Review the submitted fields.',fields:parsed.error.flatten()}});
 let plan={tier:4},planUnknown=false;if(!WSM_TEST_MODE)try{plan=await activePlanFor(req.user.id);}catch(err){planUnknown=true;plan={tier:0};log('error','plan_lookup_failed',{requestId:req.id,error:err.reason||err});}
 // If the plan is unreadable, work continues inside the Free allowance and nobody is told to pay.
 const tierName=['free','basic','growth','business','enterprise'][plan.tier]||'free';const cap=WSM_TEST_MODE?null:recordLimits[tierName]?.[t];
 if(Number.isFinite(cap)){const {count,error:countError}=await req.db.from(t).select('id',{count:'exact',head:true}).eq('workspace_id',req.activeWorkspaceId);if(countError)return safe(res,503,'USAGE_LIMIT_CHECK_FAILED','Could not verify your plan usage. Please retry.');if(Number(count||0)>=cap&&planUnknown)return safe(res,503,'PLAN_STATUS_UNAVAILABLE','We could not check your plan just now, so this record was not saved. Please try again shortly.');if(Number(count||0)>=cap)return res.status(402).json({error:{code:'PLAN_RECORD_LIMIT_REACHED',message:`Your ${tierName.toUpperCase()} plan allows ${cap.toLocaleString('en-NG')} ${t.replaceAll('_',' ')} records per workspace. Upgrade your plan to increase this limit.`,limit:cap,plan:tierName}});}
 const {data,error}=await req.db.from(t).insert({...parsed.data,workspace_id:req.activeWorkspaceId}).select('*').single();
 if(error)return safe(res,400,'CREATE_FAILED','Could not save record. Confirm schema, membership and RLS.');
 res.status(201).json({data});
});
app.patch('/api/data/:table/:id',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const parsed=schemas[t].partial().safeParse(req.body);if(!parsed.success)return res.status(422).json({error:{code:'VALIDATION_FAILED',message:'Review the submitted fields.'}});
 // Change only the fields that were sent. Validation defaults must never overwrite saved values.
 const changes=Object.fromEntries(Object.entries(parsed.data).filter(([k])=>Object.hasOwn(req.body||{},k)));
 if(!Object.keys(changes).length)return safe(res,400,'EMPTY_UPDATE','Provide a field to update.');
 const {data,error}=await req.db.from(t).update({...changes,updated_at:new Date().toISOString()}).eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('*').maybeSingle();
 if(error)return safe(res,400,'UPDATE_FAILED','Could not update record.');
 if(!data)return safe(res,404,'NOT_FOUND','Record not found or permission denied.');
 res.json({data});
});
app.delete('/api/data/:table/:id',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const {data,error}=await req.db.from(t).delete().eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('id').maybeSingle();
 if(error)return safe(res,400,'DELETE_FAILED','Could not delete record.');
 if(!data)return safe(res,404,'NOT_FOUND','Record not found or permission denied.');
 res.json({ok:true});
});
app.use('/api',(_req,res)=>safe(res,404,'API_ROUTE_NOT_FOUND','API route does not exist.'));
// Server code and project files are never public, even if one is copied into /public by mistake.
app.use((req,res,next)=>/^\/(server|billing-pricing)\.js$|^\/(lib|tests|dev|supabase|database|docs|node_modules)(\/|$)|(^|\/)\.(?!well-known\/)|\.(sql|md|env|log|sh|map|dump)$|^\/package(-lock)?\.json$/i.test(decodeURIComponentSafe(req.path))?res.status(404).type('text/plain').send('Not found'):next());
app.use(express.static(path.join(root,'public'),{dotfiles:'ignore'}));
// Pages use the app shell. A missing file is a real 404.
app.get('*',(req,res)=>path.extname(req.path)?res.status(404).type('text/plain').send('Not found'):res.sendFile(path.join(root,'public','index.html')));
app.use((err,req,res,_next)=>{if(res.headersSent)return;if(err?.type==='entity.parse.failed')return safe(res,400,'INVALID_JSON','The request could not be read.');if(err?.type==='entity.too.large')return safe(res,413,'REQUEST_TOO_LARGE','That is too much data for one request.');log('error','unhandled_error',{requestId:req.id,error:err});safe(res,500,'INTERNAL_ERROR','Something went wrong. Try again.');});
app.listen(PORT,()=>log('info','started',{port:PORT}));
