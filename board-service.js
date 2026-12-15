const board={
 scope(){
  guard.need('board')
  if(!gov.on('M18')||!config.modules.M18)throw Error('M18 đang tắt.')
  reports.allowed();return reports.scope()
 },
 period(unit,date,now){
  const R=reports,t=R.start(date)
  if(!Number.isFinite(t)||R.date(t)!==date||date>R.date(now)||!['day','week','month','quarter','year'].includes(unit))throw Error('Chọn mốc không sau hôm nay.')
  const [year,m]=date.split('-').map(Number)
  const from=unit==='quarter'?year+'-'+String(1+3*Math.floor((m-1)/3)).padStart(2,'0')+'-01':unit==='year'?year+'-01-01':R.bucket(date,unit)
  const days=(t-R.start(from))/R.day+1
  return {from,to:date,days,prev:R.shift(from,-days),end:R.shift(from,-1)}
 },
 run(f,now=Date.now()){
  const R=reports,p=this.period(f.unit,f.date,now),shops=this.scope().filter(s=>(!f.type||s.type===f.type)&&(!f.area||s.area===f.area)&&(!f.branch||s.id===f.branch))
  if(!shops.length)throw Error('Không có cửa hàng phù hợp. Hãy đặt lại bộ lọc.')
  const demo=f.source==='demo',first=R.shift(R.date(now),-179)
  if(demo&&p.to<first)throw Error('Minh họa M07 chỉ có 180 ngày gần nhất. Chọn ngày mới hơn hoặc đổi nguồn.')
  const ids=new Set(shops.map(s=>s.id)),on=k=>config.modules[k]&&gov.on(k)
  const ops=guard.business(),refund=new Set(ops.transactions.filter(x=>x.status==='Đã hoàn mẫu').map(x=>x.code))
  const all=demo?R.examples(shops,now):R.local().filter(o=>!o.fixture&&ids.has(o.branch))
  const cut=R.start(p.from),end=R.start(p.to)+R.day,start=R.start(p.prev)
  const data=all.filter(o=>o.events[0]>=cut&&o.events[0]<end),prev=all.filter(o=>o.events[0]>=start&&o.events[0]<cut)
  const done=o=>!o.cancelled&&o.events.length===5&&!refund.has(o.code)
  const sum=(rows,fn)=>rows.reduce((n,o)=>n+fn(o),0)
  const stats=rows=>{
   const sales=rows.filter(done),net=sum(sales,o=>o.subtotal),cancel=rows.filter(o=>o.cancelled).length
   return {net,n:rows.length,done:sales.length,cancel,rate:rows.length?100*cancel/rows.length:null,aov:sales.length?Math.round(net/sales.length):null}
  }
  const comparable=!demo||p.prev>=first
  function group(key,set){
   const match=o=>set.has(o.branch),a=stats(data.filter(match)),b=stats(prev.filter(match))
   const change=comparable&&b.net?100*(a.net-b.net)/b.net:null
   return {key,...a,change,alert:[change!=null&&change<=-15?'Giảm doanh thu':'',a.n>=5&&a.rate>=10?'Hủy cao':''].filter(Boolean).join(' · ')}
  }
  const rank=arr=>arr.sort((a,b)=>b.net-a.net)
  const by=k=>rank([...new Set(shops.map(s=>s[k]))].map(x=>group(k==='type'?R.types[x]:x,new Set(shops.filter(s=>s[k]===x).map(s=>s.id)))))
  const stores=rank(shops.map(s=>({...group(s.name,new Set([s.id])),id:s.id,area:s.area,type:s.type})))
  const completed=data.filter(done),sku=products.map(x=>({key:x.name,id:x.id,qty:0,net:0}))
  const series=new Map(),bucket=date=>p.days>90?date.slice(0,7):date
  for(let i=0;i<p.days;i++)series.set(bucket(R.shift(p.from,i)),0)
  const channels=new Map(),partners=new Map(),clients=new Map()
  const marketingDb=!demo&&on('M08')?marketing.read():{visits:[],links:[]}
  const links=new Map(marketingDb.links.map(x=>[x.id,x])),visits=new Map(marketingDb.visits.map(x=>[x.id,x]))
  const affiliates=!demo&&on('M13')?aff.read().actions:{}
  const reminders=!demo&&on('M09')&&on('M14')?(JSON.parse(localStorage.getItem('9sach.demo.m14.v1')||'null')?.log||[]).filter(x=>!x.sample):null
  let o2o=0,commission=0,retained=0
  function add(map,key,amount){
   const x=map.get(key)||{key,net:0,n:0};x.n++;x.net+=amount;map.set(key,x)
  }
  for(const o of completed){
   const k=bucket(R.date(o.events[0]));series.set(k,series.get(k)+o.subtotal)
   for(const l of o.lines){const x=sku.find(p=>p.id===l.id);if(x){x.qty+=l.qty;x.net+=l.qty*l.price-(l.discount||0)}}
   const link=links.get(visits.get(o.visit)?.link)
   const channel=demo?(o.mode==='delivery'?'Giao tận nơi':'Nhận tại quầy'):o.pos?'Mua tại quầy':marketing.channels[link?.source]||'Web chưa gắn nguồn'
   add(channels,channel,o.subtotal)
   if(!demo&&!o.pos&&o.mode==='pickup'&&link&&link.source!=='qr')o2o+=o.subtotal
   if(o.aff&&on('M13')){add(partners,o.aff.id,o.subtotal);if(affiliates[o.code]==='Đã duyệt')commission+=Math.floor(o.subtotal*o.aff.rate/100)}
   if(!demo&&on('M09')&&o.consentAt){
    add(clients,o.fields.buyers,o.subtotal)
    if(reminders?.some(x=>x.id===crm.localId(o.fields.buyers)&&x.at<o.events[0]&&o.events[0]-x.at<=7*R.day))retained+=o.subtotal
   }
  }
  const deliveries=data.filter(o=>o.mode==='delivery')
  const newCodes=new Set(data.map(o=>o.code)),settlement=!demo&&on('M17')?network17.ledger(false).filter(x=>newCodes.has(x.code)):null
  return {p,shops,stores,regions:by('area'),types:by('type'),sku:rank(sku),series:[...series],summary:group('Tổng',ids),prior:comparable?stats(prev):null,partial:demo&&p.from<first?first:'',
   channels:rank([...channels.values()]),partners:rank([...partners.values()]),demo,
   costs:demo?null:{discount:sum(completed,o=>o.promo?.discount||0),commission:on('M13')?commission:null,freight:on('M16')?deliveryService.report(deliveries).cost:null,shipping:sum(completed,o=>o.fee||0),due:settlement?network17.summary(settlement).due:null},
   retained:reminders?retained:null,crm:!demo&&on('M09')?{buyers:clients.size,repeat:[...clients.values()].filter(c=>c.n>1).length}:null,
   o2o:!demo&&on('M08')?o2o:null,refunds:data.filter(o=>refund.has(o.code)).length}
 },
 acquisition(sample){
  this.scope()
  if(!marketing.enabled())return null
  const refunded=new Set(guard.business().transactions.filter(x=>x.status==='Đã hoàn mẫu').map(x=>x.code))
  const {d,orders}=sample?marketing.sample():{d:marketing.read(),orders:reports.local().filter(x=>!x.fixture&&!refunded.has(x.code))}
  const links=new Map(d.links.map(l=>[l.id,l])),visits=new Map(d.visits.map(v=>[v.id,v])),clients=new Set(),seen=new Set(),tally=new Map()
  let paid=0,o2o=0
  for(const o of orders){
   const v=visits.get(o.visit),l=links.get(v?.link)
   if(!l||seen.has(o.visit)||storeService.stage(o)!=='done')continue
   seen.add(o.visit);if(v.identify&&Number.isInteger(o.fields?.buyers))clients.add(o.fields.buyers)
   if(l.spend>0)paid+=o.subtotal
   if(l.source!=='qr'&&o.mode==='pickup')o2o+=o.subtotal
   tally.set(l.source,(tally.get(l.source)||0)+o.subtotal)
  }
  const spend=d.links.reduce((n,l)=>n+l.spend,0)
  return {spend,paid,o2o,roas:spend?paid/spend:null,cac:spend&&clients.size?spend/clients.size:null,channels:[...tally].map(([k,net])=>({key:marketing.channels[k],net})).sort((a,b)=>b.net-a.net)}
 }
}
