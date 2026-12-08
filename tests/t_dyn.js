const {openApp}=require('./helpers');const assert=require('assert');
const near=(a,b,m)=>assert(Math.abs(a-b)<1e-9,`${m}: ${a} != ${b}`);
(async()=>{
 const {b,p,errs,cmd,click,save}=await openApp();
 const type=async t=>{await p.keyboard.type(t);await p.waitForTimeout(60)};
 // line: absolute first point, then length along cursor (ortho-ish to the right), then relative
 await cmd('L'); await p.mouse.move(600,600);
 await type('10,20'); await p.screenshot({path:'out/dyn1.png'}); await p.keyboard.press('Enter');
 await p.mouse.move(900,600,{steps:3}); // cursor right of start
 await type('100'); await p.screenshot({path:'out/dyn2.png'}); await p.keyboard.press('Enter');
 // second line: polar
 await type('#0,0'); await p.keyboard.press('Enter'); await type('50<90'); await p.keyboard.press('Enter');
 // third: relative dx,dy
 await type('0,0'); await p.keyboard.press('Enter'); await type('@30,40'); await p.keyboard.press('Enter');
 await p.keyboard.press('Escape');
 // rect
 await cmd('REC'); await type('200,100'); await p.keyboard.press('Enter'); await type('100,60'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
 // circle diameter and radius
 await cmd('C'); await type('50,50'); await p.keyboard.press('Enter'); await type('20'); await p.keyboard.press('Enter');
 await type('80,50'); await p.keyboard.press('Enter'); await type('R7.5'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
 // full-width digits
 await cmd('L'); await type('1'); await p.fill('#dyn-value','１，２'); await p.keyboard.press('Enter'); await type('@'); await p.fill('#dyn-value','＠３，４'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
 // IME-on digit: keydown with key "Process"
 await cmd('L'); await p.evaluate(()=>{document.querySelector('#canvas').focus();window.dispatchEvent(new KeyboardEvent('keydown',{key:'Process',code:'Digit7',bubbles:true}))}); const v=await p.inputValue('#dyn-value'); console.log('IME digit ->',v); if(v!=='7')throw Error('IME digit'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
 // error case: rect with single number shows message, no entity
 await cmd('REC'); await type('0,0'); await p.keyboard.press('Enter'); await type('50'); await p.keyboard.press('Enter');
 const msg=await p.textContent('#dyn-preview'); console.log('rect single number msg:',msg); await p.keyboard.press('Escape'); await p.keyboard.press('Escape');
 // polyline
 await cmd('PL'); await type('0,100'); await p.keyboard.press('Enter'); await type('@10,0'); await p.keyboard.press('Enter'); await type('@0,10'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
 const d=await save(); const E=d.entities;
 console.log(E.map(e=>e.type+' '+JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k])=>['x','y','x2','y2','r','vertices'].includes(k))))).join('\n'));
 const lines=E.filter(e=>e.type==='line');
 near(lines[0].x,10,'l0x');near(lines[0].y,20,'l0y');near(Math.hypot(lines[0].x2-lines[0].x,lines[0].y2-lines[0].y),100,'len100');
 near(lines[1].x,0,'');near(lines[1].x2,0,'polar x');near(lines[1].y2,50,'polar y');
 near(lines[2].x2,30,'rel');near(lines[2].y2,40,'rel');
 near(lines[3].x,1,'fw');near(lines[3].x2,4,'fw');near(lines[3].y2,6,'fw');
 const rect=E.find(e=>e.type==='rect'); near(Math.abs(rect.x2-rect.x),100,'w');near(Math.abs(rect.y2-rect.y),60,'h');
 const cs=E.filter(e=>e.type==='circle'); near(cs[0].r,10,'dia');near(cs[1].r,7.5,'rad');
 assert(E.filter(e=>e.type==='rect').length===1,'rect error case must not create');
 const pl=E.find(e=>e.type==='polyline'); assert(pl,'polyline'); 
 console.log('errors:',errs); assert(!errs.length);
 console.log('PASS dyn'); await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
