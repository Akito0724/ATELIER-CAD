// Build: src/ -> dist/app/ (the Electron "resources/app" folder) and dist/app.asar.
//   node build.mjs           build the folder
//   node build.mjs --asar    also pack dist/app.asar (needs python3)
// index.template.html pulls in source files with @@include(path); they are inlined in place, so the
// result is one self-contained index.html (no network, works from file://).
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,rmSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=dirname(fileURLToPath(import.meta.url)), src=join(root,'src'), dist=join(root,'dist'), app=join(dist,'app');
const include=(text,seen=[])=>text.replace(/@@include\(([^)]+)\)/g,(_,p)=>{
  if(seen.includes(p))throw Error('include cycle: '+[...seen,p].join(' > '));
  return include(readFileSync(join(src,p),'utf8'),[...seen,p]);});
const html=include(readFileSync(join(src,'index.template.html'),'utf8'));
if(/@@include\(/.test(html))throw Error('unresolved include');
rmSync(dist,{recursive:true,force:true});mkdirSync(join(app,'app'),{recursive:true});
writeFileSync(join(app,'app/index.html'),html);
copyFileSync(join(src,'assets/icon.png'),join(app,'app/icon.png'));
for(const f of ['main.cjs','preload.cjs','package.json'])copyFileSync(join(root,'electron',f),join(app,f));
console.log('built dist/app  index.html',Buffer.byteLength(html),'bytes  version',JSON.parse(readFileSync(join(root,'electron/package.json'))).version);
if(process.argv.includes('--asar')){execFileSync('python3',[join(root,'tools/asar_pack.py'),app,join(dist,'app.asar')]);console.log('packed dist/app.asar');}
