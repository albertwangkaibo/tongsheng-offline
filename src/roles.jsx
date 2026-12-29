import {useState} from 'preact/hooks'
import {Search,Check,BriefcaseBusiness,ChevronDown,X} from 'lucide-preact'
import {Modal,useApp} from './shared.jsx'
import {occupationGroups,roles,matchesRole} from './model.js'

function Picker({value,onChange,filter,close}){
  const [q,setQ]=useState('')
  const option=role=><button type="button" key={role} aria-pressed={value===role}
    onClick={()=>{onChange(role);close()}}>
    {value===role&&<Check size={15}/>}{role||(filter?'全部身份':'不标注身份')}
  </button>
  return <Modal title={filter?'按身份筛选':'选择身份'} cls="role-picker" onClose={close}>
    <div class="picker-head">
      <label><Search size={18}/><input value={q} aria-label="搜索职业或身份" placeholder="搜索职业或身份"
        onInput={e=>setQ(e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}}/></label>
      <div class="role-options">{option('')}<small>{filter?roles.length+' 种身份可选':'选填，仅显示在本条内容上'}</small></div>
    </div>
    <div class="role-groups">
      {Object.entries(occupationGroups).map(([title,group])=>{
        const visible=group.filter(role=>matchesRole(role,q))
        return visible.length>0&&<section key={title}><h3>{title}</h3><div class="role-options">{visible.map(option)}</div></section>
      })}
      {!roles.some(role=>matchesRole(role,q))&&<p class="muted-text">未找到匹配的身份，试试其他关键词。</p>}
    </div>
  </Modal>
}
export function RolePicker({value,onChange,filter=false}){
  const [show,setShow]=useState(false)
  return <>
    <button aria-label={filter?'按身份筛选':'选择身份'} type="button" class={'role-trigger '+(value?'active':'')+(filter?' filter-role':'')}
      onClick={()=>setShow(true)}><BriefcaseBusiness size={filter?17:15}/>{filter?'看同行':value||'不标注身份'}<ChevronDown size={14}/></button>
    {show&&<Picker value={value} filter={filter} onChange={onChange} close={()=>setShow(false)}/>}
  </>
}
export function ActiveRole(){
  const {view,change}=useApp()
  if(!view.role)return null
  return <div class="active-role">
    <button class="chip-clear" aria-label="清除身份筛选" onClick={()=>change({role:''})}>{view.role}<X size={15}/></button>
    <span>只看该身份的动态</span>
  </div>
}
