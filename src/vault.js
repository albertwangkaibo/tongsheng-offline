import {read,KEY} from './model.js'

// Version 1 uses a non-extractable AES key. Only salt, IV and ciphertext are stored.
const prefix='tongsheng.vault.v1:'
export const isSealed=raw=>typeof raw==='string'&&raw.startsWith(prefix)
const utf8=new TextEncoder()
const random=size=>crypto.getRandomValues(new Uint8Array(size))
function encode(bytes){
  let str=''
  for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(str)
}
const decode=base64=>Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
export function startSession(){
  let raw
  try{raw=window.localStorage.getItem(KEY)}catch{return read()}
  return isSealed(raw)?{locked:true,raw}:read({getItem:()=>raw})
}
export async function createVault(password,salt=random(16)){
  if(!crypto.subtle)throw Error('浏览器不支持本机加密。')
  if(salt.length!==16)throw Error('数据格式不正确。')
  const material=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveKey'])
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},
    material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  return {key,salt}
}
export async function seal({key,salt},state){
  const iv=random(12)
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,utf8.encode(JSON.stringify(state)))
  return prefix+[encode(salt),encode(iv),encode(new Uint8Array(data))].join('.')
}
export async function unlock(raw,password){
  if(!isSealed(raw))throw Error('未找到加密记录。')
  const parts=raw.slice(prefix.length).split('.')
  if(parts.length!==3)throw Error('数据格式不正确。')
  const [salt,iv,data]=parts.map(decode)
  if(iv.length!==12)throw Error('数据格式不正确。')
  const vault=await createVault(password,salt)
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},vault.key,data)
  const result=read({getItem:()=>new TextDecoder().decode(plain)})
  if(result.warning)throw Error('数据格式不正确。')
  return {state:result.state,vault,raw,warning:''}
}
