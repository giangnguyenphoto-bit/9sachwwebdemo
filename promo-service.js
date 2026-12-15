// Demo only. The original order is the sole ledger for reservations and redemptions.
const promos={
 key:'9sach.demo.m11.v1',
 types:{fixed:'Giảm tiền',percent:'Giảm theo %',trio:'Mua 2 tặng 1',combo:'Combo hai vị',gift:'Tặng bánh theo hóa đơn'},
 uses:{online:'Trực tuyến',counter:'Đổi tại quầy'},
 scopes:{all:'Toàn hệ thống',company:'Cửa hàng công ty',partner:'Đối tác',custom:'Chi nhánh đã chọn'},
 today(offset=0){return new Date(Date.now()+25200000+offset*86400000).toISOString().slice(0,10)},
 enabled(){return config.modules.M11&&gov.on('M11')},
 access(write=false){
  if(!this.enabled())throw Error('M11 đang tắt.');
  guard.need(write?'marketing':'risk');
  if(write)guard.check()
 },
 seed(){
  const base={start:'2026-01-01',end:'2099-12-31',enabled:true,scope:'all',shops:[],source:'',budget:1000000,limit:50,person:3,min:0,use:'online',a:6,b:7,amount:0};
  return {rev:0,items:[
   {...base,code:'SACH20',name:'Giảm 20.000 ₫ cho đơn bánh',type:'fixed',amount:20000,min:150000},
   {...base,code:'GHEQUAY',a:7,name:'Ghé tiệm nhận ưu đãi',type:'percent',amount:10,use:'counter'},
   {...base,code:'THEM1',name:'Thêm một bánh truyền thống',type:'trio'},
   {...base,code:'DOIVI',name:'Truyền thống và lá dứa',type:'combo',amount:30000},
   {...base,code:'QUAMINI',name:'Tặng hộp crepe mini',type:'gift',a:9,min:300000}
  ]}
 },
 read(){const d=JSON.parse(localStorage.getItem(this.key)||'null')||this.seed();if(!Array.isArray(d.items))throw Error('Dữ liệu chương trình không hợp lệ.');return d},
 save(p,rev,create=false){
  this.access(true);const d=this.read(),old=d.items.find(x=>x.code===p.code);
  if(rev!==d.rev)throw Error('Danh sách đã thay đổi. Tải lại trước khi lưu.');
  if(create&&old)throw Error('Mã đã tồn tại. Chọn mã khác.');
  if(!create&&!old)throw Error('Không tìm thấy chương trình.');
  if(p.code.startsWith('TV12'))throw Error('Tiền tố TV12 dành cho thành viên.');
  if(!/^[A-Z0-9]{3,16}$/.test(p.code)||!gov.valid(p.name.replaceAll('₫','đ')))throw Error('Dùng mã 3–16 chữ in hoa hoặc số và tên mẫu tối đa 55 ký tự.');
  if(!Object.hasOwn(this.types,p.type)||!Object.hasOwn(this.uses,p.use)||!Object.hasOwn(this.scopes,p.scope)||p.source&&!Object.hasOwn(marketing.channels,p.source))throw Error('Sai loại chương trình.');
  if(![p.start,p.end].every(t=>/^\d{4}-\d\d-\d\d$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t)||p.end<p.start)throw Error('Kiểm tra ngày áp dụng.');
  if(!Array.isArray(p.shops)||p.scope==='custom'&&!p.shops.length||p.shops.some(id=>!branches.some(b=>b.id===id)))throw Error('Chọn chi nhánh áp dụng.');
  if(![p.a,p.b].every(id=>products.some(x=>x.id===id))||p.type==='combo'&&p.a===p.b)throw Error('Combo cần hai mã bánh khác nhau.');
  if(![p.budget,p.limit,p.min,p.person,p.amount].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e9)||!p.budget||!p.limit||!p.person||p.person>p.limit||p.type==='percent'&&p.amount>100||!['trio','gift'].includes(p.type)&&!p.amount)throw Error('Kiểm tra giá trị, ngân sách và giới hạn lượt.');
  const s=this.stats(p.code);
  if(p.limit<s.count||p.budget<s.cost)throw Error('Hạn mức thấp hơn phần đã dùng và đang giữ.');
  if(old&&s.count&&['type','use','scope','shops','source','a','b','amount','min','start','person'].some(k=>JSON.stringify(p[k])!==JSON.stringify(old[k])))throw Error('Mã đã có đơn. Chỉ đổi tên, hạn kết thúc, tổng lượt, ngân sách và trạng thái.');
  if(old)d.items[d.items.indexOf(old)]=p;else d.items.unshift(p);
  d.rev++;localStorage.setItem(this.key,JSON.stringify(d));guard.audit('M11 · '+(old?'Cập nhật':'Tạo ưu đãi'),p.code,old?JSON.stringify(old):'—',JSON.stringify(p),'Quản lý chương trình')
 },
 rows(){return orderService.read().filter(o=>o.promo&&!o.fixture)},
 stats(code='',rows=this.rows()){
  const all=rows.filter(o=>!code||o.promo.code===code),live=all.filter(o=>!o.cancelled),done=live.filter(o=>o.events.length===5);
  const sum=(ar,f)=>ar.reduce((n,x)=>n+f(x),0);
  return {count:live.length,completed:done.length,cancelled:all.length-live.length,cost:sum(live,o=>o.promo.discount),spent:sum(done,o=>o.promo.discount),net:sum(done,o=>o.subtotal),counter:done.filter(o=>o.promo.redeemed).length}
 },
 source(){
  if(typeof journey==='undefined')return '';
  const visit=journey.active();if(!visit)return '';
  const d=marketing.read(),v=d.visits.find(x=>x.id===visit);return d.links.find(x=>x.id===v?.link)?.source||''
 },
 matches(p,b){return !!b&&(!config.modules.M17||!gov.on('M17')||b.contract?.type!==b.type||b.contract.join||!!p.loyalty)&&(p.scope==='all'||p.scope===b.type||p.scope==='custom'&&p.shops.includes(b.id))},
 status(p){return !p.enabled?'Tạm dừng':p.start>this.today()?'Sắp mở':p.end<this.today()?'Hết hạn':'Đang mở'},
 quote(cart,lines,subtotal){
  const fail=msg=>{throw Error(msg)};
  if(!this.enabled())fail('Ưu đãi đang tắt.');
  guard.check();
  const b=gov.read().shops.find(x=>x.id===cart.branch),p=typeof loyalty!=='undefined'&&cart.voucher?.startsWith('TV12')?loyalty.reward(cart.voucher):this.read().items.find(x=>x.code===cart.voucher);
  if(!p)fail('Không tìm thấy mã mẫu.');
  if(this.status(p)!=='Đang mở')fail('Chương trình chưa mở, đã hết hạn hoặc tạm dừng.');
  if(!this.matches(p,b)||!gov.accepting(b.id))fail('Mã không áp dụng tại cửa hàng này.');
  if(p.use==='counter'&&(cart.mode!=='pickup'||!gov.on('M04')||!config.modules.M04))fail('Cần chọn nhận tại cửa hàng có M04 đang bật.');
  if(p.source&&p.source!==this.source())fail('Cần phiên M08 hợp lệ của kênh '+marketing.channels[p.source]+' đã đồng ý đo lường.');
  if(!subtotal||subtotal<p.min)fail('Tiền bánh chưa đạt mức tối thiểu '+p.min.toLocaleString('vi-VN')+' ₫.');
  const items=lines.map(({id,name,qty,price,size})=>({id,name,qty,price,size}));
  const a=items.find(x=>x.id===p.a),second=items.find(x=>x.id===p.b);
  let discount=p.amount,gross=subtotal,gift='';
  if(p.type==='percent')discount=Math.floor(subtotal*p.amount/100);
  if(p.type==='combo'&&(!a||!second))fail('Cần có đủ hai vị bánh trong combo.');
  if(p.type==='trio'){if(!a||a.qty<3)fail('Thêm ít nhất 3 bánh cùng loại áp dụng vào giỏ.');discount=a.price}
  if(p.type==='gift'){
   const x=service.catalog(cart.branch).find(x=>x.id===p.a);
   if(!x||!x.enabled||x.stock<=(a?.qty||0))fail('Chi nhánh không đủ bánh tặng.');
   discount=x.price;gross+=discount;gift=x.name;
   if(a)a.qty++;else items.push({id:x.id,name:x.name,qty:1,price:x.price,size:x.size})
  }
  if(!discount||discount>gross||p.type==='combo'&&discount>a.price+second.price)fail('Giá trị mã không phù hợp giỏ này.');
  const rows=this.rows(),s=this.stats(p.code,rows),d=guard.business();
  if(s.count>=p.limit)fail('Đã hết lượt sử dụng.');
  if(rows.filter(o=>!o.cancelled&&o.promo.code===p.code&&guard.mine(o)).length>=p.person)fail('Trình duyệt này đã hết lượt.');
  if(s.cost+discount>p.budget||this.stats('',rows).cost+d.spent+discount>d.ceiling)fail('Vượt ngân sách chương trình hoặc trần S07.');
  let balance=discount,base=gross;
  for(const l of items){
   const v=l.qty*l.price;
   l.discount=p.type==='gift'||p.type==='trio'?(l.id===p.a?discount:0):p.type==='combo'?(l.id===p.a?Math.min(v,discount):l.id===p.b?Math.max(0,discount-a.price*a.qty):0):base===v?balance:Math.floor(balance*v/base);
   balance-=l.discount;base-=v
  }
  return {items,gross,net:gross-discount,promo:{...p.loyalty,code:p.code,type:p.type,use:p.use,source:p.source||this.source(),discount,gift}}
 },
 redeem(branch,code,pin){
  guard.check();
  if(!gov.can('orders',branch))guard.deny('M11 · Đổi mã',code);
  const rows=orderService.read(),o=rows.find(x=>x.branch===branch&&x.code===code);
  if(!o||o.cancelled||o.mode!=='pickup'||o.events.length!==4||o.promo?.use!=='counter'||o.promo.redeemed||!pin||pin!==o.promo.pin||guard.hold(o)){
   guard.audit('M11 · Đổi tại quầy',code,'—','Giữ nguyên','Sai mã hoặc trạng thái',branch,'Từ chối');throw Error('Mã sai, đã đổi hoặc đơn chưa sẵn sàng.')
  }
  o.promo.redeemed=Date.now();delete o.promo.pin;orderService.write(rows);guard.audit('M11 · Đổi tại quầy',code,'Đã giữ','Đã đổi',o.promo.code,branch)
 },
 terms(p){
  const cake=id=>products.find(x=>x.id===id)?.name,fee=n=>n.toLocaleString('vi-VN')+' ₫';
  const text={fixed:'Giảm '+fee(p.amount),percent:'Giảm '+p.amount+'%',trio:'Chọn 3 '+cake(p.a)+', miễn phí 1 trong 3',gift:'Tặng 1 '+cake(p.a),combo:cake(p.a)+' + '+cake(p.b)+' giảm '+fee(p.amount)};
  return text[p.type]+(p.min?' · Đơn từ '+fee(p.min):'')+' · '+this.uses[p.use]+(p.source?' · '+marketing.channels[p.source]:'')
 }
};
