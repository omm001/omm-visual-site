const uploads=new Map(),versions=[structuredClone(initialDoc)]
const committedMedia=mediaUsed(initialDoc)
let draft=null
const imageURL=path=>uploads.get(path)?.url||'..'+path

function fileData(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=()=>reject(Error('Could not read the image. Select it again.'))
  reader.readAsDataURL(file)
 })
}
async function previewPage(value,where){
 // Object URLs from the owner page cannot be opened by an opaque sandbox.
 // Only embed local files actually referenced by this draft.
 const local=new Map()
 for(const path of mediaUsed(value)){
  const upload=uploads.get(path)
  if(upload)local.set(path,await fileData(upload.file))
 }
 const url=path=>local.get(path)||'..'+path
 const copy=structuredClone(value)
 for(const k of ['portrait','avatar','logo'])if(copy.copy[k])copy.copy[k]=url(copy.copy[k])
 for(const row of [...copy.projects,...copy.skills,...copy.services,...copy.certificates,...copy.blocks])
  if(row.image)row.image=url(row.image)
 return preview(copy)
  .replace(/(src|href)="\//g,'$1="../')
  .replace('<html ', '<html data-start="'+escapeHTML(where)+'" ')
  .replace('</body>', '<div id="preview-notice" role="status" hidden style="position:fixed;bottom:12px;left:5%;width:90%;z-index:100;text-align:center;padding:12px;background:#18191e;color:white;border-radius:12px"></div><script type="module" src="./frame.js"></script></body>')
}
// Read the deployed HTML with no authorization, separately from the owner's API.
// A successful Git commit alone cannot tell us whether Pages has caught up.
async function checkPublicPage(sha){
 const url='../?check='+sha+'-'+Date.now()
 const response=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error('Public page unavailable')
 return (await response.text()).includes('<meta name="portfolio-revision" content="'+sha+'">')
}
async function publishFailed(sha){
 // Public read only. The studio token still only needs Contents access.
 const url='https://api.github.com/repos/omm001/omm-visual-site/actions/workflows/deploy-pages.yml/runs?head_sha='+sha+'&per_page=1'
 const response=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(8000)})
 if(!response.ok)return false
 const run=(await response.json()).workflow_runs?.[0]
 return run?.head_sha===sha&&run.status==='completed'&&run.conclusion!=='success'
}
async function request(path,body){
 if(path==='state')return {...metadata,doc:initialDoc,revision:0,committed:0,history:[]}
 if(path.startsWith('version?v=')){
  const n=Number(path.split('=')[1])
  return {doc:structuredClone(n===-1?draft?.doc:versions[n])}
 }
 if(path==='upload'){
  const image='/media/'+crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[body.type]
  if(!mediaPattern.test(image))throw Error('Choose a JPG, PNG or WebP.')
  uploads.set(image,{file:body,url:URL.createObjectURL(body)})
  return {image}
 }
 if(path==='draft'){
  draft={doc:structuredClone(body.doc),time:new Date().toISOString()}
  return {revision:-1}
 }
 if(path!=='publish')throw Error('Unknown action')
 const content=JSON.stringify(body.doc,null,2)+'\n'
 if(/github_pat_|gh[pousr]_/.test(content))throw Error('Remove credentials before publishing.')
 if(new TextEncoder().encode(content).length>1000000)throw Error('Shorten the portfolio before publishing. The formatted file is too large for GitHub’s content API.')
 const current=await api('/git/ref/heads/main')
 if(current.object.sha!==head)throw Error('The website changed since sign-in. Export your edits and reload to avoid overwriting newer work.')
 const media=mediaUsed(body.doc)
 for(const image of media){
  if(!uploads.has(image)&&!committedMedia.has(image)){
   // A JSON backup can refer to an image that was never published.
   try{await api('/contents/content'+image+'?ref='+head)}
   catch(err){throw Error('Could not find a backup image. Reattach '+image.split('/').pop()+' before publishing. '+err.message)}
  }
 }
 const base=await api('/git/commits/'+head)
 const tree=[{path:'content/portfolio.json',mode:'100644',type:'blob',content}]
 for(const image of media){
  const upload=uploads.get(image)
  if(!upload||committedMedia.has(image))continue
  const encoded=await fileData(upload.file)
  const blob=await api('/git/blobs','POST',{content:encoded.split(',')[1],encoding:'base64'})
  tree.push({path:'content'+image,mode:'100644',type:'blob',sha:blob.sha})
 }
 const next=await api('/git/trees','POST',{base_tree:base.tree.sha,tree})
 const commit=await api('/git/commits','POST',{tree:next.sha,parents:[head],message:'Publish portfolio from owner studio'})
 await api('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false})
 head=commit.sha
 for(const image of media)committedMedia.add(image)
 versions.push(structuredClone(body.doc))
 return {revision:versions.length-1,time:new Date().toISOString()}
}
