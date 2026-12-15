(()=>{
 const K=kiot,g=guard,$=id=>document.getElementById(id),box=$('confirmBox');
 const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const money=controls.fmt,date=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone});
 const btn=(a,label,id='',cls='')=>'<button data-op="'+a+'" data-id="'+esc(id)+'" class="'+cls+'">'+esc(label)+'</button>';
 const option=(v,t,selected=false)=>'<option value="'+esc(v)+'" '+(selected?'selected':'')+'>'+esc(t)+'</option>';
 const card=(title,desc,body)=>'<section class="box"><h2>'+esc(title)+'</h2><p class="desc">'+esc(desc)+'</p>'+body+'</section>';
 const row=(title,hint,buttons)=>'<div class="item"><div><b>'+esc(title)+'</b><small>'+esc(hint)+'</small></div><div class="buttons">'+buttons+'</div></div>';
 const link=(hash,t)=>'<a class="actionLink" href="#'+hash+'">'+t+' →</a>';
 let branch=new URLSearchParams(location.search).get('branch'),data,shop,mapping,preview,rows,pending,timer,only=false,search='';
 function notify(msg){$('note').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4800)}
 function shops(){
  const list=K.adapter.stores(),suggest=list.find(v=>v.site===branch)?.id,paired=Object.keys(data.kiot.maps).length;
  const options=list.map(r=>option(r.id,r.id+' · '+r.label,(mapping||suggest)===r.id)).join('');
  return card('Ghép mã cửa hàng',paired+' / '+branches.length+' cửa hàng đã ghép. Mỗi mã KiotViet chỉ được ghép với một cửa hàng. Mã gợi ý dựa trên danh sách mẫu.',
  '<label class="mapField">Cửa hàng KiotViet mẫu<select id="dest">'+options+'</select></label><div class="buttons">'+btn('map',mapping?'Lưu ghép mã':'Ghép cửa hàng','','primary')+(mapping?btn('unlink','Bỏ ghép'):'')+(gov.owner()?btn('reset','Khôi phục cấu hình nhánh'):'')+'</div>')+
  (mapping?card('Bước tiếp theo','Chọn từng mã bánh cần cập nhật hoặc chuyển đơn sang sổ giao dịch mẫu.',link('catalog','So sánh sản phẩm')+'　'+link('orders','Xem hàng đợi')):'')+
  card('Danh sách chi nhánh','Chọn cửa hàng để xem và chỉnh cách ghép mã.','<label>Tìm cửa hàng <input id="search" placeholder="Tên hoặc mã mẫu" value="'+esc(search)+'"></label><div id="list"></div>')
 }
 function shopList(){
  $('list').innerHTML=branches.filter(b=>(b.name+' '+(data.kiot.maps[b.id]||'')).toLowerCase().includes(search.trim().toLowerCase())).map(b=>row(b.name,(b.type==='partner'?'Đối tác':'Công ty')+' · '+(data.kiot.maps[b.id]||'Chưa ghép'),b.locked?'Đã khóa':btn('choose',branch===b.id?'Đang xem':'Chọn',b.id))).join('')||'<p>Không tìm thấy cửa hàng.</p>'
 }
 function catalog(){
  if(!mapping)return card('Chưa có mã nguồn','Ghép cửa hàng trước khi đối chiếu giá và tồn.',link('shops','Ghép mã'));
  preview=K.compare(branch,data);
  const editable=gov.owner()&&gov.can('inventory',branch),diff=preview.items.filter(p=>p.changed).length;
  const body=preview.items.map(p=>'<div class="product"><div class="cake"><img src="assets/'+Number(p.id)+'.webp" alt=""><div><b>'+esc(p.name)+'</b><small>'+esc(p.sku)+'</small></div></div><div><small>Giá web → dự kiến</small>'+money(p.oldPrice)+' → <b>'+money(p.price)+'</b>'+(p.locked?'<small>Giữ giá M06 · Nguồn '+money(p.remotePrice)+'</small>':'')+'</div><div><small>Tồn web → dự kiến</small>'+p.oldStock+' → <b>'+p.stock+'</b><small>Nguồn '+p.supply+' · Đã giữ '+p.used+'</small></div>'+
  (p.stock<0?'<strong>Thiếu tồn</strong>':!p.changed?'<span class="good">Đã khớp</span>':editable?'<label><input type="checkbox" name="sku" value="'+p.id+'"> Chọn</label>':'<strong>Lệch</strong>')+'</div>').join('');
  return card('Danh mục · '+preview.items.length+' mã bánh',diff+' mã chênh lệch. KiotViet mẫu cung cấp giá và tổng tồn. Tồn dự kiến đã trừ lượng giữ cho đơn web. Giữ nguyên tên, hình ảnh, trạng thái bán và giá chung M06.',
   body+(editable?'<div class="buttons">'+btn('apply','Xem trước cập nhật','','primary')+btn('select','Chọn các dòng lệch')+'</div>':'<div class="tip">Chỉ chủ hệ thống được cập nhật khi M05 đang bật.</div>'))
 }
 function orders(){
  rows=K.orders(branch,data);
  const shown=rows.filter(x=>!only||!x.blocked||x.error);
  return card('Đơn web → KiotViet mẫu','Chỉ chuyển mã đơn, mã bánh, số lượng, đơn giá, phí, tổng tiền và trạng thái. Không chuyển thông tin người mua. Đơn cập nhật dùng lại mã giao dịch.',
  '<div class="countline"><b>'+rows.filter(x=>!x.blocked).length+' cần chuyển hoặc cập nhật · '+rows.filter(x=>x.error).length+' lỗi</b>'+btn('filter',only?'Hiển thị tất cả':'Chỉ xem đơn cần xử lý')+'</div>'+
  (!mapping?link('shops','Ghép cửa hàng trước khi chuyển'):'')+
  (shown.map(o=>row(o.code+' · '+money(o.payload.total),(o.fixture?'Mẫu M04':o.pos?'Tại quầy M12':'Web M03')+' · '+o.payload.status+' · '+o.state+(o.ref?' · '+o.ref:'')+(o.error?' · '+o.error:''),btn('inspect','Chi tiết',o.code)+(o.blocked?'':btn('send',o.error?'Thử lại':o.ref?'Cập nhật':'Chuyển đơn',o.code,'primary')))).join('')||'<p>Chưa có đơn phù hợp.</p>')+
  (gov.owner()&&gov.can('orders',branch)?'<div class="buttons">'+(!rows.some(x=>x.fixture)?btn('seed','Tạo 6 đơn thử M04'):'')+'<a href="store.html?branch='+encodeURIComponent(branch)+'">Xử lý tại quầy →</a></div>':''))
 }
 function history(){
  const events=g.get('events',[]).filter(x=>(!x.branch||x.branch===branch)&&/M10 ·|KiotViet|^sync$/.test(x.action));
  return card('Nhật ký đồng bộ','Gồm thao tác tại cửa hàng đã chọn và thay đổi kết nối chung S06.',events.map(x=>'<details><summary><b>'+esc(x.action+' · '+x.result)+'</b><small>'+esc(date(x.at)+' · '+x.actor+' · '+x.target)+'</small></summary><p>'+esc(x.before+' → '+x.after)+'</p><small>'+esc(x.reason)+'</small></details>').join('')||'<p>Chưa có hoạt động.</p>')
 }
 function render(){
  try{
   data=K.read();const available=branches.filter(x=>!x.locked);
   shop=available.find(x=>x.id===branch)||available[0];branch=shop?.id;mapping=data.kiot.maps[branch];
   $('actor').textContent=g.roles[g.active().role]+' · Phiên';
   const status=g.paused()?'Dừng khẩn cấp':data.mismatch?'Lệch tồn S06':!data.connected?'Chưa kết nối':data.pause?'Tạm dừng':'Đã kết nối mẫu';
   $('connection').innerHTML='<section class="connect"><div><b><span class="statusDot '+(status==='Đã kết nối mẫu'?'on':'')+'"></span>'+status+'</b><small>Chỉ lưu trên trình duyệt · Không dùng khóa hoặc gửi dữ liệu ra ngoài.</small></div><div class="buttons">'+btn('connect',data.connected?'Ngắt kết nối':'Kết nối mẫu','','primary')+btn('pause',data.pause?'Tiếp tục':'Tạm dừng')+'</div></section>'+
    (data.mismatch||g.paused()?'<p class="warn">Đang chặn đồng bộ. <a href="security.html#sync">Kiểm tra Trung tâm bảo mật →</a></p>':'');
   if(!shop)throw Error('Không có cửa hàng đang mở khóa.');
   $('workspace').hidden=false;$('shop').innerHTML=available.map(b=>option(b.id,b.name,b.id===branch)).join('');
   $('remote').innerHTML='<small>Mã KiotViet mẫu</small><b>'+esc(mapping||'Chưa ghép')+'</b>';
   const views={shops,catalog,orders,history},v=location.hash.slice(1),active=Object.hasOwn(views,v)?v:'shops';
   document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+active?'page':'false'));
   $('results').innerHTML=views[active]();
   if(active==='shops'){$('search').oninput=e=>{search=e.target.value;shopList()};shopList()}
  }catch(e){$('workspace').hidden=true;$('connection').innerHTML='<p class="warn">'+esc(e.message)+'</p>'}
 }
 function confirmAction(title,summary,fn){
  $('question').textContent=title;$('summary').textContent=summary;pending=fn;box.returnValue='';box.querySelector('.primary').hidden=!fn;box.querySelector('button').textContent=fn?'Hủy':'Đóng';box.showModal()
 }
 function choose(id){branch=id;search='';only=false;window.history.replaceState(null,'','?branch='+encodeURIComponent(id)+location.hash);render();window.scrollTo(0,0)}
 function action(a,id){
  K.access();
  if(a==='choose')return choose(id);
  if(a==='filter'){only=!only;render();return}
  if(a==='select'){document.querySelectorAll('[name=sku]').forEach(x=>x.checked=true);return}
  const prefix=shop.name+' · '+(mapping||'Chưa ghép')+'\n',token=K.version(data,branch);
  if(['connect','pause'].includes(a))return confirmAction('Thay đổi kết nối toàn chuỗi?',(a==='connect'?(data.connected?'Ngắt kết nối':'Kết nối mẫu'):(data.pause?'Tiếp tục':'Tạm dừng'))+' · Dùng chung với S06.',()=>{
   if(token!==K.version(K.read(),branch))throw Error('Trạng thái đã thay đổi.');
   return controls.act(a)
  });
  if(['map','unlink','reset'].includes(a)){
   const value=a==='map'?$('dest').value:'';
   return confirmAction(value?'Ghép mã cửa hàng?':'Bỏ ghép mã?',prefix+(value?'Mã mới '+value:'Giữ nguyên giá, tồn, lịch sử và mã giao dịch đã chuyển.')+(a==='reset'?' Xóa trạng thái lỗi của nhánh.':''),()=>K.change(a==='reset'?a:'map',branch,value,token))
  }
  if(a==='seed')return confirmAction('Thêm đơn thử M04?',prefix+'Tạo 6 đơn mẫu tại quầy. Đơn thử cũng hiển thị trong báo cáo M07 khi bộ lọc bao gồm đơn thử.',()=>{g.check();g.need('accounts');return storeService.seed(branch)?'Đã thêm đơn mẫu':'Đã có đơn thử'});
  if(a==='apply'){
   const chosen=preview.items.filter(p=>document.querySelector('[name=sku][value="'+p.id+'"]:checked'));
   if(!chosen.length)throw Error('Chọn ít nhất một mã bánh có chênh lệch.');
   return confirmAction('Cập nhật giá và tồn M05?',prefix+chosen.map(p=>p.name+'\n'+money(p.oldPrice)+' → '+money(p.price)+' · Tồn '+p.oldStock+' → '+p.stock).join('\n')+'\nGiá và tồn mới sẽ hiện trên tiệm bánh mẫu.',()=>K.change(a,branch,'',preview.token,chosen.map(p=>p.id)))
  }
  const r=rows.find(x=>x.code===id),p=r.payload;
  confirmAction(a==='inspect'?'Chi tiết '+id:r.ref?'Cập nhật giao dịch?':'Chuyển đơn mẫu?',prefix+id+' · '+p.status+'\n'+p.lines.map(l=>l.sku+' × '+l.qty+' · '+money(l.price)).join('\n')+(p.discount?'\nƯu đãi −'+money(p.discount):'')+'\nPhí '+money(p.fee)+' · Tổng '+money(p.total),a==='send'?()=>K.change(a,branch,id,r.token):null)
 }
 box.onclose=()=>{if(box.returnValue!=='yes'||!pending)return;try{notify(pending())}catch(e){notify(e.message)}pending=null;render()};
 $('refresh').onclick=render;$('shop').onchange=e=>choose(e.target.value);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-op]');if(b)try{action(b.dataset.op,b.dataset.id)}catch(err){notify(err.message)}});
 window.addEventListener('hashchange',()=>{box.close();render();window.scrollTo(0,0)});
 window.addEventListener('storage',e=>{if([inventory.key,orderService.key,'9s.security.ops'].includes(e.key)){if(box.open){pending=null;box.close();notify('Dữ liệu thay đổi. Kiểm tra lại trước khi xác nhận.')}render()}});
 render()
})();
