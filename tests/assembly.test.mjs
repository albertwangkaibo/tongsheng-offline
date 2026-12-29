import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as m from '../src/model.js'
import {samplePeople,examples} from '../src/seed.js'

const now=Date.now()
const draft={kind:'motion',title:'怎么核对工时？',text:'返程也需要时间。',proposal:'把空驶单列。',role:'网约车司机'}
const s=m.initial(now)
const seed=examples(now)
const look=options=>m.select(s,seed.posts,{people:samplePeople,...options})
test('old records stay readable and new occupations are opt-in for each entry',()=>{
  const legacy={...s}
  delete legacy.ballots
  const read=m.read({getItem:()=>JSON.stringify(legacy)})
  assert.equal(read.warning,'')
  assert.deepEqual(read.state.ballots,[])
  const one=m.publish(read.state,{kind:'post',text:'示例',role:'代驾'})
  const two=m.publish(one,{kind:'post',text:'再试'})
  assert.equal(two.posts[1].role,'代驾')
  assert.ok(!two.posts[0].role)
  assert.throws(()=>m.publish(s,{...draft,role:'个人名字'}),/身份/)
})
test('all available identities have a sample story, including ride-hailing and designated drivers',()=>{
  assert.ok(m.roles.length>=24)
  for(const r of ['网约车司机','代驾','保洁员','数据标注员',...m.roles]){
    const rows=look({role:r}).filter(p=>p.kind==='post')
    assert.ok(rows.length>0,r)
    assert.ok(rows.every(p=>samplePeople[p.author].role===r))
  }
  assert.equal(new Set(seed.posts.map(p=>p.id)).size,seed.posts.length)
  assert.equal(seed.posts.find(p=>p.id==='p1').author,'rider')
  assert.ok(look({query:'代驾司机',role:'代驾'}).length)
  assert.ok(look({role:'代驾',category:'求助'}).length)
  assert.ok(look({role:'代驾',category:'经验'}).length===0)
  assert.ok(look({query:'失业'}).some(p=>p.author==='job'))
})
test('a proposal has a searchable concrete change and the same privacy validation as posts',()=>{
  assert.throws(()=>m.publish(s,{...draft,proposal:' '}),/建议/)
  assert.throws(()=>m.publish(s,{...draft,proposal:'联系 13800138000'}),/隐私/)
  const next=m.publish(s,draft)
  assert.equal(m.select(next,next.posts,{query:'空驶',role:'网约车司机'}).length,1)
  assert.equal(m.select(next,next.posts,{role:'代驾'}).length,0)
  assert.equal(m.select(next,next.posts,{query:'网约车司机'}).length,1)
})
test('one reversible vote per browser per issue, independent of alias, excludes ordinary posts',()=>{
  const p=seed.posts.find(p=>p.kind==='motion')
  const before=m.tally(s,p)
  const once=m.vote(s,p,'赞同')
  const twice=m.vote({...once,alias:'新化名'},p,'赞同')
  assert.equal(m.tally(twice,p).total,before.total+1)
  const changed=m.vote(twice,p,'不赞同')
  assert.deepEqual(m.tally(changed,p).counts,[before.counts[0],before.counts[1],before.counts[2]+1])
  assert.deepEqual(m.tally(m.vote(changed,p,''),p),before)
  assert.throws(()=>m.vote(s,seed.posts[0],'赞同'),/议题/)
  assert.throws(()=>m.vote(s,p,'其他'),/选择/)
})
test('the bulletin keeps opposing opinions, omits metadata and reflects deletions',()=>{
  let a=m.publish(s,draft)
  const p=a.posts[0]
  a=m.vote(a,p,'建议修改')
  a=m.reply(a,p.id,'有不同看法','不同意见','代驾')
  a=m.reply(a,p.id,'记录实际等候','修改建议')
  assert.throws(()=>m.reply(a,p.id,'13800138000','亲身经历'),/隐私/)
  const text=m.bulletin(a,p,a.comments)
  for(const included of ['有不同看法','不同意见','记录实际等候','建议修改 1','本机'])assert.ok(text.includes(included),included)
  for(const omitted of ['代驾','网约车司机',a.alias,p.id])assert.ok(!text.includes(omitted),omitted)
  const read=m.read({getItem:()=>JSON.stringify(a)})
  assert.deepEqual(read.state,a)
  const removed=m.erase(a,p.id)
  assert.deepEqual(removed.ballots,[])
  assert.deepEqual(removed.comments,[])
})
test('malformed ballots and unknown viewpoint tags never enter the saved discussion',()=>{
  assert.throws(()=>m.reply(s,'q1','想法','任意标签'),/发言/)
  for(const ballots of [[null],[{postId:'q1',choice:'A'}],Array(2).fill({postId:'q1',choice:'赞同'})]){
    assert.ok(m.read({getItem:()=>JSON.stringify({...s,ballots})}).warning)
  }
})
test('blank lines in testimony never get interpreted as headings',()=>{
  const state=m.publish(s,{...draft,text:'第一段\n\n第二段'})
  const p=state.posts[0]
  const notes=m.reply(state,p.id,'补充一\n\n补充二','不同意见')
  const [,,,question,text,proposed,body,...rest]=m.briefParts(notes,p,notes.comments)
  assert.deepEqual([question,text,proposed,body],['问题','第一段\n\n第二段','建议',draft.proposal])
  assert.deepEqual(rest.slice(-2),['不同意见','• 补充一\n\n补充二'])
})
