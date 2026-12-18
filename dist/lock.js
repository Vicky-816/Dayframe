'use strict'
const Locker=(()=>{
 const storageKey='dayframe.lock.v1'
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
 let key,salt,proof,initial,last,ready=false,locked=false,pending=Promise.resolve(),unsaved=false,version=0
 const gate=document.getElementById('gate'),form=gate.querySelector('form'),msg=gate.querySelector('[role=alert]')
 const exists=!!localStorage.getItem(storageKey)
 const legacy=localStorage.getItem('dayframe')!==null
 form.elements.repeat.required=!exists
 form.elements.repeat.parentElement.hidden=exists
 form.elements.phrase.autocomplete=exists?'current-password':'new-password'
 gate.querySelector('h1').textContent=exists?'Unlock Dayframe':'Protect this browser'
 gate.querySelector('p').textContent=exists?'Enter your planner passphrase to open your saved sessions.':(legacy?'Your existing plan will be encrypted when you continue. ':'')+'Choose a unique passphrase of at least 12 characters. Keep it safe. Forgotten passphrases cannot recover local drafts.'
 form.querySelector('button').textContent=exists?'Unlock':'Create passphrase'
 async function write(json){
  const iv=bytes(12),cipher=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(json)))
  const record=JSON.stringify({salt:pack(salt),iv:pack(iv),cipher:pack(cipher)})
  if(localStorage.getItem(storageKey)!==last)throw Error('This plan changed in another tab. Download a backup before reloading.')
  localStorage.setItem(storageKey,record)
  last=record
 }
 function savePlan(plan){
  if(!ready||locked)return pending
  const json=JSON.stringify({plan,proof}),seq=++version
  unsaved=true
  pending=pending.then(()=>write(json)).then(()=>{if(seq===version)unsaved=false}).catch(err=>{
   document.getElementById('saveWarning').textContent=err.message.includes('another tab')?err.message:'Save failed. Back up your plan before closing.'
  })
  return pending
 }
 let deadline
 const reset=()=>{deadline=Date.now()+5*60000}
 async function lock(){
  if(!ready||locked)return
  locked=true
  document.documentElement.classList.remove('openPlan')
  document.querySelector('dialog')?.close()
  form.hidden=true
  await pending
  if(unsaved){
   // Keep unsaved edits in memory, behind the same passphrase, until backed up.
   form.hidden=false
   form.elements.repeat.required=false
   form.elements.repeat.parentElement.hidden=true
   gate.querySelector('h1').textContent='Unlock unsaved work'
   gate.querySelector('p').textContent='Saving failed. Unlock and download a backup before closing this tab.'
   const button=form.querySelector('button')
   button.textContent='Unlock';button.disabled=false
   form.onsubmit=async ev=>{
    ev.preventDefault();button.disabled=true
    try{
     const candidate=await derive(form.elements.phrase.value,salt)
     const record=JSON.parse(last)
     await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(record.iv)},candidate,unpack(record.cipher))
     locked=false;form.reset();reset();document.documentElement.classList.add('openPlan')
    }catch{msg.textContent='Incorrect passphrase.'}
    button.disabled=false
   }
   return
  }
  key=proof=initial=null
  location.replace(location.pathname)
 }
 async function load(name){
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src=name+'.js'
   script.onload=resolve;script.onerror=reject;document.body.append(script)
  })
 }
 form.onsubmit=async ev=>{
  ev.preventDefault()
  const phrase=form.elements.phrase.value
  if(!exists&&phrase!==form.elements.repeat.value){msg.textContent='Passphrases do not match.';return}
  const button=form.querySelector('button');button.disabled=true;msg.textContent=''
  try{
   last=localStorage.getItem(storageKey)
   if(exists!==!!last){location.reload();return}
   const record=last?JSON.parse(last):null
   salt=record?unpack(record.salt):bytes(16)
   key=await derive(phrase,salt)
   if(record){
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(record.iv)},key,unpack(record.cipher))
    const decoded=JSON.parse(new TextDecoder().decode(plain))
    initial=decoded.plan;proof=decoded.proof
   }else{
    initial=JSON.parse(localStorage.getItem('dayframe')||'null')
    proof=Array.from(bytes(32),b=>b.toString(16).padStart(2,'0')).join('')
    await write(JSON.stringify({plan:initial,proof}))
    localStorage.removeItem('dayframe')
   }
   form.reset()
  }catch(e){
   msg.textContent=e.name==='OperationError'?'Incorrect passphrase or damaged data.':'Unable to open secure storage. Your previous data was kept.'
   button.disabled=false;return
  }
  try{
   ready=true;reset()
   for(const name of ['seed','app','progress','sync'])await load(name)
   initial=null
   document.documentElement.classList.add('openPlan')
   sc.scrollTop=db.h*6-5
   for(const event of ['pointerdown','pointermove','keydown','scroll','touchstart'])window.addEventListener(event,()=>{if(Date.now()>=deadline)lock();else reset()},{capture:true,passive:true})
   setInterval(()=>{if(Date.now()>=deadline)lock()},5000)
   window.addEventListener('beforeunload',ev=>{if(unsaved){ev.preventDefault();ev.returnValue=''}})
   window.addEventListener('pagehide',()=>document.documentElement.classList.remove('openPlan'))
   window.addEventListener('pageshow',ev=>{if(ev.persisted)location.reload()})
   document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()>=deadline)lock()})
   window.addEventListener('storage',e=>{if(e.key==='dayframe.lockNow')lock()})
  }catch{msg.textContent='Could not load Dayframe. Refresh to retry.'}
 }
 return {take:()=>initial,save:savePlan,proof:()=>locked?'':proof,flush:async()=>{await pending;if(unsaved)throw Error('Save failed')},lock:()=>{localStorage.setItem('dayframe.lockNow',String(Date.now()));return lock()}}
})()
