// Closing a dialog with its × must not leave it hidden: the next showModal would be an invisible modal that
// blocks the whole app (0.67.1 regression test: DXF/print could not be opened again).
const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{
 const {b,p,errs}=await openApp();
 const st=id=>p.evaluate(id=>{const d=document.getElementById(id);return {open:d.open,hidden:d.hidden,display:getComputedStyle(d).display};},id);
 const cases=[
  ['output-dialog',async()=>{await p.click('#export-button');await p.click('#menu-dxf');}],
  ['output-dialog',async()=>{await p.click('#export-button');await p.click('#menu-print');}],
  ['about-dialog',async()=>{await p.click('#settings-button');await p.click('#about-open');}],
  ['backup-dialog',async()=>{await p.click('#settings-button');await p.click('#backup-open');}],
 ];
 for(const [id,openIt] of cases){
  for(let round=0;round<3;round++){
   await openIt();await p.waitForTimeout(250);
   const s=await st(id);assert(s.open&&!s.hidden&&s.display!=='none',id+' visible on open #'+round+' '+JSON.stringify(s));
   if(round===1){await p.keyboard.press('Escape');}else await p.click('#'+id+' .pane-close');
   await p.waitForTimeout(250);assert(!(await st(id)).open,id+' closed');
  }
 }
 assert.deepEqual(errs,[]);console.log('PASS dialog-reopen');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
