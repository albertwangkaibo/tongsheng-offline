import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {test,after} from 'node:test'

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
after(()=>browser.close())
const click=(el,name)=>el.getByRole('button',{name,exact:true}).first().click()
const openPage=async t=>{
  const page=await browser.newPage({offline:true})
  t.after(()=>page.close())
  page.setDefaultTimeout(2500)
  await page.goto(pathToFileURL(resolve('index.html')).href)
  return [page,page.locator('dialog[open]').last()]
}
test('opening and closing a full image preserves a reply draft',async t=>{
  const [page,dialog]=await openPage(t)
  await click(page,'查看讨论')
  await dialog.locator('textarea').fill('尚未发送的文字')
  await click(dialog,'查看大图')
  await dialog.locator('img[alt="动态配图大图"]').waitFor()
  await click(dialog,'关闭')
  assert.equal(await dialog.locator('textarea').inputValue(),'尚未发送的文字')
})
test('even immediate submit only saves the redacted image pixels',async t=>{
  const [page,dialog]=await openPage(t)
  await click(page,'发布动态')
  await dialog.locator('textarea').fill('遮挡测试')
  await dialog.locator('[type=file]').setInputFiles('src/assets/rider.webp')
  await dialog.locator('canvas').waitFor()
  const box=await dialog.locator('canvas').boundingBox()
  await page.mouse.move(box.x+10,box.y+12)
  await page.mouse.down()
  await page.mouse.move(box.x+120,box.y+85)
  await page.evaluate(()=>{
    document.addEventListener('pointerup',()=>document.querySelector('dialog form').requestSubmit(),{once:true})
  })
  await page.mouse.up()
  await page.locator('article').first().getByText('遮挡测试').waitFor()
  await page.reload()
  const pixel=await page.locator('article').first().locator('img').evaluate(async img=>{
    await img.decode()
    const canvas=document.createElement('canvas')
    const ctx=canvas.getContext('2d')
    ctx.drawImage(img,0,0)
    return Array.from(ctx.getImageData(155,122,1,1).data)
  })
  const expected=[28,30,33,255]
  assert.ok(expected.every((v,i)=>Math.abs(v-pixel[i])<5),'Masked pixel was '+pixel.join(','))
})
test('completed activities allow removing an existing signup',async t=>{
  const [page]=await openPage(t)
  await click(page,'互助活动')
  await click(page,'报名参加')
  await page.clock.setFixedTime(new Date(Date.now()+86400000*4))
  await page.reload()
  await click(page,'互助活动')
  await click(page,'已报名')
  await click(page,'取消报名')
  assert.equal(await page.locator('article').count(),0)
})
