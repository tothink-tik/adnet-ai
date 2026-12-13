'use strict';
const legacy=require('./baseline.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {audit,point,total,budget}=require('../src/ledger.js');
const test=(n,x={})=>({...legacy.examples(0)[0],id:'事件'+n,ticket:'T'+n,play:'P'+n,clock:n*50,ad:'ABC'[n%3],channel:['平台','个人甲','个人乙'][n%3],
 duration:30,from:0,to:30,merchant:'商家甲',sku:'耳机',canon:'母版'+n,reviewed:true,authorized:true,visible:true,licensed:true,
 clickOK:true,payOK:true,mature:true,linkOK:true,link:'T0',first:true,orderSku:'耳机',orderOwner:'甲',originalOwner:'甲',refundOK:true,refundMatches:true,...x});
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
const table=[['编号','合成输入','对比项','V0.6','提案参考算法','核对']];
function compare(title,events,unit,measure,expected,after){
 const a=legacy.settle(legacy.DEFAULT,events,'pass'),v=a.pools.map(p=>p.qty),b=audit(events);
 const x=measure(a.rows,v),y=measure(b.rows,b.qty);
 close(x,expected);close(y,after);
 table.push([table.length,title,unit,+x.toFixed(6),+y.toFixed(6),'相符']);
}
const views=(r,q)=>q[0],sales=(r,q)=>q[2],clicks=(r,q)=>q[1],onlyA=r=>r[0].q[0];
compare('30秒只看1秒',[test(0,{to:1})],'可计观看份',views,1,0);
compare('同次接力三账号均申报全片',[0,1,2].map((i)=>test(i,{u:'甲乙丙'[i],owner:'甲乙丙'[i],ad:'A',canon:'同片',relay:true,play:'同播'})),'可计观看份上限',views,3,1);
compare('耳机点击后只买音箱',[test(0,{click:true}),test(1,{order:'O',orderSku:'音箱',sku:'音箱',ad:'C'})],'有效首购数',sales,1,0);
compare('点击91天后才成交',[test(0,{click:true}),test(1,{order:'O',clock:91*86400})],'有效首购数',sales,1,0);
compare('不匹配的买家回传同号退款',[test(0,{click:true,order:'O'}),test(1,{order:'O',refund:true,u:'乙',owner:'乙',orderOwner:'乙',d:'M2',refundMatches:false})],'应保留首购数',sales,0,1);
compare('同一母版换编号重复参加分配',[test(0),test(1),test(2,{canon:'母版1',channel:'个人甲'})],'独立素材A份额',onlyA,1/3,1/2);
compare('授权期已结束',[test(0,{licensed:false})],'可计观看份',views,1,0);
compare('点击缺少落地确认',[test(0,{click:true,clickOK:false})],'可计点击数',clicks,1,0);
compare('未过退款观察期',[test(0,{click:true,order:'O',mature:false})],'可计首购数',sales,1,0);
compare('同一账号两条各看30%',[test(0,{to:9}),test(1,{to:9})],'素材A份额',onlyA,.5,.5);
compare('三人各看同一播放的10秒',[0,1,2].map(i=>test(i,{u:'甲乙丙'[i],owner:'甲乙丙'[i],ad:'A',canon:'同片',play:'同播',relay:true,from:i*10,to:(i+1)*10})),'可计观看份',views,1,1);
compare('三人各自独立完整播放',[0,1,2].map(i=>test(i,{u:'甲乙丙'[i],owner:'甲乙丙'[i],ad:'A',canon:'同片'})),'可计观看份',views,3,3);
compare('同设备同账号完整播放100次',Array.from({length:100},(_,i)=>test(i,{ad:'A',canon:'原版'})),'可计观看份',views,1,1);
compare('额外同号事件重试',[test(0),test(0)],'可计观看份',views,1,1);
compare('授权买家全额退款',[test(0,{click:true,order:'O'}),test(1,{refund:true,order:'O'})],'可计首购数',sales,0,0);
compare('同人看30%、60%、100%三条',[test(0,{to:9}),test(1,{to:18}),test(2)],'素材A份额',onlyA,1/15,1/15);
compare('同一支付只确认一次',[test(0,{click:true,order:'O'}),test(1,{order:'O'})],'可计首购数',sales,1,1);
compare('点击后七天内买同一SKU',[test(0,{click:true}),test(1,{order:'O',clock:7*86400})],'可计首购数',sales,1,1);
const split=audit([test(0,{to:9}),test(1,{canon:'母版0',from:9,to:18}),test(2,{canon:'母版0',from:18})]);
split.rows.forEach((r,i)=>close(r.q[0],[.1,.3,.6][i]));
const full=budget([800,120,20]);assert.equal(full.bill,400000);assert.equal(full.channel,150000);assert.equal(full.ops,130000);assert.deepEqual(full.tiers,[1200,10800,108000]);
for(const [t,p] of [[0,0],[9,10],[18,40],[24,70],[30,100]])close(point(t,30),p);
let checks=0;
for(const base of [1,2,11,99,105,2222,999999,1000000,10000000000])for(const v of [0,1/3,1,800,1000,1001,1e5])for(const c of [0,1,120,200,201])for(const s of [0,1,20,70,71])for(const w of [[10,20,70],[0,0,100],[5,15,80],[100,0,0]]){
 const x=budget([v,c,s],base,[1000,200,70],w);checks++;
 assert.equal(x.bill+x.unused,base);assert.equal(x.channel+x.dev+x.ops,x.bill);assert.equal(total(x.tiers),x.dev);assert.ok(x.ops>=0&&x.unused>=0);
}
const csv='\ufeff'+table.map(r=>r.map(t=>'"'+t+'"').join(',')).join('\r\n')+'\r\n';
const csvFile=path.join(__dirname,'ledger-cases.csv');
if(process.argv.includes('--write'))fs.writeFileSync(csvFile,csv);
else assert.equal(fs.readFileSync(csvFile,'utf8').replace(/\r/g,''),csv.replace(/\r/g,''));
console.log(JSON.stringify({scenarios:table.length-1,changed:table.slice(1).filter(x=>x[3]!==x[4]).length,checks,full}));
