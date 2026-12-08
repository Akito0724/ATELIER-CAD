  // .sites-checkout/dist/construction.mjs
  var EPS5 = GEOM_EPS;
  var TAU6 = Math.PI * 2;
  function constructionLine(p, angle2) {
    if (!Number.isFinite(angle2) || !Number.isFinite(p.x) || !Number.isFinite(p.y) || Math.abs(p.x) > 1e7 || Math.abs(p.y) > 1e7) throw Error("\u4F4D\u7F6E\u30FB\u89D2\u5EA6\u306B\u6709\u52B9\u306A\u6570\u5024\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return { id: crypto.randomUUID(), type: "construction", x: p.x, y: p.y, angle: (angle2 % 180 + 180) % 180 };
  }
  function validateConstruction(e) {
    if (["x", "y", "angle"].some((k) => typeof e[k] !== "number" || !Number.isFinite(e[k]) || Math.abs(e[k]) > 1e7)) throw Error("\u88DC\u52A9\u7DDA\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    return { ...constructionLine(e, e.angle), id: e.id };
  }
  var vector = (e) => ({ x: Math.cos(e.angle * Math.PI / 180), y: Math.sin(e.angle * Math.PI / 180) });
  var cross4 = (a, b) => a.x * b.y - a.y * b.x;
  var sub4 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  var at2 = (p, v, t) => ({ x: p.x + v.x * t, y: p.y + v.y * t });
  function clipConstruction(e, box2) {
    const v = vector(e);
    let lo = -Infinity, hi = Infinity;
    for (const k of ["x", "y"]) {
      const min = box2[k === "x" ? "minX" : "minY"], max = box2[k === "x" ? "maxX" : "maxY"];
      if (Math.abs(v[k]) < EPS5) {
        if (e[k] < min - EPS5 || e[k] > max + EPS5) return null;
      } else {
        const a = (min - e[k]) / v[k], b = (max - e[k]) / v[k];
        lo = Math.max(lo, Math.min(a, b));
        hi = Math.min(hi, Math.max(a, b));
      }
    }
    return lo <= hi ? [at2(e, v, lo), at2(e, v, hi)] : null;
  }
  function constructionIntersections(g, e) {
    const v = vector(g);
    if (e.type === "construction") {
      const u = vector(e), den = cross4(v, u);
      return Math.abs(den) < EPS5 ? [] : [at2(g, v, cross4(sub4(e, g), u) / den)];
    }
    if (e.type === "rect") {
      const ps = [{ x: e.x, y: e.y }, { x: e.x2, y: e.y }, { x: e.x2, y: e.y2 }, { x: e.x, y: e.y2 }];
      return ps.flatMap((p, i) => constructionIntersections(g, { type: "line", ...p, x2: ps[(i + 1) % 4].x, y2: ps[(i + 1) % 4].y }));
    }
    if (e.type === "line") {
      const u = { x: e.x2 - e.x, y: e.y2 - e.y }, den = cross4(v, u);
      if (Math.abs(den) < EPS5 * Math.max(1, Math.hypot(u.x, u.y))) return [];
      const q = sub4(e, g), t = cross4(q, v) / den;
      return t >= -EPS5 && t <= 1 + EPS5 ? [at2(g, v, cross4(q, u) / den)] : [];
    }
    if (e.type === "circle" || e.type === "arc") {
      const q = sub4(e, g), t = q.x * v.x + q.y * v.y, perp = cross4(q, v), h2 = e.r * e.r - perp * perp, tol = EPS5 * Math.max(1, e.r * e.r);
      if (h2 < -tol) return [];
      const h3 = Math.sqrt(Math.max(0, h2));
      return (h3 < EPS5 ? [t] : [t - h3, t + h3]).map((t2) => at2(g, v, t2)).filter((p) => e.type === "circle" || ((Math.atan2(p.y - e.y, p.x - e.x) - e.start) % TAU6 + TAU6) % TAU6 <= e.sweep + EPS5);
    }
    return [];
  }
  function constructionSnaps(es, p, tolerance) {
    const guides = es.filter((e) => e.type === "construction" && Math.abs(cross4(sub4(p, e), vector(e))) <= tolerance), near = (q) => Math.hypot(p.x - q.x, p.y - q.y) <= tolerance, found = [];
    for (let i = 0; i < guides.length; i++) {
      for (let j = i + 1; j < guides.length; j++) found.push(...constructionIntersections(guides[i], guides[j]).filter(near));
      for (const e of es) if (["line", "rect", "circle", "arc"].includes(e.type)) found.push(...constructionIntersections(guides[i], e).filter(near));
    }
    return found;
  }

