// Times are minutes. Only local demo orders from the selected branch can be updated.
const storeRules={confirm:5,prep:[10,15,20,30,45,60],travel:20,riders:['Giao hàng mẫu A','Giao hàng mẫu B','Đối tác giao mẫu C','GrabExpress · mô phỏng','Ahamove · mô phỏng']};
const storeService={
 enabled:()=>config.modules.M04&&gov.on('M04'),
 shop:id=>gov.scope('orders').find(s=>s.id===id),
 list(branch){
  if(!this.enabled()||!this.shop(branch))return [];
  return orderService.read().filter(o=>o.branch===branch)
 },
 stage(o){
  if(o.cancelled)return o.cancelled.by==='store'?'rejected':'cancelled';
  return ['pending','accepted','prep','handoff','done'][o.events.length-1]
 },
 due(o){
  const receive=Date.parse(o.date+'T'+o.time+':00+07:00');
  const finish=receive-(o.mode==='delivery'?storeRules.travel*60000:0);
  const prep=(o.prep||15)*60000;
  switch(this.stage(o)){
   case 'pending':return o.events[0]+storeRules.confirm*60000;
   case 'accepted':return finish-prep;
   case 'prep':return Math.min(finish,o.events[2]+prep);
   case 'handoff':return receive;
   default:return null
  }
 },
 stats(rows,now=Date.now()){
  const count=s=>rows.filter(o=>this.stage(o)===s).length;
  const finished=rows.filter(o=>this.stage(o)==='done');
  return {total:rows.length,pending:count('pending'),late:rows.filter(o=>this.due(o)!==null&&now>this.due(o)).length,
    revenue:finished.reduce((v,o)=>v+Number(o.subtotal),0),completed:finished.length,rejected:count('rejected'),
    cancelled:count('cancelled'),rate:rows.length?100*count('cancelled')/rows.length:0}
 },
 process(branch,code,version,action,value){
  if(!this.enabled()||!this.shop(branch))throw Error('branch');
  const rows=orderService.read(),o=rows.find(row=>row.code===code&&row.branch===branch);
  if(!o||o.failed||o.cancelled||version!==o.events.length||version>4)throw Error('stale');
  if(version===4&&o.promo?.use==='counter'&&!o.promo.redeemed)throw Error('counter');
  const before=orderService.status(o);
  if(typeof guard!=='undefined'&&action!=='reject')guard.process(o);
  const now=Date.now();
  if(action==='reject'){
   if(version!==1||!Number.isInteger(value)||(!orderConfig.rejectReasons[value]||value===orderConfig.rejectReasons.length-1))throw Error('invalid');
   o.cancelled={at:now,by:'store',reason:value}
  }else{
   const allowed=['accept','prepare',o.mode==='delivery'?'dispatch':'ready',o.mode==='delivery'?'delivered':'collected'];
   if(allowed[version-1]!==action)throw Error('invalid');
   if(version===1||version===2){
    if(!storeRules.prep.includes(value))throw Error('invalid');
    o.prep=value
   }
   if(action==='dispatch'){
    if(!Number.isInteger(value)||!storeRules.riders[value])throw Error('invalid');
    if(typeof deliveryService!=='undefined'&&deliveryService.enabled()){
     if(!deliveryService.available(branch,value,o.fixture))throw Error('Người giao đang bận hoặc tạm dừng.')
     o.rider=value;o.trip=[{at:now,label:'Bàn giao · '+deliveryService.names[value],cost:deliveryService.cost(o)}]
    }else{if(value>=3)throw Error('invalid');o.rider=value}
   }
   o.events.push(now)
  }
  orderService.write(rows);if(typeof guard!=='undefined')guard.audit('Xử lý đơn',code,before,orderService.status(o),action==='reject'?orderConfig.rejectReasons[value]:'Tại quầy',branch);gov.log(orderService.status(o),o.code+(action==='reject'?' · '+orderConfig.rejectReasons[value]:''),branch);return o
 },
 seed(branch){
  const shop=this.shop(branch);
  if(!this.enabled()||!shop)throw Error('branch');
  const rows=orderService.read();
  if(rows.some(o=>o.branch===branch&&o.fixture))return false;
  const products=service.baseCatalog(branch).filter(p=>p.stock);
  const now=Date.now();
  const sample=[1,1,2,3,4,5].map((n,i)=>{
    const delivery=i%2===0,p=products[i%products.length];
    const elapsed=[1,8,12,32,40,55][i],eta=[80,45,60,10,9,-5][i];
    const local=new Date(now+(eta+420)*60000).toISOString();
    const fee=delivery?15000:0;
    const code='DEMO-'+Array.from(crypto.getRandomValues(new Uint8Array(5)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
    return {branch,shop:shop.name,fixture:true,code,mode:delivery?'delivery':'pickup',date:local.slice(0,10),time:local.slice(11,16),
     region:delivery?'Vùng A · Đến 2 km':'',fields:{buyers:i%2,notes:i%4,payments:i%2,...(delivery?{addresses:0}:{})},
     lines:[{id:p.id,name:p.name,size:p.size,qty:1,price:p.price}],subtotal:p.price,fee,total:p.price+fee,
     prep:15,...(n===4&&delivery?{rider:0}:{}),events:Array.from({length:n},(_,j)=>now-(elapsed-10*j)*60000)}
  });
  orderService.write([...sample,...rows]);gov.log('Tạo đơn thử','6 đơn mẫu',branch);return true
 }
};
