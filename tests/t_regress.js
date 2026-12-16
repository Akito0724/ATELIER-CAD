// Runs the same geometric operations on the original and the modified app and compares the results.
const {openApp,fixture}=require('./helpers');const fs=require('fs');
async function run(which){
 const {b,p,errs,save,cmd}=await openApp({which});
 await p.setInputFiles('#file',fixture('ops.atelier')); await p.waitForTimeout(700);
 await p.addStyleTag({content:'#command-bar,#command-bar *,#command43,#command43 *{pointer-events:none!important}'});
 // calibrate world->screen from the coordinate readout
 const read=async(x,y)=>{await p.mouse.move(x,y);await p.waitForTimeout(30);const t=await p.textContent('#coords');const m=t.match(/X ([-\d.]+)\s+Y ([-\d.]+)/);return {x:+m[1],y:+m[2]};};
 await cmd('ZZZ'); await p.keyboard.press('Escape');  // no-op, keeps select tool
 const a=await read(300,300), c=await read(700,600);
 const sx=(c.x-a.x)/400, sy=(c.y-a.y)/300;
 const S=(X,Y)=>[300+(X-a.x)/sx, 300+(Y-a.y)/sy];
 const at=async(X,Y)=>{const [x,y]=S(X,Y);await p.mouse.move(x,y,{steps:2});await p.waitForTimeout(40);await p.mouse.click(x,y);await p.waitForTimeout(80);};
 const esc=async()=>{await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(60)};
 // trim: remove the part of the horizontal line left of the rect, and inside circle
 await cmd('TR'); await p.waitForTimeout(150); await at(-10,30); await p.waitForTimeout(150); await at(50,30); await p.waitForTimeout(150); await at(30,128.82); await p.waitForTimeout(150); await at(110,30); await esc();
 // fillet R10 on the corner
 await cmd('FILLET'); await esc(); 
 const filletBtn=await p.$('[data-tool="fillet"], #tool-fillet'); 
 // extend
 await cmd('EX'); await at(248,10); await esc();
 // offset 10 of the rect's top edge region (rect -> offset whole rect)
 // hatch inside rect (outside circle)
 await cmd('H'); await at(10,10); await esc();
 // line from snapped intersection (circle x rect? use rect corner + circle quadrant)
 await cmd('L'); await at(100.3,59.7); await at(65.2,30.1); await esc();
 const d=await save(); await b.close();
 return {ents:d.entities.map(({id,block,...e})=>e), errs};
}
// 0.66: hatch picks the smallest region (the trimmed line now splits the rect), so its boundaries differ by design;
// t_hatchcheck.js covers hatch regions.
const strip=o=>JSON.parse(JSON.stringify(o,(k,v)=>['id','entityId','userLayer','appearance','circleId','loops','boundaries'].includes(k)?undefined:(typeof v==='number'?Math.round(v*1e6)/1e6:v)));
(async()=>{
 const A=await run('orig'), B=await run('app');
 fs.writeFileSync('out/regress_orig.json',JSON.stringify(A.ents,null,1)); fs.writeFileSync('out/regress_new.json',JSON.stringify(B.ents,null,1));
 const sa=JSON.stringify(strip(A.ents)), sb=JSON.stringify(strip(B.ents));
 console.log('orig',A.ents.length,'entities', A.ents.map(e=>e.type).join(','));
 console.log('new ',B.ents.length,'entities', B.ents.map(e=>e.type).join(','));
 console.log('errors', A.errs, B.errs);
 console.log(sa===sb?'PASS regress (identical geometry)':'FAIL regress: results differ');
 process.exit(sa===sb?0:1);
})();
