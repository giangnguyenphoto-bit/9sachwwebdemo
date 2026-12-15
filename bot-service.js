const baker={
 key:'9sach.demo.m15.v1',
 enabled(){return config.modules.M15&&gov.on('M15')},
 read(){return JSON.parse(localStorage.getItem(this.key)||'null')||{sessions:[],tickets:[]}},
 save(d){localStorage.setItem(this.key,JSON.stringify(d))},
 need(){if(!this.enabled())throw Error('Trợ lý đang tắt.')},
 ask(input,branch){
  this.need()
  const norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim()
  const s=norm(input).replace(/(\d)[.,](\d{3})/g,'$1$2')
  if(/admin|quan tri|mat khau|otp|api|khach khac|doi gia|sua|giam gia|voucher|hoan tien|thanh toan|chuyen khoan|huy don|xac nhan|tao don|dat ho|dia chi|dien thoai|di ung|thanh phan|nhan vien|cskh|\d{8}/.test(s))return {kind:'help'}
  if(/don hang|tra cuu|don cua/.test(s))return {kind:'orders'}
  const shops=service.stores().filter(b=>gov.accepting(b.id)),near=shops.filter(b=>s.includes(norm(b.area||b.name))||s.includes(norm(b.name)))
  if(near.length||/cua hang|chi nhanh|gan toi|diem ban/.test(s))return {kind:'shops',shops:near.length?near:shops}
  const number=s.replace(/\d+\s*(vi|nguoi|banh|hop|cai)/g,'').match(/(\d+)\s*(k|nghin|ngan|trieu|đ|vnd|₫)?/),budget=number?+number[1]*(number[2]==='trieu'?1e6:['k','nghin','ngan'].includes(number[2])?1000:1):Infinity
  const flavor=s.includes('4 vi')?'mini':['la dua','khoai mon','matcha','dau','chocolate','hanh nhan','truyen thong','mini'].find(x=>s.includes(x))
  if(!flavor&&!number&&!/banh|sau rieng|gia dinh|tang|bieu|sinh nhat|combo|goi y|ton kho|con gi/.test(s))return {kind:'help'}
  const score=p=>/sinh nhat|tang|bieu/.test(s)?Number(p.type==='Bánh nguyên ổ'):/gia dinh/.test(s)?Number(p.id===9):0
  const rows=shops.some(b=>b.id===branch)?service.catalog(branch).filter(p=>p.enabled!==false&&!p.paused&&p.stock>0&&p.price<=budget&&(!flavor||norm(p.name).includes(flavor))).sort((a,b)=>score(b)-score(a)||a.price-b.price):[]
  const pair=/combo/.test(s)
  return {kind:'cakes',pair,rows:pair?(rows.length>1&&rows[0].price+rows[1].price<=budget?rows.slice(0,2):[]):rows.slice(0,3)}
 },
 start(branch){
  this.need();const d=this.read(),id=guard.uid()
  d.sessions.push({id,branch,at:Date.now(),added:false});this.save(d);return id
 },
 add(c,offers,id){
  this.need();guard.check()
  if(!config.modules.M02||!gov.on('M02')||!gov.accepting(c.branch)||!offers.length)throw Error('Cửa hàng chưa nhận đơn.')
  const next={...c,items:{...c.items}},catalog=service.catalog(c.branch)
  for(const a of offers){
   const p=catalog.find(x=>x.id===a.id)
   if(!p||p.paused||p.enabled===false||p.price!==a.price||p.stock<=(next.items[p.id]||0))throw Error('Giá hoặc tồn kho đã thay đổi. Vui lòng chọn lại.')
   cartService.adjust(next,p.id,1)
  }
  const d=this.read(),session=d.sessions.find(x=>x.id===id&&x.branch===c.branch)
  if(session){session.added=true;this.save(d);next.bot={id,items:offers.map(p=>p.id)}}
  else delete next.bot
  delete next.reminder
  if(!cartService.save(next))throw Error('Không lưu được giỏ.')
  return next
 },
 attach(o,c){
  if(!this.enabled()||!c.bot||!Array.isArray(c.bot.items))return
  const session=this.read().sessions.find(x=>x.id===c.bot.id&&x.branch===c.branch&&x.added&&Date.now()-x.at<1800000)
  if(session&&o.lines.some(l=>c.bot.items.includes(l.id))&&!orderService.read().some(r=>r.bot===session.id))o.bot=session.id
 },
 ticket(branch){
  this.need();guard.check();const d=this.read(),old=d.tickets.find(x=>x.branch===branch&&guard.mine(x)&&!x.done)
  if(old)return old.code
  const t={code:'HT-'+guard.uid().slice(0,8).toUpperCase(),browser:guard.id(),branch,at:Date.now()}
  d.tickets.unshift(t);this.save(d);guard.audit('M15 · Hỗ trợ',t.code,'—','Chờ tiếp nhận','Khách yêu cầu',branch);return t.code
 },
 close(code){
  this.need();guard.need('privacy');guard.check()
  const d=this.read(),t=d.tickets.find(x=>x.code===code&&!x.done)
  if(!t)throw Error('Phiếu đã được tiếp nhận.')
  t.done=true;this.save(d);guard.audit('M15 · Hỗ trợ',code,'Chờ','Tiếp nhận','CSKH mẫu',t.branch)
 },
 stats(branch){
  this.need();guard.need('marketing')
  const sessions=this.read().sessions.filter(x=>!branch||x.branch===branch),refund=guard.business().transactions.filter(x=>x.status==='Đã hoàn mẫu').map(x=>x.code)
  const orders=orderService.read().filter(o=>o.bot&&sessions.some(x=>x.id===o.bot)&&!o.cancelled&&!refund.includes(o.code)),done=orders.filter(o=>o.events.length===5)
  return {n:sessions.length,added:sessions.filter(x=>x.added).length,orders:orders.length,done:done.length,total:done.reduce((n,o)=>n+o.subtotal,0)}
 }
}
