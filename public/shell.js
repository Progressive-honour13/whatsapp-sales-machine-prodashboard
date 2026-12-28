// The frame around every page: side menu, top bar, small menus and phone navigation. Customers and the platform administrator use the same parts with different menus.
import {icon} from './icons.js';
const all=null,lead=['owner','admin'],money=['owner','admin','finance','auditor','manager'];
// [page, words, icon, options]. roles: who sees it. tier: the plan it needs. The server checks both again.
export const CUSTOMER=[
 ['Overview',[['overview','Dashboard','layout-dashboard'],['onboarding','Getting started','rocket',{roles:['owner','admin','manager']}]]],
 ['Sales and customers',[['contacts','Leads & contacts','users'],['find-leads','Find leads','user-search'],['pipeline','Sales pipeline','square-kanban'],['find-opportunities','Opportunities','target'],['inbox','WhatsApp inbox','message-circle'],['support','Customer support','life-buoy']]],
 ['Productivity',[['tasks','Tasks & follow-ups','list-checks'],['calendar','Calendar','calendar-days'],['notifications','Notifications','bell'],['automation','Automation','workflow',{tier:2}],['messages','Message templates','file-text']]],
 ['Business management',[['products','Products & services','package'],['orders','Orders','shopping-bag'],['inventory','Inventory','boxes'],['documents','Documents','files'],['ecommerce','E-commerce','store'],['education','Education workspace','school',{when:w=>w.business_type==='education'}],['reports','Reports and insights','chart-column']]],
 ['Intelligence',[['ai-assistant','AI sales assistant','sparkles'],['ai-drafting','AI drafting','pen-line'],['ai-support','AI support replies','headset',{tier:3}],['ai-intelligence','Business insights','lightbulb',{tier:3}]]],
 ['Learning',[['academy','Academy','graduation-cap'],['library','My learning','library'],['/resources','Resources','book-open']]],
 ['Grow',[['community','Community & directory','messages-square'],['promote','Promote my business','megaphone'],['referrals','Recommend WSM Pro','gift']]],
 ['Workspace',[['team','Team and members','user-cog'],['roles','Roles and permissions','id-card-lanyard'],['settings','Workspace settings','settings'],['integrations','Integrations','plug',{roles:lead}],['plans','Billing and subscription','credit-card',{roles:money}],['security','Security & privacy','shield-check'],['backup-monitoring','Backup & monitoring','database-backup',{roles:[...lead,'data_protection','auditor']}],['admin','Owner administration','crown',{roles:lead}]]]
];
export function createShell({$,$$,esc,translate,pageTitle}){
 const TIER=['Free','Basic','Growth','Business','Enterprise'];let drawn='';
 const groups=()=>{try{return JSON.parse(localStorage.getItem('wsm_menu')||'{}')}catch{return {}}};
 // The menu lists only pages this person can use. A page that needs a higher plan stays visible, with the plan's name.
 function menu(list,{role='',tier=null,workspace={},label='Main menu'}={}){
  const shut=groups(),show=o=>(!o?.roles||o.roles.includes(role))&&(!o?.when||o.when(workspace)),html=list.map(([title,items],g)=>[title,items.filter(i=>show(i[3])),g]).filter(([,i])=>i.length).map(([title,items,g])=>{const closed=Boolean(shut[title]);return `<section class="nav-group" data-nav-group="${g}"><h2><button class="nav-group-toggle" type="button" data-group-toggle="${g}" data-name="${esc(title)}" aria-expanded="${!closed}" aria-controls="ng${g}"><span class="nav-label">${title}</span>${icon('chevron-down')}</button></h2><div class="nav-group-items ${closed?'collapsed':''}" data-group-items="${g}" id="ng${g}">${items.map(([v,t,i,o])=>v[0]==='/'?`<a class="nav-item" href="${v}" target="_blank" rel="noopener">${icon(i)}<span class="nav-label">${t}</span>${icon('arrow-up-right','far')}</a>`:`<button class="nav-item" type="button" data-view="${v}">${icon(i)}<span class="nav-label">${t}</span>${o?.tier&&tier!==null&&tier<o.tier?`<span class="nav-plan" title="Needs the ${TIER[o.tier]} plan or higher">${icon('lock')}${TIER[o.tier]}</span>`:''}</button>`).join('')}</div></section>`}).join('');
  const nav=$('#featureNav');nav.setAttribute('aria-label',label);if(html!==drawn){nav.innerHTML=html;drawn=html}return nav}
 const closeMenus=(not)=>$$('.pop:not([hidden])').forEach(p=>{if(p===not)return;p.hidden=true;$(`[data-pop="${p.id}"]`)?.setAttribute('aria-expanded','false')});
 const side=()=>$('#sidebar'),small=()=>matchMedia('(max-width:1099px)').matches,drawer=on=>{side().classList.toggle('open',on);$('#menuBtn').setAttribute('aria-expanded',String(on));document.body.classList.toggle('menu-open',on);if(on)setTimeout(()=>side().querySelector('.nav-item.active,.nav-item')?.focus(),40)};
 document.addEventListener('click',e=>{const t=e.target.closest?.('button,a,.scrim');
  const g=t?.closest('[data-group-toggle]');if(g){const shut=groups();setTimeout(()=>{shut[g.dataset.name]=g.getAttribute('aria-expanded')!=='true';try{localStorage.setItem('wsm_menu',JSON.stringify(shut))}catch{}});return}
  const b=t?.closest('[data-pop]');if(b){const p=$('#'+b.dataset.pop),open=p.hidden;closeMenus(p);p.hidden=!open;b.setAttribute('aria-expanded',String(open));if(open)p.querySelector('button,a,input')?.focus();return}
  if(t?.id==='menuBtn'||t?.id==='tabMenu'){drawer(!side().classList.contains('open'));return}
  if(t?.classList.contains('scrim')||t?.id==='closeMenu'){drawer(false);return}
  if(!e.target.closest?.('.pop')||t)closeMenus()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const p=$$('.pop:not([hidden])')[0];if(p){closeMenus();$(`[data-pop="${p.id}"]`)?.focus();return}if(small()&&side().classList.contains('open')){drawer(false);$('#menuBtn').focus()}}
  // Arrow keys move inside an open small menu.
  const p=e.target.closest?.('.pop');if(p&&['ArrowDown','ArrowUp'].includes(e.key)){const l=[...p.querySelectorAll('button:not([disabled]),a,select')],i=l.indexOf(document.activeElement);if(i<0)return;e.preventDefault();l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length].focus()}
  if(e.key==='Tab'&&small()&&side().classList.contains('open')){const l=[...side().querySelectorAll('button,a')].filter(x=>x.offsetParent),a=l[0],z=l.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}
  if(e.key==='/'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!$('dialog[open]')&&$('#topQ')?.offsetParent){e.preventDefault();$('#topQ').focus()}});
 // On a phone a table row becomes a small card, so each cell carries the name of its column.
 const name=t=>{const h=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim());if(!h.length)return;t.classList.add('stack');t.querySelectorAll('tbody tr').forEach(r=>[...r.children].forEach((c,i)=>{if(h[i]&&!c.dataset.label&&c.colSpan===1)c.dataset.label=h[i]}));const w=t.closest('.table-wrap');if(w&&w.scrollWidth>w.clientWidth+1&&!w.hasAttribute('tabindex')){w.tabIndex=0;w.setAttribute('role','region');w.setAttribute('aria-label','Table, scroll sideways to see all of it')}};
 new MutationObserver(()=>{$$('#viewRoot table:not(.plain)').forEach(name);$$('#viewRoot .g-tabs .btn.primary').forEach(b=>{if(b.parentElement.scrollWidth>b.parentElement.clientWidth&&!b.dataset.seen){b.dataset.seen=1;b.scrollIntoView({block:'nearest',inline:'center'})}})}).observe($('#viewRoot'),{childList:true,subtree:true});
 // The picture of the logo is optional; the name stays when it cannot load.
 $$('.brand-mark img').forEach(i=>{const off=()=>i.closest('.brand-mark').classList.add('no-logo');if(i.complete&&!i.naturalWidth)off();i.addEventListener('error',off)});
 return {menu,closeMenus,drawer,
  mark(view){$$('.nav-item,.tab-item').forEach(b=>{const on=b.dataset.view===view;b.classList.toggle('active',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});$$('.nav-group').forEach(g=>{const has=!!g.querySelector('.nav-item.active');g.classList.toggle('contains-active',has);if(has){g.querySelector('.nav-group-items').classList.remove('collapsed');g.querySelector('.nav-group-toggle').setAttribute('aria-expanded','true')}});if(!small())$('.nav-item.active')?.scrollIntoView?.({block:'nearest'})},
  count(n){for(const b of $$('.nav-item[data-view="notifications"],#bellBtn')){let dot=$('.nav-count',b);if(!n){dot?.remove();if(b.id==='bellBtn')b.setAttribute('aria-label','Notifications');continue}if(!dot){dot=document.createElement('span');dot.className='nav-count';b.append(dot)}dot.textContent=n>99?'99+':n;if(b.id==='bellBtn')b.setAttribute('aria-label',`Notifications, ${dot.textContent} unread`);else dot.setAttribute('aria-label',`${n} unread`)}}}
}
