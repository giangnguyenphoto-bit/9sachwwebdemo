(()=>{
 const out=document.getElementById('result'),B=baker,can=guard.has('marketing'),support=guard.has('privacy')
 let branch=''
 const row=(a,b)=>'<div class="item"><b>'+a+'</b><span>'+b+'</span></div>'
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 function draw(){
  try{
   B.need()
   const care=!can||location.hash==='#care'&&support
   document.querySelectorAll('nav a').forEach(a=>{a.hidden=a.hash==='#care'?!support:!can;a.setAttribute('aria-current',a.hash===(care?'#care':'#list')?'page':'false')})
   if(care){
    guard.need('privacy')
    const tickets=B.read().tickets
    out.innerHTML='<p class="tip">Chỉ tiếp nhận phiếu mẫu trên trình duyệt này. Không lưu nội dung trò chuyện hay liên hệ khách thật.</p><section class="box"><h2>Yêu cầu CSKH</h2>'+(tickets.map(t=>row(esc(t.code)+' · '+esc(branches.find(b=>b.id===t.branch)?.name||'—')+' · '+new Date(t.at).toLocaleString('vi-VN',{timeZone:config.timeZone}),t.done?'Đã tiếp nhận':'<button class="primary" data-t="'+esc(t.code)+'">Tiếp nhận</button>')).join('')||'Chưa có yêu cầu.')+'</section>'
    return
   }
   const r=B.stats(branch)
   out.innerHTML='<p class="tip">Dữ liệu mẫu trên trình duyệt này. Chỉ tính phiên đồng ý đo lường. Một đơn trong 30 phút với bánh đã thêm từ trợ lý. Loại đơn hủy và hoàn tiền.</p><div class="filters"><select aria-label="Chi nhánh" id="shop"><option value="">Mọi cửa hàng</option>'+branches.map(b=>'<option value="'+esc(b.id)+'">'+esc(b.name)+'</option>').join('')+'</select><button id="reload">Cập nhật</button></div><div id="metrics">'+[['Phiên đồng ý',r.n],['Đã thêm bánh',r.added],['Đơn ghi nhận',r.orders],['Đơn hoàn tất',r.done]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div><section class="box"><h2>Hiệu quả tư vấn</h2>'+row('Phiên có đơn hoàn tất',r.n?(100*r.done/r.n).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'—')+row('Doanh thu bánh sau giảm',r.total.toLocaleString('vi-VN')+' ₫')+'<p><a href="./?chat=1">Thử chọn bánh →</a></p></section>'
   const shop=document.getElementById('shop');shop.value=branch;shop.onchange=()=>{branch=shop.value;draw()};document.getElementById('reload').onclick=draw
  }catch(e){out.textContent=e.message}
 }
 out.onclick=e=>{if(e.target.dataset.t)try{B.close(e.target.dataset.t);draw()}catch(err){out.textContent=err.message}}
 window.addEventListener('hashchange',draw);window.addEventListener('storage',e=>{if([B.key,orderService.key].includes(e.key))draw()});draw()
})()
