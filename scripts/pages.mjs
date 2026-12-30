import {readFileSync, writeFileSync, cpSync, mkdirSync, existsSync, rmSync, readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {definition,render,validate,mediaUsed} from '../src/render.mjs'

const doc=validate(JSON.parse(readFileSync('content/portfolio.json','utf8')))
const out='site'
rmSync(out,{recursive:true,force:true})
mkdirSync(out,{recursive:true})
// Validate the visitor files before adding the standalone sign-in page.
const files=['favicon.svg','fonts','art','main.js','style.css','layout.css','motion.css','footer.css']
for(const name of files)cpSync('public/'+name,out+'/'+name,{recursive:true})
for(const path of mediaUsed(doc)){
  mkdirSync(out+'/media',{recursive:true})
  cpSync('content'+path,out+path)
}
function relative(url) {
  assert.match(url,/^\/(?:[a-zA-Z0-9_.-]+\/)?[a-zA-Z0-9_.-]+$/)
  assert(!url.includes('..')&&existsSync(out+url),'Missing asset '+url)
  return '.'+url
}
const page=structuredClone(doc)
for(const key of ['portrait','avatar','logo'])if(page.copy[key])page.copy[key]=relative(page.copy[key])
for(const rows of [page.projects,page.skills,page.certificates,page.services,page.blocks]){
  for(const item of rows)if(item.image)item.image=relative(item.image)
}
// A Pages deployment is identifiable even after the browser caches an old homepage.
// Only the built site gets a revision. The private preview never checks the network.
const revision=process.env.GITHUB_SHA||createHash('sha256').update(JSON.stringify(page)).digest('hex').slice(0,40)
assert.match(revision,/^[0-9a-f]{40}$/)
const marker='<meta name="portfolio-revision" content="'+revision+'">'
const html=render(page).replace('<head>','<head>\n'+marker).replace(/(src|href)="(\/[^"?#]+)([^"]*)"/g,(_,attr,path,query)=>attr+'="'+relative(path)+query+'"')
assert(!/\/admin\/|oai-authenticated-|__DATA__|PORTFOLIO_OWNER_EMAIL|preview_owner|signin-with-chatgpt/.test(html))
assert(!/(?:src|href)="\/|"(?:portrait|image|avatar|logo)":"\//.test(html))
for(const path of html.matchAll(/(?:src|href)="\.\/([^"?#]+)/g))assert(existsSync(out+'/'+path[1]))
for(const name of readdirSync(out,{recursive:true})){
  assert(!/(?:^|\/)(?:admin|server|\.git|\.openai|drizzle|\.env|scripts|src)(?:\/|$)/.test(name))
  assert(/^(?:art|fonts|media)$|\.(?:svg|css|webp|jpg|png|js|woff2|txt)$/.test(name))
}
assert(html.includes(marker))
writeFileSync(out+'/index.html',html)
writeFileSync(out+'/version.json',JSON.stringify({revision})+'\n')
writeFileSync(out+'/.nojekyll','')
console.log('Built a standalone website with '+doc.projects.length+' projects, '+doc.certificates.length+' certificates and '+doc.services.length+' services.')

// The standalone login has no credentials or private content in its build.
mkdirSync(out+'/admin')
const read=p=>readFileSync(p,'utf8')
const digest=createHash('sha256').update(JSON.stringify(definition)).update(read('src/portfolio.mjs'))
for(const name of readdirSync('admin').sort())digest.update(read('admin/'+name))
const query='?v='+digest.digest('hex').slice(0,12)
const write=(name,source)=>writeFileSync(out+'/admin/'+name,source)
for(const file of ['editor.css','frame.js'])cpSync('admin/'+file,out+'/admin/'+file)
write('index.html',read('admin/index.html').replace('editor.css','editor.css'+query).replace('login.js','login.js'+query))
write('login.js',read('admin/login.js').replace('./studio.js','./studio.js'+query))
write('preview.js',read('src/portfolio.mjs'))
const metadata={...definition,catalog:JSON.parse(read('admin/brands.json'))}
write('studio.js',`import {createPortfolio} from './preview.js${query}'
const metadata=${JSON.stringify(metadata)}
const {render:preview,validate,mediaUsed,mediaPattern,builtins,parts,escapeHTML,countryLabel,
 visibleSections,unique,getPins,ordered}=createPortfolio(metadata)
export async function start(api,head,initialDoc){
document.body.innerHTML=${JSON.stringify(read('admin/shell.html'))}
${read('admin/model.js')}
${read('admin/github.js').replace('./frame.js','./frame.js'+query)}
${read('admin/editor.js')}
}`)
