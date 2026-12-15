const by=id=>document.getElementById(id);
const shopId=new URLSearchParams(location.search).get('branch');
const available=gov.scope('inventory');
let selected=available.find(b=>b.id===shopId)?.id||available.find(b=>b.id===service.load().branch)?.id||available[0]?.id;
let loaded,dirty=false,conflict=false,continuation;
const shopName=()=>service.stores().find(b=>b.id===selected)?.name;
const itemState=p=>!p.enabled?'hidden':p.stock===0?'empty':p.stock<=3?'low':'ok';
const states={hidden:'Ngưng bán',low:'Sắp hết',empty:'Hết bánh',ok:'Đang bán'};
function ask(title,body,callback){
 by('askTitle').textContent=title;by('askBody').textContent=body;continuation=callback;by('confirmBox').showModal()
}
function notice(msg,err=false){by('feedback').textContent=msg;by('feedback').className=err?'red':''}
function buildRow(p){
 const prod=products.find(x=>x.id===p.id),id=p.id;
 return '<div class="sku" id="row'+id+'"><div class="product"><img src="assets/'+id+'.webp" alt=""><div><b>'+prod.name+'</b><small>'+prod.size+' · <span class="flag" id="status'+id+'"></span></small></div></div>'+
 '<label><span class="mobile">Giá bán (₫)</span><input id="price'+id+'" aria-label="Giá bán '+prod.name+'" type="number" min="1" step="1" inputmode="numeric" value="'+p.price+'"></label>'+
 '<label><span class="mobile">Tồn khả dụng</span><input id="stock'+id+'" aria-label="Tồn khả dụng '+prod.name+'" type="number" min="0" step="1" inputmode="numeric" value="'+p.stock+'"></label>'+
 '<label class="switch"><input id="enabled'+id+'" type="checkbox" aria-label="Bán '+prod.name+'" '+(p.enabled?'checked':'')+'><span></span></label></div>'
}
function collect(){
 const value={accept:by('accept').checked,delivery:by('delivery').checked};
 for(const k of ['open','close','near','far','feeA','feeB'])value[k]=by(k).value===''?NaN:Number(by(k).value);
 value.items=loaded.items.map(({id})=>({id,enabled:by('enabled'+id).checked,price:by('price'+id).valueAsNumber,stock:by('stock'+id).valueAsNumber}));
 return value
}
function report(data=collect(),filterNow=false){
 const count=k=>data.items.filter(p=>itemState(p)===k).length;
 by('numbers').innerHTML=[
 ['Đang mở bán',data.items.length-count('hidden'),'Gồm cả bánh đã hết'],
 ['Tồn khả dụng',data.items.filter(p=>p.enabled&&p.stock>0).reduce((n,p)=>n+p.stock,0),'Đơn vị đang mở bán'],
 ['Sắp hết',count('low'),'Còn từ 1 đến 3'],
 ['Hết bánh',count('empty'),count('hidden')+' loại ngưng bán']
 ].map(([title,n,sub])=>'<div class="metric">'+title+'<b>'+n+'</b><small>'+sub+'</small></div>').join('');
 for(const p of data.items){
  const k=itemState(p),tag=by('status'+p.id);
  tag.textContent=states[k];tag.className='flag '+k;
  if(filterNow)by('row'+p.id).hidden=by('filter').value!=='all'&&by('filter').value!==k
 }
 by('noMatch').hidden=data.items.some(p=>!by('row'+p.id).hidden);
 by('acceptNote').textContent=data.accept?'Nhận đơn mới trên website.':'Tạm ngưng nhận đơn mới. Đơn đã tạo vẫn được xử lý.';
 by('deliveryNote').textContent=data.delivery?'Phí giao theo khoảng cách từ cửa hàng.':'Chỉ cho phép nhận bánh tại cửa hàng.';
 by('zones').disabled=!data.delivery;
 const km=n=>Number.isFinite(n)?n.toLocaleString('vi-VN'):'…';
 by('rangeA').textContent='Đến '+km(data.near)+' km';
 by('rangeB').textContent='Trên '+km(data.near)+' đến '+km(data.far)+' km';
 by('save').disabled=!dirty||conflict;by('discard').disabled=!dirty&&!conflict;
}
function loadShop(msg){
 loaded=inventory.read(selected);dirty=false;conflict=!!loaded.error;
 by('shop').value=selected;by('filter').value='all';
 by('back').href='store.html?branch='+encodeURIComponent(selected);
 history.replaceState(null,'','?branch='+encodeURIComponent(selected));
 by('products').innerHTML=loaded.items.map(buildRow).join('');
 const policy=gov.read();
 for(const p of loaded.items){
  const field=by('price'+p.id);
  field.disabled=!gov.can('price',selected,policy)||policy.prices[p.id]!=null;
  if(field.disabled)field.title=policy.prices[p.id]!=null?'Áp dụng giá toàn hệ thống':'Tài khoản chưa được cấp quyền sửa giá'
 }
 for(const k of ['accept','delivery'])by(k).checked=loaded[k];
 for(const k of ['open','close','near','far','feeA','feeB'])by(k).value=String(loaded[k]);
 by('conflict').hidden=!conflict;
 by('conflict').textContent=conflict?'Không đọc được dữ liệu. Kiểm tra quyền lưu của trình duyệt và khôi phục dữ liệu mẫu nếu cần.':'';
 notice(msg||'Đang xem '+shopName()+(gov.can('price',selected,policy)?'':' · Bạn không được điều chỉnh giá')+(Object.keys(policy.prices).length?' · Giá chung do quản trị viên đặt':''));report(loaded,true)
}
function changed(e){
 if(e.target.id==='filter'){report(collect(),true);return}
 dirty=true;notice('Chưa lưu · '+shopName());report()
}
function reloadIfChanged(){
 const next=inventory.read(selected);
 if(next.version===loaded.version)return;
 if(!dirty){loadShop('Đã cập nhật theo dữ liệu mới.');return}
 conflict=true;by('save').disabled=true;by('conflict').hidden=false;
 by('conflict').textContent='Tồn kho hoặc cấu hình đã thay đổi ở thẻ khác. Bấm Bỏ thay đổi để tải lại trước khi chỉnh sửa.';
 notice('Dữ liệu đã thay đổi. Cần tải lại.',true);
}
function submit(e){
 e.preventDefault();
 if(!dirty||conflict)return;
 try{
  const data=inventory.validate(selected,collect());
  const commit=()=>{
   try{inventory.save(selected,data,loaded.version);loadShop('Đã lưu · '+shopName())}
   catch(error){reloadIfChanged();if(!conflict)notice('Không lưu được. Kiểm tra dung lượng và quyền lưu trình duyệt.',true)}
  };
  if(loaded.accept&&!data.accept)ask('Tạm ngưng nhận đơn?',shopName()+' sẽ ngừng nhận đơn mới. Các thay đổi khác trong biểu mẫu cũng được lưu.',commit);
  else commit()
 }catch(error){
  by('filter').value='all';report(collect(),true);notice(error.message,true)
 }
}
function initInventory(){
 gov.identity(by('identity'));by('resetOne').hidden=!gov.owner();
 if(!inventory.active()||!selected||!gov.on('M05')){by('fail').hidden=false;by('fail').textContent=gov.on('M05')&&!selected?'Bạn chưa có quyền chỉnh sửa kho tại chi nhánh nào.':'Cấu hình cửa hàng đang tạm đóng.';return}
 by('shop').innerHTML=available.map(b=>'<option value="'+b.id+'">'+b.name+'</option>').join('');
 for(const k of ['open','close']){
  by(k).innerHTML=Array.from({length:48},(_,i)=>{
   const n=(i+(k==='close'?1:0))/2;
   return '<option value="'+n+'">'+inventory.clock(n)+'</option>'
  }).join('')
 }
 by('shop').onchange=()=>{
  const id=by('shop').value;
  const go=()=>{selected=id;loadShop()};
  if(dirty){by('shop').value=selected;ask('Chuyển chi nhánh?','Các chỉnh sửa chưa lưu tại '+shopName()+' sẽ bị bỏ.',go)}
  else go()
 };
 by('settings').oninput=changed;by('settings').onchange=changed;by('settings').onsubmit=submit;
 by('proceed').onclick=()=>{by('confirmBox').close();continuation?.()};
 by('cancel').onclick=()=>by('confirmBox').close();
 by('discard').onclick=()=>loadShop('Đã tải lại dữ liệu của chi nhánh.');
 by('resetOne').onclick=()=>ask('Khôi phục '+shopName()+'?','Đưa giá, tồn ban đầu, giờ và vùng giao về mặc định. Giữ nguyên lịch sử đơn và số bánh đã đặt từ M05.',()=>{
  try{inventory.reset(selected);loadShop('Đã khôi phục · '+shopName())}catch{notice('Không thể khôi phục dữ liệu chi nhánh.',true)}
 });
 window.addEventListener('storage',e=>{if([inventory.key,inventory.ordersKey].includes(e.key))reloadIfChanged()});
 window.addEventListener('pageshow',e=>{if(e.persisted)reloadIfChanged()});
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 loadShop();by('screen').hidden=false
}
initInventory();
