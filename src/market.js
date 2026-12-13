/* Financial accounting is intentionally independent of ranking weights. */
'use strict';
const Market=(()=>{
  const lib=typeof module!=='undefined'?require('./ledger.js'):{audit,budget,point,split,total};
  function viewing(seconds,repeat=0) {
    if(!Array.isArray(seconds)||seconds.length!==3||seconds.some(s=>!Number.isInteger(s)||s<0||s>30)
       ||!Number.isInteger(repeat)||repeat<0||repeat>100) throw Error('观看时长须为 0 到 30 的整数秒。');
    const records=[];
    function event(a,duration) {
      const i=records.length;
      if(!duration)return;
      records.push({id:'event'+i,ticket:'ticket'+i,play:'play'+i,clock:i*45,merchant:'商家甲',
        issuer:'合作方X',u:'anon01',owner:'anon01',d:'ephemeral1',canon:'ABC'[a],
        channel:['平台','个人甲','个人乙'][a],sku:'跑鞋',duration:30,from:0,to:duration,
        reviewed:true,certified:true,authorized:true,licensed:true,visible:true});
    }
    seconds.forEach((sec,a)=>event(a,sec));
    for(let i=0;i<repeat;i++)event(0,seconds[0]);
    const {rows,qty}=lib.audit(records);
    return {events:records.length,charged:qty[0],ads:seconds.map((s,i)=>{
      const portions=rows.filter(r=>r.canon==='ABC'[i]);
      return {id:'ABC'[i],seconds:s,points:lib.total(portions.map(r=>r.points)),share:lib.total(portions.map(r=>r.q[0]))};
    })};
  }
  function balance({views=800,clicks=120,sales=20,added=10,margin=100,expired=false}={}){
    if(![views,clicks,sales,added,margin].every(Number.isSafeInteger)||
       Math.min(views,clicks,sales,margin)<0||[views,clicks,sales,margin].some(x=>x>1000000)||
       Math.abs(added)>1000000||sales>clicks)throw Error('各项请输入整数，成交不能超过有效点击。');
    if(added>sales)throw Error('本例只拆分已归因的首购，新增人数不能超过归因净首购。');
    const b=lib.budget([views,clicks,sales],400000);
    const returned=expired?b.tiers[2]:0;
    const net=b.bill-returned;
    return {...b,returned,net,incrementalCpa:added>0?net/added:null,
      gain:margin*100*added-net,breakEven:margin?Math.ceil(net/(100*margin)):net?null:0,
      creditedDev:b.dev-returned,held:expired?0:b.tiers[2]};
  }
  // Example of the effect award in a separate, sufficiently sampled simulation.
  // The inputs are two independent rounds of aggregate counts, per arm.
  function trial(award,rounds=[[500,800,700,470],[500,800,700,490]],n=50000) {
    if(!Number.isSafeInteger(award)||award<0||!Number.isSafeInteger(n)||n<10000||
       rounds.length!==2||rounds.some(r=>r.length!==4||!r.every(x=>Number.isInteger(x)&&x>=0&&x<=n)))
      throw Error('试验参数无效');
    const stats=rounds.map(r=>{
      const p0=r[0]/n;
      return r.slice(1).map(x=>{
        const p=x/n,diff=p-p0,se=Math.sqrt((p*(1-p)+p0*(1-p0))/n);
        return {delta:(x-r[0])*10000/n,pass:diff-2.4*se>0&&(x-r[0])*10000>=10*n};
      });
    });
    const increments=stats[1].map((x,i)=>x.pass&&stats[0][i].pass?x.delta:0);
    const cutoff=[...increments].sort((a,b)=>b-a)[1];
    const payouts=lib.split(award,increments.map(x=>x>=cutoff?x:0));
    return {n,rounds,stats,payouts,unallocated:award-lib.total(payouts)};
  }
  return {viewing,balance,trial};
})();
if(typeof module!=='undefined')module.exports=Market;
