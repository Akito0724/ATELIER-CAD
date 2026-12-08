  // .sites-checkout/dist/hatch.mjs
  var TAU2 = 2 * Math.PI;
  var EPS2 = JOIN_EPS;
  var dist2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function boundaryPath(e) {
    if (e.type === "line") return [{ x: e.x, y: e.y }, { x: e.x2, y: e.y2 }];
    if (e.type === "rect") return [{ x: e.x, y: e.y }, { x: e.x2, y: e.y }, { x: e.x2, y: e.y2 }, { x: e.x, y: e.y2 }, { x: e.x, y: e.y }];
    if (["circle", "arc"].includes(e.type)) {
      const start2 = e.start || 0, sweep = e.type === "circle" ? TAU2 : e.sweep, n2 = Math.max(8, Math.ceil(128 * sweep / TAU2));
      return Array.from({ length: n2 + 1 }, (_, i) => ({ x: e.x + e.r * Math.cos(start2 + sweep * i / n2), y: e.y + e.r * Math.sin(start2 + sweep * i / n2) }));
    }
    if (["ellipse", "polyline", "spline"].includes(e.type)) return extraPath(e, 128);
    return [];
  }
  function insideLoop(p, loop) {
    let yes = false;
    for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
      const a = loop[i], b = loop[j];
      if (a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) yes = !yes;
    }
    return yes;
  }
  var area = (p) => Math.abs(p.reduce((s, a, i) => {
    const b = p[(i + 1) % p.length];
    return s + a.x * b.y - b.x * a.y;
  }, 0) / 2);
  function findHatchLoops(es) {
    const loops = [], open = [];
    for (const e of es) {
      const path = boundaryPath(e);
      if (path.length < 2) continue;
      if (dist2(path[0], path.at(-1)) < EPS2) {
        if (area(path) > EPS2) loops.push({ refs: [{ id: e.id, reverse: false }], points: path });
      } else open.push({ e, path });
    }
    const bucket = (p) => [Math.round(p.x / EPS2), Math.round(p.y / EPS2)], nodes = /* @__PURE__ */ new Map();
    for (let j = 0; j < open.length; j++) for (const reverse of [false, true]) {
      const path = open[j].path, key = bucket(reverse ? path.at(-1) : path[0]).join(",");
      if (!nodes.has(key)) nodes.set(key, []);
      nodes.get(key).push({ j, reverse });
    }
    const used = /* @__PURE__ */ new Set();
    for (let i = 0; i < open.length; i++) {
      if (used.has(i)) continue;
      const refs = [{ id: open[i].e.id, reverse: false }], points2 = [...open[i].path], local = /* @__PURE__ */ new Set([i]);
      let ok = false;
      for (let count2 = 0; count2 < open.length; count2++) {
        if (dist2(points2[0], points2.at(-1)) < EPS2) {
          ok = true;
          break;
        }
        const end = points2.at(-1), [x, y] = bucket(end), matches = [];
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const m of nodes.get([x + dx, y + dy].join(",")) || []) {
          const path2 = open[m.j].path;
          if (!used.has(m.j) && !local.has(m.j) && dist2(end, m.reverse ? path2.at(-1) : path2[0]) < EPS2) matches.push(m);
        }
        if (matches.length !== 1) break;
        const { j, reverse } = matches[0], path = reverse ? [...open[j].path].reverse() : open[j].path;
        local.add(j);
        refs.push({ id: open[j].e.id, reverse });
        points2.push(...path.slice(1));
      }
      local.forEach((j) => used.add(j));
      if (ok && area(points2) > EPS2) loops.push({ refs, points: points2 });
    }
    return loops;
  }
  function hatchAt(es, p, settings = {}) {
    return hatchFromLoops(findHatchLoops(es), p, settings);
  }
  function hatchFromLoops(all, p, settings = {}) {
    const containing = all.filter((l) => insideLoop(p, l.points)).sort((a, b) => area(a.points) - area(b.points)), outer = containing[0];
    if (!outer) throw Error("\u9589\u3058\u305F\u8F2A\u90ED\u306E\u5185\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002\u9699\u9593\u3084\u679D\u5206\u304B\u308C\u304C\u3042\u308B\u8F2A\u90ED\u306F\u9589\u3058\u3066\u304F\u3060\u3055\u3044\u3002");
    const inner = all.filter((l) => l !== outer && area(l.points) < area(outer.points) && l.points.every((q) => insideLoop(q, outer.points)));
    const chosen = [outer, ...inner];
    return validateHatch({ id: crypto.randomUUID(), type: "hatch", pattern: "lines", angle: 45, spacing: 3, ...settings, boundaries: chosen.map((l) => l.refs), loops: chosen.map((l) => l.points) });
  }
  function hatchLoops(e, es = []) {
    if (!e.boundaries?.length) return e.loops;
    const map = new Map(es.map((q) => [q.id, q])), loops = [];
    for (const refs of e.boundaries) {
      const path = [];
      for (const ref of refs) {
        const source = map.get(ref.id);
        if (!source) return [];
        let p = boundaryPath(source);
        if (ref.reverse) p = p.reverse();
        if (p.length < 2 || path.length && dist2(path.at(-1), p[0]) >= EPS2) return [];
        path.push(...path.length ? p.slice(1) : p);
      }
      if (path.length < 3 || dist2(path[0], path.at(-1)) >= EPS2 || area(path) < EPS2) return [];
      loops.push(path);
    }
    return loops;
  }
  function hatchContains(e, p, es) {
    return hatchLoops(e, es).reduce((yes, l) => yes !== insideLoop(p, l), false);
  }
  function validateHatch(e) {
    if (!["lines", "cross", "solid"].includes(e.pattern) || !Number.isFinite(e.angle) || Math.abs(e.angle) > 1e7 || !Number.isFinite(e.spacing) || e.spacing <= 0 || e.spacing > 1e7 || !Array.isArray(e.loops) || !e.loops.length || e.loops.length > 200 || !e.loops.every((l) => Array.isArray(l) && l.length >= 3 && l.length <= 2e4 && l.every((p) => p && [p.x, p.y].every((n2) => Number.isFinite(n2) && Math.abs(n2) <= 1e7)))) throw Error("\u30CF\u30C3\u30C1\u30F3\u30B0\u306E\u8A2D\u5B9A\u30FB\u5883\u754C\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    if (!Array.isArray(e.boundaries) || e.boundaries.length && e.boundaries.length !== e.loops.length || e.boundaries.some((l) => !Array.isArray(l) || !l.length || l.length > 2e3 || l.some((r) => typeof r.id !== "string" || !r.id || r.id.length > 160 || typeof r.reverse !== "boolean"))) throw Error("\u30CF\u30C3\u30C1\u30F3\u30B0\u306E\u53C2\u7167\u5148\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    return { id: e.id, type: "hatch", pattern: e.pattern, angle: e.angle, spacing: e.spacing, boundaries: structuredClone(e.boundaries), loops: structuredClone(e.loops) };
  }
  function mapHatch(e, fn, es, map = null) {
    const loops = hatchLoops(e, es);
    const linked = map && e.boundaries.every((l) => l.every((r) => map.has(r.id)));
    const origin = fn({ x: 0, y: 0 }), axis = fn({ x: Math.cos(e.angle * Math.PI / 180), y: Math.sin(e.angle * Math.PI / 180) });
    return { ...e, angle: Math.atan2(axis.y - origin.y, axis.x - origin.x) * 180 / Math.PI, loops: (loops.length ? loops : e.loops).map((l) => l.map(fn)), boundaries: linked ? e.boundaries.map((l) => l.map((r) => ({ ...r, id: map.get(r.id) }))) : [] };
  }

