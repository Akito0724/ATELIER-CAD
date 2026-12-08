const {openApp}=require('./helpers');const fs=require('fs');const assert=require('assert');
(async()=>{
 const {b,p,errs,cmd}=await openApp();
 const type=async t=>{await p.keyboard.type(t);await p.waitForTimeout(40)};
 const go=async(c,pts)=>{await cmd(c);for(const t of pts){await type(t);await p.keyboard.press('Enter');}await p.keyboard.press('Escape');await p.keyboard.press('Escape');};
 await go('REC',['0,0','100,60']); await go('C',['50,30','20']);
 const exp=async(name,opts)=>{await p.click('#export60');await p.click('#svg-open56');
  for(const [id,v] of Object.entries(opts)){const el=await p.$('#'+id);if(typeof v==='boolean'){v?await el.check():await el.uncheck();}else await el.selectOption(v);}
  const dl=p.waitForEvent('download');await p.click('#svg-save56');const d=await dl;await d.saveAs('out/'+name);const msg=await p.textContent('#svg-message56');assert(/SVGを保存しました/.test(msg),name+': '+msg);assert(/<svg[^>]*viewBox/.test(fs.readFileSync('out/'+name,'utf8')),name+' is not an SVG');console.log(name,'|',msg);await p.click('#svg-close56');};
 await exp('a_model.svg',{});
 // paper scale 1:2 test: change scale via JS-free route: set through status button popup is complex -> modify drawing scale via file reload
 await exp('b_hair.svg',{'svg-hairline56':true});
 await exp('c_paper.svg',{'svg-scope56':'paper','svg-hairline56':false});
 await exp('d_black.svg',{'svg-scope56':'all','svg-color56':'black'});
 // selected only: select circle by clicking? use Ctrl+A then export selected
 await p.keyboard.press('Escape'); await p.click('#canvas',{position:{x:5,y:5}}).catch(()=>{}); await p.keyboard.press('Control+a');
 await exp('e_sel.svg',{'svg-scope56':'selected'});
 console.log('errors',errs); assert(!errs.length); console.log('PASS svg'); await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
