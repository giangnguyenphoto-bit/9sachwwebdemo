(()=>{
 const C=cms,$=id=>document.getElementById(id),out=$('result'),can=k=>guard.has(k+'19')
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const option=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>',btn=(a,t)=>'<button type="button" data-act="'+a+'">'+t+'</button>'
 const box=(t,body)=>'<section class="box"><h2>'+t+'</h2>'+body+'</section>'
 const date=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone})
 const media=a=>a?.video?'<video controls playsinline preload="metadata" src="'+esc(a.url)+'"></video>':'<img alt="" src="'+esc(a?.url)+'">'
 let timer,filter=''
 function say(s){$('note').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4500)}
 function action(fn){try{return fn()}catch(e){say(e.name==='QuotaExceededError'?'Đã đầy bộ nhớ. Gỡ tệp chưa dùng.':e.message)}}
 function status(doc){
  const h=doc.history[0],r=C.release(doc)
  const next=doc.history.find(v=>['Đã duyệt','Đã gỡ'].includes(v.state))
  return h.state+(r?' · Đang hiển thị':'')+(next?.state==='Đã duyệt'&&C.time(next.data.start)>Date.now()?' · Đã lên lịch':!r&&h.state==='Đã duyệt'?' · Hết lịch':'')
 }
 function draw(){
  out.onclick=null
  try{
   guard.need('cms');if(!C.enabled())throw Error('M19 đang tắt.')
   const d=C.read(),view=location.hash||'#list'
   $('new19').hidden=!can('write')
   document.querySelectorAll('nav a').forEach(a=>{a.setAttribute('aria-current',a.hash===view?'page':'false');a.hidden=a.hash==='#leads'&&!can('approve')})
   if(view==='#media'){
    out.innerHTML=(can('media')?box('Thêm ảnh hoặc video','<form id="upload"><div class="two19"><label>Tên tệp mẫu<input id="name" maxlength="55" required></label><label>Ảnh hoặc video · tối đa 1 MB<input type="file" id="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" required></label></div><button class="primary">Thêm vào thư viện</button></form>'):'')+'<div class="deck">'+C.library().map(a=>'<article class="ticket">'+media(a)+'<b>'+esc(a.name)+'</b>'+(can('media')&&a.url.startsWith('data:')?btn('remove:'+a.id,'Gỡ tệp'):'')+'</article>').join('')+'</div>'
    if($('upload'))$('upload').onsubmit=e=>{e.preventDefault();const file=$('file').files[0],name=$('name').value.trim()
     if(!file||file.size>1000000||!file.size)return say('Chọn tệp tối đa 1 MB.')
     const reader=new FileReader();reader.onerror=()=>say('Không đọc được tệp.')
     reader.onload=()=>{const url=reader.result,test=document.createElement(file.type.startsWith('video/')?'video':'img')
      test.onerror=()=>say('Không đọc được ảnh hoặc video.')
      test[test.tagName==='IMG'?'onload':'onloadedmetadata']=()=>action(()=>{C.upload(name,url);draw();say('Đã thêm tệp mẫu.')});test.src=url}
     reader.readAsDataURL(file)
    }
    out.onclick=e=>{const id=e.target.dataset.act?.split(':')[1];if(id)action(()=>{C.remove(id);draw()})};return
   }
   if(view==='#leads'){
    guard.need('approve19')
    const log=C.leads()
    out.innerHTML=box('Đồng ý theo chiến dịch',d.docs.filter(doc=>doc.history.some(h=>h.data.kind==='popup')).map(doc=>{
     const rows=log.filter(x=>x.id===doc.id),active=new Map()
     for(const x of rows)if(!active.has(x.browser))active.set(x.browser,x.yes)
     return '<div class="item"><div><b>'+esc(doc.history[0].data.title)+'</b><small>'+rows.length+' lượt cập nhật · '+rows.filter(x=>!x.yes).length+' lượt rút</small></div><strong>'+[...active.values()].filter(Boolean).length+' đang đồng ý</strong></div>'
    }).join('')||'Chưa có popup.');return
   }
   const docs=d.docs.filter(doc=>(view!=='#queue'||doc.history[0].state==='Chờ duyệt')&&(!filter||doc.history[0].data.kind===filter))
   out.innerHTML='<label>Loại nội dung<select id="filter">'+option('','Tất cả')+Object.entries(C.kinds).map(([k,v])=>option(k,v)).join('')+'</select></label>'+box(view==='#queue'?'Chờ duyệt':'Thư mục nội dung',docs.map(doc=>{
    const h=doc.history[0],x=h.data,r=C.release(doc)
    return '<div class="item">'+media(C.asset(x.media))+'<div><b>'+esc(x.title)+'</b><small>'+C.kinds[x.kind]+' · '+status(doc)+'</small><small>'+date(h.at)+' · '+h.by+'</small></div>'+(r?'<a href="./'+(['news','offer','page'].includes(r.data.kind)?'?story='+doc.id:'')+'">Xem trên web</a>':'')+btn(doc.id,'Chi tiết')+'</div>'
   }).join('')||'<p>Chưa có nội dung phù hợp. Các banner mặc định của tiệm bánh vẫn được giữ.</p>')
   $('filter').value=filter;$('filter').onchange=()=>{filter=$('filter').value;draw()}
   out.onclick=e=>{if(e.target.dataset.act)action(()=>editor(e.target.dataset.act))}
  }catch(e){out.textContent=e.message}
 }
 function editor(id){
  guard.need('cms')
  const d=C.read(),doc=d.docs.find(x=>x.id===id),h=doc?.history[0],x=h?.data||{kind:filter||'banner',title:'',body:'',seo:'',scope:'*',sku:6,media:'6',code:'',start:'',end:''}
  const editable=can('write')&&h?.state!=='Chờ duyệt',review=can('approve')&&h?.state==='Chờ duyệt'
  const select=(k,t,items)=>'<label>'+t+'<select id="'+k+'">'+items.map(([v,n])=>option(v,n)).join('')+'</select></label>'
  const field=(k,t,type='text',n=95)=>'<label>'+t+'<input type="'+type+'" id="'+k+'" maxlength="'+n+'"></label>'
  $('new19').hidden=true
  out.innerHTML=btn('back','← Danh sách')+box(doc?status(doc):'Soạn nội dung','<form id="form19"><fieldset '+(editable?'':'disabled')+'><div class="two19">'+select('kind','Loại nội dung',Object.entries(C.kinds))+select('scope','Phạm vi',[['*','Toàn hệ thống'],...[...new Set(branches.map(b=>b.area))].map(a=>['a:'+a,'Khu vực · '+a]),...branches.map(b=>['b:'+b.id,'Cửa hàng · '+b.name])])+'</div>'+field('title','Tiêu đề')+'<label>Lời giới thiệu<textarea rows="4" maxlength="2500" id="body"></textarea></label><div class="two19">'+select('sku','Sản phẩm liên kết',products.map(p=>[p.id,p.name]))+select('media','Ảnh hoặc video',C.library().map(a=>[a.id,a.name]))+select('code','Mã M11',[['','Chọn chương trình'],...promos.read().items.map(p=>[p.code,p.code+' · '+p.name])])+field('seo','Mô tả SEO · tối đa 160 ký tự','text',160)+field('start','Đăng từ · bỏ trống để đăng khi duyệt','datetime-local')+field('end','Gỡ lúc · không bắt buộc','datetime-local')+'</div></fieldset><div id="hint"></div><div class="actions19">'+(editable?'<button class="primary">Lưu nháp</button>':'')+(editable&&h?.state==='Bản nháp'?btn('submit','Gửi duyệt'):'')+(review?btn('approve','Duyệt và đăng theo lịch')+btn('return','Trả về sửa'):'')+(can('approve')&&doc?.history.some(v=>v.state==='Đã duyệt')&&h.state!=='Đã gỡ'?btn('stop','Gỡ khỏi website'):'')+'</div></form>')+
  box('Xem trước bố cục',btn('mobile','Điện thoại')+btn('desktop','Máy tính')+btn('current','Xem bản hiện tại')+'<p id="which19">Bản hiện tại</p><div id="preview" class="preview19"></div>')+
  (doc?box('Lịch sử phiên bản',doc.history.map((v,i)=>'<div class="item"><div><b>V'+(doc.history.length-i)+' · '+esc(v.data.title)+'</b><small>'+date(v.at)+' · '+v.by+' · '+v.state+'</small></div>'+btn('view:'+i,'Xem bản')+(editable&&i?btn('restore:'+i,'Khôi phục nháp'):'')+'</div>').join('')):'')
  const keys=['kind','scope','title','body','sku','media','start','end','seo','code']
  for(const k of keys)$(k).value=x[k]
  const data=()=>({...Object.fromEntries(keys.map(k=>[k,$(k).value.trim()])),sku:+$('sku').value})
  function preview(v){
   const title=v.kind==='product'?products.find(p=>p.id===v.sku)?.name:v.title
   $('code').parentElement.hidden=$('kind').value!=='offer';$('seo').parentElement.hidden=!['page','news','offer'].includes($('kind').value)
   $('body').parentElement.hidden=$('kind').value==='banner'
   $('hint').textContent=v.kind==='banner'?'Banner tối đa 46 ký tự. Chọn ảnh ngang.':v.kind==='product'?'Tiêu đề chỉ dùng trong CMS. Giữ tên SKU và giá gốc, thay ảnh và mô tả.':'Chỉ dùng nội dung mẫu.'
   $('preview').innerHTML=media(C.asset(v.media))+'<div><small>'+C.kinds[v.kind]+'</small><h2>'+esc(title)+'</h2><p>'+esc(v.kind==='banner'?'':v.body)+'</p><b>'+esc(v.kind==='offer'?v.code:v.kind==='popup'?'Đăng ký mẫu':'Xem bánh →')+'</b></div>'
  }
  let dirty=false,historyView=false
  $('form19').oninput=()=>{dirty=true;historyView=false;$('which19').textContent='Thay đổi chưa lưu';preview(data())}
  function apply(a,value){action(()=>{const docId=C.change(id,d.rev,a,value);editor(docId);say('Đã cập nhật · '+C.read().docs.find(z=>z.id===docId).history[0].state)})}
  $('form19').onsubmit=e=>{e.preventDefault();apply('save',data())}
  out.onclick=e=>{
   const [a,i]=(e.target.dataset.act||'').split(':')
   if(!a)return
   if(a==='back')return draw()
   if(['mobile','desktop'].includes(a)){$('preview').classList.toggle('mobile',a==='mobile');$('preview').scrollIntoView({block:'center'});return}
   if(a==='current'){historyView=false;$('which19').textContent='Bản hiện tại';preview(data());return}
   if(a==='view'){historyView=true;$('which19').textContent='Đang xem V'+(doc.history.length-i)+' · '+doc.history[i].state;preview(doc.history[i].data);$('preview').scrollIntoView({block:'center'});return}
   if(historyView&&a!=='restore')return say('Chọn Xem bản hiện tại trước khi chuyển trạng thái.')
   if(dirty)return say('Hãy lưu nháp trước khi tiếp tục.')
   if(a==='stop'&&!confirm('Gỡ nội dung này trong bản demo?'))return
   apply(a,Number(i))
  }
  preview(x);window.scrollTo(0,0)
 }
 $('new19').onclick=()=>action(()=>editor(''))
 window.addEventListener('hashchange',draw);draw()
})()
