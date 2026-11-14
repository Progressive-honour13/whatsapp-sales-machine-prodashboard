import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../public/styles.css',import.meta.url),'utf8');
test('desktop sidebar remains full width and fully expanded on hover and away from hover',()=>{
 assert.match(css,/#sidebar\.sidebar\{width:292px!important;flex:0 0 292px!important/);
 assert.match(css,/#sidebar\.sidebar:hover,#sidebar\.sidebar:focus-within\{width:292px!important/);
 assert.match(css,/#sidebar \.nav-item \.nav-label[^}]*opacity:1!important/);
});
test('floating WSM PRO brand shows letters in sequence and keeps hover size stable',()=>{
 assert.match(html,/class="wsm-float-wordmark" aria-label="WSM PRO"/);
 for(const letter of ['W','S','M','P','R','O'])assert.ok(html.includes(`float-letter letter-${letter.toLowerCase()}">${letter}</span>`),letter);
 assert.match(css,/@keyframes wsm-brand-drift/);
 assert.match(css,/@keyframes wsm-letter-light/);
 assert.match(css,/\.wsm-float-wordmark:hover\{transform:none;filter:none;\}/);
});
test('floating brand respects reduced-motion and is desktop-only',()=>{
 assert.match(css,/@media\(max-width:720px\)\{\.wsm-float-wordmark\{display:none\}\}/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
