let cart=cartService.load(state.branch),pendingBranch,writeOK=true;
function resetCart(){cart=cartService.empty(state.branch);writeOK=cartService.save(cart)}
function cartBadge(){
 const n=Object.values(cart.items).reduce((a,b)=>a+b,0);
 $('#basket').hidden=false;$('#qty').textContent=n;
 $('#basket').setAttribute('aria-label','Giỏ hàng, '+n+' sản phẩm')
}
function addButton(p,compact){
 if(p.paused)return compact?'':'<button class="primary" disabled>Tạm ngưng nhận đơn</button>';
 const limit=(cart.items[p.id]||0)>=p.stock;
 if(compact&&!p.stock)return '';
 const label=limit?(p.stock?'Đã thêm tối đa':'Hết bánh'):'Thêm vào giỏ';
 return '<button class="'+(compact?'quick':'primary')+'" data-add="'+p.id+'" aria-label="'+label+' · '+p.name+'" '+(limit?'disabled':'')+'>'+(compact?(limit?'✓':'+'):label+' · '+money(p.price))+'</button>'
}
function changeBranch(id,back,fromCart,point){
 const done=()=>{if(fromCart)showCart();else if(back&&list().some(p=>p.id===detailId))detail(detailId);else dlg.close()};
 if(id===state.branch)return done();
 const rows=cartService.lines(cart,id);
 const apply=()=>{
  cart=cartService.transfer(cart,id);state.branch=id;
  if(point!=null){cart.point=point;cart.zone=deliveryService.route(id,point).zone}
  writeOK=cartService.save(cart);persist('Đã chọn '+current().name);render();done()
 };
 if(!rows.length)return apply();
 pendingBranch={apply,cancel:done};
 const name=service.stores().find(b=>b.id===id).name;
 modal('<h2>Đổi cửa hàng?</h2><p>'+current().name+' → <b>'+name+'</b></p>'+
 rows.map(p=>'<div class="change"><b>'+p.name+'</b><p>'+money(p.oldPrice)+' → '+money(p.price)+'</p>'+
 (!p.qty?'<strong>Hết bánh · Sẽ xóa khỏi giỏ</strong>':p.qty<p.before?'<strong>Giảm từ '+p.before+' còn '+p.qty+' bánh</strong>':'Giữ số lượng '+p.qty)+'</div>').join('')+
 '<p>Tạm tính mới <b>'+money(rows.reduce((s,p)=>s+p.price*p.qty,0))+'</b></p><p class="muted">Vui lòng kiểm tra lại ưu đãi, vùng giao hàng và giờ nhận sau khi đổi cửa hàng.</p><button class="primary" data-accept>Đổi và cập nhật giỏ</button><button class="plain" data-cancel>Giữ cửa hàng hiện tại</button>')
}
function options(rows,value,hint){
 return '<option value="">'+hint+'</option>'+rows.map(x=>'<option value="'+x.id+'" '+(x.id===value?'selected':'')+'>'+x.label+'</option>').join('')
}
function itemRow(p,review){
 const id=p.id;
 return '<div class="line"><img src="assets/'+id+'.webp" alt=""><div><b>'+p.name+'</b><small>'+p.size+' · '+money(p.price)+(review?' × '+p.qty:'')+'</small>'+
 (review?'':'<div class="step"><button data-minus="'+id+'" aria-label="Giảm '+p.name+'" '+(p.qty<=1?'disabled':'')+'>−</button>'+p.qty+'<button data-plus="'+id+'" aria-label="Tăng '+p.name+'" '+(p.qty>=p.stock?'disabled':'')+'>+</button></div>'+(p.qty===p.stock?'<small>Đã đạt giới hạn tồn kho</small>':''))+
 '</div><div><b>'+money(p.qty*p.price)+'</b>'+(review?'':'<button data-remove="'+id+'" aria-label="Xóa '+p.name+'">Xóa</button>')+'</div></div>'
}
function showCart(review=false,keep=false){
 const scroll=keep?dlg.scrollTop:0;
 const q=cartService.quote(cart),delivery=cart.mode==='delivery',rules=cartService.rules.get(cart.branch);
 review=review&&q.valid;
 const zones=(rules?.zones||[]).map(z=>({...z,label:z.name+' · '+money(z.fee)})).concat({id:'outside',label:'Ngoài vùng giao hàng'});
 const times=(q.day?.slots||[]).map(id=>({id,label:id}));
 const location='<div class="shop">'+icon('pin')+'<b>'+(current()?.name||'Chưa chọn cửa hàng')+'</b>'+(!review&&flags.branches?'<button data-cartstore>Đổi cửa hàng</button>':'')+'</div>';
 const conflict=q.lines.some(p=>p.before!==p.qty);
 const stockAlert=conflict?'<section class="stockAlert"><b>Tồn kho đã thay đổi</b>'+q.lines.filter(p=>p.before!==p.qty).map(p=>'<p>'+p.name+' · '+p.before+' → '+(p.qty||'Không còn bán')+'</p>').join('')+'<button data-reconcile>Cập nhật giỏ theo tồn kho</button></section>':'';
 const heading='<h2>'+(review?'Thông tin nhận bánh':'Giỏ hàng')+'</h2><p class="muted">Bản demo · Không đặt hàng hay thanh toán thật</p>'+(writeOK?'':'<p class="warn">Không thể lưu giỏ trên thiết bị này.</p>')+location+stockAlert+(rules?.paused?'<p class="warn">Cửa hàng tạm ngưng nhận đơn. Hãy chọn chi nhánh khác.</p>':!rules?.delivery?'<p class="warn">Chi nhánh này chỉ nhận bánh tại quầy.</p>':'');
 const routing=delivery&&typeof deliveryService!=='undefined'&&deliveryService.enabled()&&flags.M03
 const suggested=routing&&q.route?deliveryService.options(cart,cart.point).filter(s=>s.id!==cart.branch).slice(0,3):[]
 const routeBox=routing?'<label>Ước tính phí theo điểm giao mẫu<select data-field="point"><option value="">Chọn vùng thủ công</option>'+orderConfig.addresses.map((a,i)=>'<option value="'+i+'" '+(cart.point===i?'selected':'')+'>'+a+'</option>').join('')+'</select></label>'+(q.route?'<div class="recap"><b>'+q.route.km.toLocaleString('vi-VN')+' km mẫu · '+(q.route.fee===null?'Ngoài vùng':money(q.route.fee))+'</b><p>Khoảng cách giả lập. Các điểm khác đủ bánh, ưu tiên phí thấp.</p>'+suggested.map(s=>'<button class="plain" data-route="'+encodeURIComponent(s.id)+'">'+esc(s.name)+' · '+s.km.toLocaleString('vi-VN')+' km · '+money(s.fee)+'</button>').join('')+'</div>':''):''
 const form='<h3>Cách nhận bánh</h3><div class="modes"><button data-method="pickup" aria-pressed="'+!delivery+'">Nhận tại cửa hàng</button><button data-method="delivery" '+(!rules?.delivery?'disabled':'')+' aria-pressed="'+delivery+'">Giao tận nơi</button></div>'+
 routeBox+(delivery&&!q.route?'<label>Vùng giao mẫu · '+current().area+'<select data-field="zone">'+options(zones,cart.zone,'Chọn vùng giao hàng')+'</select></label>'+(cart.zone==='outside'?'<p class="warn">Cửa hàng này chưa giao đến khu vực đã chọn. Hãy đổi cửa hàng hoặc nhận tại quầy.</p>':''):'')+
 '<div class="schedule"><label>Ngày nhận<select data-field="date">'+options(q.days,q.day?.id,'Chọn ngày')+'</select></label><label>Giờ nhận<select data-field="time" '+(!q.day?'disabled':'')+'>'+options(times,cart.time,'Chọn giờ')+'</select></label></div><small>Giờ Việt Nam · Chọn trong 7 ngày tới</small>';
 const recap=review?'<div class="recap"><b>'+(delivery?'Giao tận nơi':'Nhận tại cửa hàng')+'</b><p>'+cart.date.split('-').reverse().join('/')+' · '+cart.time+' (giờ Việt Nam)</p>'+(delivery?zones.find(z=>z.id===cart.zone).name:'')+'</div>':'';
 const totals='<section class="totals"><div>Tạm tính <b>'+money(q.subtotal)+'</b></div>'+(q.deal?(q.deal.promo.gift?'<div>Quà · '+esc(q.deal.promo.gift)+'<b>'+money(q.deal.promo.discount)+'</b></div>':'')+'<div>Mã '+esc(q.deal.promo.code)+'<b>−'+money(q.deal.promo.discount)+'</b></div>':'')+'<div>Phí giao hàng <b>'+(q.fee===undefined?'Chưa xác định':money(q.fee))+'</b></div><div>Tổng dự kiến <b>'+(q.total===null?'—':money(q.total))+'</b></div></section>';
 const actions=review&&flags.M03?'<button class="primary" data-checkout>Tiếp tục đặt bánh '+icon('arrow')+'</button><button class="plain" data-cart>Chỉnh sửa giỏ hàng</button>':review?'<p class="muted">Đây là bản xem trước. Chưa đặt hàng hoặc giữ bánh.</p><button class="primary" data-cart>Chỉnh sửa giỏ hàng</button>':
 (q.issue?'<small>Đổi hoặc bỏ mã để tiếp tục.</small>':!q.valid?'<small>'+(q.fee===undefined?'Chọn vùng giao hợp lệ để tính tổng.':'Chọn ngày và giờ nhận còn trống để tiếp tục.')+'</small>':'')+'<button class="primary" data-review '+(!q.valid?'disabled':'')+'>Xem lại thông tin '+icon('arrow')+'</button>';
 modal(heading+(q.lines.length?q.lines.map(p=>itemRow(p,review)).join('')+(review?recap:form+(typeof couponPanel==='function'?couponPanel(q):''))+totals+actions:'<div class="blank"><h3>Giỏ hàng đang trống</h3><p>Chọn chiếc bánh bạn thích để bắt đầu.</p></div>')+'<button class="plain" data-continue>Tiếp tục chọn bánh</button>');
 dlg.classList.add('drawer');dlg.scrollTop=scroll
}
function saveCart(){if(cart.reminder?.items!==JSON.stringify(cart.items))delete cart.reminder;writeOK=cartService.save(cart);render()}
function cartClick(d){
 if(typeof couponClick==='function'&&couponClick(d))return true;
 if('route'in d){changeBranch(decodeURIComponent(d.route),false,true,cart.point);return true}
 if('reconcile'in d){
  for(const p of cartService.lines(cart)){if(p.qty)cart.items[p.id]=p.qty;else delete cart.items[p.id]}
  saveCart();showCart()
 }
 else if('accept'in d)pendingBranch.apply();
 else if('cancel'in d)pendingBranch.cancel();
 else if('cartstore'in d)stores(false,true);
 else if('cart'in d)showCart();
 else if('review'in d)showCart(true);
 else if('continue'in d){dlg.close();if(location.hash==='#menu')route();else location.hash='menu'}
 else if('method'in d){
  if(cart.mode!==d.method){delete cart.point;cart.mode=d.method;cart.date=cart.time=cart.zone='';saveCart();showCart(false,true)}
 }
 else if(['add','plus','minus','remove'].some(k=>k in d)){
  const id=Number(d.add??d.plus??d.minus??d.remove),prior=cart.items[id]||0;
  cartService.adjust(cart,id,'remove'in d?-Infinity:'minus'in d?-1:1);
  if((cart.items[id]||0)>prior&&typeof journey!=='undefined')journey.step('cart');
  if(!Object.keys(cart.items).length)resetCart();
  saveCart();
  if('add'in d&&!dlg.open)notify(writeOK?'Đã thêm vào giỏ hàng':'Chỉ lưu trong phiên này');
  else showCart(false,!('add'in d))
 }else return false;
 return true
}
if(flags.M01&&flags.M02){
 dlg.addEventListener('change',e=>{
  const field=e.target.dataset.field;
  if(field==='point'){
   delete cart.point;cart.zone=''
   if(e.target.value!==''){cart.point=Number(e.target.value);cart.zone=deliveryService.route(cart.branch,cart.point).zone}
   saveCart();showCart(false,true);return
  }
  if(!['zone','date','time'].includes(field))return;
  cart[field]=e.target.value;
  if(field==='date')cart.time='';
  saveCart();showCart(false,true);
  dlg.querySelector('[data-field="'+field+'"]').focus({preventScroll:true})
 });
 start()
}
