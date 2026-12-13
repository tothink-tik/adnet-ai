'use strict';
// Browser peers are isolated workers. The CLI and service use operating system processes.
importScripts('./subnet.js');
self.onmessage=({data:q})=>{
 const {role,seed,task,mode,id}=q;
 if(role==='miner'){
   const {base,grids}=AdNet.fit(AdNet.sample(seed,18000)),p=grids[+id.slice(-1)-1];
   if(mode==='flat')p.fill(base);
   if(id==='M01'&&mode==='omit')p[0]=null;
   if(id==='M01'&&mode==='timeout')return;
   self.postMessage({batch:task.batch,miner:id,version:'v1',p});return;
 }
 const test=AdNet.sample(seed+1000000,9000),base=AdNet.fit(AdNet.sample(seed,18000)).base;
 const score=g=>AdNet.losses(g,test)[role==='V01'?'loss':'recheck'];
 const values=q.grids.map(score);
 if(role==='V02'&&mode==='conflict'&&values[0]!==null)values[0]+=.001;
 self.postMessage({id:role,baseline:score(Array(9).fill(base)),values});
};
self.postMessage('ready');
