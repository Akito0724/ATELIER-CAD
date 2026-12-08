const {contextBridge,ipcRenderer,webFrame}=require('electron');
contextBridge.exposeInMainWorld('atelierDesktop',{
 diagnostic:data=>ipcRenderer.send("atelier:diagnostic",data),
 save:request=>ipcRenderer.sendSync('atelier:save',request),
 open:()=>ipcRenderer.sendSync('atelier:open'),
 openLink:id=>ipcRenderer.send('atelier:open-link',id),
 storage:{get:key=>ipcRenderer.sendSync('atelier:storage',{op:'get',key}),set:(key,value)=>ipcRenderer.sendSync('atelier:storage',{op:'set',key,value}),remove:key=>ipcRenderer.sendSync('atelier:storage',{op:'remove',key})},
 diagnostics:{openLogs:()=>ipcRenderer.send('atelier:diagnostics-action','open-logs'),restartCompatible:()=>ipcRenderer.send('atelier:diagnostics-action','restart-compatible')},
 setZoom:factor=>{const f=Number(factor);if(Number.isFinite(f)&&f>=0.5&&f<=3)webFrame.setZoomFactor(f);},
 onFile:callback=>{ipcRenderer.on('atelier:file',(_e,payload)=>callback(payload));ipcRenderer.send('atelier:ready');}
});
