'use strict';
const {readFileSync}=require('node:fs');
const R=require('../src/receipts.js');
function load(path){
 const bytes=readFileSync(path);if(bytes.length>262144)throw Error('too large');
 return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));
}
async function main([op,report,left,right,digest]){
 if(op==='lock')return R.lock(load(report));
 if(op==='template')return R.template(load(report));
 if(op==='settle')return R.settle(load(report),load(left),load(right),digest);
 throw Error('invalid command');
}
main(process.argv.slice(2)).then(x=>process.stdout.write(JSON.stringify(x,null,2)+'\n'))
.catch(()=>{process.exitCode=1;console.error('回单无效，请核对命令、原始摘要、题批和九组人数。');});
