// usage: node states.cjs <before|after>  — adjacent configurations: members on, dark background, zh-Hant, tablet. Restores settings at the end.
const {launch,api,login,BASE}=require('./lib.cjs');const fs=require('fs');const ver=process.argv[2];const dir=`../shots/${ver}`;fs.mkdirSync(dir,{recursive:true});
const set=o=>api('PUT','settings/',{settings:Object.entries(o).map(([key,value])=>({key,value}))});const cus=o=>api('PUT','custom_theme_settings/',{custom_theme_settings:Object.entries(o).map(([key,value])=>({key,value}))});
(async()=>{const t0=Date.now();await login();await api('PUT',`themes/skychopath-${ver==='before'?'before':'theme'}/activate/`);const b=await launch();
const D={viewport:{width:1440,height:900}},M={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true},T={viewport:{width:820,height:1100}};
const shot=async(n,path,vps,act)=>{for(const [k,vp] of Object.entries(vps)){const c=await b.newContext({...vp,reducedMotion:'reduce'});const p=await c.newPage();await p.goto(BASE+path,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);if(act)await act(p);await p.waitForTimeout(150);
 const ov=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);await p.screenshot({path:`${dir}/${n}-${k}.png`});console.log(n,k,'overflow',ov);await c.close()}};
const end=p=>p.evaluate(()=>scrollTo(0,1e6));
try{
 await shot('tablet-list','/tag/articles/',{t:T});await shot('tablet-post','/rich-post/',{t:T});await shot('tablet-home','/',{t:T});
 await set({members_signup_access:'all',comments_enabled:'all'});
 await shot('members-paid','/members-post/',{d:D,m:M},p=>p.evaluate(()=>document.querySelector('.gh-post-upgrade-cta')?.scrollIntoView({block:'center'})));
 await shot('members-footer','/about/',{d:D,m:M},end);await shot('members-menu','/',{m:M},async p=>{await p.click('.gh-burger');await p.waitForTimeout(450)});
 await set({members_signup_access:'none',comments_enabled:'off'});
 await cus({site_background_color:'#101828'});await set({accent_color:'#8ab4ff'});
 await shot('dark-post','/rich-post/',{d:D,m:M});await shot('dark-list','/tag/articles/',{d:D,m:M});
 await cus({site_background_color:'#BBDFF7'});await set({accent_color:'#001483'});
 await set({locale:'zh-Hant'});await shot('zh-404','/nope/',{d:D,m:M});await shot('zh-post','/text-post/',{d:D,m:M});
}finally{await cus({site_background_color:'#BBDFF7'});await set({accent_color:'#001483',locale:'en',members_signup_access:'none',comments_enabled:'off'});await b.close();console.log(`done in ${Math.round((Date.now()-t0)/1000)}s`)}
})().catch(e=>{console.error(e);process.exit(1)});
