import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync,existsSync,readdirSync,rmSync} from 'node:fs'
import {readPublished} from './published.mjs'
import {mediaUsed} from '../src/render.mjs'
import assert from 'node:assert/strict'

const source='https://omm-visual-portfolio.infinitelorikeet64.chatgpt.site'
async function get(path,type,limit) {
  const url=new URL(path,source)
  assert.equal(url.origin,source)
  const response=await fetch(url,{redirect:'error',credentials:'omit',cache:'no-store',
    signal:AbortSignal.timeout(25000),headers:{Accept:type}})
  assert.equal(response.status,200,'Public edition is unavailable. The last deployment is preserved.')
  assert.equal(response.headers.get('content-type')?.split(';')[0],type)
  const chunks=[]
  let length=0
  for await (const chunk of response.body) {
    length+=chunk.byteLength
    assert(length<=limit,'Content exceeds the publication limit')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
const html=process.argv[2] ? readFileSync(process.argv[2],'utf8') :
  (await get('/?edition=public','text/html',3*1024*1024)).toString('utf8')
const doc=readPublished(html)
const edition=JSON.stringify(doc,null,2)+'\n'
const key=createHash('sha256').update(edition).digest('hex')+'\n'
const marker='content/last-import.txt'
if(existsSync(marker)&&readFileSync(marker,'utf8')===key){
  console.log('No new edition. Keeping the repository content unchanged.')
  process.exit(0)
}
const images=mediaUsed(doc)
mkdirSync('content/media',{recursive:true})
for(const path of images){
  if(existsSync('content'+path))continue
  const ext=path.split('.').pop()
  const image=await get(path,'image/'+(ext==='jpg'?'jpeg':ext),12*1024*1024)
  const signature=ext==='png'? '89504e470d0a1a0a':ext==='jpg'?'ffd8ff':'52494646'
  assert(image.subarray(0,8).toString('hex').startsWith(signature),'Invalid image.')
  if(ext==='webp')assert.equal(image.toString('ascii',8,12),'WEBP')
  writeFileSync('content'+path,image)
}
for(const filename of readdirSync('content/media')) {
  if(/^[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(filename)&&!images.has('/media/'+filename))rmSync('content/media/'+filename)
}
writeFileSync('content/portfolio.json',edition)
writeFileSync(marker,key)
console.log('Imported the published portfolio with '+doc.projects.length+' projects.')
