// Loaded before the server in tests. Every call to an outside provider is recorded and answered locally. No real payment can happen.
import fs from 'node:fs';const real=globalThis.fetch,started={};
const state=()=>{try{return JSON.parse(fs.readFileSync(process.env.MOCK_LOG+'.state','utf8'))}catch{return {}}};
globalThis.fetch=async(input,init={})=>{
 const url=String(input?.url||input);if(/^http:\/\/127\.0\.0\.1/.test(url))return real(input,init);
 let body;try{body=JSON.parse(init.body)}catch{}
 const s=state(),ok=(b,status=200)=>new Response(JSON.stringify(b),{status,headers:{'content-type':'application/json'}});
 fs.appendFileSync(process.env.MOCK_LOG,JSON.stringify({url,method:init.method||'GET',body:url.includes('paystack')?body:undefined})+'\n');
 if(url.includes('graph.facebook.com'))return ok({messages:[{id:'wamid.TEST'}]});
 if(url.includes('paystack.co')&&s.paystackDown)return ok({status:false,message:'down'},503);
 if(url.includes('paystack.co/transaction/initialize')){started[body.reference]=body;return ok({status:true,data:{authorization_url:'https://checkout.example.test/'+body.reference,reference:body.reference}});}
 if(url.includes('paystack.co/transaction/verify/')){const ref=decodeURIComponent(url.split('/').pop()),o=started[ref],x=s.tx?.[ref];if(!o&&!x)return ok({status:false,message:'Transaction reference not found'},404);
  return ok({status:true,data:{reference:ref,status:'success',amount:o?.amount,currency:'NGN',paid_at:new Date().toISOString(),created_at:new Date().toISOString(),customer:{email:o?.email},metadata:o?.metadata,...x}});}
 if(url.includes('chat/completions'))return s.aiDown?ok({error:{message:'down'}},500):ok({choices:[{message:{content:'Draft text'}}],model:'mock'});
 if(url.includes('tinyfish'))return ok({results:[]});
 return new Response('{}',{status:500});
};
