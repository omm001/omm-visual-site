import assert from 'node:assert/strict'
import {validate} from '../src/render.mjs'

// Extract only visitor-facing content. Never copy remote HTML, scripts, cookies,
// unpublished changes or server configuration into Pages.
const decode = text => (text || '').replace(/&(amp|lt|gt|quot|#39);/g,
  key => ({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"})[key])
const field = (text, pattern) => decode(text.match(pattern)?.[1])

export function readPublished(html) {
  const payload=html.match(/<script id="portfolio-data" type="application\/json">([^<]*)<\/script>/)
  assert(payload, 'The public portfolio did not supply an edition.')
  const {copy,projects,skills,services,steps,certificates,hidden,visible,collection,atlas}=JSON.parse(payload[1])
  const main=html.match(/<main>([\s\S]*?)<\/main>/)?.[1]
  const foot=html.match(/<footer id="footer"[^>]*>([\s\S]*?)<\/footer>/)?.[1]
  assert(main && foot, 'Incomplete public portfolio.')
  const nav=new Map([...html.matchAll(/<a href="#(block-[a-z0-9-]+)">([^<]*)<\/a>/g)].map(m=>[m[1],decode(m[2])]))
  const blocks=[],layout=[],links=[]
  for(const [,id,attrs,body] of main.matchAll(/<section(?: hidden)? id="([a-z0-9-]+)"([^>]*)>([\s\S]*?)<\/section>/g)){
    layout.push(id)
    if(!id.startsWith('block-'))continue
    const [_,url,action]=body.match(/<a class="pill"[^>]* href="([^"]*)">([^<]*)<\/a>/)||[]
    blocks.push({
      id,title:field(body,/<h2[^>]*>([^<]*)<\/h2>/),label:field(body,/<p class="meta">([^<]*)<\/p>/),
      body:field(body,/<p class="extra-body">([^<]*)<\/p>/),nav:nav.get(id)||'',
      image:field(body,/<img [^>]*src="([^"]*)"/),alt:field(body,/<img [^>]*alt="([^"]*)"/),
      url:decode(url),action:decode(action),style:field(attrs,/class="extra (left|right|center)/)
    })
  }
  for(const [place,markup] of [['contact',main],['footer',foot]]){
    const list=markup.match(/<div class="additional-links">([\s\S]*?)<\/div>/)?.[1] || ''
    for(const [,url,title] of list.matchAll(/<a class="link"[^>]* href="([^"]*)">([^<]*)<\/a>/g)){
      links.push({title:decode(title),url:decode(url),place})
    }
  }
  const footer=[...foot.matchAll(/<button data-project="(\d+)"/g)].map(m=>projects[Number(m[1])].id)
  const mapOrder=atlas.flatMap(pin=>pin.ids.map(n=>projects[n].id))
  const groupOrder=collection.map(row=>row[0])
  const rateOrder=collection.flatMap(row=>row[1].map(n=>services[n].id))
  const doc={copy,projects,steps,skills,certificates,services,footer,mapOrder,countries:[],
    groupOrder,rateOrder,layout,hidden:hidden.filter(k=>!k.startsWith('block-')||layout.includes(k)),blocks,links}
  validate(doc)
  assert.deepEqual(layout.filter(id=>visible.includes(id)),visible,'Unexpected public section order.')
  return doc
}
