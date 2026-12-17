import {$,api,h,today} from '/dung-chung/ui.js'
import {field,pick,form,button,handlers,table} from '/dung-chung/team.js'
export async function editorial(container,refresh){
 const rows=await api('editor')
 if(!container.isConnected)return
 const about=rows.find(x=>x.id==='about')
 const news=rows.filter(x=>x.id!=='about')
 const visibility=x=>x.visible?'Đang hiện':'Đang ẩn'
 container.innerHTML='<section class="panel"><div class="row"><h2>Giới thiệu</h2>'+button('Sửa giới thiệu','changePost','about')+'</div><strong>'+h(about.title)+'</strong><p>'+h(about.body)+'</p>'+visibility(about)+'</section><div class="row"><h2>Tin tức</h2>'+button('+ Viết bài','changePost','','primary')+'</div><p>Bật hiển thị để đăng bài ngay trên website thử. Tắt để giữ bản nháp.</p>'+table(['Ngày đăng','Chuyên mục','Tiêu đề','Trạng thái',''],news.map(x=>[x.day.split('-').reverse().join('/'),h(x.category),h(x.title),visibility(x),button('Chỉnh sửa','changePost',x.id)]))+'<a href="/khach-hang/index.html#tin-tuc" target="_blank" rel="noopener">Mở website khách hàng ↗</a>'
 handlers.changePost=id=>{
  const x=rows.find(r=>r.id===id)||{id:'',version:0,body:'',category:'Sản phẩm',day:today(),visible:0,image:0}
  const intro=x.id==='about',images=intro?[5,6,7,8,9,10]:[0,5,6,7,8,9,10]
  form(intro?'Sửa giới thiệu':id?'Chỉnh sửa tin':'Viết bài',
   field('Tiêu đề','title',x.title,'text','required maxlength="120"')+
   (intro?'':field('Chuyên mục','category',x.category,'text','required maxlength="36"')+field('Ngày đăng','day',x.day,'date','required max="'+today()+'"'))+
   '<label>Nội dung<textarea name="body" rows="8" required maxlength="6000">'+h(x.body)+'</textarea></label>'+
   field('Nguồn trên 9sach.com.vn (tùy chọn)','source',x.source,'url','maxlength="500"')+
   pick('Hình minh họa','image',images.indexOf(x.image),images.map(n=>n?'Ảnh bánh '+n:'Không dùng ảnh'))+
   '<img id="photo" alt="Ảnh đã chọn">'+pick('Hiển thị trên website','visible',x.visible,['Ẩn','Hiện']),
   async d=>{await api('publish',{...d,id:x.id,version:x.version,image:images[+d.image],visible:+d.visible});await refresh()})
  const img=$('dialog [name=image]')
  img.onchange=()=>{const n=images[+img.value];$('#photo').hidden=!n;if(n)$('#photo').src='/dung-chung/assets/'+n+'.webp'}
  img.onchange()
 }
}
