// Daily navigation and scheduling share the same free-time calculation.
function updateHistory(){
 for(const el of document.querySelectorAll('button[onclick="undo()"]'))el.disabled=!past.length
 const redo=$('[title=Redo]')
 if(redo)redo.disabled=!future.length
}
function clockMinute(){const t=new Date();return t.getHours()*60+t.getMinutes()}
function jumpToMinute(m){
 sc.scrollTop=Math.max(0,db.h*m/60-sc.clientHeight*.23)
 requestAnimationFrame(()=>document.body.classList.remove('fold'))
}
function jumpNow(){jumpToMinute(clockMinute())}
function freeStart(events,from,len){
 let s=Math.ceil(from/db.snap)*db.snap
 for(const e of events){
  if(e.s>=s+len)break
  if(e.t>s)s=Math.ceil(e.t/db.snap)*db.snap
 }
 return s+len<=1440?s:null
}
function nextSlot(d,len){
 const slots=[...days(d),...freeBreaks(d)].sort((a,b)=>a.s-b.s)
 return freeStart(slots,d===today()?clockMinute():360,len)??freeStart(slots,360,len)??freeStart(slots,0,len)??Math.min(600,1440-len)
}

function parseSchedule(text,d){
 const match=text.match(/^(.+?)\s+(\d{1,2})(?::([0-5]\d))?\s*[-–]\s*(\d{1,2})(?::([0-5]\d))?(?:\s+(today|tomorrow))?$/i)
 if(!match)return
 const [,name,h,m,end,extra,when]=match
 const b=db.blocks.find(x=>x.n.toLowerCase()===name.trim().toLowerCase())
 const s=60*Number(h)+Number(m||0),t=60*Number(end)+Number(extra||0)||1440
 if(!b||s>=t||t>1440)return
 return {...fresh(b.k,when?add(today(),Number(when.toLowerCase()==='tomorrow')):d,0),s,t}
}
function openSearch(d=day,at=null){
 const picking=at!==null
 openBox(picking?fmt(d,{weekday:'short',day:'numeric',month:'short'})+' · '+time(at):'Search or schedule',
 '<input id="query" type="search" autocomplete="off" aria-label="Find a block or session" placeholder="'+(picking?'Find a block':'Try DSA 10-12 tomorrow')+'"><div id="results"></div>',
 ()=>$('#results button')?.click())
 const input=$('#query'),results=$('#results')
 function draw(){
  const q=input.value.trim().toLowerCase(),quick=parseSchedule(q,d)
  results.replaceChildren()
  function label(text){
   const el=document.createElement('div');el.className='label';el.textContent=text;results.append(el)
  }
  function result(b,title,hint,action){
   const el=document.createElement('button')
   el.type='button';el.className='plain';el.style.cssText=color(b.k)
   el.innerHTML=I(b.i)+'<span class="grow cut">'+esc(title)+'</span><small>'+esc(hint)+'</small>'
   el.onclick=action;results.append(el)
  }
  if(quick){
   result(db.blocks[quick.k],quick.n,time(quick.s)+' – '+time(quick.t),()=>editor(quick))
   return
  }
  const matches=db.blocks.filter(b=>b.n.toLowerCase().includes(q)).sort((a,b)=>Number(b.n.toLowerCase()===q)-Number(a.n.toLowerCase()===q)||Number(!!b.pin)-Number(!!a.pin)||b.count-a.count)
  if(matches.length)label(picking?'Choose a block':'Schedule · '+fmt(d,{month:'short',day:'numeric'}))
  const slots=[...days(d),...freeBreaks(d)].sort((a,b)=>a.s-b.s)
  for(const b of matches){
   const s=at??nextSlot(d,b.len),t=Math.min(1440,s+b.len)
   const conflict=slots.some(e=>hit(e,{s,t}))
   result(b,b.n,(conflict?'Overlap · ':'')+(picking?'':time(s)+' · ')+dur(t-s),()=>editor({...fresh(b.k,d,0),s,t}))
  }
  if(q&&!picking){
   const events=db.events.filter(e=>(e.n+' '+(e.note||'')+' '+e.d).toLowerCase().includes(q))
    .sort((a,b)=>Math.abs(date(a.d||day)-date(day))-Math.abs(date(b.d||day)-date(day))||a.s-b.s)
   if(events.length)label('Saved sessions · '+events.length)
   for(const e of events.slice(0,60))result(db.blocks[e.k],e.n,e.d?fmt(e.d,{month:'short',day:'numeric'})+' · '+time(e.s):'Unscheduled',()=>{
    if(e.d){view=1;go(e.d);jumpToMinute(e.s)}
    editor(e)
   })
  }
  if(!results.childElementCount)label('No matches')
  const create=document.createElement('button')
  create.type='button';create.className='plain';create.textContent='+ New block'
  create.onclick=()=>{editBlock();modal.querySelector('[name=n]').value=input.value.trim().slice(0,40)}
  results.append(create)
 }
 input.oninput=draw
 input.onkeydown=e=>{
  if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}
  if(e.key==='Enter'){e.preventDefault();if(results.firstElementChild.tagName==='BUTTON'||results.children.length>2)results.querySelector('button')?.click()}
 }
 draw()
 if(!picking||innerWidth>820)input.focus()
}
let previousWidth=innerWidth
window.addEventListener('resize',()=>{
 if(previousWidth===innerWidth||drag)return
 previousWidth=innerWidth
 document.body.classList.remove('showLeft','showInfo')
 if(document.documentElement.classList.contains('openPlan'))render()
})
document.addEventListener('keydown',ev=>{
 if(modal.open)return
 if(ev.key==='Escape')document.body.classList.remove('showLeft','showInfo')
 if(ev.key==='/'&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();openSearch()}
})

function validateBackup(v){
 const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
 const text=x=>typeof x==='string'
 const goodId=x=>text(x)&&/^[a-z0-9-]+$/i.test(x)
 const status=x=>x==null||['','Completed','Partial','Skipped','Pending','Planned'].includes(x)
 const validDay=d=>d===''||text(d)&&/^\d{4}-\d\d-\d\d$/.test(d)&&iso(date(d))===d
 const event=e=>goodId(e.id)&&integer(e.k,0,v.blocks.length-1)&&text(e.n)&&validDay(e.d)&&
  integer(e.s,0,1439)&&integer(e.t,e.s+1,1440)&&status(e.status)&&status(e.beforeDone)&&
  (e.actual==null||Number.isFinite(e.actual)&&e.actual>=0)&&(e.note==null||text(e.note))&&
  [e.tag,e.g,e.uploadId].every(x=>x==null||text(x))
 const events=list=>Array.isArray(list)&&list.every(event)&&new Set(list.map(e=>e.id)).size===list.length
 if(!Array.isArray(v.blocks)||v.blocks.length<8||!v.blocks.every((b,i)=>b.k===i&&text(b.n)&&types.includes(b.i)&&integer(b.c,0,15)&&integer(b.len,5,1440)&&integer(b.goal,0,1440))||
  !events(v.events)||!events(v.deleted)||!Array.isArray(v.templates)||!v.templates.every(t=>text(t.n)&&events(t.a))||
  ![60,80,100,120].includes(v.h)||![5,10,15,30].includes(v.snap))throw Error('Invalid backup')
 if(v.breaks&&(!Array.isArray(v.breaks)||!v.breaks.every(b=>validDay(b.d)&&integer(b.s,0,1439)&&integer(b.t,b.s+1,1440))))throw Error('Invalid breaks')
 delete v.widgetToken
 delete v.focus
 v.sync='Draft'
 v.mode=['Swap','Cut'].includes(v.mode)?v.mode:'Push'
 return v
}
async function restore(input){
 try{
  const v=validateBackup(JSON.parse(await input.files[0].text()))
  if(confirm('Replace this browser’s plan with '+v.events.length+' sessions? Sync will return to Draft and the focus timer will stop.'))change(()=>{v.widgetToken=db.widgetToken;db=v})
 }catch{$('#error').textContent='Invalid backup. Your plan was kept.'}
}
