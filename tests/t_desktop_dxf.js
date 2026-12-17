// A DXF opened from Explorer (desktop app) starts the DXF import with the file's bytes (0.67.2).
const {chromium,newContext,url}=require('./helpers');const assert=require('assert');
(async()=>{
 const b=await chromium.launch();const ctx=await newContext(b);
 await ctx.addInitScript(()=>{const store=new Map();window.atelierDesktop={diagnostic(){},setZoom(){},openLink(){},save:()=>({canceled:true}),open:()=>({canceled:true}),
  storage:{get:k=>store.has(k)?store.get(k):null,set:(k,v)=>{store.set(k,v);},remove:k=>{store.delete(k);}},diagnostics:{openLogs(){},restartCompatible(){}},
  onFile:cb=>{window.__deliver=cb;}};});
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(await url('app'));await p.waitForTimeout(900);
 const dxf=['0','SECTION','2','ENTITIES','0','LINE','8','0','10','0','20','0','11','100','21','50','0','ENDSEC','0','EOF',''].join('\r\n');
 await p.evaluate(t=>window.__deliver({dxf:new TextEncoder().encode(t),name:'部品A.dxf'}),dxf);
 await p.waitForTimeout(400);
 const st=await p.evaluate(()=>({open:document.getElementById('dxf-dialog').open,name:document.getElementById('dxf-filename').textContent}));
 console.log(st);assert(st.open&&st.name==='部品A.dxf','DXF import dialog opened for the file');
 await p.click('#dxf-confirm').catch(async()=>{await p.click('#dxf-ok');});await p.waitForTimeout(400);
 console.log('count',await p.textContent('#count'));assert(/1/.test(await p.textContent('#count')),'line imported');
 assert.deepEqual(errs,[]);console.log('PASS desktop-dxf');await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
