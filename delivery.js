(()=>{
 const D=deliveryService,S=storeService,$=id=>document.getElementById(id),out=$('result'),shops=gov.scope('orders')
 const cash=n=>n.toLocaleString('vi-VN')+' ₫',esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const opt=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>',row=(a,b)=>'<div class="item"><b>'+a+'</b><span>'+b+'</span></div>'
 const box=(a,b)=>'<section class="box"><h2>'+a+'</h2>'+b+'</section>'
 const metrics=arr=>'<div id="metrics">'+arr.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
 const time=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone})
 $('branch').innerHTML=shops.map(s=>opt(s.id,s.name)).join('')
 $('branch').value=shops.find(x=>x.id===new URLSearchParams(location.search).get('branch'))?.id||shops[0]?.id
 let timer
 function say(s){$('note').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',5000)}
 function draw(){
  try{
   const b=$('branch').value,sample=$('source').value==='sample',view=location.hash||'#list',rows=D.rows(b).filter(o=>!!o.fixture===sample)
   const configLink=gov.can('inventory',b)?'<a href="inventory.html?branch='+encodeURIComponent(b)+'">Sửa vùng và phí →</a>':''
   const tip='<p class="tip">M16 · Mô phỏng trên trình duyệt. Không gọi tài xế thật. '+configLink+'</p>'
   document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash===view?'page':'false'))
   const busy=i=>!D.available(b,i,sample)
   if(view==='#care'){
    const r=inventory.rules(b)
    out.innerHTML=tip+box('Vùng giao',r?.zones.map(z=>row(z.name,cash(z.fee))).join('')||'Tạm dừng giao hàng')+box('Người giao và đối tác',D.names.map((n,i)=>row(n+'<small>'+cash(D.cost({rider:i}))+' / lượt · '+(D.paused(b,i)?'Tạm dừng':busy(i)?'Đang giao':'Sẵn sàng')+'</small>',gov.can('inventory',b)?'<button data-toggle="'+i+'">'+(D.paused(b,i)?'Bật lại':'Tạm dừng')+'</button>':'')).join(''));return
   }
   if(view==='#report'){
    const r=D.report(rows)
    out.innerHTML=tip+metrics([['Giao thành công',r.done],['Giao trễ',r.late],['Đã hoàn hàng',r.returned],['Chi phí mẫu',cash(r.cost)]])+box('Đối chiếu chi nhánh','<p>Phí thu chỉ tính đơn giao thành công. Chi phí mẫu tính từng lượt bàn giao và giao lại, kể cả lượt thất bại.</p>'+shops.map(s=>{const a=D.report(D.rows(s.id).filter(o=>!!o.fixture===sample));return row(esc(s.name)+'<small>'+a.done+' đã giao · '+a.late+' trễ · '+a.returned+' hoàn</small>','Thu '+cash(a.fee)+' · Chi '+cash(a.cost))}).join(''));return
   }
   const late=o=>S.due(o)!=null&&Date.now()>S.due(o)
   const cards=rows.map(o=>{
    const n=o.events.length,btn=(a,t)=>'<button data-action="'+a+'">'+t+'</button>'
    const riders=D.names.map((name,i)=>busy(i)?'':opt(i,name+' · '+cash(D.cost({rider:i})))).join('')
    const assign='<select aria-label="Người giao"><option value="">Chọn người giao</option>'+riders+'</select>'
    const controls=o.cancelled||n===5?'':n<=2?'<select aria-label="Phút chuẩn bị">'+storeRules.prep.map(v=>opt(v,v+' phút')).join('')+'</select>'+btn(n===1?'accept':'prepare',n===1?'Xác nhận đơn':'Chuẩn bị bánh'):n===3?assign+btn('dispatch','Bàn giao'):o.failed?'<p>'+esc(o.failed)+'</p>'+(o.failed===D.reasons[3]?'':assign+btn('retry','Giao lại'))+btn('return','Nhận hàng hoàn'):btn('delivered','Xác nhận đã giao')+'<select aria-label="Lý do thất bại"><option value="">Chọn lý do</option>'+D.reasons.map((s,i)=>opt(i,s)).join('')+'</select>'+btn('fail','Báo giao thất bại')
    return '<article class="ticket" data-code="'+o.code+'" data-token="'+D.token(o)+'"><small>'+o.code+'</small><h2>'+orderService.status(o)+'</h2><b>'+(late(o)?'⚠ Quá hạn · ':'')+'Hẹn '+o.time+' · '+o.date.split('-').reverse().join('/')+'</b><p>'+esc(o.region)+' · '+cash(o.fee)+'</p><small>'+o.lines.map(l=>esc(l.name)+' × '+l.qty).join(', ')+'</small>'+(o.trip||[]).map(t=>'<small>'+time(t.at)+' · '+esc(t.label)+'</small>').join('')+controls+'</article>'
   }).join('')
   out.innerHTML=tip+metrics([['Đơn giao',rows.length],['Đang giao',rows.filter(o=>S.stage(o)==='handoff'&&!o.failed).length],['Quá hạn',rows.filter(late).length],['Chờ xử lý',rows.filter(o=>o.failed&&!o.cancelled).length]])+'<div class="deck">'+cards+'</div>'+(cards?'':box('Chưa có đơn giao','Chọn Tạo đơn thử để dùng bộ 6 đơn M04, gồm 3 đơn giao và 3 đơn nhận tại quầy.'))
  }catch(e){out.textContent=e.message}
 }
 $('seed').onclick=()=>{try{const b=$('branch').value;D.need(b);guard.check();say(S.seed(b)?'Đã tạo bộ đơn thử M04.':'Đã có đơn thử tại cửa hàng.');$('source').value='sample';draw()}catch(e){say(e.message)}}
 out.onclick=e=>{
  const {toggle,action}=e.target.dataset,b=$('branch').value
  try{
   if(toggle!=null)D.toggle(b,+toggle)
   else if(action){
    const card=e.target.closest('article'),v=card.querySelector('select')?.value
    if(!['delivered','return'].includes(action)&&!v)throw Error('Vui lòng chọn thông tin trước khi tiếp tục.')
    if(action==='return'&&!confirm('Xác nhận đã nhận bánh hoàn? Đơn sẽ đóng, không cộng tồn bán và không hoàn tiền tự động.'))return
    D.act(b,card.dataset.code,card.dataset.token,action,Number(v))
   }else return
   draw();say('Đã cập nhật dữ liệu mẫu.')
  }catch(e){say(e.message);draw()}
 }
 $('branch').onchange=$('source').onchange=$('refresh').onclick=draw
 window.addEventListener('hashchange',draw);window.addEventListener('storage',e=>{if([orderService.key,D.key,inventory.key].includes(e.key))draw()});draw()
})()
