// Theme: light by default, dark selectable, "follow OS" honours prefers-color-scheme, persists across reloads.
const {chromium,url,newContext}=require('./helpers');const assert=require('assert');
(async()=>{const b=await chromium.launch();const errs=[];
 async function open(scheme,store){const ctx=await newContext(b,{context:{colorScheme:scheme},storage:{'atelier-command-always':null,...store}});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(await url());await p.waitForTimeout(900);return {ctx,p};}
 const state=p=>p.evaluate(()=>({theme:document.documentElement.dataset.theme,sel:document.getElementById('theme-select').value,bg:getComputedStyle(document.querySelector('#app-toolbar')).backgroundColor,canvas:(()=>{const c=document.getElementById('canvas');const d=c.getContext('2d').getImageData(5,5,1,1).data;return [...d].slice(0,3).join(',')})()}));
 // 1 default
 let {ctx,p}=await open('dark',{'atelier-guide-v1':'done'});let s=await state(p);console.log('default (OS dark):',s);assert.equal(s.theme,'paper');assert.equal(s.sel,'paper');assert.equal(s.bg,'rgb(251, 250, 247)');assert.equal(s.canvas,'233,230,223');
 // 2 choose dark, reload
 await p.click('#settings-button');await p.selectOption('#theme-select','dark');await p.waitForTimeout(200);s=await state(p);console.log('dark:',s);assert.equal(s.theme,'dark');assert.equal(s.bg,'rgb(20, 26, 33)');assert.equal(s.canvas,'10,14,18');
 await p.waitForTimeout(1200);await p.reload();await p.waitForTimeout(900);if(await p.$('#backup-dialog[open]'))await p.click('#backup-new');console.log(await p.evaluate(()=>JSON.stringify(localStorage)).then(x=>x.slice(0,300)));s=await state(p);console.log('dark after reload:',s);assert.equal(s.theme,'dark');assert.equal(s.sel,'dark');
 // 3 follow OS
 await p.click('#settings-button');await p.selectOption('#theme-select','system');await p.waitForTimeout(200);s=await state(p);console.log('system@dark:',s);assert.equal(s.theme,'dark');assert.equal(s.sel,'system');
 await p.emulateMedia({colorScheme:'light'});await p.waitForTimeout(200);s=await state(p);console.log('system@light:',s);assert.equal(s.theme,'paper');assert.equal(s.sel,'system');
 await p.waitForTimeout(1200);await p.reload();await p.waitForTimeout(900);if(await p.$('#backup-dialog[open]'))await p.click('#backup-new');console.log(await p.evaluate(()=>JSON.stringify(localStorage).slice(0,400)));s=await state(p);console.log('system after reload:',s);assert.equal(s.sel,'system');assert.equal(s.theme,'paper');
 await ctx.close();
 // 4 upgrade from 0.60 with old dark setting keeps dark
 ({ctx,p}=await open('light',{'atelier-guide-v1':'done','atelier-cad-theme':'dark'}));s=await state(p);console.log('upgrade dark:',s);assert.equal(s.theme,'dark');await ctx.close();
 console.log('errors',errs);assert(!errs.length);console.log('PASS theme');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
