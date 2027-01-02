// Loaded before the server in tests. Every call to an outside provider is recorded and answered locally. No real payment can happen.
import fs from 'node:fs';const real=globalThis.fetch,started={};
const state=()=>{try{return JSON.parse(fs.readFileSync(process.env.MOCK_LOG+'.state','utf8'))}catch{return {}}};
globalThis.fetch=async(input,init={})=>{
 const url=String(input?.url||input);if(/^http:\/\/127\.0\.0\.1/.test(url))return real(input,init);
 // The hosted test site uses the real free AI service, with the owner's key, and the owner's own mail script. Everything else stays local.
 if(process.env.MOCK_REAL==='ai-mail'&&(/^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/[0-9a-f]{32}\/ai\/v1\/chat\/completions$/.test(url)||process.env.MOCK_WEB==='real'&&/^https:\/\/api\.(search|fetch)\.tinyfish\.ai(\/|\?|$)/.test(url)||/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)))return real(input,init);
 if(process.env.MOCK_PAYSTACK==='off'&&/^https:\/\/api\.paystack\.co\//.test(url)&&/^sk_test_/.test(process.env.PAYSTACK_SECRET_KEY||''))return real(input,init);// Only the owner's own check with a test key: dev/paystack-verify.mjs
 let body;try{body=JSON.parse(init.body)}catch{}
 const s=state(),ok=(b,status=200)=>new Response(JSON.stringify(b),{status,headers:{'content-type':'application/json'}});
 fs.appendFileSync(process.env.MOCK_LOG,JSON.stringify({url,method:init.method||'GET',body:/paystack|facebook|resend|chat\/completions/.test(url)?body:undefined,auth:url.includes('facebook')?init.headers?.Authorization:undefined})+'\n');
 if(url.includes('api.resend.com')){if(s.mailDown)return ok({message:'down'},s.mailDown);return ok({id:'mail-'+init.headers['Idempotency-Key']})}
 if(url.includes('graph.facebook.com')){if(s.waSlow)throw Object.assign(new Error('timeout'),{name:'TimeoutError'});if(s.waDown)return ok({error:{message:'refused'}},400);return ok(/fields=/.test(url)?{display_phone_number:'+234 800 000 0000',verified_name:'Test'}:{messages:[{id:'wamid.'+Math.random().toString(36).slice(2)}]});}
 if(url.includes('paystack.co')&&s.paystackDown)return ok({status:false,message:'down'},503);
 if(url.includes('paystack.co/transaction/initialize')){started[body.reference]=body;return ok({status:true,data:{authorization_url:(process.env.MOCK_PAY_URL||'https://checkout.example.test/')+body.reference,reference:body.reference}});}
 if(url.includes('paystack.co/transaction/verify/')){const ref=decodeURIComponent(url.split('/').pop()),o=started[ref],x=s.tx?.[ref];if(!o&&!x)return ok({status:false,message:'Transaction reference not found'},404);if(process.env.MOCK_PAY_URL&&!x)return ok({status:true,data:{reference:ref,status:'abandoned',amount:o?.amount,currency:'NGN'}});
  return ok({status:true,data:{reference:ref,status:'success',amount:o?.amount,currency:'NGN',paid_at:new Date().toISOString(),created_at:new Date().toISOString(),customer:{email:o?.email},metadata:o?.metadata,...x}});}
 if(url.includes('chat/completions'))return s.aiSpent?ok({success:false,errors:[{code:4006,message:'you have used up your daily free allocation of 10,000 neurons'}]},429):s.aiKey?ok({success:false,errors:[{code:10000,message:'Authentication error for token abc123secret'}]},401):s.aiEmpty?ok({choices:[{message:{content:''}}]}):s.aiLimit?ok({error:{message:'Your free token allowance has been reached.'}},429):s.aiNoModel&&JSON.parse(init.body||'{}').model!=='default'?ok({error:{message:'model not found'}},404):s.aiDown?ok({error:{message:'down'}},500):ok({choices:[{message:{content:process.env.MOCK_AI_TEXT||'Draft text'}}],model:'mock'});
 if(url.includes('tinyfish')){if(s.webStatus)return ok({error:{message:'x'}},s.webStatus);return ok(s.web||{results:[]})}
 return new Response('{}',{status:500});
};
