function tempReminders(db,opts,now,from){
 const minute=60000,hour=60*minute,day=24*hour,shift=3*hour
 const date=n=>new Date(now+shift+n*day).toISOString().slice(0,10)
 const at=(d,t)=>Date.parse(d+'T'+t+':00+03:00')
 const pending=db.t.filter(x=>!x.done&&!x.demo),events=[]
 function add(key,time,title,body,target,until=time+2*hour){
  if(time>from&&time<=now&&now<until)events.push({id:key+'-'+time,time,title,body,target})
 }
 const summary=(items,empty)=>items.length?'Задач: '+items.length+' · '+items.slice(0,3).map(x=>x.name.slice(0,55)).join(' · '):empty
 for(const n of [-1,0]){
  let d=date(n),morning=at(d,opts.morningAt||'09:00'),night=at(d,opts.eveningAt||'18:00')
  let late=pending.filter(x=>x.date&&at(x.date,x.time||'18:00')<=night)
  if(opts.morning!==false)add('morning',morning,'План на сегодня',summary(pending.filter(x=>x.date===d),'На сегодня нет задач со сроком'),'today',morning+4*hour)
  if(opts.evening!==false&&late.length)add('evening',night,'Истёк срок задач',summary(late),'late',night+3*hour)
 }
 for(const k of ['t','g'])for(const x of db[k]){
  if(x.done||x.demo)continue
  const link=k+'-'+x.id,project=db.p.find(p=>p.id===x.p)?.name||'',label=project.slice(0,60)+' · '+x.name.slice(0,150)
  const due=x.date?at(x.date,x.time||'18:00'):NaN
  if(x.date&&x.alerts!==false){
   const body=label+' · '+x.date.split('-').reverse().join('.')+' в '+(x.time||'18:00')+' МСК'
   if(k==='t'&&opts.day!==false)add(link+'-day',due-day,'До срока задачи сутки',body,link,due-3*hour)
   if(k==='t'&&opts.hour!==false)add(link+'-hour',due-hour,'До срока задачи час',body,link,due)
   if(k==='g'&&opts.goal!==false)add(link+'-goal',due-3*day,'До срока цели 3 дня',body,link,due-day)
  }
  if(x.remind&&opts.personal!==false)add(link+'-personal',Date.parse(x.remind+':00+03:00'),'Напоминание · '+(k==='t'?'задача':'цель'),label,link)
 }
 return events.sort((a,b)=>a.time-b.time)
}
if(typeof module!=='undefined')module.exports=tempReminders
