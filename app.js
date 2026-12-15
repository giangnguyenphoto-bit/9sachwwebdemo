const $=s=>document.querySelector(s), flags=config.modules, dlg=$('dialog');
const paths={heart:'M20 5C17 2 13 4 12 6C10 3 6 3 4 5Q-2 11 12 21Q26 11 20 5Z',search:'M18 10a8 8 0 1 1-16 0a8 8 0 1 1 16 0M16 16l6 6',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',pin:'M12 22Q4 14 4 10a8 8 0 1 1 16 0Q20 14 12 22M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',down:'M6 9l6 6 6-6',arrow:'M3 12h18m-7-7 7 7-7 7',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',sort:'M6 20V4L2 8m4-4 4 4m8-4v16l4-4m-4 4-4-4',close:'M5 5l14 14M5 19 19 5',check:'M4 12l6 6L21 6'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
const money=n=>n.toLocaleString('vi-VN')+' ₫', norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim();
let state=service.load(),category='Tất cả',slide=0,timer,detailId;
const list=()=>service.catalog(state.branch).filter(p=>p.enabled!==false),current=()=>service.stores().find(b=>b.id===state.branch),saved=()=>location.hash==='#saved'&&flags.favorites;
function notify(msg){clearTimeout(timer);$('#toast').textContent=msg;timer=setTimeout(()=>$('#toast').textContent='',2700)}
function persist(msg){notify(service.save(state)?msg:'Không lưu được trên thiết bị. Chỉ dùng trong phiên này.')}
function hero(){
const slides=[[6,'Crepe ngàn lớp<br>sầu riêng','#ffea9f'],[7,'Crepe lá dứa<br>sầu riêng','#dceeba'],[10,'Crepe khoai môn<br>sầu riêng','#f2ddfa']];
const el=$('#hero');
if(typeof window.slides19==='function')slides.unshift(...window.slides19());
const enabled=slides.filter(([id])=>list().some(p=>p.id===id));
if(!enabled.length){el.hidden=true;return}
slide=slide%enabled.length;
const [id,title,tint,pic]=enabled[slide];
el.hidden=!flags.featured||saved()||!current();
el.style.setProperty('--tint',tint);
el.innerHTML='<img src="'+(pic||'assets/'+id+'.webp')+'" alt=""><div class="eyebrow">Bánh nổi bật</div><h1>'+title+'</h1><button class="primary" data-detail="'+id+'">Xem chi tiết '+icon('arrow')+'</button><div class="controls"><button aria-label="Bánh trước" data-slide="'+((slide+enabled.length-1)%enabled.length)+'">'+icon('left')+'</button>'+enabled.map((s,i)=>'<button aria-label="Bánh '+(i+1)+'" class="dot '+(slide===i?'current':'')+'" data-slide="'+i+'"></button>').join('')+'<button aria-label="Bánh tiếp theo" data-slide="'+((slide+1)%enabled.length)+'">'+icon('right')+'</button></div>'
}
function render(){
 if(typeof window.refresh19==="function")window.refresh19()
$('#adminLink').hidden=!flags.M06;
if(flags.M04&&gov.scope('orders').length){
 $('#staffLink').hidden=false;$('#staffLink').href='store.html?branch='+encodeURIComponent(state.branch)
}
if(flags.M05&&current()){
 const r=inventory.read(state.branch),bar=$('#shopHours');
 bar.hidden=false;bar.className=r.accept&&gov.accepting(state.branch)?'':'paused';
 bar.textContent=!gov.read().open?'Toàn hệ thống đang tạm ngưng nhận đơn mới.':!flags.M03?'Website đang ở chế độ xem sản phẩm. Chức năng đặt đơn đang tắt.':r.error?'Không đọc được dữ liệu cửa hàng. Tạm ngưng nhận đơn.':!gov.accepting(state.branch)||!r.accept?'Chi nhánh tạm ngưng nhận đơn. Vui lòng chọn cửa hàng khác.':
 'Giờ nhận bánh '+inventory.clock(r.open)+' – '+inventory.clock(r.close)+(r.delivery?' · Giao trong '+r.far.toLocaleString('vi-VN')+' km':' · Chỉ nhận tại quầy');
 if(category!=='Tất cả'&&!list().some(p=>p.type===category))category='Tất cả';
 hero()
}
if(flags.M02)cartBadge();
$('#store').hidden=!flags.branches;
$('#store').innerHTML=icon('pin')+(current()?.name||'Chọn cửa hàng')+icon('down');
$('#count').textContent=state.likes.length||'';
$('#heading').textContent=saved()?'Bánh yêu thích':'Sản Phẩm';
$('#chips').innerHTML=['Tất cả',...new Set(list().map(p=>p.type))].map(c=>'<button data-cat="'+c+'" class="'+(category===c?'active':'')+'">'+c+'</button>').join('');
let items=list().filter(p=>(!saved()||state.likes.includes(p.id))&&(category==='Tất cả'||category===p.type)&&norm($('#search').value).split(/\s+/).every(w=>norm(p.name+' '+p.flavor+' '+p.type+' '+p.desc).includes(w)));
const order=$('#sort').value;
if(order)items.sort((a,b)=>order==='name'?a.name.localeCompare(b.name,'vi'):(order==='up'?1:-1)*(a.price-b.price));
$('#grid').innerHTML=items.map(p=>'<article><button class="card" data-detail="'+p.id+'"><img src="'+(window.pic19?.(p.id)||'assets/'+p.id+'.webp')+'" alt="">'+(!p.stock?'<span class="sold">Hết bánh</span>':'')+'<span class="info"><small>'+p.size+'</small><b>'+p.name+'</b><span class="price">'+money(p.price)+'</span></span></button>'+(flags.M02?addButton(p,true):'')+(flags.favorites?'<button aria-label="Yêu thích '+p.name+'" aria-pressed="'+state.likes.includes(p.id)+'" class="circle like '+(state.likes.includes(p.id)?'liked':'')+'" data-like="'+p.id+'">'+icon('heart')+'</button>':'')+'</article>').join('')||'<div class="empty">'+(!current()?'Chưa có cửa hàng hoạt động.':!list().length?'Chi nhánh chưa có bánh đang bán. Hãy chọn cửa hàng khác.':saved()&&!state.likes.length?'Bạn chưa lưu bánh nào.<button data-menu>Xem thực đơn</button>':'Không tìm thấy bánh phù hợp.<button data-clear>Xóa bộ lọc</button>')+'</div>'
}
function modal(html){
dlg.classList.remove("drawer");
dlg.innerHTML='<button aria-label="Đóng" class="circle" data-close>'+icon('close')+'</button>'+html;
if(!dlg.open)dlg.showModal();dlg.scrollTop=0
}
function detail(id){
let p=list().find(p=>p.id===id);if(!p)return;
detailId=id;
modal('<img class="detail" alt="'+p.name+'" src="'+(window.pic19?.(id)||'assets/'+id+'.webp')+'"><h2>'+p.name+'</h2><p class="price">'+money(p.price)+' · '+p.size+'</p><p>'+(window.desc19?.(id)||p.desc)+'</p><small>Thông tin và giá minh họa</small><hr><p>'+current().name+' · <b>'+(p.stock?'Còn '+p.stock+' sản phẩm':'Hết bánh')+'</b></p>'+(flags.branches?'<button data-switch>'+icon('pin')+' Đổi cửa hàng</button>':'')+(flags.M02?addButton(p,false):'')+(flags.favorites?'<button class="favorite-action" data-like="'+id+'">'+icon('heart')+(state.likes.includes(id)?'Bỏ yêu thích':'Lưu vào yêu thích')+'</button>':''))
}
function stores(back,fromCart=false){
modal('<h2>Chọn cửa hàng</h2><p class="muted">'+service.stores().length+' cửa hàng mô phỏng · Giá và số lượng thay đổi theo chi nhánh.</p><label class="search">'+icon('search')+'<input type="search" aria-label="Tìm cửa hàng" placeholder="Tìm tỉnh, thành phố hoặc mã số..."></label><div id="list"></div>');
const input=$('dialog input');
function filter(){
$('#list').innerHTML=service.stores().filter(b=>norm(b.name.replace(' · ',' ')).includes(norm(input.value))).map(b=>'<button data-branch="'+b.id+'" class="branch '+(b.id===state.branch?'active':'')+'">'+b.name+(flags.M05&&(!inventory.read(b.id).accept||!gov.accepting(b.id))?' · Tạm ngưng':back?(service.catalog(b.id).find(p=>p.id===detailId)?.stock?' · Còn bánh':' · Hết bánh'):'')+icon(b.id===state.branch?'check':'right')+'</button>').join('')||'<p>Không tìm thấy cửa hàng. Hãy thử khu vực khác.</p>'
}
input.oninput=filter;input.focus();filter();
$('#list').onclick=e=>{const b=e.target.closest('[data-branch]');if(!b)return;if(flags.M02)return changeBranch(b.dataset.branch,back,fromCart);state.branch=b.dataset.branch;persist('Đã chọn '+current().name);render();if(back)detail(detailId);else dlg.close()}
}
function clearFilters(){category='Tất cả';$('#search').value=$('#sort').value='';render()}
function route(){
const dest=saved()?'#saved':location.hash==='#menu'?'#menu':'#home';
document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash===dest));
clearFilters();hero();if(dest==='#menu')$('#catalog').scrollIntoView();else scrollTo(0,0)
}
function start(){
$('a[href="#saved"]').hidden=!flags.favorites;
$('#search').oninput=render;$('#sort').onchange=render;
dlg.onclick=e=>{if(e.target===dlg&& !e.target.closest('button')){let r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}};
window.onhashchange=route;
document.onclick=e=>{
const btn=e.target.closest('button,a');if(!btn)return;
if(btn.hash){e.preventDefault();if(location.hash===btn.hash)route();else location.hash=btn.hash;return}
const d=btn.dataset;
if(flags.M02&&flags.M03&&orderClick(d))return;
if(flags.M02&&cartClick(d))return;
if('close'in d)dlg.close();
if('menu'in d)location.hash='menu';
if('clear'in d)clearFilters();
if('slide'in d){slide=+d.slide;hero()}
if('detail'in d)detail(+d.detail);
if('cat'in d){category=d.cat;render()}
if(btn.id==='store'||'switch'in d)stores('switch'in d);
if('like'in d){const id=+d.like,has=state.likes.includes(id);state.likes=has?state.likes.filter(i=>i!==id):state.likes.concat(id);persist(has?'Đã bỏ yêu thích':'Đã lưu bánh yêu thích');render();if(dlg.open)detail(id)}
if((btn.id==='reset'||'reset'in d)&&!gov.owner()){notify('Chỉ quản trị viên được khôi phục toàn bộ dữ liệu.');return}
if(btn.id==='reset'||'reset'in d)modal('<h2>Khôi phục mặc định?</h2><p>Xóa giỏ hàng, đơn mẫu, cấu hình các chi nhánh, danh sách yêu thích, bộ lọc và đưa cửa hàng về lựa chọn ban đầu trên thiết bị này.</p><button class="primary" data-confirm>Khôi phục</button><br><button data-close>Hủy</button>');
if('confirm'in d){if(!gov.owner())return;if(flags.M05){try{inventory.reset()}catch{dlg.close();notify('Không thể khôi phục dữ liệu cửa hàng.');return}}if(flags.M02&&flags.M03&&!resetOrders())return;dlg.close();state=defaults();if(flags.M02)resetCart();slide=0;persist('Đã khôi phục mặc định');location.hash='home';route()}
};route()
}
if(flags.M01){if(!flags.M02)start()}else document.body.innerHTML='<div class="empty">Website đang tạm đóng. <a style="justify-content:center" href="admin.html">Quản trị tổng →</a></div>';
