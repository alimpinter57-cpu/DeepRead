const VERSION='deepread-pwa-v1';
const APP=`${VERSION}-app`, RUNTIME=`${VERSION}-runtime`;
const SHELL=['./','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
const LIBS=[
'https://cdnjs.cloudflare.com/ajax/libs/dexie/3.2.4/dexie.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/epub.js/0.3.93/epub.min.js'
];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const app=await caches.open(APP); await app.addAll(SHELL);
 const runtime=await caches.open(RUNTIME);
 await Promise.all(LIBS.map(async u=>{try{const r=await fetch(u,{mode:'cors',cache:'reload'});if(r.ok)await runtime.put(u,r)}catch(err){console.warn('Precache library gagal',u)}}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();await Promise.all(keys.filter(k=>!k.startsWith(VERSION)).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const q=e.request;if(q.method!=='GET')return;const u=new URL(q.url);
 if(u.origin===self.location.origin){
  if(q.mode==='navigate'){
   e.respondWith((async()=>{try{const r=await fetch(q);const c=await caches.open(APP);c.put('./',r.clone());return r}
    catch(err){return (await caches.match(q))||(await caches.match('./'))||new Response('Buka DeepRead online sekali untuk menyiapkan penggunaan offline.',{status:503})}})());return;
  }
  e.respondWith((async()=>{const hit=await caches.match(q);if(hit)return hit;try{const r=await fetch(q);if(r.ok)(await caches.open(APP)).put(q,r.clone());return r}catch(err){return new Response('',{status:504})}})());return;
 }
 if(LIBS.includes(q.url)){
  e.respondWith((async()=>{const c=await caches.open(RUNTIME),hit=await c.match(q);if(hit)return hit;
   try{const r=await fetch(q);if(r.ok)await c.put(q,r.clone());return r}
   catch(err){return new Response('Library pembaca belum tersimpan. Buka aplikasi saat online sekali.',{status:503})}})());
 }
});
