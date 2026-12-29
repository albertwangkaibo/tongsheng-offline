import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as m from '../src/model.js'
import {examples} from '../src/seed.js'
const s=m.initial()
const draft={kind:'post',text:'这周的夜班',topic:'＃夜班 #轮班，记工 #夜班',city:'广州'}
test('labels, manual city choice, subscriptions and privacy operate independently',()=>{
  const next=m.publish(s,draft)
  const p=next.posts[0]
  assert.deepEqual(p.tags,['夜班','轮班','记工'])
  assert.equal(p.topic,'夜班')
  assert.equal(p.city,'广州')
  assert.equal(m.select(next,[p],{query:'记工',city:'广州'}).length,1)
  assert.equal(m.select(next,[p],{city:'上海'}).length,0)
  assert.equal(m.select(next,[p],{query:s.alias,people:{me:{name:s.alias}}}).length,0)
  assert.ok(!JSON.stringify(p).includes(s.alias))
  const tracked=m.followTag(next,'记工')
  assert.deepEqual(tracked.tracked,['记工'])
  assert.deepEqual(m.followTag(tracked,'记工').tracked,[])
  assert.deepEqual(m.read({getItem:()=>JSON.stringify(tracked)}).state,tracked)
  const plain=m.publish(next,{kind:'post',text:'普通动态'}).posts[0]
  assert.equal(plain.city,undefined)
  assert.equal(plain.role,undefined)
  assert.ok(examples(s.base).posts.some(p=>p.city==='广州'))
})
test('refuse identifying tags, excess tags and street addresses',()=>{
  for(const topic of ['#13800138000','#1 #2 #3 #4 #5 #6','字'.repeat(19),'abc@example.com'])assert.throws(()=>m.publish(s,{...draft,topic}))
  assert.throws(()=>m.publish(s,{...draft,city:'广州某路11号'}))
  assert.throws(()=>m.messageText('微信号：abcdef123'))
})
test('tasks are limited to preset services, quotes and reversible local progress',()=>{
  const job={service:'表格制作',amount:'45',days:3,quantity:2}
  const a=m.createJob(s,job)
  assert.equal(a.jobs[0].amount,45)
  assert.equal(a.jobs[0].author,'me')
  for(const invalid of [{amount:'0'},{amount:'-1'},{amount:'1.5'},{amount:'10000'},{service:'代实名举报'},{quantity:300},{days:0}]){
    assert.throws(()=>m.createJob(s,{...job,...invalid}))
  }
  const b=m.jobAction(a,a.jobs[0].id,'close')
  assert.equal(b.jobs[0].closed,true)
  assert.equal(m.jobAction(b,b.jobs[0].id,'delete').jobs.length,0)
  const c=m.jobAction(s,m.sampleJobs[0].id,'accept')
  assert.equal(c.accepted.length,1)
  assert.deepEqual(m.jobAction(c,m.sampleJobs[0].id,'withdraw').accepted,[])
  assert.throws(()=>m.jobAction(a,a.jobs[0].id,'accept'))
  assert.deepEqual(m.read({getItem:()=>JSON.stringify(c)}).state,c)
})
test('previous offline storage remains usable when new fields are absent',()=>{
  const old={...s}
  for(const k of ['tracked','jobs','accepted'])delete old[k]
  const result=m.read({getItem:()=>JSON.stringify(old)})
  assert.equal(result.warning,'')
  assert.deepEqual(result.state,s)
})
test('password vault has no plain text, uses a fresh IV and requires the original password',async()=>{
  const {createVault,seal,unlock}=await import('../src/vault.js')
  const vault=await createVault('test-password-example')
  const state=m.publish(s,draft)
  const packed=await seal(vault,state)
  assert.ok(!packed.includes(state.alias)&&!packed.includes(draft.text))
  assert.notEqual(packed,await seal(vault,state))
  const opened=await unlock(packed,'test-password-example')
  assert.deepEqual(opened.state,state)
  await assert.rejects(unlock(packed,'no such password'))
  await assert.rejects(unlock(packed.slice(0,-8),'test-password-example'))
})
