  // .sites-checkout/dist/output.mjs
  var TAU8 = Math.PI * 2;
  var rad = Math.PI / 180;
  var xml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
  var n = (v) => {
    if (!Number.isFinite(v)) throw Error("\u51FA\u529B\u5EA7\u6A19\u306B\u4E0D\u6B63\u306A\u6570\u5024\u304C\u3042\u308A\u307E\u3059\u3002");
    return String(Number(v.toFixed(9)));
  };
  var safeName = (s) => String(s).replace(/[<>/\\":;?*|=\x00-\x1f]/g, "_").slice(0, 180) || "Layer";
  function outputScene(doc, { visibleOnly = false, frame = false, name = "\u7121\u984C" } = {}) {
    const items = [], layers = /* @__PURE__ */ new Map(), warnings = [];
    const es = doc.references || doc.entities;
    const add2 = (type, data, style) => items.push({ type, ...data, style });
    for (const e of [...doc.entities].sort((a, b) => (a.type === "hatch" ? 0 : 1) - (b.type === "hatch" ? 0 : 1))) {
      if (e.type === "construction") continue;
      const style = layerFor(e, doc.layers);
      if (visibleOnly && !style.visible) continue;
      const baseStyle = layerFor({ ...e, appearance: void 0 }, doc.layers);
      const key = userLayerId(e) + "|" + entityLayer(e);
      if (!layers.has(key)) {
        const used = new Set([...layers.values()].map((l2) => l2.name.toLowerCase()));
        let base = safeName(style.name.replace(" / ", "\uFF0F")), label = base, i = 2;
        while (used.has(label.toLowerCase())) label = base + "_" + i++;
        layers.set(key, { ...baseStyle, name: label });
      }
      const l = { ...style, name: layers.get(key).name };
      if (isAnnotation(e)) {
        const a = annotationLayout(e, es);
        if (a.invalid) throw Error("\u8A08\u6E2C\u3067\u304D\u306A\u3044\u5BF8\u6CD5\u304C\u3042\u308A\u307E\u3059\u3002\u53C2\u7167\u5148\u3092\u4FEE\u6B63\u3057\u3066\u304B\u3089\u51FA\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        for (const [p, q] of a.lines) add2("line", { x: p.x, y: p.y, x2: q.x, y2: q.y }, l);
        for (const arc of a.arcs) add2("arc", arc, l);
        for (const ar of a.arrows) {
          const t = ar.tip, d = ar.dir, z = e.height * 0.85;
          add2("fill", { loops: [[t, { x: t.x + d.x * z - d.y * z * 0.3, y: t.y + d.y * z + d.x * z * 0.3 }, { x: t.x + d.x * z + d.y * z * 0.3, y: t.y + d.y * z - d.x * z * 0.3 }]] }, l);
        }
        for (const t of a.textRuns || [a.text]) add2("text", t, l);
      } else if (e.type === "centermark" || e.type === "rect") {
        for (const [a, b] of e.type === "rect" ? segments(e) : centerSegments(e, es)) add2("line", { x: a.x, y: a.y, x2: b.x, y2: b.y }, l);
      } else if (e.type === "hatch") {
        const loops = hatchLoops(e, es);
        if (!loops.length) {
          warnings.push("\u5883\u754C\u304C\u58CA\u308C\u305F\u30CF\u30C3\u30C1\u30F3\u30B01\u4EF6\u3092\u9664\u5916\u3057\u307E\u3057\u305F\u3002");
          continue;
        }
        add2(e.pattern === "solid" ? "fill" : "hatch", { loops, angle: e.angle, spacing: e.spacing, cross: e.pattern === "cross" }, l);
      } else if (e.type === "spline") {
        for (const controls of splineSpans(e)) add2("bezier", { controls }, l);
      } else if (["line", "circle", "arc", "point", "ellipse", "polyline"].includes(e.type)) {
        const { type, ...data } = e;
        add2(type, data, l);
      } else throw Error("\u672A\u5BFE\u5FDC\u306E\u56F3\u5F62\u3067\u3059\uFF1A" + e.type);
    }
    if (frame) {
      const p = validatePaper(doc.paper), f = p.frame, layout = frameLayout(p), r = paperRect(p), s = p.scale, l = { name: "ATELIER_\u56F3\u67A0", color: "#000000", colorOverride: true, width: f.lineWidth / 0.25, visible: true, locked: true, lineType: "solid", paperWidth: f.lineWidth };
      while ([...layers.values()].some((q) => q.name === l.name)) l.name += "_";
      layers.set("frame", l);
      const pt = (x, y) => ({ x: r.minX + x / s, y: r.minY + y / s });
      for (const [x, y, x2, y2] of layout.lines) add2("line", { ...pt(x, y), x2: pt(x2, y2).x, y2: pt(x2, y2).y }, l);
      for (const c of layout.circles || []) add2("circle", { ...pt(c.x, c.y), r: c.r / s }, l);
      for (const t of frameTextItems(p, name)) add2("text", { ...t, ...pt(t.x, t.y), height: t.height / s, maxWidth: t.maxWidth / s, rotation: 0 }, l);
    }
    return { items, layers: [...layers.values()], warnings };
  }
  function textRows(t) {
    return t.text.split("\n").map((text, i) => {
      const dy = -(i * 1.35 + (t.top ? 1 : 0.35)) * t.height, a = (t.rotation || 0) * rad;
      return { ...t, text, x: t.x - dy * Math.sin(a), y: t.y + dy * Math.cos(a) };
    });
  }
  var textWidth = (t) => [...t.text].reduce((s, c) => s + (c.charCodeAt(0) < 256 ? 0.62 : 1), 0) * t.height;
  function fittedText(t) {
    const w2 = textWidth(t);
    return t.maxWidth && w2 > t.maxWidth ? { ...t, height: t.height * t.maxWidth / w2 } : t;
  }
  // Print a part of the drawing: the whole drawing, the selected shapes or a window, placed on the paper
  // (scaled to fit, to a standard scale, or at the drawing's scale). Returns the document to print and the clip.
  function printRange(doc, { mode = "paper", ids = [], rect = null, scaleMode = "jis", frame = true } = {}) {
    if (mode === "paper") return { doc, clip: null };
    const base = validatePaper(doc.paper), want = new Set(ids);
    let p = frame ? base : { ...base, frame: { ...base.frame, borderVisible: false, titleVisible: false } };
    const shown = doc.entities.filter((e) => e.type !== "construction" && layerFor(e, doc.layers).visible && (mode !== "selection" || want.has(e.id)));
    let b = null;
    if (mode === "window") {
      if (!rect) throw Error("\u5370\u5237\u3059\u308B\u7BC4\u56F2\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      b = { ...rect };
    } else for (const q of shown.flatMap((e) => points(e, doc.entities))) b = b ? { minX: Math.min(b.minX, q.x), maxX: Math.max(b.maxX, q.x), minY: Math.min(b.minY, q.y), maxY: Math.max(b.maxY, q.y) } : { minX: q.x, maxX: q.x, minY: q.y, maxY: q.y };
    if (!b) throw Error(mode === "selection" ? "\u5370\u5237\u3059\u308B\u56F3\u5F62\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u5370\u5237\u3067\u304D\u308B\u56F3\u5F62\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    p = scaleMode === "paper" ? centerPaper(p, b) : fitPaperToBounds(p, b, scaleMode === "jis");
    if (!frame) p = { ...p, frame: base.frame };
    const pad = 1.5 / p.scale;
    return {
      doc: { ...doc, paper: { ...p, visible: true }, entities: mode === "selection" ? doc.entities.filter((e) => want.has(e.id)) : doc.entities, references: doc.entities },
      clip: mode === "window" ? { minX: b.minX - pad, maxX: b.maxX + pad, minY: b.minY - pad, maxY: b.maxY + pad } : null,
      frame
    };
  }
  function printSVG(doc, { color = false, name = "\u7121\u984C", frame = true, clip = null } = {}) {
    const p = validatePaper(doc.paper), r = paperRect(p), scene = outputScene(doc, { visibleOnly: true, frame, name }), s = p.scale;
    const isFrame = (e) => String(e.style?.name || "").startsWith("ATELIER_\u56F3\u67A0");
    const body = scene.items.map((e, i) => {
      const l = e.style, ink2 = color ? l.colorOverride ? l.color : themeColor(l.color, "paper") : "#000000", width2 = (l.paperWidth ?? l.width * 0.25) / s, dash = l.lineType === "dashed" ? [3, 1.5] : l.lineType === "dashdot" ? [6, 1.5, 0.5, 1.5] : [], attrs = `stroke="${ink2}" stroke-width="${n(width2)}" fill="none"${dash.length ? ' stroke-dasharray="' + dash.map((v) => n(v * (l.dashScale || 1) / s)).join(" ") + '"' : ""}`;
      if (e.type === "line") return `<path d="M${n(e.x)} ${n(-e.y)}L${n(e.x2)} ${n(-e.y2)}" ${attrs}/>`;
      if (e.type === "circle") return `<circle cx="${n(e.x)}" cy="${n(-e.y)}" r="${n(e.r)}" ${attrs}/>`;
      if (e.type === "point") return `<circle cx="${n(e.x)}" cy="${n(-e.y)}" r="${n(Math.max(width2 / 2, 0.2 / s))}" fill="${ink2}"/>`;
      if (e.type === "arc") {
        const a = e.start, b = a + e.sweep;
        return `<path d="M${n(e.x + e.r * Math.cos(a))} ${n(-e.y - e.r * Math.sin(a))}A${n(e.r)} ${n(e.r)} 0 ${e.sweep > Math.PI ? 1 : 0} 0 ${n(e.x + e.r * Math.cos(b))} ${n(-e.y - e.r * Math.sin(b))}" ${attrs}/>`;
      }
      if (e.type === "ellipse") return `<ellipse cx="${n(e.x)}" cy="${n(-e.y)}" rx="${n(e.rx)}" ry="${n(e.ry)}" transform="rotate(${n(-e.rotation / rad)} ${n(e.x)} ${n(-e.y)})" ${attrs}/>`;
      if (e.type === "polyline") return `<path d="${e.vertices.map((q, j) => (j ? "L" : "M") + n(q.x) + " " + n(-q.y)).join(" ")}${e.closed ? "Z" : ""}" ${attrs}/>`;
      if (e.type === "bezier") return `<path d="M${n(e.controls[0].x)} ${n(-e.controls[0].y)}C${e.controls.slice(1).map((q) => n(q.x) + " " + n(-q.y)).join(" ")}" ${attrs}/>`;
      if (e.type === "text") return textRows(e).map(fittedText).map((t) => `<text x="${n(t.x)}" y="${n(-t.y)}" transform="rotate(${n(-(t.rotation || 0))} ${n(t.x)} ${n(-t.y)})" font-size="${n(t.height)}" font-family="monospace" text-anchor="${t.align === "center" ? "middle" : t.align === "right" ? "end" : "start"}" fill="${ink2}">${xml(t.text)}</text>`).join("");
      const path = e.loops.map((l2) => l2.map((q, j) => (j ? "L" : "M") + n(q.x) + " " + n(-q.y)).join(" ") + "Z").join(" ");
      if (e.type === "fill") return `<path d="${path}" fill="${ink2}" fill-rule="evenodd"/>`;
      const tile = (angle2, j) => `<pattern id="h${i}_${j}" patternUnits="userSpaceOnUse" width="${n(e.spacing)}" height="${n(e.spacing)}" patternTransform="rotate(${n(-angle2)})"><path d="M0 0H${n(e.spacing)} M0 ${n(e.spacing)}H${n(e.spacing)}" stroke="${ink2}" stroke-width="${n(width2)}"/></pattern><path d="${path}" fill="url(#h${i}_${j})" fill-rule="evenodd"/>`;
      return tile(e.angle, 0) + (e.cross ? tile(e.angle + 90, 1) : "");
    });
    const content = body.filter((_, i) => !isFrame(scene.items[i])).join(""), frameSvg = body.filter((_, i) => isFrame(scene.items[i])).join("");
    const drawn = clip ? `<clipPath id="print-clip"><rect x="${n(clip.minX)}" y="${n(-clip.maxY)}" width="${n(clip.maxX - clip.minX)}" height="${n(clip.maxY - clip.minY)}"/></clipPath><g clip-path="url(#print-clip)">${content}</g>${frameSvg}` : content + frameSvg;
    const ps = doc.entities.filter((e) => e.type !== "construction" && layerFor(e, doc.layers).visible).flatMap((e) => points(e, doc.references || doc.entities));
    let bounds2 = null;
    for (const q of ps) {
      if (!bounds2) bounds2 = { minX: q.x, maxX: q.x, minY: q.y, maxY: q.y };
      else {
        bounds2.minX = Math.min(bounds2.minX, q.x);
        bounds2.maxX = Math.max(bounds2.maxX, q.x);
        bounds2.minY = Math.min(bounds2.minY, q.y);
        bounds2.maxY = Math.max(bounds2.maxY, q.y);
      }
    }
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${n(p.width)}mm" height="${n(p.height)}mm" viewBox="${n(r.minX)} ${n(-r.maxY)} ${n(p.width / s)} ${n(p.height / s)}" style="background:white;overflow:hidden">${drawn}</svg>`, warnings: [...scene.warnings, ...!clip && !fitsPaper(p, bounds2) ? ["\u56F3\u5F62\u304C\u7528\u7D19\u306E\u4F5C\u56F3\u7BC4\u56F2\u304B\u3089\u306F\u307F\u51FA\u3057\u3066\u3044\u307E\u3059\u3002\u4E0A\u306E\u300C\u5370\u5237\u7BC4\u56F2\u300D\u3092\u300C\u56F3\u9762\u5168\u4F53\u300D\u306B\u3059\u308B\u304B\u3001\u7528\u7D19\u30FB\u56F3\u67A0\u8A2D\u5B9A\u3067\u4F4D\u7F6E\u3084\u7E2E\u5C3A\u3092\u8ABF\u6574\u3057\u3066\u304F\u3060\u3055\u3044\u3002"] : []], paper: p };
  }
  function printHTML(doc, options = {}) {
    const result2 = printSVG(doc, options), p = result2.paper;
    return { ...result2, html: `<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>${xml(options.name || "\u56F3\u9762")}</title><style>@page{size:${n(p.width)}mm ${n(p.height)}mm;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:white}svg{display:block} @media print{html,body{width:${n(p.width)}mm;height:${n(p.height)}mm}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}</style><\/head><body>${result2.svg}<\/body><\/html>` };
  }
  // Pattern lines of a hatch, clipped to its loops (even-odd), as [[p, q], ...].
  function hatchPatternSegments(loops, angle, spacing) {
    const a = angle * rad, u = { x: Math.cos(a), y: Math.sin(a) }, v = { x: -u.y, y: u.x }, out = [];
    const edges = loops.flatMap((l) => l.map((p, i) => [p, l[(i + 1) % l.length]]).filter(([p, q]) => p.x !== q.x || p.y !== q.y));
    const along = (p) => p.x * u.x + p.y * u.y, across = (p) => p.x * v.x + p.y * v.y;
    const ys = edges.flatMap(([p]) => [across(p)]), lo = Math.min(...ys), hi = Math.max(...ys);
    if (!Number.isFinite(lo) || (hi - lo) / spacing > 2e5) return out;
    for (let k = Math.ceil(lo / spacing); k * spacing <= hi; k++) {
      const y = k * spacing, xs = [];
      for (const [p, q] of edges) {
        const yp = across(p), yq = across(q);
        if (yp > y !== yq > y) xs.push(along(p) + (along(q) - along(p)) * (y - yp) / (yq - yp));
      }
      xs.sort((m, n2) => m - n2);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        if (xs[i + 1] - xs[i] < 1e-9) continue;
        const P = (x) => ({ x: u.x * x + v.x * y, y: u.y * x + v.y * y });
        out.push([P(xs[i]), P(xs[i + 1])]);
      }
    }
    return out;
  }
  // Triangles of a simple polygon (ear clipping); null when it cannot be split cleanly.
  function polygonTriangles(raw) {
    let ps = raw.length > 3 && Math.hypot(raw[0].x - raw.at(-1).x, raw[0].y - raw.at(-1).y) < 1e-8 ? raw.slice(0, -1) : [...raw];
    const signed = ps.reduce((t, p, i) => { const q = ps[(i + 1) % ps.length]; return t + p.x * q.y - q.x * p.y; }, 0);
    if (signed < 0) ps = ps.reverse();
    const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), tris = [];
    const inTri = (p, a, b, c) => cross(a, b, p) > 0 && cross(b, c, p) > 0 && cross(c, a, p) > 0;
    let guard = 0;
    while (ps.length > 3 && guard++ < 1e5) {
      let cut = false;
      for (let i = 0; i < ps.length; i++) {
        const a = ps[(i - 1 + ps.length) % ps.length], b = ps[i], c = ps[(i + 1) % ps.length];
        if (cross(a, b, c) <= 0 || ps.some((p) => p !== a && p !== b && p !== c && inTri(p, a, b, c))) continue;
        tris.push([a, b, c]);
        ps.splice(i, 1);
        cut = true;
        break;
      }
      if (!cut) return null;
    }
    if (ps.length === 3) tris.push(ps);
    return tris;
  }
  // Jw_cad and some other programs ignore HATCH: write hatches as lines and fills as SOLID triangles instead.
  function explodeFills(items, warnings) {
    const out = [];
    for (const e of items) {
      if (e.type === "hatch") {
        for (const angle of e.cross ? [e.angle, e.angle + 90] : [e.angle]) for (const [p, q] of hatchPatternSegments(e.loops, angle, e.spacing)) out.push({ type: "line", x: p.x, y: p.y, x2: q.x, y2: q.y, style: { ...e.style, entityLineTypeOverride: true, lineType: "solid" } });
        continue;
      }
      if (e.type === "fill") {
        const tris = e.loops.length === 1 ? polygonTriangles(e.loops[0]) : null;
        if (tris) {
          for (const t of tris) out.push({ type: "solid", points: t, style: e.style });
          continue;
        }
        warnings.push("\u7A74\u306E\u3042\u308B\u5857\u308A\u3064\u3076\u3057\u306F DXF \u306E\u30CF\u30C3\u30C1\u306E\u307E\u307E\u51FA\u529B\u3057\u307E\u3057\u305F\u3002");
      }
      out.push(e);
    }
    return out;
  }
  function exportDXF(doc, options = {}) {
    const scene = outputScene(doc, options), out = [];
    if (options.explodeHatch) scene.items = explodeFills(scene.items, scene.warnings);
    let handle = 256;
    const h2 = () => (++handle).toString(16).toUpperCase();
    const put = (...pairs) => {
      for (let i = 0; i < pairs.length; i += 2) out.push(String(pairs[i]), typeof pairs[i + 1] === "number" ? n(pairs[i + 1]) : String(pairs[i + 1]));
    };
    const pos2 = (code, x, y, z = 0) => put(code, x, code + 10, y, code + 20, z);
    const lt = { solid: "CONTINUOUS", dashed: "DASHED", dashdot: "CENTER" };
    const weights = [0, 5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211];
    const weight = (l) => weights.reduce((a, b) => Math.abs(b - l.width * 25) < Math.abs(a - l.width * 25) ? b : a);
    // AutoCAD rejects R2000+ DXF without $HANDSEED, the full set of symbol tables and an OBJECTS root dictionary.
    put(0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1021", 9, "$DWGCODEPAGE", 3, "ANSI_1252", 9, "$INSBASE");
    pos2(10, 0, 0);
    put(9, "$INSUNITS", 70, 4, 9, "$MEASUREMENT", 70, 1, 9, "$LUNITS", 70, 2, 9, "$LUPREC", 70, 6, 9, "$HANDSEED");
    out.push("5");
    const handseedIndex = out.length;
    out.push("0");
    put(0, "ENDSEC", 0, "SECTION", 2, "CLASSES", 0, "ENDSEC", 0, "SECTION", 2, "TABLES");
    const table = (name, size) => {
      const id = h2();
      put(0, "TABLE", 2, name, 5, id, 330, "0", 100, "AcDbSymbolTable", 70, size);
      return id;
    };
    let owner = table("VPORT", 1);
    put(0, "VPORT", 5, h2(), 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbViewportTableRecord", 2, "*Active", 70, 0, 10, 0, 20, 0, 11, 1, 21, 1, 12, 210, 22, 148.5, 13, 0, 23, 0, 14, 10, 24, 10, 15, 10, 25, 10, 16, 0, 26, 0, 36, 1, 17, 0, 27, 0, 37, 0, 40, 297, 41, 1.414, 42, 50, 43, 0, 44, 0, 50, 0, 51, 0, 71, 0, 72, 100, 73, 1, 74, 3, 75, 0, 76, 0, 77, 0, 78, 0, 281, 0, 65, 1, 146, 0);
    put(0, "ENDTAB");
    owner = table("LTYPE", 5);
    for (const name of ["ByBlock", "ByLayer"]) put(0, "LTYPE", 5, h2(), 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbLinetypeTableRecord", 2, name, 70, 0, 3, "", 72, 65, 73, 0, 40, 0);
    for (const [name, pattern] of [["CONTINUOUS", []], ["DASHED", [3, -1.5]], ["CENTER", [6, -1.5, 0.5, -1.5]]]) {
      put(0, "LTYPE", 5, h2(), 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbLinetypeTableRecord", 2, name, 70, 0, 3, name, 72, 65, 73, pattern.length, 40, pattern.reduce((a, b) => a + Math.abs(b), 0));
      for (const v of pattern) put(49, v, 74, 0);
    }
    put(0, "ENDTAB");
    owner = table("LAYER", scene.layers.length + 1);
    for (const l of [{ name: "0", color: "#000000", width: 1, visible: true, locked: false, lineType: "solid" }, ...scene.layers]) put(0, "LAYER", 5, h2(), 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbLayerTableRecord", 2, l.name, 70, l.locked ? 4 : 0, 62, l.visible ? 7 : -7, 420, parseInt(l.color.slice(1), 16), 6, lt[l.lineType], 370, weight(l));
    put(0, "ENDTAB");
    owner = table("STYLE", 1);
    put(0, "STYLE", 5, h2(), 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbTextStyleTableRecord", 2, "STANDARD", 70, 0, 40, 0, 41, 1, 50, 0, 71, 0, 42, 2.5, 3, "msgothic.ttc", 4, "", 0, "ENDTAB");
    for (const name of ["VIEW", "UCS"]) {
      table(name, 0);
      put(0, "ENDTAB");
    }
    owner = table("APPID", 1);
    put(0, "APPID", 5, h2(), 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbRegAppTableRecord", 2, "ACAD", 70, 0, 0, "ENDTAB");
    owner = h2();
    put(0, "TABLE", 2, "DIMSTYLE", 5, owner, 330, "0", 100, "AcDbSymbolTable", 70, 1, 100, "AcDbDimStyleTable", 71, 0);
    put(0, "DIMSTYLE", 105, h2(), 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbDimStyleTableRecord", 2, "Standard", 70, 0, 0, "ENDTAB");
    owner = table("BLOCK_RECORD", 2);
    const model = h2(), paper = h2();
    for (const [id, name] of [[model, "*Model_Space"], [paper, "*Paper_Space"]]) put(0, "BLOCK_RECORD", 5, id, 330, owner, 100, "AcDbSymbolTableRecord", 100, "AcDbBlockTableRecord", 2, name, 70, 0, 280, 1, 281, 0);
    put(0, "ENDTAB", 0, "ENDSEC", 0, "SECTION", 2, "BLOCKS");
    for (const [id, name] of [[model, "*Model_Space"], [paper, "*Paper_Space"]]) {
      const space = name === "*Paper_Space" ? [67, 1] : [];
      put(0, "BLOCK", 5, h2(), 330, id, 100, "AcDbEntity", ...space, 8, "0", 100, "AcDbBlockBegin", 2, name, 70, 0);
      pos2(10, 0, 0);
      put(3, name, 1, "", 0, "ENDBLK", 5, h2(), 330, id, 100, "AcDbEntity", ...space, 8, "0", 100, "AcDbBlockEnd");
    }
    put(0, "ENDSEC", 0, "SECTION", 2, "ENTITIES");
    const start2 = (type, sub6, l) => {
      put(0, type, 5, h2(), 330, model, 100, "AcDbEntity", 8, l.name);
      if (l.entityColorOverride) put(420, parseInt(l.color.slice(1), 16));
      if (l.entityLineTypeOverride) put(6, lt[l.lineType]);
      put(48, (l.dashScale || 1) / (doc.paper?.scale || 1));
      put(100, sub6);
    };
    for (const e of scene.items) {
      const l = e.style;
      if (e.type === "line") {
        start2("LINE", "AcDbLine", l);
        pos2(10, e.x, e.y);
        pos2(11, e.x2, e.y2);
      } else if (e.type === "point") {
        start2("POINT", "AcDbPoint", l);
        pos2(10, e.x, e.y);
      } else if (e.type === "circle" || e.type === "arc") {
        start2(e.type.toUpperCase(), "AcDbCircle", l);
        pos2(10, e.x, e.y);
        put(40, e.r);
        if (e.type === "arc") put(100, "AcDbArc", 50, (e.start / rad % 360 + 360) % 360, 51, ((e.start + e.sweep) / rad % 360 + 360) % 360);
      } else if (e.type === "polyline") {
        start2("LWPOLYLINE", "AcDbPolyline", l);
        put(90, e.vertices.length, 70, e.closed ? 1 : 0);
        for (const p of e.vertices) put(10, p.x, 20, p.y);
      } else if (e.type === "ellipse") {
        start2("ELLIPSE", "AcDbEllipse", l);
        pos2(10, e.x, e.y);
        const a = e.rotation + (e.rx >= e.ry ? 0 : Math.PI / 2), r = Math.max(e.rx, e.ry);
        pos2(11, r * Math.cos(a), r * Math.sin(a));
        put(40, Math.min(e.rx, e.ry) / r, 41, 0, 42, TAU8);
      } else if (e.type === "bezier") {
        start2("SPLINE", "AcDbSpline", l);
        pos2(210, 0, 0, 1);
        put(70, 8, 71, 3, 72, 8, 73, 4, 74, 0);
        for (const k of [0, 0, 0, 0, 1, 1, 1, 1]) put(40, k);
        for (const p of e.controls) pos2(10, p.x, p.y);
      } else if (e.type === "text") {
        for (const t of textRows(e).map(fittedText)) {
          if (!t.text) continue;
          start2("TEXT", "AcDbText", l);
          pos2(10, t.x, t.y);
          put(40, t.height, 1, t.text.replace(/[\r\x00-\x1f]/g, " ").replace(/\\/g, "\\U+005C"), 50, t.rotation || 0, 7, "STANDARD", 72, t.align === "center" ? 1 : t.align === "right" ? 2 : 0);
          pos2(11, t.x, t.y);
          put(100, "AcDbText", 73, 0);
        }
      } else if (e.type === "solid") {
        start2("SOLID", "AcDbTrace", l);
        const [a, b, c] = e.points;
        pos2(10, a.x, a.y);
        pos2(11, b.x, b.y);
        pos2(12, c.x, c.y);
        pos2(13, c.x, c.y);
      } else if (e.type === "fill" || e.type === "hatch") {
        const solid = e.type === "fill";
        start2("HATCH", "AcDbHatch", l);
        pos2(10, 0, 0);
        pos2(210, 0, 0, 1);
        put(2, solid ? "SOLID" : "ATELIER", 70, solid ? 1 : 0, 71, 0, 91, e.loops.length);
        for (const raw of e.loops) {
          const ps = raw.length > 3 && Math.hypot(raw[0].x - raw.at(-1).x, raw[0].y - raw.at(-1).y) < 1e-8 ? raw.slice(0, -1) : raw;
          put(92, 2, 72, 0, 73, 1, 93, ps.length);
          for (const p of ps) put(10, p.x, 20, p.y);
          put(97, 0);
        }
        put(75, 0, 76, solid ? 1 : 2);
        if (!solid) {
          put(52, 0, 41, 1, 77, 0, 78, e.cross ? 2 : 1);
          for (const a of e.cross ? [e.angle, e.angle + 90] : [e.angle]) put(53, a, 43, 0, 44, 0, 45, -Math.sin(a * rad) * e.spacing, 46, Math.cos(a * rad) * e.spacing, 79, 0);
        }
        put(98, 0);
      }
    }
    const root = h2(), groups = h2();
    put(0, "ENDSEC", 0, "SECTION", 2, "OBJECTS");
    put(0, "DICTIONARY", 5, root, 330, "0", 100, "AcDbDictionary", 281, 1, 3, "ACAD_GROUP", 350, groups);
    put(0, "DICTIONARY", 5, groups, 330, root, 100, "AcDbDictionary", 281, 1);
    put(0, "ENDSEC", 0, "EOF");
    out[handseedIndex] = (handle + 1).toString(16).toUpperCase();
    return { text: out.join("\r\n") + "\r\n", warnings: scene.warnings, count: scene.items.length };
  }

