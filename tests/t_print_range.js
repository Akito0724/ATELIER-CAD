// Print range (0.67): whole drawing / selected shapes / a window, scaled onto the paper.
const {openApp,fixture}=require('./helpers');const fs=require('fs');const path=require('path');const assert=require('assert');
const base=JSON.parse(fs.readFileSync(fixture('ops.atelier'),'utf8'));
// an "old drawing": the paper sits far away from the shapes
const f=path.join(__dirname,'out','print_far.atelier');
fs.writeFileSync(f,JSON.stringify({...base,name:'print_far',paper:{...base.paper,x:3000,y:-2000}}));
(async()=>{
 const {b,p,errs}=await openApp();
 await p.addStyleTag({content:'#command-bar,#command-bar *,#command43,#command43 *{pointer-events:none!important}'});
 await p.setInputFiles('#file',f);await p.waitForTimeout(600);await p.keyboard.press('Escape');
 const read=async(x,y)=>{await p.mouse.move(x,y);await p.waitForTimeout(30);const m=(await p.textContent('#coords')).match(/X ([-\d.]+)\s+Y ([-\d.]+)/);return {x:+m[1],y:+m[2]};};
 await p.click('#fit').catch(()=>{});await p.waitForTimeout(200);
 // zoom to the shapes (they are around 0..100 x 0..60)
 const box=await p.evaluate(()=>{const r=document.getElementById('canvas').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};});
 const openPrint=async()=>{await p.click('#export-button');await p.click('#menu-print');await p.waitForTimeout(400);};
 const vb=async()=>(await p.getAttribute('#output-preview svg','viewBox')).split(' ').map(Number); // minX, -maxY, w, h
 const inside=(v,r)=>r.minX>=v[0]-1e-6&&r.maxX<=v[0]+v[2]+1e-6&&-r.maxY>=v[1]-1e-6&&-r.minY<=v[1]+v[3]+1e-6;
 const shapes={minX:-20,maxX:120,minY:0,maxY:60};
 await openPrint();
 assert.equal(await p.inputValue('#output-range'),'paper');
 let v=await vb();console.log('paper viewBox',v.map(x=>+x.toFixed(1)),'|',await p.textContent('#output-message'));
 assert(!inside(v,shapes),'old drawing: shapes are off the paper');
 assert(/印刷範囲/.test(await p.textContent('#output-message')),'hint to use the print range');
 // whole drawing
 await p.selectOption('#output-range','extents');await p.waitForTimeout(300);
 v=await vb();const sum=await p.textContent('#output-summary');console.log('extents viewBox',v.map(x=>+x.toFixed(1)),'|',sum);
 assert(inside(v,shapes),'whole drawing is on the paper');assert(/縮尺 (1:1|2:1|1:2|5:1)/.test(sum),'JIS scale: '+sum);
 assert(!(await p.isHidden('#output-range-options')));
 await p.screenshot({path:'out/print_extents.png'});
 // fit exactly
 await p.selectOption('#output-scale-mode','fit');await p.waitForTimeout(300);console.log('fit:',await p.textContent('#output-summary'));
 // no frame
 await p.uncheck('#output-range-frame');await p.waitForTimeout(300);
 assert(!(await p.innerHTML('#output-preview')).includes('font-size'),'no title block text without frame'); // ops has no text
 await p.check('#output-range-frame');await p.selectOption('#output-scale-mode','jis');
 await p.keyboard.press('Escape');await p.waitForTimeout(150);
 // selection: pick the circle only
 const a=await read(box.x+box.w/2-200,box.y+box.h/2-150),c=await read(box.x+box.w/2+200,box.y+box.h/2+150);
 const sx=(c.x-a.x)/400,sy=(c.y-a.y)/300,S=(X,Y)=>[box.x+box.w/2-200+(X-a.x)/sx,box.y+box.h/2-150+(Y-a.y)/sy];
 let [x,y]=S(50,45);await p.mouse.click(x,y);await p.waitForTimeout(200);
 await openPrint();await p.selectOption('#output-range','selection');await p.waitForTimeout(300);
 const optText=await p.textContent('#output-range option[value=selection]');console.log('selection option:',optText);
 const html=await p.innerHTML('#output-preview');const nCircle=(html.match(/<circle/g)||[]).length,nPath=(html.match(/<path/g)||[]).length;
 console.log('selection svg: circles',nCircle,'paths',nPath);assert(/1個/.test(optText));assert(nCircle>=1);
 await p.keyboard.press('Escape');await p.waitForTimeout(150);await p.keyboard.press('Escape');
 // window: choose it -> dialog closes -> two corners -> dialog back with a clip
 await openPrint();await p.selectOption('#output-range','window');await p.waitForTimeout(300);
 assert(!(await p.evaluate(()=>document.getElementById('output-dialog').open)),'dialog closes to pick');
 [x,y]=S(-5,-5);await p.mouse.move(x,y);await p.mouse.click(x,y);await p.waitForTimeout(100);
 [x,y]=S(40,65);await p.mouse.move(x,y,{steps:4});await p.waitForTimeout(100);await p.screenshot({path:'out/print_window_pick.png'});
 await p.mouse.click(x,y);await p.waitForTimeout(500);
 assert(await p.evaluate(()=>document.getElementById('output-dialog').open),'dialog back');
 assert.equal(await p.inputValue('#output-range'),'window');
 assert((await p.innerHTML('#output-preview')).includes('clip-path'),'window is clipped');
 assert(!(await p.isHidden('#output-pick-window')));
 v=await vb();assert(inside(v,{minX:-5,maxX:40,minY:-5,maxY:65}));
 await p.screenshot({path:'out/print_window.png'});
 await p.keyboard.press('Escape');await p.waitForTimeout(150);
 // remembered (window falls back to the paper next time; extents is remembered)
 await openPrint();await p.selectOption('#output-range','extents');await p.keyboard.press('Escape');await p.waitForTimeout(150);
 await p.reload();await p.waitForTimeout(900);await openPrint();
 assert.equal(await p.inputValue('#output-range'),'extents','range remembered');
 assert.deepEqual(errs,[]);console.log('PASS print-range');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
