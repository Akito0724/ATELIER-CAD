  // .sites-checkout/dist/core.mjs
  var EPS6 = GEOM_EPS;
  var TAU7 = Math.PI * 2;
  var distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  var angle = (a) => (a % TAU7 + TAU7) % TAU7;
  var polar2 = (e, a) => ({ x: e.x + e.r * Math.cos(a), y: e.y + e.r * Math.sin(a) });
  function entity(type, a, b) {
    if (type === "centerline") return { ...entity("line", a, b), feature: "center", appearance: { lineType: "dashdot", color: "#4479bd" } };
    if (type === "circle") return { id: crypto.randomUUID(), type, x: a.x, y: a.y, r: distance(a, b) };
    return { id: crypto.randomUUID(), type, x: a.x, y: a.y, x2: b.x, y2: b.y };
  }
  function onArc(e, a) {
    return e.type === "circle" || angle(a - e.start) <= e.sweep + EPS6;
  }
  function points(e, es = []) {
    if (extraTypes.includes(e.type)) return extraBoundsPoints(e);
    if (e.type === "hatch") return hatchLoops(e, es).flat();
    if (e.type === "construction") return [];
    if (e.type === "centermark") return centerSegments(e, es).flat();
    if (isAnnotation(e)) return annotationPoints(e, es);
    if (e.type === "arc") return [polar2(e, e.start), polar2(e, e.start + e.sweep), ...[0, 1, 2, 3].map((i) => i * Math.PI / 2).filter((a) => onArc(e, a)).map((a) => polar2(e, a))];
    if (e.type === "circle") return [{ x: e.x, y: e.y }, ...[0, 1, 2, 3].map((i) => polar2(e, i * Math.PI / 2))];
    if (e.type === "rect") return [{ x: e.x, y: e.y }, { x: e.x2, y: e.y }, { x: e.x2, y: e.y2 }, { x: e.x, y: e.y2 }];
    return [{ x: e.x, y: e.y }, { x: e.x2, y: e.y2 }];
  }
  function segments(e) {
    if (e.type === "polyline") {
      const ps = extraPath(e);
      return ps.slice(1).map((p2, i) => [ps[i], p2]);
    }
    if (!["line", "rect"].includes(e.type)) return [];
    let p = points(e);
    return ["circle", "arc"].includes(e.type) ? [] : e.type === "line" ? [[p[0], p[1]]] : p.map((a, i) => [a, p[(i + 1) % 4]]);
  }
  function segDistance(p, a, b) {
    let dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
    return distance(p, { x: a.x + t * dx, y: a.y + t * dy });
  }
  function hit(e, p, es = []) {
    if (e.type === "hatch") return hatchContains(hatchLoops(e, es).length ? e : { ...e, boundaries: [] }, p, es) ? 0 : Infinity;
    if (e.type === "point") return distance(e, p);
    if (["ellipse", "spline"].includes(e.type)) return extraCurveDistance(e, p);
    if (extraTypes.includes(e.type)) {
      const ps = extraPath(e);
      return Math.min(...ps.slice(1).map((q, i) => segDistance(p, ps[i], q)));
    }
    if (e.type === "construction") {
      const a = e.angle * Math.PI / 180;
      return Math.abs((p.x - e.x) * Math.sin(a) - (p.y - e.y) * Math.cos(a));
    }
    if (e.type === "centermark") return Math.min(...centerSegments(e, es).map(([a, b]) => segDistance(p, a, b)));
    if (isAnnotation(e)) return annotationHit(e, p, es);
    if (e.type === "circle") return Math.abs(distance(p, e) - e.r);
    if (e.type === "arc") return onArc(e, Math.atan2(p.y - e.y, p.x - e.x)) ? Math.abs(distance(p, e) - e.r) : Math.min(distance(p, polar2(e, e.start)), distance(p, polar2(e, e.start + e.sweep)));
    return Math.min(...segments(e).map(([a, b]) => segDistance(p, a, b)));
  }
  function translate040(e, dx, dy) {
    let n2 = extraTypes.includes(e.type) ? mapExtra(e, (p) => ({ x: p.x + dx, y: p.y + dy })) : e.type === "hatch" ? { ...e, loops: e.loops.map((l) => l.map((p) => ({ x: p.x + dx, y: p.y + dy }))) } : { ...e, x: e.x + dx, y: e.y + dy };
    if (e.block) n2.block = { ...e.block, x: e.block.x + dx, y: e.block.y + dy };
    if (e.type === "leader") n2.bendX += dx;
    if (["line", "rect"].includes(e.type)) {
      n2.x2 += dx;
      n2.y2 += dy;
    }
    return n2;
  }
  function bounds(es) {
    let p = es.flatMap((e) => points(e, es));
    return p.length ? { minX: Math.min(...p.map((p2) => p2.x)), maxX: Math.max(...p.map((p2) => p2.x)), minY: Math.min(...p.map((p2) => p2.y)), maxY: Math.max(...p.map((p2) => p2.y)) } : null;
  }
  function validateDocument040(d, { preserveIds = false } = {}) {
    if (d?.format !== "atelier-cad" || ![1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].includes(d.version) || d.units !== "mm" || !Array.isArray(d.entities) || d.entities.length > 2e4) throw Error("\u5BFE\u5FDC\u3059\u308BATELIER CAD\u56F3\u9762\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u3002");
    const documentLayers = validateLayers(d.layers);
    const ids = /* @__PURE__ */ new Map();
    const clean = d.entities.map((e) => {
      if (!e || typeof e !== "object") throw Error("\u56F3\u5F62\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      if (e.userLayer !== void 0 && (typeof e.userLayer !== "string" || !e.userLayer || e.userLayer.length > 160 || d.layers && !documentLayers.some((l) => l.kind === "user" && l.id === e.userLayer))) throw Error("\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      if (d.version >= 3 && (typeof e.id !== "string" || !e.id || e.id.length > 160)) throw Error("\u56F3\u5F62ID\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      if (typeof e.id === "string") {
        if (ids.has(e.id)) throw Error("\u56F3\u5F62ID\u304C\u91CD\u8907\u3057\u3066\u3044\u307E\u3059\u3002");
        ids.set(e.id, preserveIds ? e.id : crypto.randomUUID());
      }
      if (extraTypes.includes(e.type)) return validateExtra(e);
      if (e.type === "hatch") return validateHatch(e);
      if (e.type === "construction") return validateConstruction(e);
      if (e.type === "centermark") return validateCenterMark(e);
      if (isAnnotation(e)) return validateAnnotation(e);
      if (!isGeometry(e)) throw Error("\u672A\u5BFE\u5FDC\u306E\u56F3\u5F62\u304C\u3042\u308A\u307E\u3059\u3002");
      const keys = e.type === "arc" ? ["x", "y", "r", "start", "sweep"] : e.type === "circle" ? ["x", "y", "r"] : ["x", "y", "x2", "y2"];
      if (keys.some((k) => typeof e[k] !== "number" || !Number.isFinite(e[k]) || Math.abs(e[k]) > 1e7) || ["circle", "arc"].includes(e.type) && e.r <= 0 || e.type === "arc" && (e.sweep <= 0 || e.sweep > TAU7)) throw Error("\u56F3\u5F62\u306E\u6570\u5024\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return { id: e.id, type: e.type, ...Object.fromEntries(keys.map((k) => [k, e[k]])) };
    });
    for (const e of clean.filter((e2) => e2.type === "centermark" && e2.circleId)) if (!clean.some((q) => q.id === e.circleId && q.type === "circle")) throw Error("\u4E2D\u5FC3\u7DDA\u306E\u53C2\u7167\u5148\u306E\u5186\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    for (const e of clean.filter((e2) => e2.type === "leader")) leaderAnchor(e.refs[0], clean);
    for (const e of clean.filter((e2) => e2.type === "dimension")) for (const r of e.refs) {
      if (r.kind === "fixed") continue;
      for (const id of [r.entityId, r.otherId].filter(Boolean)) {
        if (!clean.some((q) => q.id === id && isGeometry(q))) throw Error("\u5BF8\u6CD5\u306E\u53C2\u7167\u5148\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
      }
      if (!["intersection", "blockcenter", "blockbase"].includes(r.kind)) resolveRef(r, clean);
    }
    const groups = /* @__PURE__ */ new Map();
    for (let i = 0; i < clean.length; i++) {
      if (d.entities[i].feature !== void 0) {
        if (d.entities[i].feature !== "center" || clean[i].type !== "line") throw Error("\u4E2D\u5FC3\u7DDA\u306E\u5206\u985E\u304C\u4E0D\u6B63\u3067\u3059\u3002");
        clean[i].feature = "center";
      }
      if (d.entities[i].userLayer) clean[i].userLayer = d.entities[i].userLayer;
      if (d.entities[i].appearance !== void 0) clean[i].appearance = validateAppearance(d.entities[i].appearance);
      const b = d.entities[i].block;
      if (!b) continue;
      if (clean[i].type === "construction" || !["id", "definitionId", "memberId"].every((k) => typeof b[k] === "string" && b[k] && b[k].length <= 160) || ![b.x, b.y].every((n2) => Number.isFinite(n2) && Math.abs(n2) <= 1e7)) throw Error("\u30D6\u30ED\u30C3\u30AF\u306E\u60C5\u5831\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      if (!groups.has(b.id)) groups.set(b.id, preserveIds ? b.id : crypto.randomUUID());
      clean[i].block = { id: groups.get(b.id), definitionId: b.definitionId, memberId: b.memberId, x: b.x, y: b.y };
    }
    for (const e of clean) for (const ref of e.refs || []) if (["blockcenter", "blockbase"].includes(ref.kind)) resolveRef(ref, clean);
    return clean.map((e) => ({ ...e, id: ids.get(e.id) || crypto.randomUUID(), ...e.type === "hatch" ? { boundaries: e.boundaries.map((l) => l.map((r) => ({ ...r, id: ids.get(r.id) || r.id }))) } : {}, ...e.circleId ? { circleId: ids.get(e.circleId) } : {}, ...["dimension", "leader"].includes(e.type) ? { refs: e.refs.map((r) => ({ ...r, ...r.entityId ? { entityId: ids.get(r.entityId) } : {}, ...r.otherId ? { otherId: ids.get(r.otherId) } : {} })) } : {} }));
  }
  var documentData = (entities, blocks = [], layers = void 0, paper = void 0) => ({ format: "atelier-cad", ...paper ? { paper: validatePaper(paper) } : {}, ...layers ? { layers } : {}, ...blocks.length ? { blocks } : {}, version: entities.some(e=>e.assembly42||e.part42)||blocks.some(b=>b.entities.some(e=>e.assembly42||e.part42))?21:entities.some(e=>e.nesting?.length)||blocks.some(b=>b.archived||b.entities.some(e=>e.nesting?.length))?20:entities.some((e) => e.paperScale || e.refs?.some((r) => ["blockcenter", "blockbase"].includes(r.kind))) || blocks.some((b) => b.entities.some((e) => e.paperScale || e.refs?.some((r) => ["blockcenter", "blockbase"].includes(r.kind)))) ? 19 : entities.some((e) => e.feature) || blocks.some((b) => b.entities.some((e) => e.feature)) ? 18 : layers?.some((l) => l.dimmed !== void 0) || blocks.some((b) => b.reading !== void 0 || b.createdAt !== void 0) ? 17 : entities.some((e) => e.dimensionFormat) || blocks.some((b) => b.entities.some((e) => e.dimensionFormat)) || layers?.some((l) => l.dashScale !== void 0) ? 16 : entities.some((e) => e.appearance && (e.appearance.color || e.appearance.lineType)) || blocks.some((b) => b.entities.some((e) => e.appearance && (e.appearance.color || e.appearance.lineType))) ? 15 : paper && (paper.frame?.template === "wide" || paper.frame?.template !== "none" && paper.frame?.borderVisible === false || ["simple", "mechanical"].includes(paper.frame?.template) && paper.frame?.titleVisible === false) ? 14 : entities.some((e) => e.userLayer && e.userLayer !== "standard") || layers?.some((l) => l.kind === "user" && (l.id !== "standard" || l.color !== null || l.lineType !== null || l.width !== null || !l.visible || l.locked)) ? 13 : entities.some((e) => extraTypes.includes(e.type) || e.type === "hatch") ? 12 : paper ? 11 : layers ? 9 : blocks.length || entities.some((e) => e.block) ? 8 : entities.some((e) => e.ordinate) ? 7 : entities.some((e) => e.type === "leader") ? 6 : entities.some((e) => e.type === "construction") ? 5 : entities.some((e) => e.type === "centermark") ? 4 : entities.some(isAnnotation) ? 3 : entities.some((e) => e.type === "arc") ? 2 : 1, units: "mm", entities });
  var Drawing = class {
    constructor(es = [], blocks = [], layers = defaultLayers(), paper = defaultPaper(), palette = []) {
      this.palette=validatePalette(palette);
      this.currentLayer = "standard";
      this.entities = es;
      this.blocks = blocks;
      this.layers = validateLayers(layers);
      this.paper = validatePaper(paper);
      this.past = [];
      this.future = [];
    }
    snapshot() {
      return structuredClone({ entities: this.entities, blocks: this.blocks, layers: this.layers, paper: this.paper, palette: this.palette });
    }
    commit(es, blocks = this.blocks, layers = this.layers, paper = this.paper) {
      layers = validateLayers(layers);
      paper = validatePaper(paper);
      es = pruneDimensions(es);
      this.past.push(this.snapshot());
      if (this.past.length > 100) this.past.shift();
      this.entities = structuredClone(es);
      this.blocks = structuredClone(blocks);
      this.layers = validateLayers(layers);
      this.paper = paper;
      this.future = [];
    }
    undo() {
      if (!this.past.length) return;
      this.future.push(this.snapshot());
      Object.assign(this, this.past.pop());
    }
    redo() {
      if (!this.future.length) return;
      this.past.push(this.snapshot());
      Object.assign(this, this.future.pop());
    }
  };
  function transformSelection040(es, ids, dx, dy, copy = false) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw Error("\u79FB\u52D5\u91CF\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    ids = blockSelection(es, ids);
    const groupMap = new Map(es.filter((e) => ids.has(e.id) && e.block).map((e) => [e.block.id, copy ? crypto.randomUUID() : e.block.id]));
    for (const e of es) if (e.type === "centermark" && ids.has(e.circleId)) ids.add(e.id);
    const idMap = new Map(es.filter((e) => ids.has(e.id)).map((e) => [e.id, copy ? crypto.randomUUID() : e.id]));
    const moved = es.filter((e) => ids.has(e.id)).map((e) => {
      const n2 = { ...e.type === "hatch" ? mapHatch(e, (p) => ({ x: p.x + dx, y: p.y + dy }), es, idMap) : translate(e, dx, dy), id: idMap.get(e.id) };
      if (copy) {
        n2.userLayer = e.userLayer || "standard";
        n2.appearance = { ...e.appearance };
      }
      if (e.block) {
        n2.block = { ...n2.block, id: groupMap.get(e.block.id) };
        if (n2.refs) n2.refs = n2.refs.map((r) => r.kind === "fixed" ? { ...r, x: r.x + dx, y: r.y + dy } : r);
      }
      if (e.type === "centermark") {
        const c = centerMark(e, es);
        Object.assign(n2, { x: c.x + dx, y: c.y + dy, r: c.r });
        if (e.circleId && idMap.has(e.circleId)) n2.circleId = idMap.get(e.circleId);
        else delete n2.circleId;
      }
      if (copy && ["dimension", "leader"].includes(e.type)) n2.refs = n2.refs.map((r) => ({ ...r, ...r.entityId ? { entityId: idMap.get(r.entityId) || r.entityId } : {}, ...r.otherId ? { otherId: idMap.get(r.otherId) || r.otherId } : {} }));
      return n2;
    });
    const movedMap = new Map(moved.map((e) => [e.id, e]));
    return { entities: copy ? [...es, ...moved] : es.map((e) => {
      if (movedMap.has(e.id)) return movedMap.get(e.id);
      const refs = referenceIds(e);
      return e.type !== "leader" && refs.length && e.refs.every((r) => r.kind !== "fixed") && refs.every((id) => ids.has(id)) ? translate(e, dx, dy) : e;
    }), ids: new Set(moved.map((e) => e.id)) };
  }
  function windowBase48(es, a, b, references = es) {
    const loX = Math.min(a.x, b.x), hiX = Math.max(a.x, b.x), loY = Math.min(a.y, b.y), hiY = Math.max(a.y, b.y);
    const contained = es.filter((e) => {
      if (e.type === "construction") return a.x > b.x && !!clipConstruction(e, { minX: loX, maxX: hiX, minY: loY, maxY: hiY });
      const ps = points(e, references), r = { minX: Math.min(...ps.map((p) => p.x)), maxX: Math.max(...ps.map((p) => p.x)), minY: Math.min(...ps.map((p) => p.y)), maxY: Math.max(...ps.map((p) => p.y)) };
      return r.minX >= loX - EPS6 && r.maxX <= hiX + EPS6 && r.minY >= loY - EPS6 && r.maxY <= hiY + EPS6;
    }).map((e) => e.id);
    const inside = new Set(contained), groups = /* @__PURE__ */ new Map();
    for (const e of es) if (e.block) {
      if (!groups.has(e.block.id)) groups.set(e.block.id, []);
      groups.get(e.block.id).push(e.id);
    }
    return contained.filter((id) => {
      const e = es.find((e2) => e2.id === id);
      return !e.block || groups.get(e.block.id).every((id2) => inside.has(id2));
    });
  }
  function offsetEntity(e, d, side) {
    if(e.type==="polyline"){if(e.block)throw Error("ブロックを解除してから編集してください");if(!Number.isFinite(d)||d<=0)throw Error("距離は0より大きくしてください");return offsetPolyline47(e,d,side);}
    if (e.block) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!["line", "rect", "circle", "arc", "construction"].includes(e.type)) throw Error("\u30AA\u30D5\u30BB\u30C3\u30C8\u306F\u7DDA\u5206\u30FB\u9577\u65B9\u5F62\u30FB\u5186\u30FB\u5186\u5F27\u306B\u5BFE\u5FDC\u3057\u3066\u3044\u307E\u3059\u3002");
    if (!Number.isFinite(d) || d <= 0) throw Error("\u30AA\u30D5\u30BB\u30C3\u30C8\u8DDD\u96E2\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    let n2 = { ...e, userLayer: e.userLayer || "standard", appearance: { ...e.appearance }, id: crypto.randomUUID() };
    if (e.type === "line" || e.type === "construction") {
      const dx = e.type === "construction" ? Math.cos(e.angle * Math.PI / 180) : e.x2 - e.x, dy = e.type === "construction" ? Math.sin(e.angle * Math.PI / 180) : e.y2 - e.y, l = Math.hypot(dx, dy);
      if (l < EPS6) throw Error("\u9577\u30550\u306E\u7DDA\u306F\u30AA\u30D5\u30BB\u30C3\u30C8\u3067\u304D\u307E\u305B\u3093\u3002");
      const cross6 = dx * (side.y - e.y) - dy * (side.x - e.x);
      if (Math.abs(cross6) / l < EPS6) throw Error("\u7DDA\u304B\u3089\u96E2\u308C\u305F\u4F5C\u6210\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const s = Math.sign(cross6);
      n2 = translate(n2, -dy / l * d * s, dx / l * d * s);
    } else if (e.type === "rect") {
      const b = bounds([e]), inside = side.x > b.minX && side.x < b.maxX && side.y > b.minY && side.y < b.maxY, k = inside ? -d : d;
      if (b.maxX - b.minX + 2 * k <= EPS6 || b.maxY - b.minY + 2 * k <= EPS6) throw Error("\u5185\u5074\u3078\u306E\u8DDD\u96E2\u304C\u5927\u304D\u3059\u304E\u307E\u3059\u3002");
      Object.assign(n2, { x: b.minX - k, y: b.minY - k, x2: b.maxX + k, y2: b.maxY + k });
    } else {
      n2.r = e.r + (distance(e, side) < e.r ? -d : d);
      if (n2.r <= EPS6) throw Error("\u5185\u5074\u3078\u306E\u8DDD\u96E2\u304C\u534A\u5F84\u4EE5\u4E0A\u3067\u3059\u3002");
    }
    return n2;
  }
  var cross5 = (a, b) => a.x * b.y - a.y * b.x;
  var sub5 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  var lineAt = (e, t) => ({ x: e.x + (e.x2 - e.x) * t, y: e.y + (e.y2 - e.y) * t });
  function primitives(e) {
    return ["rect", "polyline"].includes(e.type) ? segments(e).map(([a, b]) => ({ type: "line", x: a.x, y: a.y, x2: b.x, y2: b.y })) : [e];
  }
  function intersections(a, b) {
    if (b.type === "construction") return constructionIntersections(b, a);
    if (a.type === "construction") return constructionIntersections(a, b);
    if (a.type !== "line" && b.type === "line") return intersections(b, a);
    if (a.type === "line" && b.type === "line") {
      const r = { x: a.x2 - a.x, y: a.y2 - a.y }, s = { x: b.x2 - b.x, y: b.y2 - b.y }, q = sub5(b, a), den = cross5(r, s);
      if (Math.abs(den) < EPS6) return [];
      const t = cross5(q, s) / den, u = cross5(q, r) / den;
      return t >= -EPS6 && t <= 1 + EPS6 && u >= -EPS6 && u <= 1 + EPS6 ? [lineAt(a, t)] : [];
    }
    if (a.type === "line") {
      const v = { x: a.x2 - a.x, y: a.y2 - a.y }, f = sub5(a, b), A = v.x * v.x + v.y * v.y, B = 2 * (f.x * v.x + f.y * v.y), C = f.x * f.x + f.y * f.y - b.r * b.r, D = B * B - 4 * A * C;
      if (A < EPS6 || D <= EPS6) return [];
      return [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)].filter((t) => t >= -EPS6 && t <= 1 + EPS6).map((t) => lineAt(a, t)).filter((p) => onArc(b, Math.atan2(p.y - b.y, p.x - b.x)));
    }
    const d = distance(a, b);
    if (d < EPS6 || d >= a.r + b.r - EPS6 || d <= Math.abs(a.r - b.r) + EPS6) return [];
    const x = (a.r * a.r - b.r * b.r + d * d) / (2 * d), h2 = Math.sqrt(Math.max(0, a.r * a.r - x * x)), dx = (b.x - a.x) / d, dy = (b.y - a.y) / d;
    return [-1, 1].map((s) => ({ x: a.x + x * dx - s * h2 * dy, y: a.y + x * dy + s * h2 * dx })).filter((p) => onArc(a, Math.atan2(p.y - a.y, p.x - a.x)) && onArc(b, Math.atan2(p.y - b.y, p.x - b.x)));
  }
  function parameter(e, p) {
    if (e.type === "line") {
      const dx = e.x2 - e.x, dy = e.y2 - e.y;
      return ((p.x - e.x) * dx + (p.y - e.y) * dy) / (dx * dx + dy * dy);
    }
    return angle(Math.atan2(p.y - e.y, p.x - e.x) - (e.start || 0));
  }
  function unique(xs) {
    return xs.sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1] > EPS6);
  }
  function portion(e, a, b) {
    if (e.type === "line") return entity("line", lineAt(e, a), lineAt(e, b));
    return { id: crypto.randomUUID(), type: "arc", x: e.x, y: e.y, r: e.r, start: angle((e.start || 0) + a), sweep: b - a };
  }
  function trimBase48(target, others, p) {
    if (target.block) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!["line", "rect", "polyline", "circle", "arc"].includes(target.type)) throw Error("\u3053\u306E\u56F3\u5F62\u306E\u30C8\u30EA\u30E0\u306F\u672A\u5BFE\u5FDC\u3067\u3059\u3002\u7DDA\u5206\u30FB\u9577\u65B9\u5F62\u30FB\u5186\u30FB\u5186\u5F27\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    others = others.filter((e2) => ["line", "rect", "circle", "arc", "polyline", "construction"].includes(e2.type));
    const parts = primitives(target), index = parts.reduce((best, e2, i) => hit(e2, p) < hit(parts[best], p) ? i : best, 0), e = parts[index], limit = e.type === "line" ? 1 : e.type === "circle" ? TAU7 : e.sweep;
    const cuts = unique(others.flatMap(primitives).flatMap((b) => intersections(e, b)).map((q) => parameter(e, q)).filter((t2) => t2 >= -EPS6 && t2 <= limit + EPS6));
    let remaining, removed;
    const t = parameter(e, p);
    if (e.type === "circle") {
      if (cuts.length < 2) throw Error("\u5186\u306E\u30C8\u30EA\u30E0\u306B\u306F\u7570\u306A\u308B2\u304B\u6240\u306E\u4EA4\u70B9\u304C\u5FC5\u8981\u3067\u3059\u3002");
      let lo = cuts.filter((v) => v < t - EPS6).at(-1) ?? cuts.at(-1) - TAU7, hi = cuts.find((v) => v > t + EPS6) ?? cuts[0] + TAU7;
      if (cuts.some((v) => Math.abs(v - t) < EPS6)) throw Error("\u4EA4\u70B9\u3067\u306F\u306A\u304F\u3001\u6D88\u3059\u533A\u9593\u306E\u9014\u4E2D\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      removed = portion(e, lo, hi);
      remaining = [portion(e, hi, lo + TAU7)];
    } else {
      const interior = cuts.filter((t2) => t2 > EPS6 && t2 < limit - EPS6);
      if (!interior.length && !["rect","polyline"].includes(target.type)) throw Error("\u533A\u9593\u3092\u5206\u3051\u308B\u4EA4\u70B9\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u56F3\u5F62\u5168\u4F53\u3092\u6D88\u3059\u5834\u5408\u306F\u524A\u9664\u3092\u4F7F\u3063\u3066\u304F\u3060\u3055\u3044\u3002");
      if (interior.some((v) => Math.abs(v - t) < EPS6)) throw Error("\u4EA4\u70B9\u3067\u306F\u306A\u304F\u3001\u6D88\u3059\u533A\u9593\u306E\u9014\u4E2D\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const breaks = [0, ...interior, limit], i = breaks.findIndex((v, i2) => i2 < breaks.length - 1 && t >= v - EPS6 && t <= breaks[i2 + 1] + EPS6);
      if (i < 0) throw Error("\u6D88\u3059\u533A\u9593\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const lo = breaks[i], hi = breaks[i + 1];
      removed = portion(e, lo, hi);
      remaining = [];
      if (lo > EPS6) remaining.push(portion(e, 0, lo));
      if (hi < limit - EPS6) remaining.push(portion(e, hi, limit));
    }
    return { entities: parts.flatMap((part, i) => i === index ? remaining : [{ ...part, id: crypto.randomUUID() }]).map((e2) => ({ ...e2, userLayer: target.userLayer || "standard", ...target.feature && e2.type === "line" ? { feature: target.feature } : {}, appearance: { ...target.appearance } })), removed };
  }

