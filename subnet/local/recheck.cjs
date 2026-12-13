'use strict';
// Validator B uses nine count pairs instead of summing individual prediction errors.
const N=require('../../src/subnet.js');
const {serve,seal}=require('./peer.cjs');
function grouped(packet,digest){
  if(seal(packet)!==digest)throw Error('seal');
  const {seed,task,answers}=packet;
  if(JSON.stringify(N.makeTask(seed,task.assets))!==JSON.stringify(task))throw Error('task');
  const cells=Array.from({length:9},()=>[0,0]);
  const test=N.sample(seed+1000000,9000);
  for(const [scene,asset,label] of test)cells[3*scene+asset][label]++;
  const train=N.sample(seed,18000);
  const base=train.reduce((count,row)=>count+row[2],0)/train.length;
  function score(p){
    N.validateGrid(p);
    let sum=0;
    for(let i=0;i<9;i++){
      const [misses,hits]=cells[i];
      sum+=misses*p[i]**2+hits*(1-p[i])**2;
    }
    return Number((sum/test.length).toFixed(9));
  }
  return {seal:digest,baseline:score(Array(9).fill(base)),
    values:answers.map(x=>x.status==='accepted'?score(x.grid):null)};
}
if(require.main===module)serve((id,{packet,digest,mode})=>{
  if(mode==='recheck-offline')process.exit(1);
  const value=grouped(packet,digest);
  if(mode==='conflict'&&value.values[0]!==null)value.values[0]=Number((value.values[0]+.001).toFixed(9));
  return {value};
});
module.exports={grouped};
