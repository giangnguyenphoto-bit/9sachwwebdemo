const get=id=>document.getElementById(id),editor=get('editor'),en=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const icons={
 shops:'M3 10V7l2-4h14l2 4v3a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0M5 13v8h14v-8M10 21v-5h4v5',
 users:'M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2M18 5q6 3 0 6M19 14q4 1 4 6',
 prices:'M3 3h10l9 9-10 10-9-9zM9 8a1 1 0 1 0-2 0 1 1 0 0 0 2 0',
 system:'M3 6h5m4 0h9M3 18h10m4 0h4M12 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 logs:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v6l4 2'
};
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const pages={shops:'Chi nhánh',users:'Nhân sự và quyền',prices:'Giá bán',system:'Cấu hình',logs:'Nhật ký'};
const hints={
 shops:'Phân loại công ty và nhượng quyền là giả lập. Khóa chi nhánh để tạm ngưng đơn mới và quyền nhân viên. Quản trị viên vẫn xử lý được đơn cũ.',
 users:'Tài khoản mô phỏng trên thiết bị này. Chuyển vai trò ở đầu trang để thử quyền. Không nhập thông tin cá nhân thật.',
 prices:'Giá chung áp dụng cho tất cả chi nhánh và khóa chỉnh sửa tại cửa hàng. Khi bỏ giá chung, giá riêng đã lưu sẽ được dùng lại. Đơn đã tạo giữ nguyên giá.',
 system:'Bật hoặc tắt các chức năng trên bản demo. Dữ liệu đã lưu được giữ lại. Trang quản trị tổng luôn có thể mở để khôi phục cấu hình.',
 logs:'Tối đa 500 thao tác quản trị, xử lý đơn và cập nhật cửa hàng gần nhất trên trình duyệt này. Hiển thị theo giờ Việt Nam.'
};
const types={company:'Công ty',partner:'Nhượng quyền'};
const price=n=>Number(n).toLocaleString('vi-VN')+' ₫';
const option=(value,label,sel)=>'<option value="'+en(value)+'" '+(sel===value?'selected':'')+'>'+en(label)+'</option>';
const opts=(map,sel)=>Object.entries(map).map(([k,v])=>option(k,v,sel)).join('');
const badge=(ok,yes,no)=>'<span class="pill '+(ok?'done':'rejected')+'">'+(ok?yes:no)+'</span>';
const btn=(act,id,label,cls='')=>'<button class="'+cls+'" data-act="'+act+'" data-id="'+en(id)+'">'+label+'</button>';
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim();
let model,page,timeout,dialogSave,query='',kind='',status='';
function toast(t){get('toast').textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>get('toast').textContent='',3200)}
function table(headers,rows){
 return '<div class="panel">'+(rows.length?'<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((cell,i)=>'<td data-label="'+headers[i]+'">'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table><div class="panelFoot">Hiển thị '+rows.length+' mục</div>':'<div class="empty">Không có dữ liệu phù hợp.</div>')+'</div>'
}
const shopName=id=>model.shops.find(b=>b.id===id)?.name||id;
const metrics=values=>values.map(([k,n])=>'<div class="metric">'+k+'<b>'+n+'</b></div>').join('');
function filterBar(placeholder,options={},statuses={}){
 get('tools').innerHTML='<div class="barFilters"><input id="query" type="search" aria-label="'+placeholder+'" placeholder="'+placeholder+'" value="'+en(query)+'">'+
 (Object.keys(options).length?'<select id="kind" aria-label="Nhóm">'+opts(options,kind)+'</select>':'')+
 (Object.keys(statuses).length?'<select id="status" aria-label="Trạng thái">'+opts(statuses,status)+'</select>':'')+'</div>';
 get('query').oninput=e=>{query=e.target.value;content()};
 if(get('kind'))get('kind').onchange=e=>{kind=e.target.value;content()};
 if(get('status'))get('status').onchange=e=>{status=e.target.value;content()}
}
function content(){
 const shops=model.shops,users=model.users,match=str=>normalize(str).includes(normalize(query)),active=gov.owner(model);
 let html='';
 if(!active){
  const u=gov.user(model);
  html='<div class="panel"><div class="sectionHead"><h2>'+en(u.name)+'</h2><p>'+gov.roles[u.role]+' · Phạm vi được giao</p></div>'+
  u.shops.map(id=>'<div class="setting"><b>'+en(shopName(id))+'</b><div class="chips">'+
   (gov.can('crm',id)?'<a href="crm.html?branch='+encodeURIComponent(id)+'">CRM</a>':'')+
   (gov.can('report',id)?'<a href="reports.html?branch='+encodeURIComponent(id)+'">Báo cáo</a>':'')+
   (gov.can('orders',id)?'<a href="store.html?branch='+encodeURIComponent(id)+'">Đơn hàng</a>':'')+
   (gov.can('inventory',id)?'<a href="inventory.html?branch='+encodeURIComponent(id)+'">Kho và giao hàng</a>':'')+
   (!gov.can('crm',id)&&!gov.can('report',id)&&!gov.can('inventory',id)&&!gov.can('orders',id)?'Tạm khóa':'')+'</div></div>').join('')+'</div>';
 }else if(page==='shops'){
  html=table(['Tên chi nhánh','Loại hình','Nhận đơn','Sửa giá tại quầy','Thao tác'],shops.filter(s=>{
   const paused=!model.open||!model.modules.M03||!inventory.read(s.id).accept;
   return match(s.name+' '+s.area+' '+s.id)&&(!kind||kind===s.type)&&(!status||status===(s.locked?'locked':paused?'paused':'on'))
  }).map(s=>{
   const r=inventory.read(s.id);
   const live=model.open&&r.accept&&model.modules.M03;
   return ['<div class="shopInfo"><span class="symbol '+s.type+'">'+icon('shops')+'</span><div><b>'+en(s.name)+'</b><small>'+en(s.area)+' · '+inventory.clock(r.open)+' – '+inventory.clock(r.close)+'</small></div></div>',
    types[s.type],s.locked?badge(false,'','Đã khóa'):badge(live,'Đang nhận','Tạm ngưng'),s.priceLocal?'Cho phép':'Quản trị viên',btn('shop',s.id,'Chi tiết')]
  }))
 }else if(page==='users'){
  html=table(['Tài khoản mẫu','Chức vụ','Phạm vi','Trạng thái','Thao tác'],users.filter(u=>match(u.name+' '+u.id)&&(!kind||kind===u.role)).map(u=>['<div><b>'+en(u.name)+'</b><small>'+u.id+'</small></div>',gov.roles[u.role],u.role==='owner'?'Toàn hệ thống':en(u.shops.map(shopName).join(', ')),badge(u.enabled,'Hoạt động','Đã khóa'),u.role==='owner'?'Cố định':btn('user',u.id,'Chỉnh sửa')]))+
  '<p><a href="security.html#matrix">So sánh quyền của 11 vai trò</a></p>'
 }else if(page==='prices'){
  const configs=shops.map(b=>inventory.read(b.id));
  html=table(['Sản phẩm','Giá đang áp dụng','Chính sách','Thao tác'],products.map((p,i)=>{
   const values=configs.map(r=>r.items[i].price),min=Math.min(...values),max=Math.max(...values);
   return ['<div class="shopInfo"><img src="assets/'+p.id+'.webp" alt=""><div><b>'+p.name+'</b><small>'+p.size+'</small></div></div>',price(min)+(min===max?'':' – '+price(max)),model.prices[p.id]?badge(true,'Giá chung',''):'Theo chi nhánh',btn('price',p.id,'Thiết lập')]
  }))
 }else if(page==='system'){
  const infos=['Tắt website sẽ tắt cả giỏ hàng và đặt đơn.','Cần website khách hàng.','Cần giỏ hàng. Đơn đã tạo vẫn có thể xử lý ở M04.','Cho phép nhân viên và quản trị viên xử lý đơn đã có.','Tắt trang chỉnh sửa. Tồn kho và quy tắc giao hàng đã lưu vẫn áp dụng.','Quản trị viên xem toàn chuỗi. Quản lý chỉ xem chi nhánh được giao.','Quản trị viên quản lý chiến dịch, liên kết, QR và đo lường tự nguyện.','Quản lý xem hồ sơ thuộc chi nhánh được giao. Chỉ quản trị viên xuất CSV và mô phỏng chiến dịch.','Cho phép chủ hệ thống và Admin kỹ thuật mở kết nối mẫu. Chỉ chủ hệ thống được nhập giá và tồn.','Tắt áp dụng mới. Đơn đã giữ mã vẫn được đổi tại quầy.','Tắt đăng ký, tích và đổi điểm mới. Giữ lại lịch sử thành viên.'];
  html='<form id="systemForm"><section class="panel"><div class="sectionHead"><h2>Trạng thái toàn hệ thống</h2></div>'+setting('open','Cho phép nhận đơn mới','Tắt để tạm dừng nhận đơn toàn chuỗi. Vẫn có thể xem sản phẩm và xử lý đơn cũ.',model.open)+'</section><section class="panel"><div class="sectionHead"><h2>Phân hệ</h2></div>'+
   Object.entries(gov.modules).map(([k,v],i)=>setting(k,k+' · '+v,infos[i],model.modules[k])).join('')+'</section><div class="editActions"><button class="primary">Lưu cấu hình hệ thống</button></div></form>'+
   '<div class="panel" style="margin-top:22px"><div class="setting"><span><b>Khôi phục toàn bộ bản demo</b><small>Xóa dữ liệu mẫu M01–M20, gồm tài khoản, chi nhánh bổ sung, đơn hàng và nhật ký.</small></span>'+btn('reset','','Khôi phục','danger')+'</div></div>'
 }else{
  const items=gov.audit().filter(a=>match([a.actor,a.action,a.subject,shopName(a.branch)].join(' '))&&(!kind||kind===a.branch));
  html=table(['Thời gian','Tài khoản mẫu','Thao tác','Chi nhánh'],items.map(a=>[new Date(a.time).toLocaleString('vi-VN',{timeZone:config.timeZone}),en(a.actor),'<div><b>'+en(a.action)+'</b><small>'+en(a.subject)+'</small></div>',en(shopName(a.branch)||'Toàn hệ thống')]))
 }
 get('content').innerHTML=html;
 if(active&&page==='system'){
  get('systemForm').onchange=e=>{
   if(!get('M01').checked&&e.target.id==='M01')get('M02').checked=get('M03').checked=false;
   if(e.target.id==='M02'){if(get('M02').checked)get('M01').checked=true;else get('M03').checked=false}
   if(e.target.id==='M03'&&get('M03').checked)get('M02').checked=get('M01').checked=true
  };
  get('systemForm').onsubmit=e=>{
   e.preventDefault();
   const modules=Object.fromEntries(Object.keys(gov.modules).map(k=>[k,get(k).checked]));
   const open=get('open').checked;
   const stopped=Object.keys(modules).filter(k=>!modules[k]);
   show('Lưu cấu hình?','<p>'+(open&&modules.M03?'Cho phép nhận đơn tại các chi nhánh đủ điều kiện.':'Tạm ngưng nhận đơn mới toàn chuỗi.')+'</p><p>Phân hệ tắt: '+(stopped.join(', ')||'Không có')+'</p>',()=>save('system',{open,modules}))
  }
 }
}
function setting(k,title,hint,on){return '<label class="setting"><span><b>'+title+'</b><small>'+hint+'</small></span><input type="checkbox" id="'+k+'" '+(on?'checked':'')+'></label>'}
function draw(){
 model=gov.read();const user=gov.user(model);
 if(!config.modules.M06||!user){document.querySelector('main').innerHTML='<div class="empty">Quản trị tạm đóng hoặc dữ liệu không đọc được. <a href="./">Về tiệm bánh</a></div>';return}
 const owner=gov.owner(model);
 page=Object.keys(pages).includes(location.hash.slice(1))?location.hash.slice(1):'shops';
 get('nav').innerHTML=owner?Object.entries(pages).map(([k,v])=>'<a href="#'+k+'" '+(k===page?'aria-current="page"':'')+'>'+icon(k)+v+'</a>').join(''):'<a href="#shops" aria-current="page">'+icon('shops')+'Phạm vi của tôi</a>';
 get('actor').textContent=user.name+' · Phiên & đăng xuất';
 const online=(typeof guard==='undefined'||!guard.paused())&&model.open&&model.modules.M03;
 get('online').textContent=online?'Cho phép nhận đơn':'Tạm ngưng nhận đơn';get('online').className=online?'':'stop';
 get('goRelease').hidden=typeof guard==='undefined'||!guard.has('release')||!config.modules.M20||!model.modules.M20;
 get('goCms').hidden=typeof guard==='undefined'||!guard.has('cms')||!config.modules.M19||!model.modules.M19;
 get('goBod').hidden=typeof guard==='undefined'||!guard.has('board')||!config.modules.M18||!model.modules.M18;
 get('goPartners').hidden=!gov.scope('report').length||!config.modules.M17||!model.modules.M17;
 get('goShip').hidden=!gov.scope('orders').length||!config.modules.M16||!model.modules.M16;
 get('goBot').hidden=typeof guard==='undefined'||!(guard.has('marketing')||guard.has('privacy'))||!config.modules.M15||!model.modules.M15;
 get('goAuto').hidden=typeof guard==='undefined'||!guard.has('marketing')||!config.modules.M14||!model.modules.M14;
 get('goAff').hidden=typeof guard==='undefined'||!guard.has('marketing')||!config.modules.M13||!model.modules.M13;
 get('goMembers').hidden=typeof guard==='undefined'||!guard.has('marketing')||!config.modules.M12||!model.modules.M12;
 get('goOffers').hidden=typeof guard==='undefined'||!guard.has('risk')||!config.modules.M11||!model.modules.M11;
 get('goKiot').hidden=!(typeof guard!=='undefined'&&guard.has('sync')&&config.modules.M10&&model.modules.M10);
 get('goCRM').hidden=!gov.scope('crm').length;get('goMarketing').hidden=!((owner||typeof guard!=='undefined'&&guard.has('marketing'))&&config.modules.M08&&model.modules.M08);get('goReports').hidden=!gov.scope('report').length;get('goStore').hidden=!gov.scope('orders').length;get('goStock').hidden=!gov.scope('inventory').length;
 get('title').textContent=owner?pages[page]:'Phạm vi của tôi';
 get('hint').textContent=owner?hints[page]:'Chỉ các cửa hàng và thao tác được cấp quyền mới hiển thị.';
 get('actions').innerHTML=!owner?'':page==='shops'?btn('shop','','＋ Thêm chi nhánh','primary'):page==='users'?btn('user','','＋ Thêm tài khoản','primary'):'';
 const shops=model.shops;
 get('summary').innerHTML=owner&&page==='shops'?metrics([['Tổng chi nhánh',shops.length],['Cửa hàng công ty',shops.filter(s=>s.type==='company').length],['Nhượng quyền',shops.filter(s=>s.type==='partner').length],['Đã khóa',shops.filter(s=>s.locked).length]]):'';
 get('tools').innerHTML='';
 if(owner&&page==='shops')filterBar('Tìm chi nhánh, khu vực…',{'':'Mọi loại hình',...types},{'':'Mọi trạng thái',on:'Đang nhận',locked:'Đã khóa',paused:'Tạm ngưng'});
 if(owner&&page==='users')filterBar('Tìm tên hoặc mã tài khoản',{'':'Mọi chức vụ',...gov.roles});
 if(owner&&page==='logs')filterBar('Tìm thao tác hoặc tài khoản',{'':'Mọi chi nhánh',...Object.fromEntries(shops.map(b=>[b.id,b.name]))});
 content()
}
function show(title,body,onSave,label='Xác nhận'){
 editor.innerHTML='<form id="editForm"><div class="sheetHead"><h2 id="editTitle">'+title+'</h2><button type="button" data-exit aria-label="Đóng">×</button></div>'+body+'<div class="error" id="error" role="alert"></div><div class="editActions"><button type="button" data-exit>Hủy</button><button class="primary">'+label+'</button></div></form>';
 get('editForm').onsubmit=e=>{e.preventDefault();try{onSave()}catch(err){get('error').textContent=err.message}};
 editor.showModal();editor.scrollTop=0
}
function save(action,p){
 model=gov.commit(action,p,model.revision);editor.close();
 if(action==='switch'){query=kind=status=''}
 draw();toast('Đã lưu trên trình duyệt này')
}
const field=(id,title,value)=>'<label class="block">'+title+'<input id="'+id+'" required maxlength="55" value="'+en(value)+'"></label>';
const check=(id,label,checked)=>'<label class="check"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+'>'+label+'</label>';
function edit(action,id){
 if(!gov.owner(model))return;
 if(action==='shop'){
  const s=model.shops.find(b=>b.id===id)||{type:'partner'};
  show(id?'Chi tiết chi nhánh':'Thêm chi nhánh',
   '<p class="explain">'+(id?'Đổi tên vẫn giữ mã chi nhánh và lịch sử đơn.':'Chi nhánh mới bắt đầu với tồn kho bằng 0. Cập nhật số lượng trong M05 trước khi bán.')+'</p>'+
   field('name','Tên chi nhánh mẫu',s.name)+field('area','Khu vực mẫu',s.area)+'<label class="block">Loại hình<select id="type">'+opts(types,s.type)+'</select></label>'+
   check('priceLocal','Cho quản lý chi nhánh điều chỉnh giá riêng (trừ bánh có giá chung)',s.priceLocal)+check('locked','Tạm khóa chi nhánh',s.locked)+
   (id?'<div class="chips">'+(model.modules.M04?'<a href="store.html?branch='+encodeURIComponent(id)+'">Đơn hàng ↗</a>':'')+(!s.locked&&model.modules.M05?'<a href="inventory.html?branch='+encodeURIComponent(id)+'">Tồn kho ↗</a>':'')+'</div>':''),
   ()=>save('shop',{id,name:get('name').value,area:get('area').value,type:get('type').value,priceLocal:get('priceLocal').checked,locked:get('locked').checked}),'Lưu chi nhánh')
 }else if(action==='user'){
  const u=model.users.find(x=>x.id===id)||{role:'staff',shops:[],enabled:true};
  show(id?'Sửa tài khoản mẫu':'Thêm tài khoản mẫu','<p class="explain">Dùng biệt danh giả lập. Không nhập số điện thoại, email hay mật khẩu.</p>'+
    field('name','Tên hiển thị mẫu',u.name)+'<label class="block">Chức vụ<select id="role">'+opts({manager:gov.roles.manager,staff:gov.roles.staff},u.role)+'</select></label>'+
    check('enabled','Cho phép sử dụng tài khoản mẫu',u.enabled)+'<h3>Chi nhánh được giao</h3><div class="checkboxList">'+model.shops.map(b=>'<label class="check"><input name="assigned" type="checkbox" value="'+en(b.id)+'" '+(u.shops.includes(b.id)?'checked':'')+'>'+en(b.name)+(b.locked?' · Đã khóa':'')+'</label>').join('')+'</div>',
    ()=>save('user',{id,name:get('name').value,role:get('role').value,enabled:get('enabled').checked,shops:[...editor.querySelectorAll('[name=assigned]:checked')].map(x=>x.value)}),'Lưu tài khoản')
 }else if(action==='price'){
  const p=products.find(x=>x.id===Number(id)),v=model.prices[id];
  show('Chính sách giá','<h3>'+p.name+'</h3><p class="explain">Thay đổi áp dụng cho '+model.shops.length+' chi nhánh và các điểm bán thêm sau này. Giữ nguyên đơn đã tạo.</p>'+
   '<label class="block">Phương thức<select id="policy"><option value="local">Theo giá từng chi nhánh</option><option value="central" '+(v?'selected':'')+'>Một giá toàn hệ thống</option></select></label>'+
   '<label class="block">Giá chung (₫)<input id="amount" type="number" inputmode="numeric" required min="1" max="100000000" step="1" value="'+(v||p.price)+'" '+(!v?'disabled':'')+'></label>',
   ()=>save('price',{id:p.id,value:get('policy').value==='central'?get('amount').valueAsNumber:null}),'Áp dụng');
  get('policy').onchange=()=>get('amount').disabled=get('policy').value==='local'
 }else if(action==='reset'){
  show('Xóa dữ liệu demo?','<p>Thao tác này không thể hoàn tác. Đặt lại M01–M20, phiên, khóa mẫu, phiếu, trạng thái bảo mật và bản sao cấu hình trên trình duyệt này. Nhật ký S08 được giữ lại.</p>'+check('agree','Tôi muốn khôi phục toàn bộ bản demo.',false),()=>{
   if(!get('agree').checked)throw Error('Vui lòng xác nhận xóa dữ liệu mẫu.');
   if(!gov.owner()||gov.read().revision!==model.revision)throw Error('Cấu hình đã thay đổi.');
   guard.audit('Khôi phục M01–M20','Bản demo','Tùy chỉnh','Mặc định','Xác nhận của chủ hệ thống');guard.put('ops',null);guard.put('locked',[]);guard.put('devices',[]);guard.put('snapshot',null);guard.put('stop',false);guard.put('blockExport',false);
   for(const k of ['9sach.demo.m20.v1','9sach.demo.m20.copy','9sach.demo.m19.v1','9sach.demo.m19.media','9sach.demo.m19.leads','9sach.demo.m17.v1','9sach.demo.m16.v1','9sach.demo.m15.v1','9sach.demo.m14.v1','9sach.demo.m13.v1','9sach.demo.m12.v1','9sach.demo.m11.v1',key,'9sach.demo.m02.v1',inventory.ordersKey,inventory.key,'9sach.demo.m08.v1','9sach.demo.m09.v1',gov.logKey,gov.key])localStorage.removeItem(k);
   location.reload()
  },'Xóa và khôi phục')
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if('exit'in b.dataset)editor.close();
 if(b.dataset.act)edit(b.dataset.act,b.dataset.id)
});
window.addEventListener('hashchange',()=>{query=kind=status='';if(editor.open)editor.close();draw()});
window.addEventListener('storage',e=>{if(!editor.open&&['shops','prices','logs'].includes(page)&&[gov.logKey,inventory.key].includes(e.key))draw()});
draw()
