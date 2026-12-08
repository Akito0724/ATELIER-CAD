// Recovery notice (0.65.2): only after closing with unsaved content, as a non-blocking bar.
const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{
 const {b,p,errs,cmd,save}=await openApp();
 p.on('dialog',d=>d.type()==='beforeunload'?d.accept():d.dismiss());
 const reload=async()=>{await p.reload();await p.waitForTimeout(1000);};
 const bar=()=>p.evaluate(()=>!document.getElementById('recovery-bar').hidden);
 const modal=()=>p.evaluate(()=>document.getElementById('backup-dialog').open);
 const count=()=>p.evaluate(()=>parseInt(document.getElementById('count').textContent));
 const line=async()=>{await p.click('#canvas',{position:{x:500,y:450}});await p.keyboard.press('Escape');await p.keyboard.type('L');await p.waitForTimeout(200);await p.keyboard.press('Enter');await p.waitForTimeout(150);await p.mouse.move(600,500);await p.keyboard.type('0,0');await p.keyboard.press('Enter');await p.mouse.move(900,500);await p.keyboard.type('100<0');await p.keyboard.press('Enter');await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(200);};
 await reload();assert(!(await bar())&&!(await modal()),'clean start: nothing shown');
 await line();assert.equal(await count(),1);
 await reload();assert(await bar(),'unsaved work -> bar');assert(!(await modal()),'no modal dialog');
 console.log('bar:',(await p.textContent('#recovery-bar')).replace(/\s+/g,' '));
 assert.equal(await count(),0,'restore is not automatic');
 await p.screenshot({path:'out/recovery_bar.png'});
 await p.click('#recovery-restore');await p.waitForTimeout(300);
 assert.equal(await count(),1,'restored');assert(!(await bar()));
 await save();await p.waitForTimeout(100);
 await reload();assert(!(await bar()),'saved -> nothing shown');
 await line();await reload();assert(await bar());
 await p.click('#recovery-discard');assert(!(await bar()));
 await reload();assert(!(await bar()),'discarded -> gone');
 await line();await reload();assert(await bar());
 await p.click('#recovery-later');assert(!(await bar()));
 await reload();assert(await bar(),'later -> asked again next time');
 await p.click('#recovery-discard');
 await line();await p.keyboard.press('Control+a');await p.keyboard.press('Delete');await p.waitForTimeout(100);assert.equal(await count(),0);
 await reload();assert(!(await bar()),'nothing left to recover -> nothing shown');
 // Settings -> 自動復元 still works
 await line();await reload();await p.click('#settings-button');await p.click('#backup-open');await p.waitForTimeout(150);
 console.log('dialog:',await p.textContent('#backup-info'));assert(!(await p.$eval('#backup-restore',e=>e.disabled)));
 await p.click('#backup-restore');await p.waitForTimeout(300);assert.equal(await count(),1);assert(!(await modal())&&!(await bar()));
 // A copy written by an older version is offered once as well
 await p.evaluate(()=>{const k='atelier-cad-recovery-v1';localStorage.setItem(k,JSON.stringify({version:1,time:Date.now()-6e4,active:0,tabs:[{name:'旧版の図面',document:{format:'atelier-cad',version:1,entities:[{id:'a',type:'line',x1:0,y1:0,x2:10,y2:0}]}}]}));});
 await p.close({runBeforeUnload:false}).catch(()=>{});
 const p2=await b.contexts()[0].newPage();await p2.goto(p.url());await p2.waitForTimeout(1000);
 assert(await p2.evaluate(()=>!document.getElementById('recovery-bar').hidden),'old-version copy offered');console.log('old:',await p2.textContent('#recovery-info'));
 assert.deepEqual(errs.filter(e=>!/beforeunload/.test(e)),[]);console.log('OK recovery');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
