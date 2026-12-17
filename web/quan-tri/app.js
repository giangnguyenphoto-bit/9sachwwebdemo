import {editorial} from './editorial.js'
import {$,api,h,time,today,vnd} from '/dung-chung/ui.js'
import {start,field,pick,form,button,main,handlers,table} from '/dung-chung/team.js'
let day=today(),s,u,tab='sales'
const tabs={sales:'Doanh thu',ready:'Kiểm tra mở bán',branches:'Chi nhánh',content:'Giới thiệu & Tin tức',settings:'Mở bán',users:'Tài khoản',privacy:'Quyền riêng tư',history:'Nhật ký'}
async function load(){
 const start=Date.parse(day+'T00:00:00+07:00')
 s=await api('admin',{start,end:start+86400000})
 const owner=u.role==='owner'
 main.innerHTML='<div class="row"><h1>Quản trị tổng</h1><span class="tag">'+(s.settings.open?'Đang nhận đơn':'Đã ngưng nhận đơn')+'</span></div><div class="actions">'+Object.entries(tabs).filter(([t])=>owner||t==='sales'||(t==='ready'&&u.role==='bod')).map(([t,n])=>button(n,'tab',t,t===tab?'active':'')).join('')+button('Tải lại','reload')+'</div>'
 if(tab==='content'&&owner){main.innerHTML+='<div id="editor"></div>';await editorial($('#editor'),load)}
 if(tab==='ready'){
  const r=await api('readiness')
  main.innerHTML+='<p>Kiểm tra dữ liệu trên máy chủ · '+r.issues+' đơn lệch trạng thái thu tiền · '+(r.settings.policy?'Đã nhập chính sách':'Thiếu chính sách')+'</p>'+table(['Chi nhánh','Hiển thị','SKU còn hàng','Quản lý hoạt động','Đơn đang xử lý','Cần kiểm tra'],r.branches.map(b=>[h(b.name),b.active?'Bật':'Tắt',b.available,b.managers,b.pending,[!b.available?'Chưa có hàng':'',!b.managers?'Thiếu quản lý':'',!b.active&&b.pending?'Còn đơn khi đã tắt':''].filter(Boolean).join(' · ')||'—']))
 }
 if(tab==='sales'){
  if(owner||u.role==='finance')main.innerHTML+=button('Xuất CSV đối soát theo ngày','csv')
  main.innerHTML+=field('Ngày hoàn thành · Giờ Việt Nam','day',day,'date')+'<div class="grid"><div class="panel">Đã thu tại quầy<br><strong>'+vnd(s.sales.reduce((a,x)=>a+x.revenue,0))+'</strong></div><div class="panel">Đơn hoàn thành<br><strong>'+s.sales.reduce((a,x)=>a+x.orders,0)+'</strong></div></div>'+table(['Cửa hàng','Loại','Đơn','Đã thu'],s.branches.map(b=>{const v=s.sales.find(x=>x.branch===b.id);return [h(b.name),b.kind,v?.orders||0,vnd(v?.revenue||0)]}))
  $('[name=day]').onchange=e=>{if(e.target.value){day=e.target.value;load()}}
 }
 if(tab==='branches')main.innerHTML+=button('+ Thêm chi nhánh','edit','','primary')+table(['ID','Tên','Địa chỉ','Loại','Trạng thái',''],s.branches.map(b=>[b.id,h(b.name),h(b.address),b.kind,b.active?'Bật':'Tắt',button('Sửa','edit',b.id)]))
 if(tab==='settings'){
  const x=s.settings
  main.innerHTML+='<form class="panel">'+field('Tiêu đề trang chủ','headline',x.headline,'text','maxlength="140"')+'<label>Chính sách xử lý thông tin, đầu mối liên hệ và điều kiện nhận bánh<textarea maxlength="1500" name="policy">'+h(x.policy)+'</textarea></label>'+pick('Áp dụng mã ưu đãi','promo',x.promo)+pick('Nhận đơn toàn hệ thống','open',x.open)+'<button class="primary">Lưu cấu hình</button></form>'
  $('form').onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));if(+d.open&&!confirm('Xác nhận mở nhận đơn thật với cấu hình này?'))return;await api('settings',{...d,promo:+d.promo,open:+d.open});await load()}
 }
 if(tab==='users')main.innerHTML+='<p>Tạo tài khoản bằng lệnh setup trên VPS. Khóa tài khoản sẽ thu hồi mọi phiên.</p>'+table(['Tài khoản','Vai trò','ID chi nhánh',''],s.users.map(x=>[h(x.name),x.role,x.branch||'Toàn hệ thống',x.name===u.name?'Bạn':button(x.locked?'Mở khóa':'Khóa', 'lock',x.name)]))
 if(tab==='history')main.innerHTML+='<p>100 sự kiện gần nhất</p>'+table(['Giờ Việt Nam','Người dùng','Vai trò','Chi nhánh','Thao tác','Đối tượng','Chi tiết'],s.history.map(x=>[time(x.stamp),h(x.actor),x.role,x.branch||'—',h(x.action),h(x.target),h(x.changes)]))
 if(tab==='privacy')main.innerHTML+='<p>Chỉ đóng sau khi xác minh và xử lý thủ công. Nút đóng không xóa dữ liệu.</p>'+table(['Lúc','Đơn','Yêu cầu',''],s.requests.map(x=>[time(x.stamp),x.orderid,x.kind,button('Đóng','resolve',x.id)]))
}
handlers.csv=async()=>{
 const start=Date.parse(day+'T00:00:00+07:00')
 const rows=await api('export',{start,end:start+86400000})
 const data=['Mã đơn,ID chi nhánh,Thời gian VN,Đã thu VNĐ',...rows.map(o=>[o.id,o.branch,'"'+time(o.done)+'"',o.total].join(','))].join('\r\n')
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}));link.download='9Sach-'+day+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
handlers.reload=load
handlers.tab=t=>{tab=t;load()}
handlers.edit=id=>{
 const b=s.branches.find(x=>x.id===+id)||{active:0}
 const kinds=['Công ty','Đối tác','Chưa xác nhận']
 form('Chi nhánh',field('Tên','name',b.name)+field('Địa chỉ nhận bánh','address',b.address)+pick('Loại','kind',kinds.indexOf(b.kind||'Chưa xác nhận'),kinds)+pick('Hiển thị','active',b.active),async d=>{await api('branch',{...d,id:+id,active:+d.active,kind:kinds[+d.kind]});await load()})
}
handlers.lock=async name=>{if(confirm('Đổi trạng thái và thu hồi phiên của '+name+'?')){await api('lock',{name,locked:1-s.users.find(x=>x.name===name).locked});await load()}}
handlers.resolve=async id=>{const reason=prompt('Ghi kết quả xử lý, không nhập thông tin cá nhân');if(reason){await api('resolve',{id:+id,reason});await load()}}
await start('Quản trị tổng',async user=>{u=user;await load()})
