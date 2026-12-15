// Local demo attribution. No pixels, analytics network calls or customer contact data.
const marketing={
 key:'9sach.demo.m08.v1',
 channels:{facebook:'Facebook',tiktok:'TikTok',google:'Google',koc:'KOC',affiliate:'Affiliate',zalo:'Zalo',zalo_oa:'Zalo OA',qr:'QR tại cửa hàng'},
 media:{facebook:'paid_social',tiktok:'paid_social',google:'cpc',koc:'creator',affiliate:'affiliate',zalo:'social',zalo_oa:'oa',qr:'offline'},
 enabled(){return config.modules.M08&&gov.on('M08')},
 allowed(){if(!this.enabled()||!(gov.owner()||typeof guard!=='undefined'&&guard.has('marketing')))throw Error('Chỉ quản trị viên được xem M08 khi phân hệ đang bật.')},
 uid(){return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')},
 initial(){
  const links=Object.keys(this.channels).map((source,i)=>({
   id:'sample'+i,campaign:i<5?'banh-sau-rieng':'ghe-tiem-9-sach',source,
   content:['video-01','review-02','tim-kiem','koc-01','aff-01','chia-se','bai-oa','standee-01'][i],
   branch:branches[i%branches.length].id,budget:0,spend:0,enabled:true
  }));
  return {links,visits:[],rev:0}
 },
 validCode:v=>typeof v==='string'&&/^[a-z0-9][a-z0-9_-]{0,39}$/.test(v),
 validate(l){
  if(!this.validCode(l.id)||!this.validCode(l.campaign)||!this.validCode(l.content)||!Object.hasOwn(this.channels,l.source)||!branches.some(b=>b.id===l.branch)||typeof l.enabled!=='boolean')throw Error('Kiểm tra kênh, chi nhánh và mã. Dùng 1–40 ký tự thường không dấu, số, gạch ngang hoặc gạch dưới.');
  if(![l.budget,l.spend].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12))throw Error('Ngân sách và chi phí phải là số nguyên không âm.');
  return l
 },
 read(){
  const raw=localStorage.getItem(this.key);
  if(!raw)return this.initial();
  const d=JSON.parse(raw);
  if(!Array.isArray(d.visits)||!Array.isArray(d.links))throw Error('Không đọc được dữ liệu M08.');
  d.links.forEach(l=>this.validate(l));
  return d
 },
 save(d){d.rev++;localStorage.setItem(this.key,JSON.stringify(d))},
 edit(link,rev){
  this.allowed();const d=this.read();
  if(d.rev!==rev)throw Error('M08 vừa thay đổi ở thẻ khác. Đóng biểu mẫu và thử lại.');
  const old=d.links.find(l=>l.id===link.id);
  if(link.id&&!old)throw Error('Không tìm thấy liên kết.');
  if(typeof guard!=='undefined'){guard.check();if(link.spend>link.budget||link.budget>guard.business().ceiling)throw Error('Chi vượt ngân sách hoặc ngân sách vượt trần M08 mỗi liên kết.')}
  const l=this.validate(old?{...old,spend:link.spend,budget:link.budget,enabled:link.enabled}:{...link,id:this.uid()});
  if(!old&&d.links.some(v=>['campaign','source','content','branch'].every(k=>l[k]===v[k])))throw Error('Liên kết này đã có. Hãy đổi mã nội dung hoặc chi nhánh.');
  const budgetWas=old?[old.budget,old.spend,old.enabled].join(' / '):'Tạo mới';
  if(old)Object.assign(old,l);else d.links.unshift(l);
  this.save(d);if(typeof guard!=='undefined')guard.audit('Ngân sách M08',l.id,budgetWas,[l.budget,l.spend,l.enabled].join(' / '),'Ngân sách / chi / bật',l.branch);gov.log(old?'Sửa ngân sách hoặc trạng thái':'Tạo liên kết M08',l.campaign+' / '+l.source+' / '+l.content,l.branch);return l
 },
 url(l,base=location.href){
  const u=new URL('./',base);
  u.search=new URLSearchParams({utm_source:l.source,utm_medium:this.media[l.source],utm_campaign:l.campaign,utm_content:l.content,cn:l.branch,ref:l.id}).toString();
  return u.href
 },
 resolve(params){
  if(!this.enabled())return null;
  const d=this.read(),l=d.links.find(x=>x.id===params.get('ref'));
  if(!l||!l.enabled)return null;
  if(params.get('utm_source')!==l.source||params.get('utm_medium')!==this.media[l.source]||params.get('utm_campaign')!==l.campaign||params.get('utm_content')!==l.content||params.get('cn')!==l.branch)return null;
  return l
 },
 visit(id,identify){
  if(!this.enabled())return null;
  const d=this.read(),link=d.links.find(l=>l.id===id&&l.enabled);if(!link)return null;
  const v={id:this.uid(),link:id,at:Date.now(),identify:!!identify};
  d.visits.push(v);this.save(d);return v
 },
 mark(id,step){
  const d=this.read(),v=d.visits.find(v=>v.id===id);
  if(!v||!['cart','checkout'].includes(step)||v[step])return;
  v[step]=Date.now();this.save(d)
 },
 remove(id){
  const d=this.read();d.visits=d.visits.filter(v=>v.id!==id);this.save(d)
 },
 sample(){
  const d=this.initial(),orders=[];
  d.links.forEach((l,i)=>{
   l.budget=[1400,1800,900,1000,600,0,200,350][i]*1000;
   l.spend=[1250,1520,850,900,640,0,160,310][i]*1000;
   const n=[360,426,211,295,184,78,146,169][i];
   for(let j=0;j<n;j++){
    const id='mh'+i+'-'+j,v={id,link:l.id,at:1,identify:j%5!==0,cart:j<n*.48,checkout:j<n*.30};d.visits.push(v);
    if(j>=n*(.11+i*.01))continue;
    const result=(j+i)%12,done=result>2;
    orders.push({visit:id,branch:l.branch,mode:(j+i)%3?'pickup':'delivery',subtotal:99000+(j*7+i)%6*30000,fields:{buyers:j%31},events:done?[0,1,2,3,10000+i*100+j]:[0],cancelled:result<2?{by:result?'store':'customer'}:null})
   }
  });
  return {d,orders}
 },
 compute(d,orders,filters={}){
  this.allowed();
  const links=d.links.filter(l=>['source','branch','campaign','id'].every(k=>!filters[k]||filters[k]===l[k]));
  const map=new Map(d.links.map(l=>[l.id,l]));
  const visits=new Map(d.visits.filter(v=>map.has(v.link)).map(v=>[v.id,v]));
  const sales=new Map(),first=new Map();
  for(const o of orders){
   const v=visits.get(o.visit);
   if(!v||o.fixture||sales.has(o.visit))continue;
   sales.set(o.visit,o);
   if(v.identify&&storeService.stage(o)==='done'&&Number.isInteger(o.fields?.buyers)){
    const key=o.fields.buyers,prev=first.get(key);
    if(!prev||prev.events[4]>o.events[4])first.set(key,o)
   }
  }
  const aggregate=group=>{
   const ids=new Set(group.map(l=>l.id));
   const rows=[...visits.values()].filter(v=>ids.has(v.link));
   const counts={visits:rows.length,cart:0,checkout:0,orders:0,done:0,revenue:0,pickup:0,o2o:0,o2oValue:0,qrPickup:0,cancelled:0,rejected:0,paid:0};
   const clients=new Set(),repeat=new Set(),delivery=new Map();let known=0;
   for(const v of rows){
    const o=sales.get(v.id),l=map.get(v.link);
    if(v.cart||v.checkout||o)counts.cart++;
    if(v.checkout||o)counts.checkout++;
    if(!o)continue;
    counts.orders++;const stage=storeService.stage(o);
    if(stage==='rejected'||stage==='cancelled')counts[stage]++;
    if(stage!=='done')continue;
    counts.done++;counts.revenue+=o.subtotal;
    if(l.spend>0)counts.paid+=o.subtotal;
    const shop=delivery.get(o.branch)||{id:o.branch,done:0,revenue:0,o2o:0,qrPickup:0};
    shop.done++;shop.revenue+=o.subtotal;
    if(o.mode==='pickup'){
     counts.pickup++;
     if(l.source==='qr'){counts.qrPickup++;shop.qrPickup++}
     else{counts.o2o++;counts.o2oValue+=o.subtotal;shop.o2o++}
    }
    delivery.set(o.branch,shop);
    if(v.identify&&first.has(o.fields?.buyers)){
     known++;
     const key=o.fields.buyers;
     if(first.get(key)===o)clients.add(key);else repeat.add(key)
    }
   }
   const budget=group.reduce((n,l)=>n+l.budget,0),spend=group.reduce((n,l)=>n+l.spend,0);
   return {...counts,budget,spend,known,newBuyers:clients.size,returning:repeat.size,
    conversion:counts.visits?100*counts.done/counts.visits:null,
    cpa:counts.done&&spend?spend/counts.done:null,cac:clients.size&&spend?spend/clients.size:null,
    roas:spend?counts.paid/spend:null,shops:[...delivery.values()].sort((a,b)=>b.revenue-a.revenue)}
  };
  const group=k=>[...new Set(links.map(l=>l[k]))].map(name=>({name,...aggregate(links.filter(l=>l[k]===name))})).sort((a,b)=>b.revenue-a.revenue);
  return {total:aggregate(links),campaigns:group('campaign'),channels:group('source'),branches:group('branch'),links:links.map(l=>({...l,stats:aggregate([l])}))}
 }
};
