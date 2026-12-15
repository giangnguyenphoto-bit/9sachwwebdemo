(()=>{
 const B=board,$=id=>document.getElementById(id),out=$('result'),keys=['source','unit','date','type','area','branch']
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),num=n=>n==null?'—':n.toLocaleString('vi-VN',{maximumFractionDigits:1}),cash=n=>n==null?'—':num(n)+' ₫',pct=n=>n==null?'—':(n>0?'+':'')+num(n)+'%',date=s=>s.split('-').reverse().join('/')
 const option=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>',box=(t,h)=>'<section class="block18"><h2>'+t+'</h2>'+h+'</section>'
 const pair=(title,value,desc='',extra='',img='')=>'<div class="pair18">'+img+'<span>'+esc(title)+'<small>'+esc(desc)+'</small></span><b>'+esc(value)+'</b>'+extra+'</div>'
 const cards=a=>'<div class="kpi">'+a.map(([t,v,s])=>'<div><small>'+t+'</small><b>'+v+'</b><small>'+s+'</small></div>').join('')+'</div>'
 const bars=rows=>rows.map(x=>pair(x.key,cash(x.net),x.n==null?'':x.n+' đơn')+'<div class="range18"><div style="width:'+100*x.net/Math.max(1,rows[0].net)+'%"></div></div>').join('')||'<p>Chưa có đơn hoàn tất.</p>'
 const split=(a,b)=>'<div class="split18">'+a+b+'</div>'
 const filter=()=>Object.fromEntries(keys.map(k=>[k,$(k).value]))
 function options(){
  const f=filter(),shops=B.scope().filter(s=>!f.type||s.type===f.type)
  const areas=[...new Set(shops.map(x=>x.area))]
  $('area').innerHTML=option('','Mọi khu vực')+areas.map(x=>option(x,x)).join('')
  if(areas.includes(f.area))$('area').value=f.area
  const available=shops.filter(x=>!$('area').value||x.area===$('area').value)
  $('branch').innerHTML=option('','Mọi cửa hàng')+available.map(x=>option(x.id,x.name)).join('')
  if(available.some(x=>x.id===f.branch))$('branch').value=f.branch
 }
 function draw(){
  try{
   options()
   const f=filter(),r=B.run(f),a=r.summary,p=r.p,view=location.hash||'#home'
   $('exports').hidden=!guard.has('export')
   $('period').textContent=date(r.partial||p.from)+' – '+date(p.to)+' · '+r.shops.length+' cửa hàng · '+(r.prior?'So với '+date(p.prev)+' – '+date(p.end):'Chưa đủ kỳ trước')+(r.partial?' · Chỉ có 180 ngày minh họa':'')
   document.querySelectorAll('nav a').forEach(n=>n.setAttribute('aria-current',n.hash===view?'page':'false'))
   const drill=x=>'<button data-drill="'+esc(x.id)+'">Xem</button>'
   const list=rows=>rows.map(x=>pair(x.key,cash(x.net),x.done+'/'+x.n+' hoàn tất · Hủy '+(x.rate==null?'—':num(x.rate)+'%')+' · So kỳ trước '+pct(x.change),drill(x))).join('')
   const warnings=r.stores.filter(s=>s.alert)
   const head=cards([['Doanh thu bánh',cash(a.net),pct(a.change)+' so kỳ trước'],['Đơn tạo',num(a.n),num(a.done)+' hoàn tất'],['Giá trị đơn TB',cash(a.aov),'Sau ưu đãi'],['Hủy và từ chối',a.n?num(a.rate)+'%':'—',a.cancel+' đơn · '+r.refunds+' hoàn tiền']])
   let h=head
   if(view==='#stores'){
    h+=split(box('Theo khu vực',bars(r.regions)),box('Theo loại hình',bars(r.types)))+box('Xếp hạng doanh thu',list(r.stores))
   }else if(view==='#sales'){
    const m=B.acquisition(r.demo)
    h+=split(box('Sản phẩm trong kỳ',r.sku.map(x=>pair(x.key,cash(x.net),x.qty+' sản phẩm','','<img src="assets/'+x.id+'.webp" alt="">')).join('')),box('Nguồn đơn trong kỳ',bars(r.channels)+(r.demo?'<p>M07 chỉ phân biệt cách nhận bánh.</p>':pair('O2O',cash(r.o2o),'Có nguồn online và nhận tại quầy, loại QR')+pair('Khách mua lại trong kỳ',r.crm?r.crm.repeat+' / '+r.crm.buyers:'—','Theo hồ sơ CRM có đơn hoàn tất')+pair('Sau nhắc mua M14',cash(r.retained),'Đơn tạo trong 7 ngày sau lần nhắc mẫu')+'<h2>Affiliate và KOC</h2>'+bars(r.partners)+'<p>Các khoản này đã nằm trong tổng doanh thu. Mốc 7 ngày chỉ dùng để ghi nhận, chưa đo được tác động của lời nhắc.</p>')))
    if(m)h+=box('Marketing M08 · Toàn hệ thống, toàn thời gian','<p>'+(r.demo?'Bộ minh họa M08 độc lập với M07. ':'Dữ liệu trên máy. ')+'Chi theo liên kết chưa có ngày chi. Khối này không áp dụng bộ lọc thời gian, nhóm hoặc chi nhánh. CAC dựa trên khách nhận diện được.</p>'+cards([['Chi Marketing',cash(m.spend),'Theo liên kết'],['ROAS',m.roas==null?'—':num(m.roas)+'×','Doanh thu kênh có chi / chi'],['CAC',cash(m.cac==null?null:Math.round(m.cac)),'Chi / khách mới'],['O2O',cash(m.o2o),'Online nhận tại quầy']])+bars(m.channels))
   }else if(view==='#cost'){
    const c=r.costs
    h+=c?box('Chi phí và đối soát theo đơn tạo trong kỳ',pair('Ưu đãi',cash(c.discount),'Đã trừ khỏi doanh thu')+pair('Hoa hồng Affiliate / KOC',cash(c.commission),'Chỉ tính khoản đã duyệt')+pair('Phí giao thu khách',cash(c.shipping),'Đơn hoàn tất')+pair('Chi giao hàng mẫu',cash(c.freight),'Gồm lượt giao thất bại và giao lại')+pair('Công nợ đối tác M17',cash(c.due),'Dương là cần thu, âm là cần bù. Gồm cả chờ duyệt.')+'<p>Không cộng công nợ vào chi phí. Chưa có giá vốn và chi phí vận hành để tính lợi nhuận.</p>'):box('Chi phí theo đơn','<p>Đơn minh họa M07 không chứa phí giao, voucher, hoa hồng hay điều khoản M17. Chọn đơn trên máy để xem các khoản đã ghi nhận.</p><button id="local">Xem đơn trên máy</button>')
   }else{
    const series=r.series.filter(([d])=>!r.partial||d>=r.partial.slice(0,d.length)),max=Math.max(1,...series.map(x=>x[1]))
    const chart='<p id="readout" aria-live="polite">Chọn cột để xem doanh thu · Cao nhất '+cash(Math.max(...series.map(x=>x[1])))+'</p><div class="chart18">'+series.map(([d,v])=>'<button data-value="'+date(d)+' · '+cash(v)+'" aria-label="'+date(d)+' · '+cash(v)+'" style="height:'+100*v/max+'%"></button>').join('')+'</div><div class="labels18"><span>'+date(series[0][0])+'</span><span>'+date(series.at(-1)[0])+'</span></div>'
    h+=split(box('Doanh thu theo '+(p.days>90?'tháng':'ngày'),chart),box('Công ty và nhượng quyền',bars(r.types)+pair('Kỳ trước',cash(r.prior?.net))))
    h+=split(box('Cửa hàng dẫn đầu',list(r.stores.slice(0,5))),box('Cảnh báo · '+warnings.length,'<p>Giảm từ 15% hoặc hủy từ 10% với ít nhất 5 đơn cho chỉ số hủy.</p>'+ (warnings.map(x=>pair(x.key,x.alert,'Doanh thu '+pct(x.change)+' · Hủy '+num(x.rate)+'%',drill(x))).join('')||'Chưa có cảnh báo.')))
   }
   out.innerHTML=h+'<p class="tip">Theo ngày tạo đơn, giờ Việt Nam. Doanh thu từ đơn hoàn tất sau giảm, không gồm phí giao và đơn đã hoàn tiền. So với số ngày liền trước bằng độ dài kỳ chọn. Dấu — biểu thị thiếu dữ liệu.</p>'
   out.querySelectorAll('[data-value]').forEach(b=>b.onfocus=b.onclick=b.onmouseenter=()=>{$('readout').textContent=b.dataset.value;out.querySelectorAll('.active').forEach(x=>x.classList.remove('active'));b.classList.add('active')})
   out.querySelectorAll('[data-drill]').forEach(b=>b.onclick=()=>{$('branch').value=b.dataset.drill;location.hash='home';draw();window.scrollTo(0,0)})
   if($('local'))$('local').onclick=()=>{$('source').value='local';draw()}
  }catch(e){out.textContent=e.message;$('period').textContent='';$('exports').hidden=true}
 }
 function download(format){
  try{
   const f=filter(),r=B.run(f),rows=boardFiles.rows(f,r)
   if(!confirm('Xuất '+format.toUpperCase()+' theo bộ lọc hiện tại để đối soát nội bộ? Thao tác được ghi nhật ký.'))return
   guard.exportCheck('M18')
   const file=format==='csv'?new Blob([boardFiles.csv(rows)],{type:'text/csv;charset=utf-8'}):boardFiles.xlsx(rows)
   const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='9Sach-BOD-'+f.source+'-'+f.date+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   guard.audit('M18 · Xuất '+format,f.source,'—',r.shops.length+' điểm','Đối soát nội bộ')
  }catch(e){$('note').textContent=e.message;setTimeout(()=>$('note').textContent='',4500)}
 }
 $('excel').onclick=()=>download('xlsx');$('csv').onclick=()=>download('csv')
 function reset(){for(const k of keys)if(k!=='date')$(k).selectedIndex=0;$('unit').value='month';$('date').max=$('date').value=reports.date(Date.now());draw()}
 for(const k of keys)$(k).onchange=draw
 $('clear').onclick=reset;window.addEventListener('hashchange',draw);window.addEventListener('storage',e=>{if(e.key&&!e.key.includes('events')&&!e.key.includes('devices'))draw()});reset()
})()
