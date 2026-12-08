  // .sites-checkout/dist/leaders.mjs
  var TAU3 = 2 * Math.PI;
  var norm2 = (a) => (a % TAU3 + TAU3) % TAU3;
  function edges(e) {
    if (e.type === "polyline") return e.vertices.slice(0, e.closed ? void 0 : -1).map((p, i) => [p, e.vertices[(i + 1) % e.vertices.length]]);
    if (e.type === "line") return [[{ x: e.x, y: e.y }, { x: e.x2, y: e.y2 }]];
    if (e.type === "rect") {
      const p = [{ x: e.x, y: e.y }, { x: e.x2, y: e.y }, { x: e.x2, y: e.y2 }, { x: e.x, y: e.y2 }];
      return p.map((a, i) => [a, p[(i + 1) % 4]]);
    }
    return [];
  }
  function leaderRef(e, p) {
    if (e.type === "line" || e.type === "rect" || e.type === "polyline") {
      let best = null;
      edges(e).forEach(([a, b], index) => {
        const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
        if (!best || d < best.d) best = { d, index, t };
      });
      return { kind: "attachment", entityId: e.id, index: best.index, t: best.t };
    }
    if (e.type === "circle") return { kind: "attachment", entityId: e.id, index: 0, t: norm2(Math.atan2(p.y - e.y, p.x - e.x)) };
    if (e.type === "arc") {
      const a = norm2(Math.atan2(p.y - e.y, p.x - e.x) - e.start), t = a <= e.sweep ? a / e.sweep : TAU3 - a < a - e.sweep ? 0 : 1;
      return { kind: "attachment", entityId: e.id, index: 0, t };
    }
    throw Error("\u7DDA\u5206\u30FB\u9577\u65B9\u5F62\u30FB\u5186\u30FB\u5186\u5F27\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
  }
  function leaderAnchor(r, es) {
    const e = es.find((e2) => e2.id === r.entityId);
    if (!e) throw Error("\u6CE8\u8A18\u306E\u53C2\u7167\u5148\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    if (e.type === "line" || e.type === "rect" || e.type === "polyline") {
      const edge = edges(e)[r.index];
      if (!edge || r.t < 0 || r.t > 1) throw Error("\u6CE8\u8A18\u306E\u53C2\u7167\u4F4D\u7F6E\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      const [a, b] = edge;
      return { x: a.x + (b.x - a.x) * r.t, y: a.y + (b.y - a.y) * r.t };
    }
    if (e.type === "circle" || e.type === "arc") {
      if (r.index !== 0 || r.t < 0 || r.t > (e.type === "circle" ? TAU3 : 1)) throw Error("\u6CE8\u8A18\u306E\u53C2\u7167\u4F4D\u7F6E\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      const a = e.type === "circle" ? r.t : e.start + e.sweep * r.t;
      return { x: e.x + e.r * Math.cos(a), y: e.y + e.r * Math.sin(a) };
    }
    throw Error("\u6CE8\u8A18\u306E\u53C2\u7167\u5148\u304C\u4E0D\u6B63\u3067\u3059\u3002");
  }
  function leaderLayout(e, es) {
    const tip = leaderAnchor(e.refs[0], es), bend = { x: e.bendX, y: e.y }, dx = bend.x - tip.x, dy = bend.y - tip.y, l = Math.hypot(dx, dy), side = e.x >= e.bendX ? 1 : -1;
    const rows = e.text.split("\n"), width2 = Math.max(0.5, ...rows.map((s) => [...s].reduce((n2, c) => n2 + (c.charCodeAt(0) < 256 ? 0.65 : 1), 0))) * e.height, total = e.height * (1 + (rows.length - 1) * 1.35), gap = e.height * 0.35, end = { x: e.x + side * (width2 + e.height * 0.5), y: e.y };
    return { lines: [[tip, bend], [bend, end]], arrows: [{ tip, dir: l > 1e-9 ? { x: dx / l, y: dy / l } : { x: side, y: 0 } }], arcs: [], text: { text: e.text, x: e.x, y: e.y + total + gap, height: e.height, rotation: 0, align: side > 0 ? "left" : "right", top: true } };
  }
  function validateLeader(e) {
    const valid = (n2) => typeof n2 === "number" && Number.isFinite(n2) && Math.abs(n2) <= 1e7;
    if (!valid(e.x) || !valid(e.y) || !valid(e.bendX) || !valid(e.height) || e.height <= 0 || typeof e.text !== "string" || !e.text.trim() || e.text.length > 4e3 || e.text.split("\n").length > 100) throw Error("\u6CE8\u8A18\u306F1\u301C4,000\u6587\u5B57\u30FB100\u884C\u4EE5\u5185\u3001\u6587\u5B57\u9AD8\u3055\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const r = e.refs?.[0];
    if (e.refs?.length !== 1 || !r || r.kind !== "attachment" || typeof r.entityId !== "string" || !r.entityId || r.entityId.length > 160 || !Number.isInteger(r.index) || r.index < 0 || r.index > 2e3 || !valid(r.t)) throw Error("\u6CE8\u8A18\u306E\u53C2\u7167\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    return { id: e.id, type: "leader", x: e.x, y: e.y, bendX: e.bendX, height: e.height, text: e.text, refs: [{ kind: "attachment", entityId: r.entityId, index: r.index, t: r.t }] };
  }

