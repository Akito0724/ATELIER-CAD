  // .sites-checkout/dist/affine.mjs
  function affineSelectionBase(es, selection, base, { angle: angle2 = 0, factor = 1, copy = false, scaleText = false } = {}) {
    if (!base || ![base.x, base.y, angle2, factor].every(Number.isFinite) || factor <= 0 || factor > 1e6) throw Error("\u57FA\u6E96\u70B9\u30FB\u89D2\u5EA6\u30FB\u6B63\u306E\u500D\u7387\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const ids = blockSelection(es, selection);
    if (!ids.size) throw Error("\u5148\u306B\u5BFE\u8C61\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    for (const e of es) if (e.type === "centermark" && ids.has(e.circleId)) ids.add(e.id);
    for (const e of es) if (e.type === "dimension" && referenceIds(e).length && e.refs.every((r) => r.kind !== "fixed") && referenceIds(e).every((id) => ids.has(id))) ids.add(e.id);
    const rad2 = angle2 * Math.PI / 180, c = Math.cos(rad2), s = Math.sin(rad2), fn = (p) => ({ x: base.x + factor * ((p.x - base.x) * c - (p.y - base.y) * s), y: base.y + factor * ((p.x - base.x) * s + (p.y - base.y) * c) });
    const map = new Map(es.filter((e) => ids.has(e.id)).map((e) => [e.id, copy ? crypto.randomUUID() : e.id]));
    const groups = /* @__PURE__ */ new Map();
    const nestedGroups=copy?new Map():null;const transformed = es.filter((e) => ids.has(e.id)).map((e) => {
      let n2 = { ...e, ...e.x !== void 0 ? fn(e) : {}, id: map.get(e.id) };
      if (copy) {
        n2.userLayer = e.userLayer || "standard";
        n2.appearance = { ...e.appearance };
      }
      if (e.type === "line") {
        const q = fn({ x: e.x2, y: e.y2 });
        n2.x2 = q.x;
        n2.y2 = q.y;
      }
      if (e.type === "rect") {
        const ps = points(e).map(fn);
        if (Math.abs(Math.sin(rad2)) < 1e-10) {
          n2.x = ps[0].x;
          n2.y = ps[0].y;
          n2.x2 = ps[2].x;
          n2.y2 = ps[2].y;
        } else {
          n2.type = "polyline";
          n2.vertices = ps;
          n2.closed = true;
          delete n2.x;
          delete n2.y;
          delete n2.x2;
          delete n2.y2;
        }
      }
      if (e.vertices) n2.vertices = e.vertices.map(fn);
      if (["circle", "arc"].includes(e.type)) n2.r = e.r * factor;
      if (e.type === "arc") n2.start = e.start + rad2;
      if (e.type === "ellipse") {
        n2.rx = e.rx * factor;
        n2.ry = e.ry * factor;
        n2.rotation = e.rotation + rad2;
      }
      if (e.type === "construction") n2.angle = ((e.angle + angle2) % 180 + 180) % 180;
      if (e.type === "hatch") n2 = { ...n2, ...mapHatch(e, fn, es, map), id: map.get(e.id), spacing: e.spacing * factor };
      if (e.type === "centermark") {
        const q = centerMark(e, es);
        Object.assign(n2, fn(q), { r: q.r * factor });
        if (map.has(e.circleId)) n2.circleId = map.get(e.circleId);
        else delete n2.circleId;
      }
      if (e.refs) n2.refs = e.refs.map((r) => r.kind === "fixed" ? { ...r, ...fn(r) } : { ...r, ...r.entityId ? { entityId: map.get(r.entityId) || r.entityId } : {}, ...r.otherId ? { otherId: map.get(r.otherId) || r.otherId } : {} });
      if (e.type === "text") n2.rotation = e.rotation + angle2;
      if (e.type === "leader") n2.bendX = fn({ x: e.bendX, y: e.y }).x;
      if (e.height && scaleText) n2.height = e.height * factor;
      if (e.block) {
        if (!groups.has(e.block.id)) groups.set(e.block.id, copy ? crypto.randomUUID() : e.block.id);
        n2.block = { ...e.block, ...fn(e.block), id: groups.get(e.block.id) };
      }
      Object.assign(n2,mapNesting(e,fn,nestedGroups));return n2;
    });
    const updates = new Map(transformed.map((e) => [e.id, e]));
    const entities = copy ? [...es, ...transformed] : es.map((e) => updates.get(e.id) || e);
    validateDocument(documentData(entities));
    return { entities, ids: new Set(transformed.map((e) => e.id)), transformed };
  }
  function referenceScale(current, target) {
    if (![current, target].every(Number.isFinite) || current <= 0 || target <= 0) throw Error("\u57FA\u6E96\u9577\u3068\u5909\u66F4\u5F8C\u306E\u9577\u3055\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return target / current;
  }

