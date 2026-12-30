// Keeps a copy of the game so solo play opens with no signal. Raise V, and the ?v= numbers in index.html, with every release.
const V='vesper-1',n=V.slice(7);
const FILES=['./','style.css?v='+n,'manifest.webmanifest','icon-180.png','icon-192.png','fonts/barlow-semi-condensed-latin-500-normal.woff2','fonts/barlow-semi-condensed-latin-700-normal.woff2','fonts/big-shoulders-display-latin-800-normal.woff2',...['three.min','peerjs.min','sim','view','net','audio','main'].map(f=>'js/'+f+'.js?v='+n)];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>fetch(f,{cache:'reload'}).then(r=>{if(!r.ok)throw 0;return c.put(f,r)})))))});
// other games share this address, so only this game's old copies are cleared
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('vesper-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const saved=k=>caches.open(V).then(c=>c.match(k));
  if(e.request.mode==='navigate'){// newest page first, the saved one if the network is gone or slow
    e.respondWith(Promise.race([fetch(u.href,{cache:'no-cache'}).then(r=>r.ok?r:Promise.reject()),new Promise((_,no)=>setTimeout(no,3500))]).catch(()=>saved('./').then(r=>r||fetch(e.request))));return}
  e.respondWith(saved(e.request).then(r=>r||fetch(e.request)))});
