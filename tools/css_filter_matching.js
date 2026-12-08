// Keeps only candidates whose rule selector matches at least one element with every pane/dialog revealed,
// so styles for elements that exist only later (created on demand) are never judged "unused".
const fs=require('fs');const {chromium}=require('playwright');const {url,newContext}=require('../tests/helpers');
(async()=>{const f=process.argv[2];const c=JSON.parse(fs.readFileSync(f,'utf8'));
 const b=await chromium.launch();const ctx=await newContext(b);const p=await ctx.newPage();await p.goto(await url());await p.waitForTimeout(700);
 const sels=c.spans.map(([a])=>{const before=c.css.slice(0,a);const open=before.lastIndexOf('{'),close=before.lastIndexOf('}');const start=Math.max(close,before.lastIndexOf('}',open))+1;return c.css.slice(Math.max(close+1,0),open).trim();});
 const ok=await p.evaluate(sels=>{for(const e of document.querySelectorAll('[hidden]'))e.hidden=false;for(const d of document.querySelectorAll('dialog'))d.setAttribute('open','');
   return sels.map(s=>{try{return !!document.querySelector(s.replace(/::?(before|after)\b/g,''));}catch{return false;}});},sels);
 const kept=c.spans.filter((_,i)=>ok[i]);console.log('matching',kept.length,'of',c.spans.length);
 fs.writeFileSync(f,JSON.stringify({css:c.css,spans:kept}));await b.close();})();
