// Local role simulation only. Branch IDs and seed positions are stable across edits.
const gov={
 key:'9sach.demo.m06.v1',logKey:'9sach.demo.m06.audit',
 roles:{owner:'Quản trị viên',manager:'Quản lý chi nhánh',staff:'Nhân viên xử lý đơn'},
 modules:{M01:'Website khách hàng',M02:'Giỏ hàng',M03:'Đặt và theo dõi đơn',M04:'Quản lý đơn tại quầy',M05:'Chỉnh sửa kho và giao hàng',M07:'Báo cáo điều hành',M08:'Marketing và O2O',M09:'CRM và chăm sóc khách hàng',M10:'Đồng bộ KiotViet mẫu',M11:'Khuyến mãi và voucher O2O',M20:'Trung tâm nghiệm thu',M19:'Nội dung website',M18:'Điều hành BOD',M17:'Đối tác nhượng quyền',M16:'Điều phối giao hàng',M15:'Trợ lý chọn bánh',M14:'Marketing tự động',M13:'Affiliate và KOC',M12:'Thành viên và tích điểm'},
 base:branches.map((b,i)=>({...b,type:i<9?'company':'partner',locked:false,priceLocal:false})),
 initial(){
  const b=this.base[0]?.id;
  return {revision:0,actor:'ROOT',open:true,shops:this.base.map(b=>({...b})),prices:{},modules:{M01:true,M02:true,M03:true,M04:true,M05:true,M07:true,M08:true,M09:true,M10:true,M11:true,M12:true,M13:true,M14:true,M15:true,M16:true,M17:true,M18:true,M19:true,M20:true},
   users:[{id:'ROOT',name:'Quản trị mẫu',role:'owner',enabled:true,shops:[]},
    {id:'NV01',name:'Quản lý mẫu 01',role:'manager',enabled:true,shops:b?[b]:[]},
    {id:'NV02',name:'Nhân viên mẫu 02',role:'staff',enabled:true,shops:b?[b]:[]}]}
 },
 read(){
  if(!config.modules.M06)return {...this.initial(),shops:branches.map(b=>({...b,locked:false}))};
  try{
   const raw=localStorage.getItem(this.key);
   if(!raw)return this.initial();
   const state=JSON.parse(raw);
   if(!Array.isArray(state.shops)||!Array.isArray(state.users)||!state.modules||!state.prices||
     !state.shops.every(s=>this.valid(s.name)&&this.valid(s.area)&&this.valid(s.id)))throw Error();
   if(state.modules.M20===undefined)state.modules.M20=true;
   if(state.modules.M19===undefined)state.modules.M19=true;
   if(state.modules.M18===undefined)state.modules.M18=true;
   if(state.modules.M17===undefined)state.modules.M17=true;
   if(state.modules.M16===undefined)state.modules.M16=true;
   if(state.modules.M15===undefined)state.modules.M15=true;
   if(state.modules.M14===undefined)state.modules.M14=true;
   if(state.modules.M13===undefined)state.modules.M13=true;
   if(state.modules.M12===undefined)state.modules.M12=true;
   if(state.modules.M11===undefined)state.modules.M11=true;
   if(state.modules.M10===undefined)state.modules.M10=true;
   if(state.modules.M09===undefined)state.modules.M09=true;
   if(state.modules.M08===undefined)state.modules.M08=true;
   if(state.modules.M07===undefined)state.modules.M07=true;
   return state
  }catch{return {...this.initial(),actor:'',open:false,broken:true}}
 },
 valid(s){return typeof s==='string'&&s.trim().length>0&&s.length<=55&&/^[\p{L}\p{M}\d .·_()–-]+$/u.test(s)},
 user(s=this.read()){if(typeof document!=="undefined"&&document.documentElement)return undefined;return s.users.find(u=>u.id===s.actor&&u.enabled)},
 owner(s=this.read()){return this.user(s)?.role==='owner'},
 can(action,id,s=this.read()){
  const u=this.user(s),b=s.shops.find(x=>x.id===id);
  if(!u||!b)return false;
  if(action==='crm')return !!config.modules.M09&&s.modules.M09&&(this.owner(s)||u.role==='manager'&&!b.locked&&u.shops.includes(id));
  if(action==='report')return !!config.modules.M07&&s.modules.M07&&(this.owner(s)||u.role==='manager'&&!b.locked&&u.shops.includes(id));
  if(action==='orders'&&!s.modules.M04||['inventory','price'].includes(action)&&!s.modules.M05)return false;
  if(action==='price'&&b.locked)return false;
  if(this.owner(s))return action==='orders'||!b.locked;
  if(b.locked||!u.shops.includes(id))return false;
  return action==='orders'||(u.role==='manager'&&(action==='inventory'||action==='price'&&b.priceLocal))
 },
 scope(action){const s=this.read();return s.shops.filter(b=>this.can(action,b.id,s))},
 accepting(id,s=this.read()){const b=s.shops.find(b=>b.id===id);return !!(s.open&&b&&!b.locked)},
 on(k){return this.read().modules[k]!==false},
 audit(){
  try{const a=JSON.parse(localStorage.getItem(this.logKey)||'[]');return Array.isArray(a)?a:[]}catch{return []}
 },
 log(action,subject,branch='',person=this.user()){
  if(!config.modules.M06)return;
  try{
   const entry={time:Date.now(),actor:person?.name||'Hệ thống',role:person?.role||'',action,subject,branch};
   localStorage.setItem(this.logKey,JSON.stringify([entry,...this.audit()].slice(0,500)))
  }catch{if(typeof window!=='undefined'&&window.alert)window.alert('Không lưu được nhật ký mẫu trên thiết bị này.')}
 },
 commit(action,p,revision){
  const s=this.read(),person=this.user(s);
  if(s.broken||!person||action!=='switch'&&!this.owner(s))throw Error('Bạn không có quyền thực hiện thao tác này.');
  if(revision!==s.revision)throw Error('Cấu hình vừa thay đổi. Tải lại trang trước khi lưu.');
  let title='',subject='',branch='';
  if(action==='switch'){
   const user=s.users.find(u=>u.id===p.id&&u.enabled);
   if(!user)throw Error('Tài khoản mẫu không hoạt động.');
   s.actor=user.id;title='Chuyển vai trò mẫu';subject=user.name
  }else if(action==='shop'){
   const old=s.shops.find(b=>b.id===p.id);
   if((p.id&&!old)||!this.valid(p.name)||!this.valid(p.area)||!['company','partner'].includes(p.type))throw Error('Kiểm tra tên và khu vực. Chỉ nhập chữ, số và dấu phân cách đơn giản.');
   if(s.shops.some(b=>b.id!==p.id&&b.name.toLowerCase()===p.name.trim().toLowerCase()))throw Error('Tên chi nhánh đã tồn tại.');
   const item={id:old?.id||'CN-'+(s.shops.length+1),name:p.name.trim(),area:p.area.trim(),type:p.type,locked:!!p.locked,priceLocal:!!p.priceLocal};
   if(old){if(old.type!==item.type)Object.assign(old,{partnerAccess:false,contract:null});Object.assign(old,item)}else s.shops.push(item);
   title=old?'Cập nhật chi nhánh':'Thêm chi nhánh';branch=item.id;subject=item.name+' · '+(item.type==='company'?'Công ty':'Nhượng quyền')+' · '+(item.locked?'Đã khóa':'Hoạt động')+(item.priceLocal?' · Cho sửa giá':' · Khóa sửa giá')
  }else if(action==='partnerAccess'){
   const b=s.shops.find(x=>x.id===p.id)
   if(!b||b.type!=='partner'||!config.modules.M17||!s.modules.M17||typeof p.allow!=='boolean'||b.locked&&p.allow)throw Error('Không thể đổi quyền.')
   b.partnerAccess=p.allow;branch=b.id;title='M17 · Tài khoản đối tác';subject=b.name+(p.allow?' · Cấp quyền':' · Thu hồi')
  }else if(action==='contract'){
   const b=s.shops.find(x=>x.id===p.id)
   if(!b||!config.modules.M17||!s.modules.M17||b.locked||!Number.isInteger(p.fee)||p.fee<0||p.fee>100||!Number.isInteger(p.share)||p.share<0||p.share>100||typeof p.join!=='boolean'||typeof p.local!=='boolean'||!['one','group'].includes(p.scope))throw Error('Kiểm tra cửa hàng và tỷ lệ nguyên từ 0 đến 100%.')
   b.contract={fee:p.fee,share:p.share,join:p.join,type:b.type}
   for(const shop of s.shops)if(shop.id===b.id||p.scope==='group'&&!shop.locked&&shop.type===b.type)shop.priceLocal=p.local
   title='M17 · Điều khoản và quyền giá';subject=b.name+' · '+p.scope+' · '+(p.local?'Cho phép sửa':'Khóa giá');branch=b.id
  }else if(action==='user'){
   const old=s.users.find(u=>u.id===p.id);
   if((p.id&&!old)||old?.role==='owner'||!this.valid(p.name)||!['manager','staff'].includes(p.role)||!Array.isArray(p.shops)||!p.shops.length||p.shops.some(id=>!s.shops.some(b=>b.id===id)))throw Error('Cần tên mẫu, chức vụ và ít nhất một chi nhánh hợp lệ.');
   if(s.users.some(u=>u.id!==p.id&&u.name.toLowerCase()===p.name.trim().toLowerCase()))throw Error('Tên mẫu đã được sử dụng.');
   const user={id:old?.id||'NV'+String(s.users.length).padStart(2,'0'),name:p.name.trim(),role:p.role,shops:[...new Set(p.shops)],enabled:!!p.enabled};
   if(old)Object.assign(old,user);else s.users.push(user);
   title=old?'Cập nhật tài khoản':'Thêm tài khoản';subject=user.name+' · '+this.roles[user.role]+' · '+user.shops.length+' chi nhánh · '+(user.enabled?'Hoạt động':'Đã khóa')
  }else if(action==='price'){
   const product=products.find(x=>x.id===p.id);
   if(!product||p.value!==null&&(!Number.isInteger(p.value)||p.value<1||p.value>100000000))throw Error('Giá phải là số nguyên từ 1 đến 100.000.000 ₫.');
   if(p.value===null)delete s.prices[p.id];else s.prices[p.id]=p.value;
   title='Chính sách giá';subject=product.name+' · '+(p.value===null?'Theo chi nhánh':p.value.toLocaleString('vi-VN')+' ₫ toàn hệ thống')
  }else if(action==='system'){
   if(!Object.keys(this.modules).every(k=>typeof p.modules?.[k]==='boolean'))throw Error('Cấu hình không hợp lệ.');
   if(p.modules.M02&&!p.modules.M01||p.modules.M03&&!p.modules.M02)throw Error('Cần bật website trước giỏ hàng và bật giỏ hàng trước đặt đơn.');
   s.modules=p.modules;s.open=!!p.open;title='Cấu hình hệ thống';subject=(s.open?'Nhận đơn':'Dừng nhận đơn')+' · Đang bật '+(Object.keys(this.modules).filter(k=>s.modules[k]).join(', ')||'không có phân hệ')
  }else throw Error('Thao tác không hợp lệ.');
  s.revision++;localStorage.setItem(this.key,JSON.stringify(s));this.apply(s);this.initialRevision=s.revision;this.log(title,subject,branch,person);return s
 },
 apply(s){
  branches.splice(0,branches.length,...s.shops.map(b=>({...b})));
  for(const k of ['M01','M02','M03','M04'])config.modules[k]=this.flags[k]&&s.modules[k]
 },
 flags:{...config.modules}
};
if(config.modules.M06){
 gov.apply(gov.read());
 if(typeof window!=='undefined'&&window.addEventListener){
  window.addEventListener('storage',e=>{if(e.key===gov.key)location.reload()});
  window.addEventListener('pageshow',e=>{if(e.persisted&&gov.read().revision!==gov.initialRevision)location.reload()});
  gov.initialRevision=gov.read().revision
 }
}
gov.identity=function(el){
 if(!config.modules.M06)return;
 const u=this.user();
 el.hidden=false;
 el.innerHTML='<span>'+(u?this.roles[u.role]+' · '+u.name:'Tài khoản tạm khóa')+'</span><a href="admin.html">Quản trị tổng ↗</a>'
};
