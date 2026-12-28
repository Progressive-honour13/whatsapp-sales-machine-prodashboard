// "Show me around": a short tour of the real menu, one page at a time. It changes nothing and can be closed at any step.
const STEPS=[
 ['overview','Dashboard','Your day at a glance: overdue tasks, today’s work, open sales and unread messages. Everything here is counted from your own records.'],
 ['contacts','Leads and contacts','Everybody you sell to. Add one by one, or import a file. Tags, extra fields and saved groups help you find the right people again.'],
 ['pipeline','Sales pipeline','Every possible sale moves from first interest to won or lost. An owner or manager can rename the stages to fit your business.'],
 ['tasks','Tasks and follow-ups','What to do next, for whom, and by when. Late tasks also appear in your notifications.'],
 ['inbox','WhatsApp inbox','Customer messages arrive here after an owner connects a WhatsApp Business number under Integrations. Until then it stays empty.'],
 ['products','Products and orders','Save what you sell once, then add it to orders. Invoices and receipts are made from the order.'],
 ['academy','Academy','Short lessons on selling with WhatsApp, with exercises and a quiz.'],
 ['settings','Workspace settings','Your business details, team, security and data export. You can start this tour again from your account menu.']
];
export function createTour({$,$$,translate}){let i=0,d=null;
 const mark=on=>{$$('.tour-on').forEach(b=>b.classList.remove('tour-on'));if(!on)return;const b=$(`.nav-item[data-view="${on}"]`);if(b){b.closest('.nav-group-items')?.classList.remove('collapsed');b.classList.add('tour-on');b.scrollIntoView?.({block:'center'})}},list=()=>STEPS.filter(s=>$(`.nav-item[data-view="${s[0]}"]`));
 const draw=()=>{const l=list(),s=l[i];mark(s[0]);d.innerHTML=`<p class="subtle">Step ${i+1} of ${l.length}</p><h2 id="tourTitle" tabindex="-1">${s[1]}</h2><p>${s[2]}</p><div class="modal-actions"><button class="btn ghost" type="button" data-t="close">Close</button>${i?'<button class="btn ghost" type="button" data-t="back">Back</button>':''}<button class="btn primary" type="button" data-t="next">${i<l.length-1?'Next':'Finish'}</button></div>`;translate(d);$('#tourTitle').focus()};
 return {start(){if(d)return;i=0;d=document.createElement('dialog');d.className='tour';d.setAttribute('aria-labelledby','tourTitle');d.addEventListener('click',e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;if(t==='back')i--;else if(t==='next'&&i<list().length-1)i++;else return d.close();draw()});d.addEventListener('close',()=>{mark();d.remove();d=null});document.body.append(d);d.showModal();draw()}}}
