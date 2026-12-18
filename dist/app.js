const $=s=>document.querySelector(s),aside=$('aside'),modal=$('dialog'),grid=$('#grid'),sc=$('#scroll'),info=$('#info'),uid=()=>crypto.randomUUID(),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const paths={
planner:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2',library:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',insights:'M4 20V11M11 20V4M18 20V8',settings:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M8 4h4v4H8zM14 10h4v4h-4zM7 16h4v4H7z',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',plus:'M5 12h14M12 5v14',x:'M6 6l12 12M18 6L6 18',undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',redo:'M15 5l6 6-6 6m6-6H10q-7 0-7 8',sync:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',panel:'M3 4h18v16H3zM15 4v16',menu:'M3 5h18M3 12h18M3 19h18',code:'M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',web:'M3 4h18v16H3zM3 9h18M6 6.5h.1M9 6.5h.1',book:'M2 9l10-5 10 5-10 5zM6 11v6q6 4 12 0v-6M22 9v7',gym:'M3 8v8M6 5v14M18 5v14M21 8v8M6 12h12M1 12h2m18 0h2',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',lotus:'M12 20Q3 20 2 10Q9 10 12 20Q21 20 22 10Q15 10 12 20M8 12Q8 7 12 3Q16 7 16 12',video:'M3 5h18v14H3zM10 9l5 3-5 3z',box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',more:'M5 12h.3M12 12h.3M19 12h.3',check:'M4 12l5 5L20 6',play:'M6 4l13 8-13 8z',copy:'M8 8h13v13H8zM4 16H3V3h13v1',lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3'}
const I=i=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(i=='more'?4:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(paths[i]||paths.box)+'"/></svg>',B=(i,n,a,c='plain',h='')=>'<button type="button" class="'+c+'" title="'+esc(h||n)+'" aria-label="'+esc(h||n)+'" onclick="'+a+'">'+(i?I(i):'')+esc(n)+'</button>',nav=(i,n,a,c='')=>B(i,n,a,'nav plain '+c)
const palette=['e1ecff 224f9d 538cef','ede6ff 6038a6 9668e6','ffeaca 924d10 eea036','d7f4e5 146448 38b480','e7ebef 405067 8192aa','fce2ee 963365 dc6a9a','ffe3de 9f3930 e76b57','d7f1f5 166577 34a6ba']
const types=['code','web','book','gym','sun','lotus','video','box'],defaults=['DSA','Web Dev','College','Gym','Daily routine','Nam-Jap','YouTube','Project']
let db=Locker.take()||{blocks:defaults.map((n,k)=>({n,k,c:k,i:types[k],len:[120,180,60,90,30,30,60,120][k],goal:[120,240,0,60,0,30,0,0][k],count:0})),events:structuredClone(seed),templates:[],snap:15,mode:'Push',h:80,deleted:[],sync:'Draft'}
if(db.mode!=='Swap')db.mode='Push'
const color=k=>{let [p,c,a]=palette[db.blocks[k].c].split(' ');return '--a:#'+a+';--p:'+(db.dark?'color-mix(in srgb,#'+a+' 23%,var(--bg))':'#'+p)+';--c:#'+(db.dark?p:c)}
const pad=n=>String(n).padStart(2,'0'),iso=x=>x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate()),date=d=>new Date(d+'T12:00:00'),add=(d,n)=>{let x=date(d);x.setDate(x.getDate()+n);return iso(x)},today=()=>iso(new Date()),fmt=(d,o)=>date(d).toLocaleDateString('en-US',o),tm=m=>pad(Math.floor(m/60))+':'+pad(m%60),time=m=>((Math.floor(m/60)%12)||12)+':'+pad(m%60)+(m>=720&&m<1440?' PM':' AM'),dur=m=>(m>=60?Math.floor(m/60)+'h ':'')+(m%60||!m?m%60+'m':''),mins=t=>+t.slice(0,2)*60+ +t.slice(3),days=d=>db.events.filter(e=>e.d===d).sort((a,b)=>a.s-b.s),range=n=>Array.from({length:n},(_,i)=>i)
let day=today(),month=day.slice(0,7)+'-01',view=1,dates=[],past=[],future=[],sel=[],tt,drag=null
function toast(s){$('#toast').textContent=s;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',3400)}
function save(){return Locker.save(db)}
function change(fn){let old=structuredClone(db);try{fn();past.push(old);if(past.length>60)past.shift();future=[];save();modal.close();render();queueSync()}catch(e){db=old;render();if(modal.open)$('#error').textContent=e.message;else toast(e.message)}}
function undo(back=true){let a=back?past:future;if(!a.length)return;(back?future:past).push(db);db=a.pop();save();render();queueSync()}
function go(d){document.body.classList.remove('fold');day=d;month=d.slice(0,7)+'-01';sel=[];document.body.classList.remove('showLeft');modal.close();render();pullSoon()}
function shiftMonth(n){let x=date(month);x.setMonth(x.getMonth()+n);month=iso(x);side()}
const logo='<svg viewBox="0 0 30 30" fill="currentColor"><path d="M2 4h14a11 11 0 0 1 0 22H2l5-6h9a5 5 0 0 0 0-10H2z"/><path d="M2 12h15l-5 6H2z"/></svg>'
function side(){
let start=add(month,-((date(month).getDay()+6)%7))
aside.innerHTML='<div class="brand">'+logo+'Dayframe<div class=grow></div>'+B('x','','toggleLeft()','plain mobile','Close')+'</div>'+nav('planner','Planner','go(day)','active')+nav('library','Library','library()')+nav('insights','Insights','insights()')+'<hr><div class=row style="padding-left:5px"><b class=grow>'+fmt(month,{month:'long',year:'numeric'})+'</b>'+B('left','','shiftMonth(-1)','plain','Previous month')+B('right','','shiftMonth(1)','plain','Next month')+'</div><div class=month>'+[...'MTWTFSS'].map(s=>'<small>'+s+'</small>').join('')+range(add(start,35).slice(0,7)==month.slice(0,7)?42:35).map(i=>{let d=add(start,i);return B('',+d.slice(-2),"go('"+d+"')",d===day?'picked':d===today()?'today':d.slice(0,7)!=month.slice(0,7)?'other':'',d)}).join('')+'</div><hr><div class="row spread"><span class=label style="padding-left:10px">Templates</span>'+B('plus','','saveTemplate()','plain','Save day as template')+'</div>'+templates().map((t,i)=>nav('copy',t.n,'applyTemplate('+i+')','cut')).join('')+'<div class=grow style="min-height:20px"></div>'+nav('clock','Unscheduled · '+days('').length,'tray()')+nav('lock','Sign out','signOutDevice()')+nav('settings','Settings','settings()')
}
const options=(items,v)=>items.map(i=>'<option '+(i==v?'selected':'')+'>'+esc(i)+'</option>').join('')
function toggleLeft(){document.body.classList.toggle(innerWidth<=820?'showLeft':'hideLeft')}
function toggleInfo(){document.body.classList.toggle(innerWidth<=1000?'showInfo':'hideRight')}
function render(){sel=sel.filter(id=>find(id));
document.body.classList.toggle('dark',!!db.dark);side()
dates=range(view).map(i=>add(day,i-(view==7?(date(day).getDay()+6)%7:0)))
$('header').innerHTML=B('menu','','toggleLeft()','plain','Sidebar')+'<h1>'+fmt(day,{month:innerWidth<600?'short':'long',...(view==1?{day:'numeric'}:{}),...(innerWidth>=600?{year:'numeric'}:{})})+'</h1>'+B('left','','go(add(day,-view))','plain','Previous')+B('right','','go(add(day,view))','plain','Next')+B('','Today','go(today())','')+'<div class=grow></div><span class="desktop row">'+B('undo','','undo()','plain','Undo')+B('redo','','undo(false)','plain','Redo')+'<span class=sep></span></span><select aria-label="View" onchange="view=[1,3,7][this.selectedIndex];render();pullSoon()">'+options(['Day','3 days','Week'],view==1?'Day':view==3?'3 days':'Week')+'</select>'+B('sync',innerWidth<650?'':db.sync=='Live'?'Live sync':'Sync','syncMenu()','primary','Google Calendar sync')+B('panel','','toggleInfo()','plain desktop','Day overview')
$('[title=Undo]').disabled=!past.length;$('[title=Redo]').disabled=!future.length
let order=db.blocks.slice().sort((a,b)=>(!!b.pin-!!a.pin)||(b.fresh||0)-(a.fresh||0)||b.count-a.count||(b.last||0)-(a.last||0))
let prev=$('#chips')?.scrollLeft||0
$('#dock').innerHTML='<div id=chips>'+order.map(b=>'<button data-k="'+b.k+'" class=chip style="'+color(b.k)+'" title="Drag to schedule · '+dur(b.len)+'" onclick="schedule('+b.k+')">'+I(b.i)+esc(b.n)+'</button>').join('')+'</div>'+B('plus',innerWidth<600?'':'New block','editBlock()','','New block')
$('#chips').scrollLeft=prev;$('#chips').onwheel=e=>{if(e.deltaY)$('#chips').scrollLeft+=e.deltaY}
$('#head').style.overflow='hidden';$('#head').innerHTML=view==1?B('menu','',"document.body.classList.remove('fold')",'plain reveal','Show top bar')+'<span class=date>'+ +day.slice(-2)+'</span><h3 class=grow>'+fmt(day,{weekday:'long'})+'</h3>'+B('undo','','undo()','plain mobile','Undo change')+B('panel','','toggleInfo()','plain mobile','Overview')+B('clock',db.snap+' min','planMenu()','plain mut','Planning tools')+B('more','','planMenu()','plain','More actions'):'<div style="width:'+(innerWidth<=820?51:58)+'px">'+B('more','','planMenu()','plain','Planning tools')+'</div>'+dates.map(d=>B('',fmt(d,{weekday:'short'})+' '+ +d.slice(-2),"view=1;go('"+d+"')",'plain grow '+(day==d?'active':'')).replace('<button','<button style="flex:1 1 0;padding:5px 0;font-size:12px"')).join('')
if(view>1){let strip=document.createElement('div');strip.style.cssText='display:flex;align-items:center;min-width:max(100%,'+(view*105+(innerWidth<=820?65:92))+'px);padding-right:12px';strip.append(...$('#head').childNodes);$('#head').append(strip)};grid.style.cssText='height:'+db.h*24+'px;--h:'+db.h+'px;min-width:'+(view>1?view*105:0)+'px'
grid.innerHTML=range(24).map(i=>'<span class=hour style="top:'+i*db.h+'px">'+time(i*60)+'</span>').join('')+dates.map(d=>'<div class=col data-d="'+d+'">'+layout(days(d))+'</div>').join('')
sc.onscroll=()=>$('#head').scrollLeft=sc.scrollLeft;nowLine();overview()
}
function layout(a){
let end=0,groups=[]
for(let e of a){if(e.s>=end)groups.push([]);groups.at(-1).push(e);end=Math.max(end,e.t)}
return groups.map(group=>{let lanes=[],pos=group.map(e=>{let j=lanes.findIndex(t=>t<=e.s);if(j<0)j=lanes.length;lanes[j]=e.t;return j});return group.map((e,i)=>card(e,pos[i],lanes.length)).join('')}).join('')
}
function card(e,j=0,total=1,ghost=false){
let b=db.blocks[e.k],h=(e.t-e.s)*db.h/60,short=h<53,wide=view==1&&total==1,sz=100/total
return '<div tabindex="0" role="button" data-id="'+e.id+'" title="'+esc(e.n)+' · '+time(e.s)+' – '+time(e.t)+'" class="block '+(ghost?'ghost ':'')+(sel.includes(e.id)?'selected ':'')+(e.status=='Completed'?'done ':'')+(short?'compact':'')+'" style="'+color(e.k)+';top:'+(e.s*db.h/60+2)+'px;height:'+Math.max(16,h-4)+'px;left:calc('+j*sz+'% + 5px);width:calc('+sz+'% - 9px)"><div class=row>'+I(e.fixed?'lock':b.i)+'<span class=cut>'+esc(e.n)+'</span><span class=grow></span>'+(wide?'<span style="font-size:12px;font-weight:500">'+(short?time(e.s)+' · ':'')+dur(e.t-e.s)+'</span>':'')+(ghost?'':controls(e,short,wide))+'</div>'+(!short?'<div class="meta cut">'+time(e.s)+' – '+time(e.t)+(e.status?' · '+e.status:'')+'</div>'+(h>93&&e.note?'<div class="meta cut">'+esc(e.note)+'</div>':''):'')+(e.fixed?'':'<span class=handle data-edge=s></span><span class="handle bottom" data-edge=t></span>')+'</div>'
}
function nowLine(){document.querySelectorAll('.now').forEach(x=>x.remove());let x=new Date();$('.col[data-d="'+today()+'"]')?.insertAdjacentHTML('beforeend','<div class=now style="top:'+((x.getHours()+x.getMinutes()/60)*db.h)+'px"></div>')}
function overview(){
let a=days(day),tot=0,stop=0,parts=[],list='',targets=''
for(let b of db.blocks){let m=a.filter(e=>e.k==b.k).reduce((v,e)=>v+e.t-e.s,0);tot+=m;if(m){parts.push([palette[b.c].split(' ')[2],m]);list+='<div class="row stat" style="'+color(b.k)+'"><span class=dot style="background:var(--a)"></span><span class="grow cut">'+esc(b.n)+'</span><span class=mut>'+dur(m)+'</span></div>'}
if(b.goal)targets+='<div class="row spread">'+esc(b.n)+'<small>'+dur(m)+' / '+dur(b.goal)+'</small></div><div class=track style="'+color(b.k)+'"><div style="background:var(--a);width:'+Math.min(100,100*m/b.goal)+'%"></div></div>'}
let gradient=parts.map(([c,m])=>{let from=stop;stop+=360*m/tot;return '#'+c+' '+from+'deg '+Math.max(from,stop-2)+'deg,var(--bg) 0 '+stop+'deg'}).join(',')
let summary=stats(a);info.innerHTML='<div class="row spread"><h3>Day overview</h3>'+B('x','','toggleInfo()','plain','Hide overview')+'</div><div class=mut style="margin-top:8px">'+summary.done+' of '+a.length+' complete · '+dur(summary.actual)+' logged</div><div class=ring style="background:'+(tot?'conic-gradient('+gradient+')':'var(--line)')+'"><div><span class=big>'+dur(tot)+'</span><small>Scheduled</small></div></div>'+list+'<hr><div class="row spread" style="margin-bottom:16px"><h3>Daily targets</h3>'+B('settings','','library()','plain','Edit targets')+'</div>'+targets+'<hr>'+B('insights','View insights','insights()','plain')
}

function openBox(n,html,submit){
modal.innerHTML='<div class="row spread"><h2>'+esc(n)+'</h2>'+B('x','','modal.close()','plain','Close')+'</div><form>'+html+'<div id=error class=danger></div></form>'
$('form').onsubmit=e=>{e.preventDefault();try{submit?.(Object.fromEntries(new FormData(e.target)))}catch(err){$('#error').textContent=err.message}}
modal.showModal()}
const field=(n,key,v,type='text',attrs='')=>'<label>'+n+'<input name="'+key+'" type="'+type+'" value="'+esc(v)+'" '+attrs+'></label>',pick=(n,k,arr,v)=>'<label>'+n+'<select name="'+k+'">'+options(arr,v)+'</select></label>',check=(n,k,v)=>'<label><input name="'+k+'" type=checkbox '+(v?'checked':'')+'> '+n+'</label>',foot=(s='Save',other='')=>'<div class="row foot">'+other+'<span class=grow></span><button class=primary>'+s+'</button></div>',row=s=>'<div class=row>'+s+'</div>'
function library(){openBox('Block library', '<p>Select a block to change its defaults or pin it to the front.</p>'+db.blocks.map(b=>B(b.i,(b.pin?'★ ':'')+b.n+' · '+dur(b.len),'editBlock('+b.k+')','nav chip').replace('<button','<button style="'+color(b.k)+'"')).join('')+B('plus','New block','editBlock()','plain'))}
function editBlock(k=db.blocks.length){
let b=db.blocks[k]||{n:'',i:'box',c:k%8,len:60,goal:0,count:0,fresh:Date.now()},colors=['Blue','Purple','Amber','Green','Slate','Pink','Coral','Teal']
openBox(b.n?'Edit block':'New block',field('Name','n',b.n,'text','required maxlength=40')+row(pick('Icon','i',types,b.i)+pick('Colour','c',colors,colors[b.c]))+row(field('Duration (min)','len',b.len,'number','required min=5 max=1440')+field('Daily goal (min)','goal',b.goal,'number','required min=0 max=1440'))+check('Pin to front','pin',b.pin)+check('Fixed time by default','fixed',b.fixed)+foot(b.n?'Save':'Create block'),f=>{if(!f.n.trim())throw Error('Enter a name');change(()=>db.blocks[k]={...b,k,n:f.n.trim(),len:+f.len,goal:+f.goal,c:colors.indexOf(f.c),i:f.i,pin:!!f.pin,fixed:!!f.fixed});$('#chips').scrollLeft=0})
}
function fresh(k,d,s){let b=db.blocks[k];s=Math.min(s,1440-b.len);return {id:uid(),k,n:b.n,d,s,t:s+b.len,fixed:b.fixed}}
function schedule(k,d=day,s=600){editor(fresh(k,d,s))}
const find=id=>db.events.find(e=>e.id==id),hit=(a,b)=>a.s<b.t&&b.s<a.t
// Keep the dropped range intact. Move only collisions, consuming gaps before pushing further.
function pushConflicts(reserved){
 const ids=new Set(reserved.map(e=>e.id))
 for(const d of new Set(reserved.map(e=>e.d).filter(Boolean))){
  const slots=reserved.filter(e=>e.d===d).sort((a,b)=>a.s-b.s)
  for(let i=0;i<slots.length;i++){
   const x=slots[i]
   if(x.s<0||x.t>1440||x.s>=x.t)throw Error('Keep sessions within the same day.')
   if(i&&slots[i-1].t>x.s)throw Error('Selected sessions overlap.')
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
   if(x.fixed)throw Error('A locked session blocks this move.')
   if(start+length>1440)throw Error('This would push a session past midnight.')
   x.s=start;x.t=start+length;x.dirty=true;end=x.t
  }
 }
}
function place(e,mode=db.mode){
if(e.s<0||e.t>1440||e.s>=e.t)throw Error('Choose a time within the same day.')
let old=find(e.id),a=days(e.d).filter(x=>x.id!=e.id),clash=a.filter(x=>hit(x,e))
if(e.d&&clash.length&&mode=='Swap'){
if(!old?.d||clash.length!=1||clash[0].fixed)throw Error('Swap needs two movable sessions.')
let x=clash[0],other={...x,d:old.d,s:old.s,t:old.s+x.t-x.s}
if(other.t>1440||other.d==e.d&&hit(e,other)||days(other.d).some(z=>![e.id,x.id].includes(z.id)&&hit(z,other)))throw Error('There isn’t enough space to swap.')
Object.assign(x,other,{dirty:true})
}
if(e.d&&mode!=='Swap'&&clash.length)pushConflicts([e])
if(old){if(old.g&&!e.d){db.deleted.push({...old,dirty:true});delete e.g;delete e.tag}
Object.assign(old,e,{dirty:old.dirty||['d','s','t','n','note'].some(k=>(old[k]||'')!=(e[k]||''))});if(!e.g){delete old.g;delete old.tag}}
else{let b=db.blocks[e.k];b.count++;b.last=Date.now();delete b.fresh;db.events.push({...e,dirty:true})}
}
function remove(e){if(e.g)db.deleted.push({...e});db.events=db.events.filter(x=>x.id!=e.id)}
function clone(e,d=e.d,s=e.s){return {...fresh(e.k,d,0),n:e.n,note:e.note,s,t:s+e.t-e.s,fixed:e.fixed}}
function editor(e){
let old=find(e.id),id="'"+e.id+"'",start=e.s
openBox(old?'Session details':'Schedule '+db.blocks[e.k].n,field('Session title','n',e.n,'text','required')+field('Date','d',e.d||day,'date','required')+row(field('Start','s',tm(start),'time','required')+field('End','t',tm(e.t%1440),'time','required'))+'<label>Notes<textarea name=note>'+esc(e.note)+'</textarea></label>'+row(pick('Progress','status',['Planned','Completed','Partial','Skipped'],e.status)+field('Actual minutes','actual',e.actual??'','number','min=0 max=1440'))+check('Lock on timeline','fixed',e.fixed)+(old?row(B('play','Focus','focusStart('+id+')')+B('copy','Duplicate','duplicate('+id+')')+B('','Split','splitEvent('+id+')')+B('','Unschedule','unschedule('+id+')')):pick('Repeat','repeat',['Once','Daily for 7 days','Weekly for 4 weeks'],'Once'))+foot('Save',old?B('','Delete','change(()=>remove(find('+id+')))','plain danger'):''),f=>change(()=>{let x={...e,...f,s:mins(f.s),t:mins(f.t)||1440,fixed:!!f.fixed,actual:f.actual===''?null:+f.actual,status:f.status=='Planned'?'':f.status};place(x);for(let j=1;j<(f.repeat?.startsWith('Daily')?7:f.repeat?.startsWith('Weekly')?4:1);j++)place(clone(x,add(x.d,j*(f.repeat.startsWith('Daily')?1:7))));day=x.d;month=day.slice(0,7)+'-01'}))
}
function duplicate(id){let e=find(id);editor(clone(e,e.d,Math.min(e.t,1440-e.t+e.s)))}
function splitEvent(id){change(()=>{let e=find(id),m=Math.floor((e.s+e.t)/2),t=e.t;if(t-e.s<10)throw Error('Session too short');e.t=m;e.dirty=true;place({...clone(e,e.d,m),t},'Push')})}
function unschedule(id){change(()=>place({...find(id),d:''}))}
function tray(){openBox('Unscheduled',days('').map(e=>nav('clock',e.n+' · '+dur(e.t-e.s),"editor(find('"+e.id+"'))")).join('')||'<p>Open a session and choose Unschedule to keep it here for later.</p>')}
function templates(){return [{n:'Morning routine',a:[fresh(4,day,360),fresh(5,day,390),fresh(0,day,420)]},{n:'Study day',a:[fresh(0,day,420),fresh(1,day,570),fresh(7,day,840),fresh(3,day,1020)]},...db.templates]}
function saveTemplate(){openBox('Save day as template',field('Template name','n','','text','required maxlength=30')+foot(),f=>change(()=>{if(!days(day).length)throw Error('Add a session first.');db.templates.push({n:f.n,a:days(day).map(e=>clone(e))})}))}
function applyTemplate(i){let t=templates()[i];openBox(t.n,t.a.map(x=>'<p>'+time(x.s)+' · '+esc(x.n)+'</p>').join('')+field('Add to','d',day,'date','required')+foot('Apply template',i>=2?B('','Delete','change(()=>db.templates.splice('+(i-2)+',1))','plain danger'):''),f=>change(()=>{t.a.forEach(e=>place(clone(e,f.d)));day=f.d;month=day.slice(0,7)+'-01'}))}
function planMenu(){openBox('Plan your day',nav('menu','Show top bar',"modal.close();document.body.classList.remove('fold')")+row(pick('Snap (minutes)','snap',[5,10,15,30],db.snap)+pick('On conflict','mode',['Push','Swap'],db.mode)+pick('Zoom','h',[60,80,100,120],db.h))+foot('Apply')+'<hr>'+nav('clock','Shift or replan sessions','replan()')+nav('copy','Save day as template','saveTemplate()')+nav('undo','Undo','modal.close();undo()')+nav('redo','Redo','modal.close();undo(false)')+nav('plus','Quick command','command()'),f=>change(()=>{db.snap=+f.snap;db.mode=f.mode;db.h=+f.h}))}
function replan(){openBox('Replan',field('Starting from','s','06:00','time','required')+pick('Action','action',['Shift by minutes','Close gaps','Move to tomorrow'])+field('Minutes (+ or −)','m',30,'number','required')+'<p>Fixed and completed sessions stay in place. Ctrl-click blocks to limit changes to a selection.</p>'+foot('Update plan'),f=>change(()=>{let end=mins(f.s),a=days(day).filter(e=>!e.fixed&&e.status!='Completed'&&e.s>=end&&(!sel.length||sel.includes(e.id)));for(let e of a){let n=f.action=='Close gaps'?end-e.s:f.action=='Shift by minutes'?+f.m:0;e.s+=n;e.t+=n;end=e.t;if(f.action=='Move to tomorrow')e.d=add(day,1);e.dirty=true;if(e.s<0||e.t>1440)throw Error('Sessions would cross midnight.')}if(a.some(e=>days(e.d).some(x=>x!==e&&hit(e,x))))throw Error('Conflict with another session. Try a different time.');sel=[]}))}
function command(){openBox('Quick schedule',field('Example: DSA 10-12 tomorrow','q','','text','required')+foot('Schedule'),f=>{let m=f.q.trim().match(/^(.+?) +(\d{1,2}(?::\d\d)?)-(\d{1,2}(?::\d\d)?)( tomorrow)?$/i),b=db.blocks.find(x=>x.n.toLowerCase()==m?.[1].toLowerCase());if(!b)throw Error('Use a saved block name and 24-hour times.');let get=v=>v.includes(':')?mins(v):+v*60;editor({...fresh(b.k,m[4]?add(today(),1):day,0),s:get(m[2]),t:get(m[3])})})}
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
a.moving=true;if(!a.touch)a.el.setPointerCapture(ev.pointerId);$('.ghost')?.remove();a.out=null
let rect=sc.getBoundingClientRect(),y=ev.clientY
if(y<rect.top||y>rect.bottom)return
if(y<rect.top+8||y>rect.bottom-8){if(!a.entered)a.entered=Date.now();if(Date.now()-a.entered>400)sc.scrollTop+=y<rect.top+8?-7:7}else a.entered=0
let col=[...grid.querySelectorAll('.col')].find(x=>{let r=x.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right})
if(!col)return
let step=ev.altKey?1:db.snap,m=Math.round((y-col.getBoundingClientRect().top-(a.e&&!a.edge?a.offset:0))*60/db.h/step)*step
let x=a.e?{...a.e}:fresh(a.k,col.dataset.d,0)
if(a.edge){col=$('.col[data-d="'+x.d+'"]');if(a.edge=='s')x.s=Math.max(0,Math.min(x.t-5,m));else x.t=Math.min(1440,Math.max(x.s+5,m))}
else{let len=x.t-x.s;x.d=col.dataset.d;x.s=Math.max(0,Math.min(m,1440-len));x.t=x.s+len}
a.out=x;col.insertAdjacentHTML('beforeend',card(x,0,1,true))
}
function clearGesture(){
 const a=drag
 drag=null
 clearTimeout(a?.hold)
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
if(!a.touch){blockClick=true;setTimeout(()=>blockClick=false,250)}
if(!a.out)return
change(()=>{let x=a.out
if(sel.length>1&&a.e&&!a.edge){
 const delta=x.s-a.e.s,dd=Math.round((date(x.d)-date(a.e.d))/86400000)
 const group=sel.map(id=>{
  const e=find(id)
  if(e.fixed)throw Error('Selection includes a fixed block')
  return {...e,d:add(e.d,dd),s:e.s+delta,t:e.t+delta,dirty:true}
 })
 pushConflicts(group)
 for(const e of group)Object.assign(find(e.id),e)
}
else place(x);sel=[]})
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
 clearTimeout(pendingTap?.timeout)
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
 drop(touchPoint(ev,t))
},{passive:false})
surface.addEventListener('touchcancel',clearGesture,{passive:true})
surface.addEventListener('contextmenu',ev=>{if(drag?.touch)ev.preventDefault()})
window.addEventListener('blur',clearGesture)
grid.ondblclick=e=>{if(e.target.matches('.col'))schedule(0,e.target.dataset.d,Math.round(e.offsetY*60/db.h/db.snap)*db.snap)}
document.onkeydown=e=>{if(modal.open)return;let k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey
if(ctrl&&['k','d','z','y'].includes(k)){e.preventDefault();if(k=='k')command();else if(k=='d'){if(sel.length)duplicate(sel[0]);else toast('Ctrl-click a session first')}else undo(k=='z'&&!e.shiftKey);return}
if(ctrl||e.altKey)return
if(k=='enter'&&e.target.dataset.id)editor(find(e.target.dataset.id))
if(k=='n')editBlock();if(k=='t')go(today());if(k=='w'||k=='d'){view=k=='d'?1:7;render();pullSoon()}
if(k=='escape'){clearGesture();sel=[];render()}
if(k=='delete'&&sel.length)change(()=>{sel.map(find).filter(e=>e&&!e.fixed).forEach(remove);sel=[]})
if(k==' '&&db.focus){e.preventDefault();pauseTimer()}}
function focusStart(id){if(db.focus&&db.focus.id!==id&&find(db.focus.id)){openBox('Focus in progress',B('clock','Finish current session','finishTimer()','primary foot'));return}if(db.focus?.id===id){modal.close();tick();return}let e=find(id);db.focus={id,sec:(e.t-e.s)*60,start:Date.now(),elapsed:0};save();modal.close();tick()}
function elapsed(f){return f.elapsed+(f.start?Math.floor((Date.now()-f.start)/1000):0)}
function pauseTimer(){let f=db.focus;f.elapsed=elapsed(f);f.start=f.start?0:Date.now();save();tick()}
function finishTimer(){let f=db.focus,e=find(f.id);change(()=>{delete db.focus;if(e){e.actual=(e.actual??0)+Math.round(elapsed(f)/60);e.status='Completed'}});tick();if(e)editor(e)}
function tick(){let f=db.focus,x=$('#timer');if(!f||!find(f.id)){x.innerHTML='';return}let left=Math.max(0,f.sec-elapsed(f));x.innerHTML=esc(db.blocks[find(f.id).k].n)+' · '+pad(Math.floor(left/60))+':'+pad(left%60)+B('',f.start?'Pause':'Start','pauseTimer()','')+B('','+5','db.focus.sec+=300;save();tick()','')+B('','Finish','finishTimer()','')}
function settings(){openBox('Settings',pick('Theme','theme',['Light','Dark'],db.dark?'Dark':'Light')+row(pick('Snap (min)','snap',[5,10,15,30],db.snap)+pick('On conflict','mode',['Push','Swap'],db.mode))+foot('Save settings')+'<hr>'+nav('sync','Google Calendar','syncMenu()')+nav('planner','Export this week (.ics)','exportWeek()')+nav('box','Download backup','download(JSON.stringify(db),\'dayframe.json\')')+'<label>Restore backup on this device<input type=file accept=".json" onchange="restore(this)"></label>'+(localStorage.getItem('dayframe.lock.v1')?nav('box','Download old drafts','Locker.exportOld()'):'')+'<p>Plans are encrypted in this browser. Sign out before sharing your device. Backups are unencrypted. Times use '+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+'.</p><p>Ctrl-click to select multiple sessions. Alt-drag for exact minutes. Ctrl+K for quick scheduling. N creates a block. D and W switch views.</p>',f=>change(()=>{db.dark=f.theme=='Dark';db.snap=+f.snap;db.mode=f.mode}))}
function download(data,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function exportWeek(){let start=add(day,-((date(day).getDay()+6)%7)),stamp=(d,m)=>(m==1440?add(d,1):d).replaceAll('-','')+'T'+tm(m%1440).replace(':','')+'00'
download(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dayframe//Planner//EN',...range(7).flatMap(i=>days(add(start,i))).flatMap(e=>['BEGIN:VEVENT','UID:'+e.id+'@dayframe','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z','SUMMARY:'+e.n.replace(/([,;\\])/g,'\\$1').replace(/[\r\n]/g,' '),'DTSTART:'+stamp(e.d,e.s),'DTEND:'+stamp(e.d,e.t),'END:VEVENT']),'END:VCALENDAR',''].join('\r\n'),'dayframe-'+start+'.ics')}
async function restore(input){try{let v=JSON.parse(await input.files[0].text());if(!v.events.every(e=>/^[a-z0-9-]+$/i.test(e.id)&&v.blocks[e.k]&&Number.isInteger(e.k)&&Number.isFinite(e.t)&&Number.isFinite(e.s))||!v.blocks.every((b,i)=>b.k===i&&palette[b.c])||!Array.isArray(v.templates))throw Error();if(confirm('Replace this browser’s plan with the backup?'))change(()=>{db=v;db.mode=v.mode==='Swap'?'Swap':'Push';db.sync='Draft'})}catch{$('#error').textContent='Invalid backup'}}

