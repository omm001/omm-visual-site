import test from 'node:test'
import assert from 'node:assert/strict'
import {render,validate} from '../src/render.mjs'
import {readFileSync} from 'node:fs'
import {readPublished} from './published.mjs'
const read=()=>JSON.parse(readFileSync('content/portfolio.json','utf8'))
const view=html=>JSON.parse(html.match(/id="portfolio-data"[^>]*>([^<]*)<\/script>/)[1])
test('Only public data crosses from the owner studio to the static build',()=>{
  const d=validate(read())
  // The importer expands shared links and discards unpublished sections.
  // Round-trip a bounded example even when the site is at its link limit.
  d.links=d.links.slice(0,40)
  const initial=render(d)
  const snapshot=readPublished(initial)
  assert.deepEqual(view(render(snapshot)),view(initial))
  assert.deepEqual(snapshot.footer,d.footer)
  assert.equal(snapshot.countries.length,0)
  assert.throws(()=>readPublished('<html>Sign in required</html>'))
  assert.throws(()=>readPublished(initial.replace(/"logo":"[^"]+"/,'"logo":"/internal/info"')))
})
test('Owner changes to links, custom sections, layout and private fields are respected',()=>{
  const d=read()
  // Keep test additions independent of the owner's existing layout.
  d.layout=d.layout.filter(id=>!id.startsWith('block-'))
  d.blocks=[]
  d.links=[]
  d.hidden=[...new Set([...d.hidden.filter(id=>!id.startsWith('block-')),'email','phone','services'])]
  d.links.push({title:'Read & share',url:'https://example.org/work?a=1&b=2',place:'footer'})
  d.blocks.push({id:'block-sample',title:'Design & type',label:'New',nav:'See & read',image:'/art/omm.webp',alt:'Test',style:'left',body:'First line\nNext <> line',action:'More',url:'https://example.org/'})
  d.layout.unshift('block-sample')
  const rendered=render(d)
  const imported=readPublished(rendered)
  assert.deepEqual(imported.blocks[0],d.blocks.at(-1))
  assert.deepEqual(imported.links.at(-1),d.links.at(-1))
  assert.equal(imported.services.length,0)
  assert.equal(imported.copy.email,'')
  assert.equal(imported.copy.phone,'')
  assert.deepEqual(view(render(imported)),view(rendered))
})
test('The visitor build contains no editor, server endpoints or sign-in links',()=>{
  const doc=read()
  const generated=render(doc)
  assert.doesNotMatch(generated,/\/admin\b|signin-with-chatgpt|signout-with-chatgpt|\/login\b|Portfolio Studio|appgprj_/i)
  for (const path of ['main.js','footer.css','style.css','motion.css','layout.css']) {
    const asset=readFileSync('public/'+path,'utf8')
    assert.doesNotMatch(asset,/\/admin\b|signin-with-chatgpt|signout-with-chatgpt|\/login\b|Portfolio Studio|appgprj_/i)
  }
})

test('Published layouts can hide any one section or contact field without duplicates',()=>{
  for(const key of ['email','phone','services','work','home','footer','skills','atlas','process','contact','certificates']){
    const d=read()
    const fallback=key==='home'?'contact':'home'
    d.hidden=[...new Set([...d.hidden.filter(id=>id!==fallback&&!id.startsWith('block-')),key])]
    d.links=[]
    const publicCopy=readPublished(render(validate(d)))
    assert.deepEqual(publicCopy.hidden,d.hidden)
    assert.deepEqual(view(render(publicCopy)),view(render(d)))
  }
})
