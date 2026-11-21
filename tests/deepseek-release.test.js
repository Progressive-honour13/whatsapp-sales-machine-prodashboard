import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
test('AI gateway uses LLM7 primary and DeepSeek fallback with server-side credentials',()=>{
 assert.match(server,/AI_PROVIDERS=\{llm7:requestLLM7,deepseek:requestDeepSeek\}/);
 assert.match(server,/LLM7_API_KEY/);assert.match(server,/DEEPSEEK_API_KEY/);
 assert.match(server,/AI_PRIMARY_PROVIDER\|\|'llm7'/);assert.match(server,/AI_PROVIDER_ORDER\|\|'llm7,deepseek'/);
 assert.match(server,/function generateWithGateway\(/);assert.match(server,/function testAIProviders\(/);
 assert.doesNotMatch(fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8'),/LLM7_API_KEY|DEEPSEEK_API_KEY/);
});
test('AI settings accurately explain LLM7 primary, DeepSeek fallback and separate TinyFish',()=>{
 assert.match(app,/LLM7 AI gateway/);assert.match(app,/LLM7 AI · Primary/);assert.match(app,/DeepSeek · Fallback/);
 assert.match(app,/TinyFish remains separate for web Search and Fetch/);assert.match(app,/data-action="ai-test"/);
});
test('feature-wide motion honours reduced-motion accessibility',()=>{assert.match(app,/feature-motion-surface/);assert.match(css,/wsmFeatureGlow/);assert.match(css,/prefers-reduced-motion:reduce/);});
