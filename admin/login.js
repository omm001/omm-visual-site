const repo='/repos/omm001/omm-visual-site'
const form=document.querySelector('form'), input=form.querySelector('input')
const error=document.querySelector('#error')
if(self!==top) form.remove()
window.addEventListener('pagehide',()=>{input.value='';document.body.replaceChildren()})
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload()})
form.onsubmit=async event=>{
 event.preventDefault()
 const token=input.value.trim()
 input.value=''
 error.textContent=''
 form.inert=true
 try{
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(token))throw Error('Use a fine-grained personal access token.')
  async function call(path,method='GET',data){
   const body=JSON.stringify(data)
   if(body?.includes(token))throw Error('Remove credentials from your content.')
   const r=await fetch('https://api.github.com'+path,{method,body,redirect:'error',credentials:'omit',cache:'no-store',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}})
   if(!r.ok)throw Error([409,422].includes(r.status)?'GitHub rejected the update. Export edits and reload before retrying.':'Check token expiry and repository Contents permissions. GitHub returned '+r.status)
   return r.json()
  }
  const user=await call('/user')
  if(user.id!==268298610||user.login!=='omm001')throw Error('Only @omm001 can access this studio.')
  const info=await call(repo)
  if(info.id!==1515606591||info.owner.id!==user.id||!info.permissions?.push)throw Error('Repository access denied.')
  const api=(path,...args)=>call(repo+path,...args)
  const head=await api('/git/ref/heads/main')
  const file=await api('/contents/content/portfolio.json?ref='+head.object.sha)
  const doc=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
  const studio=await import('./studio.js')
  document.body.className=''
  await studio.start(api,head.object.sha,doc)
 }catch(e){error.textContent=e.message;form.inert=false}
}
