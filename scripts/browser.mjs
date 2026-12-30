// Exercise the built site at a project subpath. All GitHub API requests are
// intercepted in the test browser. No credential or live write is needed.
import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFile,writeFile,mkdir,mkdtemp,rm,symlink,cp} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {extname,resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
import {once} from 'node:events'

const base='/omm-visual-site/'
let root=resolve('site')
const {revision}=JSON.parse(await readFile(resolve(root,'version.json'),'utf8'))
const stage=await mkdtemp(resolve(tmpdir(),'portfolio-publish-'))
const types={'.json':'application/json','.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'}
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
const context=await browser.newContext({viewport:{width:1366,height:820},reducedMotion:'reduce'})
const page=await context.newPage()
page.setDefaultTimeout(20000)
page.on('pageerror',e=>failures.push(e.message))
page.on('console',msg=>{if(msg.type()==='error')failures.push(msg.text().slice(0,200))})
page.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url())})
const portfolio=JSON.parse(await readFile('content/portfolio.json','utf8'))
let owner=false,writable=false,stale=false,head=revision,published,uploaded=0,avatarBytes
let failed=false,runChecks=0,publicChecks=0
page.on('request',request=>{
 const url=new URL(request.url())
 if(url.pathname===base&&url.searchParams.has('check')){
  publicChecks++
  if(request.headers().authorization||url.search.includes('github_pat_'))failures.push('Private credentials on a public check')
 }
})
const writes=[]
await page.route('https://api.github.com/**',async route=>{
 const req=route.request(),url=new URL(req.url()),prefix='/repos/omm001/omm-visual-site'
 const path=url.pathname.startsWith(prefix)?url.pathname.slice(prefix.length):url.pathname
 const reply=json=>route.fulfill({json})
 if(path==='/user')return reply({login:'omm001',id:owner?268298610:1})
 if(!owner)failures.push('Wrong user reached repository')
 if(path==='')return reply({id:1515606591,owner:{id:268298610},permissions:{push:writable}})
 if(path==='/actions/workflows/deploy-pages.yml/runs'){
  runChecks++
  if(req.headers().authorization||url.searchParams.get('head_sha')!==head)failures.push('Invalid deployment check')
  return reply({workflow_runs:[{head_sha:head,status:failed?'completed':'in_progress',conclusion:failed?'failure':null}]})
 }
 if(path==='/git/ref/heads/main')return reply({object:{sha:stale?'b'.repeat(40):head}})
 if(path==='/contents/content/portfolio.json')return reply({content:Buffer.from(JSON.stringify(portfolio)).toString('base64')})
 if(path==='/git/commits/'+head)return reply({tree:{sha:'tree'}})
 const body=req.postDataJSON()
 writes.push(path)
 if(path==='/git/blobs'){
  uploaded++
  avatarBytes=Buffer.from(body.content,'base64')
  if(body.encoding!=='base64'||!body.content)failures.push('Missing upload')
  return reply({sha:'blob'})
 }
 if(path==='/git/trees'){
  published=JSON.parse(body.tree.find(row=>row.path==='content/portfolio.json').content)
  if(head===revision&&!body.tree.some(row=>row.path==='content'+published.copy.avatar&&row.sha==='blob'))failures.push('Missing artwork in tree')
  return reply({sha:'newtree'})
 }
 if(path==='/git/commits')return reply({sha:(head===revision?'c':'d').repeat(40)})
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
 assert.equal(await page.locator('meta[name="portfolio-revision"]').getAttribute('content'),revision)
 const selected=portfolio.projects.flatMap((p,i)=>p.featured?[i]:[])
 const publicData=JSON.parse(await page.locator('#portfolio-data').textContent())
 assert.deepEqual(await page.locator('.stream [data-project]').evaluateAll(nodes=>nodes.map(n=>+n.dataset.project)),selected)
 const mapped=publicData.visible.includes('atlas')?portfolio.projects.flatMap((p,i)=>p.pin&&p.country?[i]:[]):[]
 assert.deepEqual(publicData.atlas.flatMap(place=>place.ids).sort((a,b)=>a-b),mapped)
 console.log('Checked '+selected.length+' selected projects and '+mapped.length+' mapped projects against the saved settings')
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
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator('#detail-title').textContent(),portfolio.projects[selected.at(-1)].title)
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#detail-title').textContent(),portfolio.projects[selected[0]].title)
  await click('#close')
 }
 if(await has('#work [data-open="archive"]')){
  await click('#work [data-open="archive"]')
  assert.equal(await page.locator('.archive [data-project]').count(),portfolio.projects.length)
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
 const delivery=state=>page.locator('#publication[data-state="'+state+'"]').waitFor({state:'attached'})
 await delivery('live')
 assert.ok(publicChecks>0)
 assert.equal(await page.locator('.visit').getAttribute('href'),'../?v='+revision)
 assert.equal(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage]).includes('github_pat_')),false)
 await click('[data-to="General"]')
 await page.fill('[data-key="siteTitle"]','Studio draft')
 await click('#save')
 await page.waitForFunction(()=>document.querySelector('#status').textContent==='Tab draft')
 assert.equal(writes.length,0)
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
 assert.equal(await frame.locator('meta[name="portfolio-revision"]').count(),0)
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
 const visitor=await context.newPage()
 const share=home+'?from=share#work'
 await visitor.goto(share)
 assert.equal(await visitor.title(),portfolio.copy.siteTitle.trim().replace(/\s+/g,' '))
 await click('#publish')
 await click('#confirm')
 await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Committed'))
 assert.equal(published.copy.siteTitle,'Studio draft')
 assert.equal(uploaded,1)
 assert.deepEqual(writes,['/git/blobs','/git/trees','/git/commits','/git/refs/heads/main'])
 // A Git commit must not falsely claim a successful deployment.
 await delivery('waiting')
 assert.equal(await page.locator('#status').textContent(),'Publishing…')
 await click('[data-to="History"]')
 assert.equal(await page.locator('#publishedState').textContent(),' · On GitHub')
 failed=true
 await click('#checkLive')
 await delivery('failed')
 assert.equal(await page.locator('#publish').textContent(),'Retry publish')
 assert.ok(runChecks>0)
 assert.equal(await visitor.locator('meta[name="portfolio-revision"]').getAttribute('content'),revision)
 failed=false
 await click('#publish')
 await click('#confirm')
 await page.waitForFunction(()=>document.querySelector('#status').textContent==='Publishing…')
 assert.equal(head,'d'.repeat(40))
 assert.equal(uploaded,1)
 // Rebuild the submitted JSON and upload in isolation, then swap the test
 // server to that release. No button press or manual reload after deployment.
 for(const dir of ['admin','public','src'])await symlink(resolve(dir),resolve(stage,dir),'dir')
 await cp('content',resolve(stage,'content'),{recursive:true})
 await mkdir(resolve(stage,'content/media'),{recursive:true})
 await writeFile(resolve(stage,'content/portfolio.json'),JSON.stringify(published))
 await writeFile(resolve(stage,'content'+published.copy.avatar),avatarBytes)
 execFileSync(process.execPath,[resolve('scripts/pages.mjs')],{cwd:stage,stdio:'inherit',env:{...process.env,GITHUB_SHA:head}})
 await visitor.bringToFront()
 root=resolve(stage,'site')
 await delivery('live')
 assert.equal(await page.locator('#publishedState').textContent(),' · Live')
 assert.equal(await page.locator('.visit').getAttribute('href'),'../?v='+head)
 await visitor.waitForURL(url=>url.searchParams.get('v')===head,{timeout:15000})
 assert.equal(await visitor.title(),'Studio draft')
 assert.equal(new URL(visitor.url()).hash,'#work')
 assert.equal(new URL(visitor.url()).searchParams.get('from'),'share')
 assert.equal(await visitor.locator('.avatar img').getAttribute('src'),'.'+published.copy.avatar)
 await visitor.close()
 console.log('Confirmed pending and failed deployments, safe retry, automatic publication of text and images, and open-tab refresh')
 await click('#logout')
 await page.locator('input[type=password]').waitFor()
 assert.equal(await page.inputValue('input[type=password]'),'')
 console.log('Owner checks, draft restore, image preview, device sizes, stale edit protection and simulated publishing passed')
 assert.deepEqual(failures,[])
}finally{
 if(failures.length)console.error(failures)
 await browser.close()
 server.close()
 await rm(stage,{recursive:true,force:true})
}
