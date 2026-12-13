'use strict';
// A local consistency check. It does not certify who created a file.
const fs = require('node:fs');
const {isDeepStrictEqual} = require('node:util');
const {evaluate} = require('./src/subnet.js');
try {
  const file=process.argv[2];
  if (!file) throw Error('用法 node replay-challenge.cjs 复算记录.json');
  if (fs.statSync(file).size > 131072) throw Error('文件过大，请选用现场挑战直接导出的 JSON。');
  const row=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));
  const {inputs}=row;
  if (row.format!=='adnet.challenge.v1' || row.simulation!==true ||
      !isDeepStrictEqual(inputs?.assets,['A1','B2','C1']) ||
      !Number.isInteger(inputs.seed) || !Number.isInteger(inputs.scene) ||
      inputs.mode!=='normal'||!(inputs.custom===null||Array.isArray(inputs.custom))) {
    throw Error('无法识别的现场挑战记录。');
  }
  const result=evaluate(inputs);
  if(!isDeepStrictEqual(row.report,result))throw Error('复算不一致，请核对输入、得分、权重和推荐结果。');
  console.log('复算一致　'+result.task.batch+'　'+result.request.scene+'　推荐 '+(result.chosen??'原版'));
  for(const m of result.models)console.log(m.id+'　'+m.covered+'/9　误差 '+m.loss.toFixed(7)+'　权重 '+(100*m.weight).toFixed(2)+'%');
} catch(err) {
  console.error(err.message);process.exitCode=1;
}
