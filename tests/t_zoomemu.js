// Emulates Electron/browser page zoom (smaller CSS viewport, higher devicePixelRatio) and checks click accuracy.
const {chromium,url}=require('./helpers');
(async()=>{
 for(const z of [1,1.3,1.5]){
  const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:Math.round(1440/z),height:Math.round(900/z)},deviceScaleFactor:z,acceptDownloads:true}); await ctx.addInitScript(()=>{try{if(!sessionStorage.getItem('__i')){localStorage.setItem('atelier-guide-v1','done');localStorage.setItem('atelier-command-always','1');sessionStorage.setItem('__i','1')}}catch{}});const p=await ctx.newPage();
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(await url()); await p.waitForTimeout(900);
  await p.evaluate(()=>{for(const el of document.querySelectorAll('#aid-settings input[type=checkbox]'))if(el.checked)el.click();});
  const read=async(x,y)=>{await p.mouse.move(x,y);await p.waitForTimeout(40);const m=(await p.textContent('#coords')).match(/X ([-\d.]+)\s+Y ([-\d.]+)/);return {x:+m[1],y:+m[2]};};
  const W=Math.round(1440/z),H=Math.round(900/z),P=[[W*.35,H*.55],[W*.55,H*.45]];
  const a=await read(...P[0]),c=await read(...P[1]);
  await p.click('#command-input');await p.keyboard.type('L');await p.keyboard.press('Enter');
  for(const q of P){await p.mouse.move(...q);await p.mouse.click(...q);} await p.keyboard.press('Escape');await p.keyboard.press('Escape');
  const dl=p.waitForEvent('download');await p.keyboard.press('Control+s');const d=JSON.parse(require('fs').readFileSync(await (await dl).path(),'utf8'));
  const l=d.entities.find(e=>e.type==='line'),ok=Math.abs(l.x-a.x)<.01&&Math.abs(l.y-a.y)<.01&&Math.abs(l.x2-c.x)<.01&&Math.abs(l.y2-c.y)<.01;
  await p.screenshot({path:`out/zoom_${z}.png`});
  const disabled=await p.$eval('#ui-scale-select',e=>e.disabled);
  console.log(`page zoom ${z}: click→座標一致=${ok} (browser build: scale select disabled=${disabled}) errors=${errs.length}`);
  await b.close(); if(!ok||errs.length)process.exitCode=1;
 }
 if(!process.exitCode)console.log('PASS zoom');
})();
