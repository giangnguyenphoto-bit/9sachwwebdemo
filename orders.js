let draft=null;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const stamp=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone,hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'});
function sheet(title,body){
 modal('<div class="order"><h2>'+title+'</h2><small>Đơn mô phỏng · Chỉ lưu trên trình duyệt này</small>'+body+'</div>');
 dlg.classList.add('drawer')
}
function resetOrders(){
 try{orderService.write([]);draft=null;return true}catch{orderError('storage');return false}
}
function orderError(msg){
 const text={member:'Mã đổi điểm thuộc hồ sơ khác. Chọn đúng người đặt hoặc bỏ mã trong giỏ.',counter:'Cửa hàng cần xác nhận mã đổi tại quầy trước khi hoàn tất.',duplicate:'Đơn giống hệt vừa được tạo. Hãy kiểm tra Đơn hàng trước khi thử lại.',changed:'Giỏ hàng hoặc giờ nhận đã thay đổi. Hãy kiểm tra lại tồn kho, giá, phí giao và giờ nhận.',stale:'Trạng thái đơn đã thay đổi. Vui lòng xem lại danh sách đơn.',invalid:'Vui lòng chọn đầy đủ thông tin mẫu.',consent:'Cần đồng ý lưu đơn mẫu trước khi tiếp tục.'};
 sheet('Chưa thể tiếp tục','<p class="warn">'+(text[msg]||'Không đọc hoặc lưu được dữ liệu mẫu. Kiểm tra quyền lưu của trình duyệt hoặc khôi phục mặc định.')+'</p><button class="primary" '+(msg==='stale'?'data-orders>Xem đơn hàng':'data-cart>Kiểm tra giỏ hàng')+'</button><button class="plain" data-close>Đóng</button>')
}
function picker(key,title,selected){
 return '<label>'+title+'<select data-pick="'+key+'">'+orderConfig[key].map((label,i)=>'<option value="'+i+'" '+(selected===i?'selected':'')+'>'+label+'</option>').join('')+'</select></label>'
}
function tick(key,label){
 return '<label class="tick"><input type="checkbox" data-tick="'+key+'" '+(draft[key]?'checked':'')+'><span>'+label+'</span></label>'
}
function receive(o,f){
 return '<div class="recap"><b>'+esc(o.shop)+' · '+(o.mode==='pickup'?'Nhận tại quầy':'Giao tận nơi')+'</b><p>'+esc(o.date.split('-').reverse().join('/'))+' · '+esc(o.time)+' (giờ Việt Nam)</p>'+(o.region?esc(o.region)+(f?' · '+orderConfig.addresses[f.addresses]:''):'')+'</div>'
}
function memberHint(){
 if(draft.snap.promo?.buyer!=null&&draft.snap.promo.buyer!==draft.buyers)return 'Mã thuộc người đặt khác. Hãy chọn lại hồ sơ.';
 return loyalty.mine(draft.buyers)?'Thành viên · Dự kiến +'+loyalty.points(draft.snap.subtotal)+' điểm khi hoàn tất'+(draft.snap.promo?.points?' · Đổi '+draft.snap.promo.points+' điểm':''):'Chưa đăng ký thành viên.'
}
function checkout(){
 const s=draft.snap;
 sheet('Thông tin đặt bánh',receive(s)+
 '<p class="hint">Chọn hồ sơ và nội dung có sẵn. Không cần nhập thông tin cá nhân thật.</p>'+
 picker('buyers','Người đặt',draft.buyers)+(typeof loyalty!=='undefined'&&loyalty.enabled()?'<small id="pointHint">'+memberHint()+'</small>':'')+tick('gift','Đặt tặng người khác')+
 '<div id="giftFields" '+(!draft.gift?'hidden':'')+'>'+picker('recipients','Người nhận',draft.recipients)+picker('wishes','Lời chúc trên thiệp',draft.wishes)+'</div>'+
 (s.mode==='delivery'?(s.route?'<p>'+orderConfig.addresses[s.route.point]+' · '+s.route.km+' km mẫu</p>':picker('addresses','Địa chỉ mẫu trong vùng đã chọn',draft.addresses)):'')+
 picker('notes','Ghi chú cho cửa hàng',draft.notes)+picker('payments','Thanh toán giả lập',draft.payments)+
 '<small>Không thu tiền, không gửi tin nhắn.</small><div class="permissions">'+
 tick('consent','Tôi đồng ý lưu thông tin mẫu trên thiết bị để tạo, theo dõi đơn và tổng hợp lịch sử mua theo hồ sơ mẫu. Có thể xóa bằng Khôi phục mặc định. (Bắt buộc)')+
 (config.modules.M14&&gov.on('M14')&&gov.on('M09')?tick('remind','Đồng ý lưu lời nhắc giỏ mẫu sau 1 giờ cho hồ sơ đã đăng ký nhận ưu đãi. Không gửi thật.'):'')+
 tick('marketing',flags.M09&&gov.on('M09')?'Đăng ký nhận ưu đãi mẫu. Lựa chọn mới nhất áp dụng cho hồ sơ người đặt. Bỏ chọn để không nhận. (Tùy chọn)':'Mô phỏng đăng ký nhận ưu đãi 9 Sạch. (Tùy chọn)')+'</div>'+
 '<button class="primary" data-summary '+(!draft.consent?'disabled':'')+'>Kiểm tra đơn · '+money(s.total)+'</button><button class="plain" data-cart>Quay lại giỏ hàng</button>')
}
function details(o,f){
 const productLines=o.lines.map(p=>itemRow({...p,id:Number(p.id),name:esc(p.name),size:esc(p.size),qty:Number(p.qty),price:Number(p.price)},true)).join('');
 return receive(o,f)+productLines+'<div class="totals"><div>Tạm tính<b>'+money(Number(o.gross??o.subtotal))+'</b></div>'+(o.promo?'<div>'+esc(o.promo.code)+(o.promo.gift?' · Tặng '+esc(o.promo.gift):'')+'<b>−'+money(o.promo.discount)+'</b></div>':'')+'<div>Phí giao hàng<b>'+money(Number(o.fee))+'</b></div><div>Tổng cộng<b>'+money(Number(o.total))+'</b></div></div>'+
 '<dl>'+[['Người đặt',orderConfig.buyers[f.buyers]],['Người nhận',f.recipients==null?'Người đặt':orderConfig.recipients[f.recipients]],['Lời chúc',orderConfig.wishes[f.wishes]],['Ghi chú',orderConfig.notes[f.notes]],['Thanh toán',orderConfig.payments[f.payments]],['Nhận ưu đãi',f.marketing?'Đồng ý (mẫu)':'Không đăng ký']].filter(r=>r[1]).map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'
}
function orders(){
 const rows=orderService.customerRows();
 sheet('Đơn hàng của bạn','<div data-history></div>'+(typeof guard!=='undefined'&&orderService.read().some(o=>!o.browser&&!o.fixture)?'<p class="hint">Đơn cũ chưa có mã nhận diện trình duyệt chỉ hiển thị trong trang quản lý.</p>':'')+(flags.M09&&gov.on('M09')?'<button class="plain" data-preferences>Quản lý nhận ưu đãi mẫu</button>':'')+(rows.length?'<p class="hint">Chọn một đơn để xem tiến trình hoặc thử chuyển trạng thái.</p>'+rows.map(o=>
 '<button class="ticket" data-track="'+o.code+'"><img alt="" src="assets/'+Number(o.lines[0].id)+'.webp"><span><b>'+o.code+'</b><small>'+esc(o.shop)+' · '+stamp(o.events[0])+'</small><span class="ticketstatus">'+orderService.status(o)+' · '+money(Number(o.total))+'</span></span>'+icon('right')+'</button>').join(''):'<div class="blank"><h3>Chưa có đơn mẫu</h3>Đơn đã tạo trên trình duyệt này sẽ xuất hiện ở đây.</div><button class="primary" data-continue>Chọn bánh</button>'))
}
function track(o,fresh=false){
 const steps=orderService.steps(o.mode),n=o.events.length;
 const sequence=steps.slice(0,o.cancelled?n:steps.length).map((name,i)=>'<li class="'+(i<n?'done':'')+'">'+name+(i<n?'<small>'+stamp(o.events[i])+'</small>':'')+'</li>').join('');
 sheet(fresh?'Đã tạo đơn mẫu':'Theo dõi đơn hàng',
 '<div class="receipt" data-receipt="'+o.code+'"><b>'+o.code+'</b><span>'+orderService.status(o)+'</span></div>'+
 (o.promo?.use==='counter'&&!o.cancelled?'<div class="recap"><b>'+(o.promo.redeemed?'Đã đổi ưu đãi tại quầy':'Mã đổi tại quầy · '+esc(o.promo.pin))+'</b><p>Chỉ xuất trình khi nhận bánh tại cửa hàng đã đặt.</p></div>':'')+
 (o.member&&typeof loyalty!=='undefined'&&loyalty.enabled()?'<a href="wallet.html?buyer='+Number(o.fields.buyers)+'" class="walletOpen">Thành viên · Xem lịch sử điểm →</a>':'')+
 '<ol class="timeline">'+sequence+(o.cancelled?'<li class="stopped">'+(o.cancelled.by==='store'?'Cửa hàng từ chối · '+orderConfig.rejectReasons[o.cancelled.reason]:'Đã hủy · '+orderConfig.reasons[o.cancelled.reason])+'<small>'+stamp(o.cancelled.at)+'</small></li>':'')+'</ol>'+
 (o.trip&&typeof deliveryService!=='undefined'&&deliveryService.enabled()?'<div class="recap"><b>Hành trình mẫu</b>'+o.trip.map(t=>'<p>'+stamp(t.at)+' · '+esc(t.label)+'</p>').join('')+'</div>':'')+
 (gov.owner()&&!o.failed&&!o.cancelled&&n<steps.length?'<button class="primary" data-next="'+o.code+'" data-version="'+n+'">Mô phỏng bước tiếp theo '+icon('arrow')+'</button>':'')+
 (orderService.canCancel(o)?'<button class="plain danger" data-stop="'+o.code+'">Hủy đơn mẫu</button>':'')+
 '<button class="plain" data-orders>Tất cả đơn hàng</button><h3>Chi tiết đơn</h3>'+details(o,{...o.fields,marketing:o.marketing})+'<button class="plain" data-continue>Tiếp tục chọn bánh</button>')
}
function orderClick(d){
 try{
  if('checkout'in d){
    const snap=orderService.snapshot(cart);if(!snap)throw Error('changed');
    if(typeof journey!=='undefined')journey.step('checkout');
    draft={snap,buyers:snap.promo?.buyer??cart.reminder?.buyer??0,recipients:0,addresses:snap.route?.point??0,wishes:0,notes:0,payments:0,gift:false,consent:false,marketing:false};
    draft.remind=cart.reminder?.buyer===draft.buyers;checkout()
  }else if('editorder'in d&&draft)checkout();
  else if('summary'in d&&draft?.consent){
    if(draft.snap.promo?.buyer!=null&&draft.snap.promo.buyer!==draft.buyers)throw Error('member');
    sheet('Kiểm tra đơn mẫu',details(draft.snap,draft)+
      '<p class="hint">Chỉ mô phỏng quy trình. Cửa hàng không nhận đơn, giữ bánh hay thu tiền.</p><button class="primary" data-place>Xác nhận tạo đơn mẫu</button><button class="plain" data-editorder>Sửa thông tin</button>')
  }else if('place'in d&&draft){
    const o=orderService.create(cart,draft);draft=null;
    if(typeof journey!=='undefined')journey.finish();
    cart=cartService.empty(state.branch);writeOK=true;render();track(o,true)
  }else if('orders'in d)orders();
  else if('track'in d||'stop'in d){
    const o=orderService.customerRows().find(row=>row.code===(d.track||d.stop));
    if(!o)throw Error('stale');
    if('track'in d)track(o);
    else if(orderService.canCancel(o)){
      sheet('Hủy đơn mẫu?','<p>'+o.code+' · '+money(Number(o.total))+'</p>'+picker('reasons','Lý do hủy',0)+'<p>Đơn đã hủy vẫn có trong lịch sử và không thể khôi phục.</p><button class="primary cancelOrder" data-abort="'+o.code+'" data-version="'+o.events.length+'">Xác nhận hủy đơn</button><button class="plain" data-track="'+o.code+'">Giữ đơn</button>')
    }else throw Error('stale')
  }else if('next'in d||'abort'in d){
    const reason='abort'in d?Number(dlg.querySelector('[data-pick="reasons"]').value):null;
    track(orderService.update(d.next||d.abort,Number(d.version),reason));if(flags.M05&&'abort'in d)render()
  }else return false
 }catch(err){if(/khẩn cấp|cần kiểm tra/.test(err.message))sheet('Chưa thể xử lý',esc(err.message));else orderError(err.message)}
 return true
}
if(flags.M01&&flags.M02&&flags.M03){
 $('#myOrders').hidden=false;
 dlg.addEventListener('change',({target:t})=>{
   if(!draft)return;
   const {pick,tick}=t.dataset;
   if(pick&&pick!=='reasons')draft[pick]=Number(t.value);
   if(pick==='buyers'||tick==='remind'){
    if(pick==='buyers'){draft.remind=false;const box=dlg.querySelector('[data-tick="remind"]');if(box)box.checked=false}
    if(tick==='remind'&&t.checked)cart.reminder={buyer:draft.buyers,at:Date.now(),items:JSON.stringify(cart.items)}
    else delete cart.reminder;
    cartService.save(cart)
   }
   if(pick==='buyers'&&typeof loyalty!=='undefined'&&document.getElementById('pointHint'))document.getElementById('pointHint').textContent=memberHint();
   if(tick){
     draft[tick]=t.checked;
     if(tick==='gift')$('#giftFields').hidden=!t.checked;
     if(tick==='consent')$('[data-summary]').disabled=!t.checked
   }
 });
}
if(flags.M01&&flags.M02&&flags.M03&&flags.M04&&window.addEventListener){
 function syncCustomerOrders(){
  if(!dlg.open)return;
  const code=dlg.querySelector('[data-receipt]')?.dataset.receipt;
  try{
   if(code){
    const o=orderService.customerRows().find(row=>row.code===code);
    if(o)track(o);else orders()
   }else if(dlg.querySelector('[data-history]'))orders()
  }catch{orderError('storage')}
 }
 window.addEventListener('storage',e=>{if(e.key===orderService.key)syncCustomerOrders()});
 window.addEventListener('pageshow',e=>{if(e.persisted)syncCustomerOrders()})
}
