import {initialContent} from './editorial.js'
import {run,all,db,seal,read,hash} from './db.js'
import {api} from './logic.js'
import {seed} from './seed.js'
import {check} from './sales.js'
import {gzipSync,gunzipSync} from 'node:zlib'
import {randomUUID} from 'node:crypto'
const tables=['settings','branches','users','items','coupons','orders','consent','history','requests','reviews','editorial']
db.exec("CREATE TABLE reviews(id TEXT PRIMARY KEY,stamp INTEGER,topic TEXT,choice TEXT,note TEXT)")
const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL
const token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN
export const shared=!!(url||token)
const id='9s:uat:'+hash('v2-'+(process.env.BOD_ROUND||'01')).slice(0,24)
async function redis(cmd){
 check(url?.startsWith('https://')&&token,'Thiếu URL hoặc token của kho thử.',503)
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(cmd),signal:AbortSignal.timeout(6000)})
 const x=await r.json()
 check(r.ok&&!x.error,'Kho thử không phản hồi',503)
 return x.result
}
function hydrate(snapshot){
 for(const t of [...tables].reverse())run('DELETE FROM '+t)
 if(!snapshot){seed();initialContent();return}
 let rows
 try{rows=JSON.parse(gunzipSync(Buffer.from(read(snapshot),'base64')).toString())}catch{check(false,'Không mở được phiên cũ. Hãy tạo phiên duyệt mới.',409)}
 for(const t of tables){
  if(t==='editorial'&&!rows.editorial){initialContent();continue}
  const stmt=db.prepare('INSERT INTO '+t+' VALUES('+Array(db.prepare('SELECT * FROM '+t).columns().length).fill('?').join(',')+')')
  for(const row of rows[t])stmt.run(...row)
 }
}
function pack(){
 const state=Object.fromEntries(tables.map(t=>[t,all('SELECT * FROM '+t).map(x=>Object.values(x))]))
 const snapshot=seal(gzipSync(JSON.stringify(state)).toString('base64'))
 check(snapshot.length<500000,'Đã đủ dữ liệu cho đợt thử này. Xuất biên bản và tạo đợt mới.',409)
 return snapshot
}
function apply(action,{data,role,snapshot}){
 hydrate(snapshot)
 if(action==='review'){
  const {topic,choice,note}=data
  check(Number.isInteger(topic)&&topic>=0&&topic<6&&['Đạt','Cần sửa','Chưa duyệt'].includes(choice)&&typeof note==='string'&&note.length<=400&&(choice!=='Cần sửa'||note.trim().length>0))
  run('INSERT INTO reviews VALUES(?,?,?,?,?)',randomUUID(),Date.now(),String(topic),choice,note.trim())
  return {ok:true}
 }
 if(action==='summary')return {reviews:all('SELECT * FROM reviews ORDER BY rowid DESC'),stats:all("SELECT count(*) orders,sum(paid) done,sum(CASE WHEN paid=1 THEN total ELSE 0 END) revenue FROM orders")[0],shops:all('SELECT id FROM branches').length}
 return api(action,data,role)
}
const readonly=['offers','content','editor','summary','catalog','quote','track','admin','store','marketing','me','readiness']
export async function dispatch(action,input){
 for(let loop=0;loop<5;loop++){
  const snapshot=shared?await redis(['GET',id]):input.snapshot
  // Synchronous section isolates each invocation, even with parallel requests.
  const result=apply(action,{...input,snapshot})
  if(readonly.includes(action))return {result,shared}
  const next=pack()
  if(!shared)return {result,shared,snapshot:next}
  const lua="if (redis.call('get',KEYS[1]) or '') == ARGV[1] then redis.call('set',KEYS[1],ARGV[2],'EX',604800) return 1 end return 0"
  if(await redis(['EVAL',lua,1,id,snapshot||'',next])===1)return {result,shared}
 }
 check(false,'Đang có người thao tác. Vui lòng tải lại.',409)
}
