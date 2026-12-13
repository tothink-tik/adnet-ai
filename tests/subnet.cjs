'use strict';
const assert=require('node:assert/strict');
const s=require('../src/subnet.js'),m=require('../src/market.js');
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
let passed=0;
function check(name,test) {test(); console.log('✓ '+name);passed++;}
check('同种子复现，训练与测试使用不同序列',()=>{
  const a=s.evaluate();assert.deepEqual(a,s.evaluate());assert.notDeepEqual(s.sample(731,30),s.sample(1000731,30));
  assert.equal(a.heldOutRows,9000);assert.equal(a.chainSubmitted,false);
});
check('逐条误差与分组复算一致',()=>{
  assert.equal(s.losses(Array(9).fill(.8),[[1,2,1],[0,2,0]]).loss,.34);
  for(const k of [1,5,23,731,2048]){
    const t=s.evaluate({seed:k});t.models.forEach(x=>assert.equal(x.loss,x.recheck));
    approx(t.models.reduce((a,b)=>a+b.weight,0),t.state==='ready'?1:0);
  }
});
check('场景变化，入选版本变化',()=>{
  assert.equal(s.evaluate().chosen,'A1');assert.equal(s.evaluate({scene:1}).chosen,'B1');
  assert.equal(s.evaluate({scene:1,assets:['A1','B2','C1']}).chosen,'B2');
  assert.throws(()=>s.evaluate({assets:['','B2','C1']}));
});
check('落后于基线的模型权重为零',()=>{
  const x=s.evaluate();assert.equal(x.baseline,.033154806);assert.equal(x.models[2].weight,0);
  approx(x.models[0].weight,.7700867427434505);
});
check('漏答使整轮矿工权重归零',()=>{
  const t=s.evaluate({mode:'omit',scene:1});
  assert.equal(t.models[0].covered,8);assert.equal(t.models[0].loss,null);
  assert.equal(t.models[0].weight,0);assert.equal(t.models[1].weight,1);
});
check('复算冲突时冻结本轮；全员持平时回退基线',()=>{
  for(const mode of ['conflict','flat']){
    const t=s.evaluate({mode});assert.equal(t.state,mode==='conflict'?'frozen':'baseline');
    assert.equal(t.chosen,null);assert.ok(t.models.every(x=>x.weight===0));
  }
});
check('外部九项预测可参与同一轮，拒绝非法概率',()=>{
  assert.equal(s.evaluate({custom:require('../miner-example.json')}).models.length,4);
  for(const x of [[],Array(9).fill(null),Array(9).fill(1.1),Array(9).fill(-.1),[1,1,1,1,1,1,1,1,NaN]])assert.throws(()=>s.validateGrid(x));
});
check('相似稿隔离，补选只替换被拒版本',()=>{
  const t=s.shortlist({A1:'approve',B1:'reject',C1:'approve'});
  assert.deepEqual(t.held,['A3','B3']);assert.equal(t.pending.length,1);assert.equal(t.pending[0].id,'B2');
  assert.equal(t.ready,false);assert.equal(s.shortlist({A1:'approve',B1:'reject',B2:'approve',C1:'approve'}).ready,true);
  const rejected=Object.fromEntries(s.screen().kept.map(k=>[k.id,'reject']));
  assert.equal(s.shortlist(rejected).opened.length,6);assert.equal(s.shortlist(rejected).ready,false);
});
check('观看去重、等分、三段加权',()=>{
  assert.deepEqual(m.viewing([9,18,30],100).ads,m.viewing([9,18,30]).ads);
  m.viewing([9,18,30]).ads.forEach((a,i)=>approx(a.share,[1/15,4/15,10/15][i]));
  assert.deepEqual(m.viewing([9,9,0]).ads.map(a=>a.share),[.5,.5,0]);
  assert.equal(m.viewing([1,1,1]).charged,0);assert.throws(()=>m.viewing([31,1,2]));
});
check('商家、渠道、开发者与平台收支守恒',()=>{
  const f=m.balance(),r=m.balance({expired:true});assert.equal(f.net,400000);
  assert.equal(f.breakEven,16);assert.equal(f.gain,-150000);assert.equal(f.incrementalCpa,40000);
  assert.equal(r.net,292000);assert.equal(r.gain,-42000);assert.equal(r.net,r.creditedDev+r.channel+r.ops);
  assert.equal(m.balance({added:0}).incrementalCpa,null);assert.throws(()=>m.balance({sales:150}));
});
check('效果奖独立复测，未通过则暂存',()=>{
  assert.deepEqual(m.trial(108000).payouts,[64800,43200,0]);
  assert.equal(m.trial(108000,[[500,800,700,470],[500,500,510,490]]).unallocated,108000);
});
check('统一 I/O 校验批次、超时、成本和答卷完整性',()=>{
  const q=s.makeTask(),a={batch:q.batch,miner:'M04',version:'v1',p:require('../miner-example.json')};
  const edge={ms:1000,milli_cny:5};
  const f=s.accept(q,a,edge);assert.ok(Object.isFrozen(f));assert.deepEqual(f,a.p);
  assert.throws(()=>s.accept(q,a,{...edge,ms:1001}));
  assert.throws(()=>s.accept(q,a,{...edge,milli_cny:6}));
  assert.throws(()=>s.accept(q,{...a,batch:'wrong'},edge));
  assert.throws(()=>s.accept(q,{...a,p:[.1]},edge));
});
console.log('passed',passed);
