const assert=require('node:assert/strict'),handler=require('../api/google')
const origin='https://dayframe-eta.vercel.app'
const request=async(path,method='POST',cookie='',body={},source=origin)=>{
 let res={setHeader(k,v){this[k]=v},status(n){this.code=n;return this},json(data){this.data=data},redirect(n,url){this.url=url}}
 await handler({url:'/api/google?'+path,headers:{host:new URL(origin).host,origin:source,cookie,'x-dayframe':'1'},method,body},res)
 return res
}
;(async()=>{
 delete process.env.GOOGLE_CLIENT_SECRET
 assert.equal((await request('action=connect')).code,503)
 process.env.GOOGLE_CLIENT_SECRET='test';process.env.GOOGLE_CLIENT_ID='test'
 assert.equal((await request('action=connect','POST','',{},'https://invalid.example')).code,403)
 let a=await request('action=connect'),cookie=a['Set-Cookie'].split(';')[0],state=new URL(a.data.url).searchParams.get('state')
 assert.equal((await request('code=test&state=bad','GET',cookie)).url,'/#calendar-expired')
 let refreshed=false
 global.fetch=async(url,options)=>{
 if(url.endsWith('/token')){
 refreshed=options.body.get('grant_type')==='refresh_token'
 return Response.json({access_token:'access',refresh_token:'private-refresh',scope:'https://www.googleapis.com/auth/calendar.events.owned',expires_in:1})}
 if(url.endsWith('/revoke'))return Response.json({})
 assert.equal(options.headers.Authorization,'Bearer access')
 return Response.json({items:[]})
 }
 let b=await request('code=test&state='+state,'GET',cookie)
 assert.equal(b.url,'/#calendar-connected')
 let session=b['Set-Cookie'][1].split(';')[0]
 assert(!session.includes('private-refresh'))
 assert.equal((await request('action=status','GET',session)).data.connected,true)
 assert.equal((await request('action=events','POST',session,{method:'GET',s:'?singleEvents=true'})).code,200)
 assert(refreshed)
 assert.equal((await request('action=events','POST',session,{method:'DELETE',s:'/item'})).code,400)
 assert.equal((await request('action=disconnect','POST',session)).data.connected,false)
 console.log('OAuth checks passed')
})()
