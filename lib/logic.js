import {content,writeContent} from './editorial.js'
import {run,one,all,tx,audit,read,hash,password,totp} from './db.js'
import {str,num,check,quote,submit,tracking,scope,workflow,setting} from './sales.js'
export function api(action,d,role){
 const now=Date.now()
 if(action==='content')return content()
 if(action==='offers'){
  const s=setting()
  const enabled=!!(s.open&&s.promo&&one('SELECT id FROM branches WHERE active=1 AND id=?',num(d.branch)))
  const items=enabled?all('SELECT code,amount,minimum,until FROM coupons WHERE enabled=1 AND used<quota AND until>? ORDER BY minimum,until',now):[]
  return {enabled,items}
 }
 if(action==='catalog'){
  const s=setting(),branches=all('SELECT id,name,address FROM branches WHERE active=1 ORDER BY name')
  const branch=branches.find(b=>b.id===d.branch)||branches[0]
  return {...s,branches,branch,items:branch?all('SELECT id,name,category,image,stock,price FROM items WHERE branch=? AND active=1 ORDER BY id',branch.id):[]}
 }
 if(action==='quote')return quote(d)
 if(action==='submit'){return submit(d)}
 if(['track','withdraw','request'].includes(action))return tracking(d,action)
 const u=one('SELECT name,role,branch FROM users WHERE name=? AND locked=0',role)
 check(u,'Vai trò đang bị khóa. Hãy chọn lại tại trang duyệt.',403)
 const allow=(...roles)=>check(u.role==='owner'||roles.includes(u.role),'Không có quyền',403)
 if(action==='me')return u
 if(action==='editor'){allow();return content(true)}
 if(action==='publish'){allow();return writeContent(u,d)}
 if(action==='readiness'){
  allow('bod')
  return {settings:setting(),branches:all(`SELECT b.id,b.name,b.active,
   (SELECT count(*) FROM items WHERE branch=b.id AND active=1 AND stock>0) available,
   (SELECT count(*) FROM users WHERE branch=b.id AND locked=0 AND role IN ('manager','partner')) managers,
   (SELECT count(*) FROM orders WHERE branch=b.id AND state NOT IN ('Hoàn thành','Đã hủy')) pending
   FROM branches b`),issues:one(`SELECT count(*) n FROM orders WHERE (paid=1)<>(state='Hoàn thành')`).n}
 }
 if(action==='export'){
  allow('finance')
  const start=num(d.start,1e13),end=num(d.end,1e13,start+1)
  check(end-start<=86400000)
  const rows=all("SELECT id,branch,done,total FROM orders WHERE paid=1 AND state='Hoàn thành' AND done>=? AND done<? ORDER BY done",start,end)
  audit(u,'Xuất đối soát CSV','Đơn đã thu',{start,end,count:rows.length})
  return rows
 }
 if(action==='admin'){
  allow('bod','finance')
  return {settings:setting(),branches:all('SELECT * FROM branches'),sales:all("SELECT branch,count(*) orders,sum(total) revenue FROM orders WHERE paid=1 AND state='Hoàn thành' AND done>=? AND done<? GROUP BY branch",num(d.start,1e13),num(d.end,1e13)),...(u.role==='owner'?{users:all('SELECT name,role,branch,locked FROM users'),history:all('SELECT * FROM history ORDER BY id DESC LIMIT 100'),requests:all("SELECT * FROM requests WHERE state='Mới'")}:{})}
 }
 if(action==='store'){
  allow('manager','staff','partner','operations')
  const branches=u.branch?[one('SELECT * FROM branches WHERE id=?',u.branch)]:all('SELECT * FROM branches')
  const branch=u.branch||d.branch||branches[0]?.id||0
  scope(u,branch)
  const orders=all("SELECT id,created,state,total,paid,lines,code,person FROM orders WHERE branch=? ORDER BY state IN ('Hoàn thành','Đã hủy'),created DESC LIMIT 500",branch).map(({person,...o})=>{
   const {method,slot}=read(person)
   return {...o,method,slot,lines:JSON.parse(o.lines)}
  })
  return {branch,branches,orders,items:all('SELECT * FROM items WHERE branch=?',branch)}
 }
 if(action==='marketing'){
  allow('marketing')
  return {promo:setting().promo,coupons:all('SELECT * FROM coupons'),segments:all("SELECT source,count(*) orders,sum(CASE WHEN paid=1 THEN total ELSE 0 END) revenue FROM orders WHERE state<>'Đã hủy' GROUP BY source ORDER BY revenue DESC"),contacts:all('SELECT origin,person,stamp FROM consent WHERE allowed=1').map(x=>({id:x.origin,phone:'••••••'+read(x.person).phone.slice(-4),stamp:x.stamp}))}
 }
 if(['transition','detail'].includes(action))return workflow(u,d,action)
 return tx(()=>{
  if(action==='item'){
   allow('manager','partner','operations');scope(u,num(d.branch))
   const sku=str(d.sku,32),old=one('SELECT * FROM items WHERE branch=? AND sku=?',d.branch,sku)
   check((old?.version??0)===d.version,'Dữ liệu đã thay đổi hoặc SKU đã tồn tại. Hãy tải lại.')
   const values=[str(d.name),str(d.category,60),num(d.image,10,5),num(d.price,99999999,1),num(d.stock,100000),num(d.active,1)]
   if(old)run('UPDATE items SET name=?,category=?,image=?,price=?,stock=?,active=?,version=version+1 WHERE id=?',...values,old.id)
   else run('INSERT INTO items(name,category,image,price,stock,active,sku,branch) VALUES(?,?,?,?,?,?,?,?)',...values,sku,d.branch)
   audit(u,'Cập nhật hàng',sku,{before:old,after:values},d.branch)
  }else if(action==='coupon'){
   allow('marketing')
   const code=str(d.code,24).toUpperCase()
   check(/^[A-Z0-9_-]{3,24}$/.test(code)&&!one('SELECT code FROM coupons WHERE code=?',code),'Mã không hợp lệ hoặc đã tồn tại')
   const amount=num(d.amount,99999999,1),min=num(d.minimum,99999999,amount+1),quota=num(d.quota,100000,1),until=num(d.until,1e13,now)
   run('INSERT INTO coupons(code,amount,minimum,quota,until,enabled) VALUES(?,?,?,?,?,?)',code,amount,min,quota,until,Number(u.role==='owner'))
   audit(u,'Tạo mã',code,{amount,min,quota,until})
  }else{
   allow()
   if(action==='enable'){
    const c=one('SELECT * FROM coupons WHERE code=?',str(d.code))
    check(c);run('UPDATE coupons SET enabled=? WHERE code=?',num(d.enabled,1),c.code);audit(u,'Kích hoạt mã',c.code,{before:c.enabled,after:d.enabled})
   }else if(action==='branch'){
    const id=num(d.id),name=str(d.name),address=str(d.address,240),active=num(d.active,1)
    check(['Công ty','Đối tác','Chưa xác nhận'].includes(d.kind))
    const old=one('SELECT * FROM branches WHERE id=?',id)
    check(!id||old)
    if(id)run('UPDATE branches SET name=?,address=?,kind=?,active=? WHERE id=?',name,address,d.kind,active,id)
    else run('INSERT INTO branches(name,address,kind,active) VALUES(?,?,?,?)',name,address,d.kind,active)
    audit(u,'Chi nhánh',name,{before:old,address,active,kind:d.kind})
   }else if(action==='settings'){
    const open=num(d.open,1),policy=str(d.policy,1500,open),headline=str(d.headline,140,0),promo=num(d.promo,1)
    check(!open||one('SELECT id FROM items WHERE active=1 AND stock>0 AND branch IN (SELECT id FROM branches WHERE active=1)'),'Cần chi nhánh và sản phẩm còn hàng đang bật')
    const old=setting()
    run('UPDATE settings SET open=?,headline=?,policy=?,promo=? WHERE id=1',open,headline,policy,promo)
    audit(u,'Cấu hình','Web',{before:old,after:setting()})
   }else if(action==='lock'){
    const name=str(d.name,40)
    check(name!==u.name&&one('SELECT name FROM users WHERE name=?',name))
    run('UPDATE users SET locked=? WHERE name=?',num(d.locked,1),name)
    run('DELETE FROM sessions WHERE user=?',name);audit(u,'Khóa tài khoản',name,{locked:d.locked})
   }else if(action==='resolve'){
    check(run("UPDATE requests SET state='Đã xử lý' WHERE id=? AND state='Mới'",num(d.id)).changes)
    audit(u,'Đóng yêu cầu',d.id,{reason:str(d.reason,120,6)})
   }else check(false,'Không có chức năng này',404)
  }
  return {ok:true}
 })
}
