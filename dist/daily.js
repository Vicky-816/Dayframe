// Breaks are free time, never tasks. A later booking consumes only the occupied minutes.
function subtractRanges(parts,x){
 return parts.flatMap(([s,t])=>x.s>=t||x.t<=s?[[s,t]]:[...(x.s>s?[[s,x.s]]:[]),...(x.t<t?[[x.t,t]]:[])])
}
function freeBreaks(d){
 return (db.breaks||[]).filter(b=>!d||b.d===d).flatMap(b=>days(b.d).reduce(subtractRanges,[[b.s,b.t]]).map(([s,t])=>({d:b.d,s,t})))
}
function breakLabels(d){
 return freeBreaks(d).map(b=>'<button class="pause-gap" type="button" style="top:'+(b.s*db.h/60)+'px;height:'+((b.t-b.s)*db.h/60)+'px" onclick="removePause(this,'+b.s+')" title="Remove break">'+I('coffee')+'Break · '+dur(b.t-b.s)+'</button>').join('')
}
function removePause(el,s){
 const d=el.closest('.col').dataset.d
 openBox('Remove break?', '<p>This leaves the time free. Sessions stay in place.</p>'+foot('Remove break'),()=>change(()=>{db.breaks=freeBreaks().filter(b=>b.d!==d||b.s!==s)}))
}
function gapFor(a,at){
 if(a.some(x=>x.s<=at&&at<x.t))return null
 const before=Math.max(-1,...a.filter(x=>x.t<=at).map(x=>x.t))
 const after=Math.min(1440,...a.filter(x=>x.s>at).map(x=>x.s))
 const s=before<0?Math.floor(at):before
 return {s,t:before>=0&&after<1440&&after-s<=40?after:Math.min(s+15,after)}
}
function chooseSlot(d,minute){
 const at=Math.max(0,Math.min(1439,Math.floor(minute)))
 const gap=gapFor(days(d),at)
 const start=Math.min(1440-db.snap,Math.max(0,Math.round(minute/db.snap)*db.snap))
 const block=nav('plus','Add a block','pickHeldBlock()')
 const fill=gap?nav('coffee','Fill with break','fillHeldBreak()')+'<small>'+time(gap.s)+' – '+time(gap.t)+' · '+dur(gap.t-gap.s)+'</small>':''
 openBox(fmt(d,{weekday:'short',month:'short',day:'numeric'})+' · '+time(start),'<div class="slot-choice">'+block+fill+'</div>')
 window.pickHeldBlock=()=>openSearch(d,start)
 window.fillHeldBreak=()=>change(()=>{
  const list=freeBreaks()
  if(list.some(x=>x.d===d&&hit(x,gap)))throw Error('This gap already has a break.')
  db.breaks=[...list,{d,...gap}]
 })
}
function reviewDay(d=today(),scroll=0){
 const a=days(d),done=a.filter(e=>e.status==='Completed').length
 const answered=a.filter(e=>e.status).length
 const loggedMinutes=a.reduce((total,e)=>total+logged(e),0)
 let html='<div class="daily-summary"><span>'+fmt(d,{weekday:'long',month:'short',day:'numeric'})+'</span><strong>'+done+' of '+a.length+' finished</strong><progress max="'+(a.length||1)+'" value="'+answered+'"></progress><small>'+answered+' reviewed · '+dur(loggedMinutes)+' logged</small></div>'
 if(!a.length)html+='<p>No sessions today. You can start planning the next day.</p>'
 for(const [i,e] of a.entries()){
  const link=db.events.find(x=>x.fromSession===e.id)
  html+='<div class="review-item day-answer" style="'+color(e.k)+'"><div class="row"><span class="review-symbol">'+I(db.blocks[e.k].i)+'</span><div class=grow><b>'+(e.status==='Completed'?'<s>'+esc(e.n)+'</s>':esc(e.n))+'</b><small>'+time(e.s)+' – '+time(e.t)+' · '+dur(e.t-e.s)+'</small></div></div>'+
   (link?'<small>Moved to '+esc(link.d)+' · '+time(link.s)+'</small>':'')+
   '<div class="answers">'+['Completed','Pending','Skipped'].map((status,j)=>B(['check','clock','x'][j],['Finished','Pending','Skipped'][j],'answerDay('+i+','+j+')',e.status===status?'picked':'plain').replace('<button','<button aria-pressed="'+(e.status===status)+'"')).join('')+'</div></div>'
 }
 openBox('Daily review',html+foot('Plan next day'),()=>{view=1;go(add(d,1));sc.scrollTop=db.h*6})
 modal.scrollTop=scroll
 window.answerDay=(i,j)=>{
  const e=find(a[i].id),y=modal.scrollTop
  if(db.focus?.id===e.id)return finishTimer()
  if(j===1&&!db.events.some(x=>x.fromSession===e.id))return pendingDialog(e,y)
  if(change(()=>{
   const status=['Completed','Pending','Skipped'][j]
   e.status=e.status===status?'':status
   if(e.status!=='Completed')delete e.actual
  }))reviewDay(d,y)
 }
}
// Subtract only the intersection. Keep the original Google ID on one surviving piece.
function cutPlan(slots){
 const ids=new Set(slots.map(s=>s.id)),edits=[]
 for(const d of new Set(slots.map(s=>s.d).filter(Boolean))){
  const group=slots.filter(s=>s.d===d).sort((a,b)=>a.s-b.s)
  group.forEach((s,i)=>{
   validateRange(s)
   if(i&&group[i-1].t>s.s)throw Error('Selected sessions overlap.')
  })
  edits.push(...carveMany(days(d).filter(e=>!ids.has(e.id)),group))
 }
 return edits
}
function carve(a,s,t){
 validateRange({s,t})
 return carveMany(a,[{s,t}])
}
function carveMany(a,slots){
 const edits=[]
 for(const e of a){
  if(!slots.some(x=>hit(e,x)))continue
  protect(e)
  if(e.actual||e.status||e.fromSession)throw Error('Choose another time to preserve reviewed or rescheduled work.')
  const parts=slots.reduce(subtractRanges,[[e.s,e.t]])
  if(!parts.length&&(e.g||e.uploadId))throw Error('This covers a whole Google event. Choose a different time.')
  edits.push({e,parts})
 }
 return edits
}
function applyCarve(edits){
 for(const {e,parts} of edits){
  if(!parts.length){e.d='';e.dirty=true;continue}
  ;[e.s,e.t]=parts[0]
  e.dirty=true
  for(const [s,t] of parts.slice(1))db.events.push({...clone(e,e.d,s),t,dirty:true})
 }
}
async function pendingDialog(e,y){
 const d=add(e.d,1),back=()=>reviewDay(e.d,y)
 function record(){
  e=find(e.id)
  e.status='Pending'
  if(!e.actual)delete e.actual
 }
 openBox('Move to '+fmt(d,{weekday:'long',month:'short',day:'numeric'})+'?',
 '<p>'+esc(e.n)+' · '+dur(e.t-e.s)+'</p><div id="tomorrow">Checking the schedule…</div>'+row(B('','Back','returnReview()','plain')+B('','Keep pending','onlyPending()')))
 window.returnReview=back
 window.onlyPending=()=>{if(change(record))back()}
 const panel=$('#tomorrow')
 try{
  if(!connected()||busy)throw Error()
  const remote=await listRemote([d])
  if(!panel.isConnected||!modal.open)return
  if(mergeRemote(remote,[d])){resetHistory();await save();render()}
 }catch{
  panel.textContent='Could not check Google Calendar. Using the local schedule.'
 }
 if(!panel.isConnected||!modal.open)return
 const s=nextSlot(d,e.t-e.s)
 panel.innerHTML=(panel.textContent.startsWith('Could')?'<p>'+panel.textContent+'</p>':'')+
 row(field('Start','s',tm(s),'time','required')+field('End','t',tm((s+e.t-e.s)%1440),'time','required'))+
 '<div id="preview"></div>'+foot('Schedule and continue')
 const form=panel.closest('form'),preview=$('#preview')
 const read=()=>({s:mins(form.elements.s.value),t:mins(form.elements.t.value)||1440})
 function draw(){
  try{
   const {s,t}=read(),edits=carve(days(d),s,t)
   preview.innerHTML='<p>'+dur(t-s)+' · '+(edits.length?'Times outside this gap stay fixed.':'No overlap.')+'</p>'+
    days(d).map(x=>{
     const cut=edits.find(c=>c.e===x)
     const times=cut?cut.parts.map(([l,r])=>time(l)+' – '+time(r)).join(' / ')||'Moves to Unscheduled':time(x.s)+' – '+time(x.t)
     return '<div class="review-item">'+esc(x.n)+'<small>'+times+'</small></div>'
    }).join('')
   panel.querySelector('.primary').disabled=false
  }catch(err){preview.textContent=err.message;panel.querySelector('.primary').disabled=true}
 }
 panel.oninput=draw;draw()
 form.onsubmit=ev=>{
  ev.preventDefault()
  const {s,t}=read()
  if(change(()=>{
   if(db.events.some(x=>x.fromSession===e.id))throw Error('Already rescheduled.')
   const edits=carve(days(d),s,t)
   applyCarve(edits)
   record()
   db.events.push({...clone(e,d,s),t,dirty:true,fromSession:e.id})
  }))back()
 }
}

let feedTimer,feedQueue=Promise.resolve(),lastFeed='',feedError=''
function widgetItems(){
 const d=today(),end=add(d,7)
 return [...db.events,...freeBreaks().map(b=>({...b,n:'Break',pause:true}))].filter(e=>e.d>=d&&e.d<end&&e.status!=='Skipped').map(e=>{
  const stamp=m=>{const x=date(e.d);x.setHours(0,m,0,0);return +x}
  return {start:stamp(e.s),end:stamp(e.t),title:e.n,color:e.pause?16:db.blocks[e.k].c,done:e.status==='Completed'}
 }).sort((a,b)=>a.start-b.start)
}
function widgetCall(action){
 const run=async()=>{
  await Locker.flush()
  const token=sessionToken()
  const items=widgetItems(),snapshot=JSON.stringify(items)
  if(action==='updateWidgets'&&(!token||snapshot===lastFeed))return
  const r=await googleRequest(action,{token,items})
  if(!r.ok)throw Error('Could not update widgets. Check your connection or pair again.')
  const data=await r.json()
  if(action==='pair'){db.widgetToken=data.token;await Locker.save(db)}
  if(action==='unpair'){delete db.widgetToken;await Locker.save(db)}
  lastFeed=snapshot;feedError=''
 }
 feedQueue=feedQueue.catch(()=>{}).then(run)
 return feedQueue
}
function sessionToken(){return db.widgetToken}
function scheduleFeed(){
 clearTimeout(feedTimer)
 if(sessionToken())feedTimer=setTimeout(()=>widgetCall('updateWidgets').catch(e=>{feedError=e.message;toast(feedError)}),1200)
}
function widgetSetup(){
 openBox('Android widgets','<p>Use this browser as the source. Share seven days of session titles, times and completion with your Android widgets. Anyone with the pairing code can read this feed. Pairing again replaces the previous code.</p>'+
 (sessionToken()?'<p>Paired · Updates when this planner saves. Phone refreshes periodically.</p>'+B('','Copy pairing code','copyWidgetCode()','primary'):'')+
 '<p class=danger>'+esc(feedError)+'</p>'+row(B('',sessionToken()?'Pair again':'Enable widgets',"manageFeed('pair')")+B('','Disconnect widgets',"manageFeed('unpair')")))
}
async function manageFeed(action){
 if(action==='unpair'&&!confirm('Revoke widget access? Clear the phone copy in the Android companion.'))return
 try{await widgetCall(action);widgetSetup()}catch(err){$('#error').textContent=err.message}
}
async function copyWidgetCode(){
 try{await navigator.clipboard.writeText(sessionToken());modal.close();toast('Paste into Dayframe Widgets on Android')}
 catch{openBox('Copy pairing code',field('Keep private','code',sessionToken(),'text','readonly'));modal.querySelector('input').select()}
}
function initDaily(){
 scheduleFeed()
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleFeed()})
}
