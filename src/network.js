'use strict';
(() => {
 const U=Universal, $=id=>document.getElementById(id);
 const e=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=x=>'¥'+x.toLocaleString('zh-CN',{maximumFractionDigits:2});
 const pct=x=>x===null?'待核验':(100*x).toFixed(2)+'%';
 const pages=['task','review','verify','settle'], captions=['品牌发题','创意评审','分发验证','奖励结算'];
 const arrow=(go,text)=>`<button class="primary" data-go="${go}">${text}　→</button>`;
 const btn=(id,label,selected=false)=>`<button id="${id}" class="${selected?'chosen':''}">${label}</button>`;
 const radio=(k,v,label,active)=>`<button data-${k}="${v}" aria-pressed="${active}" class="${active?'chosen':''}">${e(label)}</button>`;
 const notice=x=>{clearTimeout(timer);$('notice').textContent=x;$('notice').hidden=false;timer=setTimeout(()=>$('notice').hidden=true,3400)};
 let timer,task,grades,licenses,opts,pay,rev,report,page=0,customTask;
 const evaluate=()=>U.evaluate(task,opts);
 function init(t){
   task=U.create(t);if(task.id==='custom')customTask=task;
   grades=[[96,87,92],[91,90,92],[82,92,89]];licenses=[true,true,true];
   opts={mode:'normal',scene:0,custom:null};pay={repeat:false,refund:false,trialB:700};rev=1;report=null;
 }
 function checks(){return grades.map((g,i)=>U.grade(g,licenses[i]))}
 const admitted=()=>checks().every(g=>g.passed);
 function render(){
   page=Math.max(0,pages.indexOf(location.hash.slice(1)));
   let reason='';
   if(page>=2&&!admitted()){page=1;reason='三项创意都达到 70 分并确认许可后，才能进入分发。'}
   if(page>=2){report=evaluate();if(page===3&&report.state!=='ready'){page=2;reason='本轮没有可用的推荐权重。请先恢复正常复算。'}}
   $('hero').hidden=page!==0;
   $('steps').innerHTML=pages.map((p,i)=>`<button data-go="${p}" ${i===page?'aria-current="step"':''}><span>0${i+1}</span>${captions[i]}</button>`).join('');
   $('content').innerHTML=(page?`<div class="context line"><strong>${e(task.brand)}　${e(task.product)}</strong><span>${e(task.category)}　/　预算 ${money(task.budget)}</span><button id="edit" class="link">编辑任务</button></div>`:'')+[brief,review,verify,settle][page]();
   if(reason)notice(reason);
 }
 function go(key){
   if(key==='verify'||key==='settle'){
     if(!admitted()){notice('存在未通过审核的创意，请先确认分数和试投授权。');key='review'}
     else if(key==='settle'&&evaluate().state!=='ready'){key='verify';notice('推荐更新暂停，请先恢复正常复算。')}
   }
   if(location.hash==='#'+key)render();else location.hash=key;
   window.scrollTo(0,0);
 }
 function brief(){
   const list=[...U.presets,...(customTask?[customTask]:[])];
   return `<div class="sheet">
   <div class="line heading"><h2>开放任务</h2><div class="switch">${list.map(v=>radio('preset',v.id,v.id==='custom'?'我的任务':v.category,v.id===task.id)).join('')}</div></div>
   <div class="taskgrid"><div><div class="tag">${task.id==='custom'?'自定义任务':'行业示例'}　 /　 ${e(task.brand)}　 /　 ${e(task.product)}</div>
   <h3>${e(task.title)}</h3><div class="money"><span>投放预算 <b>${money(task.budget)}</b></span><span>单客毛利 <b>${task.margin===null?'待定':money(task.margin)}</b></span></div>
   </div><div class="briefRows">
   <div><strong>创意方向</strong>${task.creatives.map((c,i)=>`<span><b>${'ABC'[i]}</b> ${e(c)}</span>`).join('')}</div>
   <div><strong>广告场景</strong>${task.scenes.map(c=>`<span>${e(c)}</span>`).join('')}</div>
   <p>三位创作者各提交一份候选稿，模型团队为每种场景预测三项净首购率。</p></div></div>
   <div class="end"><button id="edit" class="link">按此示例编辑任务</button>${arrow('review','开始评审')}</div></div>`;
 }
 function review(){
   const results=checks(),g=results[rev],id=task.assets[rev];
   const advice=['用具体画面展示产品卖点，减少泛泛的口号。','改用目标顾客实际使用产品的场景。','让开场更直接，突出一种有辨识度的表达。'][grades[rev].indexOf(Math.min(...grades[rev]))];
   return `<div class="duo"><div class="sheet">
    <div class="tag">品牌方　/　匿名选稿</div><h2>哪份创意可以试投？</h2>
    <p>按卖点 40%、场景 30%、表现力 30% 评审。每项满分 100 分，综合分达到 70 分后还须取得该版授权。</p>
    ${task.creatives.map((c,i)=>`<button class="work ${i===rev?'active':''}" data-review="${i}"><b>${task.assets[i]}</b><strong>${e(c)}</strong><em>${results[i].score.toFixed(1)} 分</em><span class="${results[i].passed?'ok':'warn'}">${results[i].passed?'入围':licenses[i]?'退改':'未授权'}</span></button>`).join('')}
    <p>初筛示例中，5 位创作者提供了 6 份合格稿。同一作者的修订只记一次。品牌只看限量预览，不直接获取源文件。</p>
   </div><div class="sheet">
    <div class="tag">${id}　/　${e(task.creatives[rev])}</div>
    <h2 class="result">${g.score.toFixed(1)} <small>分</small></h2>
    <div class="callout ${g.passed?'':'alert'}">${e(g.reason)}${!g.passed?'，本轮暂停投放。':''}${g.score<70?'建议'+advice:''}</div>
    <form id="grading"><div class="row3">${['卖点清晰','场景匹配','创意表现'].map((t,i)=>`<label>${t}<input required type="number" min="0" max="100" name="g${i}" value="${grades[rev][i]}"></label>`).join('')}</div>
    <div class="line"><label class="check"><input id="license" type="checkbox" ${licenses[rev]?'checked':''}> 本次试投已授权</label><button id="saveScore" class="primary">更新评分</button></div></form>
    <div class="end">${btn('badGrade','模拟低分退回')}${btn('goodGrade','通过改稿')}</div>
   </div></div><div class="bottom line"><span>${results.filter(x=>x.passed).length} / 3 份创意可试投</span>${arrow('verify','查看模型推荐')}</div>`;
 }
 function verify(){
   const r=report,active=r.state==='ready',best=r.estimates.find(v=>v.id===r.chosen);
   return `<div class="duo wide"><div class="sheet"><div class="tag">模型开发者　/　场景选片</div><h2>该向谁展示哪条广告？</h2>
   <div class="switch">${task.scenes.map((s,i)=>radio('scene',i,s,opts.scene===i)).join('')}</div>
   <div class="choice"><small>${active?'模型加权推荐':'选片状态'}</small><h3>${active?e(best.id+'　'+best.format):r.state==='frozen'?'本轮冻结':'沿用品牌原版'}</h3>
   ${active?`<strong>${pct(best.p)}</strong><span> 预测净首购率</span>`:'<span>暂停本轮更新，结算已锁定。</span>'}</div>
   ${r.estimates.map(x=>`<div class="estimate line"><span>${x.id}　${e(x.format)}</span><b>${pct(x.p)}</b></div>`).join('')}
   <p>净首购指售后期结束仍有效的首次购买。当前用 18,000 条合成记录训练，结果仅供体验。</p></div>
   <div class="sheet"><div class="line heading"><h2>验证者复算</h2>${btn('challenge',opts.custom?'编辑外部预测':'＋ 提交九项预测')}</div>
   <div class="switch">${[['normal','正常复算'],['omit','矿工漏答'],['conflict','验证冲突'],['flat','全部持平']].map(([v,n])=>radio('mode',v,n,opts.mode===v)).join('')}</div>
   <div class="tablewrap"><table><thead><tr><th>矿工模型</th><th>覆盖</th><th>逐条误差</th><th>分组复算</th><th>权重</th></tr></thead>
   <tbody>${r.models.map(m=>`<tr><td>${m.id} ${e(m.model)}</td><td>${m.covered}/9</td><td>${m.loss?.toFixed(6)??'漏答'}</td><td>${m.recheck?.toFixed(6)??'漏答'}</td><td><b>${pct(m.weight)}</b></td></tr>`).join('')}</tbody></table></div>
   <div class="callout ${active?'':'alert'}">${({normal:'两路复算一致。按相对基线的正改善分配权重。',omit:'M01 漏答一项，权重归零。其他合格模型重新分配权重。',conflict:'两名验证者对 M01 的复算结果不同。冻结本轮权重，等待独立重审。',flat:'没有模型优于基线，沿用原版并暂停本轮奖励结算。'})[opts.mode]}</div>
   <p>逐条与分组两种算法在 9,000 条留出记录上复算 Brier 均方误差，越低越好。基线为 ${r.baseline.toFixed(6)}。模型权重只影响选片。</p>
   ${opts.custom?btn('leave','移除外部答卷'):''}</div></div>
   <div class="bottom line">${btn('export','导出本轮 JSON')}${arrow('settle','试算奖励与账单')}</div>`;
 }
 function settle(){
   const r=U.settle(task,pay);
   return `<div class="duo"><div class="sheet">
    <div class="tag">广告主　/　模拟账单</div><h2 class="result">${money(r.bill)} <small>核验应付</small></h2>
    <p>假设费用为预算的 40%，退货后再冲减。观看 ${money(r.costs[0])}，点击 ${money(r.costs[1])}，净首购 ${money(r.costs[2])}。</p>
    <div class="splitbar">${[r.channel,r.dev,r.ops].map(amt=>`<span style="flex:${amt}"></span>`).join('')}</div>
    <div class="figures">${['渠道分成','开发者奖池','平台服务费'].map((x,i)=>`<div><small>${x}</small><b>${money([r.channel,r.dev,r.ops][i])}</b></div>`).join('')}</div>
    <div class="actions">${btn('repeat',pay.repeat?'撤销重播':'重播 100 次',pay.repeat)}${btn('refund',pay.refund?'撤销退款':'退回一单',pay.refund)}</div>
    <div class="callout">${r.viewing.events} 条同账号播放记录只计 ${r.viewing.charged} 份。${pay.repeat?'重复观看新增费用 ¥0。':''}本轮净首购 ${r.sales} 单，退款冲减 ${money(r.refundAmount)}。</div>
    <p>剩余预算 ${money(r.unused)}。${r.breakEven===null?'请填写正数毛利以估算回本线。':'按单客毛利 '+money(task.margin)+'，需新增 '+r.breakEven+' 人才能回本。'} 归因首购不等于新增首购。</p>
   </div><div class="sheet">
    <div class="tag">共创者　/　独立对照复测</div><h2>${e(task.creatives[1])}的创作收益</h2>
    <div class="tablewrap"><table><thead><tr><th>奖励</th><th>分配规则</th><th>奖池</th><th>B2 所得</th></tr></thead><tbody>
    ${['初筛 1%','入围 9%','效果 90%'].map((x,i)=>`<tr><td>${x}</td><td>${['五人均分','三人均分','按复测增量'][i]}</td><td>${money(r.tiers[i])}</td><td>${money(r.grants.find(g=>g.id==='B2').amounts[i])}</td></tr>`).join('')}</tbody></table></div>
    <div class="line due"><span>B2 合计</span><strong>${money(r.bTotal)}</strong></div>
    <div class="actions">${btn('pass','复测 700 单',pay.trialB===700)}${btn('equal','复测持平 500 单',pay.trialB===500)}</div>
    <div class="callout">相对原版每万账号新增 ${r.bDelta} 笔净首购，本次效果奖 ${money(r.bEffect)}。</div>
    <p>独立试验每组 5 万人，原版首购 500 单。初测与复测均须每万新增至少 10 单，且率差减 2.4 倍标准误后仍为正。这些样本不计入左侧账单。</p>
   </div></div><div class="bottom line">${btn('export','导出结算 JSON')}<button id="next" class="primary">复制需求，发起下一轮　→</button></div>`;
 }
 function open(title,html){
   $('modal').innerHTML=`<div class="line"><h2 id="dialogTitle">${title}</h2><button id="close" type="button" aria-label="关闭">×</button></div>${html}`;
   if(!$('modal').open)$('modal').showModal();
   $('modal').scrollTop=0;
 }
 function editor(mode){
   const t=mode==='new'?{budget:4000,margin:100,scenes:[],creatives:[]}:task;
   const field=(k,label,v,ph,number=false)=>`<label>${label}<input name="${k}" ${k==='margin'?'':'required'} value="${e(v??'')}" placeholder="${ph}" ${number?'type="number" min="'+(k==='margin'?0:.01)+'" max="100000000" step=".01"':'maxlength="160"'}></label>`;
   open(({new:'发布品牌任务',edit:'编辑当前任务',next:'发起下一轮共创'})[mode],`<p>在本地模拟发布。填写任意品牌、商品或服务。更改需求后会重置本轮审核和账单。</p>
    <form id="publishForm" data-source="${t.id||'custom'}">
    <div class="row3">${field('brand','品牌',t.brand,'例如果屿')+field('category','品类',t.category,'例如果汁饮料')+field('product','商品或服务',t.product,'例如冷榨橙汁')}</div>
    <label>任务名称<input name="title" required maxlength="160" placeholder="例如夏季新品广告征稿" value="${e(mode==='next'?('下一轮 · '+t.title).slice(0,160):t.title??'')}"></label>
    <div class="row2">${field('budget','投放预算（元）',t.budget,'4000',true)+field('margin','单客毛利（元，可选）',t.margin,'100',true)}</div>
    <div class="row3">${['鲜榨过程','原料产地','便携包装'].map((ph,i)=>field('creative'+i,'创意 '+'ABC'[i],t.creatives[i],ph)).join('')}</div>
    <div class="row3">${['早餐','办公间隙','户外野餐'].map((ph,i)=>field('scene'+i,'场景 '+(i+1),t.scenes[i],ph)).join('')}</div>
    <p class="warn" id="error" role="alert"></p>
    <div class="end"><button type="button" id="copy">套用当前任务</button><button id="publish" class="primary">发布并进入评审</button></div></form>`);
 }
 function challenge(){
   const defaults=opts.custom||report.models[1].grid;
   open('加入第四位预测者',`<p>按场景填写每条创意的净首购率，单位为 %。每项独立，九格无须合计 100%。首次预填素材均值模型的结果，可修改后提交。</p>
    <form id="join"><div class="grid9"><span>场景</span>${task.creatives.map((v,i)=>`<b>${task.assets[i]} ${e(v)}</b>`).join('')}${task.scenes.map((s,i)=>`<b>${e(s)}</b>`+task.creatives.map((v,j)=>`<input name="p${i*3+j}" type="number" required min="0" max="100" step="any" value="${Number((100*defaults[i*3+j]).toFixed(6))}" aria-label="${e(s+' '+v)}">`).join('')).join('')}</div>
    <p class="warn" id="error" role="alert"></p><div class="end"><button type="button" id="all5">全部填 5%</button><button class="primary" id="submitGrid">提交预测</button></div></form>`);
 }
 function download(){
   const data={format:'adnet.brand.v1',simulation:true,task,grades,licenses,checks:checks(),options:opts,report:evaluate(),settlement:page===3?{options:pay,result:U.settle(task,pay)}:null};
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
   a.download='AdNet-AI-'+task.seed+'-'+pages[page]+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 }
 document.addEventListener('click',ev=>{
   const b=ev.target.closest('button');if(!b||b.closest('form')&&b.type==='submit')return;
   const d=b.dataset;
   if(d.go){
     if($('grading')&&['verify','settle'].includes(d.go)){
       const f=$('grading');if(!f.reportValidity())return;
       grades[rev]=[0,1,2].map(i=>f.elements['g'+i].valueAsNumber);
     }
     return go(d.go);
   }
   if(d.preset){init(d.preset==='custom'?customTask:U.presets.find(v=>v.id===d.preset));render();return;}
   if(d.review!==undefined)rev=Number(d.review);
   else if(d.scene!==undefined)opts.scene=Number(d.scene);
   else if(d.mode){opts.mode=d.mode;clearTimeout(timer);$('notice').hidden=true}
   else switch(b.id){
    case 'newTask':return editor('new');
    case 'edit':case 'copy':return editor('edit');
    case 'next':return editor('next');
    case 'close':return $('modal').close();
    case 'badGrade':grades[rev]=[62,58,63];break;
    case 'goodGrade':grades[rev]=[91,90,92];break;
    case 'challenge':return challenge();
    case 'all5':$('join').querySelectorAll('input').forEach(i=>i.value='5');return;
    case 'leave':opts.custom=null;break;
    case 'repeat':pay.repeat=!pay.repeat;break;
    case 'refund':pay.refund=!pay.refund;break;
    case 'pass':pay.trialB=700;break;
    case 'equal':pay.trialB=500;break;
    case 'export':return download();
    default:return;
   }
   render();
 });
 document.addEventListener('change',ev=>{
   if(ev.target.id==='license'){
     const form=$('grading');
     if(!form.reportValidity()){ev.target.checked=licenses[rev];return}
     grades[rev]=[0,1,2].map(i=>form.elements['g'+i].valueAsNumber);
     licenses[rev]=ev.target.checked;render();
   }
 });
 document.addEventListener('submit',ev=>{
   const f=ev.target;if(!['grading','publishForm','join'].includes(f.id))return;
   ev.preventDefault();const obj=Object.fromEntries(new FormData(f));
   try{
     if(f.id==='grading'){
       grades[rev]=[0,1,2].map(i=>+obj['g'+i]);render();notice('已更新当前创意评分。');return;
     }
     if(f.id==='join'){
       opts.custom=Array.from({length:9},(_,i)=>Number(obj['p'+i])/100);opts.mode='normal';$('modal').close();render();return;
     }
     init({...obj,id:f.dataset.source,creatives:[0,1,2].map(i=>obj['creative'+i]),scenes:[0,1,2].map(i=>obj['scene'+i])});
     $('modal').close();go('review');notice('已在本机创建新任务。');
   }catch(err){if($('error'))$('error').textContent=err.message;else notice(err.message)}
 });
 window.addEventListener('hashchange',render);
 init(U.presets[0]);render();
})();
