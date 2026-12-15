(()=>{
 const R=release,$=id=>document.getElementById(id),out=$('result'),esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const stamp=t=>t?new Date(t).toLocaleString('vi-VN',{timeZone:config.timeZone}):'Chưa thực hiện'
 const box=(title,body)=>'<section class="box"><h2>'+title+'</h2>'+body+'</section>'
 const line=(title,desc='',end='')=>'<div class="line20"><div><b>'+esc(title)+'</b><small>'+esc(desc)+'</small></div>'+end+'</div>'
 const tag=(t,k='')=>'<span class="tag20 '+k+'20">'+esc(t)+'</span>',link=(url,t)=>'<a href="'+url+'">'+t+'</a>',btn=(a,t,pri=false)=>'<button data-a="'+a+'" class="'+(pri?'primary':'')+'">'+t+'</button>'
 let timer,rev
 function say(t){$('note').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',5500)}
 function handle(fn){try{fn()}catch(e){say(e.name==='QuotaExceededError'?'Thiếu dung lượng trình duyệt. Không thể lưu.':e.message)}}
 function results(d){
  return d.run?'<p>'+stamp(d.run.at)+' · '+esc(d.run.user)+'</p>'+d.run.tests.map(x=>line(x.label,'',x.ok?tag('Đạt','ok'):tag('Lỗi','bad'))).join(''):'<p>Chưa chạy bộ thử trên trình duyệt này.</p>'
 }
 function draw(){
  try{
   const d=R.read(),s=gov.read(),items=R.items(),mods=items.slice(0,21),security=items.slice(21),view=location.hash||'#home'
   rev=s.revision
   const can=guard.has('infra'),owner=gov.owner(),enabled=k=>s.modules[k]!==false,passed=x=>d.checks[x.id]?.mark==='Đạt'&&d.checks[x.id].rev===rev
   const count=items.filter(passed).length,scan=(()=>{try{return R.scan()}catch{return {count:'—',errors:['Không đọc được dữ liệu nghiệp vụ. Kiểm tra bản sao và cấu hình.'],alerts:[]}}})(),issues=[...scan.errors,...scan.alerts]
   $('export20').hidden=!owner
   document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash===view?'page':'false'))
   const metrics=a=>'<div id="metrics">'+a.map(([t,v])=>'<div><small>'+t+'</small><b>'+v+'</b></div>').join('')+'</div>'
   const alerts=box('Cảnh báo và sai lệch',issues.map((x,i)=>line(x,'',i<scan.errors.length?tag('Sai lệch','bad'):tag('Kiểm tra','warn'))).join('')||'<p>Không phát hiện sai lệch trong phạm vi kiểm tra.</p>')
   const run='<p>Dùng dữ liệu mặc định và tài khoản giả lập trong bộ nhớ riêng. Không thay đổi đơn, kho hay phiên đang dùng.</p>'+(can?btn('run','Chạy thử luồng bán hàng',true):'')+results(d)
   const cases=list=>list.map(x=>{
    const v=d.checks[x.id],old=v&&v.rev!==rev,mark=old?'Cần thử lại':v?.mark||'Chưa thử'
    return '<div class="case20">'+line(x.id+' · '+x.title,x.desc,tag(mark,mark==='Đạt'?'ok':mark==='Lỗi'?'bad':'warn')+link(x.href,'Mở →'))+(v?'<small>'+esc(v.user)+' · '+stamp(v.at)+' · '+esc(v.note)+'</small>':'')+(can?'<form class="buttons20" data-case="'+x.id+'"><select aria-label="Kết quả '+x.id+'">'+['Chưa thử','Đạt','Lỗi'].map(t=>'<option '+(mark===t?'selected':'')+'>'+t+'</option>').join('')+'</select><input maxlength="160" aria-label="Ghi chú '+x.id+'" placeholder="Ghi chú mẫu, bắt buộc khi lỗi" value="'+esc(v?.note)+'"><button>Lưu</button></form>':'')+'</div>'
   }).join('')
   if(view==='#modules'){
    out.innerHTML=box('Cấu hình và phụ thuộc','<p>M00 là nền tảng dùng chung, M06 là quản trị lõi. Dùng M06 để bật lại M20. Các phụ thuộc bên dưới áp dụng cho luồng đầy đủ. Không tự tắt các phân hệ liên quan.</p>'+link('admin.html#system','Mở cấu hình M06 →')+mods.map(x=>{
     const missing=x.deps.filter(k=>!enabled(k))
     return line(x.id+' · '+x.title,(x.deps.length?'Cần '+x.deps.join(', '):'Nền tảng độc lập')+(missing.length?' · Thiếu '+missing.join(', '):''),tag(enabled(x.id)?missing.length?'Thiếu phụ thuộc':'Đang bật':'Đã tắt',enabled(x.id)?missing.length?'warn':'ok':'')+(owner&&gov.modules[x.id]&&x.id!=='M20'?btn('toggle:'+x.id,enabled(x.id)?'Tắt':'Bật'):'')+link(x.href,'Mở →'))
    }).join(''));return
   }
   if(view==='#uat'){out.innerHTML=box('Thử tự động · Dữ liệu độc lập',run)+box('Nghiệm thu thủ công M00–M20','<p>Kết quả được ghi theo tài khoản và phiên bản cấu hình M06. Đổi cấu hình sẽ yêu cầu thử lại.</p>'+cases(mods));return}
   if(view==='#security'){out.innerHTML=box('Rà soát S01–S12','<p>Thực hiện từng tình huống trong Trung tâm bảo mật rồi ghi kết quả mô phỏng. Một số chức năng cần tài khoản có quyền tương ứng.</p>'+cases(security));return}
   if(view==='#backup'){
    const snap=JSON.parse(localStorage.getItem(R.copy)||'null')
    out.innerHTML=box('Bản sao nghiệp vụ M20','<p>Một bản trên trình duyệt này gồm giỏ, đơn, tồn, Marketing, CRM, CMS, giao hàng và trạng thái nghiệp vụ mẫu. Không lưu tài khoản, phiên, nhật ký, cấu hình M06 hay biên bản UAT trong bản sao. Giữ lựa chọn nhận tin CRM và popup hiện tại. Mã dùng một lần tại quầy M12 phải tạo lại. Đổi cấu hình M06 cần tạo bản sao mới.</p>'+line('Lần sao lưu',stamp(snap?.at),tag(snap?snap.count+' đơn':'Chưa có'))+line('Thử đọc trong bộ nhớ',stamp(snap?.tested),tag(snap?.tested?'Đã thử':'Chưa thử',snap?.tested?'ok':'warn'))+(owner?'<div class="buttons20">'+btn('save','Sao lưu ngay',true)+(snap?btn('test','Thử đọc bản sao')+btn('restore','Khôi phục dữ liệu'):'')+'</div>':'Chỉ chủ hệ thống được thao tác.')+'<p>Đóng các thẻ demo khác trước khi khôi phục. Xóa dữ liệu trình duyệt hoặc đặt lại M06 cũng xóa bản sao. S09 quản lý bản sao cấu hình riêng.</p>'+link('security.html#backup','Sao lưu cấu hình S09 →'));return
   }
   if(view==='#plan'){out.innerHTML=box('Từ demo đến vận hành thật',line('Đã triển khai trên trình duyệt','Giao diện, quy tắc mẫu, bộ lọc, báo cáo, nhật ký và kiểm thử cục bộ.')+line('Đang mô phỏng','Đăng nhập, phân quyền, đồng bộ, thanh toán, giao hàng, tin nhắn và chatbot.')+R.plan.map(([t,b],i)=>line((i+1)+'. '+t,b)).join(''))+box('Hạ tầng S10','<p>Trạng thái do người dùng đánh dấu tại S10, chưa được kiểm chứng độc lập.</p>'+controls.infra.map((v,i)=>line(v,'',tag((guard.business().checks||[]).map(String).includes(String(i))?'Đã rà soát':'Chưa rà soát'))).join('')+link('security.html#infra','Mở S10 →'));return}
   out.innerHTML=metrics([['Phân hệ đang bật',mods.filter(x=>enabled(x.id)).length+'/21'],['Đơn đã quét',scan.count],['Cần xem lại',issues.length],['UAT thủ công đạt',count+'/33']])+
   '<div class="wide20">'+box('Luồng bán hàng mẫu','<p>'+(!s.open||guard.paused()?'Đang tạm ngưng nhận đơn':s.shops.filter(b=>gov.accepting(b.id)&&inventory.read(b.id).accept).length+' / '+s.shops.length+' cửa hàng nhận đơn mẫu')+'</p>'+line('Thử tự động',stamp(d.run?.at),tag(d.run?d.run.tests.filter(x=>x.ok).length+'/'+d.run.tests.length+' đạt':'Chưa chạy'))+'<div class="buttons20">'+(can?btn('run','Chạy thử',true):'')+link('#uat','Xem kiểm thử →')+'</div>')+box('Tiến độ nghiệm thu','<p>'+count+' / 33 ca được xác nhận thủ công với cấu hình hiện tại</p><div class="bar20"><div style="width:'+count/33*100+'%"></div></div>'+line('Nghiệp vụ',mods.filter(passed).length+' / 21 ca đạt',link('#modules','Cấu hình'))+line('Bảo mật',security.filter(passed).length+' / 12 ca đạt',link('#security','Rà soát')))+'</div>'+alerts+box('Phạm vi quét','<p>Kiểm tra mã đơn và giao dịch quầy trùng, chi nhánh, tiền bánh, phí, trình tự đơn, kho, giao dịch S05 và bản ghi đồng bộ M10. Bấm Kiểm tra lại sau khi thay đổi dữ liệu.</p>'+link('#plan','Xem điều kiện triển khai thật →'))
  }catch(e){out.textContent=e.message}
 }
 out.onclick=e=>handle(()=>{
  const [a,id]=(e.target.dataset.a||'').split(':');if(!a)return
  if(a==='run'){const r=R.run();say(r.filter(x=>x.ok).length+'/'+r.length+' bước đạt trong bộ nhớ riêng.')}
  else if(a==='toggle'){
   const s=gov.read(),next={...s,modules:{...s.modules,[id]:!s.modules[id]}}
   if(!confirm((next.modules[id]?'Bật ':'Tắt ')+id+' trong demo? Các ca thủ công sẽ cần thử lại.\n'+R.issues(next).join('\n')))return
   R.toggle(id,rev)
  }else{
   if(a==='save'&&localStorage.getItem(R.copy)&&!confirm('Thay bản sao cũ bằng dữ liệu hiện tại?'))return
   if(a==='restore'&&!confirm('Ghi đè dữ liệu nghiệp vụ mẫu bằng bản sao đã thử? Các thay đổi sau thời điểm sao lưu sẽ mất.'))return
   R.backup(a);say('Đã hoàn tất thao tác trên bản sao.')
  }
  draw()
 })
 out.onsubmit=e=>{e.preventDefault();handle(()=>{const f=e.target;R.update(f.dataset.case,f.querySelector('select').value,f.querySelector('input').value);draw();say('Đã lưu kết quả '+f.dataset.case)})}
 $('reload').onclick=draw
 $('export20').onclick=()=>handle(()=>{
  const d=R.read(),s=gov.read(),scan=R.scan()
  if(!guard.exportOK('M20'))return
  const rows=[['M20 · Chỉ dùng cho demo',stamp(Date.now()),'Chưa đủ điều kiện vận hành thật'],['Mã','Nội dung','Trạng thái','UAT','Ghi chú','Người thử','Lúc'],...R.items().map(x=>{const v=d.checks[x.id];return [x.id,x.title,x.deps?s.modules[x.id]===false?'Tắt':'Bật':'Mô phỏng',v&&v.rev!==s.revision?'Cần thử lại':v?.mark||'Chưa thử',v?.note,v?.user,stamp(v?.at)]}),['Thử tự động',stamp(d.run?.at)],...(d.run?.tests||[]).map(x=>[x.label,x.ok?'Đạt':'Lỗi']),...[...scan.errors,...scan.alerts].map(x=>['Cảnh báo',x]),...R.plan]
  const csv=rows.map(r=>r.map(x=>'"'+(/^[\s=+@-]/.test(x)?"'":'')+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='9Sach-M20-UAT.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
 window.addEventListener('hashchange',()=>{draw();window.scrollTo(0,0)});draw()
})()
