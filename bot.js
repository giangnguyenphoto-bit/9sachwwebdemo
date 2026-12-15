(()=>{
 const B=baker
 if(!flags.M01||!B.enabled())return
 const box=document.createElement('div')
 box.id='bot15'
 box.innerHTML='<button id="open15" aria-label="Trợ lý chọn bánh">'+
 '<svg width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M5 18 3 22l6-2a10 9 0 1 0-4-2M7 10h10m-10 4h6"/></svg>Chọn bánh</button>'+
 '<section hidden aria-label="Trợ lý chọn bánh"><div class="top15"><img src="assets/logo.webp" alt=""><b>Trợ lý 9 Sạch<small id="shop15"></small></b><button aria-label="Đóng tư vấn">×</button></div><div class="policy15">Mô phỏng theo quy tắc · Không nhập thông tin thật.<label><input type="checkbox"> Đồng ý đo chuyển đổi mẫu trong 30 phút</label></div><div id="feed15" role="log"></div><div id="chips15"></div><form><input maxlength="140" aria-label="Hỏi về bánh" placeholder="Ví dụ: Lá dứa dưới 200k" required><button>Gửi</button></form></section>'
 document.body.append(box)
 const panel=box.querySelector('section'),feed=$('#feed15'),open=$('#open15'),form=box.querySelector('form'),input=form.querySelector('input'),consent=box.querySelector('input[type=checkbox]')
 let session,branch
 function safe(fn){try{B.need();fn()}catch(e){line(e.message)}}
 function button(parent,text,fn){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>safe(fn);parent.append(b);return b
 }
 function line(s,user=false){
  const div=document.createElement('div');div.textContent=s;div.className=user?'mine15':'reply15';feed.append(div);feed.scrollTop=feed.scrollHeight;return div
 }
 function close(){panel.hidden=true;open.hidden=false;open.focus()}
 function help(){
  const r=line('Mình có thể tư vấn bánh và mở giỏ. Yêu cầu khác cần nhân viên hỗ trợ. Phiếu mẫu chỉ lưu trên trình duyệt này.')
  button(r,'Tạo phiếu CSKH mẫu',()=>line('Phiếu '+B.ticket(state.branch)+' · Chờ tiếp nhận. Không gửi ra ngoài.'))
  for(const t of B.read().tickets.filter(x=>guard.mine(x)).slice(0,3))line(t.code+' · '+(t.done?'Đã tiếp nhận':'Đang chờ'))
 }
 function cartView(){close();showCart()}
 function add(rows){
  if(branch!==state.branch||cart.branch!==branch)throw Error('Vui lòng chọn lại bánh theo cửa hàng mới.')
  if(!consent.checked)session=null;cart=B.add(cart,rows,session);writeOK=true;render()
  const r=line('Đã thêm '+rows.map(p=>p.name).join(' và ')+'. Kiểm tra giỏ và xác nhận để đặt đơn mẫu.')
  button(r,'Xem giỏ bánh',cartView)
  if(!cart.items[9])button(r,'Thêm món ăn cùng?',()=>ask('Bánh mini'))
 }
 function ask(value){
  line(value,true)
  const a=B.ask(value,state.branch)
  if(a.kind==='help')help()
  if(a.kind==='orders'){
   if(!flags.M03||!gov.on('M03'))return line('Tra cứu đang tắt.')
   const mine=orderService.customerRows().slice(0,3)
   line(mine.length?mine.map(o=>o.code+' · '+orderService.status(o)).join('\n'):'Chưa có đơn mẫu của bạn trên trình duyệt này.')
  }
  if(a.kind==='shops'){
   const r=line('Chọn cửa hàng mẫu đang nhận đơn. Nhập tên khu vực để lọc.')
   for(const shop of a.shops.slice(0,5))button(r,shop.name,()=>{close();changeBranch(shop.id,false,false)})
   if(a.shops.length>5)button(r,'Tất cả cửa hàng',()=>{close();stores(false)})
  }
  if(a.kind==='cakes'){
   const rows=a.rows,total=rows.reduce((n,p)=>n+p.price,0)
   const r=line(!rows.length?'Chưa có lựa chọn phù hợp. Thử đổi ngân sách hoặc cửa hàng nhé.':a.pair?'Gợi ý mua cùng · '+money(total)+' theo giá từng món':current().name+' · Giá và tồn mẫu')
   for(const p of rows){
    const card=document.createElement('div');card.className='cake15'
    const img=document.createElement('img');img.src='assets/'+p.id+'.webp';img.alt=''
    const label=document.createElement('span');label.textContent=p.name+' · '+p.size+'\n'+money(p.price)+' · Còn '+p.stock
    card.append(img,label);r.append(card)
    if(flags.M02&&!a.pair)button(r,'Thêm vào giỏ · '+money(p.price),()=>add([p]))
   }
   if(flags.M02&&a.pair&&rows.length)button(r,'Thêm cả hai vào giỏ',()=>add(rows))
  }
  feed.scrollTop=feed.scrollHeight
 }
 function launch(){
  open.hidden=true;panel.hidden=false
  if(!feed.childElementCount||branch!==state.branch){
   branch=state.branch;session=null;consent.checked=false;feed.replaceChildren()
   $('#shop15').textContent=current()?.name||'Chọn cửa hàng'
   line('Bạn thích vị nào, mua dịp gì và muốn chi khoảng bao nhiêu? Mình sẽ tìm bánh còn hàng cho bạn.')
  }
  input.focus()
 }
 consent.onchange=()=>safe(()=>{session=consent.checked?B.start(state.branch):null;if(!session&&flags.M02&&cart.bot){delete cart.bot;cartService.save(cart)}})
 open.onclick=launch;box.querySelector('.top15 button').onclick=close
 box.onclick=e=>e.stopPropagation()
 form.onsubmit=e=>{e.preventDefault();const v=input.value.trim();input.value='';if(v)safe(()=>ask(v))}
 for(const s of ['Bánh dưới 200k','Sinh nhật','Gia đình','Combo 300k','Cửa hàng','Đơn của tôi','CSKH'])button($('#chips15'),s,()=>ask(s))
 box.onkeydown=e=>{if(e.key==='Escape')close()}
 if(new URLSearchParams(location.search).get('chat')==='1')launch()
})()
