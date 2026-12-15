const $=id=>document.getElementById(id),R=reports;
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=(n,d=0)=>n==null?'—':n.toLocaleString('vi-VN',{maximumFractionDigits:d});
const money=n=>n==null?'—':fmt(n)+' ₫',pct=n=>n==null?'—':fmt(n,1)+'%',min=n=>n==null?'—':fmt(n,1)+' phút';
const date=d=>d.split('-').reverse().join('/'),short=d=>date(d).slice(0,5),span=(a,b)=>a===b?date(a):date(a)+' – '+date(b);
const options=(set,value)=>Object.entries(set).map(([k,v])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(v)+'</option>').join('');
const select=(id,set,value,label)=>'<select id="'+id+'" aria-label="'+label+'">'+options(set,value)+'</select>';
let data,active='overview',unit='day',rankBy='revenue',skuBy='qty',chartBy='revenue',noticeTimer;
const tabs=['overview','stores','bakes','operations'];
const noRows=t=>'<div class="none">'+t+'</div>';
const go=(tab,label)=>'<button data-tab="'+tab+'">'+label+' →</button>';
function table(labels,rows,empty='Chưa có dữ liệu trong kỳ này.'){
 if(!rows.length)return noRows(empty);
 return '<table class="gridTable '+(labels.length>3?'wideTable':'')+'"><thead><tr>'+labels.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>'<td data-title="'+labels[i]+'">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function block(title,sub,body,action=''){
 return '<section class="panel section"><div class="headline"><div><h2>'+title+'</h2><small>'+sub+'</small></div>'+action+'</div>'+body+'</section>'
}
function cards(items){return '<section class="cards">'+items.map(([title,v,sub])=>'<div class="panel kpi"><span>'+title+'</span><b>'+v+'</b><small>'+sub+'</small></div>').join('')+'</section>'}
function diff(k){
 const now=data.summary[k],last=data.prev?.[k];
 if(now==null)return 'Chưa đủ dữ liệu kỳ này';
 if(last==null||now==null||!last&&k!=='completion')return 'Kỳ trước '+(last===0?'bằng 0':'chưa có dữ liệu');
 const change=k==='completion'?now-last:100*(now-last)/last;
 return '<em>'+(change>0?'+':'')+fmt(change,1)+(k==='completion'?' điểm %':'%')+'</em> so với kỳ trước'
}
function headline(){
 const s=data.summary;
 return cards([['Doanh thu bánh',money(s.revenue),diff('revenue')],['Tổng đơn',fmt(s.total),diff('total')],['Giá trị đơn TB',money(s.aov),diff('aov')],['Tỷ lệ hoàn tất',pct(s.completion),diff('completion')]])
}
const pointValue=n=>chartBy==='revenue'?money(n):fmt(n)+' đơn';
function graph(){
 const items=data.timeline,peak=Math.max(1,...items.map(o=>o[chartBy]));
 const magnitude=10**Math.floor(Math.log10(peak/4)),step=Math.max(1,Math.ceil(peak/4/magnitude)*magnitude),max=step*4;
 const compact=n=>n>=1e9?fmt(n/1e9,2)+' tỷ':n>=1e6?fmt(n/1e6,2)+' tr':n>=1e3?fmt(n/1e3,2)+' nghìn':fmt(n);
 const axis=[0,1,2,3,4].map(i=>'<span style="bottom:'+i*25+'%">'+compact(i*step)+'</span>').join('');
 const ticks=new Set(Array.from({length:Math.min(5,items.length)},(_,i)=>Math.round(i*(items.length-1)/Math.max(1,Math.min(5,items.length)-1))));
 const bars=items.map((o,i)=>{
  const label=span(o.from,o.to)+' · '+pointValue(o[chartBy]);
  return '<button data-point="'+i+'" aria-label="'+label+'" title="'+label+'"><i style="height:'+o[chartBy]*100/max+'%"></i>'+(ticks.has(i)?'<span>'+(unit==='month'?o.from.slice(5,7)+'/'+o.from.slice(2,4):short(o.from))+'</span>':'')+'</button>'
 }).join('');
 return '<section class="panel pad"><div class="headline"><div><h2>Xu hướng kinh doanh</h2><small>'+(chartBy==='revenue'?'Tiền bánh đã bán (₫)':'Số đơn đã tạo')+'</small></div>'+select('chartBy',{revenue:'Doanh thu',total:'Số đơn'},chartBy,'Chỉ số biểu đồ')+select('unit',R.units,unit,'Nhóm thời gian')+'</div><div class="chartScroll"><div id="chart" style="min-width:'+Math.min(2450,items.length*7+65)+'px"><div class="axis">'+axis+'</div><div class="plot">'+bars+'</div></div></div><div class="split" id="point" aria-live="polite"></div><div class="chartFoot"><span>Kỳ trước · '+span(data.prevFrom,data.prevTo)+'</span><button data-series>Xem bảng số liệu</button></div></section>'
}
function point(i){
 const p=data.timeline[i];if(!p)return;
 document.querySelectorAll('[data-point]').forEach(b=>b.classList.toggle('chosen',Number(b.dataset.point)===i));
 $('point').innerHTML='<strong>'+span(p.from,p.to)+'</strong><span>'+fmt(p.total)+' đơn · <b>'+money(p.revenue)+'</b></span>'
}
function mix(){
 const s=data.summary,share=s.total?100*s.delivery/s.total:0;
 const desc=(n,label,cls)=>'<div class="legendRow"><span class="key"><i class="dot '+cls+'"></i>'+label+'</span><b>'+fmt(n)+' · '+pct(s.total?100*n/s.total:null)+'</b></div>';
 return '<section class="panel pad"><div class="headline"><div><h2>Cách nhận bánh</h2><small>Tất cả đơn trong bộ lọc</small></div></div><div class="ringBox"><div class="ring" style="background:'+(s.total?'conic-gradient(#147453 '+share+'%,#f3bd4d 0)':'#e5ebe4')+'"><div><b>'+fmt(s.total)+'</b><small>đơn</small></div></div></div><div class="legend">'+desc(s.delivery,'Giao tận nơi','')+desc(s.pickup,'Nhận tại quầy','gold')+'</div></section>'
}
const bar=(v,max)=>'<div class="meter"><i style="width:'+(max?v*100/max:0)+'%"></i></div>';
const nameCell=(title,i,sub='')=>'<div class="pName"><span class="rank">'+(i+1)+'</span><span>'+esc(title)+(sub?'<small>'+esc(sub)+'</small>':'')+'</span></div>';
const cake=p=>'<div class="pName"><img src="assets/'+p.id+'.webp" alt=""><span>'+esc(p.name)+'</span></div>';
function overview(){
 const rank=data.rank.filter(b=>b.completed).slice(0,5),best=data.sku.filter(p=>p.qty).slice(0,5);
 return headline()+'<div class="two">'+graph()+mix()+'</div><section id="series" hidden>'+block('Số liệu theo kỳ','Theo ngày tạo đơn',table(['Kỳ','Tổng đơn','Hoàn tất','Doanh thu','AOV'],data.timeline.map(t=>[span(t.from,t.to),fmt(t.total),fmt(t.completed),money(t.revenue),money(t.aov)])))+'</section>'+
 block('Công ty và nhượng quyền','So sánh trên cùng kỳ và bộ lọc',table(['Loại hình','Chi nhánh','Tổng đơn','Hoàn tất','Doanh thu','TB / chi nhánh','AOV'],data.types.map(t=>['<b>'+t.name+'</b>',t.count,fmt(t.total),fmt(t.completed),money(t.revenue),money(t.revenue/t.count),money(t.aov)])),go('stores','Xem chi nhánh'))+
 '<div class="two">'+block('Chi nhánh dẫn đầu','Tối đa 5 điểm bán có đơn hoàn tất',table(['Chi nhánh','Hoàn tất','Doanh thu'],rank.map((b,i)=>[nameCell(b.name,i),fmt(b.completed),money(b.revenue)+bar(b.revenue,rank[0].revenue)])))+
 block('Bánh bán chạy','Theo số lượng đã bán',table(['Sản phẩm','Số lượng'],best.map(p=>[cake(p),fmt(p.qty)])),go('bakes','Tất cả'))+'</div>'+
 block('Theo dõi vận hành','Đơn theo kỳ đã chọn · Tồn kho hiện tại',table(['Đơn quá hạn','Khách hủy','Cửa hàng từ chối','Cảnh báo kho'],[[data.late.length,data.summary.cancelled,data.summary.rejected,data.stock.length]]),go('operations','Chi tiết'))
}
function stores(){
 const sorted=[...data.rank].sort((a,b)=>(b[rankBy]??-1)-(a[rankBy]??-1));
 return block('Xếp hạng chi nhánh',sorted.length+' điểm bán trong phạm vi đã chọn',table(['Chi nhánh','Tổng đơn','Hoàn tất','Doanh thu','AOV','Tỷ lệ hoàn tất','Quá hạn','Xem'],sorted.map((b,i)=>[nameCell(b.name,i,R.types[b.type]),fmt(b.total),fmt(b.completed),money(b.revenue),money(b.aov),pct(b.completion),fmt(b.late),'<button class="linkBtn" data-branch="'+esc(b.id)+'">Lọc riêng</button>'])),
 select('rankBy',{revenue:'Doanh thu cao nhất',total:'Nhiều đơn nhất',completion:'Tỷ lệ hoàn tất cao nhất',late:'Nhiều đơn quá hạn nhất'},rankBy,'Xếp hạng theo'))
}
function bakes(){
 const sorted=[...data.sku].sort((a,b)=>skuBy==='slow'?a.qty-b.qty:b[skuBy]-a[skuBy]),all=data.summary.revenue;
 return block('Hiệu quả sản phẩm','Tính theo dòng bánh của đơn hoàn tất. Số lượng bằng 0 cũng có thể do bánh ngưng bán hoặc hết tồn.',table(['Sản phẩm','Số lượng','Đơn có bánh','Doanh thu','Tỷ trọng'],sorted.map(p=>[cake(p),fmt(p.qty),fmt(p.orders),money(p.revenue),pct(all?100*p.revenue/all:null)+bar(p.revenue,all)])),select('skuBy',{qty:'Bán nhiều nhất',slow:'Bán ít nhất',revenue:'Doanh thu cao nhất'},skuBy,'Sắp xếp bánh'))
}
function operations(){
 const s=data.summary;
 const link=(b,stock)=>data.f.source==='demo'&&!stock?'Minh họa':gov.can(stock?'inventory':'orders',b)?'<a class="jump" href="'+(stock?'inventory':'store')+'.html?branch='+encodeURIComponent(b)+'">'+(stock?'Xem kho':'Xem đơn')+' ↗</a>':'—';
 return cards([['Đang xử lý',fmt(s.active),s.late+' đơn quá hạn'],['Khách hủy',pct(s.cancel),s.cancelled+' đơn'],['Cửa hàng từ chối',pct(s.reject),s.rejected+' đơn'],['Xử lý trung bình',min(s.minutes),'Xác nhận TB · '+min(s.confirm)]])+
 block('Đơn quá hạn','Tính từ hạn xử lý hiện tại đến thời điểm cập nhật',table(['Mã đơn','Chi nhánh','Trạng thái','Quá hạn','Thao tác'],data.late.map(t=>[esc(t.code),esc(t.name),esc(t.status),min(t.minutes),link(t.branch,false)]),'Không có đơn trễ hạn trong bộ lọc.'))+
 block('Cảnh báo tồn kho M05','Dữ liệu hiện tại theo chi nhánh · Bánh đang bật bán còn tối đa 3 đơn vị. Không phụ thuộc nguồn đơn, ngày hoặc cách nhận.',
 (data.issues.length?'<p class="warnBox">Không đọc được tồn tại '+esc(data.issues.join(', '))+'</p>':'')+
 table(['Chi nhánh','Sản phẩm','Tồn khả dụng','Trạng thái','Thao tác'],data.stock.map(t=>[esc(t.name),esc(t.product),t.qty,t.qty?'<span class="pill pending">Sắp hết</span>':'<span class="pill rejected">Hết bánh</span>',link(t.branch,true)]),'Không có cảnh báo tồn kho.'))+
 block('Thời gian theo chi nhánh','Tính bằng phút từ khi tạo đơn. Đơn đặt trước bao gồm thời gian chờ.',table(['Chi nhánh','Xác nhận TB','Hoàn tất TB','Khách hủy','Từ chối','Quá hạn'],data.rank.filter(b=>b.total).map(b=>[esc(b.name),min(b.confirm),min(b.minutes),pct(b.cancel),pct(b.reject),b.late])))
}
function view(){
 if(!data)return;
 document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===active)));
 $('view').innerHTML=({overview,stores,bakes,operations})[active]();
 if(active==='overview')point(data.timeline.length-1)
}
function branchesFor(id){
 const shops=R.scope().filter(b=>!$('type').value||$('type').value===b.type);
 $('branch').innerHTML=options({'':'Tất cả chi nhánh',...Object.fromEntries(shops.map(b=>[b.id,b.name]))},id)
}
function period(){
 const count=$('period').value,today=R.date(Date.now());
 $('dates').hidden=count!=='custom';
 $('from').max=$('to').max=today;
 if(count!=='custom'){
  $('to').value=today;$('from').value=R.shift(today,1-Number(count));unit=+count>30?'week':'day'
 }
}
function draw(){
 try{
  const f=Object.fromEntries(['source','type','branch','mode','from','to'].map(id=>[id,$(id).value]));
  
  data=R.run({...f,unit});
  $('bodyReports').hidden=true;$('error').hidden=true;
  const sample=f.source==='demo';
  $('origin').className=sample?'demoData':'';
  $('origin').textContent=(sample?'Minh họa M07 riêng · Không ghi vào đơn hoặc tồn kho':'Dữ liệu mẫu trên trình duyệt này')+' · '+span(f.from,f.to)+' · '+data.shops.length+' chi nhánh · '+new Date(data.now).toLocaleTimeString('vi-VN',{timeZone:config.timeZone});
  $('alerts').textContent=data.late.length+data.stock.length||'';
  $('empty').hidden=!!data.summary.total;
  $('empty').innerHTML='Không có đơn trong bộ lọc này.'+(!sample?'<button data-illustrate>Xem dữ liệu minh họa</button>':'');
  view();$('bodyReports').hidden=false;$('download').disabled=typeof guard!=='undefined'&&!guard.has('export')
 }catch(e){
  data=null;$('origin').textContent='';$('bodyReports').hidden=true;$('download').disabled=true;$('error').hidden=false;
  $('error').textContent=e.message==='storage'?'Không đọc được đơn mẫu. Hãy kiểm tra dữ liệu trình duyệt.':e.message
 }
}
function reset(initial=false){
 $('type').innerHTML=options({'':'Mọi loại hình',...R.types},'');
 $('mode').innerHTML=options({'':'Mọi cách nhận',...R.modes},'');
 const id=initial?new URLSearchParams(location.search).get('branch'):'';
 branchesFor(id);
 $('source').innerHTML=options(R.sources,initial&&!R.local().length?'demo':'local');
 $('period').value='30';active='overview';rankBy='revenue';skuBy='qty';chartBy='revenue';period();draw()
}
function saveCSV(){
 if(!data)return;
 try{
  if(typeof guard!=='undefined'&&!guard.exportOK('M07'))return;const csv=R.csv(data),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='9Sach-M07-'+data.f.source+'-'+data.f.from+'-'+data.f.to+'.csv';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  gov.log('Xuất CSV M07',R.sources[data.f.source]+' · '+span(data.f.from,data.f.to),data.f.branch)
 }catch(e){$('toast').textContent=e.message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').textContent='',3500)}
}
function initReports(){
 R.allowed();const u=gov.user();$('role').textContent=gov.roles[u.role]+' · '+u.name;
 $('refresh').onclick=()=>{period();draw()};$('clear').onclick=()=>reset();$('download').onclick=saveCSV;
 document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='type')branchesFor('');
  if(id==='period')period();
  if(id==='from'||id==='to'){const d=(R.start($('to').value)-R.start($('from').value))/R.day;unit=d>120?'month':d>=30?'week':'day'}
  if(id==='unit')unit=value;
  if(id==='rankBy'){rankBy=value;view();return}
  if(id==='skuBy'){skuBy=value;view();return}
  if(id==='chartBy'){chartBy=value;view();return}
  draw()
 });
 const follow=e=>{const b=e.target.closest('[data-point]');if(b)point(+b.dataset.point)};
 document.addEventListener('pointerover',follow);document.addEventListener('focusin',follow);
 document.addEventListener('click',e=>{
  const btn=e.target.closest('button');if(!btn)return;
  const d=btn.dataset;
  if(tabs.includes(d.tab)){active=d.tab;view();$('views').scrollIntoView({block:'nearest'})}
  if('branch'in d){$('branch').value=d.branch;active='overview';draw();window.scrollTo(0,0)}
  if('point'in d)point(+d.point);
  if('series'in d){$('series').hidden=!$('series').hidden;btn.textContent=$('series').hidden?'Xem bảng số liệu':'Ẩn bảng số liệu';if(!$('series').hidden)$('series').scrollIntoView({block:'start'})}
  if('illustrate'in d){$('source').value='demo';$('period').value='30';period();draw()}
 });
 window.addEventListener('storage',e=>{if([orderService.key,inventory.key].includes(e.key))draw()});
 window.addEventListener('pageshow',e=>{if(e.persisted)draw()});
 reset(true);$('screen').hidden=false
}
try{initReports()}catch(e){$('screen').hidden=true;$('fail').hidden=false;$('fail').textContent=e.message==='storage'?'Không đọc được đơn mẫu trên trình duyệt này.':e.message}
