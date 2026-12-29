import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as m from '../src/model.js'

const now = new Date('2026-12-30T19:00:00').getTime()
const event = {kind:'event', title:'晚班工友交流会', text:'一起分享排班经验', start:now+3600000}
const draft = {kind:'post', topic:'工时记录', text:'  如何记加班？  ', category:'求助'}

test('only an actual message can be published and whitespace is trimmed', () => {
  const fresh = m.initial(now)
  assert.throws(()=>m.publish(fresh,{...draft,text:'   '}),/内容/)
  assert.throws(()=>m.publish(fresh,{...draft,text:'好'.repeat(801)}),/800/)
  const updated=m.publish(fresh,draft)
  assert.equal(updated.posts[0].text,'如何记加班？')
  assert.equal(updated.posts[0].author,'me')
  assert.equal(fresh.posts.length,0)
})
test('detect common personal identifiers in any field and replies, without flagging working hours', ()=>{
  for(const text of ['１３８ ００００-００００','user@example.org','微信：abcdef99','11000020000101000X','住址：甲街5号','电话 010-12345678']) {
    assert.throws(()=>m.publish(m.initial(now),{...draft,topic:text}), /隐私/)
    assert.throws(()=>m.reply(m.initial(now),'p1',text), /隐私/)
  }
  assert.doesNotThrow(()=>m.publish(m.initial(now),{...draft,text:'每周工作 48 小时，早 8 晚 6'}))
})
test('case entries require text and title, are marked as unverified, and contain no image', ()=>{
  const s=m.initial(now)
  const c={...draft,kind:'case',image:'data:image/png;base64,FAKE'}
  assert.throws(()=>m.publish(s,c),/标题/)
  const p=m.publish(s,{...c,title:'实习补贴未结清'}).posts[0]
  assert.equal(p.status,'待核实')
  assert.ok(!p.image)
})
test('untrusted image locations never become attachments',()=>{
  assert.throws(()=>m.publish(m.initial(now),{...draft,image:'https://invalid.test/test.jpg'}),/图片/)
})
test('registration is idempotent, cancellable and limited to future activities',()=>{
  const s=m.initial(now)
  assert.throws(()=>m.publish(s,{...event,start:now-1},now),/时间/)
  const added=m.publish(s,event,now), p=added.posts[0]
  const joined=m.register(added,p,true,now)
  assert.deepEqual(m.register(joined,p,true,now).joined,[p.id])
  assert.deepEqual(m.register(joined,p,false,now).joined,[])
  assert.throws(()=>m.register(added,p,true,p.start),/结束/)
  assert.throws(()=>m.register(added,{...p,kind:'post'},true,now),/活动/)
})
test('post deletion clears linked replies, reactions, and registrations, and keeps other threads',()=>{
  let s=m.publish(m.initial(now),event,now)
  const p=s.posts[0]
  s=m.reply(m.reply(s,p.id,'感兴趣'),'p1','谢谢')
  s=m.register(m.toggle(m.toggle(s,'saved',p.id),'liked',p.id),p,true,now)
  const next=m.erase(s,p.id)
  for (const key of ['liked','saved','joined','posts']) assert.deepEqual(next[key],[])
  assert.deepEqual(next.comments.map(c=>c.text),['谢谢'])
})
test('topic searches and filters work together and respect hidden items',()=>{
  const state=m.initial(now)
  const list=[{...draft,id:'1',author:'a',at:now,likes:10},{...draft,id:'2',author:'b',at:now+1,likes:5}]
  const find=(opts={},s=state)=>m.select(s,list,opts).map(p=>p.id)
  assert.deepEqual(find({query:'#工时'}),['2','1'])
  assert.deepEqual(find({sort:'hot'}),['1','2'])
  assert.deepEqual(find({sort:'following'},m.toggle(state,'following','a')),['1'])
  assert.deepEqual(find({category:'经验'}),[])
  assert.deepEqual(find({},m.toggle(state,'hidden','2')),['1'])
})
test('bad or inaccessible local storage returns safe fallback without throwing',()=>{
  for (const storage of [{getItem(){throw Error()}},{getItem(){return '{bad'}},{getItem(){return '{"version":1,"posts":[null]}'}}]){
    const {state,warning}=m.read(storage)
    assert.ok(warning)
    assert.deepEqual(state.posts,[])
  }
})
test('browser data round-trips and clear leaves unrelated storage keys untouched',()=>{
  const map=new Map([['other','other']])
  const storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
  const s=m.publish(m.initial(now),draft)
  m.write(storage,s)
  assert.deepEqual(m.read(storage).state,s)
  m.clear(storage)
  assert.deepEqual([...map.keys()],['other'])
})
test('out of range calendar data is quarantined before rendering a date block',()=>{
  const invalid=m.publish(m.initial(now),event,now)
  invalid.posts[0].start=9e15
  assert.ok(m.read({getItem:()=>JSON.stringify(invalid)}).warning)
})
test('unsearchable optional fields on stored activities are rejected',()=>{
  const invalid=m.publish(m.initial(now),event,now)
  invalid.posts[0].category=42
  assert.ok(m.read({getItem:()=>JSON.stringify(invalid)}).warning)
})
