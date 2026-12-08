// Screenshots for README.md and the site -> docs/images/. Run after `node build.mjs`:
//   node tools/readme_shots.js          README (1x)
//   node tools/readme_shots.js --site   site (2x, then converted to .webp)
const {openApp}=require('../tests/helpers');const path=require('path');
const out=n=>path.join(__dirname,'../docs/images',n);
const scale=process.argv.includes('--site')?2:1,suffix=scale===2?'@2x':'';
const shot=async(theme,name,setup)=>{
 name=name.replace('.png',suffix+'.png');
 const {b,p}=await openApp({viewport:{width:1440,height:860},context:{deviceScaleFactor:scale},storage:{'atelier-cad-theme-pref60':theme}});
 await setup(p);await p.waitForTimeout(400);await p.screenshot({path:out(name)});await b.close();};
const sample=async p=>{await p.evaluate(()=>window.openSamples());await p.click('[data-sample="0"]');await p.waitForTimeout(400);await p.click('#fit');};
const keyboard=async p=>{await p.click('#keyboard-open');await p.click('#kb-tab-make');await p.selectOption('#kb-preset','jis-60');await p.click('#kb-place');
 await p.mouse.move(380,300,{steps:3});await p.mouse.click(380,300);await p.waitForTimeout(200);await p.keyboard.press('Escape');
 await p.click('#insp-tab-keys');await p.click('#kp-view-cap');await p.click('#fit');await p.mouse.move(670,400);for(let i=0;i<3;i++){await p.mouse.wheel(0,-120);await p.waitForTimeout(60);}await p.mouse.move(700,700);};
(async()=>{
 await shot('paper','main.png',sample);
 await shot('dark','dark.png',sample);
 await shot('paper','keyboard.png',keyboard);
 await shot('paper','help.png',async p=>{await p.click('#settings-button');await p.click('#help-open');await p.waitForTimeout(300);});
 if(scale===2){const {execFileSync}=require('child_process');execFileSync('python3',['-c',`import glob,os
from PIL import Image
for f in glob.glob('${path.join(__dirname,'../docs/images')}/*@2x.png'):
  Image.open(f).convert('RGB').save(f.replace('@2x.png','@2x.webp'),quality=82,method=6);os.remove(f)`]);}
 console.log('done');
})().catch(e=>{console.error(e);process.exit(1)});
