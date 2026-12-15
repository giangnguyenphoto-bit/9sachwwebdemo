const cms={
 key:'9sach.demo.m19.v1',mediaKey:'9sach.demo.m19.media',leadKey:'9sach.demo.m19.leads',
 kinds:{banner:'Banner trang chủ',product:'Giới thiệu sản phẩm',page:'Trang chiến dịch',news:'Bài viết',offer:'Khuyến mãi M11',popup:'Đăng ký nhận tin'},
 enabled(){return config.modules.M19&&gov.on('M19')},
 need(k){if(!this.enabled())throw Error('M19 đang tắt.');guard.need(k);guard.check()},
 read(){return JSON.parse(localStorage.getItem(this.key)||'{"docs":[],"rev":0}')},
 library(){return [...products.map(p=>({id:String(p.id),name:p.name,url:'assets/'+p.id+'.webp'})),...JSON.parse(localStorage.getItem(this.mediaKey)||'[]')]},
 asset(id){return this.library().find(x=>x.id===id)},
 upload(name,url){
  this.need('media19')
  if(!gov.valid(name)||url.length>1400000||!/^data:(image\/(webp|jpeg|png)|video\/(mp4|webm));base64,[a-z0-9+/=]+$/i.test(url))throw Error('Kiểm tra tên và định dạng ảnh hoặc video.')
  const a={id:guard.uid(),name,url,video:url.startsWith('data:video/')}
  localStorage.setItem(this.mediaKey,JSON.stringify([a,...this.library().slice(products.length)]))
  guard.audit('M19 · Thêm tệp',a.id,'—','Thư viện','Tệp mẫu')
 },
 remove(id){
  this.need('media19')
  if(this.read().docs.some(x=>x.history.some(h=>h.data.media===id)))throw Error('Tệp đang được dùng trong phiên bản nội dung.')
  const a=this.library().slice(products.length)
  if(!a.some(x=>x.id===id))throw Error('Ảnh mặc định được giữ lại.')
  localStorage.setItem(this.mediaKey,JSON.stringify(a.filter(x=>x.id!==id)));guard.audit('M19 · Gỡ tệp',id,'Thư viện','Đã gỡ','Tệp mẫu')
 },
 time(s){return s?Date.parse(s+':00+07:00'):null},
 validate(x){
  const m=this.asset(x.media)
  if(!Object.hasOwn(this.kinds,x.kind)||!products.some(p=>p.id===x.sku)||!m||m.video&&['banner','product'].includes(x.kind))throw Error('Chọn sản phẩm và tệp phù hợp. Banner và sản phẩm cần ảnh.')
  if(!x.title.trim()||x.title.length>(x.kind==='banner'?46:95)||x.body.length>2500||(!x.body.trim()&&x.kind!=='banner')||x.seo.length>160||/[<>]|\d{9,}|@/.test(x.title+x.body+x.seo))throw Error('Kiểm tra nội dung. Không dùng HTML, thông tin liên hệ hoặc để trống lời giới thiệu. Banner tối đa 46 ký tự.')
  if(x.scope!=='*'&&!branches.some(b=>['b:'+b.id,'a:'+b.area].includes(x.scope)))throw Error('Phạm vi không hợp lệ.')
  const start=this.time(x.start),end=this.time(x.end)
  if(x.start&&!Number.isFinite(start)||x.end&&(!Number.isFinite(end)||end<=(start??Date.now())))throw Error('Giờ gỡ phải sau giờ đăng.')
  if(x.kind==='offer'&&(!promos.enabled()||!promos.read().items.some(p=>p.code===x.code)))throw Error('Chọn chương trình M11 có sẵn.')
 },
 change(id,rev,action,input){
  this.need(['approve','return','stop'].includes(action)?'approve19':'write19')
  const d=this.read()
  if(rev!==d.rev)throw Error('Nội dung đã đổi ở thẻ khác. Tải lại để tiếp tục.')
  let doc=d.docs.find(x=>x.id===id)
  if(!id&&action==='save'){doc={id:guard.uid(),history:[]};d.docs.unshift(doc)}
  if(!doc)throw Error('Không tìm thấy nội dung.')
  const old=doc.history[0],state=old?.state
  let data=old?.data,next
  if(action==='save'&&state!=='Chờ duyệt'){this.validate(input);data=input;next='Bản nháp'}
  else if(action==='restore'&&state!=='Chờ duyệt'&&doc.history[input]){data=doc.history[input].data;next='Bản nháp'}
  else if(action==='submit'&&state==='Bản nháp'){this.validate(data);next='Chờ duyệt'}
  else if(action==='approve'&&state==='Chờ duyệt'){this.validate(data);next='Đã duyệt'}
  else if(action==='return'&&state==='Chờ duyệt')next='Bản nháp'
  else if(action==='stop'&&doc.history.some(x=>x.state==='Đã duyệt'))next='Đã gỡ'
  else throw Error('Thao tác không phù hợp trạng thái hiện tại.')
  const by=guard.active().id
  doc.history.unshift({data,state:next,by,at:Date.now(),action})
  d.rev++;localStorage.setItem(this.key,JSON.stringify(d))
  guard.audit('M19 · '+this.kinds[data.kind],doc.id,state||'Mới',next,action,'','Thành công',action==='approve'?by:'')
  return doc.id
 },
 release(doc,now=Date.now()){
  const h=doc.history.find(v=>v.state==='Đã gỡ'||v.state==='Đã duyệt'&&(!v.data.start||this.time(v.data.start)<=now))
  return h&&h.state!=='Đã gỡ'&&(!h.data.end||now<this.time(h.data.end))?h:null
 },
 live(branch,now=Date.now()){
  if(!this.enabled())return []
  const b=gov.read().shops.find(s=>s.id===branch&&!s.locked)
  if(!b)return []
  return this.read().docs.flatMap(doc=>{
   const h=this.release(doc,now);if(!h)return []
   const x=h.data
   if(!['*','b:'+b.id,'a:'+b.area].includes(x.scope))return []
   if(x.kind==='offer'&&(!promos.enabled()||!promos.read().items.some(p=>p.code===x.code&&promos.matches(p,b)&&promos.status(p)==='Đang mở')))return []
   return [{...x,id:doc.id,at:h.at}]
  }).sort((a,b)=>b.at-a.at)
 },
 leads(){return JSON.parse(localStorage.getItem(this.leadKey)||'[]')},
 choice(id,branch,yes){
  if(!guard.publicPage||typeof yes!=='boolean')throw Error('Không thể cập nhật.')
  const log=this.leads(),last=log.find(x=>x.id===id&&guard.mine(x))
  if(yes&&!this.live(branch).some(x=>x.id===id&&x.kind==='popup')||!yes&&!last||last?.yes===yes)throw Error('Lựa chọn không còn hợp lệ.')
  log.unshift({id,branch,browser:guard.id(),at:Date.now(),yes});localStorage.setItem(this.leadKey,JSON.stringify(log))
  guard.audit('M19 · Nhận tin mẫu',id,last?.yes?'Đồng ý':'Không nhận',yes?'Đồng ý':'Không nhận','Hồ sơ trình duyệt mẫu',branch)
 }
}
