  // .sites-checkout/dist/sketch-geometry.mjs
  var extraTypes = ["point", "polyline", "ellipse", "spline"];
  var TAU = Math.PI * 2;
  var EPS = GEOM_EPS;
  var uid = () => crypto.randomUUID();
  var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  var norm = (a) => (a % TAU + TAU) % TAU;
  var sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  var cross = (a, b) => a.x * b.y - a.y * b.x;
  function validateExtra(e) {
    const num3 = (n2) => typeof n2 === "number" && Number.isFinite(n2) && Math.abs(n2) <= 1e7, pt = (p) => p && num3(p.x) && num3(p.y);
    if (e.type === "point") {
      if (!pt(e)) throw Error("\u70B9\u306E\u5EA7\u6A19\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return { id: e.id, type: e.type, x: e.x, y: e.y };
    }
    if (e.type === "ellipse") {
      if (!pt(e) || ![e.rx, e.ry, e.rotation].every(num3) || e.rx <= EPS || e.ry <= EPS) throw Error("\u6955\u5186\u306E\u8EF8\u9577\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return { id: e.id, type: e.type, x: e.x, y: e.y, rx: e.rx, ry: e.ry, rotation: e.rotation };
    }
    if (!["polyline", "spline"].includes(e.type) || !Array.isArray(e.vertices) || e.vertices.length < (e.closed ? 3 : 2) || e.vertices.length > 1e3 || !e.vertices.every(pt) || typeof e.closed !== "boolean") throw Error("\u9802\u70B9\u306F2\u301C1000\u70B9\u3001\u9589\u3058\u308B\u5834\u5408\u306F3\u70B9\u4EE5\u4E0A\u5FC5\u8981\u3067\u3059\u3002");
    if (e.vertices.some((p, i) => i && dist(p, e.vertices[i - 1]) < EPS) || e.closed && dist(e.vertices[0], e.vertices.at(-1)) < EPS) throw Error("\u96A3\u308A\u5408\u3046\u9802\u70B9\u3092\u96E2\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return { id: e.id, type: e.type, vertices: e.vertices.map((p) => ({ x: p.x, y: p.y })), closed: e.closed };
  }
  function ellipsePoint(e, a) {
    const c = Math.cos(e.rotation), s = Math.sin(e.rotation);
    return { x: e.x + e.rx * Math.cos(a) * c - e.ry * Math.sin(a) * s, y: e.y + e.rx * Math.cos(a) * s + e.ry * Math.sin(a) * c };
  }
  function splineSpans(e) {
    const p = e.vertices, n2 = p.length, result2 = [];
    for (let i = 0; i < (e.closed ? n2 : n2 - 1); i++) {
      const a = p[i], b = p[(i + 1) % n2], prev = e.closed ? p[(i + n2 - 1) % n2] : p[Math.max(0, i - 1)], next = e.closed ? p[(i + 2) % n2] : p[Math.min(n2 - 1, i + 2)];
      result2.push([a, { x: a.x + (b.x - prev.x) / 6, y: a.y + (b.y - prev.y) / 6 }, { x: b.x - (next.x - a.x) / 6, y: b.y - (next.y - a.y) / 6 }, b]);
    }
    return result2;
  }
  function cubicAt([a, b, c, d], t) {
    const u = 1 - t;
    return { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y };
  }
  function extraPath(e, steps = 96) {
    if (e.type === "point") return [{ x: e.x, y: e.y }];
    if (e.type === "polyline") return e.closed ? [...e.vertices, e.vertices[0]] : e.vertices;
    if (e.type === "ellipse") return Array.from({ length: steps + 1 }, (_, i) => ellipsePoint(e, i * TAU / steps));
    if (e.type === "spline") {
      const spans = splineSpans(e);
      return [...spans.flatMap((s) => Array.from({ length: 16 }, (_, i) => cubicAt(s, i / 16))), spans.at(-1)[3]];
    }
    return [];
  }
  function extraBoundsPoints(e) {
    if (e.type === "ellipse") {
      const x = Math.hypot(e.rx * Math.cos(e.rotation), e.ry * Math.sin(e.rotation)), y = Math.hypot(e.rx * Math.sin(e.rotation), e.ry * Math.cos(e.rotation));
      return [{ x: e.x - x, y: e.y - y }, { x: e.x + x, y: e.y + y }];
    }
    if (e.type === "spline") {
      const ps = [];
      for (const s of splineSpans(e)) {
        ps.push(s[0], s[3]);
        for (const k of ["x", "y"]) {
          const [a, b, c, d] = s.map((p) => p[k]), A = -a + 3 * b - 3 * c + d, B = 2 * (a - 2 * b + c), C = b - a, D = B * B - 4 * A * C;
          const roots = Math.abs(A) < EPS ? Math.abs(B) < EPS ? [] : [-C / B] : D >= 0 ? [(-B + Math.sqrt(D)) / (2 * A), (-B - Math.sqrt(D)) / (2 * A)] : [];
          for (const t of roots) if (t > 0 && t < 1) ps.push(cubicAt(s, t));
        }
      }
      return ps;
    }
    return extraPath(e);
  }
  function mapExtra(e, fn) {
    if (e.vertices) return { ...e, vertices: e.vertices.map(fn) };
    const p = fn(e);
    if (e.type === "ellipse") {
      const q = fn(ellipsePoint(e, 0));
      return { ...e, ...p, rotation: Math.atan2(q.y - p.y, q.x - p.x) };
    }
    return { ...e, ...p };
  }
  function arcThrough(a, b, c) {
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
    if (Math.abs(d) < EPS * Math.max(1, dist(a, b) * dist(a, c))) throw Error("\u540C\u4E00\u76F4\u7DDA\u4E0A\u3067\u306A\u30443\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const sq = (p) => p.x * p.x + p.y * p.y, x = (sq(a) * (b.y - c.y) + sq(b) * (c.y - a.y) + sq(c) * (a.y - b.y)) / d, y = (sq(a) * (c.x - b.x) + sq(b) * (a.x - c.x) + sq(c) * (b.x - a.x)) / d, aa = Math.atan2(a.y - y, a.x - x), bb = Math.atan2(b.y - y, b.x - x), cc = Math.atan2(c.y - y, c.x - x), ccw = norm(bb - aa) < norm(cc - aa);
    return { id: uid(), type: "arc", x, y, r: dist({ x, y }, a), start: ccw ? aa : cc, sweep: ccw ? norm(cc - aa) : norm(aa - cc) };
  }
  function arcCenter(c, a, b, clockwise = false) {
    const r = dist(c, a), aa = Math.atan2(a.y - c.y, a.x - c.x), bb = Math.atan2(b.y - c.y, b.x - c.x), sweep = clockwise ? norm(aa - bb) : norm(bb - aa);
    if (r < EPS || dist(c, b) < EPS || sweep < EPS) throw Error("\u534A\u5F84\u3068\u5186\u5F27\u89D2\u30920\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return { id: uid(), type: "arc", x: c.x, y: c.y, r, start: clockwise ? bb : aa, sweep };
  }
  function regularPolygon(c, p, n2 = 6, circumscribed = false) {
    if (!Number.isInteger(n2) || n2 < 3 || n2 > 128) throw Error("\u8FBA\u6570\u306F3\u301C128\u306E\u6574\u6570\u3067\u3059\u3002");
    const r = dist(c, p) / (circumscribed ? Math.cos(Math.PI / n2) : 1), a = Math.atan2(p.y - c.y, p.x - c.x) + (circumscribed ? Math.PI / n2 : 0);
    return validateExtra({ id: uid(), type: "polyline", closed: true, vertices: Array.from({ length: n2 }, (_, i) => ({ x: c.x + r * Math.cos(a + i * TAU / n2), y: c.y + r * Math.sin(a + i * TAU / n2) })) });
  }
  function cornerBetween(a, b, pickA, pickB, { kind = "fillet", radius = 3, d1 = 2, d2 = 2 } = {}) {
    const u = sub(a[1], a[0]), v = sub(b[1], b[0]), den = cross(u, v);
    if (Math.abs(den) < EPS * Math.max(1, Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y))) throw Error("\u5E73\u884C\u306A\u8FBA\u306F\u63A5\u7D9A\u3067\u304D\u307E\u305B\u3093\u3002");
    const t = cross(sub(b[0], a[0]), v) / den, o = { x: a[0].x + t * u.x, y: a[0].y + t * u.y };
    function ray(edge, p2) {
      let dir = sub(p2, o);
      if (Math.hypot(dir.x, dir.y) < EPS) throw Error("\u4EA4\u70B9\u304B\u3089\u96E2\u308C\u305F\u3001\u6B8B\u3059\u5074\u306E\u8FBA\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
      const vec = sub(edge[1], edge[0]), sign = dir.x * vec.x + dir.y * vec.y >= 0 ? 1 : -1, len = Math.hypot(vec.x, vec.y), unit2 = { x: vec.x / len * sign, y: vec.y / len * sign };
      const ends = edge.map((p3, i) => ({ p: p3, i, t: (p3.x - o.x) * unit2.x + (p3.y - o.y) * unit2.y })).sort((a2, b2) => b2.t - a2.t);
      if (ends[0].t < EPS) throw Error("\u6B8B\u3059\u8FBA\u306E\u65B9\u5411\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return { unit: unit2, end: ends[0].p, keep: ends[0].i, length: ends[0].t };
    }
    const A = ray(a, pickA), B = ray(b, pickB), cos = Math.max(-1, Math.min(1, A.unit.x * B.unit.x + A.unit.y * B.unit.y)), theta = Math.acos(cos);
    if (theta < EPS || Math.PI - theta < EPS) throw Error("\u89D2\u5EA6\u3092\u6301\u30642\u8FBA\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
    if (kind === "fillet") {
      if (!Number.isFinite(radius) || radius <= EPS) throw Error("\u534A\u5F84\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      d1 = d2 = radius / Math.tan(theta / 2);
    }
    if (![d1, d2].every((x) => Number.isFinite(x) && x > EPS) || d1 >= A.length - EPS || d2 >= B.length - EPS) throw Error("\u9762\u53D6\u308A\u8DDD\u96E2\u30FB\u534A\u5F84\u304C\u8FBA\u306B\u5BFE\u3057\u3066\u5927\u304D\u3059\u304E\u307E\u3059\u3002");
    const p = { x: o.x + A.unit.x * d1, y: o.y + A.unit.y * d1 }, q = { x: o.x + B.unit.x * d2, y: o.y + B.unit.y * d2 };
    let connector = { id: uid(), type: "line", ...p, x2: q.x, y2: q.y };
    if (kind === "fillet") {
      const k = radius / Math.sin(theta / 2) / Math.hypot(A.unit.x + B.unit.x, A.unit.y + B.unit.y), c = { x: o.x + (A.unit.x + B.unit.x) * k, y: o.y + (A.unit.y + B.unit.y) * k }, aa = Math.atan2(p.y - c.y, p.x - c.x), bb = Math.atan2(q.y - c.y, q.x - c.x), s = norm(bb - aa);
      connector = { id: uid(), type: "arc", ...c, r: radius, start: s <= Math.PI ? aa : bb, sweep: s <= Math.PI ? s : TAU - s };
    }
    return { connector, p, q, keepA: A.keep, keepB: B.keep };
  }
  function extraCurveDistance(e, p) {
    const closest = (fn, steps) => {
      let index = 0, best = Infinity;
      for (let i = 0; i <= steps; i++) {
        const d = dist(p, fn(i / steps));
        if (d < best) {
          best = d;
          index = i;
        }
      }
      let lo = Math.max(0, (index - 1) / steps), hi = Math.min(1, (index + 1) / steps);
      for (let i = 0; i < 40; i++) {
        const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3;
        if (dist(p, fn(a)) < dist(p, fn(b))) hi = b;
        else lo = a;
      }
      return Math.min(best, dist(p, fn((lo + hi) / 2)));
    };
    if (e.type === "ellipse") return closest((t) => ellipsePoint(e, t * TAU), 128);
    if (e.type === "spline") return Math.min(...splineSpans(e).map((s) => closest((t) => cubicAt(s, t), 16)));
    return Infinity;
  }

