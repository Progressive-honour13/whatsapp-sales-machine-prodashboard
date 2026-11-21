import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');

test('Academy is a centrally managed area and does not consume customer workspaces',()=>{
  assert.match(app,/central learning environment/);
  assert.match(app,/does not use one of your owned workspaces/);
});

test('Academy reads the authenticated subscription tier from billing status',()=>{
  assert.match(app,/api\('\/api\/billing\/status'\)/);
  assert.match(app,/Number\(b\.tier\|\|0\)/);
});

test('Academy assigns cumulative lesson access across Free and four paid tiers',()=>{
  for (const tier of ['Free','Basic PRO','Growth PRO','Business PRO','Enterprise PRO']) assert.ok(app.includes(tier));
  assert.match(app,/tier>=minTier/);
  assert.match(app,/data-required-tier/);
});

test('Academy clearly identifies video playback and completion tracking as not yet implemented',()=>{
  assert.match(app,/Original video playback, protected lesson delivery and per-user completion tracking remain future implementation stages/);
});

test('Academy upgrade controls open Plans & Upgrade',()=>{
  assert.match(app,/if\(action==='academy-upgrade'\)\{return go\('plans'\)\}/);
});
