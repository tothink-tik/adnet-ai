'use strict';
// The stage view uses the same review, worker, event audit and trial functions as the consoles.
function mechanismStory({cash,icon}){
 const show=document.getElementById('story');
 const scores=[[62,58,63],[91,90,92]];
 let adjust=false;
 const assets=['A1','B2','C1'], dirs=['慢跑缓震','提速透气','雨后抓地'];
 let step=0,revised=true,licensed=true,mode="normal",report=null,busy=false,scene=1,trial=700,error='';
 const pilot=Journey.prepare();
 pilot.c.choices={A1:'approve',B1:'reject',B2:'approve',C1:'approve'};
 pilot.c.works={B1:{digest:'demo-b1'},B2:{parent:'demo-b1'}};
 const ad=Campaign.candidates(pilot.c);
 const pct=n=>(100*n).toFixed(2)+'%';
 const act=(a,label,v='',cl='',disabled=false)=>`<button data-story="${a}" data-v="${v}" class="${cl}" ${disabled?'disabled':''}>${label}</button>`;
 const opts=(type,items,n)=>`<div class="stchoices">${items.map((t,i)=>act(type,t,i,i===n?'picked':'',busy)).join('')}</div>`;
 function art(photo,title,text,mark){
   return `<figure class="stphoto"><img src="${photo}" alt="跃迹 R1 跑鞋 · ${title}"><div class="ststamp"><strong>R1</strong><span>${mark}</span></div><figcaption><div>跃迹运动　/　¥399　 ·　 日常路跑鞋</div><h2>${title}</h2><p>${text}</p></figcaption></figure>`;
 }
 const note=t=>`<div class="stnote">${t}</div>`;
 const heading=(n,title,p)=>`<div class="stlabel">${n}</div><h1>${title}</h1><p>${p}</p>`;
 const row=(a,b,c,w)=>`<div class="strow"><span>${a}</span><div><i style="width:${w}%"></i></div><strong>${b}</strong><em>${c}</em></div>`;
 const cells=items=>`<div class="stcells">${items.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;

 function review(){
   const vals=scores[+revised],v=Verdict.creative(vals,licensed);
   const x=AdNet.screen(),mark=revised?'B2 · 网面特写':'B1 · 城市远景';
   const l=art(revised?ad[1].image:'assets/distance.webp',revised?'让风，穿过每一步':'跑出风，让脚呼吸',
      '共创者 B　 /　提速透气　 ·　 评审预览',mark);
   return [l,heading('共创评审　 /　 创作者 × 广告主','哪一稿有资格进入分发池？',
    '同一双鞋征集缓震、透气和抓地三种创意。'+(x.kept.length+x.held.length)+' 份投稿先用文案相似度筛出 '+x.held.length+' 份待复核，广告主每个方向只看一份匿名预览。')+
    opts('version',['B1　原稿','B2　改稿'],+revised)+
    `<div class="stgrade"><strong>${v.score.toFixed(1)}<small> / 100</small></strong><span>${v.passed?'入围 · 可参与分发':!licensed?'无授权 · 禁止试投':'低于 70 分 · 退回'}</span></div>
    <div class="sthead">广告主示例评分<span>得分　 /　 权重</span></div>`+
    ['卖点清晰','场景匹配','创意表现'].map((n,i)=>row(n,vals[i],[40,30,30][i]+'%',vals[i])).join('')+
    (adjust?'<form id="liveGrade">'+['卖点','场景','表现力'].map((t,i)=>'<label>'+t+'<input type="number" required min="0" max="100" name="s'+i+'" value="'+vals[i]+'"></label>').join('')+'<button class="primary">重算</button></form>':'')+
    note(!licensed?'评分不能替代创作者授权。未通过授权核验的稿件不进入试投，其他方向保留。':adjust?'综合分 = '+vals[0]+' × 40% + '+vals[1]+' × 30% + '+vals[2]+' × 30%。须达到 70 分且有试投授权。':revised?'鞋面网孔进入特写，透气卖点清晰。综合分 ≥ 70 且有本次授权，才有资格试投。':'远景能看出跑者提速，却看不清鞋面。退回这一稿，保留 A、C 的名额，只补选透气版。'),
    `<label class="stpermit"><input type="checkbox" id="stPermit" ${licensed?'checked':''}>本次试投已授权</label>${act('editGrade',adjust?'恢复示例评分':'手动打分 '+icon('arrow'),'','text')}`];
 }
 async function run(next){
   if(busy)return;
   mode=next;error='';busy=true;draw();
   try{
     const x=await Rounds.run({mode,assets,seed:731,scene});
     if(x.state==='ready')Verdict.replay(x);
     report=x;
   }catch{error='本轮未收齐答卷，请重新发题。';report=null;}
   finally{busy=false;draw();}
 }
 function model(){
   const x=busy?null:report,ok=x?.state==='ready',sel=Verdict.select(x,scene);
   const i=ok?assets.indexOf(sel.chosen):1;
   const l=art(ad[i].image,ok?sel.chosen+'　'+dirs[i]:busy?'正在复算…':x?'本轮冻结':'等待作答',ok?
      '预测净首购率 '+pct(sel.values[i].p)+'　 ·　 '+AdNet.scenes[scene]+' 推荐':'独立分发样例　/　A1、B2、C1 均已授权','分发样例 · '+AdNet.scenes[scene]);
   const bands=ok?`<div class="stforecast">${sel.values.map((val,j)=>`<div class="${i===j?'hit':''}"><span>${val.id} · ${AdNet.styles[j]}</span><b>${pct(val.p)}</b></div>`).join('')}</div>`:'';
   return [l.replace('</figcaption>',bands+'</figcaption>'),
    heading('分发评审　 /　 矿工 × 验证者','这个广告位，应该推哪一条？','独立样例固定三条已授权的广告。矿工预测各场景的净首购率，两名验证者用 9,000 条留出记录复算误差，决定每个模型有多少发言权。')+
    opts('scene',AdNet.scenes,scene)+
    (x?`<div class="sthead">矿工　/　模型权重<span>Brier 误差 ↓　　权重</span></div>`+x.models.map(m=>row(m.id+' '+m.model,m.loss?.toFixed(5)??'漏答',pct(m.weight),100*m.weight)).join(''):'')+
    note(error||(!x?'一名验证者逐条核算，另一名按场景和素材分组复算。':!ok?'复算不一致，暂停本次更新。任何一方都不能单独改写分发结果。':mode==='omit'?'M01 只交了 8 个预测，失去本轮权重。其余合格模型重新分配权重。':'基线误差 '+x.baseline.toFixed(5)+'。先算每个模型相对基线的改进，再按权重合并预测，首购率最高的广告获得推荐。'))+
    (ok?`<details class="stmath"><summary>复核 ${assets[i]} 的计算依据</summary><p>每个模型提交 3 个场景 × 3 份素材的概率。用实际净首购 0 或 1 减去概率，平方后取平均，得到 Brier 误差。</p>
    <p>模型分 = max(0, 1 − 误差 ÷ 基线误差)。各模型分除以总分得到权重。漏答或不优于基线的权重为零。</p>
    <p>${x.models.filter(m=>m.weight>0).map(m=>m.id+' 的 '+pct(m.grid[scene*3+i])+' × '+pct(m.weight)).join(' + ')} ≈ ${pct(sel.values[i].p)}。</p></details>`:''),
    error?act('retry','重新发题','','loud'):opts('mode',['正常复算','矿工漏答','验证冲突'],['normal','omit','conflict'].indexOf(mode))];
 }
 function awards(){
   const r=Journey.replay(pilot).report;
   const a=Verdict.payout(assets,[[500,800,700,470],[500,800,trial,490]],r.dev,pilot.c.works);
   const g=a.grants.find(x=>x.id==='B2'),passed=!!g.amounts[2];
   return [`<article class="stdark staward"><div class="stlabel">你的作品　/　B2 透气版</div><img src="assets/breeze.webp" alt="透气网面"><p>本轮模拟分成</p><h2>${cash(g.sum)}</h2>
    ${['1%　共创合格','9%　首批授权','90%　独立复测'].map((n,i)=>`<div class="stmoney"><span>${n}</span><b>${cash(g.amounts[i])}</b></div>`).join('')}</article>`,
   heading('效果复测　 /　 共创奖励','好评能直接换奖金吗？','¥1,600 广告费的 30% 进入共创奖池，本例共 ¥480。改稿去重后，五位作者分 ¥4.80，三位入选者分 ¥43.20。剩下 ¥432 要看新增首购。')+
   opts('trial',['复测卖出 700 双','降到 500 双'],trial===700?0:1)+
   cells([['原版首购','500'],['B2 复测',trial],['每万新增',a.trial.stats[1][1].delta]])+
   note(passed?'初测与复测均达标。A1 和 B2 每万人多卖 60 和 40 双，所以按 6∶4 分配。你的效果奖为 '+cash(g.amounts[2])+'。':'B2 复测与原版持平，效果奖归零，保留共创与首批奖励。只有 A1 两轮都达标，获得 ¥432。')+
   `<small>两轮独立试验，每轮每组 5 万人。每万至少新增 10 单，且率差减去 2.4 倍标准误仍为正。试验样本不计入账单。</small>`,'<a href="#flow-6">查看奖池与账单 ↗</a>'];
 }

 function draw(){
   if(document.body.dataset.page!=='demo')return;
   const [left,right,cta]=[review,model,awards][step]();
   show.innerHTML=`<header><a class="brand" href="index.html" aria-label="返回广告子网">${document.querySelector('.rail .brand').innerHTML}</a><div><span class="stflag">模拟数据　/　未上链</span><a class="play-live" href="challenge.html">现场挑战</a><a href="#creator">共创工作区</a><a href="#jury">评判台</a><a href="proposal.html">提案</a><a href="deck/AdNet-AI.pdf">路演稿</a></div></header>
    <div class="stlead"><div><small>BITTENSOR　 /　 BUILD A SUBNET</small><h2>广告共创与分发子网</h2></div>
    <div class="sttabs">${['共创评审','分发评审','奖金试算'].map((name,i)=>act('step',name,i,i===step?'selected':'')).join('')}</div></div>
    <div class="stgrid">${left}<div class="stbody"><div>${right}</div><div class="staction">${cta}</div></div></div>
    <footer><span>创意评分决定入围，模型评分决定推荐，独立复测决定效果奖。</span><a href="#flow-4">核对观看与渠道费 ↗</a></footer>`;
 }
 function select(i){step=i;if(i===1&&!report&&!busy&&!error){run('normal');return;}draw();}
 show.addEventListener('submit',e=>{
   if(e.target.id!=='liveGrade')return;
   e.preventDefault();scores[+revised]=[0,1,2].map(i=>Number(e.target.elements['s'+i].value));draw();
 });
 show.addEventListener('change',e=>{if(e.target.id==='stPermit'){licensed=e.target.checked;draw();}});
 show.addEventListener('click',e=>{
   const a=e.target.closest('[data-story]');if(!a||a.disabled)return;
   const k=a.dataset.story,v=+a.dataset.v;
   if(k==='step'){if(location.protocol!=='file:')history.replaceState(null,'','#'+['demo','distribution','bonus'][v]);select(v);return;}
   if(k==='editGrade'){if(adjust){scores[0]=[62,58,63];scores[1]=[91,90,92];}adjust=!adjust;}
   if(k==='version')revised=!!v;
   if(k==='scene')scene=v;
   if(k==='retry'||k==='mode'){run(['normal','omit','conflict'][v||0]);return;}
   if(k==='trial')trial=v?500:700;
   draw();
 });
 return {draw,select};
}
