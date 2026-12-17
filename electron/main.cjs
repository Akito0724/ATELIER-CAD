const {app,BrowserWindow,dialog,ipcMain,Menu}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{randomUUID}=require('node:crypto');
const entry=path.join(__dirname,'app','index.html');
let win,ready=false,pending=[];
const files=new Map();
const fileArg=args=>args.filter(a=>typeof a==='string'&&/\.(atelier|dxf)$/i.test(a)&&path.isAbsolute(a));
function allowed(e){return win&&!win.isDestroyed()&&e.sender===win.webContents&&e.senderFrame===win.webContents.mainFrame&&e.senderFrame.url===pathToFileURL(entry).href;}
function remember(file){for(const [token,p]of files)if(p===file)return token;const token=randomUUID();files.set(token,file);return token;}
// A DXF opened from Explorer goes to the DXF import (bytes: its text encoding is detected there).
function load(file){if(fs.statSync(file).size>16e6)throw Error('16 MB以下の図面を開いてください。');if(/\.dxf$/i.test(file))return {dxf:new Uint8Array(fs.readFileSync(file)),name:path.basename(file)};return {text:fs.readFileSync(file,'utf8'),name:path.basename(file),token:/\.atelier$/i.test(file)?remember(file):null};}
function deliver(){if(!ready||!win)return;for(const p of pending.splice(0))try{win.webContents.send('atelier:file',load(p));}catch(e){dialog.showErrorBox('図面を開けません',e.message);}}
const os=require('node:os');
const logDir=path.join(app.getPath('userData'),'diagnostics');
const logFile=path.join(logDir,'startup.log'),marker=path.join(logDir,'startup-pending');
let previous=false,uiReady=false,failureShown=false,startTimer;
function log(event,details={}){try{fs.mkdirSync(logDir,{recursive:true});if(fs.existsSync(logFile)&&fs.statSync(logFile).size>512000)fs.renameSync(logFile,logFile+'.previous');fs.appendFileSync(logFile,JSON.stringify({time:new Date().toISOString(),event,...details})+'\n');}catch{}}
const compatible=process.argv.includes('--compatible');
if(compatible)app.disableHardwareAcceleration();
function markStart(){try{previous=fs.existsSync(marker);fs.mkdirSync(logDir,{recursive:true});fs.writeFileSync(marker,'pending');}catch{}log('start',{version:app.getVersion(),platform:process.platform,arch:process.arch,os:os.release(),compatible,previousIncomplete:previous});}
function restartCompatible(){app.relaunch({args:process.argv.slice(1).filter(a=>!/\.(atelier|dxf)$/i.test(a)&&a!=='--compatible').concat('--compatible')});app.quit();}
function failure(reason){log('failure',{reason});if(failureShown||!app.isReady())return;failureShown=true;clearTimeout(startTimer);dialog.showMessageBox(win&&!win.isDestroyed()?win:undefined,{type:'error',title:'ATELIER CAD 起動診断',message:'作図画面を開始できませんでした。',detail:'図面や設定は削除していません。互換起動または診断ログの確認をお試しください。',buttons:['互換起動する','ログの場所を開く','終了'],defaultId:0,cancelId:2}).then(({response})=>{if(response===0)restartCompatible();else if(response===1){require('electron').shell.openPath(logDir);app.quit();}else app.quit();});}
process.on('uncaughtException',e=>{log('main-exception',{name:e?.name||'Error'});if(app.isReady())failure('main-exception');else process.exitCode=1;});
process.on('unhandledRejection',e=>{log('main-rejection',{name:e?.name||'Error'});if(app.isReady())failure('main-rejection');});
app.on('child-process-gone',(_e,d)=>log('child-process-gone',{type:d.type,reason:d.reason,exitCode:d.exitCode}));
function setupDiagnostics(){
 win.webContents.on('did-start-loading',()=>log('loading'));
 win.webContents.on('did-finish-load',()=>log('page-loaded'));
 win.webContents.on('did-fail-load',(_e,code,_desc,_url,main)=>{if(main){log('load-failed',{code});failure('load-failed');}});
 win.webContents.on('render-process-gone',(_e,d)=>{log('renderer-gone',{reason:d.reason,exitCode:d.exitCode});failure('renderer-gone');});
 win.webContents.on('unresponsive',()=>log('renderer-unresponsive'));
 startTimer=setTimeout(()=>{if(!uiReady)failure('startup-timeout');},45000);
 if(previous)dialog.showMessageBox(win,{type:'info',message:'前回、作図画面の起動が完了しませんでした。',detail:'起動が失敗する場合は「設定」タブの「互換起動」をお試しください。設定や図面は削除していません。',buttons:['続ける']});
}
ipcMain.on('atelier:diagnostic',(e,d)=>{if(!allowed(e)||!d)return;if(d.stage==='ready'){uiReady=true;clearTimeout(startTimer);try{fs.unlinkSync(marker);}catch{}log('drawing-ready');}else if(d.stage==='error'){log('renderer-error',{name:String(d.name||'Error').slice(0,50),line:Number(d.line)||0,column:Number(d.column)||0});if(!uiReady)failure('renderer-startup-error');}else if(['preload','initializing'].includes(d.stage))log(d.stage);});

if(!app.requestSingleInstanceLock())app.quit();else{
 markStart();
 pending=fileArg(process.argv);
 app.on('second-instance',(_event,args)=>{pending.push(...fileArg(args));if(win){if(win.isMinimized())win.restore();win.focus();}deliver();});
 app.whenReady().then(()=>{
  Menu.setApplicationMenu(null);
  win=new BrowserWindow({width:1440,height:960,minWidth:900,minHeight:600,title:'ATELIER CAD',backgroundColor:'#f7f3ec',icon:path.join(__dirname,'app','icon.png'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true,webSecurity:true}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',(e,url)=>{if(url!==pathToFileURL(entry).href)e.preventDefault();});
  win.webContents.session.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false));
  win.webContents.session.on('will-download',(_event,item)=>item.setSaveDialogOptions({title:'ファイルを保存',defaultPath:path.join(app.getPath('documents'),path.basename(item.getFilename()))}));
  win.webContents.on('will-prevent-unload',e=>{const choice=dialog.showMessageBoxSync(win,{type:'warning',buttons:['編集に戻る','保存せず終了'],defaultId:0,cancelId:0,title:'未保存の図面があります',message:'保存していない変更があります。',detail:'必要な図面は編集に戻り、保存してから終了してください。',noLink:true});if(choice===1)e.preventDefault();});
  setupDiagnostics();
  win.loadFile(entry).catch(()=>failure("load-rejected"));
 });
}
const STORE_KEYS={'atelier-cad-recovery-v1':'userData','atelier-cad-recovery-pending':'userData','atelier-cad-backup-enabled':'userData','atelier-cad-block-library-v1':'library'};
function storePath(key){const where=Object.hasOwn(STORE_KEYS,key)?STORE_KEYS[key]:null;if(!where)return null;return where==='library'?path.join(app.getPath('documents'),'ATELIER CAD','block-library.json'):path.join(app.getPath('userData'),'storage',key+'.json');}
ipcMain.on('atelier:storage',(e,r)=>{
 if(!allowed(e)){e.returnValue={error:'アクセスできません。'};return;}
 try{
  const file=storePath(r?.key);if(!file)throw Error('保存先が不正です。');
  if(r.op==='get'){e.returnValue={value:fs.existsSync(file)?fs.readFileSync(file,'utf8'):null};return;}
  if(r.op==='set'){
   if(typeof r.value!=='string'||Buffer.byteLength(r.value)>64e6)throw Error('保存するデータが大きすぎます（64 MBまで）。');
   fs.mkdirSync(path.dirname(file),{recursive:true});
   if(STORE_KEYS[r.key]==='library'&&fs.existsSync(file))try{fs.copyFileSync(file,file+'.bak');}catch{}
   const temp=file+'.'+randomUUID()+'.tmp';try{fs.writeFileSync(temp,r.value,{encoding:'utf8',flag:'wx'});fs.renameSync(temp,file);}finally{try{fs.unlinkSync(temp);}catch{}}
   e.returnValue={ok:true};return;
  }
  if(r.op==='remove'){try{fs.unlinkSync(file);}catch(err){if(err.code!=='ENOENT')throw err;}e.returnValue={ok:true};return;}
  throw Error('操作が不正です。');
 }catch(err){log('storage-error',{op:String(r?.op||''),key:String(r?.key||'').slice(0,40)});e.returnValue={error:err.message};}
});
ipcMain.on('atelier:diagnostics-action',(e,action)=>{if(!allowed(e))return;if(action==='open-logs'){try{fs.mkdirSync(logDir,{recursive:true});}catch{}require('electron').shell.openPath(logDir);}else if(action==='restart-compatible'){log('restart-compatible-requested');restartCompatible();}});
ipcMain.on('atelier:ready',e=>{if(allowed(e)){ready=true;deliver();}});
// Links the About dialog may open. Keep in sync with PROJECT_LINKS in src/js/app/wiring.js.
const LINKS={source:'https://github.com/Akito0724/ATELIER-CAD',support:'https://moegilab.booth.pm/items/9330076'};
ipcMain.on('atelier:open-link',(e,id)=>{if(!allowed(e)||typeof id!=='string'||!Object.hasOwn(LINKS,id)||!/^https:\/\//.test(LINKS[id]))return;require('electron').shell.openExternal(LINKS[id]);});
ipcMain.on('atelier:open',e=>{if(!allowed(e)){e.returnValue={error:'アクセスできません。'};return;}try{const selected=dialog.showOpenDialogSync(win,{title:'ATELIER図面を開く',properties:['openFile'],filters:[{name:'図面（ATELIER・DXF）',extensions:['atelier','json','dxf']},{name:'ATELIER図面',extensions:['atelier','json']},{name:'DXF',extensions:['dxf']}]});e.returnValue=selected?load(selected[0]):{canceled:true};}catch(err){e.returnValue={error:err.message};}});
ipcMain.on('atelier:save',(e,r)=>{
 if(!allowed(e)){e.returnValue={error:'アクセスできません。'};return;}
 try{
  if(!r||typeof r.text!=='string'||Buffer.byteLength(r.text)>16e6)throw Error('保存するデータが不正です。');
  const data=JSON.parse(r.text);if(data.format!=='atelier-cad'||data.nativeVersion!==1||!Array.isArray(data.entities))throw Error('ATELIER図面ではありません。');
  let file=r.saveAs?null:files.get(r.token);
  if(!file){const name=String(r.name||'無題').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,80);file=dialog.showSaveDialogSync(win,{title:'ATELIER図面を保存',defaultPath:path.join(app.getPath('documents'),name+'.atelier'),filters:[{name:'ATELIER図面',extensions:['atelier']}],properties:['showOverwriteConfirmation','createDirectory']});if(!file){e.returnValue={canceled:true};return;}if(!/\.atelier$/i.test(file))file+='.atelier';}
  const temp=file+'.'+randomUUID()+'.tmp';try{fs.writeFileSync(temp,r.text,{encoding:'utf8',flag:'wx'});fs.renameSync(temp,file);}finally{try{fs.unlinkSync(temp);}catch{}}
  e.returnValue={token:remember(file)};
 }catch(err){e.returnValue={error:err.message};}
});
app.on('window-all-closed',()=>app.quit());
