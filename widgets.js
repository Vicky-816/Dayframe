// A single read-only widget feed, separate from the Calendar grant.
const blob=require('@vercel/blob')
const crypto=require('node:crypto')
const path='dayframe/widgets-v1.enc'
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
module.exports=async function widgets(action,body,store,grant,owner,json){
 if(!grant||grant.sub!==owner)return json(401,{error:'Sign in again'})
 const file=await blob.get(path,{access:'private',useCache:false})
 const previous=file&&store.decode(await new Response(file.stream).text(),'widgets')
 if(action==='unpair'){
  if(file)await blob.del(path,{ifMatch:file.blob.etag})
  return json(200,{ok:true})
 }
 const matches=previous?.generation===grant.generation&&previous.owner===owner&&
  typeof body.token==='string'&&previous.digest===hash(body.token)
 if(action==='feed')return matches?json(200,{items:previous.items}):json(401,{error:'Pair again'})
 if(action!=='pair'&&!matches)return json(403,{error:'Pair again'})
 if(!Array.isArray(body.items)||body.items.length>1000)return json(400,{error:'Invalid schedule'})
 const items=[]
 for(const x of body.items){
  if(!Number.isSafeInteger(x.start)||!Number.isSafeInteger(x.end)||x.end<=x.start||typeof x.title!=='string')return json(400,{error:'Invalid session'})
  items.push({start:x.start,end:x.end,title:x.title.slice(0,100),...(Number.isInteger(x.color)&&x.color>=0&&x.color<=16?{color:x.color}:{}),done:!!x.done})
 }
 const token=action==='pair'?crypto.randomBytes(32).toString('hex'):body.token
 const payload=store.encode({generation:grant.generation,owner,digest:hash(token),items},'widgets')
 await blob.put(path,payload,{access:'private',addRandomSuffix:false,allowOverwrite:!!file,...file?{ifMatch:file.blob.etag}:{}})
 return json(200,{token})
}
