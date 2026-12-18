const prefix='better-us:'+self.registration.scope+':'
const cacheName=prefix+'offline-v1'
const page=new URL('offline.html',self.registration.scope).href
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.add(page))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method==='GET'&&req.mode==='navigate'&&req.url.startsWith(self.registration.scope)){
    event.respondWith(fetch(req).catch(async()=> (await caches.open(cacheName)).match(page)))
  }
})
