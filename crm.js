const C=crm,$=id=>document.getElementById(id),drawer=$('drawer');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=(n,d=0)=>n==null?'—':n.toLocaleString('vi-VN',{maximumFractionDigits:d});
const cash=n=>n==null?'—':num(n)+' ₫',days=n=>n==null?'Chưa mua':n===0?'Hôm nay':n+' ngày trước';
const stamp=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
const options=obj=>Object.entries(obj).map(([v,k])=>'<option value="'+esc(v)+'">'+esc(k)+'</option>').join('');
const fields=['branch','segment','source','cake','consent','sort','query'];
const filters=()=>Object.fromEntries(fields.map(k=>[k,$(k).value]));
const titles={profiles:'Hồ sơ khách hàng',segments:'Phân khúc RFM',tastes:'Sở thích mua bánh',care:'Chăm sóc lại'};
const messages={thanks:'Cảm ơn sau mua',return:'Mời khách quay lại',favorite:'Gợi ý món yêu thích'};
const channel=k=>marketing.channels[k]||'Chưa đối chiếu';
const shopName=k=>branches.find(b=>b.id===k)?.name||'Tất cả chi nhánh';
const tag=k=>'<span class="tag '+k+'">'+C.segments[k]+'</span>';
const opt=yes=>yes?'<span class="yes">Đồng ý</span>':'<span class="no">Không nhận</span>';
const avatar=p=>'<div class="avatarLine"><span class="initial">'+esc(p.id.slice(-2))+'</span><div><b>'+esc(p.name)+'</b><small>'+esc(p.id)+'</small></div></div>';
let mode,view,result,owner,timer;
function header(title,hint){return '<div class="headingRow"><div><h2>'+title+'</h2><small>'+hint+'</small></div></div>'}
function table(title,hint,cols,rows){
 return '<section class="panel panelTable">'+header(title,hint)+(rows.length?
 '<table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td data-label="'+cols[i]+'">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<div class="empty">Chưa có dữ liệu phù hợp.</div>')+'</section>'
}
function profiles(list){
 return table('Danh sách khách hàng','Nguồn gần nhất được phép đối chiếu · Chọn hồ sơ để xem lịch sử',['Hồ sơ','Phân khúc','Đơn xong','Chi tiêu','Lần mua cuối','Nhận tin','Chi tiết'],list.map(p=>[
  avatar(p),tag(p.segment),p.n,'<span class="money">'+cash(p.money)+'</span>',days(p.days),opt(p.yes),'<button data-person="'+p.id+'">Xem hồ sơ</button>'
 ]))
}
function segments(list){
 const grouped=Object.keys(C.segments).map(k=>[k,C.summary(list.filter(p=>p.segment===k))]);
 return '<section class="panel">'+header('Cơ cấu phân khúc','Chọn một nhóm để xem các hồ sơ và tổng tiền bánh của nhóm đó.')+
 grouped.map(([k,s])=>'<button class="segmentRow" data-segment="'+k+'" '+(s.count?'':'disabled')+'><span>'+tag(k)+'</span><span class="barTrack"><i style="width:'+(s.count*100/(list.length||1))+'%"></i></span><span>'+s.count+'</span><b>'+cash(s.money)+'</b></button>').join('')+'</section>'+
 table('Điểm RFM và giá trị khách hàng','R · Gần đây, F · Số lần mua, M · Tiền bánh. Thang điểm 1–5.',['Khách hàng','R · F · M','Đơn / 30 ngày','AOV','CLV 12 tháng mẫu','Chi tiết'],list.map(p=>[avatar(p),p.label,num(p.rate,2),cash(p.aov),cash(p.clv),'<button data-person="'+p.id+'">Xem</button>']))
}
function tastes(list){
 const rows=products.map(p=>{
  const qty=list.map(x=>x.tastes.find(([n])=>p.name===n)?.[1]||0);
  return {p,qty:qty.reduce((s,n)=>s+n,0),buyers:qty.filter(Boolean).length,top:list.filter(x=>x.tastes[0]?.[0]===p.name).length}
 }).sort((a,b)=>b.top-a.top||b.qty-a.qty);
 return table('Món khách mua nhiều nhất','Xếp theo tổng số lượng từng hồ sơ đã mua. Nếu bằng nhau, ưu tiên món xuất hiện gần đây hơn.',['Sản phẩm','Số lượng bán','Khách đã mua','Món đứng đầu','Lọc hồ sơ'],rows.map(r=>[
  '<div class="cakeLine"><img src="assets/'+r.p.id+'.webp" alt=""><b>'+esc(r.p.name)+'</b></div>',r.qty,r.buyers,r.top,'<button data-favorite="'+r.p.id+'" '+(r.top?'':'disabled')+'>Xem nhóm</button>'
 ]))
}
function care(list){
 const s=C.summary(list),runs=C.read().runs.filter(x=>x.mode===mode);
 return '<section class="panel">'+header('Nhóm đủ điều kiện',s.yes+' / '+s.count+' hồ sơ trong bộ lọc đồng ý nhận ưu đãi.')+
 '<p class="copy">Loại '+(s.count-s.yes)+' hồ sơ không nhận tin. Danh sách được kiểm tra lại trước khi chạy. Chỉ lưu kết quả mô phỏng tại đây, không gửi SMS, email hoặc Zalo.</p></section>'+
 table('Lịch sử mô phỏng','Theo nguồn hồ sơ đang chọn, không phụ thuộc bộ lọc. Số lượng tại thời điểm chạy.',['Thời điểm','Mẫu nội dung','Chi nhánh','Phân khúc','Hồ sơ'],runs.map(r=>[stamp(r.at),esc(messages[r.template]),esc(shopName(r.branch)),C.segments[r.segment]||'Mọi nhóm',r.ids.length]))
}
function render(){
 C.scope();owner=gov.owner();mode=$('mode').value;
 const key=location.hash.slice(1);
 view=Object.hasOwn(titles,key)&&(owner||key!=='care')?key:'profiles';
 $('app').hidden=false;$('denied').hidden=true;
 $('export').hidden=$('compose').hidden=$('careLink').hidden=!owner;
 $('marketingLink').hidden=!owner||!marketing.enabled();$('reportLink').hidden=!gov.scope('report').length;
 $('title').textContent=titles[view];$('role').textContent='9 SẠCH · '+gov.roles[gov.user().role];
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+view?'page':'false'));
 result=C.filtered(mode,filters());
 const {list,sourceError}=result,s=C.summary(list);
 $('notice').className=mode==='sample'?'sample':'';
 $('notice').textContent=(mode==='sample'?'Minh họa riêng M09 · Hồ sơ giả lập, tách biệt với đơn M03 và kho M05.':'Đơn mẫu M03 · Gộp theo người đặt, loại đơn thử M04. ')+(sourceError?' Không đọc được nguồn M08.':'');
 $('summary').innerHTML=[['Hồ sơ',s.count,s.buyers+' đã mua bánh'],['Tỷ lệ mua lại',s.repurchase==null?'—':num(s.repurchase,1)+'%',s.repeat+' hồ sơ mua từ 2 lần'],['Tổng tiền bánh',cash(s.money),s.orders+' đơn hoàn tất'],['Đồng ý nhận tin',s.yes,(s.count-s.yes)+' không nhận']].map(([label,v,n])=>'<div class="metric">'+label+'<b>'+v+'</b><small>'+n+'</small></div>').join('');
 $('count').textContent=list.length+' / '+result.profiles.length+' hồ sơ trong phạm vi';
 $('risk').innerHTML='<strong>'+s.risk+' hồ sơ quá 60 ngày chưa mua</strong>';
 $('export').disabled=!list.length;$('compose').disabled=!s.yes;
 $('content').innerHTML=({profiles,segments,tastes,care})[view](list);
 if(!list.length&&view!=='care')$('content').innerHTML='<section class="panel empty"><b>Không có hồ sơ phù hợp.</b><p>Thử xóa bộ lọc hoặc đổi nguồn hồ sơ.</p>'+(mode==='local'?'<button data-example>Xem minh họa M09</button>':'<button data-reset>Xóa bộ lọc</button>')+'</section>'
}
function show(title,html){
 drawer.innerHTML='<div class="sheetHead"><h2 id="sheetTitle">'+esc(title)+'</h2><button data-close aria-label="Đóng">×</button></div>'+html+'<div class="error" role="alert" id="dialogError"></div>';
 if(!drawer.open)drawer.showModal();drawer.scrollTop=0
}
function line(k,v){return '<div class="rowLine"><span>'+k+'</span><b>'+v+'</b></div>'}
function person(id){
 const p=C.filtered(mode,filters()).list.find(x=>x.id===id);if(!p)throw Error('Hồ sơ không còn trong phạm vi.');
 const yes=p.yes;if(typeof guard!=='undefined')guard.audit('Xem hồ sơ mẫu',id,'—','Đã mở','Phân tích CRM',filters().branch);
 show(p.name+' · '+p.id,
  line(tag(p.segment),days(p.days))+'<div class="score">'+[['R · Gần đây',p.r],['F · Tần suất',p.f],['M · Chi tiêu',p.m]].map(([l,v])=>'<div>'+l+'<b>'+(v||'—')+'</b></div>').join('')+'</div>'+
  (typeof loyalty!=='undefined'&&loyalty.enabled()&&guard.has('marketing')&&loyalty.read().members.some(m=>m.id===p.id)?'<a href="members.html" class="wide">Thành viên 9 Sạch · Xem điểm toàn chuỗi →</a>':'')+
  line('Đơn hoàn tất',p.n)+line('Chi tiêu',cash(p.money))+line('Trung bình mỗi đơn',cash(p.aov))+line('Đơn / 30 ngày',num(p.rate,2))+line('CLV 12 tháng minh họa',cash(p.clv))+
  (p.clv==null?'<small>Cần từ 2 đơn hoàn tất và 30 ngày quan sát.</small>':'')+line('Nguồn gần nhất có đối chiếu',esc(channel(p.source)))+
  '<h3>Ưu đãi toàn chuỗi</h3>'+line('Trạng thái hiện tại',opt(yes))+
  (gov.owner()?'<div class="scrollList">'+p.history.map(x=>line('<small>'+stamp(x.at)+' · '+esc(x.via)+'</small>',opt(x.yes))).join('')+'</div>'+
  (yes||mode==='sample'?'<button class="wide" data-choice="'+p.id+'" data-value="'+(yes?'no':'yes')+'">'+(yes?'Ghi nhận rút đồng ý':'Mô phỏng khách đồng ý')+'</button>':'<small>Người đặt có thể đăng ký lại ở mục Đơn hàng trên website.</small>'):'')+
  '<h3>Món đã mua</h3>'+(p.tastes.map(([name,qty])=>line(esc(name),qty)).join('')||'<small>Chưa có đơn hoàn tất.</small>')+
  '<h3>Lịch sử đơn · '+p.orders.length+'</h3>'+p.orders.map(o=>'<details class="orderBox"><summary><b>'+esc(o.code)+'</b> · '+esc(o.status)+'<small>'+stamp(o.at)+' · '+esc(o.shop)+'</small></summary>'+
    line(o.mode==='pickup'?'Nhận tại cửa hàng':'Giao tận nơi',cash(o.subtotal))+o.lines.map(l=>line(esc(l.name),'× '+Number(l.qty))).join('')+
    '<small>'+esc(channel(o.source))+(o.campaign?' · '+esc(o.campaign):'')+'</small></details>').join(''))
}
function compose(){
 C.owner();const f=filters(),approved=C.filtered(mode,f).list.filter(p=>p.yes);
 if(!approved.length)throw Error('Không có hồ sơ đồng ý nhận tin.');
 show('Mô phỏng chăm sóc','<p class="explain">'+approved.length+' hồ sơ đồng ý · '+(mode==='sample'?'Minh họa M09':'Đơn mẫu M03')+'. Không gửi tin thật.</p>'+
  '<label class="block">Mẫu nội dung<select id="template">'+options(messages)+'</select></label><div id="preview" class="box"></div><h3>Danh sách dự kiến</h3><div class="scrollList">'+approved.map(p=>line(esc(p.name),p.id)).join('')+'</div><button class="primary" id="run">Chạy mô phỏng</button>');
 const preview=()=>{$('preview').textContent=C.templates[$('template').value].replace('{cake}',approved[0].tastes[0]?.[0]||'bánh sầu riêng')};
 $('template').onchange=preview;preview();
 $('run').onclick=()=>safe(()=>{
  const entry=C.simulate(mode,f,$('template').value,approved.map(x=>x.id));
  drawer.close();location.hash='care';render();say('Đã mô phỏng '+entry.ids.length+' hồ sơ. Không gửi tin thật.')
 })
}
function download(){if(typeof guard!=='undefined'&&!guard.exportOK('M09'))return;
 const csv=C.csv(mode,filters()),link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 link.href=url;link.download='9Sach-CRM-'+mode+'-'+new Date(Date.now()+25200000).toISOString().slice(0,10)+'.csv';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 gov.log('Xuất danh sách CRM',mode==='local'?'Đơn M03':'Minh họa M09',$('branch').value)
}
function say(msg){clearTimeout(timer);$('toast').textContent=msg;timer=setTimeout(()=>$('toast').textContent='',3600)}
function safe(fn){
 try{fn()}catch(e){
  const message=e.message==='storage'?'Không đọc được dữ liệu đơn mẫu.':e.message;
  if(drawer.open&&$('dialogError'))$('dialogError').textContent=message;
  else{$('app').hidden=true;$('denied').hidden=false;$('denied').textContent=message}
 }
}
function reset(){for(const k of fields)$(k).value=k==='sort'?'latest':''}
function init(){
 const shops=C.scope();
 $('branch').innerHTML=options({'':'Mọi chi nhánh được phép',...Object.fromEntries(shops.map(b=>[b.id,b.name]))});
 $('segment').innerHTML=options({'':'Mọi phân khúc',...C.segments});
 $('source').innerHTML=options({'':'Mọi nguồn',...marketing.channels,none:'Chưa đối chiếu'});
 $('cake').innerHTML=options({'':'Mọi món ưa thích',...Object.fromEntries(products.map(p=>[p.name,p.name]))});
 const id=new URLSearchParams(location.search).get('branch');if(shops.some(b=>b.id===id))$('branch').value=id;
 $('mode').value=C.localOrders().some(o=>shops.some(b=>b.id===o.branch))?'local':'sample';
 $('clear').onclick=()=>safe(()=>{reset();render()});
 $('mode').onchange=()=>safe(()=>{reset();render()});
 $('compose').onclick=()=>safe(compose);$('export').onclick=()=>safe(download);
 for(const k of fields)$(k)[k==='query'?'oninput':'onchange']=()=>safe(render);
 document.addEventListener('click',e=>safe(()=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if('close'in d)drawer.close();
  if(d.person)person(d.person);
  if('example'in d||'reset'in d){if('example'in d)$('mode').value='sample';reset();render()}
  if(d.segment||d.favorite){
   if(d.segment)$('segment').value=d.segment;
   if(d.favorite)$('cake').value=products.find(p=>p.id===Number(d.favorite)).name;
   location.hash='profiles';render();window.scrollTo(0,0)
  }
  if(d.choice){
   show('Xác nhận thay đổi','<p>'+d.choice+' · '+(d.value==='yes'?'Mô phỏng đăng ký ưu đãi':'Ngừng nhận ưu đãi cho toàn bộ hệ thống')+'</p><button class="primary" id="confirmChoice">Xác nhận</button><button class="wide" data-close>Hủy</button>');
   $('confirmChoice').onclick=()=>safe(()=>{
    C.choice(d.choice,d.value==='yes','admin');drawer.close();render();say('Đã cập nhật trạng thái nhận tin.')
   })
  }
 }));
 window.addEventListener('hashchange',()=>safe(()=>{if(drawer.open)drawer.close();render()}));
 window.addEventListener('pageshow',e=>{if(e.persisted)safe(render)});
 window.addEventListener('storage',e=>{if([C.key,marketing.key,orderService.key].includes(e.key))safe(()=>{
  if(drawer.open){drawer.close();say('Dữ liệu vừa thay đổi. Vui lòng kiểm tra lại danh sách.')}render()
 })});
 render()
}
safe(init);
