const config={modules:{M01:true,M02:true,M03:true,M04:true,M05:true,M06:true,M07:true,M08:true,M09:true,M10:true,M11:true,M12:true,M13:true,M14:true,M15:true,M16:true,M17:true,M18:true,M19:true,M20:true,featured:true,favorites:true,branches:true},timeZone:'Asia/Ho_Chi_Minh',currency:'VND'};
const areas=[['Cần Thơ',5],['TP.HCM',6],['Hà Nội',4],['Cà Mau',3],['Bạc Liêu',3],['Đồng Tháp',3],['Tiền Giang',3],['Kiên Giang',4],['Hậu Giang',2]];
const branches=areas.flatMap(([area,n])=>Array.from({length:n},(_,i)=>({id:area+'-'+i,name:area+' · '+String(i+1).padStart(2,'0'),area})));
const products=[
[6,'Crepe sầu riêng truyền thống','Ngàn lớp',159000,'400 g','Lớp crepe mỏng xen kẽ kem và nhân sầu riêng vàng mềm.','Sầu riêng'],
[7,'Crepe sầu riêng lá dứa','Ngàn lớp',169000,'400 g','Hương lá dứa dịu nhẹ đi cùng vị béo của kem sầu riêng.','Lá dứa'],
[10,'Crepe sầu riêng khoai môn','Ngàn lớp',175000,'400 g','Kem khoai môn tím nhạt quyện cùng nhân sầu riêng giữa các lớp bánh.','Khoai môn'],
[8,'Crepe chocolate hạnh nhân','Ngàn lớp',189000,'450 g','Lớp phủ chocolate, hạnh nhân lát và phần nhân kem sầu riêng.','Chocolate'],
[9,'Hộp crepe mini 4 vị','Bánh mini',99000,'4 bánh','Bốn phần bánh nhỏ vị truyền thống, lá dứa, khoai môn và chocolate.','Sầu riêng'],
[5,'Crepe dâu matcha','Bánh nguyên ổ',199000,'500 g','Vỏ bánh hai màu dâu và matcha, bên trong là những lớp kem sầu riêng.','Dâu matcha']
].map(([id,name,type,price,size,desc,flavor])=>({id,name,type,price,size,desc,flavor}));
const key='9sach.demo.m01.v1';
const defaults=()=>({branch:branches[0]?.id,likes:[]});
const service={
 stores:()=>branches,
 catalog(branch){return config.modules.M05?inventory.catalog(branch):this.baseCatalog(branch)},
 baseCatalog(branch){
 const n=branches.findIndex(b=>b.id===branch);
 if(n<0)return [];
 return products.map((p,i)=>({...p,stock:branch.startsWith("CN-")?0:(n+5*i+6)%17,price:p.price+(n%3)*5000}));
 },
 load(){try{const v=JSON.parse(localStorage.getItem(key));return {branch:branches.find(b=>b.id===v?.branch)?.id??branches[0]?.id,likes:products.filter(p=>v?.likes instanceof Array&&v.likes.includes(p.id)).map(p=>p.id)}}catch{return defaults()}},
 save(v){try{localStorage.setItem(key,JSON.stringify(v));return true}catch{return false}}
};
