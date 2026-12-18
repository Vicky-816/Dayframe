function gapLabels(a){
 let last=0,out=''
 for(const e of a){
  const gap=e.s-last
  if(last&&gap>=5&&gap<=60&&gap*db.h>=780&&view===1)
   out+='<span class="air" style="top:'+((last+gap/2)*db.h/60)+'px">'+dur(gap)+' free</span>'
  last=Math.max(last,e.t)
 }
 return out
}
function breakAfter(id){
 const e=find(id)
 openBox('Break after '+e.n,'<p>Keep time free from '+time(e.t)+'. Later sessions move only if needed. No task is added.</p>'+
 field('Minutes','minutes',15,'number','min=1 max=240 required')+foot('Make space'),f=>{
  if(change(()=>{
   const moves=pushPlan([{id:uid(),d:e.d,s:e.t,t:e.t+Number(f.minutes)}])
   applyMoves(moves)
  }))toast(f.minutes+' min free from '+time(e.t))
 })
}
function reviewDay(d=today(),scroll=0){
 const a=days(d),done=a.filter(e=>e.status==='Completed').length
 let html='<p>'+fmt(d,{weekday:'long',month:'short',day:'numeric'})+' · '+done+' of '+a.length+' finished</p>'
 if(a.length)html+='<p>Finished counts toward your goals. Pending lets you choose a time tomorrow.</p>'
 if(!a.length)html+='<p>No sessions planned for this day.</p>'
 for(const [i,e] of a.entries()){
  const link=db.events.find(x=>x.fromSession===e.id)
  html+='<div class="review-item"><b>'+(e.status==='Completed'?'<s>'+esc(e.n)+'</s>':esc(e.n))+'</b><small>'+time(e.s)+' – '+time(e.t)+(link?' · Rescheduled '+esc(link.d)+' '+time(link.s):'')+'</small><div class=row>'+
   ['Completed','Pending','Skipped'].map((status,j)=>B('', ['Finished','Pending','Skipped'][j],'answerDay('+i+','+j+')',e.status===status?'primary':'')).join('')+'</div></div>'
 }
 openBox('Review your day',html+foot('Plan next day'),()=>{view=1;go(add(d,1));sc.scrollTop=db.h*6})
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
function carve(a,s,t){
 validateRange({s,t})
 const edits=[]
 for(const e of a){
  if(!hit(e,{s,t}))continue
  protect(e)
  if(e.actual||e.status||e.fromSession)throw Error('Choose another time to preserve reviewed or rescheduled work.')
  const parts=[]
  if(e.s<s)parts.push([e.s,s])
  if(e.t>t)parts.push([t,e.t])
  if(!parts.length&&(e.g||e.uploadId))throw Error('This covers a whole Google event. Choose a different time.')
  edits.push({e,parts})
 }
 return edits
}
function applyCarve(edits){
 for(const {e,parts} of edits){
  if(!parts.length){e.d='';e.dirty=true;continue}
  const originalEnd=e.t
  ;[e.s,e.t]=parts[0]
  e.dirty=true
  if(parts.length===2)db.events.push({...clone(e,e.d,parts[1][0]),t:originalEnd,dirty:true})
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
 return db.events.filter(e=>e.d>=d&&e.d<end&&e.status!=='Skipped').map(e=>{
  const stamp=m=>{const x=date(e.d);x.setHours(0,m,0,0);return +x}
  return {start:stamp(e.s),end:stamp(e.t),title:e.n,color:db.blocks[e.k].c,done:e.status==='Completed'}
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
