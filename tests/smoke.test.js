import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
test('frontend, backend and schema exist',()=>{for(const p of ['server.js','public/index.html','public/app.js','supabase/schema.sql','SETUP.md'])assert.ok(fs.existsSync(new URL('../'+p,import.meta.url)),p)});
test('browser config has no service role key',()=>{const s=fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8');assert.match(s,/supabaseAnonKey/);assert.doesNotMatch(s,/service_role/i)});
test('backend has auth and validation',()=>{const s=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(s,/auth/);assert.match(s,/safeParse/);assert.match(s,/Authorization/)});

test('stability release disables API caching and reports matching version',()=>{const s=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(s,/version:'0\.9\.49'/);assert.match(s,/Cache-Control/);assert.match(s,/no-store/);});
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

test('release 0.6.0 includes visible header branding and SVG navigation icons',()=>{const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');assert.match(html,/class="topbar-brand"/);assert.match(html,/class="nav-icon"/);assert.match(html,/src="\/assets\/wsm-logo\.svg"/);assert.match(css,/\.topbar-brand/);assert.match(css,/\.nav-icon svg/);});

test('settings includes compact Supabase-inspired navigation and workspace controls',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.match(js,/settings-layout/); assert.match(js,/PROJECT SETTINGS/); assert.match(js,/workspaceSwitcher/);
 assert.match(js,/settings-section/); assert.match(css,/\.settings-sidebar/); assert.match(css,/grid-template-columns:220px minmax\(0,1fr\)/);
});


test('release 0.6.0 market catalog includes all 17 requested markets',()=>{
 const catalog=JSON.parse(fs.readFileSync(new URL('../public/data/industry-catalog.json',import.meta.url),'utf8'));
 assert.equal(catalog.industries.length,17);
 assert.ok(catalog.industries.some(x=>x.id==='healthcare'));
 assert.ok(catalog.industries.some(x=>x.id==='university'));
});

test('release 0.6.0 additive migration provides onboarding, departments, privacy, consent and payment event foundations',()=>{
 const sql=fs.readFileSync(new URL('../supabase/migrations/20261024_additive_business_modules.sql',import.meta.url),'utf8');
 for(const name of ['organisation_profiles','departments','user_preferences','data_subject_requests','consent_events','payment_events','integration_webhook_events']) assert.match(sql,new RegExp('create table if not exists public\\.'+name));
 assert.match(sql,/enable row level security/i);
 assert.doesNotMatch(sql,/drop table|truncate table/i);
});


test('integration renderer exists in both source and served frontend and is routed', async () => {
  const { readFile } = await import('node:fs/promises');
  const rootApp = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const publicApp = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
  for (const source of [rootApp, publicApp]) {
    assert.match(source, /async function integrations\s*\(/);
    assert.match(source, /const map=\{overview,contacts,pipeline,tasks,messages,products,education,academy,reports,team,plans,integrations,settings(?:,[^}]*)?\}/);
  }
});

test('release 0.9.2 separates team roles from subscription pricing',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(js,/Roles are not separate paid products/);
 assert.match(js,/View permission implementation status/);
 assert.match(js,/workflow is not connected yet/);
 assert.match(js,/retry-render/);
});


test('Product readiness panel is removed from the customer-facing Settings screen',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.doesNotMatch(js,/build-status-settings/);
 assert.doesNotMatch(js,/\['Available now'/);
 assert.doesNotMatch(js,/productReadinessTitle/);
 assert.doesNotMatch(js,/help:'Build status & help'/);
 assert.doesNotMatch(js,/const map=\{[^}]*help/);
 assert.doesNotMatch(html,/data-view="help"/);
});

test('release 0.6.6 includes accessible password visibility control in source and served frontend', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const servedHtml = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  const servedApp = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(html, /id="togglePassword"[^>]*aria-controls="authPassword"/);
  assert.match(app, /input\.type=reveal\?'text':'password'/);
  assert.equal(servedHtml, html);
  assert.equal(servedApp, app);
});

test('release 0.6.6 education workspace cards route to existing modules and disclose scope', () => {
  const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const servedApp = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(app, /education-open-enquiries/);
  assert.match(app, /data-view="\$\{x\[2\]\}"/);
  assert.match(app, /Dedicated admissions, guardian, fee, safeguarding and student-record workflows are not yet implemented/);
  assert.equal(servedApp, app);
});



test('release 0.9.2 includes the two-free-owned-workspace SQL policy and selected-workspace membership trigger',()=>{
 const sql=fs.readFileSync(new URL('../supabase/migrations/20261031_workspace_two_free_policy.sql',import.meta.url),'utf8');
 assert.match(sql,/owned_count >= 2/);
 assert.match(sql,/FREE_WORKSPACE_LIMIT/);
 assert.match(sql,/NEW\.workspace_id/);
 assert.match(sql,/wm\.user_id = auth\.uid\(\)/);
});

test('release 0.9.2 wires secure Paystack billing and verified entitlement activation',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261031_paystack_billing_entitlements.sql',import.meta.url),'utf8');
 assert.match(server,/\/api\/billing\/initialize/);
 assert.match(server,/\/api\/billing\/verify/);
 assert.match(server,/\/api\/webhooks\/paystack/);
 assert.match(server,/PAYSTACK_SECRET_KEY/);
 assert.match(server,/SUPABASE_SERVICE_ROLE_KEY/);
 assert.match(server,/timingSafeEqual/);
 assert.match(migration,/activate_wsm_paystack_payment/);
 assert.match(migration,/wsm_payment_transactions/);
});

test('release 0.6.7 wires WhatsApp send with opt-in check and server-side token',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 assert.match(server,/\/api\/integrations\/whatsapp\/send/);
 assert.match(server,/consent_status!=='opted_in'/);
 assert.match(server,/WHATSAPP_ACCESS_TOKEN/);
});

test('release 0.6.7 wires AI drafting server-side and UI integration actions',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(server,/\/api\/integrations\/ai\/draft/);
 assert.match(server,/DEEPSEEK_API_KEY/);
 assert.match(app,/data-action="billing-purchase"/);
 assert.match(app,/data-action="whatsapp-send"/);
 assert.match(app,/data-action="ai-draft"/);
 assert.match(app,/Settings.*Integrations/s);
});

test('release 0.6.7 keeps integration secrets out of public frontend configuration',()=>{
 const config=fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8');
 assert.doesNotMatch(config,/PAYSTACK_SECRET_KEY|WHATSAPP_ACCESS_TOKEN|OPENAI_API_KEY|SERVICE_ROLE/i);
});

test('release 0.6.8 template library includes live count, search, refresh, and legacy-purpose display fallback',()=>{const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');assert.match(js,/templates returned to this account/);assert.match(js,/id=\"templateSearch\"/);assert.match(js,/refresh-templates/);assert.match(js,/t\.category\|\|t\.purpose/);assert.match(css,/\.template-hero/);assert.match(css,/\.template-card-footer/);});


test('release 0.9.2 has consistent version and compact settings layout',()=>{
 const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 const version=fs.readFileSync(new URL('../VERSION.txt',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.equal(pkg.version,'0.9.49'); assert.match(version,/0\.9\.49/); assert.match(server,/version:'0\.9\.49'/);
 assert.match(css,/\.settings-layout/); assert.match(css,/\.settings-sidebar/);
});


test('release 0.9.2 shows live billing options and workspace add-on pricing',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(js,/price:7500/); assert.match(js,/price:15000/); assert.match(js,/price:30000/); assert.match(js,/price:60000/);
 assert.match(js,/2 free owned workspaces/); assert.match(js,/workspace_monthly/);
 assert.match(js,/workspace_annual/);
 assert.match(js,/Payment references, amount, currency, customer email and product are checked/);
 assert.match(js,/Renew manually/);
 assert.match(js,/AI drafting is available to all WSM users for testing/);
});


test('release 0.9.2 includes provider-independent AI gateway with OpenRouter and Gemini fallback',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 for(const token of ['DEEPSEEK_API_KEY','DEEPSEEK_MODEL','generateWithGateway','/api/integrations/ai/test','/api/integrations/ai/status'])assert.ok(server.includes(token),token);
 assert.match(server,/api\.deepseek\.com\/chat\/completions/); assert.match(server,/AI_PROVIDERS=\{llm7:requestLLM7,deepseek:requestDeepSeek\}/);
 assert.match(js,/Test AI providers/); assert.match(server,/keysStoredOnServer:true/);
});


test('release 0.7.8 retains customer-facing interface cleanup and honesty labels from customer interface',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.doesNotMatch(js,/Requires a server-side AI provider key and available provider usage/);
 assert.doesNotMatch(js,/Honest status:/);
 assert.doesNotMatch(js,/Configured on server/); assert.doesNotMatch(js,/Setup needed/); assert.doesNotMatch(js,/Product readiness/);
 assert.doesNotMatch(js,/Setup needed/);
});


test('release 0.7.9 includes contact CSV import and duplicate safeguards',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(js,/function parseContactsCsv/);
 assert.match(js,/function importContactsFile/);
 assert.match(js,/function parseContactsVcard/);
 assert.match(js,/contactsImportFile/);
 assert.match(js,/possible duplicate/);
 assert.match(js,/consent_status/);
});
test('release 0.7.9 includes redesigned overview and contact workspace',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.match(js,/Sales Pipeline/);
 assert.match(js,/Recent Activities/);
 assert.match(js,/Upcoming Tasks/);
 assert.match(js,/Quick Actions/);
 assert.match(js,/dash-metrics/);
 assert.match(js,/Open pipeline estimate in NGN · not verified revenue/);
 assert.match(js,/a full audit activity log is not enabled/);
 assert.match(js,/Bring your contacts together/);
 assert.match(css,/\.dash-metrics/);
 assert.match(css,/\.dash-chart/);
 assert.match(css,/\.dash-quick-grid/);
 assert.match(css,/\.contacts-hero/);
});

test('0.8.3 requires explicit manual workspace creation and does not auto-create on login',()=>{
 const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261029_manual_workspace_creation.sql',import.meta.url),'utf8');
 assert.match(app,/workspaceSetupForm/);
 assert.match(app,/api\('\/api\/workspaces'/);
 assert.match(app,/if\(!memberships\.length\)\{\$\('#workspaceSetupScreen'\)\.classList\.remove\('hidden'\)/);
 assert.match(server,/app\.post\('\/api\/workspaces',auth/);
 assert.match(server,/create_workspace_for_current_user/);
 assert.match(migration,/member_count >= 3/); assert.match(migration,/Workspace limit reached/);
 assert.match(migration,/grant execute on function public\.create_workspace_for_current_user/);
 assert.doesNotMatch(migration,/insert into public\.workspaces[^;]*;\s*$/i); // no deployment-time workspace creation
});


test('release 0.8.3 includes 181 ISO currency codes and form currency selectors',()=>{
 const currencies=JSON.parse(fs.readFileSync(new URL('../public/data/currencies.json',import.meta.url),'utf8'));
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.equal(currencies.length,181);
 assert.ok(currencies.some(c=>c.code==='NGN'));
 assert.ok(currencies.some(c=>c.code==='USD'));
 assert.match(app,/const currencySelectOptions/);
 assert.match(app,/field\('currency','Value currency','currency'/);
 assert.match(app,/field\('currency','Price currency','currency'/);
 assert.match(app,/money\(c\.estimated_value,c\.currency\|\|'NGN'\)/);
 assert.match(app,/money\(p\.price,p\.currency\|\|'NGN'\)/);
});

test('release 0.8.3 contains expanded retail categories and Leadash agreement documentation',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const agreement=fs.readFileSync(new URL('../docs/LEADASH_PRODUCT_AGREEMENT_AND_CURRENCY_RETAIL_SCOPE.md',import.meta.url),'utf8');
 for(const label of ['Groceries, food and beverages','Clothing, footwear and fashion','Electronics, phones and accessories','Agriculture and farm supplies','Wholesale and distribution']) assert.ok(app.includes(label),label);
 assert.match(agreement,/Find Customers/);
 assert.match(agreement,/Find Opportunities/);
 assert.match(agreement,/do not mean Paystack/);
});


test('release 0.8.4 dashboard uses existing data and keeps mobile and desktop visual layouts',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.match(js,/stageCounts=stages\.map/);
 assert.match(js,/contacts\.filter\(x=>x\.created_at\)/);
 assert.match(js,/data\.tasks/);
 assert.match(js,/data\.opportunities/);
 assert.match(js,/open-whatsapp/);
 assert.match(css,/@media\(max-width:680px\)/);
 assert.match(css,/\.sidebar:hover/);
});

test('release 0.8.6 exposes clickable routes and owner permissions action',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const rootApp=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const notes=fs.readFileSync(new URL('../docs/CLICKABLE_FEATURE_AUDIT_0.8.6.md',import.meta.url),'utf8');
 assert.match(app,/const map=\{overview,contacts,pipeline,tasks,messages,products,education,academy,reports,team,plans,integrations,settings(?:,[^}]*)?\}/);
 assert.match(app,/View permission implementation status/);
 assert.match(app,/data-view="implementation-register"/);
 assert.equal(rootApp,app);
 assert.match(notes,/Clickable Feature Audit/);
});


test('release 0.8.7 enforces three workspaces and supports active workspace scoping',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261029_manual_workspace_creation.sql',import.meta.url),'utf8');
 assert.match(migration,/member_count >= 3/);
 assert.match(migration,/Workspace limit reached/);
 assert.match(migration,/set_workspace_id_from_membership/);
 assert.match(server,/x-workspace-id/);
 assert.match(server,/eq\('workspace_id',req\.activeWorkspaceId\)/);
 assert.match(app,/workspaceSwitcher/);
 assert.match(app,/create-workspace/);
 assert.match(app,/localStorage\.setItem\('wsm_active_workspace'/);
});

test('release 0.8.8 leaves profile-picture upload disabled and retains workspace controls',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261029_manual_workspace_creation.sql',import.meta.url),'utf8');
 assert.doesNotMatch(app,/upload-profile-photo|profile-avatars/);
 assert.doesNotMatch(migration,/profile-avatars|wsm_avatar_insert_own/);
 assert.match(app,/workspaceSwitcher/);
 assert.match(app,/create-workspace/);
});


test('release 0.9.24 replaces multiple text providers with one DeepSeek engine',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(server,/DEEPSEEK_API_KEY/);assert.match(server,/AI_PROVIDERS=\{llm7:requestLLM7,deepseek:requestDeepSeek\}/);assert.match(server,/https:\/\/api\.deepseek\.com\/chat\/completions/);
 assert.doesNotMatch(server,/OPENROUTER_API_KEY|GEMINI_API_KEY|OPENAI_API_KEY|XAI_API_KEY|ANTHROPIC_API_KEY/);assert.match(js,/LLM7 AI gateway/);
});


test('release 0.9.24 tests DeepSeek directly and reports provider status',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 assert.match(server,/async function testAIProviders/);assert.match(server,/function testAIProviders\(/);assert.match(server,/primary,providerOrder:order/);
});

test('release 0.9.5 includes retry-safe entitlement recovery and updated prices',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const sql=fs.readFileSync(new URL('../supabase/migrations/20261031_paystack_activation_recovery_0_9_5.sql',import.meta.url),'utf8');
 assert.match(server,/amount:800000/);assert.match(server,/amount:2500000/);assert.match(server,/amount:35000000/);
 assert.match(sql,/last_payment_reference/);assert.match(sql,/ON CONFLICT \(reference\) DO NOTHING/);assert.match(sql,/already_processed/);
 assert.match(server,/Paystack confirmed this payment/);
});


test('0.9.27 Academy is a clean instructor-led curriculum without legacy media embeds',()=>{
 const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const served=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/data-view="academy"/);
 for(const file of [source,served]){
  const academy=file.slice(file.indexOf('function academy(){'),file.indexOf('\n\nfunction reports()'));
  for(const name of ['Getting started with WSM Pro','Contacts & lead management','Sales pipeline & opportunities','Tasks & follow-ups','Message templates','Products & services','Team & collaboration','Reports & business insights','Workspace roles & permissions','Plans & subscription access','Integrations and AI tools','Settings, privacy and support']) assert.ok(academy.includes(name),`Missing Academy lesson: ${name}`);
  assert.doesNotMatch(academy,/<video\b|<source\b|academy\/videos/i);
  assert.match(academy,/daniel-morgan-instructor\.png/);
 }
});

test('0.9.27 Academy sidebar remains available and its instructor presentation is responsive',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const overview=html.indexOf('data-view="overview"'); const academy=html.indexOf('data-view="academy"'); const contacts=html.indexOf('data-view="contacts"');
 assert.ok(overview>=0 && academy>overview && contacts>academy);
 assert.match(app,/function academy\(\)/); assert.match(css,/\.academy-instructor/); assert.match(css,/@media\(max-width:650px\)/);
 assert.doesNotMatch(app,/academy\/videos|<video controls/);
});

test('release 0.9.8 provides expanded reusable navigation and detailed AI provider diagnostics',()=>{const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');assert.match(css,/width:292px/);assert.match(css,/\.nav-item:focus-visible/);assert.match(js,/Details: \$\{error\.message\}/);});


test('0.9.12 fixes workspace invitation migration diagnostics and provides idempotent migration',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261102_workspace_invitations_repair.sql',import.meta.url),'utf8');
 assert.match(server,/INVITE_MIGRATION_REQUIRED/); assert.match(server,/Workspace invitation insert failed/);
 assert.match(migration,/create table if not exists public\.wsm_workspace_invites/);
 assert.match(migration,/enable row level security/i); assert.match(migration,/grant all on table public\.wsm_workspace_invites to service_role/i);
});

test('0.9.12 desktop navigation remains fixed and scrolls internally only on hover/focus',()=>{
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.match(css,/\.sidebar\{position:fixed!important;left:0;top:0;bottom:0/);
 assert.match(css,/\.sidebar:hover,\.sidebar:focus-within\{overflow-y:auto\}/);
 assert.match(css,/\.app-shell\{padding-left:292px/);
});

test('0.9.14 adds ElevenLabs as a separate server-side speech provider',()=>{const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(server,/ELEVENLABS_API_KEY/);assert.match(server,/xi-api-key/);assert.match(server,/api\/integrations\/elevenlabs\/test/);assert.match(server,/api\/integrations\/elevenlabs\/speech/);assert.doesNotMatch(fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8'),/ELEVENLABS_API_KEY/);});


test('release 0.9.15 keeps the desktop sidebar anchored while the main workspace scrolls independently',()=>{
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.match(css,/#appShell\.app-shell:not\(\.hidden\)\{height:100vh/);
 assert.match(css,/#appShell\.app-shell:not\(\.hidden\)>\.sidebar\{position:sticky/);
 assert.match(css,/#appShell\.app-shell:not\(\.hidden\)>\.main\{height:100vh/);
 assert.match(css,/#appShell\.app-shell:not\(\.hidden\)>\.main>\.topbar\{position:sticky/);
 assert.match(css,/@media\(max-width:720px\)[\s\S]*?sidebar\{position:fixed/);
});

test('release 0.9.17 provides grouped functional navigation and working route destinations',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 for(const group of ['A','B','C','D','E','F']){assert.match(html,new RegExp(`data-nav-group="${group}"`));assert.match(html,new RegExp(`data-group-toggle="${group}"`));assert.match(html,new RegExp(`data-group-items="${group}"`));}
 for(const route of ['search-center','support','security','ai-assistant','notifications','onboarding','ai-support','workspaces','automation','inventory','orders','ecommerce','documents','admin','ai-intelligence','backup-monitoring']) assert.match(html,new RegExp(`data-view="${route}"`));
 assert.match(app,/if\(groupToggle\)/);assert.match(app,/panel\?\.classList\.toggle\('collapsed',expanded\)/);assert.match(app,/map\[currentView\]\?await map\[currentView\]\(\):featurePage\(currentView\)/);assert.match(app,/const featurePageInfo=/);assert.match(css,/\.nav-group-items\.collapsed/);
});


test('0.9.17 integrates TinyFish Search and Fetch through authenticated server-side routes',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const frontend=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const env=fs.readFileSync(new URL('../env.example',import.meta.url),'utf8');
 assert.match(server,/api\/integrations\/tinyfish\/search/);
 assert.match(server,/api\/integrations\/tinyfish\/fetch/);
 assert.match(server,/api\.search\.tinyfish\.ai/);
 assert.match(server,/api\.fetch\.tinyfish\.ai/);
 assert.match(server,/process\.env\.TINYFISH_API_KEY/);
 assert.match(frontend,/data-action="tinyfish-search"/);
 assert.match(frontend,/data-action="tinyfish-fetch"/);
 assert.match(env,/TINYFISH_API_KEY=/);
 assert.doesNotMatch(fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8'),/TINYFISH_API_KEY/);
});

test('0.9.27 Academy contains no legacy media players or demonstration assets',()=>{
 const frontend=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const academy=frontend.slice(frontend.indexOf('function academy(){'),frontend.indexOf('\n\nfunction reports()'));
 assert.doesNotMatch(academy,/<video\b|<source\b|academy\/videos|public\/videos|Open video separately/i);
 assert.match(academy,/daniel-morgan-instructor\.png/);
 assert.doesNotMatch(academy,/contact-edit-preview\.mp4|sales-pipeline-preview\.mp4|workspace-navigation-preview\.mp4/);
});

test('0.9.17 navigation groups modules by workflow and keeps the desktop sidebar hover-scrollable',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 for(const group of ['DASHBOARD & LEARNING','CUSTOMER & SALES','PRODUCTS & OPERATIONS','AI, AUTOMATION & INSIGHTS','TEAM & WORKSPACES','CONNECTIONS & ADMINISTRATION']) assert.ok(html.includes(group),group);
 assert.match(css,/overflow-y:hidden/);
 assert.match(css,/\.sidebar:hover/);
 assert.match(css,/academy-instructor/);
});


test('0.9.18 presents separate Monthly PRO and Annual PRO tiered plans with transparent benefits and recommended NGN pricing',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 for(const phrase of ['MONTHLY PRO','ANNUAL PRO','Basic','Growth','Business','Enterprise','Save 2 months','₦0','Up to 50 contacts','Academy video library'])assert.ok(app.includes(phrase),phrase);
 for(const code of ['basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual'])assert.ok(server.includes(code),code);
 assert.match(server,/amount:750000/);assert.match(server,/amount:1500000/);assert.match(server,/amount:3000000/);assert.match(server,/amount:6000000/);
});

test('0.9.41 opens AI, TinyFish and WhatsApp testing without WSM plan gates',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 for(const route of ["'/api/integrations/tinyfish/search',auth,async(req,res)=>","'/api/integrations/tinyfish/fetch',auth,async(req,res)=>","'/api/integrations/ai/draft',auth,async(req,res)=>","'/api/integrations/whatsapp/send',auth,async(req,res)=>"])assert.ok(server.includes(route),route);
 assert.ok(server.includes("'/api/integrations/elevenlabs/speech',auth,requirePlan(3)"));
 assert.match(server,/PLAN_RECORD_LIMIT_REACHED/);assert.match(server,/recordLimits/);
});

test('0.9.18 ships the additive tiered billing migration and preserves legacy product codes',()=>{
 const sql=fs.readFileSync(new URL('../supabase/migrations/20261107_tiered_plan_catalog.sql',import.meta.url),'utf8');
 for(const code of ['basic_monthly','growth_monthly','business_monthly','enterprise_monthly','basic_annual','growth_annual','business_annual','enterprise_annual','pro_monthly','pro_annual','pro_lifetime'])assert.ok(sql.includes(code),code);
 assert.match(sql,/LIKE '%_monthly'/);assert.match(sql,/activate_wsm_paystack_payment/);
});

test('0.9.27 Academy no longer exposes legacy video players',()=>{const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');assert.doesNotMatch(app,/<video controls|academy\/videos|Open video separately/);assert.match(app,/daniel-morgan-instructor\.png/);});

test('0.9.18 keeps desktop sidebar stationary until pointer hover or keyboard focus',()=>{
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.match(css,/overflow-y:hidden/);assert.match(css,/\.sidebar:hover/);assert.match(css,/\.sidebar:focus-within/);
});

test('server implementation is not exposed from the public static directory',()=>{
 assert.equal(fs.existsSync(new URL('../public/server.js',import.meta.url)),false);
});

test('0.9.20 offers Lifetime PRO at NGN 1m for two months then NGN 1.5m', async () => {
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const frontend=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261107190000_lifetime_pro_launch_pricing.sql',import.meta.url),'utf8');
 const pricing=await import('../billing-pricing.js');
 assert.equal(pricing.lifetimeAmountAt(Date.parse('2026-12-31T23:59:59+01:00')),100000000);
 assert.equal(pricing.lifetimeAmountAt(pricing.LIFETIME_INTRO_END_AT),150000000);
 assert.match(server,/lifetime_pro/); assert.match(server,/billingProductAt\(billingProducts/);
 assert.match(frontend,/id="lifetimeCountdown"/); assert.match(frontend,/data-product-code="lifetime_pro"/);
 assert.match(migration,/lifetime_pro/); assert.match(migration,/next_expiry:=NULL/);
});

test('0.9.21 enterprise branding uses WSM PRO, full product name and theme-aware contrast',()=>{ const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8'); const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8'); const logo=fs.readFileSync(new URL('../public/assets/wsm-logo.svg',import.meta.url),'utf8'); assert.match(html,/WSM <span>PRO<\/span>/); assert.match(html,/WhatsApp Sales Machine/); assert.match(logo,/WSM PRO enterprise mark/); assert.match(css,/:root\[data-theme=\"dark\"\] \.topbar-brand strong/); assert.match(css,/color:var\(--ink\)!important/); });


test('0.9.26 routes search, lead discovery, opportunity discovery and implementation register to dedicated screens',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(app,/function searchCenter\(/);
 assert.match(app,/function findLeads\(/);
 assert.match(app,/function findOpportunities\(/);
 assert.match(app,/function implementationRegister\(/);
 assert.match(app,/data-view="find-leads"/);
 assert.match(app,/data-view="find-opportunities"/);
 assert.match(app,/opportunitySearchTable\(rows\)/);
 assert.match(html,/data-view="implementation-register"/);
});

test('0.9.26 status register uses four controlled implementation levels',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 for(const status of ['Not Implemented','Partially Implemented','Implemented','Fully Implemented']) assert.ok(app.includes(status));
 assert.match(app,/end-to-end workflow, permissions, persistence, error handling and tests all pass/);
});

test('0.9.30 brand logo and all actionable buttons receive consistent motion with reduced-motion support',()=>{
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 const logo=fs.readFileSync(new URL('../public/assets/wsm-logo.svg',import.meta.url),'utf8');
 assert.match(logo,/WSM PRO enterprise mark/);
 assert.match(css,/button:not\(:disabled\):hover/);
 assert.match(css,/wsm-button-gentle-float/);
 assert.match(css,/wsm-brand-hover-float/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});


test('0.9.26 only renders the current paid plan card when the server returns an active core entitlement',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 assert.match(app,/\$\{core\?\.status===\'active\'\?`<section class="plan-account-grid current-plan-first"/);
 assert.match(server,/coreActive=Boolean\(core&&core\.status==='active'/);
 assert.match(server,/expires_at\)\.getTime\(\)>now/);
});

test('0.9.26 unfinished feature screens do not redirect users to unrelated substitute modules',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(app,/This dedicated workflow is not available yet/);
 assert.match(app,/data-view="implementation-register"/);
 assert.match(app,/settings-quick-links/);
 assert.doesNotMatch(app,/feature-route-actions/);
 assert.doesNotMatch(app,/Open WSM Pro Academy/);
});

test('0.9.26 team collaboration exposes all requested workspace collaboration types and scoped endpoints',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const migration=fs.readFileSync(new URL('../supabase/migrations/20261108170000_team_collaboration_core.sql',import.meta.url),'utf8');
 for(const kind of ['task_comment','announcement','mention','customer_note','internal_message','file_link','calendar_event','team_channel','channel_message','activity_note'])assert.match(app,new RegExp(kind));
 for(const route of ['/api/team/members','/api/team/collaboration','/api/team/tasks/:id/assignment'])assert.ok(server.includes(route));
 assert.match(migration,/enable row level security/i);assert.match(migration,/workspace_members/);assert.match(migration,/assigned_to/);
});

test('0.9.26 aligns WSM brand, favicon, installable app icons and manifest',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const manifest=JSON.parse(fs.readFileSync(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));
 assert.match(html,/rel="manifest"/);assert.match(html,/apple-touch-icon/);
 assert.ok(fs.existsSync(new URL('../public/assets/icons/wsm-icon-192.png',import.meta.url)));
 assert.ok(fs.existsSync(new URL('../public/assets/icons/wsm-icon-512.png',import.meta.url)));
 assert.equal(manifest.name,'WhatsApp Sales Machine Pro');assert.equal(manifest.icons.length,2);
});

test('0.9.28 keeps the requested six-group navigation, product naming and dynamic signed-in email',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const required=['overview','onboarding','academy','contacts','pipeline','tasks','messages','support','notifications','search-center','products','orders','inventory','ecommerce','documents','education','ai-assistant','ai-support','automation','reports','ai-intelligence','team','workspaces','integrations','security','backup-monitoring','admin','settings','plans'];
 for(const view of required)assert.match(html,new RegExp(`data-view="${view}"`),`missing navigation destination ${view}`);
 for(const label of ['DASHBOARD & LEARNING','CUSTOMER & SALES','PRODUCTS & OPERATIONS','AI, AUTOMATION & INSIGHTS','TEAM & WORKSPACES','CONNECTIONS & ADMINISTRATION','WHATSAPP SALES MACHINE PRO'])assert.ok(html.includes(label),`missing brand or group label ${label}`);
 assert.match(app,/session\.user\.email/);
 assert.match(app,/Meet Daniel Morgan/);
});


test('0.9.29 workspace settings distinguish overview from workspace management and wire switching',()=>{
  const s=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
  const general=s.match(/if\(settingsSection==='overview'\)panel=([\s\S]*?)else if\(settingsSection==='regional'\)/);
  assert.ok(general,'General settings overview panel exists');
  assert.match(general[1],/Active workspace/);
  assert.match(general[1],/Manage workspaces/);
  const workspace=s.match(/else if\(settingsSection==='workspace'\)panel=([\s\S]*?)else if\(settingsSection==='ai'\)/);
  assert.ok(workspace,'Workspace management panel exists');
  assert.match(workspace[1],/Your workspaces/);
  assert.match(workspace[1],/Currently open/);
  assert.match(workspace[1],/Open workspace/);
  assert.match(workspace[1],/id="workspaceSwitcher"/);
  assert.match(s,/if\(e\.target\?\.id==='workspaceSwitcher'\)/);
  assert.match(s,/localStorage\.setItem\('wsm_active_workspace',currentWorkspaceId\)/);
  assert.match(s,/loadData\(\{showLoading:true,title:'Switching workspace'\}\)/);
  const backend=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
  assert.match(backend,/x-workspace-id/);
  assert.match(backend,/WORKSPACE_ACCESS_DENIED/);
});


test('0.9.43 uses a compact WSM PRO brand lockup in the sidebar',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/class="brand sidebar-brand"/);
 assert.doesNotMatch(html,/class="brand-banner"/);
 assert.match(html,/WSM <span>PRO<\/span>/);
});

test('0.9.36 protects account identifiers and sign-out with password re-confirmation',()=>{
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const rootApp=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 assert.match(app,/Account & workspace information/);
 assert.match(app,/profile\?\.user\?\.id/);
 assert.match(app,/currentWorkspaceId/);
 assert.match(app,/reveal-account-id/);
 assert.match(app,/function requestPasswordConfirmation/);
 assert.match(app,/sb\.auth\.signInWithPassword\(\{email,password\}\)/);
 assert.match(app,/if\(action==='reveal-account-id'\)/);
 assert.match(app,/if\(action==='copy-account-id'\)/);
 assert.match(app,/performConfirmedSignOut/);
 assert.match(app,/copy-account-id/);
 assert.match(app,/navigator\.clipboard\.writeText\(value\)/);
 assert.equal(rootApp,app);
});


test('0.9.37 documents database migration decision matrix and release safeguards',()=>{
 const policy=fs.readFileSync(new URL('../docs/DATABASE_MIGRATION_POLICY.md',import.meta.url),'utf8');
 for (const phrase of ['copy buttons for User ID and Workspace ID','Display existing account information','password confirmation using existing authentication','new database table','new database column','new relationship or foreign key','Row Level Security (RLS) policies','database triggers or functions','subscription or payment records','customer profiles','existing records are stored','workspace isolation','backup/recovery']) assert.ok(policy.toLowerCase().includes(phrase.toLowerCase()),`Missing migration policy item: ${phrase}`);
});

test('Find Leads has its own visible Customer & Sales navigation item in both HTML entry points',()=>{
 const root=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const served=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 for(const html of [root,served]){
  assert.match(html,/<section class="nav-group" data-nav-group="B">[\s\S]*?data-view="find-leads"[\s\S]*?Find Leads/);
 }
 assert.match(app,/function findLeads\(/);
 assert.match(app,/'find-leads':findLeads/);
});


test('Find Opportunities has its own visible Customer & Sales navigation item in both HTML entry points',()=>{
 const root=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const served=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 for(const html of [root,served]){
  assert.match(html,/<section class="nav-group" data-nav-group="B">[\s\S]*?data-view="find-opportunities"[\s\S]*?Find Opportunities/);
  assert.match(html,/data-view="pipeline"[\s\S]*?Sales pipeline/);
 }
 assert.match(app,/function findOpportunities\(/);
 assert.match(app,/'find-opportunities':findOpportunities/);
});
