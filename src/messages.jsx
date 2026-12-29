import {useState,useRef,useEffect} from 'preact/hooks'
import {ArrowLeft,MessageSquarePlus,ShieldCheck,Trash2,Send,UserRoundX,Check,ChevronRight} from 'lucide-preact'
import {useApp,Avatar,Modal,clock} from './shared.jsx'
import {messageText} from './model.js'
import {samplePeople} from './seed.js'

function fictional(){
  return [
    ['rider','晚上好！你问的雨天跑单清单整理好了，记得多带一副干手套。'],
    ['line','咱们的工时表能多加一栏休息时间吗？'],
    ['pilot','返程那一段我现在单独记了，这样好对账。']
  ].map(([peer,text],i)=>({peer,unread:i===0,items:[{text,at:Date.now()-(12+i*33)*60000}]}))
}
export function useInbox(){
  // This list only lives in the mounted page. No persistence, transport or outside contacts.
  const [threads,set]=useState(fictional)
  const unread=threads.filter(t=>t.unread).length
  function change(peer,patch){
    set(old=>{
      const current=old.find(t=>t.peer===peer)||{peer,items:[]}
      const next=patch({...current,unread:false})
      const rest=old.filter(t=>t.peer!==peer)
      return next?[next,...rest]:rest
    })
  }
  return {threads,unread,change,reset:()=>set(fictional())}
}
export function Messages({initialPeer}){
  const {inbox,people}=useApp()
  const [peer,setPeer]=useState(initialPeer||'')
  const [picking,pick]=useState(false)
  const [query,search]=useState('')
  const [text,write]=useState('')
  const [error,fail]=useState('')
  const [deleting,ask]=useState(false)
  const end=useRef()
  const thread=inbox.threads.find(t=>t.peer===peer)
  useEffect(()=>{
    if(peer&&thread?.unread)inbox.change(peer,t=>t)
  },[peer])
  useEffect(()=>end.current?.scrollIntoView({block:'nearest'}),[peer,thread?.items.length])
  function choose(who){
    write('');fail('');ask(false);search('');pick(false);setPeer(who)
  }
  function send(e){
    e.preventDefault()
    if(!peer||thread?.blocked)return
    try{
      const item={text:messageText(text),mine:true,at:Date.now()}
      inbox.change(peer,t=>({...t,items:[...t.items,item]}))
      write('');fail('')
    }catch(err){fail(err.message)}
  }
  const contacts=Object.keys(samplePeople).filter(id=>
    (people[id].name+people[id].role).includes(query.trim())).map(peer=>({peer}))
  return <Modal title="消息" cls="messages">
    <div class="dm-notice"><ShieldCheck size={17}/>离线私信演示 · 仅限虚构工友，不会送达。刷新或锁定后清空本页对话。</div>
    {peer?<section class="chat">
      <div class="chat-head">
        <button class="circle" aria-label="返回消息" onClick={()=>choose('')}><ArrowLeft size={19}/></button>
        <Avatar who={peer} sz={32}/><strong>{people[peer].name}</strong>
        <button class="circle" title={thread?.blocked?'解除屏蔽':'屏蔽'} aria-label={thread?.blocked?'解除屏蔽':'屏蔽'}
          onClick={()=>inbox.change(peer,t=>({...t,blocked:!t.blocked}))}>{thread?.blocked?<Check size={17}/>:<UserRoundX size={18}/>}</button>
        <button class="circle" title="删除对话" aria-label="删除对话" onClick={()=>ask(true)}><Trash2 size={17}/></button>
      </div>
      {deleting&&<div class="chat-head"><strong>删除本页对话？</strong><button onClick={()=>ask(false)}>取消</button>
        <button class="red" onClick={()=>{inbox.change(peer,()=>null);choose('')}}>确认删除</button></div>}
      <div class="letters" role="log" aria-label="私信内容">
        {!thread?.items.length&&<p>写下第一条消息，体验私信对话。</p>}
        {thread?.items.map((m,i)=><div key={i} class={m.mine?'mine':''}>
          <Avatar who={m.mine?'anonymous':peer} sz={32}/>
          <div><p>{m.text}</p><small>{clock(m.at)} · {m.mine?'仅本页':'虚构示例'}</small></div>
        </div>)}
        <div ref={end}/>
      </div>
      {thread?.blocked?<button class="unblock" onClick={()=>inbox.change(peer,t=>({...t,blocked:false}))}>已屏蔽，点击恢复对话</button>:
        <form onSubmit={send} class="chat-form">
          {error&&<div role="alert" class="problem">{error}</div>}
          <textarea aria-label="写私信" rows={2} maxLength={500} class="field" placeholder="仅在本页演示，请勿填写个人信息"
            value={text} onInput={e=>{write(e.currentTarget.value);fail('')}}/>
          <button class="primary" disabled={!text.trim()} aria-label="模拟发送"><Send size={17}/>发送</button>
        </form>}
    </section>:<div class="dm-list">
      <div class="chat-head"><strong>{picking?'选择虚构工友':'私信 · '+inbox.threads.length}</strong>
        <button class="accent" onClick={()=>pick(!picking)}>{picking?<><ArrowLeft size={16}/>返回消息</>:<><MessageSquarePlus size={17}/>新私信</>}</button>
      </div>
      {picking&&<input class="field" aria-label="搜索工友" type="search" value={query} placeholder="搜索虚构昵称或职业" onInput={e=>search(e.currentTarget.value)}/>}
      {(picking?contacts:inbox.threads).map(({peer:id,unread,blocked,items})=><button class="dm-row" onClick={()=>choose(id)}>
        <Avatar who={id}/><div><b>{people[id].name}</b><small>{picking?people[id].role:blocked?'已屏蔽':unread?'有新消息':'内容已隐藏'}</small></div>
        {unread&&<i/>}{items?.length>0&&<small>{clock(items.at(-1).at)}</small>}<ChevronRight size={16}/>
      </button>)}
      {!(picking?contacts:inbox.threads).length&&<p class="muted-text">{picking?'没有找到匹配的工友。':'还没有对话，点击「新私信」开始。'}</p>}
    </div>}
  </Modal>
}
