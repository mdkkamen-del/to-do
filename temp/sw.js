importScripts('./rules.js','./local.js')
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
const local=f=>new URL(f,self.registration.scope).href

let queue=Promise.resolve()
function fire(remote){
 queue=queue.catch(()=>{}).then(async()=>{
 const now=Date.now(),state=await bellStorage().catch(()=>({})),a=state.settings||{}
 const db=state.db||{p:[],g:[],t:[]}
 const seen=state.sent||{}
 const events=a.enabled?tempReminders(db,a.options||{},now,Math.max(now-4*3600000,a.since||0)).filter(e=>!seen[e.id]):[]
 if(remote&&a.test&&now-a.test<1800000&&!seen['test'+a.test])events.unshift({id:'test'+a.test,title:'Темп · проверка',body:'Уведомления подключены',target:'all'})
 if(!events.length&&remote)events.push({id:'refresh',title:'Темп',body:'Открой планировщик, чтобы проверить актуальные сроки.',target:'all'})
 for(const m of events){
 await self.registration.showNotification(m.title,{body:m.body,tag:m.id,icon:local('icon-192.png'),data:{target:m.target}})
 seen[m.id]=now
 }
 if(!events.length)return
 for(const id of Object.keys(seen))if(seen[id]<now-86400000)delete seen[id]
 await bellStorage({sent:seen,...(remote?{received:now}:{})}).catch(()=>{})
 if('setAppBadge' in navigator){
 const count=a.options?.badge===false?0:db.t.filter(x=>!x.done&&!x.demo).length
 await (count?navigator.setAppBadge(count):navigator.clearAppBadge()).catch(()=>{})
 }
 })
 return queue
}
self.addEventListener('push',e=>e.waitUntil(fire(true)))
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const target=e.notification.data?.target||'all'
 e.waitUntil((async()=>{
 const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 const client=tabs.find(t=>t.url.startsWith(self.registration.scope))
 if(client){await client.focus();client.postMessage({type:'reminder',target});return}
 await self.clients.openWindow(local('./#reminder='+encodeURIComponent(target)))
 })())
})

