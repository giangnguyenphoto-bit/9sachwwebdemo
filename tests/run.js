import http from 'node:http'
import {once} from 'node:events'
import {randomBytes} from 'node:crypto'
import assert from 'node:assert/strict'
import handler from '../api/entry.js'
import {readdirSync} from 'node:fs'
const shared=process.argv[2]==='shared'
const original=fetch
let value=null,collision=true
globalThis.fetch=async(url,opts)=>{
 if(url!=='https://redis.test')return original(url,opts)
 const [op,...args]=JSON.parse(opts.body)
 assert.ok(['GET','EVAL'].includes(op))
 if(op==='GET')return Response.json({result:value})
 if(collision){collision=false;return Response.json({result:0})}
 if((value||'')!==args[3])return Response.json({result:0})
 value=args[4];return Response.json({result:1})
}
const server=http.createServer(handler).listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
try{
 const login=async password=>fetch(base+'/api/entry?route=access',{method:'POST',body:new URLSearchParams({password}),headers:{origin:base},redirect:'manual'})
 assert.equal((await login('bad')).status,403)
 const r=await login(process.env.BOD_PASSWORD)
 assert.equal(r.status,303)
 const cookie=r.headers.get('set-cookie').split(';')[0]
 assert.match(await (await fetch(base+'/')).text(),/Mật khẩu buổi/)
 for(const route of ['/','/api/entry?route=trang-chu/index.html']){
  const page=await (await fetch(base+route,{headers:{cookie}})).text()
  for(const marker of ['id="show"','id="layers"','/trang-chu/cake.js','/home.html','#catalog','#khuyen-mai','#tin-tuc','#gioi-thieu'])assert.ok(page.includes(marker),marker)
 }
 assert.match(await (await fetch(base+'/home.html',{headers:{cookie}})).text(),/Biên bản/)
 assert.match(await (await fetch(base+'/lib/db.js')).text(),/Mật khẩu buổi/)
 assert.equal((await fetch(base+'/lib/db.js',{headers:{cookie}})).status,404)
 for(const f of readdirSync('web',{recursive:true}).filter(x=>/\.(js|html|css|webp|ttf)$/.test(x))){
  const x=await fetch(base+'/api/entry?route='+f,{headers:{cookie}})
  assert.equal(x.status,200,f);assert.ok((await x.arrayBuffer()).byteLength>0)
 }
 const invalidOrigin=await fetch(base+'/run',{method:'POST',headers:{cookie,origin:'https://not-the-site.test','content-type':'application/json'},body:'{}'})
 assert.equal(invalidOrigin.status,403)
 let snapshot
 async function api(action,data={},role='ROOT',status=200){
  const r=await fetch(base+'/run',{method:'POST',body:JSON.stringify({action,data,role,snapshot}),headers:{cookie,origin:base,'Content-Type':'application/json'}})
  const v=await r.json()
  assert.equal(r.status,status,action+' '+v.error)
  assert.equal(!!v.shared,shared&&status===200)
  if(v.snapshot)snapshot=v.snapshot
  return v.result
 }
 assert.equal((await api('summary')).shops,40)
 const {items,policy}=await api('catalog',{branch:1})
 assert.equal(items[0].image,6);assert.equal(policy.length>0,true)
 const getOffers=async()=> (await api('offers',{branch:1})).items.map(x=>x.code)
 assert.deepEqual(await getOffers(),['BOD20'])
 await api('enable',{code:'BOD20',enabled:0})
 assert.deepEqual(await getOffers(),[])
 await api('enable',{code:'BOD20',enabled:1})
 const order={name:'Khách thử',phone:'0900000000',slot:'soon',method:'pickup',items:[{id:items[0].id,qty:1,price:159000}],policy,branch:1,token:randomBytes(32).toString('hex'),accept:true,code:'BOD20',total:139000,source:'BOD',consent:true}
 assert.equal((await api('quote',order)).total,139000)
 const {id}=await api('submit',order)
 assert.equal((await api('submit',order)).id,id)
 assert.equal((await api('store',{},'DT10')).orders.length,0)
 assert.equal((await api('store',{},'CH01')).orders.length,1)
 await api('transition',{id,previous:'Chờ xác nhận',state:'Đã nhận'},'DT10',403)
 let previous='Chờ xác nhận'
 for(const state of ['Đã nhận','Sẵn sàng','Hoàn thành']){
  await api('transition',{id,state,previous},'CH01')
  previous=state
 }
 assert.equal((await api('summary')).stats.revenue,139000)
 assert.equal((await api('admin',{start:0,end:Date.now()+1000},'BOD')).sales[0].revenue,139000)
 assert.equal((await api('marketing',{},'MKT')).contacts.length,1)
 await api('review',{topic:1,choice:'Đạt',note:'Đã thử'})
 assert.equal((await api('summary')).reviews.length,1)
 const allShops=(await api('store',{},'OPS')).branches
 assert.equal(allShops.length,40)
 assert.equal(new Set(allShops.map(x=>x.name)).size,40)
 assert.ok(allShops[39].address.includes('Lê Lợi'))
 const alt=await api('catalog',{branch:40})
 const d={...order,items:[{...order.items[0],id:alt.items[0].id}],token:randomBytes(32).toString('hex'),branch:40,method:'delivery',address:'Điểm thử 40',slot:Math.ceil(Date.now()/60000)*60000+3600000}
 for(const bad of [{accept:false},{phone:'01'},{name:''},{address:''},{slot:1}])await api('submit',{...d,...bad},'ROOT',400)
 const second=await api('submit',d)
 const stored=(await api('store',{branch:40},'OPS')).orders[0]
 assert.equal(stored.slot,d.slot)
 assert.equal(stored.method,'delivery')
 assert.equal(stored.person,undefined)
 assert.equal((await api('track',{token:d.token})).slot,d.slot)
 const details=await api('detail',{id:second.id,reason:'Giao thử'},'OPS')
 assert.equal(details.address,d.address)
 assert.equal(details.name,d.name)
 await api('detail',{id:second.id,reason:'Giao thử'},'DT10',403)
 const initial=await api('content')
 assert.equal(initial.length,4)
 const intro=initial.find(x=>x.id==='about')
 await api('editor',{},'BOD',403)
 await api('publish',intro,'MKT',403)
 await api('publish',{...intro,source:'https://example.org/'},'ROOT',400)
 await api('publish',{...intro,title:'Chuyện bánh',visible:0})
 assert.equal((await api('content')).length,3)
 await api('publish',intro,'ROOT',409)
 await api('publish',{...intro,version:2})
 const article={version:0,title:'Bài mới',source:'',category:'Tin thử',day:'2026-01-01',image:0,body:'Dòng 1\nDòng 2',visible:0}
 const draft=await api('publish',article)
 assert.equal((await api('content')).length,4)
 assert.equal((await api('editor')).length,5)
 await api('publish',{...article,id:draft.id,version:1,visible:1})
 assert.equal((await api('content')).length,5)
 assert.equal((await api('summary')).reviews.length,1)
 assert.equal((await api('summary')).stats.revenue,139000)
 console.log('PASS Giới thiệu, Tin tức, quyền biên tập, ẩn hiện, giữ đơn và biên bản')
 snapshot=null
 assert.equal((await api('summary')).reviews.length,shared?1:0)
 console.log('PASS',shared?'shared (mock Redis)':'private','assets, permissions, checkout, coupon, handoff, BOD & reviews')
}finally{server.close()}
