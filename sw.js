'use strict';

const CACHE_NAME='head-football-shell-v2';
const CACHE_PREFIX='head-football-';
const FIREBASE_MODULES=[
 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js',
 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js',
 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js'
];
const APP_FILES=['./index.html','./download.html','./admin-dashboard.html','./manifest.json','./icons/icon.svg','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-180.png'];

self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(async cache=>{
  await cache.addAll(APP_FILES);
  const modules=await Promise.allSettled(FIREBASE_MODULES.map(async url=>{
   const response=await fetch(url);
   if(!response.ok)throw new Error(`Firebase CDN returned ${response.status}`);
   await cache.put(url,response);
  }));
  if(modules.some(result=>result.status==='rejected'))console.warn('Some Firebase modules could not be preloaded.');
 }));
 self.skipWaiting();
});

self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE_NAME).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});

function reply(event,result){
 if(event.ports&&event.ports[0])event.ports[0].postMessage(result);
}

async function cacheStatus(){
 const keys=await caches.keys(),results=[];
 let totalEntries=0;
 for(const name of keys.filter(key=>key.startsWith(CACHE_PREFIX))){
  const cache=await caches.open(name),entries=await cache.keys();
  totalEntries+=entries.length;results.push({name,entries:entries.length,assets:entries.map(request=>request.url)});
 }
 return{ok:true,caches:results,totalEntries};
}

self.addEventListener('message',event=>{
 const type=event.data?.type;
 if(!['CACHE_STATUS','PRELOAD_ASSETS','CLEAR_CACHE','FORCE_UPDATE'].includes(type))return;
 event.waitUntil((async()=>{
  try{
   if(type==='CACHE_STATUS'){reply(event,await cacheStatus());return}
   if(type==='PRELOAD_ASSETS'){
    const cache=await caches.open(CACHE_NAME);
    const sameOrigin=await Promise.allSettled(APP_FILES.map(file=>cache.add(file)));
    const firebase=await Promise.allSettled(FIREBASE_MODULES.map(async url=>{
     const response=await fetch(url,{cache:'no-store'});
     if(!response.ok)throw new Error(`Firebase CDN returned ${response.status}`);
     await cache.put(url,response);
    }));
    const failures=[...sameOrigin,...firebase].filter(result=>result.status==='rejected');
    const cached=(await cache.keys()).length;
    if(failures.length)throw new Error(`${failures.length} resource(s) could not be preloaded; ${cached} cached responses are available.`);
    reply(event,{ok:true,cached});return;
   }
   if(type==='CLEAR_CACHE'){
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)).map(key=>caches.delete(key)));
    reply(event,{ok:true,cleared:true});return;
   }
   if(type==='FORCE_UPDATE'){
    await self.registration.update();
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const sourceId=event.source?.id,targets=clients.filter(client=>client.id!==sourceId);
    targets.forEach(client=>client.postMessage({type:'FORCE_RELOAD',version:CACHE_NAME}));
    reply(event,{ok:true,notified:targets.length,version:CACHE_NAME});
   }
  }catch(error){reply(event,{ok:false,error:error.message||'Service worker operation failed.'})}
 })());
});

self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);

 if(url.origin!==self.location.origin){
  if(url.hostname!=='www.gstatic.com'||!url.pathname.includes('/firebasejs/'))return;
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
  event.respondWith(fetch(request).then(async response=>{
   if(response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(request,response.clone())}
   return response;
  }).catch(async()=>{
   const cache=await caches.open(CACHE_NAME);
   return await cache.match(request)||cache.match(new URL('./index.html',self.registration.scope));
  }));
  return;
 }

 event.respondWith(caches.open(CACHE_NAME).then(async cache=>{
  const cached=await cache.match(request);
  if(cached)return cached;
  const response=await fetch(request);
  if(response.ok)await cache.put(request,response.clone());
  return response;
 }));
});
