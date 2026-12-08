const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{
 const {b,p,errs}=await openApp();
 const pick=async(o)=>{await p.click('#toolbar60 [data-tool="hole56"]');await p.waitForTimeout(150);
   if(o.board){await p.click('#hole-tab-board59');await p.selectOption('#board-kind59',o.board);await p.selectOption('#board-hole59',o.kind);}
   else{await p.click('#hole-tab-hole59');await p.selectOption('#hole-kind59',o.kind);await p.selectOption('#hole-size59',o.size);if(o.grade)await p.selectOption('#hole-grade59',o.grade);}
   const sum=await p.textContent('#hole-summary59');await p.click('#hole-place59');await p.waitForTimeout(100);return sum;};
 const place=async xy=>{await p.mouse.move(700,450);await p.keyboard.type(xy);await p.keyboard.press('Enter');await p.waitForTimeout(150);};
 console.log(await pick({kind:'clear',size:'M4',grade:'2'})); await place('50,50'); await place('80,50');
 console.log('guide:',await p.textContent('#operation-guide'));
 await p.keyboard.press('Escape');
 console.log(await pick({kind:'tap',size:'M3'})); await place('50,90'); await p.keyboard.press('Escape');
 console.log(await pick({kind:'cbore',size:'M6'})); await place('100,90'); await p.keyboard.press('Escape');
 console.log(await pick({kind:'clear',size:'M8',grade:'1'})); await place('140,90'); await p.keyboard.press('Escape');
 console.log(await pick({board:'rpi4',kind:'clear'})); await place('200,40'); await p.keyboard.press('Escape');
 console.log(await pick({board:'uno',kind:'tap'})); await place('320,40'); await p.keyboard.press('Escape');
 await p.screenshot({path:'out/holes.png'});
 const dl=p.waitForEvent('download');await p.keyboard.press('Control+s');const d=JSON.parse(require('fs').readFileSync(await (await dl).path(),'utf8'));
 const E=d.entities,C=E.filter(e=>e.type==='circle');
 const at=(x,y)=>C.filter(c=>Math.abs(c.x-x)<1e-9&&Math.abs(c.y-y)<1e-9).map(c=>+(c.r*2).toFixed(4)).sort((a,b)=>a-b);
 console.log('M4通し2級 @50,50 ->',at(50,50),' @80,50 ->',at(80,50));assert.deepEqual(at(50,50),[4.5]);
 console.log('M3タップ ->',at(50,90));assert.deepEqual(at(50,90),[2.5]);
 console.log('M6ざぐり ->',at(100,90));assert.deepEqual(at(100,90),[6.6,11]);
 console.log('M8通し1級 ->',at(140,90));assert.deepEqual(at(140,90),[8.4]);
 const pi=[[3.5,3.5],[61.5,3.5],[3.5,52.5],[61.5,52.5]].map(([x,y])=>at(200+x,40+y));console.log('RPi 4穴 ->',JSON.stringify(pi));pi.forEach(v=>assert.deepEqual(v,[2.9]));
 const uno=[[13.97,2.54],[15.24,50.8],[66.04,7.62],[66.04,35.56]].map(([x,y])=>at(320+x,40+y));console.log('UNO 4穴 ->',JSON.stringify(uno));uno.forEach(v=>assert.deepEqual(v,[2.5]));
 const rects=E.filter(e=>e.type==='rect');console.log('基板外形',rects.map(r=>`${+(r.x2-r.x).toFixed(2)}×${+(r.y2-r.y).toFixed(2)}`).join(', '));
 const blocks=new Set(E.filter(e=>e.block).map(e=>e.block.id));console.log('blocks',blocks.size,'defs',d.blocks?.map(x=>x.name));assert.equal(blocks.size,2);
 console.log('centermarks',E.filter(e=>e.type==='centermark').length,'texts',E.filter(e=>e.type==='text').map(t=>t.text).join(' / '));
 console.log('errors',errs);assert(!errs.length);console.log('PASS holes');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
