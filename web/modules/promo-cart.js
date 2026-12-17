if(loyalty.enabled()&&flags.M01)document.getElementById('walletLink').hidden=false;
function couponPanel(q){
 if(!promos.enabled()||!flags.M03)return '';
 const items=promos.read().items.filter(p=>promos.status(p)==='Đang mở'&&promos.matches(p,current()));
 return '<section class="offers"><b>Ưu đãi mẫu</b><small>Mỗi đơn dùng một mã. Chọn mã khác để thay thế.</small><div class="couponField"><input id="couponCode" maxlength="16" aria-label="Mã ưu đãi" placeholder="Nhập mã ưu đãi" value="'+esc(cart.voucher||'')+'"><button data-applycoupon>Áp dụng</button></div>'+
 (cart.voucher?'<div class="picked">'+esc(cart.voucher)+' · '+(q.issue?esc(q.issue):q.deal?.promo.use==='counter'?'Xuất trình mã một lần khi nhận bánh.':'Đã áp dụng')+' <button data-clearcoupon>Bỏ mã</button></div>':'')+
 (loyalty.enabled()?'<a class="walletOpen" href="wallet.html">Ví điểm và quà thành viên →</a>':'')+
 '<details><summary>Xem '+items.length+' ưu đãi tại cửa hàng</summary>'+items.map(p=>'<div class="couponChoice"><div><b>'+esc(p.code)+'</b><small>'+esc(promos.terms(p))+' · '+p.person+' lượt / trình duyệt</small></div><button data-coupon="'+esc(p.code)+'">Chọn</button></div>').join('')+'</details></section>'
}
function couponClick(d){
 if(!('coupon'in d||'applycoupon'in d||'clearcoupon'in d))return false;
 const name=('clearcoupon'in d?'':d.coupon??dlg.querySelector('#couponCode').value).trim().toUpperCase();
 if(!('clearcoupon'in d)&&!/^[A-Z0-9]{3,16}$/.test(name)){dlg.querySelector('#couponCode').focus();dlg.querySelector('#couponCode').placeholder='Nhập 3–16 chữ hoặc số';return true}
 if(name&&!/^TV12[12][123]$/.test(name)&&!promos.read().items.some(x=>x.code===name)){
  dlg.querySelector('#couponCode').value='';dlg.querySelector('#couponCode').placeholder='Không tìm thấy mã';return true
 }
 cart.voucher=name;saveCart();showCart(false,true);dlg.querySelector('.offers')?.scrollIntoView({block:'nearest'});return true
}
function showDeals(){
 const shop=current()
 const available=flags.M02&&flags.M03&&promos.enabled()&&shop&&gov.accepting(shop.id)
 const active=available?promos.read().items.filter(p=>promos.status(p)==='Đang mở'&&promos.matches(p,shop)):[]
 modal('<h2>Khuyến mãi</h2><p>'+esc(shop?.name||'Chưa chọn cửa hàng')+'</p>'+(active.length?
 '<small>Ưu đãi mẫu · Chọn một mã cho mỗi đơn. Điều kiện được kiểm tra trong giỏ hàng.</small><div class="offers-list">'+active.map(p=>'<div class="deal-card"><strong>'+esc(p.name)+'</strong><span>'+esc(promos.terms(p))+'</span><small>Đến '+esc(p.end.split('-').reverse().join('/'))+'</small><div class="deal-line"><b>'+esc(p.code)+'</b><button data-chooseoffer="'+esc(p.code)+'">'+(cart.voucher===p.code?'Bỏ mã':'Chọn mã')+'</button></div></div>').join('')+'</div>':'<p>Hiện chưa có ưu đãi tại cửa hàng này.</p>'))
}
