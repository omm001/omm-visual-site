// Exercise the built site at a project subpath. All GitHub API requests are
// intercepted in the test browser. No credential or live write is needed.
import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
import {once} from 'node:events'

const base='/omm-visual-site/'
const root=resolve('site')
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'}
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const filename=resolve(root,path.slice(base.length)+(path.endsWith('/')?'index.html':''))
 if(!path.startsWith(base)||!filename.startsWith(root+sep))return res.writeHead(404).end()
 try{
  const bytes=await readFile(filename)
  res.writeHead(200,{'Content-Type':types[extname(filename)]||'application/octet-stream','Access-Control-Allow-Origin':'*'})
  res.end(bytes)
 }catch{res.writeHead(404).end()}
})
const chrome=process.env.CHROME_PATH||['/usr/bin/google-chrome','/usr/bin/chromium'].find(p=>existsSync(p))
const browser=await chromium.launch({executablePath:chrome})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const home='http://127.0.0.1:'+server.address().port+base
const failures=[]
const page=await browser.newPage({viewport:{width:1366,height:820},reducedMotion:'reduce'})
page.setDefaultTimeout(20000)
page.on('pageerror',e=>failures.push(e.message))
page.on('console',msg=>{if(msg.type()==='error')failures.push(msg.text().slice(0,200))})
page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url())})
const portfolio=JSON.parse(await readFile('content/portfolio.json','utf8'))
let owner=false,writable=false,stale=false,head='a'.repeat(40),published,uploaded=0
const writes=[]
await page.route('https://api.github.com/**',async route=>{
 const req=route.request(),url=new URL(req.url()),prefix='/repos/omm001/omm-visual-site'
 const path=url.pathname.startsWith(prefix)?url.pathname.slice(prefix.length):url.pathname
 const reply=json=>route.fulfill({json})
 if(path==='/user')return reply({login:'omm001',id:owner?268298610:1})
 if(!owner)failures.push('Wrong user reached repository')
 if(path==='')return reply({id:1515606591,owner:{id:268298610},permissions:{push:writable}})
 if(path==='/git/ref/heads/main')return reply({object:{sha:stale?'b'.repeat(40):head}})
 if(path==='/contents/content/portfolio.json')return reply({content:Buffer.from(JSON.stringify(portfolio)).toString('base64')})
 if(path==='/git/commits/'+head)return reply({tree:{sha:'tree'}})
 const body=req.postDataJSON()
 writes.push(path)
 if(path==='/git/blobs'){
  uploaded++
  if(body.encoding!=='base64'||!body.content)failures.push('Missing upload')
  return reply({sha:'blob'})
 }
 if(path==='/git/trees'){
  published=JSON.parse(body.tree.find(row=>row.path==='content/portfolio.json').content)
  if(!body.tree.some(row=>row.path==='content'+published.copy.avatar&&row.sha==='blob'))failures.push('Missing artwork in tree')
  return reply({sha:'newtree'})
 }
 if(path==='/git/commits')return reply({sha:'c'.repeat(40)})
 if(path==='/git/refs/heads/main'){
  if(body.force!==false)failures.push('Expected a fast-forward update')
  head=body.sha
  return reply({object:{sha:head}})
 }
 failures.push('Unexpected API path '+path)
 return route.abort()
})
const click=s=>page.locator(s).first().click()
const has=async s=>await page.locator(s).first().isVisible()
try{
 await page.goto(home)
 await page.evaluate(()=>document.fonts.ready)
 assert.equal(await page.locator('a[href*="/admin"]').count(),0)
 for(const width of [320,375,390,768,1024,1366]){
  await page.setViewportSize({width,height:width===320?568:820})
  await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Horizontal overflow at '+width)
  if(width<=390&&await has('.switch')&&portfolio.copy.switchOne==='Designer'&&portfolio.copy.switchTwo==='Portfolio'){
   assert.ok(await page.locator('.switch button').first().evaluate(b=>b.offsetHeight<54),'Split switch labels')
   await click('.switch button:last-child')
   assert.equal(await page.locator('.word.active').innerText().then(s=>s.replace(/\s/g,'')),portfolio.copy.heroTwo.replace(/\s/g,''))
  }
 }
 if(await has('#work .stream [data-project]')){
  await click('#work .stream [data-project]')
  await page.locator('dialog[open] .viewer').waitFor()
  await page.keyboard.press('ArrowRight')
  await click('#close')
 }
 if(await has('.map-tabs button')){
  assert.equal(await page.locator('.map-tabs [aria-pressed=true]').count(),1)
  await page.locator('.map-tabs button').last().click()
  assert.equal(await page.locator('.postcard.chosen').count(),1)
 }
 if(await has('.service-line')){
  await page.locator('.service-line').last().click()
  assert.equal(await page.locator('.receipt h3').textContent(),await page.locator('.service-line').last().locator('span').textContent())
 }
 console.log('Public navigation, layout and project controls passed')
 await page.goto(home+'admin/')
 const login=async()=>{
  await page.fill('input[type=password]','github_pat_synthetic_fixture')
  await click('form button')
 }
 await login()
 await page.waitForFunction(()=>document.querySelector('#error')?.textContent.includes('Only @omm001'))
 assert.equal(await page.locator('#page').count(),0)
 assert.equal(await page.inputValue('input[type=password]'),'')
 owner=true
 await login()
 await page.waitForFunction(()=>document.querySelector('#error')?.textContent.includes('Repository access denied'))
 assert.equal(writes.length,0)
 writable=true
 await login()
 await page.locator('#page h1').waitFor()
 assert.equal(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]).includes('github_pat_')),false)
 await click('[data-to="General"]')
 await page.fill('[data-key="siteTitle"]','Studio draft')
 await click('#save')
 await page.fill('[data-key="siteTitle"]','Later change')
 await click('[data-to="History"]')
 await click('[data-do="restore:-1"]')
 await click('#confirm')
 await click('[data-to="General"]')
 assert.equal(await page.inputValue('[data-key="siteTitle"]'),'Studio draft')
 await click('[data-to="Home"]')
 await page.locator('[data-upload="avatar"]').setInputFiles('public/art/headshot.webp')
 await page.locator('img[src^="blob:"]').first().waitFor()
 await click('[data-to="Services"]')
 // Simulate a slow hero download. Preview must reach the edited section
 // while the rest of the portfolio is still loading.
 let releasePortrait
 const waiting=new Promise(resolve=>{releasePortrait=resolve})
 const portraitURL=new URL('.'+portfolio.copy.portrait,home).href
 const delayPortrait=async route=>{await waiting;await route.continue()}
 await page.route(portraitURL,delayPortrait)
 await click('#preview')
 const frame=page.frameLocator('#frame')
 await frame.locator('#portfolio-data').waitFor({state:'attached'})
 await frame.locator('body').evaluate(()=>document.fonts.ready)
 const checkSection=async()=>{
  if(await frame.locator('#services').isVisible()){
   await page.frames().at(-1).waitForFunction(()=>Math.abs(document.querySelector('#services').getBoundingClientRect().top)<3||scrollY+innerHeight>=document.documentElement.scrollHeight-1)
  }
 }
 try{await checkSection()}finally{
  releasePortrait()
  await page.unroute(portraitURL,delayPortrait)
 }
 await click('#narrow')
 assert.ok(await frame.locator('body').evaluate(()=>innerWidth<=390))
 await checkSection()
 await click('#wide')
 assert.ok(await frame.locator('body').evaluate(()=>innerWidth>=761))
 await checkSection()
 await frame.locator('.avatar img').evaluate(img=>{img.loading='eager';return img.decode()})
 assert.ok(await frame.locator('.avatar img').evaluate(img=>img.naturalWidth>0))
 if(await frame.locator('nav a').first().isVisible()){
  await frame.locator('nav a').first().click()
  assert.equal(await frame.locator('title').textContent(),'Studio draft')
 }
 await click('#dismiss')
 assert.equal(writes.length,0)
 stale=true
 await click('#publish')
 await click('#confirm')
 await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('changed since sign-in'))
 assert.equal(writes.length,0)
 stale=false
 await click('#publish')
 await click('#confirm')
 await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Committed'))
 assert.equal(published.copy.siteTitle,'Studio draft')
 assert.equal(uploaded,1)
 assert.deepEqual(writes,['/git/blobs','/git/trees','/git/commits','/git/refs/heads/main'])
 await click('#logout')
 await page.locator('input[type=password]').waitFor()
 assert.equal(await page.inputValue('input[type=password]'),'')
 console.log('Owner checks, draft restore, image preview, device sizes, stale edit protection and simulated publishing passed')
 assert.deepEqual(failures,[])
}finally{
 if(failures.length)console.error(failures)
 await browser.close()
 server.close()
}
