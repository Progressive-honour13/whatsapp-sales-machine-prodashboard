// Usage: node dev/screenshots.mjs <folder>   Pictures for the documents, with invented records only.
import {startRig,plan} from './rig.mjs';import {demo} from './demo-data.mjs';import {uid} from './db.mjs';import * as B from './browser.mjs';
const to=process.argv[2],r=await startRig({env:{WSM_PLATFORM_ADMIN_USER_IDS:uid(5),WSM_CHECKOUT_ENABLED:'true',WSM_ADS_ENABLED:'true'},before:(db,{A})=>plan(db,A,1,'business_monthly')});await demo(r.db,r.A);await r.db.query(`update auth.users set email=(array['ada@harbour.example','tobi@harbour.example','lena@harbour.example','bola@market.example','owner@platform.example'])[right(id::text,2)::int] where right(id::text,2)::int<=5`);
await r.call(5,'POST','/api/admin/commerce/proposals',{});await r.call(4,'PUT','/api/commerce/partner',{organisation:'Bola Bakes',about:'We bake for offices in one city.',agreed:true});
const shot=(p,n)=>p.screenshot({path:`${to}/${n}.jpg`,type:'jpeg',quality:72}),go=async(u,path,list,size,tag)=>{const p=await B.context(r,{viewport:size});p.setDefaultTimeout(20000);await B.login(p,r,u,path);await B.settle(p);await p.mouse.move(2,300);for(const [v,name] of list){await B.nav(p,v);await shot(p,`${tag}-${name}`)}return p};
const D={width:1440,height:900},M={width:390,height:844};
let p=await go(1,'/app',[['overview','dashboard'],['contacts','leads'],['pipeline','pipeline'],['calendar','calendar'],['roles','roles']],D,'customer-desktop');await B.nav(p,'overview');await p.evaluate(()=>document.querySelector('.charts').scrollIntoView());await p.waitForTimeout(200);await shot(p,'customer-desktop-charts');await p.evaluate(()=>{scrollTo(0,0);document.documentElement.dataset.theme='dark'});await shot(p,'customer-desktop-dark');
p=await go(1,'/app',[['overview','dashboard'],['contacts','leads'],['calendar','calendar']],M,'customer-phone');await p.click('#menuBtn');await p.waitForTimeout(250);await shot(p,'customer-phone-menu');
await go(3,'/app',[['overview','dashboard']],D,'auditor-desktop');
await go(5,'/admin',[['adm-home','dashboard'],['adm-revenue','revenue'],['adm-prices','prices'],['adm-commercial','commercial-settings'],['adm-users','users'],['adm-health','system-health']],D,'admin-desktop');
p=await go(5,'/admin',[['adm-home','dashboard'],['adm-revenue','revenue']],M,'admin-phone');
console.log(B.errors);await B.quit();await r.stop();process.exit();
