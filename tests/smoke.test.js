import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
test('frontend, backend and schema exist',()=>{for(const p of ['server.js','public/index.html','public/app.js','supabase/schema.sql','SETUP.md'])assert.ok(fs.existsSync(new URL('../'+p,import.meta.url)),p)});
test('browser config has no service role key',()=>{const s=fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8');assert.match(s,/supabaseAnonKey/);assert.doesNotMatch(s,/service_role/i)});
test('backend has auth and validation',()=>{const s=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(s,/auth/);assert.match(s,/safeParse/);assert.match(s,/Authorization/)});

test('stability release disables API caching and reports matching version',()=>{const s=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(s,/version:'0\.5\.4'/);assert.match(s,/Cache-Control/);assert.match(s,/no-store/);});
test('frontend retries once after a 401 using refreshed session',()=>{const s=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');assert.match(s,/sb\.auth\.refreshSession\(\)/);assert.match(s,/cache:'no-store'/);});


test('branded boot loading screen and dashboard loader are present', async () => {
  const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');
  const js = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(html, /id="bootScreen"/);
  assert.match(html, /id="globalLoader"/);
  assert.match(css, /@keyframes spin/);
  assert.match(js, /function withLoader\(/);
  assert.match(js, /Loading workspace data/);
});


test('hover sidebar and logo asset are included in served public files',()=>{const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');assert.match(html,/src="\/assets\/wsm-logo\.svg"/);assert.ok(fs.existsSync(new URL('../public/assets/wsm-logo.svg',import.meta.url)));assert.match(css,/\.sidebar:hover/);assert.match(css,/width:76px/);assert.match(css,/width:255px/);});

test('privacy acknowledgement, legal dialogs, settings policies and themes are present',()=>{const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');assert.match(html,/id="authConsent" type="checkbox" required/);assert.match(html,/id="legalModal"/);assert.match(js,/function settings\(\)/);assert.match(js,/function setTheme\(theme\)/);assert.match(js,/Privacy Notice/);assert.match(css,/data-theme=\"dark\"/);});

test('release 0.5.4 includes visible header branding and SVG navigation icons',()=>{const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');assert.match(html,/class="topbar-brand"/);assert.match(html,/class="nav-icon"/);assert.match(html,/src="\/assets\/wsm-logo\.svg"/);assert.match(css,/\.topbar-brand/);assert.match(css,/\.nav-icon svg/);});
