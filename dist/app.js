const $=s=>document.querySelector(s),aside=$('aside'),modal=$('dialog'),grid=$('#grid'),sc=$('#scroll'),info=$('#info'),uid=()=>crypto.randomUUID(),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
planner:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2',library:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',insights:'M4 20V11M11 20V4M18 20V8',settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M8 4h4v4H8zM14 10h4v4h-4zM7 16h4v4H7z',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',plus:'M5 12h14M12 5v14',x:'M6 6l12 12M18 6L6 18',undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',sync:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',panel:'M3 4h18v16H3zM15 4v16',menu:'M3 5h18M3 12h18M3 19h18',code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',web:'M3 4h18v16H3zM3 9h18M6 6.5h.1M9 6.5h.1',book:'M2 9l10-5 10 5-10 5zM6 11v6q6 4 12 0v-6M22 9v7',gym:'M3 8v8M6 5v14M18 5v14M21 8v8M6 12h12M1 12h2m18 0h2',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',lotus:'M12 20Q3 20 2 10Q9 10 12 20Q21 20 22 10Q15 10 12 20M8 12Q8 7 12 3Q16 7 16 12',video:'M3 5h18v14H3zM10 9l5 3-5 3z',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',more:'M5 12h.3M12 12h.3M19 12h.3',check:'M4 12l5 5L20 6',play:'M6 4l13 8-13 8z',copy:'M8 8h13v13H8zM4 16H3V3h13v1',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3'}
const I=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(i=='more'?4:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[i]||paths.box)+'"/></svg>',B=(i,n,a,c='plain',h='')=>'<button type="button" class="'+c+'" title="'+esc(h||n)+'" aria-label="'+esc(h||n)+'" onclick="'+a+'">'+(i?I(i):'')+esc(n)+'</button>',nav=(i,n,a,c='')=>B(i,n,a,'nav plain '+c)
const palette=['e1ecff 224f9d 538cef','ede6ff 6038a6 9668e6','ffeaca 924d10 eea036','d7f4e5 146448 38b480','e7ebef 405067 8192aa','fce2ee 963365 dc6a9a','ffe3de 9f3930 e76b57','d7f1f5 166577 34a6ba']
const types=['code','web','book','gym','sun','lotus','video','box'],defaults=['DSA','Web Dev','College','Gym','Daily routine','Nam-Jap','YouTube','Project']
let db=Locker.take()||{blocks:defaults.map((n,k)=>({n,k,c:k,i:types[k],len:[120,180,60,90,30,30,60,120][k],goal:[120,240,0,60,0,30,0,0][k],count:0})),events:structuredClone(seed),templates:[],snap:15,mode:'Push',h:80,deleted:[],sync:'Draft'}
if(!['Swap','Cut'].includes(db.mode))db.mode='Push'
const color=k=>{let [p,c,a]=palette[db.blocks[k].c].split(' ');return '--a:#'+a+';--p:'+(db.dark?'color-mix(in srgb,#'+a+' 23%,var(--bg))':'#'+p)+';--c:#'+(db.dark?p:c)}
const pad=n=>String(n).padStart(2,'0'),iso=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate()),date=d=>new Date(d+'T12:00:00'),add=(d,n)=>{let x=date(d);x.setDate(x.getDate()+n);return iso(x)},today=()=>iso(new Date()),fmt=(d,o)=>date(d).toLocaleDateString('en-US',o),tm=m=>pad(Math.floor(m/60))+':'+pad(m%60),time=m=>((Math.floor(m/60)%12)||12)+':'+pad(m%60)+(m>=720&&m<1440?' PM':' AM'),dur=m=>(m>=60?Math.floor(m/60)+'h ':'')+(m%60||!m?m%60+'m':''),mins=t=>+t.slice(0,2)*60+ +t.slice(3),days=d=>db.events.filter(e=>e.d===d).sort((a,b)=>a.s-b.s),range=n=>Array.from({length:n},(_,i)=>i)
let day=today(),month=day.slice(0,7)+'-01',view=1,dates=[],past=[],future=[],sel=[],tt,drag=null
function toast(s){$('#toast').textContent=s;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',3400)}
function save(){const pending=Locker.save(db);if(typeof scheduleFeed==="function")scheduleFeed();return pending}
function change(fn){
 const old=structuredClone(db),prevDay=day,prevMonth=month
 try{
  fn()
  if(db.breaks)db.breaks=freeBreaks()
  render()
  past.push(old)
  if(past.length>60)past.shift()
  future=[]
  updateHistory()
  save()
  modal.close()
  queueSync()
  if(prevDay!==day)pullSoon()
  return true
 }catch(e){db=old;day=prevDay;month=prevMonth;render();if(modal.open)$('#error').textContent=e.message;else toast(e.message)}}
function undo(back=true){let a=back?past:future;if(!a.length)return;(back?future:past).push(db);const mode=db.sync,token=db.widgetToken;db=a.pop();db.sync=mode;db.widgetToken=token;save();render();queueSync();toast(back?'Change undone':'Change redone')}
function go(d,now=false){document.body.classList.remove('fold');day=d;month=d.slice(0,7)+'-01';sel=[];document.body.classList.remove('showLeft');modal.close();render();if(now)jumpNow();pullSoon()}
function shiftMonth(n){let x=date(month);x.setMonth(x.getMonth()+n);month=iso(x);side()}
const logo='<svg viewBox="0 0 30 30" fill="currentColor"><path d="M2 4h14a11 11 0 0 1 0 22H2l5-6h9a5 5 0 0 0 0-10H2z"/><path d="M2 12h15l-5 6H2z"/></svg>'
function side(){
let start=add(month,-((date(month).getDay()+6)%7))
aside.innerHTML='<div class="brand">'+logo+'Dayframe<div class=grow></div>'+B('x','','toggleLeft()','plain mobile','Close')+'</div>'+nav('planner','Planner','go(day)','active')+nav('check','Review day','reviewDay(day)')+nav('library','Library','library()')+nav('insights','Insights','insights()')+'<hr><div class=row style="padding-left:5px"><b class=grow>'+fmt(month,{month:'long',year:'numeric'})+'</b>'+B('left','','shiftMonth(-1)','plain','Previous month')+B('right','','shiftMonth(1)','plain','Next month')+'</div><div class=month>'+[...'MTWTFSS'].map(s=>'<small>'+s+'</small>').join('')+range(add(start,35).slice(0,7)==month.slice(0,7)?42:35).map(i=>{let d=add(start,i);return B('',+d.slice(-2),"go('"+d+"')",d===day?'picked':d===today()?'today':d.slice(0,7)!=month.slice(0,7)?'other':'',d)}).join('')+'</div><hr><div class="row spread"><span class=label style="padding-left:10px">Templates</span>'+B('plus','','saveTemplate()','plain','Save day as template')+'</div>'+templates().map((t,i)=>nav('copy',t.n,'applyTemplate('+i+')','cut')).join('')+'<div class=grow style="min-height:20px"></div>'+nav('clock','Unscheduled · '+days('').length,'tray()')+nav('lock','Sign out','signOutDevice()')+nav('settings','Settings','settings()')
}
const options=(items,v)=>items.map(i=>'<option '+(i==v?'selected':'')+'>'+esc(i)+'</option>').join('')
function toggleLeft(){document.body.classList.remove('showInfo');document.body.classList.toggle(innerWidth<=820?'showLeft':'hideLeft')}
function toggleInfo(){document.body.classList.remove('showLeft');document.body.classList.toggle(innerWidth<=1000?'showInfo':'hideRight')}
function render(){sel=sel.filter(id=>find(id));
document.body.classList.toggle('dark',!!db.dark);side()
dates=range(view).map(i=>add(day,i-(view==7?(date(day).getDay()+6)%7:0)))
$('header').innerHTML=B('menu','','toggleLeft()','plain','Sidebar')+'<h1>'+fmt(day,{month:innerWidth<600?'short':'long',...(view==1?{day:'numeric'}:{}),...(innerWidth>=600?{year:'numeric'}:{})})+'</h1>'+B('left','','go(add(day,-view))','plain','Previous')+B('right','','go(add(day,view))','plain','Next')+B('','Today','go(today(),true)','')+'<div class=grow></div><span class="desktop row">'+B('undo','','undo()','plain','Undo')+B('redo','','undo(false)','plain','Redo')+'<span class=sep></span></span><select aria-label="View" onchange="view=[1,3,7][this.selectedIndex];render();pullSoon()">'+options(['Day','3 days','Week'],view==1?'Day':view==3?'3 days':'Week')+'</select>'+B('sync',innerWidth<650?'':db.sync=='Live'?'Live sync':'Sync','syncMenu()','primary','Google Calendar sync')+B('panel','','toggleInfo()','plain desktop','Day overview')
$('[title=Undo]').disabled=!past.length;$('[title=Redo]').disabled=!future.length
let order=db.blocks.slice().sort((a,b)=>(!!b.pin-!!a.pin)||(b.fresh||0)-(a.fresh||0)||b.count-a.count||(b.last||0)-(a.last||0))
let prev=$('#chips')?.scrollLeft||0
$('#dock').innerHTML='<div id=chips>'+order.map(b=>'<button data-k="'+b.k+'" class=chip style="'+color(b.k)+'" title="Drag to schedule · '+dur(b.len)+'" onclick="schedule('+b.k+')">'+I(b.i)+esc(b.n)+'</button>').join('')+'</div>'+B('search','','openSearch()','plain','Search or schedule (Ctrl+K)')+B('plus',innerWidth<600?'':'New block','editBlock()','','New block')
$('#chips').scrollLeft=prev;$('#chips').onwheel=e=>{if(e.deltaY)$('#chips').scrollLeft+=e.deltaY}
$('#head').style.overflow='hidden';$('#head').innerHTML=view==1?B('menu','',"document.body.classList.remove('fold')",'plain reveal','Show top bar')+'<span class=date>'+ +day.slice(-2)+'</span><h3 class=grow>'+fmt(day,{weekday:'long'})+'</h3>'+B('undo','','undo()','plain mobile','Undo change')+B('panel','','toggleInfo()','plain mobile','Overview')+B('check','Review','reviewDay(day)','plain daily-review','Review day')+B('more','','planMenu()','plain','More actions'):'<div style="width:'+(innerWidth<=820?51:58)+'px">'+B('more','','planMenu()','plain','Planning tools')+'</div>'+dates.map(d=>B('',fmt(d,{weekday:'short'})+' '+ +d.slice(-2),"view=1;go('"+d+"')",'plain grow '+(day==d?'active':'')).replace('<button','<button style="flex:1 1 0;padding:5px 0;font-size:12px"')).join('')
if(view>1){let strip=document.createElement('div');strip.style.cssText='display:flex;align-items:center;min-width:max(100%,'+(view*105+(innerWidth<=820?65:92))+'px);padding-right:12px';strip.append(...$('#head').childNodes);$('#head').append(strip)};grid.style.cssText='height:'+db.h*24+'px;--h:'+db.h+'px;min-width:'+(view>1?view*105:0)+'px'
grid.innerHTML=range(24).map(i=>'<span class=hour style="top:'+i*db.h+'px">'+time(i*60)+'</span>').join('')+dates.map(d=>'<div class=col data-d="'+d+'">'+layout(days(d))+breakLabels(d)+'</div>').join('')
sc.onscroll=()=>$('#head').scrollLeft=sc.scrollLeft;$('#head').scrollLeft=sc.scrollLeft;nowLine();overview()
 updateHistory()
 if(typeof syncIndicator==='function')syncIndicator()
 if(typeof tick==='function')tick()
}
function layout(a){
let end=0,groups=[]
for(let e of a){if(e.s>=end)groups.push([]);groups.at(-1).push(e);end=Math.max(end,e.t)}
return groups.map(group=>{let lanes=[],pos=group.map(e=>{let j=lanes.findIndex(t=>t<=e.s);if(j<0)j=lanes.length;lanes[j]=e.t;return j});return group.map((e,i)=>card(e,pos[i],lanes.length)).join('')}).join('')
}
function card(e,j=0,total=1,ghost=false){
let b=db.blocks[e.k],h=(e.t-e.s)*db.h/60,short=h<53,wide=view==1&&total==1,sz=100/total
return '<div tabindex="0" role="button" data-id="'+esc(e.id)+'" title="'+esc(e.n)+' · '+time(e.s)+' – '+time(e.t)+'" class="block '+(ghost?'ghost ':'')+(sel.includes(e.id)?'selected ':'')+(e.status=='Completed'?'done ':'')+(short?'compact':'')+'" style="'+color(e.k)+';top:'+(e.s*db.h/60+2)+'px;height:'+Math.max(16,h-4)+'px;left:calc('+j*sz+'% + 5px);width:calc('+sz+'% - 9px)"><div class=row>'+I(e.fixed?'lock':b.i)+'<span class=cut>'+esc(e.n)+'</span><span class=grow></span>'+(wide?'<span style="font-size:12px;font-weight:500">'+(short?time(e.s)+' · ':'')+dur(e.t-e.s)+'</span>':'')+'</div>'+(!short?'<div class="meta cut">'+time(e.s)+' – '+time(e.t)+(e.status?' · '+esc(e.status):'')+'</div>'+(h>93&&e.note?'<div class="meta cut">'+esc(e.note)+'</div>':''):'')+(e.fixed?'':'<span class=handle data-edge=s></span><span class="handle bottom" data-edge=t></span>')+'</div>'
}
function nowLine(){document.querySelectorAll('.now').forEach(x=>x.remove());let x=new Date();$('.col[data-d="'+today()+'"]')?.insertAdjacentHTML('beforeend','<div class=now style="top:'+((x.getHours()+x.getMinutes()/60)*db.h)+'px"></div>')}
function overview(){
let a=days(day),tot=0,stop=0,parts=[],list='',targets=''
for(let b of db.blocks){let m=a.filter(e=>e.k==b.k).reduce((v,e)=>v+e.t-e.s,0);tot+=m;if(m){parts.push([palette[b.c].split(' ')[2],m]);list+='<div class="row stat" style="'+color(b.k)+'"><span class=dot style="background:var(--a)"></span><span class="grow cut">'+esc(b.n)+'</span><span class=mut>'+dur(m)+'</span></div>'}
m=a.filter(e=>e.k===b.k).reduce((v,e)=>v+logged(e),0);if(b.goal)targets+='<div class="row spread">'+esc(b.n)+'<small>'+dur(m)+' / '+dur(b.goal)+'</small></div><div class=track style="'+color(b.k)+'"><div style="background:var(--a);width:'+Math.min(100,100*m/b.goal)+'%"></div></div>'}
let gradient=parts.map(([c,m])=>{let from=stop;stop+=360*m/tot;return '#'+c+' '+from+'deg '+Math.max(from,stop-2)+'deg,var(--bg) 0 '+stop+'deg'}).join(',')
let summary=stats(a);info.innerHTML='<div class="row spread"><h3>Day overview</h3>'+B('x','','toggleInfo()','plain','Hide overview')+'</div><div class=mut style="margin-top:8px">'+summary.done+' of '+a.length+' complete · '+dur(summary.actual)+' logged</div><div class=ring style="background:'+(tot?'conic-gradient('+gradient+')':'var(--line)')+'"><div><span class=big>'+dur(tot)+'</span><small>Scheduled</small></div></div>'+list+'<hr><div class="row spread" style="margin-bottom:16px"><h3>Logged / goal</h3>'+B('settings','','library()','plain','Edit targets')+'</div>'+targets+'<hr>'+B('insights','View insights','insights()','plain')
}

function openBox(n,html,submit){
modal.innerHTML='<div class="row spread"><h2 id="dialogTitle">'+esc(n)+'</h2>'+B('x','','modal.close()','plain','Close')+'</div><form>'+html+'<div id=error class=danger role=alert></div></form>'
modal.querySelector('form').onsubmit=e=>{e.preventDefault();try{submit?.(Object.fromEntries(new FormData(e.target)))}catch(err){$('#error').textContent=err.message}}
document.body.classList.remove('showLeft','showInfo')
modal.showModal();modal.scrollTop=0}
const field=(n,key,v,type='text',attrs='')=>'<label>'+n+'<input name="'+key+'" type="'+type+'" value="'+esc(v)+'" '+attrs+'></label>',pick=(n,k,arr,v)=>'<label>'+n+'<select name="'+k+'">'+options(arr,v)+'</select></label>',check=(n,k,v)=>'<label><input name="'+k+'" type=checkbox '+(v?'checked':'')+'> '+n+'</label>',foot=(s='Save',other='')=>'<div class="row foot">'+other+'<span class=grow></span><button class=primary>'+s+'</button></div>',row=s=>'<div class=row>'+s+'</div>'
function library(){openBox('Block library', '<p>Select a block to change its defaults or pin it to the front.</p>'+db.blocks.map(b=>B(b.i,(b.pin?'★ ':'')+b.n+' · '+dur(b.len),'editBlock('+b.k+')','nav chip').replace('<button','<button style="'+color(b.k)+'"')).join('')+B('plus','New block','editBlock()','plain'))}
Object.assign(paths,{
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 cap:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8',
 pen:'M4 16L16 4l4 4L8 20l-5 1zM13 7l4 4',
 music:'M9 17V5l11-2v12M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 coffee:'M3 9h14v5a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM17 10h2a3 3 0 0 1 0 6h-2M6 3v3m5-3v3m5-3v3',
 heart:'M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5z',
 moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',
 home:'M3 11l9-8 9 8v10h-7v-7h-4v7H3z',
 transit:'M5 4q7-2 14 0v14H5zM5 12h14M8 18l-3 4m11-4 3 4M9 15h.1M15 15h.1',
 food:'M4 3v6a3 3 0 0 0 6 0V3M7 3v18M19 21V3q-5 2-5 10h5',
 target:'M21 12a9 9 0 1 1-9-9M16 12a4 4 0 1 1-4-4M12 12l9-9m-4 0v4h4',
 work:'M3 7h18v13H3zM8 7V4h8v3M3 12h18M12 11v3',
 star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 run:'M16 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 11l4-3 5 1 3 4h4M13 9l-3 6 5 2v5M10 15l-4 5H2',
 cloud:'M7 18a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8z',
 people:'M12 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a6 5 0 0 1 12 0v2M16 5a4 4 0 0 1 0 7m1 3q5 0 5 6',
 leaf:'M4 17Q0 5 21 3q0 20-15 16M3 22l12-12'
})
types.push('cap','pen','music','coffee','heart','moon','home','transit','food','target','work','star','run','cloud','people','leaf')
palette.push('dff3ff 135778 38a8df','e8f6ce 406416 8abc45','fff4bf 765a05 d7ad21','ffe0cc 983d0a f47b40','ffdcdf 953045 e85571','f6dfff 7e329a c46be0','e1e3ff 424798 747cf2','efe3d9 70503b b08564')
const shades=['Blue','Purple','Amber','Green','Slate','Pink','Coral','Teal','Sky','Lime','Gold','Orange','Rose','Orchid','Indigo','Cocoa']
function appearance(b){
 function gridChoice(name,key,items,current){
  return '<fieldset class="choices"><legend>'+name+'</legend>'+items.map((label,i)=>{
   const icon=key==='i'
   return '<label title="'+label+'"><input type="radio" name="'+key+'" value="'+(icon?label:i)+'" aria-label="'+label+'" '+(current===(icon?label:i)?'checked':'')+'><span>'+(icon?I(label):'<i style="background:#'+palette[i].split(' ')[2]+'"></i>')+'</span></label>'
  }).join('')+'</fieldset>'
 }
 return gridChoice('Icon','i',types,b.i)+gridChoice('Colour','c',shades,b.c)
}

function editBlock(k=db.blocks.length){
let b=db.blocks[k]||{n:'',i:'box',c:k%palette.length,len:60,goal:0,count:0,fresh:Date.now()}
openBox(b.n?'Edit block':'New block',field('Name','n',b.n,'text','required maxlength=40')+appearance(b)+row(field('Duration (min)','len',b.len,'number','required min=5 max=1440')+field('Daily goal (min)','goal',b.goal,'number','required min=0 max=1440'))+check('Pin to front','pin',b.pin)+check('Fixed time by default','fixed',b.fixed)+foot(b.n?'Save':'Create block'),f=>{if(!f.n.trim())throw Error('Enter a name');change(()=>db.blocks[k]={...b,k,n:f.n.trim(),len:+f.len,goal:+f.goal,c:Number(f.c),i:f.i,pin:!!f.pin,fixed:!!f.fixed});$('#chips').scrollLeft=0})
}
function fresh(k,d,s){let b=db.blocks[k];s=Math.min(s,1440-b.len);return {id:uid(),k,n:b.n,d,s,t:s+b.len,fixed:b.fixed}}
function schedule(k,d=day,s=nextSlot(d,db.blocks[k].len)){editor(fresh(k,d,s))}
const find=id=>db.events.find(e=>e.id==id),hit=(a,b)=>a.s<b.t&&b.s<a.t
// Work out an entire move before changing the plan so the preview and drop match.
function protect(e){
 if(e.fixed)throw Error('A locked session blocks this move.')
 if(db.focus?.id===e.id)throw Error('Finish the active timer first.')
 if(e.status==='Completed')throw Error('A completed session blocks this move.')
}
function validateRange(x){
 if(!Number.isInteger(x.s)||!Number.isInteger(x.t)||x.s<0||x.t>1440||x.s>=x.t)
  throw Error('Choose a start and end within the same day.')
}
function pushPlan(reserved){
 const ids=new Set(reserved.map(e=>e.id)),moves=[]
 for(const d of new Set(reserved.map(e=>e.d).filter(Boolean))){
  const slots=reserved.filter(e=>e.d===d).sort((a,b)=>a.s-b.s)
  for(let i=0;i<slots.length;i++){
   validateRange(slots[i])
   if(i&&slots[i-1].t>slots[i].s)throw Error('Selected sessions overlap.')
  }
  let end=0
  for(const x of days(d)){
   if(ids.has(x.id))continue
   const length=x.t-x.s
   let start=Math.max(x.s,end)
   for(const slot of slots){
    if(start+length<=slot.s)break
    if(start<slot.t)start=slot.t
   }
   if(start===x.s)continue
   protect(x)
   if(start+length>1440)throw Error('This would push a session past midnight.')
   end=start+length
   moves.push({...x,s:start,t:end})
  }
 }
 return moves
}
const sameSlot=(a,b)=>a&&a.d===b.d&&a.s===b.s&&a.t===b.t
function planMove(e,mode=db.mode){
 validateRange(e)
 const old=find(e.id)
 // Changing only notes, progress or the title must never reflow imported events.
 if(!e.d||sameSlot(old,e))return []
 if(mode==='Cut')return cutPlan([e])
 if(mode!=='Swap')return pushPlan([e])
 const clash=days(e.d).filter(x=>x.id!==e.id&&hit(x,e))
 if(!clash.length)return []
 if(!old?.d||clash.length!==1)throw Error('Swap needs two movable sessions.')
 const x=clash[0],other={...x,d:old.d,s:old.s,t:old.s+x.t-x.s}
 protect(x)
 if(other.t>1440||other.d===e.d&&hit(e,other)||days(other.d).some(z=>![e.id,x.id].includes(z.id)&&hit(z,other)))
  throw Error('There isn’t enough room to swap.')
 return [other]
}
function applyMoves(moves){
 if(moves[0]?.parts)return applyCarve(moves)
 for(const x of moves)Object.assign(find(x.id),x,{dirty:true})
}
function place(e,mode=db.mode){
 const old=find(e.id)
 applyMoves(planMove(e,mode))
 if(old){
  if(old.g&&!e.d){db.deleted.push({...old,dirty:true});delete e.g;delete e.tag}
  Object.assign(old,e,{dirty:old.dirty||['d','s','t','n','note'].some(k=>(old[k]||'')!=(e[k]||''))})
  if(!e.g){delete old.g;delete old.tag}
 }else{
  const b=db.blocks[e.k]
  b.count++;b.last=Date.now();delete b.fresh
  db.events.push({...e,dirty:true})
 }
}
function remove(e){if(db.focus?.id===e.id)throw Error('Finish the active timer before deleting.');if(e.g)db.deleted.push({...e});db.events=db.events.filter(x=>x.id!=e.id)}
function clone(e,d=e.d,s=e.s){return {...fresh(e.k,d,0),n:e.n,note:e.note,s,t:s+e.t-e.s,fixed:e.fixed}}
function editor(e){
let old=find(e.id),id="'"+e.id+"'",start=e.s
openBox(old?'Session details':'Schedule '+db.blocks[e.k].n,field('Session title','n',e.n,'text','required')+field('Date','d',e.d||day,'date','required')+row(field('Start','s',tm(start),'time','required')+field('End','t',tm(e.t%1440),'time','required'))+'<label>Notes<textarea name=note>'+esc(e.note)+'</textarea></label>'+row(pick('Progress','status',['Planned','Completed','Pending','Partial','Skipped'],e.status)+field('Actual minutes','actual',e.actual??'','number','min=0 max=1440'))+check('Lock on timeline','fixed',e.fixed)+(old?row(B('copy','Duplicate','duplicate('+id+')')+B('','Split','splitEvent('+id+')')+B('','Unschedule','unschedule('+id+')')):pick('Repeat','repeat',['Once','Daily for 7 days','Weekly for 4 weeks'],'Once'))+foot('Save',old?B('','Delete','change(()=>remove(find('+id+')))','plain danger'):''),f=>change(()=>{
if(!f.n.trim())throw Error('Enter a session title.')
let x={...e,...f,n:f.n.trim(),s:mins(f.s),t:mins(f.t)||1440,fixed:!!f.fixed,actual:f.actual===''?null:+f.actual,status:f.status=='Planned'?'':f.status}
if(old?.fixed&&x.fixed&&!sameSlot(old,x))throw Error('Unlock the session to change its time.')
place(x);for(let j=1;j<(f.repeat?.startsWith('Daily')?7:f.repeat?.startsWith('Weekly')?4:1);j++)place(clone(x,add(x.d,j*(f.repeat.startsWith('Daily')?1:7))));day=x.d;month=day.slice(0,7)+'-01'}))
const {s,t}=modal.querySelector('form').elements
// For new sessions, changing the start preserves the block length until the end is edited.
if(!old){
 let custom=false
 t.oninput=()=>{custom=true}
 s.onchange=()=>{if(!custom&&s.value)t.value=tm(Math.min(1440,mins(s.value)+e.t-start)%1440)}
}
}
function duplicate(id){let e=find(id);editor(clone(e,e.d,Math.min(e.t,1440-e.t+e.s)))}
function splitEvent(id){change(()=>{let e=find(id),m=Math.floor((e.s+e.t)/2),t=e.t;if(e.status||e.actual||db.focus?.id===id)throw Error('Only planned sessions can be split.');if(t-e.s<10)throw Error('Session too short');e.t=m;e.dirty=true;place({...clone(e,e.d,m),t},'Push')})}
function unschedule(id){change(()=>place({...find(id),d:''}))}
function tray(){openBox('Unscheduled',days('').map(e=>nav('clock',e.n+' · '+dur(e.t-e.s),"editor(find('"+e.id+"'))")).join('')||'<p>Open a session and choose Unschedule to keep it here for later.</p>')}
function templates(){return [{n:'Morning routine',a:[fresh(4,day,360),fresh(5,day,390),fresh(0,day,420)]},{n:'Study day',a:[fresh(0,day,420),fresh(1,day,570),fresh(7,day,840),fresh(3,day,1020)]},...db.templates]}
function saveTemplate(){openBox('Save day as template',field('Template name','n','','text','required maxlength=30')+foot(),f=>change(()=>{if(!days(day).length)throw Error('Add a session first.');db.templates.push({n:f.n,a:days(day).map(e=>clone(e))})}))}
function applyTemplate(i){let t=templates()[i];openBox(t.n,t.a.map(x=>'<p>'+time(x.s)+' · '+esc(x.n)+'</p>').join('')+field('Add to','d',day,'date','required')+foot('Apply template',i>=2?B('','Delete','change(()=>db.templates.splice('+(i-2)+',1))','plain danger'):''),f=>change(()=>{t.a.forEach(e=>place(clone(e,f.d)));day=f.d;month=day.slice(0,7)+'-01'}))}
function planMenu(){openBox('Plan your day',nav('menu','Show top bar',"modal.close();document.body.classList.remove('fold')")+row(pick('Snap (minutes)','snap',[5,10,15,30],db.snap)+pick('On conflict','mode',['Push','Swap','Cut'],db.mode)+pick('Zoom','h',[60,80,100,120],db.h))+foot('Apply')+'<hr>'+nav('clock','Shift or replan sessions','replan()')+nav('copy','Save day as template','saveTemplate()')+nav('undo','Undo','modal.close();undo()')+nav('redo','Redo','modal.close();undo(false)')+nav('plus','Quick command','openSearch()'),f=>change(()=>{db.snap=+f.snap;db.mode=f.mode;db.h=+f.h}))}
function replan(){openBox('Replan',field('Starting from','s','06:00','time','required')+pick('Action','action',['Shift by minutes','Close gaps','Move to tomorrow'])+field('Minutes (+ or −)','m',30,'number','required')+'<p>Fixed and completed sessions stay in place. Ctrl-click blocks to limit changes to a selection.</p>'+foot('Update plan'),f=>change(()=>{let end=mins(f.s),a=days(day).filter(e=>!e.fixed&&e.status!='Completed'&&e.id!==db.focus?.id&&e.s>=end&&(!sel.length||sel.includes(e.id)));for(let e of a){let n=f.action=='Close gaps'?end-e.s:f.action=='Shift by minutes'?+f.m:0;e.s+=n;e.t+=n;end=e.t;if(f.action=='Move to tomorrow')e.d=add(day,1);e.dirty=true;if(e.s<0||e.t>1440)throw Error('Sessions would cross midnight.')}if(a.some(e=>days(e.d).some(x=>x!==e&&hit(e,x))))throw Error('Conflict with another session. Try a different time.');sel=[]}))}
function selectedMove(a,x){
 if(sel.length<=1||!a.e||a.edge)return null
 const delta=x.s-a.e.s,dd=Math.round((date(x.d)-date(a.e.d))/86400000)
 return sel.map(id=>{
  const e=find(id)
  protect(e)
  return {...e,d:add(e.d,dd),s:e.s+delta,t:e.t+delta}
 })
}
function dragHint(a,text){
 if(a.hint===text)return
 clearTimeout(tt)
 $('#toast').textContent=a.hint=text
}
function autoScroll(a,ev){
 const rect=sc.getBoundingClientRect(),y=ev.clientY
 const dir=y<rect.top||y>rect.bottom?0:y<rect.top+26?-1:y>rect.bottom-26?1:0
 if(a.dir!==dir){
  a.dir=dir
  clearTimeout(a.scroll)
  if(dir)a.scroll=setTimeout(function step(){
   if(drag!==a||a.dir!==dir)return
   const previous=sc.scrollTop
   sc.scrollTop+=dir*6
   if(sc.scrollTop!==previous)move(a.point)
   if(drag===a&&a.dir===dir&&sc.scrollTop!==previous)a.scroll=setTimeout(step,24)
  },300)
 }
 a.point=ev
}
let blockClick=false
document.addEventListener('click',e=>{if(blockClick){e.preventDefault();e.stopImmediatePropagation();blockClick=false}},true)
document.addEventListener('pointerdown',ev=>{
 if(ev.pointerType!=='touch'&&!drag)beginDrag(ev)
})
function beginDrag(ev){
if(modal.open||ev.button!==0||ev.target.closest('.actions'))return
if(!ev.target.closest('aside,[title=Sidebar]'))document.body.classList.remove('showLeft')
if(!ev.target.closest('#info,[title=Overview],[title="Day overview"]'))document.body.classList.remove('showInfo')
let el=ev.target.closest('.chip,.block');if(!el||!el.closest('main'))return
let e=find(el.dataset.id),edge=ev.target.dataset.edge
if(e&&(ev.ctrlKey||ev.metaKey||ev.shiftKey)){sel=sel.includes(e.id)?sel.filter(x=>x!=e.id):[...sel,e.id];render();return}
if(e&&!sel.includes(e.id)){sel=[];document.querySelectorAll('.selected').forEach(x=>x.classList.remove('selected'))}
drag={el,e,k:+el.dataset.k,edge,x:ev.clientX,y:ev.clientY,offset:ev.clientY-el.getBoundingClientRect().top,p:ev.pointerId}
}
function move(ev){
let a=drag;if(!a||a.p!=ev.pointerId)return
if(!a.moving&&Math.hypot(ev.clientX-a.x,ev.clientY-a.y)<5)return
if(a.e?.fixed){drag=null;toast('Unlock this session to move it');return}
if(!a.moving){
 clearTimeout(pendingTap?.timeout);pendingTap=null
 if(!a.touch)a.el.setPointerCapture(ev.pointerId)
 a.moving=true
}
autoScroll(a,ev)
$('.ghost')?.remove();a.out=null
let rect=sc.getBoundingClientRect(),y=ev.clientY
if(y<rect.top||y>rect.bottom)return dragHint(a,'')
let col=[...grid.querySelectorAll('.col')].find(x=>{let r=x.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right})
if(!col)return dragHint(a,'')
let step=ev.altKey?1:db.snap,m=Math.round((y-col.getBoundingClientRect().top-(a.e&&!a.edge?a.offset:0))*60/db.h/step)*step
let x=a.e?{...a.e}:fresh(a.k,col.dataset.d,0)
if(a.edge){col=$('.col[data-d="'+x.d+'"]');if(a.edge=='s')x.s=Math.max(0,Math.min(x.t-5,m));else x.t=Math.min(1440,Math.max(x.s+5,m))}
else{let len=x.t-x.s;x.d=col.dataset.d;x.s=Math.max(0,Math.min(m,1440-len));x.t=x.s+len}
a.out=x;col.insertAdjacentHTML('beforeend',card(x,0,1,true))
try{
 const group=selectedMove(a,x)
 const moves=group?(db.mode==='Cut'?cutPlan(group):pushPlan(group)):planMove(x)
 const note=!moves.length?'':db.mode==='Cut'?' · Cut '+moves.length:!group&&db.mode==='Swap'?' · Swap':' · Shift '+moves.length+(moves.length===1?' session':' sessions')
 dragHint(a,time(x.s)+' – '+time(x.t)+note)
}catch(err){dragHint(a,err.message)}
}
function clearGesture(){
 const a=drag
 drag=null
 clearTimeout(a?.hold)
 clearTimeout(a?.scroll)
 if(a?.hint&&$('#toast').textContent===a.hint)dragHint(a,'')
 a?.el.classList.remove('held')
 $('.ghost')?.remove()
}
document.addEventListener('pointermove',ev=>{if(!drag?.touch)move(ev)})
document.addEventListener('pointercancel',ev=>{if(!drag?.touch&&drag?.p===ev.pointerId)clearGesture()})
document.addEventListener('pointerup',ev=>{if(!drag?.touch&&drag?.p===ev.pointerId)drop(ev)})
function drop(ev){
 const a=drag
 clearGesture()
 if(!a)return
if(!a.moving){if(a.e)tapSession(a.e,ev);return}
blockClick=true;setTimeout(()=>blockClick=false,120)
if(!a.out||sameSlot(a.e,a.out))return
change(()=>{
 const group=selectedMove(a,a.out)
 if(group){
  applyMoves(db.mode==='Cut'?cutPlan(group):pushPlan(group))
  applyMoves(group)
 }else place(a.out)
 sel=[]
})
}
// Let the browser own ordinary scrolling, including swipes starting on a resize handle.
// A stationary hold arms dragging before the first non-passive touchmove.
const surface=$('main')
const touchPoint=(ev,t)=>({target:ev.target,button:0,clientX:t.clientX,clientY:t.clientY,pointerId:t.identifier})
surface.addEventListener('touchstart',ev=>{
 if(ev.touches.length!==1){clearGesture();return}
 if(drag||modal.open)return
 const t=ev.touches[0]
 beginDrag(touchPoint(ev,t))
 const a=drag
 if(!a)return
 if(pendingTap&&pendingTap.id===a.e?.id){
  clearTimeout(pendingTap.timeout)
  a.second=pendingTap
  pendingTap=null
 }
 a.touch=true
 a.hold=setTimeout(()=>{
  if(drag!==a)return
  if(!a.el.isConnected||modal.open)return clearGesture()
  if(a.e?.fixed){clearGesture();toast('Unlock this session to move it');return}
  a.armed=true
  a.el.classList.add('held')
 },360)
},{passive:true})
surface.addEventListener('touchmove',ev=>{
 const a=drag
 if(!a?.touch)return
 const t=ev.touches[0]
 if(ev.touches.length!==1||t.identifier!==a.p||!ev.cancelable)return clearGesture()
 if(!a.armed){
  if(Math.hypot(t.clientX-a.x,t.clientY-a.y)>7)clearGesture()
  return
 }
 ev.preventDefault()
 move(touchPoint(ev,t))
},{passive:false})
surface.addEventListener('touchend',ev=>{
 const a=drag
 if(!a?.touch)return
 const t=ev.changedTouches[0]
 if(!t||t.identifier!==a.p)return clearGesture()
 if(a.armed||a.e)ev.preventDefault()
 if(a.armed&&!a.moving)return clearGesture()
 if(!a.armed&&Math.hypot(t.clientX-a.x,t.clientY-a.y)>7)return clearGesture()
 if(a.second&&!a.armed)pendingTap=a.second
 drop(touchPoint(ev,t))
},{passive:false})
surface.addEventListener('touchcancel',clearGesture,{passive:true})
surface.addEventListener('contextmenu',ev=>{if(drag?.touch)ev.preventDefault()})
window.addEventListener('blur',clearGesture)
let emptyHold,openedByHold=false
// The touch ends over the newly opened picker. Suppress the browser's compatibility click.
window.addEventListener('touchend',ev=>{
 if(openedByHold){ev.preventDefault();openedByHold=false}
},{capture:true,passive:false})
window.addEventListener('touchcancel',()=>{openedByHold=false},{capture:true})
function releaseEmpty(){clearTimeout(emptyHold?.timer);emptyHold=null}
grid.addEventListener('pointerdown',ev=>{
 releaseEmpty()
 if(!ev.isPrimary||ev.button!==0||!ev.target.matches('.col')||drag||modal.open)return
 const {clientX:x,clientY:y,target}=ev
 const minute=(y-target.getBoundingClientRect().top)*60/db.h
 emptyHold={x,y,timer:setTimeout(()=>{
  releaseEmpty()
  if(!target.isConnected||drag||modal.open)return
  openedByHold=ev.pointerType==='touch'
  chooseSlot(target.dataset.d,minute)
 },230)}
})
window.addEventListener('pointermove',ev=>{
 if(emptyHold&&Math.hypot(ev.clientX-emptyHold.x,ev.clientY-emptyHold.y)>7)releaseEmpty()
},{passive:true})
for(const name of ['pointerup','pointercancel','blur'])window.addEventListener(name,releaseEmpty)
sc.addEventListener('scroll',releaseEmpty,{passive:true})
document.onkeydown=e=>{
 if(modal.open||e.target.closest?.('input,textarea,select,[contenteditable=true]'))return
 let k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
 if(drag&&k!=='escape')return
if(ctrl&&['k','d','z','y'].includes(k)){e.preventDefault();if(k=='k')openSearch();else if(k=='d'){if(sel.length)duplicate(sel[0]);else toast('Ctrl-click a session first')}else undo(k=='z'&&!e.shiftKey);return}
if(ctrl||e.altKey)return
const focused=find(e.target.dataset?.id)
if(focused){
 if(k==='enter'||k===' '){e.preventDefault();editor(focused);return}
 if(k==='arrowup'||k==='arrowdown'){
  e.preventDefault()
  if(focused.fixed)return toast('Unlock this session to change its time.')
  const step=k==='arrowup'?-db.snap:db.snap
  change(()=>place({...focused,s:focused.s+(e.shiftKey?0:step),t:focused.t+step}))
  $('.block[data-id="'+focused.id+'"]')?.focus()
  return
 }
}
if(k=='n')editBlock();if(k=='t')go(today());if(k=='w'||k=='d'){view=k=='d'?1:7;render();pullSoon()}
if(k=='escape'){clearGesture();sel=[];render()}
if(k=='delete'&&sel.length)change(()=>{sel.map(find).filter(e=>e&&!e.fixed).forEach(remove);sel=[]})
if(k==' '&&db.focus&&!e.target.closest?.('button,a,summary')){e.preventDefault();pauseTimer()}}
function settings(){openBox('Settings',pick('Theme','theme',['Light','Dark'],db.dark?'Dark':'Light')+row(pick('Snap (min)','snap',[5,10,15,30],db.snap)+pick('On conflict','mode',['Push','Swap','Cut'],db.mode))+foot('Save settings')+'<hr>'+nav('clock','Android widgets','widgetSetup()')+nav('sync','Google Calendar','syncMenu()')+nav('planner','Export this week (.ics)','exportWeek()')+nav('box','Download backup','download(JSON.stringify({...db,widgetToken:undefined}),\'dayframe.json\')')+'<label>Restore backup on this device<input type=file accept=".json" onchange="restore(this)"></label>'+(localStorage.getItem('dayframe.lock.v1')?nav('box','Download old drafts','Locker.exportOld()'):'')+'<p>Plans are encrypted in this browser. Sign out before sharing your device. Backups are unencrypted. Times use '+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+'.</p><p>Ctrl-click to select multiple sessions. Alt-drag for exact minutes. Hold empty space to add a block or fill a break. Swipe to scroll, hold to drag. Ctrl+K searches and schedules. N creates a block. D and W switch views.</p>',f=>change(()=>{db.dark=f.theme=='Dark';db.snap=+f.snap;db.mode=f.mode}))}
function download(data,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function exportWeek(){let start=add(day,-((date(day).getDay()+6)%7)),stamp=(d,m)=>(m==1440?add(d,1):d).replaceAll('-','')+'T'+tm(m%1440).replace(':','')+'00'
download(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dayframe//Planner//EN',...range(7).flatMap(i=>days(add(start,i))).flatMap(e=>['BEGIN:VEVENT','UID:'+esc(e.id)+'@dayframe','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','SUMMARY:'+e.n.replace(/([,;\\])/g,'\\$1').replace(/[\r\n]/g,' '),'DTSTART:'+stamp(e.d,e.s),'DTEND:'+stamp(e.d,e.t),'END:VEVENT']),'END:VCALENDAR',''].join('\r\n'),'dayframe-'+start+'.ics')}

