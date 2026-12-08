  // .sites-checkout/dist/stretch.mjs
  function stretchSupported(d) {
    return d?.type === "dimension" && ["horizontal", "vertical", "aligned", "diameter", "radius"].includes(d.kind);
  }
  function endpointsInWindow(es, a, b, references = es) {
    const inside = (p) => p.x >= Math.min(a.x, b.x) - 1e-8 && p.x <= Math.max(a.x, b.x) + 1e-8 && p.y >= Math.min(a.y, b.y) - 1e-8 && p.y <= Math.max(a.y, b.y) + 1e-8;
    const visibleGroups = new Set(es.filter((e) => e.block).map((e) => e.block.id));
    const blockPoints = blockAnchors(references).filter((q) => visibleGroups.has(references.find((e) => e.id === q.id).block.id)).filter((q) => inside(q.point)).map((q) => ({ entityId: q.id, index: -1, point: q.point }));
    return [...blockPoints, ...es.filter((e) => !e.block && ["line", "rect", "arc", "circle", "polyline", "spline", "point", "ellipse"].includes(e.type)).flatMap((e) => (["circle", "point", "ellipse"].includes(e.type) ? [{ x: e.x, y: e.y }] : e.vertices ? e.vertices : e.type === "arc" ? points(e).slice(0, 2) : points(e)).map((p, index) => ({ entityId: e.id, index, point: p })).filter((q) => inside(q.point)))];
  }
  function circleStretchPreview(es, dimensionId, target) {
    const dim = es.find((e) => e.id === dimensionId);
    if (!dim || !["diameter", "radius"].includes(dim.kind)) throw Error("\u5186\u306E\u76F4\u5F84\u30FB\u534A\u5F84\u5BF8\u6CD5\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const circle = es.find((e) => e.id === dim.refs[0].entityId);
    if (dim.block || circle?.block) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u30B9\u30C8\u30EC\u30C3\u30C1\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (circle?.type !== "circle") throw Error("\u5186\u5F27\u306E\u534A\u5F84\u5909\u66F4\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002\u5186\u306E\u5BF8\u6CD5\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!Number.isFinite(target) || target <= 0 || target > 1e7) throw Error("0\u3088\u308A\u5927\u304D\u3044\u5BF8\u6CD5\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const current = dimensionLayout(dim, es).value;
    if (Math.abs(target - current) < 1e-9) throw Error("\u73FE\u5728\u3068\u7570\u306A\u308B\u5BF8\u6CD5\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const next = es.map((e) => e.id === circle.id ? { ...e, r: target / (dim.kind === "diameter" ? 2 : 1) } : e);
    validateDocument(documentData(next));
    return { entities: next, changedIds: [circle.id], chosen: [], current, target };
  }
  function stretchPreview(es, dimensionId, target, a, b, candidates = es) {
    const dim = es.find((e) => e.id === dimensionId);
    if (!dim || !["horizontal", "vertical", "aligned"].includes(dim.kind)) throw Error("\u6C34\u5E73\u30FB\u5782\u76F4\u30FB\u5B9F\u8DDD\u96E2\u306E\u5BF8\u6CD5\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!Number.isFinite(target) || target <= 0 || target > 1e7) throw Error("\u5909\u66F4\u5F8C\u306E\u5BF8\u6CD5\u306F0\u3088\u308A\u5927\u304D\u3044\u6570\u5024\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (dim.block) throw Error("\u5F62\u72B6\u3092\u5909\u66F4\u3059\u308B\u306B\u306F\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const current = dimensionLayout(dim, es).value;
    if (Math.abs(current - target) < 1e-9) throw Error("\u73FE\u5728\u3068\u7570\u306A\u308B\u5BF8\u6CD5\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const chosen = endpointsInWindow(candidates, a, b, es), selected2 = /* @__PURE__ */ new Map();
    for (const q2 of chosen) {
      if (!selected2.has(q2.entityId)) selected2.set(q2.entityId, /* @__PURE__ */ new Set());
      selected2.get(q2.entityId).add(q2.index);
    }
    if (!chosen.length) throw Error("\u7AEF\u70B9\u304C\u9078\u629E\u3055\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u52D5\u304B\u3059\u5074\u3092\u56F2\u307F\u76F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const groups = new Set(es.filter((e) => e.block && selected2.has(e.id)).map((e) => e.block.id));
    for (const e of es.filter((e2) => selected2.has(e2.id))) {
      if (e.block) continue;
      const ids = selected2.get(e.id);
      if (e.type === "arc") throw Error("\u5186\u5F27\u306E\u7AEF\u70B9\u306F\u4ECA\u56DE\u306E\u30B9\u30C8\u30EC\u30C3\u30C1\u5BFE\u8C61\u5916\u3067\u3059\u3002\u7BC4\u56F2\u3092\u9078\u3073\u76F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      if (e.type === "rect" && ids.size !== 4 && (ids.size !== 2 || ![0, 1, 2, 3].some((i) => ids.has(i) && ids.has((i + 1) % 4)))) throw Error("\u9577\u65B9\u5F62\u306F\u7247\u5074\u306E2\u7AEF\u70B9\u3092\u56F2\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
    }
    const weight = (r) => {
      if (r.kind === "intersection") throw Error("\u4EA4\u70B9\u3092\u57FA\u6E96\u306B\u3057\u305F\u5BF8\u6CD5\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002\u7AEF\u70B9\u307E\u305F\u306F\u4E2D\u70B9\u306E\u5BF8\u6CD5\u3092\u4F7F\u3063\u3066\u304F\u3060\u3055\u3044\u3002");
      const e = es.find((e2) => e2.id === r.entityId), ids = selected2.get(r.entityId);
      if (e?.block) return groups.has(e.block.id) ? 1 : 0;
      if (!ids || !e) return 0;
      if (["circle", "ellipse"].includes(e.type) && ["center", "quadrant"].includes(r.kind)) return 1;
      if (r.kind === "endpoint") return ids.has(r.index) ? 1 : 0;
      if (r.kind === "midpoint") {
        const i = e.type === "line" ? 0 : r.index, j = e.type === "line" ? 1 : (r.index + 1) % (e.vertices?.length || 4);
        return ((ids.has(i) ? 1 : 0) + (ids.has(j) ? 1 : 0)) / 2;
      }
      return 0;
    };
    const wa = weight(dim.refs[0]), wb = weight(dim.refs[1]);
    if (wa > 0 && wb > 0) throw Error("\u5BF8\u6CD5\u306E\u4E21\u5074\u304C\u9078\u3070\u308C\u3066\u3044\u307E\u3059\u3002\u56FA\u5B9A\u3059\u308B\u5074\u3092\u7BC4\u56F2\u304B\u3089\u5916\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!wa && !wb) throw Error("\u5BF8\u6CD5\u3092\u5909\u3048\u308B\u7AEF\u70B9\u304C\u542B\u307E\u308C\u3066\u3044\u307E\u305B\u3093\u3002\u5BF8\u6CD5\u306B\u95A2\u9023\u3059\u308B\u7247\u5074\u3092\u56F2\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
    const p = resolveRef(dim.refs[0], es), q = resolveRef(dim.refs[1], es), factor = (target - current) / (wb - wa);
    let dx = 0, dy = 0;
    if (dim.kind === "horizontal") dx = Math.sign(q.x - p.x) * factor;
    else if (dim.kind === "vertical") dy = Math.sign(q.y - p.y) * factor;
    else {
      const length = distance(p, q);
      dx = (q.x - p.x) / length * factor;
      dy = (q.y - p.y) / length * factor;
    }
    const groupIds = new Set(es.filter((e) => e.block && groups.has(e.block.id)).map((e) => e.id)), moved = groupIds.size ? transformSelection(es, groupIds, dx, dy).entities : es;
    const changedIds = [...groupIds];
    const next = moved.map((e) => {
      if (e.block) return e;
      const ids = selected2.get(e.id);
      if (!ids) return e;
      changedIds.push(e.id);
      if (["circle", "point", "ellipse"].includes(e.type)) return { ...e, x: e.x + dx, y: e.y + dy };
      if (e.type === "line") {
        const n2 = { ...e, x: e.x + (ids.has(0) ? dx : 0), y: e.y + (ids.has(0) ? dy : 0), x2: e.x2 + (ids.has(1) ? dx : 0), y2: e.y2 + (ids.has(1) ? dy : 0) };
        if (distance(n2, { x: n2.x2, y: n2.y2 }) < 1e-8) throw Error("\u307B\u304B\u306E\u7DDA\u5206\u304C\u9577\u30550\u306B\u306A\u308B\u305F\u3081\u5909\u66F4\u3067\u304D\u307E\u305B\u3093\u3002");
        return n2;
      }
      if (e.vertices) return { ...e, vertices: e.vertices.map((p2, i) => ({ x: p2.x + (ids.has(i) ? dx : 0), y: p2.y + (ids.has(i) ? dy : 0) })) };
      const ps = points(e).map((p2, i) => ({ x: p2.x + (ids.has(i) ? dx : 0), y: p2.y + (ids.has(i) ? dy : 0) }));
      if (Math.abs(ps[0].y - ps[1].y) > 1e-7 || Math.abs(ps[1].x - ps[2].x) > 1e-7 || Math.abs(ps[2].y - ps[3].y) > 1e-7 || Math.abs(ps[3].x - ps[0].x) > 1e-7) throw Error("\u9577\u65B9\u5F62\u3092\u4FDD\u3066\u306A\u3044\u65B9\u5411\u3067\u3059\u3002\u6C34\u5E73\u307E\u305F\u306F\u5782\u76F4\u5BF8\u6CD5\u304B\u3089\u64CD\u4F5C\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      if ((ps[2].x - ps[0].x) * (e.x2 - e.x) <= 0 || (ps[2].y - ps[0].y) * (e.y2 - e.y) <= 0) throw Error("\u9577\u65B9\u5F62\u304C\u6F70\u308C\u308B\u3001\u307E\u305F\u306F\u53CD\u8EE2\u3059\u308B\u305F\u3081\u5909\u66F4\u3067\u304D\u307E\u305B\u3093\u3002");
      return { ...e, x: ps[0].x, y: ps[0].y, x2: ps[2].x, y2: ps[2].y };
    });
    validateDocument(documentData(next));
    const actual = dimensionLayout(dim, next).value;
    if (Math.abs(actual - target) > Math.max(1e-7, target * 1e-9)) throw Error("\u6307\u5B9A\u5BF8\u6CD5\u306B\u306A\u308A\u307E\u305B\u3093\u3002\u9078\u629E\u7BC4\u56F2\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return { entities: next, changedIds, chosen, dx, dy, current, target };
  }
  function dimensionTextContains(d, es, p, padding = 0) {
    let layout;
    try {
      layout = dimensionLayout(d, es);
    } catch {
      return false;
    }
    return (layout.textRuns || [layout.text]).some((t) => {
      const a = t.rotation * Math.PI / 180, dx = p.x - t.x, dy = p.y - t.y, x = dx * Math.cos(a) + dy * Math.sin(a), y = -dx * Math.sin(a) + dy * Math.cos(a), width2 = [...t.text].reduce((v, c) => v + (c.charCodeAt(0) < 256 ? 0.65 : 1), 0) * t.height, left = t.align === "left" ? 0 : t.align === "right" ? -width2 : -width2 / 2;
      return x >= left - padding && x <= left + width2 + padding && Math.abs(y) <= t.height / 2 + padding;
    });
  }

  // v0.41 model: nested blocks are flattened only for rendering; ancestry is durable.
  function validatePalette(value=[]){if(!Array.isArray(value)||value.length>128||value.some(c=>typeof c!=='string'||!/^#[0-9a-f]{6}$/i.test(c)))throw Error('登録色は128色以内で指定してください。');return [...new Set(value.map(c=>c.toLowerCase()))];}
  function mapNesting(e,fn,groups=null){if(!e.nesting)return {};return {nesting:e.nesting.map(b=>{if(groups&&!groups.has(b.id))groups.set(b.id,crypto.randomUUID());return {...b,...fn(b),id:groups?groups.get(b.id):b.id};})};}
  function validateNesting(value,groups,preserve){if(!Array.isArray(value)||value.length>24)throw Error('ブロック階層は24段までです。');const seen=new Set();return value.map(b=>{if(!b||typeof b.id!=='string'||!b.id||b.id.length>160||typeof b.name!=='string'||!b.name.trim()||b.name.length>80||![b.x,b.y].every(n=>Number.isFinite(n)&&Math.abs(n)<=1e7)||seen.has(b.id))throw Error('ブロック階層の情報が不正です。');seen.add(b.id);if(!groups.has(b.id))groups.set(b.id,preserve?b.id:crypto.randomUUID());return {id:groups.get(b.id),name:b.name,x:b.x,y:b.y};});}
  function validateDocument(d,options={}){const clean=validateDocumentBase(d,options);const entityMap=new Map(d.entities.map((e,i)=>[e.id,clean[i].id])),assemblyGroupMap=new Map();for(let i=0;i<clean.length;i++){const e=d.entities[i];if(e.kbKey&&clean[i].type==='point')clean[i].kbKey=kbCleanMeta(e.kbKey);if(e.part42)clean[i].part42=cleanPart(e.part42,entityMap);if(e.assembly42){const m=e.assembly42;if(!["balloon","balloon-piece","table"].includes(m.kind)||typeof m.group!=="string"||m.group.length>160)throw Error("注記情報が不正です");if(!assemblyGroupMap.has(m.group))assemblyGroupMap.set(m.group,options.preserveIds?m.group:crypto.randomUUID());clean[i].assembly42={...cleanPart(m,entityMap),kind:m.kind,group:assemblyGroupMap.get(m.group),...(m.target?{target:entityMap.get(m.target)||m.target}:{})};}}const groups=new Map(),structure=new Map();for(let i=0;i<clean.length;i++){const source=d.entities[i];if(source.nesting!==undefined){clean[i].nesting=validateNesting(source.nesting,groups,options.preserveIds===true);for(let k=0;k<source.nesting.length;k++){const b=source.nesting[k],key=JSON.stringify([b.name,b.x,b.y,source.nesting.slice(k+1).map(x=>x.id),source.block?.id||null]);if(structure.has(b.id)&&structure.get(b.id)!==key)throw Error('ブロックの階層が一致しません。');structure.set(b.id,key);}}}return clean;}
  function validateBlockDefinition(d){const n=validateBlockDefinitionBase(d);if(d.archived===true)n.archived=true;return n;}
  function translate(e,dx,dy){return {...translateBase(e,dx,dy),...mapNesting(e,p=>({x:p.x+dx,y:p.y+dy}))};}
  function transformSelection(es,ids,dx,dy,copy=false){ids=blockSelection(es,ids);const r=transformSelectionBase(es,ids,dx,dy,copy);if(copy){const src=es.filter(e=>ids.has(e.id)),dst=r.entities.filter(e=>r.ids.has(e.id)),map=new Map(src.map((e,i)=>[e.id,dst[i]?.id])),assemblyGroups=new Map();for(const e of dst){if(e.part42)e.part42=cleanPart(e.part42,map);if(e.assembly42){const m=e.assembly42;if(!assemblyGroups.has(m.group))assemblyGroups.set(m.group,crypto.randomUUID());e.assembly42={...m,...cleanPart(m,map),group:assemblyGroups.get(m.group),target:map.get(m.target)||m.target};}}}const groups=copy?new Map():null;for(const e of r.entities)if(r.ids.has(e.id)&&e.nesting)Object.assign(e,mapNesting(e,p=>({x:p.x,y:p.y}),groups));return r;}
  function affineSelection(...args){return affineSelectionBase(...args);}
  function reflectBlockSet(es,src,a,b){const r=reflectBlockSetBase(es,src,a,b),dx=b.x-a.x,dy=b.y-a.y,ll=dx*dx+dy*dy;for(const e of r)if(e.nesting)Object.assign(e,mapNesting(e,p=>{const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/ll;return {x:2*(a.x+t*dx)-p.x,y:2*(a.y+t*dy)-p.y};}));return r;}
  function createBlock(es,ids,name,base,defs=[]){
    if(!base||![base.x,base.y].every(Number.isFinite))throw Error('基準点を指定してください。');
    const chosen=blockSources(es,ids).map(e=>{const n=stripBlock(e);if(e.block){const d=defs.find(d=>d.id===e.block.definitionId);n.nesting=[...(e.nesting||[]),{id:e.block.id,name:d?.name||'ブロック',x:e.block.x,y:e.block.y}];}if(e.refs)n.refs=e.refs.map(r=>['blockcenter','blockbase'].includes(r.kind)?{kind:'fixed',...resolveRef(r,es)}:{...r});return n;});
    const definition=validateBlockDefinition({id:crypto.randomUUID(),name,createdAt:Date.now(),entities:chosen.map(e=>shiftBlockEntity(e,-base.x,-base.y))}),groupId=crypto.randomUUID(),members=new Set(chosen.map(e=>e.id)),map=new Map(chosen.map(e=>[e.id,e]));return {definition,ids:members,entities:es.map(e=>members.has(e.id)?{...map.get(e.id),block:{id:groupId,definitionId:definition.id,memberId:e.id,x:base.x,y:base.y}}:e)};
  }
  function instantiateBlock(def,base){const es=instantiateBlockBase(def,base),groups=new Map();return es.map(e=>({...e,...mapNesting(e,p=>({x:p.x,y:p.y}),groups)}));}
  function registerBlock(defs,def,entities=[]){
    const same=defs.filter(d=>!d.archived&&d.name===def.name.trim()),used=new Set(entities.filter(e=>e.block).map(e=>e.block.definitionId));
    const definition=validateBlockDefinition({...def,id:crypto.randomUUID(),archived:false,createdAt:same[0]?.createdAt??Date.now()});
    const blocks=defs.flatMap(d=>same.includes(d)?used.has(d.id)?[{...d,archived:true}]:[]:d.archived&&!used.has(d.id)?[]:[d]);blocks.push(definition);validateBlockDefinitions(blocks);return {definition,blocks};
  }
  function explodeBlockLevel(es,ids,defs){
    ids=blockSelection(es,ids);let entities=explodeBlocks(es,ids),blocks=[...defs];const groups=new Map();
    for(const e of entities)if(ids.has(e.id)&&e.nesting?.length){const b=e.nesting.at(-1);if(!groups.has(b.id))groups.set(b.id,[]);groups.get(b.id).push(e);}
    for(const members of groups.values()){const b=members[0].nesting.at(-1),def=validateBlockDefinition({id:crypto.randomUUID(),name:b.name,archived:true,entities:members.map(e=>{const n={...e,nesting:e.nesting.slice(0,-1)};if(!n.nesting.length)delete n.nesting;return shiftBlockEntity(n,-b.x,-b.y);})});blocks.push(def);const memberIds=new Set(members.map(e=>e.id));entities=entities.map(e=>{if(!memberIds.has(e.id))return e;const n={...e,nesting:e.nesting.slice(0,-1),block:{id:b.id,definitionId:def.id,memberId:e.id,x:b.x,y:b.y}};if(!n.nesting.length)delete n.nesting;return n;});}
    return {entities,blocks};
  }
  function readBlockDocument(data){return {...readBlockDocumentBase(data),palette:validatePalette(data.palette)};}
  function nativeFile(drawing2,name,workspace={}){return {...nativeFileBase(drawing2,name,workspace),palette:validatePalette(drawing2.palette)};}

  var editStack=[],quickDraw=null,centerOverrun=2,productUI=null,lastCommand=null,baseCopy=null,balloonState=null,snapOnce=null,overlapState=null,overlapArmed=false;
  function cleanPart(m,ids=new Map()){const out={};for(const k of ['key','number','name','material','note'])if(m[k]!==undefined){if(typeof m[k]!=='string'||m[k].length>240)throw Error('部品情報が不正です');out[k]=m[k];}if(out.key?.startsWith('object:'))out.key='object:'+(ids.get(out.key.slice(7))||out.key.slice(7));return out;}
