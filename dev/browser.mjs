// Opens the real pages in Chrome against a rig. styles.local.css is a local copy of the live stylesheet and is never committed.
import fs from 'node:fs';import {chromium} from 'playwright-core';import {build} from 'esbuild';
export const exe=['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync),opt={skip:!exe&&'Chrome not installed'},hasCss=fs.existsSync('dev/styles.local.css');
let browser,bundle;export const errors=[];
export async function context(r,{viewport={width:1280,height:900},locale='en-US',timezoneId='UTC',reducedMotion='reduce'}={}){
 bundle??=(await build({stdin:{contents:`export {createClient} from '@supabase/supabase-js'`,resolveDir:process.cwd()},bundle:true,format:'esm',write:false})).outputFiles[0].text;browser??=await chromium.launch({executablePath:exe,args:['--no-sandbox']});
 const ctx=await browser.newContext({bypassCSP:true,locale,viewport,timezoneId,reducedMotion,acceptDownloads:true}),page=await ctx.newPage();page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
 await ctx.route('https://esm.sh/**',x=>x.fulfill({contentType:'text/javascript',body:bundle,headers:{'access-control-allow-origin':'*'}}));await ctx.route('**/config.js',x=>x.fulfill({contentType:'text/javascript',body:`window.WSM_CONFIG={supabaseUrl:${JSON.stringify(r.sb.url)},supabaseAnonKey:'x'}`}));await ctx.route('**/styles.css',x=>x.fulfill({contentType:'text/css',body:hasCss?fs.readFileSync('dev/styles.local.css','utf8'):'.hidden{display:none!important}'}));
 return page}
export async function login(p,r,user,path='/app'){await p.goto(r.base+path);await p.fill('#authEmail',`user${user}@example.test`);await p.fill('#authPassword','synthetic-only');await p.check('#authConsent');await p.click('#authForm button[type=submit]');await p.waitForSelector('#appShell:not(.hidden), #workspaceSetupScreen:not(.hidden)');await settle(p);return p}
export const open=async(r,user,o={})=>login(await context(r,o),r,user);
// Ready when no request has been running for a moment and nothing says it is loading.
export const settle=async p=>{await p.waitForTimeout(150);await p.waitForLoadState('networkidle');await p.waitForFunction(()=>!/^\s*Loading…/m.test(document.querySelector('#viewRoot').innerText)&&document.querySelector('#globalLoader').classList.contains('hidden'));await p.waitForTimeout(80)};
export const nav=async(p,v)=>{await p.evaluate(v=>document.querySelector(`.nav-item[data-view="${v}"]`).click(),v);await settle(p)};
export const text=p=>p.evaluate(()=>document.querySelector('#viewRoot').innerText);export const act=async(p,sel)=>{await p.locator(sel).first().click();await settle(p)};export const saveForm=async p=>{await p.click('#modalSave');await settle(p)};
export const pick=async(p,name,q)=>{await p.fill(`#f_${name}`,q);await p.locator(`#l_${name} .picker-option`).first().click()};
export const closeAll=async()=>{for(const c of browser?.contexts()||[])await c.close()},quit=async()=>{await browser?.close()};
