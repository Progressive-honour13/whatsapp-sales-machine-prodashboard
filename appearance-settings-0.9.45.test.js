import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const publicApp = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
test('Appearance settings has its own panel and theme controls', () => {
  assert.match(app, /settingsSection==='appearance'\)panel=/);
  assert.match(app, /data-action="theme-light"/);
  assert.match(app, /data-action="theme-dark"/);
  assert.match(app, /Your selection is saved in this browser/);
});
test('Appearance and Data & backups remain separate settings panels', () => {
  assert.match(app, /settingsSection==='appearance'\)panel=.*?else if\(settingsSection==='account'\)/s);
  assert.match(app, /DATA ADMINISTRATION[\s\S]*?Data & backups/);
  assert.equal(app, publicApp);
});
