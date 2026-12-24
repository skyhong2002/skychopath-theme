const {launch}=require('./lib.cjs');const fs=require('fs');const out='../evidence/pairs';fs.rmSync('../evidence',{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
(async()=>{const t0=Date.now();const b=await launch();const p=await b.newPage();let n=0;
for(const f of fs.readdirSync('../shots/before').filter(f=>/-[dmt]\.png$/.test(f))){const k=f.at(-5);const [w,h]=k==='d'?[1440,900]:k==='m'?[585,1266]:[820,1100];
const u=v=>'data:image/png;base64,'+fs.readFileSync(`../shots/${v}/${f}`,'base64');await p.setViewportSize({width:w*2+24,height:h+44});
await p.setContent(`<body style="margin:0;background:#fff;font:600 24px/44px sans-serif;color:#111"><div style="display:flex;gap:24px">${['before','after'].map(v=>`<div style="width:${w}px"><div style="padding-left:8px">${v==='before'?'Before':'After'}</div><img style="display:block;width:${w}px" src="${u(v)}"></div>`).join('')}`,{waitUntil:'load'});
await p.screenshot({path:`${out}/${f.replace('.png','.jpg')}`,type:'jpeg',quality:82});n++}
await b.close();console.log(n,'pairs',Math.round((Date.now()-t0)/1000)+'s')})();
