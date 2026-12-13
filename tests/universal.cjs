'use strict';
// Offline regression tests. Run from the root with "node tests/universal.cjs".
const {test}=require('node:test');
const assert=require('node:assert/strict');
const U=require('../src/universal.js'), N=require('../src/subnet.js');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const cents=x=>Math.round(x*100);
const sum=x=>x.reduce((a,b)=>a+b,0);
const custom={id:'custom',brand:'山谷唱片',category:'音乐',product:'迷你专辑',title:'日落前的冬天',
  scenes:['车站','直播间','公园'],creatives:['钢琴前奏','副歌合唱','无伴奏'],budget:1111.15};
const eq=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,x+' should equal '+y);

test('三个行业各自生成训练数据和验证样本，给定输入可复现',()=>{
  assert.deepEqual(U.presets.map(x=>x.id),['audio','fan','shoe']);
  const configs=U.presets.map(U.create);
  assert.equal(new Set(configs.map(x=>x.seed)).size,3);
  assert.equal(new Set(configs.map(x=>JSON.stringify(x.rates))).size,3);
  const expected=[['A1','B2','C1'],['A1','B2','C1'],['A1','B2','A1']];
  const winningPercents=[['10.20','6.20','7.02'],['6.00','9.79','7.13'],['8.04','5.01','4.26']];
  configs.forEach((t,i)=>{
    assert.deepEqual(t,U.create({id:t.id}));
    assert.deepEqual(t,U.create(t));
    for(let scene=0;scene<3;scene++){
      const r=U.evaluate(t,{scene});
      assert.deepEqual(r,U.evaluate(U.presets[i],{scene}));
      assert.equal(r.chosen,expected[i][scene]);
      assert.equal((100*r.estimates.find(x=>x.id===r.chosen).p).toFixed(2),winningPercents[i][scene]);
      assert.equal(r.task.scenes[scene],t.scenes[scene]);
      assert.deepEqual(r.estimates.map(x=>x.format),t.creatives);
      assert.equal(r.state,'ready');assert.equal(r.trainingRows,18000);assert.equal(r.heldOutRows,9000);
      assert.equal(r.chainSubmitted,false);assert.equal(r.synthetic,true);
      eq(sum(r.models.map(m=>m.weight)),1);
      for(const m of r.models){
        assert.equal(m.covered,9);assert.equal(m.answered,9000);
        assert.equal(m.loss,m.recheck);assert.equal(m.status,'accepted');assert.ok(Object.isFrozen(m.grid));
      }
    }
  });
});
test('跑鞋示范与原有 731 样本的概率、误差和权重完全相同',()=>{
  const t=U.create({id:'shoe'});
  for(const mode of ['normal','flat','conflict','omit']){
    const a=U.evaluate(t,{scene:1,mode}),b=N.evaluate({scene:1,mode,assets:t.assets});
    assert.equal(a.baseline,b.baseline);assert.equal(a.state,b.state);assert.equal(a.chosen,b.chosen);
    assert.deepEqual(a.models.map(({status,...rest})=>rest),b.models);
    assert.deepEqual(a.estimates.map(x=>x.p),b.estimates.map(x=>x.p));
  }
});
test('任意品牌和品类可重复建单，调价不改变同批预测，更换创意更新题批',()=>{
  const t=U.create(custom);
  assert.equal(t.margin,null);assert.equal(t.title,custom.title);
  assert.deepEqual(t,U.create(t));
  assert.equal(U.settle(t).breakEven,null);
  assert.equal(U.settle({...t,margin:0}).breakEven,null);
  assert.deepEqual(U.evaluate(custom),U.evaluate({...custom,budget:2345,margin:77.15}));
  const changed=U.create({...t,creatives:['开场白','副歌合唱','无伴奏']});
  assert.notEqual(t.seed,changed.seed);assert.notDeepEqual(t.rates,changed.rates);
  assert.notDeepEqual(U.evaluate(t).models,U.evaluate(changed).models);
  const fromPreset=U.create({...U.presets[0],brand:'全新品牌'});
  assert.equal(fromPreset.id,'custom');assert.notEqual(fromPreset.seed,U.create(U.presets[0]).seed);
  for(const bad of [{brand:' '},{title:''},{creatives:['a','b']},{scenes:['相同',' 相同 ','第三']},
    {budget:-1},{budget:0},{budget:Infinity},{budget:1.001},{margin:-1},{budget:1e9}])
    assert.throws(()=>U.create({...custom,...bad}));
});
test('创意按 40/30/30 计分，低于 70 或缺少许可不能试投',()=>{
  assert.equal(U.grade([62,58,63],true).score,61.1);
  assert.equal(U.grade([91,90,92],true).score,91);
  assert.equal(U.grade([100,50,50],true).passed,true);
  assert.equal(U.grade([99,50,50],true).passed,false);
  assert.equal(U.grade([100,100,100],false).passed,false);
  assert.throws(()=>U.grade([100,50.5,50],true));
  assert.throws(()=>U.grade([100,50,50],'false'));
});
test('外部模型可提交九项预测，拒收缺漏或非法概率，三种异常状态独立处理',()=>{
  const grid=Object.freeze([.07,.02,.015,.032,.055,.014,.028,.02,.047]);
  for(const t of [...U.presets,custom]){
    const r=U.evaluate(t,{custom:grid});
    assert.equal(r.models.length,4);assert.equal(r.models[3].id,'M04');assert.deepEqual(r.models[3].grid,grid);
    assert.equal(r.models[3].answered,9000);eq(sum(r.models.map(m=>m.weight)),1);
    const omit=U.evaluate(t,{mode:'omit'});
    assert.equal(omit.models[0].covered,8);assert.equal(omit.models[0].weight,0);assert.equal(omit.models[0].loss,null);
    if(t.id!=='custom')assert.equal(omit.models[1].weight,1);
    for(const mode of ['conflict','flat']){
      const bad=U.evaluate(t,{mode,custom:grid});
      assert.equal(bad.state,mode==='flat'?'baseline':'frozen');
      assert.equal(bad.chosen,null);assert.ok(bad.models.every(m=>m.weight===0));assert.ok(bad.estimates.every(x=>x.p===null));
    }
  }
  for(const g of [[],grid.slice(1),[NaN,...grid.slice(1)],[1.1,...grid.slice(1)],[-.1,...grid.slice(1)]])
    assert.throws(()=>U.evaluate(custom,{custom:g}));
  assert.throws(()=>U.evaluate(custom,{mode:'invalid'}));assert.throws(()=>U.evaluate(custom,{scene:3}));
});
test('账本独立于复测样本，重放不多计，退货只冲回一笔，B 持平保留两笔基础奖',()=>{
  const t=U.presets[0],r=U.settle(t),repeat=U.settle(t,{repeat:true});
  assert.deepEqual([r.budget,r.bill,r.unused,r.channel,r.dev,r.ops,r.sales,r.breakEven],[4000,1600,2400,600,480,520,20,16]);
  assert.deepEqual(r.tiers,[4.8,43.2,432]);assert.deepEqual(r.costs,[320,480,800]);
  assert.equal(r.grants.length,5);assert.equal(r.bTotal,188.16);assert.equal(r.bEffect,172.8);
  assert.equal(r.bDelta,40);assert.equal(r.trial.n,50000);
  assert.equal(repeat.viewing.events,103);assert.equal(repeat.viewing.charged,1);assert.equal(repeat.bill,r.bill);
  const again=U.settle(t,{trialB:500});
  assert.equal(again.bill,r.bill);assert.equal(again.bTotal,15.36);assert.equal(again.bEffect,0);
  assert.deepEqual(again.trial.payouts,[432,0,0]);assert.equal(again.sales,20);
  const refund=U.settle(t,{refund:true,repeat:true});
  assert.deepEqual([refund.bill,refund.sales,refund.channel,refund.dev,refund.ops,refund.refundAmount],[1560,19,590,468,502,40]);
  assert.deepEqual(refund.costs,[320,480,760]);assert.equal(refund.viewing.charged,1);
  for(const trialB of [-1,1.1,50001,'500',NaN])assert.throws(()=>U.settle(t,{trialB}));
});
test('任意预算和复测量下，分配到分且金额守恒',()=>{
  for(const cent of [1,2,3,50,101,202,1234,12345,99999,1245789,9999999999,10000000000]){
    for(const refund of [true,false])for(const trialB of [0,500,700,800,50000]){
      const r=U.settle({...custom,budget:cent/100},{refund,trialB});
      assert.equal(cents(r.bill)+cents(r.unused),cent);
      assert.equal(cents(r.bill)+cents(r.refundAmount),Math.round(cent*.4));
      assert.equal(cents(r.bill),sum([r.channel,r.dev,r.ops].map(cents)));
      assert.equal(cents(r.bill),sum(r.costs.map(cents)));
      assert.equal(cents(r.dev),sum(r.tiers.map(cents)));
      assert.equal(cents(r.dev),sum(r.grants.map(x=>cents(x.sum))));
      assert.equal(cents(r.tiers[2]),sum(r.trial.payouts.map(cents)));
      assert.ok([r.bill,r.unused,r.channel,r.dev,r.ops,...r.costs,...r.tiers].every(x=>x>=0));
    }
  }
});
test('浏览器模式不依赖 Node.js 或网络，结果与 CommonJS 相同',()=>{
  const context=vm.createContext({});
  for(const file of ['ledger','subnet','market','verdict','universal']){
    const src=readFileSync(join(__dirname,'../src',file+'.js'),'utf8');
    vm.runInContext(src,context,{filename:file+'.js'});
  }
  const src='JSON.stringify([Universal.evaluate(Universal.presets[0]),Universal.settle(Universal.presets[1])])';
  assert.equal(vm.runInContext(src,context),JSON.stringify([U.evaluate(U.presets[0]),U.settle(U.presets[1])]));
});
