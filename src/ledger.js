'use strict';
// AdNet AI 机制试算。金额均以分计。所有可信状态和母版映射是假设的核验输入。
function point(t,L){
 const u=Math.min(Math.max(0,t/L),1);
 return u<=.3?u*100/3:u<=.6?10+(u-.3)*100:40+(u-.6)*150;
}
const total=a=>a.reduce((x,y)=>x+y,0);
function split(n,values){
 const s=total(values);if(!s)return values.map(()=>0);
 const decimal=values.map(v=>n*v/s),out=decimal.map(Math.floor);
 const priority=out.map((x,i)=>[i,Math.round((decimal[i]-x)*1e8)]).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
 const remaining=n-total(out);for(let i=0;i<remaining;i++)out[priority[i][0]]++;
 return out;
}
// 试点暂只采用一个签发方。每次计算只处理同一商家、同一活动和同一规则版本。
// 按事件先后合并片段，独立的多人接力播放共同受该播放可核验进度上限约束。
function audit(input){
 // 输入可能包括上一次核验的结果。此轮从零重算，隔离记录不得沿用旧状态。
 const rows=input.map((r,n)=>({...r,n,ok:false,delta:0,q:[0,0,0],points:0,seen:0,gate:false,why:'仅记录'})).sort((a,b)=>a.clock-b.clock||a.n-b.n);
 const events=new Set(),tickets=new Set(),occupied=new Set(),assets=new Map(),perUser=new Map();
 const plays=new Map(),clicks=new Map(),settled=new Set(),orders=new Set(),revoked=new Set();
 const tag=(...x)=>JSON.stringify(x);
 for(const r of rows){
  if(!r.id||events.has(r.id)){r.why='事件重复或缺号';continue}
  events.add(r.id);
  if(!r.certified||r.issuer!=='合作方X'||!r.u||r.owner!==r.u||!r.ticket||tickets.has(r.ticket)||!r.play||r.merchant!=='商家甲'||r.reviewed!==true||r.licensed!==true||r.visible!==true||r.authorized!==true||!r.canon||!r.sku||!Number.isInteger(r.clock)||r.clock<0||
    !Number.isInteger(r.duration)||r.duration<10||r.duration>60||!Number.isInteger(r.from)||!Number.isInteger(r.to)||r.from<0||r.to>r.duration||r.to<=r.from){r.why='证据不足，隔离';continue}
  tickets.add(r.ticket);
  const a=tag(r.u,r.canon);
  if(!assets.has(a))assets.set(a,{length:r.duration,parts:[],covered:new Set()});
  const g=assets.get(a);
  if(g.length!==r.duration){r.why='母版时长不符';continue}
  // 首条记录就登记播放时间轴，后续凭证换了账号时可以追溯限制所有参与者。
  if(!plays.has(r.play))plays.set(r.play,{length:r.duration,canon:r.canon,first:r.u,shared:false,sec:new Set()});
  const p=plays.get(r.play);
  if(p.length!==r.duration||p.canon!==r.canon){r.why='接力凭据不一致';continue}
  if(r.relay===true||p.first!==r.u)p.shared=true;
  const before=g.covered.size;
  for(let t=r.from;t<r.to;t++){
   const now=r.clock+t-r.from,slots=[tag('account',r.u,now),tag('play',r.play,now)];
   if(r.d)slots.push(tag('device',r.d,now));
   if(slots.some(x=>occupied.has(x)))continue;
   slots.forEach(x=>occupied.add(x));
   if(p.sec.has(t))continue;
   p.sec.add(t);
   if(!g.covered.has(t)){g.covered.add(t);r.seen++}
  }
  r.ok=true;g.parts.push(r);
  r.delta=point(g.covered.size,r.duration)-point(before,r.duration);
  if(r.click&&r.clickOK&&!clicks.has(r.u)){clicks.set(r.u,r);r.q[1]=1}
  if(r.order&&r.refund&&r.refundOK&&r.payOK&&r.orderOwner===r.u&&r.originalOwner===r.u&&r.refundMatches===true)
   revoked.add(tag(r.merchant,r.order,r.u));
 }
 for(const g of assets.values()){
  const qualifies=g.covered.size>=3&&g.covered.size*10>=3*g.length;
  for(const r of g.parts){
   r.gate=qualifies;
   if(qualifies&&r.seen){
    r.points=r.delta;perUser.set(r.u,(perUser.get(r.u)||0)+r.points);
    r.why='参与分配';
   }else r.why=r.seen?'未到观看门槛':'重复或无新增';
  }
 }
 for(const r of rows){
  r.relay=r.ok&&plays.get(r.play).shared;
  if(r.points){
   r.q[0]=r.points/perUser.get(r.u);
   if(r.relay)r.q[0]=Math.min(r.q[0],r.seen/r.duration);
  }
  const c=clicks.get(r.u);
  if(!r.ok||!r.order||r.refund||!r.merchant||!r.payOK||r.orderOwner!==r.u||!c||!r.mature||!r.first||!r.linkOK||
     r.merchant!==c.merchant||r.orderSku!==c.sku||r.link!==c.ticket||r.clock<c.clock||r.clock-c.clock>7*86400||
     settled.has(r.u)||orders.has(tag(r.merchant,r.order))||revoked.has(tag(r.merchant,r.order,r.u)))continue;
  c.q[2]=1;settled.add(r.u);orders.add(tag(r.merchant,r.order));
 }
 return {rows,qty:[0,1,2].map(i=>total(rows.map(r=>r.q[i])))};
}
// 目标量封顶，按池汇总到分。未决的效果奖在本周期列为负债。
function budget(qty,B=1000000,targets=[1000,200,70],weights=[10,20,70]){
 if(!Number.isSafeInteger(B)||B<=0||B>1e10||[qty,targets,weights].some(a=>a.length!==3)||
  !weights.every(x=>Number.isInteger(x)&&x>=0)||total(weights)!==100||
  !targets.every(x=>Number.isSafeInteger(x)&&x>0)||!qty.every(x=>Number.isFinite(x)&&x>=0))throw Error('非法参数');
 const caps=split(B,weights),cost=caps.map((c,i)=>Math.min(c,Math.floor(c*Math.min(1,qty[i]/targets[i])+1e-7)));
 const bill=total(cost),channel=total(cost.map((c,i)=>Math.floor(c*[50,50,25][i]/100))),dev=Math.floor(bill*30/100);
 return {caps,cost,bill,unused:B-bill,channel,dev,tiers:split(dev,[1,9,90]),ops:bill-channel-dev};
}
if(typeof module!=='undefined')module.exports={audit,budget,point,split,total};
