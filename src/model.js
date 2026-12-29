export const KEY = 'tongsheng.offline.v1'
const validTime=t=>Number.isFinite(t)&&Math.abs(t)<=8640000000000000
const lists = ['saved','liked','joined','following','hidden','tracked','accepted']
const kinds = ['post','case','event','motion']
export const occupationGroups = {
  '出行与配送':['网约车司机','代驾','出租车司机','货车司机','外卖骑手','快递员'],
  '制造与建设':['工厂工人','建筑工人','仓库分拣员','维修工','装修工'],
  '餐饮与零售':['餐饮服务员','后厨帮工','便利店员','商超理货员'],
  '城市服务与照护':['环卫工人','保洁员','保安','家政工','护工','育儿嫂'],
  '数字与平台工作':['数据标注员','内容审核员','网络客服','自由撰稿人'],
  '农务与其他状态':['农民','季节工','学生','灵活就业','求职中']
}
export const roles=Object.values(occupationGroups).flat()
const synonyms={
  '代驾':'代驾司机','求职中':'待业 失业 找工作','网约车司机':'网约司机 网约车师傅',
  '出租车司机':'出租司机 的哥 的姐','外卖骑手':'外卖员 送餐员','货车司机':'卡车司机 货运司机',
  '建筑工人':'工地 农民工','保洁员':'清洁工','保安':'门卫','学生':'实习生',
  '仓库分拣员':'物流分拣 仓储','灵活就业':'零工 自由职业','数据标注员':'AI标注 人工智能'
}
export function matchesRole(role,query){
  return [role,synonyms[role]].some(term=>term?.toLowerCase().includes(query.trim().toLowerCase()))
}
export const choices=['赞同','建议修改','不赞同']
export const viewpoints=['亲身经历','修改建议','不同意见']
export const categories = ['日常','求助','经验','讨论']
export const statuses = ['待核实','跟进中','已解决']
const aliases = ['山雀','稻子','云杉','小麦','海盐','青松','小满','春笋','榆钱','星火']
export const randomAlias = () => aliases[Math.floor(Math.random()*aliases.length)] + ' ' + Math.floor(1000+Math.random()*9000)
export const initial = (base=Date.now()) => ({
  version:1, base, alias:randomAlias(), posts:[], comments:[],
  saved:[], liked:[], joined:[], following:[], hidden:[], ballots:[], feedback:[],tracked:[],jobs:[],accepted:[]
})

function check(text) {
  const normalized=text.normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff()_—-]/gu,'')
  if (/1[3-9]\d{9}|0\d{9,11}|\d{17}[\dx]|\d{15}|[\w.+-]+@[\w.-]+\.\w+|(?:微信号?|微讯|vx|qq|电话|住址|家庭地址|身份证)(?:号|是|:|为)?[a-z0-9]{5,}|(?:姓名|住址|家庭地址|身份证|手机号)[:是为].+/i.test(normalized))
    throw Error('可能包含个人隐私，请删去电话、账号、证件号或详细住址。')
  if (/人肉搜索|开盒|公布.{0,3}(住址|手机号)|砍死|弄死|持刀报复|去捅|杀光/.test(normalized))
    throw Error('请描述事件和诉求，避免威胁、人肉搜索或针对他人。')
}
function field(value, label, limit, required=true) {
  const text = String(value ?? '').trim()
  if (required && !text) throw Error('请填写'+label+'。')
  check(text)
  if (text.length>limit) throw Error(label+'最多 '+limit+' 字。')
  return text
}
function newId(){
  return Array.from(crypto.getRandomValues(new Uint32Array(3)), n=>n.toString(36)).join('-')
}

export const feedbackTypes=['使用问题','功能建议','界面体验','其他']
export const feedbackAreas={home:'社区广场',motion:'工友议事',event:'互助活动',case:'事件公示',saved:'我的收藏',jobs:'互助任务',messages:'消息',tags:'标签广场',
  profile:'我的主页',search:'搜索与筛选',compose:'发布内容',privacy:'隐私与设置',other:'其他'}
const feedbackFormat='tongsheng-feedback-v1'
const badFile='请使用「同声」导出的反馈文件。'
export const maxFileBytes=4*1024*1024
const maxBatch=10000

// Whitelist the same six fields in both directions. Never serialize the whole app state.
function note({id,date,type,area,text,done}={}){
  if(typeof id!=='string'||!/^[a-z0-9]{1,7}(-[a-z0-9]{1,7}){2}$/.test(id)||
    typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||
    new Date(date).toISOString().slice(0,10)!==date||typeof done!=='boolean'||typeof text!=='string')throw Error(badFile)
  if(!feedbackTypes.includes(type))throw Error('请选择反馈类型。')
  if(!Object.values(feedbackAreas).includes(area))throw Error('请选择相关栏目。')
  return {id,date,type,area,text:field(text,'反馈内容',500),done}
}
export function addFeedback(s,draft){
  const now=new Date()
  const date=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  const entry=note({...draft,id:newId(),date,done:false})
  return {...s,feedback:[entry,...s.feedback]}
}
export function reviewFeedback(s,id,done){
  return {...s,feedback:s.feedback.map(n=>n.id===id?{...n,done}:n)}
}
export function deleteFeedback(s,id){
  return {...s,feedback:s.feedback.filter(n=>n.id!==id)}
}
export function packFeedback(items){
  const raw=JSON.stringify({format:feedbackFormat,items:items.map(note)},null,2)
  if(items.length>maxBatch||new Blob([raw]).size>maxFileBytes)
    throw Error('单个文件最多 4 MB、1 万条反馈。请筛选后分批导出。')
  return raw
}
export function mergeFeedback(s,raw){
  if(typeof raw!=='string'||raw.length>maxFileBytes)throw Error(badFile)
  let packet
  try{packet=JSON.parse(raw)}catch{throw Error(badFile)}
  if(packet?.format!==feedbackFormat||!Array.isArray(packet.items)||!packet.items.length||packet.items.length>maxBatch)throw Error(badFile)
  const known=new Set(s.feedback.map(n=>n.id))
  const added=[]
  for(const input of packet.items){
    if(!input)throw Error(badFile)
    const entry=note(input)
    if(known.has(entry.id))continue
    known.add(entry.id)
    added.push(entry)
  }
  return {...s,feedback:[...added,...s.feedback]}
}
export const cities='上海 广州 深圳 北京 杭州 成都 武汉 重庆 南京 苏州 西安 长沙 东莞 郑州 天津 青岛 宁波 厦门 佛山 合肥 南昌 福州 济南 大连 沈阳 哈尔滨 长春 无锡 昆明 贵阳 南宁 海口 石家庄 太原 呼和浩特 兰州 西宁 银川 乌鲁木齐 拉萨 香港 澳门 台北'.split(' ')
export function parseTags(input=''){
  const raw=field(input,'标签',100,false)
  const tags=[...new Set(raw.split(/[#＃\s,，、]+/).filter(Boolean))]
  if(tags.length>5)throw Error('最多添加 5 个标签。')
  return tags.map(tag=>field(tag,'每个标签',18))
}
export const tagsOf=p=>p.tags??(p.topic?[p.topic]:[])
export function followTag(s,tag){
  return toggle(s,'tracked',field(tag,'标签',18))
}
export const messageText=value=>field(value,'私信内容',500)
export const services={
  '表格制作':['张','制作空白排班、记工表，附一行示例。'],
  '简历排版':['页','用虚构经历设计一份简历模板。'],
  '文字校对':['页','校对公开的互助资料，标出错字与遗漏。'],
  '海报设计':['张','为线上读书会设计一张活动海报。'],
  '读书陪练':['次','一起读短文，轮流讲解自己的理解。'],
  '技能教学':['次','演示电子表格的排序、筛选和求和。']
}
export const sampleJobs=Object.keys(services).map((service,i)=>({
  id:'demo-job-'+i,author:['line','job','writer','intern','cafe','car'][i],service,
  quantity:[2,1,4,1,2,1][i],amount:[35,28,45,80,30,50][i],days:[3,1,3,7,7,1][i]
}))
function validJob(j){
  return j&&j.author==='me'&&typeof j.id==='string'&&typeof j.service==='string'&&Object.hasOwn(services,j.service)&&
    Number.isInteger(j.quantity)&&j.quantity>=1&&j.quantity<=10&&[1,3,7,14].includes(j.days)&&
    Number.isInteger(j.amount)&&j.amount>=1&&j.amount<=9999&&typeof j.closed==='boolean'
}
export function createJob(s,{service,amount,quantity,days}){
  const job={id:newId(),author:'me',service,amount:Number(amount),quantity,days,closed:false}
  if(!/^[1-9]\d{0,3}$/.test(String(amount))||!validJob(job))throw Error('请选择任务和数量，报价填写 1 到 9999 的整数。')
  return {...s,jobs:[job,...s.jobs]}
}
export function jobAction(s,id,action){
  if(sampleJobs.some(j=>j.id===id)&&['accept','withdraw'].includes(action)){
    return s.accepted.includes(id)===(action==='accept')?s:toggle(s,'accepted',id)
  }
  if(!s.jobs.some(j=>j.id===id)||!['close','reopen','delete'].includes(action))throw Error('这项操作不可用。')
  if(action==='delete')return {...s,jobs:s.jobs.filter(j=>j.id!==id)}
  return {...s,jobs:s.jobs.map(j=>j.id===id?{...j,closed:action==='close'}:j)}
}
function withRole(entry,role){
  if(!role)return entry
  if(!roles.includes(role))throw Error('请选择列表中的身份，或不显示身份。')
  return {...entry,role}
}
const imagePattern=/^data:image\/(webp|jpeg|png);base64,[a-z0-9+/]+=*$/i

export function publish(s,draft,now=Date.now()) {
  const {kind}=draft
  if (!kinds.includes(kind)) throw Error('请选择发布类型。')
  const tags=parseTags(draft.topic)
  const p={id:newId(),kind,author:'me',at:now,likes:0,saves:0,
    title:kind==='post'?'':field(draft.title,'标题',36),
    text:field(draft.text,'内容',800),
    tags,topic:tags[0]||''}
  if(draft.city){
    if(!cities.includes(draft.city))throw Error('请选择列表中的城市。')
    p.city=draft.city
  }
  if (kind==='post'){
    p.category=categories.includes(draft.category)?draft.category:categories[0]
    if(draft.image){
      if(!imagePattern.test(draft.image)) throw Error('图片格式不支持。')
      p.image=draft.image
    }
  } else if(kind==='case'){
    p.status=statuses[0]
  } else if(kind==='motion'){
    p.proposal=field(draft.proposal,'具体建议',240)
  } else {
    if(!validTime(draft.start)||draft.start<=now) throw Error('请选择未来的活动时间。')
    p.start=draft.start
    p.count=0
  }
  return {...s, posts:[withRole(p,draft.role),...s.posts]}
}
export function reply(s,postId,content,viewpoint='',role='') {
  const comment={postId,id:newId(),text:field(content,'回复内容',400),author:'me',at:Date.now()}
  if(viewpoint){
    if(!viewpoints.includes(viewpoint))throw Error('请选择发言类型。')
    comment.viewpoint=viewpoint
  }
  return {...s,comments:[...s.comments,withRole(comment,role)]}
}
export function vote(s,p,choice){
  if(p.kind!=='motion')throw Error('请先打开议题。')
  if(choice!==''&&!choices.includes(choice))throw Error('请选择一种意见。')
  const ballots=s.ballots.filter(b=>b.postId!==p.id)
  if(choice)ballots.push({postId:p.id,choice})
  return {...s,ballots}
}
export function tally(s,p){
  const mine=s.ballots.find(b=>b.postId===p.id)?.choice||''
  // Sample counts belong only to the fictional scenarios, never to local proposals.
  const counts=choices.map((choice,i)=>(p.author==='me'?0:p.sampleVotes[i])+Number(choice===mine))
  return {mine,counts,total:counts.reduce((a,b)=>a+b,0)}
}
export function briefParts(s,p,comments){
  const {counts,total}=tally(s,p)
  const lines=['同声 · 议事简报',p.title,'本机离线演示 · '+(p.author==='me'?'个人提案':'含虚构示例')+' · 不代表集体决议',
    '问题',p.text,'建议',p.proposal,'表态汇总（'+total+'）',choices.map((c,i)=>c+' '+counts[i]).join('　')]
  for(const label of viewpoints){
    const notes=comments.filter(c=>c.postId===p.id&&c.viewpoint===label)
    lines.push(label,notes.map(c=>'• '+c.text).join('\n')||'暂无记录')
  }
  return lines
}
export function bulletin(s,p,comments){
  return briefParts(s,p,comments).join('\n\n')
}
export function toggle(s,key,id) {
  if (!lists.includes(key)) throw Error('未知操作。')
  return {...s,[key]:s[key].includes(id)?s[key].filter(x=>x!==id):[...s[key],id]}
}
export function register(s,p,yes,now=Date.now()){
  if (p.kind!=='event') throw Error('请选择活动。')
  if (yes&&p.start<=now) throw Error('报名已结束。')
  return s.joined.includes(p.id)===yes?s:toggle(s,'joined',p.id)
}
export function erase(s,id) {
  if(!s.posts.some(p=>p.id===id))return s
  const next={...s,posts:s.posts.filter(p=>p.id!==id),comments:s.comments.filter(c=>c.postId!==id),ballots:s.ballots.filter(b=>b.postId!==id)}
  for(const key of ['saved','liked','joined','hidden'])next[key]=s[key].filter(i=>i!==id)
  return next
}
export function select(s,list,{query='',category,sort,people={},role,city,tag}={}){
  const q=query.trim().replace(/^[#＃]/,'').toLowerCase()
  const score=p=>p.likes+Number(s.liked.includes(p.id))
  const occupation=p=>p.author==='me'?p.role:people[p.author]?.role
  return list.filter(p=> !s.hidden.includes(p.id)
    && (!city||p.city===city)&&(!tag||tagsOf(p).includes(tag))
    && (!role||occupation(p)===role)
    && (!category||p.category===category)
    && (sort!=='following'||s.following.includes(p.author))
    && (!q||matchesRole(occupation(p),q)||[...tagsOf(p),p.title,p.text,p.proposal,p.category,p.city,p.author==='me'?undefined:people[p.author]?.name].some(t=>t?.toLowerCase().includes(q)))
  ).sort((a,b)=>sort==='event'?a.start-b.start:sort==='hot'?score(b)-score(a)||b.at-a.at:b.at-a.at)
}
function validEntry(p){
  return p && p.author==='me' && typeof p.id==='string' && typeof p.text==='string' && validTime(p.at)
    && (p.role===undefined||roles.includes(p.role))
}
function validate(s) {
  return s?.version===1&&validTime(s.base)&&Math.abs(s.base)<8600000000000000&&typeof s.alias==='string'&&
    lists.every(k=>Array.isArray(s[k])&&s[k].every(id=>typeof id==='string'))&&
    s.tracked.every(t=>t.length>0&&t.length<=18)&&Array.isArray(s.jobs)&&s.jobs.every(validJob)&&
    Array.isArray(s.ballots)&&s.ballots.every(b=>b&&typeof b.postId==='string'&&choices.includes(b.choice))&&
    new Set(s.ballots.map(b=>b.postId)).size===s.ballots.length&&
    Array.isArray(s.posts)&&s.posts.every(p=> validEntry(p)&&kinds.includes(p.kind)&&
      (p.city===undefined||cities.includes(p.city))&&
      (p.tags===undefined||Array.isArray(p.tags)&&p.tags.length<=5&&p.tags.every(t=>typeof t==='string'&&t.length>0&&t.length<=18))&&
      typeof p.topic==='string'&&typeof p.title==='string'&&Number.isFinite(p.likes)&&Number.isFinite(p.saves)&&
      (p.kind==='post'?categories.includes(p.category):p.category===undefined)&&
      (p.kind==='motion'?typeof p.proposal==='string'&&p.proposal.length>0:p.proposal===undefined)&&
      (p.kind!=='event'||validTime(p.start)&&Number.isFinite(p.count))&&
      (p.kind!=='case'||statuses.includes(p.status))&&(!p.image||imagePattern.test(p.image)))&&
    Array.isArray(s.comments)&&s.comments.every(c=>validEntry(c)&&typeof c.postId==='string'&&
      (c.viewpoint===undefined||viewpoints.includes(c.viewpoint)))
}
export function read(storage) {
  try {
    const raw=(storage??window.localStorage).getItem(KEY)
    if(raw==null)return {state:initial(),warning:'',raw:null}
    const state=JSON.parse(raw)
    if(state.version===1&&state.ballots===undefined)state.ballots=[]
    if(state.version===1&&state.feedback===undefined)state.feedback=[]
    for(const key of ['tracked','jobs','accepted'])if(state.version===1&&state[key]===undefined)state[key]=[]
    if(!validate(state)) throw Error()
    state.feedback=state.feedback.map(note)
    return {state,warning:'',raw}
  } catch {
    return {state:initial(),warning:'无法读取浏览器存储。本次改动仅在此页面有效。'}
  }
}
export function write(storage,state) {
  const raw=JSON.stringify(state)
  const target=storage??window.localStorage
  target.setItem(KEY,raw)
  return raw
}
export function clear(storage) {
  const target=storage??window.localStorage
  target.removeItem(KEY)
}
