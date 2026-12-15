// The session belongs to one tab and expires after 30 minutes or one order.
const journey={
 key:'9sach.m08.visit',
 active(){
  try{
   if(!marketing.enabled())return null;
   const id=sessionStorage.getItem(this.key),d=marketing.read(),v=d.visits.find(v=>v.id===id);
   return v&&Date.now()-v.at<1800000&&d.links.some(l=>l.id===v.link&&l.enabled)&&!orderService.read().some(o=>o.visit===id)?id:null
  }catch{return null}
 },
 step(name){try{const id=this.active();if(id)marketing.mark(id,name)}catch{}},
 finish(){try{sessionStorage.removeItem(this.key)}catch{}document.getElementById('channelBanner').hidden=true},
 start(){
  const banner=document.getElementById('channelBanner');if(!banner||!flags.M01||!marketing.enabled())return;
  const params=new URLSearchParams(location.search);
  const show=html=>{banner.hidden=false;banner.innerHTML=html};
  const running=()=>show('<b>Đang đo phiên mẫu</b> · Tối đa 30 phút hoặc đến khi tạo đơn. <button id="endVisit">Dừng và xóa phiên</button>');
  try{
   if(params.has('ref')||params.has('utm_source')){
    this.finish();
    const l=marketing.resolve(params);
    if(!l)show('Liên kết chưa có trên trình duyệt này, đã tắt hoặc không khớp. Bạn vẫn có thể chọn bánh. Không ghi nhận chiến dịch. <button id="skipVisit">Đóng</button>');
    else{
     const shop=branches.find(b=>b.id===l.branch);
     if(state.branch!==shop.id&&flags.M02&&!Object.keys(cart.items).length&&gov.accepting(shop.id))changeBranch(shop.id,false,false);
     show('<b>'+marketing.channels[l.source]+' · '+l.campaign+'</b><p>Điểm bán gợi ý: '+shop.name+'. '+(state.branch!==shop.id?'Giữ nguyên cửa hàng hiện tại. ':'')+'Cho phép lưu nguồn, các bước đặt bánh và kết quả đơn mẫu trên trình duyệt này? Không gửi dữ liệu ra ngoài.</p>'+
      '<label><input type="checkbox" id="identifyVisit"> Cho phép so sánh hồ sơ mẫu để phân biệt khách mới và quay lại (tùy chọn).</label><div><button id="allowVisit">Đồng ý đo lường</button><button id="skipVisit">Tiếp tục không đo</button>'+(state.branch!==shop.id&&gov.accepting(shop.id)&&flags.M02?'<button id="suggestStore">Chọn điểm gợi ý</button>':'')+'</div>');
     const suggested=document.getElementById('suggestStore');if(suggested)suggested.onclick=()=>changeBranch(shop.id,false,false);
     document.getElementById('allowVisit').onclick=()=>{
      try{
       const v=marketing.visit(l.id,document.getElementById('identifyVisit').checked);if(!v)throw Error();
       try{sessionStorage.setItem(this.key,v.id)}catch{marketing.remove(v.id);throw Error()}running();history.replaceState(null,'',location.pathname+location.hash)
      }catch{this.finish();notify('Không thể lưu phiên đo lường. Bạn vẫn có thể đặt bánh.')}
     }
    }
   }else if(this.active())running();
   banner.addEventListener('click',e=>{
    if(e.target.id==='endVisit'||e.target.id==='skipVisit'){
     try{const id=sessionStorage.getItem(this.key);if(id)marketing.remove(id)}catch{notify('Không thể xóa dữ liệu mẫu.')}
     this.finish();history.replaceState(null,'',location.pathname+location.hash)
    }
   })
  }catch{banner.hidden=true}
 }
};
journey.start();
