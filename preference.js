// The customer demo can update only local M03 preset buyers.
if(flags.M01&&flags.M02&&flags.M03&&crm.enabled()){
 function preferencePanel(message=''){
  const rows=crm.localOrders(),d=crm.read();
  const people=[...new Set(rows.map(o=>o.fields.buyers))];
  sheet('Nhận ưu đãi mẫu','<p class="hint">Áp dụng cho hồ sơ người đặt tại mọi chi nhánh trên trình duyệt này. Không có tin nhắn thật.</p>'+
   (message?'<p role="status">'+message+'</p>':'')+
   (people.length?people.map(i=>{
    const id=crm.localId(i),yes=crm.preferences(id,d,rows)[0]?.yes===true;
    return '<div class="recap"><b>'+orderConfig.buyers[i]+'</b><p>'+(yes?'Đã đồng ý':'Không nhận')+'</p><button class="plain" data-pref="'+id+'" data-intent="'+(yes?'no':'yes')+'">'+(yes?'Rút lại đồng ý':'Đăng ký nhận ưu đãi mẫu')+'</button></div>'
   }).join(''):'<p>Tạo một đơn mẫu để có hồ sơ.</p>')+'<button class="plain" data-orders>Quay lại đơn hàng</button>')
 }
 dlg.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  try{
   if('preferences'in d)preferencePanel();
   if(d.pref){
    if(d.intent==='no'){crm.choice(d.pref,false,'customer');preferencePanel('Đã ngừng nhận ưu đãi.')}
    else sheet('Đăng ký ưu đãi mẫu?','<p>Đồng ý đưa '+d.pref+' vào danh sách chăm sóc mô phỏng của 9 Sạch. Có thể rút lại bất cứ lúc nào.</p><button class="primary" data-enroll="'+d.pref+'">Tôi đồng ý</button><button class="plain" data-preferences>Hủy</button>')
   }
   if(d.enroll){crm.choice(d.enroll,true,'customer');preferencePanel('Đã đăng ký nhận ưu đãi mẫu.')}
  }catch{sheet('Không thể cập nhật','<p>Kiểm tra dữ liệu mẫu và quyền lưu của trình duyệt.</p>')}
 })
}
