'use strict';
// Shared review policy. Prices are integer cents and forecasts never determine a payout directly.
const Verdict=(()=>{
 const node=typeof module!=='undefined',N=node?require('./subnet.js'):AdNet;
 const M=node?require('./market.js'):Market;
 const L=node?require('./ledger.js'):{total,split};
 function creative(scores,licensed){
   if(scores.length!==3||!scores.every(x=>Number.isInteger(x)&&x>=0&&x<=100))throw Error('每项评分应为 0 到 100 的整数。');
   const score=(scores[0]*4+scores[1]*3+scores[2]*3)/10;
   return {score,passed:licensed&&score>=70,reason:!licensed?'未取得试投许可':score<70?'综合分低于 70 分':'达到入围线，试投许可已确认'};
 }
 function select(report,scene){
   if(!report||report.state!=='ready'||![0,1,2].includes(scene))return {chosen:null,values:[]};
   const values=report.task.assets.map((id,i)=>({id,p:L.total(report.models.map(m=>m.weight>0?m.weight*m.grid[scene*3+i]:0))}));
   return {chosen:values.reduce((a,b)=>b.p>a.p?b:a).id,values};
 }
 function payout(assets,rounds,award=48000,works={}){
   N.makeTask(731,assets);
   const tiers=L.split(award,[1,9,90]),test=M.trial(tiers[2],rounds);
   const eligible=N.creditIds(works),co=L.split(tiers[0],eligible.map(()=>1)),first=L.split(tiers[1],[1,1,1]);
   const grants=eligible.map((id,i)=>{
     const j=assets.indexOf(id),amounts=[co[i],j<0?0:first[j],j<0?0:test.payouts[j]];
     return {id,amounts,sum:L.total(amounts)};
   });
   if(L.total(grants.map(g=>g.sum))+test.unallocated!==award)throw Error('分账未对平，暂停发奖。');
   return {tiers,grants,trial:test};
 }
 function replay(result){
   const {seed,task,scene,models}=result;
   const expected=N.makeTask(seed,task.assets);
   if(task.deadline_ms!==expected.deadline_ms||task.cap_milli_cny!==expected.cap_milli_cny||expected.batch!==task.batch||task.protocol!==expected.protocol||!Number.isInteger(scene)||scene<0||scene>2||
     ![3,4].includes(models.length)||JSON.stringify(task.scenes)!==JSON.stringify(expected.scenes))throw Error('题批、场景或矿工数无效。');
   const rows=N.sample(seed+1000000,9000),base=N.fit(N.sample(seed,18000)).base;
   const baseline=N.losses(Array(9).fill(base),rows).loss;
   if((result.baseRate!==undefined&&result.baseRate!==base)||result.baseline!==baseline)throw Error('基线误差复算失败。');
   const reports=models.map((m,i)=>{
     if(m.id!=='M0'+(i+1))throw Error('矿工身份与席位不符。');
     const covered=m.grid.filter(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1).length;
     if(m.grid.length!==9||covered!==m.covered)throw Error('答题覆盖数不符。');
     const x=N.losses(m.grid,rows);
     if(m.loss!==x.loss||m.recheck!==x.recheck||(m.status==='accepted')!==(covered===9))throw Error('分数不符，需重审。');
     return {...m,...x};
   });
   const expectedResult=N.settleWeights(reports,baseline);
   if(expectedResult.state!==result.state||expectedResult.models.some((m,i)=>!Number.isFinite(models[i].weight)||Math.abs(m.weight-models[i].weight)>1e-9)||
      select(result,scene).chosen!==result.chosen)throw Error('权重或推荐不一致，需重审。');
   return true;
 }
 return {creative,select,payout,replay};
})();
if(typeof module!=='undefined')module.exports=Verdict;
