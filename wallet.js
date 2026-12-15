(()=>{
 const L=loyalty,$=id=>document.getElementById(id),el=$('wallet');
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),money=n=>n.toLocaleString('vi-VN')+' ₫';
 const fmt=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone}),opt=(v,k,sel)=>'<option value="'+esc(v)+'" '+(v===sel?'selected':'')+'>'+esc(k)+'</option>';
 const month=Number(L.date().slice(5,7));
 let i=Number(new URLSearchParams(location.search).get('buyer'))||0,timer;
 if(!orderConfig.buyers[i])i=0;
 $('buyer').innerHTML=orderConfig.buyers.map((x,n)=>opt(n,x.split(' · ')[0],i)).join('');
 $('buyer').onchange=e=>{i=+e.target.value;history.replaceState(null,'','?buyer='+i+location.hash);draw()};
 function say(msg){$('note').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',5000)}
 const hero=body=>'<div class="hero"><div class="content">'+body+'</div><div class="shot" aria-hidden="true"></div></div>';
 function register(){
  return hero('<span class="eyebrow">9 SẠCH · THÀNH VIÊN</span><h2>Tích điểm mỗi lần mua bánh</h2><p>Nhận 1 điểm cho mỗi 10.000 ₫ tiền bánh sau ưu đãi, tại quầy hoặc trên website.</p><small>Chỉ tính đơn hoàn tất từ khi tham gia. Không tính phí giao.</small>')+
  '<form class="box" id="join"><h2>Đăng ký hồ sơ mẫu</h2><label>Tháng sinh minh họa<select id="month">'+Array.from({length:12},(_,j)=>opt(j+1,'Tháng '+(j+1),month)).join('')+'</select></label><small>Mặc định chọn tháng hiện tại để thử quà sinh nhật. Không nhập ngày sinh thật.</small><label class="check"><input type="checkbox" required id="agree">Tôi đồng ý lưu hồ sơ thành viên và lịch sử điểm mẫu trên trình duyệt này.</label><button>Tham gia thành viên</button><p><small>Đăng ký không đồng nghĩa với đồng ý nhận quảng cáo. Bạn có thể quản lý lựa chọn này trong Đơn hàng tại tiệm bánh.</small></p></form>'
 }
 function rewards(m,s){
  return '<div class="rewards">'+L.gifts.map((v,j)=>{
   const birth=j===2,reason=!promos.enabled()||!gov.on('M02')||!gov.on('M03')?'Đang tắt đặt bánh hoặc ưu đãi':birth&&m.month!==month?'Mở trong tháng '+m.month:birth&&s.birthday?'Đã dùng năm nay':s.balance<v.cost?'Thiếu '+(v.cost-s.balance)+' điểm':'';
   return '<article class="reward"><img src="assets/'+v.pic+'.webp" alt=""><b>'+v.title+'</b><small>'+(birth?'Mỗi năm một lần':v.cost+' điểm')+' · Đơn từ '+money(v.min)+'</small><button data-reward="'+j+'" '+(reason?'disabled':'')+'>'+(reason||'Chọn cho giỏ bánh')+'</button></article>'
  }).join('')+'</div><small>Chọn quà sẽ thay mã đang chọn trong giỏ. Điểm được giữ khi tạo đơn và trừ khi hoàn tất. Quà tùy tồn kho, không cộng dồn voucher.</small>'
 }
 function counter(m){
  const p=m.pass&&m.pass.expires>Date.now()?m.pass:null;
  const shop=branches.find(x=>x.id===(p?.branch||service.load().branch))||branches[0];
  return '<div class="box"><h2>Mua mới tại quầy</h2><p>Đơn đặt trên web đã tự tích điểm. Chỉ tạo mã cho lượt mua mới, không cần nhập thông tin thật.</p>'+
  (p?'<div class="notice"><b class="pin">'+esc(p.pin)+'</b>'+esc(shop.name)+' · '+esc(products.find(x=>x.id===p.sku)?.name)+' × '+p.qty+' · '+money(p.total)+'<br>Đưa mã này cho nhân viên trước '+fmt(p.expires)+'. Tạo mã mới sẽ hủy mã cũ.</div>':'')+
  '<form id="pos"><div class="formGrid"><label>Cửa hàng<select id="branch">'+branches.map(b=>opt(b.id,b.name,shop.id)).join('')+'</select></label><label>Bánh mua tại quầy<select id="sku"></select></label></div><label>Số lượng<select id="qty">'+[1,2,3].map(n=>opt(n,n,p?.qty)).join('')+'</select></label>'+(aff.active().length?'<label>Mã giới thiệu · đồng ý ghi nhận nguồn<select id="ref13"><option value="">Không ghi nhận</option>'+aff.active().map(x=>opt(x.id,x.id,'')).join('')+'</select></label>':'')+'<button>'+(p?'Thay mã':'Tạo mã dùng một lần')+'</button></form><p><small>Mã mẫu có hiệu lực 15 phút. Chỉ khi quầy xác nhận mới tạo giao dịch mẫu và cộng điểm.</small></p></div>'
 }
 function draw(){
  try{
   L.need();const m=L.mine(i);
   if(!m){el.innerHTML=register();$('join').onsubmit=e=>{e.preventDefault();try{L.join(i,+$('month').value,$('agree').checked);draw();say('Đã đăng ký hồ sơ thành viên mẫu.')}catch(err){say(err.message)}};return}
   const s=L.info(m),next=L.levels[s.tier+1],tabs={gifts:'Đổi quà',counter:'Tại quầy',history:'Lịch sử điểm'},k=Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):'gifts';
   el.innerHTML=hero('<div class="between"><span class="eyebrow">9 SẠCH · '+esc(m.id)+'</span><span class="tag">Hạng '+s.level+'</span></div><div><b class="big">'+s.balance+' điểm</b><small>Khả dụng · '+s.held+' đang giữ · '+s.spent+' đã đổi</small></div><div class="track"><i style="width:'+(next?s.money/next[1]*100:100)+'%"></i></div><small>'+money(s.money)+' đã mua · '+(next?'Còn '+money(next[1]-s.money)+' lên hạng '+next[0]:'Đã đạt hạng cao nhất')+'</small>')+
    (s.balance<0?'<p class="notice">Điểm âm sau hoàn tiền. Tích đủ điểm trước khi đổi tiếp.</p>':'')+
    '<nav>'+Object.entries(tabs).map(([id,name])=>'<a href="#'+id+'" aria-current="'+(k===id?'page':'false')+'">'+name+'</a>').join('')+'</nav>'+
    (k==='counter'?counter(m):k==='gifts'?rewards(m,s):'<div class="box">'+(s.history.map(x=>'<div class="entry"><div><b>'+esc(x.code)+' · '+(x.pos?'Tại quầy':'Online')+'</b><small>'+fmt(x.at)+' · '+esc(x.state)+(x.synced?' · Đã chuyển M10':'')+'</small></div><b>'+(x.voided?'Không tính điểm':x.done?'+'+x.add+' điểm'+(x.cost?' · Đổi '+x.cost:''):x.cost?'Giữ '+x.cost+' điểm':'Chờ hoàn tất')+'</b></div>').join('')||'Chưa có đơn từ khi tham gia.')+'</div>')+
    '<details class="box"><summary>Quy tắc tích điểm và xếp hạng mẫu</summary><p>1 điểm mỗi 10.000 ₫ tiền bánh sau giảm, làm tròn xuống từng đơn. Bạc khi tham gia, Vàng từ 500.000 ₫, Kim Cương từ 1.500.000 ₫ chi tiêu tích lũy. Đổi điểm không làm giảm hạng.</p><p>Đơn hủy, từ chối hoặc đã hoàn tiền không tích điểm và được trả lại điểm dùng cho đơn đó. Đồng bộ lại cùng đơn không cộng thêm điểm.</p></details>';
   if(k==='counter'){
    const load=()=>{$('sku').innerHTML=service.catalog($('branch').value).filter(x=>x.enabled&&!x.paused&&x.stock).map(x=>opt(x.id,x.name+' · '+money(x.price),m.pass?.sku)).join('')||'<option value="">Chưa có bánh khả dụng</option>'};
    $('branch').onchange=load;load();
    $('pos').onsubmit=e=>{e.preventDefault();try{L.pass(i,$('branch').value,+$('sku').value,+$('qty').value,$('ref13')?.value);draw();el.querySelector('.pin')?.scrollIntoView({block:'center'})}catch(err){say(err.message)}}
   }
  }catch(e){el.innerHTML='<p class="notice">'+esc(e.message)+'</p>'}
 }
 el.addEventListener('click',e=>{
  const b=e.target.closest('[data-reward]');if(!b)return;
  try{
   const code=L.code(i,+b.dataset.reward);L.reward(code);
   const c=cartService.load(service.load().branch);c.voucher=code;
   if(!cartService.save(c))throw Error('Không lưu được giỏ hàng.');
   location.assign('./#menu')
  }catch(e){say(e.message)}
 });
 window.addEventListener('hashchange',draw);window.addEventListener('pageshow',draw);
 window.addEventListener('storage',e=>{if([L.key,orderService.key,'9s.security.ops',inventory.key].includes(e.key))draw()});draw()
})();
