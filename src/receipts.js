'use strict';
// One count per randomized scene / creative cell. No order IDs or customer identifiers.
const Receipts=(()=>{
 const node=typeof module!=='undefined';
 const N=node?require('./subnet.js'):AdNet;
 const V=node?require('./verdict.js'):Verdict;
 async function hash(value){
   const data=new TextEncoder().encode(JSON.stringify(value));
   const api=node?require('node:crypto').webcrypto:globalThis.crypto;
   const bytes=new Uint8Array(await api.subtle.digest('SHA-256',data));
   return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 }
 async function lock(r){
   if(!r||r.state!=='ready'||!V.replay(r))throw Error('请先完成候选权重复算。');
   const packet={schema:'adnet.assignment.1',task:N.makeTask(r.seed,r.task.assets),seed:r.seed,scene:r.scene,base:N.fit(N.sample(r.seed,18000)).base,
     answers:r.models.map(x=>({miner:x.id,grid:x.grid.slice(),accepted:x.status==='accepted'}))};
   return {packet,digest:await hash(packet)};
 }
 function validate(packet,rows){
   const {task,seed,answers,scene}=packet;
   if(JSON.stringify(task)!==JSON.stringify(N.makeTask(seed,task.assets))||packet.schema!=='adnet.assignment.1'||
    ![0,1,2].includes(scene)||!Array.isArray(answers)||![3,4].includes(answers.length)||
    N.fit(N.sample(seed,18000)).base!==packet.base)throw Error('封存任务无效。');
   answers.forEach((x,i)=>{
     if(x.miner!=='M0'+(i+1)||typeof x.accepted!=='boolean')throw Error('矿工编号或资格无效。');
     if(x.accepted)N.validateGrid(x.grid);
   });
   if(!Array.isArray(rows)||rows.length!==9||!rows.every(r=>Array.isArray(r)&&r.length===3&&r.every(Number.isSafeInteger)&&
      r[0]>0&&r[0]<=1e7&&r[0]>=r[1]&&r[1]>=r[2]&&r[2]>=0))throw Error('提供九组 [入组数, 首购数, 全退数]，每组 1 到 1,000 万个账号，退款不能多于首购。');
 }
 async function settle(receipt,merchant,reviewer,expectedDigest){
   const {packet,digest}=receipt;
   if(!expectedDigest||digest!==expectedDigest||await hash(packet)!==expectedDigest)throw Error('原始预测摘要不一致。');
   for(const input of [merchant,reviewer]){
     if(!input||input.batch!==packet.task.batch||input.mature!==true||input.digest!==digest||
       Object.keys(input).some(k=>!['batch','digest','mature','rows'].includes(k)))throw Error('只接收同一批次、过售后期的汇总回单。');
     validate(packet,input.rows);
   }
   const a=merchant.rows,b=reviewer.rows,rows=a.reduce((n,x)=>n+x[0],0);
   const calc=(grid,x,alt)=>{
     let n=0,s=0;
     x.forEach(([all,buy,refund],i)=>{
       const net=buy-refund,p=grid[i];n+=all;
       s+=alt?all*p*p-2*p*net+net:(all-net)*p*p+net*(1-p)**2;
     });
     return Number((s/n).toFixed(9));
   };
   const base=Array(9).fill(packet.base),baseline=calc(base,a,false);
   const models=packet.answers.map(x=>({id:x.miner,grid:x.grid,loss:x.accepted?calc(x.grid,a,false):null,
     recheck:x.accepted?calc(x.grid,b,true):null}));
   const weights=N.settleWeights(models,baseline);
   if(JSON.stringify(a)!==JSON.stringify(b)||baseline!==calc(base,b,true)){
     weights.state='frozen';weights.models.forEach(m=>m.weight=0);
   }
   const out={...weights,task:packet.task,scene:packet.scene,baseline,rows,digest,
     sources:[await hash(merchant),await hash(reviewer)],chainSubmitted:false};
   return {...out,chosen:V.select(out,packet.scene).chosen};
 }
 function template({packet,digest}){
   return {batch:packet.task.batch,digest,mature:true,rows:[[1000,91,4],[1000,25,2],[1000,17,1],
     [1000,28,1],[1000,60,2],[1000,12,2],[1000,40,3],[1000,18,1],[1000,47,2]]};
 }
 return {lock,settle,template};
})();
if(typeof module!=='undefined')module.exports=Receipts;
