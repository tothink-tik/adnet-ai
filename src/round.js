'use strict';
const Rounds=(()=>{
 const local=location.hostname==='127.0.0.1'&&location.port==='8765'&&location.protocol==='http:';
 async function api(path,body){
   const r=await fetch('/api/'+path,{cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
   const v=await r.json();if(!r.ok)throw Error(v.error||'节点请求失败');return v;
 }
 function peer(data,ms){
   return new Promise((resolve,reject)=>{
     const worker=new Worker('src/neuron.js');
     let timer=setTimeout(()=>finish(null),12000),start=0;
     function finish(x){clearTimeout(timer);worker.terminate();resolve(x);}
     worker.onerror=e=>{e.preventDefault();clearTimeout(timer);worker.terminate();reject(Error('浏览器未能启动本地工作线程。'));};
     worker.onmessage=e=>{
       if(e.data==='ready'){
         clearTimeout(timer);start=performance.now();timer=setTimeout(()=>finish(null),ms);worker.postMessage(data);
       }else finish(performance.now()-start>ms?null:e.data);
     };
   });
 }
 async function browser({seed,mode,assets,scene,custom}){
   const task=AdNet.makeTask(seed,assets);
   const ids=['M01','M02','M03'],names=['场景匹配','素材均值','过度自信','外部答卷'];
   const answers=await Promise.all(ids.map(id=>peer({role:'miner',task,seed,mode,id},task.deadline_ms)));
   if(custom){ids.push('M04');answers.push({batch:task.batch,miner:'M04',version:'manual',p:custom});}
   const models=answers.map((v,i)=>{
     let grid=Array(9).fill(null),status='timeout';
     if(v){
       if(v.miner!==ids[i])status='identity';
       else if(mode==='over-budget'&&i===0)status='cost';
       else try{grid=AdNet.accept(task,v,{ms:0,milli_cny:5});status='accepted';}
       catch{status='incomplete';if(v.p?.length===9)grid=v.p;}
     }
     return {id:ids[i],model:names[i],grid,status,covered:grid.filter(x=>x!==null).length};
   });
   const grids=models.map(m=>m.grid);
   const bytes=new TextEncoder().encode(JSON.stringify({task,grids}));
   const seal=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   const [a,b]=await Promise.all(['V01','V02'].map(role=>peer({role,seed,grids,mode},10000)));
   if(!a||!b||a.baseline!==b.baseline)throw Error('验证者未达成一致，暂停更新。');
   const out=AdNet.settleWeights(models.map((m,i)=>({...m,loss:a.values[i],recheck:b.values[i]})),a.baseline);
   const result={task,seed,scene,mode,localOnly:true,chainSubmitted:false,baseline:a.baseline,heldOutRows:9000,seal,transport:'worker',...out};
   result.chosen=Verdict.select(result,scene).chosen;return result;
 }
 async function run(q){
   if(local)return api('round',q);
   if(location.protocol!=='file:'&&typeof Worker!=='undefined'&&crypto.subtle)return browser(q);
   const result=AdNet.evaluate(q);
   if(q.mode==='timeout'||q.mode==='over-budget')throw Error('此模式需要运行本机服务或打开在线版。');
   result.scene=q.scene;result.transport='inline';
   result.models.forEach(m=>m.status=m.loss===null?'incomplete':'accepted');return result;
 }
 return {local,api,run};
})();
