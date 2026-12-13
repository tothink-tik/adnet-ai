'use strict';
// CLI process is validator V01. It starts three miners and an independent validator V02.
const {run,modes}=require('./validator.cjs');
function parse(argv){
  const options={};
  for(let i=0;i<argv.length;i++){
    let key=argv[i];
    if(!key.startsWith('--')){
      if(i!==0||!modes.includes(key))throw Error();
      options.mode=key;continue;
    }
    key=key.slice(2);
    if(!['mode','scene','assets','seed'].includes(key)||Object.hasOwn(options,key)||!argv[i+1])throw Error();
    const val=argv[++i];
    options[key]=key==='assets'?val.split(','):key==='mode'?val:/^[0-9]+$/.test(val)?Number(val):NaN;
  }
  return options;
}
if(require.main===module){
  (async()=>{
    const result=await run(parse(process.argv.slice(2)));
    process.stdout.write(JSON.stringify(result,null,2)+'\n');
  })().catch(()=>{
    process.exitCode=1;
    process.stderr.write('参数错误或本地进程不可用。请核对模式、场景、任务和 Node.js 环境。\n');
  });
}
module.exports={parse,run};
