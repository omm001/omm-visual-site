const {projects,certificates,services,steps:processRows,skills:toolRows,marks,copy,collection,atlas,visible:sectionIds,hidden}=JSON.parse(document.querySelector('#portfolio-data').textContent)
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const clamp=(v,low=0,high=1)=>Math.max(low,Math.min(high,v))
const pad=n=>String(n).padStart(2,'0')
const press=(el,active)=>el.setAttribute('aria-pressed',active)
const mobile=matchMedia('(max-width:760px)'), reduced=matchMedia('(prefers-reduced-motion:reduce)')
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const art=(p,alt=p.title+' — '+p.category+' concept poster')=>`<img loading="lazy" src="${esc(p.image)}" width="${p.width}" height="${p.height}" alt="${esc(alt&&p.alt?p.alt:alt)}">`
const icon=path=>`<svg aria-hidden="true" viewBox="0 0 100 100">${path}</svg>`
// Layout is resolved at build time, including the order of the menu and custom sections.
const elementSelectors={
 header:'header',footer:'footer',brand:'.brand',talk:'.talk',progress:'.reading',words:'.word,.switch',
 portrait:'.portrait>img',intro:'.intro>p',available:'.available',tools:'.tools',posters:'.posters',
 identity:'.identity',counters:'.stats',scroll:'.scroll-tag',plane:'.flight',avatar:'.avatar',
 email:'.email-line,.cta a[href^="mailto:"]',phone:'.foot-phone,.cta a[href^="tel:"]',rateLink:'.invitation>a.link',
 signature:'.signature',place:'.foot-location',shortcuts:'.project-links',studio:'.studio-links',backTop:'.to-top',motion:'.motion-setting'
}
const hide=selector=>{for(const el of $$(selector))el.hidden=true}
for(const part of hidden)if(Object.hasOwn(elementSelectors,part))hide(elementSelectors[part])
for(const a of $$('a[href^="#"]:not(.skip)'))if(!sectionIds.includes(a.hash.slice(1)))a.hidden=true
if(!sectionIds.includes('work'))hide('.project-links,[data-open="archive"]')
if(!certificates.length)hide('[data-open="certs"]')
for(const a of $$('.studio-links a'))if(!a.textContent.trim())a.hidden=true
if(!$('.studio-links a:not([hidden])'))hide('.studio-links')
if(!$('.cta a:not([hidden])'))hide('.cta')
if(!$('.studio-contact > :not([hidden])'))hide('.studio-contact')
if(!copy.signatureTwo)hide('.name-run:last-child')
if(!copy.scroll)hide('.scroll-tag')
if(!copy.ctaMore)hide('.invitation p br')
if(!copy.based)hide('.intro br')
if(!copy.email)document.body.classList.add('no-email')
if(!sectionIds.includes('home'))$('main').prepend($('h1'))
if(!sectionIds.includes('work')||sectionIds[0]==='work'){
 $('.skip').textContent=$('h1').textContent
 $('.skip').href='#'+sectionIds[0]
}
if(!$('#sections a'))hide('.menu,nav')
if(hidden.includes('signature')||copy.signatureTwo.length>copy.signatureOne.length*.72||!copy.signatureTwo)
 $('footer').classList.add('stamp-low')
if(!$('.foot-info>:not([hidden])'))hide('.foot-info')
if(copy.ctaSub.length>18)$('#contact-title').classList.add('wrap-title')
const sections=$$('main>section:not([hidden])'),nav=$$('nav a:not([hidden])'),header=$('header'),menu=$('.menu'),modal=$('dialog')
function setMenu(open){
 header.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',open)
 menu.textContent=open?copy.close:copy.menu
}
menu.onclick=event=>{
 const open=!header.classList.contains('open')
 setMenu(open)
 if(open&&event.detail===0)nav[0]?.focus()
}
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)})
header.addEventListener('focusout',e=>{if(e.relatedTarget&&!header.contains(e.relatedTarget))setMenu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&header.classList.contains('open')){setMenu(false);menu.focus()}})
let simple=false,custom=false
try{custom=localStorage.getItem('omm-motion')==='off'}catch{}
function motion(){
 simple=custom||reduced.matches
 document.documentElement.classList.toggle('simple',simple)
 press($('#motion'),simple)
 $('#motion').textContent=reduced.matches?copy.deviceMotion:simple?copy.enableMotion:copy.reduceMotion
 $('#motion').disabled=reduced.matches
 $$('.rolling').forEach(el=>el.classList.remove('rolling'))
}
motion()
$('#motion').onclick=()=>{
 custom=!custom
 try{localStorage.setItem('omm-motion',custom?'off':'on')}catch{}
 refreshMotion()
}
reduced.onchange=refreshMotion
function refreshMotion(){
 const anchor=[...sections,...$$('footer:not([hidden])')].findLast(s=>s.offsetTop<=scrollY+innerHeight*.4)||sections[0]
 const offset=scrollY-anchor.offsetTop,selected=country,stage=step
 motion()
 syncGlobe()
 window.scrollTo({top:anchor.offsetTop+(anchor.querySelector('.stage')?Math.min(offset,0):offset),behavior:'instant'})
 resize()
 if(anchor.id==='atlas'&&selected>=0)showCountry(selected)
 if(anchor.id==='process')showStep(stage)
 if(scenes[anchor.id]?.held)scenes[anchor.id].heldAt=scrollY
 lastAdvance=performance.now()
 if(invitation.classList.contains('in-view'))fly()
 if(simple)sheets.forEach(s=>s.getAnimations().forEach(a=>a.cancel()))
}

// Keep the letters individually animatable while fitting the exact available width.
const words=$$('.word'),sign=$('.signature'),toggles=$$('.switch button')
const nameRuns=$$('.name-run')
for(const el of [...words,...nameRuns,$('#contact-title span')]){
 el.replaceChildren(...[...el.textContent].map((letter,n)=>{
  const mask=document.createElement('span'),glyph=document.createElement('b')
  mask.style.setProperty('--n',Math.min(el.classList.contains('word')?9:24,n+(el===nameRuns[1]?nameRuns[0].children.length:0)))
  mask.setAttribute('aria-hidden','true')
  glyph.dataset.glyph=glyph.textContent=letter
  mask.append(glyph)
  mask.onpointerenter=()=>{if(!simple&&!el.matches('.enter,.exit'))mask.classList.add('rolling')}
  glyph.onanimationend=()=>mask.classList.remove('rolling')
  return mask
 }))
}
$('#contact-title').setAttribute('aria-label',copy.ctaTitle+' '+copy.ctaSub)
function fit(el,pixels){
 el.style.fontSize='100px'
 const w=el.getBoundingClientRect().width
 if(w>0&&pixels>0)el.style.fontSize=Math.min(pixels*100/w,el===sign?innerWidth*.15:innerHeight*.34)+'px'
}
let face=0,timer,manualFace=false
function showFace(n){
 if(n===face)return
 clearTimeout(timer)
 words[face].classList.remove('enter','active')
 words[face].classList.add('exit')
 words[n].classList.remove('exit')
 words[n].classList.add('active','enter')
 toggles.forEach((b,i)=>press(b,n===i))
 $('.switch').classList.toggle('alt',!!n)
 face=n
 timer=setTimeout(()=>words.forEach(w=>w.classList.remove('enter','exit')),1210)
}
toggles.forEach((button,n)=>button.onclick=()=>{manualFace=true;showFace(n)})
const home=$('#home'),portrait=$('.portrait')
if(!simple){
 words[0].classList.add('enter')
 home.classList.add('running')
 timer=setTimeout(()=>words[0].classList.remove('enter'),1200)
 const stats=$$('.stats strong').map(el=>({el,total:Number(el.textContent)})),start=performance.now()
 function count(now){
  const t=simple?1:clamp((now-start-210)/790)
  for(const {el,total} of stats)el.textContent=Math.round(total*(1-(1-t)**3))
  if(t<1)requestAnimationFrame(count)
 }
 if(!mobile.matches)requestAnimationFrame(count)
}
// A late image or font download should not skip the first headline.
window.addEventListener('load',()=>{lastAdvance=performance.now()})
home.addEventListener('pointermove',e=>{
 if(!simple&&!mobile.matches&&e.pointerType==='mouse'){
  portrait.style.setProperty('--tx',((e.clientX/innerWidth-.5)*9).toFixed(2)+'px')
  portrait.style.setProperty('--ty',((e.clientY/innerHeight-.5)*6).toFixed(2)+'px')
 }
},{passive:true})
home.addEventListener('pointerleave',()=>{portrait.style.removeProperty('--tx');portrait.style.removeProperty('--ty')})

// Full-height selection rail on desktop and a linear feed on touch screens.
const order=projects.flatMap((p,i)=>p.featured?[i]:[])
if(!order.length){
 $('#work').classList.add('archive-only')
 $('#work-title').textContent=copy.archiveTitle
}
const palette=order.map(i=>projects[i].color)
if(order.length)$('.stream').innerHTML=order.map((n,i)=>{
 const p=projects[n]
 return `<button class="project" style="--rot:${i%2?'1.65':'-1.65'}deg" data-project="${n}" aria-label="View ${esc(p.title)} poster"><span class="folder-tab" aria-hidden="true">${pad(i+1)} &nbsp; / &nbsp; ${esc(p.category)}</span>${art(p)}<span class="caption"><span><small>${esc(p.category)} · ${esc(copy.type)}</small><strong>${esc(p.title)}</strong></span><b>${esc(copy.view)}</b></span></button>`
}).join('')
$('.work-index').innerHTML=order.map((n,i)=>`<button class="item"><span><b style="background:${palette[i]}"></b>${esc(projects[n].title)}</span><small>${esc(copy.open)}</small></button>`).join('')
const items=$$('.item'),posters=$$('.project')
let current=-1
function showWork(n){
 if(!order.length||current===n)return
 current=n
 $('.count').textContent=pad(n+1)+' / '+pad(order.length)
 items.forEach((b,i)=>{
  const d=i-n,k=Math.abs(d)
  b.classList.toggle('current',!k)
  b.style.transform='translateY(calc(-50% + '+d*3.13+'em)) translateX('+(-11+k*5)+'%) scale('+(1-k*.056)+')'
  b.style.opacity=k===0?1:k===1?.62:k===2?.36:k<5?.16:0
  b.style.setProperty('--soften',Math.max(0,k-1)*.95+'px')
  b.tabIndex=k<2?0:-1
  b.style.pointerEvents=k<3?'auto':'none'
  b.setAttribute('aria-label',(k?'Go to ':'Open ')+projects[order[i]].title)
  posters[i].classList.toggle('current',!k)
 })
}
items.forEach((b,i)=>b.onclick=()=>i===current?viewProject(order[i],order):posters[i].scrollIntoView({block:'center'}))

const steps=processRows.map(s=>[s.name,s.title,s.description,marks.steps[s.icon]])
if(steps.length>5||steps.some(([name,title,info])=>name.length>18||title.length>48||info.length>180))$('#process').classList.add('extended')
if(steps.length!==4){
 $('.steps').style.setProperty('--steps',steps.length)
 $('.steps').classList.add('variable')
 $('.paths').innerHTML=steps.map((s,i)=>{
  const y=(i+.5)*400/steps.length
  return '<path d="M290 '+y+'C388 '+y+' 357 200 461 200"/>'
 }).join('')+'<path d="M542 200H738"/>'
}
$('.steps').innerHTML=steps.map(([name,sub],i)=>`<button class="step" style="--n:${i}">${icon(steps[i][3])}<small>${esc(copy.stepLabel)} ${pad(i+1)}</small>${esc(name)}</button>`).join('')
const stepBtns=$$('.step'),lines=$$('.paths path')
const signals=lines.map(p=>{
 const stroke=p.cloneNode()
 stroke.classList.add('signal')
 stroke.setAttribute('pathLength',100)
 p.after(stroke)
 return stroke
})
let step=-1
function showStep(i){
 if(!steps[i]||i===step)return
 step=i
 const [name,title,info,svg]=steps[i]
 stepBtns.forEach((b,n)=>press(b,n===i))
 lines.forEach((p,n)=>{
  p.classList.toggle('on',n===i||n===steps.length)
  signals[n].classList.toggle('live',n===i||n===steps.length)
 })
 $('.outcome').innerHTML=`<div class="result"><small>${pad(i+1)} / ${pad(steps.length)} · ${esc(name)}</small>${icon(svg)}<h3>${esc(title)}</h3><p>${esc(info)}</p></div>`
 $('.line b').style.transform='scaleX('+((i+1)/steps.length)+')'
}
stepBtns.forEach((b,i)=>b.onclick=()=>{hold('process');showStep(i)})
showStep(0)

// Vector marks form a radial skill selector.
const skills=toolRows.map((s,i)=>{
 const half=Math.ceil(toolRows.length/2),right=i<half,part=right?half:toolRows.length-half
 const t=part===1?.5:(right?i:toolRows.length-1-i)/(part-1)
 const coords=toolRows.length===10?marks.positions[i]:[right?78+13*Math.sin(Math.PI*t):22-13*Math.sin(Math.PI*t),9+t*82]
 const svg=s.image?'<image href="'+esc(s.image)+'" width="100" height="100" preserveAspectRatio="xMidYMid meet"/>':marks.skills[s.icon]
 return [s.name,s.description,...coords,svg]
})
if(skills.length>10||skills.some(([name,info])=>name.length>20||info.length>180))$('#skills').classList.add('extended')
const isInner=i=>skills.length===10?(i%3===1||i===8):skills.length>6&&i%3===1
const innerCount=skills.filter((s,i)=>isInner(i)).length
$('.ticks').innerHTML=Array.from({length:16},(_,i)=>`<g style="--n:${i}" transform="rotate(${i*22.5})"><line y1="-133" y2="-184"/><circle cy="-184" r="6"/></g>`).join('')
const rings=[[],[]]
skills.forEach(([name,text,x,y,svg],i)=>{
 const inner=isInner(i),band=rings[+inner]
 const angle=inner?band.length*360/innerCount+20:band.length*360/(skills.length-innerCount)
 band.push(`<button class="skill" style="--n:${i};--from:${x<50?45:-45}px;--x:${x}%;--y:${y}%;--a:${angle}deg" aria-label="${esc(name)}" aria-pressed="false"><b>${icon(svg)}</b><span>${esc(name)}</span></button>`)
})
$('.skill-items').innerHTML=rings.map(band=>'<div class="band">'+band.join('')+'</div>').join('')
const skillBtns=$$('.skill').sort((a,b)=>Number(a.style.getPropertyValue('--n'))-Number(b.style.getPropertyValue('--n')))
let selectedSkill=-1
function showSkill(i){
 if(!skills[i]||selectedSkill===i)return
 selectedSkill=i
 const [name,description,,,mark]=skills[i]
 skillBtns.forEach((b,n)=>press(b,n===i))
 $('.skill-info').innerHTML=`<div>${icon(mark.replaceAll('id="can"','id="panel-can"').replaceAll('url(#can)','url(#panel-can)'))}<div><strong>${esc(name)}</strong><p>${esc(description)}</p></div></div>`
}
skillBtns.forEach((b,i)=>{
 b.onclick=()=>{hold('skills');showSkill(i)}
 b.onfocus=()=>{if(b.matches(':focus-visible'))showSkill(i)}
 b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!mobile.matches)showSkill(i)}
})
showSkill(0)

// Map points describe the brands, not customer locations.
const anchors={US:[17,68,-7,'#dd3422'],CH:[34,70,6,'#139d61'],IN:[70,77,-5,'#f69716'],JP:[87,65,5,'#5348ff']}
const countries=atlas.map(({name,xy,code,ids},i)=>[name,ids[0],...xy,...(anchors[code]||[15+(i%4)*23,72,i%2?6:-6,projects[ids[0]].color])])
const map=$('.map')
const tabsContainer=$('.map-tabs')
const related=document.createElement('div')
related.className='brand-choices'
related.setAttribute('role','group')
related.setAttribute('aria-label','Choose a poster in this country')
tabsContainer.after(related)
if(countries.length>4)tabsContainer.classList.add('many')
if(countries.length>4 || countries.some((item,i)=>countries.some((other,k)=>k!==i&&Math.abs(item[2]-other[2])<11&&Math.abs(item[3]-other[3])<11)))map.classList.add('dense')
function cardContents(name,id){
 const p=projects[id]
 return art(p,'').replace('loading="lazy"','loading="eager"')+'<strong>'+esc(p.title)+'</strong><small>'+esc(name)+' · '+esc(copy.pinCaption)+'</small>'
}
countries.forEach(([name,id,x,y,cx,cy,r,color],i)=>{
 const css='--n:'+Math.min(i,7)+';--px:'+x+'%;--py:'+y+'%;--cx:'+cx+'%;--cy:'+cy+'%;--r:'+r+'deg;--pin:'+color
 const label=esc(name)
 $('.pins').insertAdjacentHTML('beforeend','<button class="pin" style="'+css+'" aria-label="Show '+esc(projects[id].title)+' from '+label+'"><span>'+label+'</span></button>')
 $('.cards').insertAdjacentHTML('beforeend','<button class="postcard" style="'+css+'">'+cardContents(name,id)+'</button>')
 tabsContainer.insertAdjacentHTML('beforeend','<button>'+label+'</button>')
})
function showRelated(index){
 related.replaceChildren()
 const place=atlas[index]
 if(!place||place.ids.length<2)return
 for(const id of place.ids){
  const btn=document.createElement('button')
  btn.textContent=projects[id].title
  press(btn,countries[index][1]===id)
  btn.onclick=()=>{
   hold('atlas')
   if(countries[index][1]===id){viewProject(id,mapProjects);return}
   countries[index][1]=id
   cards[index].innerHTML=cardContents(place.name,id)
   cards[index].setAttribute('aria-label','Open '+projects[id].title+' poster')
   pins[index].setAttribute('aria-label','Show '+projects[id].title+' from '+place.name)
   for(const b of related.children)press(b,b===btn)
  }
  related.append(btn)
 }
}
const pins=$$('.pin'),cards=$$('.postcard'),tabs=$$('.map-tabs button')
let country=-1,seen=0
function connectPins(){
 const w=map.clientWidth,h=map.clientHeight,compact=mobile.matches
 countries.forEach(([,id,x,y,cx,cy],n)=>{
  const px=w*x/100,py=compact?w*438/1080*y/100:h*y/100
  const many=countries.length>4,slots=Math.min(4,countries.length)
  const slot=many?n%4:n
  const dx=compact?w*(.5+(slot-(slots-1)/2)*.182):w*(many?[.17,.34,.70,.87][slot]:cx/100),dy=h*(compact?.715:cy/100)
  cards[n].style.setProperty('--dx',(dx-.5*w)+'px')
  cards[n].style.setProperty('--dy',(dy-(compact?.585:.53)*h)+'px')
  pins[n].style.setProperty('--py',py+'px')
  pins[n].style.setProperty('--angle',-Math.atan2(dx-px,dy-py)+'rad')
  pins[n].style.setProperty('--len',Math.hypot(dx-px,dy-py)+'px')
 })
}
function showCountry(i,selection=false){
 if(!cards.length)return
 i=clamp(i,-1,cards.length-1)
 if(selection)hold('atlas')
 const through=simple?cards.length:selection?Math.max(seen,i+1):i+1
 if(country===i&&through===seen&&map.classList.contains('set'))return
 country=i
 seen=through
 map.classList.add('set')
 showRelated(i)
 if(tabs[i]&&tabsContainer.scrollWidth>tabsContainer.clientWidth){
   const r=tabs[i].getBoundingClientRect(),box=tabsContainer.getBoundingClientRect()
   tabsContainer.scrollLeft+=r.left-box.left+(r.width-box.width)/2
 }
 cards.forEach((card,k)=>{
  const chosen=i===k,first=Math.max(0,Math.min(i-1,through-4))
  const queued=k>=through||cards.length>4&&(k<first||k>=first+4)
  card.classList.toggle('past',cards.length>4&&k<first)
  card.classList.toggle('queued',queued)
  card.classList.toggle('chosen',chosen)
  card.inert=queued
  card.setAttribute('aria-label',(chosen?'Open ':'Select ')+projects[countries[k][1]].title+' poster')
  pins[k].classList.toggle('docked',!queued&&!chosen)
  press(pins[k],chosen);press(tabs[k],chosen)
 })
}
cards.forEach((b,i)=>{
 pins[i].onclick=tabs[i].onclick=()=>showCountry(i,true)
 b.onclick=()=>i===country?viewProject(countries[i][1],mapProjects):showCountry(i,true)
})
showCountry(simple?0:-1)
swipe(map,d=>{
 if(!cards.length)return
 const i=country>=0&&country<cards.length?country:d<0?0:-1
 showCountry((i+d+cards.length)%cards.length,true)
})

// Scroll and controls always take priority over timed playback.
const scenes={
 home:{delay:+copy.heroMs,action(){if(!manualFace&&!hidden.includes('words'))showFace(1-face)}},
 process:{delay:+copy.processMs,action(){showStep((step+1)%steps.length)}},
 skills:{delay:+copy.skillsMs,action(){showSkill((selectedSkill+1)%skills.length)}},
 atlas:{delay:+copy.atlasMs,action(){if(country<cards.length-1)showCountry(country+1)}}
}
const fine=matchMedia('(hover:hover) and (pointer:fine)')
let front='',lastAdvance=performance.now(),finger=false
function hold(id){
 scenes[id].held=true
 scenes[id].heldAt=scrollY
 lastAdvance=performance.now()
}
document.addEventListener('pointerdown',()=>{finger=true},{passive:true})
for(const event of ['pointerup','pointercancel','visibilitychange'])document.addEventListener(event,()=>{
 finger=false
 lastAdvance=performance.now()
},{passive:true})
modal.addEventListener('close',()=>{lastAdvance=performance.now()})
const interactions={
 home:'.switch:hover,.badge:hover,.word span.rolling',
 process:'.step:hover,.result:hover',
 skills:'.skill:hover,.skill-info:hover',
 atlas:'.pin:hover,.postcard:hover,.map-tabs:hover'
}
setInterval(()=>{
 const scene=scenes[front],now=performance.now()
 if(!scene||simple||scene.held||document.hidden||modal.open||finger||header.classList.contains('open'))return
 if((fine.matches&&$(interactions[front]))||$('#'+front+' :focus-visible')){
  lastAdvance=now
  return
 }
 if(now-lastAdvance>=scene.delay){
  scene.action()
  lastAdvance=now
 }
},170)

let pending=false,workAt=[],bounds=[],previousNav=-1,priorY=-1
const bar=$('.reading'),ticks=$('.ticks'),rail=$('nav')
const phases=['process','atlas'].filter(id=>sectionIds.includes(id)).map(id=>({id,previous:null}))
function fitNavigation(){
 header.classList.remove('compact')
 rail.classList.remove('ready')
 if(innerWidth<=965||!nav.length||header.hidden)return
 const space=header.clientWidth-2*(Math.max($('.brand').offsetWidth,$('.talk').offsetWidth)+parseFloat(getComputedStyle(header).paddingLeft)+14)
 if(rail.scrollWidth>space)header.classList.add('compact')
}
function positionNav(n){
 const active=nav[n]
 if(!active?.offsetWidth||header.classList.contains('compact')){rail.classList.remove('ready');return}
 rail.style.setProperty('--left',active.offsetLeft+'px')
 rail.style.setProperty('--wide',active.offsetWidth+'px')
 rail.classList.add('ready')
}
function resize(){
 const w=home.clientWidth,h=home.offsetHeight
 fit(words[0],mobile.matches?w*.84:Math.min(w*.75,h*1.54))
 fit(words[1],mobile.matches?w*.956:Math.min(w*.954,h*1.94))
 fit(sign,$('.foot-info').clientWidth-1)
 measureSceneBounds()
 fitNavigation()
 positionNav(previousNav)
 update()
}
function measureSceneBounds(){
 const parent=$("#work")
 workAt=posters.map(p=>parent.offsetTop+p.offsetTop+p.offsetHeight*.5)
 connectPins()
 bounds=sections.map(s=>({id:s.id,top:s.offsetTop,height:s.offsetHeight}))
 for(const obj of phases){
  const el=$('#'+obj.id)
  obj.start=el.offsetTop
  obj.length=Math.max(0,el.offsetHeight-el.firstElementChild.offsetHeight)
  if(!obj.length||obj.id!==front||simple)obj.previous=null
 }
 if(simple)showCountry(Math.max(0,country))
}
function update(){
 pending=false
 const y=scrollY,h=innerHeight
 const section=bounds.findLast(s=>s.top<=y+h*.33)||bounds[0]
 const active=nav.findIndex(a=>a.hash==='#'+section?.id)
 const visible=bounds.findLast(s=>s.top<=y+h*.49)
 const height=document.documentElement.scrollHeight
 if(active!==previousNav){
  nav.forEach((a,i)=>i===active?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'))
  positionNav(active)
  previousNav=active
 }
 if(visible?.id!==front){
  if(scenes[front])scenes[front].held=false
  front=visible?.id
  lastAdvance=performance.now()
 }
 if(y!==priorY){priorY=y;lastAdvance=performance.now()}
 header.classList.toggle('scrolled',y>12)
 bar.style.transform='scaleX('+clamp(y/Math.max(1,height-h))+')'
 let best=0,nearest=Infinity
 for(let i=0;i<workAt.length;i++){
  const difference=Math.abs(y+h*.53-workAt[i])
  if(difference<nearest){nearest=difference;best=i}
  if(!simple){
   const away=clamp((difference/h-.092)/.54)
   const value=(away*away*(3-2*away)).toFixed(3)
   if(posters[i].style.getPropertyValue('--away')!==value)posters[i].style.setProperty('--away',value)
  }
 }
 showWork(best)
 if(simple)return
 for(const obj of phases){
  const rel=y-obj.start,pinned=obj.length>1
  const pc=pinned?rel/obj.length:0,atlas=obj.id==='atlas'
  if(!pinned&&!atlas)continue
  const i=atlas?(rel<-.27*h?-1:pinned?clamp(Math.floor(pc*cards.length),0,cards.length-1):0):Math.round((steps.length-1)*clamp(pc))
  const scene=scenes[obj.id]
  if(modal.open||scene.held&&Math.abs(y-scene.heldAt)<h*.29)continue
  if(scene.held){scene.held=false;obj.previous=null}
  if(obj.previous!==i){
   obj.previous=i
   if(atlas)showCountry(i)
   else showStep(i)
  }
 }
 const skill=bounds.find(s=>s.id==='skills')
 if(!skill)return
 const progress=clamp((y-skill.top+h*.59)/(h*1.1))
 ticks.style.setProperty('--turn',(progress*45).toFixed(2)+'deg')
}
window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(update)}},{passive:true})
let lastWidth=innerWidth,resizeFrame
window.addEventListener('resize',()=>{
 if(innerWidth!==lastWidth){lastWidth=innerWidth;setMenu(false)}
 cancelAnimationFrame(resizeFrame)
 resizeFrame=requestAnimationFrame(resize)
})
window.addEventListener('load',resize)
document.fonts.ready.then(resize)
resize()
const reflow=new ResizeObserver(()=>{
 if(sections.some((s,i)=>bounds[i]?.height!==s.offsetHeight)){
  measureSceneBounds()
  update()
 }
})
sections.forEach(s=>reflow.observe(s))

const email=$('#email').textContent,content=$('.dialog-body'),back=$('#back')
// Paging through a selection must respect the same switches as the gallery.
const allProjects=projects.map((_,i)=>i),mapProjects=atlas.flatMap(place=>place.ids)
let page='',lastPage='',lastScroll=0,currentIndex=0,lastItem=null,projectList=allProjects
function panel(key,title,html,from=''){
 if(from){lastScroll=content.scrollTop;lastItem=document.activeElement}
 page=key;lastPage=from
 $('#detail-title').textContent=title
 back.hidden=!from
 content.innerHTML=html
 content.scrollTop=0
 if(!modal.open)modal.showModal()
 $('#close').focus({preventScroll:true})
}
const serviceImage=s=>s.image?'<a class="service-art" href="'+esc(s.image)+'" target="_blank" rel="noopener"><img src="'+esc(s.image)+'" alt="'+esc(s.alt||s.name)+'"></a>':''
function showList(key){
 if(key==='archive'){
  panel(key,copy.archiveTitle,`<div class="archive">${projects.map((p,i)=>`<button data-project="${i}">${art(p)}<strong>${esc(p.title)}</strong><small>${esc(p.category)} · ${esc(copy.type)}</small></button>`).join('')}</div>`)
 }else if(key==='certs'){
  panel(key,copy.certTitle,`<div class="certs">${certificates.map((c,i)=>`<button data-cert="${i}"><img src="${esc(c.image)}" alt=""><strong>${esc(c.title)}</strong><small>${esc(c.issuer)} · ${new Date(c.date).getUTCFullYear()}</small></button>`).join('')}</div>`)
 }else if(key==='prices'){
  panel(key,copy.pricingLink,`<div class="rates"><p>${esc(copy.rateCaption)}</p>${services.map(s=>`<div><div><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p>${serviceImage(s)}</div><div><strong>${esc(s.cost)}</strong><small>${esc(s.unit)}</small><a class="link" href="mailto:${esc(email)}?subject=${encodeURIComponent(copy.subject+' '+s.name)}">${esc(copy.inquire)}</a></div></div>`).join('')}</div>`)
 }
}
function viewProject(i,list=allProjects){
 const p=projects[i],from=modal.open?(page==='archive'?page:lastPage):''
 projectList=list
 currentIndex=projectList.indexOf(i)
 panel('poster',p.title,`<div class="viewer"><a class="full" href="${esc(p.image)}" target="_blank" rel="noopener" aria-label="Open original size in a new tab">${art(p)}</a><div><small class="meta">${esc(p.category)} · ${esc(copy.type)}</small><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p><a class="link" href="${esc(p.image)}" target="_blank" rel="noopener">${esc(copy.full)}</a><div class="pager"><button class="pill" data-move="-1">${esc(copy.previous)}</button><span>${pad(currentIndex+1)} / ${pad(projectList.length)}</span><button class="pill" data-move="1">${esc(copy.next)}</button></div></div></div>`,from)
}
function viewCert(i,fromList=true){
 const c=certificates[i]
 panel('certificate',c.title,`<a class="full" target="_blank" rel="noopener" href="${esc(c.image)}"><img class="certificate" src="${esc(c.image)}" alt="${esc(c.title)} issued by ${esc(c.issuer)}"></a>${c.url?'<a class="link" target="_blank" rel="noopener noreferrer" href="'+esc(c.url)+'">'+esc(copy.verify)+'</a>':''}`,fromList?'certs':'')
}
function move(delta){
 const b=content.querySelector('[data-move="'+delta+'"]')
 const from=lastPage,scroll=lastScroll,original=lastItem
 viewProject(projectList[(currentIndex+delta+projectList.length)%projectList.length],projectList)
 if(from){lastScroll=scroll;lastItem=original}
 if(b)content.querySelector('[data-move="'+delta+'"]').focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.open)showList(b.dataset.open)
 if(b.dataset.project!=null)viewProject(+b.dataset.project,b.closest('.stream')?order:allProjects)
 if(b.dataset.cert!=null)viewCert(+b.dataset.cert)
 if(b.dataset.move)move(+b.dataset.move)
})
back.onclick=()=>{
 const scroll=lastScroll,button=lastItem,selector=button?.dataset?.cert!=null?'[data-cert="'+button.dataset.cert+'"]':button?.dataset?.project!=null?'[data-project="'+button.dataset.project+'"]':null
 showList(lastPage)
 content.scrollTop=scroll
 if(selector)content.querySelector(selector)?.focus({preventScroll:true})
}
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onkeydown=e=>{
 if(page==='poster'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
}
let copyTimer
$('#copy').onclick=async()=>{
 clearTimeout(copyTimer)
 try{await navigator.clipboard.writeText(email);$('#copy').classList.add('copied');$('#copied').textContent=copy.copied}
 catch{const range=document.createRange();range.selectNodeContents($('#email'));const s=getSelection();s.removeAllRanges();s.addRange(range);$('#copied').textContent='Email selected for copying'}
 copyTimer=setTimeout(()=>{$('#copied').textContent='';$('#copy').classList.remove('copied')},2400)
}
const clock=new Intl.DateTimeFormat('en-IN',{timeZone:copy.zone,hour:'numeric',minute:'2-digit',hour12:true})
function showTime(){$('#clock').textContent=clock.format(new Date())}
showTime();setInterval(showTime,15000)
$('#copyright-year').textContent=new Intl.DateTimeFormat('en-IN',{timeZone:copy.zone,year:'numeric'}).format(new Date())

// Certificate folio, using the original scans in their native proportions.
function swipe(el,change){
 let start=null
 el.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true})
 el.addEventListener('touchcancel',()=>{start=null},{passive:true})
 el.addEventListener('touchend',e=>{
  if(!start||e.touches.length)return
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.8)change(dx>0?-1:1)
  start=null
 },{passive:true})
}
const paper=$('.papers'),courseIndex=$('.course-list')
const dateFormat=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
paper.innerHTML=certificates.map(c=>`<button class="paper" aria-label="Enlarge ${esc(c.title)}"><img loading="lazy" src="${esc(c.image)}" alt="${esc(c.title)}"><span class="round"><svg aria-hidden="true"><use href="#expand"/></svg></span></button>`).join('')
courseIndex.innerHTML=certificates.map((c,i)=>`<button class="course" style="--n:${Math.min(i,7)}"><img loading="lazy" src="${esc(c.image)}" alt=""><span><small>${esc(c.issuer)} · ${dateFormat.format(new Date(c.date))}</small><strong>${esc(c.title)}</strong></span><svg aria-hidden="true"><use href="#arrow"/></svg></button>`).join('')
const sheets=$$('.paper'),courses=$$('.course')
let certAt=-1
function selectCourse(n){
 if(!sheets.length)return
 const next=(n+sheets.length)%sheets.length
 if(next===certAt)return
 const prev=certAt
 certAt=next
 sheets.forEach((el,i)=>{
  const d=(i+courses.length-next)%courses.length
  el.hidden=d>3
  el.style.setProperty('--angle',[0,5,-5,9][d%4]+'deg')
  el.style.setProperty('--n',d)
  el.style.zIndex=courses.length-d
  el.inert=!!d
  press(courses[i],!d)
  el.classList.toggle('top',!d)
 })
 $('.paper-number').textContent=pad(next+1)+' / '+pad(sheets.length)
 if(prev!==-1&&!simple){
  const direction=(next-prev+sheets.length)%sheets.length===1?1:-1
  sheets[next].getAnimations().forEach(a=>a.cancel())
  sheets[next].animate([
   {opacity:.35,transform:'translateX('+direction*19+'%) rotate('+direction*10+'deg) scale(.91)'},
   {opacity:1,transform:'translateX('+direction*-2+'%) rotate('+direction*-1.5+'deg) scale(1.012)',offset:.7},
   {opacity:1,transform:'none'}
  ],{duration:590,easing:'cubic-bezier(.2,.7,.26,1)'})
 }
}
sheets.forEach((b,i)=>b.onclick=()=>viewCert(i,false))
courses.forEach((b,i)=>b.onclick=()=>selectCourse(i))
$$('.paper-controls button').forEach((b,i)=>b.onclick=()=>selectCourse(certAt+(i?1:-1)))
$('.cert-stage').onkeydown=e=>{
 if(!['ArrowRight','ArrowLeft'].includes(e.key))return
 e.preventDefault()
 selectCourse(certAt+(e.key==='ArrowLeft'?-1:1))
 if(e.target.closest('.course'))courses[certAt].focus({preventScroll:true})
 else if(e.target.closest('.paper'))sheets[certAt].focus({preventScroll:true})
}
swipe(paper,d=>selectCourse(certAt+d))
selectCourse(0)

// The selection and the complete rate list share the same records.

const rateList=$('.service-list'),slip=$('.slip')
$('.categories').innerHTML=collection.map(([label])=>'<button>'+esc(label)+'</button>').join('')
const categories=$$('.categories button')
let group=-1,rate=-1
function chooseRate(i){
 if(rate===i)return
 rate=i
 const service=services[i]
 $$('.service-line').forEach(b=>press(b,Number(b.dataset.rate)===i))
 const subject=encodeURIComponent(copy.subject+' '+service.name)
 slip.innerHTML=`<div class="receipt">
 <div class="receipt-top"><img alt="" width="32" height="32" src="${esc(copy.logo)}"><span class="meta">${esc(copy.costLabel)}</span>
 <span class="cut-mark" aria-hidden="true">${icon(Array.from({length:6},(_,n)=>'<rect x="44" y="4" width="12" height="92" transform="rotate('+n*30+' 50 50)" fill="currentColor"/>').join(''))}</span></div>
 ${serviceImage(service)}<h3>${esc(service.name)}</h3><p>${esc(service.description)}</p>
 <div class="quote"><strong aria-label="${esc(service.cost)}">${[...service.cost].map((ch,n)=>'<span aria-hidden="true" style="--n:'+n+'">'+esc(ch)+'</span>').join('')}</strong><small>${esc(service.unit)}</small></div>
 <a class="pill" href="mailto:${esc(email)}?subject=${subject}">${esc(copy.inquire)} <svg aria-hidden="true"><use href="#arrow"/></svg></a></div>`
}
function chooseGroup(g){
 if(group===g)return
 group=g
 categories.forEach((b,i)=>press(b,g===i))
 const rows=collection[g][1]
 rateList.innerHTML=rows.map((n,i)=>{
  const s=services[n]
  return `<button data-rate="${n}" class="service-line" style="--n:${Math.min(i,7)}"><span>${esc(s.name)}</span><strong>${esc(s.cost)}</strong><svg aria-hidden="true"><use href="#arrow"/></svg></button>`
 }).join('')
 chooseRate(rows[0])
}
categories.forEach((b,i)=>b.onclick=()=>chooseGroup(i))
rateList.onclick=e=>{
 const b=e.target.closest('[data-rate]')
 if(!b)return
 chooseRate(Number(b.dataset.rate))
 if(mobile.matches&&slip.getBoundingClientRect().bottom>innerHeight)slip.scrollIntoView({block:'nearest'})
}
if(collection.length)chooseGroup(0)

// Animate the paper plane and its ink trail on the same curve.
const invitation=$('.invitation'),route=$('#route'),plane=$('.airplane')
const distance=sectionIds.includes('contact')&&!hidden.includes('plane')?route.getTotalLength():0
let flightFrame=0
function fly(){
 if(!distance)return
 cancelAnimationFrame(flightFrame)
 const start=performance.now()
 function movePlane(now){
  const t=simple?1:clamp((now-start)/2400)
  const pos=distance*(t<.5?2*t*t:1-2*(1-t)**2)
  const p=route.getPointAtLength(pos),q=route.getPointAtLength(Math.max(0,pos-1))
  plane.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+Math.atan2(p.y-q.y,p.x-q.x)*180/Math.PI+')')
  route.style.strokeDasharray=pos+' '+(distance+1)
  if(t<1&&invitation.classList.contains('in-view'))flightFrame=requestAnimationFrame(movePlane)
 }
 movePlane(start)
}
$('.cta a').addEventListener('pointerenter',()=>{if(!simple)fly()})
// The projected meridians and the Odisha marker share the same longitude.
const world=$('.globe'), meridians=$('.meridians'), pin=$('.geo-dot')
let globeVisible=false,globeFrame=0,lastGlobeTick=0
function drawGlobe(angle){
 let arcs=''
 for(let i=0;i<6;i++){
  const longitude=(angle+i*Math.PI/6)%Math.PI-Math.PI/2
  const x=34*Math.sin(longitude)
  arcs+='M0 -34A'+Math.abs(x).toFixed(2)+' 34 0 0 '+(x>0?1:0)+' 0 34'
 }
 meridians.setAttribute('d',arcs)
 pin.setAttribute('transform','translate('+(31.85*Math.sin(angle+.26)).toFixed(2)+' -11.9)')
}
function tickGlobe(now){
 if(now-lastGlobeTick>=40){
  drawGlobe(.74*Math.sin(now/2800))
  lastGlobeTick=now
 }
 globeFrame=requestAnimationFrame(tickGlobe)
}
function syncGlobe(){
 cancelAnimationFrame(globeFrame)
 if(simple)drawGlobe(0)
 else if(globeVisible&&!document.hidden&&!modal.open)globeFrame=requestAnimationFrame(tickGlobe)
}
new IntersectionObserver(([entry])=>{
 globeVisible=entry.isIntersecting
 syncGlobe()
}).observe(world)
document.addEventListener('visibilitychange',syncGlobe)
new MutationObserver(syncGlobe).observe(modal,{attributes:true,attributeFilter:['open']})

const observe=new IntersectionObserver(entries=>{
 for(const entry of entries){
  const el=entry.target
  const threshold=el.matches('.studio')?.4:el.matches('.flow,.invitation')?.25:.12
  if(entry.intersectionRatio>=threshold||entry.intersectionRect.height>Math.min(innerHeight*.32,270)||entry.isIntersecting&&entry.boundingClientRect.height>innerHeight){
   if(el.classList.contains('in-view'))continue
   el.classList.add('in-view')
   if(el===invitation)fly()
  }else if(!entry.isIntersecting)el.classList.remove('in-view')
 }
},{threshold:[0,.12,.25,.4]})
for(const el of $$('.work-heading,.stage h2,.flow,.studio,.cert-stage,.services-stage,.printer,.papers,.map,.invitation,.foot-info,.signature,.extra')){
 el.classList.add('watch')
 observe.observe(el)
}

// GitHub Pages may cache index.html for several minutes. Check a tiny,
// uncached file on arrival, on return, and while this tab remains visible.
// The private preview has no release marker and never reloads itself.
const loadedRevision=$('meta[name="portfolio-revision"]')?.content
if(loadedRevision&&self===top){
 let checking=false,navigating=false
 async function checkRevision(){
  if(checking||navigating||document.hidden||modal.open)return
  checking=true
  try{
   const response=await fetch('./version.json?check='+Date.now(),{
    cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(10000)
   })
   if(!response.ok)return
   const {revision}=await response.json()
   const url=new URL(location.href)
   if(!/^[0-9a-f]{40}$/.test(revision)||revision===loadedRevision||document.hidden||modal.open)return
   // Avoid a reload loop while a CDN edge catches up. Preserve deep links.
   if(url.searchParams.get('v')===revision)return
   url.searchParams.set('v',revision)
   navigating=true
   location.replace(url.href)
  }catch{
   // A temporary network problem should never block the portfolio.
  }finally{checking=false}
 }
 window.addEventListener('pageshow',checkRevision)
 window.addEventListener('focus',checkRevision)
 document.addEventListener('visibilitychange',checkRevision)
 window.addEventListener('online',checkRevision)
 setInterval(checkRevision,60000)
 if('BroadcastChannel' in window){
  const updates=new BroadcastChannel('omm-visual-site-published')
  updates.onmessage=checkRevision
 }
}
