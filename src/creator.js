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
 function topBar(){
  return `<div class="crnav"><div class="crtabs">${[['brief','任务广场'],['edit','创作台'],['mine','我的作品'],['income','收益明细']].map(([k,n])=>btn(k,n,k===tab?'sel':'')).join('')}</div><small>R1　/　${cls()}</small></div>`;
 }
 function home(){
  const k=s.k,b=brief[k],started=!!(s.draft||active());
  return `<div class="crstage">
   <div class="crcover"><img src="assets/runner.webp" alt="跃迹 R1 荧光黄跑鞋主视觉">
   <div class="crtxt"><span class="crlive"><i></i>征集中　 /　跃迹运动</span>
   <h2>跃迹 <em>R1</em><br>跑鞋广告共创</h2>
   <div>¥399 日常路跑鞋　 ·　 30 秒信息流</div></div><span class="crindex">01 &nbsp; / &nbsp; RUNNING</span></div>
   <article class="panel crbrief"><div class="line"><h2>选一个创作方向</h2><small>三选一</small></div>
   <div class="crlist">${brief.map(([name,scene],i)=>btn('pick',`<img src="${pic(i)}" alt=""><span><b>${name}</b><small>${scene}</small></span><i>${i===k?icon('check'):''}</i>`,i===k?'sel':'',i)).join('')}</div>
   <p>${b[2]}</p>
   ${btn(started?s.draft?'edit':'mine':'take',(started?s.draft?'继续创作':'查看我的作品':'领取「'+b[0]+'」任务')+icon('arrow'),'primary')}</article>
   </div>
   <article class="panel crmoney"><div class="line"><h2>这次创作能拿到多少？</h2><small>广告费 ¥1,600 × 30%　·　示例奖池</small></div>
    <div class="crsplit">${money.map((n,i)=>`<div><b>${pct[i]}%</b><div><strong>${n}　${cash([480,4320,43200][i])}</strong><small>${['合格创作者均分，改稿只计一次','三个入选方向平分，须有试投授权','按两轮达标后的新增首购贡献分配'][i]}</small></div></div>`).join('')}</div>
    <small>各项为全体共创者共享的金额。每笔分成随核验广告费变化，预测分不直接折现。</small>
   </article>`;
 }
 function start(){
   if(s.draft||active()&&(!active().review||active().review.passed||s.works.length>1))return show(s.draft?'edit':'mine');
   const k=s.k,b=brief[k],v=active();
   const [title,line]=v?rev[k]:b.slice(4,6);
   s.draft={id:'ABC'[k]+(v?'2':'1'),title,line,image:k===1&&!v?'assets/distance.webp':pic(k),parent:v?.digest||null,allow:false};
   show('edit');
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
   if(!w)return empty(active()?'这份作品已经送审':'先挑一个跑鞋卖点',active()?'查看评审进度':'去选任务',active()?'mine':'brief');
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
   if(!w)return s.draft?empty('已保存一份草稿','继续编辑','edit'):empty('还没有作品','领取跑鞋任务','brief');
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
   if(!d)return empty(!w?'先提交一份作品':'评判尚未锁定，暂未产生分成',!w?s.draft?'继续编辑':'去领任务':'查看进度',!w?s.draft?'edit':'brief':'mine');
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
 function render(){return topBar()+({brief:home,edit,mine,income})[tab]();}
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
   s.works.push(w);s.draft=null;show('mine');notify(w.id+' 已送审，源文件保留在本机。');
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
 document.addEventListener('submit',e=>{if(e.target.id==='crForm'){e.preventDefault();handle(submit);}});
 document.addEventListener('input',e=>{
   if(!s.draft||!e.target.closest('#crForm'))return;
   s.draft.title=$('crName').value;s.draft.line=$('crCopy').value;s.draft.allow=$('crRight').checked;
   $('crTitle').textContent=s.draft.title;$('crLine').textContent=s.draft.line;$('crCheck').textContent='';save();
 });
 document.addEventListener('change',e=>{if(e.target.id==='crUpload')handle(()=>upload(e.target.files[0]));});
 function reviewed(w,r){
   if(w?.digest!==active()?.digest||!w)return;
   active().review=r;s.award=s.outcome=null;tab='mine';save();
 }
 function confirmed(work,batch,award,ids){
   const w=active();if(!w||work?.digest!==w.digest)return;
   const grant=award.grants.find(g=>g.id===w.id);if(!grant)return;
   s.award={grant,batch,count:award.grants.length,pool:total(award.tiers),test:ids.includes(w.id)?award.trial.stats.map(x=>x[s.k]):null};
   s.outcome=null;tab='income';save();
 }
 function settled(z){
   const w=active();
   if(!w||z.campaign.works?.[w.id]?.digest!==w.digest||!s.award||z.campaign.authorBatch!==s.award.batch)return;
   s.outcome={...s.award,grant:z.grants.find(x=>x.id===w.id),pool:z.report.dev,held:z.held,
     qty:z.report.ads[s.k].id===w.id?z.report.byAsset[s.k].qty:null,brief:z.campaign.insight.brief};
   tab='income';save();
 }
 function resume(){if(active())enroll(works(),active(),true);}
 return {render,reviewed,confirmed,settled,resume,show};
}
