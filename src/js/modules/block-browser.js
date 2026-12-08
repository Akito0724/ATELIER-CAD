  // .sites-checkout/dist/block-browser.mjs
  var normalize = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
  function blockEntries(defs, { search = "", sort = "name" } = {}) {
    const q = normalize(search.trim()), compare = new Intl.Collator("ja", { numeric: true, sensitivity: "base" }).compare;
    return defs.map((definition, index) => ({ definition, index })).filter(({ definition: d }) => !d.archived && (!q || normalize(d.name).includes(q) || normalize(d.reading).includes(q))).sort((a, b) => {
      const x = a.definition, y = b.definition;
      if (sort === "newest" || sort === "oldest") {
        if (x.createdAt == null || y.createdAt == null) return x.createdAt == null ? y.createdAt == null ? compare(x.name, y.name) : 1 : -1;
        return (sort === "newest" ? -1 : 1) * (x.createdAt - y.createdAt) || compare(x.name, y.name);
      }
      return compare(sort === "kana" ? normalize(x.reading || x.name) : x.name, sort === "kana" ? normalize(y.reading || y.name) : y.name) || a.index - b.index;
    });
  }
  function blockThumbnail(def) {
    const es = def.entities, b = bounds(es);
    if (!b) return '<svg viewBox="0 0 160 110" aria-hidden="true"></svg>';
    const span = Math.max(b.maxX - b.minX, b.maxY - b.minY, es.every((e) => e.type === "point") ? 1 : 1e-3), pad = span * 0.1, dx = Math.max(b.maxX - b.minX, span * 0.08) + 2 * pad, dy = Math.max(b.maxY - b.minY, span * 0.08) + 2 * pad, cx = (b.minX + b.maxX) / 2, cy = (b.minY + b.maxY) / 2;
    const p = { ...defaultPaper(), size: "custom", width: 160, height: 110, scale: Math.max(1e-4, Math.min(100, 140 / dx, 90 / dy)), x: cx, y: cy, margins: { top: 0, right: 0, bottom: 0, left: 0 } };
    let svg = printSVG({ entities: es, layers: defaultLayers(), paper: p }).svg;
    const prefix = "b" + [...def.id].map((c) => c.charCodeAt(0).toString(16)).join("") + "_";
    return svg.replace(/viewBox="[^"]+"/, `viewBox="${cx - dx / 2} ${-cy - dy / 2} ${dx} ${dy}"`).replace(/width="160mm" height="110mm"/, 'width="160" height="110" aria-hidden="true" focusable="false"').replace(/stroke-width="[^"]+"/g, `stroke-width="${Math.max(dx / 160, dy / 110) * 1.2}"`).replace(/style="background:white;overflow:hidden"/, 'style="overflow:visible"').replace(/id="h/g, `id="${prefix}h`).replace(/url\(#h/g, `url(#${prefix}h`);
  }

