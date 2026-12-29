import {useState} from 'preact/hooks'
import {Check,FileText,MessagesSquare,Plus,Printer,Copy,Bookmark,BookOpen} from 'lucide-preact'
import {useApp, Modal} from './shared.jsx'
import {choices,tally,vote,bulletin,briefParts} from './model.js'
import illustration from './assets/assembly.webp'

export function AssemblyHeader(){
  const {open}=useApp()
  return <section class="cover assembly-head">
    <img src={illustration} alt="工友们围桌商量提案"/>
    <div><h1>工友议事</h1>
      <p>交流想法，商量办法。</p>
      <button class="primary" onClick={()=>open('compose',{kind:'motion'})}><Plus size={17}/>发起议题</button>
    </div>
  </section>
}
export function Spotlight({motion}){
  const {state,open,comments}=useApp()
  const n=comments.filter(c=>c.postId===motion.id).length
  return <button class="panel spotlight" onClick={()=>open('detail',{id:motion.id})}>
    <span><MessagesSquare size={16}/>议事焦点</span>
    <b>{motion.title}</b>
    <small>{tally(state,motion).total} 人表态　{n} 条发言</small>
  </button>
}
export function AssemblyGuide(){
  return <section class="panel side-card assembly-guide">
    <div class="side-head"><h2><BookOpen size={20}/>怎样参与议事</h2></div>
    <h3>从身边的事谈起</h3><p>写明遇到了什么、具体想改哪一条。不同工种都能参与。</p>
    <h3>给不同意见留位置</h3><p>可以只发言，也可以表态。每个议题保留一个本机选择，可改可撤。</p>
    <h3>把分歧一起记下来</h3><p>简报按经历、建议、异议分别整理，不用票数代替结论。</p>
  </section>
}
export function Proposal({p}){
  return <div class="proposal"><span>提案</span><div>{p.proposal}</div></div>
}
function VoteBar({counts,total}){
  return <div class="vote-bar" aria-hidden="true">{total>0&&counts.map((v,i)=><i class={'v'+i} style={{width:(100*v/total)+'%'}}/>)}</div>
}
export function MotionActions({p,saved,onSave}){
  const {open,state,comments}=useApp()
  const data=tally(state,p)
  const count=comments.filter(c=>c.postId===p.id).length
  return <>
    <div class="poll-preview">
      <VoteBar {...data}/>
      <div class="sentiments">{choices.map((c,i)=><span><i class={'v'+i}/>{c} {data.counts[i]}</span>)}</div>
    </div>
    <div class="motion-tools">
      <button class="brief-button" onClick={()=>open('brief',{id:p.id})}><FileText size={16}/>议事简报</button>
      <button class="circle" aria-label={saved?'取消收藏':'收藏'} aria-pressed={saved} onClick={onSave}><Bookmark size={18} fill={saved?'currentColor':'none'}/></button>
      <button class="primary" onClick={()=>open('detail',{id:p.id})} aria-label="参与议事"><MessagesSquare size={16}/>参与议事{count>0&&<span>· {count}</span>}</button>
    </div>
  </>
}
export function Poll({p,showBrief}){
  const {state,commit}=useApp()
  const {mine,counts,total}=tally(state,p)
  const [error,fail]=useState('')
  async function choose(c){
    try{await commit(vote(state,p,c));fail('')}catch(err){fail(err.message)}
  }
  return <section class="poll">
    <div class="poll-title">
      <strong aria-live="polite">{total} 人表态</strong>
      <button class="brief-button" onClick={showBrief}><FileText size={16}/>议事简报</button>
    </div>
    <div class="ballot">{choices.map((c,i)=><button aria-label={c} aria-pressed={mine===c} onClick={()=>choose(c)}>
      {mine===c?<Check size={15}/>:<i class={'v'+i}/>}{c} <span>{counts[i]}</span>
    </button>)}</div>
    <div class="poll-note"><small>{p.author==='me'?'仅在本机模拟':'含虚构示例'} · {mine?'已选「'+mine+'」':'每个议题可选一项'}</small>
      {mine&&<button onClick={()=>choose('')}>撤回表态</button>}</div>
    {error&&<p role="alert" class="problem">{error}</p>}
  </section>
}
export function Brief({p,onClose}){
  const {comments,state}=useApp()
  const [copied,setCopied]=useState('')
  const [mast,title,note,...parts]=briefParts(state,p,comments)
  async function copy(){
    try{await navigator.clipboard.writeText(bulletin(state,p,comments));setCopied('已复制到剪贴板')}
    catch{setCopied('请选中简报文字，手动复制。')}
  }
  function print(){
    const printArea=document.createElement('div')
    printArea.className='print-area'
    printArea.append(document.querySelector('.bulletin').cloneNode(true))
    document.body.append(printArea)
    try{window.print()}finally{printArea.remove()}
  }
  return <Modal title="议事简报" cls="brief-modal" onClose={onClose}>
    <div class="paper-scroll">
      <div class="bulletin">
        <div class="masthead"><b>{mast}</b><span>讨论稿</span></div>
        <h2>{title}</h2>
        <p class="paper-note">{note}</p>
        {parts.map((part,i)=>i%2===0?<h3>{part}</h3>:<p>{part}</p>)}
      </div>
    </div>
    <div class="brief-controls">
      <small role="status">{copied||'已省略身份标签和化名。请检查正文及打印页眉、页脚。'}</small>
      <div><button class="secondary" onClick={copy}><Copy size={16}/>复制文字</button>
        <button class="primary" onClick={print}><Printer size={16}/>打印简报</button></div>
    </div>
  </Modal>
}
