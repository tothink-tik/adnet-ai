'use strict';
// The guided route shares the workbench's current product but keeps a separate run
// until the merchant explicitly saves its verified aggregate report.
function createGuide({getCampaign,saveRun,esc,icon,cash,table,img,notify,preview}){
 const $=id=>document.getElementById(id);
 const names=['定预算','选广告','投渠道','验流量','核账单','分奖金','再共创'];
 const label=['观看','点击','成交'],route=['合作平台','个人推广'];
 const count=x=>Number(x.toFixed(4)).toLocaleString('zh-CN',{maximumFractionDigits:4});
 const pct=x=>(100*x).toFixed(2).replace(/\.00$/,'')+'%';
 const fbtn=(a,txt,v='',style='',off=false)=>`<button type="button" data-f="${a}" data-val="${v}" class="${style}" ${off?'disabled':''}>${txt}</button>`;
 const toggle=(a,items,on)=>'<div class="toggle">'+items.map(([k,t])=>fbtn(a,t,k,k===on?'picked':'')).join('')+'</div>';
 const tuple=(a,b,d='')=>`<div class="figure"><small>${a}</small><b>${b}</b><span>${d}</span></div>`;
 const note=(a,b='')=>`<div class="hint">${a}${b}</div>`;
 let original,state,z;
 const s=()=>state;
 function reset(skip=0){
   original=getCampaign();state=Journey.prepare(original);
   if(skip>1){state.c.choices={A1:'approve',B1:'reject',B2:'approve',C1:'approve'};}
   state.step=skip;
 }
 function judged(choices,report,rounds,works={}){
   reset(2);state.c.works=works;state.c.authorBatch=report.task.batch;state.c.choices={...choices};state.c.state='paused';
   state.scene=report.scene;state.record=report;state.rounds=rounds.map(row=>row.slice());
 }
 function launch(){
   const {c}=s();
   return `<div class="flowhero">
     <div class="flowart">${img(c.preset?{image:'assets/runner.webp',direction:'跑鞋'}:Campaign.candidates(c)[0])}<div><span class="tagline">01　/　${esc(c.brand)}</span><h2>${esc(c.product)}</h2><p>${esc(c.brief)}</p></div></div>
     <form class="panel" id="plan">
       <div class="line"><h2>为这场上新定价</h2><span class="chip">${esc(c.goal)}</span></div>
       <div class="fields"><label>活动预算（元）<input name="budget" type="number" required min="1" max="1000000" value="${c.budget}"></label><label>单客毛利（元）<input name="margin" type="number" required min="1" max="${c.price}" value="${c.margin}"></label></div>
       <div class="minihead">预算怎么花？三项加起来为 100%</div>
       <div class="three">${label.map((t,i)=>`<div><label>${t}占比 %<input name="w${i}" type="number" min="0" max="100" required value="${c.weights[i]}"></label><label>目标${t}<input name="t${i}" type="number" min="1" max="1000000" required value="${c.targets[i]}"></label></div>`).join('')}</div>
       <div id="unitPrices" class="why"></div>
     </form>
    </div>
    <div class="panel awardbar"><div><h2>创意开发者怎么分奖？</h2><small>按阶段分配同一笔奖池</small></div>
    ${tuple('共创初筛','1%','合格团队均分')}${tuple('首批授权','9%','入选团队均分')}${tuple('效果复测','90%','按正增量分给优胜团队')}</div>`;
 }
 function review(){
    const {c}=s(),b=AdNet.shortlist(c.choices),ads=Campaign.candidates(c);
    const last=Object.entries(c.choices).map(([id,r])=>id+(r==='approve'?' 通过':' 退回')).join('　');
    return `<div class="panel compact"><div class="line"><h2>8 份投稿，6 份通过，先送审 3 份</h2><b>已通过 ${b.selected.length}/3　已查看 ${b.opened.length}/6</b></div>
     <p>${c.preset?'本地相似度初筛将 '+b.held.join('、')+' 标记为近似稿，等待复核。':'自定义商品使用同一组模拟近似稿标记，候选文案由本地模板生成。'}商家只看匿名摘要，退回一条只补同方向一条。初版水印仅作展示。</p>
     <div class="line"><span>${last||(c.preset?'不想用 B1 的远景跑步镜头？退回它，保留其余两条。':'先选一条想替换的广告，看看新稿。')}</span>${!last?fbtn('example','保留 A 和 C，换成 B2','','outline'):fbtn('clear','重置审稿','','text')}</div></div>
     <section class="cards">${ads.map((a,i)=>a?`<article class="card"><div class="frame">${img(a)}<span>${a.id}　${a.direction}</span><em>PREVIEW　/　${a.id}　·　仅供评审</em></div>
     <div class="inner"><h3>${esc(a.title)}</h3><p>${esc(c.preset?AdNet.screen().kept.find(x=>x.id===a.id).text:a.line)}</p>
     <div class="line">${a.approved?'<b class="ok">✓ 已保留，待统一授权</b>':fbtn('no','退回并补选',a.id)+fbtn('yes','通过',a.id,'primary')}</div></div></article>`:'<article class="panel"><h3>已看完该方向的两稿</h3><p>暂停向商家开放新稿。演示可重置后再试。</p></article>').join('')}</section>
     ${note('拒稿不会转移使用权。首批三份都通过后，只授权本次模拟试投，未授权原稿留在团队。')}`;
 }
 function deliver(){
   const {c,scene,mode}=s(),{ads,k,model:m}=Journey.select(s());
   const ad=ads[k],dist=Journey.channel(c,Math.max(0,k)%2)===0?'合作平台 · 推荐流':'个人推广 · 分享卡';
   const high=m&&Math.max(...m.estimates.map(x=>x.p||0));
   const headline=!ad?'复核结果不一致，本轮暂停展示。':m?AdNet.scenes[scene]+'，'+m.estimates[k].format+'版的预测净首购率最高。':'新商品先均分试投机会。';
   return `<div class="duo">
    <article class="panel trialad"><div class="social"><i>${esc(Array.from(c.brand)[0])}</i><div><b>${esc(c.brand)}</b><small>${dist}　·　广告</small></div></div>
    ${ad?`<div class="frame">${img(ad)}<span>本次展示　/　${ad.id}</span><h3>${esc(ad.title)}</h3></div>
    <div class="shopbox"><div><b>${esc(c.product)}</b><small>${cash(c.price*100)}</small></div>${fbtn('preview','去看看 '+icon('arrow'),'','primary')}</div>`:'<div class="freeze">验证结果冲突，已冻结本次推荐。<br>切回正常复算后恢复投放。</div>'}
    <div class="rlist">${route.map((t,i)=>fbtn('channel',(c.channels[i]?icon('check'):'＋')+t,i,c.channels[i]?'picked':'')).join('')}</div>
    <p>${c.channels.every(Boolean)?'两个渠道都接单，分别按有效贡献收款。':c.channels[0]?'已关闭个人推广。本次只投放信息流。':'已关闭平台投放。推广者分享自己的商品卡。'}</p></article>
    <article class="panel"><h2>${m?'下一位顾客正在做什么？':'选择要预览的商品广告'}</h2>
    ${toggle('scene',(m?AdNet.scenes:ads.map(x=>x.direction)).map((q,i)=>[i,q]),scene)}
    <p>${esc(headline)}</p>
    ${m?'<small>模拟净首购率预测</small><div class="ranks">'+m.estimates.map((x,i)=>`<div class="rank ${i===k?'win':''}"><b>${x.id}　${x.format}</b><div class="track"><i style="width:${high?100*x.p/high:0}%"></i></div><strong>${x.p===null?'冻结':pct(x.p)}</strong></div>`).join('')+'</div>'+
    (s().record?'<p class="ok">已采用子网复核结果 · '+m.task.batch+'</p>':toggle('mode',[['normal','正常复算'],['omit','M01 漏答'],['conflict','复算冲突']],mode))+
    '<p class="why">'+(s().record?'权重取自已确认的评判记录，可切换场景查看同一份答卷。':mode==='normal'?'三名矿工各报 9 个概率。上一批预测最准确的 M01 占 '+pct(m.models[0].weight)+' 权重。':mode==='omit'?'M01 只交了 8/9 项，失去本轮权重。预测改由 M02 提供。':'两个算法复算结果有冲突。先暂停，再核对原始记录。')+'</p>'+
    '<details><summary>展开查看验证者的评分</summary>'+table(['矿工','答题','Brier 误差','权重'],m.models.map(v=>[v.id,v.covered+'/9',v.loss==null?'—':v.loss.toFixed(5),pct(v.weight)]))+
    '<p>用 9,000 条模拟样本计算误差，低于基线 0.03315 才能获得权重。权重按改善幅度分配。</p></details>':'<p>新商品还没有历史首购记录，先试投三版。选中的广告用于演示首个顾客的观看和下单。</p>'}
    </article></div>`;
 }
 function auditView(){
   const {pattern,seconds,repeat,outcome,c}=s(),{qty,test,focus,report:r}=z;
   const single=pattern==='split';
   const rows=focus.map(e=>[e.ticket+' · '+e.u,e.canon+' / '+route[e.channel],e.from+'–'+e.to+' 秒',count(e.points),'<b>'+pct(e.q[0])+'</b>']);
   const paid=budget([r.qty[0],120,20],c.budget*100,c.targets,c.weights);
   const changed=paid.bill-r.bill;
   const story=outcome==='refund'?'订单已退款，商家少付 '+cash(changed)+'，渠道少收 '+cash(paid.channel-r.channel)+'，开发者奖池减少 '+cash(paid.dev-r.dev)+'。':repeat&&focus.length?'换通行码再报 100 遍，重复片段新增费用 ¥0。':pattern==='separate'?'三个账号各自看完，有三个独立的播放编号。':pattern==='relay'?'三个人一起看完一条广告。每人只分到实际覆盖的那段。':pattern==='short'?'同样看了 9 秒，两条广告平分这一份。':'看得越完整，分到的份额越大。三个版本共享这一个人的额度。';
   const parts=focus.map((e,i)=>`<div class="slice s${i}" style="flex:${e.q[0]}"></div>`).join('');
   return `<div class="panel compact audit-panel">
    <div class="line"><h2>${pattern==='separate'?'三个人分开看，有几份费用？':pattern==='relay'?'三个人接力看，能算三次吗？':'同一个人看了几条广告，这一份钱分给谁？'}</h2>${fbtn('repeat',repeat?'取消 100 次重播':'让渠道重播 100 次','',repeat?'picked':'outline',!focus.length)}</div>
    ${toggle('pattern',[['split','一人看三条'],['short','两条各看 30%'],['relay','三人接力'],['separate','三人独立播放']],pattern)}
    <div class="portions">${focus.map((e,i)=>`<div class="part"><div class="thumb">${img(r.ads[e.k])}<div><b>${e.canon} · ${e.u}</b><small>${e.seen} 秒　/　${count(e.points)} 分</small></div></div><strong class="s${i}">${pct(e.q[0])}</strong></div>`).join('')||'<p>还没有人看广告，观看费为零。</p>'}</div>
    <div class="splitbar">${parts}</div>
    <div class="line"><small>${pattern==='relay'?'按 9、9、12 秒核验接力区间。':pattern==='separate'?'每人独立看完 30 秒，各计一份。':'看完 30%、60%、100% 分别累计 10、40、100 分。满 30% 才分成。'}</small>
    ${fbtn('preview','亲自体验广告 '+icon('arrow'),'','text')}</div>
    ${single?'<form class="watchform" id="watchform">'+seconds.map((v,i)=>'<label>'+r.ads[i].id+' 观看秒数<input type="number" name="s'+i+'" min="0" max="30" required value="'+v+'"></label>').join('')+'<button type="submit">重算</button></form>':''}
    <details><summary>核对通行码和有效片段</summary>${table(['通行码 · 账号','素材 / 渠道','核验区间','累计分','观看份额'],rows)}
    <p>同一条广告先合并看过的区间。三段分别加 10、30、60 分，再按每条的分数占比拆分同一人的额度。${repeat&&focus.length?'另有 100 条重复片段，新贡献为零。':''}</p></details>
    <div class="auditbar">${tuple('这组原始播放',test.length+' 次','含重播 '+(test.length-focus.length)+' 次')+tuple('核验后观看',count(qty[0])+' 份','只计新增进度')+tuple('有效点击',qty[1]+' 次','同账号只计一次')+tuple('净首购',qty[2]+' 笔','退款冲销成交费')}</div>
    <div class="line">${toggle('outcome',[['view','仅观看'],['click','已点击'],['paid','首购核验通过'],['refund','退掉这笔订单']],outcome)}<b class="totalfee">${changed?'<del>'+cash(paid.bill)+'</del> → ':''}${cash(r.bill)}</b></div>
    <p class="why">${story}</p>
    <small>本组与 799 份观看、119 次点击、19 笔净首购合并。当前整场原始播放 ${count(r.raw)} 次。</small></div>`;
 }
 function fee(){
   const {c}=s(),{report:r}=z;
   return `<div class="panel compact">
   <div class="line"><h2>你只需付 ${cash(r.bill)}，余下 ${cash(r.unused)} 留在账户里</h2><span class="chip">预算 ${cash(c.budget*100)}</span></div>
   ${table(['计费池','预算占比','该池上限','核验量 / 目标','商家应付','渠道所得'],label.map((t,i)=>[t,c.weights[i]+'%',cash(r.caps[i]),count(r.qty[i])+' / '+count(c.targets[i]),cash(r.cost[i]),cash(Math.floor(r.cost[i]*[.5,.5,.25][i]))]))}
   <div class="moneyline">${r.cost.map((amt,i)=>amt?'<div class="slice s'+i+'" style="flex:'+amt+'">'+(amt>r.bill*.13?label[i]+' '+pct(amt/r.bill):'')+'</div>':'').join('')}</div>
   <p>三项分别按达成比例收费，最多付到各自上限。渠道拿走观看费和点击费的一半，以及成交费的四分之一。</p>
   <div class="auditbar threecol">${tuple('渠道分成',cash(r.channel),'平台与个人按核验贡献分配')+tuple('开发者奖池',cash(r.dev),'广告费用 × 30%')+tuple('平台服务费',cash(r.ops),'包含验证与运营成本')}</div>
   </div><article class="panel compact"><h2>渠道对账单</h2>
   ${table(['推广渠道','原始播放','有效观看','点击','净首购','渠道实得'],r.byChannel.map((b,i)=>[route[i],b.raw,...b.qty.map(count),cash(b.earned)]))}
   </article>`;
 }
 function awards(){
   const {c,resolution}=s(),{report:r,trial,held,grants}=z;
   const paid=resolution==='pass';
   return `<div class="panel compact">
    <div class="line"><h2>开发者奖池　${cash(r.dev)}</h2>${toggle('resolution',[['hold','复测前暂存'],...(trial.unallocated?[]:[['pass','查看复测结果']]),['return','30 天后仍无赢家']],resolution)}</div>
    <div class="auditbar threecol">
     ${tuple('1%　共创期',cash(r.tiers[0]),'初筛通过的 6 支团队均分')}
     ${tuple('9%　首批授权',cash(r.tiers[1]),'获选的 3 支团队均分')}
     ${tuple('90%　效果奖',cash(r.tiers[2]),paid?'分给通过两轮复测的优胜团队':r.returned?'已退回广告主':'待独立对照试验')}
    </div>
    <p>${paid?'另用两轮独立模拟试验，每轮每组 5 万账号，原版分别为 '+trial.rounds[0][0]+' 与 '+trial.rounds[1][0]+' 笔。按复测时每万账号正增量分奖，首批全部保留基础奖励。':r.returned?'约定期满无合格团队。返还效果奖 '+cash(r.returned)+'，已发共创奖和首批奖励保留。':'本场 '+r.qty[2]+' 笔归因首购尚不足以发效果奖。暂存 '+cash(held)+'，独立复测通过或约定到期后再处理。'}</p>
    ${paid?table(['首批团队','初测 / 复测','每万新增','基础奖励','效果奖','团队合计'],r.ads.map((a,i)=>{
      const g=grants.find(x=>x.id===a.id);return [a.id,trial.rounds[0][i+1]+' / '+trial.rounds[1][i+1],trial.stats[1][i].delta,cash(g.amounts[0]+g.amounts[1]),cash(g.amounts[2]),cash(g.sum)];
    })):''}
    <details><summary>查看各组逐笔分账与复测条件</summary>${table(['团队','共创','首批','效果奖','合计'],grants.map(g=>[g.id,...g.amounts.map(cash),cash(g.sum)]))}
    <p>每次与原版比较，每万账号至少多 10 笔，且率差减 2.4 倍标准误仍为正。两轮均达标后取前两名，末位同分并列。复测数据独立于投放账单。</p></details>
   </div>
   <div class="panel compact"><div class="line"><h2>广告商净付 ${cash(r.net)}，回本需要 ${r.minimum} 位新增顾客</h2><b class="${r.contribution<0?'red':'mint'}">${cash(r.contribution)}</b></div>
   <div class="line"><p>看到广告的这一组成交 ${r.qty[2]} 笔。不投广告，同样多的人会买几笔？</p>${toggle('control',[[4,'4 笔'],[10,'10 笔'],[16,'16 笔']],s().control)}</div>
   <p class="why">按等量模拟对照估算，新增 ${r.added} 位 × 毛利 ${cash(c.margin*100)}，扣除广告费。${r.contribution<0?'还差 '+(r.minimum-r.added)+' 位才回本，建议暂停扩量。':'已覆盖费用，下一步可以小额复投。'}</p>
   <small>平台服务费 ${cash(r.ops)}。假设单场变动成本 ¥320，剩 ${cash(r.ops-32000)} 覆盖固定开支。</small></div>`;
 }
 function insightView(){
   const {campaign:c,report:r}=z,p=c.insight;
   const lead=p.groups.find(g=>g.k===p.top);
   const canRevoke=z.focus.some(e=>e.q[2]===1);
   return `<article class="panel compact">
   <div class="line"><h2>${esc(c.product)}　/　付费用户画像</h2><span class="chip">平台视角 · 模拟授权</span></div>
   <p>每个账号按首次接触的广告归组，只有同款商品已过售后期的净首购才能进入样本。分析授权单独核验。</p>
   <div class="auditbar threecol">${tuple('已核验净首购',p.net+' 人','商家按实际交易对账')+tuple('可用于画像',p.n+' 人','已授权，按账号去重')+tuple('广告商净付',cash(r.net),'撤回画像授权不改变费用')}</div>
   <div class="line">${toggle('scope',[['normal','查看授权样本'],...(canRevoke?[['revoke','一位买家撤回']]:[]),['off','全部退出分析']],s().scope)}${fbtn('reverse',s().outcome==='refund'?'恢复模拟首购':'模拟退一单','','outline',!canRevoke&&s().outcome!=='refund')}</div>
   <p class="why">${s().scope==='off'?'已停止分群和选题，交易对账仍可继续。':s().outcome==='refund'?'这笔退款已从成交计费和画像中移除。回到费用明细可以核对更新后的金额。':s().scope==='revoke'?'该买家的订单仍有效，画像已移除这份样本。':'同一笔购买只计一名付费用户。重复播放和未付款点击都不会扩大样本。'}</p></article>
   ${p.n?`<div class="cards profilecards">${p.groups.map(g=>`<article class="card"><div class="frame">${img(r.ads[g.k])}<span>${g.id}　${g.direction}</span></div><div class="inner">
    <small>首触达 ${g.reach} 人，净首购 ${g.orders} 人</small><div class="line"><b>${pct(g.orders/g.reach)}</b><span>${g.n===null?'画像样本不足':'授权样本 '+g.n+' 人'}</span></div></div></article>`).join('')}</div>`:''}
   <article class="panel compact"><div class="line"><h2>${lead?'下一轮共创任务':'暂无可用的分群结论'}</h2>${lead?fbtn('brief','保存账单并生成新需求 '+icon('arrow'),'','primary'):''}</div>
   <p>${lead?'「'+lead.direction+'」的授权样本最多。'+p.brief:'演示中每组至少需要 5 名授权付费用户，样本不足时不生成方向。'}</p>
   <small>转化率以该组全部首触达账号为分母。组别反映触达路径，无法单独证明用户偏好或广告增量。演示以 5 人为显示门槛，创作者仅接收测试需求。</small></article>`;
 }
 function render(){
   if(!state||original!==getCampaign())reset();
   const {step:j,c}=s();if(j>=3)z=Journey.replay(s());
   const headings=['这笔预算，值得全花完吗？','三条广告，哪一条要换掉？','下一次展示机会给谁？','重播和退款会让你多付多少钱？','这笔广告费去了哪里？','谁多卖出了商品，谁拿效果奖？','这次买单的人，给下次创作什么线索？'];
   const titles=['发布需求，查看来稿','授权这三条广告','试投一批广告','核对这笔账','给创意团队分奖','看看谁买单了','保存到我的账单'];
   const lock=j===1&&!AdNet.shortlist(c.choices).ready||j===2&&s().mode==='conflict';
   const n=names.map((name,i)=>fbtn('jump','<i>'+(i<j?'✓':i+1)+'</i>'+name,i,i===j?'now':i<j?'done':'',i>j)).join('');
   if(j===0)queueMicrotask(prices);
   return `<div id="walk" data-step="${j+1}">
    <div class="steplist">${n}</div>
    <div class="line flowtitle"><h2>${headings[j]}</h2>${fbtn('reset','重新演示','','text')}</div>
    ${[launch,review,deliver,auditView,fee,awards,insightView][j]()}
    <div class="flowfoot">${j?fbtn('prev','上一步'):'<small>从当前商品开始，原活动不变。</small>'}
     ${fbtn('next',titles[j]+icon('arrow'),'','primary',lock)}</div>
   </div>`;
 }
 function paint(top=false){
   $('content').innerHTML=render();
   if(top)window.scrollTo({top:0,behavior:'instant'});
 }
 function prices(){
   const form=$('plan');if(!form)return;
   const val=n=>+form.elements[n].value;
   const weights=[0,1,2].map(i=>val('w'+i));
   const unit=[0,1,2].map(i=>Math.round(val('budget')*weights[i]/val('t'+i)));
   $('unitPrices').textContent=!form.checkValidity()?'请填入有效的预算与目标量。':total(weights)!==100?'当前合计 '+total(weights)+'%，请调整到 100%。':'折合每份观看约 '+cash(unit[0])+'，每次点击约 '+cash(unit[1])+'，一笔净首购约 '+cash(unit[2])+'。每项达到目标后停止收费。';
 }
 document.addEventListener('input',e=>{if(e.target.closest('#plan'))prices();});
 function duration(){
   const form=$('watchform');if(!form)return true;
   if(!form.reportValidity())return false;
   s().seconds=[0,1,2].map(i=>+form.elements['s'+i].value);
   return true;
 }
 function action(a,v){
   const g=s(),{c}=g;
   if(g.step===3&&a!=='reset'&&!duration())return;
   let top=false;
   switch(a){
    case 'next':
     if(g.step===0){
       const plan=$('plan');if(!plan.reportValidity())return;
       const val=n=>+plan.elements[n].value;
       g.c=Campaign.fresh({...c,budget:val('budget'),margin:val('margin'),weights:[0,1,2].map(i=>val('w'+i)),targets:[0,1,2].map(i=>val('t'+i))});
     }
     if(g.step===1){if(!AdNet.shortlist(c.choices).ready)throw Error('需先选足三份素材。');c.state='paused';}
     if(g.step===2&&Journey.select(g).k<0)throw Error('请先处理验证冲突。');
     if(g.step===6){saveRun(z);state=null;return;}
     g.step++;if(g.step<6)g.resolution=g.rounds&&g.step===5&&z.trial.unallocated===0?'pass':'hold';top=true;break;
    case 'jump':case 'prev':g.step=a==='prev'?g.step-1:+v;if(g.step<=1){c.state='review';delete g.record;delete g.rounds;delete c.authorBatch;delete c.works;}if(g.step<5)g.resolution='hold';top=true;break;
    case 'reset':reset();top=true;break;
    case 'clear':c.choices={};break;
    case 'example':for(const id of ['A1','C1','B1','B2'])Campaign.choose(c,id,id!=='B1');break;
    case 'yes':case 'no':Campaign.choose(c,v,a==='yes');break;
    case 'scene':g.scene=+v;break;
    case 'mode':if(g.record)throw Error('本批已由子网锁定。要更改矿工状态，请重新评审。');g.mode=v;break;
    case 'channel':{const enabled=c.channels.slice();enabled[+v]=!enabled[+v];Campaign.channels(c,enabled);break;}
    case 'pattern':g.pattern=v;g.seconds=v==='short'?[9,9,0]:[9,18,30];break;
    case 'repeat':g.repeat=g.repeat?0:100;break;
    case 'outcome':g.outcome=v;g.scope='normal';break;
    case 'resolution':g.resolution=v;break;
    case 'control':g.control=+v;break;
    case 'scope':g.scope=v;break;
    case 'reverse':g.outcome=g.outcome==='refund'?'paid':'refund';g.resolution='hold';g.scope='normal';break;
    case 'brief':saveRun(z,true);state=null;return;
    case 'preview':{
     const {ads,k}=Journey.select(g);
     preview(ads[k],(duration,outcome)=>{
       g.pattern='split';g.seconds=[0,0,0];g.seconds[k]=duration;g.outcome=outcome;
       if(!duration&&outcome!=='view')g.seconds[k]=1;
       g.step=3;paint(true);
     });return;
    }
   }
   paint(top);
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-f]');if(!b||b.disabled)return;
   try{action(b.dataset.f,b.dataset.val);}catch(err){notify(err.message);}
 });
 document.addEventListener('submit',e=>{
   if(e.target.id==='plan'||e.target.id==='watchform'){
     e.preventDefault();try{action(e.target.id==='plan'?'next':'recalc');}catch(err){notify(err.message);}
   }
 });
 return {render,reset,judged};
}
