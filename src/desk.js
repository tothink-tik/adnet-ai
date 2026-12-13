'use strict';
(()=>{
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[<>&"']/g,ch=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[ch]));
const cash=n=>n===null?'—':(n<0?'−':'')+'¥'+(Math.abs(n)/100).toLocaleString('zh-CN',{maximumFractionDigits:2,minimumFractionDigits:n%100?2:0});
const num=n=>n.toLocaleString('zh-CN',{maximumFractionDigits:4});
const ic={
 overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 creatives:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8" cy="9" r="1.6"/><path d="M4 17l5-4 4 3 4-6 4 5"/>',
 channels:'<path d="M5 8l14-5v16L5 15zM6 16l2 5h4l-2-5M3 9v5"/>',
 bills:'<path d="M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6M9 12h5"/>',
 lab:'<path d="M9 3h6m-5 0v6l-6 9q-1 3 2 3h12q3 0 2-3l-6-9V3M8 14h8"/>',
 book:'<path d="M4 19V5q0-2 3-2h13v15H7c-4 0-4 3 0 3h13M8 8h8M8 12h6"/>',
 deck:'<path d="M2 4h20M4 5v12h16V5M12 17v4M9 21h6M8 13l4-4 2 2 3-3"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',export:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',close:'<path d="M5 5l14 14M5 19 19 5"/>',launch:'<path d="M8 5h11v11M5 19 19 5"/>',
 play:'<path d="M6 4l14 8-14 8z"/>',pause:'<path d="M8 5v14M16 5v14"/>',check:'<path d="M4 12l5 5L20 6"/>',
 send:'<path d="M3 11 21 3l-7 18-3-7zM11 14 21 3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'
};
const icon=id=>`<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[id]}</svg>`;
ic.jury='<path d="M12 2 3 6v6q0 6 9 10 9-4 9-10V6zM8 12l3 3 5-6"/>';
ic.creator='<path d="m15 5 4 4m-16 12 5-1L21 7l-4-4L4 16zM4 4v6m-3-3h6m11 7v7m-3-3h6"/>';
ic.demo=ic.play;
const menu={demo:'子网总览',creator:'共创工作区',jury:'子网验证台',overview:'投放总览',creatives:'广告素材',channels:'投放渠道',bills:'费用账单',flow:'试投现场'};
const labels={review:'待审核',running:'模拟投放中',paused:'已暂停',capped:'已达上限',closed:'已结算'};
const routes=['合作平台','个人推广'];
let guided=null;
const key='adnet-sport-v3';
let list=[Campaign.sample()],at=0,focus=0;
try{const keep=JSON.parse(sessionStorage.getItem(key));if(keep?.list?.length&&keep.list[keep.at]){list=keep.list;at=keep.at;}}catch{}
let c=list[at],r=Campaign.report(c);
let page=Object.hasOwn(menu,location.hash.slice(1))?location.hash.slice(1):'demo';
const btn=(action,caption,css='',idx='')=>`<button type="button" class="${css}" data-act="${action}" data-index="${idx}">${caption}</button>`;
const go=(target,name)=>btn('nav',name+icon('arrow'),'text',target);
const modal=$('modal');
$('menu').innerHTML=Object.keys(menu).filter(p=>p!=='flow').map(p=>btn('nav',icon(p)+menu[p],'',p)).join('');
$('links').innerHTML=[['lab','lab.html','模型实验室'],['book','proposal.html','机制提案'],['deck','deck/AdNet-AI.pdf','路演材料'],['launch','https://github.com/tothink-tik/adnet-ai','GitHub']].map(([k,url,l])=>`<a href="${url}">${icon(k)}${l}</a>`).join('');
$('export').innerHTML=icon('export')+'导出报表';$('create').innerHTML=icon('plus')+'新建广告';
let timer;
function notify(message){clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3500);}
function save(){try{sessionStorage.setItem(key,JSON.stringify({list,at}));}catch{notify('浏览器存储空间不足，当前操作只在本页保留。');}}
function open(content,kind=''){modal.className=kind;modal.innerHTML=btn('dismiss',icon('close')+'<span class="sr">关闭</span>','dismiss')+content;
 if(!modal.open)modal.showModal();modal.scrollTop=0;}
const reviewPages=['creative','distribution','bonus'];
let reviewMode=reviewPages.indexOf(location.hash.slice(1));
function nav(to){
 reviewMode=reviewPages.indexOf(to);
 page=Object.hasOwn(menu,to)?to:'demo';
 const target=reviewMode>=0?to:page;
 if(location.hash!=='#'+target){
   if(location.protocol!=='file:')history.replaceState(null,'','#'+target);
   else location.hash=target;
 }
 paint();window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>{const deep=location.hash.match(/^#flow-([1-7])$/);if(deep)guide.reset(+deep[1]-1);nav(deep?'flow':location.hash.slice(1));});
const table=(heads,rows)=>`<div class="tbl"><table><thead><tr>${heads.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map((t,i)=>'<td data-h="'+heads[i]+'">'+t+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
function img(ad){
 const url=ad.image||'';return /^(assets\/\w+\.webp|data:image\/(?:jpeg|webp|png);base64,)/.test(url)?`<img src="${esc(url)}" alt="${esc(ad.direction)}广告">`:`<div class="typecover cv${ad.k}"><span>${esc(c.brand)}</span></div>`;
}
const label=()=>`<span class="state st-${c.state}">${labels[c.state]}</span>`;
function adBlock(ad,trial=false){
 if(!ad)return '<div class="panel empty">该方向候选已用完，等待重新征集。</div>';
 const k=ad.k;
 return `<div class="poster">${img(ad)}<div class="posttop"><span>广告</span>${esc(c.brand)}</div>
 <div class="copy"><small>${esc(c.product)}</small><h2>${esc(ad.title)}</h2>
 ${trial?btn('shop','查看商品 '+icon('arrow'),'white',k):btn('preview','体验广告 '+icon('arrow'),'white',k)}</div>
 ${trial?'':'<div class="switches">'+r.ads.map((a,i)=>a?btn('slide',a.id,i===k?'selected':'',i):'').join('')+'</div>'}</div>`;
}
const stat=(label,value,line)=>`<div class="stat"><small>${label}</small><b>${value}</b><span>${line}</span></div>`;
function tools(){
 if(c.state==='review')return go('creatives','审核候选稿');
 if(c.state==='running')return btn('pause',icon('pause')+'暂停')+btn('play','模拟下一批','primary');
 if(c.state==='paused')return btn('start',icon('play')+'继续投放','primary');
 if(c.state==='capped')return go('bills','查看结算');
 return btn('create',icon('plus')+'再投一场','primary');
}
function reportRows(){
 return table(['广告创意','有效观看','点击','净首购','分摊广告费','详情'],r.byAsset.map((row,k)=>{
 const a=r.ads[k];return [
   a?`<div class="thumb">${img(a)}<span><b>${esc(a.title)}</b><small>${a.id}　${a.direction}</small></span></div>`:'待补稿',
   num(row.qty[0]),num(row.qty[1]),num(row.qty[2]),cash(row.fee),a?btn('preview','试播','text',k):'—'
 ];}));
}
function overview(){
 const p=r.net/(c.budget*100)*100,end=c.state==='closed';
 const selected=r.ads[focus]||r.ads.find(Boolean);
 const box=`<article class="panel summary"><div class="line"><h2>活动预算</h2>${go('bills','账单')}</div>
 <div class="spend">${cash(r.net)} <span>/ ${cash(c.budget*100)}</span></div>
 <div class="track"><i style="width:${p}%"></i></div>
 <div class="line muted"><span>${end?'实际使用':'已使用'} ${p.toFixed(1)}%</span><span>余额 ${cash(r.unused+r.returned)}</span></div>
 <div class="facts"><div><small>投放目标</small><b>${esc(c.goal)}</b></div><div><small>当前渠道</small><b>${routes.filter((_,i)=>c.channels[i]).join(' + ')}</b></div>
 <div><small>商品售价</small><b>${cash(c.price*100)}</b></div><div><small>单客贡献毛利</small><b>${cash(c.margin*100)}</b></div></div>
 <div class="line"><span class="muted">模拟批次 ${c.round}</span>${tools()}</div></article>`;
 return `<div class="hero">${adBlock(selected)}${box}</div>
 <div class="tourstrip"><div><span>ADNET</span> 哪一版跑鞋广告能入选？让矿工交卷，验证者复算。</div>${btn('nav','进入子网评判'+icon('arrow'),'loud','jury')}</div>
 <div class="panel strip">
 ${stat('有效观看',num(r.qty[0]),'原始播放 '+num(r.raw)+' 次')}
 ${stat('有效点击',num(r.qty[1]),'已核对落地事件')}
 ${stat('归因净首购',num(r.qty[2])+' 单','已扣除无效订单')}
 ${stat('预计新增顾客',num(r.added)+' 人','对照组模拟估算')}
 ${stat('新增获客成本',cash(r.cpa),r.added?'回本需新增 '+r.minimum+' 人':'等待有效成交')}
 </div>
 <article class="panel"><div class="line"><h2>广告表现</h2>${go('creatives','管理素材')}</div>${reportRows()}</article>
 ${c.preset?'<div class="panel line"><div><h2>谁在为这些广告买单？</h2><small>从核验订单中找出下一轮值得测试的卖点。</small></div>'+btn('profiles','打开画像演示 '+icon('arrow'),'outline')+'</div>':''}
 <div class="hint">${!c.rows.length?'先审核创意，再选择渠道并启动模拟投放。':r.contribution<0?'新增毛利尚未覆盖广告费。建议先暂停，核对渠道和首购质量。':'当前模拟新增毛利已覆盖广告费，扩大投放前仍需独立复测。'}${go('channels','查看渠道')}</div>`;
}
function creatives(){
 const b=AdNet.shortlist(c.choices),open=c.state==='review';
 const selected=r.ads.filter(a=>a?.approved).length;
 const info=`<article class="panel brief"><div class="line"><h2>${esc(c.product)}</h2><b>已选 ${selected} / 3　已看 ${b.opened.length} / 6</b></div><p>${esc(c.brief)}</p>
 <div class="hint">${open?'仅开放匿名摘要。通过的创意保留，拒绝后只补选对应方向。全部获选后确认模拟授权。':'已授权试投。点击“体验广告”，可模拟观看、访问商品、下单与退款。'}</div></article>`;
 const cards=r.ads.map((a,k)=>a?`<div class="card"><div class="frame">${img(a)}<span>${a.id}　${a.direction}</span></div>
 <div class="inner"><h3>${esc(a.title)}</h3><p>${esc(a.line)}</p><div class="line">${open&&!a.approved?btn('reject','拒绝并补选','',a.id)+btn('accept','通过','primary',a.id):'<small>'+(open?'已保留':'已授权')+'</small>'+btn('preview','体验广告','outline',k)}</div></div></div>`:'<div class="panel">该方向已看完两稿。暂缓本次投放，请重新征集。</div>').join('');
 return info+'<div class="cards">'+cards+'</div>'+ (open?
    '<div class="line bottom">'+(b.ready?btn('grant','确认试投授权，选择渠道','primary'):!b.pending.length?btn('recruit','重新征集（清空本次模拟选择）'):'<span>请继续审核剩余候选。</span>')+'</div>':
    '<article class="panel"><div class="line"><h2>为什么推荐这条广告？</h2>'+btn('why','查看依据','outline')+'</div><p>'+(c.preset?'模型按场景预测每条素材的净首购率，验证者复算表现，决定下一轮谁的预测有更大影响。':'这个商品缺少历史标签，初版在三个创意方向之间均分探索机会，不套用跑鞋场景的预测。')+'</p></article>');
}
function channelsView(){
 const locked=['closed','capped'].includes(c.state);
 const channelRows=routes.map((n,i)=>{let d=r.byChannel[i];return `<label class="route"><input type="checkbox" name="dist" ${locked?'disabled':''} ${c.channels[i]?'checked':''}><b>${n}</b><small>${i?'推广者的商品分享卡，使用同一签发方的链接':'合作媒体的信息流广告位，按有效事件分成'}</small></label>`;}).join('');
 return `<section class="panel"><div class="line"><h2>选择广告展示位置</h2>${locked?'':btn('routes','保存渠道','primary')}</div><div class="routes">${channelRows}</div>
 <p>修改只影响下一批，历史核验量不变，分账以结算时的总贡献为准。两种渠道都要提交可复查的播放、点击和成交记录。</p></section>
 <article class="panel"><div class="line"><h2>投放进度</h2>${c.state==='paused'&&c.round===0?btn('start','启动模拟投放','primary'):tools()}</div>
 <p>每点一次“模拟下一批”，生成一批模拟事件。模拟投放不会自动消耗预算。</p>
 ${table(['渠道','原始播放','有效观看','有效点击','净首购','广告费用','渠道所得'],routes.map((t,i)=>{const a=r.byChannel[i];return[t,a.raw,...a.qty.map(num),cash(a.fee),cash(a.earned)];}))}
 </article><article class="panel"><div class="line"><h2>按素材对账</h2>${go('bills','看费用明细')}</div>${reportRows()}</article>`;
}
function billsView(){
 const cols=['观看费','点击费','成交费'];
 const active=c.state!=='closed';
 const delta=r.contribution;
 return `<div class="panel strip four">${stat('广告主净支出',cash(r.net),'按已核验结果计费')+stat('渠道所得',cash(r.channel),'平台与个人合计')+stat('开发者奖池净额',cash(r.dev-r.returned),'已返还 '+cash(r.returned))+stat('平台服务费',cash(r.ops),'尚未扣除运营成本')}</div>
 <article class="panel"><div class="line"><h2>费用如何计算</h2>${r.rows.length&&active?btn('close','结束并模拟结算','outline'):label()}</div>
 ${table(['计费项目','预算占比','预算上限','目标量','核验量','应付金额','渠道比例'],cols.map((x,i)=>[x,c.weights[i]+'%',cash(r.caps[i]),num(c.targets[i]),num(r.qty[i]),cash(r.cost[i]),[50,50,25][i]+'%']))}
 <p>每池应付金额按核验量占目标量的比例计算，上限为该池预算。渠道分成和开发者奖励都从这笔费用中支付。</p></article>
 <article class="panel"><div class="line"><h2>开发者奖池</h2><span>核验广告费 × 30%</span></div>
 <div class="awards">${['共创通过','首批授权',c.expired?'到期已返还':c.paid?'复测已分配':'效果奖暂存'].map((t,i)=>`<div><b>${[1,9,90][i]}%</b><span>${t}</span><strong>${cash(r.tiers[i])}</strong></div>`).join('')}</div>
 <div class="line"><p>效果奖需独立复测。到期没有合格团队时，按约退回广告主。</p>${c.state==='closed'&&!c.expired&&!c.paid?btn('refund','模拟到期返还','outline'):''}</div></article>
 ${c.insight?'<article class="panel"><div class="line"><h2>付费用户画像</h2><b>授权样本 '+c.insight.n+' 人</b></div>'+table(['首触达广告','独立触达','净首购','可用样本'],c.insight.groups.map(g=>[g.id,g.reach,g.orders,g.n??'样本不足']))+(c.insight.brief?'<p>'+esc(c.insight.brief)+'</p>'+btn('brief','生成下一轮共创需求','primary'):'')+'</article>':''}
 ${c.grants?'<article class="panel"><h2>六组开发者明细</h2>'+table(['团队','共创奖','授权奖','效果奖','合计'],c.grants.map(g=>[g.id,...g.amounts.map(cash),cash(g.sum)]))+'</article>':''}
 <article class="panel"><div class="line"><h2>这笔投放回本了吗？</h2><b class="${delta<0?'red':'mint'}">${cash(delta)}</b></div>
 <p>模拟新增 ${r.added} 位 × 单客贡献毛利 ${cash(c.margin*100)}，扣除广告费 ${cash(r.net)}。本次至少需要 ${r.minimum} 位新增顾客才能回本。</p>
 <a class="text" href="lab.html#settle">试算一位用户看多条广告的分账 ${icon('arrow')}</a></article>`;
}
const guide=createGuide({getCampaign:()=>c,esc,icon,cash,table,img,notify,
  preview:(ad,commit)=>{
   guided={ad,commit};previewAd=ad.k;duration=0;clicked=false;purchased=false;refunded=false;demo();
  },
  saveRun:(z,again=false)=>{
   studio.settled(z);const run=z.campaign;run.grants=z.grants;run.held=z.held;run.name+=' '+(list.length+1);
   list.push(run);at=list.length-1;focus=0;save();if(again){paint();create(run.insight.brief);return;}nav('bills');notify('已保存这场模拟的汇总结果。可导出报表核对。');
  }
});
const boot=location.hash.match(/^#flow-([1-7])$/);
const studio=createStudio({esc,icon,cash,img,nav,notify,enroll:(...args)=>jury.attach(...args)});
const jury=makeJury({esc,icon,table,img,notify,cash,studio,nav,apply:(choices,report,rounds,works)=>{at=0;c=list[at];save();guide.judged(choices,report,rounds,works);nav('flow');}});
studio.resume();
const story=mechanismStory({cash,icon,nav,notify});
if(boot){page='flow';guide.reset(+boot[1]-1);}
$('tour').innerHTML=icon('play')+'模拟一场投放';
function theme(dark){
 document.documentElement.dataset.theme=dark?'dark':'light';
 $('mood').title=dark?'切换至日间主题':'切换至夜间主题';
 $('mood').innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+(dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>':'<path d="M21 14A9 9 0 1 1 10 3a7 7 0 0 0 11 11Z"/>')+'</svg>';
 try{sessionStorage.setItem('adnet-theme',dark?'dark':'light');}catch{}
}
try{theme(sessionStorage.getItem('adnet-theme')==='dark');}catch{theme(false);}
function paint(){
 $('story').hidden=page!=='demo';document.body.dataset.page=page;
 const place=page==='demo'?(reviewPages[reviewMode]||'demo'):page;
 document.body.dataset.place=place;
 document.querySelectorAll('.subnav a').forEach(el=>{
   if(el.dataset.place.split(' ').includes(place))el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');
 });
 if(page==='demo'){story.select(reviewMode);return;}
 c=list[at];r=Campaign.report(c);
 const maker=page==='creator';
 if((maker||page==='jury')&&at!==0){at=0;c=list[0];r=Campaign.report(c);save();}
 $('brandName').textContent=maker?'共创者 01':c.brand;$('brandMark').textContent=maker?'01':Array.from(c.brand)[0];
 $('role').textContent=maker?'独立创作者':page==='jury'?'评审与验证':'广告主工作区';
 $('create').hidden=maker||page==='jury';
 $('tag').textContent='广告活动';
 document.body.dataset.page=page;
 $('export').hidden=maker||page==='flow'||page==='jury';
 $('campaigns').disabled=maker||page==='jury';
 $('tour').classList.toggle('active',page==='flow');
 $('campaigns').innerHTML=list.map((n,i)=>`<option value="${i}" ${at===i?'selected':''}>${esc(n.name)}</option>`).join('');
 document.querySelectorAll('#menu button').forEach(x=>x.classList.toggle('active',page===x.dataset.index));
 $('titleBar').innerHTML=`<div class="headline"><h1>${menu[page]}</h1>${maker?'<span class="chip">创作者 01</span>':page==='jury'?'<span class="chip">匿名评审 · 模拟批次</span>':page==='flow'?'<span class="chip">互动演示</span>':label()}</div><small>${c.preset?'模拟项目　 /　':''}${esc(c.brand)}　/　${esc(c.product)}</small>`;
 $('content').innerHTML=({creator:studio.render,overview,creatives,channels:channelsView,bills:billsView,flow:guide.render,jury:jury.render})[page]();
}
$('campaigns').onchange=e=>{at=Number(e.target.value);focus=0;save();nav('overview');};
function field(name,label,val,type='text',more=''){
 return `<label>${label}<input required name="${name}" type="${type}" value="${esc(val)}" ${more|| (type==='number'?'min="1" max="1000000" step="1"':'maxlength="52"')}></label>`;
}
function create(brief=''){
 const pairs=[['brand','广告主或品牌',c.brand],['name','活动名称',''],['product','商品名称',''],['headline','广告主标题',''],['price','售价（元）',399,'number'],['margin','单客贡献毛利（元）',100,'number'],['budget','总预算（元）',4000,'number']];
 open(`<form id="newAd"><h2>新建广告活动</h2><p>填写一份商品需求，审核三个创意方向后再开始模拟投放。</p>
 <div class="fields">${pairs.map(p=>field(...p)).join('')}<label>投放目标<select name="goal" id="goal"><option>净首购</option><option>商品访问</option><option>品牌曝光</option></select></label></div>
 <label>创意需求<textarea id="brief" name="brief" rows="2" maxlength="180" required placeholder="希望面向哪些顾客，强调哪些卖点？"></textarea></label>
 <label>商品图（可选，仅限本次浏览会话）<input type="file" name="image" accept="image/png,image/jpeg,image/webp"></label>
 <div class="minihead">三项预算比例与目标量</div>
 <div class="three">${['观看','点击','成交'].map((n,i)=>field('w'+i,n+'占比 %',[10,20,70][i],'number','min="0" max="100" step="1"')+field('t'+i,'目标'+n,[1000,200,70][i],'number')).map(q=>'<div>'+q+'</div>').join('')}</div>
 <p class="error" role="alert" id="newError"></p><div class="line bottom">${btn('dismiss','取消')}<button class="primary" type="submit">创建活动，审核广告</button></div></form>`,'large');
 if(brief){const f=$('newAd').elements;for(const n of ['product','brand','price','margin','budget','goal','headline'])f[n].value=c[n];f.name.value=(c.product+' · 新一轮共创').slice(0,52);f.brief.value=brief;if(c.preset)f.headline.value='迈向你的下一公里';c.weights.forEach((v,i)=>{f['w'+i].value=v;f['t'+i].value=c.targets[i];});}
 $('goal').onchange=()=>{const ratios=[[10,20,70],[15,65,20],[70,20,10]][$('goal').selectedIndex];ratios.forEach((x,i)=>$('newAd').elements['w'+i].value=x);};
 $('newAd').onsubmit=async e=>{
   e.preventDefault();const form=e.currentTarget,f=new FormData(form),values=Object.fromEntries(f);
   e.submitter.disabled=true;
   try{
     for(const n of ['price','margin','budget'])values[n]=Number(values[n]);
     const image=values.image;values.image=brief?c.image:'';
     if(image.size){
       if(image.size>1800000||!['image/jpeg','image/webp','image/png'].includes(image.type))throw Error('请选择 1.8 MB 以内的 JPG、PNG 或 WebP 文件。');
       const url=await new Promise((resolve,reject)=>{const fr=new FileReader();fr.onload=()=>resolve(fr.result);fr.onerror=()=>reject(Error('无法读取图片。'));fr.readAsDataURL(image);});
       const preview=new Image();preview.src=url;await preview.decode();values.image=url;
     }
     values.weights=[0,1,2].map(i=>Number(values['w'+i]));values.targets=[0,1,2].map(i=>Number(values['t'+i]));
     if(!values.headline.trim())throw Error('请填写广告标题。');
     const next=Campaign.fresh(values);
     list.push(next);at=list.length-1;focus=0;save();modal.close();nav('creatives');notify('活动已创建。以下是本地模板生成的候选稿。');
   }catch(err){$('newError').textContent=err.message;e.submitter.disabled=false;}
 };
}
let previewAd=0,duration=0,clicked=false,purchased=false,refunded=false;
function demo(k=previewAd){
 const ad=guided?.ad||r.ads[k];const view=duration>=9;
 open(`<h2>消费者视角</h2><p>${guided?'选好观看时长后，可以把本次体验记入演示样本。':'这次预览不会计入广告主的投放账单。'}</p>${adBlock(ad,true)}
 <div class="line minihead"><b>模拟观看 ${duration} / 30 秒</b><span>${view?'可计 1 份':'尚未达标'}</span></div>
 <div class="track"><i style="width:${duration/30*100}%"></i></div>
 <div class="group">${[9,18,30].map(n=>btn('watch',n===30?'完整观看':'看到 '+n+' 秒','',n)).join('')}</div>
 <p>已看区间去重。当前得分 ${view?point(duration,30).toFixed(0):0}，在一条单独达标的创意上最多计 1 份。${clicked?'已有 1 次点击。':''}${purchased?(refunded?'订单已退款。':'已模拟首购。'):''}</p>${guided?btn('include','将本次体验用于审计','primary'):''}`,'previewer');
}
function shop(){
 const ad=guided?.ad||r.ads[previewAd];clicked=true;
 open(`<h2>商品落地页预览</h2><p>本地模拟，不会向任何商家发送订单。</p><div class="prodimage">${img(ad)}</div>
 <p>${esc(c.brand)}　/　${ad.id}</p><h2>${esc(c.product)}</h2><p>${esc(ad.line)}</p>
 <div class="line bottom"><b class="price">${cash(c.price*100)}</b>${!purchased?btn('order','模拟下单','primary'):refunded?'<b>已退款</b>':btn('revoke','模拟全额退款')}</div>
 <div class="hint">${purchased?(refunded?'全额退款，净首购恢复为 0。':'模拟首购 1 笔。假设售后期已过且订单核验通过。'):'广告点击已确认 1 次，同一账号再次点击不会重复计数。'}</div><div class="line">${btn('back','返回广告预览','text')}${guided?btn('include','将本次体验用于审计','primary'):''}</div>`,'previewer');
}
function why(){
 const rows=c.preset&&AdNet.shortlist(c.choices).ready?[0,1,2].map(i=>{
   const v=AdNet.evaluate({scene:i,assets:r.ads.map(x=>x.id)});
   return [v.request.scene,...v.estimates.map(x=>(100*x.p).toFixed(2)+'%'),v.chosen];
 }):null;
 open('<h2>广告是怎样被选中的？</h2>'+(rows?'<p>三个模型对同一个广告位提交预测。验证者用售后结果复算预测误差，按模型相对基线的改进程度加权，得到各条广告的模拟净首购率。</p>'+
 table(['展示场景','缓震','透气','抓地','推荐版本'],rows)+'<p>上表是场景匹配演示。账单使用单独的模拟投放批次，模型概率不会直接计费。</p>':'<p>新商品还没有可核验的历史订单。先等量试投，再按结果决定后续分配，当前不使用其他商品的模型结果。</p>')+
 '<a class="primary" href="lab.html#score">进入模型实验室</a>');
}
function exportData(){
 const safe=v=>{const t=String(v);return '"'+(/^[\s]*[=@+\-]/.test(t)?"'":"")+t.replaceAll('"','""')+'"';};
 const rows=[['AdNet AI 模拟投放报表','广告主','商品','活动','状态'],['当前活动',c.brand,c.product,c.name,labels[c.state]],
  ['单位','人民币元'],['预算','广告费用','未用预算','已退回','净支出','渠道所得','开发者净额','平台服务费'],
  [c.budget,r.bill/100,r.unused/100,r.returned/100,r.net/100,r.channel/100,(r.dev-r.returned)/100,r.ops/100],
  ['类型','观看','点击','成交'],['目标量',...c.targets],['核验量',...r.qty],['预算权重（%）',...c.weights],['核验费用',...r.cost.map(x=>x/100)],
  ['共创奖励','首批奖励','暂存效果奖','模拟新增人数'],[r.tiers[0]/100,r.tiers[1]/100,(c.paid?0:r.tiers[2]-r.returned)/100,r.added],
  ['批次','渠道','素材','原始播放','有效观看','点击','净首购','分摊费用','渠道所得'],
  ...r.rows.map(x=>[x.round,routes[x.ch],r.ads[x.k]?.id,x.raw,...x.qty,x.fee/100,x.earned/100])];
 if(c.control!==undefined)rows.push(['无广告对照组首购',c.control],['新增贡献毛利减净支出',r.contribution/100]);
 if(c.grants)rows.push(['开发者','共创','授权','效果奖','合计'],...c.grants.map(g=>[g.id,...g.amounts.map(x=>x/100),g.sum/100]));
 if(c.insight)rows.push(['画像授权样本总数',c.insight.n],['首触达版本','独立触达','净首购','授权样本'],...c.insight.groups.map(g=>[g.id,g.reach,g.orders,g.n??'样本不足']));
 const u=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=u;a.download='AdNet-AI-report-'+(at+1)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),3000);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,i=b.dataset.index;
 try{
   switch(a){
    case 'nav':nav(i);return;
    case 'profiles':guide.reset(6);nav('flow');return;
    case 'create':create();return;
    case 'brief':create(c.insight.brief);return;
    case 'dismiss':modal.close();return;
    case 'slide':focus=+i;paint();return;
    case 'theme':theme(document.documentElement.dataset.theme!=='dark');return;
    case 'include':if(!duration){demo();modal.querySelector('p').textContent='请先选择观看时长，再用于审计。';return;}modal.close();guided.commit(duration,refunded?'refund':purchased?'paid':clicked?'click':'view');guided=null;return;
    case 'preview':guided=null;previewAd=+i;duration=0;clicked=false;purchased=false;refunded=false;demo();return;
    case 'watch':duration=Math.max(+i,duration);demo();return;
    case 'shop':shop();return;
    case 'order':purchased=true;shop();return;
    case 'revoke':refunded=true;shop();return;
    case 'back':demo();return;
    case 'export':exportData();return;
    case 'why':why();return;
    case 'accept':case 'reject':Campaign.choose(c,i,a==='accept');notify(a==='accept'?'已保留 '+i:'本次仅补选 '+i[0]+' 方向。');break;
    case 'recruit':c.choices={};break;
    case 'grant':Campaign.start(c);Campaign.pause(c);save();nav('channels');notify('已确认三份模拟授权。请核对投放渠道。');return;
    case 'routes':Campaign.channels(c,[...document.querySelectorAll('[name=dist]')].map(x=>x.checked));notify('渠道已保存，下一批生效。');break;
    case 'start':case 'play':{
      const boxes=[...document.querySelectorAll('[name=dist]')];if(boxes.length)Campaign.channels(c,boxes.map(x=>x.checked));
      if(a==='start')Campaign.start(c);Campaign.play(c);notify(c.state==='capped'?'已达投放上限。':'模拟结果已更新。');break;
    }
    case 'pause':Campaign.pause(c);notify('已暂停投放。');break;
    case 'close':open('<h2>结束这场模拟活动？</h2><p>已有报表将保留。结算后无法继续投放，可模拟效果奖到期返还。</p><div class="line">'+btn('dismiss','返回')+btn('finish','确认结算','primary')+'</div>');return;
    case 'finish':Campaign.close(c);modal.close();notify('模拟账单已确认。');break;
    case 'refund':Campaign.expire(c);c.held=0;notify('已模拟到期返还，净支出已更新。');break;
   }
   save();paint();
 }catch(err){notify(err.message);}
});
paint();
})();
