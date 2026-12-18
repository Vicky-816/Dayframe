const assert=require('node:assert/strict')
const origin='https://dayframe-eta.vercel.app'
const owner='000000000000000000001'
let body,etag=0,reads=0,events=0,refreshes=0,identity,deny=false
const blobPath=require.resolve('@vercel/blob')
require.cache[blobPath]={exports:{
 async get(path,options){
  reads++
  assert.equal(options.access,'private')
  assert.equal(options.useCache,false)
  return body?{stream:new Response(body).body,blob:{etag:String(etag)}}:null
 },
 async put(path,value,options){
  assert.equal(options.access,'private')
  assert.equal(options.ifMatch,body?String(etag):undefined)
  assert(!value.includes('private-refresh'))
  body=value
  return {etag:String(++etag)}
 },
 async del(path,options){assert.equal(options.ifMatch,String(etag));body=null}
}}
const handler=require('../api/google')
async function request(path,method='POST',cookie='',body={},source=origin,proof='a'.repeat(64)){
 const res={setHeader(k,v){this[k]=v},status(n){this.code=n;return this},json(data){this.data=data},redirect(n,url){this.url=url}}
 await handler({url:'/api/google?'+path,headers:{host:new URL(origin).host,origin:source,cookie,'x-dayframe':'1','x-planner-key':proof},method,body},res)
 return res
}
const scope='https://www.googleapis.com/auth/calendar.events.owned'
global.fetch=async(url,options)=>{
 if(url.endsWith('/token')){
  if(options.body.get('grant_type')==='refresh_token'){
   assert.equal(options.body.get('refresh_token'),refreshes?'private-refresh-2':'private-refresh')
   refreshes++
   if(deny)return Response.json({error:'invalid_grant'},{status:400})
   return Response.json({access_token:'renewed',refresh_token:'private-refresh-2',expires_in:3600})
  }
  return Response.json({access_token:'access',refresh_token:'private-refresh',scope:'openid '+scope,expires_in:3600})
 }
 if(url==='https://openidconnect.googleapis.com/v1/userinfo')return Response.json({sub:identity,email_verified:true})
 if(url.endsWith('/revoke'))return Response.json({})
 assert(url.startsWith('https://www.googleapis.com/calendar/v3/calendars/primary/events?'))
 assert.equal(options.method,'GET')
 assert.equal(options.headers.Authorization,'Bearer renewed')
 events++
 return Response.json({items:[]})
}
async function login(sub){
 identity=sub
 const a=await request('action=connect'),cookie=a['Set-Cookie'].split(';')[0]
 const params=new URL(a.data.url).searchParams
 assert.equal(params.get('scope'),'openid '+scope)
 assert.equal(params.get('access_type'),'offline')
 assert.equal((await request('code=test&state=bad','GET',cookie)).url,'/#calendar-expired')
 return request('code=test&state='+params.get('state')+'&sub='+owner,'GET',cookie)
}
const read=session=>request('action=events','POST',session,{method:'GET',s:'?singleEvents=true'})
;(async()=>{
 Object.assign(process.env,{GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',BLOB_STORE_ID:'mock'})
 delete process.env.GOOGLE_ALLOWED_SUB
 assert.equal((await request('action=connect')).code,503)
 process.env.GOOGLE_ALLOWED_SUB=owner
 assert.equal((await request('action=connect','POST','',{},'https://invalid.example')).code,403)
 for(const sub of [undefined,'000000000000000000002',1,owner+' ']){
  const denied=await login(sub)
  assert.equal(denied.code,403)
  assert(!Array.isArray(denied['Set-Cookie']))
 }
 assert.equal((await read('__Host-dayframe=forged')).code,401)
 assert.equal(reads+events+etag,0)
 console.log('Denied different, missing, malformed and spoofed identities before storage or Calendar')
 const device=(cookie,proof,id='c'.repeat(64))=>request('action=device','POST',cookie,{id},origin,proof)
 assert.equal((await device('')).code,401)
 const success=await login(owner)
 assert.equal(success.url,'/#calendar-connected')
 const session=success['Set-Cookie'][1].split(';')[0]
 assert(!session.includes('private-refresh'))
 assert.equal((await request('action=status','GET',session)).data.connected,true)
 for(const proof of ['', 'b'.repeat(64)]){
  assert.equal((await device(session,proof)).code,401)
  assert.equal((await request('action=status','GET',session,{},origin,proof)).data.connected,false)
  assert.equal((await request('action=events','POST',session,{method:'GET',s:'?singleEvents=true'},origin,proof)).code,401)
 }
 assert.equal(events,0)
 assert.equal((await request('action=logout','POST',session))['Set-Cookie'][0].includes('Max-Age=0'),true)
 identity='other'
 assert.equal((await read(session)).code,401)
 assert.equal(events,0)
 refreshes=0
 identity=owner
 const local=await device(session)
 assert.equal(local.code,200)
 assert.equal(Buffer.from(local.data.key,'base64').length,32)
 assert.equal(local['Cache-Control'],'private, no-store')
 assert.notEqual((await device(session,undefined,'e'.repeat(64))).data.key,local.data.key)
 assert.equal(events,0)
 assert.equal((await read(session)).code,200)
 assert.equal((await read(session)).code,200)
 assert.equal(refreshes,1)
 assert.equal((await request('action=events','POST',session,{method:'DELETE',s:'/item'})).code,400)
 process.env.GOOGLE_ALLOWED_SUB='other'
 assert.equal((await read(session)).code,401)
 process.env.GOOGLE_ALLOWED_SUB=owner
 assert.equal((await request('action=disconnect','POST',session)).data.connected,false)
 assert.equal((await read(session)).code,401)
 refreshes=0
 const next=(await login(owner))['Set-Cookie'][1].split(';')[0]
 assert.equal((await read(session)).code,401)
 assert.equal((await device(session)).code,401)
 assert.equal((await device(next)).data.key,local.data.key)
 const fresh=(await login(owner))['Set-Cookie'][1].split(';')[0]
 refreshes=0
 deny=true
 assert.equal((await device(fresh)).code,401)
 assert.equal(body,null)
 console.log('Owner, expiry, renewal, identity recheck, disconnect and revoked grant checks passed')
})()
