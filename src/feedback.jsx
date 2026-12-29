import {useState,useRef} from 'preact/hooks'
import {Archive,Check,Copy,Download,Mail,RotateCcw,Trash2,Upload} from 'lucide-preact'
import {useApp,Modal,Tabs} from './shared.jsx'
import {feedbackAreas,feedbackTypes,addFeedback,reviewFeedback,deleteFeedback,mergeFeedback,packFeedback,maxFileBytes} from './model.js'

const pages=[['write','写反馈'],['records','反馈记录']]
const filters=[['all','全部'],['open','待处理'],['done','已处理']]

function download(notes,problem){
  let blob
  try{blob=new Blob([packFeedback(notes)],{type:'application/json'})}catch(err){problem(err);return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='同声反馈-'+notes[0].date+'-'+(notes.length===1?notes[0].id.slice(0,5):notes.length+'条')+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

function Note({item,act,report,problem}){
  const {state}=useApp()
  const [confirm,ask]=useState(false)
  const [manual,setManual]=useState(false)
  const {id,area,type,date,text,done}=item
  async function copy(){
    try{
      await navigator.clipboard.writeText(['同声 · '+area+' · '+type,text].join('\n'))
      report('已复制反馈文字。')
    }catch{
      setManual(true)
    }
  }
  return <article class="note">
    <div class="note-info"><b class={done?'resolved':''}>{done?'已处理':'待处理'}</b>{area} · {type}<time>{date}</time></div>
    <p>{text}</p>
    {manual&&<div class="hint">请手动选择上方的反馈文字并复制。</div>}
    {confirm?<div class="note-actions"><b>删除这条记录？</b>
      <button onClick={()=>ask(false)}>取消</button>
      <button class="red" onClick={()=>act(deleteFeedback(state,id),'已删除反馈。')}>确认删除</button>
    </div>:<div class="note-actions">
      <button class="accent" onClick={()=>act(reviewFeedback(state,id,!done),done?'已重新打开。':'已标为已处理。')}>
        {done?<RotateCcw size={15}/>:<Check size={16}/>}{done?'重新打开':'标为已处理'}
      </button>
      <button onClick={copy} aria-label="复制这条反馈"><Copy size={15}/>复制</button>
      <button onClick={()=>download([item],problem)} aria-label="导出这条反馈"><Download size={15}/>导出</button>
      <button title="删除反馈" aria-label="删除反馈" onClick={()=>ask(true)}><Trash2 size={16}/></button>
    </div>}
  </article>
}

export function Feedback(){
  const {commit,state,view,warning,close}=useApp()
  const [page,setPage]=useState('write')
  const [type,setType]=useState(feedbackTypes[0])
  const [area,setArea]=useState(feedbackAreas[view.page]||feedbackAreas.other)
  const [text,setText]=useState('')
  const [filter,setFilter]=useState('all')
  const [query,setQuery]=useState('')
  const [limit,setLimit]=useState(12)
  const [discard,setDiscard]=useState(false)
  const [message,setMessage]=useState('')
  const [error,fail]=useState('')
  const file=useRef()
  const live=useRef()
  live.current={state,commit}
  const term=query.trim().toLowerCase()
  const notes=state.feedback.filter(n=>(filter==='all'||n.done===(filter==='done'))&&
    (!term||[n.area,n.type,n.text].some(v=>v.toLowerCase().includes(term))))
  function report(msg=''){fail('');setMessage(msg)}
  function problem(err){fail(err.message);setMessage('')}
  async function act(next,msg){
    try{await commit(next);report(msg)}catch(err){problem(err)}
  }
  async function save(e){
    e.preventDefault()
    try{
      await commit(addFeedback(state,{type,area,text}))
      setText('')
      setPage('records')
      setFilter('all')
      setQuery('')
      report('已保存，尚未发送给开发者。')
    }catch(err){problem(err)}
  }
  async function receive(e){
    const input=e.currentTarget
    const attachment=input.files[0]
    input.value=''
    if(!attachment)return
    try{
      if(attachment.size>maxFileBytes)throw Error('文件超过 4 MB，请分批导入。')
      const raw=await attachment.text()
      if(!input.isConnected)return
      const current=live.current
      const next=mergeFeedback(current.state,raw)
      const count=next.feedback.length-current.state.feedback.length
      if(!count){report('没有新增反馈，重复的记录已跳过。');return}
      await current.commit(next)
      setFilter('all')
      setQuery('')
      report('已导入 '+count+' 条反馈。')
    }catch(err){problem(err)}
  }
  return <Modal title="用户反馈" cls="feedback" onClose={()=>text.trim()?setDiscard(true):close()}>
    <div class="modal-body stack">
      {discard?<div class="stack"><p>还有未保存的反馈，确定放弃吗？</p><div class="dialog-buttons">
        <button class="secondary" onClick={()=>{setDiscard(false);setPage('write')}}>继续填写</button>
        <button class="primary" onClick={close}>放弃并关闭</button>
      </div></div>:<>
        <Tabs options={pages} value={page} change={p=>{setPage(p);report()}} cls="segments"/>
        {warning&&<div class="notice">{warning}</div>}
        {error&&<div role="alert" class="problem">{error}</div>}
        {message&&<div role="status" class="feedback-success"><Check size={16}/>{message}</div>}
        {page==='write'?<form class="stack" onSubmit={save}>
          <div class="feedback-category">
            <strong>反馈类型</strong>
            <Tabs options={feedbackTypes.map(t=>[t,t])} value={type} change={setType} cls="feedback-kinds"/>
          </div>
          <label class="feedback-area"><strong>相关栏目</strong>
            <select class="field" aria-label="相关栏目" value={area} onChange={e=>setArea(e.currentTarget.value)}>
              {Object.values(feedbackAreas).map(a=><option value={a}>{a}</option>)}
            </select>
          </label>
          <label class="feedback-text"><strong>反馈内容</strong><small>{text.length} / 500</small>
            <textarea class="field" rows={4} value={text} maxLength={500} aria-label="反馈内容"
              onInput={e=>{setText(e.currentTarget.value);fail('')}}
              placeholder="哪里用着不方便？你希望怎么改？请隐去姓名、联系方式等个人信息。"/>
          </label>
          <div class="feedback-help"><Mail size={19}/><span>反馈仅存在本机，不会自动发送给开发者。保存后可在「反馈记录」里复制或导出。</span></div>
          <button class="primary"><Archive size={17}/>保存反馈</button>
        </form>:<>
          <div class="note-tools">
            <strong>共 {state.feedback.length} 条</strong>
            <input type="file" hidden ref={file} accept=".json,application/json" onChange={receive}/>
            <button class="secondary" onClick={()=>file.current.click()}><Upload size={15}/>导入记录</button>
            <button class="secondary" disabled={!notes.length} onClick={()=>download(notes,problem)}><Download size={15}/>导出 {notes.length} 条</button>
          </div>
          {(state.feedback.length>1||query)&&<input type="search" class="field note-search" aria-label="搜索反馈"
            placeholder="搜索栏目、类型或反馈内容" value={query} maxLength={100}
            onInput={e=>{setQuery(e.currentTarget.value);setLimit(12);report()}}/>}
          <Tabs options={filters} value={filter} change={v=>{setFilter(v);setLimit(12);report()}} cls="note-filters"/>
          {!notes.length&&<div class="empty-notes"><Mail size={34}/>{state.feedback.length?'这里暂时没有反馈':'还没有反馈，写下第一条建议吧。'}</div>}
          {notes.slice(0,limit).map(item=><Note key={item.id} item={item} act={act} report={report} problem={problem}/>)}
          {limit<notes.length&&<button class="secondary" onClick={()=>setLimit(limit+12)}>显示更多</button>}
          <div class="feedback-help"><Mail size={19}/><span>导出前请检查正文有无个人信息。文件只含反馈记录，可在另一台设备上导入汇总。重复导入会保留本机处理状态。</span></div>
        </>}
      </>}
    </div>
  </Modal>
}
