let linked=false,busy=false,syncTimeout
const connected=()=>linked
function pending(){return [...db.events.filter(e=>e.d&&e.dirty&&dates.includes(e.d)),...db.deleted.filter(e=>dates.includes(e.d))]}
const googleRequest=(action,body)=>fetch('/api/google?action='+action,{method:'POST',headers:{'Content-Type':'application/json','X-Dayframe':'1','X-Planner-Key':Locker.proof()},body:JSON.stringify(body||{})})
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
function syncMenu(){
 const p=pending()
 let content='<p>Bring events from your primary calendar into Dayframe. Review changes before publishing them to Google.</p><button type="button" id="connectGoogle" class="primary" onclick="window.connectGoogle()">Connect Google Calendar</button><p>Choose your Google account and approve event access. You can disconnect any time.</p>'
 if(linked)content='<p>Connected to Google Calendar · Primary calendar</p><p>'+p.length+' changes in this view, including '+p.filter(e=>db.deleted.includes(e)).length+' deletions.</p>'+p.map(e=>'<div class=cut>'+(db.deleted.includes(e)?'Delete':e.g?'Update':'Add')+' · '+esc(e.n)+' · '+e.d+'</div>').join('')+row(B('sync','Refresh','syncNow(false)','')+B('','Publish changes','syncNow(true)','primary'))+'<hr>'+pick('Editing mode','mode',['Draft','Live'],db.sync)+'<p>Live automatically sends edits and deletions in the displayed dates while Dayframe is open. All-day, overnight and shared meetings stay in Google.</p>'+foot('Save mode',B('','Disconnect','disconnect()')+B('','Sign out','signOutDevice()'))
 openBox('Google Calendar',content+'<hr>'+B('planner','Export week (.ics)','exportWeek()')+'<p>Importing a calendar file may duplicate existing Google events.</p>',f=>{if(linked){db.sync=f.mode;save();render();modal.close();queueSync()}})
}
async function disconnect(){
 try{let r=await googleRequest('disconnect');if(!r.ok)throw Error();linked=false;db.sync='Draft';await save();await Locker.lock()}catch{$('#error').textContent='Could not confirm disconnection. Please retry.'}
}
function queueSync(){if(db.sync=='Live'&&connected()){clearTimeout(syncTimeout);syncTimeout=setTimeout(()=>syncNow(true),1500)}}
function pullSoon(){if(connected()){clearTimeout(syncTimeout);syncTimeout=setTimeout(()=>syncNow(db.sync=='Live'),500)}}
async function api(s='',method='GET',data,tag){
let r=await googleRequest('events',{s,method,data,tag})
if(r.status===401){linked=false;db.sync='Draft';throw Error('Reconnect Google Calendar to continue.')}
if(!r.ok)throw Error(r.status==412?'Event changed in Google. Refresh before publishing.':'Google Calendar returned '+r.status+'. Check your account and permissions.')
return r.status==204?{}:r.json()}
async function syncNow(push){
if(busy||!connected())return
busy=true;let span=dates.slice(),min=span[0],max=add(span.at(-1),1)
openBox('Google Calendar','<p>Checking events…</p>');modal.oncancel=ev=>ev.preventDefault();$('dialog button').disabled=true
try{
let remote=[],page='',q=new URLSearchParams({singleEvents:'true',timeMin:new Date(min+'T00:00').toISOString(),timeMax:new Date(max+'T00:00').toISOString(),maxResults:'2500'})
do{if(page)q.set('pageToken',page);let r=await api('?'+q);remote.push(...r.items);page=r.nextPageToken}while(page)
let known=seed.filter(e=>span.includes(e.d))
if(known.length&&!known.some(e=>remote.some(x=>x.id===e.g))&&db.events.some(e=>known.some(y=>y.g==e.g)))throw Error('Calendar mismatch. Sign in with the account used for your December plan.')
let ids=new Set(remote.map(x=>x.id))
for(let r of remote){
if(!r.start?.dateTime||!r.end?.dateTime||r.attendees?.length||r.locked||r.eventType!='default'&&r.eventType)continue
let a=new Date(r.start.dateTime),b=new Date(r.end.dateTime),d=iso(a),s=a.getHours()*60+a.getMinutes(),t=b.getHours()*60+b.getMinutes()
if(d!=iso(b)||t<=s)continue
let e=db.events.find(x=>x.g==r.id)||db.deleted.find(x=>x.g==r.id),n=r.summary||'Untitled'
if(e?.dirty||db.deleted.includes(e)){if(!e.tag){let base=seed.find(x=>x.g==r.id);if(base&&base.n==n&&base.d==d&&base.s==s&&base.t==t)e.tag=r.etag}continue}
let data={g:r.id,tag:r.etag,d,s,t,n,note:r.description||''}
if(e)Object.assign(e,data);else db.events.push({...data,id:uid(),k:db.blocks.find(x=>n.toLowerCase().includes(x.n.toLowerCase()))?.k??4})
}
db.events=db.events.filter(e=>!e.g||!span.includes(e.d)||e.dirty||ids.has(e.g))
save()
if(push)for(let e of pending()){
let key=e.g?'/'+encodeURIComponent(e.g):'',del=db.deleted.includes(e)
if(key&&!e.tag)throw Error('Unverified event. Refresh its original day before publishing.')
if(del){await api(key,'DELETE',null,e.tag);db.deleted.splice(db.deleted.indexOf(e),1)}
else{let stamp=m=>({dateTime:new Date(e.d+'T'+tm(m)).toISOString()}),r=await api(key,key?'PATCH':'POST',{summary:e.n,start:stamp(e.s),end:stamp(e.t),...(e.note!=null?{description:e.note}:{})},e.tag);e.g=r.id;e.tag=r.etag;e.dirty=false}
save()}
toast(push?'Changes published':'Calendar refreshed')
}catch(err){toast(err.message)}finally{busy=false;past=[];future=[];modal.oncancel=null;modal.close();save();render()}}
db.sync='Draft';render();save();sc.scrollTop=db.h*6-5;setInterval(nowLine,30000);setInterval(tick,1000);setInterval(()=>{if(connected()&&!modal.open&&!drag&&db.sync=='Live'&&!pending().length)syncNow(false)},300000)
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})


checkGoogle().then(()=>{
 if(location.hash.startsWith('#calendar-')){
 let state=location.hash.slice(10);history.replaceState(null,'',location.pathname)
 if(linked&&state==='connected')syncNow(false)
 else toast('Google connection incomplete. Open Sync to try again.')
 }
})

async function signOutDevice(){
 try{await Locker.flush();let r=await googleRequest('logout');if(!r.ok)throw Error();await Locker.lock()}
 catch{document.getElementById('error').textContent='Sign-out failed. Check your connection and retry.'}
}
