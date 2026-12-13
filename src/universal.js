/* AdNet AI 公开任务的本机沙盘。所有样本均为合成数据，输入/输出金额为元，内部按分结算。 */
'use strict';
const Universal=(()=>{
  const node=typeof module!=='undefined'&&!!module.exports;
  const N=node?require('./subnet.js'):AdNet;
  const M=node?require('./market.js'):Market;
  const V=node?require('./verdict.js'):Verdict;
  const L=node?require('./ledger.js'):{total,split};
  const presets=[
    {id:'audio',brand:'声屿',category:'消费电子',product:'H1 无线耳机',title:'无线耳机使用场景征稿',
     creatives:['降噪对比','人声细节','长效续航'],scenes:['地铁通勤','居家听歌','长途旅行'],budget:4000,margin:100},
    {id:'fan',brand:'拂夏',category:'家用电器',product:'F2 循环扇',title:'循环扇夏季广告征稿',
     creatives:['柔风体验','静音运行','广角送风'],scenes:['午后书房','夜间卧室','客厅聚会'],budget:4000,margin:100},
    {id:'shoe',brand:'跃迹',category:'运动用品',product:'R1 日常跑鞋',title:'日常跑鞋广告征稿',
     creatives:['慢跑缓震','提速透气','雨后抓地'],scenes:N.scenes.slice(),budget:4000,margin:100}
  ];
  for(const p of presets){ Object.freeze(p.creatives);Object.freeze(p.scenes);Object.freeze(p); }
  Object.freeze(presets);
  const demos={
    audio:{seed:223,rates:[[.103,.019,.031],[.033,.072,.022],[.044,.016,.065]]},
    fan:{seed:419,rates:[[.061,.032,.008],[.034,.097,.011],[.024,.029,.078]]},
    shoe:{seed:731,rates:[[.094,.021,.013],[.027,.058,.009],[.036,.016,.042]]}
  };
  function text(value,label){
    if(typeof value!=='string'||!value.trim()||value.trim().length>160)throw Error(label+'须填写 1 至 160 个字符。');
    return value.trim();
  }
  function triple(list,label){
    if(!Array.isArray(list)||list.length!==3)throw Error('请填写三项'+label+'。');
    const clean=Array.from(list,x=>text(x,label));
    if(new Set(clean).size!==3)throw Error('请填写三项不同的'+label+'。');
    return clean;
  }
  function cents(value,optional=false){
    if(optional&&(value==null||typeof value==='string'&&!value.trim()))return null;
    if(typeof value!=='number'&&typeof value!=='string')throw Error('金额须为数字。');
    const x=Number(value),c=Math.round(x*100);
    if(!Number.isFinite(x)||x<0||c>1e10||(!optional&&!c)||Math.abs(x*100-c)>2e-6){
      throw Error('预算须大于零，毛利可为零。金额上限为一亿元，最多保留两位小数。');
    }
    return c;
  }
  const yuan=c=>c===null?null:c/100;
  function rng(seed){
    let x=seed>>>0;
    return ()=>{ x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296; };
  }
  // This seed exists only to replay an arbitrary demonstration. It does not estimate sales from text.
  function synthetic(content){
    let hash=2166136261;
    for(const c of content)hash=Math.imul(hash^c.codePointAt(0),16777619)>>>0;
    const seed=1000+hash%999000,random=rng(hash);
    const offset=Math.floor(random()*3);
    const rates=[0,1,2].map(i=>[0,1,2].map(j=>((j===(i+offset)%3?58:11)+Math.floor(random()*28))/1000));
    return {seed,rates};
  }
  function create(input=presets[0]){
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('任务格式无效。');
    const preset=presets.find(p=>p.id===input.id);
    const p={...preset,...input};
    const category=text(p.category,'品类'),brand=text(p.brand,'品牌'),product=text(p.product??category,'商品');
    const title=text(p.title??(brand+' '+product+' 共创任务'),'任务名');
    const creatives=triple(p.creatives,'创意'),scenes=triple(p.scenes,'场景');
    const signature=x=>JSON.stringify([x.brand,x.category,x.product,x.title,x.creatives,x.scenes]);
    const label={brand,category,product,title,creatives,scenes};
    const id=preset&&signature(label)===signature(preset)?preset.id:'custom';
    const {seed,rates}=id==='custom'?synthetic(signature(label)):demos[id];
    return {id,...label,budget:yuan(cents(p.budget)),margin:yuan(cents(p.margin,true)),
      seed,rates:rates.map(row=>row.slice()),assets:['A1','B2','C1'],synthetic:true};
  }
  function grade(scores,licensed=false){
    if(!Array.isArray(scores)||typeof licensed!=='boolean')throw Error('请提供三项评分和试投授权状态。');
    return V.creative(Array.from(scores),licensed);
  }
  // Assign exactly one scene, creative and observed outcome to each synthetic account.
  function sample(t,seed,count){
    if(t.id==='shoe')return N.sample(seed,count);
    const random=rng(seed);
    return Array.from({length:count},()=>{
      const i=Math.floor(random()*3),j=Math.floor(random()*3);
      return [i,j,Number(random()<t.rates[i][j])];
    });
  }
  function evaluate(input,{scene=0,mode='normal',custom=null}={}){
    const t=create(input);
    if(![0,1,2].includes(scene)||!['normal','omit','conflict','flat'].includes(mode))throw Error('场景或复算模式无效。');
    const task={...N.makeTask(t.seed,t.assets),scenes:t.scenes.slice(),creatives:t.creatives.slice(),
      title:t.title,brand:t.brand,category:t.category,product:t.product};
    const {base,grids}=N.fit(sample(t,t.seed,18000));
    if(custom!==null)grids.push(N.validateGrid(custom));
    if(mode==='omit')grids[0][0]=null;
    if(mode==='flat')for(const g of grids)g.fill(base);
    const meter={ms:35,milli_cny:5};
    const submitted=grids.map((p,i)=>{
      const id='M0'+(i+1),skipped=i===0&&mode==='omit';
      const grid=skipped?Object.freeze(p.slice()):N.accept(task,{batch:task.batch,miner:id,version:'v1',p},meter);
      return {id,model:['场景匹配','素材均值','过度自信','外部答卷'][i],grid,status:skipped?'incomplete':'accepted'};
    });
    const hidden=sample(t,t.seed+1000000,9000);
    const baseline=N.losses(Array(9).fill(base),hidden).loss;
    const reports=submitted.map(m=>({...m,...N.losses(m.grid,hidden)}));
    if(mode==='conflict')reports[0].recheck=Number((reports[0].recheck+.001).toFixed(9));
    const out={protocol:task.protocol,task,simulatedMeter:meter,localOnly:true,synthetic:true,chainSubmitted:false,
      seed:t.seed,mode,scene,trainingRows:18000,heldOutRows:hidden.length,
      request:{scene:t.scenes[scene],slot:'产品信息流',assets:t.assets.slice()},baseline,baseRate:base,
      ...N.settleWeights(reports,baseline)};
    const selected=V.select(out,scene);
    out.chosen=selected.chosen;
    out.estimates=t.assets.map((id,i)=>({id,format:t.creatives[i],p:selected.values[i]?.p??null}));
    return out;
  }
  // Example operational bill and a separate randomised retest. Never add the test orders to that bill.
  function settle(input,{repeat=false,refund=false,trialB=700}={}){
    const t=create(input);
    if(![true,false,0,100].includes(repeat)||typeof refund!=='boolean'||!Number.isInteger(trialB)||trialB<0||trialB>50000)
      throw Error('复测首购须为 0 至 50,000 的整数。请检查重播和退款选项。');
    const cap=cents(t.budget),margin=cents(t.margin,true);
    const gross=Math.round(cap*40/100);
    const [channel0,dev0,ops0]=L.split(gross,[600,480,520]);
    const grossCosts=L.split(gross,[320,480,800]);
    // One out of 20 net-first orders is reversed. Its fee was 1% of budget.
    const refundCents=refund?Math.round(grossCosts[2]/20):0;
    const [chBack,devBack,opsBack]=L.split(refundCents,[25,30,45]);
    const bill=gross-refundCents,channel=channel0-chBack,dev=dev0-devBack,ops=ops0-opsBack;
    const rounds=[[500,800,700,470],[500,800,trialB,490]];
    // Five qualifying creators. B2 replaces B1 and can earn the participation award only once.
    const works={B1:{digest:'draft-b1'},B2:{parent:'draft-b1'}};
    const {grants,tiers,trial}=V.payout(t.assets,rounds,dev,works);
    const b=grants.find(g=>g.id==='B2');
    if(bill!==channel+dev+ops||L.total(grants.map(g=>g.sum))+trial.unallocated!==dev)throw Error('结算未对平，暂停分配。');
    const viewing=M.viewing([9,18,30],repeat?100:0);
    return {budget:t.budget,bill:yuan(bill),unused:yuan(cap-bill),channel:yuan(channel),dev:yuan(dev),ops:yuan(ops),
      costs:[grossCosts[0],grossCosts[1],grossCosts[2]-refundCents].map(yuan),tiers:tiers.map(yuan),sales:refund?19:20,
      refundAmount:yuan(refundCents),breakEven:margin?Math.ceil(bill/margin):null,viewing,
      trial:{...trial,payouts:trial.payouts.map(yuan),unallocated:yuan(trial.unallocated)},
      grants:grants.map(g=>({id:g.id,amounts:g.amounts.map(yuan),sum:yuan(g.sum)})),
      bTotal:yuan(b.sum),bEffect:yuan(b.amounts[2]),bDelta:trial.stats[1][1].delta,
      synthetic:true,currency:'CNY',chainSubmitted:false};
  }
  return {presets,create,grade,evaluate,settle};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Universal;
