  // Hatch regions from the drawing's geometry (planar arrangement), used when the boundary cannot be chained
  // end-to-end: lines that cross, T-junctions, overshooting ends. Also finds where an outline is open.
  //   hatchGraph(es)            -> graph (build once per drawing state)
  //   hatchRegionAt(graph, p)   -> { loops } of the region around p (outer + islands), or null
  //   hatchGaps(graph, tol)     -> { gaps:[{a,b,d,kind,ids}], ends:[{x,y,id}] } open spots of the outlines
  var REGION_TOL = 1e-6, REGION_MAX_SEGMENTS = 6e4, REGION_MAX_SPLITS = 2e5, REGION_BUDGET_MS = 700;
  var regionTooBig = () => ({ tooBig: true, segs: [], verts: [], edges: [], cycles: [], ends: [] });
  function hatchGraph(es) {
    const segs = [], t0 = Date.now();
    for (const e of es) {
      const path = boundaryPath(e);
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i];
        if (Math.hypot(b.x - a.x, b.y - a.y) > REGION_TOL) segs.push({ a, b, id: e.id, ts: [0, 1] });
      }
    }
    if (segs.length > REGION_MAX_SEGMENTS) return regionTooBig();
    // candidate pairs through a uniform grid on the segment boxes
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const s of segs) {
      minX = Math.min(minX, s.a.x, s.b.x); maxX = Math.max(maxX, s.a.x, s.b.x);
      minY = Math.min(minY, s.a.y, s.b.y); maxY = Math.max(maxY, s.a.y, s.b.y);
    }
    const avg = segs.reduce((t, s) => t + Math.abs(s.b.x - s.a.x) + Math.abs(s.b.y - s.a.y), 0) / Math.max(1, segs.length);
    const span = Math.max(maxX - minX, maxY - minY, 1), cell = Math.max(span / Math.max(1, Math.ceil(Math.sqrt(segs.length) * 1.5)), avg), grid = new Map();
    const cells = (s, f) => {
      const x0 = Math.floor((Math.min(s.a.x, s.b.x) - minX) / cell), x1 = Math.floor((Math.max(s.a.x, s.b.x) - minX) / cell);
      const y0 = Math.floor((Math.min(s.a.y, s.b.y) - minY) / cell), y1 = Math.floor((Math.max(s.a.y, s.b.y) - minY) / cell);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) f(x + "," + y);
    };
    let placed = 0;
    for (let i = 0; i < segs.length; i++) {
      cells(segs[i], (k) => { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); placed++; });
      if (placed > 2e6 || (i % 2048 === 0 && Date.now() - t0 > REGION_BUDGET_MS)) return regionTooBig();
    }
    const seen = new Set();
    let work = 0, splits = 0;
    for (const list of grid.values()) for (let m = 0; m < list.length; m++) for (let n = m + 1; n < list.length; n++) {
      const i = Math.min(list[m], list[n]), j = Math.max(list[m], list[n]), key = i * segs.length + j;
      if (seen.has(key)) continue;
      seen.add(key);
      if (splitPair(segs[i], segs[j])) splits++;
      // very dense drawings (thousands of crossing lines) are left to the end-to-end outlines only
      if (++work % 4096 === 0 && (Date.now() - t0 > REGION_BUDGET_MS || splits > REGION_MAX_SPLITS)) return regionTooBig();
    }
    if (splits > REGION_MAX_SPLITS) return regionTooBig();
    // vertices (merged within REGION_TOL) and straight edges between them
    const verts = [], vgrid = new Map(), vb = (v) => Math.round(v / (REGION_TOL * 4));
    const vertex = (p) => {
      const bx = vb(p.x), by = vb(p.y);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const k of vgrid.get(bx + dx + "," + (by + dy)) || []) if (Math.hypot(verts[k].x - p.x, verts[k].y - p.y) <= REGION_TOL) return k;
      verts.push({ x: p.x, y: p.y, out: [] });
      const key = bx + "," + by;
      if (!vgrid.has(key)) vgrid.set(key, []);
      vgrid.get(key).push(verts.length - 1);
      return verts.length - 1;
    };
    const edges = [], ekeys = new Set();
    for (const s of segs) {
      const ts = [...new Set(s.ts)].sort((a, b) => a - b);
      let prev = vertex(s.a);
      for (let k = 1; k < ts.length; k++) {
        const t = ts[k], v = vertex({ x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t });
        if (v !== prev) {
          const key = Math.min(v, prev) + ":" + Math.max(v, prev);
          if (!ekeys.has(key)) {
            ekeys.add(key);
            edges.push({ u: prev, v, id: s.id, alive: true });
          }
        }
        prev = v;
      }
    }
    for (const [i, e] of edges.entries()) {
      verts[e.u].out.push({ e: i, to: e.v });
      verts[e.v].out.push({ e: i, to: e.u });
    }
    const graph = { segs, verts, edges, cycles: [] };
    graph.ends = verts.map((v, i) => v.out.length === 1 ? i : -1).filter((i) => i >= 0);
    // drop dead ends (overshoots, open tails) repeatedly, then trace the faces of what is left
    const degree = verts.map((v) => v.out.length), stack = verts.map((_, i) => i).filter((i) => degree[i] === 1);
    while (stack.length) {
      const i = stack.pop();
      if (degree[i] !== 1) continue;
      const h = verts[i].out.find((o) => edges[o.e].alive);
      if (!h) continue;
      edges[h.e].alive = false;
      degree[i]--;
      if (--degree[h.to] === 1) stack.push(h.to);
    }
    for (const v of verts) {
      v.live = v.out.filter((o) => edges[o.e].alive).map((o) => ({ ...o, ang: Math.atan2(verts[o.to].y - v.y, verts[o.to].x - v.x) })).sort((a, b) => a.ang - b.ang);
    }
    const used = new Set();
    for (const [i, e] of edges.entries()) {
      if (!e.alive) continue;
      for (const [from, to] of [[e.u, e.v], [e.v, e.u]]) {
        if (used.has(from + ">" + to)) continue;
        const pts = [], ids = new Set();
        let a = from, b = to, guard = 0;
        while (!used.has(a + ">" + b) && guard++ < edges.length * 2 + 4) {
          used.add(a + ">" + b);
          pts.push({ x: verts[a].x, y: verts[a].y });
          // next: the edge leaving b just clockwise from the way back to a (face on the left)
          const around = verts[b].live, back = around.findIndex((o) => o.to === a);
          const next = around[(back - 1 + around.length) % around.length];
          ids.add(edges[next.e].id);
          a = b;
          b = next.to;
        }
        if (pts.length < 3) continue;
        pts.push({ ...pts[0] });
        const signed = pts.reduce((s, p, k) => k ? s + pts[k - 1].x * p.y - p.x * pts[k - 1].y : s, 0) / 2;
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
        if (Math.abs(signed) > REGION_TOL) graph.cycles.push({ points: pts, area: Math.abs(signed), ccw: signed > 0, box: [x0, y0, x1, y1], ids: [...ids] });
      }
    }
    return graph;
  }
  function splitPair(s, q) {
    const r = { x: s.b.x - s.a.x, y: s.b.y - s.a.y }, w = { x: q.b.x - q.a.x, y: q.b.y - q.a.y };
    const den = r.x * w.y - r.y * w.x, d = { x: q.a.x - s.a.x, y: q.a.y - s.a.y };
    const lr = Math.hypot(r.x, r.y), lw = Math.hypot(w.x, w.y), et = REGION_TOL / lr, eu = REGION_TOL / lw;
    if (Math.abs(den) < 1e-12 * lr * lw) {
      // parallel: split each at the other's end points when they overlap on one line
      if (Math.abs(d.x * r.y - d.y * r.x) / lr > REGION_TOL) return;
      for (const [A, B, len, onto] of [[q.a, q.b, lr * lr, s], [s.a, s.b, lw * lw, q]]) {
        const base = onto.a, dir = { x: onto.b.x - onto.a.x, y: onto.b.y - onto.a.y }, L = dir.x * dir.x + dir.y * dir.y;
        for (const P of [A, B]) {
          const t = ((P.x - base.x) * dir.x + (P.y - base.y) * dir.y) / L;
          if (t > 0 && t < 1) onto.ts.push(t);
        }
      }
      return;
    }
    const t = (d.x * w.y - d.y * w.x) / den, u = (d.x * r.y - d.y * r.x) / den;
    if (t < -et || t > 1 + et || u < -eu || u > 1 + eu) return;
    s.ts.push(Math.min(1, Math.max(0, t)));
    q.ts.push(Math.min(1, Math.max(0, u)));
    return true;
  }
  function hatchRegionAt(graph, p) {
    const inBox = (c) => p.x >= c.box[0] && p.x <= c.box[2] && p.y >= c.box[1] && p.y <= c.box[3];
    const outer = graph.cycles.filter((c) => c.ccw && inBox(c) && insideLoop(p, c.points)).sort((a, b) => a.area - b.area)[0];
    if (!outer) return null;
    // islands: outlines of other pieces inside the region, not nested in another island
    const inside = (c, o) => c.box[0] >= o.box[0] && c.box[2] <= o.box[2] && c.box[1] >= o.box[1] && c.box[3] <= o.box[3] && c.points.every((q) => insideLoop(q, o.points) || onLoop(q, o.points));
    const holes = graph.cycles.filter((c) => !c.ccw && c.area < outer.area && !insideLoop(p, c.points) && inside(c, outer) && !sameCycle(c, outer));
    const top = holes.filter((h) => !holes.some((o) => o !== h && o.area > h.area && inside(h, o)));
    return { loops: [outer.points, ...top.map((h) => h.points)], ids: [...new Set([outer, ...top].flatMap((c) => c.ids))] };
  }
  function onLoop(q, loop) {
    for (let i = 1; i < loop.length; i++) {
      const a = loop[i - 1], b = loop[i], dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L)) : 0;
      if (Math.hypot(a.x + dx * t - q.x, a.y + dy * t - q.y) <= REGION_TOL * 10) return true;
    }
    return false;
  }
  function sameCycle(c, o) {
    return Math.abs(c.area - o.area) < REGION_TOL && c.points.every((q) => onLoop(q, o.points));
  }
  function hatchGaps(graph, tol) {
    const { verts, edges, segs } = graph, ends = graph.ends || [];
    const owner = (i) => edges[verts[i].out[0].e].id;
    // where a dead end's tail joins the rest (first vertex with 3+ edges); an overshoot ends at its own crossing
    const junction = (i) => {
      let prev = -1, cur = i;
      for (let k = 0; k < 4000; k++) {
        const outs = verts[cur].out;
        if (cur !== i && outs.length !== 2) return outs.length >= 3 ? cur : -1;
        const nx = outs.find((o) => o.to !== prev);
        if (!nx) return -1;
        prev = cur;
        cur = nx.to;
      }
      return -1;
    };
    const distSeg = (v, s) => {
      const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, L = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((v.x - s.a.x) * dx + (v.y - s.a.y) * dy) / L));
      return Math.hypot(s.a.x + dx * t - v.x, s.a.y + dy * t - v.y);
    };
    const gaps = [], paired = new Set(), cell = Math.max(tol, REGION_TOL * 10), key = (x, y) => Math.floor(x / cell) + "," + Math.floor(y / cell);
    const egrid = new Map(), sgrid = new Map(), put = (g, k, v) => { if (!g.has(k)) g.set(k, []); g.get(k).push(v); };
    for (const i of ends) put(egrid, key(verts[i].x, verts[i].y), i);
    const near = (g, x, y) => {
      const out = [], cx = Math.floor(x / cell), cy = Math.floor(y / cell);
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const v of g.get(cx + dx + "," + (cy + dy)) || []) out.push(v);
      return out;
    };
    for (const s of segs) {
      const x0 = Math.floor(Math.min(s.a.x, s.b.x) / cell), x1 = Math.floor(Math.max(s.a.x, s.b.x) / cell), y0 = Math.floor(Math.min(s.a.y, s.b.y) / cell), y1 = Math.floor(Math.max(s.a.y, s.b.y) / cell);
      if ((x1 - x0 + 1) * (y1 - y0 + 1) > 4e4) continue;
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) put(sgrid, x + "," + y, s);
    }
    // end to end
    for (const i of ends) {
      let best = null;
      for (const j of near(egrid, verts[i].x, verts[i].y)) {
        if (j === i) continue;
        const d = Math.hypot(verts[j].x - verts[i].x, verts[j].y - verts[i].y);
        if (d <= tol && (!best || d < best.d)) best = { j, d };
      }
      if (!best) continue;
      const ji = junction(i);
      if (ji >= 0 && ji === junction(best.j)) continue;
      const key = Math.min(i, best.j) + ":" + Math.max(i, best.j);
      if (paired.has(key)) continue;
      paired.add(key);
      gaps.push({ kind: "end", a: { x: verts[i].x, y: verts[i].y }, b: { x: verts[best.j].x, y: verts[best.j].y }, d: best.d, ids: [owner(i), owner(best.j)] });
    }
    // end that stops just short of (or touches) another outline
    const inGap = new Set(gaps.flatMap((g) => [g.a, g.b].map((p) => p.x + "," + p.y)));
    for (const i of ends) {
      const v = verts[i];
      if (inGap.has(v.x + "," + v.y)) continue;
      const own = owner(i);
      let best = null;
      for (const s of new Set(near(sgrid, v.x, v.y))) {
        if (s.id === own) continue;
        const dx = s.b.x - s.a.x, dy = s.b.y - s.a.y, L = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((v.x - s.a.x) * dx + (v.y - s.a.y) * dy) / L));
        const q = { x: s.a.x + dx * t, y: s.a.y + dy * t }, d = Math.hypot(q.x - v.x, q.y - v.y);
        if (d > REGION_TOL && d <= tol && (!best || d < best.d)) best = { q, d, id: s.id };
      }
      if (best) {
        const ji = junction(i);
        if (ji >= 0 && near(sgrid, v.x, v.y).some((q) => q.id === best.id && distSeg(verts[ji], q) <= REGION_TOL * 10 && distSeg(v, q) <= tol)) best = null;
      }
      if (best) gaps.push({ kind: "line", a: { x: v.x, y: v.y }, b: best.q, d: best.d, ids: [own, best.id] });
    }
    const marked = new Set(gaps.flatMap((g) => [g.a].map((p) => p.x + "," + p.y)).concat(gaps.filter((g) => g.kind === "end").map((g) => g.b.x + "," + g.b.y)));
    return { gaps, ends: ends.filter((i) => !marked.has(verts[i].x + "," + verts[i].y)).map((i) => ({ x: verts[i].x, y: verts[i].y, id: owner(i) })) };
  }
