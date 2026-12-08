  // .sites-checkout/dist/annotations.mjs
  var TAU5 = 2 * Math.PI;
  var EPS4 = GEOM_EPS;
  var norm4 = (a) => (a % TAU5 + TAU5) % TAU5;
  var add = (p, v, t = 1) => ({ x: p.x + v.x * t, y: p.y + v.y * t });
  var sub3 = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  var dot2 = (a, b) => a.x * b.x + a.y * b.y;
  var cross3 = (a, b) => a.x * b.y - a.y * b.x;
  var unit = (v) => {
    const n2 = Math.hypot(v.x, v.y);
    if (n2 < EPS4) throw Error("\u9577\u30550\u306E\u5BFE\u8C61\u306F\u5BF8\u6CD5\u3092\u4F5C\u6210\u3067\u304D\u307E\u305B\u3093\u3002");
    return { x: v.x / n2, y: v.y / n2 };
  };
  var isGeometry = (e) => ["line", "rect", "circle", "arc", "point", "polyline", "ellipse", "spline"].includes(e.type);
  var isAnnotation = (e) => e.type === "text" || e.type === "dimension" || e.type === "leader";
  var dimensionKinds = ["horizontal", "vertical", "aligned", "diameter", "radius", "angular"];
  function referenceIds(e) {
    return ["dimension", "leader"].includes(e.type) ? [...new Set(e.refs.flatMap((r) => [r.entityId, r.otherId].filter(Boolean)))] : [];
  }
  function pruneDimensions(es) {
    const ids = new Set(es.map((e) => e.id));
    return es.filter((e) => (e.type !== "centermark" || !e.circleId || es.some((c) => c.id === e.circleId && c.type === "circle")) && (!["dimension", "leader"].includes(e.type) || referenceIds(e).every((id) => ids.has(id))));
  }
  function resolveRef(r, es) {
    if (r.kind === "fixed") return { x: r.x, y: r.y };
    const e = es.find((e2) => e2.id === r.entityId);
    if (!e || !isGeometry(e)) throw Error("\u5BF8\u6CD5\u306E\u53C2\u7167\u5148\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    if (["blockcenter", "blockbase"].includes(r.kind)) {
      if (!e.block) throw Error("\u53C2\u7167\u3057\u305F\u30D6\u30ED\u30C3\u30AF\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
      return r.kind === "blockcenter" ? blockCenter(es, e) : { x: e.block.x, y: e.block.y };
    }
    if (r.kind === "circle") {
      if (!["circle", "arc"].includes(e.type)) throw Error("\u5186\u307E\u305F\u306F\u5186\u5F27\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return e;
    }
    if (r.kind === "intersection") {
      const other = es.find((e2) => e2.id === r.otherId), p = other && aidIntersections(e, other)[r.index];
      if (!p) throw Error("\u53C2\u7167\u3057\u305F\u4EA4\u70B9\u304C\u306A\u304F\u306A\u308A\u307E\u3057\u305F\u3002");
      return p;
    }
    if (r.kind === "center") {
      if (!["circle", "arc", "ellipse"].includes(e.type)) throw Error("\u4E2D\u5FC3\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return { x: e.x, y: e.y };
    }
    if (r.kind === "quadrant") {
      if (e.type === "ellipse" && r.index >= 0 && r.index <= 3) return ellipsePoint(e, r.index * Math.PI / 2);
      if (!["circle", "arc"].includes(e.type) || r.index < 0 || r.index > 3) throw Error("\u56DB\u5206\u70B9\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      const a = r.index * Math.PI / 2;
      return { x: e.x + e.r * Math.cos(a), y: e.y + e.r * Math.sin(a) };
    }
    if (e.type === "arc" && r.kind === "endpoint") {
      if (r.index > 1) throw Error("\u7AEF\u70B9\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      const a = e.start + (r.index ? e.sweep : 0);
      return { x: e.x + e.r * Math.cos(a), y: e.y + e.r * Math.sin(a) };
    }
    if (r.kind === "endpoint" && e.type === "point") return { x: e.x, y: e.y };
    if (r.kind === "endpoint" && e.vertices) {
      if (!e.vertices[r.index]) throw Error("\u9802\u70B9\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
      return e.vertices[r.index];
    }
    const ss = segments(e);
    if (r.kind === "edge") {
      if (!ss[r.index]) throw Error("\u8FBA\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return ss[r.index];
    }
    if (r.kind === "midpoint") {
      const edge = ss[r.index];
      if (!edge) throw Error("\u4E2D\u70B9\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return { x: (edge[0].x + edge[1].x) / 2, y: (edge[0].y + edge[1].y) / 2 };
    }
    if (r.kind === "endpoint") {
      const ps = e.type === "line" ? ss[0] : ss.map(([a]) => a);
      if (!ps?.[r.index]) throw Error("\u7AEF\u70B9\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return ps[r.index];
    }
    throw Error("\u5BF8\u6CD5\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
  }
  function textBox(t) {
    const lines = t.text.split("\n"), height = t.height, width2 = Math.max(0.5, ...lines.map((s) => [...s].reduce((n2, c) => n2 + (c.charCodeAt(0) < 256 ? 0.65 : 1), 0))) * height;
    const total = height * (1 + (lines.length - 1) * 1.35), left = t.align === "center" ? -width2 / 2 : t.align === "right" ? -width2 : 0, top = t.top === false ? total / 2 : 0;
    const a = (t.rotation || 0) * Math.PI / 180, rotate = (x, y) => ({ x: t.x + x * Math.cos(a) - y * Math.sin(a), y: t.y + x * Math.sin(a) + y * Math.cos(a) });
    return [[left, top], [left + width2, top], [left + width2, top - total], [left, top - total]].map(([x, y]) => rotate(x, y));
  }
  function formatted(n2, precision) {
    return (Math.abs(n2) < 0.5 * 10 ** -precision ? 0 : n2).toFixed(precision);
  }
  function dimensionLayout(e, es) {
    const h2 = e.height, p = { x: e.x, y: e.y }, lines = [], arrows = [], arcs = [];
    let value, label, anchor = p, rotation = 0, position = p, externalArrows = false;
    const line = (a, b) => lines.push([a, b]);
    const arrow = (tip, d) => arrows.push({ tip, dir: unit(d) });
    if (["horizontal", "vertical", "aligned"].includes(e.kind)) {
      const a = resolveRef(e.refs[0], es), b = resolveRef(e.refs[1], es);
      let v, n2, q1, q2;
      if (e.kind === "horizontal") {
        value = Math.abs(b.x - a.x);
        v = { x: b.x >= a.x ? 1 : -1, y: 0 };
        q1 = { x: a.x, y: p.y };
        q2 = { x: b.x, y: p.y };
        n2 = { x: 0, y: 1 };
      } else if (e.kind === "vertical") {
        value = Math.abs(b.y - a.y);
        v = { x: 0, y: b.y >= a.y ? 1 : -1 };
        q1 = { x: p.x, y: a.y };
        q2 = { x: p.x, y: b.y };
        n2 = { x: -1, y: 0 };
        rotation = 90;
      } else {
        value = distance(a, b);
        v = unit(sub3(b, a));
        n2 = { x: -v.y, y: v.x };
        const offset = dot2(sub3(p, a), n2);
        q1 = add(a, n2, offset);
        q2 = add(b, n2, offset);
        rotation = Math.atan2(v.y, v.x) * 180 / Math.PI;
        if (rotation > 90 || rotation < -90) {
          rotation += rotation > 90 ? -180 : 180;
          n2 = { x: -n2.x, y: -n2.y };
        }
      }
      if (value < EPS4) throw Error("\u3053\u306E\u65B9\u5411\u306E\u8DDD\u96E2\u306F0\u3067\u3059\u3002\u5BF8\u6CD5\u306E\u7A2E\u985E\u304B\u5BFE\u8C61\u3092\u5909\u66F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      for (const [origin, q] of [[a, q1], [b, q2]]) {
        const delta = sub3(q, origin), len = Math.hypot(delta.x, delta.y);
        if (len > EPS4) {
          const u = unit(delta);
          line(add(origin, u, Math.min(h2 * 0.35, len * 0.2)), add(q, u, h2 * 0.5));
        }
      }
      const along = dot2(sub3(p, q1), v), span = distance(q1, q2);
      line(add(q1, v, Math.min(0, along)), add(q1, v, Math.max(span, along)));
      arrow(q1, v);
      arrow(q2, { x: -v.x, y: -v.y });
      anchor = add(p, n2, h2 * 0.85);
      label = formatted(value, e.precision);
    } else if (e.kind === "diameter" || e.kind === "radius") {
      const c = resolveRef(e.refs[0], es), d = sub3(p, c), u = Math.hypot(d.x, d.y) < EPS4 ? { x: 1, y: 0 } : unit(d), q = add(c, u, c.r), op = add(c, u, -c.r);
      value = c.r * (e.kind === "diameter" ? 2 : 1);
      label = (e.kind === "diameter" ? "\u03C6" : "R") + formatted(value, e.precision);
      const arrowSize = h2 * 0.85;
      externalArrows = (e.kind === "diameter" ? c.r * 2 : c.r) < arrowSize * (e.kind === "diameter" ? 3 : 1.5);
      rotation = Math.atan2(u.y, u.x) * 180 / Math.PI;
      if (rotation > 90) rotation -= 180;
      else if (rotation < -90) rotation += 180;
      const rad2 = rotation * Math.PI / 180, n2 = { x: -Math.sin(rad2), y: Math.cos(rad2) }, width2 = [...decorateDimension(label, { text: label, ...p, height: h2, rotation, align: "center", top: false }, e.dimensionFormat).text.text].reduce((v, c2) => v + (c2.charCodeAt(0) < 256 ? 0.65 : 1), 0) * h2;
      position = externalArrows ? add(c, u, Math.max(distance(p, c), c.r + arrowSize * 1.6 + width2 / 2)) : p;
      if (e.kind === "diameter" || !externalArrows) line(e.kind === "diameter" ? op : c, q);
      line(q, position);
      arrow(q, externalArrows ? u : { x: -u.x, y: -u.y });
      if (e.kind === "diameter") {
        arrow(op, externalArrows ? { x: -u.x, y: -u.y } : u);
        if (externalArrows) line(op, add(op, u, -arrowSize * 1.6));
      }
      anchor = add(position, n2, h2 * 0.85);
    } else if (e.kind === "angular") {
      const [a, b] = resolveRef(e.refs[0], es), [c, d] = resolveRef(e.refs[1], es), v = unit(sub3(b, a)), u = unit(sub3(d, c)), den = cross3(v, u);
      if (Math.abs(den) < EPS4) throw Error("\u5E73\u884C\u306A2\u7DDA\u306B\u306F\u89D2\u5EA6\u5BF8\u6CD5\u3092\u914D\u7F6E\u3067\u304D\u307E\u305B\u3093\u3002");
      const vertex = add(a, v, cross3(sub3(c, a), u) / den), radius = distance(p, vertex);
      if (radius < EPS4) throw Error("\u4EA4\u70B9\u304B\u3089\u96E2\u308C\u305F\u5834\u6240\u306B\u89D2\u5EA6\u5BF8\u6CD5\u3092\u914D\u7F6E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const angles = [Math.atan2(v.y, v.x), Math.atan2(v.y, v.x) + Math.PI, Math.atan2(u.y, u.x), Math.atan2(u.y, u.x) + Math.PI].map(norm4).sort((a2, b2) => a2 - b2), pa = norm4(Math.atan2(p.y - vertex.y, p.x - vertex.x));
      let lo = angles.at(-1), hi = angles[0] + TAU5;
      for (let i = 0; i < angles.length - 1; i++) if (pa >= angles[i] && pa < angles[i + 1]) {
        lo = angles[i];
        hi = angles[i + 1];
        break;
      }
      value = (hi - lo) * 180 / Math.PI;
      label = formatted(value, e.precision) + "\xB0";
      arcs.push({ x: vertex.x, y: vertex.y, r: radius, start: lo, sweep: hi - lo });
      const ray = (a2) => ({ x: Math.cos(a2), y: Math.sin(a2) }), q1 = add(vertex, ray(lo), radius), q2 = add(vertex, ray(hi), radius);
      line(vertex, add(vertex, ray(lo), radius + h2 * 0.6));
      line(vertex, add(vertex, ray(hi), radius + h2 * 0.6));
      arrow(q1, { x: -Math.sin(lo), y: Math.cos(lo) });
      arrow(q2, { x: Math.sin(hi), y: -Math.cos(hi) });
      anchor = add(vertex, ray((lo + hi) / 2), radius + h2 * 1.3);
    } else throw Error("\u672A\u5BFE\u5FDC\u306E\u5BF8\u6CD5\u3067\u3059\u3002");
    return { lines, arrows, arcs, value, position, externalArrows, ...decorateDimension(label, { text: label, ...anchor, height: h2, rotation, align: "center", top: false }, e.dimensionFormat) };
  }
  function annotationLayout(e, es) {
    if (e.type === "text") return { lines: [], arrows: [], arcs: [], text: { ...e, align: "left", top: true } };
    try {
      return e.type === "leader" ? leaderLayout(e, es) : dimensionLayout(e, es);
    } catch (err) {
      return { lines: [], arrows: [], arcs: [], invalid: true, error: err.message, value: null, text: { x: e.x, y: e.y, text: "\u8A08\u6E2C\u4E0D\u53EF", height: e.height, rotation: 0, align: "center", top: false } };
    }
  }
  function annotationPoints(e, es) {
    const l = annotationLayout(e, es), ps = [...(l.textRuns || [l.text]).flatMap(textBox), ...l.lines.flat(), ...l.arrows.map((a) => a.tip)];
    for (const a of l.arcs) for (let i = 0; i <= 32; i++) {
      const t = a.start + a.sweep * i / 32;
      ps.push({ x: a.x + a.r * Math.cos(t), y: a.y + a.r * Math.sin(t) });
    }
    return ps;
  }
  function segHit(p, a, b) {
    const v = sub3(b, a), len = dot2(v, v), t = len ? Math.max(0, Math.min(1, dot2(sub3(p, a), v) / len)) : 0;
    return distance(p, add(a, v, t));
  }
  function annotationHit(e, p, es) {
    const l = annotationLayout(e, es);
    let best = Infinity;
    for (const box2 of (l.textRuns || [l.text]).map(textBox)) {
      let sign = 0, inside = true;
      for (let i = 0; i < 4; i++) {
        const v = cross3(sub3(box2[(i + 1) % 4], box2[i]), sub3(p, box2[i]));
        if (Math.abs(v) > EPS4) {
          if (sign && Math.sign(v) !== sign) inside = false;
          sign = Math.sign(v);
        }
      }
      if (inside) return 0;
      best = Math.min(best, ...box2.map((a, i) => segHit(p, a, box2[(i + 1) % 4])));
    }
    best = Math.min(best, ...l.lines.map(([a, b]) => segHit(p, a, b)));
    for (const a of l.arcs) {
      const theta = norm4(Math.atan2(p.y - a.y, p.x - a.x) - a.start);
      if (theta <= a.sweep) best = Math.min(best, Math.abs(distance(p, a) - a.r));
    }
    return best;
  }
  function validateAnnotation(e) {
    if (e.type === "leader") return validateLeader(e);
    const num3 = (v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 1e7;
    if (!num3(e.x) || !num3(e.y) || !num3(e.height) || e.height <= 0) throw Error("\u6587\u5B57\u306E\u4F4D\u7F6E\u30FB\u9AD8\u3055\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    if (e.type === "text") {
      if (typeof e.text !== "string" || !e.text.trim() || e.text.length > 4e3 || e.text.split("\n").length > 100 || !num3(e.rotation)) throw Error("\u6587\u5B57\u306F1\u301C4,000\u6587\u5B57\u3001100\u884C\u4EE5\u5185\u3067\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return { id: e.id, type: e.type, x: e.x, y: e.y, text: e.text, height: e.height, rotation: e.rotation };
    }
    if (!dimensionKinds.includes(e.kind) || !Number.isInteger(e.precision) || e.precision < 0 || e.precision > 6 || !Array.isArray(e.refs) || e.refs.length !== (["diameter", "radius"].includes(e.kind) ? 1 : 2)) throw Error("\u5BF8\u6CD5\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const refs = e.refs.map((r) => {
      if (!r || typeof r !== "object") throw Error("\u5BF8\u6CD5\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      if (r.kind === "fixed") {
        if (!num3(r.x) || !num3(r.y)) throw Error("\u5BF8\u6CD5\u306E\u6307\u5B9A\u70B9\u304C\u4E0D\u6B63\u3067\u3059\u3002");
        return { kind: "fixed", x: r.x, y: r.y };
      }
      if (!["blockcenter", "blockbase", "endpoint", "midpoint", "center", "quadrant", "edge", "circle", "intersection"].includes(r.kind) || typeof r.entityId !== "string" || r.entityId.length > 160) throw Error("\u5BF8\u6CD5\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      const out = { kind: r.kind, entityId: r.entityId };
      if (!["blockcenter", "blockbase", "center", "circle"].includes(r.kind)) {
        if (!Number.isInteger(r.index) || r.index < 0 || r.index > 2e3) throw Error("\u5BF8\u6CD5\u306E\u53C2\u7167\u4F4D\u7F6E\u304C\u4E0D\u6B63\u3067\u3059\u3002");
        out.index = r.index;
      }
      if (r.kind === "intersection") {
        if (typeof r.otherId !== "string") throw Error("\u4EA4\u70B9\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
        out.otherId = r.otherId;
      }
      return out;
    });
    if (["diameter", "radius"].includes(e.kind) && refs[0].kind !== "circle" || e.kind === "angular" && refs.some((r) => r.kind !== "edge") || ["horizontal", "vertical", "aligned"].includes(e.kind) && refs.some((r) => ["edge", "circle"].includes(r.kind))) throw Error("\u5BF8\u6CD5\u306E\u7A2E\u985E\u3068\u53C2\u7167\u5BFE\u8C61\u304C\u4E00\u81F4\u3057\u307E\u305B\u3093\u3002");
    if (e.ordinate !== void 0 && (typeof e.ordinate !== "boolean" || !["horizontal", "vertical"].includes(e.kind))) throw Error("\u7D2F\u7A4D\u5BF8\u6CD5\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    if (e.paperScale !== void 0 && (!num3(e.paperScale) || e.paperScale <= 0)) throw Error("\u5BF8\u6CD5\u306E\u7E2E\u5C3A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    return { ...e.paperScale ? { paperScale: e.paperScale } : {}, id: e.id, type: e.type, kind: e.kind, x: e.x, y: e.y, height: e.height, precision: e.precision, refs, ...e.dimensionFormat ? { dimensionFormat: validateDimensionFormat(e.dimensionFormat) } : {}, ...e.ordinate ? { ordinate: true } : {} };
  }

