import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('AI provider diagnostics are available without WSM subscription gating',()=>{
 const app=read('public/app.js');assert.doesNotMatch(app,/aiLocked/);assert.match(app,/Test AI providers/);assert.match(app,/data-action="ai-test"/);
});
test('trial messaging accurately describes AI, TinyFish and WhatsApp test access',()=>{
 const app=read('public/app.js');assert.match(app,/Free accounts can test AI drafting, TinyFish Search\/Fetch and WhatsApp Business without a WSM PRO subscription/);assert.match(app,/AI drafting is available to all WSM users for testing/);
});
test('provider configuration is server-side and WhatsApp send checks consent',()=>{
 const server=read('server.js');assert.match(server,/TINYFISH_API_KEY/);assert.match(server,/DEEPSEEK_API_KEY/);assert.match(server,/LLM7_API_KEY/);assert.match(server,/contact\.consent_status!=='opted_in'/);
});
