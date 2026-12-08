  // .sites-checkout/dist/properties.mjs
  var dist3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  var TAU9 = 2 * Math.PI;
  // One shared formatter: toLocaleString builds a new Intl formatter per call, which took seconds when selecting thousands of shapes.
  var numberFormat = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 4 });
  var fmt = (v) => Number.isFinite(v) ? numberFormat.format(Number(v.toFixed(4))) : "\u2014";
  var xy = (e) => `${fmt(e.x)}, ${fmt(e.y)} mm`;
  function integrate(f, a, b, eps = 1e-7, depth = 16) {
    const m = (a + b) / 2, fa = f(a), fm = f(m), fb = f(b), whole = (b - a) * (fa + 4 * fm + fb) / 6;
    function visit(a2, b2, fa2, fm2, fb2, s, tol, d) {
      const m2 = (a2 + b2) / 2, l = (a2 + m2) / 2, r = (m2 + b2) / 2, fl = f(l), fr = f(r), sl = (m2 - a2) * (fa2 + 4 * fl + fm2) / 6, sr = (b2 - m2) * (fm2 + 4 * fr + fb2) / 6, delta = sl + sr - s;
      if (!d || Math.abs(delta) <= 15 * tol) return sl + sr + delta / 15;
      return visit(a2, m2, fa2, fl, fm2, sl, tol / 2, d - 1) + visit(m2, b2, fm2, fr, fb2, sr, tol / 2, d - 1);
    }
    return visit(a, b, fa, fm, fb, whole, eps, depth);
  }
  var signedArea = (ps) => ps.reduce((a, p, i) => {
    const q = ps[(i + 1) % ps.length];
    return a + p.x * q.y - q.x * p.y;
  }, 0) / 2;
  function geometryMetrics(e) {
    const rows = [], m = { rows, length: null, area: null, approximate: false };
    const length = (label, v, approx = false) => {
      m.length = v;
      m.approximate = approx;
      rows.push([label, `${approx ? "\u7D04 " : ""}${fmt(v)} mm`]);
    };
    const area2 = (v, approx = false) => {
      m.area = v;
      rows.push(["\u9762\u7A4D", `${approx ? "\u7D04 " : ""}${fmt(v)} mm\xB2`]);
    };
    const center = () => rows.push(["\u4E2D\u5FC3\u5EA7\u6A19", xy(e)]);
    if (e.type === "line") {
      length("\u9577\u3055", Math.hypot(e.x2 - e.x, e.y2 - e.y));
      rows.push(["\u89D2\u5EA6", `${fmt((Math.atan2(e.y2 - e.y, e.x2 - e.x) * 180 / Math.PI + 360) % 360)}\xB0`], ["\u59CB\u70B9", xy(e)], ["\u7D42\u70B9", xy({ x: e.x2, y: e.y2 })]);
    } else if (e.type === "circle") {
      rows.push(["\u76F4\u5F84", `${fmt(2 * e.r)} mm`], ["\u534A\u5F84", `${fmt(e.r)} mm`]);
      length("\u5186\u5468", TAU9 * e.r);
      area2(Math.PI * e.r * e.r);
      center();
    } else if (e.type === "arc") {
      rows.push(["\u534A\u5F84", `${fmt(e.r)} mm`], ["\u4E2D\u5FC3\u89D2", `${fmt(e.sweep * 180 / Math.PI)}\xB0`]);
      length("\u5F27\u306E\u9577\u3055", e.r * e.sweep);
      center();
    } else if (e.type === "rect") {
      const w2 = Math.abs(e.x2 - e.x), h2 = Math.abs(e.y2 - e.y);
      rows.push(["\u5E45", `${fmt(w2)} mm`], ["\u9AD8\u3055", `${fmt(h2)} mm`]);
      length("\u5468\u9577", 2 * (w2 + h2));
      area2(w2 * h2);
    } else if (e.type === "polyline") {
      const ps = e.vertices;
      length("\u5168\u9577", ps.reduce((s, p, i) => s + (i ? dist3(ps[i - 1], p) : 0), 0) + (e.closed ? dist3(ps[0], ps.at(-1)) : 0));
      if (e.closed) area2(Math.abs(signedArea(ps)));
      rows.push(["\u9802\u70B9\u6570", String(ps.length)], ["\u8F2A\u90ED", e.closed ? "\u9589\u3058\u3066\u3044\u308B" : "\u958B\u3044\u3066\u3044\u308B"]);
      if (e.closed) m.note = "\u81EA\u5DF1\u4EA4\u5DEE\u3059\u308B\u8F2A\u90ED\u306E\u9762\u7A4D\u306F\u53C2\u8003\u5024\u3067\u3059\u3002";
    } else if (e.type === "ellipse") {
      rows.push(["\u7B2C1\u8EF8\u306E\u5168\u9577", `${fmt(2 * e.rx)} mm`], ["\u7B2C2\u8EF8\u306E\u5168\u9577", `${fmt(2 * e.ry)} mm`]);
      length("\u5468\u9577", 4 * integrate((t) => Math.hypot(e.rx * Math.sin(t), e.ry * Math.cos(t)), 0, Math.PI / 2), true);
      area2(Math.PI * e.rx * e.ry);
      center();
    } else if (e.type === "spline") {
      let total = 0, ar = 0;
      for (const [a, b, c, d] of splineSpans(e)) {
        const pos2 = (t) => {
          const u = 1 - t;
          return { x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y };
        }, der = (t) => {
          const u = 1 - t;
          return { x: 3 * u * u * (b.x - a.x) + 6 * u * t * (c.x - b.x) + 3 * t * t * (d.x - c.x), y: 3 * u * u * (b.y - a.y) + 6 * u * t * (c.y - b.y) + 3 * t * t * (d.y - c.y) };
        };
        total += integrate((t) => {
          const v = der(t);
          return Math.hypot(v.x, v.y);
        }, 0, 1);
        if (e.closed) ar += integrate((t) => {
          const p = pos2(t), v = der(t);
          return (p.x * v.y - p.y * v.x) / 2;
        }, 0, 1);
      }
      length("\u66F2\u7DDA\u9577", total, true);
      if (e.closed) {
        area2(Math.abs(ar), true);
        m.note = "\u81EA\u5DF1\u4EA4\u5DEE\u3059\u308B\u8F2A\u90ED\u306E\u9762\u7A4D\u306F\u53C2\u8003\u5024\u3067\u3059\u3002";
      }
      rows.push(["\u901A\u904E\u70B9\u6570", String(e.vertices.length)]);
    } else if (e.type === "construction") {
      rows.push(["\u901A\u904E\u70B9", xy(e)], ["\u89D2\u5EA6", `${fmt(e.angle)}\xB0`]);
      m.note = "\u7121\u9650\u88DC\u52A9\u7DDA\u3002\u79FB\u52D5\u30FB\u8907\u5199\u30FB\u30AA\u30D5\u30BB\u30C3\u30C8\u30FB\u56DE\u8EE2\u30FB\u30DF\u30E9\u30FC\u306B\u5BFE\u5FDC\u3057\u307E\u3059\u3002";
    } else if (e.type === "point") rows.push(["\u5EA7\u6A19", xy(e)]);
    else if (e.type === "text") rows.push(["\u6587\u5B57", e.text], ["\u6587\u5B57\u9AD8\u3055", `${fmt(e.height)} mm`], ["\u4F4D\u7F6E", xy(e)]);
    return m;
  }
  var names = { line: "\u7DDA\u5206", circle: "\u5186", arc: "\u5186\u5F27", rect: "\u9577\u65B9\u5F62", polyline: "\u30DD\u30EA\u30E9\u30A4\u30F3\uFF0F\u30DD\u30EA\u30B4\u30F3", ellipse: "\u6955\u5186", spline: "\u30B9\u30D7\u30E9\u30A4\u30F3", point: "\u70B9", text: "\u6587\u5B57", dimension: "\u5BF8\u6CD5", centermark: "\u4E2D\u5FC3\u7DDA", leader: "\u6CE8\u8A18", hatch: "\u30CF\u30C3\u30C1\u30F3\u30B0", construction: "\u88DC\u52A9\u7DDA" };
  function selectionProperties(es, layers) {
    if (!es.length) return { title: "\u56F3\u5F62\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044", rows: [], note: "\u30AF\u30EA\u30C3\u30AF\u307E\u305F\u306F\u7BC4\u56F2\u6307\u5B9A\u3067\u3001\u9078\u629E\u3057\u305F\u56F3\u5F62\u306E\u60C5\u5831\u3092\u8868\u793A\u3057\u307E\u3059\u3002" };
    if (es.length === 1) {
      const e = es[0], m = geometryMetrics(e), l = layerFor(e, layers);
      return { title: names[e.type] || e.type, rows: [["\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC", layers.find((l2) => l2.id === userLayerId(e))?.name || "\u6A19\u6E96"], ["\u8272", e.appearance?.color || "\u30EC\u30A4\u30E4\u30FC\u306B\u5F93\u3046"], ["\u7DDA\u7A2E", e.appearance?.lineType ? LINE_TYPES[e.appearance.lineType] : `\u30EC\u30A4\u30E4\u30FC\u306B\u5F93\u3046\uFF08${LINE_TYPES[l.lineType]}\uFF09`], ...m.rows], note: m.note || (!m.rows.length ? "\u3053\u306E\u7A2E\u985E\u306E\u9577\u3055\u30FB\u9762\u7A4D\u306F\u96C6\u8A08\u5BFE\u8C61\u5916\u3067\u3059\u3002" : "") };
    }
    const metrics = es.map(geometryMetrics), lines = metrics.filter((m) => m.length !== null), areas = metrics.filter((m) => m.area !== null);
    return { title: `${es.length} \u56F3\u5F62\u3092\u9078\u629E\u4E2D`, rows: [["\u9078\u629E\u6570", `${es.length} \u4EF6`], ...lines.length ? [["\u5408\u8A08\u9577\u3055", `${metrics.some((m) => m.approximate) ? "\u7D04 " : ""}${fmt(lines.reduce((s, m) => s + m.length, 0))} mm`], ["\u9577\u3055\u306E\u96C6\u8A08\u5BFE\u8C61", `${lines.length} \u4EF6`]] : [], ...areas.length ? [["\u9762\u7A4D\u306E\u5358\u7D14\u5408\u8A08", `${fmt(areas.reduce((s, m) => s + m.area, 0))} mm\xB2`], ["\u9762\u7A4D\u306E\u96C6\u8A08\u5BFE\u8C61", `${areas.length} \u4EF6`]] : []], note: "\u9762\u7A4D\u306F\u5404\u9589\u56F3\u5F62\u306E\u5358\u7D14\u5408\u8A08\u3067\u3059\u3002\u91CD\u306A\u308A\u3092\u5DEE\u3057\u5F15\u304D\u307E\u305B\u3093\u3002\u5BF8\u6CD5\u30FB\u6587\u5B57\u30FB\u6CE8\u8A18\u30FB\u4E2D\u5FC3\u7DDA\u30FB\u30CF\u30C3\u30C1\u30F3\u30B0\u30FB\u88DC\u52A9\u7DDA\u306F\u9577\u3055\u3068\u9762\u7A4D\u306E\u96C6\u8A08\u5BFE\u8C61\u5916\u3067\u3059\u3002" };
  }

