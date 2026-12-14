function bellStorage(changes){
 return new Promise((resolve,reject)=>{
 const request=indexedDB.open('temp-push-v1',1)
 request.onupgradeneeded=()=>request.result.createObjectStore('state')
 request.onerror=()=>reject(request.error)
 request.onsuccess=()=>{
 const con=request.result,tx=con.transaction('state','readwrite'),table=tx.objectStore('state')
 const get=table.get('current')
 let value
 get.onsuccess=()=>{value=Object.assign(get.result||{},changes||{});if(changes)table.put(value,'current')}
 tx.oncomplete=()=>{con.close();resolve(value)}
 tx.onabort=()=>{con.close();reject(tx.error)}
 }})
}
function tempSlots(data){
 const out={first:null,day:[],hour:[],goal:[],personal:[]}
 for(let k of ['t','g'])for(let x of data[k]){
 if(x.done||x.demo)continue
 if(x.remind)out.personal.push(Date.parse(x.remind+':00+03:00'))
 if(!x.date)continue
 const d=Date.parse(x.date+'T'+(x.time||'18:00')+':00+03:00')
 if(k==='t'&&(!out.first||d<out.first))out.first=d
 if(x.alerts===false)continue
 if(k==='t'){out.day.push(d-86400000);out.hour.push(d-3600000)}
 else out.goal.push(d-259200000)
 }
 for(let k of ['day','hour','goal','personal'])out[k]=[...new Set(out[k].filter(Number.isFinite))].sort((a,b)=>a-b)
 return out
}
