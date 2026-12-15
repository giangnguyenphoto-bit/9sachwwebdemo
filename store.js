const el=id=>document.getElementById(id),sheet=el('sheet'),api=storeService;
const text=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const cash=n=>Number(n).toLocaleString('vi-VN')+' ₫';
const dt=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const dateKey=t=>new Date(t).toLocaleDateString('vi-VN',{timeZone:config.timeZone});
const dueAt=o=>Date.parse(o.date+'T'+o.time+':00+07:00');
const clean=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim();
const modeLabel=o=>o.mode==='delivery'?'Giao tận nơi':'Nhận tại quầy';
const badge=o=>'<span class="pill '+api.stage(o)+'">'+orderService.status(o)+'</span>';
const labels={all:'Tất cả',pending:'Chờ xác nhận',accepted:'Đã xác nhận',prep:'Đang chuẩn bị',handoff:'Chờ nhận / Đang giao',done:'Hoàn tất',cancelled:'Đã hủy',rejected:'Từ chối',late:'Quá hạn'};
let previousBranch,previousRows=[];
let branch,filter='all',toastTimer,opened=null;
function toast(msg){clearTimeout(toastTimer);el('toast').textContent=msg;toastTimer=setTimeout(()=>el('toast').textContent='',3300)}
function limitText(o,now){
 const due=api.due(o);if(due===null)return '';
 const mins=Math.ceil(Math.abs(now-due)/60000);
 return now>due?'<small class="red">Quá hạn '+mins+' phút</small>':'<small>Hạn '+dt(due)+'</small>'
}
function metric(k,v,sub,css=''){return '<div class="metric '+css+'">'+k+'<b>'+v+'</b><small>'+sub+'</small></div>'}
function line(o,now){
 const first=o.lines[0],count=o.lines.reduce((s,p)=>s+Number(p.qty),0);
 return '<button class="row" data-open="'+o.code+'"><div class="orderName"><img alt="" src="assets/'+Number(first.id)+'.webp"><div><b>'+o.code+'</b><small>'+text(first.name)+(o.lines.length>1?' + '+(o.lines.length-1)+' loại':'')+'</small></div></div><div>'+modeLabel(o)+'<small>'+count+' bánh · '+(o.fixture?'Mẫu thử':o.pos?'Tại quầy M12':'Web M03')+'</small></div><div><b>'+dt(dueAt(o))+'</b><small>Tạo '+dt(o.events[0])+'</small></div><div>'+cash(o.total)+'</div><div>'+badge(o)+limitText(o,now)+'</div><span class="open">›</span></button>'
}
function draw(){
 el('shipLink').hidden=typeof deliveryService==='undefined'||!deliveryService.enabled();el('shipLink').href='delivery.html?branch='+encodeURIComponent(branch);
 el('reportLink').hidden=!gov.can('report',branch);
 el('reportLink').href='reports.html?branch='+encodeURIComponent(branch);
 el('stockLink').hidden=true;
 if(config.modules.M05&&gov.can('inventory',branch)){
  el('stockLink').hidden=false;el('stockLink').href='inventory.html?branch='+encodeURIComponent(branch)
 }
 const now=Date.now(),all=api.list(branch);
 const inbound=all.filter(o=>!o.fixture&&api.stage(o)==='pending'&&!previousRows.some(r=>r.code===o.code));
 if(previousBranch===branch&&inbound.length)toast('Có '+inbound.length+' đơn mới · '+api.shop(branch).name);
 previousRows=all;previousBranch=branch;
 const rows=all.filter(o=>el('period').value!=='today'||dateKey(o.events[0])===dateKey(now));
 const s=api.stats(rows,now);
 el('scope').textContent=s.total+' đơn · '+rows.filter(o=>o.fixture).length+' mẫu thử · '+dt(now);
 el('numbers').innerHTML=metric('Doanh thu bánh',cash(s.revenue),s.completed+' đơn hoàn tất · Không gồm phí giao')+
 metric('Chờ xác nhận',s.pending,'Trong '+storeRules.confirm+' phút từ khi tạo')+
 metric('Quá hạn xử lý',s.late,'Tính theo từng bước','late')+
 metric('Tỷ lệ khách hủy',s.rate.toLocaleString('vi-VN',{maximumFractionDigits:1})+'%',s.cancelled+'/'+s.total+' đơn · '+s.rejected+' đơn bị từ chối');
 const pending=all.filter(o=>api.stage(o)==='pending').length;
 document.title=(pending?'('+pending+') ':'')+api.shop(branch).name+' | Đơn hàng 9 Sạch';
 el('alert').innerHTML=pending?'<div class="alertrow"><b>'+pending+' đơn cần xác nhận tại '+text(api.shop(branch).name)+'</b><button data-inbox>Xem ngay →</button></div>':'';
 const query=clean(el('lookup').value),mode=el('mode').value;
 const matches=rows.filter(o=>(!mode||o.mode===mode)&&clean(o.code+' '+o.lines.map(p=>p.name).join(' ')).includes(query));
 const overdue=o=>api.due(o)!==null&&now>api.due(o);
 const subset=k=>matches.filter(o=>k==='all'||(k==='late'?overdue(o):api.stage(o)===k));
 const pos=el('tabs').scrollLeft;
 el('tabs').innerHTML=Object.keys(labels).map(k=>'<button aria-pressed="'+(filter===k)+'" data-filter="'+k+'">'+labels[k]+' · '+subset(k).length+'</button>').join('');
 el('tabs').scrollLeft=pos;
 const results=subset(filter),sort=el('orderBy').value;
 const priority=o=>overdue(o)?0:api.stage(o)==='pending'?1:api.due(o)!==null?2:3;
 results.sort((a,b)=>sort==='recent'?b.events[0]-a.events[0]:sort==='time'?dueAt(a)-dueAt(b):
   priority(a)-priority(b)||(api.due(a)??0)-(api.due(b)??0)||b.events[0]-a.events[0]);
 el('rows').innerHTML=results.length?'<div class="row labels"><span>ĐƠN HÀNG</span><span>CÁCH NHẬN</span><span>GIỜ NHẬN</span><span>TỔNG TIỀN</span><span>TRẠNG THÁI</span></div>'+results.map(o=>line(o,now)).join(''):
  all.length?'<div class="empty"><strong>Không có đơn phù hợp</strong><p>Thử thay đổi thời gian hoặc trạng thái.</p><button data-clear>Xóa bộ lọc</button></div>':
  '<div class="empty"><strong>Chưa có đơn tại '+text(api.shop(branch).name)+'</strong><p>Tạo đơn từ tiệm bánh hoặc thử các tình huống có sẵn.</p><button class="primary" data-samples>Tạo 6 đơn mẫu thử</button></div>';
 el('seed').textContent=all.some(o=>o.fixture)?'Xóa đơn mẫu thử':'Tạo 6 đơn mẫu thử';
 el('fail').hidden=true
}
function show(title,body){
 sheet.innerHTML='<div class="sheetHead"><h2 id="sheetTitle">'+title+'</h2><button data-dismiss aria-label="Đóng">×</button></div>'+body;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
function sideAction(o,reject){
 const n=o.events.length,delivery=o.mode==='delivery';
 if(o.cancelled||n>=5)return '';
 if(n===4&&o.promo?.use==='counter'&&!o.promo.redeemed)return '<div class="box"><label>Mã một lần từ đơn của khách<input id="redeemPin" maxlength="6" inputmode="numeric" placeholder="6 chữ số"></label><div id="redeemError" role="alert" class="red"></div><button class="primary wide" data-redeem="'+o.code+'">Đổi ưu đãi tại quầy</button></div>';
 const op=reject?'reject':['accept','prepare',delivery?'dispatch':'ready',delivery?'delivered':'collected'][n-1];
 const title={accept:'Xác nhận đơn',prepare:'Bắt đầu chuẩn bị',dispatch:'Bàn giao cho người giao',ready:'Báo bánh sẵn sàng',collected:'Xác nhận khách đã nhận',delivered:'Xác nhận đã giao',reject:'Xác nhận từ chối'}[op];
 let field='';
 if(reject)field='<label>Lý do từ chối gửi tới khách trong bản demo<select id="choice" required><option value="">Chọn lý do</option>'+orderConfig.rejectReasons.slice(0,-1).map((r,i)=>'<option value="'+i+'">'+r+'</option>').join('')+'</select></label>';
 else if(n<=2)field='<label>Thời gian chuẩn bị dự kiến<select id="choice">'+storeRules.prep.map(m=>'<option value="'+m+'" '+(m===(o.prep||15)?'selected':'')+'>'+m+' phút</option>').join('')+'</select></label>';
 else if(op==='dispatch')field='<label>Người giao mô phỏng<select id="choice" required><option value="">Chọn người giao</option>'+storeRules.riders.map((r,i)=>typeof deliveryService!=='undefined'&&deliveryService.enabled()?'<option value="'+i+'" '+(deliveryService.available(branch,i,o.fixture)?'':'disabled')+'>'+r+'</option>':i<3?'<option value="'+i+'">'+r+'</option>':'').join('')+'</select></label>';
 const hint=['Xác nhận trước','Bắt đầu chuẩn bị trước','Hoàn tất chuẩn bị trước','Giờ khách nhận'][n-1];
 return '<div class="box"><b>'+hint+' '+dt(api.due(o))+'</b>'+limitText(o,Date.now())+field+'<div id="issue" class="red" role="alert"></div><button class="wide '+(reject?'dangerFill':'primary')+'" data-process="'+op+'" data-version="'+n+'" data-code="'+o.code+'">'+title+'</button>'+
 (n===1?'<button class="wide danger" '+(reject?'data-open':'data-reject')+'="'+o.code+'">'+(reject?'Quay lại':'Từ chối đơn')+'</button>':'')+'</div>'
}
function pair(k,v){return '<div class="pair"><span>'+k+'</span><b>'+text(v)+'</b></div>'}
function detail(code,reject=false,reveal=false){
 const o=api.list(branch).find(r=>r.code===code);if(!o)throw Error('stale');
 if(typeof guard!=='undefined')guard.audit('Chi tiết đơn',code,'—','Đã mở','Xử lý tại quầy',branch);
 opened=code;
 const f=o.fields,steps=orderService.steps(o.mode),c=o.cancelled;
 const status=c?(c.by==='store'?orderConfig.rejectReasons[c.reason]:orderConfig.reasons[c.reason]):'';
 show(o.code,'<div class="summary">'+badge(o)+'<small>'+text(o.shop)+' · '+(o.fixture?'Mẫu thử':o.pos?'Tại quầy M12':'Web M03')+'</small></div>'+
 '<h3>'+modeLabel(o)+' · '+dt(dueAt(o))+'</h3>'+
 (o.region?'<p>'+text(o.region)+' · '+(reveal?text(orderConfig.addresses[f.addresses]):'••••')+'</p>':'')+
 pair('Người nhận',reveal?(orderConfig.recipients[f.recipients]||orderConfig.buyers[f.buyers]):'••• · 09•• ••• •••')+
 (!reveal&&typeof guard!=='undefined'&&guard.has('detail')?'<select aria-label="Lý do xem" id="whyView"><option value="">Chọn lý do xem</option><option>Kiểm tra giao hàng</option><option>Xử lý khiếu nại</option></select><button class="wide" data-unmask="'+code+'">Xem thông tin mẫu</button>':'')+
 (o.rider!=null?pair('Người giao',storeRules.riders[o.rider]):'')+
 (o.prep?pair('Dự kiến chuẩn bị',o.prep+' phút'):'')+
 (c?'<p class="red">'+orderService.status(o)+' · '+text(status)+'</p>':'')+
 '<h3>Bánh cần chuẩn bị</h3>'+o.lines.map(p=>'<div class="sheetLine"><img alt="" src="assets/'+Number(p.id)+'.webp"><div>'+text(p.name)+'<small>'+text(p.size)+' × '+Number(p.qty)+'</small></div><b>'+cash(p.qty*p.price)+'</b></div>').join('')+
 pair('Ghi chú',orderConfig.notes[f.notes])+(o.gift?pair('Lời chúc',orderConfig.wishes[f.wishes]):'')+
 (typeof guard!=='undefined'&&!c&&o.events.length<5&&(guard.paused()||guard.hold(o))?'<p class="red">'+(guard.paused()?'Đang dừng khẩn cấp.':'Chờ rà soát tại Trung tâm bảo mật.')+'</p>':'')+
 (o.promo?pair('Ưu đãi '+o.promo.code,'−'+cash(o.promo.discount)+(o.promo.gift?' · Tặng '+o.promo.gift:'')+(o.promo.use==='counter'?(o.promo.redeemed?' · Đã đổi':' · Đổi tại quầy'):'')):'')+
 (o.failed&&!o.cancelled?'<a href="delivery.html?branch='+encodeURIComponent(branch)+'">Xử lý giao thất bại →</a>':sideAction(o,reject))+
 '<h3>Thông tin đơn</h3>'+pair('Người đặt',reveal?orderConfig.buyers[f.buyers]:'•••')+pair('Thanh toán mẫu',orderConfig.payments[f.payments])+pair('Tiền bánh',cash(o.subtotal))+pair('Phí giao',cash(o.fee))+pair('Tổng cộng',cash(o.total))+
 (typeof guard!=='undefined'?pair('Trạng thái thanh toán',guard.business().transactions.find(x=>x.code===code)?.status||'Chưa xác minh')+guard.business().requests.filter(x=>x.kind==='Điều chỉnh'&&x.code===code&&x.status==='Đã duyệt').map(x=>pair('Phụ lục đã duyệt',x.reason+' · '+x.by)).join(''):'')+
 '<h3>Tiến trình</h3><ol class="timeline">'+o.events.map((t,i)=>'<li>'+steps[i]+' · '+dt(t)+'</li>').join('')+(c?'<li>'+orderService.status(o)+' · '+dt(c.at)+'</li>':'')+'</ol><button class="wide" data-dismiss>Về danh sách</button>');
 if(reject)el('choice').focus()
}
function resetView(k='all'){
 filter=k;el('lookup').value='';el('mode').value='';el('period').value='all';el('orderBy').value='priority';el('tabs').scrollLeft=0
}
function samples(){
 opened=null;
 if(api.list(branch).some(o=>o.fixture)){
  show('Xóa đơn mẫu thử?', '<p>Chỉ xóa các đơn được tạo bằng nút thử tại '+text(api.shop(branch).name)+'. Đơn từ khách M03 được giữ nguyên.</p><button class="wide dangerFill" data-erase>Xóa đơn mẫu thử</button><button class="wide" data-dismiss>Giữ lại</button>')
 }else{api.seed(branch);resetView();draw();toast('Đã thêm 6 đơn mẫu thử')}
}
function action(d){
 if(d.redeem){try{promos.redeem(branch,d.redeem,el('redeemPin').value.trim());detail(d.redeem)}catch(e){el('redeemError').textContent=e.message}return}
 if('dismiss'in d){sheet.close();return}
 if(d.unmask){
  guard.need('detail');const reason=el('whyView').value;
  if(!reason){guard.audit('Xem dữ liệu giao hàng',d.unmask,'Đã che','Đã che','Thiếu lý do',branch,'Từ chối');toast('Cần chọn lý do xem.');el('whyView').focus();return}
  if(!api.list(branch).some(x=>x.code===d.unmask))guard.deny('Mở thông tin');
  guard.audit('Xem dữ liệu giao hàng',d.unmask,'Đã che','Mở tạm thời',reason,branch);return detail(d.unmask,false,true)
 }
 if('open'in d)return detail(d.open);
 if('reject'in d)return detail(d.reject,true);
 if('process'in d){
  const choice=el('choice');
  if(choice&&!choice.value){el('issue').textContent='Vui lòng chọn một mục trước khi xác nhận.';choice.focus();return}
  const o=api.process(branch,d.code,Number(d.version),d.process,choice?Number(choice.value):null);
  sheet.close();toast(o.code+' · '+orderService.status(o))
 }else if('erase'in d){
  if(!api.shop(branch))throw Error('branch');orderService.write(orderService.read().filter(o=>!(o.fixture&&o.branch===branch)));gov.log('Xóa đơn thử','Mẫu tại chi nhánh',branch);sheet.close();resetView()
 }else if('samples'in d)return samples();
 else if('filter'in d)filter=d.filter;
 else if('inbox'in d)resetView('pending');
 else if('clear'in d)resetView();
 else return;
 draw()
}
function safe(fn){
 try{fn()}catch(e){
  if(sheet.open)sheet.close();
  if(/khẩn cấp|cần kiểm tra/.test(e.message)){toast(e.message);return}
  if(e.message==='stale'||e.message==='invalid'){toast('Đơn đã thay đổi hoặc thao tác không hợp lệ. Hãy mở lại đơn.');draw();return}
  el('fail').hidden=false;el('fail').textContent='Không thể đọc hoặc lưu đơn mẫu. Kiểm tra quyền lưu trữ của trình duyệt, sau đó tải lại trang.';
  el('rows').textContent='';el('numbers').textContent='';el('alert').textContent=''
 }
}
function initStore(){
 gov.identity(el('identity'));
 if(!api.enabled()||!gov.scope('orders').length){el('fail').hidden=false;el('fail').textContent=api.enabled()?'Tài khoản này chưa có chi nhánh khả dụng.':'Quản lý đơn hàng đang tạm đóng.';return}
 branch=api.shop(new URLSearchParams(location.search).get('branch'))?.id||api.shop(service.load().branch)?.id||gov.scope('orders')[0].id;
 el('branch').innerHTML=gov.scope('orders').map(b=>'<option value="'+text(b.id)+'">'+text(b.name)+'</option>').join('');
 el('branch').value=branch;el('board').hidden=false;
 el('branch').onchange=()=>safe(()=>{
   branch=el('branch').value;history.replaceState(null,'','?branch='+encodeURIComponent(branch));resetView();draw()
 });
 el('lookup').oninput=()=>safe(draw);
 for(const k of ['mode','period','orderBy'])el(k).onchange=()=>safe(draw);
 el('seed').dataset.samples='';
 document.addEventListener('click',e=>{const btn=e.target.closest('button');if(btn)safe(()=>action(btn.dataset))});
 window.addEventListener('storage',e=>{if(e.key===orderService.key)safe(()=>{
   if(sheet.open&&opened){
    const before=previousRows.find(o=>o.code===opened);
    const after=api.list(branch).find(o=>o.code===opened);
    if(!after||!before||orderService.status(before)!==orderService.status(after)){
      sheet.close();toast('Đơn đã thay đổi. Hãy mở lại để xem trạng thái mới.')
    }
   }
   draw()
 })});
 window.addEventListener('pageshow',()=>safe(draw));
 setInterval(()=>{if(!document.hidden&&!sheet.open)safe(draw)},30000);
 draw()
}
safe(initStore);
