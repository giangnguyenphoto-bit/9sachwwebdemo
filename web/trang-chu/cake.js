const $=q=>document.querySelector(q),nav=$('nav'),menu=$('#menu'),dlg=$('dialog')
function toggle(open){nav.classList.toggle('show',open);menu.setAttribute('aria-expanded',open)}
menu.onclick=()=>toggle(!nav.classList.contains('show'));nav.onclick=()=>toggle(false)
const flavors=[['Dec','Sầu riêng nguyên bản','Mùi sầu riêng thơm đậm, xen giữa những lớp crepe vàng mỏng và kem mềm.'],['Pan','Sầu riêng lá dứa','Lá dứa thơm dịu ôm lấy phần nhân sầu riêng vàng, tạo nên từng lớp xanh, trắng và vàng.'],['Cho','Sô cô la hạnh nhân','Vị đắng nhẹ của sô cô la cân bằng vị béo của sầu riêng. Hạnh nhân giòn tan sau mỗi lần cắn.']]
for(const [pic,name,desc] of flavors){
 const b=document.createElement('button')

 b.onclick=()=>{$('article img').src='/trang-chu/'+pic+'.webp';$('article img').alt=name;$('article h2').textContent=name;$('article p').textContent=desc;dlg.showModal()}
 const panel=document.createElement('section')
 panel.className='panel'
 panel.innerHTML='<div class="product" role="img" aria-label="'+name+'"></div><div><h2>'+name+'</h2><p>'+desc+'</p></div>'
 b.textContent='Xem cận cảnh';b.className='pill';const link=document.createElement('a')
 link.href='/khach-hang/index.html#catalog';link.className='pill buy';link.textContent='Đặt bánh →'
 const actions=document.createElement('div');actions.className='actions';actions.append(b,link)
 panel.lastChild.append(actions);$('.panels').append(panel)
}
$('.close').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
const info=[['Vỏ crepe mỏng','Lớp vỏ vàng, mềm và hơi gợn ở mép. Khi xắn xuống, từng lá bánh mỏng tách nhẹ theo đầu nĩa.'],['Kem tươi mềm mịn','Lớp kem mát dịu nằm giữa những lá crepe, quyện vào phần cơm sầu riêng béo ngậy.'],['Nhân sầu riêng thật','Phần nhân vàng ươm để lộ những thớ sầu riêng. Cắn một miếng là nhận ra ngay mùi thơm quen thuộc.']]
const wrap=$('#layers'),buttons=[...document.querySelectorAll('.controls button')],stack=$('.stack'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
buttons.forEach((b,i)=>b.onclick=()=>scrollTo({top:wrap.offsetTop+(wrap.offsetHeight-innerHeight)*[.12,.5,.91][i],behavior:'instant'}))
let active=-1,last=-1
function draw(t){
 const ease=x=>{x=Math.min(1,Math.max(x,0));return x*x*(3-2*x)}
 const a=ease(t/.36),b=ease((t-.33)/.34),d=ease((t-.66)/.32)
 const gaps=[.115+.325*a,.115+.325*b,.115+.32*d]
 const total=gaps.reduce((x,y)=>x+y)
 const width=stack.clientWidth
 const scale=Math.min(1.12,stack.parentElement.clientHeight*.92/(width*(total+.44)))
 let y=-total/2
 stack.style.transform='scale('+scale+') rotateY('+(reduce?0:6*Math.sin(2*Math.PI*t))+'deg)'
 Array.from(stack.children).forEach((el,i)=>{
 const z=(3-i)*7
 el.style.transform='translate3d(0,calc(-50% + '+y*width+'px),'+z+'px)'
 y+=gaps[i]||0
 })
}
function render(){
 let p=Math.min(1,Math.max(0,(scrollY-wrap.offsetTop)/(wrap.offsetHeight-innerHeight))),a=Math.min(2,Math.floor(p*3))
 if(active!==a){active=a;$('.note h2').textContent=info[a][0];$('.note p').textContent=info[a][1];buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===a))}
 if(last!==p){draw(reduce?1:p);last=p}
 updateMotion()
}
window.onresize=()=>{last=-1;render()};let pending=false;onscroll=()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;render()})}};const all=q=>Array.from(document.querySelectorAll(q)),stage=$('.stage'),plates=all('.table button'),labels=all('h1 span'),bits=all('.bits i'),tabs=all('.switch button'),panels=all('.panel'),colors=['#ad400c','#316531','#421d1c']
const clamp=x=>Math.max(0,Math.min(1,x)),mod=x=>(x%3+3)%3
let phase=0,origin=0,progress=0,index=-1,playing=!reduce,timer,frame,display=0
function paint(v){
 display=v
 const n=mod(Math.round(v))
 if(index!==n){
 index=n;stage.style.backgroundColor=colors[n]
 tabs.forEach((el,i)=>el.setAttribute('aria-pressed',i===n))
 bits.forEach((el,i)=>{const k=[[0,1,1,0],[1,1,0,1],[2,3,3,2]][n][i];el.style.backgroundPosition=(k%2*100)+'% '+(Math.floor(k/2)*100)+'%'})
 }
 plates.forEach((el,i)=>{
 const d=mod(i-v+1.5)-1.5,r=d*2*Math.PI/3,z=Math.cos(r)
 el.style.transform='translate3d('+Math.sin(r)*57+'%,'+(-20+z*19)+'%,0) scale('+(0.82+.18*z)+')'
 el.style.zIndex=String(100+Math.round(z*80))
 labels[i].style.opacity=clamp(1-Math.abs(d)*1.48)
 labels[i].style.translate='0 '+d*82+'%'
 })
 bits.forEach((el,i)=>{const f=v*2*Math.PI/3+i*2;el.style.transform='translateY('+Math.sin(f)*14+'%) rotate('+(i%2?1:-1)*(24+Math.cos(f)*32)+'deg) scale('+(1-.42*Math.sin(v*Math.PI)**2)+')'})
}
function move(target){
 cancelAnimationFrame(frame)
 const from=display,started=performance.now()
 phase=target
 function tick(now){
 const x=reduce?1:clamp((now-started)/950)
 paint(from+(target-from)*(.5-.5*Math.cos(x*Math.PI)))
 if(x<1)frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
function autoplay(){
 clearTimeout(timer)
 if(playing&&!progress&&!document.hidden)timer=setTimeout(()=>{move(phase+1);autoplay()},3200)
}
function togglePlay(value){
 playing=value;$('.play').textContent=value?'Ⅱ':'▶︎';$('.play').setAttribute('aria-label',value?'Tạm dừng chuyển động':'Tự động chuyển vị');autoplay()
}
$('.play').onclick=()=>{if(progress)scrollTo({top:0,behavior:'instant'});togglePlay(!playing)}
document.addEventListener('visibilitychange',autoplay)
for(let i=0;i<3;i++){
 panels[i].style.setProperty('--color',colors[i])
 tabs[i].onclick=plates[i].onclick=()=>{
 togglePlay(false)
 const target=display+mod(i-display+1.5)-1.5
 origin=target-Math.floor(progress*2)-(.5-.5*Math.cos(Math.PI*(progress*2%1)))
 move(target)
 }
}
function updateMotion(){
 const p=clamp(scrollY/Math.max(1,$('#show').offsetHeight-stage.offsetHeight))
 if(p!==progress){
 cancelAnimationFrame(frame)
 if(!progress)origin=display
 progress=p;phase=origin+Math.floor(p*2)+(.5-.5*Math.cos(Math.PI*(p*2%1)))
 paint(reduce?Math.round(phase):phase)
 if(!p){move(Math.round(phase));autoplay()}else clearTimeout(timer)
 $('.play').hidden=!!p
 }
 panels.forEach(el=>{
 const t=clamp(el.getBoundingClientRect().top/innerHeight)
 if(reduce)return
 el.firstChild.style.transform='translateX('+(-30*t)+'%) rotate('+(-32*t)+'deg) scale('+(1-.25*t)+')'
 el.lastChild.style.transform='translateY('+t*100+'px)'
 el.lastChild.style.opacity=1-t
 })
}
const params=new URLSearchParams(location.search)
for(const a of document.querySelectorAll('a[href^="/khach-hang/"]')){
 const url=new URL(a.href)
 for(const k of ['branch','utm_source','utm_medium','utm_campaign','utm_content','utm_term'])if(params.has(k))url.searchParams.set(k,params.get(k))
 a.href=url.href
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('show')){toggle(false);menu.focus()}})
document.addEventListener('click',e=>{if(!e.target.closest('header'))toggle(false)})
paint(0);render();autoplay()
