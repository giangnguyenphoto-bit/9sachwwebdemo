// Local stand-in for a POS adapter. Counts are supply before web reservations.
const kiotAdapter={
 stores(){return branches.map((b,i)=>({id:'KV-'+String(i+1).padStart(3,'0'),label:b.name,site:b.id}))},
 catalog(remote){
  const ref=this.stores().find(x=>x.id===remote);
  if(!ref)throw Error('Cần ghép cửa hàng trước.');
  return service.baseCatalog(ref.site).map((p,i)=>({sku:'BANH-'+p.id,id:p.id,name:p.name,price:p.price+(i===0?5000:0),stock:p.stock+(i===1?3:0)}))
 },
 order(o,remote){
  return {code:o.code,remote,status:orderService.status(o),total:o.total,discount:o.promo?.discount||0,fee:o.fee,lines:o.lines.map(l=>({sku:'BANH-'+l.id,qty:l.qty,price:l.price}))}
 }
};
const kiot={
 adapter:kiotAdapter,
 access(){
  guard.need('sync');
  if(!config.modules.M10||!gov.on('M10'))throw Error('M10 đang tắt trong cấu hình quản trị.')
 },
 read(){
  this.access();
  const d=guard.business();
  d.kiot??={maps:{},sent:{},errors:{},revision:0};
  return d
 },
 shop(id){
  const b=gov.read().shops.find(x=>x.id===id);
  if(!b||b.locked)throw Error('Cửa hàng không tồn tại hoặc đã khóa.');
  return b
 },
 ready(d,id){
  this.access();guard.check();this.shop(id);
  if(!d.connected)throw Error('Cần kết nối mẫu trước.');
  if(d.pause)throw Error('Đồng bộ đang tạm dừng.');
  if(d.mismatch)throw Error('Xử lý cảnh báo lệch tồn S06 trước.');
  const remote=d.kiot.maps[id];
  if(!remote)throw Error('Chưa ghép mã cửa hàng.');
  return remote
 },
 version(d,id){return JSON.stringify([d.kiot.revision,d.connected,d.pause,d.mismatch,gov.read().revision,guard.paused(),id])},
 compare(id,d=this.read()){
  this.access();this.shop(id);
  const remote=d.kiot.maps[id],base=inventory.read(id),reserved=inventory.committed(id);
  if(base.error)throw Error('Không đọc được tồn M05.');
  const prices=gov.read().prices;
  const items=this.adapter.catalog(remote).map(p=>{
   const cur=base.items.find(v=>v.id===p.id),used=reserved[p.id]||0;
   if(!cur||p.sku!=='BANH-'+cur.id)throw Error('Mã bánh chưa được ánh xạ.');
   const stock=p.stock-used,locked=prices[p.id]!=null,price=locked?cur.price:p.price;
   return {...p,price,stock,locked,used,supply:p.stock,remotePrice:p.price,oldPrice:cur.price,oldStock:cur.stock,changed:price!==cur.price||cur.stock!==stock}
  });
  if(new Set(items.map(p=>p.id)).size!==items.length)throw Error('Mã sản phẩm nguồn bị trùng.');
  return {items,base,token:JSON.stringify([this.version(d,id),base.version,items])}
 },
 orders(id,d=this.read()){
  this.access();this.shop(id);
  return orderService.read().filter(o=>o.branch===id).map(o=>{
   const old=d.kiot.sent[o.code],legacy=d.synced.includes(o.code)&&!old;
   const payload=this.adapter.order(o,d.kiot.maps[id]);
   const token=JSON.stringify([this.version(d,id),payload,o.events,o.cancelled]);
   let state='Chờ chuyển',blocked=false;
   if(legacy){state='Đã ghi nhận tại S06';blocked=true}
   else if(o.cancelled&&!old){state='Bỏ qua đơn hủy';blocked=true}
   else if(!o.cancelled&&guard.hold(o)){state='Chờ kiểm tra S04';blocked=true}
   else if(old&&old.status===payload.status){state='Đã đồng bộ';blocked=true}
   else if(old)state='Cần cập nhật';
   return {code:o.code,fixture:!!o.fixture,pos:!!o.pos,payload,state,blocked,token,error:d.kiot.errors[o.code]||'',ref:old?.ref}
  })
 },
 change(action,id,option='',token='',selection=[]){
  this.access();
  const d=this.read(),k=d.kiot,remote=k.maps[id],target=action==='send'?option:id;
  let before='—',after='',title={map:'Ghép cửa hàng',apply:'Nhập giá và tồn',send:'Chuyển đơn',reset:'Đặt lại cấu hình'}[action];
  try{
   guard.check();this.shop(id);
   if(action==='map'||action==='reset'){
    if(token!==this.version(d,id))throw Error('Cấu hình đã thay đổi. Tải lại trước khi ghép.');
    if(action==='reset'){guard.need('accounts');option=''}
    if(option&&!this.adapter.stores().some(x=>x.id===option))throw Error('Mã nguồn không tồn tại.');
    if(option&&Object.entries(k.maps).some(([shop,code])=>shop!==id&&code===option))throw Error('Mã KiotViet đã thuộc cửa hàng khác.');
    if(Object.values(k.sent).some(x=>x.branch===id&&option&&x.remote!==option||option&&x.remote===option&&x.branch!==id))throw Error('Không đổi đích của cửa hàng đã có giao dịch. Ghép lại đúng mã cũ.');
    before=remote||'Chưa ghép';after=option||'Chưa ghép';
    if(option)k.maps[id]=option;else delete k.maps[id];
    if(action==='reset')for(const o of this.orders(id,d))delete k.errors[o.code]
   }else if(action==='apply'){
    this.ready(d,id);guard.need('accounts');
    if(!gov.can('inventory',id))throw Error('Cần mở quyền kho M05.');
    const {items,base,token:live}=this.compare(id,d);
    if(live!==token)throw Error('Giá, tồn hoặc đơn đã thay đổi. Xem lại chênh lệch.');
    const chosen=items.filter(p=>selection.includes(p.id)&&p.changed);
    if(!chosen.length||chosen.length!==selection.length||chosen.some(p=>p.stock<0))throw Error('Chọn dòng hợp lệ. Không nhập tồn thấp hơn số đã giữ.');
    const describe=(old)=>chosen.map(p=>p.sku+' '+(old?p.oldPrice:p.price)+' ₫ × '+(old?p.oldStock:p.stock)).join(', ');
    before=describe(true);after=describe(false);
    for(const p of chosen)Object.assign(base.items.find(x=>x.id===p.id),{stock:p.stock,price:p.price});
    inventory.save(id,base,base.version)
   }else if(action==='send'){
    this.ready(d,id);
    const row=this.orders(id,d).find(o=>o.code===option);
    if(!row||row.token!==token)throw Error('Đơn đã thay đổi. Kiểm tra lại trước khi chuyển.');
    if(row.blocked)throw Error(row.state);
    const p=row.payload,old=k.sent[option],catalog=this.adapter.catalog(remote);
    if(!p.lines.length||!p.lines.every(l=>catalog.some(v=>v.sku===l.sku)&&Number.isSafeInteger(l.qty)&&l.qty>0&&Number.isSafeInteger(l.price)&&l.price>0)||!Number.isSafeInteger(p.fee)||p.fee<0||p.lines.reduce((s,l)=>s+l.price*l.qty,p.fee)-p.discount!==p.total)throw Error('Sai mã bánh hoặc tổng tiền. Kiểm tra đơn tại M04.');
    if(old&&(old.branch!==id||old.remote!==remote))throw Error('Sai cửa hàng đã ghép.');
    before=old?.status||'Chưa chuyển';
    const ref=old?.ref||'KV-'+option.slice(5);
    k.sent[option]={...p,ref,branch:id,at:Date.now()};
    if(!old)d.synced.push(option);
    delete k.errors[option];after=ref+' · '+p.status
   }else throw Error('Thao tác không hợp lệ.');
   k.revision++;guard.save(d);guard.audit('M10 · '+title,target,before,after,'Thủ công · '+(k.maps[id]||'Chưa ghép'),id);return after
  }catch(e){
   if(action==='send'&&/^DEMO-[0-9A-F]{10}$/.test(option)&&e.message!=='Đã đồng bộ'&&orderService.read().some(o=>o.code===option&&o.branch===id)){
    k.errors[option]=e.message;guard.save(d)
   }
   guard.audit('M10 · '+(title||'Kiểm tra'),target,before,'Giữ nguyên',e.message,id,'Từ chối');throw e
  }
 }
};
