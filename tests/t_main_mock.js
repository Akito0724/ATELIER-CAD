// Runs main.cjs against a fake 'electron' module: checks the menu bar is gone and the support IPC works and is guarded.
const Module=require('module'),path=require('path'),os=require('os'),fs=require('fs'),{pathToFileURL}=require('url');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'atl-'));const calls=[];let readyCb;const handlers={};
const entryUrl=pathToFileURL(path.join(__dirname,'../dist/app','app','index.html')).href;
const sent=[];const wc={on(){},once(){},setWindowOpenHandler(){},session:{setPermissionRequestHandler(){},on(){}},send:(ch,payload)=>sent.push([ch,payload]),isDestroyed:()=>false};wc.mainFrame={url:entryUrl};
const fake={
 app:{getPath:()=>tmp,getVersion:()=>'0.58.0',requestSingleInstanceLock:()=>true,on(){},whenReady:()=>({then:f=>{readyCb=f;}}),isReady:()=>true,disableHardwareAcceleration(){},relaunch:o=>calls.push(['relaunch',o.args]),quit:()=>calls.push(['quit'])},
 BrowserWindow:function(){this.webContents=wc;this.loadFile=()=>Promise.resolve();this.isDestroyed=()=>false;this.on=()=>{};},
 dialog:{showMessageBox:()=>Promise.resolve({response:2}),showErrorBox(){}},
 ipcMain:{on:(ch,f)=>{handlers[ch]=f;}},
 Menu:{setApplicationMenu:m=>calls.push(['menu',m===null?'null':'MENU']),buildFromTemplate:t=>t},
 shell:{openPath:p=>calls.push(['openPath',p]),openExternal:u=>calls.push(['openExternal',u])},
};
const orig=Module._load;Module._load=function(r,...a){return r==='electron'?fake:orig.call(this,r,...a);};
// a DXF double-clicked in Explorer arrives as an argument
const dxfFile=path.join(tmp,'part.dxf');fs.writeFileSync(dxfFile,Buffer.from('0\r\nSECTION\r\n0\r\nEOF\r\n'));
process.argv=['electron','.',dxfFile];
require(path.join(__dirname,'../dist/app/main.cjs'));readyCb();
const ok={sender:wc,senderFrame:wc.mainFrame},bad={sender:{},senderFrame:{url:'https://evil.example/'}};
handlers['atelier:diagnostics-action'](bad,'open-logs');handlers['atelier:diagnostics-action'](bad,'restart-compatible');
const before=calls.length;
handlers['atelier:diagnostics-action'](ok,'unknown');
handlers['atelier:diagnostics-action'](ok,'open-logs');handlers['atelier:diagnostics-action'](ok,'restart-compatible');
handlers['atelier:open-link'](bad,'source');handlers['atelier:open-link'](ok,'nope');handlers['atelier:open-link'](ok,'support');handlers['atelier:open-link'](ok,'source');
const ext=calls.filter(c=>c[0]==='openExternal');
handlers['atelier:ready'](ok);const got=sent.find(s=>s[0]==='atelier:file')?.[1];
const dxfOk=!!got&&got.name==='part.dxf'&&got.dxf instanceof Uint8Array&&Buffer.from(got.dxf).toString().startsWith('0\r\nSECTION')&&!got.text;
console.log('dxf delivered:',dxfOk);
console.log(JSON.stringify(calls));
const menus=calls.filter(c=>c[0]==='menu').map(c=>c[1]);
const pass=dxfOk&&menus.every(m=>m==='null')&&before===menus.length&&calls.some(c=>c[0]==='openPath'&&c[1].endsWith('diagnostics'))&&calls.some(c=>c[0]==='relaunch'&&c[1].includes('--compatible'))&&ext.length===2&&ext[0][1]==='https://moegilab.booth.pm/items/9330076'&&ext[1][1]==='https://github.com/Akito0724/ATELIER-CAD';
console.log(pass?'PASS main (no menu bar, support IPC works, foreign senders ignored, DXF from Explorer)':'FAIL main');process.exit(pass?0:1);
