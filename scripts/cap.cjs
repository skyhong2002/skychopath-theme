// usage: node cap.cjs <before|after> <outdir> [filter-regex]   (one browser, one page at a time)
const {launch,api,login,BASE}=require('./lib.cjs');const fs=require('fs');
const [,,ver,out,filt]=process.argv;const dir=`../shots/${out}`;fs.mkdirSync(dir,{recursive:true});
const theme=ver==='before'?'skychopath-before':'skychopath-theme';
// Ready = fonts loaded, every image near the viewport decoded, two frames painted. Capped at 3s.
const ready=p=>p.evaluate(async()=>{const cap=new Promise(r=>setTimeout(r,3000));const near=[...document.images].filter(i=>{const r=i.getBoundingClientRect();return r.bottom>-200&&r.top<innerHeight+200});
 await Promise.race([cap,Promise.all([document.fonts.ready,...near.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))])]);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
const y=n=>p=>p.evaluate(v=>window.scrollTo(0,v),n);
const sel=(s,off=80)=>p=>p.evaluate(([s,o])=>{const e=document.querySelector(s);if(e)window.scrollTo(0,e.getBoundingClientRect().top+scrollY-o)},[s,off]);
const burger=async p=>{const b=p.locator('.gh-burger');if(await b.isVisible())await b.click();await p.waitForTimeout(450)};
const S=[
['home','/'],['home-mid','/',y(900)],['home-end','/',y(99999)],['menu','/',burger,{only:'m'}],
['list','/page/2/'],['list-last','/page/3/',y(99999)],
['tag','/tag/articles/'],['tag-image','/tag/research/'],['tag-single','/tag/now/'],['author','/author/demo/'],
['post','/rich-post/'],['post-text','/rich-post/',sel('.gh-content')],['post-code','/rich-post/',sel('.gh-content pre',160)],['post-cards','/rich-post/',sel('.kg-gallery-card',120)],['post-end','/rich-post/',sel('.gh-content > hr',100)],['post-more','/rich-post/',y(99999)],
['post-noimage','/text-post/'],['post-longtitle','/long-title/'],['post-short','/untagged/'],['post-members','/members-post/'],['post-paid','/paid-post/'],
['page','/about/'],['page-embed','/guestbook/'],['page-notitle','/e/'],['404','/nope/'],['404-tag','/tag/empty/'],
];
(async()=>{const t0=Date.now();await login();await api('PUT',`themes/${theme}/activate/`);
const b=await launch();const rows=[];
for(const [k,vp] of [['d',{viewport:{width:1440,height:900}}],['m',{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}]]){
 const c=await b.newContext({...vp,locale:'zh-TW',timezoneId:'Asia/Taipei',reducedMotion:'reduce'});const p=await c.newPage();let errs=[],cur='',st=0;p.on('pageerror',e=>errs.push(e.message));
 for(const [n,path,act,o={}] of S){if(o.only&&o.only!==k)continue;if(filt&&!new RegExp(filt).test(n))continue;
  if(cur!==path){errs=[];st=(await p.goto(BASE+path,{waitUntil:'load'})).status();cur=path}
  if(act){await act(p)}else await y(0)(p);
  await ready(p);
  const m=await p.evaluate(()=>({ov:document.documentElement.scrollWidth-innerWidth,h:document.documentElement.scrollHeight,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,y:scrollY}));
  await p.screenshot({path:`${dir}/${n}-${k}.png`});
  if(process.env.FULL&&!act){await p.screenshot({path:`${dir}/${n}-${k}-full.jpg`,type:'jpeg',quality:70,fullPage:true});}
  if(n==='menu')cur='';
  rows.push({n,k,status:st,...m,errs:[...errs]});console.log(JSON.stringify(rows.at(-1)));}
 await c.close()}
await b.close();fs.writeFileSync(`${dir}/metrics${filt?'-partial':''}.json`,JSON.stringify(rows,null,1));console.log(`done ${rows.length} shots in ${Math.round((Date.now()-t0)/1000)}s`)})().catch(e=>{console.error(e);process.exit(1)});
