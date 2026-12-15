const aff={
 key:'9sach.demo.m13.v1',
 enabled(){return config.modules.M13&&gov.on('M13')&&marketing.enabled()},
 read(){return JSON.parse(localStorage.getItem(this.key)||'null')||{people:[],actions:{}}},
 access(){guard.need('marketing');if(!this.enabled())throw Error('Cần bật M13 và M08.')},
 save(d,id,before,after,reason,branch){localStorage.setItem(this.key,JSON.stringify(d));guard.audit('M13 · '+reason,id,before,after,reason,branch)},
 edit(id,act,rate,source,branch,buyer){
  this.access();guard.check();const d=this.read(),p=d.people.find(x=>x.id===id)
  if(!Number.isInteger(rate)||rate<1||rate>20)throw Error('Tỷ lệ mẫu từ 1 đến 20%.')
  if(act==='add'){
   if(!['affiliate','koc'].includes(source)||!branches.some(b=>b.id===branch)||![0,1,-1].includes(buyer))throw Error('Hồ sơ không hợp lệ.')
   if(buyer>=0&&d.people.some(x=>x.buyer===buyer))throw Error('Khách này đã có hồ sơ.')
   const code=(source==='affiliate'?'AFF':'KOC')+'-'+String(d.people.length+1).padStart(3,'0')
   d.people.unshift({id:code,source,branch,buyer,rate,state:'Chờ duyệt'})
   return this.save(d,code,'—','Chờ duyệt '+rate+'%','Đăng ký',branch)
  }
  if(!p)throw Error('Cần tải lại.')
  const old=p.state+' '+p.rate+'%'
  if(act==='approve'&&p.state==='Chờ duyệt'){
   p.link=marketing.edit({campaign:'m13',source:p.source,content:p.id.toLowerCase()+'-'+marketing.uid().slice(0,6),branch:p.branch,budget:0,spend:0,enabled:true},marketing.read().rev).id
   p.state='Hoạt động'
  }else if(act==='rate')p.rate=rate
  else if(act==='toggle'&&p.link){
   const db=marketing.read(),l=db.links.find(x=>x.id===p.link)
   marketing.edit({...l,enabled:p.state==='Tạm dừng'},db.rev)
   p.state=p.state==='Tạm dừng'?'Hoạt động':'Tạm dừng'
  }else throw Error('Trạng thái đã thay đổi.')
  this.save(d,id,old,p.state+' '+p.rate+'%','Cập nhật đối tác',p.branch)
 },
 active(){
  if(!this.enabled())return []
  const links=marketing.read().links
  return this.read().people.filter(p=>p.state==='Hoạt động'&&links.some(l=>l.id===p.link&&l.enabled))
 },
 attach(o,ref){
  if(!ref&&!o.visit)return
  if(!this.enabled())return
  const v=o.visit&&marketing.read().visits.find(x=>x.id===o.visit)
  const p=this.active().find(x=>o.pos?x.id===ref:v&&x.link===v.link)
  if(p)o.aff={id:p.id,rate:p.rate,self:p.buyer===o.fields.buyers}
 },
 rows(){
  this.access()
  const d=this.read(),ops=guard.business(),orders=orderService.read().filter(o=>o.aff&&!o.fixture)
  return orders.map(o=>{
   const {id,rate,self}=o.aff,a=d.actions[o.code],amount=Math.floor(o.subtotal*rate/100)
   const refund=ops.transactions.some(t=>t.code===o.code&&t.status==='Đã hoàn mẫu')
   const pending=ops.requests.some(t=>t.code===o.code&&t.kind==='Hoàn tiền'&&t.status==='Chờ duyệt')
   const risk=guard.hold(o)||o.subtotal>=1000000||orders.filter(r=>!r.cancelled&&r.aff.id===id&&r.fields.buyers===o.fields.buyers&&Math.abs(r.events[0]-o.events[0])<3600000).length>=3
   const done=!o.cancelled&&!refund&&o.events.length===5
   const state=o.cancelled||refund?(a==='Đã duyệt'?'Thu hồi':'Hủy / hoàn'):self?'Tự mua':pending?'Chờ hoàn':!done?'Chờ hoàn tất':a||(risk?'Cần kiểm tra':'Chờ đối soát')
   return {id,rate,amount,state,code:o.code,branch:o.branch,pos:!!o.pos,net:done?o.subtotal:0}
  })
 },
 decide(code,state){
  guard.check();const r=this.rows().find(x=>x.code===code)
  if(!r||!({'Cần kiểm tra':['Chờ đối soát','Loại'],'Chờ đối soát':['Đã duyệt','Loại']}[r.state]||[]).includes(state))throw Error('Đơn chưa đủ điều kiện.')
  if(state==='Đã duyệt')guard.need('approve')
  const d=this.read();d.actions[code]=state;this.save(d,code,r.state,state,'Đối soát '+r.id,r.branch)
 }
}
