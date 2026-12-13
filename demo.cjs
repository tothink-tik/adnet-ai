'use strict';
const subnet=require('./src/subnet.js');
const market=require('./src/market.js');
const fs=require('node:fs');
const [scene='0',mode='normal',filename]=process.argv.slice(2);
const custom=filename?JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,'')):null;
const evaluation=subnet.evaluate({scene:Number(scene),mode,custom});
console.log(JSON.stringify({evaluation,viewing:market.viewing([9,18,30]),
  billing:market.balance(),separateAwardExample:market.trial(108000)},null,2));
