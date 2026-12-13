'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path');
const {evaluate}=require('../src/subnet.js'), market=require('../src/market.js');
const inputs={seed:731,scene:1,assets:['A1','B2','C1'],mode:'normal',custom:[.07,.02,.015,.032,.055,.014,.028,.02,.047]};
const report=evaluate(inputs);
assert.equal(report.task.batch,'B731-A1B2C1');
assert.equal(report.chosen,'B2');
assert.equal((100*report.models[3].weight).toFixed(2),'40.58');
assert.equal(evaluate({...inputs,custom:Array(9).fill(.05)}).models[3].weight,0);
assert.throws(()=>evaluate({...inputs,custom:[.07]}));
for(const seed of [1,731,732,999999]){
  const r=evaluate({...inputs,seed});
  assert.deepEqual(r,evaluate({...inputs,seed}));
  assert.ok(r.models.every(m=>m.loss===m.recheck));
}
const script=path.resolve(__dirname,'../demo.cjs');
const demo=JSON.parse(cp.execFileSync(process.execPath,[script,'1'],{encoding:'utf8'}));
assert.equal(demo.evaluation.task.batch,'B223-A1B2C1');
assert.deepEqual(demo.separateAwardExample.payouts,[25920,17280,0]);
assert.equal(demo.separateAwardExample.payouts.reduce((a,b)=>a+b,0),market.balance().tiers[2]);
console.log('PASS four-way scoring, replay across four batches, missing prediction, baseline and 432 CNY split.');
