// M02: simulated fulfillment adapter. No personal information.
const cartService = {
  key:'9sach.demo.m02.v1',
  rules:{get:branch=>inventory.rules(branch)},
  empty(branch){return {branch,items:{},mode:'pickup',zone:'',date:'',time:''}},
  lines(cart,branch=cart.branch){
    const target=service.catalog(branch);
    return service.catalog(cart.branch).filter(p=>cart.items[p.id]>0).map(p=>{
      const next=target.find(q=>q.id===p.id);
      return {...p,oldPrice:p.price,price:next?.price??p.price,stock:next?.stock??0,
        before:cart.items[p.id],qty:Math.min(cart.items[p.id],next?.stock??0)}
    })
  },
  adjust(cart,id,delta){
    const p=service.catalog(cart.branch).find(p=>p.id===id);
    if(!p||delta>0&&(p.paused||(cart.items[id]||0)>=p.stock))return;
    const n=Math.min(p.stock,(cart.items[id]||0)+delta);
    if(n>0)cart.items[id]=n;else delete cart.items[id];
  },
  transfer(cart,branch){
    const next=this.empty(branch);next.mode=cart.mode;
    for(const p of this.lines(cart,branch))if(p.qty)next.items[p.id]=p.qty;
    return next
  },
  save(c){try{localStorage.setItem(this.key,JSON.stringify(c));return true}catch{return false}},
  load(branch){
    const c=this.empty(branch);
    try{
      const raw=JSON.parse(localStorage.getItem(this.key));
      if(raw?.branch!==branch)return c;
      for(const p of service.catalog(branch)){
        const n=raw.items?.[p.id];
        if(Number.isSafeInteger(n)&&n>0)c.items[p.id]=n
      }
      if(typeof promos!=='undefined'&&promos.enabled()&&/^[A-Z0-9]{3,16}$/.test(raw.voucher||''))c.voucher=raw.voucher;
      if([0,1].includes(raw.point)&&typeof deliveryService!=='undefined'&&deliveryService.enabled())c.point=raw.point;
      if(raw.bot)c.bot=raw.bot;
      if(raw.reminder?.items===JSON.stringify(c.items))c.reminder=raw.reminder;
      if(raw.mode==='delivery')c.mode=raw.mode;
      if(this.rules.get(branch)?.zones.some(z=>z.id===raw.zone)||raw.zone==='outside')c.zone=raw.zone;
      const day=this.days(c).find(d=>d.id===raw.date);
      if(day){c.date=day.id;if(day.slots.includes(raw.time))c.time=raw.time}
    }catch{}
    return c
  },
  days(c,now=new Date()){
    const rule=this.rules.get(c.branch);if(!rule||!gov.accepting(c.branch)||rule.paused||c.mode==="delivery"&&!rule.delivery)return [];
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:config.timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).map(p=>[p.type,p.value]));
    const min=Number(parts.hour)*60+Number(parts.minute)+(c.mode==='pickup'?30:60);
    const days=[];
    for(let i=0;i<7;i++){
      const id=new Date(Date.UTC(+parts.year,parts.month-1,+parts.day+i)).toISOString().slice(0,10);
      const slots=[];
      for(let t=rule.open*60;t<rule.close*60;t+=30){
        if(i||t>=min)slots.push(String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60?'30':'00'))
      }
      if(slots.length)days.push({id,slots,label:(['Hôm nay · ','Ngày mai · '][i]||'')+id.slice(5).split('-').reverse().join('/')})
    }
    return days
  },
  quote(c){
    const lines=this.lines(c),subtotal=lines.reduce((s,p)=>s+p.qty*p.price,0);
    const fee=c.mode==='pickup'?0:this.rules.get(c.branch)?.zones.find(z=>z.id===c.zone)?.fee;
    const days=this.days(c),day=days.find(d=>d.id===c.date);
    const route=c.mode==='delivery'&&c.point!=null&&typeof deliveryService!=='undefined'&&deliveryService.enabled()?deliveryService.route(c.branch,c.point):null;
    const valid=!!((!route||route.zone===c.zone)&&subtotal&&fee!==undefined&&day?.slots.includes(c.time)&&lines.every(p=>p.qty===p.before));
    let deal,issue='';
    if(c.voucher&&typeof promos!=='undefined'&&promos.enabled()){
     try{deal=promos.quote(c,lines,subtotal)}catch(e){issue=e.message}
    }
    return {lines,subtotal,fee,route,total:fee===undefined?null:(deal?.net??subtotal)+fee,days,day,valid:valid&&!issue,deal,issue}
  }
};
