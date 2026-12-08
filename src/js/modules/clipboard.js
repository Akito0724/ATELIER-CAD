  // .sites-checkout/dist/clipboard.mjs
  function captureClipboard(drawing2, selection) {
    const ids = blockSelection(drawing2.entities, selection);
    for (const e of drawing2.entities) if (e.type === "centermark" && ids.has(e.circleId)) ids.add(e.id);
    if (!ids.size) throw Error("\u30B3\u30D4\u30FC\u3059\u308B\u56F3\u5F62\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    assertLayerSelection(drawing2.entities, ids, drawing2.layers);
    const es = drawing2.entities.filter((e) => ids.has(e.id));
    for (const e of es) {
      const refs = [...referenceIds(e), ...e.type === "hatch" ? e.boundaries.flat().map((r) => r.id) : []];
      if (refs.some((id) => !ids.has(id))) throw Error("\u5BF8\u6CD5\u30FB\u6CE8\u8A18\u30FB\u30CF\u30C3\u30C1\u306E\u53C2\u7167\u5143\u3082\u4E00\u7DD2\u306B\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
    const ps = es.flatMap((e) => e.type === "construction" ? [e] : points(e, drawing2.entities)).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
    const base = ps.length ? ps.reduce((a, p) => ({ x: Math.min(a.x, p.x), y: Math.min(a.y, p.y) }), { x: Infinity, y: Infinity }) : { x: 0, y: 0 };
    return structuredClone({ entities: es, blocks: drawing2.blocks.filter((b) => es.some((e) => e.block?.definitionId === b.id)), layers: drawing2.layers, base });
  }
  function prepareClipboardPaste(clip, drawing2) {
    if (!clip?.entities.length) throw Error("CAD\u306E\u30AF\u30EA\u30C3\u30D7\u30DC\u30FC\u30C9\u304C\u7A7A\u3067\u3059\u3002\u5148\u306BCtrl\uFF0BC\u3067\u30B3\u30D4\u30FC\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const layers = structuredClone(drawing2.layers), blocks = structuredClone(drawing2.blocks), layerMap = /* @__PURE__ */ new Map(), defMap = /* @__PURE__ */ new Map();
    const style = (l) => JSON.stringify([l.color, l.lineType, l.width, l.dashScale ?? null]);
    for (const id of new Set(clip.entities.map(userLayerId))) {
      const src = clip.layers.find((l) => l.id === id);
      let target = layers.find((l) => l.kind === "user" && l.name === src.name && style(l) === style(src));
      if (!target) {
        let name = src.name, i = 2;
        while (layers.some((l) => l.name === name)) name = src.name.slice(0, 65) + " (" + i++ + ")";
        target = { ...src, id: crypto.randomUUID(), name, visible: true, locked: false, dimmed: false };
        layers.push(target);
      }
      layerMap.set(id, target.id);
    }
    for (const b of clip.blocks) {
      let target = blocks.find((d) => d.id === b.id && JSON.stringify(d) === JSON.stringify(b));
      if (!target) {
        let name = b.name, i = 2;
        while (blocks.some((d) => d.name === name)) name = b.name.slice(0, 65) + " (" + i++ + ")";
        target = { ...b, id: crypto.randomUUID(), name };
        blocks.push(target);
      }
      defMap.set(b.id, target.id);
    }
    const r = transformSelection(clip.entities, new Set(clip.entities.map((e) => e.id)), 0, 0, true), es = r.entities.filter((e) => r.ids.has(e.id));
    for (let i = 0; i < es.length; i++) {
      const e = es[i], source = clip.entities[i], old = layerFor(source, clip.layers);
      e.userLayer = layerMap.get(userLayerId(source));
      if (e.block) e.block.definitionId = defMap.get(e.block.definitionId);
      const now = layerFor(e, layers);
      if (old.color !== now.color) e.appearance = { ...e.appearance, color: old.color };
      if (old.lineType !== now.lineType) e.appearance = { ...e.appearance, lineType: old.lineType };
    }
    validateLayers(layers);
    assertLayerCreation(es, layers);
    readBlockDocument(documentData([...drawing2.entities, ...es], blocks, layers, drawing2.paper));
    return { entities: rescaleDimensions(es, drawing2.paper.scale), blocks, layers, base: clip.base };
  }
  function placeClipboardPaste(prepared, p) {
    const dx = p.x - prepared.base.x, dy = p.y - prepared.base.y;
    return prepared.entities.map((e) => {
      const n2 = translate(e, dx, dy);
      if (e.refs) n2.refs = e.refs.map((r) => r.kind === "fixed" ? { ...r, x: r.x + dx, y: r.y + dy } : { ...r });
      return n2;
    });
  }

