let fields,positions,catalog,assets,doc,revision,committed,historyRows,changed=false,busy=false,ready=false
let section='Projects',index=-1,filter='All work',search='',origin='',messages,oldTitle
const $=selector=>document.querySelector(selector), E=escapeHTML, page=$('#page')
const svg={
 Layout:'M3 4h18v16H3zM3 10h18M10 10v10',Links:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
 Projects:'M3 6h7l2 2h9v12H3z M3 6V4h8l2 2h7v2',
 'World of Brands':'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M2 12h20M12 2C6 7 6 17 12 22C18 17 18 7 12 2',
 Home:'M3 10l9-8 9 8v11h-6v-7H9v7H3z',
 Navigation:'M4 5h16M4 12h16M4 19h10',
 Process:'M4 5h5v5H4zM15 14h5v5h-5zM9 7h8v4M15 17H7v-4',
 Skills:'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z',
 Certificates:'M12 2a7 7 0 1 0 0 14 7 7 0 1 0 0-14M8 15l-1 7 5-3 5 3-1-7',
 Services:'M3 6h18v14H3z M8 6V3h8v3M3 11q9 4 18 0M12 11v3',
 Contact:'M3 5h18v14H3z M3 6l9 7 9-7',
 Footer:'M3 4h18v16H3zM3 14h18',
 Appearance:'M3 6h6m4 0h8M9 4h4v4H9zM3 17h11m4 0h3M14 15h4v4h-4z',
 General:'M9 4l3-2 3 2 4 .7.4 4L22 12l-2.6 3.3-.4 4-4 .7-3 2-3-2-4-.7-.4-4L2 12l2.6-3.3.4-4z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',
 History:'M3 11a9 9 0 1 1 2 7M3 4v7h6M12 7v6l4 2',
 new:'M12 4v16M4 12h16',edit:'M4 15L16 3l5 5L9 20l-6 1zM14 5l5 5',
 exit:'M10 4H4v16h6M15 7l5 5-5 5M9 12h11',
 search:'M10 3a7 7 0 1 0 .1 14A7 7 0 0 0 10 3M15 15l6 6',
 up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',
 pin:'M12 22s8-8.2 8-13a8 8 0 0 0-16 0c0 4.8 8 13 8 13zM12 6a3 3 0 1 0 .1 6A3 3 0 0 0 12 6',
 star:'M12 2l3 6 7 1-5 5 1.5 7-6.5-3.4L5.5 21 7 14 2 9l7-1z',
 photo:'M3 4h18v16H3z M3 18l6-7 4 4 3-3 5 5M15 8h1',
 eye:'M2 12q10-15 20 0-10 15-20 0M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
 close:'M5 5l14 14M5 19 19 5'
}
const icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+svg[key]+'"/></svg>'
const groups={'Work':['Projects','World of Brands'],'Pages':['Layout','Home','Navigation','Process','Skills','Certificates','Services','Contact','Links','Footer'],'Settings':['General','Appearance','History']}
const configs={
 Layout:['blocks','section',0,80],Links:['links','link',0,80],
 Projects:['projects','project',0,300],Skills:['skills','skill',0,100],
 Certificates:['certificates','certificate',0,100],Services:['services','service',0,150],Process:['steps','step',0,100]
}
const anchors={Links:'contact',Home:'home',Navigation:'home',Process:'process',Skills:'skills',Services:'services',Certificates:'certificates',Footer:'footer',Contact:'contact',Projects:'work','World of Brands':'atlas'}
const subs={
 Layout:'Add sections, change their order or hide them without losing your content.',
 Links:'Add links to social profiles, external portfolios or a booking page.',
 Projects:'Manage the archive, selected work and brand locations.',
 'World of Brands':'Choose a project to pin. Posters from the same country share one location.',
 General:'Update your name, search description and site icon.',
 Home:'Edit the opening scene and portraits. Counts follow your content.',
 Navigation:'Edit the menu and contact button. Clear a section label to leave it out of the menu.',
 Process:'Arrange the steps and edit what each stage delivers.',
 Skills:'Manage the tools and skills in the rotating selector.',
 Certificates:'Add scans, dates, issuers and optional verification links.',
 Services:'Set your prices, group services and add examples of your work.',
 Contact:'These details also update the footer and service inquiries.',
 Footer:'Edit the signature, local clock and project shortcuts.',
 Appearance:'Adjust colours and playback timing. Preview before publishing.',
 History:'Load an earlier version into the editor. Only Publish changes the portfolio.'
}
const quote=s=>'"'+E(s)+'"'
const nameOf=item=>item.title||item.name||'Untitled'
const titleCase=word=>word[0].toUpperCase()+word.slice(1)
const button=(label,action,cls='',symbol='',extra='')=>'<button class="'+cls+'" data-do="'+action+'" '+extra+'>'+(symbol?icon(symbol):'')+E(label)+'</button>'
const actionIcon=(label,action,symbol,extra='')=>button('',action,'icon',symbol,'title='+quote(label)+' aria-label='+quote(label)+' '+extra)
const box=(content,cls='')=>'<div class="box '+cls+'">'+content+'</div>'
const heading=(name,sub='',controls='')=>'<div class="lead"><div><h1>'+E(name)+'</h1>'+(sub?'<p class="subtitle">'+E(sub)+'</p>':'')+'</div><div class="tools">'+controls+'</div></div>'
const opts=(values,s)=>values.map(([id,label])=>'<option value='+quote(id)+(String(id)===String(s)?' selected':'')+'>'+E(label)+'</option>').join('')
const getRow=()=>index>=0&&configs[section]?doc[configs[section][0]][index]:null
const stamp=date=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short'}).format(new Date(date))
const editIcon=(key,i)=>actionIcon('Edit '+nameOf(doc[key][i]),'edit:'+i,'edit')
function alertText(text,error=false){
 const m=$('#message')
 clearTimeout(messages);m.textContent=text;m.hidden=false;m.classList.toggle('error',error)
 messages=setTimeout(()=>m.hidden=true,error?7500:3500)
}
let delivery='checking',checkId=0,checkTimer
const deliveryText={checking:'Checking website…',waiting:'Publishing…',live:'Live',delayed:'Unconfirmed',failed:'Deploy failed'}
const deliveryNote={
 checking:'Checking the public website…',
 waiting:'Saved to GitHub. Waiting for the public website to update automatically.',
 live:'The public website matches the latest GitHub version.',
 delayed:'Saved to GitHub. The live page could not be verified. Check the deployment log before retrying.',
 failed:'GitHub saved your changes, but deployment did not finish. Check the log, then retry publishing.'
}
function showDelivery(state){
 delivery=state
 const verified=state==='live'
 const box=$('#publication')
 box.hidden=state==='checking'&&!committed
 box.dataset.state=state
 $('#publishNote').textContent=deliveryNote[state]
 $('#buildLog').hidden=verified
 $('#checkLive').hidden=verified||state==='checking'
 $('#publicPage').hidden=!verified
 $('.visit').href=$('#publicPage').href=verified?'../?v='+head:'../?view='+Date.now()
 const badge=$('#publishedState')
 if(badge)badge.textContent=verified?' · Live':' · On GitHub'
 update()
}
function watchPublication(){
 clearTimeout(checkTimer)
 const id=++checkId,sha=head,started=Date.now()
 showDelivery(committed?'waiting':'checking')
 async function check(attempt){
  let matches=false
  try{matches=await checkPublicPage(sha)}catch{}
  if(id!==checkId)return
  if(matches){
   showDelivery('live')
   if(committed&&'BroadcastChannel' in window){
    const updates=new BroadcastChannel('omm-visual-site-published')
    updates.postMessage('published')
    updates.close()
   }
   return
  }
  if(attempt%4===0){
   const failed=await publishFailed(sha).catch(()=>false)
   if(id!==checkId)return
   if(failed){showDelivery('failed');return}
  }
  const elapsed=Date.now()-started
  const next=elapsed>=180000?'delayed':'waiting'
  if(delivery!==next)showDelivery(next)
  if(elapsed<600000)checkTimer=setTimeout(()=>check(attempt+1),next==='waiting'?8000:30000)
 }
 check(0)
}
$('#checkLive').onclick=watchPublication
window.addEventListener('pagehide',()=>{checkId++;clearTimeout(checkTimer)})
function update(){
 const retry=!changed&&revision===committed&&['delayed','failed'].includes(delivery)
 $('#publish').textContent=retry?'Retry publish':'Publish'
 $('#status').textContent=busy?'Working…':changed?'Unsaved changes':revision===committed?deliveryText[delivery]:'Tab draft'
 for(const id of ['save','preview','publish'])$('#'+id).disabled=busy||!ready
 page.inert=busy
 $('#sections').inert=busy
}
function dirty(){
 if(!changed){changed=true;update()}
}
function confirmTask(question,hint,action){
 const d=$('#ask');$('#question').textContent=question;$('#hint').textContent=hint;$('#confirm').textContent=action
 d.returnValue='no'
 return new Promise(resolve=>{d.onclose=()=>resolve(d.returnValue==='yes');d.showModal()})
}
async function run(fn){
 if(busy)return
 busy=true;update()
 try{await fn()}catch(e){alertText(e.message,true)}finally{busy=false;update()}
}
function toggleMenu(v){
 document.body.classList.toggle('menu',v);$('#shade').hidden=!v
 $('main').inert=v
 $('#navBtn').setAttribute('aria-expanded',v)
 $('#navBtn').setAttribute('aria-label',v?'Close sections':'Open sections')
 if(v)$('#sections [aria-current]')?.focus({preventScroll:true})
}
matchMedia('(max-width:860px)').addEventListener('change',()=>toggleMenu(false))
function go(name,n=-1,from=''){
 section=name;index=n;origin=from;toggleMenu(false);render();window.scrollTo(0,0)
}
function sidebar(){
 const scroll=$('#sections').scrollTop
 $('#sections').innerHTML=Object.entries(groups).map(([label,names])=>'<span class="nav-label">'+E(label)+'</span>'+names.map(name=>{
  const count=name==='Projects'?doc.projects.length:name==='World of Brands'?getPins(doc).length:''
  return '<button data-to="'+name+'" '+(name===section?'aria-current="page"':'')+'>'+icon(name)+name+(count!==''?'<small>'+count+'</small>':'')+'</button>'
 }).join('')).join('')
 $('#sections').scrollTop=scroll
 $('#avatar').src=imageURL(doc.copy.avatar||'/art/headshot.webp')
 $('#ownerName').textContent=doc.copy.name
 $('#crumb').textContent=section
}
// Reuse artwork without duplicating files, including images from the original release.
const library=$('#artwork')
$('#leave-gallery').onclick=()=>library.close()
function chooseImage(key,scope){
 const item=scope==='copy'?doc.copy:getRow()
 const all=new Map()
 function include(path,title){if(path&&!all.has(path))all.set(path,title)}
 include(doc.copy.portrait,'Main portrait')
 include(doc.copy.avatar,'Round portrait')
 include(doc.copy.logo,'Logo')
 for(const row of [...doc.projects,...doc.services,...doc.skills,...doc.certificates,...doc.blocks])include(row.image,nameOf(row))
 for(const path of assets)include(path,path.split('/').pop().replace(/\.\w+$/,'').replaceAll('-',' '))
 const rows=[...all]
 const body=$('#library')
 body.innerHTML=rows.map(([url,title],i)=>'<button class="asset" data-image="'+i+'"><img loading="lazy" src='+quote(imageURL(url))+' alt=""><span>'+E(title)+'</span></button>').join('')
 body.onclick=e=>{
   const b=e.target.closest('[data-image]')
   if(!b)return
   const [url,title]=rows[Number(b.dataset.image)]
   const img=b.querySelector('img')
   if(!img.naturalWidth){alertText('Image still loading. Try again.');return}
   item[key]=url
   if(section==='Projects'&&index>=0)setImageDetails(item,img,title)
   library.close()
   dirty();render()
 }
 library.showModal()
 body.scrollTop=0
}
function setImageDetails(item,img,filename){
 item.width=img.naturalWidth;item.height=img.naturalHeight
 if(!item.title)item.title=filename.slice(0,180)
 if(!item.brand&&!item.country){
   const matched=matchBrand(item,item.title)||matchBrand(item,filename)
   if(matched)autoNames.set(item,true)
 }
}
function mediaField(obj,key,label,scope,big=false){
 const val=obj[key],id='image-'+key
 return '<div class="'+(big?'media':'field image')+'">'+(big?'':'<span class="label">'+E(label)+'</span>')+
 (val?'<img src='+quote(imageURL(val))+' alt='+quote(label)+'>':'<button class="upload" data-do="pick:'+id+'">'+icon('photo')+'Choose an image</button>')+
 '<input hidden type="file" id="'+id+'" accept="image/jpeg,image/webp,image/png" data-upload="'+key+'" data-scope="'+scope+'">'+
 '<div class="tools">'+button(val?'Replace image':'Upload image','pick:'+id,'','photo')+button('Use existing','existing:'+key+':'+scope,'ghost')+(section==='Skills'&&val?button('Use built-in icon','remove-icon','ghost'):['Layout','Services'].includes(section)&&val?button('Remove image','remove-icon','ghost'):'')+'</div><p class="note">JPG, PNG or WebP up to 12 MB</p></div>'
}
function field(obj,key,title,type='text',options=[],scope='row',extra=''){
 const v=obj[key]
 if(type==='image')return mediaField(obj,key,title,scope)
 const attrs='data-key="'+key+'" data-scope="'+scope+'" '+extra
 let control
 if(type==='area')control='<textarea '+attrs+'>'+E(v)+'</textarea>'
 else if(type==='toggle')control='<input type="checkbox" '+attrs+(v?' checked':'')+'>'
 else if(type==='select'||type==='zone'){
  if(type==='zone')options=unique([v,...(Intl.supportedValuesOf?.('timeZone')||[])]).map(zone=>[zone,zone])
  control='<select '+attrs+'>'+opts(options,v)+'</select>'
 }else control='<input '+attrs+' type="'+(type==='timing'?'number" min="1200" max="60000" step="50':type)+'" value='+quote(v)+'>'
 return '<label class="field '+type+'"><span>'+E(title)+'</span>'+control+'</label>'
}
const form=children=>'<div class="fields">'+children+'</div>'
function copyFields(keys=fields[section]){
 return form(keys.map(([k,l,t])=>field(doc.copy,k,l,t,[],'copy')).join(''))
}
function copyPanel(){
 if(!fields[section])return ''
 return '<details class="box"><summary>Section text and labels</summary>'+copyFields()+'</details>'
}
function projectGrid(){
 const q=norm(search)
 const tiles=doc.projects.map((p,n)=>{
  if(filter==='Selected'&&!p.featured||filter==='On map'&&!p.pin||!norm([p.title,p.category,p.brand,p.country&&countryLabel(p.country)].join(' ')).includes(q))return ''
  return '<button class="tile" data-do="edit:'+n+'" aria-label='+quote('Edit '+nameOf(p))+'><span class="cover">'+(p.image?'<img loading="lazy" src='+quote(imageURL(p.image))+' alt="">':'')+
   (p.featured?'<span class="mark" title="Selected work">'+icon('star')+'</span>':'')+'</span><span class="summary"><span><strong>'+E(nameOf(p))+'</strong><small>'+E(p.category||'Uncategorised')+'</small></span>'+
   (p.pin?'<span class="tag">'+icon('pin')+E(p.country?countryLabel(p.country):'Set country')+'</span>':'')+'</span></button>'
 }).join('')
 if(!doc.projects.length)return '<div class="empty">Add your first project to show this section on your portfolio.</div>'
 return tiles||'<div class="empty">No matching projects. Try a different search or filter.</div>'
}
function projectsPage(){
 const stats={'All work':doc.projects.length,'Selected':doc.projects.filter(p=>p.featured).length,'On map':doc.projects.filter(p=>p.pin).length}
 return heading(section,subs[section],button('Add project','add','black','new',doc.projects.length>=300?'disabled':''))+
 '<div class="toolbar"><div class="tabs">'+Object.entries(stats).map(([k,n])=>button(k+'  '+n,'filter:'+k,'','','aria-pressed="'+(k===filter)+'"')).join('')+'</div><label class="search">'+icon('search')+'<input type="search" id="query" placeholder="Search projects" aria-label="Search projects" value='+quote(search)+'></label></div>'+
 '<div class="grid" id="cards">'+projectGrid()+'</div><div style="height:24px"></div>'+copyPanel()
}
const moveControls=(i,l,op='move')=>actionIcon('Move up',op+':'+i+':-1','up',i===0?'disabled':'')+actionIcon('Move down',op+':'+i+':1','down',i>=l-1?'disabled':'')
function itemInfo(main,sub,img=''){
 return (img?'<img src='+quote(imageURL(img))+' alt="">':'')+'<div class="info"><h3>'+E(main||'Untitled')+'</h3><small>'+E(sub)+'</small></div>'
}
function listPage(){
 const [key,noun,,max]=configs[section],rows=doc[key]
 const contents=rows.map((r,i)=>{
  const sub=key==='links'?titleCase(r.place)+' · '+r.url:key==='steps'?r.title:key==='skills'?(r.tool?'Design tool':'Skill'):key==='services'?r.group+' · '+r.cost:r.issuer+' · '+r.date
  return '<div class="entry">'+itemInfo(key==='steps'?r.name:nameOf(r),sub,r.image)+'<div class="tools">'+moveControls(i,rows.length)+editIcon(key,i)+'</div></div>'
 }).join('')
 return heading(section,subs[section],button('Add '+noun,'add','black','new',rows.length>=max?'disabled':''))+box(contents||'<p>There are no entries. This section is hidden until you add one.</p>')+copyPanel()
}
function countryOptions(code){return opts([['','Choose country'],...countryList],code)}
function locateField(p){
 return form(field(p,'brand','Brand name','text',[],'row','placeholder="e.g. Adidas" autocomplete="off"')+field(p,'country','Home country','select',[['','Choose country'],...countryList]))+
 '<p class="note" id="countryNote">'+(p.country?'Pin location · '+E(countryLabel(p.country)):'Type the brand name or upload a named poster to suggest a country.')+'</p>'+
 '<div class="tools" style="margin-top:7px">'+button('Detect again','detect','link')+button('Remember country','remember','link')+'</div>'+field(p,'pin','Show on World of Brands','toggle')
}
function projectEdit(p){
 return '<div class="editor">'+mediaField(p,'image','Project image','row',true)+'<div>'+
 box('<h2>Project details</h2>'+form(field(p,'title','Project title')+field(p,'category','Category')+field(p,'text','Description','area')+field(p,'alt','Image description')+field(p,'color','Index colour','color'))+
 field(p,'featured','Show in selected work','toggle')+'<p class="note">All Projects still lists this project when Selected Work and the map are off.</p>')+
 box('<h2>World of Brands</h2>'+locateField(p))+'</div></div>'
}
function editPage(){
 const [key,noun,min]=configs[section],row=getRow(),f=(...args)=>field(row,...args)
 let body=''
 if(key==='projects')body=projectEdit(row)
 if(key==='links')body=box(form(f('title','Link label')+f('place','Show in','select',[['contact','Contact'],['footer','Footer'],['both','Contact and footer']])+f('url','HTTPS address','url',[],'row','placeholder="https://"')))
 if(key==='blocks')body=box(form(f('title','Heading')+f('nav','Menu label (optional)')+f('label','Small heading (optional)')+f('style','Layout','select',[['left','Image on left'],['right','Image on right'],['center','Centred']])+f('body','Text (optional)','area')+f('action','Button label (optional)')+f('url','Button address (HTTPS)','url')+f('image','Image (optional)','image')+f('alt','Image description')))
 if(key==='steps')body=box(form(f('name','Step name')+f('title','Heading')+f('description','Description','area')+f('icon','Symbol','select',['Circles','Layers','Flower','Plane'].map((v,i)=>[i,v]))))
 if(key==='skills')body=box(form(f('name','Name')+f('icon','Built-in icon','select',['Figma','Canva','Framer','Typography','Colour','Layout','Identity','Posters','Campaigns','Art direction'].map((v,i)=>[i,v]))+f('description','Description','area')+f('tool','Count as a design tool','toggle')+f('image','Custom icon (optional)','image')))
 if(key==='certificates')body='<div class="editor">'+mediaField(row,'image','Certificate scan','row',true)+box(form(f('title','Certificate title')+f('issuer','Issuer')+f('date','Issue date','date')+f('url','Verification link (optional)','url')))+'</div>'
 if(key==='services')body=box(form(f('name','Service')+f('group','Category','text',[],'row','list="service-groups"')+f('cost','Price or range')+f('unit','Unit (optional)')+f('description','Description','area')+f('image','Sample artwork (optional)','image')+f('alt','Image description (optional)'))+'<datalist id="service-groups">'+opts(unique(doc.services.map(s=>s.group)).map(g=>[g,g]),'')+'</datalist>')
 const back=origin||section
 const pos=key==='blocks'?doc.layout.indexOf(row.id):index, size=key==='blocks'?doc.layout.length:doc[key].length
 return heading('Edit '+noun,'',button('Done','done','black'))+body+
 box('<div class="bar"><div><h3>Order in '+E(section.toLowerCase())+'</h3><small>'+(pos+1)+' of '+size+'</small></div><div class="tools">'+moveControls(pos,size,key==='blocks'?'layout-move':'move')+button('Remove '+noun,'delete','danger','',doc[key].length<=min?'disabled':'')+'</div></div>')+
 button('Back to '+back,'done','link')
}
function mapPage(){
 const pins=getPins(doc),rows=ordered(doc.projects.filter(p=>p.pin),doc.mapOrder)
 const options=doc.projects.map((p,i)=>p.pin?'':'<option value="'+i+'">'+E(p.title||'Untitled')+'</option>').join('')
 const markers=pins.map(pin=>'<span title='+quote(pin.name)+' style="left:'+pin.xy[0]+'%;top:'+pin.xy[1]+'%"></span>').join('')
 const items=rows.map((r,i)=>{
  const n=doc.projects.indexOf(r)
  return '<div class="entry">'+itemInfo(r.title,r.brand||r.category,r.image)+'<select class="mini" data-country="'+n+'" aria-label='+quote('Country for '+r.title)+'>'+countryOptions(r.country)+'</select><div class="tools">'+moveControls(i,rows.length,'pin-move')+actionIcon('Edit '+r.title,'project:'+n,'edit')+actionIcon('Remove from map','unpin:'+n,'close')+'</div></div>'
 }).join('')
 const known=doc.countries.map((r,i)=>'<div class="row"><div class="info"><strong>'+E(r.brand)+'</strong><small>'+E(countryLabel(r.code))+'</small></div>'+button('Forget','forget:'+i,'ghost')+'</div>').join('')
 return heading(section,subs[section],button('New project','map-add','black','new'))+
 box('<div class="bar"><h2>'+pins.length+' '+(pins.length===1?'country':'countries')+'</h2><small>'+rows.length+' pinned projects</small></div><div class="mini-map" role="img" aria-label='+quote(pins.map(p=>p.name).join(', ')||'No pins')+'>'+markers+'</div>'+
 (options?'<div class="bar"><select id="toPin" aria-label="Choose existing project"><option value="">Choose an existing project</option>'+options+'</select>'+button('Add to map','pin','primary','pin')+'</div>':'')+
 '<p class="note">The country comes from the brand name or image filename. You can correct it at any time. A saved choice is reused for the same brand.</p>')+
 (items?box('<h2>Pinned projects</h2>'+items):'')+
 copyPanel()+'<details class="box"><summary>Remembered brands · '+doc.countries.length+'</summary>'+(known||'<p>Choose a country in a project to remember the brand here.</p>')+'</details>'
}
function footerLinks(){
 const rows=doc.footer.map((id,i)=>{const p=doc.projects.find(r=>r.id===id);return '<div class="entry">'+itemInfo(p.title,p.category,p.image)+'<div class="tools">'+moveControls(i,doc.footer.length,'foot-move')+actionIcon('Remove link','unlink:'+i,'close')+'</div></div>'}).join('')
 const options=doc.projects.filter(p=>!doc.footer.includes(p.id)).map(p=>[p.id,p.title])
 return box('<h2>Project shortcuts</h2>'+rows+(options.length&&doc.footer.length<8?'<div class="bar" style="margin-top:14px"><select aria-label="Project shortcut" id="shortcut">'+opts(options,'')+'</select>'+button('Add link','link')+'</div>':''))
}
function layoutPage(){
 const visible=visibleSections(doc)
 const toggle=(id,title)=>'<label class="switch"><input type="checkbox" aria-label='+quote('Show '+title)+' data-show='+quote(id)+(doc.hidden.includes(id)?'':' checked')+'></label>'
 const rows=doc.layout.map((id,n)=>{
   const k=doc.blocks.findIndex(b=>b.id===id),isCustom=k>=0
   const title=isCustom?(doc.blocks[k].title||'New section'):builtins[id]
   const note=doc.hidden.includes(id)?'Hidden':!visible.includes(id)?'Empty · add content to show':isCustom?'Custom section':'Portfolio section'
   return '<div class="entry">'+toggle(id,title)+itemInfo(title,note,isCustom?doc.blocks[k].image:'')+
     '<div class="tools">'+moveControls(n,doc.layout.length,'layout-move')+actionIcon('Edit '+title,isCustom?'edit:'+k:'jump:'+id,'edit')+'</div></div>'
 }).join('')
 const controls=Object.entries(parts).map(([key,title])=>'<div class="part">'+toggle(key,title)+'<span>'+E(title)+'</span></div>').join('')
 return heading('Page layout',subs.Layout,button('Add section','add','black','new'))+
   box('<h2>Section order</h2>'+rows)+box('<h2>Page elements</h2><div class="fields">'+controls+'</div>')
}
function historyPage(){
 return heading('Version history',subs.History,button('View portfolio','live'))+
 box('<h2>Tab draft</h2><p class="note">Save draft keeps one snapshot until you reload, sign out or close this tab. Preview does not replace it.</p>'+(draft?'<div class="row"><span>'+E(stamp(draft.time))+'</span>'+button('Restore draft','restore:-1')+'</div>':''))+
 box('<h2>GitHub versions this session</h2>'+[...historyRows,{revision:0}].map(row=>'<div class="row"><div class="info"><strong>'+(row.revision?E(stamp(row.saved_at)):'Session start')+(committed===row.revision?'<span id="publishedState">'+(delivery==='live'?' · Live':' · On GitHub')+'</span>':'')+'</strong>'+(row.revision?'<small>Revision '+row.revision+'</small>':'')+'</div>'+button('Load into editor','restore:'+row.revision)+'</div>').join(''))+
 box('<h2>Content backup</h2><p class="note">Export text, settings and image references as JSON. Unpublished images and drafts are lost when you leave.</p><div class="tools">'+button('Export JSON','export')+button('Import JSON','pick:backup')+'<input hidden id="backup" type="file" accept="application/json,.json"></div>')
}
function render(){
 sidebar()
 if(index>=0)page.innerHTML=editPage()
 else if(section==='Layout')page.innerHTML=layoutPage()
 else if(section==='Projects')page.innerHTML=projectsPage()
 else if(section==='World of Brands')page.innerHTML=mapPage()
 else if(configs[section])page.innerHTML=listPage()
 else if(section==='History')page.innerHTML=historyPage()
 else page.innerHTML=heading(section,subs[section])+box(copyFields())+(section==='Footer'?footerLinks():'')
 const id=anchors[section]
 if(index===-1&&id&&doc.hidden.includes(id)&&section!=='Navigation'&&section!=='Links')page.querySelector('.lead')?.insertAdjacentHTML('afterend','<div class="bar box"><strong>This section is hidden.</strong>'+button('Show section','show:'+id)+'</div>')
 update()
}
function add(which,from=''){
 const [key,, ,max]=configs[which]
 if(doc[key].length>=max){alertText('This section has reached its display limit.',true);return}
 const id=crypto.randomUUID()
 const defaults={
  blocks:{id:'block-'+id,title:'',label:'',body:'',nav:'',image:'',alt:'',url:'',action:'',style:'right'},
  links:{title:'',url:'',place:'contact'},
  projects:{id,title:'',category:'Poster',text:'',alt:'',width:1000,height:1500,image:'',brand:'',country:'',featured:!doc.projects.length,pin:true,color:'#5142db'},
  steps:{name:'',title:'',description:'',icon:0},
  skills:{name:'',description:'',icon:6,image:'',tool:false},
  certificates:{id,title:'',issuer:'',date:new Date().toISOString().slice(0,10),url:'',image:''},
  services:{id,name:'',group:doc.services[0]?.group||'Design',cost:'',unit:'',description:'',image:'',alt:''}
 }
 doc[key].push(defaults[key])
 if(key==='blocks')doc.layout.splice(doc.layout.indexOf('contact'),0,defaults.blocks.id)
 if(key==='projects'){doc.mapOrder.push(id);search='';filter='All work'}
 if(key==='services')doc.rateOrder.push(id)
 dirty();go(which,doc[key].length-1,from)
}
function remember(p){
 const brand=p.brand.trim()||p.title.trim()
 if(!brand||!p.country||brand.length>120)return false
 doc.countries=doc.countries.filter(r=>norm(r.brand)!==norm(brand))
 doc.countries.push({brand,code:p.country})
 return true
}
function matchBrand(p,input,autoBrand=true){
 const match=inferBrand(input,doc,p)
 if(autoBrand)p.brand=match?.brand||''
 p.country=match?.code||''
 return match
}
function reflectCountry(p,match){
 const b=$('[data-key="brand"]'),c=$('[data-key="country"]'),msg=$('#countryNote')
 if(b&&document.activeElement!==b)b.value=p.brand
 if(c)c.value=p.country
 if(!msg)return
 msg.className='note '+(p.country?'good':'warn')
 msg.textContent=p.country?(match?.source||'Selected')+' · '+countryLabel(p.country):'No clear match. Select a country or turn off the map for this project.'
}
function move(list,i,d){
 const n=i+d
 if(n<0||n>=list.length)return
 list.splice(n,0,list.splice(i,1)[0]);dirty()
}
function orderAfterMove(key){
 if(key==='services'){
   doc.rateOrder=doc.services.map(p=>p.id)
   doc.groupOrder=unique(doc.services.map(s=>s.group))
 }
}
function removeProjectLinks(p){
 doc.footer=doc.footer.filter(id=>id!==p.id)
 doc.mapOrder=doc.mapOrder.filter(id=>id!==p.id)
}
async function act(action){
 const [op,number,delta]=action.split(':'),i=+number,d=+delta,p=getRow(),cfg=configs[section],key=cfg?.[0]
 switch(op){
 case 'edit':go(section,i);return
 case 'show':doc.hidden=doc.hidden.filter(k=>k!==number);break
 case 'jump':go(builtins[number]);return
 case 'layout-move':move(doc.layout,i,d);break
 case 'project':go('Projects',i,'World of Brands');return
 case 'done':go(origin||section);return
 case 'filter':filter=number;render();return
 case 'add':add(section);return
 case 'map-add':add('Projects','World of Brands');return
 case 'existing':chooseImage(number,delta);return
 case 'pick':document.getElementById(number).click();return
 case 'detect':{
   const matched=matchBrand(p,p.brand||p.title,!p.brand)
   reflectCountry(p,matched);dirty();return
 }
 case 'remember':
   if(!remember(p)){alertText('Add a brand and choose its home country first.',true);return}
   dirty();alertText('Country remembered for '+(p.brand||p.title)+'.');return
 case 'remove-icon':p.image='';break
 case 'forget':doc.countries.splice(i,1);break
 case 'link':doc.footer.push($('#shortcut').value);break
 case 'unlink':doc.footer.splice(i,1);break
 case 'foot-move':move(doc.footer,i,d);break
 case 'pin-move':{
   const ids=ordered(doc.projects.filter(p=>p.pin),doc.mapOrder).map(p=>p.id)
   move(ids,i,d);doc.mapOrder=ids;break
 }
 case 'move':
   move(doc[key],i,d);orderAfterMove(key)
   if(index>=0)index=doc[key].indexOf(p)
   break
 case 'pin':{
   const value=$('#toPin').value
   if(value===''){alertText('Choose a project to place on the map.',true);return}
   const item=doc.projects[+value]
   if(!item.country)matchBrand(item,item.brand||item.title,!item.brand)
   item.pin=true;doc.mapOrder=unique([...doc.mapOrder,item.id]);dirty()
   if(!item.country){go('Projects',+value,'World of Brands');alertText('Choose this brand’s home country before publishing.');return}
   break
 }
 case 'unpin':doc.projects[i].pin=false;doc.mapOrder=doc.mapOrder.filter(id=>id!==doc.projects[i].id);break
 case 'delete':
   if(doc[key].length<=cfg[2])return
   if(!await confirmTask('Remove this '+cfg[1]+'?','This changes your draft. The portfolio stays as it is until you publish.','Remove'))return
   if(key==='blocks'){
     doc.layout=doc.layout.filter(id=>id!==p.id)
     doc.hidden=doc.hidden.filter(id=>id!==p.id)
   }
   if(key==='projects')removeProjectLinks(p)
   if(key==='services')doc.rateOrder=doc.rateOrder.filter(id=>id!==p.id)
   doc[key].splice(index,1);dirty();go(origin||section);return
 case 'restore':
   if(!await confirmTask('Load this version?','Your current edits will be replaced in the editor. Export a copy first if you need them.','Load version'))return
   await run(async()=>{const result=await request('version?v='+i);doc=validate(result.doc,i!==-1);dirty();search='';filter='All work';go('Projects');alertText('Version loaded. Preview before publishing.')});return
 case 'live':window.open($('.visit').href,'_blank','noopener');return
 case 'export':{
   const url=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='portfolio-v'+revision+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(url),10000);return
 }
 default:return
 }
 dirty();render()
}
page.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(b&&!busy)act(b.dataset.do).catch(err=>alertText(err.message,true))
})
const autoNames=new WeakMap()
page.addEventListener('input',event=>{
 const el=event.target,key=el.dataset.key,n=el.dataset.country
 if(el.dataset.show){
  const k=el.dataset.show
  doc.hidden=doc.hidden.filter(v=>v!==k)
  if(!el.checked)doc.hidden.push(k)
  dirty();render()
  const next=page.querySelector('[data-show="'+k+'"]')
  next?.focus({preventScroll:true})
  return
 }
 if(el.id==='query'){search=el.value;$('#cards').innerHTML=projectGrid();return}
 if(n!=null){
  const p=doc.projects[+n];p.country=el.value
  if(p.country)remember(p)
  dirty();render();return
 }
 if(!key)return
 const obj=el.dataset.scope==='copy'?doc.copy:getRow()
 obj[key]=el.type==='checkbox'?el.checked:key==='icon'?Number(el.value):el.value
 if(section==='Projects'&&index>=0){
  if(key==='brand'){
   autoNames.delete(obj)
   const match=matchBrand(obj,obj.brand||obj.title,false)
   reflectCountry(obj,match)
  }
  if(key==='title'&&(!obj.brand||autoNames.has(obj))){
   const matched=matchBrand(obj,obj.title)
   autoNames.set(obj,true);reflectCountry(obj,matched)
  }
  if(key==='country'){
   autoNames.delete(obj)
   if(obj.country&&!obj.brand)obj.brand=obj.title.slice(0,120)
   if(obj.country)remember(obj)
   reflectCountry(obj,null)
  }
  if(key==='pin'){
   doc.mapOrder=doc.mapOrder.filter(id=>id!==obj.id)
   if(obj.pin)doc.mapOrder.push(obj.id)
  }
 }
 dirty()
})
page.addEventListener('change',async event=>{
 const input=event.target,file=input.files?.[0]
 if(!file)return
 input.value=''
 if(input.id==='backup'){
  try{
   if(file.size>900000)throw Error('Choose a backup from Portfolio Studio.')
   const backup=validate(JSON.parse(await file.text()),false)
   if(await confirmTask('Import this backup?','This replaces the editor contents. It will remain unpublished.','Import')){
    doc=backup;dirty();go('Projects');alertText('Backup opened in the editor.')
   }
  }catch(e){alertText(e.message,true)}
  return
 }
 await run(async()=>{
  const key=input.dataset.upload,item=input.dataset.scope==='copy'?doc.copy:getRow()
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('Choose a JPG, PNG or WebP up to 12 MB.')
  const temp=URL.createObjectURL(file),img=new Image()
  img.src=temp
  try{await img.decode()}catch{throw Error('This image could not be decoded.')}finally{URL.revokeObjectURL(temp)}
  const uploaded=await request('upload',file)
  item[key]=uploaded.image
  if(section==='Projects'&&index>=0){
   setImageDetails(item,img,file.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').trim())
  }
  dirty();render();alertText('Image added. Publish before leaving to keep this image.')
 })
})
async function save(kind){
 validate(doc,kind==='publish')
 if(kind==='draft'&&!changed)return
 const saved=await request(kind,{revision,doc})
 revision=saved.revision;changed=false
 if(kind==='publish'){
  committed=revision
  watchPublication()
  historyRows=[{revision,saved_at:saved.time},...historyRows].slice(0,20)
 }
 if(section==='History')render()
 else sidebar()
}
$('#save').onclick=()=>run(async()=>{await save('draft');alertText(revision===committed?'No new edits to save.':'Draft saved in this tab only. Choose Publish to update the public site.')})
$('#publish').onclick=async()=>{
 try{validate(doc)}catch(e){alertText(e.message,true);return}
 if(!changed&&revision===committed){
  if(delivery==='live'){alertText('This version is live.');return}
  if(!['failed','delayed'].includes(delivery)){watchPublication();alertText('Checking the public website…');return}
  if(!await confirmTask('Retry publishing?','This will start another GitHub Pages build of the saved version.','Retry publish'))return
 }else if(!await confirmTask('Publish your changes?','All saved fields, including hidden content and referenced uploads, will enter public GitHub history.','Publish'))return
 run(async()=>{await save('publish');alertText('Committed to GitHub. Checking the public website…')})
}
function frameMode(small){
 $('#frame').classList.toggle('phone',small)
 scaleFrame()
 $('#narrow').setAttribute('aria-pressed',String(small));$('#wide').setAttribute('aria-pressed',String(!small))
}
function scaleFrame(){
 const frame=$('#frame'),container=$('#frame-area')
 if(!$('#viewer').open)return
 const small=frame.classList.contains('phone')
 const width=small?Math.min(390,container.clientWidth):Math.max(1100,container.clientWidth)
 const scale=Math.min(1,container.clientWidth/width)
 frame.style.width=width+'px'
 frame.style.height=Math.min(small?844:scale<1?900:Infinity,container.clientHeight/scale)+'px'
 frame.style.transform='translate(-50%,-50%) scale('+scale+')'
}
new ResizeObserver(scaleFrame).observe($('#frame-area'))
$('#preview').onclick=()=>run(async()=>{
 validate(doc)
 const place=section==='Links'?getRow()?.place:null
 const target=section==='Layout'?getRow()?.id:place==='footer'?'footer':anchors[section]
 const show=visibleSections(doc)
 const where=show.includes(target)||target==='footer'&&!doc.hidden.includes('footer')?target:show[0]
 const html=await previewPage(doc,where)
 $('#viewer').showModal()
 frameMode(matchMedia('(max-width:760px)').matches)
 $('#frame').srcdoc=html
})
$('#viewer').onclose=()=>$('#frame').removeAttribute('srcdoc')
$('#dismiss').onclick=()=>$('#viewer').close()
$('#wide').onclick=()=>frameMode(false)
$('#narrow').onclick=()=>frameMode(true)
$('#navBtn').innerHTML=icon('Navigation')
$('#logout').innerHTML=icon('exit')
$('#preview').innerHTML=icon('eye')+'Preview'
$('#navBtn').onclick=()=>toggleMenu(true)
$('#shade').onclick=()=>toggleMenu(false)
$('#sections').onclick=e=>{
 const next=e.target.closest('[data-to]')?.dataset.to
 if(next&&!busy)go(next)
}
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&document.body.classList.contains('menu')){toggleMenu(false);$('#navBtn').focus()}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();if(!document.querySelector('dialog[open]'))$('#save').click()}
})
window.addEventListener('beforeunload',e=>{if(changed||busy||revision!==committed){e.preventDefault();e.returnValue=''}})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
let countryList=[]
try{
 const state=await request('state')
 ;({doc,revision,committed,fields,positions,catalog,assets,history:historyRows}=state)
 countryList=Object.keys(positions).map(k=>[k,countryLabel(k)]).sort((a,b)=>a[1].localeCompare(b[1]))
 validate(doc,false)
 ready=true;render();watchPublication()
}catch(e){page.textContent=e.message;$('#status').textContent='Unable to open'}
