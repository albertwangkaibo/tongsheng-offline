import {useState,useRef} from 'preact/hooks'
import {LockKeyhole,RefreshCw,Trash2,WifiOff,Copy,ChevronRight,ChevronDown} from 'lucide-preact'
import {useApp,Avatar,Modal,Tabs,labels,relative} from './shared.jsx'
import {Byline,Story,Register,photo} from './card.jsx'
import {Attachment} from './photo.jsx'
import {RolePicker} from './roles.jsx'
import {Poll,Brief} from './assembly.jsx'
import {Feedback} from './feedback.jsx'
import {VaultSettings} from './lock.jsx'
import {TagEditor,DiscoverDialog} from './discover.jsx'
import {Messages} from './messages.jsx'
import {NewJob} from './jobs.jsx'
import * as m from './model.js'

const Hint=({children})=><div class="hint"><LockKeyhole size={15}/>{children}</div>
const Problem=({value})=>value?<p class="problem" role="alert">{value}</p>:null
const startText=t=>new Date(t-new Date(t).getTimezoneOffset()*60000).toISOString().slice(0,16)

function Compose({initialKind,initialTopic}){
  const {state,commit,go,close}=useApp()
  const [kind,choose]=useState(initialKind)
  const [text,setText]=useState('')
  const [title,setTitle]=useState('')
  const [topic,setTopic]=useState(initialTopic||'')
  const [city,setCity]=useState('')
  const [role,setRole]=useState('')
  const [proposal,setProposal]=useState('')
  const [cat,setCat]=useState('日常')
  const canvas=useRef(null)
  const [ready,setReady]=useState(true)
  const [time,setTime]=useState('')
  const [error,fail]=useState('')
  const [discard,ask]=useState(false)
  const post=kind==='post',event=kind==='event',motion=kind==='motion'
  async function submit(e){
    e.preventDefault()
    try{
      // Save the visible, masked pixels. Never cache an earlier encoded image.
      const image=post?canvas.current?.toDataURL('image/jpeg',.77):undefined
      const next=m.publish(state,{kind,text,title,topic,role,city,proposal,category:cat,image,start:new Date(time).getTime()})
      await commit(next,labels[kind]+'已发布到本机')
      go(post?'home':kind)
    }catch(err){fail(err.message)}
  }
  function leave(){
    if(text||title||canvas.current||topic!==(initialTopic||'')||time||proposal)ask(true)
    else close()
  }
  return <Modal title="发布内容" onClose={leave} cls="compose">
    <form onSubmit={submit} class="modal-body stack">
      <Tabs options={Object.entries(labels)} value={kind} change={v=>{choose(v);fail('');ask(false)}} cls="segments"/>
      <div class="author-line"><Avatar who="anonymous" sz={35}/><strong>匿名工友</strong><RolePicker value={role} onChange={setRole}/>
        {post&&<label class="select"><select aria-label="动态分类" value={cat} onChange={e=>setCat(e.currentTarget.value)}>{m.categories.map(c=><option>{c}</option>)}</select><ChevronDown size={15}/></label>}
      </div>
      {motion&&initialTopic&&<p class="notice">仅带入原话题。请用自己的话描述问题，隐去姓名、单位和具体地点。</p>}
      {!post&&<input class="field" aria-label="标题" maxLength={36} placeholder={event?'活动名称':motion?'议题标题':'事件标题'} value={title} onInput={e=>setTitle(e.currentTarget.value)}/>}
      {event&&<label class="time-input">活动时间<input class="field" aria-label="活动时间" type="datetime-local" min={startText(Date.now())} value={time} onInput={e=>setTime(e.currentTarget.value)}/></label>}
      {kind==='case'&&<p class="notice">请只写事实和诉求，隐去姓名、单位全称和具体地址。记录将标注为「待核实」，后续可更新进展。</p>}
      <div class="body-input">
        <textarea aria-label="内容" maxLength={800} rows={motion?3:5} placeholder={post?'说说今天的经历，或向大家请教一个问题…':event?'介绍这场线上互助活动，大家可以怎样参与？':motion?'大家遇到了什么问题？请描述具体的工作情境。':'发生了什么？还有哪些问题希望得到解决？'}
          value={text} onInput={e=>setText(e.currentTarget.value)}/>
        <small>{text.length} / 800</small>
      </div>
      {motion&&<label class="proposal-input">具体建议<textarea class="field" rows={3} aria-label="具体建议" placeholder="希望改变哪一条？例如，账单上单列等单时长。" maxLength={240} value={proposal} onInput={e=>setProposal(e.currentTarget.value)}/></label>}
      <TagEditor {...{topic,setTopic,city,setCity}}/>
      <div hidden={!post}><Attachment canvas={canvas} fail={fail} ready={setReady}/></div>
      <Problem value={error}/>
      {discard?<div class="confirm-discard"><strong>放弃未发布的内容？</strong><button type="button" class="secondary" onClick={()=>ask(false)}>继续编辑</button><button class="red" type="button" onClick={close}>放弃</button></div>:
        <div class="form-foot"><Hint>仅存本机，请隐去身份</Hint><button type="submit" disabled={!ready} class="primary">发布</button></div>}
    </form>
  </Modal>
}
function Detail({p}){
  const {state,comments,people,now,commit}=useApp()
  const [text,setText]=useState('')
  const motion=p.kind==='motion'
  const [viewpoint,setViewpoint]=useState(m.viewpoints[0])
  const [role,setRole]=useState('')
  const [showBrief,setShowBrief]=useState(false)
  const [group,filterGroup]=useState('')
  const [error,fail]=useState('')
  const end=useRef()
  const items=comments.filter(c=>c.postId===p.id)
  const groupOf=c=>c.role||people[c.author].role||'未标注'
  const groups=motion?[...new Set(items.map(groupOf))]:[]
  const selected=groups.includes(group)?group:''
  const visible=selected?items.filter(c=>groupOf(c)===selected):items
  async function send(e){
    e.preventDefault()
    try{
      await commit(m.reply(state,p.id,text,motion?viewpoint:'',role))
      setText('')
      setRole('')
      filterGroup('')
      fail('')
      requestAnimationFrame(()=>end.current.scrollIntoView({block:'nearest'}))
    }catch(err){fail(err.message)}
  }
  const [deleting,setDeleting]=useState(null)
  const [zoom,setZoom]=useState(false)
  const erase=async id=>{
    if(deleting!==id){setDeleting(id);return}
    try{
      const next=state.comments.filter(c=>c.id!==id)
      const latest=next.filter(c=>c.postId===p.id&&c.status).at(-1)
      const posts=state.posts.map(item=>item.kind==='case'&&item.id===p.id?{...item,status:latest?.status||m.statuses[0]}:item)
      await commit({...state,comments:next,posts})
      setDeleting(null)
    }catch(err){fail(err.message)}
  }
  return <Modal title={labels[p.kind]+'详情'} cls={motion?'detail motion-detail':'detail'}>
    <div class="thread">
      <Byline p={p} inDialog/>
      <Story p={p} inDialog zoom={()=>setZoom(true)}/>
      {p.kind==='event'&&<Register p={p}/>}
      {motion&&<Poll p={p} showBrief={()=>setShowBrief(true)}/>}
      {p.kind==='case'&&<p class="notice">记录状态 · {p.status}，仅代表发布者的描述。</p>}
      <div class="reply-head"><h3>{motion?'工友发言':'讨论'} <span>{selected?visible.length+' / ':''}{items.length}</span></h3>
        {motion&&groups.length>0&&<label class="select">
          <select value={selected} aria-label="按身份查看发言" onChange={e=>filterGroup(e.currentTarget.value)}>
            <option value="">全部身份</option>
            {groups.map(g=><option key={g} value={g}>{g}</option>)}
          </select>
          <ChevronDown size={15}/>
        </label>}
      </div>
      {selected&&<small>仅筛选此处发言，简报仍汇总全部意见。</small>}
      {!items.length&&<p class="muted-text">还没有回复，来分享你的经验吧。</p>}
      {visible.map(c=><div class="reply" key={c.id}>
        <Avatar who={c.author==='me'?'anonymous':c.author} sz={34}/><div>
          <strong>{people[c.author].name}</strong>{(c.role||motion&&people[c.author].role)&&<span class="reply-role">{c.role||people[c.author].role}</span>}<small>{relative(c.at,now)}</small>
          <p>{c.status&&<span class="badge">进展 · {c.status}</span>}{c.viewpoint&&<span class={'badge note-'+m.viewpoints.indexOf(c.viewpoint)}>{c.viewpoint}</span>}{c.text}</p>
        </div>
        {c.author==='me'&&<button class="remove-reply" onClick={()=>erase(c.id)}>{deleting===c.id?'确认删除':'删除'}</button>}
      </div>)}
      <div ref={end}/>
    </div>
    <form onSubmit={send} class="response">
      <Problem value={error}/>
      {motion&&<Tabs cls="opinion-tabs" options={m.viewpoints.map(v=>[v,v])} value={viewpoint} change={setViewpoint}/>}
      <div><textarea maxLength={400} aria-label="写回复" rows={2} placeholder={motion?'写下'+viewpoint+'，请隐去个人信息…':'写下回复，仅保存在本机…'} value={text} onInput={e=>setText(e.currentTarget.value)}/></div>
      <div class="reply-tools"><RolePicker value={role} onChange={setRole}/><button class="primary" disabled={!text.trim()}>{motion?'发言':'回复'}</button></div>
    </form>
    {showBrief&&<Brief p={p} onClose={()=>setShowBrief(false)}/>}
    {zoom&&<Modal title="查看大图" cls="lightbox" onClose={()=>setZoom(false)}><img alt="动态配图大图" src={photo(p)}/></Modal>}
  </Modal>
}
function Progress({p}){
  const {state,commit,close,change,view}=useApp()
  const [status,setStatus]=useState(p.status)
  const [note,setNote]=useState('')
  const [error,fail]=useState('')
  async function save(e){
    e.preventDefault()
    try{
      const next=m.reply(state,p.id,note)
      next.comments.at(-1).status=status
      next.posts=state.posts.map(r=>r.id===p.id?{...p,status}:r)
      await commit(next,'进展已保存')
      if(view.page==='case')change({tab:''})
      close()
    }catch(err){fail(err.message)}
  }
  return <Modal title="更新进展">
    <form onSubmit={save} class="modal-body stack">
      <h3>{p.title}</h3>
      <Tabs cls="segments" options={m.statuses.map(s=>[s,s])} value={status} change={setStatus}/>
      <textarea class="field" maxLength={400} rows={5} aria-label="进展说明" placeholder="补充最新进展，隐去个人信息…" onInput={e=>setNote(e.currentTarget.value)}/>
      <Problem value={error}/>
      <div class="form-foot"><Hint>将同步到本机讨论</Hint><button class="primary">保存进展</button></div>
    </form>
  </Modal>
}
function Privacy(){
  const {state,open,commit,warning,all,encrypted}=useApp()
  const [error,fail]=useState('')
  async function update(fields){
    try{await commit({...state,...fields})}catch(err){fail(err.message)}
  }
  return <Modal title="隐私与设置">
    <div class="modal-body stack privacy-body">
      <div class="author-line">
        <Avatar who="me"/><div><strong>{state.alias}</strong><small>当前化名</small></div>
        <button class="secondary" onClick={()=>update({alias:m.randomAlias()})}><RefreshCw size={15}/>换个化名</button>
      </div>
      <p>本机化名只在个人区域显示。帖子和回复统一署名「匿名工友」。选填的职业、城市、正文与图片仍可能透露身份。</p>
      <button class="settings-row vault-row" aria-label="本机加密" onClick={()=>open('vault')}><LockKeyhole size={18}/>本机加密 <small>{encrypted?'已启用':'未启用'}</small><ChevronRight size={17}/></button>
      <h3><WifiOff size={19}/>单机离线演示</h3>
      <p>预置人物、图片、讨论和统计均为虚构。发布、表态、回复、关注和报名都只在当前浏览器内模拟，不会通知他人。</p>
      <p>身份按次选填，每次发言都可留空。简报省略化名和身份标签，请自行检查正文。打印前可关闭页眉和页脚，避免附上文件路径。</p>
      <p>{encrypted?'当前页面已解锁。':'当前记录未加密。'}模拟私信仅在本页内存中，刷新后消失。导出的文件含反馈原文。移动文件或清理浏览器可能导致记录丢失。请只用虚构资料体验。</p>
      {warning&&<p class="notice">{warning}</p>}
      {state.hidden.length>0&&<details><summary>已隐藏的内容（{state.hidden.length}）</summary>
        {all.filter(p=>state.hidden.includes(p.id)).map(p=><div class="restore"><span>{p.title||p.text}</span><button onClick={()=>update({hidden:state.hidden.filter(i=>i!==p.id)})}>恢复</button></div>)}
      </details>}
      <button class="settings-row" onClick={()=>open('rules')}>社区公约<ChevronRight size={17}/></button>
      <button class="settings-row red" onClick={()=>open('clear')}>清除本机数据<Trash2 size={17}/></button>
      <Problem value={error}/>
    </div>
  </Modal>
}
function Confirm({p}){
  const {state,close,commit,reset}=useApp()
  const [error,fail]=useState('')
  async function remove(){
    try{
      if(p){
        await commit(m.erase(state,p.id),'已删除'+labels[p.kind])
        close()
      }else reset()
    }catch(err){fail(err.message)}
  }
  return <Modal title={p?'删除'+labels[p.kind]:'清除本机数据'} cls="confirm">
    <div class="modal-body stack">
      <p>{p?'这条'+labels[p.kind]+'和相关回复、收藏及互动记录都会从本机移除。此操作不可撤销。':'将清空本机化名、内容、图片、私信、任务、互动及反馈，并重置加密设置，恢复虚构示例。此操作不可撤销，已复制或导出的内容不会被移除。'}</p>
      <Problem value={error}/>
      <div class="dialog-buttons"><button class="secondary" onClick={close}>取消</button><button class="primary destructive" onClick={remove}>{p?'确认删除':'确认清除'}</button></div>
    </div>
  </Modal>
}
function Share({p}){
  const {close,notify}=useApp()
  const ref=useRef()
  const [manual,setManual]=useState(false)
  const message=['【同声 · 离线演示'+(p.author==='me'?'':' · 虚构示例')+'】',p.title,m.tagsOf(p).map(t=>'#'+t).join(' '),p.text].filter(Boolean).join('\n')
  async function copy(){
    try{await navigator.clipboard.writeText(message);close();notify('文字已复制')}
    catch{ref.current.select();setManual(true)}
  }
  return <Modal title="分享文字"><div class="modal-body stack">
    <p>仅复制下方文字，不含化名或配图。分享前请再检查个人信息。</p>
    <textarea ref={ref} readOnly class="field" rows={6} value={message}/>
    {manual&&<p class="notice">浏览器未允许自动复制，请手动复制选中的文字。</p>}
    <button class="primary" onClick={copy}><Copy size={17}/>复制文字</button>
  </div></Modal>
}
export function Dialogs({modal,hot}){
  const {all,open,close}=useApp()
  const p=all.find(item=>item.id===modal.id)
  switch(modal.type){
    case 'vault':return <VaultSettings/>
    case 'city':case 'tags':return <DiscoverDialog cityMode={modal.type==='city'}/>
    case 'messages':return <Messages initialPeer={modal.peer}/>
    case 'job':return <NewJob/>
    case 'feedback':return <Feedback/>
    case 'detail':return <Detail p={p}/>
    case 'compose':return <Compose initialKind={modal.kind} initialTopic={modal.topic}/>
    case 'brief':return <Brief p={p}/>
    case 'progress':return <Progress p={p}/>
    case 'privacy':return <Privacy/>
    case 'topics':return <Modal title="发现话题" cls="topic-picker">{hot}</Modal>
    case 'clear':case 'delete':return <Confirm p={p}/>
    case 'share':return <Share p={p}/>
    case 'photo':return <Modal title="查看大图" cls="lightbox"><img alt="动态配图大图" src={photo(p)}/></Modal>
    case 'rules':return <Modal title="社区公约"><div class="modal-body privacy-body stack">
      <h3>讲自己的经历</h3><p>分清亲身经历、转述和推测。事件公示聚焦工作条件和诉求，有进展时及时补充或更正。</p>
      <h3>保护彼此的隐私</h3><p>请隐去真实姓名、联系方式、工作地点和其他身份线索。配图时遮挡人脸、工牌和单号。自动提示只能识别部分格式。</p>
      <h3>互相帮助，尊重意愿</h3><p>围绕实际问题交流经验。参与活动完全自愿，不发起人肉搜索，不威胁、骚扰或伤害任何人。</p>
      <button class="primary" onClick={close}>我知道了</button>
    </div></Modal>
  }
}
