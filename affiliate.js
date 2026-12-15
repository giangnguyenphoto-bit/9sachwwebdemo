function makeQR(url){
 const qr=new QRLocal(0,0);qr.addData(url);qr.make();
 const n=qr.getModuleCount(),side=n+8;
 let path='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))path+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+side*12+'" height="'+side*12+'" viewBox="0 0 '+side+' '+side+'" shape-rendering="crispEdges" role="img" aria-label="QR chiến dịch"><rect width="100%" height="100%" fill="white"/><path d="'+path+'" fill="#073f30"/></svg>'
}
(()=>{
const $=id=>document.getElementById(id),out=$('result'),cash=n=>n.toLocaleString('vi-VN')+' ₫',esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const shop=id=>esc(branches.find(b=>b.id===id)?.name||id)
const button=(id,a,label)=>'<button data-id="'+id+'" data-act="'+a+'">'+label+'</button>'
const row=(title,desc,end)=>'<div class="item"><div><b>'+title+'</b><small>'+desc+'</small></div><div>'+end+'</div></div>'
let partner='',branch='',mode='',timer
function say(s){$('note').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4000)}
function draw(){
 try{
 const rows=aff.rows(),people=aff.read().people,links=marketing.read().links,view=location.hash||'#list'
 document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash===view?'page':'false'))
 const options=branches.map(b=>'<option value="'+b.id+'">'+shop(b.id)+'</option>').join('')
 if(view==='#care'){
 out.innerHTML='<section class="box"><h2>Đăng ký thay cộng tác viên</h2><form class="fields" id="add"><label>Kênh<select id="channel"><option value="affiliate">Affiliate</option><option value="koc">KOC</option></select></label><label>Hồ sơ mẫu<select id="buyer"><option value="-1">Đối tác ngoài</option><option value="0">Khách mẫu A</option><option value="1">Khách mẫu B</option></select></label><label>Điểm gợi ý<select id="shop">'+options+'</select></label><label>Hoa hồng (%)<input type="number" required min="1" max="20" value="5" id="rate"></label><button class="primary">Đăng ký mẫu</button></form></section><p>Duyệt để tạo QR và liên kết M08. Khi mở liên kết, chọn đồng ý đo lường. Tại quầy, chọn mã trong ví M12. Tỷ lệ mới chỉ áp dụng cho đơn mới.</p><div class="deck">'+people.map(p=>{
 const l=links.find(x=>x.id===p.link),url=l&&marketing.url(l)
 return '<article class="ticket"><h2>'+p.id+'</h2><small>'+shop(p.branch)+' · '+(p.buyer<0?'Đối tác ngoài':'Khách mẫu '+(p.buyer?'B':'A'))+'</small><b>'+p.state+'</b><div><input aria-label="Tỷ lệ '+p.id+'" id="'+p.id+'" type="number" value="'+p.rate+'"> % '+button(p.id,'rate','Lưu tỷ lệ')+'</div>'+(url?button(p.id,'toggle',p.state==='Hoạt động'?'Tạm dừng':'Bật lại')+(l.enabled&&p.state==='Hoạt động'?'<a href="'+esc(url)+'">Mở liên kết thử ↗</a>'+makeQR(url)+'<input readonly aria-label="Liên kết" style="width:100%" value="'+esc(url)+'" onclick="this.select()">':'<small>Liên kết tạm dừng</small>'):button(p.id,'approve','Duyệt đăng ký'))+'</article>'
 }).join('')+'</div>'
 $('add').onsubmit=e=>{e.preventDefault();change(()=>aff.edit('','add',+$('rate').value,$('channel').value,$('shop').value,+$('buyer').value))}
 return
 }
 const list=rows.filter(r=>(!partner||partner===r.id)&&(!branch||branch===r.branch)&&(!mode||mode===(r.pos?'pos':'web')))
 const sum=(a,f)=>cash(a.reduce((n,r)=>n+f(r),0)),net=a=>sum(a,r=>r.net),ok=a=>sum(a,r=>r.state==='Đã duyệt'?r.amount:0)
 const section=(title,body)=>'<section class="box"><h2>'+title+'</h2>'+body+'</section>'
 const group=(key,title)=>section(title,[...new Set(list.map(r=>r[key]))].map(k=>{const a=list.filter(r=>r[key]===k);return row(key==='id'?k:shop(k),a.length+' đơn · '+ok(a)+' đã duyệt',net(a))}).join(''))
 const checks=list.map(r=>row(r.id+' · '+esc(r.code),shop(r.branch)+' · '+(r.pos?'Tại quầy':'Web')+' · '+net([r])+' × '+r.rate+'% · '+r.state,'<b>'+cash(r.amount)+'</b> '+(r.state==='Cần kiểm tra'?button(r.code,'Chờ đối soát','Đã kiểm tra')+button(r.code,'Loại','Loại'):r.state==='Chờ đối soát'?(guard.has('approve')?button(r.code,'Đã duyệt','Duyệt hoa hồng'):'Chờ chủ hệ thống')+button(r.code,'Loại','Loại'):''))).join('')
 out.innerHTML='<div class="filters"><select aria-label="Đối tác" id="partner"><option value="">Mọi đối tác</option>'+people.map(p=>'<option>'+p.id+'</option>').join('')+'</select><select aria-label="Chi nhánh" id="branch"><option value="">Mọi cửa hàng</option>'+options+'</select><select aria-label="Nguồn" id="mode"><option value="">Mọi nguồn</option><option value="web">Web</option><option value="pos">Tại quầy</option></select><button id="clear">Xóa lọc</button></div><div id="metrics">'+[['Doanh thu hoàn tất',net(list)],['Đơn ghi nhận',list.length],['Đã duyệt',ok(list)],['Thu hồi',sum(list,r=>r.state==='Thu hồi'?r.amount:0)]].map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+(list.length?(view==='#rules'?section('Đối soát hoa hồng','<p>Số tiền hiển thị là mức theo tỷ lệ. Chỉ cộng khoản đã duyệt. Kiểm tra đơn từ 1 triệu hoặc 3 đơn cùng hồ sơ và đối tác trong một giờ.</p>'+checks):group('id','Theo đối tác')+group('branch','Theo cửa hàng')):section('Chưa có đơn phù hợp','<a href="#care">Đăng ký và duyệt đối tác →</a><p>Thử đặt bánh qua liên kết có đồng ý đo lường hoặc chọn mã giới thiệu trong ví tại quầy.</p>'))
 $('partner').value=partner;$('branch').value=branch;$('mode').value=mode
 for(const k of ['partner','branch','mode'])$(k).onchange=()=>{partner=$('partner').value;branch=$('branch').value;mode=$('mode').value;draw()}
 $('clear').onclick=()=>{partner=branch=mode='';draw()}
 }catch(e){out.textContent=e.message}
}
function change(fn){try{fn();say('Đã cập nhật dữ liệu mẫu.')}catch(e){say(e.message)}draw()}
out.onclick=e=>{const {act,id}=e.target.dataset;if(act)change(()=>['approve','toggle','rate'].includes(act)?aff.edit(id,act,+$(id).value):aff.decide(id,act))}
window.addEventListener('hashchange',draw);window.addEventListener('storage',e=>{if([aff.key,orderService.key,marketing.key,'9s.security.ops'].includes(e.key))draw()});draw()
})()
