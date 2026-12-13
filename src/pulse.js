'use strict';
(()=>{
 const bell=document.querySelector('#pulseBell');
 if(!bell)return;
 const kinds={task:'共创',review:'评审',model:'模型',reward:'分奖',risk:'异常'};
 const jobs=[
  {kind:'task',label:'共创者',title:'为同一款商品，交出不同创意',detail:'选择一个卖点，提交匿名预览。初审未过可按意见改稿，保留原版记录。',action:'查看征集简报',role:'author',tab:'brief',stat:'03',unit:'创作方向'},
  {kind:'model',label:'矿工',title:'让模型预测哪条广告更有效',detail:'将三份作品与三个场景交叉配对。提交九个净首购概率，与基线模型比较。',action:'进入预测任务',role:'miner',stat:'09',unit:'预测项'},
  {kind:'review',label:'验证者',title:'同一份答卷，独立算两遍',detail:'比对逐条计算和分组计算的误差。模拟验证冲突，观察子网如何冻结权重。',action:'进入复算任务',role:'reviewer',stat:'02',unit:'复算路径'}
 ].map(j=>({...j,href:'#creator'}));
 const examples=[
   {...jobs[0],title:'新一期共创开放投稿',detail:'选择一个创作方向，查看本轮交稿条件。'},
   {kind:'review',title:'两份样稿等待对比',detail:'调整评分，判断改稿是否达到试投门槛。',action:'对比评分',href:'#creative'},
   {...jobs[1],title:'矿工预测任务开放',detail:'三份授权作品已就绪，可提交九项预测。'},
   {...jobs[2],title:'验证者招募中',detail:'尝试复算同一轮预测，检查分歧如何处理。'},
   {kind:'reward',title:'复测奖池开放试算',detail:'首购从 700 单降至 500 单，谁还能分到效果奖？',action:'试算分奖',href:'#bonus'},
   {kind:'risk',title:'流量审计挑战',detail:'跨渠道重播 100 次，检查观看账单会不会变化。',action:'模拟重播',href:'#flow-4'}
 ];
 const store='adnet-pulse-v2';
 let list=[],quiet=false,selected=0,filter='all',sample=3,seq=0,timer,cycle=null,left=0;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 const ok=e=>e&&Object.hasOwn(kinds,e.kind)&&/^#(demo|creator|creative|distribution|bonus|jury|overview|flow-[1-7])$/.test(e.href);
 try{
  const data=JSON.parse(sessionStorage.getItem(store));
  if(Array.isArray(data?.list)){
   list=data.list.filter(ok).slice(0,60);quiet=data.quiet===true;sample=+data.sample||3;
  }
 }catch{}
 function save(){
  try{sessionStorage.setItem(store,JSON.stringify({list,quiet,sample}));}catch{}
 }
 if(!list.length)list=examples.slice(0,3).map((e,i)=>({...e,id:'sample'+i,key:'sample'+i,read:i===2,example:true}));
 const drawer=document.createElement('dialog'),notice=document.createElement('div');
 drawer.id='pulseDrawer';drawer.setAttribute('aria-labelledby','pulseTitle');
 drawer.innerHTML=`<div class="ph-head"><h2 id="pulseTitle">活动收件箱</h2><button data-ph="close" aria-label="关闭收件箱" autofocus>×</button></div>
 <p class="ph-hint">模拟子网 · 只保留本标签页最近 60 条记录</p>
 <div class="ph-opts"><button data-ph="example">＋ 推送一条样例</button><button data-ph="quiet"></button><button data-ph="read">全部已读</button></div>
 <div class="ph-filter" aria-label="筛选动态"></div><div class="ph-scroll"></div>`;
 notice.id='pulseNotice';notice.hidden=true;notice.setAttribute('role','status');
 document.body.append(drawer,notice);
 function t(e){return e.example?'样例':new Date(e.at).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});}
 function row(e,small=false){
  return `<div class="ph-event" data-kind="${e.kind}" data-read="${!!e.read}">
  <button class="ph-open" data-ph="open" data-id="${esc(e.id)}">
   <span class="ph-type">${kinds[e.kind]}</span><span class="ph-copy"><strong>${esc(e.title)}</strong>${small?'':`<span>${esc(e.detail)}</span><b>${esc(e.action||'打开')} ↗</b>`}</span><time>${t(e)}</time>
  </button>${small?'':`<button class="ph-mark" data-ph="mark" data-id="${esc(e.id)}">${e.read?'标未读':'标已读'}</button>`}</div>`;
 }
 function render(){
   const count=list.filter(e=>!e.read).length;
   const dot=bell.querySelector('b');
   dot.hidden=!count;dot.textContent=count;bell.setAttribute('aria-label',`活动收件箱，${count} 条未读`);
   const feed=document.querySelector('#pulseFeed');
   if(feed)feed.innerHTML=list.slice(0,3).map(e=>row(e,true)).join('');
   if(!drawer.open)return;
   const q=drawer.querySelector('[data-ph="quiet"]');
   q.textContent=quiet?'开启弹窗':'静音';q.setAttribute('aria-pressed',String(quiet));
   drawer.querySelector('[data-ph="read"]').disabled=!count;
   drawer.querySelector('.ph-filter').innerHTML=Object.entries({all:'全部',unread:'未读 '+count,...kinds}).map(([k,n])=>`<button data-ph="filter" data-key="${k}" aria-pressed="${k===filter}">${n}</button>`).join('');
   const rows=list.filter(e=>filter==='all'||(filter==='unread'?!e.read:e.kind===filter));
   drawer.querySelector('.ph-scroll').innerHTML=rows.map(e=>row(e)).join('')||'<p class="ph-empty">这里暂时没有动态</p>';
 }
 function job(){
   const j=jobs[selected],target=document.querySelector('#pulseJob');
   if(!target)return;
   target.dataset.kind=j.kind;
   target.innerHTML=`<div class="ph-tabs">${jobs.map((j,i)=>`<button data-ph="job" data-key="${i}" aria-pressed="${i===selected}">${j.label}</button>`).join('')}</div><div class="ph-stat"><strong>${j.stat}</strong>${j.unit}</div>
    <h3>${j.title}</h3><p>${j.detail}</p><button data-ph="join">${j.action}　↗</button>`;
 }
 function mount(){
   const root=document.querySelector('#pulseHub');if(!root)return;
   root.innerHTML=`<div><div class="ph-head"><h2>开放任务</h2><span class="ph-mode">R1　/　模拟批次</span></div><div id="pulseJob"></div></div>
    <div><div class="ph-head"><h2>子网动态</h2><button data-ph="inbox">全部动态　↗</button></div>
    <div class="ph-stream"><div id="pulseFeed"></div><div class="ph-live"><button data-ph="example">＋ 模拟活动推送</button><button data-ph="stream" aria-pressed="false">▷ 连播 3 条样例</button></div></div></div>`;
   stopCycle();job();render();
 }
 function closeToast(){clearTimeout(timer);notice.hidden=true;}
 function push(event){
   if(!ok(event))return;
   const e={...event,at:Date.now(),id:Date.now()+'-'+ ++seq,read:false};
   if(e.key)list=list.filter(x=>x.key!==e.key);
   list=[e,...list].slice(0,60);save();render();
   if(!quiet&&!drawer.open){
     closeToast();
     notice.innerHTML=`<button data-ph="open" data-id="${e.id}"><small>${e.example?'样例':'本地模拟'} · ${kinds[e.kind]}</small><strong>${esc(e.title)}</strong><b>${esc(e.action||'打开')} ↗</b></button><button data-ph="dismiss" aria-label="关闭动态">×</button>`;
     notice.hidden=false;timer=setTimeout(closeToast,4800);
   }
 }

 function simulate(){
   const i=sample++%examples.length;
   filter='all';drawer.querySelector('.ph-scroll').scrollTop=0;
   push({...examples[i],key:'sample'+i,example:true});
 }
 function stopCycle(){
   clearInterval(cycle);cycle=null;left=0;
   const button=document.querySelector('[data-ph=stream]');
   if(button){button.textContent='▷ 连播 3 条样例';button.setAttribute('aria-pressed','false');}
 }
 function stream(){
   if(cycle!==null){stopCycle();closeToast();return;}
   left=3;
   function send(){
      const button=document.querySelector('[data-ph=stream]');
      if(!button||document.hidden){stopCycle();return;}
      simulate();left--;
      if(!left){stopCycle();return;}
      button.textContent='停止连播 · 余 '+left+' 条';button.setAttribute('aria-pressed','true');
   }
   cycle=setInterval(send,5500);send();
 }
 window.addEventListener('hashchange',()=>{stopCycle();closeToast()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCycle()});
 function openInbox(){
  stopCycle();
  closeToast();filter='all';drawer.showModal();render();drawer.querySelector('.ph-scroll').scrollTop=0;
 }
 function go(e){
   closeToast();if(drawer.open)drawer.close();
   e.read=true;save();render();
   const follow=()=>{if(e.href==='#creator')window.dispatchEvent(new CustomEvent('adnet:open-work',{detail:{role:e.role||'author',tab:e.tab}}));};
   if(location.hash===e.href){window.scrollTo(0,0);follow();}
   else{window.addEventListener('hashchange',follow,{once:true});location.hash=e.href;}
 }
 bell.addEventListener('click',openInbox);
 drawer.addEventListener('click',ev=>{if(ev.target===drawer&&ev.clientX<drawer.getBoundingClientRect().left)drawer.close();});
 document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-ph]');if(!b)return;
  const {ph,id,key}=b.dataset,e=list.find(x=>x.id===id);
  switch(ph){
   case 'inbox':return openInbox();
   case 'close':return drawer.close();
   case 'dismiss':return closeToast();
   case 'join':return go(jobs[selected]);
   case 'job':selected=+key;job();document.querySelector('#pulseJob [aria-pressed=true]')?.focus({preventScroll:true});return;
   case 'filter':filter=key;drawer.querySelector('.ph-scroll').scrollTop=0;break;
   case 'open':if(e)go(e);return;
   case 'mark':if(e)e.read=!e.read;break;
   case 'read':list.forEach(e=>e.read=true);break;
   case 'quiet':quiet=!quiet;closeToast();break;
   case 'example':return simulate();
   case 'stream':return stream();
  }
  save();render();
  if(ph==='filter')drawer.querySelector('[aria-pressed=true][data-key]')?.focus({preventScroll:true});
 });
 window.AdPulse={push,mount};
 render();
})();
