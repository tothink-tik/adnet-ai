'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const all=s=>Array.from(document.querySelectorAll(s));
 const pct=x=>(x*100).toFixed(2)+'%';
 const loss=x=>x===null?'不计分':x.toFixed(7);
 const yuan=c=>c===null?'不适用':(c<0?'−':'')+'¥'+(Math.abs(c)/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
 const table=(header,rows)=>'<div class="tablewrap"><table><thead><tr>'+header.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,j)=>'<td data-label="'+header[j]+'">'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const note=(v,alert=false)=>'<p class="notice'+(alert?' alert':'')+'">'+v+'</p>';
 let decisions,licensed,scene,mode,custom,record,replayed;
 const creative=[
   ['cushion','第一步，轻一点','慢跑缓震'],
   ['breeze','跑出风，让脚呼吸','提速透气'],
   ['grip','雨停了，出发吧','雨后抓地']
 ];
 function preview(k){
   const row=record?.estimates?.[k];
   let poster;
   if(!row||row.p===null){
     poster='<img src="assets/runner.webp" alt="跑鞋商品图"><div class="over"><small>暂停匹配</small><strong>等待有效评测</strong></div>';
   }else{
     const [src,tag,category]=creative[k];
     poster='<img src="assets/'+(row.id==='B1'?'distance':src)+'.webp" alt="'+category+'广告示意图"><span class="adflag">广告样稿　/　'+row.id+'</span>'+
       '<div class="over"><small>'+category+'　'+(row.id===record.chosen?'本轮入选':'候选预览')+'</small><strong>'+tag+'</strong>'+
       '<span class="adnum">'+pct(row.p)+'<small>预测净首购率</small></span></div>';
   }
   $('poster').innerHTML=poster;
   all('[data-preview]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.preview===k)));
 }
 const presetGrid=$('custom').value;
 function tab(next) {
   all('.stage').forEach(sec=>sec.hidden=sec.id!==next);
   all('[data-tab]').forEach(b=>b.dataset.tab===next?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
   if (location.protocol!=='file:' && location.hash!=='#'+next) history.replaceState(null,'','#'+next);
   window.scrollTo(0,0);
 }
 all('[data-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
 function review() {
   const batch=AdNet.shortlist(decisions);
   $('auth').textContent=licensed?'跑鞋试投　已授权 3 / 3（模拟）':'选稿中　尚未授权';
   $('shortlist').textContent='已选 '+batch.selected.length+' / 3　已查看 '+batch.opened.length+' / 6';
   $('grant').disabled=!batch.ready||licensed;
   $('grant').textContent=licensed?'已模拟授权':'确认试投授权';
   $('previews').innerHTML=['A','B','C'].map((key,i)=>{
     const yes=batch.selected.find(v=>v.id[0]===key);
     const x=yes||batch.pending.find(v=>v.id[0]===key);
     if(!x)return '<div class="row"><strong>'+AdNet.styles[i]+'方向暂无候选。暂停并等待补稿。</strong></div>';
     return '<div class="row gallery"><img alt="" src="assets/'+(x.id==='B1'?'distance':creative[i][0])+'.webp"><div><h3>'+x.id+'　'+AdNet.styles[i]+'方向</h3><p>'+x.text+'</p></div>'+
       (yes?'<strong>'+(licensed?'已授权试投':'已保留')+'</strong>':'<div class="controls"><button data-no="'+x.id+'">拒绝并补选</button><button class="primary" data-yes="'+x.id+'">通过</button></div>')+'</div>';
   }).join('');
   $('progress').textContent=licensed?'样例批次已具备试投资格。重新选稿会取消当前模拟授权。':
    batch.ready?'已选足三个方向，确认试投授权后才能进入评测。':
    batch.opened.length===6?'达到查看上限，不能再打开新摘要。可完成当前审核，或重新开始演示。':
    batch.pending.length?'通过的版本保持不变。拒绝后只打开同一方向的下一份匿名摘要。':'某个方向已无候选。请重新开始演示。';
   all('[data-yes],[data-no]').forEach(b=>b.onclick=()=>{
     decisions[b.dataset.yes||b.dataset.no]=b.dataset.yes?'approve':'reject';review();score();
   });
 }
 $('restart').onclick=()=>{decisions={};licensed=false;review();score();};
 $('grant').onclick=()=>{if(!AdNet.shortlist(decisions).ready)return;licensed=true;review();score();tab('score');};
 function score() {
   $('receipt').disabled=!licensed;
   all('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.scene===scene)));
   if(!licensed){
     record=null;preview(-1);$('recommend').innerHTML=note('授权尚未完成，暂停推荐。请先到“创意共审”确认三份试投授权。',true);
     $('evaluations').innerHTML=note('没有可评测的授权批次。');return;
   }
   const assets=AdNet.shortlist(decisions).selected.map(x=>x.id);
   const r=record=AdNet.evaluate({mode,scene,custom,assets});
   const active=r.state==='ready';
   const reason=r.state==='frozen'?'复算结果不一致，冻结本轮权重，等待第三方复核。':'所有矿工都未超过基线。保留原版，本轮不更新权重。';
   $('recommend').innerHTML=active?'<div class="picks">'+r.estimates.map((a,k)=>'<button data-preview="'+k+'" aria-label="预览'+a.id+' '+a.format+'" class="pick '+(a.id===r.chosen?'chosen':'')+'"><img alt="" src="assets/'+creative[k][0]+'.webp"><span class="txt">'+a.id+'　'+a.format+'</span>'+(a.id===r.chosen?'<small>入选</small>':'<small></small>')+'<b>'+pct(a.p)+'</b></button>').join('')+'</div>':note(reason,true);
   preview(r.estimates.findIndex(a=>a.id===r.chosen));
   all('[data-preview]').forEach(b=>b.onclick=()=>preview(+b.dataset.preview));
   const best=[...r.models].sort((a,b)=>b.weight-a.weight)[0];
   const summary=active?(mode==='omit'?'M01 漏答一项，整轮权重归零。':'')+best.id+' 在本轮权重最高。汇总预测后，建议在“'+r.request.scene+'”展示 '+r.chosen+'。':reason;
   $('evaluations').innerHTML='<p>在 9,000 条模拟记录上复算，误差越低越好。基线误差为 '+loss(r.baseline)+'。</p>'+
     table(['矿工与模型','候选权重','逐条 Brier 误差','覆盖','分组复算'],[...r.models].sort((a,b)=>b.weight-a.weight).map(m=>['<b class="mid">'+m.id+'</b> '+m.model,'<span class="weight"><meter min="0" max="1" value="'+m.weight+'"></meter><strong>'+pct(m.weight)+'</strong></span>',loss(m.loss),m.covered+'/9',loss(m.recheck)]))+
     note(summary,!active)+'<p class="aside">只奖励超过基线的预测。候选权重用于合并概率，不决定广告费分成。两种复算方法在同一设备运行，未向链上提交。</p>';
 }
 all('[data-scene]').forEach(b=>b.onclick=()=>{scene=+b.dataset.scene;score();});
 $('mode').onchange=e=>{mode=e.target.value;score();};
 $('apply').onclick=()=>{
   try{
     const x=JSON.parse($('custom').value);custom=AdNet.validateGrid(x);
     mode=$('mode').value='normal';$('warn').textContent=licensed?'M04 已加入本地评测。':'已载入，等待试投授权。';score();
   }catch{$('warn').textContent='请按样例填写九个 0 至 1 的数字。保留上次有效结果。';}
 };
 $('remove').onclick=()=>{custom=null;$('warn').textContent='';score();};
 $('receipt').onclick=()=>{
    if(!record)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='adnet-local-evaluation.json';
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const fields=(target,labels,prefix,max)=>$(target).innerHTML=labels.map((l,i)=>
   '<label>'+l+'<input required id="'+prefix+i+'" type="number" step="1" min="'+(prefix==='x'&&i===3?-max:0)+'" max="'+max+'"></label>').join('');
 fields('secs',['A 缓震（秒）','B 透气（秒）','C 抓地（秒）'],'t',30);
 fields('params',['有效观看份数','有效点击次数','归因净首购','假设新增人数','单客贡献毛利（元）'],'x',1000000);
 function watch(){
   try{
     const v=Market.viewing([0,1,2].map(i=>$('t'+i).valueAsNumber),replayed);
     const basis=split(10000,v.ads.map(a=>a.share));
     $('shares').innerHTML=table(['素材','观看进度','有效分数','一份中的占比'],v.ads.map((a,i)=>[a.id,pct(a.seconds/30),a.points.toFixed(2),'<strong>'+pct(basis[i]/10000)+'</strong>']))+
       note(v.events+' 条播放记录，合计结算 '+Math.round(v.charged)+' 份。每条至少看 3 秒且达到 30% 才计分。占比尾差按最大余数分配。看到 30%、60%、100% 时累计得 10、40、100 分。');
   }catch(e){$('shares').textContent=e.message;}
 }
 function setViews(p){
   const v={normal:[9,18,30],repeat:[9,18,30],equal:[9,9,0],short:[1,1,1]}[p];
   v.forEach((n,i)=>$('t'+i).value=n);replayed=p==='repeat'?100:0;
   all('[data-view]').forEach(b=>b.classList.toggle('active',p===b.dataset.view));watch();
 }
 all('[data-view]').forEach(b=>b.onclick=()=>setViews(b.dataset.view));
 $('secs').oninput=()=>{replayed=0;all('[data-view]').forEach(b=>b.classList.remove('active'));watch();};
 function bill(){
   try{
     const [views,clicks,sales,added,margin]=[0,1,2,3,4].map(i=>$('x'+i).valueAsNumber);
     const r=Market.balance({views,clicks,sales,added,margin,expired:$('expired').checked});
     const still=added<=0||r.gain<=0;
     const advice=added<=0?'尚无正增量，暂停扩量。':r.gain<0?'新增毛利尚未覆盖支出，暂停扩量。':r.gain===0?'本次刚好回本。':'新增毛利覆盖了支出，需复测后再考虑扩量。';
     $('bill').innerHTML='<p>观看 '+yuan(r.cost[0])+'，点击 '+yuan(r.cost[1])+'，成交 '+yuan(r.cost[2])+'。合计 '+yuan(r.bill)+'，退回 '+yuan(r.returned)+'。</p>'+
     table(['广告商净支出','渠道所得','开发者奖池净额','平台扣成本前'],[[yuan(r.net),yuan(r.channel),yuan(r.creditedDev),yuan(r.ops)]])+
     '<h3 class="pool-title">开发者奖池按三个阶段分配</h3><div class="tiers">'+
       '<div><b>1%</b><span>共创通过</span><small>'+yuan(r.tiers[0])+'　合格组均分</small></div>'+
       '<div><b>9%</b><span>首批获授权</span><small>'+yuan(r.tiers[1])+'　首批均分</small></div>'+
       '<div><b>90%</b><span>复测确认增量</span><small>'+yuan(r.tiers[2])+(r.returned?'　已返还商家':'　暂存，等待复测')+'</small></div></div>'+
     note('每位新增客户成本 '+yuan(r.incrementalCpa)+'。回本需要 '+(r.breakEven===null?'正的单客毛利':r.breakEven+' 位新增客户')+'。活动差额 '+yuan(r.gain)+'。'+advice,still)+
     '<p class="aside">新增人数仅为情景假设，必须用独立无广告对照验证。假设已核实退款，未计另行签约的制作和授权费用。</p>';
     const t=Market.trial(r.tiers[2]);
     $('trial').innerHTML='<p>另设两轮独立模拟，每轮原版和三个候选组各 50,000 个账号。两次均通过门槛再分，最多取前两名，末位同分并列。这里只演示分法，不修改上方账单。</p>'+
       table(['组别','初测净首购','复测净首购','每万账号增量','模拟效果奖'],['原版','A','B','C'].map((k,i)=>[k,t.rounds[0][i],t.rounds[1][i],i?t.stats[1][i-1].delta:'基准',i?yuan(t.payouts[i-1]):'—']));
   }catch(e){$('bill').textContent=e.message;$('trial').textContent='请先修正账单参数。';}
 }
 function normalBill(){[800,120,20,10,100].forEach((v,i)=>$('x'+i).value=v);$('expired').checked=false;bill();}
 $('params').oninput=bill;$('expired').onchange=bill;$('normalbill').onclick=normalBill;
 function reset(){
    decisions={A1:'approve',B1:'approve',C1:'approve'};licensed=true;scene=0;mode=$('mode').value='normal';
    custom=null;$('custom').value=presetGrid;$('warn').textContent='';
    all('details').forEach(d=>d.open=false);review();score();setViews('normal');normalBill();tab('score');
 }
 $('reset').onclick=reset;
 const first=location.hash.slice(1);
 function openSection(name){if(['review','settle','score'].includes(name))tab(name);}
 reset();openSection(first);
 window.addEventListener('hashchange',()=>openSection(location.hash.slice(1)));
})();
