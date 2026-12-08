// New application shell: menus, toolbar flyouts, palette, inspector tabs, snap chips.
const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{const {b,p,errs}=await openApp();
 const vis=sel=>p.evaluate(s=>{const e=document.querySelector(s);if(!e||e.hidden)return false;const r=e.getBoundingClientRect();return r.width>0&&getComputedStyle(e).display!=='none';},sel);
 // every top-level control is on screen and inside the window
 for(const id of ['file-button','search-button','export-button','settings-button','undo','redo','app-toolbar','app-contextbar','app-inspector','canvas','coords','zoom']){assert(await vis('#'+id),id+' visible');}
 const over=await p.evaluate(()=>[...document.querySelectorAll('header *, #app-toolbar *, footer *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1}).map(e=>e.id||e.className));assert.deepEqual(over,[],'nothing overflows the window');
 // file menu
 await p.click('#file-button');for(const id of ['new','open','import-dxf','save','samples-open'])assert(await vis('#'+id),'file menu: '+id);
 await p.keyboard.press('Escape');assert(!(await vis('#open')),'menu closes on Esc');
 // export menu
 await p.click('#export-button');for(const id of ['menu-print','menu-dxf','svg-open','png-open','nest-open'])assert(await vis('#'+id),'export menu: '+id);
 await p.mouse.click(600,500);assert(!(await vis('#menu-dxf')),'menu closes on outside click');
 // settings menu
 await p.click('#settings-button');for(const id of ['theme-select','ui-scale-select','guide-open','help-open','about-open','backup-open'])assert(await vis('#'+id),'settings menu: '+id);await p.keyboard.press('Escape');
 // toolbar: tool button presses and the context chip follows
 await p.click('#app-toolbar [data-tool="circle"]');assert.equal(await p.getAttribute('#app-toolbar [data-tool="circle"]','aria-pressed'),'true');
 const chip=await p.textContent('.ctx-tool');console.log('context chip:',chip.trim());assert(/円/.test(chip));
 // flyout: a secondary tool is reachable
 const more=await p.$$('#app-toolbar .tb-more');assert(more.length>=4);await more[0].click();assert(await vis('[data-tool="ellipse"]'),'ellipse in 作図 flyout');await p.click('[data-tool="ellipse"]');assert.equal(await p.getAttribute('[data-tool="ellipse"]','aria-pressed'),'true');await p.keyboard.press('Escape');
 // palette: hiragana search runs the command
 await p.keyboard.press('Control+k');assert(await vis('#cmd-palette'));await p.keyboard.press('Escape');assert(!(await vis('#cmd-palette')),'Esc closes palette');await p.keyboard.press('Control+k');await p.keyboard.type('とりむ');await p.waitForTimeout(100);const first=await p.textContent('#cmd-palette-list .pal-row.sel .pal-label');console.log('palette first hit:',first);assert.equal(first,'トリム');await p.keyboard.press('Enter');await p.waitForTimeout(100);assert(!(await vis('#cmd-palette')));assert.equal(await p.getAttribute('[data-tool="trim"]','aria-pressed'),'true');
 // inspector tabs
 await p.click('#insp-tab-layers');assert(await vis('#layer-panel'));assert(!(await vis('#properties')));
 await p.click('#insp-tab-props');assert(await vis('#properties'));
 await p.click('#toggle-layers');await p.waitForTimeout(50);assert(await vis('#layer-panel'),'layer button opens layer tab');
 // snap chip mirrors its checkbox
 const before=await p.$eval('#snap-tangent',e=>e.checked);await p.click('.snap-chip:has-text("接線")');const after=await p.$eval('#snap-tangent',e=>e.checked);assert.notEqual(before,after);assert.equal(await p.getAttribute('.snap-chip:has-text("接線")','aria-pressed'),String(after));
 // snap details popover
 await p.click('.snap-gear');assert(await vis('#aid-settings'),'snap details open');
 // favourites: right-click a tool-bar button -> お気に入りに追加 -> it appears in the お気に入り menu and works
 await p.keyboard.press('Escape');await p.click('#app-toolbar [data-tool="arc"]',{button:'right'});await p.click('#favorite-context button');
 await p.click('#fav-button');assert(await vis('#favorite-buttons button'),'favourite added');await p.click('#favorite-buttons button');
 assert.equal(await p.getAttribute('#app-toolbar [data-tool="arc"]','aria-pressed'),'true','favourite runs its tool');
 // inspector: block list and parts list open as tabs
 await p.click('#block-library');assert(await vis('#block-panel'));await p.click('#bom-open');assert(await vis('#bom-panel'));assert(!(await vis('#block-panel')));
 // context chip follows tools chosen from the keyboard too
 await p.keyboard.press('Escape');await p.focus('#command-input');await p.keyboard.type('L');await p.keyboard.press('Enter');await p.waitForTimeout(100);
 assert(/線分/.test(await p.textContent('.ctx-tool')),'chip shows 線分');await p.keyboard.press('Escape');
 // help: grouped contents, kana search, "try it" buttons, generated command list
 await p.keyboard.press('Escape');await p.click('#settings-button');await p.click('#help-open');assert(await vis('#help-dialog'));
 const pages=await p.$$eval('#help-nav button',b=>b.length);assert(pages>=20,'help pages '+pages);
 assert((await p.$$eval('#help-command-table tr',r=>r.length))>=10,'command list');
 await p.fill('#help-search','いんさつ');await p.waitForTimeout(100);assert.equal(await p.$eval('#help-content article:not([hidden]) h3',h=>h.textContent),'実寸で印刷・PDF');
 await p.fill('#help-search','');await p.click('#help-nav [data-page="help-modify"]');await p.click('[data-run="tool:trim"]');await p.waitForTimeout(100);
 assert(!(await p.evaluate(()=>document.getElementById('help-dialog').open)),'help closes');assert.equal(await p.getAttribute('[data-tool="trim"]','aria-pressed'),'true');
 // Ctrl+O opens the file chooser (desktop: open dialog)
 // narrow window still fits
 await p.setViewportSize({width:1024,height:700});await p.waitForTimeout(200);
 const over2=await p.evaluate(()=>[...document.querySelectorAll('header > *, footer > *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1}).map(e=>e.id||e.className));assert.deepEqual(over2,[],'1024px: nothing overflows');
 console.log('errors',errs);assert(!errs.length);console.log('PASS shell');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
