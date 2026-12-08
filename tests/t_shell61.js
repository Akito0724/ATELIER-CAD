// New application shell: menus, toolbar flyouts, palette, inspector tabs, snap chips.
const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{const {b,p,errs}=await openApp();
 const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.hidden)return false;const r=e.getBoundingClientRect();return r.width>0&&getComputedStyle(e).display!=='none';},sel);
 // every top-level control is on screen and inside the window
 for(const id of ['file-menu60','search60','export60','settings60','undo','redo','toolbar60','context60','inspector60','canvas','coords','zoom']){assert(await vis('#'+id),id+' visible');}
 const over=await p.evaluate(()=>[...document.querySelectorAll('header *, #toolbar60 *, footer *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1}).map(e=>e.id||e.className));assert.deepEqual(over,[],'nothing overflows the window');
 // file menu
 await p.click('#file-menu60');for(const id of ['new','open','import-dxf','save','samples-open56'])assert(await vis('#'+id),'file menu: '+id);
 await p.keyboard.press('Escape');assert(!(await vis('#open')),'menu closes on Esc');
 // export menu
 await p.click('#export60');for(const id of ['menu-print','menu-dxf','svg-open56','png-open49','nest-open59'])assert(await vis('#'+id),'export menu: '+id);
 await p.mouse.click(600,500);assert(!(await vis('#menu-dxf')),'menu closes on outside click');
 // settings menu
 await p.click('#settings60');for(const id of ['theme-select','ui-scale56','guide-open56','help48','about-open','backup-open'])assert(await vis('#'+id),'settings menu: '+id);await p.keyboard.press('Escape');
 // toolbar: tool button presses and the context chip follows
 await p.click('#toolbar60 [data-tool="circle"]');assert.equal(await p.getAttribute('#toolbar60 [data-tool="circle"]','aria-pressed'),'true');
 const chip=await p.textContent('.ctx60-tool');console.log('context chip:',chip.trim());assert(/円/.test(chip));
 // flyout: a secondary tool is reachable
 const more=await p.$$('#toolbar60 .tb60-more');assert(more.length>=4);await more[0].click();assert(await vis('[data-tool="ellipse"]'),'ellipse in 作図 flyout');await p.click('[data-tool="ellipse"]');assert.equal(await p.getAttribute('[data-tool="ellipse"]','aria-pressed'),'true');await p.keyboard.press('Escape');
 // palette: hiragana search runs the command
 await p.keyboard.press('Control+k');assert(await vis('#palette60'));await p.keyboard.press('Escape');assert(!(await vis('#palette60')),'Esc closes palette');await p.keyboard.press('Control+k');await p.keyboard.type('とりむ');await p.waitForTimeout(100);const first=await p.textContent('#palette-list60 .pal60-row.sel .pal60-label');console.log('palette first hit:',first);assert.equal(first,'トリム');await p.keyboard.press('Enter');await p.waitForTimeout(100);assert(!(await vis('#palette60')));assert.equal(await p.getAttribute('[data-tool="trim"]','aria-pressed'),'true');
 // inspector tabs
 await p.click('#insp-tab-layers');assert(await vis('#layer-panel'));assert(!(await vis('#properties')));
 await p.click('#insp-tab-props');assert(await vis('#properties'));
 await p.click('#toggle-layers');await p.waitForTimeout(50);assert(await vis('#layer-panel'),'layer button opens layer tab');
 // snap chip mirrors its checkbox
 const before=await p.$eval('#snap-tangent',e=>e.checked);await p.click('.snap60-chip:has-text("接線")');const after=await p.$eval('#snap-tangent',e=>e.checked);assert.notEqual(before,after);assert.equal(await p.getAttribute('.snap60-chip:has-text("接線")','aria-pressed'),String(after));
 // snap details popover
 await p.click('.snap60-gear');assert(await vis('#aid-settings'),'snap details open');
 // narrow window still fits
 await p.setViewportSize({width:1024,height:700});await p.waitForTimeout(200);
 const over2=await p.evaluate(()=>[...document.querySelectorAll('header > *, footer > *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1}).map(e=>e.id||e.className));assert.deepEqual(over2,[],'1024px: nothing overflows');
 console.log('errors',errs);assert(!errs.length);console.log('PASS shell');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
