'use strict'
const Locker=(()=>{
 const storageKey='dayframe.owner.v2',oldKey='dayframe.lock.v1',device='dayframe.device.v2'
 const bytes=n=>crypto.getRandomValues(new Uint8Array(n))
 function pack(arr){
  let raw=''
  for(let i=0;i<arr.length;i+=16384)raw+=String.fromCharCode(...arr.subarray(i,i+16384))
  return btoa(raw)
 }
 const unpack=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0))
 const encoder=new TextEncoder()
 async function derive(phrase,salt){
  const base=await crypto.subtle.importKey('raw',encoder.encode(phrase),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }

 const random=()=>Array.from(bytes(32),b=>b.toString(16).padStart(2,'0')).join('')
 let key,proof,initial,last,id,ready=false,locked=false,pending=Promise.resolve(),unsaved=false,version=0
 const gate=document.getElementById('gate'),form=gate.querySelector('form'),msg=gate.querySelector('[role=alert]')
 const [button,skip]=form.querySelectorAll('button'),phrase=form.elements.phrase
 async function decrypt(record,k){
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(record.iv)},k,unpack(record.cipher))
  return JSON.parse(new TextDecoder().decode(plain))
 }
 async function legacy(password){
  const record=JSON.parse(localStorage.getItem(oldKey))
  return decrypt(record,await derive(password,unpack(record.salt)))
 }
 async function exportOld(){
  const password=prompt('Enter your previous passphrase to download the old unencrypted backup.')
  if(!password)return
  try{download(JSON.stringify((await legacy(password)).plan),'dayframe-old.json')}
  catch{toast('Could not unlock old drafts. Check your passphrase.')}
 }
 async function write(json){
  const iv=bytes(12),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(json)))
  const record=JSON.stringify({id,iv:pack(iv),cipher:pack(cipher)})
  const commit=()=>{
   if(localStorage.getItem(storageKey)!==last)throw Error('This plan changed in another tab. Download a backup before reloading.')
   localStorage.setItem(storageKey,record)
   last=record
  }
  if(navigator.locks)await navigator.locks.request(storageKey,commit)
  else commit()
 }
 function stale(){
  const warning=document.getElementById('saveWarning')
  warning.textContent=unsaved?'Another tab saved changes. Back up your edits before reloading.':'Plan updated in another tab. Reload before editing.'
  const reload=document.createElement('button')
  reload.textContent='Reload'
  reload.onclick=()=>location.reload()
  const backup=document.createElement('button')
  backup.textContent='Download backup'
  backup.onclick=()=>download(JSON.stringify({...db,widgetToken:undefined}),'dayframe.json')
  warning.append(backup,reload)
 }
 function savePlan(plan){
  if(!ready||locked)return pending
  const json=JSON.stringify({plan}),seq=++version
  unsaved=true
  pending=pending.then(()=>write(json)).then(()=>{if(seq===version){unsaved=false;document.getElementById('saveWarning').replaceChildren()}}).catch(err=>{
   if(err.message.includes('another tab'))return stale()
   document.getElementById('saveWarning').textContent='Save failed. Back up your plan before closing.'
  })
  return pending
 }
 async function lock(){
  if(locked)return
  locked=true
  document.documentElement.classList.remove('openPlan')
  document.querySelector('dialog')?.close()
  form.hidden=true
  await pending
  key=proof=initial=null
  location.replace(location.pathname)
 }
 function signOut(){
  localStorage.removeItem(device)
  localStorage.setItem('dayframe.lockNow',String(Date.now()))
  return lock()
 }
 const request=action=>fetch('/api/google?action='+action,{
  method:'POST',cache:'no-store',
  headers:{'Content-Type':'application/json','X-Dayframe':'1','X-Planner-Key':proof},
  body:JSON.stringify({id})
 })
 function show(text,label,action,migrate=false){
  gate.querySelector('p').textContent=text
  phrase.parentElement.hidden=skip.hidden=!migrate
  phrase.required=migrate
  button.textContent=label
  button.hidden=button.disabled=skip.disabled=false
  form.onsubmit=async ev=>{
   ev.preventDefault()
   button.disabled=skip.disabled=true
   msg.textContent=''
   try{await action()}catch(e){failure(e)}
  }
 }
 function failure(e){
  if(ready){
   show('Could not finish loading Dayframe.','Reload',()=>location.reload())
  }else if(e.name==='OperationError'&&!last&&localStorage.getItem(oldKey)){
   msg.textContent='Could not unlock old drafts. Check your previous passphrase.'
   button.disabled=skip.disabled=false
  }else{
   show('Could not open your plan. Check your connection and try again. Saved data was kept.','Retry',()=>location.reload())
  }
 }
 function login(){
  show('Sign in with your Google account on this personal device. Dayframe will stay signed in until you sign out or your session expires.','Continue with Google',async()=>{
   proof=localStorage.getItem(device)||random()
   localStorage.setItem(device,proof)
   const r=await request('connect')
   if(!r.ok)throw Error()
   const {url}=await r.json()
   if(new URL(url).origin!=='https://accounts.google.com')throw Error()
   location.assign(url)
  })
  if(location.hash.startsWith('#calendar-'))msg.textContent='Sign-in incomplete. Please try again.'
 }
 async function openPlan(old){
  const r=await request('device')
  if(r.status===401)return login()
  if(!r.ok)throw Error()
  const data=await r.json()
  key=await crypto.subtle.importKey('raw',unpack(data.key),'AES-GCM',false,['encrypt','decrypt'])
  if(last){
   initial=(await decrypt(JSON.parse(last),key)).plan
  }else{
   initial=old?old.plan:JSON.parse(localStorage.getItem('dayframe')||'null')
   await write(JSON.stringify({plan:initial}))
   if(old)localStorage.removeItem(oldKey)
   else localStorage.removeItem('dayframe')
  }
  if(localStorage.getItem(device)!==proof)return lock()
  window.addEventListener('storage',e=>{
   if(e.key===storageKey&&localStorage.getItem(storageKey)!==last)stale()
   if(e.key==='dayframe.lockNow'||!e.key||e.key===device&&e.newValue!==proof)lock()
  })
  ready=true
  for(const name of ['seed','app','planner','daily','progress','sync']){
   await new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=name+'.js'
    script.onload=resolve;script.onerror=reject;document.body.append(script)
   })
  }
  if(locked)return
  initial=null
  document.documentElement.classList.add('openPlan')
  jumpNow();initDaily()
  window.addEventListener('beforeunload',ev=>{if(unsaved){ev.preventDefault();ev.returnValue=''}})
  window.addEventListener('pagehide',()=>document.documentElement.classList.remove('openPlan'))
  window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload()})
 }
 async function start(){
  last=localStorage.getItem(storageKey)
  id=last?JSON.parse(last).id:random()
  proof=localStorage.getItem(device)
  if(!last&&localStorage.getItem(oldKey)&&!sessionStorage.getItem('dayframe.skip')){
   show('Enter your old passphrase once to keep your saved plan on this device. Future visits will use your Google session.','Unlock and remember',async()=>{
    const old=await legacy(phrase.value)
    phrase.value=''
    proof=proof||old.proof
    localStorage.setItem(device,proof)
    await openPlan(old)
   },true)
   skip.onclick=()=>{
    sessionStorage.setItem('dayframe.skip','1')
    phrase.value=''
    if(proof)openPlan().catch(failure)
    else login()
   }
   return
  }
  if(!proof)return login()
  await openPlan()
 }
 start().catch(failure)
 return {take:()=>initial,save:savePlan,proof:()=>locked?'':proof,flush:async(allowStale=false)=>{await pending;if(!allowStale&&localStorage.getItem(storageKey)!==last)throw Error('Updated in another tab. Reload before publishing.');if(unsaved)throw Error('Save failed')},lock:signOut,exportOld}
})()
