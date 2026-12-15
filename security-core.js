// Local demonstration only. No real credentials, no network and no server trust boundary.
const guard=(()=>{
 const roles={content:'Biên tập nội dung',designer:'Thiết kế',owner:'Chủ hệ thống',bod:'BOD',tech:'Admin kỹ thuật',lead:'Trưởng phòng Marketing',marketer:'Nhân viên Marketing',regional:'Quản lý khu vực',manager:'Quản lý cửa hàng',staff:'Nhân viên cửa hàng',support:'CSKH',finance:'Kế toán',partner:'Đối tác nhượng quyền'};
 const labels={release:'Nghiệm thu hệ thống',cms:'Xem CMS',write19:'Soạn nội dung',media19:'Quản lý thư viện',approve19:'Duyệt nội dung',board:'Điều hành BOD',accounts:'Khóa tài khoản',audit:'Nhật ký toàn hệ thống',orders:'Xử lý đơn',inventory:'Quản lý kho',price:'Giá chi nhánh',report:'Báo cáo',crm:'Hồ sơ CRM',marketing:'Quản lý M08',detail:'Mở dữ liệu giao hàng',export:'Xuất CSV / Excel M18',adjust:'Đề nghị điều chỉnh',review:'Duyệt điều chỉnh',pay:'Đối soát • đề nghị hoàn',approve:'Duyệt hoàn tiền',sync:'Tích hợp mẫu',risk:'Kiểm tra gian lận',backup:'Sao lưu',restore:'Phục hồi',infra:'Cấu hình hạ tầng',privacy:'Yêu cầu dữ liệu',stop:'Tạm dừng khẩn cấp'};
 const perms={owner:Object.keys(labels),bod:['release','board','report','audit','approve','review'],tech:['release','sync','backup','infra'],content:['cms','write19'],designer:['cms','media19'],lead:['cms','write19','media19','approve19','marketing','crm','risk'],marketer:['risk','cms','write19'],regional:['report','review'],manager:['orders','inventory','price','report','crm','detail','adjust'],staff:['orders'],support:['privacy','crm'],finance:['board','report','export','pay','adjust'],partner:['report','inventory','orders']};
 const page=location.pathname.split('/').pop(),publicPage=!page||page==='index.html'||page==='wallet.html',center=page==='security.html';
 const key='9s.security.',get=(k,d)=>JSON.parse(localStorage.getItem(key+k)||'null')??d,put=(k,v)=>localStorage.setItem(key+k,JSON.stringify(v));
 const uid=()=>crypto.randomUUID(),session=()=>sessionStorage.getItem('9s.tab'),devices=()=>get('devices',[]);
 const id=()=>{if(!get('buyer'))put('buyer',uid());return get('buyer')};
 const raw=gov.read.bind(gov);
 function users(s=raw()){
  const extra=Object.keys(roles).filter(r=>!['owner','manager','staff'].includes(r)).map(role=>({role,id:role.toUpperCase(),name:roles[role]+' mẫu',enabled:true,shops:s.shops.filter(b=>role==='partner'?b.type==='partner'&&b.partnerAccess!==false&&b.id===gov.base.find(x=>x.type==='partner')?.id:role==='regional'?b.area===s.shops[0]?.area:true).map(b=>b.id)}));
  const first=gov.base.find(x=>x.type==='partner')?.id
  const main=extra.find(x=>x.role==='partner')
  main.enabled=main.shops.length>0
  s.shops.forEach((b,i)=>{if(b.type==='partner'&&b.id!==first&&b.partnerAccess&&s.modules.M17&&config.modules.M17)extra.push({role:'partner',id:'DT'+String(i+1).padStart(3,'0'),name:'Đối tác mẫu '+(i+1),enabled:true,shops:[b.id]})})
  return [...s.users,...extra].map(u=>({...u,enabled:u.enabled&&!get('locked',[]).includes(u.id)}))
 }
 function active(){
  const d=devices().find(x=>x.id===session()&&x.until>Date.now());if(!d)return;
  const s=raw();if(s.broken||!config.modules.M06)return;
  return users(s).find(u=>u.id===d.user&&u.enabled&&Object.hasOwn(perms,u.role))
 }
 function has(k,u=active()){return !!u&&Object.hasOwn(perms,u.role)&&perms[u.role].includes(k)}
 function audit(action,target,before='—',after='—',reason='Nghiệp vụ mẫu',branch='',result='Thành công',approver='',actor=publicPage?null:active()){
  const event={at:Date.now(),actor:actor?.id|| (publicPage?'Khách mẫu':'Chưa đăng nhập'),role:actor?.role||'',branch,action,target,before,after,reason,result,approver};
  put('events',[event,...get('events',[])])
 }
 function deny(action,target='Quyền thao tác'){audit(action,target,'—','—','Ngoài phạm vi','','Từ chối');throw Error('Không có quyền hoặc phiên đã hết hạn.')}
 function need(k){if(!has(k))deny('Kiểm tra quyền',k)}
 function logout(all=false,user=active()?.id){const list=devices();put('devices',list.filter(d=>all?d.user!==user:d.id!==session()));if(!all||user===list.find(d=>d.id===session())?.user)sessionStorage.removeItem('9s.tab')}
 function login(user){
  const u=users().find(x=>x.id===user&&x.enabled);if(!u||raw().broken)deny('Đăng nhập');
  const d={id:uid(),user,at:Date.now(),until:Date.now()+1800000};
  put('devices',[d,...devices().filter(x=>x.id!==session()&&x.until>Date.now())]);sessionStorage.setItem('9s.tab',d.id);
  audit('Đăng nhập',user,'Ngoài phiên','Đã xác nhận','Hai bước mẫu')
 }
 const paused=()=>get('stop',false),check=()=>{if(paused())throw Error('Đang tạm dừng khẩn cấp.')};
 const mine=o=>!o.fixture&&o.browser===id();
 function exportCheck(module){
  need('export');check();
  if(get('blockExport',false)||!['M07','M08','M09','M18','M20'].includes(module)||module==='M18'&&(!has('board')||!config.modules.M18||!gov.on('M18'))||!['M07','M18'].includes(module)&&!gov.owner())deny('Xuất CSV',module)
 }
 function exportOK(module){
  exportCheck(module);
  if(!confirm('Xuất CSV mẫu '+module+' theo bộ lọc để đối soát nội bộ? Thao tác được ghi nhật ký.'))return false;
  exportCheck(module);
  audit('Cho phép xuất CSV',module,'Chưa cấp','Một lần','Đối soát nội bộ');return true
 }
 const business=()=>get('ops',{requests:[],transactions:[],synced:[],used:[],checked:[],consents:[],schedule:'Thủ công',retention:90,ceiling:5000000,spent:0});
 const save=d=>put('ops',d);
 function flagged(o){return o.total>=1000000||o.lines.reduce((a,l)=>a+l.qty,0)>=8}
 function hold(o){return flagged(o)&&!business().checked.includes(o.code)}
 function process(o){
  if(paused()||hold(o)){const reason=paused()?'Đang tạm dừng khẩn cấp.':'Đơn cần kiểm tra tại Trung tâm bảo mật.';audit('Chuyển trạng thái đơn',o.code,'—','Giữ nguyên',reason,o.branch,'Từ chối');throw Error(reason)}
 }
 Object.assign(gov.roles,roles);
 gov.user=()=>active();
 gov.can=(k,b,s=raw())=>{
  const u=active(),shop=s.shops.find(x=>x.id===b),mod={orders:'M04',inventory:'M05',price:'M05',crm:'M09',report:'M07'}[k];
  if(!mod||!has(k,u)||!shop||!s.modules[mod]||!config.modules[mod])return false;
  if(u.role!=='owner'&&(shop.locked||!u.shops.includes(b)))return false;
  if(shop.locked&&['price','inventory'].includes(k))return false;
  return k!=='price'||u.role==='owner'||shop.priceLocal
 };
 const accepts=gov.accepting.bind(gov),commit=gov.commit.bind(gov),log=gov.log.bind(gov);
 gov.accepting=(...args)=>!paused()&&accepts(...args);
 gov.commit=(act,p,rev)=>{
  if(act==='switch'||!gov.owner())deny('Sửa cấu hình',act);
  const summary=s=>JSON.stringify(act==='system'?[s.open,s.modules]:act==='price'?s.prices[p.id]??'Mặc định':(act==='user'?s.users:s.shops).find(x=>x.id===p.id)??'Tạo mới');
  const previous=raw(),old=summary(previous),s=commit(act,p,rev);
  if(act==='partnerAccess'||act==='shop'||act==='system'&&!s.modules.M17)for(const u of users(previous).filter(u=>u.role==='partner'&&(act==='system'||u.shops.includes(p.id))))if(!users(s).some(v=>v.id===u.id&&v.enabled))logout(true,u.id);
  const item=act==='shop'?s.shops:act==='user'?s.users:null;
  const target=p.id||item?.at(-1)?.id||'M06';
  if(act==='user'&&p.id)logout(true,p.id);
  audit('Thay đổi '+act,target,old,item&&!p.id?JSON.stringify(item.at(-1)):summary(s),'Quản trị M06',act==='shop'?target:'');return s
 };
 gov.log=(a,b,c='',person)=>{log(a,b,c,publicPage?{name:'Khách mẫu',role:''}:person);audit(a,b,'—','Đã ghi nhận','Vận hành demo',c)};
 const url='security.html?next='+encodeURIComponent(page+location.search+location.hash);
 function gate(){
  if(publicPage)return;
  if(!active()&&!center){document.documentElement.hidden=true;location.replace(url);return}
  if(!active())return;
  const rule={'release.html':'release','cms.html':'cms','bod.html':'board','partners.html':'report','delivery.html':'orders','assistant.html':has('marketing')?'marketing':'privacy','automation.html':'marketing','affiliate.html':'marketing','members.html':'marketing','promos.html':'risk','kiot.html':'sync','crm.html':'crm','store.html':'orders','reports.html':'report','inventory.html':'inventory','marketing.html':'marketing'}[page];
  if(!center&&page!=='admin.html'&&(!rule||!has(rule))){
   audit('Truy cập trang',page,'—','—','Ngoài vai trò','','Từ chối');
   document.documentElement.hidden=true;location.replace('security.html?denied=1');return
  }
  const d=devices().find(x=>x.id===session());
  let banner;
  const verify=()=>{
   const cur=devices().find(x=>x.id===session());
   if(!active()||cur?.id!==d.id){document.documentElement.hidden=true;location.replace(center?'security.html':url);return}
   if(cur.until-Date.now()<120000&&!banner){
    banner=document.createElement('dialog');banner.innerHTML='<h2>Phiên sắp hết hạn</h2><p>Còn dưới 2 phút. Gia hạn phiên mẫu?</p><button>Gia hạn 30 phút</button> <button>Đăng xuất</button>';document.body.append(banner);banner.oncancel=e=>e.preventDefault();
    banner.querySelector('button').onclick=()=>{if(!active())return verify();put('devices',devices().map(x=>x.id===session()?{...x,until:Date.now()+1800000}:x));banner.remove();banner=null};
    banner.lastElementChild.onclick=()=>{audit('Đăng xuất','Phiên hiện tại');logout();location.replace('security.html')};banner.showModal()
   }
  };
  setInterval(verify,3000);window.addEventListener('pageshow',verify);
  window.addEventListener('storage',e=>{if(e.key===key+'devices'||e.key===key+'locked')verify()});
  audit('Mở phân hệ',page)
 }
 window.addEventListener('storage',e=>{if(e.key===key+'stop')location.reload()});
 gate();
 return {roles,labels,perms,users,active,session,devices,login,logout,need,has,deny,audit,get,put,uid,paused,check,exportCheck,exportOK,business,save,mine,id,publicPage,hold,process}
})();
