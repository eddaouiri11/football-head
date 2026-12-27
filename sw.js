const CACHE_NAME='head-football-shell-v1';
const FIREBASE_CDN='www.gstatic.com';
const APP_FILES=['./index.html','./download.html','./admin-dashboard.html','./manifest.json','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-180.png'];

self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_FILES)));
 self.skipWaiting();
});

self.addEventListener('activate',event=>{
 event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('head-football-')&&key!==CACHE_NAME).map(key=>caches.delete(key))))
 );
 self.clients.claim();
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);

 if(url.origin!==self.location.origin){
  if(url.hostname!==FIREBASE_CDN||!url.pathname.includes('/firebasejs/'))return;
  event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
   try{
    const response=await fetch(request);
    if(response.ok)await cache.put(request,response.clone());
    return response;
   }catch(error){
    const cached=await cache.match(request);
    if(cached)return cached;
    throw error;
   }
  }));
  return;
 }

 if(request.mode==='navigate'){
  event.respondWith(fetch(request).then(response=>{
   if(response.ok)caches.open(CACHE_NAME).then(cache=>cache.put(request,response.clone()));
   return response;
  }).catch(async()=>{
   const cache=await caches.open(CACHE_NAME);
   return await cache.match(request)||cache.match(new URL('./index.html',self.registration.scope));
  }));
  return;
 }

 event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
  const cached=await cache.match(request);
  const fresh=fetch(request).then(response=>{
   if(response.ok)cache.put(request,response.clone());
   return response;
  });
  return cached||fresh;
 }));
});
