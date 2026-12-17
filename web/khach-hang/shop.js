import {$,api,h,vnd,modal,options,handoff} from '/dung-chung/ui.js'
let s,cart={},cat='',chosen=''
const source=new URLSearchParams(location.search).get('utm_source')?.trim().slice(0,64)||'Trực tiếp'
const img=x=>'/dung-chung/assets/'+x.image+'.webp'
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('')
let key=token()
function count(){$('#cart').textContent='Giỏ hàng ('+Object.values(cart).reduce((a,b)=>a+b,0)+')'}
function add(id,n){
 const x=s.items.find(x=>x.id===id),qty=(cart[id]||0)+n
 if(qty>Math.min(x.stock,50))return
 if(qty>0)cart[id]=qty
 else delete cart[id]
 key=token();count()
}
function render(){
 const q=$('#search').value.toLowerCase(),sort=$('#sort').value
 const items=s.items.filter(x=>(!cat||x.category===cat)&&x.name.toLowerCase().includes(q))
 if(sort)items.sort((a,b)=>(a.price-b.price)*(sort==='up'?1:-1))
 $('#chips').innerHTML=['',...new Set(s.items.map(x=>x.category))].map(c=>`<button class="${c===cat?'active':''}" data-cat="${h(c)}">${h(c||'Tất cả')}</button>`).join('')
 $('#grid').innerHTML=items.map(x=>`<article><button class="card" data-add="${x.id}" ${s.open&&x.stock?'':'disabled'}><img src="${img(x)}" alt="${h(x.name)}"><div class="info"><span>${h(x.category)}</span><b>${h(x.name)}</b><strong>${vnd(x.price)}</strong><span>${!s.open?'Tạm ngưng':x.stock?'+ Thêm vào giỏ':'Hết hàng'}</span></div></button></article>`).join('')||'<p>Chưa có sản phẩm phù hợp.</p>'
}
async function load(branch){
 s=await api('catalog',{branch})
 $('#store').innerHTML=options(s.branches,s.branch?.id)
 $('#shopHours').textContent=(s.open?'':'Tạm ngưng nhận đơn. ')+(s.branch?.address||'Chưa có cửa hàng mở bán.')+' · Danh mục website, chưa xác nhận hoạt động.'
 const x=s.items.find(x=>x.stock)
 $('#hero').hidden=!x
 if(x)$('#hero').innerHTML=`<img src="${img(x)}" alt=""><div class="eyebrow">9 Sạch</div><h1>${h(s.headline||x.name)}</h1><button class="primary" id="explore">Chọn bánh ↓</button>`
 cat='';cart={};chosen='';key=token();count();render()
}
$('#store').onchange=async e=>{
 if(Object.keys(cart).length&&!confirm('Chuyển cửa hàng sẽ xóa giỏ hiện tại. Tiếp tục?')){e.target.value=s.branch.id;return}
 await load(+e.target.value)
}
$('#search').oninput=$('#sort').onchange=render
async function deals(){
 const branch=s?.branch
 if(!branch)return modal('<h2>Khuyến mãi</h2><p>Chưa có cửa hàng đang mở.</p>')
 const m=modal('<h2>Khuyến mãi</h2><p id="loadingDeals">Đang tìm ưu đãi…</p>')
 const offers=await api('offers',{branch:branch.id})
 if(!m.open||!m.querySelector('#loadingDeals'))return
 const sum=s.items.reduce((n,x)=>n+(cart[x.id]||0)*x.price,0)
 s.promo=offers.enabled
 if(!offers.items.some(x=>x.code===chosen))chosen=''
 modal(`<h2>Khuyến mãi</h2><p>${h(branch.name)}</p>${offers.items.length?'<small>Ưu đãi thử · Mỗi đơn chọn một mã.</small>':'<p>Hiện chưa có ưu đãi tại cửa hàng này.</p>'}
 <div class="offers-list">${offers.items.map(x=>`<div class="deal-card"><strong>Giảm ${vnd(x.amount)}</strong><span>Đơn bánh từ ${vnd(x.minimum)}</span><small>Đến ${new Date(x.until-1).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'})} · Giờ Việt Nam</small><small>${sum>=x.minimum?'Giỏ hàng đã đủ điều kiện':'Thêm '+vnd(x.minimum-sum)+' để dùng mã'}</small><div class="deal-line"><b>${h(x.code)}</b><button data-deal="${h(x.code)}">${chosen===x.code?'Bỏ mã':'Chọn mã'}</button></div></div>`).join('')}</div><button class="secondary" id="exitDeals">${sum?'Về giỏ hàng':'Chọn bánh'}</button>`)
 function back(){
  if(sum)basket()
  else{m.close();$('#catalog').scrollIntoView({block:'start'})}
 }
 m.querySelectorAll('[data-deal]').forEach(b=>b.onclick=()=>{
  chosen=chosen===b.dataset.deal?'':b.dataset.deal
  back()
 })
 $('#exitDeals').onclick=back
}
$('#deals').onclick=deals

$('main').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.id==='explore')location.hash='catalog'
 if(b.dataset.cat!==undefined){cat=b.dataset.cat;render()}
 if(b.dataset.add){add(+b.dataset.add,1)}

}
function basket(){
 const items=s.items.filter(x=>cart[x.id]).map(x=>({...x,qty:cart[x.id]}))
 if(!items.length)return modal('<h2>Giỏ hàng trống</h2>')
 const m=modal(`<h2>Giỏ hàng</h2><p>${h(s.branch.name)} · ${h(s.branch.address)}</p>${items.map(x=>`<div class="row"><b>${h(x.name)}</b><button data-id="${x.id}" data-n="-1">−</button>${x.qty}<button data-id="${x.id}" data-n="1">+</button>${vnd(x.qty*x.price)}</div>`).join('')}<p>Thành tiền <b>${vnd(items.reduce((a,x)=>a+x.qty*x.price,0))}</b></p><form id="review">${s.promo?'<button type="button" class="choose-deal" id="pickDeal">Chọn khuyến mãi</button><input aria-label="Mã giảm giá" placeholder="Mã giảm giá" name="code" maxlength="24" value="'+h(chosen)+'">':''}<button class="primary">Kiểm tra đơn</button></form>`)
 m.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{add(+b.dataset.id,+b.dataset.n);basket()})
 if(s.promo){
  $('#pickDeal').onclick=deals
  $('#review').elements.code.oninput=e=>{chosen=e.target.value}
 }
 $('#review').onsubmit=async e=>{
  e.preventDefault()
  const d={branch:s.branch.id,items:items.map(({id,qty,price})=>({id,qty,price})),code:new FormData(e.target).get('code')||'',source,token:key,policy:s.policy}
  const q=await api('quote',d)
  modal(`<h2>Xác nhận đặt bánh</h2>
   <p>${h(s.branch.name)} · ${h(s.branch.address)}</p>
   <div class="bill">${q.lines.map(i=>'<div><span>'+h(i.name)+' × '+i.qty+'</span><b>'+vnd(i.price*i.qty)+'</b></div>').join('')}
   <div><span>Thành tiền</span><b>${vnd(q.total+q.discount)}</b></div>
   ${q.discount?'<div><span>Giảm giá</span><b>−'+vnd(q.discount)+'</b></div>':''}
   <div class="grand"><span>Tổng số tiền thanh toán</span><b>${vnd(q.total)}</b></div></div>
   <form id="buy" autocomplete="off">
   <fieldset><legend>Thông tin khách hàng</legend>
   <small>Bản duyệt nội bộ. Chỉ nhập thông tin giả lập.</small>
   <label>Họ và tên *<input name="name" required minlength="2" maxlength="70" placeholder="Khách thử"></label>
   <label>Số điện thoại *<input name="phone" type="tel" inputmode="numeric" required maxlength="10" pattern="0[35789][0-9]{8}" title="Nhập 10 chữ số, ví dụ 0900000000" placeholder="0900000000"></label>
   <button type="button" id="sample" class="secondary">Điền thông tin mẫu</button></fieldset>
   <fieldset><legend>Cách nhận bánh</legend>
   <label>Hình thức<select name="methodChoice"><option value="pickup">Nhận tại cửa hàng</option><option value="delivery">Giao tận nơi</option></select></label>
   <label id="dest" hidden>Địa chỉ giao hàng *<input name="address" minlength="6" maxlength="220" placeholder="Số nhà, đường, phường/xã, tỉnh/thành"></label>
   <label><span id="when">Thời gian nhận bánh</span><select name="schedule"><option value="soon">Sớm nhất có thể</option><option value="later">Chọn ngày và giờ</option></select></label>
   <label id="slot" hidden>Ngày và giờ mong muốn (giờ Việt Nam) *<input type="datetime-local" name="due"></label>
   <small>Thời gian mong muốn cần được cửa hàng xác nhận.</small></fieldset>
   <div class="freight"><b id="fee">Nếu chọn giao tận nơi</b><br>Phí vận chuyển sẽ được nhân viên liên hệ báo phí. Tuỳ khu vực sẽ có mức phí khác nhau.</div>
   <details><summary>Điều khoản và điều kiện của website</summary><p>${h(s.policy)}</p></details>
   <label class="check"><input name="accept" required type="checkbox"> Tôi đã đọc và đồng ý với điều khoản và điều kiện của Website *</label>
   <label class="check"><input type="checkbox" name="consent"> Tôi muốn nhận tin ưu đãi qua điện thoại.</label>
   <button class="primary" type="submit">Đặt thử · ${vnd(q.total)}</button></form><button class="secondary" id="back">Sửa giỏ hàng</button>`)
  const f=$('#buy').elements
  function sync(){
   const delivery=f.methodChoice.value==='delivery',later=f.schedule.value==='later'
   $('#dest').hidden=!delivery;f.address.disabled=!delivery;f.address.required=delivery
   $('#when').textContent=delivery?'Thời gian giao hàng':'Thời gian nhận bánh'
   $('#fee').textContent=delivery?'Tổng tiền chưa bao gồm phí vận chuyển':'Nếu chọn giao tận nơi'
   $('#slot').hidden=!later;f.due.disabled=!later;f.due.required=later
   f.due.min=new Date(Math.ceil(Date.now()/60000)*60000+7*3600000).toISOString().slice(0,16)
  }
  $('#sample').onclick=()=>{f.name.value='Khách thử';f.phone.value='0900000000';f.address.value='Địa chỉ giao thử 01'}
  f.methodChoice.onchange=f.schedule.onchange=sync;sync()
  $('dialog').scrollTop=0
  $('#back').onclick=basket
  $('#buy').onsubmit=async e=>{
   e.preventDefault()
   const b=e.target.querySelector('button[type=submit]'),data=new FormData(e.target)
   b.disabled=true
   try{
    sessionStorage.setItem('pending',d.token)
    await api('submit',{...d,total:q.total,phone:data.get('phone'),name:data.get('name'),accept:data.has('accept'),method:data.get('methodChoice'),address:data.get('address')||'',slot:data.get('schedule')==='later'?Date.parse(data.get('due')+':00+07:00'):'soon',consent:data.has('consent')})
    sessionStorage.setItem('orders',JSON.stringify([...new Set([d.token,...keys()])].slice(0,15)))
    sessionStorage.removeItem('pending');sessionStorage.setItem('lastShop',String(d.branch))
    await load(d.branch);await track(d.token)
   }finally{b.disabled=false}
  }
 }
}
const keys=()=>JSON.parse(sessionStorage.getItem('orders')||'[]')
async function track(t){
 const o=await api('track',{token:t})
 modal(`<h2>${h(o.state)}</h2><p>${o.state==="Đã hủy"?"":"Cảm ơn bạn đã chọn bánh 9 Sạch!<br>"}Mã đơn <b>${o.id}</b></p><p>${h(o.branch.name)} · ${h(o.branch.address)}</p><p>${h(handoff(o))}</p>${o.lines.map(i=>h(i.name)+' × '+i.qty).join('<br>')}<p>${o.paid?'Đã trả':o.state==='Đã hủy'?'Giá trị đơn':'Tổng số tiền thanh toán'} ${vnd(o.total)}</p>${o.method==="delivery"?"<p>Tiền bánh chưa bao gồm phí vận chuyển.</p>":""}<button class="primary" id="refresh">Cập nhật trạng thái</button>${o.allowed?'<button class="secondary" id="withdraw">Ngừng nhận ưu đãi</button>':''}<button class="secondary" id="privacy">Yêu cầu xử lý dữ liệu</button>`)
 $('#refresh').onclick=()=>track(t)
 if($('#withdraw'))$('#withdraw').onclick=async()=>{await api('withdraw',{token:t});await track(t)}
 $('#privacy').onclick=async()=>{const kind=prompt('Nhập “Chỉnh sửa” hoặc “Xóa dữ liệu”');if(kind){await api('request',{token:t,kind});alert('Đã ghi nhận yêu cầu')}}
}
$('#orders').onclick=()=>{
 const list=[...new Set([...keys(),sessionStorage.getItem('pending')].filter(Boolean))]
 const m=modal('<h2>Đơn trong phiên này</h2><p>Đóng thẻ trình duyệt sẽ xóa liên kết tra cứu. </p>'+list.map((t,i)=>`<button class="secondary" data-i="${i}">Đơn ${list.length-i} · Tra cứu →</button>`).join(''))
 m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>track(list[b.dataset.i]))
}
$('#cart').onclick=basket
await load(Number(new URLSearchParams(location.search).get('branch'))||1)
if(location.hash==='#khuyen-mai')await deals()
if(location.hash==='#catalog')$('#catalog').scrollIntoView({block:'start'})
if(location.hash==='#store')$('#store').focus()
