// Screenshots of every dialog and pop-over (for eyeballing style changes). Usage: node t_dialogs_shots.js <tag>
const {openApp}=require('./helpers');
const tag=process.argv[2]||'cur';
(async()=>{const {b,p,errs,cmd}=await openApp();
 await p.evaluate(()=>window.openSamples56());await p.click('[data-sample="0"]');await p.waitForTimeout(600);
 const shots=[
  ['hole',async()=>{await p.click('#toolbar60 [data-tool="hole56"]');}],
  ['bolt',async()=>{await p.click('#bolt-open60');}],
  ['nest',async()=>{await p.click('#export60');await p.click('#nest-open59');}],
  ['svg',async()=>{await p.click('#export60');await p.click('#svg-open56');}],
  ['png',async()=>{await p.click('#export60');await p.click('#png-open49');}],
  ['print',async()=>{await p.click('#export60');await p.click('#menu-print');await p.waitForTimeout(400);}],
  ['paper',async()=>{await p.click('#paper-size-status');}],
  ['help',async()=>{await p.click('#settings60');await p.click('#help48');}],
  ['about',async()=>{await p.click('#settings60');await p.click('#about-open');}],
  ['samples',async()=>{await p.click('#file-menu60');await p.click('#samples-open56');}],
  ['props',async()=>{await p.keyboard.press('Control+a');await p.waitForTimeout(200);}],
  ['bom',async()=>{await p.click('#insp-tab-bom');}],
  ['blocks',async()=>{await p.click('#insp-tab-blocks');}],
  ['aids',async()=>{await p.click('#snap-more60');}],
  ['command',async()=>{await p.focus('#command-input43');await p.keyboard.type('L');}],
  ['measure',async()=>{await cmd('MEA');}],
 ];
 for(const [name,act] of shots){
  try{await act();await p.waitForTimeout(250);await p.screenshot({path:`out/dlg_${tag}_${name}.png`});}catch(e){console.log(name,'FAILED',e.message.split('\n')[0]);}
  await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());});await p.waitForTimeout(100);
 }
 console.log('errors',errs);await b.close();})();
