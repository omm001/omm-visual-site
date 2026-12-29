import {createHash} from 'node:crypto'
import {createPortfolio} from './portfolio.mjs'
import {readFileSync,readdirSync} from 'node:fs'
const assetDir = new URL('../public/art/',import.meta.url)
const assets = ['/favicon.svg',...readdirSync(assetDir).filter(n=>n.endsWith('.webp')).map(n=>'/art/'+n)]
const load = name => readFileSync(new URL('./'+name,import.meta.url),'utf8')
// Bust the Pages CDN cache when a stylesheet or the animation script changes.
const template = load('portfolio.html').replace(/(href|src)="\/(\w+\.(?:js|css))"/g,(_,attr,file)=>{
  const revision=createHash('sha256').update(load('../public/'+file)).digest('hex').slice(0,12)
  return attr+'="/'+file+'?v='+revision+'"'
})
const fields = JSON.parse(load('fields.json'))
const positions = JSON.parse(load('positions.json'))
const marks = JSON.parse(load('marks.json'))
export const definition={template,fields,positions,marks,assets}
export const {render,validate,mediaUsed}=createPortfolio(definition)
