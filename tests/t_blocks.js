const {openApp,fixture}=require('./helpers');
(async()=>{
 for(const [tag,which] of [['orig','orig'],['new','app']]){
  const {b,p,errs}=await openApp({which});
  await p.setInputFiles('#file',fixture('blocks.atelier')); await p.waitForTimeout(1500);
  console.log(tag,'count',await p.textContent('#count'),await p.textContent('#status'));
  await p.click('#command-input, #command-input43'); await p.keyboard.type('L'); await p.keyboard.press('Enter');
  const frame=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  let t=Date.now(); for(let i=0;i<5;i++){await p.mouse.move(600+i*7,500);await frame();} console.log(tag,'move frame',(Date.now()-t)/5,'ms');
  if(errs.length)console.log(errs); await b.close();
 }
})();
