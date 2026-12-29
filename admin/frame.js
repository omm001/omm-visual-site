// A fragment in srcdoc normally navigates to the parent URL. Keep preview
// links inside this sandbox and preserve the active section on device changes.
const sections=[...document.querySelectorAll('main>section:not([hidden]),footer:not([hidden])')]
let current=sections.find(s=>s.id===document.documentElement.dataset.start)||sections[0]
let userScrolling=false, pending
function jump(section){
 if(!section)return
 current=section
 userScrolling=false
 // Scroll only the sandbox. Scrolling ancestors can displace a scaled iframe.
 window.scrollTo({top:section.offsetTop,behavior:'instant'})
}
document.addEventListener('click',event=>{
 const a=event.target.closest('a')
 if(!a)return
 event.preventDefault()
 if(a.getAttribute('href')?.startsWith('#')){
  jump(sections.find(s=>s.id===a.hash.slice(1)))
 }else{
  const notice=document.querySelector('#preview-notice')
  notice.textContent='External links are disabled in draft preview.'
  notice.hidden=false
  clearTimeout(notice.timer)
  notice.timer=setTimeout(()=>notice.hidden=true,2600)
 }
})
for(const name of ['wheel','touchmove','keydown','pointerdown']){
 window.addEventListener(name,()=>{userScrolling=true},{passive:true})
}
window.addEventListener('scroll',()=>{
 if(userScrolling)current=sections.findLast(el=>el.getBoundingClientRect().top<=innerHeight*.4)||sections[0]
},{passive:true})
function align(){
 userScrolling=false
 cancelAnimationFrame(pending)
 pending=requestAnimationFrame(()=>{if(!userScrolling)jump(current)})
}
window.addEventListener('load',align)
window.addEventListener('resize',align)
