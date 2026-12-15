if(flags.M01&&flags.M05){
 const refreshBranch=()=>{
  const shop=current();if(!shop)return;
  render();
  if(!flags.M02||!dlg.open)return;
  if(dlg.querySelector('[data-method], [data-checkout], [data-cartstore], [data-summary], [data-place], [data-accept]')){
   if(flags.M03)draft=null;
   showCart();
   dlg.insertAdjacentHTML('afterbegin','<p class="stockAlert">Dữ liệu cửa hàng đã thay đổi. Kiểm tra lại giỏ hàng trước khi tiếp tục.</p>')
  }else if(dlg.querySelector('.detail')){
   if(list().some(p=>p.id===detailId))detail(detailId);else dlg.close()
  }
 };
 window.addEventListener('storage',e=>{
  if(e.key!==inventory.key&&e.key!==inventory.ordersKey)return;
  try{
   const pick=v=>{
    const data=JSON.parse(v||(e.key===inventory.key?'{}':'[]'));
    if(e.key===inventory.key)return JSON.stringify(data[state.branch]);
    return JSON.stringify(data.filter(o=>o.branch===state.branch&&o.trackStock&&!o.cancelled).map(o=>o.code))
   };
   if(pick(e.oldValue)===pick(e.newValue))return
  }catch{}
  refreshBranch()
 });
 window.addEventListener('pageshow',e=>{if(e.persisted){state=service.load();if(flags.M02)cart=cartService.load(state.branch);refreshBranch()}});
}
