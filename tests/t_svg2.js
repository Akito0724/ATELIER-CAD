const {openApp}=require('./helpers');const fs=require('fs');const assert=require('assert');
(async()=>{const {b,p,errs}=await openApp();
 await p.setInputFiles('#file',require('./helpers').fixture('scale2.atelier')); await p.waitForTimeout(700); console.log(await p.textContent('#status'), await p.textContent('#paper-scale-status'));
 const exp=async(name,opts)=>{await p.click('#export-button');await p.click('#svg-open');for(const [id,v] of Object.entries(opts)){const el=await p.$('#'+id);if(typeof v==='boolean'){v?await el.check():await el.uncheck();}else await el.selectOption(v);}
  const dl=p.waitForEvent('download');await p.click('#svg-save');const d=await dl;await d.saveAs('out/'+name);const msg=await p.textContent('#svg-message');assert(/SVGを保存しました/.test(msg),name+': '+msg);assert(/<svg[^>]*viewBox/.test(fs.readFileSync('out/'+name,'utf8')),name+' is not an SVG');console.log(name,'|',msg);await p.click('#svg-close');};
 await exp('f_model.svg',{});await exp('g_paper.svg',{'svg-size':'paper'});await exp('h_noann.svg',{'svg-size':'model','svg-annot':false});
 console.log(errs);assert(!errs.length);console.log('PASS svg-scale');await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
