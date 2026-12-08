// ---------- Polyline offset and two-point dimension snapping ----------
function offsetPolyline(e,d,side){
  const tol=1e-8; let vs=e.vertices.map(p=>({...p}));
  if(vs.length>2&&distance(vs[0],vs.at(-1))<tol)vs.pop();
  vs=vs.filter((p,i)=>!i||distance(p,vs[i-1])>tol);
  const closed=e.closed||distance(e.vertices[0],e.vertices.at(-1))<tol;
  if(vs.length<(closed?3:2))throw Error('オフセットできる長さの辺がありません');
  const edges=vs.slice(0,closed?vs.length:-1).map((a,i)=>{const b=vs[(i+1)%vs.length],l=distance(a,b);return {a,b,u:{x:(b.x-a.x)/l,y:(b.y-a.y)/l}};});
  const area=ps=>ps.reduce((s,p,i)=>{const q=ps[(i+1)%ps.length];return s+p.x*q.y-q.x*p.y;},0)/2;
  const inside=p=>{let yes=false;for(let i=0,j=vs.length-1;i<vs.length;j=i++){const a=vs[i],b=vs[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;}return yes;};
  let near=edges.reduce((a,b)=>segDistance(side,b.a,b.b)<segDistance(side,a.a,a.b)?b:a);
  if(segDistance(side,near.a,near.b)<tol)throw Error('作成する側を線から離してクリックしてください');
  const inward=closed&&inside(side), sign=closed?Math.sign(area(vs))*(inward?1:-1):Math.sign(near.u.x*(side.y-near.a.y)-near.u.y*(side.x-near.a.x));
  if(!sign)throw Error('作成する側をクリックしてください');
  const shifted=edges.map(e=>({...e,a:{x:e.a.x-e.u.y*d*sign,y:e.a.y+e.u.x*d*sign},b:{x:e.b.x-e.u.y*d*sign,y:e.b.y+e.u.x*d*sign}}));
  const join=(a,b)=>{const den=a.u.x*b.u.y-a.u.y*b.u.x;if(Math.abs(den)<tol){if(a.u.x*b.u.x+a.u.y*b.u.y<0)throw Error('折り返しを含むポリラインはオフセットできません');return {...b.a};}const q={x:b.a.x-a.a.x,y:b.a.y-a.a.y},t=(q.x*b.u.y-q.y*b.u.x)/den;return {x:a.a.x+t*a.u.x,y:a.a.y+t*a.u.y};};
  const out=closed?shifted.map((b,i)=>join(shifted[(i+shifted.length-1)%shifted.length],b)):[shifted[0].a,...shifted.slice(1).map((b,i)=>join(shifted[i],b)),shifted.at(-1).b];
  const outEdges=out.slice(0,closed?out.length:-1).map((a,i)=>[a,out[(i+1)%out.length]]);
  for(let i=0;i<outEdges.length;i++){const [a,b]=outEdges[i],u=edges[i].u;if(![a.x,a.y,b.x,b.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e7)||(b.x-a.x)*u.x+(b.y-a.y)*u.y<=tol)throw Error('距離が大きすぎて輪郭がつぶれます。距離を小さくしてください');for(let j=i+2;j<outEdges.length;j++){if(closed&&i===0&&j===outEdges.length-1)continue;const [c,f]=outEdges[j];if(intersections({type:'line',...a,x2:b.x,y2:b.y},{type:'line',...c,x2:f.x,y2:f.y}).length)throw Error('オフセット後の輪郭が交差します。距離を小さくしてください');}}
  if(closed&&(area(out)*area(vs)<=0||(inward&&out.some(p=>!inside(p)))))throw Error('内側の距離が大きすぎます');
  return {...e,id:crypto.randomUUID(),vertices:out,closed,appearance:{...e.appearance},userLayer:e.userLayer||'standard'};
}
var pointDimensionMode=false;
function pointDimensionSnap(p){
 const candidates=aidAnchors(sceneEntities().filter(isGeometry),drawing.entities).filter(a=>a.kind==='endpoint'&&distance(a.point,p)<=10/view.s).sort((a,b)=>distance(a.point,p)-distance(b.point,p));
 if(candidates.length){const a=candidates[0];aidResult={...a,label:'端点'};snapPoint=a.point;return {...a.point};}
 return snapped(p);
}

