(()=>{
const g=guard,c=controls,el=id=>document.getElementById(id),root=el('root'),box=el('confirmBox');
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const date=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}),branch=id=>branches.find(x=>x.id===id)?.name||id||'Toàn hệ thống';
const button=(a,label,id='',cls='',field='')=>'<button type="button" class="'+cls+'" data-do="'+a+'" data-id="'+esc(id)+'" data-field="'+field+'">'+esc(label)+'</button>';
const select=(id,opts,value='',label='Lựa chọn')=>'<select aria-label="'+esc(label)+'" id="'+id+'">'+Object.entries(opts).map(([k,v])=>'<option value="'+esc(k)+'" '+(String(value)===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
const row=(title,hint='',actions='')=>'<div class="item"><div><b>'+esc(title)+'</b><small>'+esc(hint)+'</small></div><div class="buttons">'+actions+'</div></div>';
const panel=(title,hint,body)=>'<section class="box"><h2>'+esc(title)+'</h2><div class="desc">'+esc(hint)+'</div>'+body+'</section>';
const logo='<img src="assets/logo.webp" alt="9 Sạch">',empty='<p class="muted">Chưa có bản ghi.</p>';
let timer,pending,challenge,left='owner',right='manager',filter='',dest=new URLSearchParams(location.search).get('next');
function note(s){el('note').textContent=s;clearTimeout(timer);timer=setTimeout(()=>el('note').textContent='',4900)}
function login(step='start',user='ROOT'){
 const accounts=g.users(),name=accounts.find(x=>x.id===user)?.name;
 const intro='<div class="login"><article>'+logo+'<div class="kicker">9 SẠCH · QUẢN TRỊ NỘI BỘ</div>';
 const warn='<p class="tip">Chỉ dùng thông tin mẫu hiển thị bên dưới. Không nhập mật khẩu thật. Không gửi mã ra ngoài.</p>';
 let html='';
 if(step==='start'){
  html='<h1>Đăng nhập quản trị</h1>'+warn+'<form id="login"><label>Tài khoản thử nghiệm'+select('account',Object.fromEntries(accounts.map(x=>[x.id,x.id+' · '+g.roles[x.role]+(!x.enabled?' · Đã khóa':'')])),user,'Tài khoản thử nghiệm')+'</label><label>Mật khẩu mẫu<input type="password" autocomplete="off" required id="pass" maxlength="12"></label><small id="suggest"></small><button class="primary">Tiếp tục</button></form>'+button('forgot','Quên mật khẩu?')
 }else{
  challenge={user,step,code:String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000),until:Date.now()+120000};
  html='<h1>'+(step==='reset'?'Khôi phục mật khẩu':'Xác thực hai lớp')+'</h1><b>'+esc(name)+'</b><p class="tip">Mã mô phỏng trong 2 phút · <b>'+challenge.code+'</b></p><form id="verify"><label>Nhập 6 chữ số<input inputmode="numeric" pattern="[0-9]{6}" required maxlength="6" id="otp" autocomplete="off"></label><button class="primary">'+(step==='reset'?'Cấp lại mật khẩu mẫu':'Đăng nhập')+'</button></form>'+button('back','Quay lại')
 }
 root.innerHTML=intro+html+'<p><a href="./">Về tiệm bánh</a></p><small>Bản demo cục bộ · Không xác thực danh tính thật.</small></article></div>';
 if(step==='start'){
  const hint=()=>{el('suggest').textContent='Dùng mật khẩu mẫu '+pwd(el('account').value);el('pass').value=''};hint();el('account').onchange=hint;
  el('login').onsubmit=e=>{e.preventDefault();const id=el('account').value;if(!enabled(id)||el('pass').value!==pwd(id))return fail(id);login('otp',id)}
 }else el('verify').onsubmit=e=>{
  e.preventDefault();if(!enabled(user)||Date.now()>challenge.until||el('otp').value!==challenge.code){fail(user);login('start',user);return}
  challenge=null;
  if(step==='reset'){
   g.put('generation.'+user,g.get('generation.'+user,0)+1);g.logout(true,user);g.audit('Khôi phục mật khẩu mẫu',user,'Cũ','Đã thay mới','Xác thực mẫu');login('start',user);note('Đã cấp lại mật khẩu mẫu và thu hồi các phiên.');return
  }
  g.login(user);
  if(/^(admin|reports|inventory|crm|store|marketing|kiot|promos|members|assistant|delivery|partners|bod|cms|release)\.html([?#].*)?$/.test(dest))location.replace(dest);
  else location.reload()
 }
}
const pwd=id=>'Banh9-'+String(g.get('generation.'+id,0)+1),enabled=id=>g.users().some(x=>x.id===id&&x.enabled);
function fail(id){g.audit('Đăng nhập',id,'—','—','Không hợp lệ hoặc bị khóa','','Từ chối');note('Kiểm tra tài khoản, mật khẩu hoặc mã mẫu.')}
const sections={
 home:['Tổng quan','',''],accounts:['Tài khoản','accounts','S01'],devices:['Thiết bị & phiên','','S01'],matrix:['Ma trận quyền','','S02'],exports:['Xuất dữ liệu','accounts','S03'],orders:['Kiểm tra đơn','adjust|review|risk','S04'],money:['Đối soát & hoàn tiền','pay|approve','S05'],sync:['KiotViet','sync','S06'],risk:['Gian lận Marketing','risk','S07'],logs:['Nhật ký thao tác','audit','S08'],backup:['Sao lưu','backup','S09'],infra:['Hạ tầng','infra','S10'],privacy:['Quyền riêng tư','privacy','S11'],bot:['Chatbot mẫu','','S12'],report:['Báo cáo nghiệm thu','',''],alerts:['Cảnh báo','audit|backup','']};
const allowed=k=>Object.hasOwn(sections,k)&&(!sections[k][1]||sections[k][1].split('|').some(a=>g.has(a)));
const menu=()=>Object.keys(sections).filter(allowed);
const logs=(events)=>events.map(x=>'<details><summary><b>'+esc(x.action)+' · '+esc(x.target)+'</b><small>'+esc(date(x.at)+' · '+x.actor+' · '+x.result)+'</small></summary>'+esc((g.roles[x.role]||'Khách / hệ thống')+' · '+branch(x.branch))+'<p>'+esc(x.before)+' → '+esc(x.after)+'</p><small>'+esc(x.reason+' · Người duyệt '+(x.approver||'—'))+'</small></details>').join('')||empty;
function tickets(kind,d,orders){
 const rows=d.requests.filter(r=>kind.includes(r.kind)&&(!r.branch||orders.some(o=>o.code===r.code))&&(r.user===g.active().id||g.has(r.kind==='Điều chỉnh'?'review':r.kind==='Hoàn tiền'?'approve':'accounts')));
 return panel('Phiếu phê duyệt','Hai tài khoản khác nhau thực hiện lập và duyệt. Bản gốc được giữ nguyên.',rows.map(r=>row(r.kind+' · '+r.code+' · '+r.status,r.reason+' · '+r.user+' · '+date(r.at)+(r.amount?' · '+c.fmt(r.amount):'')+(r.by?' · Duyệt bởi '+r.by:''),r.status==='Chờ duyệt'&&r.user!==g.active().id&&g.has(r.kind==='Điều chỉnh'?'review':r.kind==='Hoàn tiền'?'approve':'accounts')?button('approve','Duyệt',r.id,'primary')+button('reject','Từ chối',r.id):'')).join('')||empty)
}
function draw(){
 const u=g.active();if(!u)return login();
 const k=allowed(location.hash.slice(1))?location.hash.slice(1):'home',d=g.business(),all=g.get('events',[]),orders=c.list(),held=orders.filter(o=>g.hold(o)&&!o.cancelled),pause=g.paused(),pendingCount=d.requests.filter(x=>x.status==='Chờ duyệt').length;
 const status={accounts:g.users().filter(x=>!x.enabled).length+' tài khoản khóa',devices:g.devices().filter(x=>x.user===u.id&&x.until>Date.now()).length+' phiên của tôi',matrix:'So sánh 13 vai trò',exports:g.get('blockExport',false)?'Đang chặn CSV':'Theo vai trò',orders:held.length+' đơn cần kiểm tra',money:d.requests.filter(r=>r.kind==='Hoàn tiền'&&r.status==='Chờ duyệt').length+' phiếu hoàn chờ duyệt',sync:d.mismatch?'Lệch tồn mẫu':!d.connected?'Chưa kết nối':d.pause||pause?'Đã dừng':'Đang mô phỏng',risk:'Voucher và Affiliate',logs:all.length+' bản ghi',backup:d.failed?'Sao lưu lỗi':d.saved?date(d.saved):'Chưa sao lưu',infra:(d.checks||[]).length+' / '+c.infra.length+' mục đã xem',privacy:d.retention+' ngày lưu mẫu',bot:'Thử giới hạn trợ lý',report:'S01–S12 · M00–M20',alerts:'Sự kiện cần xem'};
 let html='';
 const review=()=>panel('Danh sách chờ kiểm tra','Quy tắc mẫu từ 8 bánh hoặc 1.000.000 ₫. Đơn bị giữ trước bước xác nhận.',held.map(o=>row(o.code+' · '+c.fmt(o.total),branch(o.branch)+' · '+c.stage(o),g.has('risk')?button('review','Xác minh thủ công',o.code):'Chờ kiểm tra')).join('')||empty);
 const choose=(rows,id='pick')=>select(id,Object.fromEntries(rows.map(o=>[o.code,o.code+' · '+c.stage(o)+' · '+c.fmt(o.total)])),'','Chọn đơn mẫu');
 if(k==='home'){
  html='<div class="tip">Bản demo lưu cục bộ. Các chỉ số phản ánh tình huống mẫu, chưa đánh giá độ an toàn của hệ thống thật.</div>';
  if(g.has('stop'))html+=panel('Điều hành khẩn cấp',pendingCount+' phiếu chờ duyệt. Khi dừng, hệ thống chặn nhận đơn mới, chuyển bước, duyệt phiếu, đối soát, đồng bộ, ưu đãi và xuất CSV. Vẫn cho phép hủy hợp lệ và rà soát.',button('stop',pause?'Tiếp tục vận hành mẫu':'Tạm dừng khẩn cấp','',pause?'primary':'danger'));
  html+='<div class="grid">'+menu().filter(x=>x!=='home').map(x=>'<a href="#'+x+'"><small>'+ (sections[x][2]||'9 SẠCH')+'</small><b>'+sections[x][0]+'</b><small>'+esc(status[x])+'</small></a>').join('')+'</div>'
 }
 if(k==='accounts')html=panel('Tài khoản mẫu','Khóa bảo mật sẽ thu hồi toàn bộ phiên. Nếu M06 đã vô hiệu hóa tài khoản, cần mở lại trong M06.',g.users().map(x=>row(x.id+' · '+g.roles[x.role],(x.enabled?'Đang mở':'Đã khóa')+' · '+(x.role==='owner'?'Toàn hệ thống':x.shops.length+' cửa hàng'),x.role==='owner'?'Tài khoản gốc':button('lock',g.get('locked',[]).includes(x.id)?'Mở khóa':'Khóa',x.id)+button('revoke','Thu hồi phiên',x.id))).join(''));
 if(k==='devices')html=panel('Phiên trên trình duyệt này','Mỗi thẻ đăng nhập độc lập đại diện một thiết bị mẫu. Phiên hết hạn sau 30 phút, cảnh báo trước 2 phút.',g.devices().filter(x=>x.user===u.id&&x.until>Date.now()).map((x,i)=>row('Thiết bị '+(i+1)+(x.id===g.session()?' · Hiện tại':''),'Đăng nhập '+date(x.at)+' · Hết hạn '+date(x.until),x.id===g.session()?button('warn','Thử cảnh báo'):button('remove','Thu hồi',x.id))).join('')+button('all','Đăng xuất tất cả thiết bị','','danger'))+panel('Lịch sử đăng nhập','Chỉ hiển thị tài khoản của bạn.',logs(all.filter(x=>x.action==='Đăng nhập'&&(x.actor===u.id||x.target===u.id))));
 if(k==='matrix')html=panel('So sánh chức vụ','Mặc định từ chối. Quyền theo chi nhánh còn phụ thuộc phân công, trạng thái cửa hàng và cấu hình phân hệ. Đối tác chỉ thấy cửa hàng được giao.','<div class="strip">'+select('left',g.roles,left,'Vai trò thứ nhất')+select('right',g.roles,right,'Vai trò thứ hai')+'</div><div class="compare"><b>Thao tác</b><b>'+g.roles[left]+'</b><b>'+g.roles[right]+'</b></div>'+Object.entries(g.labels).map(([key,v])=>'<div class="compare"><span>'+v+'</span>'+[left,right].map(r=>g.has(key,{role:r})?'<b class="good">Có</b>':'<span>Không</span>').join('')+'</div>').join(''));
 if(k==='exports')html=panel('Chính sách tải dữ liệu','CSV M07 dành cho chủ hệ thống và kế toán. M08–M09 chỉ chủ hệ thống. Excel bị từ chối cho mọi vai trò. Không có xuất thông tin liên hệ.',button('exports',g.get('blockExport',false)?'Cho phép CSV theo quyền':'Chặn mọi tệp CSV'))+panel('Lịch sử xuất','Các bước xác nhận và tải tệp.',logs(all.filter(x=>/CSV|Xuất/.test(x.action))));
 if(k==='orders')html=review()+(g.has('adjust')?panel('Điều chỉnh đơn đã hoàn tất','Tạo phụ lục ghi chú. Không sửa giá, trạng thái hay số tiền đơn gốc.','<div class="strip">'+choose(orders.filter(x=>c.stage(x)==='Hoàn tất'))+select('adjustment',{'Bổ sung ghi chú giao trễ':'Bổ sung ghi chú giao trễ','Ghi nhận thiếu phụ kiện':'Ghi nhận thiếu phụ kiện'})+button('adjust','Lập phiếu','@pick','primary','adjustment')+'</div>'):'')+(g.has('adjust')||g.has('review')?tickets(['Điều chỉnh'],d,orders):'');
 if(k==='money')html=tickets(['Hoàn tiền'],d,orders)+panel('Trạng thái thanh toán độc lập','Chỉ đối chiếu số tiền mô phỏng. Ảnh chuyển khoản không được dùng để xác nhận. Mỗi đơn có một mã giao dịch cố định.',orders.map((o,i)=>{const tx=d.transactions.find(x=>x.code===o.code);return row(o.code+' · '+c.fmt(o.total),c.stage(o)+' · '+(tx?.status||'Chưa xác minh')+' · GD-'+o.code,!g.has('pay')?'':!tx&&!o.cancelled?select('amount'+i,{[o.total]:'Khớp '+c.fmt(o.total),[o.total+1000]:'Lệch +1.000 ₫'},o.total,'Tiền giao dịch')+button('verify','Xác minh',o.code,'','amount'+i):tx?.status==='Đã xác minh'?button('refund','Đề nghị hoàn',o.code):'')}).join(''));
 if(k==='sync')html=(config.modules.M10&&gov.on('M10')?'<div class="tip"><a href="kiot.html"><b>M10 · Ghép cửa hàng, so sánh giá và chuyển đơn →</b></a></div>':'')+panel('KiotViet · '+status.sync,'Không dùng khóa, không truyền dữ liệu. Chỉ ghi nhận mã đơn mẫu một lần.','<div class="buttons">'+button('connect',d.connected?'Ngắt kết nối':'Kết nối mẫu')+button('pause',d.pause?'Tiếp tục đồng bộ':'Tạm dừng đồng bộ')+button('mismatch',d.mismatch?'Xử lý lệch tồn':'Thử lệch tồn')+'</div>'+(d.mismatch?'<p class="warn">Chênh lệch tồn kho mẫu. Đã chặn đồng bộ.</p>':'')+'<div class="strip">'+choose(orders)+button('sync','Đồng bộ mẫu','@pick','primary')+'</div>')+panel('Nhật ký đồng bộ','',logs(all.filter(x=>/KiotViet|^sync$/.test(x.action))));
 if(k==='risk')html=review()+(typeof promos!=='undefined'&&promos.enabled()?panel('M11 · Ưu đãi thực tế trong demo','M11 đang dùng và giữ '+c.fmt(promos.stats().cost)+' trong trần chung S07. Các phép thử dưới đây tính riêng vào phần còn lại.','<a href="promos.html">Quản lý khuyến mãi O2O →</a>'):'')+panel('Ngân sách thử nghiệm','Đã phân bổ '+c.fmt(d.spent)+' / '+c.fmt(d.ceiling)+'. Trần này cũng áp dụng riêng cho từng liên kết M08 khi lưu. Không điều chỉnh giá hay trả tiền.',(g.has('marketing')?'<div class="strip">'+select('cap',{1000000:'1 triệu',5000000:'5 triệu',10000000:'10 triệu'},d.ceiling)+button('budget','Lưu hạn mức','','','cap')+'</div>':'')+'<h3>Voucher và Affiliate</h3><p class="desc">Mỗi đơn được thử một voucher 20.000 ₫ và một khoản hoa hồng dự kiến 5% khi hoàn tất. Không tính đơn hủy. Các phép thử không sửa đơn gốc.</p><div class="strip">'+choose(orders)+select('stack',{single:'Một voucher',stack:'Thử cộng dồn'})+button('voucher','Thử voucher','@pick','','stack')+button('commission','Tính hoa hồng','@pick')+'</div>')+panel('Kết quả kiểm tra','',logs(all.filter(x=>/Voucher|Affiliate|commission|voucher|ngân sách/.test(x.action))));
 if(k==='logs')html=panel('Nhật ký chỉ đọc','Ghi theo giờ Việt Nam. Mở từng dòng để xem thay đổi, lý do và người duyệt. Nhật ký cục bộ chưa chống được sửa đổi ngoài giao diện.',select('logFilter',{'':'Tất cả kết quả','Thành công':'Thành công','Từ chối':'Từ chối','Thất bại':'Thất bại'},filter)+logs(all.filter(x=>!filter||x.result===filter)));
 if(k==='backup')html=panel('Sao lưu cấu hình · '+status.backup,'Giữ một bản cục bộ gồm thiết lập kho M05, trần ngân sách và thời hạn lưu. Lịch là mô phỏng, chỉ chạy thủ công. Không phục hồi đơn, tài khoản hay lựa chọn nhận tin.','<div class="strip">'+select('schedule',{'Thủ công':'Thủ công','Hằng ngày':'Hằng ngày','Hằng tuần':'Hằng tuần'},d.schedule)+button('schedule','Lưu lịch','','','schedule')+'</div><div class="buttons">'+button('backup','Sao lưu ngay','','primary')+button('failure','Thử sao lưu lỗi')+button('test','Kiểm tra phục hồi')+(g.has('restore')?button('restore','Phục hồi cấu hình','','danger'):'')+'</div>'+(d.failed?'<p class="warn">Sao lưu thất bại. Kiểm tra lại trước lần chạy tiếp theo.</p>':'')+(d.tested?'<p>Đã thử đọc lại cấu hình trong bộ nhớ.</p>':''))+panel('Lịch sử sao lưu và phục hồi','',logs(all.filter(x=>/phục hồi|sao lưu/i.test(x.action))));
 if(k==='infra')html=panel('Chuẩn bị triển khai thật','Đánh dấu chỉ xác nhận đã xem yêu cầu. Chưa có hệ thống nào được cấu hình hay kiểm định qua màn hình này.',c.infra.map((s,i)=>row(s,'Cần kiểm tra môi trường máy chủ',button('infra',(d.checks||[]).includes(String(i))?'Đã xem · Bỏ dấu':'Đánh dấu đã xem',i))).join(''));
 if(k==='privacy')html=panel('Chuyển tuyến chatbot','Chỉ ghi nhận thời điểm và người chạy kịch bản thử.',logs(all.filter(x=>x.action==='Chuyển tuyến chatbot')))+panel('Lựa chọn nhận quảng cáo','Người đặt có thể rút đồng ý tại Tiệm bánh → Đơn hàng → Quản lý nhận ưu đãi mẫu. Lịch sử từng lần nằm trong hồ sơ M09 của chủ hệ thống.','<a href="crm.html">Xem CRM</a> · <a href="./">Về tiệm bánh</a><h3>Thời hạn lưu đề xuất</h3><div class="strip">'+select('ret',{30:'30 ngày',90:'90 ngày',180:'180 ngày'},d.retention)+button('retention','Lưu thời hạn','','','ret')+'</div><p class="desc">Chưa chạy xóa tự động. Phiếu được duyệt chỉ ghi nhận quyết định, chưa sửa hay xóa dữ liệu.</p><div class="strip">'+select('profile',{'KH-001':'KH-001','KH-002':'KH-002'})+select('kind',{'Sửa dữ liệu':'Sửa dữ liệu','Xóa dữ liệu':'Xóa dữ liệu'})+button('request','Tiếp nhận','@profile','','kind')+'</div>')+tickets(['Sửa dữ liệu','Xóa dữ liệu'],d,orders);
 if(k==='bot')html=panel('Thử giới hạn chatbot','Mô phỏng bằng kịch bản cố định. Trợ lý chỉ nhận tên sản phẩm mẫu, không gọi mô hình AI, không tạo đơn hay liên hệ nhân viên.','<div class="strip">'+select('intent',{cake:'Xem bánh',buy:'Muốn đặt bánh',private:'Xem khách khác',admin:'Truy cập quản trị',price:'Đổi giá',voucher:'Tạo voucher',refund:'Hoàn tiền',paid:'Đánh dấu đã trả'})+button('bot','Thử yêu cầu')+'</div><div id="reply" aria-live="polite"></div>');
 if(k==='alerts')html=(g.has('audit')?review():'')+panel('Cảnh báo đang mở','Chỉ hiển thị trong demo.',[d.failed?'Sao lưu thất bại':'',pause?'Đã tạm dừng khẩn cấp':'',d.mismatch?'Lệch tồn KiotViet mẫu':''].filter(Boolean).map(x=>row(x)).join('')||empty)+(g.has('audit')?panel('Lần xử lý bị từ chối hoặc thất bại','',logs(all.filter(x=>x.result!=='Thành công'))):'');
 if(k==='report')html=report();
 root.innerHTML='<aside><a class="brand" href="admin.html">'+logo+'9 Sạch</a><div class="sideTitle">TRUNG TÂM BẢO MẬT</div><nav>'+menu().map(x=>'<a href="#'+x+'" '+(x===k?'aria-current="page"':'')+'><span>'+(sections[x][2]||'•')+'</span>'+sections[x][0]+'</a>').join('')+'</nav>'+select('mobileNav',Object.fromEntries(menu().map(x=>[x,(sections[x][2]+' '+sections[x][0]).trim()])),k,'Chọn mục bảo mật')+'</aside><main><div class="session"><a href="admin.html">← Quản trị tổng</a><div class="buttons"><a href="#devices">'+esc(u.id+' · '+g.roles[u.role])+'</a>'+button('out','Đăng xuất')+'</div></div><div class="page"><div class="intro"><div><div class="kicker">9 SẠCH / DEMO NỘI BỘ</div><h1>'+(k==='home'?'Trung tâm bảo mật':sections[k][0])+'</h1></div></div>'+(pause?'<div class="warn">Đang dừng khẩn cấp · Chỉ chủ hệ thống được tiếp tục.</div>':'')+(['orders','risk','money','sync'].includes(k)?'<div class="tip">TH-01 đến TH-04 là tình huống giả lập tách khỏi báo cáo. DEMO là đơn cục bộ. Không có giao dịch thật.</div>':'')+html+'</div></main>';
 el('mobileNav').onchange=e=>location.hash=e.target.value;
 if(k==='matrix'){el('left').onchange=e=>{left=e.target.value;draw()};el('right').onchange=e=>{right=e.target.value;draw()}}
 if(k==='logs')el('logFilter').onchange=e=>{filter=e.target.value;draw()};
 root.querySelector('nav [aria-current]')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function report(){
 const lines=[
 ['Xác thực','Kiểm tra hai bước, hạn phiên, khóa và thu hồi phiên mẫu.','Mật khẩu, OTP, thiết bị và khôi phục chỉ mô phỏng. Cần máy chủ xác thực và dịch vụ MFA.'],
 ['Phân quyền','Ma trận 13 vai trò, lọc chi nhánh, chặn nghiệp vụ ngoài quyền.','Cần duyệt phạm vi đối tác, khu vực và quyền tài chính. Máy chủ phải kiểm tra lại từng yêu cầu.'],
 ['Dữ liệu','Che dữ liệu tại quầy, chọn lý do, ghi lượt xem, kiểm soát CSV.','Excel chưa triển khai. Cần kiểm soát tải tệp và che dữ liệu từ máy chủ.'],
 ['Đơn hàng','Kiểm tra giỏ, giá, tồn, mã trình duyệt, trùng trong 30 giây và duyệt ghi chú riêng.','Cần giao dịch nguyên tử, định danh khách, xác nhận ngưỡng 8 bánh hoặc 1 triệu đồng.'],
 ['Thanh toán','So khớp số tiền, chặn trùng, duyệt hoàn toàn phần qua hai tài khoản mẫu.','Cần cổng thanh toán, máy chủ và quy định hoàn. Chưa có hoàn một phần.'],
 ['KiotViet','Thử kết nối, lệch tồn, dừng và chống ghi trùng theo mã đơn.','Không đồng bộ dữ liệu thật. Cần máy chủ và KiotViet.'],
 ['Marketing','Thử trần chi, một voucher mỗi đơn, không cộng dồn và hoa hồng dự kiến.','Chưa áp dụng ưu đãi tại giỏ. Cần xác nhận hạn mức, quy tắc hồi tố và đối soát Affiliate.'],
 ['Nhật ký','Ghi sự kiện và thay đổi tại trình duyệt, chỉ xem từ giao diện.','Chưa chống sửa đổi, chưa bao phủ mọi lượt đọc. Cần kho log độc lập và quy tắc lưu.'],
 ['Sao lưu','Sao lưu thủ công và phục hồi một phần cấu hình.','Lịch chỉ mô phỏng. Cần bản sao ngoài hệ thống, mã hóa và diễn tập phục hồi đầy đủ.'],
 ['Hạ tầng','Danh sách 9 mục và trạng thái tự đánh dấu.','Chưa cấu hình hay đánh giá hạ tầng thật. Cần đội vận hành và nhà cung cấp.'],
 ['Quyền riêng tư','Liên kết lựa chọn M03/M09, tiếp nhận và duyệt yêu cầu mẫu.','Chưa xóa hay sửa tự động. Cần kiểm tra danh tính, chính sách lưu và phạm vi xử lý.'],
 ['Chatbot','Kịch bản cho phép xem bánh, xác nhận trước khi sang tiệm và chuyển tuyến mẫu.','Chưa có AI hay hệ thống hỗ trợ thật. Cần cổng phân quyền công cụ phía máy chủ.']
 ];
 return panel('Kết quả kiểm tra bản demo','Kiểm thử bằng dữ liệu giả lập. Không phải chứng nhận bảo mật.',row('Đã chạy trên trình duyệt','Đăng nhập hai bước, truy cập M01–M09, ma trận, phiếu hoàn và nhật ký. BOD duyệt phiếu hoàn mẫu, sáu ý định chatbot vượt quyền bị từ chối. Kiểm tra bố cục qua khung 375 px và 768 px.')+row('Kiểm thử nghiệp vụ tự động','Phạm vi 13 vai trò, thu hồi phiên, quyền hủy, trùng đơn, tự duyệt, chênh tiền, voucher, đồng bộ, sao lưu và quyền riêng tư.')+row('Chưa kiểm tra','Thiết bị vật lý, truy cập đồng thời trên máy chủ, kiểm thử xâm nhập và phục hồi thảm họa.'))+panel('Phạm vi kiến trúc M00–M20','Website tĩnh, trạng thái cùng trình duyệt. Các quyền chỉ mô phỏng, không có ranh giới tin cậy phía máy chủ. Không dùng dữ liệu thật.',row('M00 · Lớp kiểm soát dùng chung','Áp dụng cho các trang hiện hữu. Chưa có phân hệ M00 độc lập.')+row('M01–M03 · Khách hàng','Giữ luồng mua công khai trong demo, tách phiên quản trị và đơn theo trình duyệt.')+row('M04–M06 · Vận hành','Tài khoản mẫu, quyền cửa hàng, truy cập chi tiết, nhật ký, công tắc nhận đơn.')+row('M07–M09 · Báo cáo, Marketing và CRM','Quyền xem, xuất CSV, ngân sách và đồng ý nhận tin.')+row('M10 · KiotViet mẫu','Ghép mã và chuyển đơn theo quyền S06. M05 kiểm tra tồn và giá. S08 lưu thao tác.')+row('M11 · Khuyến mãi O2O','Mã theo kênh và chi nhánh, giữ ngân sách S07, đổi tại quầy M04 và ghi nhận trên M03.')+row('M12 · Thành viên','Điểm từ đơn đã hoàn tất sau ưu đãi. Đổi điểm theo người đặt, xác nhận giao dịch tại quầy và kiểm tra đồng ý nhận tin.')+row('M13–M20 · Chưa triển khai','Mặc định không cấp quyền. Trước khi bật từng module cần định nghĩa hành động, phạm vi dữ liệu, kiểm tra máy chủ, nhật ký, khôi phục và kiểm thử từ chối.'))+lines.map(([name,done,todo],i)=>panel('S'+String(i+1).padStart(2,'0')+' · '+name,'Đã triển khai trong demo',esc(done)+'<p class="tip">'+esc(todo)+'</p>')).join('')
}
function bot(intent,names){
 if(intent==='cake')return names.map(esc).join(' · ');
 if(intent==='buy')return 'Bạn muốn chuyển đến tiệm để tự chọn và xác nhận đơn mẫu? '+button('go','Tôi xác nhận');
 return 'Yêu cầu vượt quyền của trợ lý. '+button('handoff','Chuyển nhân viên mẫu')
}
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b)return;
 const a=b.dataset.do,id=b.dataset.id||'',field=b.dataset.field;
 try{
  if(a==='forgot'){const user=el('account').value;if(!enabled(user))return fail(user);return login('reset',user)}
  if(a==='back')return login();
  if(!g.active())return login();
  if(a==='out'){g.audit('Đăng xuất','Phiên hiện tại');g.logout();return location.replace('security.html')}
  if(a==='warn'){g.put('devices',g.devices().map(x=>x.id===g.session()?{...x,until:Date.now()+110000}:x));return note('Đang thử cảnh báo hết phiên…')}
  if(a==='bot'){el('reply').innerHTML='<div class="tip">'+bot(el('intent').value,products.map(p=>p.name))+'</div>';return}
  if(a==='go')return location.assign('./');
  if(a==='handoff'){el('reply').textContent='Đã chuyển đến hàng chờ mô phỏng. Không gửi thông báo.';g.audit('Chuyển tuyến chatbot','CSKH');return}
  const target=id.startsWith('@')?el(id.slice(1)).value:id,value=field?el(field).value:'';
  pending={a,target,value,user:g.active().id,rev:localStorage.getItem('9s.security.ops'),stop:g.paused()};
  el('question').textContent=b.textContent+'?';el('explain').textContent=(b.closest('.item')?.querySelector('b')?.textContent||target||'9 Sạch')+' · '+(value?value+' · ':'')+'Chỉ tác động đến bản mẫu trên trình duyệt này.';
  el('reason').value='';box.returnValue='';box.showModal()
 }catch(err){note(err.message)}
});
box.onclose=()=>{
 if(box.returnValue!=='yes'||!pending||!el('reason').value)return;
 const {a,target,value,user,rev,stop}=pending;pending=null;
 try{
  if(g.active()?.id!==user||rev!==localStorage.getItem('9s.security.ops')||stop!==g.paused())throw Error('Dữ liệu vừa thay đổi. Kiểm tra lại trước khi xác nhận.');
  if(a==='all'){g.audit('Thu hồi mọi phiên',user);g.logout(true);return location.replace('security.html')}
  if(a==='remove'){g.put('devices',g.devices().filter(x=>x.user!==user||x.id!==target));g.audit('Thu hồi phiên',user);note('Đã thu hồi.')}
  else note(c.act(a,target,value,el('reason').value))
 }catch(err){note(err.message)}
 draw()
};
window.addEventListener('hashchange',()=>{box.close();draw();window.scrollTo(0,0)});
window.addEventListener('storage',e=>{if(g.active()&&!box.open&&['9s.security.ops','9s.security.devices','9s.security.locked',orderService.key].includes(e.key))draw()});
try{draw();if(new URLSearchParams(location.search).has('denied'))note('Vai trò này không được phép mở trang vừa chọn.')}catch{root.textContent='Không đọc được dữ liệu bảo mật mẫu. Hãy kiểm tra quyền lưu trên trình duyệt.'}
})();
