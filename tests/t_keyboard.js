// Keyboard layouts: presets place the right number of keys at the right pitch; KLE export -> import round-trips;
// board outline and Edge.Cuts DXF; split generator; KLE/VIA/QMK parsing.
const {openApp}=require('./helpers');const assert=require('assert');const fs=require('fs');
(async()=>{const {b,p,errs}=await openApp();await p.evaluate(()=>{window.K=window.atelierKeyboard;});
 const place=async(opts)=>{await p.click('#keyboard-open');await p.click('#kb-tab-make');for(const [id,v] of Object.entries(opts)){const el=await p.$('#'+id);if(typeof v==='boolean'){v?await el.check():await el.uncheck();}else if(await el.evaluate(e=>e.tagName)==='SELECT')await el.selectOption(String(v));else await el.fill(String(v));}
  const summary=await p.textContent('#kb-summary');await p.click('#kb-place');await p.focus('#command-input');await p.keyboard.press('Escape');
  // place by typing the top-left coordinate
  await p.click('#canvas',{position:{x:600,y:400}}).catch(()=>{});return summary;};
 const keysIn=()=>p.evaluate(()=>atelierKeyboard.placedKeyNames());
 // JIS full size
 let s=await place({'kb-preset':'jis-full','kb-switch':'mx'});console.log('JIS full:',s);
 let names=await keysIn();console.log('placed',names.length,'keys;',[...new Set(names)].length,'kinds');
 assert.equal(names.length,109,'JIS full has 109 keys');assert(/109キー・428.625 × 123.825 mm/.test(s),s);
 assert(names.includes('キー 1.25u×2u（L字） MX'),'JIS Enter is an L-shaped key');
 // export KLE and read it back
 const kle=await p.evaluate(()=>K.toKLE(K.drawingKeys(false)));fs.writeFileSync('out/kb_jis.json',kle);
 const back=await p.evaluate(k=>{const a=K.keysFrom(JSON.parse(k));return a.length;},kle);assert.equal(back,109);
 const same=await p.evaluate(k=>{const orig=K.keysFrom(K.presetRows('jis-full')).map(K.centre),got=K.keysFrom(JSON.parse(k)).map(K.centre);const key=c=>c.x.toFixed(3)+','+c.y.toFixed(3);const A=new Set(orig.map(key));return got.every(c=>A.has(key(c)))&&got.length===orig.length;},kle);
 assert(same,'exported key centres match the preset');
 const labels=JSON.parse(kle).flat().filter(x=>typeof x==='string');assert(labels.includes('無変換')&&labels.includes('Enter'),'labels exported');
 // outline + DXF
 const out=await p.evaluate(()=>{const k=K.drawingKeys(false),es=K.outline(k,5,3,'rect');const xs=es.flatMap(e=>e.type==='line'?[e.x,e.x2]:[e.x-e.r,e.x+e.r]),ys=es.flatMap(e=>e.type==='line'?[e.y,e.y2]:[e.y-e.r,e.y+e.r]);return {n:es.length,arcs:es.filter(e=>e.type==='arc').length,w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)};});
 console.log('outline',out);assert.equal(out.arcs,4);assert(Math.abs(out.w-(428.625+10))<0.01&&Math.abs(out.h-(123.825+10))<0.01,'outline = layout + 2 x margin');
 await p.click('#keyboard-open');await p.click('#kb-tab-kicad');console.log('found:',await p.textContent('#kb-found'));
 const dl=p.waitForEvent('download');await p.click('#kb-export-dxf');const d=await dl;await d.saveAs('out/kb_edge.dxf');const dxf=fs.readFileSync('out/kb_edge.dxf','utf8');
 assert(/\bLINE\b/.test(dxf)&&/\bARC\b/.test(dxf),'DXF has lines and arcs');console.log('dxf:',await p.textContent('#kb-message'));
 const dl2=p.waitForEvent('download');await p.click('#kb-export-kle');await (await dl2).saveAs('out/kb_export.json');
 await p.click('#kb-close2');
 // BOM counts keys by size
 await p.click('#bom-open');const bom=await p.$$eval('#bom-rows tr',r=>r.map(t=>[...t.querySelectorAll('input,td')].map(x=>x.value??x.textContent).join('|')));console.log('BOM rows',bom.length);assert(bom.some(t=>/キー 1u MX/.test(t)));
 // split keyboard, Choc
 await p.keyboard.press('Control+n');await p.waitForTimeout(200);
 s=await place({'kb-preset':'split','kb-switch':'choc','kb-rows':'3','kb-cols':'6','kb-thumbs':'3','kb-thumb-angle':'12'});console.log('split:',s);
 names=await keysIn();assert.equal(names.length,42,'3x6+3 split = 42 keys');assert(names.some(n=>/°$/.test(n)),'rotated thumb keys');
 const groups=await p.evaluate(()=>{const k=K.drawingKeys(false);return {sw:k[0].sw.name,outlines:K.outline(k,4,2,'hull').filter(e=>e.type==='arc').length};});
 console.log('split',groups);assert.equal(groups.sw,'Choc');
 const kle2=await p.evaluate(()=>K.toKLE(K.drawingKeys(false)));const rt=await p.evaluate(k=>K.keysFrom(JSON.parse(k)).filter(x=>x.r).length,kle2);assert.equal(rt,4,'rotated keys keep r/rx/ry');
 // ortholinear sizes (and the 2u middle space)
 for(const [id,n] of [['ortho-4x10',40],['ortho-4x12',48],['ortho-5x12',60],['ortho-5x14',70],['ortho-5x15',75],['ortho-6x15',90]]){const c=await p.evaluate(id=>K.keysFrom(K.presetRows(id)).length,id);assert.equal(c,n,id);}
 await p.click('#keyboard-open');await p.click('#kb-tab-make');await p.selectOption('#kb-preset','ortho-5x14');await p.selectOption('#kb-switch','mx');await p.check('#kb-mit');assert(/^69キー・266.7 × 95.25 mm/.test(await p.textContent('#kb-summary')));await p.uncheck('#kb-mit');await p.click('#kb-cancel');
 // parsers: relaxed KLE raw data, VIA, QMK
 const n1=await p.evaluate(()=>K.keysFrom(K.parseText('["Esc","Q"],[{w:1.5},"Tab"]')).length);assert.equal(n1,3);
 const n2=await p.evaluate(()=>K.keysFrom({layouts:{keymap:[["0,0","0,1"],["1,0"]]}}).length);assert.equal(n2,3);
 const n3=await p.evaluate(()=>K.keysFrom({layouts:{LAYOUT:{layout:[{x:0,y:0},{x:1,y:0,w:2}]}}}).length);assert.equal(n3,2);
 await p.screenshot({path:'out/kb_split.png'});
 console.log('errors',errs);assert(!errs.length);console.log('PASS keyboard');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
