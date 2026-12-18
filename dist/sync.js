let linked=false,busy=false,syncTimeout,readTimeout,lastSync=0,lastView="",syncError="",liveQueue=new Map()
const connected=()=>linked
function pending(){return [...db.events.filter(e=>e.d&&e.dirty&&dates.includes(e.d)),...db.deleted.filter(e=>dates.includes(e.d))]}
const googleRequest=(action,body)=>fetch('/api/google?action='+action,{method:'POST',signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json','X-Dayframe':'1','X-Planner-Key':Locker.proof()},body:JSON.stringify(body||{})})
async function checkGoogle(){
 try{const r=await fetch('/api/google?action=status',{cache:'no-store',headers:{'X-Planner-Key':Locker.proof()}});let state=await r.json();linked=!!state.connected;return !!state.configured}catch{return false}
}
async function connectGoogle(){
 const b=$('#connectGoogle');b.disabled=true
 try{
 let r=await googleRequest('connect')
 if(r.status===503)throw Error('Google sign-in is waiting for the site owner to finish registration. Your local plan is safe.')
 const data=await r.json()
 if(!r.ok||new URL(data.url).origin!=='https://accounts.google.com')throw Error('Google is unavailable. Try again later.')
 await Locker.flush();location.assign(data.url)
 }catch(e){$('#error').textContent=e.message;b.disabled=false}
}
function syncIndicator(){
 const button=$('header button[onclick="syncMenu()"]')
 if(!button)return
 const count=pending().length
 const label=syncError?'Needs attention':busy?'Syncing':count?count+' pending':db.sync==='Live'?'Live':'Sync'
 button.setAttribute('aria-label','Google Calendar · '+label)
 button.style.position='relative'
 button.querySelector('.sync-dot')?.remove()
 if(count||busy||syncError){
  const dot=document.createElement('span')
  dot.className='sync-dot'
  dot.style.cssText='position:absolute;right:3px;top:3px;width:7px;height:7px;border-radius:50%;background:'+(syncError?'#ef6a67':busy?'#54ba9b':'#efa42d')
  button.append(dot)
 }
}
function syncMenu(){
 const p=pending()
 const status=busy?'Checking Google Calendar…':syncError||((lastSync&&lastView===dates.join())?'Updated at '+new Date(lastSync).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'Primary calendar')
 let content='<p>Sign in to refresh your primary calendar. Your local drafts stay on this device.</p><button type="button" id="connectGoogle" class="primary" onclick="window.connectGoogle()">Connect Google Calendar</button>'
 if(linked)content='<p role="status">'+esc(status)+'</p><b>'+(p.length?p.length+' pending in this view':'No pending changes in this view')+'</b>'+
  p.map(e=>'<div class="cut" style="margin-top:6px">'+(db.deleted.includes(e)?'Delete':e.g?'Update':'Add')+' · '+esc(e.n)+' · '+esc(e.d)+' · '+time(e.s)+'</div>').join('')+
  row(B('sync','Refresh','syncNow(false)','')+(p.length?B('','Publish changes','syncNow(true)','primary'):''))+
  '<hr>'+pick('Editing mode','mode',['Draft','Live'],db.sync)+
  '<p>Draft keeps edits here until you publish. Live sends new edits and deletions after 6 seconds while this view stays open. Reopening Dayframe starts in Draft.</p>'+
  foot('Save mode')+'<hr><p>Shared meetings, all-day and overnight events stay in Google. Completion and focus logs stay on this device.</p>'+row(B('','Sign out','signOutDevice()')+B('','Disconnect all devices','disconnect()','plain danger'))
 openBox('Google Calendar',content+'<hr>'+B('planner','Export week (.ics)','exportWeek()'),f=>{
  if(!linked||!f.mode)return
  liveQueue.clear();db.sync=f.mode;save();render();modal.close()
  toast(db.sync==='Live'?'Live for new edits in this session':'Draft mode')
 })
}
async function disconnect(){
 if(!confirm('Disconnect Google Calendar on every device? You will need to sign in again.'))return
 try{await Locker.flush();let r=await googleRequest('disconnect');if(!r.ok)throw Error();linked=false;db.sync='Draft';await save();await Locker.lock()}catch{$('#error').textContent='Could not confirm disconnection. Please retry.'}
}
const signature=(plan,e)=>JSON.stringify([plan.deleted.includes(e),e.g,e.d,e.s,e.t,e.n,e.note||''])
function queueSync(){
 if(db.sync!=='Live'||!connected())return
 const previous=past.at(-1)
 const before=new Set(previous?[...previous.events.filter(e=>e.dirty),...previous.deleted].map(e=>signature(previous,e)):[])
 const edits=pending()
 for(const e of edits)if(previous&&!before.has(signature(db,e)))liveQueue.set(e.id,signature(db,e))
 for(const [id,sig] of liveQueue)if(!edits.some(e=>e.id===id&&signature(db,e)===sig))liveQueue.delete(id)
 clearTimeout(syncTimeout)
 if(liveQueue.size)syncTimeout=setTimeout(sendLive,6000)
}
function sendLive(){
 if(db.sync!=='Live'||!connected()||!liveQueue.size)return
 if(modal.open||drag||busy||document.hidden){syncTimeout=setTimeout(sendLive,1500);return}
 syncNow(true,true)
}
function pullSoon(){
 clearTimeout(readTimeout)
 if(connected())readTimeout=setTimeout(()=>syncNow(false,true),550)
}
async function api(s='',method='GET',data,tag){
 const r=await googleRequest('events',{s,method,data,tag})
 if(r.status===401){linked=false;db.sync='Draft';throw Error('Reconnect Google Calendar to continue.')}
 if(method==='DELETE'&&[404,410].includes(r.status))return {}
 if(!r.ok)throw Error(r.status===412?'Changed in Google. Refresh and review before publishing.':'Google Calendar returned '+r.status+'. Your remaining drafts are safe.')
 return r.status===204?{}:r.json()
}
async function listRemote(span){
 const items=[],q=new URLSearchParams({singleEvents:'true',timeMin:new Date(span[0]+'T00:00').toISOString(),timeMax:new Date(add(span.at(-1),1)+'T00:00').toISOString(),maxResults:'2500'})
 let page
 do{
  if(page)q.set('pageToken',page)
  const r=await api('?'+q)
  items.push(...r.items);page=r.nextPageToken
 }while(page)
 return items
}
function remoteData(r){
 if(!r.start?.dateTime||!r.end?.dateTime||r.attendees?.length||r.locked||r.eventType&&r.eventType!=='default'||r.status==='cancelled')return
 const a=new Date(r.start.dateTime),b=new Date(r.end.dateTime),d=iso(a),s=a.getHours()*60+a.getMinutes()
 let t=b.getHours()*60+b.getMinutes()
 if(!t&&iso(b)===add(d,1))t=1440
 else if(d!==iso(b))return
 if(t<=s)return
 return {g:r.id,tag:r.etag,d,s,t,n:r.summary||'Untitled',note:r.description||''}
}
function mergeRemote(remote,span){
 const ids=new Set(),known=new Map([...db.events,...db.deleted].map(e=>[e.g||e.uploadId,e]))
 let changed=false
 for(const r of remote){
  const data=remoteData(r)
  if(!data)continue
  ids.add(r.id)
  const e=known.get(r.id)
  if(!e){
   db.events.push({...data,id:uid(),k:db.blocks.find(x=>data.n.toLowerCase().includes(x.n.toLowerCase()))?.k??4})
   changed=true
  }else if(!db.deleted.includes(e)){
   const equal=['s','t','d','n','note'].every(k=>(e[k]??'')===data[k])
   if(e.dirty&&!equal){
    if(e.uploadId===r.id){e.g=r.id;e.tag=r.etag;delete e.uploadId;changed=true}
    continue
   }
   if(!equal||e.tag!==r.etag||e.dirty){
    Object.assign(e,data,{dirty:false});delete e.uploadId;changed=true
   }
  }
 }
 db.events=db.events.filter(e=>{
  if(!e.g||!span.includes(e.d)||e.dirty||ids.has(e.g))return true
  changed=true
  if(e.status||e.actual||db.focus?.id===e.id){
   delete e.g;delete e.tag
   return true
  }
  return false
 })
 return changed
}
async function publishOne(e){
 const key=e.g?'/'+encodeURIComponent(e.g):''
 if(key&&!e.tag)throw Error('Unverified event. Check the original Google Calendar event.')
 if(db.deleted.includes(e)){
  if(!key)throw Error('Missing Google event ID.')
  await api(key,'DELETE',null,e.tag)
  db.deleted.splice(db.deleted.indexOf(e),1)
 }else{
  const stamp=m=>({dateTime:new Date(e.d+'T'+tm(m)).toISOString()})
  // Persist before insert so a lost response never creates a second event.
  if(!key&&!e.uploadId){e.uploadId='df'+uid().replaceAll('-','');await save();await Locker.flush()}
  const r=await api(key,key?'PATCH':'POST',{...(!key?{id:e.uploadId}:{}),summary:e.n,start:stamp(e.s),end:stamp(e.t),...(e.note!=null?{description:e.note}:{})},e.tag)
  e.g=r.id;e.tag=r.etag;e.dirty=false;delete e.uploadId
 }
 await save();await Locker.flush()
}
function resetHistory(){
 past=[];future=[]
}
function resolveConflict(e,data){
 const deleted=db.deleted.includes(e)
 const local=deleted?'Delete':esc(e.n)+' · '+time(e.s)+' – '+time(e.t)
 openBox('Review a calendar change','<p>This session changed on another device. Choose a version before publishing again.</p><b>Google</b><p>'+esc(data.n)+' · '+time(data.s)+' – '+time(data.t)+'<br>'+esc(data.note)+'</p><b>This device</b><p>'+local+'<br>'+esc(e.note)+'</p>'+foot('Keep local draft',B('','Use Google','useGoogleVersion()','')),()=>{
  e.tag=data.tag;save();modal.close();render();toast('Draft kept. Publish when ready.')
 })
 window.useGoogleVersion=()=>{
  if(deleted){
   db.deleted.splice(db.deleted.indexOf(e),1)
   db.events.push({...e,...data,id:uid(),dirty:false})
  }else Object.assign(e,data,{dirty:false})
  resetHistory();save();modal.close();render();toast('Google version restored')
 }
}
async function syncNow(push,auto=false){
 if(!connected())return
 if(busy){if(!auto)toast('Calendar is refreshing. Try again shortly.');return}
 if(auto&&(modal.open||drag||document.hidden)){pullSoon();return}
 const span=dates.slice(),viewKey=span.join()
 const selected=()=>pending().filter(e=>!auto||liveQueue.get(e.id)===signature(db,e))
 if(push&&!selected().length)return
 if(push&&!auto&&!confirm('Publish '+selected().length+' changes to Google Calendar, including '+selected().filter(e=>db.deleted.includes(e)).length+' deletions? Publishing clears undo history.'))return
 busy=true;syncIndicator()
 if(!auto)modal.close()
 if(push){
  openBox('Google Calendar','<p>Publishing changes…</p>')
  modal.oncancel=ev=>ev.preventDefault();$('dialog button').disabled=true
 }
 let conflict,changed=false
 try{
  if(push)await Locker.flush()
  const remote=await listRemote(span)
  if(!push&&(dates.join()!==viewKey||modal.open||drag)){pullSoon();return}
  if(mergeRemote(remote,span)){changed=true;resetHistory();await save()}
  lastSync=Date.now();lastView=viewKey;syncError=''
  if(push){
   const updates=selected()
   for(const e of updates){
    const r=e.g&&remote.find(item=>item.id===e.g)
    if(r&&e.tag!==r.etag){
     const data=remoteData(r)
     if(data)conflict=[e,data]
     throw Error('Changed in Google. Review before publishing.')
    }
   }
   for(const e of updates){
    await Locker.flush()
    changed=true;resetHistory()
    await publishOne(e)
    liveQueue.delete(e.id)
   }
  }
  if(!auto||push)toast(push?'Changes published':'Calendar refreshed')
 }catch(err){
  syncError=err.name==='TypeError'||err.name==='TimeoutError'?'Unable to reach Google. Check your connection and retry.':err.message
  if(push){db.sync='Draft';liveQueue.clear();changed=true}
  if(!auto||push)toast(syncError)
 }finally{
  busy=false
  if(push){modal.oncancel=null;modal.close()}
  if(changed)render()
  syncIndicator()
  if(conflict)resolveConflict(...conflict)
 }
}
db.sync='Draft';render();sc.scrollTop=db.h*6-5
setInterval(nowLine,30000)
function refreshCalendar(){
 if(!document.hidden&&Date.now()-lastSync>30000&&!modal.open&&!drag)pullSoon()
}
setInterval(refreshCalendar,300000)
window.addEventListener('online',pullSoon)
document.addEventListener('visibilitychange',refreshCalendar)
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
checkGoogle().then(()=>{
 if(location.hash.startsWith('#calendar-')){
  const state=location.hash.slice(10);history.replaceState(null,'',location.pathname)
  if(!linked||state!=='connected')toast('Google connection incomplete. Open Sync to try again.')
 }
 if(linked)pullSoon()
})
async function signOutDevice(){
 try{await Locker.flush(true);let r=await googleRequest('logout');if(!r.ok)throw Error();await Locker.lock()}
 catch{toast('Sign-out failed. Check your connection and retry.')}
}
