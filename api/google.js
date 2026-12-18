const crypto=require('node:crypto')
const origin='https://dayframe-eta.vercel.app'
const redirect_uri=origin+'/api/google'
const scope='https://www.googleapis.com/auth/calendar.events.owned'
const session='__Host-dayframe',challenge='__Host-dayframe-state'
const cookie=(key,value,ttl)=>key+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+ttl
const random=()=>crypto.randomBytes(32).toString('base64url')
const vault=require('../vault')
const lifetime=365*86400
async function verifiedOwner(access,owner){
 const response=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{
  headers:{Authorization:'Bearer '+access},redirect:'error'
 })
 if(!response.ok)throw Error('Identity unavailable')
 const {sub}=await response.json()
 return typeof sub==='string'&&sub===owner
}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 const {GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret}=process.env
 const owner=process.env.GOOGLE_ALLOWED_SUB
 const configured=Boolean(owner&&owner.trim()===owner&&process.env.BLOB_STORE_ID&&client_id&&client_secret&&req.headers.host===new URL(origin).host)
 const url=new URL(req.url,origin),q=url.searchParams,action=q.get('action')
 const json=(n,obj)=>res.status(n).json(obj)
 const back=status=>res.redirect(303,'/#calendar-'+status)
 if(!configured)return json(503,{configured:false})
 const store=vault(client_secret,owner)
 const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(v=>v.split('=')))
 const ticket=store.decode(cookies[session],'session')
 const proof=req.headers['x-planner-key']
 const binding=typeof proof==='string'&&/^[0-9a-f]{64}$/.test(proof)?crypto.createHash('sha256').update(proof).digest('hex'):null
 const setSession=(generation,bound=binding)=>cookie(session,store.encode({sub:owner,generation,binding:bound,expires:Date.now()+lifetime*1000},'session'),lifetime)
 async function load(){
  if(!binding||ticket?.binding!==binding||ticket?.sub!==owner||!(ticket.expires>Date.now())||!ticket.generation)return null
  const data=await store.read()
  return data?.sub===owner&&data.generation===ticket.generation?data:null
 }
 const reconnect=()=>{
  res.setHeader('Set-Cookie',cookie(session,'',0))
  return json(401,{error:'Reconnect Google Calendar'})
 }
 async function exchange(fields){
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,...fields})})
  return r.json()
 }
 try{
 if(req.method==='GET'){
  if(action==='status')return json(200,{configured:true,connected:!!(await load())})
  const state=store.decode(cookies[challenge],'challenge')
  if(!state?.binding||!state?.nonce||state.nonce!==q.get('state')||state.until<Date.now())return back('expired')
  const clear=cookie(challenge,'',0)
  res.setHeader('Set-Cookie',clear)
  if(!q.get('code'))return back('cancelled')
  const data=await exchange({code:q.get('code'),redirect_uri,grant_type:'authorization_code',code_verifier:state.verifier})
  if(!data.refresh_token||!data.access_token||!data.scope?.split(' ').includes(scope))return back('failed')
  if(!await verifiedOwner(data.access_token,owner))return json(403,{error:'Account not authorized'})
  const previous=await store.read()
  const generation=previous?.sub===owner?previous.generation:random()
  // Exercise offline access on the first Calendar request, then cache until near expiry.
  await store.write({generation,refresh:data.refresh_token,until:0},previous?.etag)
  res.setHeader('Set-Cookie',[clear,setSession(generation,state.binding)])
  return back('connected')
 }
 if(req.method==='POST'&&action==='feed'){
  if(!/^[0-9a-f]{64}$/.test(req.body?.token||''))return json(401,{error:'Pair again'})
  return await require('../widgets')(action,req.body,store,await store.read(),owner,json)
 }
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-dayframe']!=='1')return json(403,{error:'Invalid origin'})
 if(!binding)return json(401,{error:'Unlock Dayframe first'})
 if(action==='logout'){
  res.setHeader('Set-Cookie',[cookie(session,'',0),cookie(challenge,'',0)])
  return json(200,{connected:false})
 }
 if(action==='connect'){
  const nonce=random(),verifier=random()
  res.setHeader('Set-Cookie',cookie(challenge,store.encode({binding,nonce,verifier,until:Date.now()+600000},'challenge'),600))
  const params=new URLSearchParams({client_id,redirect_uri,scope:'openid '+scope,state:nonce,response_type:'code',access_type:'offline',prompt:'select_account consent',code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url')})
  return json(200,{url:'https://accounts.google.com/o/oauth2/v2/auth?'+params})
 }
 const current=await load()
 if(action==='disconnect'){
  if(current){
   const revoked=await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:current.refresh})})
   if(!revoked.ok&&revoked.status!==400)throw Error('Revocation failed')
   await store.remove(current.etag)
  }
  res.setHeader('Set-Cookie',[cookie(session,'',0),cookie(challenge,'',0)])
  return json(200,{connected:false})
 }
 if(!current)return reconnect()
 if(['pair','unpair','updateWidgets'].includes(action))return await require('../widgets')(action,req.body,store,current,owner,json)
 if(action!=='events'&&action!=='device')return json(400,{error:'Unknown action'})
 const {s='',method,data,tag}=req.body||{}
 if(action==='events'&&!(method==='GET'&&s.startsWith('?')||method==='POST'&&s===''||['PATCH','DELETE'].includes(method)&&/^\/[a-zA-Z0-9_-]+$/.test(s)&&tag))return json(400,{error:'Invalid operation'})
 async function renew(){
  const info=await exchange({grant_type:'refresh_token',refresh_token:current.refresh})
  if(info.error==='invalid_grant'){
   await store.remove(current.etag)
   return false
  }
  if(!info.access_token||!(info.expires_in>0))throw Error('Refresh unavailable')
  if(!await verifiedOwner(info.access_token,owner))return false
  current.access=info.access_token
  current.until=Date.now()+info.expires_in*1000
  if(info.refresh_token)current.refresh=info.refresh_token
  const saved=await store.write(current,current.etag)
  current.etag=saved.etag
  return true
 }
 if(!current.access||current.until<Date.now()+60000){
  if(!await renew())return reconnect()
 }
 res.setHeader('Set-Cookie',setSession(current.generation))
 if(action==='device'){
  // Stable across reauthorization, separate from vault and cookie keys.
  const id=req.body?.id
  if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))return json(400,{error:'Invalid device'})
  const key=crypto.hkdfSync('sha256',client_secret,owner,'dayframe-local-v2:'+id,32)
  return json(200,{key:Buffer.from(key).toString('base64')})
 }
 const path='https://www.googleapis.com/calendar/v3/calendars/primary/events'
 let suffix=s
 if(method==='GET'){
  const args=new URLSearchParams(s)
  suffix='?'+new URLSearchParams([...args].filter(([k])=>['singleEvents','timeMin','timeMax','maxResults','pageToken'].includes(k)))
 }
 const payload=data?{...(method==='POST'&&/^df[0-9a-f]{32}$/.test(data.id)?{id:data.id}:{}),summary:data.summary,start:data.start,end:data.end,description:data.description}:undefined
 const send=()=>fetch(path+suffix,{method,headers:{Authorization:'Bearer '+current.access,'Content-Type':'application/json',...(tag?{'If-Match':tag}:{})},body:method==='POST'||method==='PATCH'?JSON.stringify(payload):undefined})
 let response=await send()
 if(response.status===401){
  if(!await renew())return reconnect()
  response=await send()
 }
 if(response.status===204)return res.status(204).end()
 if(!response.ok)return json(response.status,{error:'Calendar request failed'})
 return json(200,await response.json())
 }catch{return json(502,{error:'Google connection unavailable'})}
}
