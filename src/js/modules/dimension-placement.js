  // .sites-checkout/dist/dimension-placement.mjs
  var dot3 = (a, b) => a.x * b.x + a.y * b.y;
  function basis(d, es) {
    if (!["horizontal", "vertical", "aligned"].includes(d.kind)) return null;
    const a = resolveRef(d.refs[0], es), b = resolveRef(d.refs[1], es);
    let v = d.kind === "horizontal" ? { x: 1, y: 0 } : d.kind === "vertical" ? { x: 0, y: 1 } : { x: b.x - a.x, y: b.y - a.y };
    const l = Math.hypot(v.x, v.y);
    if (l < 1e-8) return null;
    v = { x: v.x / l, y: v.y / l };
    if (v.x < -1e-8 || Math.abs(v.x) < 1e-8 && v.y < 0) v = { x: -v.x, y: -v.y };
    return { v, n: { x: -v.y, y: v.x }, a, b };
  }
  function snapDimensionPlacement(d, es, p, { enabled = false, spacing = 8, accept = () => true } = {}) {
    if (!enabled) return { ...p };
    if (!Number.isFinite(spacing) || spacing <= 0) throw Error("\u6BB5\u9593\u9694\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    let base;
    try {
      base = basis(d, es);
    } catch {
      return { ...p };
    }
    if (!base) return { ...p };
    const along = dot3(p, base.v), normal = dot3(p, base.n);
    let best = null;
    for (const e of es) {
      if (e.type !== "dimension" || e.id === d.id || !accept(e)) continue;
      try {
        const other = basis(e, es);
        if (!other || Math.abs(base.v.x * other.v.y - base.v.y * other.v.x) > 1e-6) continue;
        const ends = [dot3(other.a, base.v), dot3(other.b, base.v), dot3(e, base.v)], lo = Math.min(...ends), hi = Math.max(...ends), sideDistance = Math.max(lo - along, along - hi, 0), delta = normal - dot3(e, base.n);
        if (sideDistance > spacing * 4 || Math.abs(delta) > spacing * 6) continue;
        const score = Math.hypot(sideDistance, delta);
        if (!best || score < best.score) best = { e, delta, score };
      } catch {
      }
    }
    if (!best) return { ...p };
    let step = Math.round(best.delta / spacing);
    if (!step) step = best.delta < 0 ? -1 : 1;
    const change = step * spacing - best.delta;
    return { x: p.x + base.n.x * change, y: p.y + base.n.y * change };
  }
  function snapDimensionCenter(d, es, p, scale = 1) {
    let b;
    try {
      b = basis(d, es);
    } catch {
      return { point: { ...p }, snapped: false };
    }
    if (!b) return { point: { ...p }, snapped: false };
    const mid = { x: (b.a.x + b.b.x) / 2, y: (b.a.y + b.b.y) / 2 }, delta = dot3({ x: mid.x - p.x, y: mid.y - p.y }, b.v);
    return Math.abs(delta) * scale <= 9 ? { point: { x: p.x + b.v.x * delta, y: p.y + b.v.y * delta }, snapped: true } : { point: { ...p }, snapped: false };
  }

