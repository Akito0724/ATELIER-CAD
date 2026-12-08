const {openApp}=require('./helpers');const fs=require('fs');
(async()=>{
 const {b,p,errs,cmd}=await openApp();
 const type=async t=>{await p.keyboard.type(t);await p.waitForTimeout(40)};
 const go=async(c,pts)=>{await cmd(c);for(const t of pts){await type(t);await p.keyboard.press('Enter');}await p.keyboard.press('Escape');await p.keyboard.press('Escape');};
 await go('REC',['0,0','100,60']); await go('C',['50,30','20']); await go('L',['0,0','100,60']);
 await go('PL',['0,80','@20,0','@0,20']);
 await cmd('T'); 
 // dimension on circle via click
 await p.keyboard.press('Escape');
 // add text through evaluate? use output both variants
 for(const [name,frame] of [['out/plain.dxf',false],['out/frame.dxf',true]]){
  await p.click('#export-button'); await p.click('#menu-dxf'); await p.waitForTimeout(300);
  const boxes=await p.$$('#output-dialog input[type=checkbox]'); if(frame&&boxes[1]) await boxes[1].check();
  const dl=p.waitForEvent('download'); await p.click('text=DXFをダウンロード'); const d=await dl; await d.saveAs(name);
  await p.keyboard.press('Escape');
 }
 // round-trip: import the exported DXF back into the app
 await p.setInputFiles('#dxf-file','out/frame.dxf'); await p.waitForTimeout(500);
 await p.screenshot({path:'out/dxf_import.png'});
 const ok=await p.$('#dxf-dialog[open]'); console.log('import dialog open:',!!ok);
 if(ok){console.log(await p.textContent('#dxf-dialog'));const cb=await p.$$('#dxf-dialog input[type=checkbox]');for(const c of cb){if(await c.isVisible()&&!(await c.isChecked())&&/確認/.test(await c.evaluate(e=>e.parentElement.textContent)))await c.check();} await p.click('text=新しいタブに取り込む'); await p.waitForTimeout(500); console.log('after import',await p.textContent('#count'), await p.textContent('#status'));}
 console.log('errors',errs); await b.close();
})();
