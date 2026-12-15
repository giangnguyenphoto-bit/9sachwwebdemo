const release={
 key:'9sach.demo.m20.v1',copy:'9sach.demo.m20.copy',
 pages:['./','./','./','./','store.html','inventory.html','admin.html','reports.html','marketing.html','crm.html','kiot.html','promos.html','wallet.html','affiliate.html','automation.html','assistant.html','delivery.html','partners.html','bod.html','cms.html','release.html'],
 deps:{2:[1],3:[2],4:[3],7:[4],8:[1],9:[3],10:[4,5],11:[2,3],12:[3],13:[8,3],14:[9],15:[1],16:[4,5],17:[7],18:[7],19:[1]},
 cases:[
 'Mở website, kiểm tra nhãn demo, VNĐ và dữ liệu mẫu.',
 'Chọn chi nhánh và lọc bánh còn hàng.',
 'Đổi điểm nhận, kiểm tra giá và phí trước khi đặt.',
 'Tạo một đơn mẫu, kiểm tra chống đặt trùng và hủy.',
 'Xác nhận đơn đúng chi nhánh, từ chối xử lý chéo.',
 'Đổi tồn và bán kính, đối chiếu giỏ hàng.',
 'Đổi quyền một cửa hàng, kiểm tra nhật ký.',
 'Đối chiếu số đơn và doanh thu theo kỳ.',
 'Thử liên kết có và không đồng ý đo lường.',
 'Rút đồng ý và kiểm tra loại khỏi danh sách CRM.',
 'Đồng bộ một đơn hai lần, kiểm tra không tạo trùng.',
 'Thử mã hết lượt và kiểm tra không cộng dồn.',
 'Mua tại quầy, đối chiếu điểm sau hoàn tiền.',
 'Thử đơn tự mua và chặn duyệt hoa hồng.',
 'Chạy hai lần, kiểm tra không nhắc trùng.',
 'Đề nghị hoàn tiền, kiểm tra chuyển CSKH.',
 'Báo giao thất bại, thử giao lại và đối chiếu chi phí.',
 'Duyệt đối soát và kiểm tra cách ly dữ liệu đối tác.',
 'Lọc cửa hàng công ty, so sánh M07 và M18.',
 'Duyệt bài hẹn giờ, kiểm tra chi nhánh và khôi phục nháp.',
 'Thử phục hồi bản sao trong bộ nhớ, xác minh nhật ký còn nguyên.'
 ],
 security:[
 ['home','Xác thực','Thử 2 bước, khóa tài khoản, thu hồi phiên.'],
 ['matrix','Phân quyền','Thử quyền bị từ chối với hai chi nhánh.'],
 ['exports','Bảo vệ dữ liệu','Kiểm tra che dữ liệu, lý do xem và khóa xuất.'],
 ['orders','Đơn hàng','Kiểm tra sửa giá, tồn kho, đơn trùng và điều chỉnh.'],
 ['money','Thanh toán','Đối chiếu số tiền và tách vai trò hoàn tiền.'],
 ['sync','KiotViet','Thử tạm dừng và xử lý đồng bộ trùng.'],
 ['risk','Gian lận','Thử giới hạn ưu đãi và tự mua Affiliate.'],
 ['logs','Nhật ký','Kiểm tra trước và sau, người duyệt, dữ liệu đã che.'],
 ['backup','Sao lưu','Thử khôi phục cấu hình và cảnh báo thất bại.'],
 ['infra','Hạ tầng','Đối chiếu checklist với bằng chứng từ môi trường triển khai.'],
 ['privacy','Quyền riêng tư','Kiểm tra rút đồng ý, chỉnh sửa và xóa dữ liệu.'],
 ['bot','Trợ lý','Kiểm tra không tự đặt đơn, sửa giá hay hoàn tiền.']
 ],
 plan:[
 ['Cần xác nhận nghiệp vụ','Chốt chủ sở hữu dữ liệu, quyền từng nhóm, bảng giá, vùng giao, quy tắc điểm và đối soát nhượng quyền.'],
 ['Cần máy chủ','Tách Dev, Test và Production. Xây API tài khoản, vai trò, chi nhánh, danh mục, đơn, giữ tồn và nhật ký. Dùng cơ sở dữ liệu giao dịch và tác vụ theo lịch.'],
 ['Cần bên thứ ba','Thử trong sandbox các API KiotViet, thanh toán và hoàn tiền, bản đồ, GrabExpress, Ahamove, Zalo OA, SMS và email. Xác nhận quyền truy cập và hạn mức với nhà cung cấp.'],
 ['Chưa triển khai','Xây đồng bộ hai chiều, xử lý webhook lặp, hàng đợi gửi tin, lưu tệp, quản lý đồng ý và chuyển tiếp CSKH. Kiểm thử AI bằng dữ liệu được cấp quyền.'],
 ['Cần kiểm định','Kiểm thử tải và bảo mật độc lập, giám sát, diễn tập mất dữ liệu, đo thời gian phục hồi và kiểm tra phương án quay lui.'],
 ['Cần phê duyệt','UAT tại cửa hàng công ty, đối chiếu kế toán và kho, sau đó thí điểm với đối tác. Chỉ mở rộng khi có biên bản và phê duyệt triển khai riêng.']
 ],
 need(write=false){guard.need('release');if(!config.modules.M20||!gov.on('M20'))throw Error('M20 đang tắt. Bật lại trong cấu hình M06.');if(write)guard.need('infra')},
 read(){this.need();return JSON.parse(localStorage.getItem(this.key)||'null')||{checks:{}}},
 update(id,mark,note){
  this.need(true)
  if(!this.items().some(x=>x.id===id)||!['Đạt','Lỗi','Chưa thử'].includes(mark)||note.length>160||/[<>@]|\d{8}/.test(note)||mark==='Lỗi'&&!note.trim())throw Error('Ghi mô tả lỗi mẫu ngắn, không chứa thông tin liên hệ.')
  const d=this.read(),prev=d.checks[id]?.mark
  d.checks[id]={mark,note,at:Date.now(),user:guard.active().id,rev:gov.read().revision}
  this.save(d);guard.audit('M20 · UAT',id,prev||'Chưa thử',mark,'Nghiệm thu mẫu')
 },
 save(d){localStorage.setItem(this.key,JSON.stringify(d))},
 run(){
  this.need(true);const d=this.read(),tests=demoUAT()
  d.run={at:Date.now(),user:guard.active().id,tests};this.save(d)
  guard.audit('M20 · Thử độc lập','M01–M18','—',tests.filter(x=>x.ok).length+'/'+tests.length,'Bộ nhớ tạm');return tests
 },
 items(){
  const code=(n,p='M')=>p+String(n).padStart(2,'0')
  return [...this.cases.map((desc,n)=>({id:code(n),title:gov.modules[code(n)]||(!n?'Nền tảng dùng chung':'Quản trị tổng'),desc,href:this.pages[n],deps:(this.deps[n]||[]).map(i=>code(i))})),
   ...this.security.map(([hash,title,desc],i)=>({id:code(i+1,'S'),title,desc,href:'security.html#'+hash}))]
 },
 issues(s=gov.read()){
  return this.items().filter(x=>x.deps&&s.modules[x.id]!==false).flatMap(x=>x.deps.filter(k=>s.modules[k]===false).map(k=>x.id+' thiếu '+k+' trong luồng đầy đủ.'))
 },
 toggle(id,revision){
  this.need();guard.need('accounts');guard.check()
  const s=gov.read();if(!Object.hasOwn(gov.modules,id)||id==='M20')throw Error('Dùng cấu hình M06 cho thao tác này.')
  return gov.commit('system',{modules:{...s.modules,[id]:!s.modules[id]},open:s.open},revision)
 },
 scan(){
  this.need()
  const s=gov.read(),alerts=this.issues(s),d=guard.business(),ids=new Set(s.shops.map(b=>b.id))
  if(guard.paused())alerts.push('Đang dừng khẩn cấp.')
  if(!s.open)alerts.push('Đã ngừng nhận đơn toàn chuỗi.')
  if(d.failed)alerts.push('S09 báo sao lưu cấu hình thất bại.')
  if(d.mismatch)alerts.push('S06 báo sai lệch đồng bộ.')
  if(!d.connected)alerts.push('Chưa kết nối KiotViet mô phỏng.')
  if(d.pause)alerts.push('Đồng bộ đang tạm dừng.')
  if(!localStorage.getItem(this.copy))alerts.push('Chưa có bản sao nghiệp vụ M20.')
  const rows=orderService.read(),codes=new Set(),used=new Set(),errors=[]
  for(const o of rows){
   if(!ids.has(o.branch)||codes.has(o.code))errors.push(o.code+' · Trùng mã hoặc thiếu chi nhánh')
   codes.add(o.code)
   if(o.lines.reduce((n,l)=>n+l.qty*l.price,0)-(o.promo?.discount||0)!==o.subtotal||o.total!==o.subtotal+o.fee)errors.push(o.code+' · Lệch tiền bánh, giảm giá hoặc phí giao')
   if(o.events.length<1||o.events.length>5||o.events.some((v,i)=>!Number.isFinite(v)||i&&v<o.events[i-1]))errors.push(o.code+' · Sai trình tự trạng thái')
   if(o.pos&&used.has(o.pos))errors.push(o.code+' · Trùng giao dịch tại quầy')
   if(o.pos)used.add(o.pos)
   const sent=d.kiot?.sent?.[o.code]
   if(sent&&(sent.total!==o.total||sent.branch!==o.branch))errors.push(o.code+' · Lệch bản đồng bộ M10')
  }
  for(const t of d.transactions.filter(t=>t.code.startsWith('DEMO-')))if(!rows.some(o=>o.code===t.code&&o.total===t.amount))errors.push(t.code+' · Giao dịch không khớp đơn')
  for(const b of s.shops)if(inventory.read(b.id).error)errors.push(b.name+' · Kho không đọc được')
  const pending=d.requests.filter(x=>x.status==='Chờ duyệt').length,held=rows.filter(o=>!o.cancelled&&guard.hold(o)).length
  if(pending||held)alerts.push(pending+' yêu cầu chờ duyệt · '+held+' đơn cần rà soát.')
  return {alerts,errors,count:rows.length,checks:d.checks?.length||0}
 },
 keys:[1,2,3,5,8,9,11,12,13,14,15,16,17,19].map(n=>'9sach.demo.m'+String(n).padStart(2,'0')+'.v1').concat(['9sach.demo.m19.media','9sach.demo.m19.leads','9s.security.ops']),
 snapshot(){return Object.fromEntries(this.keys.map(k=>[k,localStorage.getItem(k)??null]))},
 validate(data){
  for(const k of this.keys)if(!Object.hasOwn(data,k)||data[k]!==null&&(typeof JSON.parse(data[k])!=='object'||!JSON.parse(data[k])))throw Error('Bản sao không hợp lệ.')
  for(const [b,stock] of Object.entries(JSON.parse(data[inventory.key]||'{}')))inventory.validate(b,stock)
  const rows=JSON.parse(data[orderService.key]||'[]')
  if(!Array.isArray(rows)||rows.some(o=>!gov.read().shops.some(b=>b.id===o.branch)||!Array.isArray(o.lines)||!Array.isArray(o.events)))throw Error('Đơn hoặc chi nhánh trong bản sao không hợp lệ.')
  return rows.length
 },
 preserveChoices(current,restored){
  const key=n=>'9sach.demo.m'+n+'.v1',lead='9sach.demo.m19.leads'
  restored[lead]=current[lead]
  if(restored[key(12)]){
   const d=JSON.parse(restored[key(12)])
   for(const m of d.members)delete m.pass
   restored[key(12)]=JSON.stringify(d)
  }
  const crmKey=key('09'),d=JSON.parse(restored[crmKey]||'null')||{runs:[],choices:[]}
  d.choices=JSON.parse(current[crmKey]||'null')?.choices||[]
  const choices=JSON.parse(current[orderService.key]||'[]').filter(o=>!o.pos&&o.consentAt).map(o=>({id:'KH-'+String(o.fields.buyers+1).padStart(3,'0'),at:o.consentAt,yes:o.marketing===true}))
  for(const o of JSON.parse(restored[orderService.key]||'[]')){
   if(!o.marketing||o.pos)continue
   const id='KH-'+String(o.fields.buyers+1).padStart(3,'0')
   const last=[...d.choices,...choices].filter(x=>x.id===id).sort((a,b)=>b.at-a.at)[0]
   if(!last?.yes&&!d.choices.some(x=>x.id===id&&!x.yes&&x.at>=o.consentAt))d.choices.unshift({id,at:Date.now(),yes:false,via:'Bảo toàn từ chối khi phục hồi'})
  }
  if(restored[crmKey]||d.choices.length)restored[crmKey]=JSON.stringify(d)
  const ops=JSON.parse(restored['9s.security.ops']||'null')
  if(ops){
   const now=guard.business()
   for(const k of ['retention','checks','consents','schedule','saved','tested','failed'])ops[k]=now[k]
   ops.requests=[...now.requests.filter(x=>['Sửa dữ liệu','Xóa dữ liệu'].includes(x.kind)),...ops.requests.filter(x=>!['Sửa dữ liệu','Xóa dữ liệu'].includes(x.kind))]
   restored['9s.security.ops']=JSON.stringify(ops)
  }
 },
 backup(action){
  this.need();guard.need('restore')
  const revision=gov.read().revision,raw=localStorage.getItem(this.copy)
  if(action==='save'){
   const data=this.snapshot(),count=this.validate(data)
   localStorage.setItem(this.copy,JSON.stringify({data,count,revision,at:Date.now()}))
  }else{
   const s=JSON.parse(raw||'null')
   if(!s||s.revision!==revision)throw Error('Thiếu bản sao hoặc cấu hình M06 đã đổi. Không khôi phục chéo cấu hình.')
   const mirror=JSON.parse(JSON.stringify(s.data))
   if(this.validate(mirror)!==s.count)throw Error('Số đơn không khớp.')
   if(action==='test'){s.tested=Date.now();localStorage.setItem(this.copy,JSON.stringify(s))}
   else if(action==='restore'&&s.tested){
    guard.check()
    const previous=this.snapshot()
    this.preserveChoices(previous,mirror)
    const apply=values=>{for(const k of this.keys)localStorage.removeItem(k);for(const k of this.keys)if(values[k]!=null)localStorage.setItem(k,values[k])}
    try{apply(mirror)}catch(e){apply(previous);throw e}
   }else throw Error('Cần thử đọc bản sao trước khi phục hồi.')
  }
  guard.audit('M20 · '+({save:'Sao lưu',test:'Thử đọc',restore:'Phục hồi'})[action],'Dữ liệu mẫu','—','Hoàn tất','Chủ hệ thống xác nhận')
 }
}
