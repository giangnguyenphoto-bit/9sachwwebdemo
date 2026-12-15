(()=>{
 const L=loyalty,$=id=>document.getElementById(id),money=n=>n.toLocaleString('vi-VN')+' ₫',date=t=>new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone});
 const row=(title,desc,right)=>'<div class="item"><div><b>'+title+'</b><small>'+desc+'</small></div><b>'+right+'</b></div>';
 let timer;
 function say(t){$('note').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4500)}
 function draw(){
  const sample=$('mode').value==='sample',result=$('result'),view=['care','rules'].includes(location.hash.slice(1))?location.hash.slice(1):'list';
  try{
   L.need();guard.need('marketing');
   document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+view?'page':'false'));
   if(view==='rules'){
    result.innerHTML='<section class="box"><h2>Quy tắc mẫu</h2><p>Mỗi 10.000 ₫ tiền bánh sau giảm tương ứng 1 điểm, làm tròn xuống trên từng đơn hoàn tất. Không tính phí giao hoặc đơn đã hoàn tiền. Điểm đổi được giữ từ lúc đặt và trả lại nếu đơn hủy hoặc hoàn.</p>'+L.levels.map(([n,v])=>row(n,'Tổng tiền bánh từ khi đăng ký',money(v))).join('')+L.gifts.map(x=>row(x.title,'Đơn từ '+money(x.min),x.cost?x.cost+' điểm':'Một lần mỗi năm')).join('')+'</section>';return
   }
   const people=L.audience(sample),group=$('group').value;
   $('group').innerHTML='<option value="">Mọi nhóm</option>'+[...new Set(people.map(p=>p.group))].map(x=>'<option '+(x===group?'selected':'')+'>'+x+'</option>').join('');
   const list=people.filter(x=>(!$('level').value||x.level===$('level').value)&&(!$('group').value||x.group===$('group').value)),risk=list.filter(x=>x.days>60),target=risk.filter(x=>x.yes);
   const cards=[['Hồ sơ',list.length],['Đã mua',list.filter(x=>x.n).length],['Quá 60 ngày',risk.length],['Có thể mời lại',target.length]];
   const hint=sample?'Dữ liệu giả lập M09 để thử phân nhóm và mời lại. Không tạo ví, không cộng điểm vào đơn web.':'Ví đăng ký trong trình duyệt này. Tích từ đơn hoàn tất kể từ ngày tham gia. Không gửi tin thật.';
   const profile=x=>row(x.id+' · '+x.level+' · '+x.group,x.n+' đơn · '+money(x.money)+' · '+(x.days==null?'Chưa mua':x.days+' ngày từ lần mua cuối')+' · '+(x.yes?'Đồng ý nhận tin':'Không nhận tin'),sample?'Minh họa':x.balance+' điểm');
   let html='<div class="tip">'+hint+'</div><div id="metrics">'+cards.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>';
   if(view==='list')html+='<section class="box"><h2>Danh sách theo bộ lọc</h2>'+(list.map(profile).join('')||'<p>Chưa có hồ sơ phù hợp. <a href="wallet.html">Đăng ký ví mẫu</a> hoặc chọn Minh họa CRM M09.</p>')+'</section>';
   else html+='<section class="box"><h2>Mời khách quay lại</h2><p>Chỉ chọn hồ sơ quá 60 ngày chưa mua và còn đồng ý nhận ưu đãi. Loại '+(risk.length-target.length)+' hồ sơ không đồng ý.</p><p class="tip">'+crm.templates.return+'</p>'+target.map(profile).join('')+'<button class="primary" id="run" '+(!target.length?'disabled':'')+'>Mô phỏng mời '+target.length+' khách</button></section><section class="box"><h2>Lịch sử theo nguồn</h2>'+(L.read().runs.filter(x=>x.sample===sample).map(x=>row(date(x.at),'Không gửi thông báo thật',x.ids.length+' hồ sơ')).join('')||'Chưa chạy mô phỏng.')+'</section>';
   result.innerHTML=html;
   if($('run'))$('run').onclick=()=>{try{say('Đã mô phỏng cho '+L.run(sample,target.map(x=>x.id))+' khách. Không gửi tin thật.')}catch(e){say(e.message)}draw()}
  }catch(e){result.textContent=e.message}
 }
 for(const id of ['group','level','mode'])$(id).onchange=draw;
 $('clear').onclick=()=>{$('group').value=$('level').value='';draw()};
 window.addEventListener('hashchange',draw);window.addEventListener('storage',e=>{if([L.key,orderService.key,crm.key,'9s.security.ops'].includes(e.key))draw()});draw()
})();
