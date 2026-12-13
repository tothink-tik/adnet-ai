'use strict';
const N=require('../../src/subnet.js');
const {serve}=require('./peer.cjs');
serve(async(id,{task,seed,mode})=>{
  const expected=N.makeTask(seed,task.assets);
  if(JSON.stringify(expected)!==JSON.stringify(task))throw Error();
  // Every worker has its own training set. No held-out events are sent over IPC.
  const index=['M01','M02','M03'].indexOf(id);
  const {base,grids}=N.fit(N.sample(seed,18000));
  const p=grids[index];
  const value={batch:task.batch,miner:id,version:'v1',p};
  if(mode==='flat')p.fill(base);
  if(index===0){
    if(mode==='omit')p[0]=null;
    if(mode==='invalid')p[0]=1.01;
    if(mode==='spoof')value.miner='M02';
    if(mode==='wrong-batch')value.batch='previous';
    if(mode==='session')return {nonce:'stale',value};
    if(mode==='offline')process.exit(1);
    if(mode==='timeout')await new Promise(done=>setTimeout(done,task.deadline_ms+300));
  }
  return {value};
});
