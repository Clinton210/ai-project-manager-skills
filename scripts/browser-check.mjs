// Optional end-to-end tests. See CONTRIBUTING.md. All inputs are fictional.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const file = path => new URL('../' + path, import.meta.url)
const app = 'AI-Project-Manager-Skills.html'
const files = ['index.html',app,'ai-project-manager-skills.zip']
const server = createServer((req,res)=>{
  const path = req.url.slice(1)
  if (!files.includes(path)) { res.writeHead(404).end(); return }
  res.writeHead(200,{'Content-Type':path.endsWith('zip')?'application/zip':'text/html; charset=utf-8'})
  res.end(readFileSync(file('docs/'+path)))
})
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH, headless:true})
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const site = 'http://127.0.0.1:' + server.address().port + '/'
  const context = await browser.newContext({acceptDownloads:true})
  await context.addInitScript(() => {
    // Keep tests away from the device clipboard.
    let value = ''
    Object.defineProperty(navigator, 'clipboard', {value:{
      async writeText(text) { value = text },
      async readText() { return value }
    }})
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  const errors=[], network=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('request',req=>{ if(!req.url().startsWith('file:') && !req.url().startsWith('blob:')) network.push(req.url()) })
  const sel = s=>page.locator(s)
  const click = s=>sel(s).click()
  const byText = text=>page.getByRole('button',{name:text,exact:true})
  const download = async button=>{
    const event=page.waitForEvent('download')
    await button.click()
    const data=await event
    return readFileSync(await data.path())
  }
  const checkWidth = async () => assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
  await page.goto(site+'index.html')
  for (const n of [2,3,1]) {
    await click('.next')
    assert.equal(await sel('#page').innerText(),n+' / 3')
  }
  for (const prompt of ['review','rehearse','compare','kickoff']) {
    const canonical=readFileSync(file('prompts/'+prompt+'.md'),'utf8')
    await sel('[data-read="'+prompt+'"]').first().click()
    assert.equal(await sel('#prompt-body').textContent(),canonical)
    assert.equal((await download(sel('#save'))).toString(),canonical)
    await click('#copy-open')
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),canonical)
  }
  for(const name of files.slice(1)) {
    assert.deepEqual(await download(sel('a[download][href="'+name+'"]')), readFileSync(file('docs/'+name)))
  }
  await page.goto(site+app)
  assert.ok(await sel('#online').isVisible())
  assert.ok(!await sel('#source').isVisible())
  assert.ok(network.every(url=>url.startsWith(site)))
  network.length=0
  await context.setOffline(true)
  await page.goto(file('docs/'+app).href)
  assert.ok(await sel('#source').isVisible())
  await click('#analyse')
  assert.match(await sel('#error').innerText(),/Paste/)
  await click('#demo')
  assert.equal(await sel('#profile .panel').count(),6)
  assert.equal(await sel('#count').innerText(),'5')
  await click('[data-panel="replay"]')
  await sel('#replay .practice').first().waitFor()
  await sel('#replay .citation').first().click()
  assert.match(await sel('.transcript.focus').innerText(),/Should I also/)
  await click('#close')
  await byText('Hide this match').first().click()
  assert.equal(await sel('#count').innerText(),'4')
  await byText('Restore hidden matches (1)').click()
  assert.equal(await sel('#count').innerText(),'5')
  await click('#train')
  for (const key of ['steer','scope','verify','close','goal','plan']) {
    await sel('#exercise').selectOption(key)
    assert.equal(await sel('.choice').count(),3)
    for (let i=0;i<3;i++) {
      await sel('.choice').nth(i).click()
      assert.ok((await sel('.feedback').innerText()).length>25)
    }
  }
  await click('#reset')
  const project='User: It must show PRIVATE_MARKER <img src=x>.\nAI: Same error. Try another?\nUser: Try again.\nAI: PRIVATE_RESULT'
  await sel('#source').fill(project)
  await click('#analyse')
  assert.ok((await sel('#profile').innerText()).includes('PRIVATE_MARKER'))
  assert.equal(await sel('img').count(),0)
  await click('#export')
  const summary=(await download(byText('Save summary .md'))).toString()
  assert.doesNotMatch(summary,/PRIVATE_|Try another|T[0-9]/)
  const detailed=(await download(byText('Save report .md'))).toString()
  assert.match(detailed,/PRIVATE_MARKER/)
  await byText('Inspect full export').click()
  const packet=(await download(byText('Save private transcript + prompt .txt'))).toString()
  assert.match(packet,/PRIVATE_RESULT/)
  assert.equal(packet.trim().split('\n').filter(x=>x.startsWith('{"id":')).length,4)
  await click('#close')
  await click('#reset')
  assert.doesNotMatch(await sel('main').textContent(),/PRIVATE_/)
  assert.equal(await sel('#source').inputValue(),'')
  const archive = ['FIRST','SECOND'].map(title=>({title,messages:[{role:'user',content:'It must show '+title},{role:'assistant',content:'done'}]}))
  await sel('#file').setInputFiles({name:'chats.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(archive))})
  await sel('#conversation').waitFor()
  await click('#analyse')
  assert.match(await sel('#error').innerText(),/Pick one/)
  await sel('#conversation').selectOption('1')
  await click('#analyse')
  assert.match(await sel('#profile').innerText(),/SECOND/)
  assert.doesNotMatch((await downloadAfterOpen()).toString(),/FIRST/)
  async function downloadAfterOpen() {
    await click('#export')
    const data=await download(byText('Save report .md'))
    await click('#close')
    return data
  }
  await click('#reset')
  await sel('#file').setInputFiles(fileURLToPath(file('examples/invoices.txt')))
  await sel('#conversation').waitFor()
  await click('#analyse')
  await sel('#profile').waitFor()
  assert.equal(await sel('#profile .panel').count(),6)
  for (const width of [320,390,768,1024,1440]) {
    await page.setViewportSize({width,height:850})
    for (const p of ['profile','replay','practice']) {
      await click('[data-panel="'+p+'"]')
      await checkWidth()
    }
    await page.goto(file('docs/index.html').href)
    await checkWidth()
    await page.goto(file('docs/'+app).href)
    await checkWidth()
    await click('#demo')
  }
  assert.deepEqual(network,[])
  assert.deepEqual(errors,[])
  console.log('Passed site, offline isolation, dialogue, downloads, practice and viewport checks.')
} finally {
  server.close()
  await browser.close()
}
