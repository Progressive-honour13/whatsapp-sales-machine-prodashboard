import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=(p)=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('0.9.44 exposes DeepSeek connection test to Free users',()=>{const app=read('app.js');assert.doesNotMatch(app,/aiLocked/);assert.match(app,/Test DeepSeek connection/);});
test('0.9.44 accurately describes free trial access for AI, TinyFish and WhatsApp',()=>{const app=read('app.js');assert.match(app,/Free accounts can test AI drafting, TinyFish Search\/Fetch and WhatsApp Business without a WSM PRO subscription/);assert.match(app,/AI drafting is available to all WSM users for testing/);});
test('0.9.44 keeps provider configuration and WhatsApp consent checks',()=>{const server=read('server.js');assert.match(server,/TINYFISH_API_KEY/);assert.match(server,/DEEPSEEK_API_KEY/);assert.match(server,/contact\.consent_status!=='opted_in'/);});
