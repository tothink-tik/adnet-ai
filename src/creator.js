'use strict';
// One anonymous contributor in a local, two-version campaign. Raw source files never leave the file picker.
function createStudio({esc,icon,cash,img,nav,notify,enroll,release}){
 const $=id=>document.getElementById(id);
 const key='adnet-creator-r1-v1';
 const brief=[
  ['慢跑缓震','公园慢跑','让观众看到落地瞬间的变化。拍脚跟触地和泡棉回弹。','cushion','第一步，轻一点','清晨慢跑一公里，从落地那一瞬看清泡棉中底的形变。','贴近地面，跟拍脚跟触地的瞬间。'],
  ['提速透气','节奏训练','把风拍进鞋面。让观众在前三秒看到网眼，接着切到跑者提速。','breeze','跑出风，让脚呼吸','晨光里，跑者从江边出发，沿着天际线慢慢加速。','减少城市远景，先给透气网眼一个特写，再切到提速。'],
  ['雨后抓地','雨后街道','跟拍雨后转弯的脚步，定格鞋底纹路。不承诺绝对防滑。','grip','雨停了，出发吧','镜头沿湿路跟随跑者转弯，橡胶外底上的水珠滑过纹路。','补充湿地路面与鞋底纹路接触的画面。']
 ];
 const rev=[['每一步，都有回弹','脚跟压下泡棉，再慢慢回放中底恢复原状的过程。'],['让风，穿过每一步','镜头贴近鞋面的透气网孔，接着切到跑者加快的步频。'],['转弯时，看脚下','贴地镜头对准湿路，一道道橡胶纹路在转弯时压过水迹。']];
 let s={k:1,works:[],draft:null,award:null,outcome:null},tab='brief',busy=false;
 try{const v=JSON.parse(sessionStorage.getItem(key));if(v&&brief[v.k]&&Array.isArray(v.works)){s=v;tab=s.draft?'edit':s.works.length?'mine':'brief';}}catch{}
 const save=()=>{try{sessionStorage.setItem(key,JSON.stringify(s));}catch{notify('会话容量不足，请导出凭证并保留本页。');}};
 const active=()=>s.works.at(-1);
 const works=()=>Object.fromEntries(s.works.map(w=>[w.id,w]));
 const own=id=>works()[id];
 const btn=(a,label,css='',v='',off=false)=>`<button type="button" data-cr="${a}" data-v="${v}" class="${css}" ${off?'disabled':''}>${label}</button>`;
 const pic=i=>'assets/'+brief[i][3]+'.webp';
 const money=['共创合格','入选试投','独立复测'];
 const pct=[1,9,90];
 const cls=()=>s.outcome?'模拟已结算':s.award?'复测完成':s.draft?'草稿中':!active()?'未领取':!active().review?'待评审':active().review.passed?'已入围':'需修改';
 function show(t=tab,top=true){
   tab=t;save();if(document.body.dataset.page!=='creator')return;
   $('content').innerHTML=render();if(top)window.scrollTo(0,0);
 }
 const roles=[['author','共创者','creator'],['miner','矿工','lab'],['reviewer','验证者','jury']];
 const roleNames={author:'广告共创工作区',miner:'矿工工作区',reviewer:'验证者工作区'};
 const directions=['缓震','透气','抓地'];
 const trialAssets=['A1','B2','C1'];
 const modes=[['normal','正常复算'],['omit','M01 漏答'],['conflict','复算冲突'],['flat','全员持平']];
 const sampleGrid=[.070,.020,.015,.032,.055,.014,.028,.020,.047];
 let role='author',scene=1,mode='normal',computing=false;
 const values=sampleGrid.map(String),reports={miner:null,reviewer:null};
 const percent=x=>(x*100).toFixed(2)+'%';
 // Activity summaries never include form text, image data, source hashes or raw predictions.
 const version=w=>typeof w?.id==='string'&&/^[ABC][12]$/.test(w.id)?w.id:'本稿';
 function pulse(kind,title,detail,action,tab,token,recipient='author'){
   const event={kind,title,detail,href:'#creator',action,role:recipient,tab,key:'creator:'+recipient+':'+token};
   try{window.AdPulse?.push?.(event);}catch{ /* Optional activity feed, independent of settlement. */ }
 }
 function modelEvent(who,r){
   const frozen=r.state==='frozen',base=r.state==='baseline',miner=who==='miner';
   const mine=miner?r.models.find(m=>m.id==='M04'):null;
   const state=frozen?'复核冲突，已冻结本轮':base?'本轮保留原版':miner?'M04 预测已评分':'两名验证者复算一致';
   const result=frozen?'两份误差不一致，本轮暂停更新权重。':base?'没有模型优于基线，本轮未采用新权重。':
    mine?'本轮选片权重 '+percent(mine.weight)+'。该权重不计入创作分成。':
    mode==='omit'?'M01 未交齐九项预测，本轮权重归零。':'本轮复核完成，可以核对各模型权重。';
   const tag=miner?'M04':mode;
   pulse(frozen?'risk':'model',state,result,'查看复算','brief',tag+':'+r.state+':'+(mine?percent(mine.weight):'scored'),who);
 }
 function nextTask(){
   const w=active(),ref=s.draft||w,id=version(ref),review=w?.review;
   if(s.outcome)return ['核对模拟入账',id+' 本次结算 '+cash(s.outcome.grant.sum)+'，可下载凭证并查看素材的核验表现。','income','核对我的分成'];
   if(s.award)return ['复测已判奖',id+' 模拟分成 '+cash(s.award.grant.sum)+'。核对三笔奖励后，可在评判台按本轮结果试投。','income','查看分奖依据'];
   if(s.draft)return [id+(s.draft.parent?' 修订中':' 草稿已保存'),'确认主画面和分镜文案，运行相似度初筛，再选择是否授权本次试投。','edit','继续创作'];
   if(!w)return ['领取创意方向',brief[s.k][2],'take','领取「'+brief[s.k][0]+'」任务'];
   if(!review)return [id+' 等待评审','本轮试投授权已记录。切换到广告主视角，分别评定卖点、场景与创意。','jury','打开评判台'];
   if(review.passed)return [id+' 已入围','综合评分 '+review.score.toFixed(1)+' 分。在评判台确认全部入围版本，再核对预测与复测结果。','jury','继续评判'];
   if(s.works.length===1)return [id+' 需要修改',feedback(w),'revise','按反馈修改'];
   return [id+' 未入围','两版都已送审，当前方向已无补选名额。可查看分项反馈并导出凭证。','mine','查看送审记录'];
 }
 function taskCue(){
   const [head,detail,action,label]=nextTask();
   const secondary=active()&&action!=='mine'?'mine':'jury';
   return cue(head,detail,btn(action,label+icon('arrow'),'primary')+
     btn(secondary,(secondary==='jury'?'评判台 ':'查看我的作品 ')+icon('launch'),'text'));
 }
 function cue(head,detail,buttons,status=''){
   return `<section class="co-cue ${status}" aria-label="下一步"><div class="co-marker"><i></i><span>下一步</span><b>${esc(head)}</b></div>
    <p class="co-brief">${esc(detail)}</p><div class="co-line co-bottom">${buttons}</div></section>`;
 }
 function sampleCue(){
   const miner=role==='miner',r=reports[role],frozen=r?.state==='frozen',base=r?.state==='baseline';
   const label=computing?'正在核验…':miner?'提交九项预测':'运行双重复核';
   let head=miner?'核对九项概率':'选择复核情境';
   let detail=miner?'检查每个场景下的三个数值。提交后，将使用同一份留出样本对四名矿工评分。':
    ({normal:'对照逐条计算和分组重算的误差，检查本轮能否采纳新权重。',omit:'模拟 M01 漏答一项，检查其余模型能否接手。',conflict:'模拟同一批记录的误差不一致，核对冻结是否生效。',flat:'让模型提交与基线相同的预测，检查是否保留原版。'})[mode];
   if(computing){head='核验中';detail='正在收集预测并核对两份复算结果。';}
   if(frozen){head='本轮已冻结';detail='两名验证者结果不一致。可恢复正常条件并重新复算。';}
   if(base){head='本轮保留原版';detail='没有模型优于基线。换一个复核条件，或进入评判台检查其他题批。';}
   if(r?.state==='ready'){head=miner?'答卷已评分':'复核通过';detail=miner?'查看 M04 的评分与权重。修改预测可以重新提交。':'切换展示场景可复查推荐。要用两份售后汇总回单重评，请进入完整评判台。';}
   const alternate=frozen&&!miner?btn('resolve','恢复正常并复算'+icon('arrow'),'primary'):
      btn('run',computing?label:label+icon('arrow'),'primary','',computing);
   return cue(head,detail,alternate+btn('jury','完整评判台 '+icon('launch'),'text','',computing),frozen?'co-frozen':'');
 }
 function topBar(){
   return `<header class="co-head">
    <div><div class="co-kicker">ADNET AI <i></i> SUBNET</div><h1>${roleNames[role]}</h1></div>
    <div class="co-roles" role="group" aria-label="切换参与角色">
     ${roles.map(([id,name,ic])=>`<button type="button" data-cr="role" data-v="${id}" aria-pressed="${role===id}" ${computing?'disabled':''}>${icon(ic)}${name}</button>`).join('')}
    </div>
   </header>`;
 }
 function tabs(){
   return `<div class="crnav"><div class="crtabs" role="group" aria-label="我的共创任务">${[['brief','任务简报'],['edit','创作台'],['mine','我的作品'],['income','收益明细']].map(([k,n])=>btn(k,n,k===tab?'sel':'')).join('')}</div><small>${cls()}</small></div>`;
 }
 function lead(kicker,title,subtitle){
   return `<div class="co-banner"><div><span class="co-tag"><i></i>${kicker}</span>
    <h2>${title}</h2><p>${subtitle}</p></div></div>`;
 }
 function home(){
  const k=s.k,started=!!(s.draft||active());
  return `<div class="co-duo">
   <article class="co-sheet">
    <div class="co-line"><div><div class="co-eyebrow">创意方向 · 三选一</div><h2>跃迹 R1 日常跑鞋</h2></div><span class="co-sample">试投样例</span></div>
    <div class="crlist" role="group" aria-label="选择创作方向">${brief.map(([name,scene,description],i)=>`<button type="button" data-cr="pick" data-v="${i}" aria-pressed="${i===k}" class="${i===k?'sel':''}" ${started&&i!==k?'disabled':''}>
     <img src="${pic(i)}" alt=""><span><b><em>${'ABC'[i]}</em>${name}</b><small>${scene}</small></span><i>${i===k?icon('check'):''}</i></button>`).join('')}</div>
    ${taskCue()}
   </article>
   <aside class="co-sheet co-pot">
     <div class="co-line"><div class="co-eyebrow">开发者奖池 · 模拟</div>${icon('bills')}</div>
     <div class="co-total">${cash(48000)}</div>
     <small>核验广告费 ¥1,600 × 30%　·　合格团队共享</small>
     <div class="co-meter" aria-hidden="true"><i></i><i></i><i></i></div>
     <div class="co-paylist">${money.map((n,i)=>`<div><i></i><span>${n}</span><b>${pct[i]}%</b><strong>${cash([480,4320,43200][i])}</strong></div>`).join('')}</div>
     <details><summary>我能分到多少？</summary><p>共创奖由合格作者均分，同一作者的改稿只计一次。首批奖由三个获授权方向平分，效果奖按两轮达标后的新增净首购分配。没有达标者时先暂存。</p></details>
   </aside>
  </div>
  <div class="co-rules">
    <div>${icon('jury')}<div><b>70 分入围</b><small>卖点 40% · 场景 30% · 创意 30%</small></div></div>
    <div>${icon('creator')}<div><b>仅授权本次试投</b><small>按版本留存摘要，原件由你保留</small></div></div>
    <div>${icon('lab')}<div><b>推荐与奖金分开</b><small>模型预测选片，独立复测判奖</small></div></div>
  </div>`;
 }
 function roleResult(){
   const r=reports[role];
   if(!r)return '';
   const selected=Verdict.select(r,scene),chosen=selected.chosen;
   const heading=r.state==='frozen'?'复核冲突，已冻结本轮':r.state==='baseline'?'无人优于基线，保留原版':'场景推荐　'+chosen+' · '+directions[trialAssets.indexOf(chosen)];
   const score=x=>Number.isFinite(x)?x.toFixed(7):'—';
   return `<article class="co-sheet co-report" id="coReport" tabindex="-1">
     <div class="co-line"><h2>${heading}</h2><small>${esc(r.task.batch)} · ${r.transport==='ipc'?'本机 IPC':r.transport==='worker'?'浏览器线程':'单页试算'}</small></div>
     <div class="co-choices" role="group" aria-label="切换展示场景">${AdNet.scenes.map((t,i)=>btn('scenario',esc(t),i===scene?'picked':'',i)).join('')}</div>
     ${chosen?`<div class="co-est">${selected.values.map((x,i)=>`<div class="${x.id===chosen?'co-best':''}"><small>${x.id} · ${directions[i]}</small><b>${percent(x.p)}</b></div>`).join('')}</div>`:''}
     <div class="co-scroll"><table><caption>${r.heldOutRows.toLocaleString('zh-CN')} 条留出样本 · 基线误差 ${score(r.baseline)}</caption>
     <thead><tr><th>矿工</th><th>有效项</th><th>V01 误差</th><th>V02 复算</th><th>权重</th></tr></thead>
     <tbody>${r.models.map(m=>`<tr class="${m.id==='M04'?'co-yours':''}"><td>${esc(m.id)}${m.id==='M04'?' · 我的答卷':''}</td><td>${m.covered}/9</td><td>${score(m.loss)}</td><td>${score(m.recheck)}</td><td>${percent(m.weight)}</td></tr>`).join('')}</tbody></table></div>
     <p>${r.state==='frozen'?'验证者的误差记录不一致。本轮不启用新权重，请恢复正常复算后再核对。':'数值越小，预测误差越低。合格且优于基线的模型按误差改善幅度分得权重。上方为独立模拟结果，不改变创作者的分成。'}</p>
   </article>`;
 }
 function participate(){
   const miner=role==='miner';
   const left=miner?`<div class="co-line"><h2>M04 · 我的预测</h2>${btn('example','重填示例','text','',computing)}</div>
    <p>按场景填写各版的净首购概率，0.07 表示 7%。每格独立，无需合计为 1。</p>
    <form id="coForecast" class="co-probs">
     <span>展示场景</span>${trialAssets.map((id,i)=>`<span>${id} ${directions[i]}</span>`).join('')}
     ${AdNet.scenes.map((name,j)=>`<b>${esc(name)}</b>${directions.map((t,i)=>`<input required type="number" step="any" min="0" max="1" inputmode="decimal" name="p${3*j+i}" value="${esc(values[3*j+i])}" aria-label="${esc(name)} ${t} 首购概率" ${computing?'disabled':''}>`).join('')}`).join('')}
    </form>`:
   `<div class="co-line"><h2>交叉复核</h2><span class="co-sample">V01 + V02</span></div>
    <p>V01 对每条展示计算预测误差，V02 分组重算同一批记录。切换条件，查看哪一轮可以更新推荐。</p>
    <div class="co-modes" role="group" aria-label="选择复核情境">${modes.map(([id,t],i)=>btn('condition',`<b>${t}</b><small>${['按完整答卷评分','漏答者不参与加权','两份结果不一致','所有模型等于基线'][i]}</small>`,mode===id?'picked':'',id,computing)).join('')}</div>`;
   return `<div class="co-duo co-eval">
     <article class="co-sheet">${left}
      <div id="coProtocol">${sampleCue()}</div></article>
     <aside class="co-sheet co-panel">
      <div class="co-eyebrow">独立试算　/　合成数据</div><h2>跃迹 R1 · 试投样例</h2>
      <div class="co-stack">${brief.map(([name,scene],i)=>`<div><img src="${pic(i)}" alt=""><div><b>${trialAssets[i]}　${name}</b><small>${scene}</small></div></div>`).join('')}</div>
      <small>固定种子 731　·　3 个场景 × 3 份素材</small>
      <p>${miner?'预填一份可修改的示例答卷。提交后与三名内置矿工同批评分。':'每位矿工须交齐九个概率，复算不一致则冻结本轮。'}这组试算不提交链上权重，也不会给真实商家投放。</p>
     </aside>
    </div>${roleResult()}`;
 }
 async function runSample(){
   let custom=null;
   if(role==='miner'){
     const form=$('coForecast');if(!form||!form.reportValidity())return;
     custom=AdNet.validateGrid(values.map(Number));
   }
   const who=role;
   computing=true;reports[who]=null;show(tab,false);
   try{
     const r=await Rounds.run({assets:trialAssets.slice(),scene,seed:731,mode:who==='miner'?'normal':mode,custom});
     if(r.state==='ready')Verdict.replay(r);
     reports[who]=r;
     modelEvent(who,r);
   }finally{
     computing=false;
     if(document.body.dataset.page==='creator'){
       show(tab,false);
       const report=role===who?$('coReport'):null;
       if(report){report.focus({preventScroll:true});report.scrollIntoView({block:'nearest'});}
     }
   }
 }
 function start(){
   if(s.draft||active()&&(!active().review||active().review.passed||s.works.length>1))return show(s.draft?'edit':'mine');
   const k=s.k,b=brief[k],v=active();
   const [title,line]=v?rev[k]:b.slice(4,6);
   s.draft={id:'ABC'[k]+(v?'2':'1'),title,line,image:k===1&&!v?'assets/distance.webp':pic(k),parent:v?.digest||null,allow:false};
   show('edit');
   const id=version(s.draft);
   pulse('task',id+(v?' 修订稿已创建':' 任务已领取'),'请完成主画面和分镜文案，确认本次试投授权。','继续创作','edit','draft:'+id);
 }
 function poster(w){
   return `<div class="crposter">${img({...w,direction:brief[s.k][0]})}<span>R1　/　${w.id}　 ·　 评审预览</span><div><small>跃迹运动　/　日常路跑　¥399</small><h2 id="crTitle">${esc(w.title)}</h2><p id="crLine">${esc(w.line)}</p></div></div>`;
 }
 function screen(w){
   if(!w.title.trim()||w.line.trim().length<10)return '请写标题，并用至少 10 个字描述画面。';
   const norm=t=>t.normalize('NFKC').replace(/[^\p{L}\p{N}]/gu,'');
   if(norm(w.line).length<10||!norm(w.title))return '请补充有效文字。';
   const pairs=AdNet.screen().kept.filter(x=>x.id!==w.id).map(x=>[x.id,x.text]);
   if(AdNet.screen([...pairs,['draft',w.line]]).held.includes('draft'))return '文案与候选稿高度相似，已暂停送审。请更换镜头或叙事角度。';
   if(active()&&w.parent&&norm(w.line)===norm(active().line)&&norm(w.title)===norm(active().title)&&w.image===active().image)return '修订版没有变化，请先修改画面或文案。';
   return '';
 }
 function edit(){
   const w=s.draft;
   if(!w)return empty(active()?'这份作品已经送审':'先选择一个创意方向',active()?'查看评审进度':'去选任务',active()?'mine':'brief');
   return `<div class="credit"><div>${poster(w)}<p class="why">${w.parent?'上一版反馈　'+feedback(active()):brief[s.k][2]}</p>
   <small>审稿人只看带标识的预览。图片在本机生成缩略图，源文件不上传。预览标识不能杜绝截图。</small></div>
   <article class="panel crform"><div class="line"><h2>${w.id}　${brief[s.k][0]}</h2>${btn('save','保存草稿','text')}</div>
   <form id="crForm"><label>广告标题<input id="crName" required maxlength="24" value="${esc(w.title)}"></label>
   <label>30 秒画面与文案<textarea id="crCopy" required minlength="10" maxlength="140" rows="3">${esc(w.line)}</textarea></label>
   <label>选择主画面</label><div class="crshots">${['distance','breeze','cushion','grip'].map(n=>btn('art',`<img alt="${({distance:'城市远景',breeze:'网面特写',cushion:'落地缓震',grip:'鞋底纹路'})[n]}" src="assets/${n}.webp">`,w.image==='assets/'+n+'.webp'?'sel':'',n)).join('')}</div>
   <label class="crfile">或选本地图片，最大 8 MB<input type="file" accept="image/png,image/jpeg,image/webp" id="crUpload"></label>
   <div id="crCheck" role="status"></div>
   <label class="crconsent"><input required type="checkbox" id="crRight" ${w.allow?'checked':''}>我确认拥有使用权，仅授权本活动评审及入选后的本轮试投。</label>
   <div class="line">${btn('check','相似度初筛','outline')}${btn('submit','生成凭证并送审 '+icon('send'),'primary')}</div></form>
   </article></div>`;
 }
 function feedback(w){
   const r=w?.review;if(!r)return '已通过文案初筛，等待广告主按三项标准评审。';
   if(r.passed)return '达到 70 分入围线并已授权，保留这版参加试投。';
   if(!r.licensed)return '试投权利未确认。请核实本轮素材授权。';
   const k=r.scores.indexOf(Math.min(...r.scores));
   return ['商品卖点不够清楚。','训练场景不够具体。','开场创意还可以加强。'][k]+brief[s.k][6];
 }
 function empty(t,l,a){return `<article class="panel cre1"><h2>${t}</h2>${btn(a,l+icon('arrow'),'primary')}</article>`;}

 function mine(){
   const w=active();
   if(!w)return s.draft?empty('已保存一份草稿','继续编辑','edit'):empty('还没有作品','选择试投任务','brief');
   const r=w.review;
   return `<div class="credit"><div>${poster(w)}</div>
    <article class="panel crinfo"><div class="line"><h2>${w.id}　${brief[s.k][0]}</h2><span class="chip">${cls()}</span></div>
    ${r?`<h3 class="crgrade">${r.score.toFixed(1)} <small>/ 100　·　${r.passed?'通过':'退回'}</small></h3>`:''}
    ${['卖点清晰度','场景匹配度','创意表现力'].map((name,i)=>`<div class="crbar"><span>${name}　${[40,30,30][i]}%</span><div><i style="width:${r?r.scores[i]:0}%"></i></div><b>${r?r.scores[i]:'—'}</b></div>`).join('')}
    <p class="why">${feedback(w)}</p>
    <div class="line">${r&&!r.passed&&s.works.length===1&&!s.award?btn(s.draft?'edit':'revise','按反馈修改 '+icon('arrow'),'primary'):s.award?btn('income','查看分成 '+icon('arrow'),'primary'):btn('jury',r?'进入本轮评判台':'切换到广告主评审 '+icon('arrow'),'primary')}
    ${s.award||r&&!r.passed?btn('jury','查看评审现场','text'):''}</div></article></div>
    <article class="panel"><div class="line"><h2>送审记录</h2><small>本地 SHA-256 摘要　·　仅授权本次试投</small></div>
    ${[...s.works].reverse().map(w=>`<div class="crrecord">${img({...w,direction:brief[s.k][0]})}<div><b>${w.id}　${esc(w.title)}　${w.review?w.review.score.toFixed(1)+' 分':''}</b><small>${esc(w.digest)}</small></div>${btn('proof','导出凭证','outline',w.id)}</div>`).join('')}
    <small>改稿沿用同一作者身份，合格奖只计一次。凭证能核对版本，不能证明版权归属或公开时间。</small></article>`;
 }
 function income(){
   const w=active(),d=s.outcome||s.award;
   if(!d)return empty(!w?'先提交一份作品':'评判尚未锁定，暂未产生分成',!w?s.draft?'继续编辑':'浏览任务':'查看进度',!w?s.draft?'edit':'brief':'mine');
   const g=d.grant,t=d.test;
   return `<article class="panel crpay"><div class="line"><div><small>${w.id}　/　${s.outcome?'模拟结算':'按示例账单试算'}　 ·　 非可提现余额</small><h2>${cash(g.sum)}</h2></div>${btn('proof','导出分账凭证 '+icon('export'),'outline',w.id)}</div>
   <div class="crsplit">${g.amounts.map((n,i)=>`<div><b>${pct[i]}%</b><div><strong>${cash(n)}</strong><small>${money[i]}</small></div></div>`).join('')}</div>
   <p>全体共创者奖池 ${cash(d.pool)}。共创部分由 ${d.count} 位合格创作者均分，改稿按最后一版计算。首批通过的三个方向均分 9%。</p>
   <div class="why">${t?`每组 50,000 人。初测每万新增 ${t[0].delta} 单，复测每万新增 ${t[1].delta} 单。${!t.every(x=>x.pass)?'未通过两轮门槛，保留基础分成。':g.amounts[2]?'按复测新增首购贡献分配效果奖。':d.held?'效果奖暂存。':'本轮未分得效果奖。'}`:'本次未获试投名额，保留共创部分。'}</div>
   </article>
   <article class="panel crtraffic"><div class="line"><h2>我的投放表现</h2><small>${esc(d.batch)}</small></div>
   ${d.qty?`<div class="crsplit">${d.qty.map((n,i)=>`<div><b>${Number(n.toFixed(3))}</b> ${['有效观看份额','点击','净首购'][i]}</div>`).join('')}</div>`:'<p>完成试投并保存账单后，这里会显示本素材的核验数据。独立复测样本不计入投放量。</p>'}
   ${d.brief?`<p class="why">下一轮共创建议　${esc(d.brief)}</p>`:''}
   <div class="line">${btn('jury','回到本轮评判台 '+icon('arrow'),'primary')}</div></article>`;
 }
 function render(){
   const banner=role==='author'?lead('创意任务','用前三秒讲清一个卖点','提交主画面和 30 秒分镜文案，查看评审反馈与分成。'):
     role==='miner'?lead('预测任务','预测每条广告的净首购率','提交三种场景下的九个概率，与内置模型同场评分。'):
       lead('验证任务','同一批答卷，两种方法复算','检查漏答与评分冲突，决定本轮能否更新选片权重。');
   const body=role==='author'?(tab==='brief'?banner:'')+tabs()+({brief:home,edit,mine,income})[tab]():banner+participate();
   return '<section class="co-lab">'+topBar()+body+'</section>';
 }
 function sendFile(w){
   const {image,...receipt}=w;
   const obj={...receipt,decision:w.id===active().id?s.award:null,settlement:w.id===active().id?s.outcome:null,chainSubmitted:false};
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));
   a.download='R1-'+w.id+'-'+w.digest.slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }
 async function digest(data){
   const bytes=await crypto.subtle.digest('SHA-256',data);
   return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
 }
 async function submit(){
   if(!$('crForm').reportValidity())return;
   const d=s.draft,warning=screen(d);if(warning){$('crCheck').textContent=warning;return;}
   if(!d.allow)return;
   const meta={campaign:'R1',author:'creator-01',id:d.id,parent:d.parent,title:d.title.trim(),line:d.line.trim(),license:'review-and-single-pilot',created:new Date().toISOString()};
   const enc=new TextEncoder();
   // Local file previews and bundled art share the same reproducible URL/data-URI commitment.
   meta.imageHash=await digest(enc.encode(d.image));
   const hash=await digest(enc.encode(JSON.stringify(meta)));
   const w={...meta,image:d.image,digest:hash,review:null};
   enroll({...works(),[w.id]:w},w);
   s.works.push(w);s.draft=null;show('mine');if(!window.AdPulse)notify(w.id+' 已送审，源文件保留在本机。');
   pulse('review',version(w)+' 已限权送审','源文件保留在本机。仅授权本次评审及入围后的单次试投。','查看作品','mine','sent:'+version(w));
 }
 async function upload(file){
   if(!file)return;
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8388608)throw Error('请选择不超过 8 MB 的 PNG、JPG 或 WebP。');
   const im=await createImageBitmap(file),ratio=Math.min(1,1100/Math.max(im.width,im.height));
   const cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*ratio));cv.height=Math.max(1,Math.round(im.height*ratio));
   cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);im.close();
   s.draft.image=cv.toDataURL('image/webp',.8);show('edit',false);
 }
 function check(){
   const warning=screen(s.draft);
   $('crCheck').textContent=warning||'文案初筛通过。未发现与本批候选稿高度相似的文案。';
 }
 async function act(a,v){
   if(a==='role'&&roles.some(arr=>arr[0]===v)){role=v;return show(tab,false);}
   if(a==='condition'&&modes.some(arr=>arr[0]===v)){mode=v;reports.reviewer=null;return show(tab,false);}
   if(a==='scenario'&&['0','1','2'].includes(v)){scene=Number(v);return show(tab,false);}
   if(a==='resolve'&&role==='reviewer'){mode='normal';return runSample();}
   if(a==='run')return runSample();
   if(a==='example'){values.splice(0,9,...sampleGrid.map(String));reports.miner=null;return show(tab,false);}
   if(['brief','edit','mine','income'].includes(a))return show(a);
   if(a==='jury')return nav('jury');
   if(a==='pick'){
     if(s.draft||active())return notify('本轮已领取「'+brief[s.k][0]+'」。可继续创作或查看进度。');
     s.k=+v;return show('brief',false);
   }
   if(a==='take'||a==='revise')return start();
   if(a==='proof')return sendFile(own(v));
   if(a==='art'){s.draft.image='assets/'+v+'.webp';return show('edit',false);}
   if(a==='save'){save();return notify('已保存在本标签页。');}
   if(a==='check')return check();
   if(a==='submit')return submit();
 }
 function handle(fn){if(busy)return;busy=true;Promise.resolve().then(fn).catch(err=>notify(err.message)).finally(()=>busy=false);}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-cr]');if(b)handle(()=>act(b.dataset.cr,b.dataset.v));});
 document.addEventListener('submit',e=>{if(e.target.id==='coForecast'){e.preventDefault();handle(runSample);return;}if(e.target.id==='crForm'){e.preventDefault();handle(submit);}});
 document.addEventListener('input',e=>{
   if(e.target.closest('#coForecast')){
     const i=Number(e.target.name.slice(1));if(i>=0&&i<9)values[i]=e.target.value;
     reports.miner=null;$('coReport')?.remove();
     if($('coProtocol'))$('coProtocol').innerHTML=sampleCue();
     return;
   }
   if(!s.draft||!e.target.closest('#crForm'))return;
   s.draft.title=$('crName').value;s.draft.line=$('crCopy').value;s.draft.allow=$('crRight').checked;
   $('crTitle').textContent=s.draft.title;$('crLine').textContent=s.draft.line;$('crCheck').textContent='';save();
 });
 document.addEventListener('change',e=>{if(e.target.id==='crUpload')handle(()=>upload(e.target.files[0]));});
 function reviewed(w,r){
   if(w?.digest!==active()?.digest||!w)return;
   role='author';active().review=r;s.award=s.outcome=null;tab='mine';save();
   const id=version(w),score=Number(r.score).toFixed(1);
   const next=r.passed?'可在评判台继续核对选片。':s.works.length===1?'可查看反馈并修订。':'两版已送审，请查看反馈。';
   pulse('review',id+(r.passed?' 已入围':' 已退回'),'综合评分 '+score+' 分。'+next,'查看反馈','mine','graded:'+id+':'+score+':'+r.passed);
 }
 function confirmed(work,batch,award,ids){
   const w=active();if(!w||work?.digest!==w.digest)return;
   const grant=award.grants.find(g=>g.id===w.id);if(!grant)return;
   role='author';s.award={grant,batch,count:award.grants.length,pool:total(award.tiers),test:ids.includes(w.id)?award.trial.stats.map(x=>x[s.k]):null};
   s.outcome=null;tab='income';save();
   pulse('reward',version(w)+' 复测判奖已锁定','本轮模拟分成 '+cash(grant.sum)+'，含效果奖 '+cash(grant.amounts[2])+'。','查看分成','income','award:'+version(w)+':'+grant.sum);
 }
 function settled(z){
   const w=active();
   if(!w||z.campaign.works?.[w.id]?.digest!==w.digest||!s.award||z.campaign.authorBatch!==s.award.batch)return;
   const grant=z.grants.find(x=>x.id===w.id);if(!grant)return;
   role='author';s.outcome={...s.award,grant,pool:z.report.dev,held:z.held,
     qty:z.report.ads[s.k].id===w.id?z.report.byAsset[s.k].qty:null,brief:z.campaign.insight.brief};
   tab='income';save();
   pulse('reward',version(w)+' 模拟结算已入账','本次模拟入账 '+cash(grant.sum)+'，不产生真实付款。','查看账单','income','settled:'+version(w)+':'+grant.sum);
 }
 window.addEventListener('adnet:open-work',e=>{
   const req=e.detail||{};
   role=roles.some(([k])=>k===req.role)?req.role:'author';
   const target=['brief','edit','mine','income'].includes(req.tab)?req.tab:'brief';
   show(target==='edit'&&!s.draft&&active()?'mine':target);
   if(role!=='author'&&reports[role]){
     const report=$('coReport');
     if(report){report.focus({preventScroll:true});report.scrollIntoView({block:'nearest'});}
   }
 });
 function resume(){if(active())enroll(works(),active(),true);}
 return {render,reviewed,confirmed,settled,resume,show(t){role='author';show(t);}};
}
