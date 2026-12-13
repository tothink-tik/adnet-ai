'use strict';
const N=require('../../src/subnet.js');
const {request,seal}=require('./peer.cjs');
const modes=['normal','omit','conflict','flat','timeout','spoof','wrong-batch','over-budget','offline','session','invalid','tamper','recheck-offline'];
const names=['场景匹配','素材均值','过度自信'];
const seats=['M01','M02','M03'];
const valid=x=>Number.isFinite(x)&&x>=0&&x<=1;
const blank=()=>Array(9).fill(null);
async function collect(id,task,seed,mode){
  const result=await request('miner',id,{task,seed,mode},task.deadline_ms);
  const reply=result.value;
  const cost=id==='M01'&&mode==='over-budget'?task.cap_milli_cny+1:task.cap_milli_cny;
  let status=result.status, grid=blank();
  if(status==='ok'){
    if(reply?.miner!==id)status='identity';
    else if(reply.batch!==task.batch)status='batch';
    else if(cost>task.cap_milli_cny)status='cost';
    else{
      try{
        grid=N.accept(task,reply,{ms:result.ms,milli_cny:cost});
        status='accepted';
      }catch{
        // Retain only the well-formed cells of a partial response as evidence.
        if(Array.isArray(reply.p)&&reply.p.length===9&&reply.p.every(v=>v===null||valid(v))&&reply.p.includes(null)){
          grid=reply.p.slice();status='incomplete';
        }else status=result.ms>task.deadline_ms?'timeout':'invalid';
      }
    }
  }
  return Object.freeze({id,status,grid:Object.freeze(grid),version:'v1',receivedInTime:result.status==='ok',simulatedMilliCny:cost});
}
// Validator A replays only assigned impressions. There are no invented labels for alternatives.
function replay(grid,rows){
  const covered=grid.filter(valid).length;
  let sum=0,answered=0;
  for(const [scene,asset,paid] of rows){
    const p=grid[scene*3+asset];
    if(valid(p)){sum+=(p-paid)**2;answered++;}
  }
  return {covered,answered,loss:covered===9&&answered===rows.length?Number((sum/answered).toFixed(9)):null};
}
async function run({seed=731,assets=['A1','B2','C1'],scene=0,mode='normal',custom=null}={}){
  if(!Number.isInteger(scene)||scene<0||scene>2||!modes.includes(mode))throw Error('options');
  const task=N.makeTask(seed,assets);
  Object.freeze(task.assets);Object.freeze(task.scenes);Object.freeze(task);
  const extra=custom===null?null:N.accept(task,{batch:task.batch,miner:'M04',version:'manual',p:custom},{ms:0,milli_cny:5});
  const response=await Promise.all(seats.map(id=>collect(id,task,seed,mode)));
  if(extra)response.push(Object.freeze({id:'M04',status:'accepted',grid:extra,version:'manual',receivedInTime:true,simulatedMilliCny:5}));
  const answers=Object.freeze(response);
  const packet=Object.freeze({seed,task,answers});
  const digest=seal(packet);
  // No validation labels exist during collection. Both validators regenerate them after sealing.
  const second=request('recheck','V02',{packet,digest:mode==='tamper'?'invalid':digest,mode},5000);
  const {base}=N.fit(N.sample(seed,18000));
  const hidden=N.sample(seed+1000000,9000);
  const baseline=replay(Array(9).fill(base),hidden).loss;
  const primary=answers.map((x,i)=>({...x,model:names[i]||'外部答卷',...replay(x.grid,hidden)}));
  const check=await second, v=check.value;
  const verified=check.status==='ok'&&v?.seal===digest&&v.baseline===baseline&&
    Array.isArray(v.values)&&v.values.length===primary.length;
  const reports=primary.map((x,i)=>({...x,recheck:verified?v.values[i]:null}));
  const result=N.settleWeights(reports,baseline);
  if(!verified){result.state='frozen';result.models.forEach(m=>{m.weight=0;});}
  const estimates=task.assets.map((id,j)=>({id,format:N.styles[j],p:result.state==='ready'?
    result.models.reduce((n,m)=>n+(m.weight?m.weight*m.grid[3*scene+j]:0),0):null}));
  const chosen=result.state==='ready'?estimates.reduce((a,b)=>b.p>a.p?b:a).id:null;
  return {protocol:task.protocol,task,mode,seed,scene,trainingRows:18000,heldOutRows:hidden.length,
    request:{scene:N.scenes[scene],slot:'产品信息流',assets:task.assets},
    baseline,baseRate:base,...result,estimates,chosen,seal:digest,
    validators:[{id:'V01',method:'event-replay',status:'ok'},
      {id:'V02',method:'grouped-counts',status:!verified?'unverified':result.state==='frozen'?'conflict':'ok'}],
    localOnly:true,chainSubmitted:false,transport:'ipc',costSimulated:true};
}
module.exports={run,modes};
