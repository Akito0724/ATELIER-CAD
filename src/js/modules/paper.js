  // .sites-checkout/dist/paper.mjs
  var PAPER_SIZES = { A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297], A5: [148, 210], B0: [1030, 1456], B1: [728, 1030], B2: [515, 728], B3: [364, 515], B4: [257, 364], B5: [182, 257] };
  var STANDARD_SCALES = [1e-4, 2e-4, 25e-5, 5e-4, 1e-3, 2e-3, 25e-4, 5e-3, 0.01, 0.02, 0.025, 0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100];
  var defaultPaper = () => ({ frame: defaultFrame(), size: "A3", orientation: "landscape", width: 420, height: 297, scale: 1, x: 0, y: 0, visible: false, margins: { top: 10, right: 10, bottom: 10, left: 10 } });
  function validatePaper(input) {
    if (input === void 0) return defaultPaper();
    if (!input || typeof input !== "object") throw Error("\u7528\u7D19\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const p = { ...input, margins: { ...input.margins } };
    if (!(p.size in PAPER_SIZES) && p.size !== "custom") throw Error("\u7528\u7D19\u30B5\u30A4\u30BA\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    if (!["portrait", "landscape"].includes(p.orientation) || typeof p.visible !== "boolean") throw Error("\u7528\u7D19\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    if (p.size !== "custom") {
      const [a, b] = PAPER_SIZES[p.size];
      [p.width, p.height] = p.orientation === "portrait" ? [a, b] : [b, a];
    }
    for (const k of ["width", "height"]) if (!Number.isFinite(p[k]) || p[k] < 20 || p[k] > 1e4) throw Error("\u7528\u7D19\u306E\u5E45\u30FB\u9AD8\u3055\u306F20\u301C10000 mm\u3067\u3059\u3002");
    if (!Number.isFinite(p.scale) || p.scale < 1e-4 || p.scale > 100) throw Error("\u7E2E\u5C3A\u306F1:10000\u301C100:1\u3067\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    for (const k of ["x", "y"]) if (!Number.isFinite(p[k]) || Math.abs(p[k]) > 1e9) throw Error("\u7528\u7D19\u4F4D\u7F6E\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    for (const k of ["top", "right", "bottom", "left"]) if (!Number.isFinite(p.margins[k]) || p.margins[k] < 0) throw Error("\u4F59\u767D\u306F0\u4EE5\u4E0A\u306E\u6570\u5024\u3067\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (p.margins.left + p.margins.right >= p.width || p.margins.top + p.margins.bottom >= p.height) throw Error("\u4F59\u767D\u304C\u7528\u7D19\u30B5\u30A4\u30BA\u4EE5\u4E0A\u306B\u306A\u3063\u3066\u3044\u307E\u3059\u3002");
    p.frame = validateFrame(p.frame);
    frameLayout(p);
    return { frame: p.frame, size: p.size, orientation: p.orientation, width: p.width, height: p.height, scale: p.scale, x: p.x, y: p.y, visible: p.visible, margins: p.margins };
  }
  function parseScale(text) {
    const parts = String(text).trim().split(/[:：/]/).map((s) => s.trim());
    if (parts.length > 2 || parts.some((s) => !s || !/^\d*\.?\d+(?:e[+-]?\d+)?$/i.test(s))) throw Error("\u7E2E\u5C3A\u306F\u300C1:2\u300D\u300C2:1\u300D\u306E\u3088\u3046\u306B\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const a = Number(parts[0]), b = parts.length === 2 ? Number(parts[1]) : 1, scale = a / b;
    if (!(a > 0 && b > 0 && scale >= 1e-4 && scale <= 100)) throw Error("\u7E2E\u5C3A\u306F1:10000\u301C100:1\u3067\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return scale;
  }
  var scaleLabel = (s) => s >= 1 ? `${Number(s.toPrecision(8))}:1` : `1:${Number((1 / s).toPrecision(8))}`;
  var paperLabel = (p) => (p.size === "custom" ? `${p.width}\xD7${p.height} mm` : p.size + (p.size[0] === "B" ? " (JIS)" : "")) + "\u30FB" + (p.orientation === "landscape" ? "\u6A2A" : "\u7E26");
  function paperRect(p) {
    return { minX: p.x - p.width / p.scale / 2, maxX: p.x + p.width / p.scale / 2, minY: p.y - p.height / p.scale / 2, maxY: p.y + p.height / p.scale / 2 };
  }
  function printableRect(p) {
    const r = paperRect(p), m = p.margins, s = p.scale;
    return { minX: r.minX + m.left / s, maxX: r.maxX - m.right / s, minY: r.minY + m.bottom / s, maxY: r.maxY - m.top / s };
  }
  function drawingAreaRect(p) {
    const r = printableRect(p);
    return { ...r, minY: r.minY + frameLayout(p).reserve / p.scale };
  }
  function centerPaper(p, b) {
    if (!b) throw Error("\u914D\u7F6E\u306E\u5BFE\u8C61\u3068\u306A\u308B\u56F3\u5F62\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    return validatePaper({ ...p, x: (b.minX + b.maxX) / 2 - (p.margins.left - p.margins.right) / (2 * p.scale), y: (b.minY + b.maxY) / 2 - (p.margins.bottom + frameLayout(p).reserve - p.margins.top) / (2 * p.scale), visible: true });
  }
  function fitPaperToBounds(p, b, standard = true) {
    if (!b) throw Error("\u8ABF\u6574\u3059\u308B\u56F3\u5F62\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    const bw = b.maxX - b.minX, bh = b.maxY - b.minY;
    if (bw < 1e-9 && bh < 1e-9) throw Error("\u56F3\u5F62\u306E\u5927\u304D\u3055\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const limit = Math.min(bw > 0 ? (p.width - p.margins.left - p.margins.right) / bw : Infinity, bh > 0 ? (p.height - p.margins.top - p.margins.bottom - frameLayout(p).reserve) / bh : Infinity, 100);
    const scale = standard ? STANDARD_SCALES.filter((s) => s <= limit + 1e-12).at(-1) : limit;
    if (!scale || scale < 1e-4) throw Error("\u7E2E\u5C3A\u306E\u7BC4\u56F2\u5185\u306B\u53CE\u307E\u308A\u307E\u305B\u3093\u3002\u7528\u7D19\u3092\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return centerPaper({ ...p, scale }, b);
  }
  function fitsPaper(p, b) {
    if (!b) return true;
    const r = drawingAreaRect(p), eps = 1e-6;
    return b.minX >= r.minX - eps && b.maxX <= r.maxX + eps && b.minY >= r.minY - eps && b.maxY <= r.maxY + eps;
  }
  function paperAtOrigin(p) {
    return validatePaper({ ...p, x: (p.width / 2 - p.margins.left) / p.scale, y: (p.height / 2 - p.margins.bottom) / p.scale, visible: true });
  }

