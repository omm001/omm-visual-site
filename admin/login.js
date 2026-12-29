const repo='/repos/omm001/omm-visual-site'
const form=document.querySelector('form'), input=form.querySelector('input')
const error=document.querySelector('#error')
if(self!==top){
 const notice=document.createElement('p')
 notice.textContent='Open Portfolio Studio in its own tab to sign in.'
 form.replaceWith(notice)
}
window.addEventListener('pagehide',()=>{input.value='';document.body.replaceChildren()})
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload()})
form.onsubmit=async event=>{
 event.preventDefault()
 if(self!==top||form.inert)return
 const token=input.value.trim()
 input.value=''
 error.textContent=''
 form.inert=true
 form.querySelector('button').textContent='Checking access…'
 try{
  if(!/^github_pat_[a-zA-Z0-9_]+$/.test(token))throw Error('Use a fine-grained personal access token.')
  async function call(path,method='GET',data){
   const body=JSON.stringify(data)
   if(body?.includes(token))throw Error('Remove credentials from your content.')
   const controller=new AbortController()
   const timer=setTimeout(()=>controller.abort(),method==='GET'?30000:120000)
   try{
    const r=await fetch('https://api.github.com'+path,{method,body,redirect:'error',credentials:'omit',cache:'no-store',
     signal:controller.signal,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'}})
    if(!r.ok){
     if(r.status===401)throw Error('GitHub rejected the token. Check that it is correct and has not expired.')
     if(r.status===429||r.status===403&&r.headers.get('X-RateLimit-Remaining')==='0')throw Error('GitHub’s request limit was reached. Wait before trying again.')
     if(r.status===403||r.status===404)throw Error('Check that the token covers omm-visual-site with read and write access to Contents.')
     if([409,422].includes(r.status))throw Error('GitHub rejected the update. Export edits and reload before retrying.')
     throw Error('GitHub returned '+r.status+'. Try again shortly.')
    }
    return await r.json()
   }catch(e){
    if(e.name==='AbortError'||e instanceof TypeError)throw Error(method==='PATCH'?
     'Connection lost. Check the repository for your commit before retrying.':
     'Could not reach GitHub. Check your connection and try again.')
    throw e
   }finally{clearTimeout(timer)}
  }
  const user=await call('/user')
  if(user.id!==268298610||user.login!=='omm001')throw Error('Only @omm001 can access this studio.')
  const info=await call(repo)
  if(info.id!==1515606591||info.owner.id!==user.id||!info.permissions?.push)throw Error('Repository access denied.')
  const api=(path,...args)=>call(repo+path,...args)
  const head=await api('/git/ref/heads/main')
  const file=await api('/contents/content/portfolio.json?ref='+head.object.sha)
  if(file.encoding==='none'||!file.content)throw Error('GitHub could not load the portfolio file. Check its size and contents.')
  const doc=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
  const studio=await import('./studio.js')
  document.body.className=''
  await studio.start(api,head.object.sha,doc)
 }catch(e){
  error.textContent=e.message
  form.querySelector('button').textContent='Sign in'
  form.inert=false
  input.focus()
 }
}
