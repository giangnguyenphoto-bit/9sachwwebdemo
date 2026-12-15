const deliveryService={
 key:'9sach.demo.m16.v1',
 names:['Giao hàng mẫu A','Giao hàng mẫu B','Đối tác giao mẫu C','GrabExpress · mô phỏng','Ahamove · mô phỏng'],
 reasons:['Không liên hệ được','Khách hẹn lại','Không tìm thấy điểm giao','Bánh bị hỏng'],
 enabled(){return config.modules.M16&&gov.on('M16')},
 route(branch,point){
  if(!this.enabled()||![0,1].includes(point))return null
  const shop=service.stores().find(s=>s.id===branch)
  if(!shop)return null
  const idx=service.stores().filter(s=>s.area===shop.area).findIndex(s=>s.id===branch)
  const km=+(1.2+Math.abs(idx-point*2)*1.4).toFixed(1),r=inventory.read(branch)
  const zone=km<=r.near?'near':km<=r.far?'far':'outside'
  return {point,km,zone,fee:zone==='near'?r.feeA:zone==='far'?r.feeB:null}
 },
 options(c,point){
  const area=service.stores().find(s=>s.id===c.branch)?.area
  return service.stores().filter(s=>s.area===area&&gov.accepting(s.id)).flatMap(s=>{
   const r=this.route(s.id,point),rules=inventory.rules(s.id)
   if(!r||!rules?.delivery||rules.paused||r.fee===null)return []
   const catalog=service.catalog(s.id)
   if(Object.entries(c.items).some(([id,n])=>!catalog.some(p=>p.id===+id&&p.enabled!==false&&p.stock>=n)))return []
   return [{...s,...r}]
  }).sort((a,b)=>a.fee-b.fee||a.km-b.km)
 },
 need(b){if(!this.enabled()||!gov.can('orders',b))throw Error('Ngoài phạm vi giao hàng.')},
 rows(b){this.need(b);return storeService.list(b).filter(o=>o.mode==='delivery')},
 paused(b,i){return JSON.parse(localStorage.getItem(this.key)||'[]').some(x=>x.b===b&&x.i===i)},
 toggle(b,i){
  this.need(b);guard.need('inventory');guard.check()
  if(!gov.can('inventory',b)||!this.names[i])throw Error('Không thể cập nhật.')
  const list=JSON.parse(localStorage.getItem(this.key)||'[]'),off=this.paused(b,i)
  localStorage.setItem(this.key,JSON.stringify(off?list.filter(x=>x.b!==b||x.i!==i):[...list,{b,i}]))
  guard.audit('M16 · Người giao',this.names[i],off?'Dừng':'Bật',off?'Bật':'Dừng','Cấu hình mẫu',b)
 },
 available(b,i,fixture){
  return Number.isInteger(i)&&!!this.names[i]&&!this.paused(b,i)&&(i>=2||!this.rows(b).some(o=>!!o.fixture===!!fixture&&o.rider===i&&!o.failed&&storeService.stage(o)==='handoff'))
 },
 cost(o){return [12000,12000,18000,22000,20000][o.rider]||0},
 token(o){return o.events.length+'-'+(o.trip||[]).length},
 act(b,code,token,action,value){
  this.need(b);guard.check()
  const all=orderService.read(),o=all.find(x=>x.code===code&&x.branch===b&&x.mode==='delivery')
  if(!o||o.cancelled||this.token(o)!==token||o.events.length>=5)throw Error('Đơn đã thay đổi. Vui lòng tải lại.')
  guard.process(o)
  const n=o.events.length
  if(['accept','prepare','dispatch','delivered'].includes(action))return storeService.process(b,code,n,action,value)
  if(n!==4)throw Error('Chưa bàn giao.')
  const at=Date.now(),before=orderService.status(o)
  if(!o.trip&&o.rider!=null)o.trip=[{at:o.events[3],label:'Bàn giao · '+this.names[o.rider],cost:this.cost(o)}]
  let label
  if(action==='fail'&&!o.failed&&Number.isInteger(value)&&this.reasons[value]){
   o.failed=this.reasons[value];label='Giao thất bại · '+o.failed
  }else if(action==='retry'&&o.failed&&o.failed!==this.reasons[3]&&this.available(b,value,o.fixture)){
   delete o.failed;o.rider=value;label='Giao lại · '+this.names[value]
  }else if(action==='return'&&o.failed){
   o.cancelled={by:'store',at,reason:orderConfig.rejectReasons.length-1};o.returned=true;label='Đã nhận hàng hoàn'
  }else throw Error('Kiểm tra trạng thái và người giao.')
  o.trip=[...(o.trip||[]),{at,label,cost:action==='retry'?this.cost(o):0}]
  orderService.write(all);guard.audit('M16 · Giao hàng',code,before,orderService.status(o),label,b);return o
 },
 report(rows){
  const completed=rows.filter(o=>storeService.stage(o)==='done'),sum=(a,fn)=>a.reduce((n,x)=>n+fn(x),0)
  return {done:completed.length,late:completed.filter(o=>o.events[4]>Date.parse(o.date+'T'+o.time+':00+07:00')).length,
   fee:sum(completed,o=>o.fee),cost:sum(rows,o=>o.trip?.length?sum(o.trip,t=>t.cost):this.cost(o)),returned:rows.filter(o=>o.returned).length}
 }
}
