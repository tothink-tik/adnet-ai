/* A replayable, synthetic advertiser campaign. No identifiers leave this browser. */
'use strict';
const Journey=(()=>{
 const node=typeof module!=='undefined';
 const L=node?require('./ledger.js'):{audit,total,split};
 const N=node?require('./subnet.js'):AdNet;
 const C=node?require('./campaign.js'):Campaign;
 const M=node?require('./market.js'):Market;
 const check=(ok,msg)=>{if(!ok)throw Error(msg);};
 function prepare(source=C.sample()){
   const {brand,product,price,margin,budget,goal,brief,headline,image,preset,weights,targets}=source;
   return {c:C.fresh({brand,product,price,margin,budget,goal,brief,headline,image,preset,weights:weights.slice(),targets:targets.slice(),name:product+' · 机制演示'}),
    step:0,scope:'normal',control:10,scene:0,mode:'normal',pattern:'split',seconds:[9,18,30],repeat:0,outcome:'paid',resolution:'hold'};
 }
 function select(s){
   const ads=C.candidates(s.c);
   check(N.shortlist(s.c.choices).ready,'三份广告都通过后才能授权。');
   if(!s.c.preset)return {ads,k:s.scene,model:null};
   let model;
   if(s.record){
     const record=s.record;
     check(record.state==='ready'&&record.task.assets.join()===ads.map(a=>a.id).join(),'核验报告和当前素材不符。');
     const estimates=ads.map((a,i)=>({id:a.id,format:N.styles[i],p:L.total(record.models.map(m=>m.weight?m.weight*m.grid[s.scene*3+i]:0))}));
     model={...record,estimates,chosen:estimates.reduce((a,b)=>b.p>a.p?b:a).id};
   }else model=N.evaluate({scene:s.scene,mode:s.mode,assets:ads.map(a=>a.id)});
   return {ads,k:ads.findIndex(a=>a.id===model.chosen),model};
 }
 // Simulated consent is distinct from receipt verification. Only cohort summaries leave this function.
 function insights(rows,ads,scope='normal'){
   const groups=ads.map((a,i)=>({id:a.id,k:i,direction:a.direction,reach:0,orders:0,n:0}));
   const first=new Map(),credited=new Set();
   for(const e of rows){
     if(!e.ok||!e.seen||first.has(e.u))continue;
     first.set(e.u,e.k);groups[e.k].reach++;
   }
   for(const e of rows){
     if(!e.q[2]||!first.has(e.u)||credited.has(e.u))continue;
     credited.add(e.u);
     const g=groups[first.get(e.u)];g.orders++;
     if(scope!=='off'&&e.optIn===true&&!(scope==='revoke'&&e.probe))g.n++;
   }
   const n=L.total(groups.map(x=>x.n));
   const visible=groups.map(g=>({...g,n:g.n>=5?g.n:null}));
   const eligible=visible.filter(x=>x.n!==null);
   const top=eligible.sort((a,b)=>b.n-a.n||a.k-b.k)[0];
   const rich=ads[0].direction==='慢跑缓震'&&visible[0].n&&visible[1].n;
   const brief=rich?'锁定日常路跑人群，A 版先拍脚跟落地缓震，B 版先拍鞋面网眼透气。只改前三秒，后续镜头、价格、广告位一致。随机分组比较净首购率与退款率。':top?'围绕「'+top.direction+'」再做两版广告。保留原版作对照，只换开场画面，保持商品、售价和投放位置一致。随机分组后比较净首购率和退款率。':'';
   return {n,net:credited.size,groups:visible,brief,top:top?top.k:null};
 }
 function channel(c,i){return c.channels[i]?i:1-i;}
 function replay(s){
   const {c}=s,{ads,k}=select(s);
   check(k>=0,'验证结果冲突，待复核后再投放。');
   check(c.channels.some(Boolean),'至少选择一个渠道。');
   check(s.seconds.length===3&&s.seconds.every(v=>Number.isInteger(v)&&v>=0&&v<=30),'每条观看时间应在 0 到 30 秒内。');
   check([0,100].includes(s.repeat),'仅支持模拟重播 100 次。');
   const route=i=>channel(c,i);
   const records=[],probes=[];
   function add(user,channel,asset,from,to,opts={}){
     const n=records.length,id='E'+(n+1),ticket='P'+(n+1);
     const event={id,ticket,owner:user,u:user,d:'local-'+user,play:'play'+n,clock:45*n,canon:ads[asset].id,
       issuer:'合作方X',merchant:'商家甲',sku:'product',duration:30,from,to,channel:route(channel),k:asset,
       certified:true,reviewed:true,authorized:true,visible:true,licensed:true,...opts};
     records.push(event);return event;
   }
   function buy(e,status){
     if(status==='view')return;
     Object.assign(e,{click:true,clickOK:true});
     if(status==='click')return;
     Object.assign(e,{order:'O'+e.id,orderOwner:e.u,orderSku:e.sku,link:e.ticket,linkOK:true,payOK:true,mature:true,first:true});
     if(status==='refund')Object.assign(e,{refund:true,refundOK:true,refundMatches:true,originalOwner:e.u});
   }
   // 799 background viewers, 119 valid clicks, 19 retained orders. The highlighted
   // journey supplies the remaining view, click and purchase in the reference run.
   let receipt=0;
   for(const bucket of C.sample().rows){
     const {ch,k:slot,qty}=bucket;
     const j=c.preset?(slot===0?k:slot===k?0:slot):slot,remove=ch===0&&j===k?1:0;
     for(let i=0;i<qty[0]-remove;i++){
       const e=add('u'+records.length,ch,j,0,30);
       buy(e,i<qty[2]-remove?'paid':i<qty[1]-remove?'click':'view');
       if(e.order)e.optIn=![2,5,10,16].includes(++receipt);
     }
   }
   // Additional raw plays by an already credited account. No new interval.
   for(let i=0;i<232;i++)add(records[0].u,i%2,records[0].k,0,30);
   const first=records.length;
   if(s.pattern==='relay'){
     [0,9,18].forEach((from,i)=>probes.push(add('R'+i,(k+i)%2,k,from,[9,18,30][i],{play:'relay',relay:true,d:'shared'})));
   }else if(s.pattern==='separate'){
     for(let i=0;i<3;i++)probes.push(add('S'+i,(k+i)%2,k,0,30));
   }else{
     for(const j of [k,(k+1)%3,(k+2)%3])if(s.seconds[j]>0)probes.push(add('U1',j%2,j,0,s.seconds[j]));
   }
   if(probes.length){
     const e=probes[0];buy(e,s.outcome);e.optIn=true;e.probe=true;
     for(let i=0;i<s.repeat;i++)add(e.u,1-e.channel,e.k,e.from,e.to);
   }
   const all=L.audit(records),test=all.rows.slice(first);
   const grouped=[];
   for(const e of all.rows){
     let b=grouped.find(x=>x.ch===e.channel&&x.k===e.k);
     if(!b){b={ch:e.channel,k:e.k,round:1,raw:0,qty:[0,0,0],added:0};grouped.push(b);}
     b.raw++;e.q.forEach((q,i)=>b.qty[i]+=q);
   }
   // The merchant compares two equal-sized simulated cohorts.
   const campaign={...c,channels:c.channels.slice(),choices:{...c.choices},round:1,control:s.control,rows:grouped,state:'closed',expired:s.resolution==='return',paid:s.resolution==='pass'};
   campaign.insight=insights(all.rows,ads,s.scope);
   const report=C.report(campaign);
   const qty=[0,1,2].map(i=>L.total(test.map(e=>e.q[i])));
   const trial=M.trial(report.tiers[2],s.rounds);
   const co=N.creditIds(c.works),base=L.split(report.tiers[0],co.map(()=>1)),selected=L.split(report.tiers[1],ads.map(()=>1));
   if(trial.unallocated&&campaign.paid)campaign.paid=false;
   const grants=co.map((id,i)=>{
     const j=ads.findIndex(a=>a.id===id);
     const amounts=[base[i],j<0?0:selected[j],j<0||!campaign.paid?0:trial.payouts[j]];
     return {id,amounts,sum:L.total(amounts)};
   });
   const held=campaign.expired||campaign.paid?0:report.tiers[2];
   check(L.total(grants.map(g=>g.sum))+held+report.returned===report.dev,'奖池未对平。');
   check(report.net===report.channel+report.dev-report.returned+report.ops,'账单未对平。');
   return {campaign,report,qty,test,focus:test.slice(0,probes.length),trial,held,grants,k};
 }
 return {prepare,select,replay,insights,channel};
})();
if(typeof module!=='undefined')module.exports=Journey;
