const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const app=fs.readFileSync('dist/app.js','utf8')
const daily=fs.readFileSync('dist/daily.js','utf8')
const db={events:[{id:'original',k:0,d:'tomorrow',s:900,t:1140,g:'calendar'}],blocks:[{len:60}]}
const {carve,applyCarve}=vm.runInNewContext(app.slice(app.indexOf('function fresh('),app.indexOf('function editor('))+daily+'\n;({carve,applyCarve})',{db,uid:()=> 'second'})
assert.throws(()=>carve(db.events,850,1200))
assert.throws(()=>carve([{...db.events[0],fixed:true}],975,1020))
applyCarve(carve(db.events,975,1020))
assert.deepEqual(db.events.map(e=>[e.s,e.t,e.g]),[[900,975,'calendar'],[1020,1140,undefined]])
let saved
require.cache[require.resolve('@vercel/blob')]={exports:{
 get:async()=>saved?{stream:saved,blob:{etag:'v1'}}:null,
 put:async(path,value)=>{saved=value},
 del:async()=>{saved=null}
}}
const store=require('../vault')('test-key','owner')
const call=(action,body,generation='a')=>require('../widgets')(action,body,store,{generation,sub:'owner'},'owner',(status,data)=>({status,...data}))
;(async()=>{
 const items=[{title:'Private plan',color:3,start:1,end:2,note:'excluded'}]
 const {token}=await call('pair',{items})
 assert(!saved.includes('Private plan'))
 assert.equal((await call('feed',{token:'wrong'})).status,401)
 assert.equal((await call('feed',{token},'expired')).status,401)
 const data=await call('feed',{token})
 assert.equal(data.items[0].title,'Private plan')
 assert.equal(data.items[0].color,3)
 assert(!('note' in data.items[0]))
 assert.equal((await call('updateWidgets',{token,items:[]})).status,200)
 assert.equal((await call('feed',{token})).items.length,0)
 await call('unpair',{})
 assert.equal((await call('feed',{token})).status,401)
 console.log('Review splits and widget feed passed')
})()
