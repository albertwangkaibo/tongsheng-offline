import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir} from 'node:fs/promises'
await mkdir('.qa',{recursive:true})
const url=pathToFileURL(resolve('index.html')).href
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
const errors=[]
const button=(area,name)=>area.getByRole('button',{name,exact:true}).first()
const click=(area,name)=>button(area,name).click()
const dialog=page=>page.locator('dialog[open]').last()
async function openPage(context){
  const page=await context.newPage()
  page.setDefaultTimeout(2400)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',r=>{if(!r.url().startsWith('data:')&&r.url()!==url)errors.push('unexpected network request')})
  await page.goto(url)
  await page.locator('article').first().waitFor()
  return page
}
async function publish(page,text){
  await click(page,'发布动态')
  await dialog(page).locator('textarea').fill(text)
  await click(dialog(page),'发布')
  await page.locator('article').first().getByText(text).waitFor()
}
try{
  const context=await browser.newContext({offline:true})
  const page=await openPage(context)
  const total=await page.locator('article').count()
  assert.ok(total>=30)
  for(const width of [320,360,600,760,768,960,970,1080,1130,1280,1920]){
    await page.setViewportSize({width,height:800})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page overflow at '+width)
    await page.screenshot({path:'.qa/size-'+width+'.png'})
  }
  await click(page,'筛选')
  await click(page,'经验')
  const experiences=page.locator('article')
  assert.ok(await experiences.count()>=3)
  assert.ok((await experiences.locator('.who small').allTextContents()).every(t=>t.endsWith('经验')))
  await click(page,'筛选')
  await click(page,'全部分类')
  await click(page.locator('article').first(),'更多操作')
  await click(page,'隐藏此动态')
  assert.equal(await page.locator('article').count(),total-1)
  await click(page,'离线演示')
  await dialog(page).locator('summary').click()
  await click(dialog(page),'恢复')
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('article').count(),total)
  await page.keyboard.press('/')
  await page.locator('input[type="search"]:focus').waitFor()
  await page.keyboard.type('notfound')
  await page.keyboard.press('Enter')
  await page.getByText('没有找到相关内容').waitFor()
  await click(page,'返回')
  console.log('Responsive widths, filter, restore, keyboard navigation passed')

  const blocked=await browser.newContext({offline:true})
  await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('disabled')}}))
  const temp=await openPage(blocked)
  await temp.getByText(/无法读取浏览器存储/).waitFor()
  await publish(temp,'临时页面')
  await temp.reload()
  await temp.getByText('临时页面').waitFor({state:'detached'})
  console.log('Storage denied, visible warning and temporary session passed')

  await publish(page,'清理后不应回来')
  const copy=await openPage(context)
  await copy.getByText('清理后不应回来').waitFor()
  await page.bringToFront()
  await click(page,'离线演示')
  await click(dialog(page),'清除本机数据')
  await click(dialog(page),'确认清除')
  await copy.bringToFront()
  await copy.getByText('清理后不应回来').waitFor({state:'detached'})
  await click(copy.locator('article').first(),'点赞')
  await page.reload()
  assert.equal(await page.getByText('清理后不应回来').count(),0)
  await context.close()
  console.log('Data cleared across active tabs without resurrection')
  await temp.bringToFront()
  await click(temp,'离线演示')
  await click(dialog(temp),'清除本机数据')
  await click(dialog(temp),'确认清除')
  await temp.getByText(/仅清空当前页面/).waitFor()
  await blocked.close()
  console.log('Unable to clear local storage is distinguished from a page reset')
  assert.deepEqual(errors,[])
}finally{await browser.close()}
