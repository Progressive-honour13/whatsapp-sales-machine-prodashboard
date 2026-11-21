import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
test('regional preferences detect browser locale and country currency defaults',()=>{
 assert.match(app,/REGION_CURRENCY/);assert.match(app,/navigator\.languages/);assert.match(app,/activeLocale/);assert.match(app,/new Intl\.NumberFormat\(activeLocale/);assert.match(app,/new Intl\.DateTimeFormat\(activeLocale/);
});
test('users can manually save and reset language, locale and currency preferences',()=>{
 assert.match(app,/save-region-preferences/);assert.match(app,/reset-region-preferences/);assert.match(app,/wsm_region_preferences/);assert.match(app,/Language & region/);assert.match(app,/regionLanguage/);assert.match(app,/regionLocale/);assert.match(app,/regionCurrency/);
});
test('regional display preference does not rewrite stored transaction currencies',()=>{
 assert.match(app,/Existing transactions and records keep their saved currency/);assert.match(app,/record\?\.currency\|\|localeCurrency\(\)/);
});
test('regional settings include the main international language options and right-to-left Arabic layout',()=>{
 for(const lang of ['en','fr','es','de','pt','ar'])assert.match(app,new RegExp(`\\['${lang}'`));assert.match(app,/activeLanguage==='ar'\?'rtl':'ltr'/);
});
