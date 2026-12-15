(()=>{
 const start=el('counter12');
 if(!loyalty.enabled()||!gov.scope('orders').length)return;
 start.hidden=false;
 start.onclick=()=>{
  opened=null;const store=branch;
  show('Tích điểm tại quầy','<p>'+text(api.shop(store).name)+' · Chỉ cho giao dịch mua tại quầy mới. Đơn đặt trên web tự tích điểm khi hoàn tất.</p><label>Mã từ ví thành viên<input inputmode="numeric" maxlength="6" id="pass12" placeholder="6 chữ số"></label><button class="wide primary" id="look12">Kiểm tra mã</button><div id="detail12" role="status"></div>');
  el('look12').onclick=()=>{
   const pin=el('pass12').value.trim(),out=el('detail12');
   try{
    const v=loyalty.counter(store,pin);
    out.innerHTML='<div class="box"><b>'+text(v.id)+' · '+text(v.name)+' × '+v.qty+'</b><p>'+cash(v.total)+' · +'+loyalty.points(v.total)+' điểm</p><p>Tạo đơn mẫu đã hoàn tất, trừ tồn và ghi nhận doanh thu M07. Không thu tiền thật.</p></div><button class="primary wide" id="finish12">Xác nhận mua tại quầy</button>';
    el('pass12').oninput=()=>out.textContent='';
    el('finish12').onclick=()=>{
     try{const order=loyalty.counter(store,pin,v.token);sheet.close();draw();toast(order.code+' · Đã ghi nhận điểm mẫu')}
     catch(e){out.textContent=e.message}
    }
   }catch(e){out.textContent=e.message}
  }
 }
})();
