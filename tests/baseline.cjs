"use strict";
const NAMES=['观看池','点击池','成交池'], RATES=[50,50,25], LENGTH=30;
const DEFAULT={mode:'linear',budget:1000000,weights:[10,20,70],targets:[1000,200,70]};
const CHANNELS=['平台广告位','个人推广甲','个人推广乙'];
const SCENES=[[0,6,'需求引入'],[6,18,'产品演示'],[18,24,'价格权益'],[24,30,'购买引导']];
const GOODS={A:'运动装备 › 跑鞋 › H1',B:'运动装备 › 跑鞋 › H1',C:'运动装备 › 背包 › S2'};
const CASES=[
 ['一人看三条','三条素材共用一个账号的观看额度。修改素材时长或实看秒数，比较每一条能分到多少。'],
 ['三人接力看','同一播放在 10 秒和 20 秒处换号。平台为每段换发通行码，复核通过后三人各记 1/3 份。'],
 ['三人各看完','同一设备切换三个账号。可比较同机合计限一份和确认独立用户后分别结算的差异。'],
 ['换机与重播','同一账号换设备，先看前 20 秒，重看前 20 秒，再看最后 10 秒。重复区间不计费。'],
 ['共用通行码','三个账号声称用同一张通行码接力观看。后两段的账号与签发信息不符，不能计入。'],
 ['成交与退款','多渠道投放中同时发生有效复购、换号、重传和退款。复购进入购买记录，每位买家最多贡献一份首购费。'],
 ['分三次看后下单','三张通行码对应同一个账号、同一条广告。试着修改每次观看的起止秒数，查看重叠、新增进度和分账。'],
 ['同机重看 100 次','同一账号在同一设备刷完广告 100 次。每次都保留完整观看比例，后 99 次没有新增片段。'],
 ['两条各看 30%','两条广告长度不同，观看进度相同，各得 10 分。两条共同分配一份，每条各占一半。']
];
// 以同一账号、同一素材去重后的覆盖比例计算分数。三段增量分别是 10、30、60 分。
function points(seconds,total,mode='linear'){
 if(!(total>0))return 0;
 const p=Math.max(0,Math.min(1,seconds/total));
 if(p===1)return 100;
 if(mode==='step')return p>=0.6?40:p>=0.3?10:0;
 return p<=0.3?p*100/3:p<=0.6?10+(p-0.3)*100:40+(p-0.6)*150;
}
const sum=xs=>xs.reduce((a,b)=>a+b,0);
function check(c){
 return Number.isSafeInteger(c.budget)&&c.budget>=1&&c.budget<=10000000000&&
   Array.isArray(c.weights)&&c.weights.length===3&&c.weights.every(x=>Number.isInteger(x)&&x>=0&&x<=100)&&sum(c.weights)===100&&
   Array.isArray(c.targets)&&c.targets.length===3&&c.targets.every(x=>Number.isInteger(x)&&x>=1&&x<=100000000);
}
// 所有货币均以分为单位。先合计再按最大余数法分配尾差。
function divide(amount,weights){
 const n=sum(weights);
 if(!n||!amount)return weights.map(()=>0);
 const exact=weights.map(x=>x/n*amount), parts=exact.map(Math.floor);
 const fraction=exact.map((x,i)=>Math.round((x-parts[i])*1e9));
 const order=weights.map((x,i)=>i).sort((i,j)=>fraction[j]-fraction[i]||i-j);
 const rest=amount-sum(parts);
 for(let i=0;i<rest;i++)parts[order[i]]++;
 return parts;
}
function splitView(amount,rows,shares){
 const out=rows.map(()=>0);
 const distribute=(indices,total,depth)=>{
  if(!total)return;
  if(depth===2){
    const amounts=divide(total,indices.map(i=>shares[i]));
    indices.forEach((i,j)=>out[i]=amounts[j]);return;
  }
  const groups=new Map();
  for(const i of indices){
   const id=depth?rows[i].ad:key(rows[i]);
   if(!groups.has(id))groups.set(id,[]);
   groups.get(id).push(i);
  }
  const lists=[...groups.values()],allocated=divide(total,lists.map(ids=>sum(ids.map(i=>shares[i]))));
  lists.forEach((ids,i)=>distribute(ids,allocated[i],depth+1));
 };
 distribute(rows.map((_,i)=>i).filter(i=>shares[i]>0),amount,0);
 return out;
}
function examples(id){
 const rows=[];
 function add(u,d,ad,ix,from,to,clock,extra={}){
  const k=rows.length+1;
  rows.push({id:'E'+String(k).padStart(2,'0'),ticket:'T'+k,play:'P'+k,issuer:'合作方X',u,d,ad,channel:CHANNELS[ix],
    from,to,clock,duration:LENGTH,certified:true,owner:u,consent:true,click:false,order:'',refund:false,...extra});
 }
 if(id===0||id===8){
  const lengths=id===0?[10,30,60]:[10,30],seconds=id===0?[3,18,60]:[3,9];
  lengths.forEach((duration,i)=>add('甲','M1','ABC'[i],i,0,seconds[i],i*601,{duration}));
 }
 if(id===1||id===4) [0,1,2].forEach(i=>add('甲乙丙'[i],'M1','A',0,10*i,10*i+10,10*i,
  id===4?{play:'P1',ticket:'T1',owner:'甲',relay:true}:{play:'P1',relay:true}));
 if(id===2) [0,1,2].forEach(i=>add('甲乙丙'[i],'M1','A',0,0,30,i*32));
 if(id===3){
  add('甲','M1','A',0,0,20,0);
  add('甲','M2','A',1,0,20,25);
  add('甲','M2','A',1,20,30,48);
 }
 if(id===5){
  add('甲','M1','A',0,0,30,0,{click:true,order:'S1'});
  add('甲','M2','A',1,0,30,35,{click:true,order:'S1'});
  add('甲','M2','B',1,0,15,68);
  add('乙','M3','C',1,0,12,85,{click:true,order:'S2',refund:true});
  add('丙','M4','A',2,0,18,103,{click:true});
  add('丁','M5','B',2,0,30,125,{certified:false});
  add('戊','M6','A',0,0,2,157);
  add('己','M7','C',1,0,30,161);
  add('庚','M7','C',1,0,30,193);
  add('甲','M2','B',1,0,30,7*86400,{click:true,order:'S3',note:'佩戴舒适，通话时风噪偏大。'});
  add('辛','M8','C',2,0,30,7*86400+33,{click:true,order:'S4'});
  add('壬','M9','C',2,0,30,7*86400+66,{click:true,order:'S5',consent:false});
  rows.push({...rows[4]});
 }
 if(id===6){
  add('甲','M1','A',0,0,12,0);
  add('甲','M1','A',1,9,24,60);
  add('甲','M1','A',2,24,30,125,{click:true,order:'S6',note:'慢跑的落地感不错，鞋头稍窄。'});
 }
 if(id===7)for(let i=0;i<100;i++)add('甲','M1','A',i%3,0,30,32*i);
 return rows;
}
function key(r){return JSON.stringify([r.issuer,r.u]);}
function settle(cfg,events,review='hold'){
 if(!check(cfg))throw Error('参数无效');
 const ids=new Set(),tickets=new Set(),plays=new Set(),aliases=new Set(),pairs=new Set(), ordersSeen=new Set();
 const rows=events.map((raw,n)=>({duration:LENGTH,...raw,n,points:0,after:0,coverage:0,why:'',flag:false,dup:false,seen:0,q:[0,0,0],billed:[0,0,0],paid:[0,0,0],raw:0,progress:[],novel:[]})).sort((a,b)=>a.clock-b.clock||a.n-b.n);
 const poolCaps=divide(cfg.budget,cfg.weights);
 let retried=0,invalid=0,short=0,held=0,denied=0,risks=0;
 for(const r of rows){
  if(ids.has(r.id)){r.dup=true;r.why='重复回传';retried++;continue}
  ids.add(r.id);
  plays.add(r.play);
  r.raw=Math.max(0,r.to-r.from);
  if(!r.u||!r.issuer||!r.certified||r.u!==r.owner||!r.ticket||tickets.has(r.ticket)||!Number.isInteger(r.from)||!Number.isInteger(r.to)||r.from<0||!Number.isInteger(r.duration)||r.duration<1||r.duration>600||r.to>r.duration||r.from>=r.to){
   r.why=r.u!==r.owner?'账号与通行码不符':'凭证无效或通行码重用';invalid++;continue
  }
  tickets.add(r.ticket);
  if(r.raw<3)short++;
  r.ok=true;
 }
 // 只在同一合作方许可的短期风险分组内检查，未提供风险分组不视为同一设备。
 for(const r of rows){
  if(!r.ok||!r.d)continue;
  r.flag=rows.some(t=>t.ok&&t.issuer===r.issuer&&t.d===r.d&&t.u!==r.u);
  if(r.flag)risks++;
 }
 const realTimes=new Set(),mediaTimes=new Set(),coverageByAd=new Map(),scores=new Map(),clicks=new Map(),sales=new Set();
 let gross=0,returns=0;
 const reversed=new Set(rows.filter(r=>r.ok&&r.order&&r.refund&&(!r.flag||['pass','limit'].includes(review))).map(r=>r.order));
 for(const r of rows){
  if(!r.ok)continue;
  if(r.flag&&!['pass','limit'].includes(review)){
   if(review==='reject'){r.why='复核驳回';denied++}else{r.why='同机换号待查';held++}
   continue;
  }
  r.accepted=true;
  const user=key(r);
  for(let s=r.from;s<r.to;s++){
   const time=r.clock+s-r.from, clockKeys=['u'+user+'@'+time,'p'+r.issuer+'#'+r.play+'@'+time];
   if(r.d)clockKeys.push('d'+r.issuer+'#'+r.d+'@'+time);
   if(clockKeys.some(k=>realTimes.has(k)))continue;
   clockKeys.forEach(k=>realTimes.add(k));
   r.progress.push(s);
   const media=user+'#'+r.ad+'@'+s;
   if(!mediaTimes.has(media)){mediaTimes.add(media);r.seen++;r.novel.push(s)}
  }
  const why=[];
  if(r.flag)why.push(review==='limit'?'同机限额':'复核通过');
  if(r.raw<3)why.push('短看');
  if(r.seen){
   aliases.add(user);pairs.add(user+'#'+r.ad);
   why.push(r.raw===r.seen?'新增进度':'部分重叠');
  }else why.push('复看或时段重叠');
  const asset=JSON.stringify([user,r.ad]);
  const previous=coverageByAd.get(asset)||0;
  const covered=previous+r.seen;
  coverageByAd.set(asset,covered);
  r.coverage=covered/r.duration;
  r.after=points(covered,r.duration,cfg.mode);
  r.points=r.after-points(previous,r.duration,cfg.mode);
  scores.set(user,(scores.get(user)||0)+r.points);
  if(r.click){
   if(!clicks.has(user)){clicks.set(user,r);r.q[1]=1;why.push('首次点击')}
   else why.push('重复点击');
  }
  if(r.order&&clicks.has(user)){
   if(ordersSeen.has(r.order))why.push('重复订单');
   else{
    ordersSeen.add(r.order);gross++;
    if(reversed.has(r.order)){returns++;why.push('已退款')}
    else{
     r.purchase=true;
     if(!sales.has(user)){sales.add(user);clicks.get(user).q[2]=1;why.push('首购确认')}
     else why.push('复购');
    }
   }
  }
  r.why=why.join(' · ');
 }
 // 不同素材先各自计分，再把一份分给该账号的所有有效通行码。
 for(const r of rows)if(r.points>0){
   r.q[0]=r.points/scores.get(key(r));
   // 多人接力共用一次播放，其贡献还受每人实际覆盖的区间限制。
   if(r.relay)r.q[0]=Math.min(r.q[0],r.seen/r.duration);
 }

 // 未确认多人独立性时，附加设备风险分组的观看额度上限。只会减少计费量。
 if(review==='limit'){
   const same=new Map();
   const group=r=>JSON.stringify([r.issuer,r.d]);
   for(const r of rows)if(r.d)same.set(group(r),(same.get(group(r))||0)+r.q[0]);
   for(const r of rows)if(r.d)r.q[0]/=Math.max(1,same.get(group(r)));
 }
 const pools=NAMES.map((name,i)=>{
  const shares=rows.map(r=>r.q[i]),qty=sum(shares),target=cfg.targets[i],cap=poolCaps[i],unit=cap/target;
  const cost=Math.min(cap,Math.floor(cap*Math.min(1,qty/target)+1e-7));
  const payout=Math.floor(cost*RATES[i]/100);
  // 分币尾差按账号、素材、通行码三级处理。重复拆分事件不会扩大账号收益。
  const bills=i===0?splitView(cost,rows,shares):divide(cost,shares);
  const pays=i===0?splitView(payout,rows,bills):divide(payout,bills);
  rows.forEach((r,j)=>{r.billed[i]=bills[j];r.paid[i]=pays[j]});
  return {name,qty,target,cap,unit,cost,payout,scale:qty?Math.min(1,target/qty):1};
 });
 const bill=sum(pools.map(p=>p.cost)),payout=sum(pools.map(p=>p.payout)),fund=Math.floor(bill*30/100),ops=bill-payout-fund;
 const groupBy=(field)=>Array.from(new Set(rows.filter(r=>!r.dup).map(r=>r[field]))).map(name=>{
   const group=rows.filter(r=>!r.dup&&r[field]===name);
   return {name,count:new Set(group.map(r=>r.play)).size,reach:new Set(group.filter(r=>r.seen).map(key)).size,seconds:sum(group.map(r=>r.seen)),
     q:NAMES.map((_,i)=>sum(group.map(r=>r.q[i]))),bill:sum(group.map(r=>sum(r.billed))),payout:sum(group.map(r=>sum(r.paid)))};
 });
 return {cfg,pools,bill,payout,fund,tiers:divide(fund,[1,9,90]),ops,rows,byChannel:groupBy('channel'),byAd:groupBy('ad'),review,
   raw:sum(rows.map(r=>r.raw)),sec:sum(rows.map(r=>r.seen)),segments:ids.size,plays:plays.size,reach:aliases.size,pairs:pairs.size,
   invalid,retried,short,risks,held,denied,gross,returns};
}
function buyers(s,enabled=true){
 if(!enabled)return [];
 const map=new Map();
 const id=r=>JSON.stringify([key(r),GOODS[r.ad]]);
 for(const r of s.rows){
  if(!r.purchase||r.consent!==true)continue;
  if(!map.has(id(r)))map.set(id(r),{alias:'买家 '+(map.size+1),product:GOODS[r.ad],orders:[],feedback:[]});
  const b=map.get(id(r));b.orders.push(r);
  if(r.note)b.feedback.push(r.note);
 }
 return Array.from(map,([k,b])=>{
  const last=b.orders[b.orders.length-1].clock;
  const records=s.rows.filter(r=>r.accepted&&id(r)===k&&r.clock<=last&&r.consent===true);
  const segments=SCENES.map(([lo,hi,title])=>{
    const inSegment=t=>t>=lo&&t<hi;
    return {title,lo,hi,views:records.filter(r=>r.progress.some(inSegment)).length,
      actual:sum(records.map(r=>r.progress.filter(inSegment).length)),clean:sum(records.map(r=>r.novel.filter(inSegment).length))};
  });
  const ads=[...new Set(records.map(r=>r.ad))].map(ad=>({ad,ratio:sum(records.filter(r=>r.ad===ad).map(r=>r.seen))/records.find(r=>r.ad===ad).duration}));
  return {...b,segments,ads,records,days:Math.floor((last-b.orders[0].clock)/86400)};
 });
}
const fmt=(number,fix=3)=>Number(number.toFixed(fix)).toString();
const pc=n=>fmt(n*100,2)+'%';
const yuan=cents=>(cents/100).toFixed(2);
const money=cents=>'¥'+yuan(cents);
const sumRow=(r,name)=>sum(r[name]);
const rate=(x,y)=>y?pc(x/y):'—';
function report(s){
 const out=[['AdNet AI · 广告商对账','模拟投放 V0.6','人民币元'],['总预算','应付','未消耗','渠道实得','开发者奖池','验证及运营余款'],
 [s.cfg.budget,s.bill,s.cfg.budget-s.bill,s.payout,s.fund,s.ops].map(yuan),
 ['共创 1%','首批 9%','最终效果 90%'],s.tiers.map(yuan),[],
 ['分段方式','进度30%累计分','进度60%累计分','进度100%累计分','个人总额度'],[s.cfg.mode==='step'?'达标加分':'段内按比例',10,40,100,'1 份'],[],
 ['独立播放','观看事件','去重账号','账号与素材组合','原始秒数','新增覆盖秒数','待审','驳回','凭证异常','回传重试','确认订单含复购','退款','首购转化率'],
 [s.plays,s.segments,s.reach,s.pairs,s.raw,s.sec,s.held,s.denied,s.invalid,s.retried,s.gross-s.returns,s.returns,rate(s.pools[2].qty,s.pools[1].qty)],[],
 ['分发池','权重','目标量','额度','实得份数','预算折算系数','应付','渠道实得']];
 s.pools.forEach((p,i)=>out.push([p.name,s.cfg.weights[i]+'%',p.target,yuan(p.cap),fmt(p.qty,6),pc(p.scale),yuan(p.cost),yuan(p.payout)]));
 for(const [k,group] of [['渠道',s.byChannel],['素材',s.byAd]]){
  out.push([], [k,'独立播放','组内触达账号','新增覆盖秒数','观看份额','点击份额','首购份额','广告商应付','渠道实得']);
  group.forEach(g=>out.push([g.name,g.count,g.reach,g.seconds,...g.q.map(x=>fmt(x,6)),yuan(g.bill),yuan(g.payout)]));
 }
 out.push([],['事件序号','模拟相对时间秒','渠道','素材','素材时长秒','内容区间秒','本次比例','新增覆盖比例','本次新增分','观看份额','观看应付','点击应付','成交应付','应付合计','渠道实得','核验']);
 s.rows.forEach((r,i)=>out.push([i+1,r.clock,r.channel,r.ad,r.duration,r.dup?'—':r.from+'s–'+r.to+'s',r.dup?'—':pc(r.raw/r.duration),pc(r.seen/r.duration),fmt(r.points,6),fmt(r.q[0],9),...r.billed.map(yuan),yuan(sum(r.billed)),yuan(sum(r.paid)),r.why]));
 return '\ufeff'+out.map(row=>row.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\r\n')+'\r\n';
}
module.exports={settle,examples,DEFAULT};
