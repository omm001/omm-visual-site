const norm = value => String(value||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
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
