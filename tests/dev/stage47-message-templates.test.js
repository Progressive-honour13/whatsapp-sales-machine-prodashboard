// Message templates from start to end in the browser: add, change, find by use, keep, and stay inside the own business.
import test,{after} from 'node:test';import assert from 'node:assert/strict';
import {startRig} from '../../dev/rig.mjs';import {opt,open,nav,text,saveForm,closeAll,quit,errors} from '../../dev/browser.mjs';
const r=await startRig();after(async()=>{await closeAll();await quit();await r.stop()});
test('a message template is added, changed, filed under its use, and no other business sees it',opt,async()=>{
 const p=await open(r,1);await nav(p,'messages');await p.locator('#viewRoot [data-action*="template"]').first().click();await p.waitForSelector('#f_body');
 await p.fill('#f_name','Thank you note');await p.selectOption('#f_category','customer_support');await p.fill('#f_body','Thank you for your order.');await saveForm(p);assert.match(await text(p),/Thank you note/);
 const row=async()=>(await r.db.query("select * from message_templates where name like 'Thank you%'")).rows;let [t]=await row();assert.equal(t.category,'customer_support');assert.equal(t.workspace_id,r.A);
 await p.click(`[data-action=edit-template][data-id="${t.id}"]`);await p.waitForSelector('#f_body');assert.equal(await p.inputValue('#f_body'),'Thank you for your order.');await p.fill('#f_body','Thank you, and see you soon.');await p.selectOption('#f_category','follow_up');await saveForm(p);
 [t]=await row();assert.equal(t.body,'Thank you, and see you soon.');assert.equal(t.category,'follow_up');assert.equal((await row()).length,1);
 const q=await open(r,4);await nav(q,'messages');assert.match(await text(q),/template/i);assert.doesNotMatch(await text(q),/Thank you/);
});
test('no script errors',()=>assert.deepEqual(errors,[]));
test('addresses that people type or saved earlier lead to the right page',async()=>{for(const [f,to] of [['/login','/app'],['/signin','/app'],['/sign-in','/app'],['/dashboard','/app'],['/signup','/register'],['/create-account','/register'],['/privacy','/legal/privacy'],['/terms','/legal/terms'],['/refunds','/legal/refunds']]){const x=await fetch(r.base+f,{redirect:'manual'});assert.equal(x.status,302,f);assert.equal(x.headers.get('location'),to)}assert.equal((await fetch(r.base+'/nothing-here')).status,404)});
