'use strict';
// Dedicated, single-use IPC endpoint. A child cannot replace another seat's reply.
const {fork}=require('node:child_process');
const {join}=require('node:path');
const {randomUUID,createHash}=require('node:crypto');
const seal=packet=>createHash('sha256').update(JSON.stringify(packet)).digest('hex');
function request(role,id,body,deadline) {
  return new Promise(resolve=>{
    const nonce=randomUUID();
    const proc=fork(join(__dirname,role+'.cjs'),[id],{
      stdio:['ignore','ignore','ignore','ipc'],execArgv:[],env:process.platform==='win32'?{SystemRoot:process.env.SystemRoot}:{}
    });
    let started=null,closed=false;
    let timer=setTimeout(()=>finish('startup-timeout'),10000);
    function finish(status,value){
      if(closed)return;
      closed=true;clearTimeout(timer);
      const ms=started===null?null:performance.now()-started;
      if(proc.exitCode===null&&!proc.killed)proc.kill();
      resolve({status,ms,value});
    }
    proc.on('error',()=>finish('offline'));
    proc.once('exit',()=>finish('offline'));
    proc.on('message',msg=>{
      if(closed)return;
      if(started===null){
        if(msg?.ready!==id)return finish('identity');
        clearTimeout(timer);
        timer=setTimeout(()=>finish('timeout'),deadline);
        started=performance.now();
        proc.send({nonce,body},err=>{if(err)finish('offline');});
        return;
      }
      if(performance.now()-started>deadline)return finish('timeout');
      if(msg?.nonce!==nonce)return finish('session');
      if(msg.id!==id)return finish('identity');
      finish('ok',msg.value);
    });
  });
}
function serve(fn){
  const id=process.argv[2];
  if(!process.send)return;
  process.on('disconnect',()=>process.exit(0));
  process.once('message',async ({nonce,body})=>{
    try{
      const result=await fn(id,body);
      process.send({id,nonce,...result});
    }catch{process.exit(1);}
  });
  process.send({ready:id});
}
module.exports={request,serve,seal};
