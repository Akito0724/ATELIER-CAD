// CSS refactoring safety net. Loads the built app in several states (window widths × themes × with every
// hidden pane/dialog revealed or not), records the computed style of every element (and ::before/::after),
// then swaps in a candidate stylesheet and reports what changed.
//   node tools/css_guard.js <candidate.css>          compare candidate with the stylesheet in dist
// As a module: const g=await guard(); await g.diff(cssText) -> [{state,el,prop,before,after}]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const {url,newContext}=require('../tests/helpers');
const STATES=[];for(const width of [1440,1100,800])for(const theme of ['paper','dark'])for(const reveal of [false,true])STATES.push({width,theme,reveal});
async function guard(){
 const b=await chromium.launch();const pages=[];
 for(const st of STATES){
  const ctx=await newContext(b,{viewport:{width:st.width,height:900},storage:{'atelier-cad-theme-pref60':st.theme}});const p=await ctx.newPage();
  await p.goto(await url());await p.waitForTimeout(700);
  await p.evaluate(reveal=>{
   window.__style=document.querySelector('head style');window.__orig=window.__style.textContent;
   if(reveal){for(const e of document.querySelectorAll('[hidden]'))if(!e.closest('#palette60')||e.id==='palette60')e.hidden=false;for(const d of document.querySelectorAll('dialog'))d.setAttribute('open','');}
   // stop animations/transitions from making snapshots time-dependent
   const s=document.createElement('style');s.textContent='*,*::before,*::after{transition:none!important;animation:none!important}';document.body.append(s);
   window.__snap=()=>{const out=[];for(const e of document.querySelectorAll('body *')){if(e.tagName==='STYLE'||e.closest('svg')&&e.tagName!=='svg')continue;
     const key=(e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):''));
     for(const pseudo of [null,'::before','::after']){const s=getComputedStyle(e,pseudo);if(pseudo&&(s.content==='none'||s.content==='normal'))continue;const o={};for(let k=0;k<s.length;k++){if(s[k].startsWith('--'))continue;o[s[k]]=s.getPropertyValue(s[k]);}out.push([key+(pseudo||''),o]);}}
     return out;};
   // Compact form: one string per element, so the baseline can stay inside the page.
   window.__flat=()=>window.__snap().map(([k,o])=>k+'\u0001'+Object.entries(o).map(([n,v])=>n+':'+v).join('\u0002'));
  },st.reveal);
  await p.waitForTimeout(600);
  await p.evaluate(()=>{window.__base=window.__flat();});
  pages.push(p);
 }
 return {
  states:STATES,
  original:()=>pages[0].evaluate(()=>window.__orig),
  async diff(css,limit=40){
   const out=[];
   for(let i=0;i<pages.length;i++){
    const d=await pages[i].evaluate(([css,limit])=>{window.__style.textContent=css;const now=window.__flat();window.__style.textContent=window.__orig;
      if(now.length!==window.__base.length)return [{el:'(element count)',prop:'',before:window.__base.length,after:now.length}];
      const out=[];for(let k=0;k<now.length;k++){if(now[k]===window.__base[k])continue;const [key,a]=window.__base[k].split('\u0001'),b=now[k].split('\u0001')[1];
        const A=Object.fromEntries(a.split('\u0002').map(x=>{const i=x.indexOf(':');return [x.slice(0,i),x.slice(i+1)];})),B=Object.fromEntries(b.split('\u0002').map(x=>{const i=x.indexOf(':');return [x.slice(0,i),x.slice(i+1)];}));
        for(const n in A)if(A[n]!==B[n]){out.push({el:key,prop:n,before:A[n],after:B[n]});if(out.length>=limit)return out;}}
      return out;},[css,limit]);
    for(const x of d){out.push({state:STATES[i],...x});if(out.length>=limit)return out;}
   }
   return out;},
  close:()=>b.close()};
}
module.exports={guard};
if(require.main===module)(async()=>{const g=await guard();const d=await g.diff(fs.readFileSync(process.argv[2],'utf8'),60);for(const x of d)console.log(JSON.stringify(x.state),x.el,x.prop,'|',x.before,'->',x.after);console.log(d.length?'DIFFERENT':'IDENTICAL');await g.close();process.exit(d.length?1:0);})();
