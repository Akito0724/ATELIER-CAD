// The 「キー」 tab: select a key, change width/legend/colour, arrow keys, add keys, Raw data both ways,
// keycap view, layout image, save and reopen keeps legends and colours.
const {openApp,fixture}=require('./helpers');const assert=require('assert');const fs=require('fs');
(async()=>{const {b,p,errs,save}=await openApp();await p.evaluate(()=>{window.K=window.atelierKeyboard;});
 const keys=()=>p.evaluate(()=>K.drawingKeys(false).map(k=>({w:k.w,h:k.h,r:k.r,labels:k.labels,color:k.color,cx:+k.cx.toFixed(3),cy:+k.cy.toFixed(3)})));
 // place a 60% JIS layout; the preview follows the cursor before the click
 await p.click('#keyboard-open');await p.click('#kb-tab-make');await p.selectOption('#kb-preset','jis-60');await p.click('#kb-place');
 await p.mouse.move(300,300);await p.mouse.move(320,320,{steps:3});await p.waitForTimeout(100);
 const ghost=await p.evaluate(()=>{const c=document.getElementById('canvas').getContext('2d').getImageData(330,330,160,60).data;let n=0;for(let i=0;i<c.length;i+=4)if(c[i]>200&&c[i+1]<170&&c[i+2]<120)n++;return n;});
 console.log('preview pixels',ghost);
 await p.mouse.click(320,320);await p.waitForTimeout(200);
 let k=await keys();console.log('keys',k.length);assert.equal(k.length,66);
 assert.deepEqual(k.find(x=>x.labels.includes('無変換')).labels.filter(Boolean),['無変換']);
 // select the 1u key "Q" by clicking its centre
 const q=await p.evaluate(()=>{const k=K.drawingKeys(false).find(k=>k.labels[0]==='Q');const s=screen({x:k.cx,y:k.cy});return s;}).catch(()=>null);
 // screen() is internal; click via world->screen using the coordinate readout instead
 await p.evaluate(()=>{});
 const target=await p.evaluate(()=>{const k=K.drawingKeys(false).find(k=>k.labels[0]==='Q');return {x:k.cx,y:k.cy};});
 const read=async(x,y)=>{await p.mouse.move(x,y);await p.waitForTimeout(30);const m=(await p.textContent('#coords')).match(/X ([-\d.]+)\s+Y ([-\d.]+)/);return {x:+m[1],y:+m[2]};};
 const a=await read(400,400),c=await read(700,600),sx=(c.x-a.x)/300,sy=(c.y-a.y)/200;
 const S=(X,Y)=>[400+(X-a.x)/sx,400+(Y-a.y)/sy];
 // click on the outline of the key's switch cut-out (7mm right of centre) to select the block
 const [qx,qy]=S(target.x+7,target.y);await p.mouse.click(qx,qy);await p.waitForTimeout(150);
 assert.equal(await p.getAttribute('#insp-tab-keys','aria-selected'),'true','selecting a key opens the キー tab');
 console.log('panel:',await p.textContent('#kp-count'));
 // legend in the centre position, colour, width
 const legends=await p.$$('#kp-legends input');await legends[4].fill('ア');await legends[4].press('Tab');await p.waitForTimeout(100);
 await p.fill('#kp-w','1.5');await p.press('#kp-w','Tab');await p.waitForTimeout(100);
 await p.evaluate(()=>{const el=document.getElementById('kp-color');el.value='#1d4ed8';el.dispatchEvent(new Event('change'));});await p.waitForTimeout(100);
 k=await keys();let edited=k.find(x=>x.labels[0]==='Q');console.log('edited',edited);
 assert.equal(edited.w,1.5);assert.equal(edited.labels[4],'ア');assert.equal(edited.color,'#1d4ed8');
 // arrow keys: move right 0.25u (4.7625 mm); Shift+Right widens
 await p.click('#canvas',{position:{x:5,y:5}}).catch(()=>{});
 await p.evaluate(()=>{});
 const before=edited.cx;await p.mouse.click(...S(edited.cx+7,edited.cy));await p.waitForTimeout(100);
 await p.keyboard.press('ArrowRight');await p.waitForTimeout(100);
 k=await keys();edited=k.find(x=>x.labels[0]==='Q');console.log('moved by',(edited.cx-before).toFixed(4));assert(Math.abs(edited.cx-before-4.7625)<1e-3);
 await p.keyboard.press('Shift+ArrowRight');await p.waitForTimeout(100);k=await keys();edited=k.find(x=>x.labels[0]==='Q');assert.equal(edited.w,1.75);
 // add a key to the right
 await p.click('#kp-add-right');await p.waitForTimeout(100);k=await keys();assert.equal(k.length,67,'key added');
 // Raw data both ways
 const raw=await p.inputValue('#kp-raw');assert(/"ア"|\\nア|ア/.test(raw),'raw data shows the new legend');
 await p.fill('#kp-raw','["A","B",{"c":"#ff0000","w":2},"C"],["D"]');await p.click('#kp-raw-apply');await p.waitForTimeout(150);
 k=await keys();console.log('after raw apply',k.length,k.map(x=>x.labels[0]+':'+x.w+':'+x.color).join(' '));assert.equal(k.length,4);assert.equal(k.find(x=>x.labels[0]==='C').color,'#ff0000');
 // keycap view and image
 await p.click('#kp-view-cap');await p.waitForTimeout(100);await p.keyboard.press('f');await p.waitForTimeout(150);await p.screenshot({path:'out/keycap_view.png'});
 const dl=p.waitForEvent('download');await p.click('#kp-image-svg');await (await dl).saveAs('out/kb_layout.svg');assert(/<polygon/.test(fs.readFileSync('out/kb_layout.svg','utf8')));
 const dl2=p.waitForEvent('download');await p.click('#kp-image-png');await (await dl2).saveAs('out/kb_layout.png');
 // save and reopen keeps legends and colours
 const doc=await save();const pts=doc.entities.filter(e=>e.kbKey);console.log('saved kbKey',pts.length);assert.equal(pts.length,4);
 fs.writeFileSync('out/kb_doc.atelier',JSON.stringify(doc));await p.setInputFiles('#file','out/kb_doc.atelier');await p.waitForTimeout(500);
 k=await keys();assert.equal(k.find(x=>x.labels[0]==='C')?.color,'#ff0000','colour survives save/open');
 await p.click('#kp-view-cad');
 console.log('errors',errs);assert(!errs.length);console.log('PASS keyeditor');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
