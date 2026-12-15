// Local XLSX: UTF-8 inline strings and numeric cells in an uncompressed ZIP.
const boardFiles={
 rows(f,r){
  guard.exportCheck('M18')
  const rows=[['9 Sạch · Điều hành BOD · DEMO',r.demo?'Minh họa M07':'Đơn cục bộ'],['Từ',r.partial||r.p.from,'Đến',r.p.to],['Nhóm',reports.types[f.type]||'Tất cả','Khu vực',f.area||'Tất cả'],['Tiền bánh sau giảm (VNĐ)',r.summary.net],['Kỳ trước',r.prior?.net??'Thiếu dữ liệu'],['Giá trị đơn trung bình',r.summary.aov??'—'],['Đơn hoàn tiền',r.refunds]]
  for(const [title,list] of [['Loại hình',r.types],['Khu vực',r.regions],['Chi nhánh',r.stores]]){
   rows.push([],[title,'Doanh thu','Đơn tạo','Hoàn tất','Hủy / từ chối','Thay đổi (%)','Cảnh báo'])
   for(const s of list)rows.push([s.key,s.net,s.n,s.done,s.cancel,s.change??'—',s.alert])
  }
  rows.push([],['Sản phẩm','Số lượng','Doanh thu'],...r.sku.map(s=>[s.key,s.qty,s.net]),[],['Kênh / cách nhận','Đơn','Doanh thu'],...r.channels.map(x=>[x.key,x.n,x.net]),[],['Kỳ','Doanh thu'],...r.series)
  if(r.costs)rows.push([],['Giảm giá','Hoa hồng duyệt','Chi giao','Thu giao','Công nợ'],...[[r.costs.discount,r.costs.commission,r.costs.freight,r.costs.shipping,r.costs.due].map(v=>v??'—')],['O2O',r.o2o??'—','Sau nhắc mua M14',r.retained??'—'],['Khách CRM',r.crm?.buyers??'—','Mua lại',r.crm?.repeat??'—'],['Đối tác','Đơn','Doanh thu'],...r.partners.map(x=>[x.key,x.n,x.net]))
  const m=board.acquisition(r.demo)
  if(m)rows.push([],['M08 · Toàn hệ thống, toàn thời gian',r.demo?'Minh họa độc lập':'Đơn trên máy'],['Chi Marketing','ROAS','CAC','O2O'],[m.spend,m.roas??'—',m.cac??'—',m.o2o],['Kênh','Doanh thu'],...m.channels.map(c=>[c.key,c.net]))
  return rows
 },
 csv(rows){return '\ufeff'+rows.map(row=>row.map(v=>'"'+(typeof v==='string'&&/^[\s=+@-]/.test(v)?"'":'')+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')},
 xlsx(rows){
  const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const sheet=rows.map(row=>'<row>'+row.map(x=>typeof x==='number'?'<c><v>'+x+'</v></c>':'<c t="inlineStr"><is><t>'+xml(x)+'</t></is></c>').join('')+'</row>').join('')
  const ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',main=ns+'spreadsheetml/2006/main'
  const link=(type,path)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+path+'"/></Relationships>'
  const files={'[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
   '_rels/.rels':link('officeDocument','xl/workbook.xml'),'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets><sheet name="BOD" sheetId="1" r:id="rId1"/></sheets></workbook>',
   'xl/_rels/workbook.xml.rels':link('worksheet','worksheets/sheet1.xml'),'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+main+'"><cols><col min="1" max="1" width="38" customWidth="1"/><col min="2" max="7" width="24" customWidth="1"/></cols><sheetData>'+sheet+'</sheetData></worksheet>'}
  const le=(n,size=4)=>Array.from({length:size},(_,i)=>n>>>(8*i)&255),enc=new TextEncoder(),body=[],central=[]
  let offset=0
  for(const [name,data] of Object.entries(files)){
   const file=enc.encode(name),bytes=enc.encode(data);let crc=-1
   for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
   const header=[20,0,0,0,0,0,0,0,33,0,...le(~crc),...le(bytes.length),...le(bytes.length),...le(file.length,2),0,0]
   body.push(new Uint8Array([80,75,3,4,...header,...file]),bytes)
   central.push(80,75,1,2,20,0,...header,...Array(10).fill(0),...le(offset),...file)
   offset+=30+file.length+bytes.length
  }
  return new Blob([...body,new Uint8Array(central),new Uint8Array([80,75,5,6,0,0,0,0,5,0,5,0,...le(central.length),...le(offset),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
 }
}
