import {useState} from 'preact/hooks'
import {ArrowLeft,ChevronDown,Hash,MapPin,Check,Plus,Tags,PenLine} from 'lucide-preact'
import {Modal,useApp} from './shared.jsx'
import {cities,followTag,tagsOf} from './model.js'
const recommended=['骑手日常','平台工作','工时记录','求职避坑','工资核对','夜班交接']
const recentTags=state=>[...new Set([...state.tracked,...recommended])]

export function TagEditor({topic,setTopic,city,setCity}){
  const {state}=useApp()
  const chosen=[...new Set(topic.split(/[#＃\s,，、]+/).filter(Boolean))]
  const change=t=>setTopic(chosen.includes(t)?chosen.filter(x=>x!==t).join(' '):[...chosen,t].join(' '))
  return <section class="tag-editor">
    <div class="topic-field"><Hash size={17}/><input maxLength={100} placeholder="添加标签，用空格或 # 分隔" aria-label="话题" value={topic} onInput={e=>setTopic(e.currentTarget.value)}/><small>{chosen.length} / 5</small></div>
    <div class="tag-choices">{[...new Set([...chosen,...recentTags(state)])].slice(0,Math.max(4,chosen.length)).map(t=>
      <button type="button" aria-pressed={chosen.includes(t)} onClick={()=>change(t)}>#{t}</button>)}</div>
    <div class="city-choice"><label><MapPin size={16}/><select aria-label="标注城市" value={city} onChange={e=>setCity(e.currentTarget.value)}>
      <option value="">不标注城市</option>{cities.map(c=><option>{c}</option>)}
    </select></label><small>{city?'所选城市将显示在这条内容上':'手动选填，不定位'}</small></div>
  </section>
}

export function Discover(){
  const {state,showTag,view,open}=useApp()
  return <section class="discover" aria-label="发现动态">
    <button class={'city-btn '+(view.city?'active':'')} onClick={()=>open('city')} aria-label="同城" aria-describedby="city-scope">
      <MapPin size={16}/>{view.city||'同城'}<ChevronDown size={13}/>
    </button>
    <span id="city-scope" hidden>{view.city||'不限城市'}</span>
    <div class="tag-rail">{recentTags(state).map(t=><button class={state.tracked.includes(t)?'tracked':''} onClick={()=>showTag(t)}>#{t}</button>)}</div>
    <button class="tag-more" onClick={()=>open('tags')} aria-label="标签广场"><Tags size={16}/>标签</button>
  </section>
}

export function DiscoverDialog({cityMode}){
  const {state,view,list,showTag,change,close}=useApp()
  const [search,setSearch]=useState('')
  const filter=s=>s.toLowerCase().includes(search.trim().replace(/^[#＃]/,'').toLowerCase())
  const counts=new Map()
  for(const p of list){
    if(cityMode&&p.kind!=='post')continue
    for(const key of cityMode?[p.city]:tagsOf(p))if(key)counts.set(key,(counts.get(key)||0)+1)
  }
  const terms=cityMode?cities:[...counts.keys()].sort((a,b)=>counts.get(b)-counts.get(a))
  const items=terms.filter(filter)
  function select(city){change({city});close();window.scrollTo(0,0)}
  const label=cityMode?'同城':'标签广场'
  return <Modal title={label} cls="picker-discover">
    <div class="modal-body stack">
      <p>{cityMode?'仅筛选已标注城市的动态。无需定位，选项不会带到发帖页。':'点标签看相关内容。关注后会排到广场标签栏前面。'}</p>
      <input class="field" type="search" value={search} aria-label={cityMode?'搜索城市':'搜索标签'} placeholder={cityMode?'输入城市名':'搜索标签'} onInput={e=>setSearch(e.currentTarget.value)}/>
      {cityMode?<button class="secondary" aria-pressed={!view.city} onClick={()=>select('')}>不限城市</button>:
        state.tracked.length>0&&<><h3>我关注的</h3><div class="tag-choices">{state.tracked.map(t=><button onClick={()=>showTag(t)}>#{t}</button>)}</div></>}
      <div class={'term-grid '+(cityMode?'cities':'')}>
        {items.map(t=><button aria-pressed={cityMode?view.city===t:state.tracked.includes(t)} onClick={()=>cityMode?select(t):showTag(t)}>
          <span>{cityMode?'':'# '}{t}</span><small>{counts.get(t)||0}</small>
        </button>)}
      </div>
      {!items.length&&<p>未找到匹配项。</p>}
    </div>
  </Modal>
}

export function TagTitle(){
  const {state,view:{tag},open,list,back,update}=useApp()
  const saved=state.tracked.includes(tag)
  const count=list.filter(p=>tagsOf(p).includes(tag)).length
  return <section class="panel tag-title">
    <button class="circle" onClick={back} aria-label="返回"><ArrowLeft size={21}/></button>
    <div><h1>#{tag}</h1><small>{count} 条相关内容</small></div>
    <button aria-pressed={saved} class={saved?'secondary':'primary'} onClick={()=>update(followTag(state,tag),saved?'已取消关注标签':'已添加到广场标签栏')}>
      {saved?<Check size={16}/>:<Plus size={16}/>}{saved?'已关注标签':'关注标签'}
    </button>
    <button class="circle" title="带标签发布" aria-label="带标签发布" onClick={()=>open('compose',{kind:'post',topic:tag})}><PenLine size={20}/></button>
  </section>
}
