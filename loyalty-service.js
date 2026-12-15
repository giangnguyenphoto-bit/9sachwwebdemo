// Local loyalty adapter. Derive every balance from the order ledger, never from sync events.
const loyalty={
 key:'9sach.demo.m12.v1',
 levels:[['Bạc',0],['Vàng',500000],['Kim Cương',1500000]],
 gifts:[
  {title:'Giảm 10.000 ₫',cost:10,amount:10000,min:50000,pic:6},
  {title:'Tặng hộp crepe mini',cost:50,min:100000,pic:9},
  {title:'Sinh nhật giảm 20.000 ₫',cost:0,amount:20000,min:100000,pic:7}
 ],
 enabled(){return !!config.modules.M12&&gov.on('M12')},
 need(){if(!this.enabled())throw Error('Chương trình thành viên đang tắt.')},
 date(){return new Date(Date.now()+7*3600000).toISOString().slice(0,10)},
 id(i){return 'KH-'+String(i+1).padStart(3,'0')},
 read(){
  const d=JSON.parse(localStorage.getItem(this.key)||'{"members":[],"runs":[]}');
  if(!Array.isArray(d?.members)||!Array.isArray(d.runs))throw Error('Không đọc được dữ liệu thành viên.');
  return d
 },
 write(d){localStorage.setItem(this.key,JSON.stringify(d))},
 mine(i){return this.enabled()&&this.read().members.find(m=>m.buyer===i&&m.browser===guard.id())},
 join(i,month,yes){
  this.need();guard.check();
  if(!guard.publicPage||!yes||!Number.isInteger(i)||!orderConfig.buyers[i]||!Number.isInteger(month)||month<1||month>12)throw Error('Chọn hồ sơ, tháng sinh mẫu và xác nhận tham gia.');
  const d=this.read();if(d.members.some(m=>m.buyer===i))throw Error('Hồ sơ này đã đăng ký.');
  const m={id:this.id(i),buyer:i,browser:guard.id(),month,joined:Date.now()};
  d.members.push(m);this.write(d);guard.audit('M12 · Tham gia',m.id,'Chưa tham gia','Bạc','Khách đồng ý lưu hồ sơ mẫu');return m
 },
 points(amount){return Math.floor(amount/10000)},
 info(m){
  this.need();
  const ops=guard.business(),refund=new Set(ops.transactions.filter(t=>t.status==='Đã hoàn mẫu').map(t=>t.code));
  const orders=orderService.read().filter(o=>!o.fixture&&o.member===m.id&&o.fields.buyers===m.buyer&&o.browser===m.browser);
  let earned=0,spent=0,held=0,money=0,n=0,last=0,birthday=false;
  const history=orders.map(o=>{
   const voided=!!o.cancelled||refund.has(o.code),done=!voided&&o.events.length===5;
   const cost=o.promo?.points||0,add=done?this.points(o.subtotal):0;
   if(done){earned+=add;spent+=cost;money+=o.subtotal;n++;last=Math.max(last,o.events[4])}
   if(!voided&&!done)held+=cost;
   if(!voided&&o.promo?.birthday===this.date().slice(0,4))birthday=true;
   return {code:o.code,at:o.events[0],branch:o.branch,pos:!!o.pos,amount:o.subtotal,add,cost,done,voided,synced:!!ops.kiot?.sent?.[o.code],
    state:refund.has(o.code)?'Đã hoàn tiền':orderService.status(o)}
  });
  const tier=this.levels.filter(x=>money>=x[1]).length-1;
  const days=last?Math.floor((Date.now()+25200000)/86400000)-Math.floor((last+25200000)/86400000):null;
  const group=!n?'Chưa mua':days>90?'Lâu chưa mua':days>60?'Có nguy cơ':n===1?'Khách mới':'Quay lại';
  return {history,earned,spent,held,money,n,days,birthday,group,tier,level:this.levels[tier][0],balance:earned-spent-held}
 },
 code(i,j){return 'TV12'+(i+1)+(j+1)},
 reward(code){
  this.need();guard.check();
  if(!guard.publicPage||!/^TV12[12][123]$/.test(code))throw Error('Mã thành viên không hợp lệ.');
  const i=Number(code[4])-1,j=Number(code[5])-1,m=this.mine(i);
  if(!m)throw Error('Cần đăng ký đúng hồ sơ thành viên.');
  const s=this.info(m),gift=this.gifts[j];
  if(s.balance<gift.cost)throw Error('Điểm khả dụng không đủ.');
  if(j===2&&(m.month!==Number(this.date().slice(5,7))||s.birthday))throw Error('Chưa đến tháng sinh nhật hoặc đã dùng ưu đãi năm nay.');
  return {...promos.seed().items[0],code,name:gift.title,type:j===1?'gift':'fixed',a:gift.pic,amount:gift.amount||0,min:gift.min,person:1e6,limit:1e6,budget:1e9,
   loyalty:{buyer:i,points:gift.cost,birthday:j===2?this.date().slice(0,4):''}}
 },
 attach(o){
  const tv=o.promo?.buyer;
  if(tv!=null&&tv!==o.fields.buyers)throw Error('member');
  const m=this.mine(o.fields.buyers);
  if(tv!=null&&!m)throw Error('member');
  if(m)o.member=m.id
 },
 pass(i,branch,sku,qty,ref){
  this.need();guard.check();const d=this.read(),m=d.members.find(x=>x.buyer===i&&x.browser===guard.id());
  if(!guard.publicPage||!m)throw Error('Chưa đăng ký.');
  const p=this.product(branch,sku,qty);
  const pin=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);
  if(d.members.some(x=>x.pass?.pin===pin))throw Error('Hãy tạo mã khác.');
  m.pass={ref,branch,sku,qty,total:p.price*qty,pin,expires:Date.now()+900000,token:guard.uid()};
  this.write(d);guard.audit('M12 · Tạo mã tại quầy',m.id,'—','15 phút','Xác nhận mua tại quầy mẫu',branch)
 },
 product(branch,sku,qty){
  if(!gov.on('M04')||!config.modules.M04||!gov.accepting(branch)||!gov.on('M03'))throw Error('Chi nhánh chưa nhận đơn.');
  const p=service.catalog(branch).find(x=>x.id===sku);
  if(!p||p.paused||!p.enabled||!Number.isInteger(qty)||qty<1||qty>3||qty>p.stock)throw Error('Kiểm tra lại tồn kho hoặc số lượng.');
  return p
 },
 counter(branch,pin,token){
  this.need();guard.check();
  if(!gov.can('orders',branch))guard.deny('M12 · Xác nhận tại quầy');
  const d=this.read(),m=d.members.find(x=>x.pass?.pin===pin&&x.pass.branch===branch);
  const pass=m?.pass,rows=orderService.read(),t=Date.now();
  if(!pass||pass.expires<=t||rows.some(o=>o.pos===pass.token)||token&&token!==pass.token){
   guard.audit('M12 · Kiểm tra mã',branch,'—','—','Sai mã, hết hạn hoặc đã dùng',branch,'Từ chối');throw Error('Mã không thuộc cửa hàng, hết hạn hoặc đã dùng.')
  }
  const p=this.product(branch,pass.sku,pass.qty);
  if(p.price*pass.qty!==pass.total)throw Error('Giá đã đổi. Khách cần tạo lại mã.');
  if(!token)return {token:pass.token,id:m.id,name:p.name,qty:pass.qty,total:pass.total};
  const code='DEMO-'+guard.uid().replaceAll('-','').slice(0,10).toUpperCase();
  if(rows.some(x=>x.code===code))throw Error('Trùng mã đơn mẫu.');
  const o={code,branch,shop:branches.find(x=>x.id===branch).name,mode:'pickup',date:this.date(),time:new Date(t+25200000).toISOString().slice(11,16),region:'',
   lines:[{id:p.id,name:p.name,size:p.size,qty:pass.qty,price:p.price}],subtotal:pass.total,fee:0,total:pass.total,fields:{buyers:m.buyer,payments:0,notes:0},
   trackStock:!!config.modules.M05,events:[t,t,t,t,t],member:m.id,browser:m.browser,consentAt:m.joined,pos:pass.token};
  if(typeof aff!=='undefined')aff.attach(o,pass.ref);
  guard.process(o);orderService.write([o,...rows]);delete m.pass;this.write(d);
  guard.audit('M12 · Mua tại quầy',code,'—','+'+this.points(o.total)+' điểm','Giao dịch mẫu · '+m.id,branch);return o
 },
 audience(sample=false){
  this.need();guard.need('marketing');const crmOn=gov.on('M09')&&config.modules.M09;
  if(sample||crmOn)crm.scope();
  if(sample)return crm.profiles('sample').profiles.map(p=>({id:p.id,yes:p.yes,days:p.days,group:crm.segments[p.segment],money:p.money,level:this.levels.filter(x=>x[1]<=p.money).at(-1)[0],balance:null,n:p.n}));
  return this.read().members.map(m=>({id:m.id,yes:!!crmOn&&crm.preferences(m.id)[0]?.yes===true,...this.info(m)}))
 },
 run(sample,ids){
  guard.check();const eligible=this.audience(sample).filter(x=>x.days>60&&x.yes&&ids.includes(x.id));
  if(!eligible.length)throw Error('Không còn thành viên đủ điều kiện.');
  const d=this.read(),entry={at:Date.now(),sample,ids:eligible.map(x=>x.id)};
  d.runs.unshift(entry);this.write(d);guard.audit('M12 · Mời quay lại',sample?'Minh họa M09':'Thành viên','—',eligible.length+' hồ sơ','Mô phỏng, không gửi tin');return eligible.length
 }
};
