const builtins={home:'Home',work:'Projects',process:'Process',skills:'Skills',certificates:'Certificates',atlas:'World of Brands',services:'Services',contact:'Contact'}
const parts={
  header:'Header',footer:'Footer',brand:'Header logo and name',talk:'Contact button',progress:'Reading progress',
  words:'Headline and switch',portrait:'Main portrait',intro:'Introduction',available:'Availability',
  tools:'Tools badge',posters:'Poster badge',identity:'Identity badge',counters:'Counters',scroll:'Scroll prompt',
  plane:'Paper plane',avatar:'Contact photo',email:'Email and inquiry links',phone:'Phone and call button',
  rateLink:'Pricing link',signature:'Footer signature',place:'Location and clock',shortcuts:'Project shortcuts',
  studio:'Footer menu',backTop:'Back to top',motion:'Motion switch'
}
function visibleSections(doc) {
  const populated={work:doc.projects.length,process:doc.steps.length,skills:doc.skills.length,
    certificates:doc.certificates.length,atlas:doc.projects.some(p=>p.pin&&p.country),services:doc.services.length}
  return doc.layout.filter(id=>!doc.hidden.includes(id)&&(!Object.hasOwn(populated,id)||populated[id]))
}
function externalLink(url) {
  try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password}catch{return false}
}
// Shared by the worker and the private editor. Inputs never contain markup.
const escapeHTML = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const norm = value => String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const countryLabel = code => code === 'US' ? 'USA' : code === 'GB' ? 'UK' : new Intl.DisplayNames(['en'],{type:'region'}).of(code)
const record = item => item && typeof item==='object' && !Array.isArray(item)
const unique = a => [...new Set(a)]
const mediaPattern = /^\/media\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/
function inferBrand(input,doc,except=null) {
  const q=norm(input)
  if(!q)return null
  const entries=new Map()
  function register(brand,code,source) {
    if(brand && code && Object.hasOwn(positions,code) && norm(brand))entries.set(norm(brand),{brand,code,source})
  }
  for(const [code,names] of Object.entries(catalog))for(const name of names)register(name,code,'Suggested')
  for(const p of doc.projects)if(p!==except)register(p.brand,p.country,'From your projects')
  for(const item of doc.countries)register(item.brand,item.code,'Remembered')
  if(entries.has(q))return entries.get(q)
  const matches=[...entries].filter(([term])=>term.length>=2 && (' '+q+' ').includes(' '+term+' '))
    .sort(([a],[b])=>b.length-a.length)
  // Prefer a full multi-word name over words inside it. Never guess between two brands.
  const best=matches[0]
  if(!best || matches.some(([term,m])=>m.code!==best[1].code && !(' '+best[0]+' ').includes(' '+term+' ')))return null
  return best[1]
}
function ordered(rows,order) {
  const rank=new Map(order.map((id,i)=>[id,i]))
  return [...rows].sort((a,b)=>(rank.get(a.id)??1e6)-(rank.get(b.id)??1e6))
}
function getPins(doc) {
  const pins=new Map()
  for(const p of ordered(doc.projects.filter(p=>p.pin&&p.country),doc.mapOrder)){
    if(!pins.has(p.country))pins.set(p.country,{code:p.country,name:countryLabel(p.country),xy:positions[p.country],ids:[]})
    pins.get(p.country).ids.push(doc.projects.indexOf(p))
  }
  return [...pins.values()]
}
function getCollections(doc) {
  const groups=unique([...doc.groupOrder,...doc.services.map(s=>s.group)])
  return groups.map(g=>[g,ordered(doc.services,doc.rateOrder).filter(s=>s.group===g).map(s=>doc.services.indexOf(s))]).filter(([,r])=>r.length)
}
function mediaUsed(doc) {
  return new Set([doc.copy.logo,doc.copy.avatar,doc.copy.portrait,...doc.services.map(p=>p.image),...doc.blocks.map(p=>p.image),...doc.projects.map(p=>p.image),...doc.skills.map(s=>s.image),...doc.certificates.map(c=>c.image)].filter(s=>mediaPattern.test(s)))
}
function validate(doc,strict=true){
  const check=(v,label)=>{if(!v)throw new Error(label)}
  const exact=(r,keys)=>record(r)&&Object.keys(r).length===keys.length&&keys.every(k=>Object.hasOwn(r,k))
  const keys=(r,pattern)=>exact(r,pattern.split(' '))
  const str=(s,max=180,required=true)=>typeof s==='string'&&s.length<=max&&(!strict||!required||s.trim().length>0)
  const id=s=>typeof s==='string'&&/^[a-z0-9-]{1,90}$/.test(s)
  const color=s=>typeof s==='string'&&/^#[\da-fA-F]{6}$/.test(s)
  const img=(s,optional=false)=>typeof s==='string'&&((!s&&(optional||!strict))||assets.includes(s)||mediaPattern.test(s))
  const code=s=>typeof s==='string'&&Object.hasOwn(positions,s)
  check(keys(doc,'copy projects steps skills certificates services footer mapOrder countries groupOrder rateOrder layout hidden blocks links'),'Choose a portfolio backup from this editor.')
  check(Array.isArray(doc.hidden),'The backup has no layout settings.')
  check(exact(doc.copy,Object.values(fields).flat().map(([key])=>key)),'The page fields are incomplete.')
  for(const [section,list] of Object.entries(fields))for(const [key,label,kind] of list){
    const s=doc.copy[key], msg=section+' · Check '+label.toLowerCase()+'.'
    check(str(s,kind==='area'?1400:220,!doc.hidden.includes(key)&&!key.startsWith('nav')&&!['ctaMore','ctaBody','scroll','based','workIntro','rateCaption','atlasCaption','certIntro','rateIntro','signatureTwo','pinCaption','type'].includes(key)),msg)
    if(kind==='image')check(img(s,doc.hidden.includes(key)),msg)
    if(kind==='color')check(color(s),msg)
    if(kind==='email'&&(s||strict&&!doc.hidden.includes('email')))check(/^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(s),msg)
    if(kind==='tel'&&(s||strict&&!doc.hidden.includes('phone')))check(/^\+?[\d() .-]{5,28}$/.test(s)&&s.replace(/\D/g,'').length>=5,msg)
    if(kind==='zone'){try{new Intl.DateTimeFormat('en',{timeZone:s})}catch{check(false,msg)}}
    if(kind==='timing')check(/^\d+$/.test(s)&&+s>=1200&&+s<=60000,msg)
  }
  const list=(key,min,max)=>check(Array.isArray(doc[key])&&doc[key].length>=min&&doc[key].length<=max,'Keep '+min+' to '+max+' entries in '+key+'.')
  list('projects',0,300);list('steps',0,100);list('skills',0,100);list('certificates',0,100);list('services',0,150)
  list('countries',0,500);list('footer',0,8);list('mapOrder',0,300);list('rateOrder',0,150);list('groupOrder',0,150)
  list('blocks',0,80);list('links',0,80)
  list('layout',Object.keys(builtins).length,Object.keys(builtins).length+80);list('hidden',0,150)
  for(const b of doc.blocks){
    check(keys(b,'id title label body nav image alt url action style')&&id(b.id)&&b.id.startsWith('block-')&&
      str(b.title)&&str(b.label,120,false)&&str(b.body,8000,false)&&str(b.nav,40,false)&&img(b.image,true)&&
      str(b.alt,500,false)&&str(b.url,1200,false)&&str(b.action,90,false)&&['left','right','center'].includes(b.style),
      'Give each new section a heading and check its fields.')
    check(!strict||(!b.url&&!b.action)||(externalLink(b.url)&&b.action.trim()),'Add a button label and an HTTPS link, or leave both blank.')
  }
  for(const link of doc.links){
    check(keys(link,'title url place')&&str(link.title,90)&&str(link.url,1200)&&(!strict||externalLink(link.url))&&
      ['contact','footer','both'].includes(link.place),'Each link needs a label and an HTTPS address.')
  }
  const all=[...Object.keys(builtins),...doc.blocks.map(b=>b.id)]
  check(unique(all).length===all.length&&unique(doc.layout).length===all.length&&doc.layout.length===all.length&&
      doc.layout.every(k=>all.includes(k)),'Check section order.')
  check(doc.hidden.every(k=>all.includes(k)||Object.hasOwn(parts,k))&&unique(doc.hidden).length===doc.hidden.length,'Check hidden sections.')
  if(strict)check(visibleSections(doc).length,'Show at least one section with content in Layout.')
  doc.projects.forEach((p,i)=>{
    const label='Project '+(i+1)
    check(keys(p,'id title category text width height image brand country pin featured color alt')&&id(p.id)&&str(p.title)&&str(p.category,90)&&str(p.text,5000,false)&&str(p.alt,500,false)&&str(p.brand,120,false)&&typeof p.pin==='boolean'&&typeof p.featured==='boolean'&&color(p.color),label+' needs a title and category.')
    check(img(p.image)&&[p.width,p.height].every(x=>Number.isInteger(x)&&x>0&&x<=50000),label+' needs a JPG, PNG or WebP image.')
    check((p.country===''&&(!p.pin||!strict))||code(p.country),label+' needs a country for World of Brands.')
  })
  for(const s of doc.steps)check(keys(s,'name title description icon')&&str(s.name,50)&&str(s.title,120)&&str(s.description,700)&&Number.isInteger(s.icon)&&s.icon>=0&&s.icon<4,'Complete the name, title and description of each process step.')
  for(const s of doc.skills)check(keys(s,'name description icon tool image')&&str(s.name,44)&&str(s.description,600)&&Number.isInteger(s.icon)&&s.icon>=0&&s.icon<10&&typeof s.tool==='boolean'&&img(s.image,true),'Complete all skill names and descriptions.')
  for(const c of doc.certificates){
    check(keys(c,'id title issuer date image url')&&id(c.id)&&str(c.title)&&str(c.issuer)&&img(c.image)&&str(c.date,10)&&(!c.date||(/^\d{4}-\d\d-\d\d$/.test(c.date)&&!Number.isNaN(Date.parse(c.date))&&new Date(c.date).toISOString().slice(0,10)===c.date)),'Check the certificate title, issuer, date and image.')
    let valid=false
    try{const url=new URL(c.url);valid=url.protocol==='https:'&&!url.username&&!url.password}catch{}
    check(str(c.url,1000,false)&&(!c.url||valid),'Use an HTTPS certificate link or leave it blank.')
  }
  for(const s of doc.services)check(keys(s,'name cost unit description group id image alt')&&img(s.image,true)&&str(s.alt,500,false)&&id(s.id)&&str(s.name,140)&&str(s.cost,55)&&str(s.unit,80,false)&&str(s.description,1200)&&str(s.group,50),'Complete each service name, category, price and description.')
  for(const item of doc.countries)check(keys(item,'brand code')&&str(item.brand,120)&&code(item.code),'Check the saved brand and country pairs.')
  for(const key of ['projects','certificates','services'])check(unique(doc[key].map(p=>p.id)).length===doc[key].length,'Duplicate entries in '+key+'.')
  for(const key of ['mapOrder','rateOrder','footer'])check(doc[key].every(idValue=>doc[key==='rateOrder'?'services':'projects'].some(p=>p.id===idValue))&&unique(doc[key]).length===doc[key].length,'Remove outdated links in '+key+'.')
  check(doc.groupOrder.every(s=>str(s,50,false)),'Check service categories.')
  check(new TextEncoder().encode(JSON.stringify(doc)).length<=850000,'This portfolio is too large to save. Shorten long descriptions.')
  return doc
}
