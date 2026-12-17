import {db,run,one,all,audit,tx} from './db.js'
import {check,str,num} from './sales.js'
import {randomUUID} from 'node:crypto'
db.exec('CREATE TABLE editorial (id TEXT PRIMARY KEY,title TEXT,body TEXT,category TEXT,day TEXT,source TEXT,image INTEGER,visible INTEGER,version INTEGER)')
export function initialContent(){
 const list=[
 ['about','Chuyện nhà 9 Sạch','Năm 2019, 9 Sạch bắt đầu làm bánh sầu riêng tại Cần Thơ. Trong chiếc bánh crepe ngàn lớp, phần nhân sầu riêng thơm béo nằm giữa những lớp bánh mỏng, mềm.\nTừ xưởng bánh ở Cần Thơ, 9 Sạch đã đưa bánh sầu riêng Việt Nam đến Hàn Quốc và Đài Loan.','Giới thiệu','','https://9sach.com.vn/pages/about-us',6],
 ['than-tre-lava','Hai vị bánh Than Tre Lava có gì khác nhau?','Cùng một lớp bông lan than tre, 9 Sạch kết hợp hai kiểu nhân. Bản sầu riêng có Ri6 và phần lava phô mai. Bản matcha phối vị trà với kem phô mai và nhân matcha chảy.\n9 Sạch giới thiệu bộ đôi này trong bài viết tháng 10/2026. Các ưu đãi tại thời điểm ra mắt có thể đã kết thúc.','Sản phẩm','2026-10-08','https://9sach.com.vn/blogs/chuong-trinh-khuyen-mai/9-sach-tri-an-mua-1-tang-1-doc-quyen-cho-bo-doi-than-tre-lava-sap-ra-mat',0],
 ['trung-thu-2026','Bánh dẻo sầu riêng trở lại mùa Trung thu 2026','Mùa Trung thu 2026, 9 Sạch mang bánh dẻo sầu riêng trở lại với bốn hương vị. Dưới lớp vỏ mềm là một lớp mochi dai nhẹ bao lấy nhân sầu riêng Ri6.\nĐây là bộ sưu tập theo mùa. Bạn có thể xem lại các vị bánh trong bài viết gốc.','Theo mùa','2026-08-12','https://9sach.com.vn/blogs/news/banh-sau-rieng-deo-9-sach-chinh-thuc-tro-lai-mua-trung-thu-2026',0],
 ['kem-socola','Sầu riêng Ri6 trong món kem sô-cô-la trái cây','Tháng 5/2026, 9 Sạch giới thiệu món kem kết hợp sầu riêng Ri6, sô-cô-la và trái cây.\nNếu đã quen vị sầu riêng trong bánh crepe, bạn có thể nhận ra vị béo thơm ấy trong một món tráng miệng lạnh.','Sản phẩm','2026-05-16','https://9sach.com.vn/blogs/news/kem-socola-trai-cay-9-sach',0]
 ]
 for(const row of list)run('INSERT INTO editorial VALUES(?,?,?,?,?,?,?,1,1)',...row)
}
export function content(privateView=false){
 return all('SELECT * FROM editorial '+(privateView?'':'WHERE visible=1 ')+'ORDER BY day DESC,rowid DESC')
}
export function writeContent(u,d){
 return tx(()=>{
  const old=d.id?one('SELECT * FROM editorial WHERE id=?',str(d.id,60)):null
  check(!d.id||old,'Không tìm thấy bài')
  check((old?.version||0)===d.version,'Bài đã thay đổi. Hãy tải lại trước khi chỉnh sửa.',409)
  const id=old?.id||randomUUID(),about=id==='about'
  const title=str(d.title,120),category=about?'Giới thiệu':str(d.category,36)
  const day=about?'':str(d.day,10,10),source=str(d.source||'',500,0)
  if(!about)check(/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day&&day<=new Date(Date.now()+25200000).toISOString().slice(0,10),'Chọn ngày hợp lệ, không sau hôm nay')
  check(!source||/^https:\/\/9sach\.com\.vn\/[a-zA-Z0-9/_-]+$/.test(source),'Nguồn phải là đường dẫn bài trên https://9sach.com.vn/ hoặc để trống')
  check(typeof d.body==='string'&&d.body.trim()&&d.body.length<=6000,'Nội dung từ 1 đến 6.000 ký tự')
  check([5,6,7,8,9,10].includes(d.image)||(!about&&d.image===0),'Chọn ảnh hợp lệ')
  run('INSERT OR REPLACE INTO editorial VALUES(?,?,?,?,?,?,?,?,?)',id,title,d.body.trim(),category,day,source,d.image,num(d.visible,1),d.version+1)
  audit(u,about?'Cập nhật giới thiệu':'Lưu tin tức',id,{title,visible:d.visible,version:d.version+1})
  return {id}
 })
}
