'use strict';
const {spawnSync}=require('node:child_process');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const N=require('../../src/subnet.js');
const {run,parse}=require('./run.cjs');
const {seal}=require('./peer.cjs');
const {grouped}=require('./recheck.cjs');
function check(result){
  assert.equal(result.localOnly,true);assert.equal(result.chainSubmitted,false);assert.equal(result.transport,'ipc');
  assert.equal(result.validators.length,2);assert.equal(result.models.length,3);
  assert.deepEqual(result.task,N.makeTask(result.seed,result.request.assets));
  assert.equal(result.heldOutRows,9000);assert.equal(result.trainingRows,18000);
  assert.equal(result.models.every(m=>m.grid.length===9),true);
  assert.match(result.seal,/^[0-9a-f]{64}$/);
  const answers=result.models.map(({id,status,grid,version,receivedInTime,simulatedMilliCny})=>({id,status,grid,version,receivedInTime,simulatedMilliCny}));
  const packet={seed:result.seed,task:result.task,answers};
  assert.equal(seal(packet),result.seal);
  const replay=grouped(packet,result.seal);
  assert.equal(replay.baseline,result.baseline);
  assert.deepEqual(replay.values,result.models.map(m=>m.loss));
  assert.throws(()=>grouped({...packet,seed:result.seed+1},result.seal));
  assert.ok(!/nonce|[A-Za-z]:[\\/]|private.key|BEGIN [A-Z]+ KEY/i.test(JSON.stringify(result)));
  assert.ok(Math.abs(result.models.reduce((n,m)=>n+m.weight,0)-(result.state==='ready'?1:0))<1e-10);
  if(result.state!=='ready'){
    assert.equal(result.chosen,null);assert.ok(result.estimates.every(x=>x.p===null));
    assert.ok(result.models.every(m=>m.weight===0));
  }
}
async function test(){
  const cli=spawnSync(process.execPath,[join(__dirname,'run.cjs')],{encoding:'utf8',timeout:30000});
  assert.equal(cli.status,0);assert.equal(cli.stderr,'');
  const first=JSON.parse(cli.stdout);
  check(first);assert.equal(first.chosen,'A1');assert.equal(first.state,'ready');
  assert.equal(first.task.batch,'B731-A1B2C1');
  assert.deepEqual(first,await run());
  for(const mode of ['normal','omit','flat','conflict']){
    const q={mode,scene:1,assets:['A1','B2','C1']};
    const r=await run(q),ref=N.evaluate(q);
    check(r);
    for(const k of ['baseline','state','chosen','estimates','task','request'])assert.deepEqual(r[k],ref[k]);
    r.models.forEach((m,i)=>{
      for(const k of ['id','grid','weight','recheck','loss','answered','covered','skill'])assert.deepEqual(m[k],ref.models[i][k]);
    });
    if(mode==='conflict')assert.equal(r.validators[1].status,'conflict');
    console.log(mode,r.state,r.chosen);
  }
  const fault={timeout:'timeout',spoof:'identity','wrong-batch':'batch','over-budget':'cost',offline:'offline',session:'session',invalid:'invalid'};
  for(const [mode,status] of Object.entries(fault)){
    const r=await run({mode});check(r);
    assert.equal(r.models[0].status,status);assert.equal(r.models[0].weight,0);
    assert.equal(r.models[1].weight,1);assert.equal(r.models[0].loss,null);
    assert.equal(r.state,'ready');console.log(mode,status);
  }
  for(const mode of ['tamper','recheck-offline']){
    const r=await run({mode});check(r);
    assert.equal(r.state,'frozen');assert.equal(r.validators[1].status,'unverified');console.log(mode,r.state);
  }
  for(const args of [['--assets','A1,A1,C1'],['--seed','-1'],['--scene','3'],['--scene','2.4'],['--mode','unknown']]){
    await assert.rejects(run(parse(args)));
  }
  assert.throws(()=>parse(['--unknown']));assert.throws(()=>parse(['--scene']));
  const q=parse(['--mode','normal','--seed','2048','--assets','A2,B1,C2','--scene','2']);
  const r=await run(q);check(r);assert.deepEqual(r.estimates,N.evaluate(q).estimates);
  console.log('PASS local IPC, 3 miners, 2 validators, immutable answers, deterministic scoring, 13 modes and parameter checks');
}
test().catch(error=>{console.error(error);process.exitCode=1;});
