import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as m from '../src/model.js'
const draft={type:'功能建议',area:'工友议事',text:'  想在讨论里搜索关键词  '}
const base=m.initial()
test('existing local state gains an empty, separate feedback inbox without losing records',()=>{
  const legacy=m.publish(base,{kind:'post',text:'原有动态'})
  delete legacy.feedback
  const {state,warning}=m.read({getItem:()=>JSON.stringify(legacy)})
  assert.equal(warning,'')
  assert.equal(state.posts[0].text,'原有动态')
  assert.deepEqual(state.feedback,[])
})
test('reject empty, oversized or identifying reports and invalid fields',()=>{
  for(const text of ['   ','好'.repeat(501),'这是我的微信号：abcdef123','电话13800138000']){
    assert.throws(()=>m.addFeedback(base,{...draft,text}),/反馈|隐私|500/)
  }
  assert.throws(()=>m.addFeedback(base,{...draft,area:'张三'}),/栏目/)
  assert.throws(()=>m.addFeedback(base,{...draft,type:'隐藏类型'}),/类型/)
})
test('export only the selected notes and no state, occupations or identity fields',()=>{
  const posted=m.publish(base,{kind:'post',text:'秘密帖子',role:'代驾'})
  const a=m.addFeedback(posted,{...draft,text:'第二条不能导出'})
  const b=m.addFeedback(a,{...draft,author:base.alias,role:'网约车司机'})
  const file=m.packFeedback([b.feedback[0]])
  for(const hidden of ['第二条不能导出','秘密帖子','代驾','网约车司机',base.alias])assert.ok(!file.includes(hidden))
  const next=m.mergeFeedback(base,file)
  assert.equal(next.feedback.length,1)
  assert.equal(next.feedback[0].text,draft.text.trim())
  assert.equal(next.feedback[0].done,false)
  assert.equal(next.posts.length,0)
  assert.equal(b.posts.length,1)
})
test('imports are deduplicated without overwriting local progress, deletion leaves other reports intact',()=>{
  const added=m.addFeedback(base,draft)
  const id=added.feedback[0].id
  const done=m.reviewFeedback(added,id,true)
  const merged=m.mergeFeedback(done,m.packFeedback(added.feedback))
  assert.equal(merged.feedback.length,1)
  assert.ok(merged.feedback[0].done)
  assert.equal(m.reviewFeedback(merged,id,false).feedback[0].done,false)
  const saved=m.addFeedback(merged,{...draft,text:'其他建议'})
  const after=m.deleteFeedback(saved,id)
  assert.deepEqual(after.feedback.map(f=>f.text),['其他建议'])
  assert.deepEqual(m.read({getItem:()=>JSON.stringify(after)}).state,after)
})
test('malformed or oversized files do not partially populate the inbox',()=>{
  const state=m.addFeedback(base,draft)
  const valid=JSON.parse(m.packFeedback(state.feedback))
  const f=valid.items[0]
  assert.throws(()=>m.packFeedback(Array(3000).fill({...f,text:'好'.repeat(500)})),/分批导出/)
  const corrupt=items=>JSON.stringify({...valid,items})
  for(const raw of ['bad',JSON.stringify(state),'null',corrupt([f,{...f,text:'13800138000'}]),corrupt([null]),corrupt([f,{...f,date:'bad'}]),corrupt([{...f,id:'中文联系地址'}]),corrupt([{...f,done:'yes'}]),corrupt(Array(10001).fill(f))]){
    assert.throws(()=>m.mergeFeedback(base,raw))
  }
  assert.deepEqual(base.feedback,[])
})
