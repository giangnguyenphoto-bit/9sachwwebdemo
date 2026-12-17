import vm from 'node:vm'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const elements=new Map()
function $(sel){
 if(!elements.has(sel))elements.set(sel,{innerHTML:'',value:'',disabled:false,querySelectorAll:()=>[],querySelector:$})
 return elements.get(sel)
}
const fields=Object.fromEntries(['name','phone','address','methodChoice','schedule','due'].map(k=>[k,$(k)]))
$('#buy').elements=fields
const state=new Map()
const storage={getItem:k=>state.get(k),setItem:(k,v)=>state.set(k,v),removeItem:k=>state.delete(k)}
const branch={id:1,name:'CN 01',address:'Điểm thử'}
const items=[{id:6,price:159000,name:'Sầu riêng',stock:2,category:'Bánh',image:6}]
let captured,opens=0
const ctx=vm.createContext({$,document:{},location:{search:''},localStorage:storage,sessionStorage:storage,crypto,URLSearchParams,Date,h:String,assert,options:()=>'',vnd:String,handoff:()=>'',modal:s=>{opens++;$('dialog').innerHTML=s;return $('dialog')},FormData:class{get(k){return fields[k]?.value||''}has(k){return k==='accept'}},api:async (a,d)=>{
 if(a==='offers')return {enabled:true,items:[{code:'BOD20',minimum:150000,amount:20000,until:Date.now()+60000}]}
 if(a==='catalog')return {promo:true,branches:[branch],branch,items,open:1}
 if(a==='quote')return {lines:[{...items[0],qty:1}],total:159000,discount:0}
 if(a==='submit'){captured=d;return {id:'TEST'}}
 if(a==='track')return {id:'TEST',branch,lines:[],total:159000,state:'Chờ xác nhận'}
}})
const src=fs.readFileSync('web/khach-hang/shop.js','utf8').split('\n').slice(1).join('\n')
await vm.runInContext('(async()=>{'+src+'})()',ctx)
$('main').onclick({target:{closest:()=>({dataset:{add:6}})}})
assert.equal(opens,0);assert.match($('#cart').textContent,/1/)
$('dialog').open=true
let dealButton={dataset:{deal:'BOD20'}}
$('dialog').querySelectorAll=selector=>selector==='[data-deal]'?[dealButton]:[]
$('dialog').close=()=>{$('dialog').open=false}
$('#review').elements={code:{}}
await $('#deals').onclick()
assert.match($('dialog').innerHTML,/BOD20/)
dealButton.onclick()
assert.match($('dialog').innerHTML,/value="BOD20"/)
$('#cart').onclick()
assert.match($('dialog').innerHTML,/Thành tiền/)
await $('#review').onsubmit({target:$('#review'),preventDefault(){}})
assert.match($('dialog').innerHTML,/Tổng số tiền thanh toán/)
assert.match($('dialog').innerHTML,/Phí vận chuyển sẽ được nhân viên liên hệ báo phí/)
assert.ok($('#dest').hidden)
$('#sample').onclick()
fields.methodChoice.value='delivery';fields.schedule.value='later';fields.methodChoice.onchange()
assert.equal($('#when').textContent,'Thời gian giao hàng')
assert.ok(fields.due.required&&fields.address.required)
fields.due.value='2030-01-02T16:30'
await $('#buy').onsubmit({target:$('#buy'),preventDefault(){}})
assert.equal(captured.slot,Date.parse('2030-01-02T09:30Z'))
assert.equal(captured.address,'Địa chỉ giao thử 01')
assert.match($('dialog').innerHTML,/Cảm ơn bạn/)
let previous='Chờ xác nhận'
const handlers={}
const storeCtx=vm.createContext({$,handlers,main:$('main'),sessionStorage:storage,options:()=>'',button:()=>'',vnd:String,h:String,handoff:()=>'',time:String,start:async(_,fn)=>fn({role:'operations'}),api:async (a,d)=>{
 if(a==='store')return {branch:1,branches:[branch],orders:[{id:'1',lines:[],state:previous,total:139000}]}
 assert.equal(a,'transition');assert.equal(d.previous,previous);assert.ok(!('received' in d));previous=d.state
}})
await vm.runInContext('(async()=>{'+fs.readFileSync('web/cua-hang/app.js','utf8').split('\n').slice(2).join('\n')+'})()',storeCtx)
for(const s of ['Đã nhận','Sẵn sàng','Hoàn thành']){await handlers.next('1');assert.equal(previous,s)}
console.log('PASS giao diện qua DOM mô phỏng, giỏ không bật, giờ Việt Nam và chuyển trạng thái một chạm')
const events={},page={pathname:'/khach-hang/index.html',hash:'#gioi-thieu'}
const nodes=new Map()
function node(key){
 if(!nodes.has(key))nodes.set(key,{innerHTML:'',scrollIntoView(){this.seen=true},addEventListener(n,fn){this[n]=fn},classList:{toggle(){}}})
 return nodes.get(key)
}
const root=node('editorial')
const storyCtx=vm.createContext({location:page,window:{addEventListener:(k,f)=>events[k]=f},document:{getElementById:node,querySelector:node,querySelectorAll:()=>[]},h:x=>String(x).replaceAll('<','&lt;'),api:async()=>[{id:'about',image:6,title:'Câu chuyện',body:'Nhà bánh'},{id:'abc',category:'Mùa',day:'2026-10-10',body:'Bánh dẻo',title:'Trung thu'},{id:'xyz',category:'Món mới',day:'2026-04-10',title:'Kem',body:'Món lạnh'}]})
await vm.runInContext('(async()=>{'+fs.readFileSync('web/dung-chung/stories.js','utf8').split('\n').slice(1).join('\n')+'})()',storyCtx)
assert.match(root.innerHTML,/Câu chuyện/);assert.equal(node('gioi-thieu').seen,true)
const section=node('tin-tuc')
assert.match(section.innerHTML,/Trung thu/);assert.match(section.innerHTML,/Món lạnh/)
root.click({target:{closest:()=>({hasAttribute:k=>k==='data-topic',dataset:{topic:'Mùa'}})},stopPropagation(){}})
assert.doesNotMatch(section.innerHTML,/Món lạnh/)
page.hash='#tin-tuc/abc';events.hashchange();assert.match(section.innerHTML,/Xem sản phẩm/)
page.hash='#tin-tuc';events.hashchange();assert.match(section.innerHTML,/news-list/)
console.log('PASS điều hướng, lọc và mở tin trong DOM mô phỏng')
