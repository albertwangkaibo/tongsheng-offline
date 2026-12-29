import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const url=pathToFileURL(resolve('index.html')).href
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
await mkdir('.qa',{recursive:true})
const errors=[]
async function run(width,height){
  const page=await browser.newPage({viewport:{width,height},offline:true,locale:'zh-CN'})
  page.setDefaultTimeout(3200)
  page.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==url)errors.push(r.url().slice(0,50))})
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  const dialog=page.locator('dialog[open]').last()
  const brief=page.getByRole('dialog',{name:'议事简报',exact:true})
  const btn=(name,area=page)=>area.getByRole('button',{name,exact:true}).first()
  const click=(name,area)=>btn(name,area).click()
  const cards=page.locator('article')
  const first=cards.first()
  const snap=async name=>{
    await page.screenshot({path:'.qa/assembly-'+width+'-'+name+'.png',animations:'disabled'})
    const fits=await page.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].every(el=>el.scrollWidth<=el.clientWidth+1))
    assert.ok(fits,'overflow: '+name+' '+width)
  }
  try{
    await page.goto(url)
    await click('按身份筛选')
    await snap('roles')
    await dialog.getByPlaceholder('搜索职业或身份').fill('代驾司机')
    await click('代驾',dialog)
    assert.equal(await cards.count(),1)
    await first.getByText('折叠车小叶').waitFor()
    await click('查看相关议题',first)
    await dialog.getByText('等单和返程，能不能单独记一笔？').waitFor()
    await click('关闭',dialog)
    await click('更多操作',first)
    await click('发起相关议题')
    assert.equal(await dialog.getByLabel('话题').inputValue(),'代驾返程')
    assert.equal(await dialog.getByLabel('内容',{exact:true}).inputValue(),'')
    await dialog.getByText('不标注身份').waitFor()
    await click('关闭',dialog)
    await click('筛选')
    await click('求助')
    assert.equal(await cards.count(),1)
    await click('清除身份筛选')
    assert.ok(await cards.count()>1)
    await click('发布动态')
    await click('选择身份',dialog)
    await click('网约车司机',dialog)
    await dialog.locator('textarea').fill('可搜索的司机体验记录')
    await click('发布',dialog)
    await first.getByText('网约车司机',{exact:true}).waitFor()
    await page.reload()
    await first.getByText('可搜索的司机体验记录').waitFor()
    await click('发布动态')
    await dialog.getByText('不标注身份').waitFor()
    await click('关闭',dialog)
    await click('工友议事')
    await snap('list')
    await click('参与议事',first)
    await dialog.getByText('48 人表态',{exact:true}).waitFor()
    await click('赞同',dialog)
    await dialog.getByText('49 人表态',{exact:true}).waitFor()
    await click('不赞同',dialog)
    assert.equal(await btn('不赞同',dialog).getAttribute('aria-pressed'),'true')
    await dialog.getByText('49 人表态',{exact:true}).waitFor()
    await click('不同意见',dialog)
    await dialog.getByRole('textbox').fill('需要保留手工核对的办法')
    await click('选择身份',dialog)
    await click('代驾',dialog)
    await click('发言',dialog)
    await dialog.getByText('需要保留手工核对的办法').waitFor()
    await snap('detail')
    await click('议事简报',dialog)
    await brief.getByText(/需要保留手工核对的办法/).waitFor()
    assert.ok(!(await brief.innerText()).includes('折叠车小叶'))
    assert.ok(!(await brief.innerText()).includes('代驾'))
    await snap('brief')
    await click('关闭',dialog)
    await click('关闭',dialog)
    await page.reload()
    await click('工友议事')
    await click('我参与的')
    assert.equal(await cards.count(),1)
    await click('参与议事',first)
    assert.equal(await btn('不赞同',dialog).getAttribute('aria-pressed'),'true')
    await click('撤回表态',dialog)
    await dialog.getByText('48 人表态',{exact:true}).waitFor()
    const groups=dialog.getByLabel('按身份查看发言')
    await groups.selectOption('代驾')
    assert.equal(await dialog.locator('.reply').count(),2)
    await click('议事简报',dialog)
    await brief.getByText(/私人行程/).waitFor()
    await page.emulateMedia({media:'print'})
    const printView=await page.evaluate(()=>{
      let result
      const original=window.print
      window.print=()=>{
        result={
          text:document.body.innerText,
          onlyBrief:getComputedStyle(document.querySelector('#app')).display==='none' &&
            getComputedStyle(document.querySelector('.print-area')).display==='block'
        }
      }
      document.querySelector('.brief-controls .primary').click()
      window.print=original
      return result
    })
    assert.ok(printView.onlyBrief)
    assert.match(printView.text,/手工核对/)
    assert.match(printView.text,/私人行程/)
    assert.doesNotMatch(printView.text,/折叠车小叶|代驾|工友发言|可搜索的司机/)
    await page.emulateMedia({media:'screen'})
    await click('关闭',dialog)
    await click('删除',dialog)
    await click('确认删除',dialog)
    await click('关闭',dialog)
    assert.equal(await cards.count(),0)
    await click('发起议题')
    await dialog.getByPlaceholder('议题标题').fill('空驶费用核对')
    await dialog.getByLabel('内容',{exact:true}).fill('回程有额外费用')
    await dialog.getByLabel('具体建议').fill('电话 13800138000')
    await click('发布',dialog)
    await dialog.getByText(/可能包含个人隐私/).waitFor()
    await dialog.getByLabel('具体建议').fill('每一单增加返程费用栏')
    await click('发布',dialog)
    await first.getByText('空驶费用核对').waitFor()
    await click('我发起的')
    assert.equal(await cards.count(),1)
    await click('参与议事',first)
    await dialog.getByText('0 人表态',{exact:true}).waitFor()
    await click('建议修改',dialog)
    await click('关闭',dialog)
    await click('更多操作',first)
    await click('删除议题')
    await click('确认删除',dialog)
    assert.equal(await cards.count(),0)
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('tongsheng.offline.v1')).ballots.length),0)
    console.log('Pass',width,'role picker and filtering, proposals, vote edits, classified replies, bulletin, local persistence and deletion')
  }catch(err){
    await page.screenshot({path:'.qa/assembly-error.png'})
    console.log(errors)
    throw err
  }finally{await page.close()}
}
try{
  await run(1440,940)
  await run(390,844)
  await run(320,690)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
