(()=>{
 const N=network17,$=id=>document.getElementById(id),out=$('result'),cash=v=>v.toLocaleString('vi-VN')+' ₫'
 const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const row=(a,b)=>'<div class="item"><span>'+a+'</span><span>'+b+'</span></div>',box=(a,b)=>'<section class="box"><h2>'+a+'</h2>'+b+'</section>'
 const opt=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>',kind=s=>s.type==='partner'?'Nhượng quyền':'Công ty'
 const pct=(n,total)=>total?(100*n/total).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'—'
 const metrics=a=>'<div id="metrics">'+a.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
 let timer
 function say(s){$('note').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',5000)}
 function draw(){
  try{
   const view=location.hash||'#list',profile=view==='#care',sample=$('source').value==='sample'
   $('source').hidden=profile
   const available=N.scope().filter(s=>!$('type').value||s.type===$('type').value),prior=$('branch').value
   $('branch').innerHTML=(profile?'':opt('','Mọi chi nhánh'))+available.map(s=>opt(s.id,s.name)).join('')
   if(available.some(s=>s.id===prior))$('branch').value=prior
   const id=$('branch').value,shops=available.filter(s=>!id||s.id===id)
   document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash===view?'page':'false'))
   if(!shops.length){out.textContent='Không có chi nhánh trong phạm vi đã chọn.';return}
   if(profile){
    const s=shops[0],p=N.terms(s.id),rev=gov.read().revision,owner=gov.owner()&&!s.locked
    const account=guard.users().find(u=>u.role==='partner'&&u.shops.includes(s.id))
    const toggle=(id,title,v,yes,no)=>'<label>'+title+'<select id="'+id+'">'+opt('1',yes)+opt('0',no)+'</select></label>'
    out.innerHTML='<p class="tip">Cấu hình cho đơn web mới, không thay đổi số minh họa. Mỗi điểm nhượng quyền là một hồ sơ mẫu. Giá tổng M06 luôn ưu tiên.</p>'+box(esc(s.name),row(kind(s)+' · '+esc(s.area),s.locked?'Đã khóa':'Hoạt động')+row('Mã chi nhánh',esc(s.id))+row('Tài khoản đối tác mẫu',s.type==='partner'?((account?account.id+(account.enabled?'':' · Đã khóa'):'Chưa gán')+(gov.owner()&&(!s.locked||account)?'<button id="access">'+(account?'Thu hồi quyền':'Cấp tài khoản mẫu')+'</button>':'')):'Nội bộ')+
    '<form id="contract"><fieldset style="border:0;padding:0;min-width:0" '+(!owner?'disabled':'')+'><div class="fields"><label>Phí dịch vụ (%)<input required type="number" id="fee" min="0" max="100" value="'+p.fee+'" '+(s.type==='company'?'disabled':'')+'></label><label>Công ty tài trợ (%)<input required type="number" id="share" min="0" max="100" value="'+p.share+'" '+(s.type==='company'?'disabled':'')+'></label>'+toggle('join','Khuyến mãi M11',p.join,'Tham gia','Không tham gia')+toggle('local','Quản lý sửa giá',s.priceLocal,'Cho phép','Khóa')+'</div><p>Quyền sửa giá áp dụng cho quản lý được phân quyền M05. Ưu đãi thành viên M12 vẫn theo chính sách riêng.</p><label>Phạm vi thay đổi quyền giá<select id="range">'+opt('one','Chỉ điểm này')+opt('group','Cả nhóm '+kind(s)+' chưa khóa')+'</select></label>'+(owner?'<button class="primary">Lưu chính sách</button>':'<p>Chỉ chủ hệ thống được sửa tại chi nhánh chưa khóa.</p>')+'</fieldset></form>')
    if($('access'))$('access').onclick=()=>{try{
     guard.check();if(account&&!confirm('Thu hồi quyền và đăng xuất tài khoản '+account.id+'?'))return
     gov.commit('partnerAccess',{id:s.id,allow:!account},rev);draw();say('Đã cập nhật quyền đối tác mẫu.')
    }catch(e){say(e.message)}}
    $('join').value=+p.join;$('local').value=+s.priceLocal
    $('contract').onsubmit=e=>{e.preventDefault();try{
     if($('range').value==='group'&&!confirm('Áp dụng quyền sửa giá cho toàn bộ nhóm '+kind(s)+' chưa khóa? Phí và ưu đãi chỉ đổi tại '+s.name+'.'))return
     N.configure({id:s.id,fee:+$('fee').value,share:+$('share').value,join:!!+$('join').value,local:!!+$('local').value,scope:$('range').value},rev);say('Đã lưu chính sách cho đơn mới.');draw()
    }catch(e){say(e.message)}}
    return
   }
   const rows=N.ledger(sample,id).filter(r=>shops.some(s=>s.id===r.branch)),a=N.summary(rows)
   const tip='<p class="tip">'+(sample?'Dữ liệu minh họa độc lập · Phí mẫu 5%, công ty tài trợ 50% ưu đãi cho điểm nhượng quyền.':'Đơn web trên trình duyệt · Không gồm mua tại quầy. Đơn cũ thiếu điều khoản chỉ tính doanh thu và KPI.')+' Không chuyển tiền thật.</p>'
   if(view==='#report'){
    const list=rows.map(r=>{
     const shop=shops.find(s=>s.id===r.branch),action=N.actions[r.stage],button=action&&guard.has(action[0])&&!shop.locked?'<button class="primary" data-code="'+r.code+'">'+({'Chờ đối soát':'Đối soát','Đã đối soát':'Phê duyệt','Đã duyệt':'Ghi nhận mẫu','Cần đảo khoản':'Xác nhận đảo'})[r.stage]+'</button>':''
     return row('<b>'+esc(shop.name)+' · '+r.code+'</b><small>'+r.stage+' · Bánh '+cash(r.net)+'</small><small>Phí '+cash(r.fee)+' · Công ty hỗ trợ '+cash(r.hq)+' · Điểm bán chịu '+cash(r.local)+'</small>','<b>'+cash(r.due)+'</b>'+button)
    }).join('')
    out.innerHTML=tip+metrics([['Phí dịch vụ',cash(a.fee)],['Công ty tài trợ',cash(a.hq)],['Điểm bán chịu',cash(a.local)],['Số dư đối soát',cash(a.due)]])+box('Chi tiết đối soát','<p>Đối tác thu tiền. Số dương là khoản đối tác cần nộp, số âm là khoản công ty cần bù. Số dư gồm cả khoản chờ duyệt, chưa gồm đơn chờ hoàn. Phí tính trên tiền bánh sau giảm, loại phí giao.</p>'+(list||'Chưa có đơn.'))
    out.querySelectorAll('[data-code]').forEach(btn=>{const r=rows.find(x=>x.code===btn.dataset.code);btn.onclick=()=>{try{N.change(sample,r.branch,r.code,r.stage);say('Đã cập nhật '+r.code)}catch(e){say(e.message)}draw()}})
    return
   }
   const cards=shops.map(s=>{const r=rows.filter(x=>x.branch===s.id);return {s,n:r.length,...N.summary(r)}}).sort((x,y)=>y.net-x.net)
   out.innerHTML=tip+metrics([['Điểm bán',shops.length],['Doanh thu bánh',cash(a.net)],['Hoàn tất',pct(a.done,rows.length)],['Đúng hẹn',pct(a.done-a.late,a.done)]])+box('Hiệu quả theo chi nhánh','<p>So sánh theo doanh thu sau giảm. Tỷ lệ đúng hẹn tính trên đơn hoàn tất. Loại doanh thu đơn hủy và hoàn tiền.</p>'+cards.map(x=>row('<b>'+esc(x.s.name)+'</b><small>'+kind(x.s)+' · '+x.done+'/'+x.n+' hoàn tất · '+x.cancel+' hủy · '+x.late+' trễ</small>','<b>'+cash(x.net)+'</b><small>Đúng hẹn '+pct(x.done-x.late,x.done)+'</small><button data-shop="'+esc(x.s.id)+'">Hồ sơ</button>')).join(''))
   out.querySelectorAll('[data-shop]').forEach(btn=>btn.onclick=()=>{$('branch').value=btn.dataset.shop;location.hash='care'})
  }catch(e){out.textContent=e.message}
 }
 $('type').onchange=()=>{$('branch').value='';draw()}
 $('source').onchange=$('branch').onchange=$('refresh').onclick=draw
 window.addEventListener('hashchange',draw);window.addEventListener('storage',e=>{if(location.hash!=='#care'&&[gov.key,N.key,orderService.key,'9s.security.ops'].includes(e.key))draw()});draw()
})()
