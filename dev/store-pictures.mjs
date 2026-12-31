// Usage: node dev/store-pictures.mjs   Makes the product pictures for the website and the app stores. Real pages, invented records only.
import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {startRig,plan} from './rig.mjs';import {demo} from './demo-data.mjs';import {uid} from './db.mjs';import * as B from './browser.mjs';
const r=await startRig({before:(db,{A})=>plan(db,A,1,'enterprise_monthly')});await demo(r.db,r.A);await r.db.query(`update auth.users set email=(array['ada@harbour.example','tobi@harbour.example'])[right(id::text,2)::int] where right(id::text,2)::int<=2`);
await r.db.query(`delete from opportunities where workspace_id=$1 and title='Opportunity A'`,[r.A]);const l=(await r.db.query('select l.id from academy_lessons l join academy_courses c on c.id=l.course_id where c.number<=2 order by c.number,l.position limit 8')).rows;for(const x of l)await r.call(1,'POST','/api/academy/lessons/'+x.id,{done:true});
const PAGES=[['overview','dashboard'],['contacts','contacts'],['pipeline','pipeline'],['tasks','tasks'],['orders','orders'],['academy','academy'],['reports','reports']];
const run=async(folder,viewport,deviceScaleFactor)=>{fs.mkdirSync(folder,{recursive:true});const p=await B.context(r,{viewport,deviceScaleFactor});p.setDefaultTimeout(20000);await B.login(p,r,1);await p.evaluate(()=>{const e=document.querySelector('#userEmail');if(e)e.textContent='ada@harbour.example'});for(const [v,n] of PAGES){await B.nav(p,v);await p.waitForTimeout(300);await p.screenshot({path:`${folder}/${n}.png`})}await p.context().close()};
const T='/tmp/wsm-pictures';fs.rmSync(T,{recursive:true,force:true});
await run(T+'/web',{width:1280,height:800},1);await run(T+'/android',{width:360,height:640},3);await run(T+'/iphone',{width:440,height:956},3);await run(T+'/ipad',{width:1032,height:1376},2);
console.log(B.errors);await B.quit();await r.stop();
execFileSync('python3',['-c',`
import os
from PIL import Image,ImageDraw,ImageFont
T='${T}'
os.makedirs('public/pictures',exist_ok=True)
for f in sorted(os.listdir(T+'/web')): Image.open(f'{T}/web/{f}').convert('RGB').save('public/pictures/'+f.replace('.png','.webp'),quality=80,method=6)
Image.open(T+'/android/dashboard.png').convert('RGB').save('public/pictures/phone-dashboard.webp',quality=78,method=6)
for d in('android','iphone','ipad'):
  os.makedirs('docs/store/'+d,exist_ok=True)
  for i,n in enumerate(['dashboard','contacts','pipeline','tasks','orders','academy'],1): Image.open(f'{T}/{d}/{n}.png').convert('RGB').save(f'docs/store/{d}/{i}-{n}.jpg',quality=84,optimize=True)
`],{stdio:'inherit'});process.exit();
