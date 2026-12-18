const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const day='2026-12-18'
const plan={events:[],deleted:[],blocks:[]}
let count=0,writes=[],remote=[],stale=false
const box=vm.createContext({
 db:plan,dates:[day],past:[{}],future:[],drag:null,
 uid:()=>crypto.randomUUID(),iso:d=>d.toISOString().slice(0,10),
 tm:m=>Math.floor(m/60).toString().padStart(2,'0')+':'+(m%60).toString().padStart(2,'0'),
 add:()=> '2026-12-19',URLSearchParams,AbortSignal,confirm:()=>true,
 modal:{close(){}},openBox(){},toast(){},render(){},$:s=>s==='dialog button'?{}:null,
 clearTimeout(){},setTimeout(){},document:{},save(){count++},
 Locker:{proof:()=>'',flush(){if(stale)throw Error('Another tab')}},
 fetch:async(url,options)=>{
  const body=JSON.parse(options.body)
  if(body.method==='GET')return Response.json({items:remote})
  writes.push(body)
  if(body.method==='POST'){
   remote.push({...body.data,etag:'one'})
   throw new TypeError('Lost response')
  }
  return Response.json({id:'test',etag:'next'})
 }
})
process.env.TZ='UTC'
const source=fs.readFileSync('dist/sync.js','utf8')
vm.runInContext(source.slice(0,source.indexOf("db.sync='Draft';render();sc.scrollTop"))+';linked=true',box)
;(async()=>{
 const draft={id:'1',d:day,n:'DSA',s:1320,t:1440,dirty:true}
 plan.events.push(draft)
 await box.syncNow(false,true)
 assert.equal(count,0)
 assert.equal(box.past.length,1)
 stale=true
 await box.syncNow(true)
 assert.equal(writes.length,0)
 stale=false
 await box.syncNow(true)
 assert.equal(writes.length,1)
 assert.match(writes[0].data.id,/^df[a-f0-9]{32}$/)
 await box.syncNow(true)
 assert.equal(writes.length,1)
 assert.equal(plan.events.length,1)
 assert.equal(draft.t,1440)
 assert.equal(draft.dirty,false)
 draft.status='Completed'
 remote[0].summary='New title'
 remote[0].etag='two'
 await box.syncNow(false,true)
 assert.equal(draft.status,'Completed')
 assert.equal(draft.n,'New title')
 draft.n='My draft';draft.dirty=true
 remote[0].summary='Other device'
 await box.syncNow(false,true)
 assert.equal(draft.n,'My draft')
 assert.equal(writes.length,1)
 console.log('Calendar refresh, stale tabs, drafts, midnight, retry deduplication and progress passed')
})().catch(e=>{console.error(e);process.exitCode=1})
