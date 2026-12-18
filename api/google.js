const crypto=require('node:crypto')
const origin='https://dayframe-eta.vercel.app'
const redirect_uri=origin+'/api/google'
const scope='https://www.googleapis.com/auth/calendar.events.owned'
const session='__Host-dayframe',challenge='__Host-dayframe-state'
const cookie=(key,value,ttl)=>key+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+ttl
const random=()=>crypto.randomBytes(32).toString('base64url')
function seal(data,key){
 const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv)
 return Buffer.concat([iv,c.update(JSON.stringify(data)),c.final(),c.getAuthTag()]).toString('base64url')
}
function unseal(raw,key){
 try{
 const b=Buffer.from(raw,'base64url'),c=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
 c.setAuthTag(b.subarray(-16))
 return JSON.parse(Buffer.concat([c.update(b.subarray(12,-16)),c.final()]))
 }catch{return null}
}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 const {GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret}=process.env
 const configured=Boolean(client_id&&client_secret&&req.headers.host===new URL(origin).host)
 const url=new URL(req.url,origin),q=url.searchParams,action=q.get('action')
 const json=(n,obj)=>res.status(n).json(obj)
 const back=status=>res.redirect(303,'/#calendar-'+status)
 if(!configured)return json(503,{configured:false})
 const key=crypto.createHash('sha256').update('Dayframe-session-v1:'+client_secret).digest()
 const cookies=Object.fromEntries((req.headers.cookie||'').split(/; */).map(v=>v.split('=')))
 const current=unseal(cookies[session],key)
 const setSession=s=>cookie(session,seal(s,key),2592000)
 async function exchange(fields){
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id,client_secret,...fields})})
  return r.json()
 }
 try{
 if(req.method==='GET'){
  if(action==='status')return json(200,{configured:true,connected:!!current?.refresh})
  // One-time owner identification while the client is still in Testing.
  // Only a browser with an existing Calendar session may start this flow.
  if(action==='identify'&&current?.refresh&&!process.env.GOOGLE_ALLOWED_SUB){
   const nonce=random(),verifier=random()
   res.setHeader('Set-Cookie',cookie(challenge,seal({identify:true,nonce,verifier,until:Date.now()+600000},key),600))
   const params=new URLSearchParams({client_id,redirect_uri,scope:'openid email',state:nonce,response_type:'code',prompt:'select_account',code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url')})
   return res.redirect(303,'https://accounts.google.com/o/oauth2/v2/auth?'+params)
  }
  const state=unseal(cookies[challenge],key)
  if(!state?.nonce||state.nonce!==q.get('state')||state.until<Date.now())return back('expired')
  const clear=cookie(challenge,'',0)
  res.setHeader('Set-Cookie',clear)
  if(!q.get('code'))return back('cancelled')
  const data=await exchange({code:q.get('code'),redirect_uri,grant_type:'authorization_code',code_verifier:state.verifier})
  if(state.identify){
   if(!current?.refresh||process.env.GOOGLE_ALLOWED_SUB||!data.access_token)return back('failed')
   const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+data.access_token}})
   const user=await profile.json()
   if(!profile.ok||user.email_verified!==true||!user.sub)return back('failed')
   return json(200,{verifiedEmail:user.email,subject:user.sub})
  }
  if(!data.refresh_token||!data.access_token||!data.scope?.split(' ').includes(scope))return back('failed')
  res.setHeader('Set-Cookie',[clear,setSession({refresh:data.refresh_token,access:data.access_token,until:Date.now()+data.expires_in*1000})])
  return back('connected')
 }
 if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-dayframe']!=='1')return json(403,{error:'Invalid origin'})
 if(action==='connect'){
  const nonce=random(),verifier=random()
  res.setHeader('Set-Cookie',cookie(challenge,seal({nonce,verifier,until:Date.now()+600000},key),600))
  const params=new URLSearchParams({client_id,redirect_uri,scope,state:nonce,response_type:'code',access_type:'offline',prompt:'select_account consent',code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url')})
  return json(200,{url:'https://accounts.google.com/o/oauth2/v2/auth?'+params})
 }
 if(action==='disconnect'){
  res.setHeader('Set-Cookie',[cookie(session,'',0),cookie(challenge,'',0)])
  if(current?.refresh)await fetch('https://oauth2.googleapis.com/revoke',{method:'POST',body:new URLSearchParams({token:current.refresh})})
  return json(200,{connected:false})
 }
 if(!current?.refresh)return json(401,{error:'Reconnect Google Calendar'})
 if(action!=='events')return json(400,{error:'Unknown action'})
 const {s='',method,data,tag}=req.body||{}
 if(!(method==='GET'&&s.startsWith('?')||method==='POST'&&s===''||['PATCH','DELETE'].includes(method)&&/^\/[a-zA-Z0-9_-]+$/.test(s)&&tag))return json(400,{error:'Invalid operation'})
 if(current.until<Date.now()+60000){
  const info=await exchange({grant_type:'refresh_token',refresh_token:current.refresh})
  if(!info.access_token){res.setHeader('Set-Cookie',cookie(session,'',0));return json(401,{error:'Reconnect Google Calendar'})}
  current.access=info.access_token;current.until=Date.now()+info.expires_in*1000
  res.setHeader('Set-Cookie',setSession(current))
 }
 const path='https://www.googleapis.com/calendar/v3/calendars/primary/events'
 let suffix=s
 if(method==='GET'){
  const args=new URLSearchParams(s)
  suffix='?'+new URLSearchParams([...args].filter(([k])=>['singleEvents','timeMin','timeMax','maxResults','pageToken'].includes(k)))
 }
 const payload=data?{summary:data.summary,start:data.start,end:data.end,description:data.description}:undefined
 const response=await fetch(path+suffix,{method,headers:{Authorization:'Bearer '+current.access,'Content-Type':'application/json',...(tag?{'If-Match':tag}:{})},body:method==='POST'||method==='PATCH'?JSON.stringify(payload):undefined})
 if(response.status===204)return res.status(204).end()
 if(!response.ok)return json(response.status,{error:'Calendar request failed'})
 return json(200,await response.json())
 }catch{return json(502,{error:'Google connection unavailable'})}
}
