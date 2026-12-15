// M09: derived views only. No phone numbers, delivery addresses or real messages.
const crm={
 key:'9sach.demo.m09.v1',
 segments:{none:'Chưa mua',new:'Khách mới',repeat:'Quay lại',vip:'VIP',risk:'Có nguy cơ',lost:'Lâu chưa mua'},
 templates:{
  thanks:'Cảm ơn bạn đã chọn 9 Sạch! Lần tới ghé tiệm, bạn muốn thử vị bánh nào?',
  return:'Lâu rồi mình chưa gặp nhau. Ghé 9 Sạch xem hôm nay có vị bánh nào bạn thích nha!',
  favorite:'Bạn còn nhớ vị {cake} không? Ghé tiệm xem lại món bánh quen của mình nha!'
 },
 enabled(){return !!config.modules.M09&&gov.on('M09')},
 scope(){const a=gov.scope('crm');if(!a.length)throw Error('M09 đang tắt hoặc tài khoản chưa được cấp quyền xem hồ sơ.');return a},
 owner(){this.scope();if(!gov.owner())throw Error('Chỉ quản trị viên được thực hiện thao tác này.')},
 read(){
  const s=JSON.parse(localStorage.getItem(this.key)||'{"choices":[],"runs":[]}');
  if(!Array.isArray(s?.choices)||!Array.isArray(s?.runs))throw Error('Không đọc được thiết lập CRM.');
  return s
 },
 write(d){localStorage.setItem(this.key,JSON.stringify(d))},
 localId(i){return 'KH-'+String(i+1).padStart(3,'0')},
 localOrders(){
  return (typeof guard!=="undefined"&&guard.publicPage?orderService.customerRows():orderService.read()).filter(o=>!o.fixture&&o.consentAt&&Number.isInteger(o.fields.buyers)&&orderConfig.buyers[o.fields.buyers])
 },
 preferences(id,d=this.read(),rows=this.localOrders()){
  const events=rows.filter(o=>!o.pos&&this.localId(o.fields.buyers)===id).map(o=>({at:o.consentAt,yes:o.marketing===true,via:'Lựa chọn khi đặt bánh'}));
  return [...d.choices.filter(x=>x.id===id),...events].sort((a,b)=>b.at-a.at)
 },
 choice(id,yes,via){
  if(!this.enabled()||typeof yes!=='boolean')throw Error('Chưa thể cập nhật.');
  const sample=/^MH-\d{3}$/.test(id);
  if(sample||via!=='customer')this.owner();
  if(!sample&&!this.localOrders().some(o=>this.localId(o.fields.buyers)===id))throw Error('Hồ sơ không còn tồn tại.');
  if(!sample&&yes&&via!=='customer')throw Error('Chỉ người đặt được đăng ký lại.');
  if(sample&&via==='customer')throw Error('Hồ sơ không hợp lệ.');
  const d=this.read();
  if(typeof guard!=="undefined")guard.audit('Quyền nhận tin',id,this.preferences(id,d)[0]?.yes?'Đồng ý':'Không nhận',yes?'Đồng ý':'Không nhận',via);
  d.choices.unshift({id,yes,at:Date.now(),via:sample?'Tình huống minh họa':via==='customer'?'Người đặt mẫu':'Quản trị viên ghi nhận rút lại'});
  this.write(d);gov.log('Cập nhật nhận tin',id+' · '+(yes?'Đồng ý':'Không nhận'))
 },
 day(t){return Math.floor((t+7*3600000)/86400000)},
 score(days,n,money){
  if(!n)return {r:0,f:0,m:0,label:'—',segment:'none'};
  const r=days<=7?5:days<=30?4:days<=60?3:days<=90?2:1;
  const f=n>=8?5:n>=5?4:n>=3?3:n>=2?2:1;
  const m=money>=1500000?5:money>=900000?4:money>=500000?3:money>=250000?2:1;
  const segment=days>90?'lost':days>60?'risk':n>=5&&money>=900000?'vip':n===1?'new':'repeat';
  return {r,f,m,label:[r,f,m].join(' · '),segment}
 },
 sample(now){
  const rows=[],sources=Object.keys(marketing.channels),day=86400000,base=this.day(now)*day-7*3600000;
  for(let i=0;i<48;i++){
   const k=i%8,n=[1,2,5,8,4,3,0,6][k],since=[2,13,22,4,67,103,0,35][k]+i%5;
   const count=n+(i%4===0||!n?1:0);
   for(let j=0;j<count;j++){
    const b=branches[(i+(j%3===1?1:0))%branches.length],p=products[(i+(j%4===3?1:0))%products.length];
    const end=Math.min(now,base-(since+j*14)*day+36000000),qty=1+(j%3===0?1:0);
    rows.push({id:'MH-'+String(i+1).padStart(3,'0'),name:'Khách minh họa '+String(i+1).padStart(2,'0'),branch:b.id,
     code:'MH-'+(i+1)+'-'+(j+1),mode:j%2?'delivery':'pickup',marketing:i%3!==0,consentAt:end-2400000,
     events:j<n?[end-2400000,end-2100000,end-1800000,end-900000,end]:[end-2400000],
     cancelled:j<n?null:{by:i%2?'store':'customer',at:end-1200000},subtotal:p.price*qty,lines:[{id:p.id,name:p.name,qty,price:p.price}],
     source:sources[(i+j)%sources.length],campaign:'minh-hoa-09'})
   }
  }
  return rows
 },
 profiles(mode,branch='',now=Date.now()){
  const shops=this.scope(),allow=new Map(shops.map(s=>[s.id,s.name]));
  if(branch&&!allow.has(branch))throw Error('Không có quyền xem chi nhánh này.');
  const d=this.read(),demo=mode==='sample';
  const all=demo?this.sample(now):this.localOrders();
  const links=new Map();let sourceError=false;
  if(!demo&&marketing.enabled()){
   try{
    const db=marketing.read(),index=new Map(db.links.map(l=>[l.id,l]));
    for(const visit of db.visits)if(visit.identify===true&&index.has(visit.link))links.set(visit.id,index.get(visit.link))
   }catch{sourceError=true}
  }
  const grouped=new Map();
  for(const o of all){
   if(!allow.has(o.branch)||branch&&branch!==o.branch)continue;
   const id=demo?o.id:this.localId(o.fields.buyers),entry=grouped.get(id)||{id,name:demo?o.name:orderConfig.buyers[o.fields.buyers].split(' · ')[0],orders:[]};
   const match=links.get(o.visit);
   entry.orders.push({code:o.code,branch:o.branch,shop:allow.get(o.branch),at:o.events[0],end:storeService.stage(o)==='done'?o.events[4]:null,
    stage:storeService.stage(o),status:orderService.status(o),mode:o.mode,subtotal:o.subtotal,lines:o.lines.map(l=>({id:l.id,name:l.name,qty:l.qty})),
    source:demo?o.source:match?.source||'',campaign:demo?o.campaign:match?.campaign||''});
   grouped.set(id,entry)
  }
  const profiles=[...grouped.values()].map(p=>{
   p.orders.sort((a,b)=>b.at-a.at);
   const done=p.orders.filter(o=>o.end!=null).sort((a,b)=>b.end-a.end);
   const n=done.length,money=done.reduce((sum,o)=>sum+o.subtotal,0);
   const last=done[0]?.end,first=done.at(-1)?.end,days=n?this.day(now)-this.day(last):null;
   const elapsed=n?Math.max(1,this.day(now)-this.day(first)+1):null;
   const qty=new Map();
   for(const o of done)for(const l of o.lines)qty.set(l.name,(qty.get(l.name)||0)+Number(l.qty));
   const tastes=[...qty.entries()].sort((a,b)=>b[1]-a[1]);
   let choices;
   if(demo){
    const seed=all.filter(o=>o.id===p.id).sort((a,b)=>b.consentAt-a.consentAt)[0];
    choices=[...d.choices.filter(x=>x.id===p.id),{at:seed.consentAt,yes:seed.marketing,via:'Tình huống minh họa'}]
   }else choices=this.preferences(p.id,d,all);
   const latest=choices[0];
   const rate=n?n*30/Math.max(30,elapsed):null;
   const source=p.orders.find(o=>o.source)?.source||'';
   return {...p,n,money,last,days,rate,tastes,source,aov:n?money/n:null,clv:n>=2&&elapsed>=30?Math.round(money*365/elapsed):null,
    ...this.score(days,n,money),yes:latest?.yes===true,history:gov.owner()?choices:[]}
  });
  return {profiles:profiles.sort((a,b)=>(b.last||0)-(a.last||0)),sourceError}
 },
 filtered(mode,f){
  const result=this.profiles(mode,f.branch);
  const clean=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').trim();
  const list=result.profiles.filter(p=>(!f.segment||p.segment===f.segment)&&(!f.source||(p.source||'none')===f.source)&&
   (!f.consent||p.yes===(f.consent==='yes'))&&(!f.cake||p.tastes[0]?.[0]===f.cake)&&
   clean(p.id+' '+p.name+' '+p.orders.map(o=>o.code).join(' ')).includes(clean(f.query)));
  if(f.sort==='money')list.sort((a,b)=>b.money-a.money);
  if(f.sort==='count')list.sort((a,b)=>b.n-a.n);
  if(f.sort==='oldest')list.sort((a,b)=>(b.days??-1)-(a.days??-1));
  return {...result,list}
 },
 summary(list){
  const buyers=list.filter(p=>p.n),repeat=buyers.filter(p=>p.n>=2).length;
  return {count:list.length,buyers:buyers.length,repeat,repurchase:buyers.length?100*repeat/buyers.length:null,
   money:list.reduce((s,p)=>s+p.money,0),orders:list.reduce((s,p)=>s+p.n,0),yes:list.filter(p=>p.yes).length,
   risk:list.filter(p=>['risk','lost'].includes(p.segment)).length}
 },
 simulate(mode,f,template,approved){
  this.owner();if(typeof guard!=='undefined')guard.check();
  if(!Object.hasOwn(this.templates,template))throw Error('Hãy chọn mẫu nội dung.');
  const rows=this.filtered(mode,f).list.filter(p=>p.yes&&approved.includes(p.id));
  if(!rows.length)throw Error('Không còn hồ sơ đủ điều kiện nhận tin.');
  const d=this.read(),entry={at:Date.now(),mode,template,ids:rows.map(p=>p.id),branch:f.branch||'',segment:f.segment||''};
  d.runs.unshift(entry);this.write(d);gov.log('Mô phỏng chăm sóc',rows.length+' hồ sơ · Không gửi tin',entry.branch);
  return entry
 },
 csv(mode,f){if(typeof guard!=='undefined')guard.exportCheck('M09');
  this.owner();
  const rows=this.filtered(mode,f).list;
  const values=[['Nguồn dữ liệu','Mã mẫu','Hồ sơ','Phân khúc','Đơn hoàn tất','Tiền bánh (VND)','AOV (VND)','Số ngày từ lần mua cuối','Đơn / 30 ngày','R','F','M','CLV 12 tháng minh họa (VND)','Món mua nhiều','Nguồn gần nhất có đối chiếu','Nhận ưu đãi','Chi nhánh trong bộ lọc']];
  for(const p of rows)values.push([mode==='sample'?'Minh họa M09':'Đơn mẫu M03',p.id,p.name,this.segments[p.segment],p.n,p.money,p.n?Math.round(p.aov):'',p.days??'',p.rate?.toFixed(2)??'',p.r||'',p.f||'',p.m||'',p.clv??'',p.tastes[0]?.[0]||'',marketing.channels[p.source]||'Chưa đối chiếu',p.yes?'Đồng ý':'Không nhận',[...new Set(p.orders.map(o=>o.shop))].join(' / ')]);
  const cell=x=>'"'+(/^[\s]*[=+@-]/.test(String(x))?"'":'')+String(x).replaceAll('"','""')+'"';
  return '\uFEFF'+values.map(row=>row.map(cell).join(',')).join('\r\n')
 }
};
