  // .sites-checkout/dist/patterns.mjs
  var TAU11 = 2 * Math.PI;
  var EPS7 = GEOM_EPS;
  var patternSupported = (e) => isGeometry(e) || e.type === "construction" || e.type === "hatch" || e.type === "centermark";
  function patternSources(es, ids, exclude = null, allowBlocks = false) {
    if (allowBlocks) ids = blockSelection(es, ids);
    const chosen = es.filter((e) => ids.has(e.id) && (e.id !== exclude || allowBlocks && e.block));
    if (!allowBlocks && chosen.some((e) => e.block)) throw Error("\u30D6\u30ED\u30C3\u30AF\u306F\u89E3\u9664\u3057\u3066\u304B\u3089\u30DF\u30E9\u30FC\u30FB\u30D1\u30BF\u30FC\u30F3\u8907\u5199\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (chosen.some((e) => !patternSupported(e) && !(allowBlocks && e.block))) throw Error("\u6587\u5B57\u30FB\u5BF8\u6CD5\u30FB\u6CE8\u8A18\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002\u56F3\u5F62\u3060\u3051\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const selected2 = new Set(chosen.map((e) => e.id));
    for (const e of es) if (e.type === "centermark" && selected2.has(e.circleId) && e.id !== exclude && !selected2.has(e.id)) {
      chosen.push(e);
      selected2.add(e.id);
    }
    if (!chosen.length) throw Error("\u5148\u306B\u56F3\u5F62\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return chosen;
  }
  function copySet(src, es, transform2, reflected = false) {
    const map = new Map(src.map((e) => [e.id, crypto.randomUUID()]));
    return src.flatMap((e) => {
      e = { ...e, userLayer: e.userLayer || "standard", appearance: { ...e.appearance } };
      const id = map.get(e.id);
      if (extraTypes.includes(e.type)) return [{ ...mapExtra(e, transform2), id }];
      if (e.type === "hatch") return [{ ...mapHatch(e, transform2, es, map), id }];
      if (e.type === "centermark") {
        const c = centerMark(e, es), p2 = transform2(c);
        return [{ id, ...e.userLayer ? { userLayer: e.userLayer } : {}, appearance: { ...e.appearance }, type: "centermark", ...p2, r: c.r, ...map.has(e.circleId) ? { circleId: map.get(e.circleId) } : {} }];
      }
      const p = transform2(e);
      if (e.type === "construction") {
        const a = e.angle * Math.PI / 180, q = transform2({ x: e.x + Math.cos(a), y: e.y + Math.sin(a) });
        return [{ ...e, ...p, id, angle: (Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI % 180 + 180) % 180 }];
      }
      if (e.type === "circle") return [{ ...e, ...p, id }];
      if (e.type === "arc") {
        const a = e.start + (reflected ? e.sweep : 0), q = transform2({ x: e.x + e.r * Math.cos(a), y: e.y + e.r * Math.sin(a) });
        return [{ ...e, ...p, id, start: Math.atan2(q.y - p.y, q.x - p.x) }];
      }
      if (e.type === "line") {
        const q = transform2({ x: e.x2, y: e.y2 });
        return [{ id, ...e.userLayer ? { userLayer: e.userLayer } : {}, appearance: { ...e.appearance }, type: "line", ...e.feature ? { feature: e.feature } : {}, ...p, x2: q.x, y2: q.y }];
      }
      const ps = points(e).map(transform2);
      if (ps.every((p2, i) => {
        const q = ps[(i + 1) % 4];
        return Math.abs(p2.x - q.x) < EPS7 || Math.abs(p2.y - q.y) < EPS7;
      })) return [{ id, ...e.userLayer ? { userLayer: e.userLayer } : {}, appearance: { ...e.appearance }, type: "rect", x: Math.min(...ps.map((p2) => p2.x)), y: Math.min(...ps.map((p2) => p2.y)), x2: Math.max(...ps.map((p2) => p2.x)), y2: Math.max(...ps.map((p2) => p2.y)) }];
      return ps.map((p2, i) => ({ id: i ? crypto.randomUUID() : id, ...e.userLayer ? { userLayer: e.userLayer } : {}, appearance: { ...e.appearance }, type: "line", ...p2, x2: ps[(i + 1) % 4].x, y2: ps[(i + 1) % 4].y }));
    });
  }
  function result(es, src, copies, remove2 = false) {
    const sourceIds = new Set(src.map((e) => e.id));
    const entities = pruneDimensions([...remove2 ? es.filter((e) => !sourceIds.has(e.id)) : es, ...copies]);
    if (entities.length > 2e4) throw Error("\u6700\u592720,000\u8981\u7D20\u3092\u8D85\u3048\u307E\u3059\u3002\u500B\u6570\u3092\u6E1B\u3089\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    validateDocument(documentData(entities));
    const newIds = new Set(copies.map((e) => e.id)), retained = entities.filter((e) => !newIds.has(e.id));
    return { entities, copies, retained, removed: remove2 ? es.filter((e) => !retained.some((q) => q.id === e.id)) : [], ids: newIds };
  }
  function mirrorPreview(es, ids, a, b, { remove: remove2 = false, axisId = null } = {}) {
    if (!a || !b) throw Error("\u30DF\u30E9\u30FC\u306E\u57FA\u6E96\u7DDA\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const dx = b.x - a.x, dy = b.y - a.y, ll = dx * dx + dy * dy;
    if (ll < EPS7 * EPS7) throw Error("\u57FA\u6E96\u8EF8\u306B\u306F\u7570\u306A\u308B2\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const src = patternSources(es, ids, axisId, true);
    const transform2 = (p) => {
      const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / ll;
      return { x: 2 * (a.x + t * dx) - p.x, y: 2 * (a.y + t * dy) - p.y };
    };
    return result(es, src, src.some((e) => e.block) ? reflectBlockSet(es, src, a, b) : copySet(src, es, transform2, true), remove2);
  }
  function count(n2) {
    if (!Number.isInteger(n2) || n2 < 1 || n2 > 1e3) throw Error("\u500B\u6570\u306F1\u301C1000\u306E\u6574\u6570\u3067\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
  }
  function budget(es, src, n2) {
    const per = src.reduce((s, e) => s + (e.type === "rect" ? 4 : 1), 0);
    if (n2 > 1e4 || es.length + per * (n2 - 1) > 2e4) throw Error("\u8907\u5199\u6570\u304C\u591A\u3059\u304E\u307E\u3059\u3002\u500B\u6570\u3092\u6E1B\u3089\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
  }
  function rectangularPreview(es, ids, { nx = 2, ny = 1, dx = 20, dy = 20 } = {}) {
    count(nx);
    count(ny);
    if (nx * ny < 2) throw Error("\u3069\u3061\u3089\u304B\u306E\u500B\u6570\u30922\u4EE5\u4E0A\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.abs(dx) > 1e7 || Math.abs(dy) > 1e7 || nx > 1 && Math.abs(dx) < EPS7 || ny > 1 && Math.abs(dy) < EPS7) throw Error("\u8907\u5199\u3059\u308B\u65B9\u5411\u306E\u9593\u9694\u306F0\u4EE5\u5916\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const src = patternSources(es, ids);
    budget(es, src, nx * ny);
    const copies = [];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (x || y) copies.push(...copySet(src, es, (p) => ({ x: p.x + x * dx, y: p.y + y * dy })));
    return result(es, src, copies);
  }
  function circularPreview(es, ids, center, { n: n2 = 6, angle: angle2 = 360, clockwise = false, rotate = true } = {}) {
    count(n2);
    if (n2 < 2) throw Error("\u500B\u6570\u306F2\u4EE5\u4E0A\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!center || !Number.isFinite(center.x) || !Number.isFinite(center.y)) throw Error("\u914D\u7F6E\u306E\u4E2D\u5FC3\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (!Number.isFinite(angle2) || angle2 <= 0 || angle2 > 360) throw Error("\u914D\u7F6E\u89D2\u5EA6\u306F0\u3088\u308A\u5927\u304D\u304F360\xB0\u4EE5\u4E0B\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const src = patternSources(es, ids);
    budget(es, src, n2);
    const ps = src.flatMap((e) => e.type === "centermark" ? [centerMark(e, es)] : e.type === "construction" ? [e] : points(e, es)), anchor = { x: (Math.min(...ps.map((p) => p.x)) + Math.max(...ps.map((p) => p.x))) / 2, y: (Math.min(...ps.map((p) => p.y)) + Math.max(...ps.map((p) => p.y))) / 2 };
    const copies = [], step = angle2 * Math.PI / 180 / (Math.abs(angle2 - 360) < EPS7 ? n2 : n2 - 1) * (clockwise ? -1 : 1);
    for (let i = 1; i < n2; i++) {
      const a = i * step, c = Math.cos(a), s = Math.sin(a), rot = (p) => ({ x: center.x + (p.x - center.x) * c - (p.y - center.y) * s, y: center.y + (p.x - center.x) * s + (p.y - center.y) * c }), q = rot(anchor);
      copies.push(...copySet(src, es, rotate ? rot : (p) => ({ x: p.x + q.x - anchor.x, y: p.y + q.y - anchor.y })));
    }
    return result(es, src, copies);
  }

