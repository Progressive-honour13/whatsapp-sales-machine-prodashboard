import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const server=fs.readFileSync(new URL('./server.js',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('./public/app.js',import.meta.url),'utf8');
test('LLM7 is registered as primary with DeepSeek fallback',()=>{
 assert.match(server,/const AI_PROVIDERS=\{llm7:requestLLM7,deepseek:requestDeepSeek\}/);
 assert.match(server,/AI_PRIMARY_PROVIDER\|\|'llm7'/);
 assert.match(server,/AI_PROVIDER_ORDER\|\|'llm7,deepseek'/);
});
test('LLM7 endpoint, model and server-side key are configurable',()=>{
 assert.match(server,/LLM7_BASE_URL\|\|'https:\/\/api\.llm7\.io\/v1'/);
 assert.match(server,/LLM7_MODEL\|\|'gemini-3-flash'/);
 assert.match(server,/process\.env\.LLM7_API_KEY/);
 assert.match(server,/url\.protocol!=='https:'/);
});
test('provider status and test cover LLM7 and DeepSeek',()=>{
 assert.match(server,/app\.get\('\/api\/integrations\/ai\/status'/);
 assert.match(server,/app\.post\('\/api\/integrations\/ai\/test'/);
 assert.match(server,/for\(const provider of Object\.keys\(AI_PROVIDERS\)\)/);
});
test('frontend labels LLM7 primary and DeepSeek fallback and preserves TinyFish',()=>{
 assert.match(app,/LLM7 AI gateway/);
 assert.match(app,/DeepSeek · Fallback/);
 assert.match(app,/TinyFish remains separate for web Search and Fetch/);
});
