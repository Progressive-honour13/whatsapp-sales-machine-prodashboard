import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
test('temporary verification mode is opt-in and defaults off',()=>{
 assert.match(server,/process\.env\.WSM_TEST_MODE\|\|''/);
 assert.match(server,/toLowerCase\(\)==='true'/);
});
test('verification mode bypasses paid route gates and record caps',()=>{
 assert.match(server,/if\(WSM_TEST_MODE\)\{req\.activePlan=\{tier:4/);
 assert.match(server,/const cap=WSM_TEST_MODE\?null/);
});
test('billing status exposes test access and UI badge/navigation recognise it',()=>{
 assert.match(server,/testMode:WSM_TEST_MODE/);
 assert.match(app,/if\(billing\.testMode\)/);
 assert.match(app,/return b\.testMode\?4/);
});
