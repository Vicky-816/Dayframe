const blob=require('@vercel/blob')
const crypto=require('node:crypto')
const path='dayframe/google-v2.enc'

function seal(data,key){
 const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv)
 return Buffer.concat([iv,c.update(JSON.stringify(data)),c.final(),c.getAuthTag()]).toString('base64url')
}
function unseal(raw,key){
 try{
  const b=Buffer.from(raw,'base64url'),c=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12),{authTagLength:16})
  c.setAuthTag(b.subarray(-16))
  return JSON.parse(Buffer.concat([c.update(b.subarray(12,-16)),c.final()]))
 }catch{return null}
}

// One encrypted grant for the single owner. Never use a cached copy after disconnect.
function vault(secret,owner){
 const key=purpose=>crypto.hkdfSync('sha256',secret,'dayframe-v2',purpose,32)
 const storageKey=key('grant')
 return {
  encode:(data,purpose)=>seal(data,key(purpose)),
  decode:(raw,purpose)=>unseal(raw,key(purpose)),
  async read(){
   const file=await blob.get(path,{access:'private',useCache:false})
   if(!file)return null
   const data=unseal(await new Response(file.stream).text(),storageKey)
   if(!data?.refresh||!data.generation)throw Error('Invalid grant')
   return {...data,etag:file.blob.etag}
  },
  async write({refresh,access,until,generation},etag){
   const body=seal({sub:owner,refresh,access,until,generation},storageKey)
   return blob.put(path,body,{access:'private',addRandomSuffix:false,
    allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})})
  },
  remove:etag=>blob.del(path,{ifMatch:etag})
 }
}
module.exports=vault
