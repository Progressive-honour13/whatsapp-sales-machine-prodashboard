// Loaded before the server in tests. Every call to an outside provider is recorded and answered locally.
import fs from 'node:fs';const real=globalThis.fetch;
globalThis.fetch=async(input,init={})=>{
 const url=String(input?.url||input);if(/^http:\/\/127\.0\.0\.1/.test(url))return real(input,init);
 fs.appendFileSync(process.env.MOCK_LOG,JSON.stringify({url,method:init.method||'GET'})+'\n');
 const ok=b=>new Response(JSON.stringify(b),{status:200,headers:{'content-type':'application/json'}});
 if(url.includes('graph.facebook.com'))return ok({messages:[{id:'wamid.TEST'}]});
 if(url.includes('paystack.co/transaction/initialize'))return ok({status:true,data:{authorization_url:'https://checkout.example.test/x',reference:'ref-test-1'}});
 if(url.includes('chat/completions'))return ok({choices:[{message:{content:'Draft text'}}],model:'mock'});
 if(url.includes('tinyfish'))return ok({results:[]});
 return new Response('{}',{status:500});
};
