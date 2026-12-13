'use strict';
const U=require('./src/universal.js');
const market=require('./src/market.js');
const fs=require('node:fs');
const [scene='0',mode='normal',filename]=process.argv.slice(2);
const custom=filename?JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,'')):null;
const task=U.create();
const evaluation=U.evaluate(task,{scene:Number(scene),mode,custom});
const billing=market.balance();
console.log(JSON.stringify({evaluation,viewing:market.viewing([9,18,30]),
  billing,separateAwardExample:market.trial(billing.tiers[2])},null,2));
