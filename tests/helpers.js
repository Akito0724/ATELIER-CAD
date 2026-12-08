// Shared test helpers. The built app (dist/app/app) and the baselines are served over a local HTTP server:
// file:// pages lost localStorage across reloads now and then, which made reload tests flaky.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const ROOTS={'/app/':path.join(__dirname,'../dist/app/app/'),'/baseline/':path.join(__dirname,'baseline/')};
const TYPES={'.html':'text/html; charset=utf-8','.png':'image/png','.js':'text/javascript'};
let server=null;
function serve(){if(server)return server;server=new Promise(res=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const pre=Object.keys(ROOTS).find(p=>u.startsWith(p));const f=pre&&path.join(ROOTS[pre],u.slice(pre.length)||'index.html');if(!f||!fs.existsSync(f)){r.statusCode=404;return r.end();}r.setHeader('content-type',TYPES[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(r);});s.listen(0,'127.0.0.1',()=>{s.unref();res('http://127.0.0.1:'+s.address().port);});});return server;}
const url=async(which='app')=>(await serve())+(which==='app'?'/app/index.html':'/baseline/'+which+'.html');
const DEFAULTS={'atelier-guide-v1':'done','atelier-command-always':'1'};
// Storage is seeded once per browser context (marker key), so reloads keep what the app saved.
async function newContext(b,opts={}){const ctx=await b.newContext({viewport:opts.viewport||{width:1440,height:900},acceptDownloads:true,...(opts.context||{})});
 const store={...DEFAULTS,...(opts.scale?{'atelier-ui-scale':String(opts.scale)}:{}),...(opts.storage||{})};
 await ctx.addInitScript(st=>{try{if(window===window.top&&!localStorage.getItem('__seeded')){for(const [k,v] of Object.entries(st)){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}localStorage.setItem('__seeded','1');}}catch{}},store);return ctx;}
async function openApp(opts={}){
  const b=await chromium.launch();const ctx=await newContext(b,opts);const p=await ctx.newPage();
  const errs=[]; p.on('pageerror',e=>errs.push('PAGEERR '+e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
  await p.goto(opts.url||await url(opts.which||'app')); await p.waitForTimeout(1000);
  const cmd=async c=>{await p.focus('#command-input, #command-input43');await p.keyboard.type(c);await p.keyboard.press('Enter');await p.waitForTimeout(150)};
  const click=async(x,y)=>{await p.mouse.move(x,y,{steps:3});await p.waitForTimeout(40);await p.mouse.click(x,y);await p.waitForTimeout(80)};
  const save=async()=>{const dl=p.waitForEvent('download',{timeout:5000});await p.keyboard.press('Control+s');const d=await dl;const f=path.join(__dirname,'out',Date.now()+'.atelier');await d.saveAs(f);return JSON.parse(fs.readFileSync(f,'utf8'));};
  const reload=async()=>{await p.reload();await p.waitForTimeout(900);if(await p.$('#backup-dialog[open]'))await p.click('#backup-new');};
  return {b,ctx,p,errs,cmd,click,save,reload};
}
const fixture=n=>path.join(__dirname,'fixtures',n);
module.exports={openApp,newContext,url,serve,fixture,chromium};
