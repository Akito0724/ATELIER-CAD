const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{
 const {b,p,errs}=await openApp();
 const pick=async o=>{await p.click('#bolt-open60');await p.waitForTimeout(120);await p.selectOption('#bolt-kind60',o.kind);await p.selectOption('#bolt-size60',o.size);await p.fill('#bolt-len60',String(o.len));await p.selectOption('#bolt-view60',o.view||'side');await p.selectOption('#bolt-dir60',o.dir||'down');await p.dispatchEvent('#bolt-len60','input');const sum=await p.textContent('#hole-summary59');await p.click('#hole-place59');await p.waitForTimeout(80);return sum;};
 const place=async xy=>{await p.mouse.move(700,450);await p.keyboard.type(xy);await p.keyboard.press('Enter');await p.waitForTimeout(150);};
 const cases=[
  {kind:'socket',size:'M8',len:30,at:'0,0'},{kind:'socket',size:'M8',len:30,at:'40,0'},
  {kind:'hex',size:'M10',len:80,at:'80,0'},
  {kind:'pan',size:'M4',len:12,at:'120,0'},{kind:'panjp',size:'M3',len:10,at:'150,0'},
  {kind:'csk',size:'M4',len:20,at:'180,0'},
  {kind:'socket',size:'M6',len:25,at:'230,0',dir:'right'},
  {kind:'hex',size:'M8',len:40,at:'300,0',view:'both'},
  {kind:'csk',size:'M5',len:16,at:'350,40',view:'top'}];
 for(const c of cases){console.log(await pick(c));await place(c.at);await p.keyboard.press('Escape');}
 await p.screenshot({path:'out/bolts.png'});
 const dl=p.waitForEvent('download');await p.keyboard.press('Control+s');const d=JSON.parse(require('fs').readFileSync(await (await dl).path(),'utf8'));
 const E=d.entities,groups=new Map();for(const e of E)if(e.block){if(!groups.has(e.block.id))groups.set(e.block.id,{name:d.blocks.find(x=>x.id===e.block.definitionId).name,es:[]});groups.get(e.block.id).es.push(e);}
 const bbox=es=>{let a=[1e9,1e9,-1e9,-1e9];for(const e of es){const pts=e.type==='line'?[[e.x,e.y],[e.x2,e.y2]]:[[e.x-e.r,e.y-e.r],[e.x+e.r,e.y+e.r]];for(const [x,y] of pts){a=[Math.min(a[0],x),Math.min(a[1],y),Math.max(a[2],x),Math.max(a[3],y)];}}return a.map(v=>Math.round(v*1000)/1000);};
 const solid=es=>es.filter(e=>!e.feature&&!e.appearance);
 for(const [id,g] of groups){const bb=bbox(solid(g.es));console.log(`${g.name.padEnd(24)} 外形 x:${bb[0]}〜${bb[2]}  y:${bb[1]}〜${bb[3]}  細線${g.es.filter(e=>e.appearance?.width).length} 中心線${g.es.filter(e=>e.feature==='center').length}`);}
 const G=[...groups.values()],find=(n,i=0)=>G.filter(g=>g.name===n)[i];
 // socket M8x30 pointing down from (0,0): head dk13 k8 above, shank to y=-30, full thread (30 < b28+2d16)
 let bb=bbox(solid(find('六角穴付きボルト M8×30').es));assert.deepEqual(bb,[-6.5,-30,6.5,8]);
 bb=bbox(solid(find('六角ボルト M10×80').es));const e10=16/Math.cos(Math.PI/6);assert(Math.abs(bb[2]-80-e10/2)<1e-3&&bb[3]===6.4&&bb[1]===-80);
 const hexThreadEnd=find('六角ボルト M10×80').es.filter(e=>e.type==='line'&&!e.appearance&&!e.feature&&Math.abs(e.y-e.y2)<1e-9&&Math.abs(e.y-(-54))<1e-6);console.log('M10×80 ねじ部終わりの線 y=-54（ねじ長さ26）:',hexThreadEnd.length===1);assert(hexThreadEnd.length===1);
 bb=bbox(solid(find('十字穴付き皿小ねじ M4×20').es));assert.deepEqual(bb,[175.8,-20,184.2,0]);
 bb=bbox(solid(find('六角穴付きボルト M6×25').es));assert.deepEqual(bb,[224,-5,255,5]);
 const n=d.blocks.filter(x=>x.name==='六角穴付きボルト M8×30');console.log('M8×30を2本置いたときの定義数:',n.length,' インスタンス:',G.filter(g=>g.name==='六角穴付きボルト M8×30').length);assert.equal(n.length,1);
 console.log('errors',errs);assert(!errs.length);console.log('PASS bolts');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
