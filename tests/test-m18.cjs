const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const adapter=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
const localStorage=adapter()
function page(pathname){
 const ctx=vm.createContext({assert,Blob,TextEncoder,localStorage,sessionStorage:adapter(),crypto:require('node:crypto').webcrypto,window:{addEventListener(){}},location:{pathname}})
 const run=s=>vm.runInContext(s,ctx)
 for(const k of ['data','governance','security-core','inventory-service','cart-service','order-service','store-service','marketing-service','crm-service','report-service','kiot-service','promo-service','security-service','loyalty-service','aff-service','auto-service','bot-service','delivery-service','partner-service','board-service','board-export'])run(fs.readFileSync(__dirname+'/../web/modules/'+k+'.js','utf8'))
 run('const L=loyalty,g=guard,b=branches[0].id,O=orderService,S=storeService,info=()=>L.info(L.read().members[0])')
 return run
}
const web=page('/wallet.html'),ops=page('/security.html')
ops(`
const B=board,asOf=Date.now(),f={date:reports.date(asOf),unit:'month',source:'demo'}
g.login('PARTNER');assert.throws(()=>B.run(f));g.login('BOD')
const r=B.run(f,asOf),sum=a=>a.reduce((v,x)=>v+x.net,0)
assert.equal(sum(r.stores),r.summary.net);assert.equal(sum(r.types),r.summary.net);assert.equal(sum(r.sku),r.summary.net);assert.equal(sum(r.channels),r.summary.net)
assert.equal(r.summary.net,reports.run({source:'demo',unit:'day',from:r.p.from,to:f.date},asOf).summary.revenue)
assert.throws(()=>boardFiles.rows(f,r));g.login('ROOT')
const m=marketing.sample(),s=marketing.compute(m.d,m.orders).total,a=B.acquisition(true)
assert.equal(s.roas,a.roas);assert.equal(s.cac,a.cac);assert.equal(s.o2oValue,a.o2o)
for(const unit of ['day','week','month','quarter','year'])assert(B.period(unit,f.date,Date.now()).days>=1)
g.put('blockExport',true);assert.throws(()=>boardFiles.rows(f,r));g.put('blockExport',false)
const local={...f,source:'local'},o={branch:b,code:'DEMO-1234567890',mode:'pickup',events:Array(5).fill(Date.now()),subtotal:149000,lines:[{id:6,qty:1,price:159000,discount:10000}],promo:{discount:10000},aff:{id:'AFF-001',rate:5},fields:{buyers:0},fee:0}
o.consentAt=o.events[0];localStorage.setItem('9sach.demo.m14.v1',JSON.stringify({log:[1,2].map(n=>({id:'KH-001',sample:false,at:o.events[0]-n*60000}))}))
O.write([o]);assert.equal(B.run(local).summary.net,149000);assert.equal(B.run(local).retained,149000)
const d=g.business();d.transactions.push({code:o.code,status:'Đã hoàn mẫu'});g.save(d);assert.equal(B.run(local).summary.net,0)
g.login('FINANCE');assert(boardFiles.csv(boardFiles.rows(f,r)).includes('BOD'));config.modules.M18=false;assert.throws(()=>B.run(f))
`)
console.log('PASS M18 summaries, M07/M08 reconciliation, roles, periods, refund, exports, flag')
