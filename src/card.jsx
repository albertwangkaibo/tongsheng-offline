import { Heart, MessageCircle, Bookmark, Share, Ellipsis, Plus, EyeOff, Trash2, Check, Users, SquarePen, Shield, MessagesSquare, ChevronRight } from 'lucide-preact'
import {MotionActions,Proposal} from './assembly.jsx'
import {useApp, Avatar, relative, Menu, MenuOption, EventTime,labels} from './shared.jsx'
import * as m from './model.js'
import rider from './assets/rider.webp'

export const photo=p=>p.id==='p1'?rider:p.image
export function Follow({author}){
  const {state,update}=useApp()
  if(author==='me')return null
  const active=state.following.includes(author)
  return <button class={'follow '+(active?'muted':'')} aria-pressed={active}
    onClick={()=>update(m.toggle(state,'following',author),active?'已取消关注':'已关注')}>
    {active?<Check size={15}/>:<Plus size={16}/>}{active?'已关注':'关注'}
  </button>
}
export function Register({p}){
  const {state,now,update,notify}=useApp()
  const joined=state.joined.includes(p.id)
  const ended=p.start<=now
  function toggle(){
    try{
      update(m.register(state,p,!joined),joined?'已取消报名':'已在本机报名')
    }catch(err){notify(err.message)}
  }
  return <div class="registration">
    <span><Users size={16}/>{p.count+Number(joined)} 人参与{ended&&joined?' · 已结束':''}</span>
    <button class={ended||joined?'secondary':'primary'} disabled={ended&&!joined} onClick={toggle}>{joined?'取消报名':ended?'已结束':'报名参加'}</button>
  </div>
}
export function Byline({p,inDialog=false}){
  const {people,now,open,update,state}=useApp()
  const person=people[p.author]
  const own=p.author==='me'
  return <div class="byline">
    <Avatar who={own?'anonymous':p.author}/>
    <div class="who">
      <div><strong>{person.name}</strong>{(p.role||person.role)&&<span class={'badge tone-'+person.avatar}>{p.role||person.role}</span>}</div>
      <small>{relative(p.at,now)}{p.city&&<><i/>{p.city}</>}<i/>{p.category||labels[p.kind]}</small>
    </div>
    {!inDialog&&<>
      <Follow author={p.author}/>
      <Menu label="更多操作" cls="circle more" trigger={<Ellipsis size={21}/>}>
        {!own&&<MenuOption icon={MessageCircle} onClick={()=>open('messages',{peer:p.author})}>发私信</MenuOption>}
        {(p.kind==='post'||p.kind==='case')&&<MenuOption icon={MessagesSquare} onClick={()=>open('compose',{kind:'motion',topic:p.topic})}>发起相关议题</MenuOption>}
        {own?<MenuOption danger icon={Trash2} onClick={()=>open('delete',{id:p.id})}>删除{labels[p.kind]}</MenuOption>
        :<MenuOption icon={EyeOff} onClick={()=>update(m.toggle(state,'hidden',p.id),'已隐藏，可在隐私与设置中恢复')}>隐藏此{labels[p.kind]}</MenuOption>}
        <MenuOption icon={Shield} onClick={()=>open('rules')}>社区公约</MenuOption>
      </Menu>
    </>}
  </div>
}
export function Story({p,inDialog=false,zoom}){
  const {open,showTag}=useApp()
  const img=photo(p)
  const detail=()=>!inDialog&&open('detail',{id:p.id})
  return <>
    {p.title&&<h3 class="story-title" onClick={detail}>{p.title}</h3>}
    {p.kind==='event'&&<EventTime time={p.start}/>}
    <div class={'story '+(inDialog?'inside':'')} onClick={detail}>
      {p.text}
    </div>
    {!!m.tagsOf(p).length&&<div class="story-tags">{m.tagsOf(p).map(t=><button class="topic-link" onClick={()=>showTag(t)}>#{t}</button>)}</div>}
    {p.kind==='motion'&&<Proposal p={p}/>}
    {img&&<button class={'photo '+(p.id==='p1'?'pano':'')} onClick={zoom||(()=>open('photo',{id:p.id}))} aria-label="查看大图">
      <img src={img} alt={p.id==='p1'?'一位外卖骑手在街头望向落日':'动态配图'}/>
    </button>}
  </>
}
function Actions({p}){
  const {state,update,open,comments}=useApp()
  const like=state.liked.includes(p.id)
  const saved=state.saved.includes(p.id)
  if(p.kind==='motion')return <MotionActions p={p} saved={saved} onSave={()=>update(m.toggle(state,'saved',p.id),saved?'已取消收藏':'已加入我的收藏')}/>
  const n=comments.filter(c=>c.postId===p.id).length
  return <div class="actions">
    <button aria-pressed={like} aria-label={like?'取消点赞':'点赞'} onClick={()=>update(m.toggle(state,'liked',p.id))}><Heart fill={like?'currentColor':'none'}/>{p.likes+Number(like)||'赞'}</button>
    <button aria-label="查看讨论" onClick={()=>open('detail',{id:p.id})}><MessageCircle/>{n||'回复'}</button>
    <button aria-pressed={saved} aria-label={saved?'取消收藏':'收藏'} onClick={()=>update(m.toggle(state,'saved',p.id),saved?'已取消收藏':'已加入我的收藏')}><Bookmark fill={saved?'currentColor':'none'}/>{p.saves+Number(saved)||'收藏'}</button>
    <button aria-label="分享" title="分享" onClick={()=>open('share',{id:p.id})}><Share/></button>
  </div>
}
export function Card({p}){
  const {open,view,state,list}=useApp()
  const record=p.kind==='case'
  const related=(record||p.kind==='post')&&p.topic&&list.find(q=>q.kind==='motion'&&
    (q.topic===p.topic||(q.author!=='me'&&q.related.includes(p.topic))))
  const progress=state.comments.filter(c=>c.postId===p.id&&c.status).at(-1)
  return <article class={'panel post '+p.kind}>
    <Byline p={p}/>
    {record&&<div class="record-line">
      <span class={'status stage-'+m.statuses.indexOf(p.status)}>{p.status}</span>
      {p.author==='me'&&<button class="accent" onClick={()=>open('progress',{id:p.id})}><SquarePen size={15}/>更新进展</button>}
    </div>}
    <Story p={p}/>
    {related&&<button class="related" aria-label="查看相关议题" onClick={()=>open('detail',{id:related.id})}>
      <MessagesSquare size={16}/><span>相关议题</span><b>{related.title}</b><ChevronRight size={15}/>
    </button>}
    {record&&progress&&<div class="progress-note"><b>最新进展</b>{progress.text}</div>}
    {p.kind==='event'&&<Register p={p}/>}
    {view.page==='profile'&&view.tab==='comments'&&state.comments.filter(c=>c.postId===p.id).map(c=>
      <button class="progress-note" onClick={()=>open('detail',{id:p.id})}><b>我的回复</b>{c.text}</button>)}
    <Actions p={p}/>
  </article>
}
