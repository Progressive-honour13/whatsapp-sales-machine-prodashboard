import 'dotenv/config';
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
const safe=(res,status,code,message)=>res.status(status).json({error:{code,message}});
const schemas={
 contacts:z.object({name:z.string().trim().min(1).max(160),phone_e164:z.string().max(30).optional().nullable(),email:z.string().email().optional().or(z.literal('')).nullable(),contact_type:z.string().max(80).default('individual'),organisation:z.string().max(180).optional().nullable(),department:z.string().max(120).optional().nullable(),source:z.string().max(100).optional().nullable(),stage:z.string().max(80).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),currency:z.string().length(3).default('NGN'),consent_status:z.enum(['unknown','opted_in','opted_out','not_required']).default('unknown'),consent_source:z.string().max(200).optional().nullable(),notes:z.string().max(5000).optional().nullable()}),
 tasks:z.object({title:z.string().trim().min(1).max(220),details:z.string().max(5000).optional().nullable(),category:z.string().max(80).default('sales'),priority:z.enum(['low','medium','high','urgent']).default('medium'),status:z.enum(['open','in_progress','done','cancelled']).default('open'),due_at:z.string().datetime({offset:true}).optional().nullable(),contact_id:z.string().uuid().optional().nullable()}),
 products:z.object({name:z.string().trim().min(1).max(220),category:z.string().max(100).optional().nullable(),sku:z.string().max(100).optional().nullable(),description:z.string().max(5000).optional().nullable(),price:z.coerce.number().min(0).default(0),currency:z.string().length(3).default('NGN'),checkout_url:z.string().url().max(2000).optional().or(z.literal('')).nullable(),status:z.enum(['active','draft','archived']).default('active')}),
 message_templates:z.object({name:z.string().trim().min(1).max(180),category:z.string().max(100).optional().nullable(),language:z.string().max(20).default('en'),body:z.string().trim().min(1).max(10000),approval_status:z.enum(['draft','submitted','approved','rejected']).default('draft')}),
 opportunities:z.object({title:z.string().trim().min(1).max(220),contact_id:z.string().uuid().optional().nullable(),product_id:z.string().uuid().optional().nullable(),stage:z.enum(['new_lead','interested','qualified','proposal','follow_up','won','lost']).default('new_lead'),estimated_value:z.coerce.number().min(0).default(0),probability:z.coerce.number().int().min(0).max(100).default(10),expected_close_date:z.string().date().optional().nullable(),source:z.string().max(100).optional().nullable(),notes:z.string().max(5000).optional().nullable()})
};
const tables=new Set(Object.keys(schemas));
app.get('/api/health',(_req,res)=>res.json({ok:true,name:'WhatsApp Sales Machine Pro',version:'0.9.0',backend:configured?'supabase-configured':'supabase-needs-configuration'}));
app.get('/api/config-status',(_req,res)=>res.json({
 supabaseConfigured:configured,
 paystackConfigured:Boolean(process.env.PAYSTACK_PUBLIC_KEY&&process.env.PAYSTACK_SECRET_KEY),
 paystackWebhookConfigured:Boolean(process.env.PAYSTACK_WEBHOOK_SECRET),
 whatsappConfigured:Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_PHONE_NUMBER_ID),
 whatsappWebhookConfigured:Boolean(process.env.WHATSAPP_VERIFY_TOKEN&&process.env.META_APP_SECRET),
 aiConfigured:Boolean(process.env.OPENROUTER_API_KEY||process.env.GEMINI_API_KEY||process.env.OPENAI_API_KEY),
 aiProviders:{openrouter:Boolean(process.env.OPENROUTER_API_KEY),gemini:Boolean(process.env.GEMINI_API_KEY),openai:Boolean(process.env.OPENAI_API_KEY)},
 aiPrimary:process.env.AI_PRIMARY_PROVIDER||'openrouter',
 note:'Configuration presence only; each provider still needs live connection tests and production review.'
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
  if(error){if(process.env.NODE_ENV!=='production')console.error('Workspace creation RPC failed:',error.message);return safe(res,400,'WORKSPACE_CREATE_FAILED','Could not create the workspace. Confirm the manual workspace setup migration has been applied, then retry.');}
  const workspaceId=typeof data==='string'?data:data?.workspace_id||data?.id;
  if(!workspaceId)return safe(res,500,'WORKSPACE_CREATE_UNCONFIRMED','The server could not confirm workspace creation. Refresh before trying again.');
  return res.status(201).json({workspace_id:workspaceId,name,business_type,currency});
 }catch(err){if(process.env.NODE_ENV!=='production')console.error('Workspace creation failed:',err?.message||err);return safe(res,500,'WORKSPACE_CREATE_FAILED','Workspace creation failed. Please retry.');}
});
app.get('/api/me',auth,async(req,res)=>{
 const {data,error}=await req.db.from('workspace_members').select('workspace_id,role,workspaces(id,name,business_type,currency)').eq('user_id',req.user.id);
 if(error)return safe(res,400,'PROFILE_LOOKUP_FAILED','Could not load workspace membership.');
 res.json({user:{id:req.user.id,email:req.user.email,avatar_url:req.user.user_metadata?.avatar_url||null},memberships:data||[],workspace_limit:3});
});
const paidPlans={
 Admin:{amount:750000,currency:'NGN'}, Manager:{amount:500000,currency:'NGN'}, 'Department head':{amount:450000,currency:'NGN'}, Finance:{amount:400000,currency:'NGN'}, 'Data protection':{amount:350000,currency:'NGN'}, Educator:{amount:300000,currency:'NGN'}, Sales:{amount:250000,currency:'NGN'}, Support:{amount:200000,currency:'NGN'}, Auditor:{amount:150000,currency:'NGN'}
};
const providerJson=async(url,options={})=>{
 const response=await fetch(url,options);let body={};try{body=await response.json()}catch{}
 if(!response.ok||body.status===false)throw new Error(body.message||`Provider request failed (${response.status}).`);
 return body;
};
app.post('/api/integrations/paystack/initialize',auth,async(req,res)=>{
 if(!process.env.PAYSTACK_SECRET_KEY)return safe(res,503,'PAYSTACK_NOT_CONFIGURED','Add PAYSTACK_SECRET_KEY to the Render environment before starting checkout.');
 const plan=String(req.body?.plan||'');const selected=paidPlans[plan];
 if(!selected)return safe(res,422,'INVALID_PLAN','Choose one of the available paid team roles. Owner access is free.');
 const {data:memberships,error:memberError}=await req.db.from('workspace_members').select('workspace_id,role,workspaces(name)').eq('user_id',req.user.id).limit(1);
 if(memberError||!memberships?.length)return safe(res,403,'WORKSPACE_REQUIRED','A workspace membership is required before checkout.');
 const email=String(req.user.email||'');if(!email)return safe(res,400,'EMAIL_REQUIRED','Your account needs a verified email before checkout.');
 const origin=(process.env.APP_ORIGIN||'').replace(/\/$/,'');if(!origin||!/^https:\/\//i.test(origin)&&process.env.NODE_ENV==='production')return safe(res,503,'APP_ORIGIN_REQUIRED','Set APP_ORIGIN to the public HTTPS URL of this app in Render.');
 try{
  const result=await providerJson('https://api.paystack.co/transaction/initialize',{method:'POST',headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({email,amount:selected.amount,currency:selected.currency,callback_url:origin,metadata:{user_id:req.user.id,workspace_id:memberships[0].workspace_id,plan,product:'WhatsApp Sales Machine Pro',billing_period:'monthly'}})});
  if(!result.data?.authorization_url||!result.data?.reference)return safe(res,502,'PAYSTACK_BAD_RESPONSE','Paystack did not return a valid checkout session.');
  res.json({authorizationUrl:result.data.authorization_url,reference:result.data.reference,plan,amount:selected.amount,currency:selected.currency,note:'Payment must be verified server-side. Role access is not automatically granted by checkout in this release.'});
 }catch(err){if(process.env.NODE_ENV!=='production')console.error('Paystack initialize failed:',err.message);safe(res,502,'PAYSTACK_INITIALIZE_FAILED','Could not start Paystack checkout. Check the key mode and Paystack account.');}
});
app.post('/api/integrations/paystack/verify',auth,async(req,res)=>{
 if(!process.env.PAYSTACK_SECRET_KEY)return safe(res,503,'PAYSTACK_NOT_CONFIGURED','Paystack is not configured on the server.');
 const reference=String(req.body?.reference||'');if(!/^[A-Za-z0-9._=-]{5,120}$/.test(reference))return safe(res,422,'INVALID_REFERENCE','Enter a valid Paystack transaction reference.');
 try{
  const result=await providerJson(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,{headers:{Authorization:`Bearer ${process.env.PAYSTACK_SECRET_KEY}`} });
  const tx=result.data||{};const meta=tx.metadata||{};
  if(tx.status!=='success')return res.status(409).json({verified:false,status:tx.status||'unknown',message:'Paystack has not confirmed a successful payment.'});
  if(String(tx.reference||'')!==reference)return safe(res,409,'REFERENCE_MISMATCH','Paystack returned a different transaction reference than requested.');
  if(meta.user_id!==req.user.id)return safe(res,403,'PAYMENT_ACCOUNT_MISMATCH','This transaction does not belong to the signed-in account.');
  const expected=paidPlans[String(meta.plan||'')];
  if(!expected||Number(tx.amount)!==expected.amount||String(tx.currency).toUpperCase()!==expected.currency||String(tx.customer?.email||'').toLowerCase()!==String(req.user.email||'').toLowerCase())return safe(res,409,'PAYMENT_DETAILS_MISMATCH','Transaction details do not match the expected plan and account.');
  res.json({verified:true,reference,plan:meta.plan,amount:tx.amount,currency:tx.currency,paidAt:tx.paid_at||null,entitlementActivated:false,message:'Payment verified by Paystack. Team-role subscription activation is not enabled yet; do not treat this response as role or permission activation.'});
 }catch(err){if(process.env.NODE_ENV!=='production')console.error('Paystack verify failed:',err.message);safe(res,502,'PAYSTACK_VERIFY_FAILED','Could not verify this transaction with Paystack.');}
});
app.post('/api/integrations/whatsapp/send',auth,async(req,res)=>{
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
async function generateWithGateway(prompt,context){
 const primary=String(process.env.AI_PRIMARY_PROVIDER||'openrouter').toLowerCase();const attempts=primary==='gemini'?[requestGemini,requestOpenRouter]:[requestOpenRouter,requestGemini];let last;
 for(const provider of attempts){try{return await provider(prompt,context)}catch(err){last=err;if(err.code==='NOT_CONFIGURED')continue;if(process.env.NODE_ENV!=='production')console.warn(`AI ${err.provider||'provider'} attempt failed:`,err.status||err.code||err.message);}}
 // Retain legacy OpenAI as an optional final migration fallback, never as a requirement.
 if(process.env.OPENAI_API_KEY){try{const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',instructions:'You assist a business user with drafting and analysis. Be accurate and concise. Do not invent facts or claim actions occurred.',input:`Task:\n${prompt}\n\nOptional context:\n${context}`,max_output_tokens:700})});const body=await response.json().catch(()=>({}));if(response.ok){const text=String(body.output_text||body.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n')||'').trim();if(text)return {text,model:process.env.OPENAI_MODEL||'gpt-4.1-mini',provider:'openai'};}last=new Error(body?.error?.message||`OpenAI request failed (${response.status}).`)}catch(e){last=e}}
 throw last||new Error('No AI provider is configured. Add OPENROUTER_API_KEY and/or GEMINI_API_KEY in the hosting environment.');
}
app.get('/api/integrations/ai/status',auth,(_req,res)=>res.json({primary:process.env.AI_PRIMARY_PROVIDER||'openrouter',openrouterConfigured:Boolean(process.env.OPENROUTER_API_KEY),geminiConfigured:Boolean(process.env.GEMINI_API_KEY),openaiConfigured:Boolean(process.env.OPENAI_API_KEY),ready:Boolean(process.env.OPENROUTER_API_KEY||process.env.GEMINI_API_KEY||process.env.OPENAI_API_KEY),keysStoredOnServer:true}));
app.post('/api/integrations/ai/test',auth,async(_req,res)=>{try{const result=await generateWithGateway('Reply with exactly: WSM Pro AI connection test successful.','');res.json({ok:true,provider:result.provider,model:result.model,message:result.text});}catch(err){safe(res,503,'AI_CONNECTION_FAILED','No configured AI provider completed the test. Check the server environment keys, provider billing, model access and service status.');}});
app.post('/api/integrations/ai/draft',auth,async(req,res)=>{
 const prompt=String(req.body?.prompt||'').trim();const context=String(req.body?.context||'').trim();
 if(prompt.length<5||prompt.length>3000||context.length>3000)return safe(res,422,'INVALID_AI_INPUT','Enter a task of 5–3000 characters. Optional context must be 3000 characters or less.');
 try{const result=await generateWithGateway(prompt,context);res.json({draft:result.text,model:result.model,provider:result.provider,note:'Review AI output before use. Do not submit confidential or sensitive data unless authorised.'});}
 catch(err){if(process.env.NODE_ENV!=='production')console.error('Universal AI Gateway failed:',err?.provider||'',err?.status||err?.code||err?.message);safe(res,503,'AI_GATEWAY_UNAVAILABLE','No configured AI provider completed this request. Check provider keys, usage billing, model access and service status.');}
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