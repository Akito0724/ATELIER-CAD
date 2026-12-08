// Screenshots of the main states in both themes, compared with the 0.61 baseline. Prints the differing pixel count
// per state; with --update the current build becomes nothing (baseline is fixed), use this to review diffs.
const {openApp}=require('./helpers');const fs=require('fs');
const STATES=[
 ['start',async p=>{}],
 ['sample',async p=>{await p.evaluate(()=>window.openSamples56());await p.click('[data-sample="1"]');await p.waitForTimeout(600);await p.click('#toolbar60 [data-tool="circle"]');await p.mouse.move(700,500);await p.waitForTimeout(150);}],
 ['export',async p=>{await p.click('#export60');}],
 ['settings',async p=>{await p.click('#settings60');}],
 ['flyout',async p=>{await (await p.$$('#toolbar60 .tb60-more'))[2].click();}],
 ['layers',async p=>{await p.click('#insp-tab-layers');}],
 ['palette',async p=>{await p.keyboard.press('Control+k');await p.keyboard.type('すんぽう');}],
 ['narrow',async p=>{await p.setViewportSize({width:1100,height:760});}],
];
(async()=>{
 const {PNG}=require('/home/claude/.npm-global/lib/node_modules/@mermaid-js/mermaid-cli/node_modules/pngjs')||{};
})().catch(()=>{});
(async()=>{
 const sharp=require('/home/claude/.npm-global/lib/node_modules/sharp');
 const results=[];
 for(const theme of ['paper','dark'])for(const [name,act] of STATES){
  const shots={};
  for(const which of ['v0.61','app']){
   const {b,p,errs}=await openApp({which,storage:{'atelier-cad-theme-pref60':theme}});
   await act(p);await p.waitForTimeout(250);
   await p.mouse.move(5,890);await p.waitForTimeout(100);
   const f=`out/vis_${theme}_${name}_${which}.png`;await p.screenshot({path:f});shots[which]=f;
   if(errs.length)console.log(which,theme,name,'errors',errs);await b.close();
  }
  const [a,c]=await Promise.all([shots['v0.61'],shots.app].map(f=>sharp(f).raw().toBuffer({resolveWithObject:true})));
  let diff=0;if(a.info.width!==c.info.width||a.info.height!==c.info.height)diff=-1;else for(let i=0;i<a.data.length;i+=a.info.channels)if(Math.abs(a.data[i]-c.data[i])+Math.abs(a.data[i+1]-c.data[i+1])+Math.abs(a.data[i+2]-c.data[i+2])>40)diff++;
  results.push([theme,name,diff]);console.log(theme.padEnd(6),name.padEnd(9),diff);
 }
})();
