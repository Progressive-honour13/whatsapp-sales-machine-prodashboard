import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const app=express(), root=path.dirname(fileURLToPath(import.meta.url));
const PORT=Number(process.env.PORT||3000);
app.disable('x-powered-by');
app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],scriptSrc:["'self'","https://esm.sh"],styleSrc:["'self'","'unsafe-inline'"],imgSrc:["'self'","data:","https:"],connectSrc:["'self'","https://*.supabase.co","https://esm.sh"],fontSrc:["'self'","https:","data:"],objectSrc:["'none'"],frameAncestors:["'none'"]}}}));
app.use(express.json({limit:'200kb',verify:(req,_res,buf)=>{req.rawBody=Buffer.from(buf);}}));
// Authenticated API responses must never be served from a browser or shared cache.
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store, no-cache, must-revalidate, private');res.set('Pragma','no-cache');res.set('Expires','0');next();});
const configured=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_ANON_KEY);
const billingAdminConfigured=Boolean(process.env.SUPABASE_URL&&process.env.SUPABASE_SERVICE_ROLE_KEY);
const adminDb=billingAdminConfigured?createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}):null;
const safe=(res,status,code,message)=>res.status(status).json({error:{code,message}});
const schemas={
 contacts:z.object({name:z.string().trim().min(1).max(160),phone_e164:z.string().max(30).optional().nullable(),email:z.string().email().optional().or(z.literal('')).nullable(),contact_type:z.string().max(80).default('individual'),organisation:z.string().max(180).optional().nullable(),department:z.string().max(120).optional().nullable(),source:z.string().max(100).optional().nullable(),stage:z.string().max(80).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),currency:z.string().length(3).default('NGN'),consent_status:z.enum(['unknown','opted_in','opted_out','not_required']).default('unknown'),consent_source:z.string().max(200).optional().nullable(),notes:z.string().max(5000).optional().nullable()}),
 tasks:z.object({title:z.string().trim().min(1).max(220),details:z.string().max(5000).optional().nullable(),category:z.string().max(80).default('sales'),priority:z.enum(['low','medium','high','urgent']).default('medium'),status:z.enum(['open','in_progress','done','cancelled']).default('open'),due_at:z.string().datetime({offset:true}).optional().nullable(),contact_id:z.string().uuid().optional().nullable()}),
 products:z.object({name:z.string().trim().min(1).max(220),category:z.string().max(100).optional().nullable(),sku:z.string().max(100).optional().nullable(),description:z.string().max(5000).optional().nullable(),price:z.coerce.number().min(0).default(0),currency:z.string().length(3).default('NGN'),checkout_url:z.string().url().max(2000).optional().or(z.literal('')).nullable(),status:z.enum(['active','draft','archived']).default('active')}),
 message_templates:z.object({name:z.string().trim().min(1).max(180),category:z.string().max(100).optional().nullable(),language:z.string().max(20).default('en'),body:z.string().trim().min(1).max(10000),approval_status:z.enum(['draft','submitted','approved','rejected']).default('draft')}),
 opportunities:z.object({title:z.string().trim().min(1).max(220),contact_id:z.string().uuid().optional().nullable(),product_id:z.string().uuid().optional().nullable(),stage:z.enum(['new_lead','interested','qualified','proposal','follow_up','won','lost']).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),probability:z.coerce.number().int().min(0).max(100).default(10),expected_close_date:z.string().date().optional().nullable(),source:z.string().max(100).optional().nullable(),notes:z.string().max(5000).optional().nullable()})
};
const tables=new Set(Object.keys(schemas));
app.get('/api/health',(_req,res)=>res.json({ok:true,name:'WhatsApp Sales Machine Pro',version:'0.9.18',backend:configured?'supabase-configured':'supabase-needs-configuration'}));
app.get('/api/config-status',(_req,res)=>res.json({
 supabaseConfigured:configured,
 paystackConfigured:Boolean(process.env.PAYSTACK_SECRET_KEY&&billingAdminConfigured),
 paystackWebhookConfigured:Boolean(process.env.PAYSTACK_SECRET_KEY),
 billingAdminConfigured,
 whatsappConfigured:Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_PHONE_NUMBER_ID),
 whatsappWebhookConfigured:Boolean(process.env.WHATSAPP_VERIFY_TOKEN&&process.env.META_APP_SECRET),
 aiConfigured:Object.values(configuredAIProviders()).some(Boolean),
 aiProviders:configuredAIProviders(),
 aiPrimary:process.env.AI_PRIMARY_PROVIDER||'openrouter',
 elevenLabsConfigured:Boolean(process.env.ELEVENLABS_API_KEY),
 tinyFishConfigured:Boolean(process.env.TINYFISH_API_KEY?.trim()),
 note:'Configuration presence only; Paystack checkout additionally requires the billing migration and server-only service-role key.'
}));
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
  if(process.env.NODE_ENV!=='production')console.error('Auth validation failed:',err?.message||err);
  return safe(res,503,'AUTH_SERVICE_UNAVAILABLE','Could not verify your sign-in right now. Please retry shortly.');
 }

}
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
 workspace_monthly:{amount:250000,currency:'NGN',kind:'workspace',label:'Unlimited additional workspaces - monthly',period:'one month'},
 workspace_annual:{amount:2500000,currency:'NGN',kind:'workspace',label:'Unlimited additional workspaces - annual',period:'one year'}
};
const planTierFromCode=code=>{const product=billingProducts[String(code||'')];return product?.kind==='core'?Number(product.tier||1):0;};
async function activePlanFor(userId){
 if(!adminDb)return {tier:0,planCode:null,status:'free'};
 const {data,error}=await adminDb.from('wsm_billing_subscriptions').select('plan_code,status,expires_at').eq('user_id',userId).maybeSingle();
 if(error||!data||data.status!=='active'||(data.expires_at&&new Date(data.expires_at).getTime()<=Date.now()))return {tier:0,planCode:null,status:'free'};
 return {tier:planTierFromCode(data.plan_code),planCode:data.plan_code,status:'active',expiresAt:data.expires_at||null};
}
const requirePlan=tier=>async(req,res,next)=>{
 try{const plan=await activePlanFor(req.user.id);if(plan.tier<tier)return safe(res,403,'PLAN_UPGRADE_REQUIRED',`This feature requires ${['Free','Basic','Growth','Business','Enterprise'][tier]} PRO or higher. Choose a plan and complete Paystack payment to unlock it.`);req.activePlan=plan;return next();}
 catch{return safe(res,503,'PLAN_STATUS_UNAVAILABLE','Could not verify your subscription. Please retry or open Plans & Upgrade.');}
};
const recordLimits={
 free:{contacts:100,tasks:100,products:25,message_templates:20,opportunities:25},
 basic:{contacts:1000,tasks:1000,products:100,message_templates:100,opportunities:250},
 growth:{contacts:5000,tasks:5000,products:500,message_templates:500,opportunities:1500},
 business:{contacts:25000,tasks:25000,products:2500,message_templates:2500,opportunities:10000},
 enterprise:{contacts:100000,tasks:100000,products:10000,message_templates:10000,opportunities:50000}
};

const tinyFishHeaders=()=>({'X-API-Key':process.env.TINYFISH_API_KEY,'Accept':'application/json'});
app.get('/api/integrations/tinyfish/status',auth,(_req,res)=>res.json({
 configured:Boolean(process.env.TINYFISH_API_KEY),
 searchFreeDailyLimit:12000,
 fetchFreeDailyLimit:1000,
 note:'TinyFish free request allowances are subject to TinyFish account terms and may change.'
}));
app.post('/api/integrations/tinyfish/search',auth,requirePlan(3),async(req,res)=>{
 if(!process.env.TINYFISH_API_KEY)return safe(res,503,'TINYFISH_NOT_CONFIGURED','Add TINYFISH_API_KEY to the backend environment in Render.');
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
app.post('/api/integrations/tinyfish/fetch',auth,requirePlan(3),async(req,res)=>{
 if(!process.env.TINYFISH_API_KEY)return safe(res,503,'TINYFISH_NOT_CONFIGURED','Add TINYFISH_API_KEY to the backend environment in Render.');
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
app.post('/api/workspaces',auth,async(req,res)=>{
 const name=String(req.body?.name||'').trim();
 const business_type=String(req.body?.business_type||'general');
 const currency=String(req.body?.currency||'NGN').toUpperCase();
 if(name.length<2||name.length>100)return safe(res,422,'INVALID_WORKSPACE_NAME','Enter a workspace name between 2 and 100 characters.');
 if(!['general','retail','services','education','freelance'].includes(business_type))return safe(res,422,'INVALID_BUSINESS_TYPE','Choose a valid business type.');
 if(!['NGN','USD','GBP','EUR','CAD','AUD'].includes(currency))return safe(res,422,'INVALID_CURRENCY','Choose a supported workspace currency.');
 try{
  const {data,error}=await req.db.rpc('create_workspace_for_current_user',{workspace_name:name,workspace_business_type:business_type,workspace_currency:currency});
  if(error){if(process.env.NODE_ENV!=='production')console.error('Workspace creation RPC failed:',error.message);if(String(error.message||'').includes('FREE_WORKSPACE_LIMIT'))return safe(res,402,'FREE_WORKSPACE_LIMIT','Your two free owned workspaces are in use. Purchase the additional-workspace plan to create more.');return safe(res,400,'WORKSPACE_CREATE_FAILED','Could not create the workspace. Confirm the workspace migration and membership permissions, then retry.');}
  const workspaceId=typeof data==='string'?data:data?.workspace_id||data?.id;
  if(!workspaceId)return safe(res,500,'WORKSPACE_CREATE_UNCONFIRMED','The server could not confirm workspace creation. Refresh before trying again.');
  return res.status(201).json({workspace_id:workspaceId,name,business_type,currency});
 }catch(err){if(process.env.NODE_ENV!=='production')console.error('Workspace creation failed:',err?.message||err);return safe(res,500,'WORKSPACE_CREATE_FAILED','Workspace creation failed. Please retry.');}
});
// Workspace invitations: short-lived one-time/multi-use invite codes, stored hashed.
app.post('/api/workspaces/invitations',auth,async(req,res)=>{
 if(!adminDb)return safe(res,503,'ADMIN_DATABASE_REQUIRED','Workspace invitations are not configured.');
 const workspaceId=String(req.body?.workspace_id||'');
 const {data:membership,error:memberError}=await req.db.from('workspace_members').select('role').eq('workspace_id',workspaceId).eq('user_id',req.user.id).maybeSingle();
 if(memberError||!membership||!['owner','admin'].includes(String(membership.role||'').toLowerCase()))return safe(res,403,'INVITE_NOT_ALLOWED','Only a workspace owner or admin can create invitations.');
 const role=String(req.body?.role||'sales').toLowerCase();
 if(!['admin','manager','sales','support','finance','educator','department_head','auditor','data_protection','member'].includes(role))return safe(res,422,'INVALID_INVITE_ROLE','Choose a supported team role.');
 const code=crypto.randomBytes(18).toString('hex');const tokenHash=crypto.createHash('sha256').update(code).digest('hex');
 const {data,error}=await adminDb.from('wsm_workspace_invites').insert({workspace_id:workspaceId,invited_by:req.user.id,token_hash:tokenHash,role,expires_at:new Date(Date.now()+7*86400000).toISOString(),max_uses:1,uses:0}).select('id,expires_at').single();
 if(error){if(process.env.NODE_ENV!=='production')console.error('Workspace invitation insert failed:',{code:error.code,message:error.message,details:error.details,hint:error.hint});const missingTable=error.code==='42P01'||error.code==='PGRST205'||/wsm_workspace_invites.*(not exist|schema cache)|relation .*wsm_workspace_invites/i.test(String(error.message||''));if(missingTable)return safe(res,503,'INVITE_MIGRATION_REQUIRED','Workspace invitations are not installed in this Supabase database. Apply supabase/migrations/20261102_workspace_invitations_repair.sql in the Supabase SQL Editor, then restart the Render service.');return safe(res,503,'INVITE_CREATE_FAILED',`Invitation could not be saved (${error.code||'DATABASE_ERROR'}). Check that the workspace exists and that the Render service role key is current.`);}
 res.status(201).json({invite_code:code,expires_at:data.expires_at,workspace_id:workspaceId,role});
});
app.post('/api/workspaces/join',auth,async(req,res)=>{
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
 const tx=result.data||{}, meta=tx.metadata||{}, product=billingProducts[String(meta.product_code||'')];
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
 if(error){console.error('Paystack entitlement RPC failed:',{code:error.code||null,message:error.message||'unknown',details:error.details||null,hint:error.hint||null,reference});throw Object.assign(new Error('Paystack confirmed this payment, but WSM Pro could not activate access yet. Your payment has not been requested again. Retry verification or contact support with the transaction reference.'),{status:503,code:'ENTITLEMENT_ACTIVATION_FAILED'});}
 return {verified:true,activated:true,reference,productCode:meta.product_code,productName:product.label,amount:tx.amount,currency:tx.currency,paidAt:tx.paid_at||null,activation:data};
}
app.get('/api/billing/status',auth,async(req,res)=>{
 if(!adminDb)return safe(res,503,'BILLING_ADMIN_NOT_CONFIGURED','Billing status requires SUPABASE_SERVICE_ROLE_KEY on the server.');
 try{
  const [{data:core,error:coreError},{data:addon,error:addonError},{data:payments,error:paymentsError}]=await Promise.all([
   adminDb.from('wsm_billing_subscriptions').select('plan_code,status,started_at,expires_at,last_payment_reference,amount_kobo,currency').eq('user_id',req.user.id).maybeSingle(),
   adminDb.from('workspace_entitlements').select('plan_code,status,expires_at').eq('user_id',req.user.id).maybeSingle(),
   adminDb.from('wsm_payment_transactions').select('reference,product_code,amount_kobo,currency,paid_at,payment_status').eq('user_id',req.user.id).order('created_at',{ascending:false}).limit(10)
  ]);
  if(coreError||addonError||paymentsError)return safe(res,503,'BILLING_SCHEMA_NOT_READY','Apply the WSM Pro Paystack billing migration in Supabase first.');
  const now=Date.now();
  const coreActive=Boolean(core&&core.status==='active'&&(!core.expires_at||new Date(core.expires_at).getTime()>now));
  const addonActive=Boolean(addon&&addon.status==='active'&&(!addon.expires_at||new Date(addon.expires_at).getTime()>now));
  const activeCore=coreActive?{...core,status:'active'}:core?{...core,status:'expired'}:null;const tier=coreActive?planTierFromCode(core.plan_code):0;res.json({core:activeCore,tier,planName:['Free','Basic','Growth','Business','Enterprise'][tier],workspaceAddon:addonActive?{...addon,status:'active'}:addon?{...addon,status:'expired'}:null,workspaceLimit:2,additionalWorkspacesEnabled:addonActive,payments:payments||[],features:{aiDraft:tier>=2,whatsappSend:tier>=2,tinyFishSearch:tier>=3,tinyFishFetch:tier>=3,elevenLabs:tier>=3,advancedInsights:tier>=3}});
 }catch(err){if(process.env.NODE_ENV!=='production')console.error('Billing status failed:',err.message);return safe(res,503,'BILLING_STATUS_FAILED','Could not load billing status.');}
});
app.post('/api/billing/initialize',auth,async(req,res)=>{
 if(!billingReady())return safe(res,503,'BILLING_NOT_CONFIGURED','Add PAYSTACK_SECRET_KEY and SUPABASE_SERVICE_ROLE_KEY to Render Environment before checkout.');
 const productCode=String(req.body?.product_code||''), selected=billingProducts[productCode];
 if(!selected)return safe(res,422,'INVALID_BILLING_PRODUCT','Choose a valid WSM Pro plan or workspace add-on.');
 const email=String(req.user.email||'').trim();if(!email)return safe(res,400,'EMAIL_REQUIRED','Your account needs an email address before checkout.');
 const origin=appOrigin();if(!origin||(!/^https:\/\//i.test(origin)&&process.env.NODE_ENV==='production'))return safe(res,503,'APP_ORIGIN_REQUIRED','Set APP_ORIGIN to the public HTTPS URL of WSM Pro in Render.');
 try{
  const result=await providerJson('https://api.paystack.co/transaction/initialize',{method:'POST',headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({email,amount:selected.amount,currency:selected.currency,callback_url:`${origin}/?payment=complete`,metadata:{user_id:req.user.id,customer_email:email,product_code:productCode,product_name:selected.label,product:'WhatsApp Sales Machine Pro'}})});
  if(!result.data?.authorization_url||!result.data?.reference)return safe(res,502,'PAYSTACK_BAD_RESPONSE','Paystack did not return a valid checkout session.');
  res.json({authorizationUrl:result.data.authorization_url,reference:result.data.reference,productCode,productName:selected.label,amount:selected.amount,currency:selected.currency,renewal:'manual'});
 }catch(err){if(process.env.NODE_ENV!=='production')console.error('Paystack initialize failed:',err.message);return safe(res,502,'PAYSTACK_INITIALIZE_FAILED','Could not start Paystack checkout. Check the key mode and Paystack account.');}
});
app.post('/api/billing/verify',auth,async(req,res)=>{
 try{const result=await verifyPaystackAndActivate(String(req.body?.reference||''),req.user.id);return res.json(result);}
 catch(err){if(process.env.NODE_ENV!=='production')console.error('Paystack billing verification failed:',err.message);return safe(res,err.status||502,err.code||'PAYSTACK_VERIFY_FAILED',err.message||'Could not verify this transaction with Paystack.');}
});
app.post('/api/webhooks/paystack',async(req,res)=>{
 const signature=String(req.headers['x-paystack-signature']||'');
 if(!process.env.PAYSTACK_SECRET_KEY)return safe(res,503,'PAYSTACK_WEBHOOK_NOT_CONFIGURED','Configure PAYSTACK_SECRET_KEY on the server.');
 const crypto=await import('node:crypto');
 const expected=crypto.createHmac('sha512',process.env.PAYSTACK_SECRET_KEY).update(req.rawBody||Buffer.alloc(0)).digest('hex');
 const a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!crypto.timingSafeEqual(a,b))return safe(res,401,'INVALID_WEBHOOK_SIGNATURE','Webhook signature could not be verified.');
 const event=req.body||{};if(event.event!=='charge.success')return res.status(200).json({received:true,ignored:true});
 const reference=String(event.data?.reference||'');
 try{const activated=await verifyPaystackAndActivate(reference,null);return res.status(200).json({received:true,activated:true,reference:activated.reference});}
 catch(err){if(process.env.NODE_ENV!=='production')console.error('Paystack webhook activation failed:',err.message);return safe(res,err.status||502,err.code||'WEBHOOK_ACTIVATION_FAILED',err.message||'Webhook processing failed.');}
});
app.post('/api/integrations/whatsapp/send',auth,requirePlan(2),async(req,res)=>{
 if(!process.env.WHATSAPP_ACCESS_TOKEN||!process.env.WHATSAPP_PHONE_NUMBER_ID)return safe(res,503,'WHATSAPP_NOT_CONFIGURED','Add the WhatsApp access token and phone-number ID to Render first.');
 const contactId=String(req.body?.contactId||'');const text=String(req.body?.text||'').trim();
 if(!/^[0-9a-f-]{36}$/i.test(contactId)||!text||text.length>1000)return safe(res,422,'INVALID_MESSAGE','Choose a saved contact and enter a message of 1–1000 characters.');
 const {data:contact,error}=await req.db.from('contacts').select('id,name,phone_e164,consent_status').eq('id',contactId).maybeSingle();
 if(error||!contact)return safe(res,404,'CONTACT_NOT_FOUND','Contact not found or access denied.');
 if(contact.consent_status!=='opted_in')return safe(res,403,'CONSENT_REQUIRED','WhatsApp messages can only be sent from this screen to contacts marked opted_in. Confirm valid consent before updating that status.');
 const phone=String(contact.phone_e164||'').replace(/[^0-9]/g,'');if(phone.length<8||phone.length>15)return safe(res,422,'INVALID_PHONE','The contact needs a valid international phone number.');
 try{
  const version=process.env.WHATSAPP_GRAPH_VERSION||'v22.0';
  const result=await providerJson(`https://graph.facebook.com/${version}/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`,{method:'POST',headers:{Authorization:`Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({messaging_product:'whatsapp',recipient_type:'individual',to:phone,type:'text',text:{preview_url:false,body:text}})});
  res.json({sent:true,contactName:contact.name,messageId:result.messages?.[0]?.id||null,status:'accepted_by_whatsapp_api',note:'API acceptance is not a guarantee of delivery. Respect WhatsApp policy, opt-in, templates and customer-service windows.'});
 }catch(err){if(process.env.NODE_ENV!=='production')console.error('WhatsApp send failed:',err.message);safe(res,502,'WHATSAPP_SEND_FAILED','WhatsApp did not accept the message. Check token permissions, phone-number ID and messaging limits.');}
});
async function requestOpenRouter(prompt,context){
 const key=process.env.OPENROUTER_API_KEY;if(!key)throw Object.assign(new Error('OpenRouter is not configured.'),{provider:'openrouter',code:'NOT_CONFIGURED'});
 const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json','HTTP-Referer':process.env.APP_ORIGIN||'https://whatsapp-sales-machine-prodashboard.onrender.com','X-Title':'WhatsApp Sales Machine Pro'},body:JSON.stringify({model:process.env.OPENROUTER_MODEL||'openai/gpt-4o-mini',messages:[{role:'system',content:'You assist a business user with drafting and analysis. Be accurate, concise, do not invent facts, and do not claim messages were sent or payments occurred. Avoid sensitive personal data unless necessary.'},{role:'user',content:`Task:\n${prompt}\n\nOptional context:\n${context}`}],max_tokens:700})});
 const body=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(body?.error?.message||`OpenRouter request failed (${response.status}).`),{provider:'openrouter',status:response.status,code:body?.error?.code});
 const text=String(body?.choices?.[0]?.message?.content||'').trim();if(!text)throw Object.assign(new Error('OpenRouter returned an empty response.'),{provider:'openrouter',code:'EMPTY'});return {text,model:body.model||process.env.OPENROUTER_MODEL||'openai/gpt-4o-mini',provider:'openrouter'};
}
async function requestGemini(prompt,context){
 const key=process.env.GEMINI_API_KEY;if(!key)throw Object.assign(new Error('Gemini is not configured.'),{provider:'gemini',code:'NOT_CONFIGURED'});
 const model=process.env.GEMINI_MODEL||'gemini-2.5-flash';const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,{method:'POST',signal:AbortSignal.timeout(30000),headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:'You assist a business user with drafting and analysis. Be accurate, concise, do not invent facts, and do not claim messages were sent or payments occurred. Avoid sensitive personal data unless necessary.'}]},contents:[{parts:[{text:`Task:\n${prompt}\n\nOptional context:\n${context}`}]}],generationConfig:{maxOutputTokens:700}})});
 const body=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(body?.error?.message||`Gemini request failed (${response.status}).`),{provider:'gemini',status:response.status,code:body?.error?.status});
 const text=String(body?.candidates?.[0]?.content?.parts?.map(x=>x.text||'').join('\n')||'').trim();if(!text)throw Object.assign(new Error('Gemini returned an empty response.'),{provider:'gemini',code:'EMPTY'});return {text,model,provider:'gemini'};
}
async function requestOpenAI(prompt,context){
 const key=process.env.OPENAI_API_KEY;if(!key)throw Object.assign(new Error('OpenAI is not configured.'),{provider:'openai',code:'NOT_CONFIGURED'});
 const model=process.env.OPENAI_MODEL||'gpt-4.1-mini';const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,instructions:'You assist a business user with drafting and analysis. Be accurate, concise, do not invent facts or claim actions occurred.',input:`Task:\n${prompt}\n\nOptional context:\n${context}`,max_output_tokens:700})});
 const body=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(body?.error?.message||`OpenAI request failed (${response.status}).`),{provider:'openai',status:response.status});const text=String(body.output_text||body.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n')||'').trim();if(!text)throw Object.assign(new Error('OpenAI returned an empty response.'),{provider:'openai',code:'EMPTY'});return {text,model,provider:'openai'};
}
async function requestXAI(prompt,context){
 const key=process.env.XAI_API_KEY;if(!key)throw Object.assign(new Error('xAI is not configured.'),{provider:'xai',code:'NOT_CONFIGURED'});const model=process.env.XAI_MODEL||'grok-3-mini';
 const response=await fetch('https://api.x.ai/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:'You assist a business user with drafting and analysis. Be accurate, concise, do not invent facts or claim actions occurred.'},{role:'user',content:`Task:\n${prompt}\n\nOptional context:\n${context}`}],max_tokens:700})});const body=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(body?.error?.message||`xAI request failed (${response.status}).`),{provider:'xai',status:response.status});const text=String(body?.choices?.[0]?.message?.content||'').trim();if(!text)throw Object.assign(new Error('xAI returned an empty response.'),{provider:'xai',code:'EMPTY'});return {text,model:body.model||model,provider:'xai'};
}
async function requestMistral(prompt,context){
 const key=process.env.MISTRAL_API_KEY;if(!key)throw Object.assign(new Error('Mistral is not configured.'),{provider:'mistral',code:'NOT_CONFIGURED'});const model=process.env.MISTRAL_MODEL||'mistral-small-latest';
 const response=await fetch('https://api.mistral.ai/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:'You assist a business user with drafting and analysis. Be accurate, concise, do not invent facts or claim actions occurred.'},{role:'user',content:`Task:\n${prompt}\n\nOptional context:\n${context}`}],max_tokens:700})});const body=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(body?.message||body?.error?.message||`Mistral request failed (${response.status}).`),{provider:'mistral',status:response.status});const text=String(body?.choices?.[0]?.message?.content||'').trim();if(!text)throw Object.assign(new Error('Mistral returned an empty response.'),{provider:'mistral',code:'EMPTY'});return {text,model:body.model||model,provider:'mistral'};
}
async function requestGroq(prompt,context){
 const key=process.env.GROQ_API_KEY;if(!key)throw Object.assign(new Error('Groq is not configured.'),{provider:'groq',code:'NOT_CONFIGURED'});const model=process.env.GROQ_MODEL||'llama-3.3-70b-versatile';
 const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:'You assist a business user with drafting and analysis. Be accurate, concise, do not invent facts or claim actions occurred.'},{role:'user',content:`Task:\n${prompt}\n\nOptional context:\n${context}`}],max_tokens:700})});const body=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(body?.error?.message||`Groq request failed (${response.status}).`),{provider:'groq',status:response.status});const text=String(body?.choices?.[0]?.message?.content||'').trim();if(!text)throw Object.assign(new Error('Groq returned an empty response.'),{provider:'groq',code:'EMPTY'});return {text,model:body.model||model,provider:'groq'};
}
async function requestClaude(prompt,context){
 const key=process.env.ANTHROPIC_API_KEY;if(!key)throw Object.assign(new Error('Anthropic Claude is not configured.'),{provider:'claude',code:'NOT_CONFIGURED'});const model=process.env.ANTHROPIC_MODEL||'claude-sonnet-4-5';
 const response=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(30000),headers:{'x-api-key':key,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model,max_tokens:700,system:'You assist a business user with drafting and analysis. Be accurate, concise, do not invent facts or claim actions occurred.',messages:[{role:'user',content:`Task:\n${prompt}\n\nOptional context:\n${context}`}]})});const body=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(body?.error?.message||`Claude request failed (${response.status}).`),{provider:'claude',status:response.status});const text=String(body?.content?.filter(x=>x.type==='text').map(x=>x.text).join('\n')||'').trim();if(!text)throw Object.assign(new Error('Claude returned an empty response.'),{provider:'claude',code:'EMPTY'});return {text,model,provider:'claude'};
}
const AI_PROVIDERS={openrouter:requestOpenRouter,gemini:requestGemini,openai:requestOpenAI,xai:requestXAI,claude:requestClaude,mistral:requestMistral,groq:requestGroq};
const AI_KEY_NAMES={openrouter:'OPENROUTER_API_KEY',gemini:'GEMINI_API_KEY',openai:'OPENAI_API_KEY',xai:'XAI_API_KEY',claude:'ANTHROPIC_API_KEY',mistral:'MISTRAL_API_KEY',groq:'GROQ_API_KEY'};
function configuredAIProviders(){return Object.fromEntries(Object.entries(AI_KEY_NAMES).map(([name,key])=>[name,Boolean(process.env[key]?.trim())]));}
function aiProviderOrder(){
 const valid=Object.keys(AI_PROVIDERS);
 const preferred=String(process.env.AI_PRIMARY_PROVIDER||'openrouter').trim().toLowerCase();
 const requested=String(process.env.AI_PROVIDER_ORDER||'openrouter,gemini,openai,xai,claude,mistral,groq').split(',').map(x=>x.trim().toLowerCase()).filter(name=>valid.includes(name));
 const primary=valid.includes(preferred)?preferred:'openrouter';
 // The primary provider always goes first; the configured order controls fallback order.
 return [...new Set([primary,...requested,...valid])];
}
function providerErrorCategory(err){const status=Number(err?.status||0);if(err?.name==='TimeoutError'||err?.name==='AbortError')return 'timeout';if(status===401)return 'invalid_or_expired_api_key';if(status===403)return 'provider_permission_or_model_access';if(status===402)return 'billing_or_credit';if(status===404)return 'model_or_endpoint_not_found';if(status===429)return 'rate_limit_or_quota';if(status>=500)return 'provider_service_error';return err?.code||'request_failed';}
function providerNextStep(category){const steps={invalid_or_expired_api_key:'Check that this provider key is current, copied completely, and belongs to the correct provider account. Replace it in Render if necessary.',provider_permission_or_model_access:'Check account access, project permissions and whether this model is enabled for the API key.',billing_or_credit:'Check the provider account billing status, available credits and spending limits.',model_or_endpoint_not_found:'Check the configured model ID and API endpoint. Set the provider model environment variable to a model enabled for your account.',rate_limit_or_quota:'Check provider quota, rate limits and billing tier. Wait for the limit window to reset or use a provider with available quota.',provider_service_error:'The provider service returned an upstream error. Retry later and check its status page.',timeout:'The provider did not respond before the 30-second timeout. Retry or check provider availability and network access.',EMPTY:'The provider responded without usable text. Check model compatibility and response permissions.',request_failed:'Review the provider error details and server logs; no secret key is shown here.'};return steps[category]||steps.request_failed;}
function publicProviderError(err){const category=providerErrorCategory(err);const message=String(err?.message||'Provider request failed').replace(/(Bearer\s+)[A-Za-z0-9._-]+/gi,'$1[REDACTED]').replace(/(sk-[A-Za-z0-9_-]{8,})/g,'[REDACTED]').replace(/(key[=: ]+)[^ ,;]+/gi,'$1[REDACTED]').slice(0,240);return {category,httpStatus:Number(err?.status||0)||null,message,nextStep:providerNextStep(category)};}
async function generateWithGateway(prompt,context){
 const available=configuredAIProviders();const configured=aiProviderOrder().filter(name=>available[name]);if(!configured.length)throw Object.assign(new Error('No AI API keys are configured on the server.'),{code:'NO_PROVIDER_KEYS'});
 const failures=[];
 for(const name of configured){try{return await AI_PROVIDERS[name](prompt,context)}catch(err){failures.push({provider:name,...publicProviderError(err)});console.warn(`AI provider ${name} failed (${providerErrorCategory(err)}).`);}}
 const error=Object.assign(new Error('All configured AI providers failed their request.'),{code:'ALL_PROVIDERS_FAILED',failures});throw error;
}
async function testAIProviders(){
 const available=configuredAIProviders();const names=Object.keys(AI_PROVIDERS);const results={};
 await Promise.all(names.map(async name=>{if(!available[name]){results[name]={configured:false,ok:false,status:'not_configured'};return;}try{const r=await AI_PROVIDERS[name]('Reply with exactly: WSM Pro AI connection test successful.','');results[name]={configured:true,ok:true,status:'connected',model:r.model};}catch(err){results[name]={configured:true,ok:false,status:'failed',error:publicProviderError(err)};}}));
 const connected=Object.entries(results).filter(([,v])=>v.ok).map(([k])=>k);return {results,connected,configured:Object.keys(results).filter(k=>results[k].configured),operational:connected.length>0,primary:process.env.AI_PRIMARY_PROVIDER||'openrouter',providerOrder:aiProviderOrder()};
}
app.get('/api/integrations/ai/status',auth,(_req,res)=>{const providers=configuredAIProviders();res.json({primary:process.env.AI_PRIMARY_PROVIDER||'openrouter',providers,...Object.fromEntries(Object.entries(providers).map(([name,ok])=>[`${name}Configured`,ok])),keysConfigured:Object.values(providers).some(Boolean),operational:null,keysStoredOnServer:true,elevenLabsConfigured:Boolean(process.env.ELEVENLABS_API_KEY?.trim()),elevenLabsVoiceConfigured:Boolean(process.env.ELEVENLABS_VOICE_ID?.trim()),providerOrder:aiProviderOrder(),status:Object.values(providers).some(Boolean)?'keys_configured_test_required':'no_keys_configured'});});
app.post('/api/integrations/ai/test',auth,requirePlan(2),async(_req,res)=>{try{const report=await testAIProviders();if(!report.configured.length)return safe(res,503,'AI_KEYS_NOT_CONFIGURED','No AI API keys are configured on the server. Add at least one provider key in Render.');return res.json({...report,ok:report.operational,message:report.operational?`${report.connected.length} AI provider(s) connected successfully.`:'API keys are present, but none of the configured providers completed the test.'});}catch(err){console.error('AI provider diagnostics failed:',err?.message||err);return safe(res,500,'AI_DIAGNOSTICS_FAILED','Could not complete AI provider diagnostics. Check server logs.');}});
// ElevenLabs is a speech/audio provider, not a chat-completion provider.
// Keep it separate from the LLM fallback chain and keep its API key server-side.
function elevenLabsSafeError(status, body){
 const detail=String(body?.detail?.message||body?.detail||body?.message||'ElevenLabs request failed.').replace(/(xi-api-key|api[_ -]?key)[=: ]+[^ ,;]+/gi,'$1=[REDACTED]').slice(0,220);
 const category=status===401?'invalid_or_expired_api_key':status===403?'key_permission_or_account_access':status===429?'rate_limit_or_quota':status>=500?'provider_service_error':status===422?'invalid_voice_model_or_input':'request_failed';
 return {category,httpStatus:status||null,message:detail,nextStep:category==='invalid_or_expired_api_key'?'Create a new ElevenLabs API key, enable Text to Speech permission, and store it in Render as ELEVENLABS_API_KEY.':category==='key_permission_or_account_access'?'Edit the ElevenLabs key permissions and enable Text to Speech; check account/workspace access.':category==='rate_limit_or_quota'?'Check ElevenLabs credits, character quota and concurrency limits.':category==='invalid_voice_model_or_input'?'Check ELEVENLABS_VOICE_ID, model ID and input length.':'Check ElevenLabs service status and retry.'};
}
app.get('/api/integrations/elevenlabs/status',auth,(_req,res)=>res.json({provider:'elevenlabs',configured:Boolean(process.env.ELEVENLABS_API_KEY?.trim()),voiceConfigured:Boolean(process.env.ELEVENLABS_VOICE_ID?.trim()),model:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',keysStoredOnServer:true,note:'ElevenLabs provides speech/audio generation and is tested separately from chat AI providers.'}));
app.post('/api/integrations/elevenlabs/test',auth,requirePlan(3),async(_req,res)=>{
 const key=process.env.ELEVENLABS_API_KEY?.trim();if(!key)return safe(res,503,'ELEVENLABS_NOT_CONFIGURED','Add ELEVENLABS_API_KEY to Render environment variables.');
 const voice=process.env.ELEVENLABS_VOICE_ID?.trim();if(!voice)return safe(res,503,'ELEVENLABS_VOICE_NOT_CONFIGURED','Add ELEVENLABS_VOICE_ID to Render.');
 try{const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`,{method:'POST',signal:AbortSignal.timeout(45000),headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},body:JSON.stringify({text:'WSM Pro ElevenLabs connection test.',model_id:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',output_format:'mp3_44100_128'})});if(!response.ok){const body=await response.json().catch(()=>({}));return res.status(502).json({ok:false,provider:'elevenlabs',error:elevenLabsSafeError(response.status,body)});}const audio=Buffer.from(await response.arrayBuffer());return res.json({ok:true,provider:'elevenlabs',status:'connected',model:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',audioBytes:audio.length,note:'Test speech generated successfully. Audio was discarded after verification.'});}
 catch(err){const status=err?.name==='TimeoutError'?504:502;return res.status(status).json({ok:false,provider:'elevenlabs',error:{category:status===504?'timeout':'network_error',httpStatus:null,message:'Could not complete the ElevenLabs test request.',nextStep:'Check Render outbound connectivity and ElevenLabs availability, then retry.'}});}
});
app.post('/api/integrations/elevenlabs/speech',auth,requirePlan(3),async(req,res)=>{
 const key=process.env.ELEVENLABS_API_KEY?.trim();if(!key)return safe(res,503,'ELEVENLABS_NOT_CONFIGURED','Add ELEVENLABS_API_KEY to Render environment variables.');
 const voice=String(req.body?.voiceId||process.env.ELEVENLABS_VOICE_ID||'').trim();const text=String(req.body?.text||'').trim();
 if(!voice)return safe(res,422,'ELEVENLABS_VOICE_REQUIRED','Choose a valid ElevenLabs voice ID or configure ELEVENLABS_VOICE_ID in Render.');
 if(!text||text.length>10000)return safe(res,422,'INVALID_SPEECH_TEXT','Enter narration text of 1–10,000 characters.');
 try{const response=await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`,{method:'POST',signal:AbortSignal.timeout(60000),headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},body:JSON.stringify({text,model_id:process.env.ELEVENLABS_MODEL_ID||'eleven_multilingual_v2',output_format:'mp3_44100_128'})});if(!response.ok){const body=await response.json().catch(()=>({}));const error=elevenLabsSafeError(response.status,body);return res.status(502).json({error:{code:'ELEVENLABS_GENERATION_FAILED',...error}});}const audio=Buffer.from(await response.arrayBuffer());res.set('Content-Type','audio/mpeg');res.set('Content-Disposition','attachment; filename="wsm-pro-voiceover.mp3"');res.set('Content-Length',String(audio.length));return res.send(audio);}
 catch(err){return safe(res,err?.name==='TimeoutError'?504:502,'ELEVENLABS_NETWORK_ERROR','ElevenLabs could not complete the speech request. Check provider availability and retry.');}
});
app.post('/api/integrations/ai/draft',auth,requirePlan(2),async(req,res)=>{
 const prompt=String(req.body?.prompt||'').trim();const context=String(req.body?.context||'').trim();
 if(prompt.length<5||prompt.length>3000||context.length>3000)return safe(res,422,'INVALID_AI_INPUT','Enter a task of 5–3000 characters. Optional context must be 3000 characters or less.');
 try{const result=await generateWithGateway(prompt,context);res.json({draft:result.text,model:result.model,provider:result.provider,note:'Review AI output before use. Do not submit confidential or sensitive data unless authorised.'});}
 catch(err){if(process.env.NODE_ENV!=='production')console.error('Universal AI Gateway failed:',err?.provider||'',err?.status||err?.code||err?.message);res.status(503).json({error:{code:'AI_GATEWAY_UNAVAILABLE',message:err?.code==='NO_PROVIDER_KEYS'?'No AI API keys are configured on the server. Add at least one working provider key in Render.':'All configured AI providers failed this request. Check the provider diagnostics in AI Settings; WSM Pro tried each configured provider.',failures:err?.failures||[]}});}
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
 const plan=await activePlanFor(req.user.id);const tierName=['free','basic','growth','business','enterprise'][plan.tier]||'free';const cap=recordLimits[tierName]?.[t];
 if(Number.isFinite(cap)){const {count,error:countError}=await req.db.from(t).select('id',{count:'exact',head:true}).eq('workspace_id',req.activeWorkspaceId);if(countError)return safe(res,503,'USAGE_LIMIT_CHECK_FAILED','Could not verify your plan usage. Please retry.');if(Number(count||0)>=cap)return res.status(402).json({error:{code:'PLAN_RECORD_LIMIT_REACHED',message:`Your ${tierName.toUpperCase()} plan allows ${cap.toLocaleString('en-NG')} ${t.replaceAll('_',' ')} records per workspace. Upgrade your plan to increase this limit.`,limit:cap,plan:tierName}});}
 const {data,error}=await req.db.from(t).insert({...parsed.data,workspace_id:req.activeWorkspaceId}).select('*').single();
 if(error)return safe(res,400,'CREATE_FAILED','Could not save record. Confirm schema, membership and RLS.');
 res.status(201).json({data});
});
app.patch('/api/data/:table/:id',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const parsed=schemas[t].partial().safeParse(req.body);if(!parsed.success)return res.status(422).json({error:{code:'VALIDATION_FAILED',message:'Review the submitted fields.'}});
 if(!Object.keys(parsed.data).length)return safe(res,400,'EMPTY_UPDATE','Provide a field to update.');
 const {data,error}=await req.db.from(t).update({...parsed.data,updated_at:new Date().toISOString()}).eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('*').maybeSingle();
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
app.use(express.static(path.join(root,'public')));
app.get('*',(_req,res)=>res.sendFile(path.join(root,'public','index.html')));
app.use((err,_req,res,_next)=>{if(process.env.NODE_ENV!=='production')console.error(err);safe(res,500,'INTERNAL_ERROR','Something went wrong. Try again.');});
app.listen(PORT,()=>console.log(`WSM Pro running on port ${PORT}`));