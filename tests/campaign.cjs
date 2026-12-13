'use strict';
const ok=require('node:assert/strict');
const C=require('../src/campaign.js');
const J=require('../src/journey.js');
const {total}=require('../src/ledger.js');
const near=(x,y)=>ok.ok(Math.abs(x-y)<1e-7);
function approved(source=C.sample()){
 const g=J.prepare(source);
 for(const id of ['A1','C1','B1','B2']) C.choose(g.c,id,id!=='B1');
 return g;
}
for(const args of [{budget:0},{margin:901},{targets:[5,1,10]},{weights:[10,50,50]},{channels:[false,false]}])ok.throws(()=>C.fresh(args));
const draft=C.fresh();
ok.throws(()=>C.start(draft));ok.throws(()=>C.play(draft));ok.throws(()=>C.choose(draft,'B2',true));
C.choose(draft,'B1',false);ok.equal(C.candidates(draft)[1].id,'B2');
C.choose(draft,'B2',false);ok.equal(C.candidates(draft)[1],null);ok.throws(()=>C.start(draft));
const s=approved();
ok.deepEqual(J.select(s).ads.map(x=>x.id),['A1','B2','C1']);
ok.equal(J.select({...s,scene:1}).k,1);ok.equal(J.select({...s,mode:'omit'}).model.models[0].weight,0);
ok.throws(()=>J.replay({...s,mode:'conflict'}));
const h=J.replay(s);
ok.equal(h.report.raw,1034);near(h.report.qty[0],800);ok.deepEqual(h.report.cost,[32000,48000,80000]);
ok.deepEqual(h.report.tiers,[480,4320,43200]);ok.equal(h.report.channel,60000);ok.equal(h.report.ops,52000);
ok.equal(h.report.minimum,16);ok.equal(h.report.contribution,-60000);
ok.equal(J.replay({...s,control:4}).report.contribution,0);
h.focus.forEach((e,i)=>near(e.q[0],[1,4,10][i]/15));
const repeated=J.replay({...s,repeat:100});ok.equal(repeated.report.raw,1134);ok.equal(repeated.report.bill,h.report.bill);
near(J.replay({...s,pattern:'relay'}).qty[0],1);near(J.replay({...s,pattern:'separate'}).qty[0],3);
J.replay({...s,seconds:[9,9,0]}).focus.forEach(e=>near(e.q[0],.5));
ok.equal(J.replay({...s,seconds:[0,0,0]}).report.bill,155560);
ok.equal(J.replay({...s,outcome:'refund'}).report.bill,156000);
const paid=J.replay({...s,resolution:'pass'});ok.deepEqual(paid.grants.filter(x=>x.amounts[2]).map(x=>[x.id,x.amounts[2]]),[['A1',25920],['B2',17280]]);
ok.throws(()=>C.expire(paid.campaign));
const returned=J.replay({...s,resolution:'return'});ok.equal(returned.report.net,116800);ok.throws(()=>C.expire(returned.campaign));
ok.equal(J.replay({...s,scene:1}).report.byAsset[1].qty[1],62);
const custom=approved(C.fresh({brand:'晨光',product:'咖啡豆',budget:201,weights:[0,10,90]}));
ok.equal(J.select(custom).model,null);C.channels(custom.c,[false,true]);
ok.equal(J.replay(custom).report.byChannel[0].earned,0);
let cases=0;
for(const weights of [[100,0,0],[0,0,100],[0,100,0],[10,20,70],[33,33,34]])for(const targets of [[1,1,1],[109,10,10],[1000,200,70],[5001,733,91]]){
 const c=approved(C.fresh({weights,targets,budget:337})).c;
 C.start(c);ok.throws(()=>C.choose(c,'A1',false));ok.throws(()=>C.channels(c,[false,false]));
 for(let i=0;i<35&&c.state!=='capped';i++){
   C.channels(c,[i%2===0,true]);C.play(c);
   const r=C.report(c);
   ok.ok(r.net<=33700);ok.equal(r.bill,r.dev+r.channel+r.ops);
   ok.equal(total(r.rows.map(x=>x.fee)),r.bill);ok.equal(total(r.rows.map(x=>x.earned)),r.channel);
   ok.equal(total(r.byAsset.map(x=>x.fee)),r.bill);ok.equal(total(r.byChannel.map(x=>x.earned)),r.channel);
   ok.ok(r.qty[2]<=r.qty[1]);ok.ok(r.qty.every((x,j)=>x<=targets[j]));cases++;
 }
 ok.equal(c.state,'capped');C.close(c);ok.throws(()=>C.play(c));C.expire(c);ok.throws(()=>C.expire(c));
 const r=C.report(c);ok.equal(r.net+r.returned,r.bill);
}
console.log('PASS guided replay, creative rights, audit, two-sided settlement and '+cases+' simulated campaign batches.');
