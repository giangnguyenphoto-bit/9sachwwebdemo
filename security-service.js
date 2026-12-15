// Security scenarios are isolated from real operations and from reported revenue.
const controls=(()=>{
 const g=guard,fmt=n=>Number(n).toLocaleString('vi-VN')+' ₫';
 const list=()=>{
  const u=g.active();if(!u||!['pay','approve','adjust','review','sync','risk'].some(k=>g.has(k)))return [];
  const b=branches[0]?.id;
  const sample=[159000,1250000,299000,189000].map((total,i)=>({code:'TH-0'+(i+1),branch:b,total,lines:[{qty:1}],events:Array(i===1?1:5).fill(1),cancelled:i===3?{by:'store'}:null}));
  return [...sample,...orderService.read()].filter(o=>u.role==='owner'||u.shops.includes(o.branch)&&!branches.find(x=>x.id===o.branch)?.locked)
 };
 const stage=o=>o.cancelled?'Đã hủy':o.events.length===5?'Hoàn tất':'Đang xử lý';
 const infra=['HTTPS và chuyển hướng an toàn','Firewall và WAF','Giới hạn tần suất yêu cầu','Phiên máy chủ, cookie bảo mật và thu hồi phiên','Kho khóa bí mật và luân chuyển khóa','Mã hóa khi lưu và truyền dữ liệu','Giám sát lỗi, cảnh báo và trực vận hành','Kiểm kê và cập nhật thư viện','Tách Dev, Test và Production'];
 const rights={adjust:'adjust',refund:'pay',verify:'pay',review:'risk',sync:'sync',mismatch:'sync',connect:'sync',pause:'sync',voucher:'risk',commission:'risk',budget:'marketing',retention:'privacy',request:'privacy',schedule:'backup',backup:'backup',failure:'backup',test:'backup',restore:'restore',infra:'infra',stop:'stop',exports:'accounts',lock:'accounts',revoke:'accounts'};
 const backup=()=>({stock:JSON.parse(localStorage.getItem(inventory.key)||'{}'),ceiling:g.business().ceiling,retention:g.business().retention});
 const valid=s=>s&&s.stock&&typeof s.stock==='object'&&Object.entries(s.stock).every(([id,v])=>branches.some(b=>b.id===id)&& (inventory.validate(id,v),true)&&Array.isArray(v.items)&&v.items.length===products.length&&v.items.every(p=>Number.isInteger(p.stock)&&p.stock>=0))&&Number.isInteger(s.ceiling)&&[30,90,180].includes(s.retention);
 function act(a,id='',value='',why=''){
  const u=g.active();if(!u)g.deny(a);
  const reserved=()=>typeof promos==='undefined'?0:promos.stats().cost;
  const d=g.business(),q=d.requests,t=d.transactions,o=list().find(x=>x.code===id),tx=t.find(x=>x.code===id);
  const check=(ok,msg)=>{if(!ok)throw Error(msg||'Thao tác không hợp lệ hoặc dữ liệu vừa thay đổi.')};
  let before='—',after='Đã ghi nhận',branch=o?.branch||'',approver='',target=id||'Toàn hệ thống',action=a;
  const ticket=(kind,reason)=>{check(!q.some(r=>r.code===id&&r.kind===kind&&r.status!=='Từ chối'),'Đã có phiếu cho đối tượng này.');q.unshift({id:g.uid(),kind,code:id,user:u.id,at:Date.now(),reason,status:'Chờ duyệt',branch,amount:o?.total||0});after='Chờ duyệt';why=reason};
  try{
   if(!['approve','reject'].includes(a)){if(!Object.hasOwn(rights,a))g.deny(a);g.need(rights[a])}
   if(['refund','verify','sync','adjust','approve','voucher','commission','connect'].includes(a))g.check();
   if(['adjust','refund','verify','review','sync','commission','voucher'].includes(a))check(o);
   switch(a){
    case 'stop':before=g.paused()?'Đang dừng':'Hoạt động';after=g.paused()?'Hoạt động':'Đang dừng';action='Công tắc khẩn cấp';g.put('stop',!g.paused());break;
    case 'exports':before=g.get('blockExport',false)?'Đã chặn':'Cho phép';g.put('blockExport',!g.get('blockExport',false));after=before==='Đã chặn'?'Cho phép':'Đã chặn';action='Quyền xuất CSV';break;
    case 'lock':{
     const account=g.users().find(x=>x.id===id);check(account&&account.role!=='owner'&&account.id!==u.id);
     const locked=new Set(g.get('locked',[]));before=locked.has(id)?'Đã khóa':'Mở';if(locked.has(id))locked.delete(id);else locked.add(id);
     g.put('locked',[...locked]);g.logout(true,id);after=locked.has(id)?'Đã khóa':'Mở';action='Khóa bảo mật';break
    }
    case 'revoke':check(id!==u.id&&g.users().some(x=>x.id===id));g.logout(true,id);action='Thu hồi mọi phiên';break;
    case 'review':check(g.hold(o)&&!o.cancelled);d.checked.push(id);action='Xác minh đơn bất thường';after='Đã kiểm tra';break;
    case 'adjust':check(stage(o)==='Hoàn tất');check(['Bổ sung ghi chú giao trễ','Ghi nhận thiếu phụ kiện'].includes(value));ticket('Điều chỉnh',value);action='Lập phiếu điều chỉnh';break;
    case 'verify':check(!o.cancelled&&!g.hold(o)&&!tx,'Giao dịch trùng, đơn đã hủy hoặc chờ kiểm tra.');check(Number(value)===o.total&&Number.isSafeInteger(o.total),'Lệch tiền đối soát. Chưa ghi nhận thanh toán.');t.push({code:id,status:'Đã xác minh',amount:o.total});before='Chưa xác minh';after='Đã xác minh';action='Đối soát thanh toán';break;
    case 'refund':check(tx?.status==='Đã xác minh'&&tx.amount===o.total);ticket('Hoàn tiền',o.cancelled?'Đơn bị hủy':'Khách yêu cầu hoàn toàn bộ');action='Đề nghị hoàn tiền';break;
    case 'request':check(['Sửa dữ liệu','Xóa dữ liệu'].includes(value)&&['KH-001','KH-002'].includes(id));ticket(value,'Yêu cầu mẫu qua CSKH');action='Tiếp nhận yêu cầu';break;
    case 'approve':case 'reject':{
     const r=q.find(x=>x.id===id);check(r?.status==='Chờ duyệt');
     g.need(r.kind==='Hoàn tiền'?'approve':r.kind==='Điều chỉnh'?'review':'accounts');
     check(r.user!==u.id,'Người lập không được tự duyệt. Hãy đăng nhập tài khoản khác.');
     if(r.branch){const order=list().find(x=>x.code===r.code&&x.branch===r.branch);check(order&&order.total===r.amount,'Đơn nằm ngoài phạm vi hoặc đã thay đổi.');if(r.kind==='Điều chỉnh')check(stage(order)==='Hoàn tất')}
     if(a==='approve'&&r.kind==='Hoàn tiền'){const x=t.find(x=>x.code===r.code);check(x?.status==='Đã xác minh'&&x.amount===r.amount);x.status='Đã hoàn mẫu'}
     before=r.status;r.status=after=a==='approve'?'Đã duyệt':'Từ chối';r.by=approver=u.id;branch=r.branch;target=r.code;action=r.kind;break
    }
    case 'connect':action='Kết nối KiotViet mẫu';d.connected=!d.connected;after=d.connected?'Đã kết nối mẫu':'Ngắt';before=d.connected?'Ngắt':'Đã kết nối mẫu';break;
    case 'pause':action='Đồng bộ KiotViet';d.pause=!d.pause;after=d.pause?'Tạm dừng':'Tiếp tục';break;
    case 'mismatch':d.mismatch=!d.mismatch;action='Sai lệch KiotViet';after=d.mismatch?'Lệch tồn mẫu':'Đã xử lý';break;
    case 'sync':if(id.startsWith('DEMO-')&&typeof kiot!=='undefined'){const r=kiot.orders(o.branch).find(x=>x.code===id);return kiot.change('send',o.branch,id,r?.token)}action='Đồng bộ KiotViet';check(d.connected&&!d.pause&&!d.mismatch&&!o.cancelled&&!g.hold(o),'Cần kết nối, xử lý sai lệch và kiểm tra đơn trước.');check(!d.synced.includes(id),'Chặn đồng bộ trùng.');d.synced.push(id);after='Đã đồng bộ mẫu';break;
    case 'budget':check([1000000,5000000,10000000].includes(+value)&&+value>=d.spent+reserved());before=fmt(d.ceiling);d.ceiling=+value;after=fmt(d.ceiling);action='Trần ngân sách';break;
    case 'voucher':case 'commission':{
     check(!o.cancelled&&!g.hold(o),'Đơn bị hủy hoặc cần kiểm tra.');check(!d.used.includes(a+id),'Đã sử dụng một lần cho đơn này.');
     if(a==='voucher'){check(!o.promo,'Đơn đã dùng ưu đãi M11.');check(value==='single','Không cho cộng dồn voucher.');action='Voucher mẫu'}
     else{check(stage(o)==='Hoàn tất'&&tx?.status!=='Đã hoàn mẫu'&&!q.some(x=>x.kind==='Hoàn tiền'&&x.code===id&&x.status==='Chờ duyệt'),'Chỉ tính cho đơn hoàn tất đủ điều kiện.');action='Dự tính hoa hồng Affiliate'}
     const cost=a==='voucher'?20000:Math.round(o.total*.05);check(d.spent+cost+reserved()<=d.ceiling,'Vượt trần ngân sách.');before=fmt(d.spent);d.spent+=cost;after=fmt(d.spent);d.used.push(a+id);break
    }
    case 'retention':check([30,90,180].includes(+value));action='Thời hạn lưu mẫu';before=d.retention;d.retention=+value;after=d.retention;break;
    case 'infra':check(infra[+id]);d.checks=d.checks||[];target=infra[+id];action='Checklist triển khai';d.checks=d.checks.includes(id)?d.checks.filter(x=>x!==id):[...d.checks,id];after=d.checks.includes(id)?'Đã rà soát':'Chưa rà soát';break;
    case 'schedule':check(['Thủ công','Hằng ngày','Hằng tuần'].includes(value));before=d.schedule;d.schedule=after=value;action='Lịch sao lưu';break;
    case 'failure':d.failed=true;d.tested=false;action='Sao lưu thử lỗi';after='Thất bại';break;
    case 'backup':{const s=backup();check(valid(s));g.put('snapshot',s);d.saved=Date.now();d.tested=false;d.failed=false;action='Sao lưu cấu hình';break}
    case 'test':{const s=g.get('snapshot');check(valid(s),'Thiếu bản sao hợp lệ.');check(JSON.stringify(JSON.parse(JSON.stringify(s)))===JSON.stringify(s));d.tested=true;action='Thử phục hồi trong bộ nhớ';break}
    case 'restore':{const s=g.get('snapshot');check(d.tested&&valid(s)&&s.ceiling>=d.spent+reserved(),'Cần thử bản sao hợp lệ và kiểm tra hạn mức.');localStorage.setItem(inventory.key,JSON.stringify(s.stock));d.retention=s.retention;d.ceiling=s.ceiling;action='Phục hồi cấu hình';after='Bản '+d.saved;break}
   }
   g.save(d);g.audit(action,target,before,after,why||'Theo quy trình demo',branch,a==='failure'?'Thất bại':'Thành công',approver);
   return action+' · '+after
  }catch(e){g.audit(action,target,before,'Không thay đổi',e.message,branch,'Từ chối');throw e}
 }
 return {list,act,infra,stage,fmt}
})();
