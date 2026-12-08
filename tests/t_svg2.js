const {openApp}=require('./helpers');const fs=require('fs');const assert=require('assert');
(async()=>{const {b,p,errs}=await openApp();
 await p.setInputFiles('#file',require('./helpers').fixture('scale2.atelier')); await p.waitForTimeout(700); console.log(await p.textContent('#status'), await p.textContent('#paper-scale-status'));
 const exp=async(name,opts)=>{await p.click('#export60');await p.click('#svg-open56');for(const [id,v] of Object.entries(opts)){const el=await p.$('#'+id);if(typeof v==='boolean'){v?await el.check():await el.uncheck();}else await el.selectOption(v);}
  const dl=p.waitForEvent('download');await p.click('#svg-save56');const d=await dl;await d.saveAs('out/'+name);const msg=await p.textContent('#svg-message56');assert(/SVGを保存しました/.test(msg),name+': '+msg);assert(/<svg[^>]*viewBox/.test(fs.readFileSync('out/'+name,'utf8')),name+' is not an SVG');console.log(name,'|',msg);await p.click('#svg-close56');};
 await exp('f_model.svg',{});await exp('g_paper.svg',{'svg-size56':'paper'});await exp('h_noann.svg',{'svg-size56':'model','svg-annot56':false});
 console.log(errs);assert(!errs.length);console.log('PASS svg-scale');await b.close();})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
