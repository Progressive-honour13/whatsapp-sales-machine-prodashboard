import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
test('frontend, backend and schema exist',()=>{for(const p of ['server.js','public/index.html','public/app.js','supabase/schema.sql','SETUP.md'])assert.ok(fs.existsSync(new URL('./'+p,import.meta.url)),p)});
test('browser config has no service role key',()=>{const s=fs.readFileSync(new URL('./public/config.js',import.meta.url),'utf8');assert.match(s,/supabaseAnonKey/);assert.doesNotMatch(s,/service_role/i)});
test('backend has auth and validation',()=>{const s=fs.readFileSync(new URL('./server.js',import.meta.url),'utf8');assert.match(s,/auth/);assert.match(s,/safeParse/);assert.match(s,/Authorization/)});

test('stability release disables API caching and reports matching version',()=>{const s=fs.readFileSync(new URL('./server.js',import.meta.url),'utf8');assert.match(s,/version:'0\.9\.45'/);assert.match(s,/Cache-Control/);assert.match(s,/no-store/);});
test('frontend retries once after a 401 using refreshed session',()=>{const s=fs.readFileSync(new URL('./public/app.js',import.meta.url),'utf8');assert.match(s,/sb\.auth\.refreshSession\(\)/);assert.match(s,/cache:'no-store'/);});


test('branded boot loading screen and dashboard loader are present', async () => {
  const html = fs.readFileSync(new URL('./public/index.html', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('./public/styles.css', import.meta.url), 'utf8');
  const js = fs.readFileSync(new URL('./public/app.js', import.meta.url), 'utf8');
  assert.match(html, /id="bootScreen"/);
  assert.match(html, /id="globalLoader"/);
  assert.match(css, /@keyframes spin/);
  assert.match(js, /function withLoader\(/);
  assert.match(js, /Loading workspace data/);
});

test('account settings show live authenticated user and active workspace identifiers with copy actions',()=>{
 const s=fs.readFileSync(new URL('./public/app.js',import.meta.url),'utf8');
 assert.match(s,/profile\?\.user\?\.id/);
 assert.match(s,/currentWorkspaceId/);
 assert.match(s,/reveal-account-id/); assert.match(s,/requestPasswordConfirmation/); assert.match(s,/performConfirmedSignOut/);
 assert.match(s,/navigator\.clipboard\.writeText\(value\)/);
 assert.match(s,/Account & workspace information/);
});
