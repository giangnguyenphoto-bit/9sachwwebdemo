import {api,h} from './ui.js'
const host=document.getElementById('editorial')
const aboutLink=document.querySelector('nav a[href="#gioi-thieu"]'),newsLink=document.querySelector('nav a[href="#tin-tuc"]')
const catalog=location.pathname.includes('/modules/')?'#menu':'#catalog'
const date=d=>d.split('-').reverse().join('/')
const body=x=>x.body.split(/\n+/).map(p=>'<p>'+h(p)+'</p>').join('')
const source=x=>x.source?'<a class="original" target="_blank" rel="noopener noreferrer" href="'+h(x.source)+'">Đọc trên 9sach.com.vn ↗</a>':''
const photo=x=>x.image?'<img loading="lazy" src="/dung-chung/assets/'+x.image+'.webp" alt="Bánh 9 Sạch">':''
let posts=[],filter='',page=1
function showNews(){
 const box=document.getElementById('tin-tuc')
 if(!box)return
 const post=posts.find(x=>location.hash==='#tin-tuc/'+x.id)
 if(post){
  box.innerHTML=`<div class="story-detail"><a class="back" href="#tin-tuc">← Tất cả tin tức</a><small>${h(post.category)} · ${date(post.day)}</small><h2>${h(post.title)}</h2>${photo(post)}${body(post)}${source(post)}<a href="${catalog}" class="primary">Xem sản phẩm →</a></div>`
  return
 }
 const list=posts.filter(p=>!filter||p.category===filter)
 box.innerHTML=`<div class="story-top"><h2>Tin tức</h2><div class="topics">${['',...new Set(posts.map(x=>x.category))].map(c=>`<button type="button" data-topic="${h(c)}" aria-pressed="${c===filter}">${h(c||'Tất cả')}</button>`).join('')}</div></div>
 <div class="news-list">${list.slice(0,page*6).map(x=>`<a class="postcard" href="#tin-tuc/${x.id}">${photo(x)}<div><small>${h(x.category)} · ${date(x.day)}</small><h3>${h(x.title)}</h3><p>${h(x.body.split('\n')[0])}</p><b>Đọc tiếp →</b></div></a>`).join('')}</div>${list.length>page*6?'<button data-more class="primary">Xem thêm tin</button>':''}`
}
function route(){
 showNews()
 const key=location.hash.split('/')[0]
 if(key==='#gioi-thieu'||key==='#tin-tuc'){
  document.querySelectorAll('header nav a').forEach(a=>a.classList.toggle('active',a.hash===key))
  document.getElementById(key.slice(1))?.scrollIntoView({block:'start'})
 }else if(catalog==='#catalog'){
  document.querySelectorAll('header nav a').forEach(a=>a.classList.toggle('active',a.hash===catalog))
 }
}
host.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 e.stopPropagation()
 if(b.hasAttribute('data-topic')){filter=b.dataset.topic;page=1;showNews()}
 if(b.hasAttribute('data-more')){page++;showNews()}
})
async function init(){
 const rows=await api('content')
 const x=rows.find(r=>r.id==='about')
 posts=rows.filter(r=>r.id!=='about')
 aboutLink.hidden=!x;newsLink.hidden=!posts.length
 host.innerHTML=(x?`<section id="gioi-thieu">${photo(x)}<div><small>GIỚI THIỆU · 9 SẠCH</small><h2>${h(x.title)}</h2>${body(x)}<div class="story-actions"><a class="primary" href="${catalog}">Chọn bánh →</a>${source(x)}</div></div></section>`:'')+(posts.length?'<section id="tin-tuc"></section>':'')
 if(!posts.some(x=>x.category===filter))filter=''
 route()
}
window.addEventListener('hashchange',route)
window.addEventListener('pageshow',e=>{if(e.persisted)init()})
await init()
