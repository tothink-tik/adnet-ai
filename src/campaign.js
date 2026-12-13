/* Campaign model. The simulator never buys media or sends orders. */
'use strict';
const Campaign=(()=>{
 const ledger=typeof module!=='undefined'?require('./ledger.js'):{split,budget,total};
 const subnet=typeof module!=='undefined'?require('./subnet.js'):AdNet;
 const copy=[
   ['第一步，轻一点','晨跑第一公里，感受脚下厚实的泡棉中底。'],
   ['跑出风，让脚呼吸','轻盈网面，陪你从热身跑到节奏训练。'],
   ['雨停了，出发吧','雨后的街道上，看看橡胶外底的抓地纹路。']
 ];
 const alt=[['迎着朝阳，跑完这一圈','留心第一步和最后一步的落地感。'],['让风，穿过每一步','拉近镜头，看清鞋面上细密的透气网孔。'],['下一处转弯','由干到湿，看清脚底的每一道纹路。']];
 const photos=['cushion','breeze','grip'];
 const ids='ABC';
 function check(ok,msg){if(!ok)throw Error(msg);}
 function fresh(opts={}){
   let c={name:'跃迹 R1 · 新款路跑鞋',brand:'跃迹运动',product:'跃迹 R1 日常跑鞋',price:399,
     margin:100,budget:4000,goal:'净首购',brief:'同一双跑鞋，分别展示慢跑缓震、提速透气和雨后抓地。保持售价与投放位置一致，比较真实首购。',
     headline:'',image:'',preset:false,channels:[true,true],weights:[10,20,70],targets:[1000,200,70],...opts};
   check([c.name,c.brand,c.product,c.brief].every(v=>typeof v==='string'&&v.trim()),'请填写广告主、活动、商品和创意需求。');
   check([c.budget,c.price,c.margin].every(v=>Number.isInteger(v)&&v>0&&v<=1000000)&&c.margin<=c.price,'金额应为正整数，单客毛利不能超过售价。');
   check(c.weights.length===3&&c.weights.every(x=>Number.isInteger(x)&&x>=0)&&ledger.total(c.weights)===100,'观看、点击、成交三个预算比例合计须为 100%。');
   check(c.targets.length===3&&c.targets.every(x=>Number.isInteger(x)&&x>0&&x<=1e6),'三个目标量都应为正整数。');
   check(c.targets[2]<=c.targets[1],'目标成交笔数不能多于目标点击次数。');
   check(c.channels.length===2&&c.channels.some(Boolean),'至少选择一种推广渠道。');
   c.headline=c.headline||c.product;
   return {...c,choices:{},state:'review',rows:[],round:0,expired:false};
 }
 function sample(){
   const c=fresh({preset:true});
   Object.assign(c,{choices:{A1:'approve',B1:'approve',C1:'approve'},state:'paused',round:1});
   c.rows=[[0,0,280,50,8,4],[0,1,120,20,4,2],[0,2,80,10,1,1],[1,0,100,12,2,1],[1,1,130,20,4,1],[1,2,90,8,1,1]]
    .map(([ch,k,v,click,s,added],i)=>({round:1,ch,k,qty:[v,click,s],added,raw:v+[52,25,11,35,80,31][i]}));
   return c;
 }
 function candidates(c){
   const b=subnet.shortlist(c.choices);
   return Array.from(ids,(key,k)=>{
     const s=b.selected.find(x=>x.id[0]===key),item=s||b.pending.find(x=>x.id[0]===key);
     if(!item)return null;
     const second=item.id.endsWith('2');
     const custom=[c.headline,'认识'+c.product,'带上'+c.product];
     const customAlt=['新选择，'+c.product,c.headline+'，换个角度看',c.product+'，现在了解'];
     const [title,line]=c.preset?(second?alt:copy)[k]:[(second?customAlt:custom)[k],c.brief];
     const own=c.works?.[item.id];
     return {id:item.id,k,title:own?.title||title,line:own?.line||line,image:own?.image||(c.preset?'assets/'+(k===1&&!second?'distance':photos[k])+'.webp':c.image),digest:own?.digest,
       direction:(c.preset?['慢跑缓震','提速透气','雨后抓地']:['核心卖点','产品介绍','使用场景'])[k],approved:!!s};
   });
 }
 function choose(c,id,approve){
   check(c.state==='review','试投授权后不能更换创意。');
   const b=subnet.shortlist(c.choices);check(b.pending.some(x=>x.id===id),'只能审核当前候选。');
   c.choices[id]=approve?'approve':'reject';
 }
 function channels(c,enabled){
   check(c.state!=='closed'&&c.state!=='capped','活动已经结束。');
   check(enabled.length===2&&enabled.some(Boolean),'请至少保留一种渠道。');
   c.channels=enabled.slice();
 }
 function start(c){
   check(['review','paused'].includes(c.state)&&subnet.shortlist(c.choices).ready,'请先选足并确认三份素材。');
   check(c.channels.some(Boolean),'未选渠道。');check(report(c).unused>0,'活动已用完预算。');
   c.state='running';
 }
 function pause(c){check(c.state==='running','当前没有投放。');c.state='paused';}
 function close(c){check(['paused','running','capped'].includes(c.state)&&c.rows.length,'至少完成一批投放才能结算。');c.state='closed';}
 function expire(c){check(c.state==='closed'&&!c.expired&&!c.paid,'本轮还未结束，或者已经返还。');c.expired=true;}
 function report(c) {
   const sums=(rows,n)=>ledger.total(rows.map(r=>r.qty[n]));
   const qty=[0,1,2].map(i=>sums(c.rows,i));
   const b=ledger.budget(qty,c.budget*100,c.targets,c.weights);
   const ads=candidates(c);const empty=()=>({qty:[0,0,0],added:0,raw:0,fee:0,earned:0});
   const byChannel=[empty(),empty()],byAsset=[empty(),empty(),empty()];
   const charges=b.cost.map((amt,i)=>ledger.split(amt,c.rows.map(r=>r.qty[i])));
   const earnings=b.cost.map((amt,i)=>ledger.split(Math.floor(amt*[.50,.50,.25][i]),c.rows.map(r=>r.qty[i])));
   const rows=c.rows.map((r,j)=>{
     const fee=ledger.total(charges.map(v=>v[j])),earned=ledger.total(earnings.map(v=>v[j]));
     for(const x of [byChannel[r.ch],byAsset[r.k]]){
       x.added+=r.added;x.fee+=fee;x.earned+=earned;x.raw+=r.raw;
       r.qty.forEach((v,i)=>x.qty[i]+=v);
     }
     return {...r,fee,earned};
   });
   const raw=ledger.total(rows.map(r=>r.raw)),added=c.control===undefined?ledger.total(rows.map(r=>r.added)):qty[2]-c.control;
   const returned=c.expired?b.tiers[2]:0,net=b.bill-returned;
   return {...b,qty,rows,byChannel,byAsset,ads,raw,added,net,returned,
     contribution:c.margin*added*100-net,cpa:added?net/added:null,minimum:Math.ceil(net/(c.margin*100))};
 }
 // Replay one deterministic slice of simulated results. Independent of the buyer preview.
 function play(c){
   check(c.state==='running','请先启动模拟投放。');
   const old=report(c),parts=c.channels.flatMap((v,i)=>v?[i]:[]),round=c.round+1;
   const slots=[];
   for(const ch of parts)for(let k=0;k<3;k++)slots.push({k,ch,score:c.preset?(ch===0?[45,34,21]:[24,35,41])[k]:1});
   const weights=slots.map(s=>s.score);
   const target=[.2,.15,.08].map((n,i)=>Math.ceil(c.targets[i]*n));
   const eligible=c.targets.map((q,i)=>Math.max(0,q-old.qty[i]));
   const views=ledger.split(Math.min(target[0],eligible[0]),weights);
   const clicks=ledger.split(Math.min(target[1],eligible[1]),weights);
   const sales=ledger.split(Math.min(target[2],eligible[2],ledger.total(clicks)),clicks);
   let rows=slots.map(({k,ch},i)=>({round,k,ch,qty:[views[i],clicks[i],sales[i]],
    raw:Math.max(views[i],clicks[i])+Math.ceil(views[i]*(ch ? .18 : .09)),added:Math.floor(sales[i]/2)+(sales[i]%2&&((i+round)%2===0)?1:0)}));
   // Valid clicks do not require a billable view. Purchases may follow previous clicks.
   if(!ledger.total(clicks)&&eligible[2]>0&&old.qty[1]>old.qty[2]){
     const remaining=old.byChannel.flatMap((_,ch)=>[0,1,2].map(k=>{
       const r=old.rows.filter(x=>x.ch===ch&&x.k===k);
       return {ch,k,n:Math.max(0,ledger.total(r.map(x=>x.qty[1]-x.qty[2])))};
     }));
     let n=Math.min(target[2],eligible[2]);
     for(const x of remaining){
       const v=Math.min(n,x.n);
       if(v)rows.push({ch:x.ch,k:x.k,round,qty:[0,0,v],added:Math.floor(v/2),raw:0});
       n-=v;
     }
   }
   rows=rows.filter(r=>ledger.total(r.qty)>0);
   if(!rows.length){c.state='capped';return;}
   c.rows.push(...rows);c.round=round;
   const b=report(c);
   if(b.unused===0||b.qty.every((v,i)=>v>=c.targets[i]||!c.weights[i]))c.state='capped';
   else if(b.cost[0]+b.cost[1]>=20000&&!b.qty[2])c.state='paused';
 }
 return {fresh,sample,candidates,choose,channels,start,pause,close,expire,play,report};
})();
if(typeof module!=='undefined')module.exports=Campaign;
