'use strict';
// Independent public fixtures. No DOM, wallet, network, filesystem writes or live orders.
const assert=require('node:assert/strict');
const {test}=require('node:test');
const V=require('../src/verdict.js'),R=require('../src/receipts.js'),N=require('../src/subnet.js');
const J=require('../src/journey.js'),C=require('../src/campaign.js'),L=require('../src/ledger.js');
const assets=['A1','B2','C1'];
const rounds=[[500,800,700,470],[500,800,700,490]];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' != '+b);
const changed=(input,edit)=>{const copy=structuredClone(input);edit(copy);return copy;};
function report(mode='normal',scene=0,custom=null){
  const r=N.evaluate({seed:731,assets,mode,scene,custom});
  r.scene=scene;
  for(const m of r.models)m.status=m.covered===9?'accepted':'incomplete';
  return r;
}
function journey(overrides={}){
  const s=J.prepare();
  for(const id of ['A1','B1','B2','C1'])C.choose(s.c,id,id!=='B1');
  const z=J.replay({...s,...overrides}),r=z.report;
  assert.equal(L.total(z.grants.map(g=>g.sum))+z.held+r.returned,r.dev);
  assert.equal(r.net,r.channel+r.ops+r.dev-r.returned);
  assert.equal(L.total(r.byChannel.map(row=>row.earned)),r.channel);
  return z;
}
function settle(lock,merchant,reviewer=structuredClone(merchant),digest=lock.digest){
  return R.settle(lock,merchant,reviewer,digest);
}

test('40/30/30 创意评分及试投许可同时生效',()=>{
  assert.equal(V.creative([100,50,50],true).score,70);
  assert.equal(V.creative([100,50,50],true).passed,true);
  assert.equal(V.creative([99,50,50],true).passed,false);
  assert.equal(V.creative([100,100,100],false).passed,false);
  for(const bad of [[100,10],[0,-1,2],[101,90,90],[60.1,80,90]])assert.throws(()=>V.creative(bad,true));
});

test('同一人 B1 修订为 B2 只计一个席位，第一轮和复测逐项结算',()=>{
  const works={B1:{digest:'version-one'},B2:{parent:'version-one'}};
  const r=V.payout(assets,rounds,48000,works);
  assert.equal(r.grants.length,5);
  assert.equal(r.grants.some(x=>x.id==='B1'),false);
  assert.deepEqual(r.grants.find(x=>x.id==='B2').amounts,[96,1440,17280]);
  assert.equal(r.grants.reduce((a,g)=>a+g.sum,0),48000);
  const t=V.payout(assets,[rounds[0],[500,800,500,490]],48000,works);
  assert.equal(t.grants.find(x=>x.id==='B2').sum,1536);
});
test('三名矿工在三场景按原始概率重放，M04 可加入且不改动本轮证据',()=>{
  const r=report(),before=structuredClone(r);
  assert.equal(V.replay(r),true);
  for(const scene of [0,1,2]){
    const reference=report('normal',scene),selection=V.select(r,scene);
    assert.equal(selection.chosen,reference.chosen);
    selection.values.forEach((x,i)=>close(x.p,reference.estimates[i].p));
  }
  assert.equal(V.select(r,1).chosen,'B2');
  assert.deepEqual(r,before);
  const four=report('normal',0,require('../miner-example.json'));
  assert.equal(four.models.length,4);assert.equal(V.replay(four),true);
});
test('拒绝错误批次、身份、覆盖率、误差、权重和推荐',()=>{
  const r=report();
  for(const edit of [
    x=>x.task.batch='wrong',x=>x.task.scenes.reverse(),x=>x.task.assets[1]='B1',x=>x.scene=3,
    x=>x.task.deadline_ms=1,x=>x.task.cap_milli_cny=10,x=>x.baseRate+=.01,
    x=>x.models[0].status='timeout',x=>x.models[1].status='cost',
    x=>x.models[0].id='M03',x=>x.models.pop(),x=>x.models[0].covered=8,
    x=>x.models[0].grid[0]=.99,x=>x.baseline+=.001,x=>x.models[0].loss+=.001,
    x=>x.models[1].recheck+=.001,x=>x.models[0].weight=NaN,x=>x.models[1].weight=1,
    x=>x.state='baseline',x=>x.chosen='B2'
  ])assert.throws(()=>V.replay(changed(r,edit)),undefined,String(edit));
});
test('漏答矿工无权重，复算冲突和全部持平都不能锁定或推荐',async()=>{
  const omitted=report('omit');
  assert.throws(()=>V.replay(changed(omitted,x=>x.models[0].status='accepted')));
  assert.equal(omitted.models[0].covered,8);assert.equal(omitted.models[0].weight,0);
  assert.equal(V.replay(omitted),true);
  const locked=await R.lock(omitted);
  assert.equal(locked.packet.answers[0].accepted,false);
  const result=await settle(locked,R.template(locked));
  assert.equal(result.models[0].weight,0);
  for(const x of [report('conflict'),report('flat')]){
    assert.equal(V.select(x,0).chosen,null);
    await assert.rejects(R.lock(x));
  }
});
test('在线 Worker 未附训练集基准率仍能封存、重评，伪造的基准率被拒',async()=>{
  const worker=report('normal',1),expected=worker.baseRate;
  worker.transport='worker';
  delete worker.baseRate;
  const lock=await R.lock(worker);
  assert.equal(lock.packet.base,expected);
  const final=await settle(lock,R.template(lock));
  assert.equal(final.state,'ready');assert.equal(final.chosen,'B2');
  await assert.rejects(R.lock({...worker,baseRate:expected+.01}));
});
test('封存预测与九组回单，按独立逐事件误差验证分组重算',async()=>{
  const r=report(),lock=await R.lock(r),m=R.template(lock);
  assert.match(lock.digest,/^[a-f0-9]{64}$/);
  assert.equal((await R.lock(structuredClone(r))).digest,lock.digest);
  const final=await settle(lock,m);
  assert.equal(final.state,'ready');assert.equal(final.rows,9000);assert.equal(final.chosen,'A1');
  assert.equal(final.chainSubmitted,false);assert.equal(final.sources[0],final.sources[1]);
  const events=m.rows.flatMap(([all,buy,refund],i)=>Array.from({length:all},(_,j)=>[Math.floor(i/3),i%3,Number(j<buy-refund)]));
  for(const x of final.models){
    assert.equal(x.loss,N.losses(x.grid,events).loss);
    assert.equal(x.loss,x.recheck);
  }
  close(L.total(final.models.map(x=>x.weight)),1);
  assert.notEqual(final.models[0].weight,r.models[0].weight);
  assert.equal(J.select({...J.prepare(),c:journey().campaign,record:final}).k,0);
});
test('两份来源只差一笔退款即冻结，净成交相同但毛成交冲突也冻结',async()=>{
  const lock=await R.lock(report()),m=R.template(lock);
  for(const edit of [x=>x.rows[0][2]--,x=>{x.rows[0][1]++;x.rows[0][2]++;}]){
    const frozen=await settle(lock,m,changed(m,edit));
    assert.equal(frozen.state,'frozen');assert.equal(frozen.chosen,null);
    assert.notEqual(frozen.sources[0],frozen.sources[1]);assert.ok(frozen.models.every(x=>x.weight===0));
  }
  assert.equal((await settle(lock,m)).state,'ready');
});
test('回单拒收摘要篡改、换批、未成熟、个人明细和非法计数',async()=>{
  const lock=await R.lock(report()),m=R.template(lock);
  await assert.rejects(settle(lock,m,m,''));
  await assert.rejects(settle(lock,m,m,'0'.repeat(64)));
  await assert.rejects(settle(changed(lock,x=>x.packet.answers[0].grid[0]=.3),m));
  await assert.rejects(settle(changed(lock,x=>x.packet.answers[0].accepted=false),m));
  for(const edit of [
    x=>x.digest='wrong',x=>x.batch='other',x=>x.mature=false,x=>x.orderIds=[],
    x=>x.rows.pop(),x=>x.rows[0]=[0,0,0],x=>x.rows[0]=[2,3,0],
    x=>x.rows[0]=[10,2,3],x=>x.rows[0]=[20,4,-1],x=>x.rows[0]=[1e7+1,0,0],
    x=>x.rows[0]=[20,.5,0]
  ]){
    const bad=changed(m,edit);await assert.rejects(settle(lock,m,bad));await assert.rejects(settle(lock,bad,m));
  }
});
test('六组共创、三组授权、两组复测入选的明细精确到分',()=>{
  const p=V.payout(assets,rounds);
  assert.deepEqual(p.tiers,[480,4320,43200]);
  assert.equal(p.grants.length,6);
  assert.deepEqual(p.trial.payouts,[25920,17280,0]);
  for(const g of p.grants){
    assert.equal(g.amounts[0],80);
    assert.equal(g.amounts[1],assets.includes(g.id)?1440:0);
    assert.equal(L.total(g.amounts),g.sum);
  }
  assert.equal(L.total(p.grants.map(x=>x.sum)),48000);
  assert.deepEqual(journey({resolution:'pass',rounds}).grants,p.grants);
});
test('B2 复测从 700 改成 500，保留基础奖，效果奖全部给 A1',()=>{
  const bFails=changed(rounds,x=>x[1][2]=500),p=V.payout(assets,bFails);
  assert.equal(p.trial.stats[0][1].pass,true);
  assert.equal(p.trial.stats[1][1].pass,false);
  assert.deepEqual(p.trial.payouts,[43200,0,0]);
  assert.deepEqual(p.grants.find(x=>x.id==='B2').amounts,[80,1440,0]);
  assert.deepEqual(journey({resolution:'pass',rounds:bFails}).grants,p.grants);
});
test('无人胜出时暂存，到期只退效果奖，不能重复返还',()=>{
  const none=changed(rounds,x=>x[1]=[500,500,500,490]);
  const p=V.payout(assets,none),held=journey({resolution:'pass',rounds:none});
  assert.deepEqual(p.trial.payouts,[0,0,0]);assert.equal(p.trial.unallocated,43200);
  assert.equal(held.campaign.paid,false);assert.equal(held.held,43200);assert.equal(held.report.net,160000);
  assert.equal(L.total(held.grants.map(g=>g.sum)),4800);
  const returned=journey({resolution:'return',rounds:none});
  assert.equal(returned.held,0);assert.equal(returned.report.net,116800);
  assert.equal(returned.report.returned,43200);assert.throws(()=>C.expire(returned.campaign));
});
test('退款冲销成交与付费样本，撤回画像许可只改样本',()=>{
  const paid=journey(),refund=journey({outcome:'refund'}),revoked=journey({scope:'revoke'}),off=journey({scope:'off'});
  assert.deepEqual(paid.report.qty,[800,120,20]);assert.equal(paid.campaign.insight.n,16);
  assert.deepEqual(refund.report.qty,[800,120,19]);assert.equal(refund.campaign.insight.net,19);
  assert.equal(refund.campaign.insight.n,15);assert.equal(refund.report.bill,156000);
  assert.equal(paid.report.channel-refund.report.channel,1000);
  assert.equal(paid.report.dev-refund.report.dev,1200);
  for(const z of [revoked,off]){
    assert.deepEqual(z.report.qty,paid.report.qty);assert.equal(z.report.net,paid.report.net);
    assert.equal(z.campaign.insight.net,20);
  }
  assert.equal(revoked.campaign.insight.n,15);
  assert.equal(off.campaign.insight.n,0);assert.equal(off.campaign.insight.brief,'');
  assert.ok(off.campaign.insight.groups.every(g=>g.n===null));
  assert.ok(paid.campaign.insight.groups.every(g=>g.n===null||g.n>=5));
});
test('三人接力、100 次跨渠道重播、漏标和独立播放分别核验',()=>{
  const relay=journey({pattern:'relay'}),repeat=journey({pattern:'relay',repeat:100});
  assert.deepEqual(relay.focus.map(x=>x.q[0]),[.3,.3,.4]);
  assert.equal(repeat.report.raw,relay.report.raw+100);
  assert.deepEqual(repeat.qty,[1,1,1]);assert.equal(repeat.report.net,relay.report.net);
  assert.equal(repeat.campaign.insight.n,relay.campaign.insight.n);
  assert.ok(repeat.test.slice(3).every(e=>e.q.every(q=>q===0)));
  for(let bits=0;bits<8;bits++){
    const rows=relay.focus.map((e,i)=>({...e,relay:!!(bits&(1<<i))}));
    assert.deepEqual(L.audit(rows).rows.map(e=>e.q[0]),[.3,.3,.4]);
  }
  const independent=journey({pattern:'separate',repeat:100});
  assert.deepEqual(independent.qty,[3,1,1]);assert.equal(independent.report.bill-relay.report.bill,80);
});
test('二次审计不沿用旧的许可、得分、退款及成交状态',()=>{
  const previous=journey().focus;
  const invalid=changed(previous,x=>{x[0].licensed=false;x[0].ok=true;x[0].delta=1000;x[0].q=[50,50,50];});
  const fresh=L.audit(invalid);
  assert.deepEqual(fresh.qty,[1,0,0]);assert.equal(fresh.rows[0].ok,false);
  assert.equal(fresh.rows[0].delta,0);assert.deepEqual(fresh.rows[0].q,[0,0,0]);
});
