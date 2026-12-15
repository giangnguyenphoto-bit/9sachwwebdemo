// Periods use the local creation date. Amounts are VND before delivery fees.
const reports={
 day:86400000,
 sources:{local:'Đơn M03 và M04',web:'Chỉ đơn M03',fixture:'Chỉ đơn thử M04',demo:'Minh họa riêng M07'},
 types:{company:'Công ty',partner:'Nhượng quyền'},
 modes:{delivery:'Giao tận nơi',pickup:'Nhận tại quầy'},
 units:{day:'Ngày',week:'Tuần',month:'Tháng'},
 date(ts){return new Date(ts+7*3600000).toISOString().slice(0,10)},
 start(key){return Date.parse(key+'T00:00:00+07:00')},
 shift(key,n){return this.date(this.start(key)+n*this.day)},
 bucket(d,group){
  if(group==='month')return d.slice(0,7)+'-01';
  if(group==='week')return this.shift(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7));
  return d
 },
 scope(){return gov.scope('report')},
 allowed(){if(!this.scope().length)throw Error('Tài khoản chưa được cấp quyền xem báo cáo hoặc M07 đang tắt.')},
 local(){
  this.allowed();
  const allowed=new Set(this.scope().map(b=>b.id));
  return orderService.read().filter(o=>allowed.has(o.branch))
 },
 // Generate isolated examples on demand, never write them to orders or stock.
 examples(shops,now){
  const rows=[],today=this.date(now);
  for(const b of shops){
   const idx=branches.findIndex(x=>x.id===b.id);
   let seed=87421+idx*171;
   const random=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
   for(let day=179;day>=0;day--){
    const date=this.shift(today,-day),start=this.start(date);
    const count=1+random(6)+(idx%4)+(new Date(start).getUTCDay()%6===0?2:0);
    for(let j=0;j<count;j++){
     const created=start+(480+random(630))*60000;
     if(created>now)continue;
     const p=products[random(products.length)],qty=1+random(2),mode=random(100)<59?'delivery':'pickup';
     const duration=24+random(39),roll=random(100);
     const events=[0,2+random(6),10,duration-8,duration].map(m=>created+m*60000).filter(t=>t<=now);
     const cancelled=roll<9&&now-created>=60000?{by:roll<6?'customer':'store',at:created+60000}:null;
     const time=new Date(created+60*60000+7*3600000).toISOString().slice(11,16);
     const price=p.price+idx%3*5000;
     rows.push({code:'MH-'+(idx+1)+'-'+day+'-'+j,branch:b.id,mode,date,time,events:cancelled?[created]:events,cancelled,subtotal:qty*price,lines:[{id:p.id,qty,price}]})
    }
   }
  }
  return rows
 },
 stats(rows,now){
  const basic=storeService.stats(rows,now);
  const done=rows.filter(o=>storeService.stage(o)==='done');
  const avg=(values)=>values.length?values.reduce((a,b)=>a+b,0)/values.length:null;
  const percent=n=>basic.total?n/basic.total*100:null;
  const delivery=rows.filter(o=>o.mode==='delivery').length;
  return {...basic,delivery,pickup:rows.length-delivery,
   aov:done.length?basic.revenue/done.length:null,
   completion:percent(done.length),cancel:percent(basic.cancelled),reject:percent(basic.rejected),
   minutes:avg(done.map(o=>(o.events[4]-o.events[0])/60000)),
   confirm:avg(rows.filter(o=>o.events.length>=2).map(o=>(o.events[1]-o.events[0])/60000)),
   active:basic.total-done.length-basic.rejected-basic.cancelled}
 },
 run(f,now=Date.now()){
  this.allowed();
  const start=this.start(f.from),end=this.start(f.to)+this.day;
  if(!Number.isFinite(start+end)||start>=end||this.date(start)!==f.from||this.date(end-this.day)!==f.to||f.to>this.date(now))throw Error('Chọn ngày bắt đầu không sau ngày kết thúc và không vượt quá hôm nay.');
  if(end-start>366*this.day)throw Error('Vui lòng chọn tối đa 366 ngày mỗi lần xem.');
  if(!Object.hasOwn(this.sources,f.source)||!Object.hasOwn(this.units,f.unit))throw Error('Nguồn hoặc kỳ báo cáo không hợp lệ.');
  if(f.source==='demo'&&start< this.start(this.date(now))-179*this.day)throw Error('Dữ liệu minh họa chỉ có trong 180 ngày gần nhất.');
  const shops=this.scope().filter(b=>(!f.branch||b.id===f.branch)&&(!f.type||f.type===b.type));
  if(!shops.length)throw Error('Không có chi nhánh phù hợp trong phạm vi được cấp. Hãy đổi bộ lọc.');
  const ids=new Set(shops.map(b=>b.id));
  const raw=f.source==='demo'?this.examples(shops,now):this.local();
  const filtered=raw.filter(o=>ids.has(o.branch)&&(!f.mode||o.mode===f.mode)&&(f.source!=='fixture'||o.fixture)&&(f.source!=='web'||!o.fixture&&!o.pos));
  const previousStart=start-(end-start);
  const rows=filtered.filter(o=>o.events[0]>=start&&o.events[0]<end);
  const previous=filtered.filter(o=>o.events[0]>=previousStart&&o.events[0]<start);
  const series=new Map();
  for(let t=start;t<end;t+=this.day){
   const d=this.date(t),key=this.bucket(d,f.unit);
   if(!series.has(key))series.set(key,{from:d,to:d,rows:[]});
   series.get(key).to=d
  }
  const sku=products.map(p=>({...p,qty:0,revenue:0,orders:0}));
  const late=[];
  for(const o of rows){
   series.get(this.bucket(this.date(o.events[0]),f.unit)).rows.push(o);
   const due=storeService.due(o);
   if(due!==null&&due<now)late.push({code:o.code,name:shops.find(b=>b.id===o.branch).name,status:orderService.status(o),minutes:Math.ceil((now-due)/60000),branch:o.branch});
   if(storeService.stage(o)==='done')for(const line of o.lines){
    const item=sku.find(p=>p.id===line.id);
    if(item){item.qty+=line.qty;item.revenue+=line.qty*line.price-(line.discount||0);item.orders++}
   }
  }
  const stock=[],issues=[];
  for(const b of shops){
   const r=inventory.read(b.id);
   if(r.error){issues.push(b.name);continue}
   for(const p of r.items)if(p.enabled&&p.stock<=3)stock.push({branch:b.id,name:b.name,product:products.find(x=>x.id===p.id).name,qty:p.stock})
  }
  const group=set=>this.stats(rows.filter(o=>set.has(o.branch)),now);
  const rank=shops.map(b=>({...b,...group(new Set([b.id]))})).sort((a,b)=>b.revenue-a.revenue||b.completed-a.completed);
  const types=Object.keys(this.types).map(type=>{
   const groupShops=shops.filter(s=>s.type===type);
   return {name:this.types[type],count:groupShops.length,...group(new Set(groupShops.map(b=>b.id)))}
  }).filter(t=>t.count);
  const timeline=[...series.values()].map(t=>({from:t.from,to:t.to,...this.stats(t.rows,now)}));
  const prev=f.source==='demo'&&previousStart<this.start(this.date(now))-179*this.day?null:this.stats(previous,now);
  return {f:{...f},now,shops,summary:this.stats(rows,now),prev,prevFrom:this.date(previousStart),prevTo:this.date(start-this.day),timeline,types,rank,sku:sku.sort((a,b)=>b.qty-a.qty||b.revenue-a.revenue),late:late.sort((a,b)=>b.minutes-a.minutes),stock:stock.sort((a,b)=>a.qty-b.qty),issues}
 },
 csv(r){if(typeof guard!=="undefined")guard.exportCheck("M07");
  this.allowed();
  const allowed=new Set(this.scope().map(b=>b.id));
  if(!r.shops.every(b=>allowed.has(b.id)))throw Error('Quyền truy cập đã thay đổi. Hãy tải lại trang.');
  const f=r.f,fields=['total','completed','revenue','aov','completion','cancelled','cancel','rejected','reject','active','late','minutes','confirm','delivery','pickup'];
  const columns=['Tổng đơn','Hoàn tất','Tiền bánh (VND)','AOV (VND)','Hoàn tất (%)','Khách hủy','Khách hủy (%)','Từ chối','Từ chối (%)','Đang xử lý','Quá hạn','Xử lý (phút)','Xác nhận (phút)','Giao tận nơi','Nhận tại quầy'];
  const measure=o=>fields.map(k=>o[k]==null?'':Number(o[k].toFixed(2)));
  const out=[['9 Sạch · M07 · DỮ LIỆU MẪU',this.sources[f.source]],['Ngày tạo đơn (giờ Việt Nam)',f.from,f.to],['Chi nhánh',f.branch?r.shops[0].name:'Tất cả trong phạm vi',this.types[f.type]||'Mọi loại hình',this.modes[f.mode]||'Mọi cách nhận'],['Tạo báo cáo',new Date(r.now).toLocaleString('vi-VN',{timeZone:config.timeZone})],['Doanh thu và AOV chỉ tính tiền bánh của đơn hoàn tất.'],[],['Kỳ',...columns],['Kỳ đang xem',...measure(r.summary)]];
  if(r.prev)out.push([r.prevFrom+' – '+r.prevTo,...measure(r.prev)]);
  out.push([],['Từ','Đến',...columns],...r.timeline.map(t=>[t.from,t.to,...measure(t)]),
   [],['Loại hình','Số chi nhánh',...columns],...r.types.map(t=>[t.name,t.count,...measure(t)]),
   [],['Chi nhánh','Loại hình',...columns],...r.rank.map(t=>[t.name,this.types[t.type],...measure(t)]),
   [],['Bánh','Số lượng bán','Đơn hoàn tất','Tiền bánh (VND)'],...r.sku.map(p=>[p.name,p.qty,p.orders,p.revenue]),
   [],['Mã đơn quá hạn','Chi nhánh','Trạng thái','Trễ (phút)'],...r.late.map(o=>[o.code,o.name,o.status,o.minutes]),
   [],['Tồn M05 hiện tại · Không theo ngày tạo đơn','Bánh đang bật bán còn tối đa 3','Tồn'],...r.stock.map(s=>[s.name,s.product,s.qty]),...r.issues.map(b=>[b,'Không đọc được tồn kho']));
  const cell=x=>{const v=String(x??'');return '"'+(/^[\s]*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"'};
  return '\uFEFF'+out.map(row=>row.map(cell).join(',')).join('\r\n')
 }
};
