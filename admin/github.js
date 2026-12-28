const uploads=new Map(),versions=[structuredClone(initialDoc)]
const imageURL=path=>uploads.get(path)?.url||'..'+path
function previewPage(value){
 const copy=structuredClone(value)
 for(const k of ['portrait','avatar','logo'])if(copy.copy[k])copy.copy[k]=imageURL(copy.copy[k])
 for(const row of [...copy.projects,...copy.skills,...copy.services,...copy.certificates,...copy.blocks])
  if(row.image)row.image=imageURL(row.image)
 return preview(copy).replace(/(src|href)="\//g,'$1="../')
}
async function request(path,body){
 if(path==='state')return {...metadata,doc:initialDoc,revision:0,live:0,history:[]}
 if(path.startsWith('version?v='))return {doc:structuredClone(versions[Number(path.split('=')[1])])}
 if(path==='upload'){
  const image='/media/'+crypto.randomUUID()+'.'+({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[body.type]
  if(!mediaPattern.test(image))throw Error('Choose a JPG, PNG or WebP.')
  uploads.set(image,{file:body,url:URL.createObjectURL(body)})
  return {image}
 }
 if(path==='draft')return {revision:-1}
 if(path!=='publish')throw Error('Unknown action')
 const content=JSON.stringify(body.doc,null,2)+'\n'
 if(/github_pat_|gh[pousr]_/.test(content))throw Error('Remove credentials before publishing.')
 const base=await api('/git/commits/'+head)
 const tree=[{path:'content/portfolio.json',mode:'100644',type:'blob',content}]
 for(const image of mediaUsed(body.doc)){
  const upload=uploads.get(image)
  if(!upload)continue
  const bytes=new Uint8Array(await upload.file.arrayBuffer())
  let binary=''
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
  const blob=await api('/git/blobs','POST',{content:btoa(binary),encoding:'base64'})
  tree.push({path:'content'+image,mode:'100644',type:'blob',sha:blob.sha})
 }
 const next=await api('/git/trees','POST',{base_tree:base.tree.sha,tree})
 const commit=await api('/git/commits','POST',{tree:next.sha,parents:[head],message:'Publish portfolio from owner studio'})
 await api('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false})
 head=commit.sha
 versions.push(structuredClone(body.doc))
 return {revision:versions.length-1,time:new Date().toISOString()}
}
