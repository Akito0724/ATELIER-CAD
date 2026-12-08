  // .sites-checkout/dist/frames.mjs
  var FRAME_FIELDS = { title: "\u54C1\u540D", number: "\u56F3\u756A", revision: "\u6539\u8A02", material: "\u6750\u8CEA", quantity: "\u6570\u91CF", author: "\u4F5C\u56F3", date: "\u4F5C\u56F3\u65E5", company: "\u793E\u540D", thickness: "\u677F\u539A", finish: "\u8868\u9762\u51E6\u7406", sales: "\u55B6\u696D", approval: "\u627F\u8A8D", check: "\u691C\u56F3" };
  var defaultFrame = () => ({ template: "none", borderVisible: true, titleVisible: true, lineWidth: 0.35, textHeight: 3, width: 180, fields: Object.fromEntries(Object.keys(FRAME_FIELDS).map((k) => [k, ""])) });
  function validateFrame(value) {
    if (value === void 0) return defaultFrame();
    if (!value || !["none", "border", "simple", "mechanical", "wide"].includes(value.template)) throw Error("\u56F3\u67A0\u30C6\u30F3\u30D7\u30EC\u30FC\u30C8\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const f = { template: value.template, lineWidth: value.lineWidth, textHeight: value.textHeight, width: value.width, borderVisible: value.borderVisible ?? true, titleVisible: value.titleVisible ?? true, fields: {} };
    if (typeof f.borderVisible !== "boolean" || typeof f.titleVisible !== "boolean") throw Error("\u56F3\u67A0\u306E\u8868\u793A\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    for (const [k, min, max] of [["lineWidth", 0.1, 1], ["textHeight", 2, 5], ["width", 80, 250]]) if (!Number.isFinite(f[k]) || f[k] < min || f[k] > max) throw Error("\u56F3\u67A0\u306E\u7DDA\u5E45\u306F0.1\u301C1 mm\u3001\u6587\u5B57\u9AD8\u3055\u306F2\u301C5 mm\u3001\u8868\u984C\u6B04\u5E45\u306F80\u301C250 mm\u3067\u3059\u3002");
    for (const k of Object.keys(FRAME_FIELDS)) {
      const v = value.fields?.[k] ?? "";
      if (typeof v !== "string" || v.length > 120 || /[\r\n\x00-\x1f]/.test(v)) throw Error("\u56F3\u67A0\u306E\u8A18\u5165\u5185\u5BB9\u306F\u5404120\u6587\u5B57\u4EE5\u5185\u306E1\u884C\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      f.fields[k] = v;
    }
    return f;
  }
  function legacyFrameLayout(p) {
    const f = p.frame || defaultFrame(), m = p.margins, r = { left: m.left, bottom: m.bottom, right: p.width - m.right, top: p.height - m.top }, available = r.right - r.left;
    const cells = [], lines = [];
    if (f.template === "none") return { lines, cells, reserve: 0, compact: false };
    lines.push([r.left, r.bottom, r.right, r.bottom], [r.right, r.bottom, r.right, r.top], [r.right, r.top, r.left, r.top], [r.left, r.top, r.left, r.bottom]);
    if (f.template === "border") return { lines, cells, reserve: 0, compact: false };
    const width2 = Math.min(f.width, available), compact = width2 < 140, rowHeight = Math.max(9, f.textHeight * 2 + 3);
    const rows = f.template === "simple" ? compact ? [["title"], ["number"], ["date", "scale"]] : [["title"], ["number", "date", "scale"]] : compact ? [["title"], ["number"], ["revision", "material"], ["quantity", "author"], ["date"], ["scale", "size"]] : [["title"], ["number", "revision"], ["material", "quantity"], ["author", "date"], ["scale", "size"]];
    const height = rows.length * rowHeight;
    if (width2 < 60 || r.top - r.bottom < height + 15) throw Error("\u3053\u306E\u7528\u7D19\u30FB\u4F59\u767D\u3067\u306F\u8868\u984C\u6B04\u304C\u53CE\u307E\u308A\u307E\u305B\u3093\u3002\u7528\u7D19\u3092\u5927\u304D\u304F\u3059\u308B\u304B\u4F59\u767D\u30FB\u6587\u5B57\u9AD8\u3055\u3092\u5C0F\u3055\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const left = r.right - width2, top = r.bottom + height;
    lines.push([left, r.bottom, left, top], [left, top, r.right, top]);
    rows.forEach((row, i) => {
      const y = top - (i + 1) * rowHeight, cellWidth = width2 / row.length;
      if (i < rows.length - 1) lines.push([left, y, r.right, y]);
      row.forEach((key, j) => {
        if (j) lines.push([left + j * cellWidth, y, left + j * cellWidth, y + rowHeight]);
        cells.push({ key, x: left + j * cellWidth, y, width: cellWidth, height: rowHeight });
      });
    });
    return { lines, cells, reserve: height + 5, compact };
  }
  function frameLayout(p) {
    const f = p.frame || defaultFrame();
    if (f.template !== "wide") {
      const l = legacyFrameLayout(p);
      if (f.borderVisible === false) l.lines = l.lines.slice(4);
      if (f.titleVisible === false) {
        l.cells = [];
        l.lines = f.borderVisible === false ? [] : l.lines.slice(0, 4);
        l.reserve = 0;
      }
      return { ...l, circles: [] };
    }
    const m = p.margins, R = p.width - m.right, B = m.bottom, T = p.height - m.top, W = Math.min(f.width, R - m.left), L = R - W, compact = W < 140, lines = [], cells = [], circles = [];
    if (f.borderVisible !== false) lines.push([m.left, B, R, B], [R, B, R, T], [R, T, m.left, T], [m.left, T, m.left, B]);
    if (f.titleVisible === false) return { lines, cells, circles, reserve: 0, compact };
    const row = Math.max(10, f.textHeight * 2.4 + 3), H = row * (compact ? 5 : 4);
    if (W < 60 || T - B < H + 10) throw Error("\u8868\u984C\u6B04\u3092\u914D\u7F6E\u3067\u304D\u307E\u305B\u3093\u3002\u7528\u7D19\u30FB\u4F59\u767D\u30FB\u6587\u5B57\u9AD8\u3055\u3092\u8ABF\u6574\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const cell = (key, x3, y, w2, h2) => {
      cells.push({ key, x: x3, y, width: w2, height: h2 });
      lines.push([x3, y, x3 + w2, y], [x3 + w2, y, x3 + w2, y + h2], [x3 + w2, y + h2, x3, y + h2], [x3, y + h2, x3, y]);
    };
    if (!compact) {
      cell("company", L, B + 2 * row, W / 3, row * 2);
      cell("number", L + W / 3, B + 3 * row, W * 2 / 3, row);
      cell("title", L + W / 3, B + 2 * row, W * 2 / 3, row);
      let x3 = L;
      for (const [k, w2] of [["date", 0.25], ["finish", 0.4], ["material", 0.2], ["thickness", 0.15]]) {
        cell(k, x3, B + row, W * w2, row);
        x3 += W * w2;
      }
      x3 = L;
      for (const [k, w2] of [["projection", 0.14], ["scale", 0.16], ["sales", 0.175], ["approval", 0.175], ["check", 0.175], ["author", 0.175]]) {
        cell(k, x3, B, W * w2, row);
        x3 += W * w2;
      }
    } else {
      cell("company", L, B + 4 * row, W * 0.5, row);
      cell("date", L + W * 0.5, B + 4 * row, W * 0.5, row);
      cell("number", L, B + 3 * row, W * 0.5, row);
      cell("title", L + W * 0.5, B + 3 * row, W * 0.5, row);
      cell("finish", L, B + 2 * row, W * 0.5, row);
      cell("material", L + W * 0.5, B + 2 * row, W * 0.3, row);
      cell("thickness", L + W * 0.8, B + 2 * row, W * 0.2, row);
      for (const [i, k] of ["sales", "approval", "check", "author"].entries()) cell(k, L + i * W / 4, B + row, W / 4, row);
      cell("projection", L, B, W * 0.25, row);
      cell("scale", L + W * 0.25, B, W * 0.25, row);
      cell("revision", L + W * 0.5, B, W * 0.25, row);
      cell("quantity", L + W * 0.75, B, W * 0.25, row);
    }
    const c = cells.find((c2) => c2.key === "projection"), cx = c.x + c.width * 0.25, cy = c.y + c.height * 0.5, r = Math.min(c.width * 0.12, c.height * 0.27), x = c.x + c.width * 0.5, x2 = c.x + c.width * 0.87;
    circles.push({ x: cx, y: cy, r }, { x: cx, y: cy, r: r * 0.45 });
    lines.push([cx - r * 1.3, cy, cx + r * 1.3, cy], [cx, cy - r * 1.3, cx, cy + r * 1.3], [x, cy - r * 0.55, x2, cy - r], [x2, cy - r, x2, cy + r], [x2, cy + r, x, cy + r * 0.55], [x, cy + r * 0.55, x, cy - r * 0.55], [x - r * 0.3, cy, x2 + r * 0.3, cy]);
    const unique2 = [...new Map(lines.map((a) => {
      const b = [a[2], a[3], a[0], a[1]], k = [a.join(","), b.join(",")].sort()[0];
      return [k, a];
    })).values()];
    return { lines: unique2, cells, circles, reserve: H + 5, compact };
  }
  var FRAME_DEFAULTS_KEY = "atelier-frame-defaults-v1";
  function newDrawingFrame(storage) {
    let f = { ...defaultFrame(), template: "wide", borderVisible: true, titleVisible: true, fields: { ...defaultFrame().fields, company: "" } };
    try {
      const raw = storage?.getItem(FRAME_DEFAULTS_KEY);
      if (raw) f = validateFrame(JSON.parse(raw));
    } catch {
    }
    return f;
  }
  function saveFrameDefaults(storage, frame) {
    const f = validateFrame({ ...frame, fields: { ...defaultFrame().fields, company: frame.fields.company || "" } });
    storage.setItem(FRAME_DEFAULTS_KEY, JSON.stringify(f));
    return f;
  }
  function frameTextItems(p, name = "") {
    const f = p.frame, layout = frameLayout(p), values = { ...f.fields, title: f.template === "wide" ? f.fields.title : f.fields.title || name, scale: p.scale >= 1 ? `${Number(p.scale.toPrecision(8))}:1` : `1:${Number((1 / p.scale).toPrecision(8))}`, size: p.size }, labels = { ...FRAME_FIELDS, scale: "\u7E2E\u5C3A", size: "\u7528\u7D19" };
    const fit2 = (text, h2, w2) => {
      const units = [...text].reduce((n2, c) => n2 + (c.charCodeAt(0) < 256 ? 0.65 : 1), 0);
      return units ? Math.min(h2, w2 / units) : h2;
    };
    return layout.cells.flatMap((c) => {
      if (c.key === "projection") return [];
      const pad = Math.min(2, c.width * 0.05), maxWidth = c.width - 2 * pad, value = values[c.key] || "";
      if (c.key === "company") {
        const h3 = fit2(value, Math.min(c.height * 0.42, f.textHeight * 2.1), maxWidth);
        return [{ x: c.x + c.width / 2, y: c.y + c.height / 2 + h3 * 0.5, text: value, height: h3, align: "center", top: true, maxWidth }];
      }
      const labelH = Math.min(f.textHeight * 0.72, c.height * 0.2), availableH = c.height - labelH - 2.2;
      const h2 = fit2(value, Math.min(availableH * 0.74, f.textHeight * (["title", "number"].includes(c.key) ? 1.65 : 1.4)), maxWidth);
      return [{ x: c.x + pad, y: c.y + c.height - 0.8, text: labels[c.key], height: labelH, align: "left", top: true, maxWidth }, { x: c.x + c.width / 2, y: c.y + 0.7 + availableH / 2 + h2 / 2, text: value, height: h2, align: "center", top: true, maxWidth }];
    });
  }

