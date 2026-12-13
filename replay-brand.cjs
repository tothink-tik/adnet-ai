'use strict';
const fs = require('node:fs');
const same = require('node:util').isDeepStrictEqual;
const U = require('./src/universal.js');
try {
 const file=process.argv[2];
 if(!file)throw Error('用法 node replay-brand.cjs 记录.json');
 if(fs.statSync(file).size>262144)throw Error('请使用分发验证或结算页面导出的 JSON。');
 const d=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
 if(d.format!=='adnet.brand.v1'||d.simulation!==true)throw Error('记录格式不符。');
 const task=U.create(d.task);
 if(!same(task,d.task)||d.grades.length!==3||d.licenses.length!==3)throw Error('任务或评审输入不完整。');
 const checks=d.grades.map((g,i)=>U.grade(g,d.licenses[i]));
 if(!same(checks,d.checks)||!checks.every(c=>c.passed))throw Error('缺少许可或创意评分不一致。');
 const verdict=U.evaluate(task,d.options);
 if(!same(verdict,d.report))throw Error('预测、复算记录或选片结果不一致。');
 if(d.settlement!==null){
   if(verdict.state!=='ready'||!same(U.settle(task,d.settlement.options),d.settlement.result))throw Error('无法结算，或金额不一致。');
 }
 console.log('复算一致',verdict.task.batch,verdict.state,verdict.chosen??'暂停更新');
 if(d.settlement)console.log('模拟应付',d.settlement.result.bill,'元');
}catch(e){console.error(e.message);process.exitCode=1;}
