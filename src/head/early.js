
window.addEventListener('error',e=>window.atelierDesktop?.diagnostic({stage:'error',name:e.error?.name||'Error',line:e.lineno,column:e.colno}));
window.addEventListener('unhandledrejection',e=>window.atelierDesktop?.diagnostic({stage:'error',name:e.reason?.name||'UnhandledRejection'}));
window.atelierDesktop?.diagnostic({stage:'initializing'});
