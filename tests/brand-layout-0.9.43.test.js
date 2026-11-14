import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
test('sidebar brand uses compact mark without oversized banner',()=>{assert.match(html,/class="brand sidebar-brand"/);assert.doesNotMatch(html,/class="brand-banner"/);assert.match(css,/\.sidebar-brand \.brand-mark\{width:39px!important;height:39px!important/);});
test('sidebar navigation stays expanded when pointer is away',()=>{assert.match(css,/\.sidebar:not\(:hover\):not\(:focus-within\) \.nav-label\{width:auto!important/);assert.match(css,/\.sidebar\{width:255px!important;min-width:255px!important/);});
