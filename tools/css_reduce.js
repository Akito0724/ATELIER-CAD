// Removes as many candidate spans from the stylesheet as possible without changing any computed style.
// Candidates come from a JSON file: {css, spans:[[start,end,label],...]} (non-overlapping, in the CSS text).
// Group testing: try a whole batch; if anything changes, split it in two and recurse. Accepted removals
// accumulate, so every test runs against everything removed so far.
//   node tools/css_reduce.js candidates.json out.css
const fs=require('fs');const {guard}=require('./css_guard');
(async()=>{
 const {css,spans}=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const out=process.argv[3];
 const g=await guard();
 if((await g.original())!==css)throw Error('dist stylesheet differs from candidates.css: rebuild first');
 const accepted=new Set();let tests=0;
 const build=extra=>{const drop=spans.map((s,i)=>accepted.has(i)||extra.has(i));let t='',pos=0;spans.forEach(([a,b],i)=>{if(drop[i]){t+=css.slice(pos,a);pos=b;}});return t+css.slice(pos);};
 async function tryBatch(ids){
  if(!ids.length)return;tests++;
  const d=await g.diff(build(new Set(ids)),1);
  if(!d.length){ids.forEach(i=>accepted.add(i));process.stdout.write(`+${ids.length} `);return;}
  if(ids.length===1){process.stdout.write(`-(${spans[ids[0]][2]}) `);return;}
  const h=ids.length>>1;await tryBatch(ids.slice(0,h));await tryBatch(ids.slice(h));
 }
 const all=spans.map((_,i)=>i);for(let i=0;i<all.length;i+=32)await tryBatch(all.slice(i,i+32));
 fs.writeFileSync(out,build(new Set()));
 console.log(`\naccepted ${accepted.size}/${spans.length} in ${tests} tests`);
 fs.writeFileSync(out+'.json',JSON.stringify([...accepted].map(i=>spans[i])));
 await g.close();
})();
