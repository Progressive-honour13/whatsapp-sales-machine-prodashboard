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
app.use(express.json({limit:'200kb'}));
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
app.get('/api/health',(_req,res)=>res.json({ok:true,name:'WhatsApp Sales Machine Pro',version:'0.4.0',backend:configured?'supabase-configured':'supabase-needs-configuration'}));
app.get('/api/config-status',(_req,res)=>res.json({supabaseConfigured:configured,paystackConfigured:Boolean(process.env.PAYSTACK_PUBLIC_KEY&&process.env.PAYSTACK_SECRET_KEY),whatsappConfigured:Boolean(process.env.WHATSAPP_ACCESS_TOKEN&&process.env.WHATSAPP_PHONE_NUMBER_ID),aiConfigured:Boolean(process.env.OPENAI_API_KEY),note:'Only configuration presence is returned; secret values are never returned.'}));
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
app.use('/api/data',auth);
app.get('/api/me',auth,async(req,res)=>{
 const {data,error}=await req.db.from('workspace_members').select('workspace_id,role,workspaces(id,name,business_type,currency)').eq('user_id',req.user.id);
 if(error)return safe(res,400,'PROFILE_LOOKUP_FAILED','Could not load workspace membership.');
 res.json({user:{id:req.user.id,email:req.user.email},memberships:data||[]});
});
app.get('/api/data/:table',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const limit=Math.min(Math.max(Number(req.query.limit||100),1),500);let q=req.db.from(t).select('*').order('created_at',{ascending:false}).limit(limit);
 const search=String(req.query.search||'').trim().replace(/[%_,]/g,'').slice(0,100);
 if(search){const col=t==='tasks'?'title':t==='opportunities'?'title':'name';q=q.ilike(col,`%${search}%`);}
 const {data,error}=await q;if(error)return safe(res,400,'QUERY_FAILED','Could not load records. Check schema and membership.');
 res.json({data:data||[]});
});
app.post('/api/data/:table',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const parsed=schemas[t].safeParse(req.body);if(!parsed.success)return res.status(422).json({error:{code:'VALIDATION_FAILED',message:'Review the submitted fields.',fields:parsed.error.flatten()}});
 const {data,error}=await req.db.from(t).insert(parsed.data).select('*').single();
 if(error)return safe(res,400,'CREATE_FAILED','Could not save record. Confirm schema, membership and RLS.');
 res.status(201).json({data});
});
app.patch('/api/data/:table/:id',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const parsed=schemas[t].partial().safeParse(req.body);if(!parsed.success)return res.status(422).json({error:{code:'VALIDATION_FAILED',message:'Review the submitted fields.'}});
 if(!Object.keys(parsed.data).length)return safe(res,400,'EMPTY_UPDATE','Provide a field to update.');
 const {data,error}=await req.db.from(t).update({...parsed.data,updated_at:new Date().toISOString()}).eq('id',req.params.id).select('*').maybeSingle();
 if(error)return safe(res,400,'UPDATE_FAILED','Could not update record.');
 if(!data)return safe(res,404,'NOT_FOUND','Record not found or permission denied.');
 res.json({data});
});
app.delete('/api/data/:table/:id',async(req,res)=>{
 const t=req.params.table;if(!tables.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');
 const {data,error}=await req.db.from(t).delete().eq('id',req.params.id).select('id').maybeSingle();
 if(error)return safe(res,400,'DELETE_FAILED','Could not delete record.');
 if(!data)return safe(res,404,'NOT_FOUND','Record not found or permission denied.');
 res.json({ok:true});
});
app.use('/api',(_req,res)=>safe(res,404,'API_ROUTE_NOT_FOUND','API route does not exist.'));
app.use(express.static(path.join(root,'public')));
app.get('*',(_req,res)=>res.sendFile(path.join(root,'public','index.html')));
app.use((err,_req,res,_next)=>{if(process.env.NODE_ENV!=='production')console.error(err);safe(res,500,'INTERNAL_ERROR','Something went wrong. Try again.');});
app.listen(PORT,()=>console.log(`WSM Pro running on port ${PORT}`));
