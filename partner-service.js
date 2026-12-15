// Local model: franchisee collects online sales, HQ invoices service less campaign subsidy.
const network17={
 key:'9sach.demo.m17.v1',
 enabled(){return config.modules.M17&&gov.on('M17')},
 scope(){guard.need('report');if(!this.enabled())throw Error('M17 đang tắt.');return gov.scope('report')},
 shop(id){const s=this.scope().find(x=>x.id===id);if(!s)throw Error('Ngoài phạm vi quản lý.');return s},
 terms(id){
  const s=gov.read().shops.find(x=>x.id===id)
  if(!s||!this.enabled())throw Error('Chi nhánh không khả dụng.')
  const p=s.contract?.type===s.type?s.contract:null
  return {type:s.type,fee:s.type==='company'?0:p?.fee??5,share:s.type==='company'?100:p?.share??50,join:p?.join??true}
 },
 configure(p,revision){
  guard.check();const s=this.shop(p.id)
  if(!gov.owner())throw Error('Chỉ chủ hệ thống được sửa chính sách.')
  if(s.type==='company'){p.fee=0;p.share=100}
  if(p.scope==='group'&&gov.read().shops.some(x=>x.type===s.type&&!x.locked&&!gov.can('report',x.id)))throw Error('Ngoài phạm vi.')
  return gov.commit('contract',p,revision)
 },
 read(){return JSON.parse(localStorage.getItem(this.key)||'{}')},
 sample(s){
  const idx=gov.base.findIndex(b=>b.id===s.id)
  if(idx<0)return []
  const terms={type:s.type,fee:s.type==='partner'?5:0,share:s.type==='partner'?50:100,join:true}
  return Array.from({length:4+idx%5},(_,i)=>{
   const discount=i%2?0:20000
   return {branch:s.id,code:'MH17-'+(idx+1)+'-'+(i+1),terms,subtotal:159000+10000*((idx+i)%4)-discount,promo:{discount},events:[1,2,3,4,5],cancelled:i===2&&idx%3===0,late:i===1&&idx%2===1}
  })
 },
 ledger(sample,branch=''){
  const shops=branch?[this.shop(branch)]:this.scope(),allow=new Set(shops.map(s=>s.id)),d=this.read()
  const orders=sample?shops.flatMap(s=>this.sample(s)):orderService.read().filter(o=>!o.fixture&&!o.pos&&allow.has(o.branch))
  const ops=guard.business()
  return orders.map(o=>{
   const terms=o.terms,partner=terms?.type==='partner',discount=o.promo?.discount||0
   const fee=terms?Math.floor(o.subtotal*terms.fee/100):0,hq=terms?Math.round(discount*terms.share/100):0
   const refund=!sample&&ops.transactions.some(x=>x.code===o.code&&x.status==='Đã hoàn mẫu')
   const pending=!sample&&ops.requests.some(x=>x.kind==='Hoàn tiền'&&x.status==='Chờ duyệt'&&x.code===o.code)
   const done=!refund&&!o.cancelled&&o.events.length===5
   const late=done&&(sample?o.late:o.events[4]>Date.parse(o.date+'T'+o.time+':00+07:00'))
   const key=o.branch+'|'+o.code,record=d[key],paid=record?.stage==='Đã ghi nhận'
   const stage=refund?(paid?'Cần đảo khoản':'Đã hoàn tiền'):o.cancelled?'Đã hủy':!done?'Đang xử lý':!terms?'Thiếu điều khoản':!partner?'Nội bộ':pending?'Chờ hoàn tiền':record?.stage||'Chờ đối soát'
   return {branch:o.branch,code:o.code,key,stage,done,late,net:done?o.subtotal:0,fee:done?fee:0,hq:done?hq:0,local:done&&terms?discount-hq:0,
    due:refund&&paid?-record.value:partner&&done&&!pending&&!paid?fee-hq:0,value:fee-hq,rate:terms?.fee,share:terms?.share}
  })
 },
 summary(rows){
  const sum=k=>rows.reduce((n,r)=>n+r[k],0),done=rows.filter(x=>x.done).length
  return {done,late:rows.filter(x=>x.late).length,cancel:rows.filter(x=>x.stage==='Đã hủy').length,net:sum('net'),fee:sum('fee'),hq:sum('hq'),local:sum('local'),due:sum('due')}
 },
 actions:{'Chờ đối soát':['pay','Đã đối soát'],'Đã đối soát':['approve','Đã duyệt'],'Đã duyệt':['pay','Đã ghi nhận'],'Cần đảo khoản':['approve','Đã đảo khoản']},
 change(sample,b,code,expected){
  guard.check()
  const s=this.shop(b),r=this.ledger(sample,b).find(x=>x.code===code),a=this.actions[expected]
  if(s.locked||!r||r.stage!==expected||!Array.isArray(a))throw Error('Trạng thái đã thay đổi hoặc cửa hàng bị khóa.')
  guard.need(a[0])
  const d=this.read()
  d[r.key]={stage:a[1],value:r.value,at:Date.now()}
  this.save(d);guard.audit('M17 · '+(sample?'Minh họa':'Đơn web'),code,expected,a[1],'Đối soát mẫu '+r.due+' ₫',b,'Thành công',a[0]==='approve'?guard.active().id:'')
 },
 save(d){localStorage.setItem(this.key,JSON.stringify(d))}
}
