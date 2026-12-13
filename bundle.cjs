'use strict';
// Pack the checked-out AdNet edition without modifying any source file.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=__dirname;
const output=path.join(root,'AdNet-AI-MVP.html');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const binary=name=>fs.readFileSync(path.join(root,name)).toString('base64');
const encoded=s=>JSON.stringify(s).replaceAll('<','\\u003c');
const icon='data:image/svg+xml;base64,'+binary('assets/mark.svg');
const art=Object.fromEntries(fs.readdirSync(path.join(root,'assets')).filter(x=>x.endsWith('.webp')).map(x=>['assets/'+x,binary('assets/'+x)]));
const pdf=binary('deck/AdNet-AI.pdf');
const prelude=`<script>
window.AdNetOffline=(()=>{
  const objectUrl=(s,type)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))],{type}));
  const images=Object.fromEntries(Object.entries(${encoded(art)}).map(([name,value])=>[name,objectUrl(value,'image/webp')]));
  const image=url=>Object.hasOwn(images,url)?images[url]:url;
  const pdf=objectUrl(${encoded(pdf)},'application/pdf');
  document.documentElement.style.setProperty('--offline-hero','url("'+image('assets/runner.webp')+'")');
  const pptx=objectUrl(${encoded(binary("deck/AdNet-AI.pptx"))},'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  const hero=objectUrl(${encoded(binary("assets/network.png"))},'image/png');
  document.documentElement.style.setProperty('--network-art','url("'+hero+'")');
  return {image,pdf,pptx,hero};
})();
</script>`;

function js(name){
  let t=read(name);
  // Preserve stable filenames in all business data, author digests and saved drafts.
  // Map bundled pictures to local blobs only at the rendering boundary.
  if(name==='src/challenge.js') t=t.replace("i=>'assets/'+photos[i]+'.webp'","i=>parent.AdNetOffline.image('assets/'+photos[i]+'.webp')");
  if(name==='src/creator.js'){
    t=t.replace('src="assets/runner.webp"','src="${AdNetOffline.image("assets/runner.webp")}"')
       .replace('src="${pic(i)}"','src="${AdNetOffline.image(pic(i))}"')
       .replace('src="assets/${n}.webp"','src="${AdNetOffline.image("assets/"+n+".webp")}"');
  }
  if(name==='src/story.js'){
    t=t.replace('src="${photo}"','src="${AdNetOffline.image(photo)}"')
       .replace('src="assets/breeze.webp"','src="${AdNetOffline.image("assets/breeze.webp")}"')
       .replace('>路演稿</a>','>下载 PDF</a>');
  }
  if(name==='src/desk.js'){
    t=t.replace('src="${esc(url)}"','src="${esc(AdNetOffline.image(url))}"')
       .replace("'路演材料'","'下载路演 PDF'").replace("'GitHub'","'GitHub（联网）'");
  }
  if(name==='src/app.js'){
    t=t.replace(/src="(assets\/[^"]+?\.webp)"/g,(_,u)=>`src="'+parent.AdNetOffline.image('${u}')+'"`)
       .replace("if (location.protocol!=='file:' && location.hash!=='#'+next) history.replaceState(null,'','#'+next);","")
       .replace('const first=location.hash.slice(1);','const first=window.initialSection;');
  }
  if(name==='src/round.js'){
    // A portable file has no HTTP server. Reuse the standard single-thread engine.
    t=t.replace(/const local=location\.[^;]+;/,'const local=false;')
       .replace("if(location.protocol!=='file:'&&typeof Worker!=='undefined'&&crypto.subtle)return browser(q);",'');
  }
  if(['src/desk.js','src/story.js','src/jury.js'].includes(name))t=t.replaceAll('location.','caseLocation.');
  return t.replaceAll('</script','<\\/script');
}
function inline(page){
  let h=read(page)
    .replace(/<link rel="stylesheet" href="(src\/[^"]+\.css)">/g,(_,file)=>'<style>\n'+read(file).replaceAll("url('../assets/runner.webp')","var(--offline-hero)").replaceAll("url('../assets/network.png')","var(--network-art)")+'\n</style>')
    .replace(/<script src="(src\/[^"]+\.js)"><\/script>/g,(_,file)=>'<script>\n// '+file+'\n'+js(file)+'\n</script>')
    .replaceAll('assets/mark.svg',icon)
    .replaceAll('src="assets/network.png"','data-network-hero')
    .replace(/<script>if\(\['#review'.*?<\/script>/,'')
    .replaceAll('演示 PDF ↗','下载 PDF')
    .replaceAll('在线演示','打开演示')
    .replaceAll('href="https://tothink-tik.github.io/adnet-ai/#','href="index.html#')
    .replaceAll('href="https://tothink-tik.github.io/adnet-ai/lab.html#','href="lab.html#');
  if(page==='index.html'){
    h=h.replace('</head>',()=>prelude+'\n</head>');
  }else{
    h=h.replace('</head>',`<script>
      window.initialSection=window.frameElement.dataset.section||'score';
      window.AdNetOffline=parent.AdNetOffline;
      window.caseLocation={protocol:'file:',current:'#'+(window.frameElement.dataset.section||'demo'),
        get hash(){return this.current},set hash(x){if(x!==this.current){this.current=x;setTimeout(()=>window.dispatchEvent(new Event('hashchange')),0)}}};
      document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('[data-network-hero]').forEach(im=>im.src=parent.AdNetOffline.hero));
      document.documentElement.style.setProperty('--offline-hero','url("'+parent.AdNetOffline.image('assets/runner.webp')+'")');
      parent.AdNetOffline.attach(document);
      document.addEventListener('keydown',event=>{if(event.key==='Escape')parent.AdNetOffline.close();});
    </script><style>a[href^="https:"]{text-decoration-style:dotted}a[href^="https:"]:after{content:' ↗';font-size:.8em}</style></head>`)
    .replaceAll('>路演稿<','>下载路演 PDF<').replaceAll('>六页路演稿 ','>下载六页路演 PDF ');
  }
  assert.doesNotMatch(h,/<script src=|<link rel="stylesheet"|<img [^>]*src="assets\//);
  return h;
}
const pages={example:inline('case.html'),challenge:inline('challenge.html'),lab:inline('lab.html'),proposal:inline('proposal.html')};
const extras=`
<style>
  #offlinePanel{position:fixed;inset:0;width:100%;height:100%;height:100dvh;max-width:none;max-height:none;margin:0;border:0;padding:0;background:#fff;color:#191827;border-radius:0}
  #offlinePanel[open]{display:flex;flex-direction:column}
  #offlinePanel[data-view="challenge"] .offlineTools{display:none}
  #offlinePanel::backdrop{background:#f3f1fb}
  #offlinePanel .offlineTools{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 16px;font:600 13px/1.5 "Microsoft YaHei",sans-serif;color:#e6e2f7;background:#1f1f2b}
  #offlinePanel .offlineTools button{border:1px solid #625b7d;background:#37354a;padding:6px 12px;border-radius:6px;color:#fff;cursor:pointer;font-size:14px}
  #offlinePanel iframe{flex:1;width:100%;min-height:0;border:none;display:block;background:white}
  html:has(#offlinePanel[open]){overflow:hidden}
</style>
<dialog id="offlinePanel" aria-label="离线资料"><div class="offlineTools"><span id="offlineName"></span><button type="button" id="offlineBack">返回工作区</button></div><iframe title="离线资料"></iframe></dialog>
<script>
(()=>{
  const pages=${encoded(pages)};
  const dialog=document.getElementById('offlinePanel'),frame=dialog.querySelector('iframe');
  const close=()=>dialog.close();
  dialog.querySelector('button').onclick=close;
  dialog.addEventListener('close',()=>{frame.removeAttribute('srcdoc');});
  function show(page,section=''){
    document.getElementById('offlineName').textContent=({example:'单品深度案例　/　模拟共创',challenge:'预测挑战',lab:'模型实验室',proposal:'AdNet AI　/　项目提案'})[page];
    dialog.dataset.view=page;
    frame.dataset.section=section;
    frame.srcdoc=pages[page];
    if(!dialog.open)dialog.showModal();
  }
  function attach(doc){
    doc.addEventListener('click',event=>{
      const link=event.target.closest('a[href]');
      if(!link)return;
      const href=link.getAttribute('href'),[file,id]=href.split('#');
      if(/^https?:/.test(href)){link.target='_blank';link.rel='noopener noreferrer';return;}
      if(!file && doc!==document){
        event.preventDefault();
        if(dialog.dataset.view==='example'){doc.defaultView.caseLocation.hash='#'+id;return;}
        if(id==='top')doc.defaultView.scrollTo(0,0);
        else doc.getElementById(id)?.scrollIntoView();
        return;
      }
      if(!['index.html','lab.html','proposal.html','challenge.html','case.html','deck/AdNet-AI.pdf','deck/AdNet-AI.pptx'].includes(file))return;
      event.preventDefault();
      if(file==='index.html'){
        close();
        if(id)location.hash=id;
      }else if(file.startsWith('deck/')){
        const a=document.createElement('a');a.href=file.endsWith('.pdf')?AdNetOffline.pdf:AdNetOffline.pptx;a.download=file.slice(5);
        document.body.appendChild(a);a.click();a.remove();
      }else show(file==='case.html'?'example':file==='challenge.html'?'challenge':file==='lab.html'?'lab':'proposal',id);
    },true);
  }
  AdNetOffline.close=close;AdNetOffline.attach=attach;attach(document);
  if(location.hash==='#challenge')show('challenge');
  else if(location.hash==='#proposal')show('proposal');
})();
</script>`;
const result=inline('index.html').replace('</body>',()=>extras+'\n</body>');
fs.writeFileSync(output,result);
console.log(output,fs.statSync(output).size,'bytes');
