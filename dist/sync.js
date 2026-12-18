let token='',expires=0,busy=false,syncTimeout
const connected=()=>token&&Date.now()<expires
function pending(){return [...db.events.filter(e=>e.d&&e.dirty&&dates.includes(e.d)),...db.deleted.filter(e=>dates.includes(e.d))]}
function syncMenu(){
let p=pending(),client=window.DAYFRAME_GOOGLE_CLIENT_ID||localStorage.googleClient
openBox('Google Calendar','<p>'+ (connected()?'Connected to your primary calendar.':'Your plan is saved in this browser. Sign in to refresh or publish changes.')+'</p>'+(!connected()?(client?'<input type=hidden name=client value="'+esc(client)+'">':'<details open><summary>One-time Google setup</summary><p>In Google Cloud, enable Google Calendar API, configure OAuth consent and add your account as a test user if required. Create a Web application OAuth client. Add this exact authorized JavaScript origin</p><code style="overflow-wrap:anywhere">'+esc(location.origin)+'</code>'+field('Web client ID (public)','client',localStorage.googleClient||'','text','required placeholder="….apps.googleusercontent.com"')+'</details>')+foot('Connect Google'):'<p>'+p.length+' changes in this view, including '+p.filter(e=>db.deleted.includes(e)).length+' deletions.</p>'+p.map(e=>'<div class=cut>'+(db.deleted.includes(e)?'Delete':e.g?'Update':'Add')+' · '+esc(e.n)+' · '+e.d+'</div>').join('')+row(B('sync','Refresh','syncNow(false)','')+B('','Publish changes','syncNow(true)','primary'))+'<hr>'+pick('Editing mode','mode',['Draft','Live'],db.sync)+'<p>Live sends changes in the displayed dates automatically, including deletions. Sync covers same-day timed events. All-day, overnight and shared meetings stay in Google.</p>'+foot('Save mode',B('','Disconnect','disconnect()')))+ '<hr>'+B('planner','Export week (.ics)','exportWeek()')+'<p>Importing a calendar file may duplicate existing Google events.</p>',f=>{
if(connected()){db.sync=f.mode;save();render();modal.close();queueSync();return}
let id=f.client.trim();if(!id.endsWith('.apps.googleusercontent.com'))throw Error('Enter a Google Web client ID.')
localStorage.googleClient=id
if(!window.google?.accounts)throw Error('Google sign-in unavailable. Allow accounts.google.com and try again.')
google.accounts.oauth2.initTokenClient({client_id:id,scope:'https://www.googleapis.com/auth/calendar.events.owned',callback:r=>{if(!r.access_token){$('#error').textContent='Authorization failed';return}token=r.access_token;expires=Date.now()+r.expires_in*1000;db.sync='Draft';syncNow(false)}}).requestAccessToken()
})
if(!connected()&&!$('#gis')){let s=document.createElement('script');s.id='gis';s.src='https://accounts.google.com/gsi/client';document.head.append(s)}
}
function disconnect(){if(connected())google.accounts.oauth2.revoke(token,()=>{});token='';db.sync='Draft';save();modal.close();render()}
function queueSync(){if(db.sync=='Live'&&connected()){clearTimeout(syncTimeout);syncTimeout=setTimeout(()=>syncNow(true),1500)}}
function pullSoon(){if(connected()){clearTimeout(syncTimeout);syncTimeout=setTimeout(()=>syncNow(db.sync=='Live'),500)}}
async function api(s='',method='GET',data,tag){
let r=await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events'+s,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(tag?{'If-Match':tag}:{})},body:data?JSON.stringify(data):undefined})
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

