'use strict';
// The stage view uses the same review, worker, event audit and trial functions as the consoles.
function mechanismStory({cash,icon}){
 const show=document.getElementById('story');
 const scores=[[62,58,63],[91,90,92]];
 let adjust=false,preview=false;
 const assets=['A1','B2','C1'], dirs=['慢跑缓震','提速透气','雨后抓地'];
 let step=-1,revised=true,licensed=true,mode="normal",report=null,busy=false,scene=1,trial=700,error='';
 const pilot=Journey.prepare();
 pilot.c.choices={A1:'approve',B1:'reject',B2:'approve',C1:'approve'};
 pilot.c.works={B1:{digest:'demo-b1'},B2:{parent:'demo-b1'}};
 const ad=Campaign.candidates(pilot.c);
 const pct=n=>(100*n).toFixed(2)+'%';
 const act=(a,label,v='',cl='',disabled=false)=>`<button data-story="${a}" data-v="${v}" class="${cl}" ${disabled?'disabled':''}>${label}</button>`;
 const opts=(type,items,n)=>`<div class="stchoices">${items.map((t,i)=>act(type,t,i,i===n?'picked':'',busy)).join('')}</div>`;
 const note=t=>`<div class="stnote">${t}</div>`;
 const heading=(n,title,p)=>`<div class="stlabel">${n}</div><h1>${title}</h1><p>${p}</p>`;
 const row=(a,b,c,w)=>`<div class="strow"><span>${a}</span><div><i style="width:${w}%"></i></div><strong>${b}</strong><em>${c}</em></div>`;
 const cells=items=>`<div class="stcells">${items.map(([a,b])=>`<div><small>${a}</small><b>${b}</b></div>`).join('')}</div>`;


 // The overview keeps the protocol separate from the illustrative campaign.
 const tabs=['creative','distribution','bonus'];
 const names=['共创评审','分发评审','激励分配'];
 const link=(route,label,style='')=>`<a class="${style}" href="#${route}">${label} ${icon('arrow')}</a>`;
 const rep=AdNet.evaluate({scene:1,assets});
 const samplePool=Journey.replay(pilot).report;
 const intake=AdNet.screen();
 const up=icon('launch');
 const glyph=[
  '<path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  '<circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 11 7-5M8 13l7 5"/>',
  '<path d="M10 3a9 9 0 1 0 11 11H10zM14 2v8h8a9 9 0 0 0-8-8Z"/>'
 ].map(d=>`<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`);
 const actors=[
   ['广告主','发布需求','锁定商品、原版、预算和转化目标，承诺可核对的订单及退款。品牌按卖点、场景和表现力打分，未获许可的作品不能试投。','overview','打开投放工作区'],
   ['共创者','限权交稿','保留源文件，只提交带版本摘要的预览。近似稿先复核，未通过的方向单独补选。作品满 70 分且取得本次授权，才可参与试投。','creator','进入共创工作区'],
   ['矿工','预测效果','不同团队可以保留自己的模型。每批用 1 秒提交 3 个场景与 3 条候选的 9 个净首购概率，漏答或超出模拟成本上限，本轮权重归零。','distribution','查看模型权重'],
   ['验证者','交叉复算','一方逐条核算，另一方按素材和场景分组核算。两次 Brier 误差不一致，冻结本轮。售后期满，用两份独立汇总回单复评。','jury','打开子网验证台'],
   ['分发渠道','核验流量','合作平台与个人都可以推广。同一用户在活动内最多贡献一份有效观看。观看、点击、净首购分别核账，渠道费与共创奖励分开结算。','flow-4','模拟重复播放'],
   ['平台','分账与反馈','把核验广告费拆给渠道、共创团队与平台。由获授权的净首购买家汇总反馈，生成下一轮任务。只用聚合信息，原始个人记录不进入公开子网。','flow-7','查看反馈如何进入下一轮']
 ];
 let actor=1;
 function network(){
   const picks=[intake.kept.length+intake.held.length,intake.kept.length,assets.length];
   const infographics=[
    `<div class="inlet">${picks.map((n,i)=>`<div><b>${n}</b><span>${['投稿版本','通过初筛','试投名额'][i]}</span></div>`).join(icon('arrow'))}</div>`,
    `<div class="weights">${rep.models.map((m,i)=>`<div><span>${m.id}</span><i><u style="width:${100*m.weight}%"></u></i><strong>${pct(m.weight)}</strong></div>`).join('')}</div>`,
    `<div class="poolfig"><div class="pooldial"></div><div>${samplePool.tiers.map((c,i)=>`<p><i></i>${['共创','授权','效果'][i]} <strong>${[1,9,90][i]}%</strong></p>`).join('')}</div></div>`
   ];
   const sections=[
    ['什么创意可以试投？','匿名审稿，按三个维度评分。没过线的方向可以单独补稿，作者保留使用决定权。','比较两版评分'],
    ['哪个模型更值得信任？','用留出数据检验每个模型。预测越准，它在选片时的权重越大。','切换场景与验证条件'],
    ['谁创造了新增订单？','渠道拿投流费，创作者分独立奖池。最大奖项取决于两轮对照试验。','改变复测结果']
   ];
   const selected=actors[actor];
   return `<section class="nethero"><div class="subwrap"><div class="netart"><img src="assets/orbit.webp" alt="广告创意连接到共享的模型计算与验证节点" fetchpriority="high"></div>
    <div class="herotext"><div class="neteyebrow"><i></i> BITTENSOR　 /　 BUILD A SUBNET</div>
    <h1>广告<span>共创</span>与<span>分发</span>子网</h1>
    <p>创作者交稿，矿工预测，验证者复算。<br>用扣除退款后的首购结果，衡量每个模型的推荐价值。</p>
    <div class="netactions">${link('creator','参与共创','netprimary')}${link('distribution','查看分发评审','netghost')}</div></div>
   </div></section>
   <section class="subwrap" id="pulseHub" aria-label="共创任务和子网动态"></section>
   <section class="subwrap netmechanism">
   <div class="netsection"><div><div class="netsmall">PROTOCOL</div><h2>子网如何评判贡献</h2></div><span class="netstate"><i></i>模拟批次　/　未上链</span></div>
   <div class="protocols">${sections.map(([title,desc,open],i)=>`<a class="netdeck n${i}" href="#${tabs[i]}"><div class="nettype"><span>${glyph[i]}</span>${names[i]}<i>${up}</i></div><h3>${title}</h3><p>${desc}</p><div class="netfig">${infographics[i]}</div><div class="netcardfoot">${open} ${icon('arrow')}</div></a>`).join('')}</div>
   <section class="agentmap"><div class="netsection"><div><div class="netsmall">PARTICIPANTS</div><h2>一笔广告委托，六种分工</h2></div><a href="proposal.html#part6">系统架构 ${up}</a></div>
     <div class="actorbar">${actors.map(([who,what],i)=>`<button type="button" data-story="actor" data-v="${i}" aria-pressed="${i===actor}"><small>0${i+1}</small><b>${who}</b><span>${what}</span></button>`).join('')}</div>
     <div class="actorslot" aria-live="polite"><p>${selected[2]}</p>${link(selected[3],selected[4])}</div>
   </section>
   </section>`;
 }
 function credits(){
   return `<div class="subwrap netcredits"><span>AdNet AI　/　tothink-tik　+　JamieX35</span><div><a href="demo.html">路演 Demo</a><a href="talk.html">机制讲稿</a><a href="deck/AdNet-AI.pptx">路演 PPTX</a><a href="lab.html">模型实验室</a><a href="proposal.html">阅读提案</a><a href="https://github.com/tothink-tik/adnet-ai">GitHub ${up}</a></div></div>`;
 }
 function overviewFigure(type){

   if(type===0)return `<div class="arthead"><b>广告共创</b><span>限定用途 · 试投授权</span></div>
     <div class="artstack"><img src="assets/fan.webp" alt="多个团队提交的匿名创意版本"></div>
     <div class="artfoot"><span><b>版本查重</b>相似稿暂缓</span>${icon('arrow')}<span><b>匿名评审</b>70 分入围</span>${icon('arrow')}<span><b>许可核验</b>限本次试投</span></div>`;
 }

 function review(){
   const vals=scores[+revised],v=Verdict.creative(vals,licensed);
   const id=revised?'B2':'B1',title=revised?'让风，穿过每一步':'跑出风，让脚呼吸';
   const figure=preview?`<figure class="samplead"><img src="${revised?ad[1].image:'assets/distance.webp'}" alt="跑鞋广告样例"><div><span>广告样稿　 /　 跃迹 R1 · ${id}</span><h2>${title}</h2><p>共创者 B　/　${revised?'鞋面网眼特写':'城市跑步远景'}</p>${act('preview','收起广告预览')}</div></figure>`:overviewFigure(0);
   const example=`<div class="sampletag"><span>试投样例　/　运动用品</span>${act('preview',preview?'查看机制图':'看样稿 '+up,'','text')}</div>`;
   return [figure,heading('共创者　 ×　 广告主','哪一稿有资格进入分发池？','只向广告主展示各方向的匿名预览。按统一量表评判，保留通过的作品，只补选未通过的方向。')+example+
    opts('version',['B1　原稿','B2　改稿'],+revised)+
    `<div class="stgrade"><strong>${v.score.toFixed(1)}<small> / 100</small></strong><span class="${v.passed?'':'stbad'}">${v.passed?'入围 · 可参与分发':!licensed?'无授权 · 禁止试投':'低于 70 分 · 退回'}</span></div>
    <div class="sthead">广告主示例评分<span>得分　 /　 权重</span></div>`+
    ['卖点清晰','场景匹配','创意表现'].map((n,i)=>row(n,vals[i],[40,30,30][i]+'%',vals[i])).join('')+
    (adjust?'<form id="liveGrade">'+['卖点','场景','表现力'].map((t,i)=>'<label>'+t+'<input type="number" required min="0" max="100" name="s'+i+'" value="'+vals[i]+'"></label>').join('')+'<button class="primary">重算</button></form>':'')+
    note(!licensed?'即使评分过线，未获创作者授权的作品也不能试投。':adjust?'综合分 = '+vals[0]+' × 40% + '+vals[1]+' × 30% + '+vals[2]+' × 30%。须达到 70 分且有试投授权。':revised?'同一作者改用网面特写，观众可以直接看到透气设计。改稿保留原来的版本关联，共创奖只计一次。':'远景只拍出跑者提速，看不清产品的透气设计。广告主退回这一稿，保留另两个方向。'),
    `<label class="stpermit"><input type="checkbox" id="stPermit" ${licensed?'checked':''}>本次试投已授权</label>${act('editGrade',adjust?'恢复示例评分':'手动打分 '+icon('arrow'),'','text')}`];
 }
 function signalMap(x,sel){
   const ready=x?.state==='ready',bad=x?.state==='frozen';
   const m=x?.models||[],out=sel.values;
   const h=`<div class="signalTitle"><span>矿工预测</span><span>双重复算</span><span>推荐结果</span></div>`;
   const graph=`<svg class="netlines" role="img" aria-label="三组矿工预测由两名验证者独立核算，再按权重综合预测" viewBox="0 0 460 252">
     ${[0,1,2].flatMap((i)=>[0,1].map(j=>`<path d="M88 ${39+87*i} C146 ${39+87*i},136 ${84+84*j},190 ${84+84*j}" class="wire ${m[i]?.weight?'on':''}"/>`)).join('')}
     ${[0,1].flatMap(j=>[0,1,2].map(i=>`<path d="M270 ${84+84*j} C322 ${84+84*j},318 ${39+87*i},372 ${39+87*i}" class="wire ${sel.chosen===assets[i]?'won':''}"/>`)).join('')}
     ${[0,1,2].map(i=>`<g transform="translate(3 ${7+87*i})" class="vertex ${m[i]?.weight?'power':''}"><rect width="87" height="64" rx="13"/><text x="44" y="25">M0${i+1}</text><text x="44" y="47">${m[i]?pct(m[i].weight):'…'}</text></g>`).join('')}
     ${['逐条','分组'].map((t,j)=>`<g transform="translate(188 ${52+84*j})" class="vertex ${bad?'blocked':'ver'}"><rect width="84" height="64" rx="13"/><text x="42" y="25">V0${j+1}</text><text x="42" y="47">${t}计算</text></g>`).join('')}
     ${assets.map((id,i)=>`<g transform="translate(370 ${7+87*i})" class="vertex ${sel.chosen===id?'pick':''}"><rect width="87" height="64" rx="13"/><text x="44" y="25">${id}</text><text x="44" y="47">${out[i]?pct(out[i].p):'—'}</text></g>`).join('')}</svg>`;
   const i=assets.indexOf(sel.chosen);
   return `<div class="mapviewer"><div class="arthead"><b>分发权重</b><span>${busy?'正在收卷':bad?'验证冲突':ready?'复算一致':'等待发题'}</span></div><div>${h}${graph}</div>
    <div class="signalResult">${ready?`<img src="${ad[i].image}" alt="${dirs[i]}样例"><div><span>样例 · ${AdNet.scenes[scene]} · 预测净首购率</span><b>${sel.chosen}　${dirs[i]}</b></div><strong>${pct(out[i].p)}</strong>`:`<div><b>${busy?'正在复算…':bad?'本轮冻结':'暂无推荐'}</b><span>只有通过独立复算的结果可以更新权重</span></div>`}</div></div>`;
 }
 async function run(next){
   if(busy)return;
   mode=next;error='';busy=true;draw();
   try{
     const x=await Rounds.run({mode,assets,seed:731,scene});
     if(x.state==='ready')Verdict.replay(x);
     report=x;
     if(next==="conflict"||next==="omit")window.AdPulse?.push({kind:"risk",title:next==="conflict"?"两次复算不一致，暂停更新":"矿工漏答，取消本轮权重",detail:"分发评审模拟 · 切换正常复算，对照本轮结果。",href:"#distribution",action:"核对权重"});
   }catch{error='本轮未收齐答卷，请重新发题。';report=null;}
   finally{busy=false;draw();}
 }
 function model(){
   const x=busy?null:report,ok=x?.state==='ready',sel=Verdict.select(x,scene);
   const i=ok?assets.indexOf(sel.chosen):1;
   return [signalMap(x,sel),
    heading('矿工　 ×　 验证者','这个广告位，应该推哪一条？','每名矿工为三份授权作品、三个场景提交九个概率。两名验证者用 9,000 条留出记录复算净首购预测误差。')+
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

   return [`<div class="mapviewer awardview"><div class="arthead"><b>共创者奖池</b><span>模拟广告费 × 30%</span></div>
    <div class="ringhero"><div><span>奖池总额</span><b>${cash(r.dev)}</b></div></div>
    <div>${['合格共创者均分','首批授权者均分','独立复测按新增贡献分配'].map((n,i)=>`<div class="amountrow"><i></i><b>${[1,9,90][i]}%</b><span>${n}</span><strong>${cash(a.tiers[i])}</strong></div>`).join('')}</div>
   </div>`,
   heading('共创者　 ×　 独立复测','谁能分到 90% 的效果奖？','示例广告费 ¥1,600。渠道分走 ¥600，平台收取 ¥520，另有 ¥480 进入共创奖池。模型权重不直接兑换现金。')+
   `<div class="sampletag"><span>同一位创作者 · B2 · 每组 50,000 人</span></div>`+
   opts('trial',['复测首购 700 单','降至 500 单'],trial===700?0:1)+
   cells([['对照首购','500'],['B2 复测',trial],['每万新增',a.trial.stats[1][1].delta]])+
   `<div class="trialcash"><span>作者本轮分成</span><strong>${cash(g.sum)}</strong></div>
   <div class="cashparts">${g.amounts.map((n,i)=>['共创 ','授权 ','效果 '][i]+cash(n)).join('　+　')}</div>`+
   note(passed?'两轮都达标。A1 和 B2 每万用户分别新增 60、40 单，按 6∶4 分配效果奖。':'B2 复测与原版持平，失去效果奖，保留共创与授权奖励。A1 成为唯一达标作品。')+
   `<small>初测和复测各须每万人新增至少 10 单，且率差减去 2.4 倍标准误后仍为正。试验数据不重复计入广告费。</small>`,'<a href="demo.html#compare">试算四档竞赛奖池 ↗</a><a href="#flow-6">查验投放账单 ↗</a>'];
 }
 function draw(){
   if(document.body.dataset.page!=='demo')return;
   if(step<0){show.innerHTML=network()+credits();window.AdPulse?.mount();return;}
   const [left,right,cta]=[review,model,awards][step]();
   show.innerHTML=`<div class="subwrap mechanism">
    <div class="stlead"><div><a href="#demo">子网总览</a> <i>/</i> <b>评审机制</b></div>
    <div class="sttabs">${names.map((name,i)=>act('step',name,i,i===step?'selected':'')).join('')}</div></div>
    <div class="stgrid"><section class="mechanismArt" data-kind="${step}">${left}</section><div class="stbody"><div>${right}</div><div class="staction">${cta}</div></div></div>
    <div class="anafoot"><span>独立演示样例　/　模拟数据，未提交链上权重</span><a href="#jury">在验证台重放评判记录 ${up}</a></div>
   </div>${credits()}`;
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
   if(k==='step'){location.hash=tabs[v];return;}
   if(k==='preview')preview=!preview;
   if(k==='actor'){
     actor=v;draw();show.querySelector('[data-story=actor][data-v="'+v+'"]').focus({preventScroll:true});return;
   }
   if(k==='editGrade'){if(adjust){scores[0]=[62,58,63];scores[1]=[91,90,92];}adjust=!adjust;}
   if(k==='version')revised=!!v;
   if(k==='scene')scene=v;
   if(k==='retry'||k==='mode'){run(['normal','omit','conflict'][v||0]);return;}
   if(k==='trial'){
     trial=v?500:700;
     window.AdPulse?.push({kind:'reward',title:'复测结果已调整为 '+trial+' 单',detail:'效果奖试算 · 查看哪些团队还满足分奖条件。',href:'#bonus',action:'查看奖池'});
   }
   draw();
 });
 return {draw,select};
}
