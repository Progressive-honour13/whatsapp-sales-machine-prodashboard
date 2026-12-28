// CRM, orders, documents, support, automations, inbox, Academy, shop page and account routes.
// Rules live in the database. This file checks input, calls the database, and turns refusals into plain answers.
import express from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { CURRENCIES } from './currencies.js';
import { LESSONS } from './academy.js';
export const currencyCode=z.string().transform(v=>v.toUpperCase()).refine(v=>CURRENCIES.has(v),'Choose a supported currency.');
const uuid=z.string().uuid(),text=(max,min=0)=>z.string().trim().min(min).max(max),opt=s=>s.optional().nullable();
const html=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// A spreadsheet must never run a contact's name as a formula.
const csvCell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s)&&!/^[+-]?\d[\d\s().-]*$/.test(s))s="'"+s;return /[",\n\r]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;};
export const extraSchemas={
 support_tickets:z.object({subject:text(220,1),description:opt(text(5000)),status:z.enum(['open','waiting','resolved']).default('open'),priority:z.enum(['low','medium','high','urgent']).default('medium'),category:text(80).default('general'),contact_id:opt(uuid),assigned_to:opt(uuid)}),
 automation_rules:z.object({name:text(120,1),event:z.enum(['contact_added','opportunity_stage','order_paid','ticket_opened']),stage:opt(z.string().regex(/^[a-z0-9_]{2,40}$/)),task_title:text(200,1),days:z.coerce.number().int().min(0).max(365).default(1),priority:z.enum(['low','medium','high','urgent']).default('medium'),assign_to:opt(uuid),enabled:z.boolean().default(true)}),
 contact_segments:z.object({name:text(60,1),filters:z.record(z.string().regex(/^[a-z_]{2,20}$|^cf_[0-9a-f-]{36}$/),z.string().max(200)).default({})})
};
const CODES={
 ROLE_NOT_ALLOWED:[403,'Your role in this workspace cannot do that.'],TEAM_ADMIN_REQUIRED:[403,'Only a workspace owner or administrator can change these settings.'],OWNER_REQUIRED:[403,'Only a workspace owner can do that.'],
 INVALID_TIMEZONE:[422,'Choose a valid time zone.'],INVALID_CURRENCY:[422,'Choose a supported currency.'],STORE_ADDRESS_TAKEN:[409,'That shop address is already in use. Choose another.'],
 CONTACT_NOT_FOUND:[404,'Contact not found in this workspace.'],PRODUCT_NOT_FOUND:[404,'Product not found in this workspace.'],ORDER_NOT_FOUND:[404,'Order not found in this workspace.'],
 ITEMS_REQUIRED:[422,'Add between 1 and 100 items to the order.'],DISCOUNT_TOO_LARGE:[422,'The discount is larger than the order.'],INVALID_STATUS:[422,'Choose a supported status.'],ORDER_CANCELLED:[409,'A cancelled order cannot be reopened. Create a new order instead.'],
 PAYMENT_RIGHT_REQUIRED:[403,'Only an owner, administrator, manager or finance colleague can confirm, refund or cancel a payment. You can record it, and they confirm it.'],AMOUNT_REQUIRED:[422,'Enter an amount above zero.'],DATE_IN_FUTURE:[422,'The payment date is in the future.'],PAYMENT_TOO_LARGE:[409,'That is more than what is still open on this order.'],REFUND_TOO_LARGE:[409,'That is more than what was received for this order.'],PAYMENT_EXISTS:[409,'A payment with this reference is already recorded on this order.'],PAYMENT_NOT_FOUND:[404,'Payment not found in this workspace.'],PAYMENT_DECIDED:[409,'This payment was already decided. Open the page again.'],REASON_REQUIRED:[422,'Give a short reason.'],REFUND_FIRST:[409,'Cancel the refund on this order first.'],NOTHING_TO_REFUND:[409,'No confirmed payment is recorded for this order.'],
 QUOTATION_NOT_FOUND:[404,'Quotation not found in this workspace.'],QUOTATION_DECIDED:[409,'This quotation was already decided or voided.'],INVALID_PERIOD:[422,'Choose a first and last day, at most two years apart.'],
 STOCK_NOT_TRACKED:[409,'Turn on stock tracking for this product first.'],ORDER_NOT_PAID:[409,'A receipt can only be issued for a paid order. Mark the order as paid first.'],
 WHATSAPP_ROLE_REQUIRED:[403,'Your role cannot send WhatsApp messages.'],PLAN_UPGRADE_REQUIRED:[403,'WhatsApp messaging requires Growth PRO or higher for this workspace.'],WHATSAPP_NOT_CONNECTED:[409,'This workspace has not connected its own WhatsApp number yet.'],
 CHOICES_NEEDED:[422,'Give at least two choices.'],FIELD_EXISTS:[409,'There is already a field with this name.'],FIELD_LIMIT:[409,'A workspace can have up to 20 extra fields.'],FIELD_NOT_FOUND:[404,'This field no longer exists.'],
 STAGE_COUNT:[422,'Keep between 1 and 12 open stages, plus won and lost.'],STAGE_NAMES:[422,'Give each stage its own name, up to 40 letters.'],STAGE_UNKNOWN:[409,'The stages were changed meanwhile. Open the page again.'],STAGE_IN_USE:[409,'Records still stand at a stage you removed. Choose where they should move.'],
 BULK_SIZE:[422,'Choose between 1 and 200 records.'],BULK_NOT_AVAILABLE:[422,'That bulk action is not available here.'],
 INVALID_PHONE:[422,'This contact needs a valid international phone number.'],CONTACT_OPTED_OUT:[403,'This customer has opted out. You cannot message them unless they contact you and opt in again.'],
 TEMPLATE_REQUIRED:[409,'More than 24 hours have passed since this customer last wrote. WhatsApp only allows an approved template now.'],TEMPLATE_NOT_APPROVED:[422,'That template is not marked as approved by WhatsApp.'],CONSENT_REQUIRED:[403,'This customer has not opted in to messages. Record their consent before you write first.'],
 NAME_DOES_NOT_MATCH:[422,'The name you typed does not match this workspace.'],OTHER_OWNERS:[409,'This workspace has another owner. Remove the other owners first, or leave the workspace instead.'],WORKSPACES_NEED_OWNER:[409,'Other people still work in a workspace that only you own. Make someone else an owner, or remove them, first.']
};
export function registerFeatures(x){
 const {app,auth,requireWorkspace,limits,rateLimit,byUser,clientIp,safe,rpc,adminDb,log,on,saveFailed,notChanged,providerJson,whatsappSendingOn,requirePlatformAdmin,validZone,tokenClaims}=x;
 const ws=[auth,requireWorkspace],heavy=rateLimit({name:'exports and imports',max:10,windowMs:60000,key:byUser}),sensitive=rateLimit({name:'account changes',max:5,windowMs:600000,key:byUser}),shop=rateLimit({name:'shop visits',max:120,windowMs:60000,key:clientIp});
 const down=(req,res,what,err)=>{log('error','request_unavailable',{requestId:req.id,what,error:err?.reason||err?.code||err});return safe(res,503,'TEMPORARILY_UNAVAILABLE',`We could not ${what} just now. Nothing was changed. Please try again shortly.`);};
 const refuse=(res,r)=>{const [status,message]=CODES[r?.code]||[400,'That could not be done.'];return safe(res,status,r?.code||'NOT_DONE',r?.code==='NOT_ENOUGH_STOCK'?`Only ${r.available} of “${r.name}” in stock.`:['PAYMENT_TOO_LARGE','REFUND_TOO_LARGE'].includes(r?.code)?`${message} At most ${Number(r.available).toLocaleString('en')} ${r.currency} can be recorded.`:message);};
 // Calls a database function that answers {ok:true,...} or {ok:false,code}.
 const run=what=>handler=>async(req,res)=>{try{const r=await handler(req,res);if(res.headersSent||r===undefined)return;return r?.ok===false?refuse(res,r):res.json(r);}catch(err){return down(req,res,what,err);}};
 const check=(res,schema,value)=>{const p=schema.safeParse(value);if(p.success)return p.data;const first=p.error.issues[0];safe(res,422,'VALIDATION_FAILED',`Check ${String(first?.path?.[0]||'the details').replaceAll('_',' ')}: ${/^(Invalid|Required|Too|Expected|String|Number)/.test(first?.message||'')?'the value is missing or not valid.':first.message}`);return null;};
 const userRpc=async(req,name,args)=>{const {data,error}=await req.db.rpc(name,args);if(error)throw Object.assign(new Error(name),{reason:error.code||error.message,db:error});return data;};
 const scope=req=>({p_workspace:req.activeWorkspaceId,p_actor:req.user.id});

 // Lists: any size, searched and sorted by the database under the reader's own rights.
 const LISTS=new Set(['contacts','opportunities','tasks','products','message_templates','orders','support_tickets','wsm_documents','audit_events','stock_movements','wsm_payments']);
 app.get('/api/data/:table',run('load these records')(async(req,res)=>{
  const t=req.params.table;if(!LISTS.has(t))return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.'),undefined;
  const {limit='50',offset='0',q,search,sort,...filters}=req.query;
  return userRpc(req,'wsm_list',{p_workspace:req.activeWorkspaceId,p_table:t,p_q:String(q||search||'').slice(0,100)||null,p_filters:Object.fromEntries(Object.entries(filters).filter(([,v])=>typeof v==='string'&&v!=='').slice(0,10)),p_sort:sort?String(sort).slice(0,20):null,p_limit:Math.min(Math.max(parseInt(limit)||50,1),500),p_offset:Math.min(Math.max(parseInt(offset)||0,0),1e7)});
 }));
 app.get('/api/data/:table/:id',run('open this record')(async(req,res)=>{
  const t=req.params.table;if(!LISTS.has(t)||!uuid.safeParse(req.params.id).success)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;
  const {data,error}=await req.db.from(t).select('*').eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).maybeSingle();if(error)throw error;
  return data?{data}:(safe(res,404,'NOT_FOUND','Record not found.'),undefined);
 }));
 app.post('/api/bulk/:table',...ws,run('change these records')(async(req,res)=>{
  const p=check(res,z.object({ids:z.array(uuid).min(1).max(200),action:z.enum(['delete','stage','status','assign','tag','untag']),value:z.string().max(60).nullish()}),req.body);if(!p)return;if(p.action==='assign'&&p.value&&!uuid.safeParse(p.value).success)return safe(res,422,'VALIDATION_FAILED','Choose a member of this workspace.'),undefined;
  const {data,error}=await req.db.rpc('wsm_bulk',{p_workspace:req.activeWorkspaceId,p_table:req.params.table,p_ids:p.ids,p_action:p.action,p_value:p.value||null});if(error)return saveFailed(req,res,error,'change these records'),undefined;return data;
 }));
 app.get('/api/search',...ws,run('search')(req=>userRpc(req,'wsm_search',{p_workspace:req.activeWorkspaceId,p_q:String(req.query.q||'').slice(0,100)})));
 const summary=async req=>{const zone=String(req.query.timezone||'');return rpc('wsm_summary',{...scope(req),p_timezone:zone&&validZone(zone)?zone:null});};
 // The deeper analysis belongs to the Business plan, so it is held back here and not just hidden on the page.
 app.get('/api/summary',...ws,run('load your totals')(async req=>{const {stalled,quiet,sources,...rest}=await summary(req);return {...rest,stages:(rest.stages||[]).map(({weighted,...s})=>s)};}));
 app.get('/api/insights',...ws,x.requirePlan(3)[1],run('load your insights')(summary));
 app.get('/api/dashboard',...ws,run('load your dashboard')(async req=>{const zone=String(req.query.timezone||'');return rpc('wsm_dashboard',{...scope(req),p_timezone:zone&&validZone(zone)?zone:null})}));
 app.get('/api/roles',...ws,run('load the roles')(async()=>({matrix:await rpc('wsm_role_matrix',{})})));
 app.get('/api/calendar',...ws,run('load your calendar')(async req=>{const a=Date.parse(req.query.from),b=Date.parse(req.query.to);if(!(a<b)||b-a>50*864e5)return {ok:false,code:'VALIDATION_FAILED'};const {data,error}=await req.db.from('tasks').select('id,title,due_at,status,priority,assigned_to,contact_id').eq('workspace_id',req.activeWorkspaceId).gt('due_at',new Date(a-1).toISOString()).lt('due_at',new Date(b).toISOString()).order('due_at',{ascending:true}).limit(1000);if(error)throw error;return {data,more:data.length===1000}}));
 app.get('/api/permissions',...ws,run('check your permissions')(async req=>({role:req.workspaceRole,permissions:await rpc('wsm_permissions',scope(req))||{}})));

 // Preferences and workspace settings
 app.put('/api/preferences',auth,run('save your preferences')(async(req,res)=>{
  const p=check(res,z.object({language:z.enum(['en','fr','es','de','pt','ar']),locale:opt(text(20)),timezone:opt(z.string().refine(validZone,'Choose a valid time zone.')),currency:opt(currencyCode),notify_assigned:z.boolean().optional(),notify_due:z.boolean().optional()}).partial(),req.body);if(!p)return;
  const {data,error}=await req.db.from('user_preferences').upsert({...p,user_id:req.user.id,updated_at:new Date().toISOString()},{onConflict:'user_id'}).select('*').single();if(error)throw error;return {ok:true,data};
 }));
 app.patch('/api/workspaces/current',...ws,run('save the workspace')(async(req,res)=>{
  const p=check(res,z.object({name:text(100,2),business_type:z.enum(['general','retail','services','education','freelance']),currency:currencyCode,country:z.string().regex(/^[A-Z]{2}$/),timezone:z.string().refine(validZone,'Choose a valid time zone.'),phone:text(30),address:text(500),store_slug:z.string().trim().toLowerCase().regex(/^$|^[a-z0-9](?:[a-z0-9-]{1,38})[a-z0-9]$/,'Use 3 to 40 letters, numbers or hyphens.'),store_enabled:z.boolean(),store_intro:text(500)}).partial(),req.body);if(!p)return;
  if(!Object.keys(p).length)return safe(res,400,'EMPTY_UPDATE','Provide a field to update.'),undefined;return rpc('wsm_update_workspace',{...scope(req),p});
 }));

 // How each business shapes its records: stages, extra fields, tags and saved groups
 app.get('/api/crm/setup',...ws,run('load your settings')(async req=>{const own=(t,cols,by)=>req.db.from(t).select(cols).eq('workspace_id',req.activeWorkspaceId).order(by,{ascending:true}).limit(100),[stages,f,s]=await Promise.all([rpc('wsm_stages',{p_workspace:req.activeWorkspaceId}),own('contact_fields','id,label,kind,choices,position','position'),own('contact_segments','id,name,filters','name')]);for(const x of [f,s])if(x.error)throw x.error;return {stages,fields:f.data,segments:s.data}}));
 app.put('/api/crm/stages',...ws,run('save the stages')(async(req,res)=>{const p=check(res,z.object({stages:z.array(z.object({code:z.string().regex(/^[a-z0-9_]{2,40}$/).nullish(),name:text(40,1),probability:z.coerce.number().int().min(0).max(100).default(10)})).min(3).max(14),move:z.string().max(40).nullish()}),req.body);return p&&rpc('wsm_save_stages',{...scope(req),p_stages:p.stages,p_move:p.move||null})||undefined}));
 const FIELD=z.object({label:text(60,1),kind:z.enum(['text','number','date','choice','yes_no']),choices:z.array(text(60)).max(30).default([])}),saveField=run('save this field')(async(req,res)=>{const p=check(res,FIELD,req.body);if(!p)return;if(req.params.id&&!uuid.safeParse(req.params.id).success)return {ok:false,code:'FIELD_NOT_FOUND'};return rpc('wsm_save_field',{...scope(req),p_id:req.params.id||null,p_label:p.label,p_kind:p.kind,p_choices:p.choices})});
 app.post('/api/crm/fields',...ws,saveField);app.put('/api/crm/fields/:id',...ws,saveField);app.delete('/api/crm/fields/:id',...ws,run('remove this field')(async req=>uuid.safeParse(req.params.id).success?rpc('wsm_delete_field',{...scope(req),p_id:req.params.id}):{ok:false,code:'FIELD_NOT_FOUND'}));
 app.get('/api/crm/tags',...ws,run('load your tags')(async req=>({data:await rpc('wsm_tags',{p_workspace:req.activeWorkspaceId})})));
 app.get('/api/forecast',...ws,run('load your forecast')(async req=>{const zone=String(req.query.timezone||'');return rpc('wsm_forecast',{p_workspace:req.activeWorkspaceId,p_timezone:zone&&validZone(zone)?zone:null})}));

 // Contacts
 app.get('/api/contacts/duplicates',...ws,run('check for duplicates')(async req=>({data:await userRpc(req,'wsm_find_duplicates',{p_workspace:req.activeWorkspaceId,p_phone:String(req.query.phone||'').slice(0,30)||null,p_email:String(req.query.email||'').slice(0,200)||null,p_except:uuid.safeParse(req.query.except).success?req.query.except:null})})));
 app.get('/api/contacts/duplicate-groups',...ws,run('check for duplicates')(async req=>({data:await userRpc(req,'wsm_duplicate_groups',{p_workspace:req.activeWorkspaceId})})));
 app.post('/api/contacts/merge',...ws,run('merge these contacts')(async(req,res)=>{const p=check(res,z.object({keep:uuid,drop:uuid}),req.body);return p&&rpc('wsm_merge_contacts',{...scope(req),p_keep:p.keep,p_drop:p.drop})||undefined;}));
 app.post('/api/contacts/import',...ws,heavyImport(),run('import these contacts')(async(req,res)=>{
  const list=Array.isArray(req.body?.contacts)?req.body.contacts:[];if(!list.length||list.length>500)return safe(res,422,'INVALID_IMPORT','Send between 1 and 500 contacts at a time.'),undefined;
  const good=[];let invalid=0;for(const c of list){const p=x.schemas.contacts.safeParse(c);p.success?good.push(p.data):invalid++;}
  try{const r=good.length?await userRpc(req,'wsm_import_contacts',{p_workspace:req.activeWorkspaceId,p_rows:good}):{added:0,skipped:0,failed:0};return {...r,failed:r.failed+invalid};}
  catch(err){if(err.db?.code==='42501')return saveFailed(req,res,err.db,'add contacts'),undefined;throw err;}
 }));
 function heavyImport(){return rateLimit({name:'import batches',max:60,windowMs:60000,key:byUser});}
 app.get('/api/contacts/export.csv',...ws,heavy,async(req,res)=>{
  const cols=['name','phone_e164','email','contact_type','organisation','department','source','stage','estimated_value','currency','consent_status','consent_source','tags','notes','created_at'];let started=false;
  try{const {data:extra,error}=await req.db.from('contact_fields').select('id,label').eq('workspace_id',req.activeWorkspaceId).order('position',{ascending:true}).limit(100);if(error)throw error;const cell=(c,k)=>csvCell(k==='tags'?(c.tags||[]).join('; '):c[k]);for(let offset=0;;offset+=500){const page=await userRpc(req,'wsm_list',{p_workspace:req.activeWorkspaceId,p_table:'contacts',p_sort:'oldest',p_limit:500,p_offset:offset});
    if(!started){started=true;res.set('Content-Type','text/csv; charset=utf-8');res.set('Content-Disposition','attachment; filename="wsm-contacts.csv"');res.write('\ufeff'+[...cols,...extra.map(f=>csvCell(f.label))].join(',')+'\r\n');}
    if(page.data.length)res.write(page.data.map(c=>[...cols.map(k=>cell(c,k)),...extra.map(f=>csvCell(c.custom?.[f.id]))].join(',')).join('\r\n')+'\r\n');if(page.data.length<500)break;}
   res.end();}catch(err){if(started){log('error','export_interrupted',{requestId:req.id,error:err.reason||err});return res.destroy();}return down(req,res,'export your contacts',err);}
 });
 app.get('/api/contacts/:id/timeline',...ws,run('load this contact')(async(req,res)=>{
  const id=req.params.id;if(!uuid.safeParse(id).success)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;
  const of=(t,cols)=>req.db.from(t).select(cols).eq('workspace_id',req.activeWorkspaceId).eq('contact_id',id).order('created_at',{ascending:false}).limit(50);
  const [contact,...rest]=await Promise.all([req.db.from('contacts').select('*').eq('workspace_id',req.activeWorkspaceId).eq('id',id).maybeSingle(),of('record_notes','id,body,created_by,created_at'),of('tasks','id,title,status,due_at,created_at'),of('opportunities','id,title,stage,estimated_value,currency,created_at'),of('orders','id,order_number,amount,currency,status,fulfilment,created_at'),of('support_tickets','id,subject,status,created_at')]);
  for(const r of [contact,...rest])if(r.error)throw r.error;if(!contact.data)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;
  const [notes,tasks,opportunities,orders,tickets]=rest.map(r=>r.data);const history=await rpc('wsm_contact_history',{p_workspace:req.activeWorkspaceId,p_contact:id});const {data:chat}=await req.db.from('conversations').select('id,last_preview,last_message_at').eq('workspace_id',req.activeWorkspaceId).eq('contact_id',id).order('last_message_at',{ascending:false,nullsFirst:false}).limit(1);return {contact:contact.data,history,notes,tasks,opportunities,orders,tickets,conversation:chat?.[0]||null};
 }));
 app.post('/api/contacts/:id/notes',...ws,run('save this note')(async(req,res)=>{
  const p=check(res,z.object({body:text(5000,1)}),req.body);if(!p)return;const {data,error}=await req.db.from('record_notes').insert({workspace_id:req.activeWorkspaceId,contact_id:req.params.id,body:p.body,created_by:req.user.id}).select('*').single();
  if(error)return saveFailed(req,res,error,'add notes'),undefined;res.status(201);return {data};
 }));
 app.delete('/api/notes/:id',...ws,run('delete this note')(async(req,res)=>{const {data,error}=await req.db.from('record_notes').delete().eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('id').maybeSingle();if(error)return saveFailed(req,res,error,'delete notes'),undefined;return data?{ok:true}:(await notChanged(req,res,'record_notes',req.params.id,'delete this note'),undefined);}));

 // Orders, stock and documents
 const day=z.string().date(),amount=z.coerce.number().min(0).max(1e12),orderSchema=z.object({contact_id:opt(uuid),currency:currencyCode.optional(),discount:amount.default(0),tax:amount.default(0),notes:opt(text(2000)),items:z.array(z.object({product_id:opt(uuid),name:text(220,1),quantity:z.coerce.number().positive().max(1e6),unit_price:amount})).min(1,'Add at least one item.').max(100)});
 app.post('/api/orders',...ws,async(req,res)=>{
  const p=check(res,orderSchema,req.body);if(!p)return;
  const {data,error}=await adminDb.rpc('wsm_create_customer_order',{...scope(req),p});
  if(error){const stop=/ORDER_STOPPED:(\{.*\})/.exec(error.message||'');if(stop)return refuse(res,JSON.parse(stop[1]));if(error.code==='23514')return saveFailed(req,res,error,'create orders');return down(req,res,'save this order',error);}
  return data.ok?res.status(201).json(data):refuse(res,data);
 });
 app.get('/api/orders/:id',...ws,run('open this order')(async(req,res)=>{
  const id=req.params.id,q=(t,k)=>req.db.from(t).select('*').eq('workspace_id',req.activeWorkspaceId).eq(k,id);if(!uuid.safeParse(id).success)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;
  const [o,items,docs,pay]=await Promise.all([q('orders','id').maybeSingle(),q('order_items','order_id').order('created_at',{ascending:true}),q('wsm_documents','order_id').order('created_at',{ascending:false}),q('wsm_payments','order_id').order('received_at',{ascending:false})]);for(const r of [o,items,docs,pay])if(r.error)throw r.error;
  return o.data?{order:o.data,items:items.data,documents:docs.data,payments:pay.data,money:await rpc('wsm_order_money',{p_order:id})}:refuse(res,{code:'ORDER_NOT_FOUND'})&&undefined;
 }));
 app.patch('/api/orders/:id',...ws,run('update this order')(async(req,res)=>{const p=check(res,z.object({status:z.enum(['pending','paid','failed','refunded','cancelled']).optional(),fulfilment:z.enum(['new','processing','shipped','completed','cancelled']).optional()}),req.body);if(!p)return;if(!uuid.safeParse(req.params.id).success)return {ok:false,code:'ORDER_NOT_FOUND'};return rpc('wsm_update_customer_order',{...scope(req),p_order:req.params.id,p_status:p.status||null,p_fulfilment:p.fulfilment||null});}));
 app.post('/api/stock',...ws,run('change the stock')(async(req,res)=>{const p=check(res,z.object({product_id:uuid,change:z.coerce.number().min(-1e9).max(1e9).refine(n=>n!==0,'Enter an amount other than zero.'),reason:text(200,1)}),req.body);return p?rpc('wsm_adjust_stock',{...scope(req),p_product:p.product_id,p_change:p.change,p_reason:p.reason}):undefined;}));
 // Money received. A payment counts only once someone with the right to do so has confirmed it.
 app.post('/api/orders/:id/payments',...ws,run('record this payment')(async(req,res)=>{const p=check(res,z.object({kind:z.enum(['payment','refund']).default('payment'),amount:z.coerce.number().positive('Enter an amount above zero.').max(1e12),method:z.enum(['cash','transfer','card','pos','mobile_money','cheque','other']),reference:opt(text(120)),note:opt(text(500)),received_at:opt(z.string().datetime({offset:true})),confirmed:z.boolean().default(false)}),req.body);if(!p)return;if(!uuid.safeParse(req.params.id).success)return {ok:false,code:'ORDER_NOT_FOUND'};const r=await rpc('wsm_record_payment',{...scope(req),p_order:req.params.id,p});if(r.ok)res.status(201);return r;}));
 app.post('/api/payments/:id',...ws,run('change this payment')(async(req,res)=>{const p=check(res,z.object({action:z.enum(['confirm','void']),reason:opt(text(300))}),req.body);if(!p)return;return uuid.safeParse(req.params.id).success?rpc('wsm_decide_payment',{...scope(req),p_payment:req.params.id,p_action:p.action,p_reason:p.reason||null}):{ok:false,code:'PAYMENT_NOT_FOUND'};}));
 const zoneOf=req=>{const zone=String(req.query.timezone||'');return zone&&validZone(zone)?zone:null};
 app.get('/api/receivables',...ws,run('load what customers owe')(req=>rpc('wsm_receivables',{...scope(req),p_timezone:zoneOf(req)})));
 app.post('/api/quotations',...ws,run('save this quotation')(async(req,res)=>{const p=check(res,orderSchema.extend({valid_until:opt(day)}),req.body);if(!p)return;const r=await rpc('wsm_create_quotation',{...scope(req),p});if(r.ok)res.status(201);return r;}));
 app.post('/api/quotations/:id/decide',...ws,run('save the decision')(async(req,res)=>{const p=check(res,z.object({accept:z.boolean()}),req.body);if(!p)return;if(!uuid.safeParse(req.params.id).success)return {ok:false,code:'QUOTATION_NOT_FOUND'};const {data,error}=await adminDb.rpc('wsm_decide_quotation',{...scope(req),p_document:req.params.id,p_accept:p.accept});if(!error)return data;const stop=/ORDER_STOPPED:(\{.*\})/.exec(error.message||'');if(stop)return JSON.parse(stop[1]);throw error;}));
 app.get('/api/report',...ws,run('build this report')(async req=>{const f=day.safeParse(req.query.from),t=day.safeParse(req.query.to);if(!f.success||!t.success||f.data>t.data||Date.parse(t.data)-Date.parse(f.data)>731*864e5)return {ok:false,code:'INVALID_PERIOD'};return rpc('wsm_report',{...scope(req),p_from:f.data,p_to:t.data,p_timezone:zoneOf(req)});}));
 // The same rows as on the page, as a spreadsheet, read with the reader's own rights.
 const SHEETS={opportunities:['title','contact_name','product_name','stage','estimated_value','currency','probability','expected_close_date','closed_at','lost_reason','created_at'],tasks:['title','contact_name','category','priority','status','due_at','completed_at','created_at'],products:['name','sku','category','price','currency','status','track_stock','stock_quantity','reorder_level','created_at'],orders:['order_number','contact_name','amount','discount','tax','currency','status','fulfilment','source','paid_at','created_at'],wsm_payments:['order_number','contact_name','kind','status','amount','currency','method','reference','received_at','confirmed_at','void_reason'],wsm_documents:['number','kind','contact_name','amount','currency','status','due_on','valid_until','created_at'],support_tickets:['subject','contact_name','category','priority','status','resolved_at','created_at']};
 app.get('/api/export/:table.csv',...ws,heavy,async(req,res)=>{const t=req.params.table,cols=Object.hasOwn(SHEETS,t)&&SHEETS[t];if(!cols)return safe(res,404,'UNKNOWN_RESOURCE','Resource not available.');let started=false;
  try{for(let offset=0;;offset+=500){const page=await userRpc(req,'wsm_list',{p_workspace:req.activeWorkspaceId,p_table:t,p_sort:'oldest',p_limit:500,p_offset:offset});if(!started){started=true;res.set('Content-Type','text/csv; charset=utf-8');res.set('Content-Disposition',`attachment; filename="${t.replace('wsm_','').replaceAll('_','-')}.csv"`);res.write('\ufeff'+cols.join(',')+'\r\n');}if(page.data.length)res.write(page.data.map(r=>cols.map(k=>csvCell(r[k])).join(',')).join('\r\n')+'\r\n');if(page.data.length<500)break;}
   await adminDb.from('audit_events').insert({workspace_id:req.activeWorkspaceId,actor_user_id:req.user.id,action:'records.exported',entity_type:t});res.end();}catch(err){if(started){log('error','export_interrupted',{requestId:req.id,error:err.reason||err});return res.destroy();}return down(req,res,'export these records',err);}});
 app.post('/api/documents',...ws,run('issue this document')(async(req,res)=>{const p=check(res,z.object({order_id:uuid,kind:z.enum(['quotation','invoice','receipt']),note:opt(text(1000)),due_on:opt(day)}),req.body);return p?rpc('wsm_issue_document',{...scope(req),p_order:p.order_id,p_kind:p.kind,p_note:p.note||null,p_due:p.due_on||null}):undefined;}));
 app.post('/api/documents/:id/void',...ws,run('void this document')(async(req,res)=>{
  if(!['owner','admin'].includes(req.workspaceRole))return {ok:false,code:'ROLE_NOT_ALLOWED'};const {data,error}=await adminDb.from('wsm_documents').update({status:'void'}).eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).eq('status','issued').select('id,number').maybeSingle();if(error)throw error;if(!data)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;
  await adminDb.from('audit_events').insert({workspace_id:req.activeWorkspaceId,actor_user_id:req.user.id,action:'document.voided',entity_type:'wsm_documents',entity_id:data.id});return {ok:true};
 }));

 // Tickets and automations (create, change and delete go through /api/data)
 app.get('/api/tickets/:id',...ws,run('open this ticket')(async(req,res)=>{const q=(t,k)=>req.db.from(t).select('*').eq('workspace_id',req.activeWorkspaceId).eq(k,req.params.id);if(!uuid.safeParse(req.params.id).success)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;const [t,r]=await Promise.all([q('support_tickets','id').maybeSingle(),q('ticket_replies','ticket_id').order('created_at',{ascending:true}).limit(300)]);if(t.error||r.error)throw t.error||r.error;return t.data?{ticket:t.data,replies:r.data}:(safe(res,404,'NOT_FOUND','Record not found.'),undefined);}));
 app.post('/api/tickets/:id/replies',...ws,run('save this reply')(async(req,res)=>{const p=check(res,z.object({body:text(5000,1),kind:z.enum(['note','reply']).default('note')}),req.body);if(!p)return;const {data,error}=await req.db.from('ticket_replies').insert({...p,workspace_id:req.activeWorkspaceId,ticket_id:req.params.id,created_by:req.user.id}).select('*').single();if(error)return saveFailed(req,res,error,'answer tickets'),undefined;res.status(201);return {data};}));
 app.get('/api/automations',...ws,run('load your automations')(async req=>{const q=t=>req.db.from(t).select('*').eq('workspace_id',req.activeWorkspaceId).order('created_at',{ascending:false}).limit(50);const [a,b]=await Promise.all([q('automation_rules'),q('automation_runs')]);if(a.error||b.error)throw a.error||b.error;return {rules:a.data,runs:b.data};}));
 app.get('/api/notifications',...ws,run('load your notifications')(async req=>{
  const now=new Date().toISOString(),soon=new Date(Date.now()+864e5).toISOString();
  const [n,due,pref,early]=await Promise.all([req.db.from('wsm_notifications').select('*').eq('workspace_id',req.activeWorkspaceId).eq('user_id',req.user.id).order('created_at',{ascending:false}).limit(50),
   req.db.from('tasks').select('id,title,due_at,remind_at,priority,assigned_to,created_by').eq('workspace_id',req.activeWorkspaceId).in('status',['open','in_progress']).lt('due_at',soon).order('due_at',{ascending:true}).limit(100),req.db.from('user_preferences').select('notify_due').eq('user_id',req.user.id).maybeSingle(),
   req.db.from('tasks').select('id,title,due_at,remind_at,priority,assigned_to,created_by').eq('workspace_id',req.activeWorkspaceId).in('status',['open','in_progress']).lt('remind_at',now).order('remind_at',{ascending:true}).limit(100)]);
  if(n.error||due.error||early.error)throw n.error||due.error||early.error;
  // Reminders are for the person doing the task, or its creator when nobody is assigned.
  const mine=pref.data?.notify_due===false?[]:[...due.data,...early.data.filter(t=>!due.data.some(d=>d.id===t.id))].filter(t=>(t.assigned_to||t.created_by)===req.user.id);
  return {unread:n.data.filter(i=>!i.read_at).length+mine.filter(t=>t.due_at&&t.due_at<now||t.remind_at&&t.remind_at<now).length,data:n.data,due:mine.map(t=>({...t,overdue:Boolean(t.due_at&&t.due_at<now)}))};
 }));
 app.post('/api/notifications/read',...ws,run('update your notifications')(async(req,res)=>{let q=req.db.from('wsm_notifications').update({read_at:new Date().toISOString()}).eq('workspace_id',req.activeWorkspaceId).eq('user_id',req.user.id).is('read_at',null);if(uuid.safeParse(req.body?.id).success)q=q.eq('id',req.body.id);const {error}=await q;if(error)throw error;return {ok:true};}));

 // WhatsApp
 const channelKey=()=>Buffer.from(process.env.WSM_CHANNEL_KEY,'hex');
 const seal=v=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',channelKey(),iv);const b=Buffer.concat([c.update(v,'utf8'),c.final()]);return [iv,c.getAuthTag(),b].map(p=>p.toString('base64')).join('.');};
 const unseal=v=>{const [iv,tag,b]=v.split('.').map(p=>Buffer.from(p,'base64')),d=crypto.createDecipheriv('aes-256-gcm',channelKey(),iv);d.setAuthTag(tag);return Buffer.concat([d.update(b),d.final()]).toString('utf8');};
 const graph=()=>`https://graph.facebook.com/${process.env.WHATSAPP_GRAPH_VERSION||'v22.0'}`,manager=req=>['owner','admin'].includes(req.workspaceRole);
 const SENDING_OFF='Sending through the WhatsApp API is not available yet. You can still open a chat with a normal WhatsApp link.';
 app.get('/api/whatsapp/channel',...ws,run('check your WhatsApp connection')(async req=>{const {data,error}=await adminDb.from('wsm_whatsapp_channels').select('phone_number_id,display_phone,status,created_at').eq('workspace_id',req.activeWorkspaceId).maybeSingle();if(error)throw error;return {available:whatsappSendingOn(),connected:Boolean(data),displayPhone:data?.display_phone||null,status:data?.status||null,phoneNumberId:manager(req)?data?.phone_number_id||null:undefined};}));
 app.put('/api/whatsapp/channel',...ws,sensitive,x.requirePlan(2)[1],run('connect this number')(async(req,res)=>{
  if(!manager(req))return {ok:false,code:'TEAM_ADMIN_REQUIRED'};if(!whatsappSendingOn())return safe(res,503,'WHATSAPP_SENDING_DISABLED',SENDING_OFF),undefined;
  const p=check(res,z.object({phone_number_id:z.string().trim().regex(/^[0-9]{5,30}$/,'Enter the phone number ID from Meta, not the phone number.'),access_token:text(1000,20)}),req.body);if(!p)return;
  // The number is checked with WhatsApp first, so nobody can claim a number they do not control.
  let info;try{info=await providerJson(`${graph()}/${p.phone_number_id}?fields=display_phone_number,verified_name`,{headers:{Authorization:`Bearer ${p.access_token}`},signal:AbortSignal.timeout(20000)});}catch(err){log('warn','whatsapp_connect_refused',{requestId:req.id,error:err});return safe(res,422,'WHATSAPP_CONNECTION_REFUSED','WhatsApp did not accept this number ID and token. Check both in Meta and try again.'),undefined;}
  const {error}=await adminDb.from('wsm_whatsapp_channels').upsert({workspace_id:req.activeWorkspaceId,phone_number_id:p.phone_number_id,display_phone:String(info.display_phone_number||'').slice(0,30)||null,token_cipher:seal(p.access_token),status:'active',connected_by:req.user.id,updated_at:new Date().toISOString()},{onConflict:'workspace_id'});
  if(error?.code==='23505')return safe(res,409,'NUMBER_IN_USE','This number is already connected to another workspace.'),undefined;if(error)throw error;
  await adminDb.from('audit_events').insert({workspace_id:req.activeWorkspaceId,actor_user_id:req.user.id,action:'whatsapp.connected',entity_type:'whatsapp'});return {ok:true,displayPhone:info.display_phone_number||null};
 }));
 // What the connection is really doing: a live check with WhatsApp, and what has arrived and failed lately. The token is never returned.
 app.post('/api/whatsapp/channel/check',...ws,sensitive,run('check your WhatsApp connection')(async(req,res)=>{
  if(!manager(req))return {ok:false,code:'TEAM_ADMIN_REQUIRED'};const W=req.activeWorkspaceId;const {data:ch,error}=await adminDb.from('wsm_whatsapp_channels').select('*').eq('workspace_id',W).maybeSingle();if(error)throw error;if(!ch)return {ok:false,code:'WHATSAPP_NOT_CONNECTED'};
  let accepted=false;try{await providerJson(`${graph()}/${ch.phone_number_id}?fields=display_phone_number`,{headers:{Authorization:`Bearer ${unseal(ch.token_cipher)}`},signal:AbortSignal.timeout(20000)});accepted=true;}catch(err){log('warn','whatsapp_check_failed',{requestId:req.id,error:err});}
  const last=async(dir,extra=q=>q)=>{const {data,error}=await extra(adminDb.from('messages').select('created_at,error_detail').eq('workspace_id',W).eq('direction',dir)).order('created_at',{ascending:false}).limit(1);if(error)throw error;return data[0]||null;};
  const [received,sent,failed]=await Promise.all([last('inbound'),last('outbound'),last('outbound',q=>q.eq('delivery_status','failed'))]);
  return {ok:true,accepted,sendingOpen:whatsappSendingOn(),connectedAt:ch.created_at,lastReceived:received?.created_at||null,lastSent:sent?.created_at||null,lastFailed:failed?{at:failed.created_at,why:failed.error_detail}:null};
 }));
 app.delete('/api/whatsapp/channel',...ws,run('disconnect this number')(async req=>{if(!manager(req))return {ok:false,code:'TEAM_ADMIN_REQUIRED'};const {error}=await adminDb.from('wsm_whatsapp_channels').delete().eq('workspace_id',req.activeWorkspaceId);if(error)throw error;await adminDb.from('audit_events').insert({workspace_id:req.activeWorkspaceId,actor_user_id:req.user.id,action:'whatsapp.disconnected',entity_type:'whatsapp'});return {ok:true};}));
 const send=async(req,res)=>{
  if(!whatsappSendingOn())return safe(res,503,'WHATSAPP_SENDING_DISABLED',SENDING_OFF);
  const p=check(res,z.object({contactId:uuid,text:text(4096,1),template:opt(z.string().regex(/^[a-z0-9_]{1,512}$/)),key:z.string().max(80).optional()}),req.body);if(!p)return;
  let m;try{m=await rpc('wsm_prepare_whatsapp',{...scope(req),p_contact:p.contactId,p_body:p.text,p_template:p.template||null,p_key:p.key||crypto.randomUUID()});}catch(err){return down(req,res,'send this message',err);}
  if(!m.ok)return refuse(res,m);if(m.duplicate)return res.json({sent:true,duplicate:true,messageId:m.message_id,status:m.status});
  const done=async change=>{const {error}=await adminDb.from('messages').update({...change,status_at:new Date().toISOString()}).eq('id',m.message_id);if(error)log('error','message_status_not_saved',{requestId:req.id,error:error.code});};
  try{
   const body={messaging_product:'whatsapp',recipient_type:'individual',to:m.to,...(p.template?{type:'template',template:{name:p.template,language:{code:m.language||'en'}}}:{type:'text',text:{preview_url:false,body:p.text}})};
   const r=await providerJson(`${graph()}/${m.phone_number_id}/messages`,{method:'POST',headers:{Authorization:`Bearer ${unseal(m.token_cipher)}`,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});
   await done({provider_message_id:r.messages?.[0]?.id||null,delivery_status:'accepted'});return res.json({sent:true,messageId:m.message_id,status:'accepted'});
  }catch(err){
   const unsure=['TimeoutError','AbortError'].includes(err?.name);log('error','whatsapp_send_failed',{requestId:req.id,error:err});
   await done({delivery_status:unsure?'unknown':'failed',error_detail:unsure?'WhatsApp did not answer in time.':'WhatsApp did not accept the message.'});
   return unsure?safe(res,504,'WHATSAPP_NO_ANSWER','WhatsApp did not answer in time. The message may still have been sent, so check before you send it again.'):safe(res,502,'WHATSAPP_SEND_FAILED','WhatsApp did not accept the message. It was not sent.');
  }
 };
 app.post('/api/integrations/whatsapp/send',...ws,limits.whatsapp,send);
 app.get('/api/inbox',...ws,run('load your inbox')(req=>userRpc(req,'wsm_inbox',{p_workspace:req.activeWorkspaceId,p_q:String(req.query.q||'').slice(0,100)||null,p_limit:50,p_offset:Math.max(parseInt(req.query.offset)||0,0),p_assigned:req.query.mine==='1'?req.user.id:null})));
 app.get('/api/inbox/:id',...ws,run('open this conversation')(async(req,res)=>{
  if(!uuid.safeParse(req.params.id).success)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;let q=req.db.from('messages').select('id,direction,message_type,body,delivery_status,error_detail,sent_by,created_at').eq('workspace_id',req.activeWorkspaceId).eq('conversation_id',req.params.id).order('created_at',{ascending:false}).limit(50);
  if(req.query.before&&Number.isFinite(Date.parse(req.query.before)))q=q.lt('created_at',new Date(req.query.before).toISOString());
  const [c,m]=await Promise.all([req.db.from('conversations').select('*').eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).maybeSingle(),q]);if(c.error||m.error)throw c.error||m.error;if(!c.data)return safe(res,404,'NOT_FOUND','Record not found.'),undefined;
  const {data:contact}=await req.db.from('contacts').select('id,name,phone_e164,consent_status').eq('id',c.data.contact_id).maybeSingle();
  return {conversation:c.data,contact,messages:m.data.reverse(),replyWindowOpen:Boolean(c.data.last_inbound_at)&&Date.now()-Date.parse(c.data.last_inbound_at)<864e5};
 }));
 app.patch('/api/inbox/:id',...ws,run('update this conversation')(async(req,res)=>{const p=check(res,z.object({status:z.enum(['open','closed']).optional(),assigned_to:opt(uuid),read:z.literal(true).optional()}),req.body);if(!p)return;const {read,...change}=p;if(read)change.unread_count=0;if(!Object.keys(change).length)return safe(res,400,'EMPTY_UPDATE','Provide a field to update.'),undefined;const {data,error}=await req.db.from('conversations').update(change).eq('workspace_id',req.activeWorkspaceId).eq('id',req.params.id).select('id').maybeSingle();if(error)return saveFailed(req,res,error,'change conversations'),undefined;return data?{ok:true}:(await notChanged(req,res,'conversations',req.params.id,'change conversations'),undefined);}));
 // Everything is saved before WhatsApp gets its answer. If saving fails WhatsApp is told to send again; repeats are recognised by message ID.
 async function receiveWhatsapp(req,res,payload){
  let saved=0,ignored=0;const at=v=>Number(v)>0?new Date(Number(v)*1000).toISOString():new Date().toISOString();
  const body=m=>m.text?.body??m.button?.text??m.interactive?.button_reply?.title??m.interactive?.list_reply?.title??[`[${m.type||'message'}]`,m[m.type]?.caption].filter(Boolean).join(' ');
  try{for(const entry of [payload.entry].flat().filter(Boolean))for(const change of [entry.changes].flat().filter(Boolean)){if(change.field!=='messages')continue;const v=change.value||{},number=String(v.metadata?.phone_number_id||''),names=new Map((v.contacts||[]).map(c=>[c.wa_id,c.profile?.name]));
    for(const m of v.messages||[]){const r=await rpc('wsm_receive_whatsapp',{p_number_id:number,p_message_id:String(m.id||''),p_from:String(m.from||'').replace(/\D/g,''),p_name:names.get(m.from)||null,p_type:String(m.type||'text'),p_body:body(m),p_at:at(m.timestamp)});r.saved?saved++:ignored++;if(r.code)log('warn','whatsapp_message_ignored',{requestId:req.id,code:r.code});}
    for(const s of v.statuses||[]){const r=await rpc('wsm_whatsapp_status',{p_number_id:number,p_message_id:String(s.id||''),p_status:String(s.status||''),p_at:at(s.timestamp),p_error:s.errors?.[0]?.title||null});r.saved?saved++:ignored++;}}
   return res.status(200).json({received:true,saved,ignored});
  }catch(err){log('error','whatsapp_webhook_failed',{requestId:req.id,error:err.reason||err});return safe(res,503,'WEBHOOK_RETRY','Please send this again.');}
 }

 // Academy: lesson text and answers stay on the server, so a locked lesson cannot be read from the page.
 const meta=({n,title,summary,minutes,tier})=>({n,title,summary,minutes,tier});
 app.get('/api/academy',...ws,run('load the Academy')(async req=>{const [tier,p]=await Promise.all([rpc('wsm_workspace_tier',{p_workspace:req.activeWorkspaceId}),req.db.from('academy_progress').select('lesson,score,completed_at').eq('user_id',req.user.id)]);if(p.error)throw p.error;return {tier:Number(tier),lessons:LESSONS.map(l=>({...meta(l),locked:Number(tier)<l.tier})),progress:p.data};}));
 const lesson=async(req,res)=>{const l=LESSONS.find(i=>i.n===req.params.n);if(!l){safe(res,404,'LESSON_NOT_FOUND','Lesson not found.');return null;}if(Number(await rpc('wsm_workspace_tier',{p_workspace:req.activeWorkspaceId}))<l.tier){safe(res,403,'PLAN_UPGRADE_REQUIRED','This lesson is included with a higher plan.');return null;}return l;};
 app.get('/api/academy/:n',...ws,run('open this lesson')(async(req,res)=>{const l=await lesson(req,res);return l?{...meta(l),sections:l.sections,exercise:l.exercise,quiz:l.quiz.map(({q,options})=>({q,options}))}:undefined;}));
 app.post('/api/academy/:n',...ws,run('mark this lesson')(async(req,res)=>{const l=await lesson(req,res);if(!l)return;const a=check(res,z.object({answers:z.array(z.number().int().min(0).max(9)).length(l.quiz.length)}),req.body);if(!a)return;const right=l.quiz.map((q,i)=>q.answer===a.answers[i]),score=Math.round(right.filter(Boolean).length/right.length*100),passed=score>=60;
  if(passed){const {data:old}=await adminDb.from('academy_progress').select('score').eq('user_id',req.user.id).eq('lesson',l.n).maybeSingle();if(!old||old.score<score){const {error}=await adminDb.from('academy_progress').upsert({user_id:req.user.id,lesson:l.n,score,completed_at:new Date().toISOString()},{onConflict:'user_id,lesson'});if(error)throw error;}}return {score,passed,right,why:l.quiz.map(q=>q.why)};}));

 // Public shop page. Plain HTML, no scripts, nothing private.
 app.get('/shop/:slug',shop,async(req,res)=>{
  const slug=String(req.params.slug).toLowerCase(),page=(status,title,body)=>res.status(status).set('Cache-Control','public, max-age=60').type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${html(title)}</title><link rel="stylesheet" href="/shop.css"></head><body><main>${body}</main></body></html>`);
  if(!/^[a-z0-9-]{3,40}$/.test(slug))return page(404,'Shop not found','<h1>Shop not found</h1>');
  let s;try{s=await rpc('wsm_store',{p_slug:slug});}catch(err){log('error','shop_unavailable',{requestId:req.id,error:err.reason||err});return page(503,'Please try again','<h1>Please try again shortly</h1>');}
  if(!s)return page(404,'Shop not found','<h1>Shop not found</h1><p>Check the address, or ask the business for a new link.</p>');
  const price=p=>{try{return new Intl.NumberFormat('en',{style:'currency',currency:p.currency}).format(p.price)}catch{return `${p.currency} ${p.price}`}},link=p=>`https://wa.me/${s.phone}?text=${encodeURIComponent(`Hello ${s.name}, I would like to order: ${p.name} (${price(p)})`)}`;
  return page(200,s.name,`<header><h1>${html(s.name)}</h1>${s.intro?`<p>${html(s.intro)}</p>`:''}</header>${s.products.length?`<ul class="products">${s.products.map(p=>`<li><h2>${html(p.name)}</h2>${p.description?`<p>${html(p.description)}</p>`:''}<strong>${html(price(p))}</strong>${!p.available?'<span class="out">Out of stock</span>':s.phone?`<a href="${html(link(p))}" rel="noopener">Order on WhatsApp</a>`:''}</li>`).join('')}</ul>`:'<p>No products are listed yet.</p>'}<section class="ask"><h2>Ask ${html(s.name)}</h2><form method="post" action="/shop/${html(slug)}/enquiry"><label>Your name<input name="name" required maxlength="160" autocomplete="name"></label><label>Phone, with country code<input name="phone" type="tel" maxlength="40" autocomplete="tel"></label><label>Or email<input name="email" type="email" maxlength="200" autocomplete="email"></label><label>Your question<textarea name="message" required maxlength="2000" rows="4"></textarea></label><label class="tick"><input type="checkbox" name="consent" value="yes"> ${html(s.name)} may send me messages. I can stop them at any time.</label><label class="gone" aria-hidden="true">Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label><button>Send</button></form><p class="small">Your details go only to ${html(s.name)}, so that they can answer you.</p></section><footer>Orders are agreed directly with ${html(s.name)}. No payment is taken on this page.</footer>`);
 });

 app.post('/shop/:slug/enquiry',rateLimit({name:'enquiries',max:5,windowMs:600000,key:clientIp}),express.urlencoded({extended:false,limit:'20kb'}),async(req,res)=>{
  const slug=String(req.params.slug).toLowerCase(),b=req.body||{},page=(status,title,line)=>res.status(status).set('Cache-Control','no-store').type('html').send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${html(title)}</title><link rel="stylesheet" href="/shop.css"></head><body><main><h1>${html(title)}</h1><p>${html(line)}</p><p><a href="/shop/${encodeURIComponent(slug)}">Back to the shop</a></p></main></body></html>`);
  if(!/^[a-z0-9-]{3,40}$/.test(slug))return page(404,'Shop not found','Check the address.');
  if(b.website)return page(200,'Thank you','Your question was sent.');// Only robots fill the hidden box.
  const p=z.object({name:text(160,1),phone:z.string().max(40).optional(),email:z.union([z.literal(''),z.string().trim().email().max(200)]).optional(),message:text(2000,1)}).safeParse(b);if(!p.success)return page(422,'Please check your details','Give your name, a question, and a phone number or email address.');
  try{const r=await rpc('wsm_capture_enquiry',{p_slug:slug,p_name:p.data.name,p_phone:p.data.phone||null,p_email:p.data.email||null,p_message:p.data.message,p_consent:b.consent==='yes'});
   if(r.ok)return page(200,'Thank you','Your question was sent. The business will contact you.');
   return r.code==='CONTACT_DETAILS_NEEDED'?page(422,'How can they reach you?','Go back and add a phone number with its country code, or an email address.'):r.code==='SHOP_NOT_FOUND'?page(404,'Shop not found','Check the address.'):page(503,'Not sent','This shop cannot take more questions just now. Please contact the business another way.');
  }catch(err){log('error','enquiry_failed',{requestId:req.id,error:err.reason||err});return page(503,'Not sent','Something went wrong. Please try again shortly.');}
 });

 // Accounts and data. Destructive steps need the password again within the last five minutes, proved by the sign-in token itself.
 const freshSignIn=(req,res,next)=>{const now=Date.now()/1000,ok=[tokenClaims(req.token).amr].flat().some(m=>Number(m?.timestamp)>now-300);return ok?next():safe(res,403,'CONFIRM_PASSWORD','For your safety, confirm your password again to do this.');};
 const EXPORT=['contacts','contact_fields','contact_segments','pipeline_stages','record_notes','opportunities','tasks','products','message_templates','orders','order_items','wsm_payments','stock_movements','wsm_documents','support_tickets','ticket_replies','conversations','messages','automation_rules','wsm_team_collaboration','workspace_members','audit_events'];
 app.get('/api/workspaces/export',...ws,heavy,async(req,res)=>{
  if(req.workspaceRole!=='owner'&&req.workspaceRole!=='data_protection')return safe(res,403,'OWNER_REQUIRED','Only a workspace owner or the data protection role can export everything.');let started=false;
  try{for(const [i,t] of EXPORT.entries()){let first=true;for(let from=0;;){const {data,error}=await req.db.from(t).select('*').eq('workspace_id',req.activeWorkspaceId).order({workspace_members:'user_id',pipeline_stages:'code'}[t]||'id',{ascending:true}).range(from,from+999);if(error)throw error;
     if(!started){started=true;res.set('Content-Type','application/json');res.set('Content-Disposition','attachment; filename="wsm-workspace-export.json"');res.write(`{"exported_at":${JSON.stringify(new Date().toISOString())},"workspace_id":${JSON.stringify(req.activeWorkspaceId)}`);}
     if(first)res.write(`,${JSON.stringify(t)}:[`);if(data.length)res.write((from?',':'')+data.map(r=>JSON.stringify(r)).join(','));first=false;if(!data.length)break;from+=data.length;}res.write(']');}
   await adminDb.from('audit_events').insert({workspace_id:req.activeWorkspaceId,actor_user_id:req.user.id,action:'workspace.exported',entity_type:'workspace'});res.end('}');
  }catch(err){if(started){log('error','export_interrupted',{requestId:req.id,error:err.code||err});return res.destroy();}return down(req,res,'export this workspace',err);}
 });
 app.get('/api/account/export',auth,heavy,run('export your account')(async(req,res)=>{const own=(t,k='user_id')=>req.db.from(t).select('*').eq(k,req.user.id);const [m,p,a]=await Promise.all([own('workspace_members'),own('user_preferences'),own('academy_progress')]);for(const r of [m,p,a])if(r.error)throw r.error;const {data:orders,error}=await adminDb.from('wsm_billing_orders').select('reference,line,product_code,terms,invoice_no,live,amount_kobo,refunded_kobo,currency,status,paid_at,created_at').eq('user_id',req.user.id);if(error)throw error;const mine=(t,k)=>adminDb.from(t).select('*').eq(k,req.user.id).limit(1000),web=await Promise.all([rpc('com_library',{p_user:req.user.id}),rpc('com_affiliate',{p_user:req.user.id}),mine('com_advertisers','user_id'),mine('site_campaigns','advertiser_user_id'),mine('site_businesses','owner_user_id'),mine('com_downloads','user_id')]);for(const r of web.slice(2))if(r.error)throw r.error;res.set('Content-Disposition','attachment; filename="wsm-account-export.json"');return {exported_at:new Date().toISOString(),account:{id:req.user.id,email:req.user.email,name:req.user.user_metadata?.full_name||null,created_at:req.user.created_at},memberships:m.data,preferences:p.data,academy:a.data,payments:orders,website:{access:web[0].access,courses:web[0].courses.filter(c=>c.done),affiliate:web[1],advertiser:web[2].data[0]||null,campaigns:web[3].data.map(({checked_note,...c})=>c),listing:web[4].data[0]||null,downloads:web[5].data}};}));
 app.get('/api/account/check',auth,run('check your account')(req=>rpc('wsm_account_check',{p_user:req.user.id})));
 app.post('/api/workspaces/delete',...ws,sensitive,freshSignIn,run('delete this workspace')(req=>rpc('wsm_delete_workspace',{...scope(req),p_name:String(req.body?.name||'')})));
 app.post('/api/account/delete',auth,sensitive,freshSignIn,run('close your account')(async(req,res)=>{
  if(req.body?.confirm!=='DELETE')return safe(res,422,'CONFIRM_REQUIRED','Type DELETE to close your account.'),undefined;const r=await rpc('wsm_prepare_account_deletion',{p_user:req.user.id});if(!r.ok)return r;
  const {error}=await adminDb.auth.admin.deleteUser(req.user.id);if(error)throw error;x.forgetToken(req.tokenKey);return {ok:true};
 }));
 app.get('/api/admin/overview',auth,requirePlatformAdmin,run('load the platform overview')(()=>rpc('wsm_platform_overview',{})));
 return {receiveWhatsapp};
}
