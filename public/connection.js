// Protected work needs the server. The browser's own "online" sign is only a hint: this asks the server itself, stops all work while it does not answer, and checks the person's rights again before work goes on.
export const LOST='INTERNET CONNECTION LOST. WSM PRO REQUIRES AN ACTIVE INTERNET CONNECTION. PLEASE CHECK YOUR NETWORK AND RECONNECT.';
export function createConnection({signedIn,beat,comeBack,every=60000,waits=[3000,5000,8000,15000]}){
 let lost=false,checking=false,box=null,testing=null,timer=0,used=true,tries=0;
 for(const t of ['pointerdown','keydown','wheel','touchstart'])addEventListener(t,()=>{used=true},{passive:true,capture:true});
 const reach=async()=>{try{const r=await fetch('/api/health',{cache:'no-store',signal:AbortSignal.timeout(8000)});return r.ok&&(await r.json()).ok===true}catch{return false}};
 const show=()=>{if(box)return;box=document.createElement('dialog');box.id='netLost';box.className='net-lost';box.setAttribute('role','alertdialog');box.setAttribute('aria-labelledby','netLostText');box.innerHTML=`<h2 id="netLostText">${LOST}</h2><p id="netLostNote" role="status">Nothing you do now is saved or sent. What you typed stays on this page.</p><button type="button" class="btn primary">Try again now</button>`;box.addEventListener('cancel',e=>e.preventDefault());box.querySelector('button').addEventListener('click',()=>retry());document.body.append(box);box.showModal()};
 const hide=()=>{box?.close();box?.remove();box=null},plan=()=>{clearTimeout(timer);timer=setTimeout(retry,waits[Math.min(tries++,waits.length-1)])};
 async function retry(){if(!lost||checking)return;clearTimeout(timer);const b=box?.querySelector('button'),n=box?.querySelector('#netLostNote');if(b)b.disabled=true;if(await reach()){checking=true;if(n)n.textContent='Connected. Checking your sign-in, your plan and your rights…';try{const ok=await comeBack();checking=false;if(ok!==null){lost=false;tries=0;hide();return}}catch{checking=false}}if(b)b.disabled=false;if(n)n.textContent='Still no connection. Nothing was saved or sent. We keep trying.';if(lost)plan()}
 // One failed request can be chance. The server is asked twice before work is stopped.
 function suspect(){if(lost||!signedIn())return testing||Promise.resolve();return testing??=(async()=>{if(!await reach()){await new Promise(r=>setTimeout(r,1200));if(!await reach()&&signedIn()){lost=true;tries=0;show();plan()}}})().finally(()=>{testing=null})}
 async function pulse(){if(document.hidden||lost||!signedIn())return;const active=used;used=false;try{await beat(active)}catch{used=used||active;await suspect()}}
 setInterval(pulse,every);document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse()});addEventListener('offline',suspect);addEventListener('online',()=>{if(lost)retry()});
 return {suspect,pulse,get blocked(){return lost&&!checking},get lost(){return lost},off(){lost=false;checking=false;clearTimeout(timer);hide()}};
}
