// Only preset IDs and simulated order details are stored. No external requests.
const orderConfig={
 rejectReasons:['Không đủ bánh','Không kịp giờ nhận','Không thể giao đến khu vực này','Cửa hàng tạm ngưng phục vụ','Đã nhận hàng hoàn sau khi giao thất bại'],
 cancelAt:[0],
 buyers:['Khách mẫu A · 09xx xxx 01A','Khách mẫu B · 09xx xxx 02B'],
 recipients:['Người nhận mẫu C · 09xx xxx 03C','Người nhận mẫu D · 09xx xxx 04D'],
 addresses:['Điểm giao mẫu 01 · Sảnh chính','Điểm giao mẫu 02 · Cổng trước'],
 notes:['Không có ghi chú','Thêm nến sinh nhật','Kèm dao và đĩa giấy','Đóng gói riêng từng bánh'],
 wishes:['Không kèm thiệp','Chúc mừng sinh nhật!','Cảm ơn bạn thật nhiều!','Gửi bạn một ngày ngọt ngào!','Cả nhà mình cùng ăn bánh nha!'],
 payments:['Thanh toán khi nhận bánh','Chuyển khoản mô phỏng'],
 reasons:['Muốn đổi thời gian nhận','Muốn đổi sản phẩm','Đặt nhầm','Không còn nhu cầu']
};
const orderService={
 key:'9sach.demo.m03.v1',
 read(){
   const rows=JSON.parse(localStorage.getItem(this.key)||'[]');
   if(!Array.isArray(rows)||rows.some(o=>!o||!/^DEMO-[0-9A-F]{10}$/.test(o.code)||!Array.isArray(o.events)||!Array.isArray(o.lines)||!o.fields))throw Error('storage');
   return rows
 },
 write(rows){localStorage.setItem(this.key,JSON.stringify(rows))},
 customerRows(){return typeof guard==='undefined'?this.read():this.read().filter(guard.mine)},
 steps(mode){return ['Chờ xác nhận','Đã xác nhận','Đang chuẩn bị',mode==='delivery'?'Đang giao':'Sẵn sàng nhận bánh',mode==='delivery'?'Đã giao':'Đã nhận bánh']},
 status(o){return o.returned?'Đã hoàn hàng':o.failed?'Giao thất bại':o.cancelled?.by==='store'?'Đã từ chối':o.cancelled?'Đã hủy':this.steps(o.mode)[o.events.length-1]},
 canCancel(o){return !o.cancelled&&orderConfig.cancelAt.includes(o.events.length-1)&&o.events.length<this.steps(o.mode).length},
 snapshot(c){
   const q=cartService.quote(c);
   const shop=service.stores().find(b=>b.id===c.branch);
   if(!shop||!gov.accepting(c.branch)||!gov.on('M03')||!q.valid)return null;
   return {...(typeof network17!=='undefined'&&network17.enabled()?{terms:network17.terms(shop.id)}:{}),...(q.route?{route:q.route}:{}),branch:c.branch,shop:shop.name,mode:c.mode,date:c.date,time:c.time,
     region:c.mode==='delivery'?cartService.rules.get(c.branch).zones.find(z=>z.id===c.zone)?.name:'',
     lines:q.deal?.items??q.lines.map(({id,name,qty,price,size})=>({id,name,qty,price,size})),
     ...(q.deal?{promo:q.deal.promo,gross:q.deal.gross}:{}),subtotal:q.deal?.net??q.subtotal,fee:q.fee,total:q.total}
 },
 create(c,draft){
   const snap=this.snapshot(c);
   if(!snap||JSON.stringify(snap)!==JSON.stringify(draft.snap)||JSON.stringify(this.snapshot(cartService.load(c.branch)))!==JSON.stringify(snap))throw Error('changed');
   if(!draft.consent)throw Error('consent');
   if(snap.route&&draft.addresses!==snap.route.point)throw Error('changed');
   const fields={};
   const keys=['buyers','notes','payments'];
   if(draft.gift)keys.push('recipients','wishes');
   if(c.mode==='delivery')keys.push('addresses');
   for(const k of keys){
     if(!Number.isInteger(draft[k])||!orderConfig[k][draft[k]])throw Error('invalid');
     fields[k]=draft[k]
   }
   const rows=this.read();
   const code='DEMO-'+Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
   if(rows.some(o=>o.code===code))throw Error('duplicate');
   const now=Date.now();
   const o={...snap,trackStock:!!config.modules.M05,code,fields,gift:!!draft.gift,consentAt:now,marketing:!!draft.marketing,events:[now]};
   if(typeof journey!=='undefined'&&journey.active())o.visit=journey.active();
   if(typeof guard!=='undefined'){
    o.browser=guard.id();
    if(rows.some(r=>guard.mine(r)&&!r.cancelled&&now-r.events[0]<30000&&r.branch===o.branch&&r.fields.buyers===fields.buyers&&r.mode===o.mode&&JSON.stringify(r.lines)===JSON.stringify(o.lines))){
     guard.audit('Chặn đơn trùng','Giỏ hàng','—','—','Trùng trong 30 giây',o.branch,'Từ chối');throw Error('duplicate')
    }
   }
   if(typeof loyalty!=='undefined')loyalty.attach(o);
   if(typeof aff!=='undefined')aff.attach(o);
   if(typeof baker!=='undefined')baker.attach(o,c);
   if(o.promo?.use==='counter')o.promo.pin=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
   this.write([o,...rows]);
   if(!cartService.save(cartService.empty(c.branch))){this.write(rows);throw Error('storage')}
   if(typeof guard!=='undefined')guard.audit('Tạo đơn',o.code,'—',this.status(o),guard.hold(o)?'Chờ rà soát':'Giá và tồn đã kiểm tra',o.branch);
   if(o.promo)guard.audit('M11 · Giữ ưu đãi',o.code,'—',o.promo.code+' · '+o.promo.discount,'Đơn web',o.branch);
   return o
 },
 update(code,version,reason=null){
   const rows=this.read(),o=rows.find(o=>o.code===code);
   if(!o||o.failed||o.events.length!==version||o.cancelled||version>=this.steps(o.mode).length)throw Error('stale');
   const before=this.status(o);
   if(typeof guard!=='undefined'){
    if(!guard.mine(o))guard.deny('Truy cập đơn',code);
    if(reason===null){guard.process(o);if(version===4&&o.promo?.use==='counter'&&!o.promo.redeemed)throw Error('counter')}
   }
   if(reason===null&&!gov.owner())throw Error('stale');
   if(reason!==null){
     if(!this.canCancel(o)||!Number.isInteger(reason)||!orderConfig.reasons[reason])throw Error('stale');
     o.cancelled={reason,at:Date.now()}
   }else o.events.push(Date.now());
   this.write(rows);if(typeof guard!=="undefined")guard.audit("Cập nhật đơn",o.code,before,this.status(o),orderConfig.reasons[reason]||"Thử tiến trình",o.branch);return o
 }
};
