// Keeps one thing only: a page that says you are offline. Nothing about customers, accounts or payments is ever stored here.
const KEEP='wsm-offline-2',FILES=['/offline.html','/assets/icons/wsm-icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(KEEP).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==KEEP).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate'||e.request.method!=='GET')return;e.respondWith(fetch(e.request).catch(async()=>await caches.match('/offline.html')||Response.error()))});
