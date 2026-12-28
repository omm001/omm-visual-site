import {readFileSync, writeFileSync, cpSync, mkdirSync, existsSync, rmSync, readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {render,validate,mediaUsed} from '../src/render.mjs'

const doc=validate(JSON.parse(readFileSync('content/portfolio.json','utf8')))
const out='site'
rmSync(out,{recursive:true,force:true})
mkdirSync(out,{recursive:true})
// Only the visitor files are allowed in the Pages artifact.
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
const html=render(page).replace(/(src|href)="(\/[^"?#]+)([^"]*)"/g,(_,attr,path,query)=>attr+'="'+relative(path)+query+'"')
assert(!/\/admin\/|oai-authenticated-|__DATA__|PORTFOLIO_OWNER_EMAIL|preview_owner|signin-with-chatgpt/.test(html))
assert(!/(?:src|href)="\/|"(?:portrait|image|avatar|logo)":"\//.test(html))
for(const path of html.matchAll(/(?:src|href)="\.\/([^"?#]+)/g))assert(existsSync(out+'/'+path[1]))
for(const name of readdirSync(out,{recursive:true})){
  assert(!/(?:^|\/)(?:admin|server|\.git|\.openai|drizzle|\.env|scripts|src)(?:\/|$)/.test(name))
  assert(/^(?:art|fonts|media)$|\.(?:svg|css|webp|jpg|png|js|woff2|txt)$/.test(name))
}
writeFileSync(out+'/index.html',html)
writeFileSync(out+'/.nojekyll','')
console.log('Built a standalone website with '+doc.projects.length+' projects, '+doc.certificates.length+' certificates and '+doc.services.length+' services.')

// The standalone login has no credentials or private content in its build.
mkdirSync(out+'/admin')
for(const file of ['index.html','login.js','editor.css'])cpSync('admin/'+file,out+'/admin/'+file)
const read=p=>readFileSync(p,'utf8')
const meta={assets:['/favicon.svg',...readdirSync('public/art').filter(n=>n.endsWith('.webp')).map(n=>'/art/'+n)],
 fields:JSON.parse(read('src/fields.json')), positions:JSON.parse(read('src/positions.json')),catalog:JSON.parse(read('admin/brands.json'))}
writeFileSync(out+'/admin/preview.js','const template='+JSON.stringify(read('src/portfolio.html'))+
 ', marks='+read('src/marks.json')+', {assets,fields,positions}='+JSON.stringify(meta)+'\n'+read('src/render.mjs').slice(read('src/render.mjs').indexOf('const builtins=')))
writeFileSync(out+'/admin/studio.js',`import {render as preview} from './preview.js'
const metadata=${JSON.stringify(meta)}
export async function start(api,head,initialDoc){
document.body.innerHTML=${JSON.stringify(read('admin/shell.html'))}
${read('admin/model.js')}
${read('admin/github.js')}
${read('admin/editor.js')}
}`)
