// First launch as a new user: guide, simple ribbon, hidden command bar, samples.
const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{
 const {b,p,errs}=await openApp({storage:{'atelier-guide-v1':null,'atelier-command-always':null}});
 await p.waitForTimeout(900);
 const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.hidden)return false;const c=getComputedStyle(e);return c.display!=='none'&&c.opacity!=='0';},sel);
 const tiles=await p.$$eval('#app-toolbar .tb-buttons > .tb-btn',ts=>ts.filter(t=>t.getBoundingClientRect().width>0).map(t=>t.getAttribute('aria-label')));
 console.log('toolbar buttons',tiles.length,tiles.join(' '));
 assert(tiles.length>=20&&tiles.length<=30);
 assert(!(await vis('nav.ribbon')),'old ribbon retired');
 assert(await vis('#guide-card'),'guide shown on first run'); console.log('guide:',await p.textContent('#guide-title'));
 assert(!(await vis('#command-bar')),'command bar hidden');
 await p.screenshot({path:'out/first_run.png'});
 // Step 1: draw a line with the keyboard
 await p.click('#canvas',{position:{x:500,y:450}}); await p.keyboard.press('Escape');
 await p.keyboard.type('L'); await p.waitForTimeout(250); console.log('cmd classes',await p.getAttribute('#command-bar','class'),'active',await p.evaluate(()=>document.activeElement.id)); assert(await vis('#command-bar'),'command bar appears when typing'); await p.keyboard.press('Enter'); await p.waitForTimeout(150);
 await p.mouse.move(600,500); await p.keyboard.type('0,0'); await p.keyboard.press('Enter'); await p.mouse.move(900,500); await p.keyboard.type('100<0'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
 await p.waitForTimeout(400); console.log('after line:',await p.textContent('#guide-title'));
 assert(!(await vis('#command-bar')),'command bar hides again');
 // Step 2: smart dimension on the line, using the pulsing button
 const pulsing=await p.$eval('.guide-pulse',e=>e.dataset.tool); console.log('pulsing button:',pulsing);
 const read=async(x,y)=>{await p.mouse.move(x,y);await p.waitForTimeout(40);const m=(await p.textContent('#coords')).match(/X ([-\d.]+)\s+Y ([-\d.]+)/);return {x:+m[1],y:+m[2]};};
 await p.evaluate(()=>{for(const el of document.querySelectorAll('#aid-settings input[type=checkbox]'))if(el.checked)el.click();});const A=await read(400,600),C=await read(800,400);console.log('calib',A,C,'errs so far',errs);await p.screenshot({path:'out/fr_debug.png'});console.log('top el at 400,600:',await p.evaluate(()=>{const e=document.elementFromPoint(400,600);return e.id||e.className||e.tagName}));const _=0;const S=(X,Y)=>[400+(X-A.x)/((C.x-A.x)/400),600+(Y-A.y)/((C.y-A.y)/-200)];
 await p.click('#app-toolbar [data-tool="dimension"]');
 const [lx,ly]=S(50,0),[dx,dy]=S(50,-15); await p.mouse.move(lx,ly,{steps:3});await p.mouse.click(lx,ly);await p.mouse.move(dx,dy,{steps:3});await p.mouse.click(dx,dy);await p.keyboard.press('Escape');
 await p.waitForTimeout(200); console.log('after dimension:',await p.textContent('#guide-title'),'| pulsing:',await p.$eval('.guide-pulse',e=>e.id));
 assert.equal(await p.$eval('.guide-pulse',e=>e.id),'export-button');
 // Step 3: print
 p.on('dialog',d=>d.type()==='beforeunload'?d.accept():d.dismiss()); const popup=p.context().waitForEvent('page',{timeout:3000}).catch(()=>null);
 await p.click('#export-button'); await p.click('#menu-print'); await p.waitForTimeout(500); const pp=await popup; if(pp)await pp.close().catch(()=>{});
 await p.keyboard.press('Escape'); await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
 console.log('after print:',await p.textContent('#guide-title'));
 assert.equal(await p.textContent('#guide-title'),'おつかれさまでした！');
 // Samples from the guide card
 await p.click('#guide-sample'); await p.waitForTimeout(200);
 for(const i of [0,1]){await p.evaluate(()=>{if(!document.getElementById('samples-dialog').open)window.openSamples()});await p.click(`[data-sample="${i}"]`);await p.waitForTimeout(500);console.log('sample',i,await p.textContent('#count'),await p.textContent('#status'));}
 await p.screenshot({path:'out/sample_open.png'});
 await p.click('#guide-next'); assert(!(await vis('#guide-card')));
 await p.reload(); await p.waitForTimeout(1500); if(await p.$('#backup-dialog[open]'))await p.click('#backup-new');
 console.log('after reload guide key',await p.evaluate(()=>localStorage.getItem('atelier-guide-v1')),'name',await p.evaluate(()=>window.name));assert(!(await vis('#guide-card')),'guide stays closed after reload');
 // Command bar "always" setting
 await p.click('#settings-button'); await p.check('#command-always'); await p.waitForTimeout(300); assert(await vis('#command-bar'));
 console.log('errors',errs); assert(!errs.length); console.log('PASS firstrun'); await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
