'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const assets=['A1','B2','C1'], photos=['cushion','breeze','grip'];
 const example=[7,2,1.5,3.2,5.5,1.4,2.8,2,4.7], percent=p=>(p*100).toFixed(2)+'%';
 let seed=731,scene=1,submitted=null,report,dirty=false;
 const src=i=>'assets/'+photos[i]+'.webp';
 $('inputs').innerHTML='<span>场景</span>'+assets.map((a,i)=>'<span>'+a+' '+AdNet.styles[i]+'</span>').join('')+
 AdNet.scenes.map((name,s)=>'<b>'+name+'</b>'+assets.map((a,i)=>'<input type="number" id="p'+(s*3+i)+'" required aria-label="'+name+' '+a+' '+AdNet.styles[i]+' 净首购率百分数" value="'+example[s*3+i]+'" step="any" min="0" max="100" inputmode="decimal" autocomplete="off">').join('')).join('');
 const fields=[...$('inputs').querySelectorAll('input')];
 function inform(msg,isGood=false){
   $('hint').textContent=msg;$('hint').classList.toggle('highlight',isGood);
 }
 function changed(){
   dirty=true;
   const n=fields.filter(f=>f.validity.valid).length;
   inform(n<9?'答题覆盖 '+n+'/9。请把每格填为 0 到 100 之间的数。':'已修改。再次提交后，右侧成绩才会更新。');
   $('save').disabled=true;
 }
 function set(v){fields.forEach((f,i)=>f.value=v[i]??'');changed();}
 $('entry').addEventListener('input',changed);
 $('example').onclick=()=>set(example);
 $('flat').onclick=()=>set(Array(9).fill(5));
 $('blank').onclick=()=>{set([]);fields[0].focus()};
 function run(){
   report=AdNet.evaluate({scene,mode:'normal',custom:submitted,seed,assets});
   $('batch').textContent='跃迹 R1　 /　 题批 '+report.task.batch;
   const sorted=report.models.slice().sort((a,b)=>a.loss-b.loss);
   const bar=m=>'<div class="grade'+(m.id==='M04'?' me':'')+'"><span><small>'+m.id+'　</small>'+(m.id==='M04'?'你的预测':m.model)+'</span><span>'+m.loss.toFixed(7)+'</span><i><u style="width:'+percent(m.weight)+'"></u></i><b>'+percent(m.weight)+'</b></div>';
   $('scoreboard').innerHTML='<div class="grade titles"><span>按误差排名</span><span>Brier 误差</span><span>推荐权重</span><span>占比</span></div>'+
      sorted.map(bar).join('')+'<p class="base">基线误差 '+report.baseline.toFixed(7)+'　 /　 '+(report.state==='frozen'?'复算冲突，本轮冻结':'两种算法结果一致，误差越小越好')+'</p>';
   if(report.state!=='ready'){$('picks').textContent=report.state==='frozen'?'本轮冻结，暂停更新。':'没有模型优于基线，保留商家原版。';return;}
   const i=assets.indexOf(report.chosen);
   $('picks').innerHTML='<img alt="'+AdNet.styles[i]+'版跑鞋广告" src="'+src(i)+'"><div><strong>推荐 '+report.chosen+' '+AdNet.styles[i]+'　<b>'+percent(report.estimates[i].p)+'</b></strong><p>'+report.estimates.map((e,k)=>AdNet.styles[k]+' '+percent(e.p)).join('　')+'</p></div>';
   if(submitted&&!dirty){
     const me=report.models[3],rank=sorted.filter(m=>m.loss<me.loss).length+1;
     const msg='本轮第 '+rank+' 名，'+(me.weight>0?'你的推荐权重为 '+percent(me.weight)+'。':'未优于基线，推荐权重为 0。');
     inform(msg,true);
   }
 }
 $('scenes').innerHTML=AdNet.scenes.map((s,i)=>'<button data-i="'+i+'">'+s+'</button>').join('');
 function pick(i){
   scene=i;[...$('scenes').children].forEach((e,k)=>e.setAttribute('aria-pressed',String(i===k)));
   run();
 }
 $('scenes').onclick=e=>{if(e.target.matches('[data-i]'))pick(Number(e.target.dataset.i))};
 $('entry').onsubmit=e=>{
   e.preventDefault();if(!$('entry').reportValidity())return;
   submitted=fields.map(f=>f.valueAsNumber/100);
   dirty=false;$('save').disabled=false;run();$('submit').textContent='重新提交预测';
   if(matchMedia('(max-width:880px)').matches) $('hint').scrollIntoView({block:'start'});
 };
 $('fresh').onclick=()=>{
   seed=seed%999999+1;
   if(dirty){submitted=null;inform('已换样本。提交后才会加入本轮。');$('submit').textContent='提交预测，加入本轮'}
   else if(!submitted)inform('已更换训练集与留出集。提交你的预测试试。');
   run();
 };
 $('reset').onclick=()=>{
   seed=731;submitted=null;set(example);dirty=false;$('save').disabled=false;
   inform('先试试预填的九个值，再修改其中一项。');$('submit').textContent='提交预测，加入本轮';pick(1);
 };
 $('save').onclick=()=>{
   if(dirty)return;
   const a=document.createElement('a');
   a.download='AdNet-'+report.task.batch+'-'+report.task.scenes[scene]+'.json';
   const data={format:'adnet.challenge.v1',simulation:true,inputs:{scene,mode:'normal',seed,assets,custom:submitted},report};
   const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
   a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 pick(scene);
})();
