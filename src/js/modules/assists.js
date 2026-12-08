  // .sites-checkout/dist/assists.mjs
  var TAU4 = 2 * Math.PI;
  var EPS3 = GEOM_EPS;
  var norm3 = (a) => (a % TAU4 + TAU4) % TAU4;
  var sub2 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  var dot = (a, b) => a.x * b.x + a.y * b.y;
  var cross2 = (a, b) => a.x * b.y - a.y * b.x;
  var at = (a, v, t) => ({ x: a.x + v.x * t, y: a.y + v.y * t });
  var polar = (e, a) => ({ x: e.x + e.r * Math.cos(a), y: e.y + e.r * Math.sin(a) });
  function inArc(e, p) {
    const a = norm3(Math.atan2(p.y - e.y, p.x - e.x) - e.start);
    return e.type !== "arc" || a <= e.sweep + EPS3 || TAU4 - a < EPS3;
  }
  function primitiveParts(e) {
    return ["rect", "polyline"].includes(e.type) ? segments(e).map(([a, b]) => ({ type: "line", ...a, x2: b.x, y2: b.y })) : [e];
  }
  function projection(p, a, b) {
    const v = sub2(b, a), len2 = dot(v, v);
    if (len2 < EPS3 * EPS3) return null;
    const t = dot(sub2(p, a), v) / len2;
    return { point: at(a, v, t), t, v };
  }
  function aidAnchors(entities, references = entities) {
    const visibleGroups = new Set(entities.filter((e) => e.block).map((e) => e.block.id));
    const byId = new Map(references.map((e) => [e.id, e]));
    const result2 = visibleGroups.size ? blockAnchors(references).filter((q) => visibleGroups.has(byId.get(q.id).block.id)) : [];
    for (const e of entities) {
      const add2 = (point2, kind, index = 0) => result2.push({ point: point2, kind, id: e.id, ref: { kind, entityId: e.id, ...kind === "center" ? {} : { index } } });
      if (e.type === "point") {
        add2({ x: e.x, y: e.y }, "endpoint");
      } else if (e.type === "ellipse") {
        add2({ x: e.x, y: e.y }, "center");
        for (let i = 0; i < 4; i++) add2(ellipsePoint(e, i * Math.PI / 2), "quadrant", i);
      } else if (e.type === "spline") {
        e.vertices.forEach((p, i) => add2(p, "endpoint", i));
      } else if (e.type === "line" || e.type === "rect" || e.type === "polyline") {
        const ss = segments(e);
        if (e.type === "line") {
          add2(ss[0][0], "endpoint", 0);
          add2(ss[0][1], "endpoint", 1);
        } else if (e.type === "polyline") e.vertices.forEach((p, i) => add2(p, "endpoint", i));
        else ss.forEach(([a], i) => add2(a, "endpoint", i));
        ss.forEach(([a, b], i) => add2({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, "midpoint", i));
      } else if (e.type === "circle" || e.type === "arc") {
        add2({ x: e.x, y: e.y }, "center");
        if (e.type === "arc") {
          add2(polar(e, e.start), "endpoint", 0);
          add2(polar(e, e.start + e.sweep), "endpoint", 1);
        }
        for (let i = 0; i < 4; i++) {
          const q = polar(e, i * Math.PI / 2);
          if (inArc(e, q)) add2(q, "quadrant", i);
        }
      }
    }
    return result2;
  }
  function primitiveIntersections(a, b) {
    if (!["line", "circle", "arc"].includes(a.type) || !["line", "circle", "arc"].includes(b.type)) return [];
    if (a.type !== "line" && b.type === "line") return primitiveIntersections(b, a);
    if (a.type === "line" && b.type === "line") {
      const r = { x: a.x2 - a.x, y: a.y2 - a.y }, s = { x: b.x2 - b.x, y: b.y2 - b.y }, den = cross2(r, s);
      if (Math.abs(den) <= EPS3 * Math.hypot(r.x, r.y) * Math.hypot(s.x, s.y)) return [];
      const q = sub2(b, a), t = cross2(q, s) / den, u = cross2(q, r) / den;
      return t >= -EPS3 && t <= 1 + EPS3 && u >= -EPS3 && u <= 1 + EPS3 ? [at(a, r, t)] : [];
    }
    if (a.type === "line") {
      const end = { x: a.x2, y: a.y2 }, proj = projection(b, a, end);
      if (!proj) return [];
      const len = Math.hypot(proj.v.x, proj.v.y), h22 = b.r * b.r - distance(b, proj.point) ** 2, tol = EPS3 * Math.max(b.r * b.r, 1);
      if (h22 < -tol) return [];
      const delta = Math.sqrt(Math.max(0, h22)) / len;
      return [.../* @__PURE__ */ new Set([proj.t - delta, proj.t + delta])].filter((t) => t >= -EPS3 && t <= 1 + EPS3).map((t) => at(a, proj.v, t)).filter((p) => inArc(b, p));
    }
    const d = distance(a, b);
    if (d < EPS3 || d > a.r + b.r + EPS3 || d < Math.abs(a.r - b.r) - EPS3) return [];
    const x = (a.r * a.r - b.r * b.r + d * d) / (2 * d), h2 = Math.sqrt(Math.max(0, a.r * a.r - x * x)), v = { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
    return (h2 < EPS3 ? [0] : [-1, 1]).map((s) => ({ x: a.x + x * v.x - s * h2 * v.y, y: a.y + x * v.y + s * h2 * v.x })).filter((p) => inArc(a, p) && inArc(b, p));
  }
  function aidIntersections(a, b) {
    return primitiveParts(a).flatMap((p) => primitiveParts(b).flatMap((q) => primitiveIntersections(p, q)));
  }
  function nearestReference(entities, p, tolerance) {
    let best = null, d = tolerance;
    for (const e of entities) {
      for (const [a, b] of segments(e)) {
        const pr = projection(p, a, b);
        if (!pr) continue;
        const q = at(a, pr.v, Math.max(0, Math.min(1, pr.t))), n2 = distance(q, p);
        if (n2 < d) {
          d = n2;
          best = { a, b, id: e.id };
        }
      }
    }
    return best;
  }
  var aidLabels = { endpoint: "\u7AEF\u70B9", midpoint: "\u4E2D\u70B9", center: "\u4E2D\u5FC3", quadrant: "\u5186\u306E\u56DB\u5206\u70B9", intersection: "\u4EA4\u70B9", perpendicular: "\u5782\u76F4", parallel: "\u5E73\u884C", tangent: "\u63A5\u7DDA", extension: "\u5EF6\u9577\u7DDA", alignX: "X\u4F4D\u7F6E\u5408\u308F\u305B", alignY: "Y\u4F4D\u7F6E\u5408\u308F\u305B", alignXY: "XY\u4F4D\u7F6E\u5408\u308F\u305B", grid: "\u30B0\u30EA\u30C3\u30C9" };
  var guide = (a, b, infinite = false) => ({ a, b, infinite });
  function resolveAid({ entities, p, start: start2 = null, tool: tool2 = "line", scale = 1, settings = {}, reference: reference2 = null, anchors = aidAnchors(entities), constructionPoints = [] }) {
    const tolerance = 10 / scale, candidates = [];
    const add2 = (point2, kind, guides = [], priority = 0, label = aidLabels[kind], ref = null) => {
      const d = distance(p, point2);
      if (Number.isFinite(d) && d <= tolerance) candidates.push({ point: point2, kind, guides, priority, label, d, ref });
    };
    const linear = tool2 === "line" || tool2 === "move" || tool2 === "copy";
    let lock = null;
    if (start2 && linear && (settings.ortho || settings.angle)) {
      const step = (settings.ortho ? 90 : Number(settings.angleStep)) * Math.PI / 180;
      if (Number.isFinite(step) && step > 0 && step <= Math.PI) {
        const theta = Math.round(Math.atan2(p.y - start2.y, p.x - start2.x) / step) * step, v = { x: Math.cos(theta), y: Math.sin(theta) };
        const q = at(start2, v, Math.max(0, dot(sub2(p, start2), v)));
        lock = { point: q, kind: "angle", label: settings.ortho ? Math.abs(v.x) > 0.5 ? "\u6C34\u5E73" : "\u5782\u76F4" : (norm3(theta) * 180 / Math.PI).toFixed(2).replace(/\.00$/, "") + "\xB0", guides: [guide(start2, at(start2, v, 1), true)], v };
      }
    }
    for (const a of anchors) if (settings[a.kind]) add2(a.point, a.kind, [], 0, aidLabels[a.kind], a.ref);
    if (settings.intersection) {
      for (const point2 of constructionPoints) add2(point2, "intersection", [], 0, "\u88DC\u52A9\u7DDA\u306E\u4EA4\u70B9", { kind: "fixed", x: point2.x, y: point2.y });
      const nearby = entities.filter((e) => primitiveParts(e).some((q) => {
        if (q.type === "line") {
          const pr = projection(p, q, { x: q.x2, y: q.y2 });
          return pr && distance(p, at(q, pr.v, Math.max(0, Math.min(1, pr.t)))) <= tolerance;
        }
        return Math.abs(distance(p, q) - q.r) <= tolerance;
      }));
      for (let i = 0; i < nearby.length; i++) for (let j = i + 1; j < nearby.length; j++) for (const [index, q] of aidIntersections(nearby[i], nearby[j]).entries()) add2(q, "intersection", [], 0, aidLabels.intersection, { kind: "intersection", entityId: nearby[i].id, otherId: nearby[j].id, index });
    }
    if (start2 && tool2 === "line") {
      if (settings.perpendicular) {
        for (const e of entities) for (const [a, b] of segments(e)) {
          const pr = projection(start2, a, b);
          if (pr && pr.t >= -EPS3 && pr.t <= 1 + EPS3 && distance(start2, pr.point) > EPS3) add2(pr.point, "perpendicular", [guide(a, b), guide(start2, pr.point)], 0);
        }
      }
      if (reference2) {
        const pr = projection(start2, reference2.a, reference2.b);
        if (pr) {
          const v = pr.v;
          if (settings.parallel) {
            const q = projection(p, start2, at(start2, v, 1));
            add2(q.point, "parallel", [guide(reference2.a, reference2.b), guide(start2, at(start2, v, 1), true)], 2);
          }
          if (settings.perpendicular) {
            const n2 = { x: -v.y, y: v.x }, q = projection(p, start2, at(start2, n2, 1));
            add2(q.point, "perpendicular", [guide(reference2.a, reference2.b), guide(start2, at(start2, n2, 1), true)], 2);
          }
        }
      }
      if (settings.tangent) {
        for (const e of entities.filter((e2) => e2.type === "circle" || e2.type === "arc")) {
          const d = distance(start2, e);
          if (d < e.r - EPS3) continue;
          const base = Math.atan2(start2.y - e.y, start2.x - e.x);
          if (Math.abs(d - e.r) <= EPS3 && inArc(e, start2)) {
            const v = { x: -Math.sin(base), y: Math.cos(base) }, q = projection(p, start2, at(start2, v, 1));
            add2(q.point, "tangent", [guide(e, start2), guide(start2, at(start2, v, 1), true)], 1);
          } else if (d > e.r) {
            const off = Math.acos(Math.min(1, e.r / d));
            for (const a of [base - off, base + off]) {
              const q = polar(e, a);
              if (inArc(e, q)) add2(q, "tangent", [guide(e, q), guide(start2, q)], 0);
            }
          }
        }
      }
    }
    if (settings.extension) {
      for (const e of entities) for (const [a, b] of segments(e)) {
        const pr = projection(p, a, b);
        if (pr && (pr.t < 0 || pr.t > 1)) add2(pr.point, "extension", [guide(a, b, true)], 2);
      }
    }
    if (settings.alignment) {
      let ax = null, ay = null;
      for (const a of anchors) {
        if (!["endpoint", "center", "midpoint"].includes(a.kind)) continue;
        const dx = Math.abs(p.x - a.point.x), dy = Math.abs(p.y - a.point.y);
        if (dx <= tolerance && (!ax || dx < ax.d)) ax = { q: a.point, d: dx };
        if (dy <= tolerance && (!ay || dy < ay.d)) ay = { q: a.point, d: dy };
      }
      if (ax) add2({ x: ax.q.x, y: p.y }, "alignX", [guide(ax.q, { x: ax.q.x, y: p.y })], 3);
      if (ay) add2({ x: p.x, y: ay.q.y }, "alignY", [guide(ay.q, { x: p.x, y: ay.q.y })], 3);
      if (ax && ay) add2({ x: ax.q.x, y: ay.q.y }, "alignXY", [guide(ax.q, { x: ax.q.x, y: ay.q.y }), guide(ay.q, { x: ax.q.x, y: ay.q.y })], 2.5);
    }
    let eligible = lock ? candidates.filter((c) => Math.abs(cross2(sub2(c.point, start2), lock.v)) < 1e-7 && dot(sub2(c.point, start2), lock.v) >= -EPS3) : candidates;
    eligible.sort((a, b) => a.priority - b.priority || a.d - b.d);
    if (eligible.length) {
      const best = eligible[0];
      return lock ? { ...best, guides: [...lock.guides, ...best.guides], label: best.label + " \xB7 " + lock.label } : best;
    }
    if (lock) return lock;
    if (settings.grid && Number(settings.spacing) > 0) {
      const g = Number(settings.spacing);
      return { point: { x: Math.round(p.x / g) * g, y: Math.round(p.y / g) * g }, kind: "grid", label: aidLabels.grid, guides: [] };
    }
    return { point: { ...p }, kind: null, label: "", guides: [] };
  }

