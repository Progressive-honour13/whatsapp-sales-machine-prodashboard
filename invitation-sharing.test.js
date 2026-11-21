import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');

test('0.9.38 creates copyable invitation codes and acceptance links',()=>{
  assert.match(app,/data-action="copy-invite-code"/);
  assert.match(app,/data-action="copy-invite-link"/);
  assert.match(app,/searchParams\.set\('invite',code\)/);
});

test('0.9.38 offers WhatsApp and email invitation sharing',()=>{
  assert.match(app,/data-action="share-invite-whatsapp"/);
  assert.match(app,/data-action="share-invite-email"/);
  assert.match(app,/https:\/\/wa\.me\/\?text=/);
  assert.match(app,/mailto:\?subject=/);
});

test('0.9.38 pre-fills the join form from an invitation URL',()=>{
  assert.match(app,/new URLSearchParams\(window\.location\.search\)\.get\('invite'\)/);
  assert.match(app,/api\('\/api\/workspaces\/join'/);
});

test('0.9.39 adds a prominent Join Workspace navigation item and dedicated paste screen',()=>{
  const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(html,/class="nav-item nav-item-special" data-view="join-workspace"/);
  assert.match(app,/data-action="paste-workspace-invite"/);
  assert.match(app,/data-action="repaste-workspace-invite"/);
  assert.match(app,/data-action="join-workspace-from-page"/);
  assert.match(app,/navigator\.clipboard\.readText/);
});

test('Join Workspace shows paste, re-paste, Join Workspace and Go to Dashboard controls',()=>{
  assert.match(app,/data-action="paste-workspace-invite"/);
  assert.match(app,/data-action="repaste-workspace-invite"/);
  assert.match(app,/data-action="join-workspace-from-page"/);
  assert.match(app,/data-action="go-dashboard"/);
  assert.match(app,/if\(action==='go-dashboard'\)\{return go\('overview'\)\}/);
});

test('workspace owners can copy a complete invitation message for sharing anywhere',()=>{
  assert.match(app,/data-action="copy-invite-message"/);
  assert.match(app,/Copy full message to share anywhere/);
  assert.match(app,/action==='copy-invite-link'\?invite\.url:message/);
  assert.match(app,/SMS, Telegram, Facebook, or any messaging app/);
});

test('Join Workspace clearly directs workspace owners to create and share invitations',()=>{
  assert.match(app,/Inviting someone to your workspace\?/);
  assert.match(app,/data-view="team"/);
  assert.match(app,/Go to Team &amp; Roles to create an invitation/);
});
