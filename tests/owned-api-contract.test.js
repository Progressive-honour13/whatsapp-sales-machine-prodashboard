import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const spec=JSON.parse(fs.readFileSync(new URL('../public/openapi.json',import.meta.url),'utf8'));
const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');

test('owned WSM API contract is valid OpenAPI 3.1 JSON',()=>{
 assert.equal(spec.openapi,'3.1.0');
 assert.equal(spec.info.title,'WhatsApp Sales Machine Pro API');
 assert.ok(spec.paths && Object.keys(spec.paths).length>=20);
});

test('contract endpoint is exposed by backend',()=>{
 assert.match(server,/app\.get\('\/api\/openapi\.json'/);
 assert.match(server,/public','openapi\.json/);
});

test('critical routes are documented',()=>{
 for(const route of ['/api/health','/api/me','/api/data/{table}','/api/wallet','/api/wallet/send','/api/integrations/ai/status','/api/integrations/whatsapp/send','/api/billing/status']){
  assert.ok(spec.paths[route],`missing documented route: ${route}`);
 }
});

test('private API routes declare bearer authentication',()=>{
 for(const route of ['/api/me','/api/data/{table}','/api/wallet','/api/wallet/send','/api/integrations/ai/status']){
  const methods=Object.values(spec.paths[route]);
  assert.ok(methods.some(m=>m.security?.some(s=>s.bearerAuth)),`missing bearer auth: ${route}`);
 }
});

test('API documentation states config presence is not live verification',()=>{
 assert.match(spec.info.description,/does not imply every integration is configured or live-tested/i);
});
