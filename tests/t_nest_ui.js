const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{
 const {b,p,errs,cmd}=await openApp();
 const type=async t=>{await p.keyboard.type(t);await p.waitForTimeout(30);await p.keyboard.press('Enter');await p.waitForTimeout(50);};
 const rect=async(x,y,w,h)=>{await cmd('REC');await type(`${x},${y}`);await type(`${w},${h}`);await p.keyboard.press('Escape');await p.keyboard.press('Escape');};
 // cabinet parts drawn as rectangles (2 side panels, 2 top/bottom, 3 shelves, 1 back)
 await rect(0,0,300,900);await rect(320,0,300,900);await rect(640,0,300,600);await rect(960,0,300,600);
 for(const x of [1280,1580,1880])await rect(x,0,280,560);await rect(0,950,600,900);
 await p.keyboard.press('Control+a');await p.waitForTimeout(200);
 await p.click('#export60');await p.click('#nest-open59');await p.waitForTimeout(200);
 const rows=await p.$$eval('#nest-rows59 tr',trs=>trs.map(tr=>[...tr.querySelectorAll('input')].map(i=>i.type==='checkbox'?i.checked:i.value).join(' | ')));
 console.log('読み込んだ部品:\n  '+rows.join('\n  '));console.log(await p.textContent('#nest-sel-note59'));
 // rename and forbid rotation for the side panels (grain direction)
 await p.fill('#nest-rows59 tr:nth-child(1) input[data-k=name]','側板');
 await p.uncheck('#nest-rows59 tr:nth-child(1) input[data-k=rot]');
 await p.selectOption('#nest-saw59','2');await p.fill('#nest-trim59','5');
 await p.screenshot({path:'out/nest_dialog.png'});
 await p.click('#nest-run59');await p.waitForTimeout(800);
 console.log('status:',await p.textContent('#status'));
 console.log('tabs:',await p.$$eval('.document-tab, [role=tab]',ts=>ts.map(t=>t.textContent.trim()).filter(Boolean).slice(0,12).join(' / ')));
 console.log('count:',await p.textContent('#count'));
 await p.screenshot({path:'out/nest_result.png'});
 const dl=p.waitForEvent('download');await p.keyboard.press('Control+s');const d=JSON.parse(require('fs').readFileSync(await (await dl).path(),'utf8'));
 const texts=d.entities.filter(e=>e.type==='text').map(t=>t.text);
 console.log('scale 1:'+Math.round(1/d.paper.scale),'rects',d.entities.filter(e=>e.type==='rect').length,'\n  '+texts.filter(t=>/カットリスト|側板|必要な板|鋸刃|外側|板1/.test(t)).join('\n  '));
 assert(texts.some(t=>t.includes('刃は線の外側')));
 console.log('errors',errs);assert(!errs.length);console.log('PASS nest-ui');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
