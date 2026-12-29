import {render} from 'preact'
import {useEffect,useRef,useMemo,useState} from 'preact/hooks'
import {Search, ListFilter, Home, CalendarDays, Megaphone, Bookmark, UserRound, PenLine, WifiOff, ChevronDown, ChevronRight, MessagesSquare,
  Settings2, ShieldCheck, BookOpen, X, Flame, RefreshCw, Clock3, UsersRound, Plus, ArrowLeft, CircleAlert, Compass, SquarePen, Settings} from 'lucide-preact'
import {Mail,MessageSquareText,ClipboardList,LockKeyhole} from 'lucide-preact'
import {createVault,seal,unlock,startSession,isSealed} from './vault.js'
import {LockScreen} from './lock.jsx'
import {Discover,TagTitle} from './discover.jsx'
import {Jobs} from './jobs.jsx'
import {useInbox} from './messages.jsx'
import logo from './assets/logo.svg'
import cover from './assets/cover.webp'
import {KEY, categories, read, write, clear, select, initial, statuses} from './model.js'
import {samplePeople,topics,examples} from './seed.js'
import {useApp,AppContext,Avatar,Menu,MenuOption,Tabs,NoItems,TimeBlock,clock} from './shared.jsx'
import {Card} from './card.jsx'
import {Dialogs} from './dialogs.jsx'
import {AssemblyHeader,AssemblyGuide,Spotlight} from './assembly.jsx'
import {RolePicker,ActiveRole} from './roles.jsx'

const navigation=[
  ['home','社区广场',Home,'广场'],['motion','工友议事',MessagesSquare,'议事'],['event','互助活动',CalendarDays,'活动'],
  ['case','事件公示',Megaphone,'公示'],['jobs','互助任务',ClipboardList,'任务'],['saved','我的收藏',Bookmark],['profile','我的主页',UserRound,'我的']
]
const emptyView={page:'home',query:'',tab:'',filter:'',role:'',city:'',tag:''}

function Header(){
  const {state,view,go,open,notify,inbox,lock,encrypted,showTag,list}=useApp()
  const [query,setQuery]=useState(view.query)
  const [searching,setSearching]=useState(false)
  const input=useRef()
  useEffect(()=>{setQuery(view.query)},[view])
  function focus(){
    setSearching(true)
    requestAnimationFrame(()=>input.current?.focus())
  }
  useEffect(()=>{
    function key(e){
      if(document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return
      if(e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')){
        e.preventDefault();focus()
      }
    }
    document.addEventListener('keydown',key)
    return ()=>document.removeEventListener('keydown',key)
  },[])
  function submit(e){
    e.preventDefault()
    if(!query.trim()||query.trim()==='#'){notify('输入关键词即可搜索');return}
    const tag=query.trim().replace(/^[#＃]|[#＃]$/g,'')
    if(/^[#＃]/.test(query.trim())&&list.some(p=>p.topic===tag||p.tags?.includes(tag)))showTag(tag)
    else go('search',query.trim())
    input.current.blur()
    setSearching(false)
  }
  function reset(){
    setQuery('')
    if(view.page==='search')go('home')
    setSearching(false)
    input.current.blur()
  }
  return <header class={'top '+(searching?'searching':'')}>
    <div class="wrap top-inner">
      <button class="brand" onClick={()=>go('home')} aria-label="同声首页"><img src={logo} alt=""/>同声</button>
      <form class="search" role="search" onSubmit={submit}>
        <button aria-label="提交搜索" type="submit"><Search size={19}/></button>
        <input ref={input} type="search" value={query} maxLength={60} placeholder="搜索职业、话题、议题或活动" aria-label="搜索社区"
          onInput={e=>setQuery(e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();reset()}}}/>
        {query?<button class="small-clear" type="button" aria-label="清空搜索" onClick={reset}><X size={17}/></button>:<kbd>/</kbd>}
      </form>
      <div class="top-actions">
        <button class="mobile-search circle" aria-label="搜索" onClick={focus}><Search size={21}/></button>
        <button class="inbox-btn" aria-label="消息" title="消息" onClick={()=>open('messages')}><MessageSquareText size={21}/><span>消息</span>{inbox.unread>0&&<i>{inbox.unread}</i>}</button>
        <button class="mobile-feedback circle" aria-label="用户反馈" title="用户反馈" onClick={()=>open('feedback')}><Mail size={21}/></button>
        <button class="offline" onClick={()=>open('privacy')} aria-label="离线演示" title="离线演示与隐私设置"><WifiOff size={16}/><span>离线演示</span></button>
        {encrypted&&<button class="quick-lock" title="立即锁定" aria-label="立即锁定" onClick={()=>lock()}><LockKeyhole size={18}/></button>}
        <i class="split"/>
        <Menu label="个人菜单" cls="user-menu" trigger={<><Avatar who="me" sz={36}/><ChevronDown size={16}/></>}>
          <div class="menu-name">{state.alias} · 本机化名</div>
          <MenuOption icon={UserRound} onClick={()=>go('profile')}>我的主页</MenuOption>
          <MenuOption icon={Bookmark} onClick={()=>go('saved')}>我的收藏</MenuOption>
          <MenuOption icon={Flame} onClick={()=>open('topics')}>热门话题</MenuOption>
          <MenuOption icon={Mail} onClick={()=>open('feedback')}>用户反馈</MenuOption>
          <MenuOption icon={LockKeyhole} onClick={()=>open('vault')}>本机加密</MenuOption>
          <MenuOption icon={Settings} onClick={()=>open('privacy')}>隐私与设置</MenuOption>
          <MenuOption icon={BookOpen} onClick={()=>open('rules')}>社区公约</MenuOption>
        </Menu>
      </div>
      {searching&&<button class="cancel-search" onClick={reset}>取消</button>}
    </div>
  </header>
}
function Navigation(){
  const {view,go,open}=useApp()
  const links=mobile=>navigation.map(([id,label,Icon,short])=>mobile&&!short?null:<button key={id} aria-current={view.page===id?'page':undefined} aria-label={label} title={label} onClick={()=>go(id)}>
      <Icon size={22} fill={view.page===id&&id!=='motion'?'currentColor':'none'} class={'nav-'+id}/><span>{mobile?short:label}</span></button>)
  const publish=<button class="primary compose-btn" aria-label="发布动态" onClick={()=>open('compose',{kind:'post'})}><PenLine size={21}/><span>发布动态</span></button>
  return <>
    <aside class="left">
      <nav aria-label="主要栏目">{links(false)}</nav>
      {publish}
      <button class="postbox" aria-label="用户反馈" title="用户反馈" onClick={()=>open('feedback')}>
        <strong>用户反馈</strong>
        <span><Mail size={15}/>写下建议</span>
      </button>
      <section class="utilities">
        <button onClick={()=>open('rules')} title="社区公约"><BookOpen size={19}/><span>社区公约</span></button>
        <button onClick={()=>open('privacy')} title="隐私与设置"><Settings size={19}/><span>隐私与设置</span></button>
      </section>
    </aside>
    <nav class="bottom" aria-label="手机导航">{links(true)}{publish}</nav>
  </>
}
function HotTopics({onChoose}){
  const {showTag}=useApp()
  const [offset,setOffset]=useState(0)
  return <section class="panel side-card hot-topics">
    <div class="side-head"><h2><Flame size={20} fill="currentColor"/>热门话题</h2>
      <button class="sub" onClick={()=>setOffset(offset?0:5)}><RefreshCw size={14}/>换一换</button>
    </div>
    {topics.slice(offset,offset+5).map(([topic,n],i)=><button class="topic-row" onClick={()=>{showTag(topic);onChoose?.()}}>
      <em>{i+1}</em><b><span>#</span>{topic}</b><small>{n}</small>
    </button>)}
  </section>
}
function RightColumn(){
  const {list,go,open,now,view,state}=useApp()
  const active=list.find(p=>p.kind==='motion')
  const next=list.filter(p=>p.kind==='event'&&p.start>now).sort((a,b)=>a.start-b.start).slice(0,view.page==='home'?2:3)
  return <aside class="right">
    {view.page==='home'&&active&&<Spotlight motion={active}/>}
    {view.page==='motion'&&<AssemblyGuide/>}
    <HotTopics/>
    {view.page!=='event'&&view.page!=='motion'&&next.length>0&&<section class="panel side-card event-list">
      <div class="side-head"><h2><CalendarDays size={19}/>近期活动</h2><button class="sub" onClick={()=>go('event')}>全部<ChevronRight size={15}/></button></div>
      {next.map(p=><button class="event-row" onClick={()=>open('detail',{id:p.id})}>
        <TimeBlock time={p.start}/><div><b>{p.title}</b><small><Clock3 size={13}/>{clock(p.start)}<i/> {p.count+Number(state.joined.includes(p.id))} 人参与</small></div>
      </button>)}
    </section>}
    <button class="privacy-note" onClick={()=>open('privacy')}><ShieldCheck size={18}/><span>离线演示 · 示例内容均为虚构<br/>你的数据仅保存在当前浏览器</span></button>
  </aside>
}
function PageHead(){
  const {view:{page,query,tag},state,open,go,back}=useApp()
  if(tag)return <TagTitle/>
  if(page==='motion')return <AssemblyHeader/>
  if(page==='home')return <section class="cover">
    <img src={cover} alt="迎着朝阳的农民、工人和手持图纸的建设者"/>
    <div><span class="mast-star" aria-hidden="true">★</span><h1>劳动者广场</h1>
      <p>分享经历　互相帮助</p>
    </div>
  </section>
  if(page==='search')return <div class="page-head result-head"><button class="circle" aria-label="返回" onClick={back}><ArrowLeft/></button><h1>搜索 “{query}”</h1></div>
  if(page==='profile')return <section class="panel profile-top">
    <Avatar who="me" sz={66}/><div><h1>{state.alias}</h1><p>本机化名 · {state.posts.length} 条发布 · {state.following.length} 人已关注</p></div>
    <button class="circle" onClick={()=>open('privacy')} aria-label="设置"><Settings2 size={21}/></button>
    <button class="profile-saves" onClick={()=>go('saved')} aria-label="我的收藏"><Bookmark size={18}/>我的收藏 <span>{state.saved.length}</span><ChevronRight size={16}/></button>
  </section>
  const [,label,Icon]=navigation.find(v=>v[0]===page)
  if(page==='saved')return <div class="page-head"><h1><Icon/>{label}</h1></div>
  const event=page==='event'
  return <section class="panel section-head">
    <div class="page-head"><h1><Icon/>{label}</h1>
      <button class="primary" onClick={()=>open('compose',{kind:page})}><Plus size={18}/>{event?'发起活动':'记录事件'}</button>
    </div>
    <p>{event?'发起线上经验交流，或在活动下留言。报名仅在本机模拟。':'记录劳动问题和后续进展。请隐去个人信息，内容未经独立核实。'}</p>
  </section>
}
const generic=[['','全部'],['post','动态'],['motion','议题'],['event','活动'],['case','事件']]
const tabs={
  home:[['','最新动态'],['hot','热门'],['following','已关注']],
  motion:[['','全部议题'],['participated','我参与的'],['own','我发起的']],
  event:[['','近期活动'],['joined','已报名'],['own','我发起的'],['ended','已结束']],
  case:[['','全部事件'],...statuses.map(s=>[s,s])],
  saved:generic,search:generic,
  profile:[['','我的发布'],['comments','我的回复'],['joined','已报名'],['liked','点赞']]
}
function Feed(){
  const {view:{page,query,tab,filter,role,city,tag},state,list,go,change,open,now,people}=useApp()
  if(page==='jobs')return <Jobs/>
  const home=page==='home'
  const results=select(state,list,{query,category:filter,role,city,tag,sort:page==='event'?'event':home?tab:'',people}).filter(p=>{
    if(home)return p.kind==='post'
    if(page==='motion'){
      if(p.kind!=='motion')return false
      if(tab==='own')return p.author==='me'
      if(tab==='participated')return state.ballots.some(b=>b.postId===p.id)||state.comments.some(c=>c.postId===p.id)
      return true
    }
    if(page==='saved'||page==='search')return (!tab||p.kind===tab)&&(page==='search'||state.saved.includes(p.id))
    if(page==='profile'){
      if(tab==='comments')return state.comments.some(c=>c.postId===p.id)
      if(tab==='liked'||tab==='joined')return state[tab].includes(p.id)
      return p.author==='me'
    }
    if(page==='case')return p.kind==='case'&&(!tab||p.status===tab)
    return p.kind==='event'&&(tab==='joined'?state.joined.includes(p.id):tab==='own'?p.author==='me':tab==='ended'?p.start<=now:p.start>now)
  })
  function empty(){
    if(home&&city)return <NoItems icon={Compass} headline="没有符合条件的同城动态" detail="可以换一个城市，或清除筛选。" action={()=>change({city:'',filter:'',role:'',tab:''})} button="清除筛选"/>
    if(home&&(filter||role))return <NoItems icon={ListFilter} headline="没有符合条件的动态" detail="试试其他分类或身份。" action={()=>change({filter:'',role:''})} button="清除筛选"/>
    if(page==='motion')return <NoItems icon={MessagesSquare} headline="这里暂无议题" detail="可以发起一项提案，也可以在已有议题下表态或发言。" action={()=>tab==='participated'?go('motion'):open('compose',{kind:'motion'})} button={tab==='participated'?'浏览议题':'发起议题'}/>
    if(home&&tab==='following')return <NoItems icon={UsersRound} headline="还没有关注的动态" detail="点击动态右上方的「关注」，在这里看对方的更新。" action={()=>go('home')} button="去广场看看"/>
    if(page==='search')return <NoItems icon={Search} headline="没有找到相关内容" detail="换个关键词，或试试搜索话题和职业。"/>
    if(page==='saved')return <NoItems icon={Bookmark} headline="这里还没有收藏" detail="点击收藏图标，方便以后回来查看。" action={()=>go('home')} button="去广场看看"/>
    if(tab==='joined')return <NoItems icon={CalendarDays} headline="还没有报名活动" detail="报名后就可以在这里找到活动。" button="浏览活动" action={()=>go('event')}/>
    if(page==='profile'||tab==='own')return <NoItems icon={SquarePen} headline="暂时没有记录" detail="去社区看看，或分享你的第一条动态。" action={()=>go('home')} button="去广场看看"/>
    return <NoItems icon={Compass} headline="暂无相关内容" detail="切换栏目看看其他记录。"/>
  }
  return <main>
    <PageHead/>
    <div class={'toolbar bar-'+page}>
      <Tabs options={tabs[page]} value={tab} change={tab=>change({tab})}/>
      {home&&<div class="filters">
        <button class="mobile-hot" aria-label="热门话题" onClick={()=>open('topics')}><Flame size={17}/></button>
        <RolePicker filter value={role} onChange={v=>change({role:v})}/>
        <Menu label="筛选" cls={'filter-btn '+(filter?'accent':'')} trigger={<><ListFilter size={18}/>{filter||'筛选'}</>}>
          {['',...categories].map(c=><MenuOption onClick={()=>change({filter:c})} active={c===filter}>{c||'全部分类'}</MenuOption>)}
        </Menu>
      </div>}
    </div>
    {home&&<><Discover/><ActiveRole/></>}
    <section class="feed">
      {results.length?results.map(p=><Card key={p.id} p={p}/>):empty()}
      {results.length>0&&<p class="feed-end">已经到底了</p>}
    </section>
  </main>
}
function App({stored,restart}){
  const inbox=useInbox()
  const encrypted=!!stored.vault
  const busy=useRef(false)
  const active=useRef(true)
  useEffect(()=>()=>{active.current=false},[])
  const snapshot=useRef(stored.raw)
  const [state,setState]=useState(stored.state)
  const [warning,setWarning]=useState(stored.warning)
  const [view,setView]=useState(emptyView)
  const [modal,setModal]=useState(null)
  const [toast,setToast]=useState('')
  const [now,setNow]=useState(Date.now)
  const previous=useRef(emptyView)
  const timer=useRef()
  const demo=useMemo(()=>examples(state.base),[state.base])
  // Pick up a cleared or changed copy before any stale tab can write it back.
  function sync(){
    if(snapshot.current===undefined)return false
    let current
    try{current=window.localStorage.getItem(KEY)}catch{return false}
    if(current===snapshot.current)return false
    if(encrypted||isSealed(current)){restart();return true}
    const next=read()
    snapshot.current=next.raw
    setState(next.state)
    setWarning(next.warning)
    if(!next.raw){
      inbox.reset()
      previous.current=emptyView
      go('home')
    }else{
      setModal(old=>old?.id&&!next.state.posts.some(p=>p.id===old.id)&&!demo.posts.some(p=>p.id===old.id)?null:old)
    }
    return true
  }
  useEffect(()=>{
    const refresh=e=>{
      if(encrypted&&e.type==='pageshow'&&e.persisted){restart();return}
      if(e.type!=='storage'||e.key===null||e.key===KEY)sync()
    }
    window.addEventListener('storage',refresh)
    window.addEventListener('pageshow',refresh)
    window.addEventListener('focus',refresh)
    return ()=>{
      window.removeEventListener('storage',refresh)
      window.removeEventListener('pageshow',refresh)
      window.removeEventListener('focus',refresh)
    }
  },[])
  useEffect(()=>{
    const tick=setInterval(()=>setNow(Date.now()),20000)
    return ()=>clearInterval(tick)
  },[])
  function notify(text){
    clearTimeout(timer.current)
    setToast(text)
    timer.current=setTimeout(()=>setToast(''),2400)
  }
  function lock(){
    if(!busy.current)restart()
    else notify('正在保存，请稍后锁定。')
  }
  async function changeVault(password){
    if(busy.current||warning||sync())throw Error('当前无法切换，请重新打开设置。')
    busy.current=true
    try{
      let raw
      if(encrypted){
        try{await unlock(snapshot.current,password)}catch{throw Error('密码不正确，原记录仍保持加密。')}
        raw=JSON.stringify(state)
      }else{
        const vault=await createVault(password)
        raw=await seal(vault,state)
      }
      if(!active.current||window.localStorage.getItem(KEY)!==snapshot.current)throw Error('存储已更新，请重新打开页面后再试。')
      try{window.localStorage.setItem(KEY,raw)}catch{throw Error('存储不可用或空间不足，原记录未修改。')}
      restart()
    }finally{busy.current=false}
  }
  async function commit(next,message){
    if(!active.current||busy.current)throw Error('当前正在保存，请稍后重试。')
    if(!warning){
      if(sync())throw Error('其他标签页刚更新了数据，请核对后再试。')
      if(encrypted){
        busy.current=true
        try{
          const raw=await seal(stored.vault,next)
          if(!active.current||window.localStorage.getItem(KEY)!==snapshot.current)throw Error()
          window.localStorage.setItem(KEY,raw)
          snapshot.current=raw
        }catch{throw Error('加密保存失败，请检查剩余空间或其他已打开的页面。')}
        finally{busy.current=false}
      }else try{ snapshot.current=write(null,next) }catch{
        if(state.posts.length||state.comments.length||state.feedback.length||state.jobs.length||next.posts.some(p=>p.image)){
          throw Error('本机存储不可用或空间不足。请移除配图或清理旧记录后再试。')
        }
        setWarning('浏览器不允许存储，本次改动仅在此页面有效。')
      }
    }
    setState(next)
    if(message)notify(message)
  }
  async function update(next,message){
    try{await commit(next,message);return true}catch(err){notify(err.message);return false}
  }
  function go(page,query=''){
    if(page==='search'&&view.page!=='search')previous.current=view
    setView({...emptyView,page,query})
    setModal(null)
    window.scrollTo(0,0)
  }
  function reset(){
    if(busy.current||sync())throw Error('数据正在更新，请稍后再试。')
    let removed=true
    try{clear();snapshot.current=null;setWarning('')}catch{
      if(!warning)throw Error('浏览器未允许清除存储，请检查权限。')
      removed=false
    }
    if(encrypted){restart();return}
    inbox.reset()
    setState(initial())
    previous.current=emptyView
    go('home')
    notify(removed?'已恢复初始演示':'仅清空当前页面，无法清除浏览器存储')
  }
  const open=(type,options={})=>setModal({type,...options})
  const close=()=>setModal(null)
  const change=fields=>setView(v=>({...v,...fields}))
  const back=()=>{setView(previous.current);window.scrollTo(0,0)}
  const list=[...state.posts,...demo.posts].filter(p=>!state.hidden.includes(p.id))
  const people={...samplePeople,me:{name:'匿名工友',avatar:'cat'}}
  const showTag=tag=>{
    if(view.page!=='search')previous.current=view
    setView({...emptyView,page:'search',tag})
    close()
    window.scrollTo(0,0)
  }
  const value={people,state,now,list,all:[...state.posts,...demo.posts],comments:[...demo.comments,...state.comments],
    view,go,change,back,open,close,commit,update,notify,reset,warning,inbox,showTag,lock,changeVault,encrypted}
  return <AppContext.Provider value={value}>
    <Header/>
    {warning&&<div class="warn"><CircleAlert size={17}/>{warning}</div>}
    <div class="wrap layout">
      <Navigation/>
      <Feed/>
      <RightColumn/>
    </div>
    {modal&&<Dialogs key={modal.type+modal.id} modal={modal} hot={<HotTopics/>}/>}
    <div role="status" class={'toast '+(toast?'visible':'')}>{toast}</div>
  </AppContext.Provider>
}
function Root(){
  const [session,setSession]=useState(()=>({data:startSession(),id:0}))
  const restart=(data=startSession())=>setSession(prev=>({id:prev.id+1,data}))
  return session.data.locked?<LockScreen key={session.id} raw={session.data.raw} restart={restart}/>:
    <App key={session.id} stored={session.data} restart={restart}/>
}
render(<Root/>,document.getElementById('app'))
