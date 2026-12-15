const flows={
 key:'9sach.demo.m14.v1',channels:['Zalo OA','SMS','Email'],
 rules:{
  cart:['Giỏ bỏ dở','Sau 1 giờ, trước 24 giờ','Bánh bạn chọn vẫn còn trong giỏ. Ghé lại xem nhé!'],
  birth:['Sinh nhật','Trong tháng sinh · M12','Mừng sinh nhật! Mở ví 9 Sạch xem ưu đãi 20.000 ₫ cho đơn từ 100.000 ₫ nhé.'],
  thanks:['Sau mua','Trong 7 ngày đầu',crm.templates.thanks],
  repeat:['Nhắc mua lại','Ngày 14–29','Đến lúc thưởng thức lại vị bánh quen rồi. Ghé tiệm nha!'],
  d90:['Khách 90 ngày','Từ ngày 90',crm.templates.return],
  d60:['Khách 60 ngày','Ngày 60–89','Hai tháng rồi, bạn có nhớ vị sầu riêng của 9 Sạch không?'],
  d30:['Khách 30 ngày','Ngày 30–59','Một tháng rồi, ghé 9 Sạch chọn bánh cho cả nhà nha!']
 },
 access(){guard.need('marketing');if(!config.modules.M14||!gov.on('M14')||!crm.enabled())throw Error('Cần bật M14 và CRM M09.')},
 read(){this.access();return JSON.parse(localStorage.getItem(this.key)||'null')||{log:[],rules:Object.fromEntries(Object.entries(this.rules).map(([k,v])=>[k,{enabled:true,channel:this.channels[0],text:v[2]}]))}},
 save(d){localStorage.setItem(this.key,JSON.stringify(d))},
 configure(k,enabled,channel,text){
  guard.check();const d=this.read()
  if(!Object.hasOwn(this.rules,k)||!this.channels.includes(channel)||!text.trim()||text.length>240||/\d{9}|@/.test(text))throw Error('Nhập 1–240 ký tự mẫu, không dùng thông tin liên hệ.')
  const old=d.rules[k];d.rules[k]={enabled,channel,text:text.trim()};this.save(d)
  guard.audit('M14 · Cấu hình',k,old.channel+' '+old.enabled,channel+' '+enabled,'Cập nhật kịch bản mẫu')
 },
 queue(sample,now=Date.now()){
  const d=this.read(),profiles=crm.profiles(sample?'sample':'local','',now).profiles
  const cart=sample?null:JSON.parse(localStorage.getItem('9sach.demo.m02.v1')||'null'),rem=cart?.reminder
  const stamp=new Date(now+25200000).toISOString(),month=+stamp.slice(5,7),year=stamp.slice(0,4)
  const ops=guard.business(),refund=new Set(ops.transactions.filter(x=>x.status==='Đã hoàn mẫu').map(x=>x.code))
  const members=loyalty.enabled()&&gov.on('M11')&&!sample?loyalty.read().members:[]
  const rows=[]
  for(const [i,p] of profiles.entries()){
   const id=p.id,last=p.orders.filter(o=>o.end&&!refund.has(o.code)).sort((a,b)=>b.end-a.end)[0]
   const days=last?crm.day(now)-crm.day(last.end):-1
   const m=members.find(x=>x.id===id),choices=[]
   if(sample?i%8===1:rem&&id===crm.localId(rem.buyer)&&rem.items===JSON.stringify(cart.items)&&Object.keys(cart.items).length&&now-rem.at>=3600000&&now-rem.at<86400000&&p.orders.every(o=>o.at<rem.at)&&gov.accepting(cart.branch))choices.push(['cart',sample?'demo':rem.at])
   if(loyalty.enabled()&&gov.on('M11')&&(sample?i%9===2:m?.month===month&&!loyalty.info(m).birthday))choices.push(['birth',year])
   if(days>=0&&!p.orders.some(o=>!o.end&&o.at>last.end&&!['cancelled','rejected'].includes(o.stage))){
    const k=days>=90?'d90':days>=60?'d60':days>=30?'d30':days>=14?'repeat':days<7?'thanks':null
    if(k)choices.push([k,last.code])
   }
   const sent=d.log.filter(x=>x.id===id),recent=sent.some(x=>now-x.at<86400000)||sent.filter(x=>now-x.at<604800000).length>=3
   for(const [k,event] of choices){
    const key=[id,k,event].join('/'),rule=d.rules[k]
    const reason=!p.yes?'Không nhận tin':!rule.enabled?'Tạm dừng':sent.some(x=>x.key===key)?'Đã chạy':recent?'Giới hạn tần suất':rows.some(x=>x.id===id&&!x.reason)?'Ưu tiên khác':''
    rows.push({id,key,k,channel:rule.channel,text:rule.text,reason})
   }
  }
  return rows
 },
 run(sample,preview){
  guard.check();const d=this.read(),now=Date.now(),batch=this.queue(sample,now).filter(x=>!x.reason&&preview.some(y=>!y.reason&&x.key===y.key&&x.text===y.text&&x.channel===y.channel))
  if(!batch.length)throw Error('Không còn hồ sơ đủ điều kiện. Kiểm tra lại hàng đợi.')
  d.log.unshift(...batch.map(({key,id,k,channel})=>({key,id,k,channel,sample,at:now})));this.save(d)
  guard.audit('M14 · Chạy mẫu',sample?'Minh họa':'Cục bộ','—',batch.length+' lượt','Không gửi ra ngoài');return batch.length
 },
 report(sample){
  const logs=this.read().log.filter(x=>x.sample===sample),result=Object.fromEntries(Object.keys(this.rules).map(k=>[k,{n:0,orders:0,total:0}]))
  for(const x of logs)result[x.k].n++
  const refunds=guard.business().transactions.filter(t=>t.status==='Đã hoàn mẫu').map(t=>t.code)
  if(!sample)for(const o of crm.localOrders()){
   if(o.cancelled||o.events.length!==5||refunds.includes(o.code))continue
   const x=logs.find(l=>l.id===crm.localId(o.fields.buyers)&&o.events[0]>l.at&&o.events[0]-l.at<=604800000)
   if(x){result[x.k].orders++;result[x.k].total+=o.subtotal}
  }
  return {logs,result}
 }
}
