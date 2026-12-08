const {openApp}=require('./helpers');
(async()=>{const {b,p,errs}=await openApp();
 await p.setInputFiles('#file',require('./helpers').fixture('scale2.atelier')); await p.waitForTimeout(700); console.log(await p.textContent('#status'), await p.textContent('#paper-scale-status'));
 const exp=async(name,opts)=>{await p.click('#export60');await p.click('#svg-open56');for(const [id,v] of Object.entries(opts)){const el=await p.$('#'+id);if(typeof v==='boolean'){v?await el.check():await el.uncheck();}else await el.selectOption(v);}
  const dl=p.waitForEvent('download');await p.click('#svg-save56');const d=await dl;await d.saveAs('out/'+name);console.log(name,'|',await p.textContent('#svg-message56'));await p.click('#svg-close56');};
 await exp('f_model.svg',{});await exp('g_paper.svg',{'svg-size56':'paper'});await exp('h_noann.svg',{'svg-size56':'model','svg-annot56':false});
 console.log(errs);await b.close();})();
