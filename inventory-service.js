// M05 local adapter. Stock = recorded supply less new non-cancelled web orders.
// Per-branch writes preserve all other settings. The version includes committed quantities.
const inventory={
 key:'9sach.demo.m05.v1',ordersKey:'9sach.demo.m03.v1',
 active(){return config.modules.M05===true},
 defaults(branch){
  const i=service.stores().findIndex(b=>b.id===branch);
  if(i<0)throw Error('Không tìm thấy cửa hàng.');
  return {accept:true,delivery:true,open:8,close:i%2?20:21,near:2,far:i%2?3:5,feeA:15000,feeB:i%2?20000:25000,
   items:service.baseCatalog(branch).map(p=>({id:p.id,enabled:true,price:p.price,stock:p.stock}))}
 },
 clock(n){return String(Math.floor(n)).padStart(2,'0')+':'+(n%1?'30':'00')},
 validate(branch,v){
  const check=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
  if(!['accept','delivery'].every(k=>typeof v[k]==='boolean'))throw Error('Trạng thái cửa hàng không hợp lệ.');
  if(!check(v.open*2,0,47)||!check(v.close*2,1,48)||v.open>=v.close)throw Error('Giờ đóng phải sau giờ mở trong cùng ngày.');
  if(!check(v.near*10,1,999)||!check(v.far*10,2,1000)||v.far<=v.near)throw Error('Bán kính B phải lớn hơn A. Nhập từ 0,1 đến 100 km, tối đa một chữ số thập phân.');
  if(![v.feeA,v.feeB].every(n=>check(n,0,10000000)))throw Error('Phí giao phải là số nguyên từ 0 đến 10.000.000 ₫.');
  const base=service.baseCatalog(branch);
  if(!Array.isArray(v.items)||v.items.length!==base.length)throw Error('Danh sách bánh đã thay đổi. Hãy tải lại.');
  v.items.forEach((p,i)=>{
   if(p.id!==base[i].id||typeof p.enabled!=='boolean'||!check(p.price,1,100000000)||!check(p.stock,0,999999))throw Error('Kiểm tra giá và số lượng của '+base[i].name+'. Giá phải dương và tồn không được âm.')
  });
  return v
 },
 committed(branch){
  const counts={};
  const rows=JSON.parse(localStorage.getItem(this.ordersKey)||'[]');
  for(const row of rows){
   if(row.branch!==branch||!row.trackStock||row.fixture||(row.cancelled&&!row.returned))continue;
   for(const l of row.lines){
    if(!Number.isSafeInteger(l.qty)||l.qty<=0)throw Error('Tồn kho không hợp lệ.');
    counts[l.id]=(counts[l.id]||0)+l.qty
   }
  }
  return counts
 },
 read(branch){
  const base=this.defaults(branch);
  if(!this.active())return base;
  try{
   const all=JSON.parse(localStorage.getItem(this.key)||'{}');
   if(!all||typeof all!=='object'||Array.isArray(all))throw Error();
   const raw=all[branch]||base;const model=gov.read();
   const used=this.committed(branch);
   const items=raw.items.map(p=>({...p,price:model.prices[p.id]??p.price,stock:Math.max(0,p.stock-(used[p.id]||0))}));
   const version=JSON.stringify([raw,used,model.revision]);
   return this.validate(branch,{...raw,items,version})
  }catch{return {...base,accept:false,error:true}}
 },
 save(branch,data,version){
  if(!gov.can('inventory',branch))throw Error('Không có quyền sửa kho.');
  if(!this.active())throw Error('Phân hệ đang tắt.');
  const current=this.read(branch);
  if(current.error||version!==current.version)throw Error('Dữ liệu đã thay đổi. Tải lại chi nhánh trước khi lưu.');
  this.validate(branch,data);
  const model=gov.read(),allow=gov.can('price',branch,model);
  const updates=data.items.filter((p,i)=>p.price!==current.items[i].price);
  if(updates.some(p=>!allow||model.prices[p.id]!=null))throw Error('Không có quyền thay đổi giá bán.');
  const all=JSON.parse(localStorage.getItem(this.key)||'{}');
  const used=this.committed(branch);
  const {version:unused,...settings}=data;
  const local=all[branch]||this.defaults(branch);
  all[branch]={...settings,items:data.items.map((p,i)=>({...p,price:model.prices[p.id]!=null?local.items[i].price:p.price,stock:p.stock+(used[p.id]||0)}))};
  localStorage.setItem(this.key,JSON.stringify(all));
  if(typeof guard!=='undefined'){const info=({version,...rest})=>JSON.stringify(rest);guard.audit('Cập nhật kho và giao hàng',branch,info(current),info(data),'Cấu hình M05',branch)}
  const changes=data.items.flatMap((p,i)=>{const old=current.items[i],diff=['price','stock','enabled'].filter(k=>p[k]!==old[k]).map(k=>({price:'giá',stock:'tồn',enabled:'bán'})[k]+' '+String(old[k])+' → '+String(p[k]));return diff.length?[products[i].name+' '+diff.join(', ')]:[]});
  gov.log('Lưu cấu hình cửa hàng',changes.join(' · ')||'Giờ nhận, trạng thái hoặc vùng giao',branch)
 },
 reset(branch){
  if(!gov.owner())throw Error('Cần quyền quản trị viên.');
  if(!branch){localStorage.setItem(this.key,'{}');return}
  const all=JSON.parse(localStorage.getItem(this.key)||'{}');
  delete all[branch];localStorage.setItem(this.key,JSON.stringify(all));gov.log('Khôi phục cấu hình','Dữ liệu mẫu',branch)
 },
 catalog(branch){
  const base=service.baseCatalog(branch);if(!base.length)return [];
  const r=this.read(branch);
  return base.map((p,i)=>({...p,...r.items[i],stock:r.items[i].enabled?r.items[i].stock:0,paused:!r.accept||!gov.accepting(branch)}))
 },
 rules(branch){
  if(!service.stores().some(s=>s.id===branch))return;
  const r=this.read(branch);
  const km=n=>n.toLocaleString('vi-VN');
  return {open:r.open,close:r.close,paused:!r.accept||!gov.accepting(branch),delivery:r.delivery,zones:r.delivery?[
   {id:'near',name:'Vùng A · Đến '+km(r.near)+' km',fee:r.feeA},
   {id:'far',name:'Vùng B · Trên '+km(r.near)+' đến '+km(r.far)+' km',fee:r.feeB}]:[]}
 }
};
