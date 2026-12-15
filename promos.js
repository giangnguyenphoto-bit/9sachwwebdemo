(()=>{
 const P=promos,g=guard,$=id=>document.getElementById(id),modal=$('edit');
 const money=n=>n.toLocaleString('vi-VN')+' ₫',esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 const options=(items,sel)=>Object.entries(items).map(([k,v])=>'<option value="'+esc(k)+'" '+(String(sel)===k?'selected':'')+'>'+esc(v)+'</option>').join('');
 const sources=marketing.channels,byBranch=Object.fromEntries(branches.map(b=>[b.id,b.name])),cakes=Object.fromEntries(products.map(p=>[p.id,p.name]));
 const btn=(op,label,id)=>'<button data-op="'+op+'" data-code="'+esc(id)+'">'+label+'</button>';
 let config11,editing,rev,timer,write;
 function notify(t){$('note').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('note').textContent='',4300)}
 function programCard(p,all){
  const s=P.stats(p.code,all),live=P.status(p),scope=p.scope==='custom'?p.shops.length+' chi nhánh':P.scopes[p.scope];
  return '<article class="ticket"><div class="line11"><img class="photo" src="assets/'+Number(p.type==='combo'?p.b:p.a)+'.webp" alt=""><div><span class="code">'+esc(p.code)+'</span><h2>'+esc(p.name)+'</h2></div></div><p>'+esc(P.terms(p))+'</p><small>'+scope+' · '+(p.source?sources[p.source]:'Mọi kênh')+'<br>'+p.start.split('-').reverse().join('/')+' – '+p.end.split('-').reverse().join('/')+'</small><div><small>'+s.count+' / '+p.limit+' lượt · '+money(s.cost)+' / '+money(p.budget)+'</small><div class="track"><div style="width:'+Math.min(100,s.cost*100/p.budget)+'%"></div></div></div><footer><span class="'+(live==='Đang mở'?'good':'muted')+'">'+live+'</span><div>'+btn('report','Hiệu quả',p.code)+' '+(write?btn('edit','Sửa',p.code)+' '+btn('toggle',p.enabled?'Tạm dừng':'Bật',p.code):'')+'</div></footer></article>'
 }
 function render(){
  try{
   P.access();write=g.has('marketing');config11=P.read();
   $('actor').textContent=g.roles[g.active().role]+' · Phiên';$('marketingLink').hidden=!write||!marketing.enabled();$('create').hidden=!write;
   $('failure').hidden=true;$('app').hidden=false;
   const view=['report','history'].includes(location.hash.slice(1))?location.hash.slice(1):'programs';
   document.querySelectorAll('nav a').forEach(a=>a.setAttribute('aria-current',a.hash==='#'+view?'page':'false'));
   const code=$('program').value,b=$('branch').value,ch=$('channel').value,shop=branches.find(x=>x.id===b);
   $('program').innerHTML=options({'':'Mọi mã',...Object.fromEntries(config11.items.map(p=>[p.code,p.code]))},code);
   const all=P.rows(),rows=all.filter(o=>(!code||o.promo.code===code)&&(!b||o.branch===b)&&(!ch||(o.promo.source||'none')===ch));
   const items=config11.items.filter(p=>(!code||code===p.code)&&(!b||P.matches(p,shop))&&(!ch||!p.source||p.source===ch));
   const s=P.stats('',rows),d=g.business(),left=d.ceiling-d.spent-P.stats('',all).cost;
   $('metrics').innerHTML=[['Tiền bánh sau giảm',money(s.net)],['Đơn hoàn tất',s.completed],['Giá trị ưu đãi đã dùng',money(s.spent)],['Đang giữ',money(s.cost-s.spent)]].map(([a,v])=>'<div><small>'+a+'</small><b>'+v+'</b></div>').join('');
   $('budget').textContent=(g.paused()?'Đang dừng khẩn cấp. ':'')+'Trần S07 toàn chuỗi còn '+money(left)+' / '+money(d.ceiling)+'. Chi phí quà tính theo giá bán mẫu. Không phát hành mã thật.';
   const empty='<p class="box">Chưa có dữ liệu phù hợp.</p>';
   if(view==='programs')$('results').innerHTML='<p class="desc">Các thẻ hiển thị hạn mức chung của từng mã. Mỗi đơn chỉ dùng một mã. Thử trong <a href="./"><u>giỏ hàng</u></a>.</p><div class="deck">'+(items.map(p=>programCard(p,all)).join('')||empty)+'</div>';
   if(view==='report'){
    const groups=(title,values,key)=>'<section class="box"><h2>'+title+'</h2>'+values.map(([id,label])=>{
     const list=rows.filter(x=>key(x)===id),r=P.stats('',list);if(!list.length)return '';
     return '<div class="item"><div><b>'+esc(label)+'</b><small>'+r.completed+' hoàn tất · '+r.counter+' đổi tại quầy · '+r.cancelled+' hủy / từ chối · '+(r.count-r.completed)+' đang xử lý</small></div><div><b>'+money(r.net)+'</b><small>Ưu đãi '+money(r.spent)+' · '+(r.spent?(r.net/r.spent).toLocaleString('vi-VN',{maximumFractionDigits:2})+' ₫ tiền bánh / 1 ₫ ưu đãi':'Chưa phát sinh ưu đãi hoàn tất')+'</small></div></div>'
    }).join('')+'</section>';
    $('results').innerHTML='<p class="desc">Toàn bộ kỳ demo · Chỉ tính đơn hoàn tất, không gồm phí giao. Tỷ lệ tiền bánh trên ưu đãi chưa trừ giá vốn hay hoàn tiền sau bán. Nguồn lấy từ phiên M08 có đồng ý.</p>'+(rows.length?groups('Theo chương trình',[...config11.items.map(p=>[p.code,p.code+' · '+p.name]),...[...new Set(rows.filter(o=>o.promo.buyer!=null).map(o=>o.promo.code))].map(code=>[code,code+' · Thành viên M12'])],o=>o.promo.code)+groups('Theo kênh',Object.entries({...sources,none:'Không xác định'}),o=>o.promo.source||'none')+groups('Theo cửa hàng',Object.entries(byBranch),o=>o.branch):empty)
   }
   if(view==='history')$('results').innerHTML=rows.length?'<section class="box"><h2>Đơn đã áp dụng mã</h2>'+rows.map(o=>'<div class="item"><div><b>'+esc(o.promo.code)+' · '+esc(o.code)+'</b><small>'+esc(byBranch[o.branch])+' · '+new Date(o.events[0]).toLocaleString('vi-VN',{timeZone:config.timeZone})+' · '+esc(sources[o.promo.source]||'Không xác định')+'</small></div><div><b>'+money(o.promo.discount)+'</b><small>'+esc(orderService.status(o))+' · '+(o.cancelled?'Đã trả lượt':o.promo.redeemed?'Đã đổi tại quầy':P.uses[o.promo.use])+'</small></div></div>').join('')+'</section>':empty
  }catch(e){$('app').hidden=true;$('create').hidden=true;$('failure').hidden=false;$('failure').textContent=e.message}
 }
 function editor(p){
  P.access(true);editing=p?.code;rev=config11.rev;
  const v=p||{...P.seed().items[0],start:P.today(),end:P.today(30),name:'',code:'',min:0};
  const input=(k,label,t='text',args='')=>'<label id="f-'+k+'">'+label+'<input id="v-'+k+'" type="'+t+'" value="'+esc(v[k])+'" '+args+' required></label>';
  const select=(k,label,values)=>'<label id="f-'+k+'">'+label+'<select id="v-'+k+'">'+options(values,v[k])+'</select></label>';
  $('title').textContent=p?'Sửa '+p.code:'Tạo chương trình mẫu';
  $('fields').innerHTML='<p class="tip">Chỉ dùng tên và mã giả lập. Không điền thông tin khách hàng. Ngày áp dụng theo giờ Việt Nam.</p><div class="fields">'+
   input('name','Tên chương trình','text','maxlength="55"')+input('code','Mã · 3–16 chữ hoặc số','text','maxlength="16" '+(editing?'readonly':''))+
   select('type','Hình thức',P.types)+select('use','Cách sử dụng',P.uses)+select('a','Bánh áp dụng / quà tặng',cakes)+select('b','Vị thứ hai',cakes)+input('amount','Giá trị giảm','number','min="0"')+input('min','Tiền bánh tối thiểu (₫)','number','min="0"')+
   select('scope','Phạm vi',P.scopes)+select('source','Nguồn M08',{'':'Mọi kênh',...sources})+
   '<div class="full branches" id="shops">'+branches.map(b=>'<label><input type="checkbox" value="'+esc(b.id)+'" '+(v.shops.includes(b.id)?'checked':'')+'>'+esc(b.name)+'</label>').join('')+'</div>'+
   input('start','Từ ngày','date')+input('end','Đến hết ngày','date')+input('limit','Tổng lượt','number','min="1"')+input('person','Lượt mỗi trình duyệt','number','min="1"')+input('budget','Ngân sách (₫)','number','min="1"')+select('enabled','Trạng thái',{true:'Bật',false:'Tạm dừng'})+'</div><small>Khoản giảm cố định, combo hoặc quà áp dụng một lần mỗi đơn. Mã theo nguồn yêu cầu phiên M08 đang hoạt động và có đồng ý đo lường.</small>';
  function fields(){
   const type=$('v-type').value;
   $('f-a').hidden=!['combo','trio','gift'].includes(type);$('f-b').hidden=type!=='combo';$('shops').hidden=$('v-scope').value!=='custom';
   $('f-amount').hidden=['gift','trio'].includes(type);$('f-amount').firstChild.textContent=type==='percent'?'Mức giảm (%)':'Mức giảm (₫)';
   $('v-amount').required=!$('f-amount').hidden
  }
  $('v-type').onchange=fields;$('v-scope').onchange=fields;fields();$('problem').hidden=true;modal.showModal();modal.scrollTop=0
 }
 $('form').onsubmit=e=>{
  e.preventDefault();
  try{
   const p={};for(const k of Object.keys(P.seed().items[0])){
    if(k==='shops')continue;
    const v=$('v-'+k).value.trim();p[k]=['amount','min','a','b','limit','person','budget'].includes(k)?Number(v):k==='enabled'?v==='true':k==='code'?v.toUpperCase():v
   }
   p.shops=p.scope==='custom'?[...document.querySelectorAll('#shops input:checked')].map(x=>x.value):[];
   P.save(p,rev,!editing);modal.close();$('clear').click();location.hash='programs';notify('Đã lưu '+p.code)
  }catch(e){$('problem').textContent=e.message;$('problem').hidden=false;$('problem').scrollIntoView({block:'nearest'})}
 };
 $('create').onclick=()=>{try{editor()}catch(e){notify(e.message)}};$('close').onclick=()=>modal.close();
 $('branch').innerHTML=options({'':'Mọi cửa hàng',...byBranch});$('channel').innerHTML=options({'':'Mọi nguồn',...sources,none:'Không xác định'});
 const filters=['program','branch','channel'];for(const id of filters)$(id).onchange=render;
 $('clear').onclick=()=>{filters.forEach(id=>$(id).value='');render()};
 $('results').onclick=e=>{
  const b=e.target.closest('[data-op]');if(!b)return;
  const p=config11.items.find(x=>x.code===b.dataset.code);
  try{
   if(b.dataset.op==='edit')editor(p);
   if(b.dataset.op==='report'){$('program').value=p.code;location.hash='report';render()}
   if(b.dataset.op==='toggle'){P.save({...p,enabled:!p.enabled},config11.rev);render();notify(p.enabled?'Đã dừng áp dụng mới. Đơn cũ được giữ ưu đãi.':'Đã bật '+p.code)}
  }catch(e){notify(e.message)}
 };
 window.addEventListener('hashchange',()=>{modal.close();render();window.scrollTo(0,0)});
 window.addEventListener('storage',e=>{if([P.key,orderService.key,'9s.security.ops'].includes(e.key))render()});
 render()
})();
