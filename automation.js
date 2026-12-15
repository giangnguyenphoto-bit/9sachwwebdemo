(()=>{
 const F=flows,$=id=>document.getElementById(id),out=$('result'),keys=Object.keys(F.rules),name=k=>F.rules[k][0],cash=n=>n.toLocaleString('vi-VN')+' ₫'
 const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const item=(a,b,c)=>'<div class="item"><div><b>'+esc(a)+'</b><small>'+esc(b)+'</small></div><b>'+esc(c)+'</b></div>'
 const box=(t,h)=>'<section class="box"><h2>'+t+'</h2>'+(h||'<p>Chưa có dữ liệu phù hợp.</p>')+'</section>'
 const metrics=arr=>'<div id="metrics">'+arr.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
 let timer
 function say(s){$('note').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4500)}
 $('rule').innerHTML+=keys.map(k=>'<option value="'+k+'">'+name(k)+'</option>').join('')
 function draw(){
  const sample=$('mode').value==='sample',view=location.hash||'#list',filter=k=>!$('rule').value||$('rule').value===k,shown=keys.filter(filter)
  $('run').hidden=view!=='#list';$('run').disabled=true;$('mode').hidden=view==='#care'
  document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash===view?'page':'false'))
  try{
   const d=F.read()
   if(view==='#care'){
    $('tip').textContent='Thiết lập chung cho hai nguồn mẫu. Chỉ dùng nội dung giả lập. Không nhập thông tin khách hàng thật.'
    out.innerHTML='<div class="deck">'+shown.map(k=>{
     const r=d.rules[k]
     return '<form class="ticket" data-k="'+k+'"><h2>'+name(k)+'</h2><small>'+F.rules[k][1]+'</small><label><input type="checkbox" name="active" '+(r.enabled?'checked':'')+'> Bật kịch bản</label><label>Kênh mô phỏng<select name="channel">'+F.channels.map(c=>'<option '+(r.channel===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label><label>Nội dung<textarea rows="4" required maxlength="240" name="message">'+esc(r.text)+'</textarea></label><button class="primary">Lưu kịch bản</button></form>'
    }).join('')+'</div>';return
   }
   if(view==='#rules'){
    const {logs,result}=F.report(sample)
    $('tip').textContent=sample?'Lịch sử chạy minh họa. Chọn đơn trên trình duyệt để đo doanh thu phát sinh sau lần nhắc.':'Mỗi đơn hoàn tất tính cho lần nhắc gần nhất trước khi đặt trong 7 ngày. Loại phí giao, đơn hủy và hoàn. Đây là số liệu quy ước, chưa xác định tác động thực tế.'
    out.innerHTML=box('Hiệu quả theo kịch bản',shown.map(k=>item(name(k),result[k].n+' lượt mô phỏng · '+result[k].orders+' đơn',cash(result[k].total))).join(''))+box('Lịch sử mô phỏng',logs.filter(x=>filter(x.k)).map(x=>item(x.id+' · '+name(x.k),new Date(x.at).toLocaleString('vi-VN',{timeZone:config.timeZone}),x.channel)).join(''));return
   }
   const rows=F.queue(sample).filter(x=>filter(x.k)),eligible=rows.filter(x=>!x.reason),blocked=rows.filter(x=>x.reason)
   $('tip').textContent=(sample?'Hồ sơ M09 với giỏ và tháng sinh giả lập. ':'Giỏ cần chọn nhắc riêng và đã đồng ý nhận ưu đãi trong CRM. ')+ 'Chỉ chạy khi bấm nút. Không gửi thật. Tối đa 1 lượt mỗi 24 giờ và 3 lượt mỗi 7 ngày. Ưu tiên giỏ, sinh nhật rồi lịch mua.'
   $('run').textContent='Chạy thử '+eligible.length+' lượt';$('run').disabled=!eligible.length
   $('run').onclick=()=>{try{say('Đã mô phỏng '+F.run(sample,eligible)+' lượt. Không gửi tin thật.')}catch(e){say(e.message)}draw()}
   out.innerHTML=metrics([['Sẵn sàng',eligible.length],['Chưa đủ điều kiện',blocked.length],['Không nhận tin',blocked.filter(x=>x.reason==='Không nhận tin').length],['Đã chạy trước đó',blocked.filter(x=>x.reason==='Đã chạy').length]])+box('Chờ mô phỏng',eligible.map(x=>item(x.id+' · '+name(x.k),x.text,x.channel)).join(''))+box('Lý do loại hoặc hoãn',blocked.map(x=>item(x.id,name(x.k),x.reason)).join(''))
  }catch(e){out.textContent=e.message}
 }
 out.onsubmit=e=>{e.preventDefault();const f=e.target,a=f.elements;try{F.configure(f.dataset.k,a.active.checked,a.channel.value,a.message.value);say('Đã lưu '+name(f.dataset.k))}catch(err){say(err.message)}}
 $('mode').onchange=$('rule').onchange=$('refresh').onclick=draw
 window.addEventListener('hashchange',draw);draw()
})()
