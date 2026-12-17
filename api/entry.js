import fs from 'node:fs'
import {createHash,timingSafeEqual} from 'node:crypto'
import {hash} from '../lib/db.js'
import {check} from '../lib/sales.js'
import {dispatch,shared} from '../lib/state.js'
const secret=process.env.BOD_PASSWORD||''
const digest=s=>createHash('sha256').update(s).digest()
const eq=(a,b)=>timingSafeEqual(digest(a),digest(b))
const version=hash('v2-'+(process.env.BOD_ROUND||'01')).slice(0,16)
const gate=(msg='')=>`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>9 Sạch · Phòng duyệt</title><link rel="stylesheet" href="/fonts/vi.css"><body style="background:#f6f5e9;display:grid;min-height:95vh;place-items:center;color:#124330;font:16px Arial"><form action="/access" method="post" style="width:min(82%,380px);padding:32px;border-radius:26px;background:white"><b>9 SẠCH · NỘI BỘ</b><h1 style="font-family:Georgia">Phòng duyệt BOD</h1><p>Dùng dữ liệu giả lập. Không nhập thông tin khách hàng thật.</p><p role="alert">${msg}</p><input style="font:inherit;border:1px solid #bbcbbc;padding:15px;border-radius:12px;box-sizing:border-box;width:100%" type="password" name="password" placeholder="Mật khẩu buổi duyệt" required autocomplete="current-password"><button style="margin-top:16px;width:100%;padding:16px;border:0;border-radius:28px;background:#075735;color:white;font:bold 16px Arial">Vào phòng duyệt →</button></form></body></html>`
async function body(req){
 let v=req.body
 if(v===undefined){v='';for await(const c of req){v+=c;check(v.length<=800000)}}
 if(Buffer.isBuffer(v))v=v.toString()
 if(typeof v==='string')v=req.headers['content-type']?.includes('application/json')?JSON.parse(v):Object.fromEntries(new URLSearchParams(v))
 check(v&&typeof v==='object'&&JSON.stringify(v).length<800000)
 return v
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'")
 const send=(status,value,mime='text/html; charset=utf-8')=>{res.statusCode=status;res.setHeader('Content-Type',mime);res.end(value)}
 const json=(code,x)=>send(code,JSON.stringify(x),'application/json')
 const redirect=()=>{res.setHeader('Location','/');send(303,'')}
 const url=new URL(req.url,'https://localhost')
 let p=req.query?.route??url.searchParams.get('route')??url.pathname.slice(1)
 if(!p)p='trang-chu/index.html'
 if(Array.isArray(p))p=p.join('/')
 if(p==='modules'){res.setHeader('Location','/modules/index.html');return send(307,'')}
 try{
  if(secret.length<20)return send(503,'Chưa cấu hình BOD_PASSWORD (ít nhất 20 ký tự) trên Vercel. Cần triển khai lại sau khi lưu.')
  check(typeof p==='string'&&/^[a-zA-Z0-9_/.-]+$/.test(p)&&!p.includes('..')&&!p.startsWith('/'))
  const [exp,sig]=req.headers.cookie?.match(/(?:^|; *)__Host-bod=(\d+)\.([a-f0-9]{64})/)?.slice(1)||[]
  const valid=Number(exp)>Date.now()&&eq(sig,hash('session'+exp+version))
  if(req.method==='POST'){
   check(req.headers.origin==='https://'+req.headers.host||(process.env.LOCAL_TEST==='1'&&!process.env.VERCEL&&req.headers.origin==='http://'+req.headers.host),'Yêu cầu không hợp lệ',403)
   if(p==='access'||p==='exit'){
    const b=await body(req)
    if(p==='access'&&!eq(String(b.password||''),secret))return send(403,gate('Mật khẩu không đúng.'))
    const end=Date.now()+28800000
    res.setHeader('Set-Cookie','__Host-bod='+end+'.'+hash('session'+end+version)+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(p==='access'?28800:0))
    return redirect()
   }
   check(valid,'Hết phiên. Hãy mở lại trang chủ.',401)
   check(p==='run'&&req.headers['content-type']==='application/json')
   const input=await body(req)
   check(input.data&&JSON.stringify(input.data).length<24000&&typeof input.action==='string')
   if(input.action==='mode')return json(200,{shared,version})
   return json(200,await dispatch(input.action,input))
  }
  check(req.method==='GET'||req.method==='HEAD','Phương thức không hợp lệ',405)
  if(!valid&&!['fonts/vi.css','fonts/Inter400.ttf','fonts/Inter700.ttf','fonts/Merriweather700.ttf'].includes(p))return send(200,gate())
  if(!p.includes('.')||p.endsWith('/'))p=p.replace(/\/$/,'')+'/index.html'
  const type={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',ttf:'font/ttf',webp:'image/webp',txt:'text/plain'}[p.split('.').pop()]
  check(typeof type==='string'&&fs.existsSync(process.cwd()+'/web/'+p),'Không tìm thấy',404)
  return send(200,fs.readFileSync(process.cwd()+'/web/'+p),type)
 }catch(e){json(e.status||500,{error:e.status?e.message:'Chưa thể đọc dữ liệu thử. Kiểm tra cấu hình và kết nối.'})}
}
