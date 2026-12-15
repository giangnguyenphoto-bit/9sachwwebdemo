(()=>{
 if(!flags.M01)return
 const C=cms,container=$('#stories19'),original=document.title,story=new URLSearchParams(location.search).get('story'),seen=new Set()
 let live=[],stamp19='',shown=''
 const pic=x=>{const src=x&&C.asset(x.media)?.url;return src&&/^(assets\/\d+\.webp|data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+)$/.test(src)?src:null}
 window.pic19=id=>pic(live.find(x=>x.kind==='product'&&x.sku===id))
 window.desc19=id=>{const x=live.find(x=>x.kind==='product'&&x.sku===id);return x?esc(x.body).replaceAll('\n','<br>'):''}
 window.slides19=()=>live.filter(x=>x.kind==='banner').map(x=>[x.sku,esc(x.title),'#ffea9f',pic(x)])
 function media(x){
  const a=C.asset(x.media)
  if(!a)return ''
  return a.video?'<video controls playsinline preload="metadata" src="'+esc(a.url)+'"></video>':'<img src="'+esc(a.url)+'" alt="'+esc(x.title)+'">'
 }
 function pop(x){
  seen.add(x.id);shown=x.id
  const yes=C.leads().find(y=>y.id===x.id&&guard.mine(y))?.yes
  modal('<div class="pop19">'+media(x)+'<h2>'+esc(x.title)+'</h2><p>'+esc(x.body)+'</p><small>Hồ sơ trình duyệt mẫu · Chỉ cho chiến dịch này. Không gửi tin thật.</small>'+(yes?'<p>Đã đăng ký nhận tin mẫu.</p><button id="opt19" class="plain">Rút đồng ý</button>':'<label><input type="checkbox" id="check19"> Tôi đồng ý lưu lựa chọn và nhận tin mẫu.</label><button class="primary" id="opt19" disabled>Đăng ký mẫu</button>')+'<button class="plain" data-close>Đóng</button></div>')
  if(!yes)$('#check19').onchange=e=>$('#opt19').disabled=!e.target.checked
  $('#opt19').onclick=()=>{try{C.choice(x.id,state.branch,!yes);dlg.close();notify(yes?'Đã rút đồng ý':'Đã đăng ký mẫu');window.refresh19()}catch(e){notify(e.message)}}
 }
 function view(x){
  return '<div class="entry19">'+media(x)+'<div><small>'+C.kinds[x.kind]+' · Demo</small><h2>'+esc(x.title)+'</h2><p>'+esc(x.body)+'</p>'+(x.kind==='offer'?'<p>Mã mẫu <b>'+esc(x.code)+'</b> · Kiểm tra điều kiện tại giỏ.</p>':'')+'<button class="primary" data-detail="'+x.sku+'">Xem bánh</button> <a href="./">Về tiệm bánh</a></div></div>'
 }
 function refresh(){
  if(!container)return
  try{
   if(!C.enabled()){live=[];container.hidden=true;document.body.classList.remove('reading19');document.title=original;if($('#opt19'))dlg.close();return}
   const items=list()
   live=C.live(state.branch).filter(x=>items.some(p=>p.id===x.sku))
   stamp19=live.map(x=>x.id+x.at).join()
   if(shown&&$('#opt19')&&!live.some(x=>x.id===shown))dlg.close()
   const article=live.find(x=>x.id===story&&['page','news','offer'].includes(x.kind))
   const full=article&&!saved()&&!location.hash
   document.title=full?article.title+' · 9 Sạch':original
   let meta=$('meta[name="description"]')
   if(full){if(!meta){meta=document.createElement('meta');meta.name='description';document.head.append(meta)}meta.content=article.seo||article.body.slice(0,160)}
   else if(meta?.dataset?.original!==undefined)meta.content=meta.dataset.original
   else if(story&&meta)meta.remove()
   document.body.classList.toggle('reading19',!!full)
   container.hidden=saved()
   container.innerHTML=full?view(article):live.filter(x=>['page','news','offer','popup'].includes(x.kind)).map(x=>'<button data-story="'+x.id+'">'+media(x)+'<span><small>'+C.kinds[x.kind]+' · Mẫu</small><b>'+esc(x.title)+'</b></span>→</button>').join('')
   if(story&&!article&&!location.hash)container.insertAdjacentHTML('afterbegin','<p>Nội dung chưa mở tại cửa hàng này. <a href="./">Về trang chủ</a></p>')
   const active=[...new Set(C.leads().filter(y=>guard.mine(y)).map(y=>y.id))].filter(id=>C.leads().find(y=>y.id===id&&guard.mine(y))?.yes)
   if(active.length)container.insertAdjacentHTML('beforeend','<button id="withdraw19">Rút đồng ý nhận tin mẫu M19 ('+active.length+')</button>')
   if($('#withdraw19'))$('#withdraw19').onclick=()=>{for(const id of active)C.choice(id,state.branch,false);refresh();notify('Đã rút đồng ý M19')}
   container.hidden=container.hidden||!container.childElementCount
   const popup=live.find(x=>x.kind==='popup'&&!seen.has(x.id)&&!C.leads().some(y=>y.id===x.id&&guard.mine(y)))
   if(popup&&!location.search&&!location.hash&&!dlg.open)pop(popup)
  }catch{live=[];container.hidden=true;document.body.classList.remove('reading19')}
 }
 container.addEventListener('click',e=>{
  const id=e.target.closest('[data-story]')?.dataset.story
  if(!id)return
  const x=live.find(x=>x.id===id)
  if(x?.kind==='popup')pop(x);else location.assign('./?story='+encodeURIComponent(id))
 })
 window.refresh19=refresh
 function reload(){refresh();render()}
 window.addEventListener('storage',e=>{if([C.key,C.mediaKey,C.leadKey,gov.key,'9sach.demo.m11.v1'].includes(e.key))reload()})
 window.addEventListener('pageshow',reload)
 setInterval(()=>{try{if(C.live(state.branch).filter(x=>list().some(p=>p.id===x.sku)).map(x=>x.id+x.at).join()!==stamp19)reload()}catch{}},15000)
 reload()
})()
