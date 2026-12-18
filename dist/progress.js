const logged=e=>e.actual??(e.status==='Completed'?e.t-e.s:0)
function stats(a,now=new Date()){
 let planned=0,actual=0,done=0,missed=0
 for(let e of a){
 planned+=e.t-e.s;actual+=logged(e)
 if(e.status==='Completed')done++
 else if(!e.status&&!logged(e)&&e.id!==db.focus?.id&&dateEnd(e)<=now)missed++
 }
 return {planned,actual,done,missed,rate:a.length?Math.round(100*done/a.length):null}
}
function dateEnd(e){let t=date(e.d);t.setHours(0,e.t,0,0);return t}
function streak(k,d){
 let completed=new Set(db.events.filter(e=>e.k===k&&e.status==='Completed').map(e=>e.d)),n=0
 if(d>today())d=today()
 if(d===today()&&!completed.has(d))d=add(d,-1)
 while(completed.has(d)){n++;d=add(d,-1)}
 return n
}
let period='Week',anchor,filter=-1
function insights(){anchor=day;period='Week';filter=-1;report()}
function report(delta=0){
 let m=anchor.slice(0,7)+'-01',start=period==='Month'?m:period==='Week'?add(anchor,-((date(anchor).getDay()+6)%7)):anchor
 if(delta){if(period==='Month'){let x=date(m);x.setMonth(x.getMonth()+delta);anchor=iso(x)}else anchor=add(anchor,delta*(period==='Week'?7:1));return report()}
 let x=date(start);x.setMonth(x.getMonth()+1,0)
 let count=period==='Month'?x.getDate():period==='Week'?7:1,end=add(start,count-1)
 let matches=e=>filter<0||e.k===filter
 let a=db.events.filter(e=>e.d>=start&&e.d<=end&&matches(e)),r=stats(a)
 let label=period==='Month'?fmt(start,{month:'long',year:'numeric'}):fmt(start,{month:'short',day:'numeric'})+(count===7?' – '+fmt(end,{month:'short',day:'numeric'}):'')
 let h='<div class="row foot">'+['Day','Week','Month'].map(p=>B('',p,"period='"+p+"';report()",p===period?'primary':'plain')).join('')+'<select aria-label="Activity" class=grow onchange="filter=+this.value;report()"><option value="-1">All activities</option>'+db.blocks.map(b=>'<option value="'+b.k+'" '+(filter===b.k?'selected':'')+'>'+esc(b.n)+'</option>').join('')+'</select></div>'
 h+='<div class="row spread foot">'+B('left','','report(-1)','plain','Previous period')+'<b>'+label+'</b>'+B('right','','report(1)','plain','Next period')+'</div>'
 h+='<div class=summary>'+[[r.rate==null?'—':r.rate+'%','Completed'],[r.done+' / '+a.length,'Sessions'],[dur(r.actual),'Logged'],[r.missed,'Missed']].map(([v,l])=>'<div><b>'+v+'</b><small>'+l+'</small></div>').join('')+'</div>'
 let base=anchor.slice(0,7)+'-01',off=(date(base).getDay()+6)%7,last=date(base);last.setMonth(last.getMonth()+1,0)
 h+='<h3>'+fmt(base,{month:'long',year:'numeric'})+' activity</h3><div class=heat>'+[...'MTWTFSS'].map(v=>'<small>'+v+'</small>').join('')+'<i></i>'.repeat(off)
 for(let i=0;i<last.getDate();i++){
 let d=add(base,i),s=stats(days(d).filter(matches)),v=s.actual
 let level=v>=240?4:v>=120?3:v>=60?2:v>0?1:0
 h+=B('',i+1,"anchor='"+d+"';period='Day';report()",'level'+level+(d===anchor?' chosen':''),d+' · '+dur(v)+' logged · '+s.done+' completed')
 }
 h+='</div><p class=mut>Logged minutes · 0, 1–59, 60–119, 120–239, 240+</p><div class="row spread"><h3>Logged / planned</h3><b>'+dur(r.actual)+' / '+dur(r.planned)+'</b></div>'
 for(let b of db.blocks){let z=a.filter(e=>e.k===b.k);if(!z.length)continue
 let s=stats(z),n=streak(b.k,anchor)
 h+='<div class="row spread foot">'+esc(b.n)+'<small>'+n+' day streak</small><span>'+dur(s.actual)+' / '+dur(s.planned)+'</span></div><div class=track style="'+color(b.k)+'"><div style="background:var(--a);width:'+Math.min(100,s.actual*100/s.planned)+'%"></div></div>'}
 if(!a.length)h+='<p>No sessions scheduled.</p>'
 h+='<details><summary>How progress is measured</summary><p>Completion is completed sessions divided by all scheduled sessions in this period. Actual minutes take priority. A completed session without minutes counts its scheduled length. An ended, unmarked session with no time logged counts as missed. Streaks count consecutive days with a completed session up to the selected date. Today stays open until midnight.</p></details>'
 if(period==='Day')h+=B('planner','Open this day',"view=1;go(anchor)",'plain foot')
 openBox('Insights',h)
}
function quick(e){
 if(db.focus?.id===e.id){finishTimer();return}
 change(()=>{if(e.status==='Completed'){e.status=e.beforeDone||'';delete e.beforeDone}else{e.beforeDone=e.status;e.status='Completed'}})
}
let pendingTap
function tapSession(e,ev){
 let prev=pendingTap
 if(prev&&prev.id===e.id&&Math.hypot(prev.x-ev.clientX,prev.y-ev.clientY)<28){
 clearTimeout(prev.timeout);pendingTap=null
 if(e.fixed||db.focus?.id===e.id){editor(e);return}
 change(()=>remove(e));toast('Removed · Use Undo to restore');return
 }
 clearTimeout(prev?.timeout)
 pendingTap={id:e.id,x:ev.clientX,y:ev.clientY,timeout:setTimeout(()=>{pendingTap=null;if(!modal.open&&find(e.id))editor(find(e.id))},310)}
}
function controls(e,short,wide){
 let done=e.status==='Completed'
 return '<span class=actions>'+(!short&&wide&&!done?B(db.focus?.id===e.id?'clock':'play','','startQuick(this)','plain','Focus'):'')+B(done?'check':'','','quick(find(this.closest(\'.block\').dataset.id))','plain mark '+(done?'checked':''),done?'Reopen session':'Mark complete')+'</span>'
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
