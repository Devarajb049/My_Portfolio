const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const toggle = $('#toggle')
function menu(open) {
  $('#menu').classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', String(open))
  toggle.textContent = open ? 'Close' : 'Menu'
}
toggle.onclick = () => menu(!$('#menu').classList.contains('open'))
document.addEventListener('click', e => { if (!toggle.contains(e.target)) menu(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#menu').classList.contains('open')) { menu(false); toggle.focus() }
})
function theme(dark) {
  document.documentElement.classList.toggle('dark',dark)
  $('#theme').setAttribute('aria-pressed',String(dark))
}
try { theme(localStorage.getItem('db-mode') === 'dark') } catch {}
$('#theme').onclick = () => {
  const dark = !document.documentElement.classList.contains('dark')
  theme(dark)
  try { localStorage.setItem('db-mode',dark?'dark':'light') } catch {}
}
const spy = new IntersectionObserver(entries => {
  for(const entry of entries) if(entry.isIntersecting) {
    all('.links a').forEach(a=>a.classList.toggle('active',a.hash === '#'+entry.target.id))
  }
},{rootMargin:'-20% 0px -55% 0px'})
all('section').forEach(section => spy.observe(section))

// Swipe deck with native touch scrolling and keyboard controls
const deck = $('#deck')
const cards = all('.cred-card')
function step() { return cards[1].offsetLeft - cards[0].offsetLeft }
function updateDeck() {
  const max = deck.scrollWidth - deck.clientWidth
  $('#prev').disabled = deck.scrollLeft < 2
  $('#next').disabled = deck.scrollLeft >= max - 2
  const first = Math.floor((deck.scrollLeft+2)/step())+1
  const last = Math.min(cards.length, Math.floor((deck.scrollLeft+deck.clientWidth+22)/step()))
  $('#count').value = (last>first ? first+'–'+last : first)+' / '+cards.length
}
function shiftDeck(n) {
  deck.scrollBy({left:n*step(),behavior:motion.matches?'instant':'smooth'})
}
$('#prev').onclick = () => shiftDeck(-1)
$('#next').onclick = () => shiftDeck(1)
deck.addEventListener('scroll', updateDeck)
new ResizeObserver(updateDeck).observe(deck)
all('.cred-card,.profiles-grid .profile-card').forEach(card=>{
  card.onpointermove = e => {
    if(motion.matches || e.pointerType==='touch') return
    const r=card.getBoundingClientRect()
    card.style.setProperty('--x',e.clientX-r.left+'px')
    card.style.setProperty('--y',e.clientY-r.top+'px')
  }
  card.onpointerleave = ()=>card.style.removeProperty('--x')
})
all('.marquee-track').forEach(track=>{
  const unique=new Set()
  for(const item of [...track.children]){
    const name=item.textContent.trim()
    if(unique.has(name)) item.remove()
    else unique.add(name)
  }
  for(const item of [...track.children]){
    const clone=item.cloneNode(true)
    clone.setAttribute('aria-hidden','true')
    track.append(clone)
  }
})
$('#email').onsubmit = e => {
  e.preventDefault()
  const body = 'Hi Deva Raj, my name is '+$('#contact-name').value+' ('+$('#contact-email').value+').\n\n'+$('#contact-message').value
  location.href = 'mailto:bhojanapudevaraj@gmail.com?subject=Portfolio%20enquiry&body='+encodeURIComponent(body)
}
// Contour lines across the portrait
const canvas = $('canvas'), ctx=canvas.getContext('2d')
const artButton=$('#pause-art')
let paused=false, lastPaint=0
artButton.onclick=()=>{
  paused=!paused
  document.body.classList.toggle('art-paused',paused)
  artButton.innerHTML=paused?'&#9654;':'&#10074;&#10074;'
  artButton.setAttribute('aria-label',paused?'Resume background animation':'Pause background animation')
  if(paused)cancelAnimationFrame(frame)
  else {start+=performance.now()-lastPaint;draw()}
}
let start=0,frame,visible=false, pointer=0
function draw(now=performance.now()) {
  if(visible&&!motion.matches&&!paused){
    frame=requestAnimationFrame(draw)
    if(now-lastPaint<32 && now!==start && lastPaint>0)return
  }
  lastPaint=now
  const t=motion.matches?0:Math.max(0,now-start)
  const w=canvas.width,h=canvas.height
  ctx.clearRect(0,0,w,h)
  for(let i=0;i<34;i++){
    ctx.beginPath()
    for(let x=0;x<=w+4;x+=4) {
      const u=x/w
      const y=h*(.4+i*.021+.15*Math.sin(u*6+t*.00065+pointer+i*.07)+.18*Math.sin(3*u))
      ctx.lineTo(x,y)
    }
    ctx.strokeStyle=i%6===0?'#97abff':'#c2edff99'
    ctx.lineWidth=w/890
    ctx.stroke()
  }

}
function reset(){
  cancelAnimationFrame(frame)
  lastPaint=0;start=performance.now()
  canvas.width=canvas.clientWidth*2
  canvas.height=canvas.clientHeight*2
  draw()
}

new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;reset()}).observe(canvas)
new ResizeObserver(reset).observe(canvas)
motion.addEventListener('change',reset)

// Keep the accessible name intact while revealing individual letters.
const nameLine = $('.text-highlight')
const fullName = nameLine.textContent
nameLine.setAttribute('aria-label',fullName)
nameLine.replaceChildren(...[...fullName].map((char,index)=>{
  if(char===' ') return document.createTextNode(' ')
  const span=document.createElement('span')
  span.className='letter'
  span.setAttribute('aria-hidden','true')
  span.textContent=char
  span.style.setProperty('--i',index)
  return span
}))
for(const tile of all('.project-thumb')){
  tile.addEventListener('pointermove',event=>{
    if(motion.matches || event.pointerType!=='mouse') return
    const rect=tile.getBoundingClientRect()
    tile.style.setProperty('--dx',((event.clientX-rect.left)/rect.width-.5)*18+'px')
    tile.style.setProperty('--dy',((event.clientY-rect.top)/rect.height-.5)*14+'px')
  })
  tile.addEventListener('pointerleave',()=>{
    tile.style.removeProperty('--dx')
    tile.style.removeProperty('--dy')
  })
}

;(()=>{
  const allowed=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)')
  const ring=document.createElement('span')
  ring.className='cursor-orbit'
  ring.setAttribute('aria-hidden','true')
  const modal=document.querySelector('#viewer')
  let x=0,y=0,dx=0,dy=0,id=0,active=false
  function follow(){
    x+=(dx-x)*.23
    y+=(dy-y)*.23
    ring.style.transform='translate3d('+x+'px,'+y+'px,0)'
    id=Math.abs(dx-x)+Math.abs(dy-y)>.35?requestAnimationFrame(follow):0
  }
  function hide(){
    active=false
    ring.style.opacity=0
    cancelAnimationFrame(id)
    id=0
  }
  document.addEventListener('pointermove',e=>{
    if(!allowed.matches || e.pointerType!=='mouse'||e.target.closest('input,textarea'))return hide()
    const host=modal.open?modal:document.body
    if(ring.parentNode!==host)host.append(ring)
    dx=e.clientX;dy=e.clientY
    if(!active){x=dx;y=dy;active=true;ring.style.opacity=1}
    ring.classList.toggle('over',!!e.target.closest('a,button'))
    if(!id)follow()
  },{passive:true})
  document.addEventListener('pointerdown',e=>{
    if(!allowed.matches || e.pointerType!=='mouse'||e.target.closest('input,textarea'))return
    const wave=document.createElement('span')
    wave.className='cursor-wave'
    wave.style.transform='translate('+e.clientX+'px,'+e.clientY+'px)'
    ;(modal.open?modal:document.body).append(wave)
    setTimeout(()=>wave.remove(),520)
  })
  document.documentElement.addEventListener('pointerleave',hide)
  window.addEventListener('blur',hide)
  modal.addEventListener('close',hide)
  allowed.onchange=hide
})()

const portraitDialog=document.querySelector('#viewer')
document.querySelector('.zoom-face').onclick=()=>portraitDialog.showModal()
document.querySelector('#dismiss').onclick=()=>portraitDialog.close()
portraitDialog.onclick=e=>{if(e.target===portraitDialog)portraitDialog.close()}
