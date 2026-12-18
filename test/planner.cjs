const assert=require('node:assert/strict')
const vm=require('node:vm')
const source=require('node:fs').readFileSync('dist/planner.js','utf8')
const db={blocks:[{n:'DSA',k:0}],snap:15}
const {freeStart,parseSchedule,validateBackup}=vm.runInNewContext(source+'\n;({freeStart,parseSchedule,validateBackup})',{
 db,document:{addEventListener(){}},window:{addEventListener(){}},innerWidth:390,
 types:['box'],today:()=>1,add:(d,n)=>d+n,fresh:(k,d)=>({k,d}),date:d=>d,iso:d=>d
})
assert.equal(freeStart([{s:540,t:660},{s:670,t:720}],501,60),720)
assert.equal(freeStart([],1420,30),null)
assert.equal(parseSchedule('dsa 10-12 tomorrow',1).d,2)
assert.equal(parseSchedule('DSA 23:30-00:00',1).t,1440)
assert.equal(parseSchedule('DSA 12-11',1),undefined)
const v={h:80,snap:15,blocks:Array.from({length:8},(_,k)=>({k,n:'Block',i:'box',c:0,len:60,goal:0})),templates:[],deleted:[],events:[{id:'x',k:0,n:'Test',d:'2026-12-18',s:10,t:20}]}
assert.equal(validateBackup(v).sync,'Draft')
assert.throws(()=>validateBackup({...v,blocks:[]}))
assert.throws(()=>validateBackup({...v,events:v.events.concat(v.events)}))
for(const patch of [{t:1},{id:'<x>'},{status:'<x>'},{k:9}])assert.throws(()=>validateBackup({...v,events:[{...v.events[0],...patch}]}))
console.log('Free time, scheduling, backup integrity passed')
