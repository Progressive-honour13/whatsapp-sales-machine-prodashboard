import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
test('frontend, backend and schema exist',()=>{for(const p of ['server.js','public/index.html','public/app.js','supabase/schema.sql','SETUP.md'])assert.ok(fs.existsSync(new URL('../'+p,import.meta.url)),p)});
test('browser config has no service role key',()=>{const s=fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8');assert.match(s,/supabaseAnonKey/);assert.doesNotMatch(s,/service_role/i)});
test('backend has auth and validation',()=>{const s=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(s,/auth/);assert.match(s,/safeParse/);assert.match(s,/Authorization/)});
