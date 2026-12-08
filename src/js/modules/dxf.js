  // .sites-checkout/dist/dxf.mjs
  var TAU10 = Math.PI * 2;
  var DEG = Math.PI / 180;
  var DXF_UNITS = { 1: ["\u30A4\u30F3\u30C1", 25.4], 2: ["\u30D5\u30A3\u30FC\u30C8", 304.8], 3: ["\u30DE\u30A4\u30EB", 1609344], 4: ["mm", 1], 5: ["cm", 10], 6: ["m", 1e3], 7: ["km", 1e6], 8: ["\u30DE\u30A4\u30AF\u30ED\u30A4\u30F3\u30C1", 254e-7], 9: ["mil", 0.0254], 10: ["\u30E4\u30FC\u30C9", 914.4], 11: ["\u30AA\u30F3\u30B0\u30B9\u30C8\u30ED\u30FC\u30E0", 1e-7], 12: ["nm", 1e-6], 13: ["\u03BCm", 1e-3], 14: ["dm", 100], 15: ["dam", 1e4], 16: ["hm", 1e5], 21: ["\u7C73\u56FD\u6E2C\u91CF\u30D5\u30A3\u30FC\u30C8", 12e5 / 3937] };
  var get = (r, c, d) => r.g.find((g) => g[0] === c)?.[1] ?? d;
  function num2(r, c, d) {
    const v = get(r, c, d);
    if (v === void 0 || String(v).trim() === "" || !Number.isFinite(Number(v))) throw Error("\u5EA7\u6A19\u30FB\u6570\u5024\u304C\u4E0D\u6B63");
    return Number(v);
  }
  var norm5 = (a) => (a % TAU10 + TAU10) % TAU10;
  var point = (m, x, y) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] });
  var mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];
  var LimitError = class extends Error {
  };
  function dxfHex24(v) {
    return Number.isInteger(v) && v >= 0 && v <= 16777215 ? "#" + v.toString(16).padStart(6, "0") : null;
  }
  function dxfInk(c) {
    // 白・ほぼ白はテーマの描画色（黒／白）に任せる
    if (!c) return null;
    const v = parseInt(c.slice(1), 16);
    return (v >> 16) >= 240 && (v >> 8 & 255) >= 240 && (v & 255) >= 240 ? null : c;
  }
  function dxfAci(n) {
    n = Math.abs(Math.round(n));
    const fixed = { 1: "#ff0000", 2: "#ffff00", 3: "#00ff00", 4: "#00ffff", 5: "#0000ff", 6: "#ff00ff", 8: "#808080", 9: "#c0c0c0", 250: "#333333", 251: "#505050", 252: "#696969", 253: "#828282", 254: "#bebebe" };
    if (fixed[n]) return fixed[n];
    if (n < 10 || n > 249) return null;
    const h = (Math.floor(n / 10) - 1) * 15, k = n % 10, v = [1, 0.65, 0.5, 0.3, 0.15][Math.floor(k / 2)], sat = k % 2 ? 0.5 : 1;
    const f = (o) => {
      const t = (o + h / 60) % 6;
      return v * (1 - sat * Math.max(0, Math.min(t, 4 - t, 1)));
    };
    return "#" + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  }
  function dxfLineType(name) {
    const n = String(name || "").trim().toUpperCase();
    if (!n || n === "BYLAYER" || n === "BYBLOCK") return null;
    if (n === "CONTINUOUS") return "solid";
    if (/CENTER|DASHDOT|PHANTOM|DIVIDE|CHAIN/.test(n)) return "dashdot";
    if (/DASH|HIDDEN|DOT/.test(n)) return "dashed";
    return null;
  }
  function dxfNurbs(P, U, W, p, count) {
    const n = P.length - 1, a = U[p], b = U[n + 1];
    if (!(b > a) || U.some((u, i) => !Number.isFinite(u) || i && u < U[i - 1] - 1e-12)) throw Error("\u30CE\u30C3\u30C8\u304C\u4E0D\u6B63");
    const out = [];
    for (let s = 0; s <= count; s++) {
      const t = a + (b - a) * s / count;
      let k = p;
      while (k < n && t >= U[k + 1]) k++;
      const d = [];
      for (let j = 0; j <= p; j++) {
        const q = P[j + k - p], w = W ? W[j + k - p] : 1;
        d.push([q.x * w, q.y * w, w]);
      }
      for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) {
        const i = j + k - p, den = U[j + 1 + k - r] - U[i], al = den > 0 ? (t - U[i]) / den : 0;
        d[j] = d[j].map((v, c) => (1 - al) * d[j - 1][c] + al * v);
      }
      out.push({ x: d[p][0] / d[p][2], y: d[p][1] / d[p][2] });
    }
    return out;
  }
  function decodeDxf(buffer, encoding = "auto") {
    const bytes = new Uint8Array(buffer);
    if (bytes.byteLength > 16e6) throw Error("DXF\u306F16 MB\u4EE5\u4E0B\u3067\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
    const sniff = new TextDecoder("windows-1252").decode(bytes);
    if (sniff.startsWith("AutoCAD Binary DXF")) throw Error("\u30D0\u30A4\u30CA\u30EADXF\u306F\u672A\u5BFE\u5FDC\u3067\u3059\u3002\u51FA\u529B\u5143\u3067ASCII DXF\u3068\u3057\u3066\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const version = sniff.match(/\$ACADVER\s*\r?\n\s*1\s*\r?\n\s*(AC\d+)/)?.[1], cp = sniff.match(/\$DWGCODEPAGE\s*\r?\n\s*3\s*\r?\n\s*(\S+)/)?.[1];
    const mapping = { ANSI_932: "shift_jis", ANSI_1252: "windows-1252", ANSI_936: "gbk", ANSI_949: "euc-kr", ANSI_950: "big5", ANSI_1251: "windows-1251", "UTF-8": "utf-8", UTF8: "utf-8", ANSI_65001: "utf-8" };
    const strict = (label) => {
      try {
        return new TextDecoder(label, { fatal: true }).decode(bytes);
      } catch {
        return null;
      }
    };
    let chosen = encoding, text = null, assumed = false;
    if (encoding === "auto") {
      const declared = Number(version?.slice(2)) >= 1021 ? "utf-8" : mapping[String(cp || "").toUpperCase()];
      if (declared) {
        chosen = declared;
        text = strict(declared);
      }
      if (text === null) {
        // 宣言がない、または宣言どおりに読めない：非ASCIIを含み厳密なUTF-8として読めるならUTF-8、それ以外はShift_JIS
        let nonAscii = false;
        for (let i = 0; i < bytes.length && !nonAscii; i++) nonAscii = bytes[i] >= 128;
        const utf = nonAscii ? strict("utf-8") : null;
        chosen = utf !== null ? "utf-8" : "shift_jis";
        text = utf !== null ? utf : strict("shift_jis");
        assumed = nonAscii;
      }
    } else text = strict(encoding);
    if (text === null) throw Error("\u6587\u5B57\u30B3\u30FC\u30C9\u3092\u89E3\u91C8\u3067\u304D\u307E\u305B\u3093\u3002\u6587\u5B57\u30B3\u30FC\u30C9\u3092\u5909\u66F4\u3057\u3066\u518D\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return { text, encoding: chosen, assumed };
  }
  function tokenize(text) {
    if (text.startsWith("AutoCAD Binary DXF")) throw Error("\u30D0\u30A4\u30CA\u30EADXF\u306F\u672A\u5BFE\u5FDC\u3067\u3059\u3002ASCII\u5F62\u5F0F\u3067\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);
    while (lines.length && lines.at(-1) === "") lines.pop();
    if (lines.length % 2) throw Error("DXF\u306E\u30B3\u30FC\u30C9\u3068\u5024\u306E\u7D44\u304C\u6B20\u3051\u3066\u3044\u307E\u3059\u3002\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58\u3057\u76F4\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (lines.length > 12e5) throw Error("DXF\u306E\u30C7\u30FC\u30BF\u91CF\u304C\u4E0A\u9650\u3092\u8D85\u3048\u3066\u3044\u307E\u3059\u3002");
    const g = [];
    for (let i = 0; i < lines.length; i += 2) {
      const c = lines[i].trim();
      if (!/^\d+$/.test(c) || Number(c) > 1071) throw Error("DXF\u306E\u30B0\u30EB\u30FC\u30D7\u30B3\u30FC\u30C9\u304C\u4E0D\u6B63\u3067\u3059\uFF08" + (i + 1) + "\u884C\u76EE\uFF09\u3002");
      g.push([Number(c), lines[i + 1]]);
    }
    return g;
  }
  function records(g) {
    const out = [];
    let r;
    for (const pair of g) {
      if (pair[0] === 0) {
        r = { type: pair[1].trim().toUpperCase(), g: [] };
        out.push(r);
      } else if (r) r.g.push(pair);
    }
    return out;
  }
  function parseDxf(text, { unitScale = 1, includeHidden = false } = {}) {
    if (!Number.isFinite(unitScale) || unitScale <= 0 || unitScale > 1e6) throw Error("\u5358\u4F4D\u500D\u7387\u306F0\u3088\u308A\u5927\u304D\u304F1,000,000\u4EE5\u4E0B\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const g = tokenize(text), sections = /* @__PURE__ */ new Map();
    let section = null, body = [], ended = false;
    for (let i = 0; i < g.length; i++) {
      const [c, v] = g[i], t = v.trim();
      if (c === 0 && t === "SECTION") {
        if (section || g[i + 1]?.[0] !== 2) throw Error("DXF\u306E\u30BB\u30AF\u30B7\u30E7\u30F3\u304C\u4E0D\u6B63\u3067\u3059\u3002");
        section = g[++i][1].trim();
        body = [];
      } else if (c === 0 && t === "ENDSEC") {
        if (!section) throw Error("DXF\u306E\u30BB\u30AF\u30B7\u30E7\u30F3\u7D42\u7AEF\u304C\u4E0D\u6B63\u3067\u3059\u3002");
        sections.set(section, [...sections.get(section) || [], ...body]);
        section = null;
      } else if (c === 0 && t === "EOF") {
        ended = true;
        break;
      } else if (section) body.push(g[i]);
    }
    if (section || !ended || !sections.has("ENTITIES")) throw Error("DXF\u306EENTITIES\u307E\u305F\u306FEOF\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u5B8C\u5168\u306ADXF\u30D5\u30A1\u30A4\u30EB\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const header = /* @__PURE__ */ Object.create(null);
    let variable;
    for (const [c, v] of sections.get("HEADER") || []) {
      if (c === 9) variable = v.trim();
      else if (variable && header[variable] === void 0) header[variable] = v.trim();
    }
    const version = header.$ACADVER || "\u4E0D\u660E", unitCode = Number(header.$INSUNITS || 0), unit2 = DXF_UNITS[unitCode] || null;
    const layers = new Map(records(sections.get("TABLES") || []).filter((r) => r.type === "LAYER").map((r) => [get(r, 2, "0").trim().toUpperCase(), num2(r, 62, 7) < 0 || (num2(r, 70, 0) & 1) !== 0]));
    const layerStyles = /* @__PURE__ */ new Map();
    for (const r of records(sections.get("TABLES") || []).filter((r2) => r2.type === "LAYER")) {
      const name = get(r, 2, "0").trim();
      let color = null;
      try {
        const tc = get(r, 420);
        color = dxfInk(tc !== void 0 ? dxfHex24(Number(tc)) : dxfAci(num2(r, 62, 7)));
      } catch {
      }
      layerStyles.set(name.toUpperCase(), { name, color, lineType: dxfLineType(get(r, 6, "")), hidden: !!layers.get(name.toUpperCase()) });
    }
    const blocks = /* @__PURE__ */ new Map();
    let block = null;
    for (const r of records(sections.get("BLOCKS") || [])) {
      if (r.type === "BLOCK") {
        block = { name: get(r, 2, "").trim(), x: num2(r, 10, 0), y: num2(r, 20, 0), records: [], xref: !!(num2(r, 70, 0) & 12) };
        blocks.set(block.name.toUpperCase(), block);
      } else if (r.type === "ENDBLK") block = null;
      else if (block) block.records.push(r);
    }
    const warnings = /* @__PURE__ */ new Map(), entities = [], sourceTypes = /* @__PURE__ */ Object.create(null), usedLayers = /* @__PURE__ */ new Set();
    let visits = 0;
    const warn = (message) => warnings.set(message, (warnings.get(message) || 0) + 1);
    const emit = (e) => {
      if (entities.length >= 2e4) throw new LimitError("\u5C55\u958B\u5F8C\u306E\u56F3\u5F62\u304C20,000\u8981\u7D20\u3092\u8D85\u3048\u307E\u3059\u3002\u5206\u5272\u3057\u3066\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
      for (const k of ["x", "y", "x2", "y2", "r", "height", "rotation", "start", "sweep"]) if (k in e && (!Number.isFinite(e[k]) || Math.abs(e[k]) > 1e7)) throw Error("\u5EA7\u6A19\u30FB\u5BF8\u6CD5\u304C\u53D6\u308A\u8FBC\u307F\u7BC4\u56F2\u3092\u8D85\u904E");
      if ("r" in e && e.r <= 0 || "height" in e && e.height <= 0) throw Error("\u534A\u5F84\u30FB\u6587\u5B57\u9AD8\u3055\u304C\u4E0D\u6B63");
      if (e.vertices && e.vertices.some((q) => ![q.x, q.y].every((v) => Number.isFinite(v) && Math.abs(v) <= 1e7))) throw Error("\u5EA7\u6A19\u30FB\u5BF8\u6CD5\u304C\u53D6\u308A\u8FBC\u307F\u7BC4\u56F2\u3092\u8D85\u904E");
      entities.push({ ...e, id: crypto.randomUUID(), sourceLayer: current.layer, ...current.appearance ? { appearance: current.appearance } : {} });
    };
    let current = { layer: "0", appearance: null };
    const appearanceOf = (e, inherited) => {
      const a = {}, tc = get(e, 420), c62 = get(e, 62), lt = String(get(e, 6, "")).trim().toUpperCase();
      let color = null;
      if (tc !== void 0) color = dxfHex24(Number(tc));
      else if (c62 !== void 0 && Number(c62) === 0) color = inherited?.color ?? null;
      else if (c62 !== void 0 && Number(c62) !== 256) color = dxfAci(Number(c62));
      color = dxfInk(color);
      if (color) a.color = color;
      const lineType = lt === "BYBLOCK" ? inherited?.lineType ?? null : dxfLineType(lt);
      if (lineType) a.lineType = lineType;
      return Object.keys(a).length ? a : null;
    };
    function emitPoly(vs, closed) {
      const out = [];
      for (const q of vs) if (!out.length || Math.hypot(q.x - out.at(-1).x, q.y - out.at(-1).y) > 1e-6) out.push({ x: q.x, y: q.y });
      if (closed && out.length > 1 && Math.hypot(out[0].x - out.at(-1).x, out[0].y - out.at(-1).y) <= 1e-6) out.pop();
      if (out.length < 2) {
        warn("\u9577\u3055\u30BC\u30ED\u306E\u7DDA\u5206\u3092\u9664\u5916");
        return;
      }
      if (closed && out.length < 3) closed = false;
      if (out.length <= 1e3) {
        emit({ type: "polyline", vertices: out, closed });
        return;
      }
      const all = closed ? [...out, out[0]] : out;
      for (let i = 0; i < all.length - 1; i += 999) emit({ type: "polyline", vertices: all.slice(i, i + 1e3), closed: false });
    }
    function ocs(r, m) {
      if (Math.abs(num2(r, 210, 0)) > 1e-9 || Math.abs(num2(r, 220, 0)) > 1e-9 || Math.abs(Math.abs(num2(r, 230, 1)) - 1) > 1e-9) throw Error("\u50BE\u3044\u305F\u4F5C\u56F3\u5E73\u9762\u306F\u672A\u5BFE\u5FDC");
      return num2(r, 230, 1) < 0 ? mul(m, [-1, 0, 0, 1, 0, 0]) : m;
    }
    function line(m, a, b) {
      const p = point(m, a.x, a.y), q = point(m, b.x, b.y);
      if (Math.hypot(p.x - q.x, p.y - q.y) < 1e-10) {
        warn("\u9577\u3055\u30BC\u30ED\u306E\u7DDA\u5206\u3092\u9664\u5916");
        return;
      }
      emit({ type: "line", ...p, x2: q.x, y2: q.y });
    }
    function curve(m, x, y, r, start2, sweep) {
      const sx = Math.hypot(m[0], m[1]), sy = Math.hypot(m[2], m[3]);
      if (!(r > 0) || !(sx > 0)) throw Error("\u534A\u5F84\u30FB\u500D\u7387\u304C\u4E0D\u6B63");
      if (Math.abs(sx - sy) > 1e-8 * Math.max(sx, sy) || Math.abs(m[0] * m[2] + m[1] * m[3]) > 1e-8 * sx * sy) throw Error("\u975E\u7B49\u65B9\u500D\u7387\u306E\u5186\u30FB\u5186\u5F27\uFF08\u6955\u5186\u5316\uFF09\u306F\u672A\u5BFE\u5FDC");
      const p = point(m, x, y);
      if (sweep === void 0) {
        emit({ type: "circle", ...p, r: r * sx });
        return;
      }
      if (!(sweep > 0 && sweep <= TAU10)) throw Error("\u5186\u5F27\u89D2\u5EA6\u304C\u4E0D\u6B63");
      const det = m[0] * m[3] - m[1] * m[2], angle2 = start2 + (det < 0 ? sweep : 0), v = point(m, x + Math.cos(angle2) * r, y + Math.sin(angle2) * r);
      emit({ type: "arc", ...p, r: r * sx, start: norm5(Math.atan2(v.y - p.y, v.x - p.x)), sweep });
    }
    function poly(m, vertices, closed) {
      if (vertices.length < 2) throw Error("\u9802\u70B9\u304C\u4E0D\u8DB3");
      if (vertices.every((v) => Math.abs(v.bulge || 0) < 1e-12)) {
        emitPoly(vertices.map((v) => point(m, v.x, v.y)), closed);
        return;
      }
      for (let j = 0; j < vertices.length - (closed ? 0 : 1); j++) {
        const a = vertices[j], b = vertices[(j + 1) % vertices.length], bulge = a.bulge || 0;
        if (Math.abs(bulge) < 1e-12) {
          line(m, a, b);
          continue;
        }
        const dx = b.x - a.x, dy = b.y - a.y, chord = Math.hypot(dx, dy);
        if (chord < 1e-10) {
          warn("\u91CD\u8907\u9802\u70B9\u306E\u5186\u5F27\u3092\u9664\u5916");
          continue;
        }
        const offset = chord * (1 - bulge * bulge) / (4 * bulge), cx = (a.x + b.x) / 2 - dy / chord * offset, cy = (a.y + b.y) / 2 + dx / chord * offset, r = Math.hypot(a.x - cx, a.y - cy), sweep = Math.abs(4 * Math.atan(bulge)), first = bulge > 0 ? a : b;
        curve(m, cx, cy, r, Math.atan2(first.y - cy, first.x - cx), sweep);
      }
    }
    function walk(list, m, stack = [], inheritedLayer = "0", inheritedAppearance = null) {
      for (let i = 0; i < list.length; i++) {
        const e = list[i];
        if (++visits > 1e5) throw new LimitError("\u30D6\u30ED\u30C3\u30AF\u306E\u5C55\u958B\u91CF\u304C\u4E0A\u9650\u3092\u8D85\u3048\u3066\u3044\u307E\u3059\u3002");
        let vertices = [];
        if (e.type === "POLYLINE") {
          while (list[i + 1]?.type === "VERTEX") vertices.push(list[++i]);
          if (list[i + 1]?.type === "SEQEND") i++;
          else {
            warn("POLYLINE\uFF1A\u7D42\u7AEF\u304C\u306A\u3044\u305F\u3081\u9664\u5916");
            continue;
          }
        }
        if (["SEQEND", "ATTDEF"].includes(e.type)) continue;
        sourceTypes[e.type] = (sourceTypes[e.type] || 0) + 1;
        try {
          const layer = get(e, 8, "0").trim(), actualLayer = layer === "0" ? inheritedLayer : layer;
          if (actualLayer.toUpperCase() === "DEFPOINTS") {
            warn("DEFPOINTS\uFF08\u5370\u5237\u3057\u306A\u3044\u5B9A\u7FA9\u70B9\uFF09\u3092\u9664\u5916");
            continue;
          }
          usedLayers.add(actualLayer);
          current = { layer: actualLayer, appearance: appearanceOf(e, inheritedAppearance) };
          if (num2(e, 67, 0) === 1 || !["MODEL", ""].includes(get(e, 410, "Model").trim().toUpperCase())) {
            warn("\u30DA\u30FC\u30D1\u30FC\u7A7A\u9593\uFF08\u30EC\u30A4\u30A2\u30A6\u30C8\uFF09\u306E\u8981\u7D20\u3092\u9664\u5916");
            continue;
          }
          if (!includeHidden && (num2(e, 60, 0) === 1 || layers.get(actualLayer.toUpperCase()) || e.type === "ATTRIB" && num2(e, 70, 0) & 1)) {
            warn("\u975E\u8868\u793A\u30FB\u30D5\u30EA\u30FC\u30BA\u8981\u7D20\u3092\u9664\u5916");
            continue;
          }
          if (num2(e, 39, 0) !== 0) warn("\u539A\u307F\u3092\u9664\u53BB\u3057\u30662D\u3068\u3057\u3066\u53D6\u308A\u8FBC\u307F");
          if (e.type === "INSERT") {
            const name = get(e, 2, "").trim(), b = blocks.get(name.toUpperCase());
            if (!b || b.xref) throw Error("\u30D6\u30ED\u30C3\u30AF\u5B9A\u7FA9\u306A\u3057\uFF0F\u5916\u90E8\u53C2\u7167\u306F\u672A\u5BFE\u5FDC");
            if (stack.includes(name.toUpperCase()) || stack.length >= 16) throw Error("\u5FAA\u74B0\u30FB\u6DF1\u3059\u304E\u308B\u30D6\u30ED\u30C3\u30AF\u53C2\u7167");
            const sx = num2(e, 41, 1), sy = num2(e, 42, 1), a = num2(e, 50, 0) * DEG, c = Math.cos(a), s = Math.sin(a), rows = num2(e, 71, 1), cols = num2(e, 70, 1);
            if (!sx || !sy || !Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1 || rows * cols > 2e4) throw Error("\u30D6\u30ED\u30C3\u30AF\u500D\u7387\u30FB\u914D\u5217\u6570\u304C\u4E0D\u6B63");
            if (num2(e, 30, 0) !== 0) warn("Z\u4F4D\u7F6E\u3092XY\u5E73\u9762\u3078\u6295\u5F71");
            const parent = ocs(e, m);
            for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
              const dx = col * num2(e, 44, 0), dy = row * num2(e, 45, 0), x = num2(e, 10), y = num2(e, 20), t = [c * sx, s * sx, -s * sy, c * sy, x + c * dx - s * dy - c * sx * b.x + s * sy * b.y, y + s * dx + c * dy - s * sx * b.x - c * sy * b.y];
              walk(b.records, mul(parent, t), [...stack, name.toUpperCase()], actualLayer, current.appearance);
            }
            continue;
          }
          if (e.type === "LINE") {
            if (Math.abs(num2(e, 30, 0) - num2(e, 31, 0)) > 1e-8) throw Error("\u50BE\u3044\u305F3D\u7DDA\u5206\u306F\u672A\u5BFE\u5FDC");
            if (num2(e, 30, 0) !== 0) warn("Z\u4F4D\u7F6E\u3092XY\u5E73\u9762\u3078\u6295\u5F71");
            line(m, { x: num2(e, 10), y: num2(e, 20) }, { x: num2(e, 11), y: num2(e, 21) });
            continue;
          }
          if (["CIRCLE", "ARC"].includes(e.type)) {
            if (num2(e, 30, 0) !== 0) warn("Z\u4F4D\u7F6E\u3092XY\u5E73\u9762\u3078\u6295\u5F71");
            const mm = ocs(e, m), start2 = num2(e, 50, 0) * DEG, sweep = e.type === "ARC" ? norm5((num2(e, 51) - num2(e, 50)) * DEG) : void 0;
            curve(mm, num2(e, 10), num2(e, 20), num2(e, 40), start2, sweep);
            continue;
          }
          if (e.type === "LWPOLYLINE" || e.type === "POLYLINE") {
            const flags = num2(e, 70, 0);
            if (e.type === "POLYLINE" && flags & 126) throw Error("3D\u30FB\u30E1\u30C3\u30B7\u30E5\u30FB\u30D5\u30A3\u30C3\u30C8\u6E08\u307FPOLYLINE\u306F\u672A\u5BFE\u5FDC");
            let vs = [];
            if (e.type === "LWPOLYLINE") {
              let v = null;
              for (const [code, value] of e.g) {
                if (code === 10) {
                  v = { x: Number(value), y: NaN, bulge: 0 };
                  vs.push(v);
                } else if (v && code === 20) v.y = Number(value);
                else if (v && code === 42) v.bulge = Number(value);
              }
              if (num2(e, 90, vs.length) !== vs.length) throw Error("\u9802\u70B9\u6570\u304C\u4E0D\u4E00\u81F4");
            } else vs = vertices.map((v) => ({ x: num2(v, 10), y: num2(v, 20), bulge: num2(v, 42, 0) }));
            if (vs.some((v) => ![v.x, v.y, v.bulge].every(Number.isFinite))) throw Error("\u9802\u70B9\u5EA7\u6A19\u304C\u4E0D\u6B63");
            if (e.g.some(([c, v]) => [40, 41, 43].includes(c) && Number(v) !== 0) || vertices.some((v) => v.g.some(([c, n2]) => [40, 41].includes(c) && Number(n2) !== 0))) warn("\u30DD\u30EA\u30E9\u30A4\u30F3\u5E45\u3092\u7701\u7565\u3057\u3066\u4E2D\u5FC3\u7DDA\u3092\u53D6\u308A\u8FBC\u307F");
            if (num2(e, e.type === "LWPOLYLINE" ? 38 : 30, 0) !== 0) warn("Z\u4F4D\u7F6E\u3092XY\u5E73\u9762\u3078\u6295\u5F71");
            poly(ocs(e, m), vs, !!(flags & 1));
            continue;
          }
          if (["TEXT", "MTEXT", "ATTRIB"].includes(e.type)) {
            if (e.type !== "MTEXT" && num2(e, 71, 0) & 6) throw Error("\u53CD\u8EE2\u6587\u5B57\u306F\u672A\u5BFE\u5FDC");
            const mm = ocs(e, m), sx = Math.hypot(mm[0], mm[1]), sy = Math.hypot(mm[2], mm[3]);
            if (Math.abs(sx - sy) > 1e-8 * Math.max(sx, sy) || mm[0] * mm[3] - mm[1] * mm[2] <= 0) throw Error("\u53CD\u8EE2\u30FB\u975E\u7B49\u65B9\u500D\u7387\u306E\u6587\u5B57\u306F\u672A\u5BFE\u5FDC");
            let text2 = e.type === "MTEXT" ? e.g.filter(([c]) => c === 3 || c === 1).map(([, v2]) => v2).join("") : get(e, 1, "");
            text2 = text2.replace(/\\U\+([0-9a-f]{4})/gi, (_, h3) => String.fromCharCode(parseInt(h3, 16))).replace(/%%d/gi, "\xB0").replace(/%%p/gi, "\xB1").replace(/%%c/gi, "\u03C6").replace(/\\P/g, "\n").replace(/\\~/g, " ").replace(/\\[LlOoKk]/g, "").replace(/\\[ACFHQTW][^;]*;/gi, "").replace(/[{}]/g, "");
            if (!text2.trim()) throw Error("\u7A7A\u306E\u6587\u5B57");
            if (text2.length > 4e3 || text2.split("\n").length > 100) throw Error("\u6587\u5B57\u6570\u30FB\u884C\u6570\u304C\u4E0A\u9650\u3092\u8D85\u904E");
            if (/\\[A-Za-z]/.test(text2)) throw Error("\u672A\u5BFE\u5FDC\u306E\u6587\u5B57\u66F8\u5F0F");
            const h2 = num2(e, 40);
            if (h2 <= 0) throw Error("\u6587\u5B57\u9AD8\u3055\u304C\u4E0D\u6B63");
            let a = num2(e, 50, 0) * DEG;
            if (e.type === "MTEXT" && get(e, 11) !== void 0) a = Math.atan2(num2(e, 21, 0), num2(e, 11));
            const width2 = Math.max(...text2.split("\n").map((s) => [...s].reduce((n2, c) => n2 + (c.charCodeAt(0) < 256 ? 0.65 : 1), 0))) * h2, total = h2 * (1 + (text2.split("\n").length - 1) * 1.35);
            let x = num2(e, 10), y = num2(e, 20), dx = 0, dy = h2;
            if (e.type === "MTEXT") {
              const anchor = num2(e, 71, 1);
              if (anchor < 1 || anchor > 9) throw Error("\u6587\u5B57\u306E\u914D\u7F6E\u304C\u4E0D\u6B63");
              dx = -((anchor - 1) % 3) * width2 / 2;
              dy = Math.floor((anchor - 1) / 3) * total / 2;
            } else {
              const hAlign = num2(e, 72, 0), vAlign = num2(e, e.type === "ATTRIB" ? 74 : 73, 0);
              if (hAlign || vAlign) {
                x = num2(e, 11);
                y = num2(e, 21);
              }
              if ([3, 5].includes(hAlign)) throw Error("\u30D5\u30A3\u30C3\u30C8\u30FB\u4E21\u7AEF\u63C3\u3048\u6587\u5B57\u306F\u672A\u5BFE\u5FDC");
              dx = hAlign === 2 ? -width2 : [1, 4].includes(hAlign) ? -width2 / 2 : 0;
              dy = vAlign === 3 ? 0 : vAlign === 2 || hAlign === 4 ? h2 / 2 : h2;
            }
            const p = point(mm, x + dx * Math.cos(a) - dy * Math.sin(a), y + dx * Math.sin(a) + dy * Math.cos(a)), v = point(mm, Math.cos(a), Math.sin(a)), o = point(mm, 0, 0);
            emit({ type: "text", ...p, height: h2 * sy, rotation: Math.atan2(v.y - o.y, v.x - o.x) / DEG, text: text2 });
            warn("\u6587\u5B57\u306E\u30D5\u30A9\u30F3\u30C8\u30FB\u5E45\u30FB\u4F4D\u7F6E\u306F\u8FD1\u4F3C\uFF08\u66F8\u5F0F\u306F\u4E00\u90E8\u7701\u7565\uFF09");
            continue;
          }
          if (e.type === "POINT") {
            if (num2(e, 30, 0) !== 0) warn("Z\u4F4D\u7F6E\u3092XY\u5E73\u9762\u3078\u6295\u5F71");
            emit({ type: "point", ...point(m, num2(e, 10), num2(e, 20)) });
            continue;
          }
          if (e.type === "ELLIPSE") {
            const n230 = num2(e, 230, 1);
            if (Math.abs(num2(e, 210, 0)) > 1e-9 || Math.abs(num2(e, 220, 0)) > 1e-9 || Math.abs(Math.abs(n230) - 1) > 1e-9 || Math.abs(num2(e, 31, 0)) > 1e-9) throw Error("\u50BE\u3044\u305F\u6955\u5186\u306F\u672A\u5BFE\u5FDC");
            const cx = num2(e, 10), cy = num2(e, 20), mx = num2(e, 11), my = num2(e, 21), ratio = num2(e, 40), s0 = num2(e, 41, 0), ext = n230 < 0 ? -1 : 1;
            if (!(ratio > 0 && ratio <= 1) || Math.hypot(mx, my) < 1e-10) throw Error("\u6955\u5186\u306E\u8EF8\u304C\u4E0D\u6B63");
            const at = (t) => point(m, cx + mx * Math.cos(t) - ext * ratio * my * Math.sin(t), cy + my * Math.cos(t) + ext * ratio * mx * Math.sin(t));
            let sweep = norm5(num2(e, 42, TAU10) - s0);
            if (sweep < 1e-9) sweep = TAU10;
            const sx = Math.hypot(m[0], m[1]), sy = Math.hypot(m[2], m[3]), conformal = Math.abs(sx - sy) <= 1e-8 * Math.max(sx, sy) && Math.abs(m[0] * m[2] + m[1] * m[3]) <= 1e-8 * sx * sy;
            if (Math.abs(sweep - TAU10) < 1e-6 && conformal) {
              const c = point(m, cx, cy), a = at(0), b = at(Math.PI / 2);
              emit({ type: "ellipse", ...c, rx: Math.hypot(a.x - c.x, a.y - c.y), ry: Math.hypot(b.x - c.x, b.y - c.y), rotation: Math.atan2(a.y - c.y, a.x - c.x) });
            } else {
              const n2 = Math.max(8, Math.ceil(96 * sweep / TAU10)), vs = [];
              for (let k = 0; k <= n2; k++) vs.push(at(s0 + sweep * k / n2));
              emitPoly(vs, Math.abs(sweep - TAU10) < 1e-6);
              warn("\u90E8\u5206\u6955\u5186\uFF1A\u6298\u308C\u7DDA\u3067\u8FD1\u4F3C");
            }
            continue;
          }
          if (e.type === "SPLINE") {
            const flags = num2(e, 70, 0), deg = num2(e, 71, 3), knots = e.g.filter(([c]) => c === 40).map(([, v]) => Number(v)), weights = e.g.filter(([c]) => c === 41).map(([, v]) => Number(v));
            const pick = (cx, cy) => {
              const out = [];
              let q = null;
              for (const [c, v] of e.g) {
                if (c === cx) {
                  q = { x: Number(v), y: NaN };
                  out.push(q);
                } else if (q && c === cy) q.y = Number(v);
              }
              return out;
            };
            const ctrl = pick(10, 20), fit = pick(11, 21);
            if (e.g.some(([c, v]) => [30, 31].includes(c) && Math.abs(Number(v)) > 1e-9)) warn("Z\u4F4D\u7F6E\u3092XY\u5E73\u9762\u3078\u6295\u5F71");
            let pts;
            if (Number.isInteger(deg) && deg >= 1 && deg <= 10 && ctrl.length >= deg + 1 && knots.length === ctrl.length + deg + 1 && ctrl.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))) pts = dxfNurbs(ctrl, knots, weights.length === ctrl.length && weights.every((w) => w > 0) ? weights : null, deg, Math.min(999, Math.max(24, ctrl.length * 16)));
            else if (fit.length >= 2 && fit.every((q) => Number.isFinite(q.x) && Number.isFinite(q.y))) pts = fit;
            else throw Error("\u30B9\u30D7\u30E9\u30A4\u30F3\u306E\u5236\u5FA1\u70B9\u304C\u4E0D\u6B63");
            emitPoly(pts.map((q) => point(m, q.x, q.y)), !!(flags & 1));
            warn("\u30B9\u30D7\u30E9\u30A4\u30F3\uFF1A\u6298\u308C\u7DDA\u3067\u8FD1\u4F3C");
            continue;
          }
          if (e.type === "DIMENSION") {
            const name = get(e, 2, "").trim(), b = blocks.get(name.toUpperCase());
            if (!name || !b) throw Error("\u5BF8\u6CD5\u306E\u56F3\u5F62\u30D6\u30ED\u30C3\u30AF\u304C\u3042\u308A\u307E\u305B\u3093");
            if (stack.includes(name.toUpperCase()) || stack.length >= 16) throw Error("\u5FAA\u74B0\u30FB\u6DF1\u3059\u304E\u308B\u30D6\u30ED\u30C3\u30AF\u53C2\u7167");
            walk(b.records, mul(m, [1, 0, 0, 1, -b.x, -b.y]), [...stack, name.toUpperCase()], actualLayer, current.appearance);
            warn("\u5BF8\u6CD5\uFF1A\u7DDA\u30FB\u6587\u5B57\u306B\u5206\u89E3\u3057\u3066\u53D6\u308A\u8FBC\u307F");
            continue;
          }
          if (e.type === "SOLID" || e.type === "TRACE") {
            const mm = ocs(e, m), q = [10, 11, 13, 12].map((c) => point(mm, num2(e, c), num2(e, c + 10)));
            emitPoly(q, true);
            warn("\u5857\u308A\u3064\u3076\u3057\uFF08SOLID\uFF09\uFF1A\u8F2A\u90ED\u7DDA\u3067\u53D6\u308A\u8FBC\u307F");
            continue;
          }
          warn(e.type + "\uFF1A\u672A\u5BFE\u5FDC\u306E\u305F\u3081\u9664\u5916");
        } catch (error) {
          if (error instanceof LimitError) throw error;
          warn(e.type + "\uFF1A" + error.message);
        }
      }
    }
    walk(records(sections.get("ENTITIES")), [unitScale, 0, 0, unitScale, 0, 0]);
    const layerStyleList = [...usedLayers].map((name) => layerStyles.get(name.toUpperCase()) || { name, color: null, lineType: null, hidden: false });
    return { entities, version, unitCode, unit: unit2, sourceTypes, layers: [...usedLayers], layerStyles: layerStyleList, warnings: [...warnings].map(([message, count2]) => ({ message, count: count2 })) };
  }

