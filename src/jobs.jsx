import {useState} from 'preact/hooks'
import {ClipboardList,Plus,Trash2,Clock3,UsersRound} from 'lucide-preact'
import {useApp,Modal,Tabs,NoItems} from './shared.jsx'
import {services,sampleJobs,jobAction,createJob} from './model.js'
const choices=Object.keys(services)
const tabs=[['all','全部任务'],['accepted','我接的'],['own','我发的']]
const tones=[['#b9dacf','#23615c'],['#fbd99f','#b44326'],['#aecddd','#234868'],['#edb7a1','#a52a20'],['#e9d49a','#75502b'],['#c3d4a2','#396144']]

function Print({service}){
  const i=choices.indexOf(service)
  const [bg,ink]=tones[i]
  return <svg class="job-art" viewBox="0 0 300 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="300" height="100" fill={bg}/>
    <circle cx="229" cy="56" r="44" fill="#fff1bf"/>
    <path d="M0 50 88 78l-88-9zm0 29 102 6L0 95zm290-20-36 21 46-38v17z" fill="#fff5d0" opacity=".7"/>
    <g transform="translate(184 9) rotate(-10 40 43)" stroke={ink} strokeWidth="3" fill="#fff8d9" strokeLinejoin="round">
      <rect x="7" y="5" width="92" height="83" rx="2" fill={ink}/>
      <rect x="0" y="0" width="92" height="83" rx="2"/>
      {i===0||i===5?<><path d="M10 12h70v56H10zM10 25h70M10 39h70M10 54h70M32 12v56M60 12v56"/><path d="M10 12h70v13H10z" fill={ink}/></>:
        i===3?<><circle cx="61" cy="27" r="15" fill="#e6a037" stroke="none"/><path fill={ink} d="m12 65 26-32 19 22 10-10 14 21Z"/><path d="M12 15h25M12 22h16"/></>:
        i===4?<path d="M46 22Q33 12 8 12v49q23-2 38 10 15-12 38-10V12Q58 12 46 22v49M14 24l22 5m-22 5 22 5m20-10 22-5m-22 15 22-5"/>:
        <><path d="M10 13h35v12H10z" fill={ink}/><path d="M10 36h70M10 46h59M10 56h65M10 66h35"/></>}
      <path fill="#cb4022" stroke="#963516" d="M46 73 104 9l8 7-59 63-13 5Z"/>
      <path fill="#ffde97" d="m46 73 7 6-13 5Z" strokeWidth="1"/>
    </g>
    <path fill={ink} d="M0 93l65-8 43 8 27-4 44 8 55-6 66-8v17H0Z"/>
    <g fill={ink} transform="translate(25 24)"><path d="m10 0 3 7 8 1-6 5 1 8-6-4-6 4 1-8-6-5 8-1Z"/><path d="M28 9h62v3H28ZM0 34h106v8H0ZM0 49h72v4H0Z"/></g>
  </svg>
}

export function NewJob(){
  const {state,commit,close,change}=useApp()
  const [service,set]=useState(choices[0])
  const [quantity,count]=useState(1)
  const [days,when]=useState(3)
  const [amount,price]=useState('')
  const [error,fail]=useState('')
  async function submit(e){
    e.preventDefault()
    try{
      await commit(createJob(state,{service,quantity,days,amount}),'已添加到本机任务板')
      change({tab:'own'})
      close()
    }catch(err){fail(err.message)}
  }
  return <Modal title="发布任务">
    <form class="modal-body stack new-job" onSubmit={submit}>
      <section class="job-preview"><Print service={service}/><p>{services[service][1]}</p></section>
      <label>互助项目<select class="field" value={service} onChange={e=>set(e.currentTarget.value)}>{choices.map(t=><option>{t}</option>)}</select></label>
      <label>数量<select class="field" value={quantity} onChange={e=>count(+e.currentTarget.value)}>{Array.from({length:10},(_,i)=><option value={i+1}>{i+1} {services[service][0]}</option>)}</select></label>
      <label>预计用时<select class="field" value={days} onChange={e=>when(+e.currentTarget.value)}>{[1,3,7,14].map(d=><option value={d}>{d} 天</option>)}</select></label>
      <label>总报价（元）<input class="field" placeholder="1 到 9999" inputMode="numeric" maxLength={4} value={amount} onInput={e=>price(e.currentTarget.value)}/></label>
      <p class="notice">使用匿名模板练习发布和报价。仅限线上技能互助，不接受身份代办、代举报或针对个人的委托。无支付或实际接单。</p>
      {error&&<p role="alert" class="problem">{error}</p>}
      <button class="primary">发布到本机</button>
    </form>
  </Modal>
}
function Job({job}){
  const {state,update}=useApp()
  const [deleting,ask]=useState(false)
  const {id,service,quantity,days,amount,closed}=job
  const own=job.author==='me'
  const accepted=state.accepted.includes(id)
  const [unit,desc]=services[service]
  const act=action=>update(jobAction(state,id,action),{close:'任务已关闭',reopen:'已重新开放',delete:'任务已删除',accept:'已模拟接单',withdraw:'已撤回接单'}[action])
  return <article class="panel job">
    <div class="job-cover"><Print service={service}/><span>{own?closed?'已关闭':'我发布的':accepted?'已接单':'虚构示例'}</span>
      {own&&!deleting&&<button class="delete-job" aria-label="删除任务" title="删除任务" onClick={()=>ask(true)}><Trash2 size={16}/></button>}
    </div>
    <div class="job-body">
      <h2>{service}</h2>
      <p>{desc}</p>
      <small><Clock3 size={14}/>{days} 天 · {quantity} {unit}</small>
      <div class="job-actions">
        {deleting?<><button onClick={()=>ask(false)}>取消</button><button class="red" onClick={()=>act('delete')}>确认删除</button></>:
          <><strong>¥{amount}</strong>
          {own?<button class="secondary" onClick={()=>act(closed?'reopen':'close')}>{closed?'重新开放':'关闭任务'}</button>:
            <button class={accepted?'secondary':'primary'} onClick={()=>act(accepted?'withdraw':'accept')}>{accepted?'撤回接单':'模拟接单'}</button>}</>}
      </div>
    </div>
  </article>
}
export function Jobs(){
  const {state,view,change,open}=useApp()
  const tab=view.tab||'all'
  const [order,sort]=useState('default')
  const jobs=tab==='own'?[...state.jobs]:tab==='accepted'?sampleJobs.filter(j=>state.accepted.includes(j.id)):
    [...state.jobs.filter(j=>!j.closed),...sampleJobs]
  if(order!=='default')jobs.sort((a,b)=>(a.amount-b.amount)*(order==='low'?1:-1))
  return <main>
    <section class="panel section-head jobs-head">
      <div class="page-head"><h1><ClipboardList/>互助任务</h1><button class="primary" onClick={()=>open('job')}><Plus size={16}/>发布任务</button></div>
      <p>分享技能，互相搭把手。报价和接单仅在本机演示，不涉及真实委托或付款。</p>
    </section>
    <div class="toolbar job-toolbar">
      <Tabs value={tab} options={tabs} change={tab=>change({tab})}/>
      <select aria-label="任务排序" value={order} onChange={e=>sort(e.currentTarget.value)}>
        <option value="default">默认排序</option><option value="low">报价升序</option><option value="high">报价降序</option>
      </select>
    </div>
    {jobs.length?<div class="job-grid">{jobs.map(job=><Job key={job.id} job={job}/>)}</div>:
      <NoItems icon={UsersRound} headline={tab==='own'?'还没发布过任务':'还没有接单'} button="浏览全部任务" action={()=>change({tab:'all'})}/>}
  </main>
}
