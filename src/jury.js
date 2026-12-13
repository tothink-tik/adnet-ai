'use strict';
function makeJury({esc,icon,table,img,notify,cash,apply,studio,nav}){
 const $=id=>document.getElementById(id);
 const pct=x=>(x*100).toFixed(2)+'%';
 const fmt=x=>Number.isFinite(x)?x.toFixed(7):'—';
 const local=Rounds.local,base=Campaign.sample();
 let status=0,chosen=0,busy=false,running=false,history=[],report=null,verified=false,log=[],poll=null;
 let author=null,roundSet=new Set();
 let locked=null,matured=null,merchant='',reviewer='',receiptOpen=false;
 let seed=731,scene=0,mode='normal',custom='',awards=null,published=false,previous=null;
 const raw=[[500,800,700,470],[500,800,700,490]];
 let rounds=raw.map(a=>a.slice());
 const sets={A1:[96,87,92],B1:[62,58,63],C1:[82,92,89],A2:[86,88,92],B2:[91,90,92],C2:[83,83,82]};
 const reasons={accepted:'有效',incomplete:'漏答',invalid:'非有效概率',identity:'身份不符',offline:'离线',session:'会话不符',timeout:'超时',batch:'批次不符',cost:'超支'};
 const b=(id,title,value='',css='',disabled=false)=>`<button type="button" data-j="${id}" data-value="${value}" class="${css}" ${disabled?'disabled':''}>${title}</button>`;
 function fresh(){locked=null;matured=null;receiptOpen=false;base.choices={};status=0;chosen=0;log=[];report=null;verified=false;published=false;awards=null;rounds=raw.map(a=>a.slice());}
 fresh();
 function attach(works,w,recover=false){
   if(running||busy)throw Error('请先停止当前轮次再送审。');
   const keep=w.parent&&author?.digest===w.parent?log.slice():[];
   fresh();history=[];roundSet.clear();mode='normal';scene=0;custom='';author=w;base.works=works;
   seed=parseInt(w.digest.slice(0,9),16)%999999+1;
   for(const x of keep){base.choices[x.id]=x.passed?'approve':'reject';log.push(x);}
   for(const wk of Object.values(works)){
     const x=wk.review;if(!x||log.some(y=>y.id===x.id)||wk===w&&!recover)continue;
     base.choices[x.id]=x.passed?'approve':'reject';log.push(x);
   }
   chosen='ABC'.indexOf(w.id[0]);
   if(!selected()[chosen]||selected()[chosen].approved)chosen=Math.max(0,selected().findIndex(x=>x&&!x.approved));
 }
 const holding=()=>author?.id.endsWith('1')&&base.choices[author.id]==='reject';
 function restart(){
   if(author)attach(base.works,author);
   else {fresh();history=[];previous=null;custom='';scene=0;seed=731;mode='normal';}
 }
 const selected=()=>Campaign.candidates(base);
 const all=()=>selected().map(a=>a.id);
 function view1(){
   const ads=selected(),batch=AdNet.shortlist(base.choices);
   if(holding())ads['ABC'.indexOf(author.id[0])]=null;
   const a=ads[chosen];
   const gallery=ads.map((q,i)=>q?`<button class="mini ${i===chosen?'picked':''}" data-j="choose" data-value="${i}">${img(q)}<span>${q.id} · ${q.direction}<small>${q.approved?'已通过':'待审核'}</small></span></button>`:'<div class="mini">等待新稿</div>').join('');
   const accepted=a?.approved;
   const blocked=holding()&&chosen==='ABC'.indexOf(author.id[0]);
   const intro=`<div class="jhead"><h2>跃迹 R1 · 选出三条试投广告</h2><small>${author?'共创稿已完成文案相似度初筛':'模型初筛 8 份，2 份相似稿待复核'}　/　已审 ${log.length} 份</small></div>`;
   return intro+(author?`<div class="crbridge"><div><b>共创者 01　·　${author.id}　${holding()?'退回修改':base.choices[author.id]==='approve'?'通过':'本次投稿'}</b><small>已授权本轮　 /　摘要 ${esc(author.digest.slice(0,16))}…　 /　预览仅供评审</small></div>${b('creator',holding()?'回共创台修改':'我的作品 '+icon('arrow'),'','outline')}</div>`:'')+`<div class="duo">
    <div class="jart">${a?`<div class="poster">${img(a)}<div class="posttop"><span>广告　/　${a.id}</span>跃迹运动</div>
    <div class="copy"><small>R1　/　日常路跑　¥399</small><h2>${esc(a.title)}</h2><div>${esc(a.line)}</div></div></div>`:blocked?'<div class="panel">该方向保留修订席位，等待作者补交。</div>':'<div class="panel">该方向的两份稿件都已退回。请重新征集。</div>'}<div class="minirow">${gallery}</div></div>
    <article class="panel judgebox">${blocked?b('creator','回到我的作品，查看反馈','','primary'):!a?b('reset','重新征集'):accepted?`<h2>${a.id} 已取得试投许可</h2><p>综合分 ${log.find(x=>x.id===a.id).score}。${batch.ready?'三个方向已选齐，可以锁定版本并给矿工发题。':'请继续审核其他方向。'}</p>`:`
    <div class="line"><h2>${a.id}　${a.direction}</h2><b id="grade"></b></div>
    <p>${a.digest?'共创者已完成初筛，请按本次提交的实际画面与文案评分。':batch.pending.find(x=>x.id===a.id).text}</p>
    <form id="rubric">${['商品卖点清晰度　40%','场景匹配度　30%','创意表现力　30%'].map((t,i)=>`<label>${t}<input type="number" required min="0" max="100" value="${sets[a.id][i]}" name="c${i}"></label>`).join('')}
    <label class="agree"><input type="checkbox" id="permission" checked> 作者已允许本次试投（模拟）</label>
    <div class="line"><small>示例评分可改，70 分入围</small>${b('rate','记录评判','','primary')}</div></form>`}
    <div class="line bottom">${batch.ready?b('seal','锁定三条，发给矿工 '+icon('arrow'),'','primary'):author&&!holding()?b('finish','按示例评完剩余稿件','','outline'):!log.length?b('preset','按示例评完本轮（含 B2 补位）','','text'):''}</div>
    </article></div>`+
    (log.length?'<article class="panel"><h2>审稿记录</h2>'+table(['版本','卖点 / 场景 / 创意','综合分','评判结果'],log.map(x=>[x.id,x.scores.join(' / '),x.score,(x.passed?'通过　':'退回　')+x.reason]))+'</article>':'')+
    '<details class="panel"><summary>初筛拦下了哪两份？</summary><p>A3 与 A1、B3 与 B1 只在标点上有差别。先去标点，再计算字符三元组重合度，达到 0.75 暂缓送审。相似不直接认定为侵权。</p></details>';
 }
 const readGrade=()=>[0,1,2].map(i=>+$('rubric').elements['c'+i].value);
 function syncGrade(){
   if(!$('rubric'))return;
   const form=$('rubric');if(!form.checkValidity()){$('grade').textContent='请修正分数';return;}
   const v=Verdict.creative(readGrade(),$('permission').checked);
   $('grade').textContent=v.score+' / 100';$('grade').className=v.passed?'mint':'red';
   form.querySelector('button').textContent=v.passed?'确认通过':'退回并补选';
 }
 function rate(id,scores,licensed){
   const v=Verdict.creative(scores,licensed);
   const batch=AdNet.shortlist(base.choices);if(!batch.pending.find(x=>x.id===id))throw Error('该版本已处理。');
   base.choices[id]=v.passed?'approve':'reject';log.push({...v,id,scores,licensed});
   if(id===author?.id)studio.reviewed(author,log.at(-1));
   const ads=selected(),i=ads.findIndex(x=>x&&!x.approved);
   if(i>=0)chosen=i;
   if(holding())chosen='ABC'.indexOf(author.id[0]);
 }
 function menu(name,rows,value){return `<select id="${name}">${rows.map(([v,t])=>`<option value="${v}" ${v===value?'selected':''}>${t}</option>`).join('')}</select>`;}
 function resultPanel(r){
   if(!r)return '';
   const good=r.state==='ready',freeze=r.state==='frozen',v=Verdict.select(r,scene);
   const ad=selected().find(a=>a.id===v.chosen);
   return `<article class="panel judge-result">
   <div class="jhead"><h2>${r.task.batch}　/　${freeze?'冻结本轮':good?'双复算通过':'保留原版'}</h2>${b('export','导出评审凭据','','outline')}</div>
   <p>V01 逐条核对 9,000 条留出记录，V02 按场景与素材分组复算。Brier 基线为 ${fmt(r.baseline)}，两列数值越低越好。</p>
   ${table(['矿工','有效项','答卷','V01 误差','V02 误差','候选权重'],r.models.map(m=>[m.id+' '+esc(m.model),m.covered+'/9',reasons[m.status]||'未通过',fmt(m.loss),fmt(m.recheck),'<b>'+pct(m.weight)+'</b>']))}
   <details><summary>核对每名矿工提交的九个预测值</summary>${table(['矿工 / 场景',...r.task.assets],r.models.flatMap(m=>AdNet.scenes.map((n,i)=>[m.id+' · '+n,...m.grid.slice(3*i,3*i+3).map(p=>p===null?'缺失':pct(p))])))}
   <p>每个合格模型的改进分为 max(0, 1 − 误差 ÷ 基线)，再除以全部改进分之和。漏答、超时、超支的模型权重为零。</p>
   <p class="digest">${r.seal?'答卷摘要 '+r.seal:'浏览器离线演算'}</p></details>
   ${ad?`<div class="pickline"><div class="thumb">${img(ad)}<div><b>${v.chosen} · ${esc(ad.title)}</b><small>${AdNet.scenes[scene]} 推荐</small></div></div><b>${v.values.map(x=>x.id+' '+pct(x.p)).join('　')}</b></div>`:''}
   <div class="line"><p class="why">${freeze?'复核存在冲突。已暂缓本轮更新和判奖，请切回正常模式重发。':!good?'没有模型超越基线，本轮不选新片。':verified?'独立重放一致。可以进入效果奖复测。':'先重放同一批记录，核对误差与权重，再进入判奖。'}</p>${good?b(verified?'awards':'verify',verified?'进入复测判奖':'独立重放并确认','','primary',running||busy||!!(matured&&matured.state!=='ready')):''}</div>
   </article>`;
 }
 function mature(){
   if(!locked)return '';
   return `<details class="panel" ${receiptOpen?'open':''}><summary>售后期满，用两份汇总回单重评</summary>
   <p>已锁定本轮答卷。按公园慢跑、节奏训练、雨后街道的顺序，每个场景依次填 A、B、C。每行只填 [入组账号数, 首购数, 全额退款数]。示例为模拟值，正式核验须由两个来源分别提供。</p>
   <p class="digest">预测摘要 ${locked.digest}</p>
   <div class="fields"><label>商家汇总<textarea rows="9" id="merchant">${esc(merchant)}</textarea></label><label>验证者汇总<textarea rows="9" id="reviewer">${esc(reviewer)}</textarea></label></div>
   <div class="line">${b('disagree','模拟少报一次退款','','outline')}${b('settle','核对回单并重评','','primary')}</div>
   ${matured?'<p class="why">'+(matured.state==='frozen'?'两份回单不一致。本轮已冻结，请核实后修正再提交。':matured.state==='ready'?'已重算 '+matured.rows+' 个入组账号，下一轮按下表选片。':'没有模型超过基线，回退原版。')+'</p>'+table(['矿工','商家回单误差','验证回单误差','更新权重'],matured.models.map(x=>[x.id,fmt(x.loss),fmt(x.recheck),pct(x.weight)])):''}
   </details>`;
 }
 function view2(){
   const host=local?'本机 IPC 进程':location.protocol==='file:'?'本地单页模拟':'浏览器独立线程';
   return `<article class="panel">
    <div class="jhead"><h2>${all().join('　/　')}　·　三场景预测</h2><span class="chip">${host} · 未上链</span></div>
    <form id="job" class="fields"><label>展示场景${menu('jsScene',AdNet.scenes.map((t,i)=>[i,t]),scene)}</label><label>本轮条件${menu('jsMode',[['normal','正常作答'],['omit','M01 漏答'],['conflict','两名验证者意见冲突'],['flat','没有模型优于基线'],...(location.protocol==='file:'?[]:[['timeout','M01 超时'],['over-budget','M01 超出成本']])],mode)}</label></form>
    <details><summary>邀请外部模型 M04 参加</summary><p>填写九个概率组成的 JSON 数组。按三种场景逐行，每行依次为 A、B、C。留空则使用内置矿工。</p><textarea id="jcustom" rows="2" placeholder="[0.07,0.02,0.015,0.032,0.055,0.014,0.028,0.02,0.047]">${esc(custom)}</textarea></details>
    <div class="line"><small>每人限时 1 秒，成本额度 ¥0.005（模拟）</small><div class="group">
    ${local&&!author?b('loop',running?'停止连续发题':'每 15 秒发题','','outline',busy&&!running):''}
    ${b('run',busy?'正在收卷…':report?'新一轮发题':'并行发题并评分','','primary',busy||running)}</div></div>
   </article>${resultPanel(report)}${verified?mature():''}
   ${history.length?'<article class="panel"><h2>轮次记录</h2>'+table(['轮次','题批','状态','推荐','操作'],history.slice(0,6).map((x,i)=>[x.round||'—',esc(x.task.batch),({ready:'复算一致',baseline:'原版',frozen:'冻结'})[x.state],esc(x.chosen||'—'),b('read','查看',i,'text',busy||running)]))+'</article>':''}`;
 }
 function view3(){
   const {tiers,trial,grants}=awards;
   const reason=(idx)=>!trial.stats[0][idx].pass?'初测未过':!trial.stats[1][idx].pass?'复测未过':trial.payouts[idx]?'两轮达标':'未入前二';
   return `<article class="panel">
    <div class="jhead"><h2>哪支团队能拿到 90% 效果奖？</h2>${b('resetTrial','恢复算例','','text')}</div>
    <p>独立模拟试验，每轮每组 50,000 个账号。填写已扣退款的首购数。试着把 B 的复测结果从 700 改成 500。</p>
    <form id="trialGrid">${rounds.map((r,i)=>`<div class="judgefields">${r.map((n,j)=>`<label>${i?'复测':'初测'} · ${j?all()[j-1]:'原版'}<input required type="number" min="0" max="50000" name="n${i}${j}" value="${n}"></label>`).join('')}</div>`).join('')}</form>
    <div class="line"><p>两轮都需每万多卖至少 10 双，且率差减 2.4 倍标准误仍大于零。</p>${b('calc','重新判奖','','primary')}</div>
    ${table(['团队','初测每万新增','复测每万新增','裁决','效果奖'],all().map((id,i)=>[id,trial.stats[0][i].delta,trial.stats[1][i].delta,reason(i),cash(trial.payouts[i])]))}
   </article>
   <article class="panel"><div class="line"><h2>开发者奖池 ${cash(total(tiers))}</h2><small>模拟广告费 ¥1,600 × 30%</small></div>
   <div class="awards">${['共创合格','首批授权','独立复测'].map((t,i)=>`<div><b>${[1,9,90][i]}%</b><span>${t}</span><strong>${cash(tiers[i])}</strong></div>`).join('')}</div>
   <details><summary>逐团队核对 1%、9% 和 90%</summary>${table(['团队','共创','首批','效果','合计'],grants.map(x=>[x.id,...x.amounts.map(cash),cash(x.sum)]))}</details>
   <p>${trial.unallocated?'本轮没有合格赢家，暂存 '+cash(trial.unallocated)+'，到期仍未通过再按约退还。':'取两轮通过的前两名，末位并列保留。按复测每万新增贡献分配效果奖。'}子网权重决定选片，商业奖金按独立试验计算。</p>
   ${published&&author?'<div class="crbridge">本轮分成已写入共创者工作区。'+b('creator','查看我的分成','','outline')+'</div>':''}
   <div class="line">${b('export','导出评判记录','','outline',!published)}${published?b('apply','用入选广告开始试投 '+icon('arrow'),'','primary'):b('confirm','锁定本次评判','','primary')}</div>
   </article>`;
 }
 function render(){
   if(status===0)queueMicrotask(syncGrade);
   const nav=['广告主审稿','矿工与验证者','复测与判奖'].map((str,i)=>b('stage',(i+1)+'　'+str,i,status===i?'picked':'',i>status||busy||running)).join('');
   return `<div class="line juryline"><div class="toggle">${nav}</div>${b('reset','重新评审','','text',busy||running)}</div>${[view1,view2,view3][status]()}`;
 }
 function draw(top=false){
   if(document.body.dataset.page!=='jury')return;
   $('content').innerHTML=render();if(top)window.scrollTo(0,0);
 }
 function readSettings(){
   if(!$('jsMode'))return;
   scene=Number($('jsScene').value);mode=$('jsMode').value;custom=$('jcustom').value.trim();
 }
 function params(){
   const value=custom?AdNet.validateGrid(JSON.parse(custom)):null;
   const opt={scene,mode,seed,assets:all()};if(value)opt.custom=value;return opt;
 }
 function use(r){
   if(!r||JSON.stringify(r.task.assets)!==JSON.stringify(all()))throw Error('与本轮授权素材不同，请选择对应题批。');
   locked=null;matured=null;receiptOpen=false;report=r;scene=r.scene;mode=r.mode;verified=false;published=false;awards=null;
   if(r.state!=='frozen')previous=r;
 }
 async function refresh(){
   const data=await Rounds.api('subnet');
   history=data.history.filter(r=>(!author||roundSet.has(r.round))&&r.task.assets.join()===all().join());running=data.running;
   if(running&&!poll)poll=setInterval(()=>refresh().catch(()=>{clearInterval(poll);poll=null;notify('无法连接本机子网。');}),3500);
   if(!running&&poll){clearInterval(poll);poll=null;}
   if(!busy&&status===1&&history[0]&&history[0].round!==report?.round){
     use(history[0]);seed=report.seed%999999+1;draw();
   }
 }
 async function fetchRound(loop){
   readSettings();const q=params();busy=true;draw();
   try{
     if(loop){const x=await Rounds.api(running?'stop':'start',running?{}:q);running=x.running;}
     else{
       const msg=await Rounds.run(q);if(author)roundSet.add(msg.round);use(msg);seed=seed%999999+1;
       history=[msg,...history.filter(r=>r.round!==msg.round||!local)].slice(0,20);
       if(!local)msg.round=(history[1]?.round||0)+1;
     }
   }finally{busy=false;draw();}
   if(loop){await refresh();draw();}
   else document.querySelector('#content .judge-result')?.scrollIntoView();
 }
 function download(){
   const blob=new Blob([JSON.stringify({product:base.product,screen:AdNet.shortlist(base.choices).selected.map(x=>({id:x.id,text:base.works?.[x.id]?.line||x.text})),creativeReview:log,contributions:Object.values(base.works||{}).map(({image,...meta})=>meta),
     report,locked,matured,replayed:verified,decision:published?awards:null,network:'local',chainSubmitted:false},null,2)],{type:'application/json'});
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='AdNet-'+report.task.batch+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
 }
 function recalc(){
   const form=$('trialGrid');if(!form.reportValidity())throw Error('请检查首购数量。');
   rounds=raw.map((row,i)=>row.map((_,j)=>Number(form.elements['n'+i+j].value)));
   awards=Verdict.payout(all(),rounds,48000,base.works);published=false;
 }
 async function action(key,v){
   if(key==='reset')restart();
   if(key==='creator'){nav('creator');studio.show(published?'income':'mine');return;}
   if(key==='finish'&&author){
     for(let n=0;n<6&&!holding();n++){
       const ad=selected().find(x=>x&&!x.approved);if(!ad)break;
       rate(ad.id,sets[ad.id],true);
     }
   }
   if(key==='choose')chosen=+v;
   if(key==='rate'){
     if(!$('rubric').reportValidity())return;
     rate(selected()[chosen].id,readGrade(),$('permission').checked);
   }
   if(key==='preset'){
     for(const id of ['A1','B1','B2','C1'])rate(id,sets[id],true);
   }
   if(key==='seal'){
     if(!AdNet.shortlist(base.choices).ready)throw Error('请先完成三份授权。');
     status=1;draw(true);if(local&&!author)await refresh();
   }
   if(key==='stage'&&+v<status){
     if(+v===0){restart();}else{status=1;published=false;}
   }
   if(key==='run'||key==='loop')return fetchRound(key==='loop');
   if(key==='read')use(history[+v]);
   if(key==='verify'){if(!report||report.state!=='ready')throw Error('本批无法确认。');locked=await Receipts.lock(report);verified=true;
     merchant=reviewer=JSON.stringify(Receipts.template(locked).rows).replaceAll('],[','],\n[');
   }
   if(key==='settle'||key==='disagree'){
     receiptOpen=true;let nextMerchant=$('merchant').value,nextReviewer=$('reviewer').value;
     const input=Receipts.template(locked);
     if(key==='disagree'){input.rows[0][2]--;nextReviewer=JSON.stringify(input.rows).replaceAll('],[','],\n[');}
     matured=await Receipts.settle(locked,{...input,rows:JSON.parse(nextMerchant)},{...input,rows:JSON.parse(nextReviewer)},locked.digest);
     merchant=nextMerchant;reviewer=nextReviewer;
   }
   if(key==='awards'&&verified){
     if(matured&&matured.state!=='ready')throw Error('回单尚未通过，暂停判奖。');
     if(locked&&($('merchant').value!==merchant||$('reviewer').value!==reviewer))throw Error('回单已修改，请先重新核对。');
     status=2;awards=Verdict.payout(all(),rounds,48000,base.works);published=false;}
   if(key==='calc')recalc();
   if(key==='resetTrial'){rounds=raw.map(x=>x.slice());awards=Verdict.payout(all(),rounds,48000,base.works);published=false;}
   if(key==='confirm'){recalc();Verdict.replay(report);published=true;studio.confirmed(author,report.task.batch,awards,all());notify('本轮已锁定，可导出完整评判依据。');}
   if(key==='export'){download();return;}
   if(key==='apply'&&published){apply(base.choices,matured?{...report,...matured,models:matured.models.map((x,i)=>({...report.models[i],...x}))}:report,rounds,base.works);return;}
   draw(['stage','reset','awards','read','seal'].includes(key));
 }
 document.addEventListener('input',e=>{
   if(e.target.closest('#rubric'))syncGrade();
   if(e.target.closest('#trialGrid')){
     published=false;
     const el=document.querySelector('[data-j="apply"],[data-j="confirm"]');
     if(el){el.dataset.j='confirm';el.textContent='请先重新判奖';el.disabled=true;}
     document.querySelector('[data-j="export"]').disabled=true;
   }
 });
 document.addEventListener('change',e=>{
   if(e.target.closest('#job')){
     readSettings();if(e.target.id==='jsMode'){report=null;verified=false;}
     if(report&&e.target.id==='jsScene'){
       // Update the preview only. Preserve the original, sealed request.
       const section=document.querySelector('.judge-result');if(section)section.outerHTML=resultPanel(report);
     }else draw();
   }
 });
 document.addEventListener('submit',e=>{if(['rubric','job','trialGrid'].includes(e.target.id))e.preventDefault();});
 document.addEventListener('click',e=>{
   const el=e.target.closest('[data-j]');if(!el||el.disabled)return;
   action(el.dataset.j,el.dataset.value).catch(err=>notify(err instanceof SyntaxError?'请检查 JSON 格式与九组数据。':err.message));
 });
 return {render,attach};
}
