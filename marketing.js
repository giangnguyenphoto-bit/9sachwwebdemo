const M=marketing,$=id=>document.getElementById(id),dialog=$('editor');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=(n,d=0)=>n==null?'—':n.toLocaleString('vi-VN',{maximumFractionDigits:d});
const cash=n=>n==null?'—':fmt(n)+' ₫',ratio=n=>n==null?'—':fmt(n,2)+'×',pct=n=>n==null?'—':fmt(n,1)+'%';
const nameOf=id=>branches.find(b=>b.id===id)?.name||'Chưa xác định';
const titles={overview:'Hiệu quả Marketing',campaigns:'Chiến dịch',links:'Liên kết và QR',shops:'O2O tại cửa hàng'};
const btn=(action,id,label)=>'<button data-'+action+'="'+esc(id)+'">'+label+'</button>';
const options=(items,selected)=>Object.entries(items).map(([key,title])=>'<option value="'+esc(key)+'" '+(key===selected?'selected':'')+'>'+esc(title)+'</option>').join('');
let db,report,view,illustrative,timer;
function tell(msg){$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',3200)}
function panel(title,hint,headers,rows){
 return '<section class="panel compact"><div class="groupHead"><div><h2>'+title+'</h2><small>'+hint+'</small></div></div>'+
 (rows.length?'<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>'<td data-label="'+headers[i]+'">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<div class="empty">Chưa có dữ liệu phù hợp.</div>')+'</section>'
}
function cards(items){
 return '<div id="summary">'+items.map(([k,n,h])=>'<div class="metric">'+k+'<b>'+n+'</b><small>'+h+'</small></div>').join('')+'</div>'
}
function pairs(rows){return rows.map(([k,v])=>'<div class="pairLine"><span>'+k+'</span><b>'+v+'</b></div>').join('')}
function breakdown(title,first,items,display){
 return panel(title,'Theo các liên kết trong bộ lọc hiện tại',[first,'Phiên','Hoàn tất','Doanh thu','Thực chi','CPA','ROAS','O2O'],items.map(r=>['<strong>'+esc(display(r.name))+'</strong>',fmt(r.visits),fmt(r.done),cash(r.revenue),cash(r.spend),cash(r.cpa),ratio(r.roas),fmt(r.o2o)]))
}
function overview(s){
 const bars=[['Đồng ý đo lường',s.visits],['Có bánh trong giỏ',s.cart],['Vào bước đặt bánh',s.checkout],['Tạo đơn mẫu',s.orders],['Hoàn tất',s.done]];
 const prompt=!illustrative&&!db.visits.length&&report.links.some(l=>l.enabled)?'<div class="toolsRow"><span>Để thử đo lường, mở một liên kết mẫu và chọn đồng ý.</span><button data-qr="'+report.links.find(l=>l.enabled).id+'" >Thử liên kết ↗</button></div>':'';
 return prompt+cards([['Doanh thu bánh',cash(s.revenue),fmt(s.done)+' đơn hoàn tất'],['Tỷ lệ chuyển đổi',pct(s.conversion),fmt(s.visits)+' phiên đồng ý'],['Thực chi',cash(s.spend),'Ngân sách '+cash(s.budget)],['ROAS',ratio(s.roas),'Doanh thu có chi phí / thực chi']])+
 '<div class="dual"><section class="panel"><h2>Phễu chuyển đổi</h2><small>Tỷ lệ trên số phiên đã đồng ý</small>'+
 bars.map(([label,n],i)=>'<div class="flowLabel"><span>'+label+'</span><strong>'+fmt(n)+' · '+pct(s.visits?n*100/s.visits:null)+'</strong></div><div class="meter '+(i===4?'last':'')+'"><i style="width:'+(s.visits?n*100/s.visits:0)+'%"></i></div>').join('')+
 '</section><section class="panel"><h2>Chi phí và khách hàng</h2><small>Chỉ đối chiếu hồ sơ mẫu được cho phép</small>'+
 pairs([['Chi phí / đơn hoàn tất',cash(s.cpa)],['CAC ước tính',cash(s.cac)],['Hồ sơ mới',s.known?fmt(s.newBuyers):'—'],['Hồ sơ quay lại',s.known?fmt(s.returning):'—'],['Khách hủy / cửa hàng từ chối',s.cancelled+' / '+s.rejected],['Đã nhận tại quầy từ online',s.o2o]])+
 '<small>'+s.known+'/'+s.done+' đơn hoàn tất cho phép đối chiếu. Hồ sơ mẫu có thể được dùng lại.</small></section></div>'+
 breakdown('Hiệu quả theo nguồn','Kênh',report.channels,id=>M.channels[id])
}
function campaigns(s){
 return cards([['Ngân sách',cash(s.budget),report.campaigns.length+' chiến dịch'],['Đã chi',cash(s.spend),pct(s.budget?s.spend/s.budget*100:null)+' ngân sách'],['Còn lại',cash(s.budget-s.spend),s.budget<s.spend?'Đã vượt ngân sách':'Theo bộ lọc'],['Đơn hoàn tất',fmt(s.done),cash(s.cpa)+' / đơn']])+
 panel('Ngân sách và kết quả','Ngân sách và thực chi được cộng từ từng liên kết. Điều chỉnh ở mục Liên kết và QR.',['Mã chiến dịch','Ngân sách','Đã chi','Còn lại','Doanh thu','ROAS','Chi tiết'],report.campaigns.map(r=>['<strong>'+esc(r.name)+'</strong>',cash(r.budget),cash(r.spend),'<span class="'+(r.spend>r.budget?'over':'')+'">'+cash(r.budget-r.spend)+'</span>',cash(r.revenue),ratio(r.roas),btn('filter',r.name,'Xem')]))+
 breakdown('So sánh theo chiến dịch','Chiến dịch',report.campaigns,x=>x)+
 panel('Hiệu quả theo nội dung','Phân biệt mã KOC, Affiliate, POSM và nội dung quảng cáo.',['Nội dung','Nguồn','Phiên','Đơn xong','Doanh thu','CPA','CAC ước tính','Đã nhận O2O'],report.links.map(l=>['<strong>'+esc(l.content)+'</strong><small>'+esc(l.campaign)+'</small>',M.channels[l.source],fmt(l.stats.visits),l.stats.done,cash(l.stats.revenue),cash(l.stats.cpa),cash(l.stats.cac),l.stats.o2o]))
}
function shops(s){
 return cards([['Online → tại quầy',fmt(s.o2o),'Đã xác nhận nhận bánh'],['Doanh thu O2O',cash(s.o2oValue),'Không gồm QR tại cửa hàng'],['QR → tại quầy',fmt(s.qrPickup),'Nguồn QR tại cửa hàng'],['Giao thành công',fmt(s.done-s.pickup),'Tất cả nguồn']])+
 panel('Nơi hoàn tất đơn','Theo chi nhánh khách chọn khi đặt, có thể khác điểm đích trên liên kết.',['Chi nhánh','Hoàn tất','Online → quầy','QR → quầy','Giao thành công','Doanh thu'],s.shops.map(r=>[esc(nameOf(r.id)),r.done,r.o2o,r.qrPickup,r.done-r.o2o-r.qrPickup,cash(r.revenue)]))+
 breakdown('Hiệu quả theo điểm đích','Điểm đích',report.branches,nameOf)
}
function links(){
 return panel('Thư viện liên kết','Mỗi mã nội dung được gắn với một nguồn, một chiến dịch và một chi nhánh. Tạm dừng để ngừng ghi nhận phiên mới.',['Nội dung / Chiến dịch','Kênh','Điểm đích','Ngân sách','Thực chi','Trạng thái','Thao tác'],report.links.map(l=>['<strong>'+esc(l.content)+'</strong><small>'+esc(l.campaign)+'</small>',M.channels[l.source],esc(nameOf(l.branch)),cash(l.budget),cash(l.spend),l.enabled?'<span class="pill done">Đang chạy</span>':'<span class="pill">Tạm dừng</span>','<div class="rowBtns">'+(l.enabled?btn('qr',l.id,'Link / QR'):'')+btn('edit',l.id,'Sửa')+'</div>']))
}
function draw(){
 try{
  M.allowed();$('app').hidden=false;$('denied').hidden=true;
  view=Object.hasOwn(titles,location.hash.slice(1))?location.hash.slice(1):'overview';
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+view?'page':'false'));
  if(typeof guard!=='undefined')$('promoJump').hidden=!gov.on('M11')||!config.modules.M11;
  $('crmJump').hidden=!gov.scope('crm').length;$('report').hidden=!gov.scope('report').length;
  $('title').textContent=titles[view];$('dataset').disabled=view==='links';
  if(view==='links')$('dataset').value='local';
  illustrative=$('dataset').value==='example';
  const pack=illustrative?M.sample():{d:M.read(),orders:orderService.read()};
  db=pack.d;
  const filters=[['campaign','Mọi chiến dịch',Object.fromEntries(db.links.map(l=>[l.campaign,l.campaign]))],['channel','Mọi nguồn',M.channels],['shop','Mọi điểm đích',Object.fromEntries(branches.map(b=>[b.id,b.name]))]];
  for(const [id,all,choices] of filters)$(id).innerHTML=options({'':all,...choices},$(id).value);
  report=M.compute(db,pack.orders,{campaign:$('campaign').value,source:$('channel').value,branch:$('shop').value});
  $('sourceNote').className=illustrative?'sampleNote':'';
  $('sourceNote').innerHTML=illustrative?'Đang xem bộ số liệu minh họa riêng M08. Tạo liên kết hoặc mở thư viện sẽ chuyển về dữ liệu trên thiết bị.':
    'Bản demo · Toàn thời gian trên trình duyệt này. '+(view==='links'?'QR mở website riêng tư. Dùng cùng trình duyệt để đối chiếu kết quả.':!db.visits.length?'Chưa có phiên đồng ý. <button class="noteLink" id="example">Xem số liệu minh họa</button>':'Không kết nối nền tảng quảng cáo.');
  $('result').innerHTML=({overview,campaigns,links,shops})[view](report.total)
 }catch(e){$('app').hidden=true;$('denied').hidden=false;$('denied').textContent=e.message==='storage'?'Không đọc được dữ liệu mẫu.':e.message}
}
function modal(title,body){
 dialog.innerHTML='<div class="sheetHead"><h2 id="editTitle">'+title+'</h2><button data-close aria-label="Đóng">×</button></div>'+body;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
function clearFilters(){for(const id of ['campaign','channel','shop'])$(id).value=''}
function form(id){
 const local=M.read(),old=local.links.find(l=>l.id===id);
 const c=old||{campaign:$('campaign').value,source:$('channel').value||'facebook',branch:$('shop').value||branches[0].id,content:'',budget:0,spend:0,enabled:true};
 const slug=(k,title,hint)=>'<label class="block">'+title+'<input id="'+k+'" required maxlength="40" pattern="[a-z0-9][a-z0-9_\\-]{0,39}" placeholder="'+hint+'" value="'+esc(k==='tag'?c.campaign:c[k])+'"></label>';
 const cost=(k,title)=>'<label class="block">'+title+'<input id="'+k+'" type="number" inputmode="numeric" min="0" step="1" max="1000000000000" required value="'+c[k]+'"></label>';
 modal(old?'Cập nhật liên kết':'Tạo liên kết chiến dịch',
  '<form id="linkForm"><p class="explain">'+(old?'Nguồn và mã được giữ cố định để bảo toàn lịch sử. Tạo liên kết mới nếu cần đổi.':'Dùng mã mẫu không dấu, không nhập tên hoặc liên hệ thật. Dùng lại mã chiến dịch để gộp nhiều liên kết.')+'</p>'+
  '<fieldset '+(old?'disabled':'')+'>'+slug('tag','Mã chiến dịch · utm_campaign','tet-2027')+
  '<label class="block">Nguồn · utm_source<select id="source">'+options(M.channels,c.source)+'</select></label><small id="medium"></small>'+
  slug('content','Mã nội dung / KOC / AFF / POSM','standee-01')+
  '<label class="block">Chi nhánh đích<select id="destination">'+options(Object.fromEntries(branches.map(b=>[b.id,b.name+(b.locked?' · Đã khóa':'')])),c.branch)+'</select></label></fieldset>'+
  '<div class="twoFields">'+cost('budget','Ngân sách (₫)')+cost('spend','Thực chi lũy kế (₫)')+'</div><label class="check"><input type="checkbox" id="enabled" '+(c.enabled?'checked':'')+'> Cho phép ghi nhận phiên mẫu</label><div class="error" role="alert" id="error"></div><div class="editActions"><button type="button" data-close>Hủy</button><button class="primary">'+(old?'Lưu thay đổi':'Tạo liên kết')+'</button></div></form>');
 $('tag').value=c.campaign;
 const medium=()=>{$('medium').textContent='utm_medium = '+M.media[$('source').value]};
 $('source').onchange=medium;medium();
 $('linkForm').onsubmit=e=>{
  e.preventDefault();
  try{
   const link=M.edit({id:old?.id,campaign:$('tag').value.trim(),content:$('content').value.trim(),source:$('source').value,branch:$('destination').value,budget:$('budget').valueAsNumber,spend:$('spend').valueAsNumber,enabled:$('enabled').checked},local.rev);
   $('dataset').value='local';clearFilters();location.hash='links';draw();
   if(link.enabled)qr(link.id);else{dialog.close();tell('Đã lưu liên kết tạm dừng')}
  }catch(err){$('error').textContent=err.message}
 }
}
function makeQR(url){
 const qr=new QRLocal(0,0);qr.addData(url);qr.make();
 const n=qr.getModuleCount(),side=n+8;
 let path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+side*12+'" height="'+side*12+'" viewBox="0 0 '+side+' '+side+'" shape-rendering="crispEdges" role="img" aria-label="QR chiến dịch"><rect width="100%" height="100%" fill="white"/><path d="'+path+'" fill="#073f30"/></svg>'
}
function file(name,type,data){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function qr(id){
 M.allowed();const l=M.read().links.find(x=>x.id===id&&x.enabled);if(!l){draw();return}
 const url=M.url(l),svg=makeQR(url);
 modal('Liên kết và QR','<p class="explain"><strong>'+M.channels[l.source]+' · '+esc(l.content)+'</strong>'+esc(l.campaign)+' · '+esc(nameOf(l.branch))+'</p><div class="qr">'+svg+'</div><textarea aria-label="Liên kết UTM" id="url" rows="4" readonly>'+esc(url)+'</textarea><div class="actionsM"><button id="copy">Sao chép link</button><button id="svg">Tải QR · SVG</button></div><p class="statNote" id="copyResult" role="status"></p><a class="primary" href="'+esc(url)+'" target="_blank" rel="noopener">Mở thử hành trình ↗</a><p class="statNote">Website riêng tư. QR tùy chỉnh chỉ được nhận diện trên trình duyệt đã tạo. Dùng nút mở thử và đồng ý đo lường để kiểm tra. Không dùng để chạy quảng cáo thật.</p>');
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(url);$('copyResult').textContent='Đã sao chép liên kết.'}
  catch{$('url').select();$('copyResult').textContent='Đã chọn liên kết. Sử dụng chức năng sao chép trên thiết bị.'}
 };
 $('svg').onclick=()=>file('9Sach-'+l.campaign+'-'+l.content+'-'+l.id+'.svg','image/svg+xml;charset=utf-8',svg)
}
function csv(){if(typeof guard!=='undefined')guard.exportCheck('M08');
 const rows=[['9 Sạch M08 · DỮ LIỆU MẪU',illustrative?'Minh họa riêng':'Phiên trên trình duyệt'],['Chiến dịch',$('campaign').value||'Tất cả','Nguồn',$('channel').value||'Tất cả','Đích',$('shop').value||'Tất cả']];
 const metrics=['budget','spend','visits','cart','checkout','orders','done','conversion','revenue','cpa','roas','newBuyers','returning','known','cac','o2o','o2oValue','qrPickup','cancelled','rejected'];
 const heads=['Ngân sách','Thực chi','Phiên','Giỏ','Đặt bánh','Đã tạo','Hoàn tất','Chuyển đổi %','Tiền bánh','CPA','ROAS','Hồ sơ mới','Quay lại','Đơn cho phép đối chiếu','CAC ước tính','Online đến quầy','Doanh thu O2O','QR đến quầy','Khách hủy','Từ chối'];
 const values=s=>metrics.map(k=>s[k]==null||!s.known&&['newBuyers','returning'].includes(k)?'':Number(s[k].toFixed(2)));
 rows.push([],['Tổng quan',...heads],['Tất cả',...values(report.total)]);
 for(const [label,items,show] of [['Chiến dịch',report.campaigns,x=>x],['Kênh',report.channels,x=>M.channels[x]],['Điểm đích',report.branches,nameOf]]){
  rows.push([],[label,...heads],...items.map(r=>[show(r.name),...values(r)]))
 }
 rows.push([],['Chiến dịch','Nguồn','Phương tiện','Nội dung','Đích',...heads],...report.links.map(l=>[l.campaign,l.source,M.media[l.source],l.content,nameOf(l.branch),...values(l.stats)]),[],['Nơi xử lý','Hoàn tất','Doanh thu','O2O','QR tại quầy'],...report.total.shops.map(s=>[nameOf(s.id),s.done,s.revenue,s.o2o,s.qrPickup]));
 const cell=x=>'"'+(/^[\s]*[=+@-]/.test(String(x))?"'":'')+String(x).replaceAll('"','""')+'"';
 return '\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')
}
$('add').onclick=()=>form();
$('clear').onclick=()=>{clearFilters();draw()};
if(typeof guard!=='undefined')$('export').hidden=!guard.has('export');$('export').onclick=()=>{if(typeof guard!=='undefined'&&!guard.exportOK('M08'))return;draw();if($('app').hidden)return;file('9Sach-M08-'+$('dataset').value+'.csv','text/csv;charset=utf-8',csv());gov.log('Xuất CSV M08',illustrative?'Minh họa':'Phiên mẫu')};
for(const k of ['campaign','channel','shop','dataset'])$(k).onchange=()=>{if(k==='dataset')clearFilters();draw()};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if('close'in d)dialog.close();
 if(d.qr)qr(d.qr);
 if(d.edit)form(d.edit);
 if(b.id==='example'){$('dataset').value='example';clearFilters();draw()}
 if(d.filter){$('campaign').value=d.filter;location.hash='overview';draw()}
});
window.addEventListener('hashchange',draw);
window.addEventListener('pageshow',e=>{if(e.persisted)draw()});
window.addEventListener('storage',e=>{if([M.key,orderService.key].includes(e.key))draw()});
draw()
