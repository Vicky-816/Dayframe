// Exercise production placement logic with synthetic sessions only.
const vm=require('node:vm'),assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(require.resolve('../dist/app.js'),'utf8')
const logic=source.slice(source.indexOf('const find=id=>'),source.indexOf('function clone('))
const day='2026-12-18'
const slot=(id,s,extra={})=>({id,d:day,k:0,s,t:s+60,...extra})
const db={mode:'Push',events:[],blocks:[{count:0}],deleted:[]}
const days=d=>db.events.filter(x=>x.d===d).sort((a,b)=>a.s-b.s)
const {planMove,place,pushPlan}=vm.runInNewContext(logic+'\n;({planMove,place,pushPlan})',{db,days})
const reset=()=>{db.events=[slot('a',480),slot('b',600),slot('c',660),slot('d',810)]}
const starts=()=>db.events.map(x=>x.s)
reset()
assert.equal(planMove(slot('a',600)).length,2)
assert.deepEqual(starts(),[480,600,660,810])
place(slot('a',600))
assert.deepEqual(starts(),[600,660,720,810])
assert(db.events.slice(0,3).every(x=>x.dirty))
assert(!db.events[3].dirty)
for(const flag of [{fixed:true},{status:'Completed'},{}]){
 reset()
 if(!Object.keys(flag).length)db.focus={id:'c'}
 Object.assign(db.events[2],flag)
 const before=structuredClone(db)
 assert.throws(()=>place(slot('a',600)))
 assert.deepEqual(db,before)
 delete db.focus
}
reset()
place(slot('a',600),'Swap')
assert.deepEqual(starts(),[600,480,660,810])
assert.throws(()=>place(slot('b',630),'Swap'))
assert.throws(()=>place(slot('a',NaN)))
assert.throws(()=>place(slot('a',-1)))
assert.throws(()=>place(slot('a',1381)))
assert.throws(()=>pushPlan([slot('a',600),slot('b',630)]))
db.events=[slot('late',1380)]
assert.throws(()=>place(slot('new',1380)))
assert.deepEqual(starts(),[1380])
db.events=[slot('a',600),slot('b',630)]
place(slot('a',600,{note:'Changed'}))
assert.deepEqual(starts(),[600,630])
assert(!db.events[1].dirty)
reset()
place(slot('a',600,{d:'2026-12-19'}))
assert.deepEqual(starts(),[600,600,660,810])
console.log('Passed placement preview, push, swap, protected sessions, midnight, invalid input and overlap-safe edits')
