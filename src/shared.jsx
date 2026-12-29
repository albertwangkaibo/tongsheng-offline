import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { createContext } from 'preact'
import portraits from './assets/portraits.webp'
import { X, Check, CalendarDays, Clock3 } from 'lucide-preact'
export const AppContext=createContext()
export const useApp=()=>useContext(AppContext)
export const pad=n=>String(n).padStart(2,'0')
export const clock=time=>{const d=new Date(time);return pad(d.getHours())+':'+pad(d.getMinutes())}
export const monthDay=time=>{const d=new Date(time);return d.getMonth()+1+'月'+d.getDate()+'日'}
export function relative(time,now){
  const min=Math.floor((now-time)/60000)
  if(min<1)return '刚刚'
  if(min<60)return min+' 分钟前'
  if(min<1440)return Math.floor(min/60)+' 小时前'
  if(min<10080)return Math.floor(min/1440)+' 天前'
  return monthDay(time)
}
export const labels={post:'动态',motion:'议题',event:'活动',case:'事件'}
export function TimeBlock({time}){
  const d=new Date(time)
  return <time class="date-block" dateTime={d.toISOString()}><span>{d.getMonth()+1}月</span><b>{pad(d.getDate())}</b></time>
}
export function EventTime({time}){
  return <span class="event-date"><CalendarDays size={16}/>{new Date(time).getFullYear()}年{monthDay(time)} <Clock3 size={15}/>{clock(time)}</span>
}

const portraitIndex={rider:0,car:1,line:2,farm:3,cafe:4,intern:5,pilot:6,ai:7,site:8,
  gig:8,job:7,cook:6,mail:0,taxi:1,truck:6,store:2,repair:6,decor:8,shop:4,stock:2,street:3,
  clean:4,guard:6,home:7,care:4,nanny:7,review:5,support:2,writer:5,harvest:3}
export function Avatar({who,sz=44}){
  if(who==='anonymous')return <svg class="avatar" width={sz} height={sz} viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="24" fill="#386763"/><path fill="#fff0cd" d="M24 8a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9 38c0-15 30-15 30 0Z"/>
  </svg>
  if(who==='me')return <svg width={sz} height={sz} viewBox="0 0 64 64" class="avatar" aria-hidden="true">
    <circle cx="32" cy="32" r="32" fill="#acd0cf"/>
    <path d="M30 36Q33 48 29 64h6l-2-28M31 61Q9 60 7 45q17-2 24 16M33 57q8-19 24-14-3 12-24 14" fill="#2d6b52"/>
    {Array.from({length:15},(_,i)=><path d="M32 29Q21 14 32 4Q43 14 32 29" fill={i%2?'#f3a51d':'#ffcd46'} stroke="#d77d21" stroke-width=".7" transform={'rotate('+24*i+' 32 27)'}/>)}
    <circle cx="32" cy="27" r="12" fill="#813317" stroke="#c35310" stroke-width="3"/>
    {Array.from({length:7},(_,i)=><circle cx="32" cy="20" r="1.45" fill="#f2a231" transform={'rotate('+360/7*i+' 32 27)'}/>)}
  </svg>
  const idx=portraitIndex[who]??1
  return <span aria-hidden="true" class="avatar painted" style={{width:sz,height:sz,backgroundImage:'url('+portraits+')',
    backgroundPosition:(idx%3)*50+'% '+Math.floor(idx/3)*50+'%'}}/>
}
export function Menu({label,trigger,children,cls='',align='right'}){
  const [open,setOpen]=useState(false)
  const ref=useRef()
  useEffect(()=>{
    if (!open)return
    const away=e=>{if(!ref.current?.contains(e.target))setOpen(false)}
    const key=e=>{if(e.key==='Escape'){setOpen(false);ref.current?.querySelector('button').focus()}}
    document.addEventListener('pointerdown',away)
    document.addEventListener('focusin',away)
    document.addEventListener('keydown',key)
    return ()=>{
      document.removeEventListener('pointerdown',away)
      document.removeEventListener('focusin',away)
      document.removeEventListener('keydown',key)
    }
  },[open])
  return <div ref={ref} class="menu"><button class={cls} aria-label={label} aria-expanded={open} onClick={()=>setOpen(!open)}>{trigger}</button>
    {open&&<div class={'dropdown '+align} onClick={()=>setOpen(false)}>{children}</div>}
  </div>
}
export function MenuOption({icon:Icon,active,children,onClick,danger}){
  return <button class={danger?'red':active?'chosen':''} onClick={onClick}>{Icon&&<Icon size={17}/>}{children}{active&&<Check size={16}/>}</button>
}
export function Tabs({options,value,change,cls=''}){
  return <div class={'tabs '+cls}>{options.map(([id,label])=><button type="button" class={value===id?'selected':''} aria-pressed={value===id} onClick={()=>change(id)}>{label}</button>)}</div>
}
export function NoItems({icon:Icon,headline,detail,action,button}){
  return <section class="empty panel"><Icon size={36}/><h3>{headline}</h3><p>{detail}</p>{action&&<button class="secondary" onClick={action}>{button}</button>}</section>
}
export function Modal({title,children,cls='',onClose}){
  const {close}=useApp()
  const ref=useRef()
  useLayoutEffect(()=>{
    const node=ref.current
    node.showModal()
    return ()=>node.close()
  },[])
  const leave=onClose||close
  return <dialog ref={ref} class={cls} aria-label={title} onCancel={e=>{e.preventDefault();leave()}}
    onClick={e=>{if(e.target===ref.current&&e.target.matches('dialog'))leave()}}>
    <div class="modal-interior">
      <div class="modal-heading"><h2>{title}</h2><button type="button" class="circle" aria-label="关闭" onClick={leave}><X size={21}/></button></div>
      {children}
    </div>
  </dialog>
}
