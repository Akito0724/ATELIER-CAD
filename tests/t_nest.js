// Independent checks of the cutting layout: inside the usable area, no overlap, kerf respected, and cuttable
// with edge-to-edge (guillotine) cuts of kerf width. Also counts and sizes.
const {openApp}=require('./helpers');const assert=require('assert');
function guillotine(rect,ps,kerf,depth=0){
 if(ps.length<=1)return true;const E=1e-6;
 for(const axis of ['x','y']){const L=axis==='x'?'w':'h';
  const cands=[...new Set(ps.map(q=>q[axis]+q[L]))].filter(c=>c<rect[axis]+rect[L]-E);
  for(const c of cands){const a=ps.filter(q=>q[axis]+q[L]<=c+E),b=ps.filter(q=>q[axis]>=c+kerf-E);
   if(a.length&&b.length&&a.length+b.length===ps.length){
    const ra={...rect,[L]:c-rect[axis]},rb={...rect,[axis]:c+kerf,[L]:rect[axis]+rect[L]-c-kerf};
    if(guillotine(ra,a,kerf,depth+1)&&guillotine(rb,b,kerf,depth+1))return true;}}}
 return false;
}
function check(res,parts,label){
 const {kerf,trim}=res,W=res.stock.w,H=res.stock.h,E=1e-6;let n=0;
 for(const b of res.boards){
  for(const q of b.parts){n++;assert(q.x>=trim-E&&q.y>=trim-E&&q.x+q.w<=W-trim+E&&q.y+q.h<=H-trim+E,label+' outside');
   const p=parts[q.part];assert((Math.abs(q.w-p.w)<E&&Math.abs(q.h-p.h)<E)||(p.rot&&Math.abs(q.w-p.h)<E&&Math.abs(q.h-p.w)<E),label+' size changed');}
  for(let i=0;i<b.parts.length;i++)for(let j=i+1;j<b.parts.length;j++){const a=b.parts[i],c=b.parts[j];
   const gx=Math.max(c.x-(a.x+a.w),a.x-(c.x+c.w)),gy=Math.max(c.y-(a.y+a.h),a.y-(c.y+c.h));
   assert(Math.max(gx,gy)>=kerf-E,`${label} gap ${Math.max(gx,gy)} < kerf ${kerf}`);}
  assert(guillotine({x:trim,y:trim,w:W-2*trim,h:H-2*trim},b.parts,kerf),label+' not guillotine-cuttable');
 }
 const want=parts.reduce((s,p)=>s+p.qty,0);assert.equal(n+res.unplaced.length,want,label+' count');
 const lb=Math.ceil(res.boards.reduce((s,b)=>s+b.used,0)/(W*H));return {boards:res.boards.length,lb,yield:res.yield};
}
(async()=>{
 const {b,p,errs}=await openApp();
 const run=(parts,stock,opt)=>p.evaluate(([a,s,o])=>window.nestParts(a,s,o),[parts,stock,opt]);
 // a small cabinet
 const cab=[{name:'側板',w:300,h:900,qty:2,rot:false},{name:'天板・地板',w:300,h:600,qty:2,rot:true},{name:'棚板',w:280,h:560,qty:3,rot:true},{name:'背板',w:600,h:900,qty:1,rot:false}];
 for(const k of [0,2,3]){const r=await run(cab,{w:910,h:1820},{kerf:k,trim:5});const c=check(r,cab,'cab k'+k);console.log(`本棚 刃厚${k}mm: 板${c.boards}枚 使用率${Math.round(c.yield*100)}% (面積からの下限 ${c.lb}枚)`);}
 // exact fit: two 455 halves only fit when kerf=0
 const half=[{name:'半分',w:455,h:1820,qty:2,rot:false}];
 for(const k of [0,2]){const r=await run(half,{w:910,h:1820},{kerf:k});check(r,half,'half');console.log(`455×1820を2枚 刃厚${k}mm → 板${r.boards.length}枚（刃厚があると1枚に2つは入らない）`);}
 // oversize part goes to unplaced
 const big=await run([{name:'大',w:1000,h:2000,qty:1,rot:true},{name:'小',w:100,h:100,qty:1,rot:true}],{w:910,h:1820},{kerf:2});console.log('板より大きい部品 → 入らない:',big.unplaced.length,'配置:',big.boards.length);
 // random stress
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;let worst=0,total=0;
 for(let t=0;t<300;t++){const parts=Array.from({length:1+Math.floor(rnd()*8)},(_,i)=>({name:'p'+i,w:Math.round(20+rnd()*600),h:Math.round(20+rnd()*1200),qty:1+Math.floor(rnd()*5),rot:rnd()<.6}));
  const k=[0,0.2,1,2,3.2][t%5],trim=[0,5][t%2];const r=await run(parts,{w:910,h:1820},{kerf:k,trim});const c=check(r,parts,'rand'+t);worst=Math.max(worst,c.boards-c.lb);total+=c.boards-c.lb;}
 console.log(`ランダム300ケース：重なりなし・切りしろ確保・通し切りで切断可能 すべてOK。面積下限との差 平均${(total/300).toFixed(2)}枚 最大${worst}枚`);
 console.log('errors',errs);assert(!errs.length);console.log('PASS nest');await b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
