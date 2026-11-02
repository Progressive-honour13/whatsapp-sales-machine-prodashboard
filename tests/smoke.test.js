import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
test('frontend, backend and schema exist',()=>{for(const p of ['server.js','public/index.html','public/app.js','supabase/schema.sql','SETUP.md'])assert.ok(fs.existsSync(new URL('../'+p,import.meta.url)),p)});
test('browser config has no service role key',()=>{const s=fs.readFileSync(new URL('../public/config.js',import.meta.url),'utf8');assert.match(s,/supabaseAnonKey/);assert.doesNotMatch(s,/service_role/i)});
test('backend has auth and validation',()=>{const s=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(s,/auth/);assert.match(s,/safeParse/);assert.match(s,/Authorization/)});

test('stability release disables API caching and reports matching version',()=>{const s=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');assert.match(s,/version:'0\.9\.8'/);assert.match(s,/Cache-Control/);assert.match(s,/no-store/);});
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
    assert.match(source, /const map=\{overview,contacts,pipeline,tasks,messages,products,education,academy,reports,team,plans,integrations,settings\}/);
  }
});

test('release 0.9.2 separates team roles from subscription pricing',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(js,/Roles are not separate paid products/);
 assert.match(js,/data-feature="Owner permissions"/);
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
 assert.match(server,/OPENAI_API_KEY/);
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
 assert.equal(pkg.version,'0.9.8'); assert.match(version,/0\.9\.8/); assert.match(server,/version:'0\.9\.8'/);
 assert.match(css,/\.settings-layout/); assert.match(css,/\.settings-sidebar/);
});


test('release 0.9.2 shows live billing options and workspace add-on pricing',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 assert.match(js,/price:8000/); assert.match(js,/price:25000/); assert.match(js,/price:350000/);
 assert.match(js,/2 free owned workspaces/); assert.match(js,/workspace_monthly/);
 assert.match(js,/workspace_annual/);
 assert.match(js,/Payment references, amount, currency, customer email and product are checked/);
 assert.match(js,/Renew manually/);
 assert.match(js,/AI provider usage billed separately/);
});


test('release 0.9.2 includes provider-independent AI gateway with OpenRouter and Gemini fallback',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 for(const token of ['OPENROUTER_API_KEY','GEMINI_API_KEY','AI_PRIMARY_PROVIDER','generateWithGateway','/api/integrations/ai/test','/api/integrations/ai/status'])assert.ok(server.includes(token),token);
 assert.match(server,/openrouter\.ai\/api/); assert.match(server,/generativelanguage\.googleapis\.com/);
 assert.match(js,/Test AI connection/); assert.match(server,/keysStoredOnServer:true/);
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
 for(const view of ['overview','contacts','pipeline','tasks','messages','products','education','reports','team','plans','integrations','settings']) assert.ok(app.includes(`${view}:`),`route ${view}`);
 assert.match(app,/data-action="feature-info" data-feature="Owner permissions"/);
 assert.match(app,/if\(action==='feature-info'\)/);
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


test('release 0.9.4 supports seven AI providers with configurable fallback and no DeepSeek',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 for(const token of ['OPENROUTER_API_KEY','GEMINI_API_KEY','OPENAI_API_KEY','XAI_API_KEY','ANTHROPIC_API_KEY','MISTRAL_API_KEY','GROQ_API_KEY','AI_PROVIDER_ORDER','requestXAI','requestClaude','requestMistral','requestGroq'])assert.ok(server.includes(token),token);
 for(const token of ['xAI Grok','Anthropic Claude','XAI_API_KEY','ANTHROPIC_API_KEY','Mistral','Groq','MISTRAL_API_KEY','GROQ_API_KEY'])assert.ok(js.includes(token),token);
 assert.match(server,/api\.x\.ai\/v1\/chat\/completions/);assert.match(server,/api\.anthropic\.com\/v1\/messages/);assert.match(server,/api\.mistral\.ai\/v1\/chat\/completions/);assert.match(server,/api\.groq\.com\/openai\/v1\/chat\/completions/);assert.doesNotMatch(server,/DEEPSEEK_API_KEY/);
});


test('release 0.9.5 independently tests all seven AI providers and keeps fallback alive when one fails',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 for(const name of ['openrouter','gemini','openai','xai','claude','mistral','groq'])assert.match(server,new RegExp(name));
 assert.match(server,/async function testAIProviders/);
 assert.match(server,/Promise\.all\(names\.map/);
 assert.match(server,/AI_PROVIDERS\[name\]\(prompt,context\)/);
 assert.match(server,/AI_PROVIDER_ORDER/);
 assert.match(server,/ALL_PROVIDERS_FAILED/);
 assert.match(app,/AI SERVICE:/);
});

test('release 0.9.5 includes retry-safe entitlement recovery and updated prices',()=>{
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 const sql=fs.readFileSync(new URL('../supabase/migrations/20261031_paystack_activation_recovery_0_9_5.sql',import.meta.url),'utf8');
 assert.match(server,/amount:800000/);assert.match(server,/amount:2500000/);assert.match(server,/amount:35000000/);
 assert.match(sql,/last_payment_reference/);assert.match(sql,/ON CONFLICT \(reference\) DO NOTHING/);assert.match(sql,/already_processed/);
 assert.match(server,/Paystack confirmed this payment/);
});


test('WSM Pro Academy is routed, contains the agreed lesson sequence and includes compressed preview videos', async () => {
 const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const served=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 assert.match(html,/data-view="academy"/);
 assert.match(source,/function academy\(\)/);
 assert.match(served,/function academy\(\)/);
 for(const name of ['Getting started: login, workspace and dashboard','Contacts & leads','Sales pipeline','Tasks & follow-ups','Message templates','Products & services','Education workspace','Reports & analytics','Team & roles','Plans & upgrades','Integrations and AI tools','Settings, privacy and support']) assert.ok(source.includes(name),`Missing Academy lesson: ${name}`);
 for(const name of ['workspace-navigation-preview.mp4','contact-edit-preview.mp4','sales-pipeline-preview.mp4']) { const f=fs.statSync(new URL(`../public/academy/videos/${name}`,import.meta.url)); assert.ok(f.size>0); }
 assert.match(source,/does not yet enforce paid lesson restrictions/);
});


test('release 0.9.7 exposes Academy near the top of the sidebar and includes compact video previews',()=>{
 const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const overview=html.indexOf('data-view="overview"'); const academy=html.indexOf('data-view="academy"'); const contacts=html.indexOf('data-view="contacts"');
 assert.ok(overview>=0 && academy>overview && contacts>academy,'Academy should appear immediately after Overview');
 assert.match(css,/Academy navigation visibility and long-menu scrolling/);
 assert.match(app,/function academy\(\)/);
 for(const name of ['workspace-navigation-preview.mp4','contact-edit-preview.mp4','sales-pipeline-preview.mp4']) { const f=fs.statSync(new URL(`../public/academy/videos/${name}`,import.meta.url)); assert.ok(f.size>0 && f.size<2_000_000); }
});

test('release 0.9.8 provides expanded reusable navigation and detailed AI provider diagnostics',()=>{const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');assert.match(css,/width:292px/);assert.match(css,/\.nav-item:focus-visible/);assert.match(js,/Details: \$\{error\.message\}/);});
