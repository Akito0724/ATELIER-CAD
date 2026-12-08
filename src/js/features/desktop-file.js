// ---------- Desktop app: open files passed by the OS, Ctrl+Shift+S ----------
if(window.atelierDesktop){window.atelierDesktop.onFile(openDesktopDocument);window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='s'){e.preventDefault();e.stopImmediatePropagation();saveActiveDocument(true);}},true);$('save').title='保存（Ctrl＋S）／名前を付けて保存（Ctrl＋Shift＋S）';}

