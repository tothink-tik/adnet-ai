/* AdNet AI · reproducible local scoring engine. No keys, sockets or chain calls. */
'use strict';
const AdNet = (() => {
  const scenes = ['公园慢跑','节奏训练','雨后街道'];
  const styles = ['缓震','透气','抓地'];
  const version = 'adnet.net-first.v1';
  const names = ['场景匹配','素材均值','过度自信'];
  const validP = p => typeof p === 'number' && Number.isFinite(p) && p >= 0 && p <= 1;
  const rounded = (n, k = 9) => Number(n.toFixed(k));
  function rng(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(1664525,n) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  // Simulated single-exposure assignment. One label per assigned pair, not per alternative.
  function sample(seed, n) {
    const random = rng(seed);
    const chance = [[.094,.021,.013],[.027,.058,.009],[.036,.016,.042]];
    return Array.from({length:n}, () => {
      const s = Math.floor(random()*3), a = Math.floor(random()*3);
      return [s,a,Number(random()<chance[s][a])];
    });
  }
  function fit(rows) {
    const cells = Array.from({length:9},()=>[0,0]);
    const ads = Array.from({length:3},()=>[0,0]);
    let count=0;
    for (const [s,a,y] of rows) {
      for (const bin of [cells[3*s+a],ads[a]]) {bin[0]+=y; bin[1]++;}
      count+=y;
    }
    const base=count/rows.length;
    const rate=([t,n])=>(t+100*base)/(n+100);
    const p=cells.map(rate);
    return {
      base, grids:[
        p,
        cells.map((_,i)=>rate(ads[i%3])),
        p.map(x=>Math.min(1,2.1*x))
      ]
    };
  }
  // A prediction table contains the nine probabilities, indexed scene first.
  function validateGrid(grid) {
    if (!Array.isArray(grid)||grid.length!==9||Array.from(grid).some(x=>!validP(x))) {
      throw new Error('请提供九个 0 到 1 之间的数值，按场景逐行排列。');
    }
    return grid.slice();
  }
  // One immutable assignment per model. Metering is provided by the caller.
  function makeTask(seed=731, assets=['A1','B1','C1']) {
    if(!Number.isInteger(seed)||seed<1||seed>999999||!Array.isArray(assets)||assets.length!==3||
      !assets.every((id,i)=>new RegExp('^'+'ABC'[i]+'[12]$').test(id)))throw Error('非法任务');
    return {protocol:version,batch:'B'+seed+'-'+assets.join(''),scenes:['jog','tempo','rain'],
      assets:assets.slice(),deadline_ms:1000,cap_milli_cny:5};
  }
  function accept(task,reply,observed) {
    if(!reply||reply.batch!==task.batch||!/^M[0-9]{2}$/.test(reply.miner)||typeof reply.version!=='string'||
       !/^[a-z0-9_.-]{1,48}$/i.test(reply.version))throw Error('回复的批次或版本无效');
    if(!observed||!Number.isFinite(observed.ms)||observed.ms<0||observed.ms>task.deadline_ms)throw Error('超时');
    if(!Number.isSafeInteger(observed.milli_cny)||observed.milli_cny<0||
        observed.milli_cny>task.cap_milli_cny)throw Error('超出成本上限');
    return Object.freeze(validateGrid(reply.p));
  }
  // Validator A replays events. Validator B recomputes the same mean from grouped counts.
  function losses(grid,test) {
    const ok=i=>validP(grid[i]);
    const bins=Array.from({length:9},()=>[0,0]);
    let sum=0, count=0;
    for (const [s,a,y] of test) {
      const i=s*3+a;
      if(!ok(i))continue;
      sum+=(grid[i]-y)**2; count++;
      bins[i][y]++;
    }
    const byGroup=bins.reduce((acc,[zeros,ones],i)=>acc+(ok(i)?
      zeros*grid[i]**2+ones*(1-grid[i])**2:0),0);
    const covered=Array.from({length:9},(_,i)=>i).filter(ok).length;
    const full=covered===9 && count===test.length && count>0;
    return {covered,answered:count,loss:full?rounded(sum/count):null,recheck:full?rounded(byGroup/count):null};
  }
  function settleWeights(models,ref) {
    const scores=models.map(m=>m.loss===null||ref<=0?0:Math.max(0,1-m.loss/ref));
    const frozen=models.some(m=>m.loss!==m.recheck);
    const sum=scores.reduce((n,x)=>n+x,0);
    const state=frozen?'frozen':sum>0?'ready':'baseline';
    return {state,models:models.map((m,i)=>({...m,skill:rounded(scores[i]),
      weight:state==='ready'?scores[i]/sum:0}))};
  }
  function evaluate({scene=0,mode='normal',custom=null,seed=731,assets=['A1','B1','C1']}={}) {
    if(!Number.isInteger(scene)||scene<0||scene>2||!['normal','omit','conflict','flat'].includes(mode)||
       !Number.isInteger(seed)||seed<1||seed>999999||!Array.isArray(assets)||assets.length!==3||
       !assets.every((id,i)=>new RegExp('^'+'ABC'[i]+'[12]$').test(id))) throw Error('任务参数无效');
    const {base,grids}=fit(sample(seed,18000));
    if(custom!==null)grids.push(validateGrid(custom));
    if(mode==='omit')grids[0][0]=null;
    if(mode==='flat')for(const grid of grids)grid.fill(base);
    // Freeze every miner output before drawing the held-out assignments.
    const task=makeTask(seed,assets);
    const submitted=grids.map((g,i)=>{
      // The omission scenario keeps the incomplete response only as audit evidence.
      if(mode==='omit' && i===0) return Object.freeze(g.slice());
      return accept(task,{batch:task.batch,miner:'M0'+(i+1),version:'v1',p:g},{ms:35,milli_cny:5});
    });
    const hidden=sample(seed+1000000,9000);
    const baseline=losses(Array(9).fill(base),hidden).loss;
    const reports=submitted.map((g,i)=>({id:'M0'+(i+1),model:names[i]||'我的模型',grid:g,...losses(g,hidden)}));
    if(mode==='conflict')reports[0].recheck=rounded(reports[0].recheck+.001);
    const result=settleWeights(reports,baseline);
    let chosen=null;
    const estimates=assets.map((id,a)=>({id,format:styles[a],p:result.state==='ready'?
      result.models.reduce((sum,m)=>sum+(m.weight?m.weight*m.grid[3*scene+a]:0),0):null}));
    if(result.state==='ready')chosen=estimates.reduce((best,r)=>r.p>best.p?r:best).id;
    return {protocol:version,task,simulatedMeter:{ms:35,milli_cny:5},localOnly:true,chainSubmitted:false,seed,mode,trainingRows:18000,
      heldOutRows:hidden.length,request:{scene:scenes[scene],slot:'产品信息流',assets:assets.slice()},
      baseline,baseRate:base,...result,estimates,chosen};
  }
  // One preview per type per round. Trigrams only detect suspected near-copies.
  const items=[
    ['A1','公园清晨，低机位拍下脚跟落地和泡棉中底形变。'],
    ['B1','跑者沿街提速，远景展示由慢跑到节奏跑的变化。'],
    ['C1','跟拍雨后街道转弯的脚步，定格外底与湿路接触。'],
    ['A2','同一跑者慢跑一公里，镜头对比起跑和终点的步态。'],
    ['B2','风掠过鞋面，微距展示透气网眼，再切到训练步频。'],
    ['C2','城市路面由干转湿，特写鞋底纹路和转弯动作。'],
    ['A3','公园清晨，低机位拍下脚跟落地和泡棉中底形变！'],
    ['B3','跑者沿街提速，远景展示由慢跑到节奏跑的变化！']
  ];
  function screen(rows=items) {
    const grams=s=>{const v=s.replace(/[^\p{L}\p{N}]/gu,'');
      return new Set(Array.from({length:Math.max(0,v.length-2)},(_,i)=>v.slice(i,i+3)));};
    const kept=[],held=[];
    for (const [id,text] of rows) {
      const g=grams(text), near=kept.some(k=>{
        const common=[...g].filter(x=>k.g.has(x)).length;
        return common/Math.max(1,g.size+k.g.size-common)>=.75;
      });
      if(near||!g.size)held.push(id);
      else kept.push({id,text,g});
    }
    return {kept:kept.map(({id,text})=>({id,text})),held};
  }
  function shortlist(decisions={}) {
    const {kept,held}=screen(),selected=[],pending=[],opened=[];
    for(const key of ['A','B','C']){
      for(const x of kept.filter(k=>k.id[0]===key)){
        opened.push(x.id);
        if(decisions[x.id]==='reject')continue;
        if(decisions[x.id]==='approve')selected.push(x);
        else pending.push(x);
        break;
      }
    }
    return {held,eligible:kept.length,pending,selected,opened,ready:selected.length===3};
  }
  // A revision replaces the first entry for the participation tier.
  function creditIds(works={}) {
    return screen().kept.map(x=>x.id).filter(id=>!(id.endsWith('1')&&works[id]&&
      works[id[0]+'2']?.parent===works[id].digest&&works[id].digest));
  }
  return {creditIds,makeTask,accept,evaluate,losses,settleWeights,fit,sample,shortlist,screen,styles,scenes,validateGrid};
})();
if(typeof module!=='undefined') module.exports=AdNet;
