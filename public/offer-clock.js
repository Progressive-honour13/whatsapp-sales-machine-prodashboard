// The Lifetime PRO offer and its countdown, for the website and the app.
// The time comes from the server, never from the clock of the phone or computer. Between two answers it is measured with performance.now(), which nobody can set.
const DAY=86400,WAT=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Lagos',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export const offerDate=iso=>{const p=Object.fromEntries(WAT.formatToParts(new Date(iso)).map(x=>[x.type,x.value]));return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute}`};
const naira=k=>'₦'+(Number(k)/100).toLocaleString('en-NG');
// Whole seconds that are left. It reaches 0 exactly at the end and never goes below.
export const left=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return {d:Math.floor(s/DAY),h:Math.floor(s%DAY/3600),m:Math.floor(s%3600/60),s:s%60,total:s}};
// Nothing when there is no offer with an end: the regular price has no countdown.
export function offerHtml(life){if(!life?.offer_ends_at)return '';const next=life.next_price?.amount_kobo,last=next&&Number(next)===Number(life.subscriber_kobo);
 return `<div class="offer" data-offer-ends="${life.offer_ends_at}" data-offer-now="${life.server_now}"><p class="offer-what"><strong>Introductory offer</strong> until ${offerDate(life.offer_ends_at)} (Nigerian time)${next?`. Then ${naira(next)}${last?', the regular price':''}`:''}.</p><div class="offer-clock" role="timer" aria-label="Time left in this offer">${[['d','days'],['h','hours'],['m','minutes'],['s','seconds']].map(([k,w])=>`<span><b data-u="${k}">–</b> ${w}</span>`).join('')}</div></div>`}
// ask() brings {server_now,offer_ends_at} fresh from the server. ended() runs once, when the offer is over.
export function runOffer(box,{ask,ended}){if(!box||box.dataset.running)return;box.dataset.running='1';let base=null,end=Date.parse(box.dataset.offerEnds),timer=0,done=false,asking=false;
 const set=(now,at)=>{base=now-at},now=()=>base+performance.now();
 const finish=()=>{if(done)return;done=true;clearTimeout(timer);document.removeEventListener('visibilitychange',look);clearInterval(often);for(const b of box.querySelectorAll('[data-u]'))b.textContent=b.dataset.u==='d'?'0':'00';setTimeout(ended,1200)};
 const draw=()=>{clearTimeout(timer);if(!box.isConnected){document.removeEventListener('visibilitychange',look);clearInterval(often);return}if(base===null)return;const ms=end-now(),t=left(ms);for(const b of box.querySelectorAll('[data-u]')){const v=b.dataset.u==='d'?String(t.d):String(t[b.dataset.u]).padStart(2,'0');if(b.textContent!==v)b.textContent=v}if(t.total===0)return finish();timer=setTimeout(draw,ms-(t.total-1)*1000+5)};
 const sync=async()=>{if(asking||done)return;asking=true;const a=performance.now();try{const x=await ask(),b=performance.now();if(x?.server_now){set(Date.parse(x.server_now),(a+b)/2);if(x.offer_ends_at!==undefined&&Date.parse(x.offer_ends_at)!==end){asking=false;return finish()}draw()}}catch{}asking=false};
 const look=()=>{if(document.visibilityState==='visible')sync()},often=setInterval(sync,300000);
 document.addEventListener('visibilitychange',look);if(box.dataset.fresh){set(Date.parse(box.dataset.offerNow),performance.now());draw()}sync();return {sync}}
