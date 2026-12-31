// The hosted staging door: nobody passes without the code, real keys are refused, and the stand-in database is never reachable from outside.
import test from 'node:test';import assert from 'node:assert/strict';import http from 'node:http';import {spawnSync} from 'node:child_process';import fs from 'node:fs';
import {openFront} from '../../dev/test-site/hosted.mjs';
const listen=f=>new Promise(r=>{const s=http.createServer(f).listen(0,'127.0.0.1',()=>r(s))}),CODE='a-code-for-this-test-only';
const settings=env=>spawnSync(process.execPath,['--input-type=module','-e',`const {settings}=await import(${JSON.stringify(new URL('../../dev/test-site/hosted.mjs',import.meta.url).href)});console.log('STARTED '+settings().origin)`],{env:{PATH:process.env.PATH,...env},encoding:'utf8'});
test('staging refuses to start without a strong code or beside a real key',()=>{
 const good={STAGING_ACCESS_CODE:CODE,RENDER_EXTERNAL_URL:'https://staging.example'};assert.match(settings(good).stdout,/STARTED https:\/\/staging\.example/);
 for(const bad of [{...good,STAGING_ACCESS_CODE:'short'},{...good,RENDER_EXTERNAL_URL:''},...['SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','DATABASE_URL','PAYSTACK_SECRET_KEY','META_APP_SECRET','RESEND_API_KEY'].map(k=>({...good,[k]:'value-that-must-not-be-printed'}))]){const r=settings(bad);assert.equal(r.status,1);assert.doesNotMatch(r.stdout+r.stderr,/STARTED|must-not-be-printed/)}
});
test('the staging door',async t=>{
 const seen=[],part=n=>listen((q,r)=>{seen.push([n,q.method,q.url,q.headers.cookie]);r.setHeader('access-control-allow-origin','*');r.end(n)}),site=await part('site'),desk=await part('desk'),auth=await part('auth'),port=s=>s.address().port;
 const free=await listen(()=>{}),own=port(free);await new Promise(r=>free.close(r));const S=`http://127.0.0.1:${own}`,crypto=await import('node:crypto'),mac=x=>crypto.createHmac('sha256',CODE).update(x).digest('base64url');
 const front=await openFront({code:CODE,origin:S,mac,port:own},{site:port(site),desk:port(desk),auth:port(auth)});t.after(()=>{for(const s of [front,site,desk,auth]){s.closeAllConnections();s.close()}});
 const get=(u,o={})=>fetch(S+u,{redirect:'manual',...o});
 for(const u of ['/','/app','/admin','/config.js','/api/bootstrap','/api/healthy','/auth/v1/token','/rest/v1/orders','/test/','/test','/api/health/../bootstrap'])assert.equal((await get(u)).status,401,u);
 assert.equal((await get('/api/webhooks/paystack',{method:'POST',body:'{}'})).status,401);assert.deepEqual(seen,[],'nothing reached the parts inside');
 assert.equal((await get('/api/health')).status,200);
 const enter=code=>get('/test/enter',{method:'POST',body:new URLSearchParams({code})});assert.equal((await enter('wrong')).status,401);assert.equal((await get('/app',{headers:{cookie:'wsm_door=guess'}})).status,401);
 const ok=await enter(CODE);assert.equal(ok.status,303);const cookie=ok.headers.get('set-cookie');assert.match(cookie,/HttpOnly; SameSite=Lax/);assert.ok(!cookie.includes(CODE));const headers={cookie:cookie.split(';')[0]};
 assert.equal(await (await get('/app',{headers})).text(),'site');assert.equal(await (await get('/test/',{headers})).text(),'desk');const a=await get('/auth/v1/token',{headers});assert.equal(await a.text(),'auth');assert.equal(a.headers.get('access-control-allow-origin'),null);assert.match(a.headers.get('x-robots-tag'),/noindex/);
 for(const u of ['/rest/v1/orders','/rest/v1/rpc/x','/auth/v1/admin/users','/auth/v1/admin'])assert.equal((await get(u,{headers})).status,404,u);
 assert.ok(seen.every(x=>x[3]===undefined),'the pass is not handed on');assert.match(await (await get('/config.js',{headers})).text(),new RegExp(`"supabaseUrl":"${S}"`));assert.match(await (await get('/config.js',{headers})).text(),/"testMail":"\/test\/#mail"/);
 for(let i=0;i<9;i++)await enter('wrong');assert.equal((await enter(CODE)).status,429,'guessing is slowed down');
});
test('with a Paystack test key the door lets in Paystack notices only; everything else stays shut',async t=>{
 const seen=[],site=await listen((q,r)=>{seen.push([q.method,q.url]);r.end('site')}),other=await listen((q,r)=>{seen.push(['other',q.url]);r.end('other')}),free=await listen(()=>{}),own=free.address().port;await new Promise(r=>free.close(r));const S=`http://127.0.0.1:${own}`;
 const front=await openFront({code:CODE,origin:S,mac:x=>'m'+x,port:own,paystackTest:'sk_test_'+'a'.repeat(24)},{site:site.address().port,desk:other.address().port,auth:other.address().port});t.after(()=>{for(const s of [front,site,other]){s.closeAllConnections();s.close()}});
 const status=async(u,method='POST')=>(await fetch(S+u,{method,redirect:'manual',...(method==='POST'?{body:'{}'}:{})})).status;
 assert.equal(await status('/api/webhooks/paystack?x=1'),200);assert.deepEqual(seen,[['POST','/api/webhooks/paystack']]);
 for(const u of ['/api/webhooks/paystack/','/api/webhooks/whatsapp','/api/billing/verify','/api/webhooks/paystack/../../billing/verify'])assert.equal(await status(u),401,u);assert.equal(await status('/api/webhooks/paystack','GET'),401);assert.equal(seen.length,1);
});
test('the Render file creates one free, separate staging service and holds no secret',()=>{
 const y=fs.readFileSync(new URL('../../render.yaml',import.meta.url),'utf8');assert.equal((y.match(/- type:/g)||[]).length,1);for(const l of ['name: wsm-pro-staging','plan: free','branch: dev/global-saas','autoDeployTrigger: "off"','generateValue: true'])assert.ok(y.includes(l),l);assert.doesNotMatch(y,/databases:|SUPABASE|PAYSTACK_SECRET_KEY:|disk:/);
});
