// Hatch regions bounded by crossing lines / T-junctions, and the open-outline check (0.66).
const {openApp,fixture}=require('./helpers');const fs=require('fs');const path=require('path');const assert=require('assert');
const base=JSON.parse(fs.readFileSync(fixture('ops.atelier'),'utf8'));
let n=0;const id=()=>'e'+(++n);
const L=(x,y,x2,y2,extra={})=>({type:'line',x,y,x2,y2,id:id(),...extra});
const doc=(name,entities)=>{const f=path.join(__dirname,'out',name+'.atelier');fs.writeFileSync(f,JSON.stringify({...base,name,entities}));return f;};
const areaOf=l=>Math.abs(l.reduce((s,a,i)=>{const b=l[(i+1)%l.length];return s+a.x*b.y-b.x*a.y;},0)/2);
const hatchArea=h=>areaOf(h.loops[0])-h.loops.slice(1).reduce((s,l)=>s+areaOf(l),0);
(async()=>{
 const {b,p,errs,save,cmd}=await openApp();
 await p.addStyleTag({content:'#command-bar,#command-bar *,#command43,#command43 *{pointer-events:none!important}'});
 let S;
 const open=async f=>{await p.setInputFiles('#file',f);await p.waitForTimeout(600);await p.keyboard.press('Escape');
  const read=async(x,y)=>{await p.mouse.move(x,y);await p.waitForTimeout(30);const m=(await p.textContent('#coords')).match(/X ([-\d.]+)\s+Y ([-\d.]+)/);return {x:+m[1],y:+m[2]};};
  const a=await read(300,300),c=await read(700,600),sx=(c.x-a.x)/400,sy=(c.y-a.y)/300;S=(X,Y)=>[300+(X-a.x)/sx,300+(Y-a.y)/sy];};
 const at=async(X,Y)=>{const [x,y]=S(X,Y);await p.mouse.move(x,y,{steps:2});await p.waitForTimeout(40);await p.mouse.click(x,y);await p.waitForTimeout(120);};
 const hatches=async()=>(await save()).entities.filter(e=>e.type==='hatch');
 const statusText=()=>p.textContent('#status').catch(()=>'');

 // 1. "#" shape: four overshooting lines -> the middle square
 await open(doc('hash',[L(-10,0,40,0),L(-10,30,40,30),L(0,-10,0,40),L(30,-10,30,40)]));
 await cmd('H');await at(15,15);
 let hs=await hatches();assert.equal(hs.length,1,'hatch made from crossing lines');
 assert(Math.abs(hatchArea(hs[0])-900)<1e-3,'middle square area '+hatchArea(hs[0]));
 await p.keyboard.press('Escape');
 // DXF: hatch as lines (Jw_cad) by default, or as a HATCH entity
 const dxf=async(explode,file)=>{await p.keyboard.press('Escape');await p.click('#export-button');await p.click('#menu-dxf');await p.waitForTimeout(300);
  if((await p.isChecked('#output-explode-hatch'))!==explode)await p.click('#output-explode-hatch');
  const dl=p.waitForEvent('download');await p.click('#output-download');const d=await dl;await d.saveAs(file);await p.keyboard.press('Escape');
  const t=fs.readFileSync(file,'utf8').split(/\r\n/);const ents=[];for(let i=0;i<t.length-1;i+=2){if(t[i]==='0')ents.push(t[i+1]);}return {t,ents};};
 let r=await dxf(true,'out/hatch_lines.dxf');
 const lines=r.ents.filter(x=>x==='LINE').length;console.log('exploded: LINE',lines,'HATCH',r.ents.filter(x=>x==='HATCH').length);
 assert(lines>4+10&&!r.ents.includes('HATCH'),'hatch written as lines');
 // every hatch line lies inside the 30x30 square
 {const t=r.t;let bad=0;for(let i=0;i<t.length;i++)if(t[i]==='10'||t[i]==='11'){const x=+t[i+1],y=+t[i+3];if(t[i+2]===(t[i]==='10'?'20':'21')&&(x<-10.0001||x>40.0001))bad++;}assert.equal(bad,0);}
 r=await dxf(false,'out/hatch_entity.dxf');assert(r.ents.includes('HATCH'),'HATCH kept when unchecked');
 await p.click('#export-button');await p.click('#menu-dxf');await p.waitForTimeout(200);assert.equal(await p.isChecked('#output-explode-hatch'),false,'choice remembered');await p.click('#output-explode-hatch');await p.keyboard.press('Escape');

 // 2. rect split by a line from edge to edge (T-junctions) -> only the clicked half
 await open(doc('split',[{type:'rect',x:0,y:0,x2:100,y2:60,id:id()},L(40,0,40,60)]));
 await cmd('H');await at(70,30);
 hs=await hatches();assert.equal(hs.length,1);assert(Math.abs(hatchArea(hs[0])-3600)<1e-3,'right part 60x60, got '+hatchArea(hs[0]));
 await p.keyboard.press('Escape');

 // 3. a centre line (dash-dot) through the rect does not split it; the circle stays an island
 await open(doc('centre',[{type:'rect',x:0,y:0,x2:100,y2:60,id:id()},{type:'circle',x:50,y:30,r:10,id:id()},L(-10,30,110,30,{appearance:{lineType:'dashdot'}})]));
 await cmd('H');await at(20,20);
 hs=await hatches();assert.equal(hs.length,1);assert(Math.abs(hatchArea(hs[0])-(6000-Math.PI*100))<2,'rect minus circle, got '+hatchArea(hs[0]));
 assert(hs[0].boundaries.length,'closed outline keeps following edits');
 await p.keyboard.press('Escape');

 // 4. outline with a 0.4 mm gap at one corner and a 3 mm gap elsewhere -> shown, then closed
 await open(doc('gap',[L(0,0,100,0),L(100,0,100,59.6),L(100,60,0,60),L(0,60,0,33),L(0,30,0,0)]));
 await cmd('H');await at(50,30);
 assert.equal((await hatches()).length,0,'open outline is not hatched');
 const check=await p.evaluate(()=>({gaps:document.querySelector('#hatch-check .hc-summary')?.textContent,next:!!document.querySelector('[data-hc=next]'),close:!!document.querySelector('[data-hc=close]')}));
 console.log('summary:',check.gaps,'| status:',await statusText());
 assert(/すき間 2 か所/.test(check.gaps),'two gaps found');assert(check.next&&check.close);
 await p.screenshot({path:'out/hatchcheck_gaps.png'});
 await p.click('[data-hc=next]');await p.waitForTimeout(150);
 assert(/1\/2/.test(await p.textContent('[data-hc=next]')),'next shows position');
 await p.screenshot({path:'out/hatchcheck_next.png'});
 await p.click('[data-hc=close]');await p.waitForTimeout(300);
 const d=await save();hs=d.entities.filter(e=>e.type==='hatch');
 console.log('after close:',d.entities.map(e=>e.type).join(','),'| status:',await statusText());
 assert.equal(hs.length,1,'hatched after closing the gaps');assert(Math.abs(hatchArea(hs[0])-6000)<1e-3,'full rect '+hatchArea(hs[0]));
 assert.equal(d.entities.filter(e=>e.type==='line').length,5,'gaps closed by moving line ends, no extra lines');
 await p.keyboard.press('Escape');

 // 5. an end that stops short of another line (T without touching) -> a connector is added
 await open(doc('tee',[{type:'rect',x:0,y:0,x2:100,y2:60,id:id()},L(40,0,40,58)]));
 await cmd('H');await at(20,30);
 // the rect itself is closed, so this hatches the whole rect (the line does not split it yet)
 hs=await hatches();assert.equal(hs.length,1);
 await p.keyboard.press('Control+z');await p.waitForTimeout(200);
 await cmd('H');
 await p.click('[data-hc=run]');await p.waitForTimeout(200);
 assert(/すき間 1 か所/.test(await p.textContent('#hatch-check .hc-summary')),'short end found');
 await p.click('[data-hc=close]');await p.waitForTimeout(300);
 await at(20,30);
 hs=await hatches();assert.equal(hs.length,1);assert(Math.abs(hatchArea(hs[0])-2400)<1e-3,'left part after joining, got '+hatchArea(hs[0]));

 assert.deepEqual(errs,[]);console.log('OK hatchcheck');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
