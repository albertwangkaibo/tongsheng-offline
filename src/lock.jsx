import {useState,useEffect} from 'preact/hooks'
import {LockKeyhole,ShieldCheck} from 'lucide-preact'
import {Modal,useApp} from './shared.jsx'
import {KEY,clear} from './model.js'
import {unlock} from './vault.js'
import logo from './assets/logo.svg'

export function LockScreen({raw,restart}){
  const [password,setPassword]=useState('')
  const [error,fail]=useState('')
  const [busy,setBusy]=useState(false)
  const [erase,ask]=useState(false)
  const [confirm,setConfirm]=useState('')
  useEffect(()=>{
    function refresh(e){if(!e.key||e.key===KEY)restart()}
    window.addEventListener('storage',refresh)
    return ()=>window.removeEventListener('storage',refresh)
  },[])
  async function submit(e){
    e.preventDefault()
    if(busy)return
    setBusy(true)
    try{
      if(erase){
        if(confirm!=='清除')return
        if(window.localStorage.getItem(KEY)===raw)clear()
        restart()
      }else{
        const session=await unlock(raw,password)
        if(window.localStorage.getItem(KEY)!==raw)restart()
        else restart(session)
      }
    }catch{fail(erase?'无法清除，请检查浏览器权限。':'密码不正确，或本机加密记录无法读取。');setPassword('')}
    finally{setBusy(false)}
  }
  return <main class="lock-page"><form class="panel stack" onSubmit={submit}>
    <h1><img src={logo} width="40" alt=""/>同声</h1>
    <h2>{erase?'放弃本机加密记录':'本机记录已锁定'}</h2>
    {erase?<><p>此操作会永久移除本机的帖子、图片、反馈和互动记录，无法恢复。请输入「清除」确认。</p>
      <input class="field" aria-label="输入清除" value={confirm} onInput={e=>setConfirm(e.currentTarget.value)}/></>:<>
      <p>请输入本机加密密码。密码只用于当前设备上的记录。</p>
      <input type="password" required autoComplete="off" class="field" aria-label="本机密码" placeholder="本机密码" value={password} onInput={e=>setPassword(e.currentTarget.value)}/></>}
    {error&&<span class="problem" role="alert">{error}</span>}
    <button class="primary" disabled={busy||(erase?confirm!=='清除':!password)}><LockKeyhole size={17}/>{erase?'永久清除':busy?'正在解锁…':'解锁'}</button>
    <button class="sub" type="button" disabled={busy} onClick={()=>{setPassword('');setConfirm('');fail('');ask(!erase)}}>{erase?'返回解锁':'忘记密码？重置本机数据'}</button>
  </form></main>
}

export function VaultSettings(){
  const {encrypted,changeVault,warning,lock}=useApp()
  const [password,setPassword]=useState('')
  const [again,setAgain]=useState('')
  const [error,fail]=useState('')
  const [busy,setBusy]=useState(false)
  async function submit(e){
    e.preventDefault()
    if(busy)return
    if(!encrypted){
      if(password.trim().length<12){fail('请使用至少 12 个字符的独立长密码。');return}
      if(password!==again){fail('两次输入的密码不一致。');return}
    }
    setBusy(true)
    try{await changeVault(password)}
    catch(err){fail(err.message)}
    finally{setBusy(false)}
  }
  return <Modal title="本机加密" cls="vault-settings" onClose={busy?()=>{}:undefined}>
    <form class="modal-body stack" onSubmit={submit}>
      <h3><ShieldCheck size={21}/> {encrypted?'本机记录已加密':'给本机记录加一道密码'}</h3>
      <p>加密范围包括帖子、图片、反馈、任务和互动记录。开启后刷新需解锁。密码无法找回，请妥善保管。</p>
      <p>只保护当前浏览器里保存的记录。已解锁的页面、另存的文件、剪贴板和旧副本不在保护范围内。请勿输入真实个人信息。</p>
      {warning?<div class="problem">目前无法使用本机存储，不能启用加密。</div>:<>
        {encrypted&&<><button type="button" class="primary" disabled={busy} onClick={()=>lock()}>立即锁定</button>
          <div class="notice">关闭加密会将当前记录以明文保存。输入密码确认关闭。</div></>}
        <input type="password" class="field" autoComplete="off" aria-label="本机密码" placeholder={encrypted?'当前密码':'设置本机密码，至少 12 个字符'} value={password} onInput={e=>setPassword(e.currentTarget.value)} required/>
        {!encrypted&&<input type="password" class="field" autoComplete="off" aria-label="确认密码" placeholder="再次输入密码" value={again} onInput={e=>setAgain(e.currentTarget.value)} required/>}
        {error&&<span class="problem" role="alert">{error}</span>}
        <button disabled={busy} class={encrypted?'secondary':'primary'}>{busy?'正在处理…':encrypted?'关闭加密，改用明文保存':'加密并锁定'}</button>
        <small>切换加密或锁定会结束当前页面的模拟私信，未保存的内容也会关闭。</small>
      </>}
    </form>
  </Modal>
}
