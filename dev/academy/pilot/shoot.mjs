import fs from 'node:fs';import {chromium} from '/home/claude/wsm/node_modules/playwright-core/index.mjs';
const j=JSON.parse(fs.readFileSync('/home/claude/pilot/data/test-site.json')),K=fs.readFileSync('/home/claude/pilot/data/running.txt','utf8').trim(),L='http://127.0.0.1:4400';
const b=await chromium.launch({executablePath:['/usr/bin/google-chrome','/usr/bin/chromium'].find(fs.existsSync),args:['--no-sandbox']}),c=await b.newContext({viewport:{width:1280,height:720},deviceScaleFactor:3,locale:'en-NG',timezoneId:'Africa/Lagos',reducedMotion:'reduce'}),p=await c.newPage(),out={};
const calm=async()=>{await p.waitForLoadState('networkidle');await p.waitForTimeout(500)},shot=async(n,sel={})=>{await p.evaluate(()=>document.querySelector('#toast')?.classList.add('hidden'));await p.screenshot({path:`/home/claude/pilot/${n}.png`});out[n]={};for(const [k,s] of Object.entries(sel)){const l=p.locator(s).locator('visible=true').first();out[n][k]=await l.count()?await l.boundingBox():null}};
await p.goto(L+'/app');await p.fill('#authEmail','customer@wsm-test.example');await p.fill('#authPassword',j.passwords['customer@wsm-test.example']);await p.check('#authConsent');await p.click('#authSubmit');await p.waitForSelector('#appShell:not(.hidden)');await calm();await p.locator('.tour [data-t=close]').click({timeout:3000}).catch(()=>{});await calm();
await shot('dash',{menu:'.sidebar, nav',pipe:'#viewRoot section, #viewRoot .hero',late:'.fig:has-text("Overdue tasks")',leads:'.fig:has-text("Total leads")'});

await p.mouse.move(700,400);await p.evaluate(()=>window.scrollTo(0,300));await calm();await shot('dash2',{late:'.fig:has-text("Overdue tasks")',money:'.fig:has-text("Payments received")',grid:'.figs, .fig'});
await p.locator('.fig:has-text("Overdue tasks")').click();await calm();await p.evaluate(()=>window.scrollTo(0,0));await calm();const sel=p.locator('#viewRoot select').first();await shot('tasks',{filter:'#viewRoot select >> nth=0'});
await sel.selectOption({label:'Overdue'});await calm();await shot('late',{filter:'#viewRoot select >> nth=0',row:'#viewRoot tbody tr >> nth=0',name:'#viewRoot tbody tr >> nth=0 >> td >> nth=1',due:'#viewRoot tbody tr >> nth=0 >> td >> nth=2',who:'#viewRoot tbody tr >> nth=0 >> td >> nth=5'});
console.log(await p.evaluate(()=>document.querySelector('#viewRoot tbody tr').outerHTML.slice(0,900)));

out.late.done=await p.locator('#viewRoot tbody tr >> nth=0 >> text=Mark done').boundingBox();
await p.locator('.nav-item[data-view=pipeline]').click();await calm();await p.evaluate(()=>window.scrollTo(0,0));await calm();await shot('pipe',{});
console.log(await p.evaluate(()=>JSON.stringify([...document.querySelectorAll('.deal')].slice(0,3).map(d=>[d.innerText,d.getBoundingClientRect(),d.parentElement.className]))));
out.pipe.deal=await p.locator('.deal').first().boundingBox();out.pipe.cols=await p.evaluate(()=>[...document.querySelectorAll('.deal')].map(d=>d.parentElement.parentElement).filter((x,i,a)=>a.indexOf(x)===i).map(x=>{const r=x.getBoundingClientRect();return [r.x,r.y,r.width,r.height,x.innerText.slice(0,30)]}));
await p.locator('.nav-item[data-view=tasks]').click();await calm();await p.locator('#viewRoot select').first().selectOption({label:'Overdue'});await calm();await p.locator('#viewRoot tbody tr >> nth=0 >> text=Mark done').click();await calm();await shot('six',{});console.log((await p.innerText('#viewRoot tbody')).split('\n').filter(x=>/2026/.test(x)).length);
fs.writeFileSync('/home/claude/pilot/boxes.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out));await b.close();
