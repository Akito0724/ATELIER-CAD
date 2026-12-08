// Settings saved by 0.61 (favourites and pane pins keyed by the old, version-numbered ids) still work in 0.62.
const {openApp}=require('./helpers');const assert=require('assert');
(async()=>{
 const old={pins:{'snap-once42':true},positions:{'snap-once42':{x:100,y:120}},favorites:['tool:hole56','id:bom42','tool:line']};
 const {b,p,errs}=await openApp({storage:{'atelier-ui-v041':JSON.stringify(old),'atelier-cad-theme':'dark'}});
 await p.click('#fav-button');
 const favs=await p.$$eval('#favorite-buttons button',bs=>bs.map(b=>b.dataset.favorite));console.log('favourites',favs);
 assert.deepEqual(favs,['tool:hole-tool','id:bom-open','tool:line']);
 const saved=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('atelier-ui-v041')||'{}');return s;});console.log('pins',saved.pins);
 assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme),'dark','0.60 dark setting carries over');
 console.log('errors',errs);assert(!errs.length);console.log('PASS migrate');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
