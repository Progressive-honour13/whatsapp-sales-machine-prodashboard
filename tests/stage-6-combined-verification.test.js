import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');

test('Free plan record limits are enforced server-side at the approved values',()=>{
  assert.match(server,/free:\{contacts:50,tasks:50,products:50,message_templates:10,opportunities:15\}/);
});

test('Plans screen shows the same approved Free plan limits',()=>{
  for (const label of ['Up to 50 contacts','Up to 50 tasks and follow-ups','Up to 50 products and services','Up to 10 message templates','Up to 15 sales opportunities']) assert.ok(app.includes(label),label);
  assert.doesNotMatch(app,/Up to 100 contacts|Up to 100 tasks|Up to 25 products and services|Up to 20 message templates|Up to 25 sales opportunities/);
});

test('Find Leads and Find Opportunities remain separate visible navigation entries',()=>{
  assert.match(html,/data-view="find-leads"/);
  assert.match(html,/data-view="find-opportunities"/);
  assert.ok(app.includes('function findLeads('));
  assert.ok(app.includes('function findOpportunities('));
});

test('Join Workspace exposes paste, re-paste, join and dashboard controls',()=>{
  for (const action of ['paste-workspace-invite','repaste-workspace-invite','join-workspace-from-page','go-dashboard']) assert.ok(app.includes(`data-action="${action}"`),action);
});

test('Workspace owner can copy an invitation message for sharing outside WhatsApp and email',()=>{
  assert.match(app,/data-action="copy-invite-message"/);
  assert.match(app,/Copy full message to share anywhere/);
});

test('Academy uses central learning area and reads subscription tier',()=>{
  assert.match(app,/central learning environment/);
  assert.ok(app.includes("api('/api/billing/status')"));
  assert.match(app,/tier>=minTier/);
  assert.match(app,/does not use one of your owned workspaces/);
});

test('Academy does not claim that video playback or progress tracking is already complete',()=>{
  assert.match(app,/Original video playback, protected lesson delivery and per-user completion tracking remain future implementation stages/);
});

test('Root and public browser entry points are kept in sync',()=>{
  const rootApp=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
  const publicApp=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
  const rootHtml=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.equal(rootApp,publicApp);
  assert.equal(rootHtml,html);
});

test('Paid tier record limits remain unchanged and are explicitly defined',()=>{
  assert.match(server,/basic:\{contacts:1000,tasks:1000,products:100,message_templates:100,opportunities:250\}/);
  assert.match(server,/growth:\{contacts:5000,tasks:5000,products:500,message_templates:500,opportunities:1500\}/);
  assert.match(server,/business:\{contacts:25000,tasks:25000,products:2500,message_templates:2500,opportunities:10000\}/);
  assert.match(server,/enterprise:\{contacts:100000,tasks:100000,products:10000,message_templates:10000,opportunities:50000\}/);
});

test('Record limits are counted within the active workspace before create',()=>{
  assert.match(server,/select\('id',\{count:'exact',head:true\}\)\.eq\('workspace_id',req\.activeWorkspaceId\)/);
  assert.match(server,/PLAN_RECORD_LIMIT_REACHED/);
});

test('Invitation acceptance retains API validation and role membership checks',()=>{
  assert.match(server,/\/api\/workspaces\/join/);
  assert.match(server,/workspace_members/);
  assert.match(server,/invite\.expires_at|expires_at/);
});


test('0.9.41 keeps the desktop sidebar width and inner spacing stable on hover',()=>{
 const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
 assert.match(css,/width:292px!important;min-width:292px!important;max-width:292px!important/);
 assert.match(css,/scrollbar-gutter:stable!important/);
 assert.match(css,/transition:none!important/);
});

test('0.9.41 exposes AI drafting, TinyFish and WhatsApp trial access without WSM plan gates',()=>{
 const js=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
 for(const label of ['Available to all users for testing.','No WSM PRO subscription is required'])assert.ok(js.includes(label),label);
 for(const route of ["'/api/integrations/ai/draft',auth,async(req,res)=>","'/api/integrations/tinyfish/search',auth,async(req,res)=>","'/api/integrations/tinyfish/fetch',auth,async(req,res)=>","'/api/integrations/whatsapp/send',auth,async(req,res)=>"])assert.ok(server.includes(route),route);
});
