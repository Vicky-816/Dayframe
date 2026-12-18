const logged=e=>Number.isFinite(e.actual)?Math.max(0,e.actual):(e.status==='Completed'?e.t-e.s:0)
function stats(a,now=new Date()){
 let planned=0,actual=0,done=0,missed=0,partial=0,skipped=0
 for(const e of a){
  planned+=e.t-e.s
  actual+=logged(e)
  if(e.status==='Completed')done++
  else if(e.status==='Skipped')skipped++
  else if(e.status==='Partial'||logged(e))partial++
  else if(e.id!==db.focus?.id&&dateEnd(e)<=now)missed++
 }
 return {planned,actual,done,missed,partial,skipped,rate:a.length?Math.round(100*done/a.length):null}
}
function dateEnd(e){let t=date(e.d);t.setHours(0,e.t,0,0);return t}
function streak(k,d){
 const completed=new Set(db.events.filter(e=>e.k===k&&e.status==='Completed').map(e=>e.d))
 if(d>today())return 0
 if(d===today()&&!completed.has(d))d=add(d,-1)
 let n=0
 while(completed.has(d)){n++;d=add(d,-1)}
 return n
}
let period='Week',anchor,filter=-1
function insights(){anchor=day;period='Week';filter=-1;report()}
function report(delta=0){
 if(delta){
  if(period==='Month'){
   const x=date(anchor.slice(0,7)+'-01')
   x.setMonth(x.getMonth()+delta)
   anchor=iso(x)
  }else anchor=add(anchor,delta*(period==='Week'?7:1))
 }
 const base=anchor.slice(0,7)+'-01',last=date(base)
 last.setMonth(last.getMonth()+1,0)
 const start=period==='Month'?base:period==='Week'?add(anchor,-((date(anchor).getDay()+6)%7)):anchor
 const count=period==='Month'?last.getDate():period==='Week'?7:1,end=add(start,count-1)
 const events=db.events.filter(e=>e.d&&(filter<0||e.k===filter))
 const a=events.filter(e=>e.d>=start&&e.d<=end),r=stats(a)
 const label=period==='Month'?fmt(start,{month:'long',year:'numeric'}):
  fmt(start,{month:'short',day:'numeric',year:count===1||start.slice(0,4)!==end.slice(0,4)?'numeric':undefined})+
  (count===7?' – '+fmt(end,{month:'short',day:'numeric',year:'numeric'}):'')
 let h='<div class="insights"><div class="row periods">'+['Day','Week','Month'].map(p=>B('',p,"period='"+p+"';report()",p===period?'primary':'plain')).join('')+
 '<select aria-label="Activity" class=grow onchange="filter=+this.value;report()"><option value="-1">All activities</option>'+
 db.blocks.map(b=>'<option value="'+b.k+'" '+(filter===b.k?'selected':'')+'>'+esc(b.n)+'</option>').join('')+'</select></div>'
 h+='<div class="row spread range-nav">'+B('left','','report(-1)','plain','Previous period')+'<b>'+label+'</b>'+B('right','','report(1)','plain','Next period')+'</div>'
 h+='<div class=summary>'+[[r.rate==null?'—':r.rate+'%','Completed'],[r.done+' / '+a.length,'Done'],[dur(r.actual),'Logged'],[dur(r.planned),'Planned']].map(([v,l])=>'<div><b>'+v+'</b><small>'+l+'</small></div>').join('')+'</div>'
 h+='<p class=breakdown>'+(a.length?r.partial+' partial · '+r.skipped+' skipped · '+r.missed+' missed':'No sessions scheduled in this period.')+'</p>'
 if(period==='Day')h+=B('planner','Open this day',"view=1;go(anchor)",'open-day')
 h+='<div class="row spread"><h3>'+fmt(base,{month:'long',year:'numeric'})+'</h3>'+B('','Today','anchor=today();report()','plain')+'</div>'
 const byDate=new Map()
 for(const e of events){
  if(e.d<base||e.d>iso(last))continue
  if(!byDate.has(e.d))byDate.set(e.d,[])
  byDate.get(e.d).push(e)
 }
 h+='<div class=heat>'+[...'MTWTFSS'].map(v=>'<small>'+v+'</small>').join('')+'<i></i>'.repeat((date(base).getDay()+6)%7)
 for(let i=0;i<last.getDate();i++){
  const d=add(base,i),s=stats(byDate.get(d)||[]),v=s.actual
  const level=v>=240?4:v>=120?3:v>=60?2:v>0?1:0
  h+=B('',i+1,"anchor='"+d+"';period='Day';report()",'level'+level+(d===anchor?' chosen':''),d+' · '+dur(v)+' logged · '+s.done+' completed')
 }
 h+='</div><div class=heat-key><small>Logged time</small>'+['0','1m+','1h+','2h+','4h+'].map((text,i)=>'<span class="level'+i+'">'+text+'</span>').join('')+'</div>'
 if(a.length)h+='<div class="row spread"><h3>Activities</h3><small>Logged / planned</small></div>'
 for(const b of db.blocks){
  const z=a.filter(e=>e.k===b.k)
  if(!z.length)continue
  const s=stats(z),n=streak(b.k,end>today()&&start<=today()?today():end)
  const totals=new Map()
  for(const e of z)totals.set(e.d,(totals.get(e.d)||0)+logged(e))
  const met=b.goal?[...totals.values()].filter(t=>t>=b.goal).length:0
  const note=[n?n+' day streak':'',b.goal?(count===1?(met?'Goal met':dur(b.goal-s.actual)+' to goal'):'Goal met on '+met+' of '+count+' days'):''].filter(Boolean).join(' · ')
  h+='<div class=activity-line style="'+color(b.k)+'"><div class="row spread"><b class=cut>'+esc(b.n)+'</b><span>'+dur(s.actual)+' / '+dur(s.planned)+'</span></div>'+
   '<div class=track><div style="background:var(--a);width:'+Math.min(100,s.actual*100/Math.max(1,s.planned))+'%"></div></div>'+(note?'<small>'+note+'</small>':'')+'</div>'
 }
 h+='<details><summary>How progress is measured</summary><p>Completion counts finished sessions out of all sessions scheduled in this period, including upcoming ones. Logged time uses the actual minutes you save. Completing a session without entering minutes counts its planned duration.</p><p>Partial includes unfinished sessions with logged time. Missed means the session ended without a status or logged time. Active timers stay open until reviewed.</p><p>The heatmap shows logged time by scheduled date. Daily goals use the current block target. Streaks count consecutive days with completed sessions through the end of the period or today. Today stays open until midnight.</p></details></div>'
 openBox('Insights',h)
 modal.scrollTop=0
}
function quick(e){
 if(db.focus?.id===e.id){finishTimer();return}
 change(()=>{if(e.status==='Completed'){e.status=e.beforeDone||'';delete e.beforeDone}else{e.beforeDone=e.status;e.status='Completed'}})
}
let pendingTap
function tapSession(e,ev){
 let prev=pendingTap
 if(prev&&performance.now()-prev.at<310&&prev.id===e.id&&Math.hypot(prev.x-ev.clientX,prev.y-ev.clientY)<28){
 clearTimeout(prev.timeout);pendingTap=null
 if(e.fixed||db.focus?.id===e.id){editor(e);return}
 change(()=>remove(e));toast('Removed · Use Undo to restore');return
 }
 clearTimeout(prev?.timeout)
 pendingTap={at:performance.now(),id:e.id,x:ev.clientX,y:ev.clientY,timeout:setTimeout(()=>{pendingTap=null;if(!modal.open&&find(e.id))editor(find(e.id))},310)}
}
function controls(e,short,wide){
 let done=e.status==='Completed'
 return '<span class=actions>'+(!short&&wide&&!done?B(db.focus?.id===e.id?'clock':'play','','startQuick(this)','plain',db.focus?.id===e.id?(db.focus.start?'Pause focus':'Resume focus'):'Focus'):'')+B(done?'check':'','','quick(find(this.closest(\'.block\').dataset.id))','plain mark '+(done?'checked':''),done?'Reopen session':'Mark complete')+'</span>'
}
function startQuick(el){let id=el.closest('.block').dataset.id;if(db.focus?.id===id)pauseTimer();else focusStart(id)}
let lastScroll=0,distance=0
sc.addEventListener('scroll',()=>{
 let dy=sc.scrollTop-lastScroll;lastScroll=sc.scrollTop
 if(drag||Math.abs(dy)>250||sc.scrollTop+sc.clientHeight>=sc.scrollHeight-2)return
 distance=Math.sign(distance)===Math.sign(dy)?distance+dy:dy
 if(distance>30&&sc.scrollTop>90)document.body.classList.add('fold')
 if(distance< -12||sc.scrollTop<40)document.body.classList.remove('fold')
})

// Persist only timer transitions inside the encrypted plan. Stop at the target
// even when the tab is suspended overnight and no interval could run.
function elapsed(f){
 const running=f.start?Math.max(0,Math.floor((Date.now()-f.start)/1000)):0
 return Math.min(f.sec,f.elapsed+running)
}
function focusStart(id){
 const e=find(id)
 if(!e||!e.d||e.status==='Completed'){
  openBox('Focus','<p>Choose an unfinished session on the timeline to start a timer.</p>')
  return
 }
 if(db.focus&&find(db.focus.id)){
  if(db.focus.id!==id){
   openBox('Already focusing','<p>'+esc(find(db.focus.id).n)+'</p>'+B('clock','Review current timer','finishTimer()','primary'))
  }else{modal.close();tick()}
  return
 }
 db.focus={id,sec:Math.max(1,e.t-e.s-logged(e))*60,start:Date.now(),elapsed:0}
 save();modal.close();render();tick()
}
function pauseTimer(){
 const f=db.focus
 if(!f)return
 if(elapsed(f)>=f.sec)return finishTimer()
 f.elapsed=elapsed(f)
 f.start=f.start?0:Date.now()
 save();tick()
}
function extendFocus(){
 const f=db.focus
 if(!f)return
 f.elapsed=elapsed(f)
 if(f.start||f.elapsed>=f.sec)f.start=Date.now()
 f.sec+=300
 save();tick()
}
function finishTimer(){
 const f=db.focus,e=f&&find(f.id)
 if(!e)return
 f.elapsed=elapsed(f);f.start=0
 save();tick()
 const minutes=Math.round(f.elapsed/60),previous=logged(e)
 const total=Math.min(1440,minutes+previous)
 const text='<p class=focus-note>'+esc(e.n)+'</p><p>'+dur(minutes)+' this round'+(previous?' · '+dur(previous)+' logged earlier':'')+'. Check the total before saving.</p>'
 const fields=row(field('Total minutes','actual',total,'number','required min=0 max=1440')+pick('Progress','status',['Completed','Partial'],total>=e.t-e.s?'Completed':'Partial'))
 const discard=B('','Discard round','discardFocus()','plain danger')
 openBox('Review focus',text+fields+foot('Save progress',discard),values=>{
  if(db.focus!==f||!find(f.id))throw Error('This timer has changed. Reopen the active timer.')
  change(()=>{
   const item=find(f.id)
   item.actual=+values.actual
   item.status=values.status
   delete item.beforeDone
   delete db.focus
  })
  tick()
 })
}
function discardFocus(){
 if(!db.focus)return
 change(()=>{delete db.focus})
 tick()
 toast('Round discarded · Undo to restore')
}
function tick(){
 const f=db.focus,e=f&&find(f.id),x=$('#timer')
 if(!e){
  if(x.firstChild)x.replaceChildren()
  return
 }
 const left=f.sec-elapsed(f)
 if(!left&&f.start){
  f.start=0;f.elapsed=f.sec
  save();toast('Time’s up. Review your progress when ready.')
 }
 if(!x.firstChild){
  x.innerHTML='<div class=focus-label><span class=cut></span><strong role=timer></strong></div>'+
   B('','Pause','pauseTimer()','')+B('','+5m','extendFocus()','','Add five minutes')+B('','Finish','finishTimer()','')
 }
 const [toggle]=x.querySelectorAll('button'),title=x.querySelector('span')
 const label=!left?'Review':f.start?'Pause':'Resume'
 if(toggle.textContent!==label){
  toggle.textContent=label
  toggle.title=label
  toggle.setAttribute('aria-label',label)
 }
 toggle.hidden=!left
 if(title.textContent!==e.n)title.textContent=e.n
 x.querySelector('strong').textContent=left?pad(Math.floor(left/60))+':'+pad(left%60):'Time’s up'
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
setInterval(tick,1000)
