  // .sites-checkout/dist/app.mjs
  var $ = (id) => document.getElementById(id);
  var canvas = $("canvas");
  var ctx = canvas.getContext("2d");
  var selectionDrag = null;
  var layerWidgetDrag = null;
  var layerWidgetPosition = null;
  var blockEditTarget = null;
  var blockThumbnailCache = /* @__PURE__ */ new Map();
  var numericState = null;
  var affineState = null;
  var measureState = null;
  var backupStore = null;
  var DURABLE_KEYS = ["atelier-cad-recovery-v1", "atelier-cad-backup-enabled", "atelier-cad-block-library-v1"];
  var durableStorage = (() => {
    const bridge = typeof window !== "undefined" ? window.atelierDesktop?.storage : null;
    if (!bridge) return localStorage;
    const call = (r) => {
      if (!r || r.error) throw Error(r?.error || "\u4FDD\u5B58\u5148\u306B\u30A2\u30AF\u30BB\u30B9\u3067\u304D\u307E\u305B\u3093\u3002");
      return r;
    };
    const legacy = (key) => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    };
    const cache = /* @__PURE__ */ new Map();
    return {
      maxBytes: 64e6,
      getItem(key) {
        if (!DURABLE_KEYS.includes(key)) return localStorage.getItem(key);
        if (cache.has(key)) return cache.get(key);
        let value;
        try {
          value = call(bridge.get(key)).value;
          if (value === null) {
            const old = legacy(key);
            if (old !== null) {
              call(bridge.set(key, old));
              value = old;
              try {
                localStorage.removeItem(key);
              } catch {
              }
            }
          }
        } catch {
          return legacy(key);
        }
        cache.set(key, value);
        return value;
      },
      setItem(key, value) {
        if (!DURABLE_KEYS.includes(key)) return localStorage.setItem(key, value);
        value = String(value);
        call(bridge.set(key, value));
        cache.set(key, value);
      },
      removeItem(key) {
        if (!DURABLE_KEYS.includes(key)) return localStorage.removeItem(key);
        call(bridge.remove(key));
        cache.set(key, null);
      }
    };
  })();
  var filterMatches = /* @__PURE__ */ new Set();
  var activeTheme = readTheme(localStorage);
  var uiColor = (color) => themeColor(color, activeTheme);
  function displayLayerColor(layer) {
    const base = defaultLayers().find((l) => l.id === layer.id);
    return !layer.colorOverride && layer.color === base?.color ? uiColor(layer.color) : layer.color;
  }
  function applyTheme(value) {
    activeTheme = value === "dark" ? "dark" : "paper";
    document.documentElement?.setAttribute("data-theme", activeTheme);
    $("theme-select").value = activeTheme;
    try {
      localStorage.setItem(THEME_KEY, activeTheme);
    } catch {
    }
    draw();
  }
  document.documentElement?.setAttribute("data-theme", activeTheme);
  $("theme-select").value = activeTheme;
  $("theme-select").onchange = () => applyTheme($("theme-select").value);
  function newPaper() {
    let frame;
    try {
      frame = newDrawingFrame(localStorage);
    } catch {
      frame = newDrawingFrame();
    }
    return paperAtOrigin(validatePaper({ ...defaultPaper(), visible: true, frame }));
  }
  var drawing = new Drawing([], [], defaultLayers(), newPaper());
  var middleClick = null;
  var cadClipboard = null;
  var pasteState = null;
  var tool = "select";
  var selected = /* @__PURE__ */ new Set();
  var start = null;
  var pointer = null;
  var snapPoint = null;
  var pan = null;
  var space = false;
  var shift = false;
  var dirty = false;
  var saved = JSON.stringify({ entities: [], blocks: [], layers: defaultLayers(), paper: drawing.paper, palette: drawing.palette });
  var view = { x: 150, y: 350, s: 5 };
  var w = 0;
  var h = 0;
  var box = null;
  var offsetDistance = 1;
  var aidResult = null;
  var reference = null;
  var lastPixel = null;
  var anchorSource = null;
  var anchorCache = [];
  var documentName = "\u7121\u984C";
  var savedName = "\u7121\u984C";
  var pendingCloseId = null;
  var renamingTabId = null;
  var tabStructure = "";
  var documentTabs = [{ id: crypto.randomUUID(), name: savedName, drawing, view: { ...view }, saved, savedName }];
  var activeTabId = documentTabs[0].id;
  var blockState = null;
  var blockLibrary = [];
  var blockLibraryError = "";
  try {
    blockLibrary = loadBlockLibrary(durableStorage);
  } catch (err) {
    blockLibraryError = "\u5171\u901A\u30E9\u30A4\u30D6\u30E9\u30EA\u3092\u8AAD\u307F\u8FBC\u3081\u307E\u305B\u3093\u3002\u56F3\u9762\u5185\u306E\u4FDD\u5B58\u3068\u30D5\u30A1\u30A4\u30EB\u66F8\u304D\u51FA\u3057\u306F\u5229\u7528\u3067\u304D\u307E\u3059\u3002";
  }
  var stretch = null;
  var repeat = null;
  var leaderState = null;
  var dimensionDrag = null;
  var dimEditId = null;
  var constructionTools = ["guide-horizontal", "guide-vertical", "guide-angle"];
  var repeatTools = ["mirror", "rectpattern", "circlepattern"];
  var chainState = null;
  var chainMode = "baseline";
  var dimensionCenter = null;
  var dimState = { refs: [] };
  var textDefaults = { text: "", height: 3, rotation: 0, x: 0, y: 0 };
  var dimDefaults = { kind: "auto", source: "points", height: 3, precision: 2, paperSized: true, stackOn: true, spacing: 8 };
  var paperDraft = null;
  var scaleDraft = null;
  var paperViewActive = true;
  var propertiesMode = "drawing";
  var names2 = { balloon:"バルーン",basecopy:"基準点コピー","bom-place":"部品表配置", paste: "\u8CBC\u308A\u4ED8\u3051", centerline: "\u4E2D\u5FC3\u7DDA", construction: "\u88DC\u52A9\u7DDA", rotate: "\u56DE\u8EE2", scale: "\u62E1\u5927\u7E2E\u5C0F", measure: "\u8A08\u6E2C", polyline: "\u30DD\u30EA\u30E9\u30A4\u30F3", point: "\u70B9", ellipse: "\u6955\u5186", polygon: "\u30DD\u30EA\u30B4\u30F3", spline: "\u30B9\u30D7\u30E9\u30A4\u30F3", hatch: "\u30CF\u30C3\u30C1\u30F3\u30B0", chamfer: "\u9762\u53D6\u308A", fillet: "\u30D5\u30A3\u30EC\u30C3\u30C8", "paper-position": "\u7528\u7D19\u4F4D\u7F6E", "block-create": "\u30D6\u30ED\u30C3\u30AF\u4F5C\u6210", "block-insert": "\u30D6\u30ED\u30C3\u30AF\u914D\u7F6E", extend: "\u5EF6\u9577", leader: "\u6CE8\u8A18", "guide-horizontal": "\u6C34\u5E73\u88DC\u52A9\u7DDA", "guide-vertical": "\u5782\u76F4\u88DC\u52A9\u7DDA", "guide-angle": "\u89D2\u5EA6\u88DC\u52A9\u7DDA", centermark: "\u4E2D\u5FC3\u30DE\u30FC\u30AF", mirror: "\u30DF\u30E9\u30FC", rectpattern: "\u77E9\u5F62\u30D1\u30BF\u30FC\u30F3", circlepattern: "\u5186\u5F62\u30D1\u30BF\u30FC\u30F3", stretch: "\u30B9\u30C8\u30EC\u30C3\u30C1", select: "\u9078\u629E", line: "\u7DDA\u5206", rect: "\u9577\u65B9\u5F62", circle: "\u5186", move: "\u79FB\u52D5", copy: "\u8907\u5199", offset: "\u30AA\u30D5\u30BB\u30C3\u30C8", trim: "\u30C8\u30EA\u30E0", arc: "\u5186\u5F27", text: "\u6587\u5B57", dimension: "\u30B9\u30DE\u30FC\u30C8\u5BF8\u6CD5", chaindimension: "\u9023\u7D9A\u5BF8\u6CD5" };
  var world = (p) => ({ x: (p.x - view.x) / view.s, y: (view.y - p.y) / view.s });
  var screen = (p) => ({ x: p.x * view.s + view.x, y: view.y - p.y * view.s });
  var status = (t) => $("status").textContent = t;
  var round = (n2) => Number(n2.toFixed(4));
  var sketchTools = ["polyline", "arc", "point", "ellipse", "polygon", "spline", "hatch", "chamfer", "fillet"];
  var sketchState = { points: [], edges: [] };
  var vertexDrag = null;
  var hatchCache = null;
  var sketchSettings = { arcMode: "three", direction: "ccw", sides: 6, polygonMode: "inscribed", pattern: "lines", angle: 45, spacing: 3, radius: 3, chamferMode: "equal", d1: 2, d2: 2 };
  function resetSketch() {
    sketchState = { points: [], edges: [] };
    vertexDrag = null;
    $("sketch-options").hidden = true;
  }
  function sketchFields(t) {
    const v = sketchSettings;
    if (t === "arc") return choices("arcMode", "\u5186\u5F27\u306E\u6307\u5B9A", { three: "\u59CB\u70B9\u30FB\u901A\u904E\u70B9\u30FB\u7D42\u70B9", center: "\u4E2D\u5FC3\u30FB\u59CB\u70B9\u30FB\u7D42\u70B9" }, v.arcMode) + (v.arcMode === "center" ? choices("direction", "\u65B9\u5411", { ccw: "\u53CD\u6642\u8A08\u56DE\u308A", cw: "\u6642\u8A08\u56DE\u308A" }, v.direction) : "");
    if (t === "polygon") return field("sides", "\u8FBA\u6570", v.sides) + choices("polygonMode", "\u5927\u304D\u3055\u306E\u57FA\u6E96", { inscribed: "\u9802\u70B9\u307E\u3067\uFF08\u5185\u63A5\uFF09", circumscribed: "\u8FBA\u307E\u3067\uFF08\u5916\u63A5\uFF09" }, v.polygonMode);
    if (t === "hatch") return choices("pattern", "\u30D1\u30BF\u30FC\u30F3", { lines: "\u659C\u7DDA", cross: "\u4EA4\u5DEE\u7DDA", solid: "\u5857\u308A\u3064\u3076\u3057" }, v.pattern) + field("angle", "\u89D2\u5EA6 (\xB0)", v.angle) + field("spacing", "\u7DDA\u9593\u9694 (mm)", v.spacing);
    if (t === "fillet") return field("radius", "\u534A\u5F84 R (mm)", v.radius);
    if (t === "chamfer") return choices("chamferMode", "\u6307\u5B9A\u65B9\u6CD5", { equal: "\u7B49\u8DDD\u96E2", two: "2\u8DDD\u96E2" }, v.chamferMode) + field("d1", "\u8DDD\u96E21 (mm)", v.d1) + (v.chamferMode === "two" ? field("d2", "\u8DDD\u96E22 (mm)", v.d2) : "");
    return "";
  }
  function readSketchSettings(form = $("sketch-options")) {
    const next = { ...sketchSettings };
    for (const [k, v] of new FormData(form)) {
      if (!(k in next)) continue;
      next[k] = typeof next[k] === "number" ? Number(v) : v;
      if (typeof next[k] === "number" && (String(v).trim() === "" || !Number.isFinite(next[k]) || Math.abs(next[k]) > 1e7)) throw Error("\u6709\u52B9\u306A\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
    if (!Number.isInteger(next.sides) || next.sides < 3 || next.sides > 128) throw Error("\u8FBA\u6570\u306F3\u301C128\u306E\u6574\u6570\u3067\u3059\u3002");
    if (["spacing", "radius", "d1", "d2"].some((k) => next[k] <= 0)) throw Error("\u8DDD\u96E2\u30FB\u9593\u9694\u30FB\u534A\u5F84\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const changed = next.arcMode !== sketchSettings.arcMode;
    sketchSettings = next;
    if (changed) {
      sketchState.points = [];
      start = null;
    }
    return next;
  }
  function showSketchOptions(at3 = null) {
    if (!sketchTools.includes(tool)) return;
    const f = $("sketch-options");
    f.hidden = tool === "point" || tool === "ellipse";
    $("sketch-options-title").textContent = names2[tool];
    $("sketch-option-fields").innerHTML = sketchFields(tool);
    $("sketch-option-error").textContent = "";
    const path = ["polyline", "spline"].includes(tool);
    $("sketch-options-confirm").textContent = path ? "\u78BA\u5B9A" : sketchState.edges.length === 2 ? "\u5F62\u72B6\u3092\u78BA\u5B9A" : "\u8A2D\u5B9A\u3092\u9069\u7528";
    $("sketch-path-close").hidden = !path;
    if (at3) {
      f.style.left = Math.max(8, Math.min(w - 240, at3.x + 16)) + "px";
      f.style.top = Math.max(8, Math.min(h - 230, at3.y + 16)) + "px";
    } else if (sketchState.edges.length !== 2) {
      f.style.left = "12px";
      f.style.top = "12px";
    }
  }
  function sketchInstruction() {
    const n2 = sketchState.points.length;
    if (["polyline", "spline"].includes(tool)) return "\u70B9\u3092\u9806\u756A\u306B\u30AF\u30EA\u30C3\u30AF\u3002Enter\u3067\u78BA\u5B9A\u3001\u59CB\u70B9\u30AF\u30EA\u30C3\u30AF\u3067\u9589\u3058\u308B\u3002Backspace\u3067\u76F4\u524D\u306E\u70B9\u3092\u623B\u3059\u3002";
    if (tool === "point") return "\u914D\u7F6E\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u7D9A\u3051\u3066\u914D\u7F6E\u3001Esc\u3067\u7D42\u4E86\u3002";
    if (tool === "ellipse") return ["\u4E2D\u5FC3\u3092\u30AF\u30EA\u30C3\u30AF\u3002", "\u7B2C1\u8EF8\u306E\u7AEF\u3092\u30AF\u30EA\u30C3\u30AF\uFF08\u65B9\u5411\u3082\u6307\u5B9A\uFF09\u3002", "\u7B2C2\u8EF8\u306E\u5E45\u3092\u30AF\u30EA\u30C3\u30AF\u3002"][Math.min(n2, 2)];
    if (tool === "arc") return (sketchSettings.arcMode === "three" ? ["\u59CB\u70B9", "\u901A\u904E\u70B9", "\u7D42\u70B9"] : ["\u4E2D\u5FC3", "\u59CB\u70B9", "\u7D42\u70B9"])[Math.min(n2, 2)] + "\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (tool === "polygon") return n2 ? "\u5927\u304D\u3055\u30FB\u5411\u304D\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : "\u8FBA\u6570\u3068\u5185\u63A5\u30FB\u5916\u63A5\u3092\u8A2D\u5B9A\u3057\u3001\u4E2D\u5FC3\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (tool === "hatch") return sketchState.repairId ? "\u65B0\u3057\u3044\u9589\u9818\u57DF\u306E\u5185\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u5883\u754C\u3092\u518D\u6307\u5B9A\u3002" : "\u9589\u9818\u57DF\u306E\u5185\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5185\u90E8\u306E\u7A74\u306F\u9664\u5916\u3057\u307E\u3059\u3002";
    return sketchState.edges.length === 2 ? "\u6570\u5024\u3092\u5165\u529B\u3057\u3001\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3066Enter\u3067\u78BA\u5B9A\u3002" : "\u63A5\u7D9A\u3059\u308B2\u8FBA\u306E\u3001\u6B8B\u3057\u305F\u3044\u5074\u3092\u9806\u306B\u30AF\u30EA\u30C3\u30AF\u3002";
  }
  function extraPanel() {
    const e = selected.size === 1 ? drawing.entities.find((e2) => selected.has(e2.id)) : null;
    if (sketchTools.includes(tool)) {
      $("selection").textContent = "";
      $("instruction").textContent = sketchInstruction();
      const html2 = sketchFields(tool);
      $("geometry").hidden = !html2;
      $("fields").innerHTML = html2;
      $("apply").textContent = "\u8A2D\u5B9A\u3092\u9069\u7528";
      return true;
    }
    if (tool !== "select" || !e || e.block || !(extraTypes.includes(e.type) || e.type === "hatch")) return false;
    $("geometry").hidden = false;
    $("selection").textContent = names2[e.type] + "\u3092\u9078\u629E\u4E2D";
    $("apply").textContent = "\u5909\u66F4\u3092\u9069\u7528";
    let html = "";
    if (e.vertices) {
      html = choices("vertexIndex", "\u7DE8\u96C6\u3059\u308B\u9802\u70B9", Object.fromEntries(e.vertices.map((_, i) => [i, "\u9802\u70B9 " + (i + 1)])), 0) + field("vertexX", "\u9802\u70B9 X (mm)", e.vertices[0].x) + field("vertexY", "\u9802\u70B9 Y (mm)", e.vertices[0].y);
      $("instruction").textContent = "\u9802\u70B9\u306E\u30DE\u30FC\u30AF\u3092\u30C9\u30E9\u30C3\u30B0\u3001\u307E\u305F\u306F\u9802\u70B9\u756A\u53F7\u3068\u5EA7\u6A19\u3092\u6307\u5B9A\u3057\u3066\u7DE8\u96C6\u3002";
    } else if (e.type === "hatch") {
      html = choices("pattern", "\u30D1\u30BF\u30FC\u30F3", { lines: "\u659C\u7DDA", cross: "\u4EA4\u5DEE\u7DDA", solid: "\u5857\u308A\u3064\u3076\u3057" }, e.pattern) + field("angle", "\u89D2\u5EA6 (\xB0)", e.angle) + field("spacing", "\u7DDA\u9593\u9694 (mm)", e.spacing) + '<button type="button" id="hatch-repick">\u5883\u754C\u3092\u518D\u6307\u5B9A</button>';
      $("instruction").textContent = hatchLoops(e, drawing.entities).length ? e.boundaries.length ? "\u5883\u754C\u306E\u5909\u66F4\u306B\u8FFD\u5F93\u3057\u307E\u3059\u3002\u8F2A\u90ED\u3082\u4E00\u7DD2\u306B\u9078\u3076\u3068\u307E\u3068\u3081\u3066\u79FB\u52D5\u3067\u304D\u307E\u3059\u3002" : "\u72EC\u7ACB\u3057\u305F\u30CF\u30C3\u30C1\u30F3\u30B0\u3067\u3059\u3002\u300C\u5883\u754C\u3092\u518D\u6307\u5B9A\u300D\u3067\u8F2A\u90ED\u3068\u95A2\u9023\u4ED8\u3051\u3067\u304D\u307E\u3059\u3002" : "\u5883\u754C\u304C\u9589\u3058\u3066\u3044\u306A\u3044\u305F\u3081\u975E\u8868\u793A\u3067\u3059\u3002\u300C\u5883\u754C\u3092\u518D\u6307\u5B9A\u300D\u3067\u4FEE\u5FA9\u3067\u304D\u307E\u3059\u3002";
    } else {
      html = field("x", "\u4E2D\u5FC3 X (mm)", e.x) + field("y", "\u4E2D\u5FC3 Y (mm)", e.y);
      if (e.type === "ellipse") html += field("axis1", "\u7B2C1\u8EF8\u306E\u5168\u9577 (mm)", e.rx * 2) + field("axis2", "\u7B2C2\u8EF8\u306E\u5168\u9577 (mm)", e.ry * 2) + field("rotation", "\u56DE\u8EE2\u89D2 (\xB0)", e.rotation * 180 / Math.PI);
      $("instruction").textContent = "\u6570\u5024\u3092\u5909\u66F4\u3057\u3066\u9069\u7528\u3067\u304D\u307E\u3059\u3002";
    }
    $("fields").innerHTML = html;
    const repick = $("hatch-repick");
    if (repick) repick.onclick = () => {
      const id = e.id;
      setTool("hatch");
      sketchState.repairId = id;
      panel();
    };
    return true;
  }
  function applyExtraForm() {
    if (sketchTools.includes(tool)) {
      readSketchSettings($("geometry"));
      showSketchOptions();
      panel();
      draw();
      return true;
    }
    const e = selected.size === 1 ? drawing.entities.find((e2) => selected.has(e2.id)) : null;
    if (tool !== "select" || !e || !(extraTypes.includes(e.type) || e.type === "hatch")) return false;
    const v = Object.fromEntries(new FormData($("geometry"))), num3 = (k) => {
      const n2 = Number(v[k]);
      if (String(v[k] ?? "").trim() === "" || !Number.isFinite(n2)) throw Error("\u6709\u52B9\u306A\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return n2;
    };
    if (e.block) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    let next;
    if (e.vertices) {
      const i = num3("vertexIndex");
      if (!Number.isInteger(i) || !e.vertices[i]) throw Error("\u9802\u70B9\u756A\u53F7\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      next = { ...e, vertices: e.vertices.map((p, j) => j === i ? { x: num3("vertexX"), y: num3("vertexY") } : p) };
    } else if (e.type === "hatch") next = validateHatch({ ...e, pattern: v.pattern, angle: num3("angle"), spacing: num3("spacing") });
    else next = { ...e, x: num3("x"), y: num3("y"), ...e.type === "ellipse" ? { rx: num3("axis1") / 2, ry: num3("axis2") / 2, rotation: num3("rotation") * Math.PI / 180 } : {} };
    if (e.type !== "hatch") next = validateExtra(next);
    commit(drawing.entities.map((q) => q.id === e.id ? { ...e, ...next } : q));
    panel();
    return true;
  }
  function sketchCandidate(p) {
    const ps = sketchState.points, v = sketchSettings;
    if (tool === "point") return { id: crypto.randomUUID(), type: "point", ...p };
    if (tool === "polygon" && ps.length) return regularPolygon(ps[0], p, v.sides, v.polygonMode === "circumscribed");
    if (tool === "arc" && ps.length === 2) return v.arcMode === "three" ? arcThrough(ps[0], ps[1], p) : arcCenter(ps[0], ps[1], p, v.direction === "cw");
    if (tool === "ellipse" && ps.length === 2) {
      const a = ps[0], b = ps[1], rx = distance(a, b), rotation = Math.atan2(b.y - a.y, b.x - a.x), ry = Math.abs(-(p.x - a.x) * Math.sin(rotation) + (p.y - a.y) * Math.cos(rotation));
      return validateExtra({ id: crypto.randomUUID(), type: "ellipse", ...a, rx, ry, rotation });
    }
    if (["polyline", "spline"].includes(tool) && ps.length) {
      return validateExtra({ id: "sketch-preview", type: tool, vertices: [...ps, p], closed: false });
    }
    return null;
  }
  function finishSketchPath(closed = false) {
    if (!["polyline", "spline"].includes(tool)) return;
    const e = validateExtra({ id: crypto.randomUUID(), type: tool, vertices: sketchState.points, closed });
    addEntity(e);
    sketchState.points = [];
    start = null;
    clearAid();
    panel();
    draw();
  }
  function cornerEdge(p) {
    let best = null, d = 9 / view.s;
    for (const e of sceneEntities().filter((e2) => ["line", "rect", "polyline"].includes(e2.type))) for (const [index, edge] of segments(e).entries()) {
      const [a, b] = edge, n2 = hit({ type: "line", ...a, x2: b.x, y2: b.y }, p);
      if (n2 < d) {
        d = n2;
        best = { id: e.id, index, edge, p: { ...p } };
      }
    }
    if (!best) throw Error("\u7DDA\u5206\u30FB\u9577\u65B9\u5F62\u30FB\u30DD\u30EA\u30E9\u30A4\u30F3\u306E\u76F4\u7DDA\u306E\u8FBA\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    requireLayerSelection(/* @__PURE__ */ new Set([best.id]));
    if (drawing.entities.find((e) => e.id === best.id).block) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return best;
  }
  function cornerResult(second = null) {
    const edges2 = second ? [sketchState.edges[0], second] : sketchState.edges;
    if (edges2.length !== 2) return null;
    const [a, b] = edges2;
    if (a.id === b.id && a.index === b.index) throw Error("\u7570\u306A\u308B2\u8FBA\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const A = drawing.entities.find((e) => e.id === a.id), B = drawing.entities.find((e) => e.id === b.id);
    if (A === B && A.type !== "line") {
      const n2 = segments(A).length, adj = Math.abs(a.index - b.index);
      if (adj !== 1 && !((A.type === "rect" || A.closed) && adj === n2 - 1)) throw Error("\u540C\u3058\u8F2A\u90ED\u3067\u306F\u96A3\u308A\u5408\u30462\u8FBA\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
    const v = sketchSettings, r = cornerBetween(a.edge, b.edge, a.p, b.p, { kind: tool, radius: v.radius, d1: v.d1, d2: v.chamferMode === "equal" ? v.d1 : v.d2 });
    const ids = /* @__PURE__ */ new Set([a.id, b.id]);
    let replacement = [];
    for (const source of [A, ...A === B ? [] : [B]]) {
      const lines = segments(source);
      for (const [i, edge] of lines.entries()) {
        let [p, q] = edge;
        for (const [pick2, tip, keep] of [[a, r.p, r.keepA], [b, r.q, r.keepB]]) if (pick2.id === source.id && pick2.index === i) {
          if (keep === 0) q = tip;
          else p = tip;
        }
        replacement.push({ id: source.type === "line" ? source.id : crypto.randomUUID(), userLayer: userLayerId(source), appearance: { ...source.appearance }, type: "line", ...p, x2: q.x, y2: q.y });
      }
    }
    replacement.push({ ...r.connector, userLayer: userLayerId(A), appearance: { ...A.appearance } });
    return { entities: [...drawing.entities.filter((e) => !ids.has(e.id)), ...replacement], replacement };
  }
  function confirmCorner() {
    const r = cornerResult();
    if (!r) throw Error("\u5148\u306B2\u8FBA\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    commit(r.entities, names2[tool] + "\u3092\u4F5C\u6210\u3057\u307E\u3057\u305F");
    sketchState.edges = [];
    showSketchOptions();
    panel();
    draw();
  }
  function sketchClick(p) {
    if (!sketchTools.includes(tool)) return false;
    assertLayerCreation([{ type: tool === "hatch" ? "hatch" : "line", userLayer: currentUserLayer() }], drawing.layers);
    if (tool === "hatch") {
      const e = hatchAt(sceneEntities(), p, sketchSettings), repair = sketchState.repairId;
      if (repair) {
        commit(drawing.entities.map((q) => q.id === repair ? { ...e, id: repair } : q), "\u30CF\u30C3\u30C1\u30F3\u30B0\u306E\u5883\u754C\u3092\u518D\u6307\u5B9A\u3057\u307E\u3057\u305F");
        sketchState.repairId = null;
      } else addEntity(e);
      panel();
      return true;
    }
    if (["chamfer", "fillet"].includes(tool)) {
      if (sketchState.edges.length === 2) {
        status("\u6570\u5024\u3092\u78BA\u8A8D\u3057\u3066\u78BA\u5B9A\u3059\u308B\u304B\u3001Esc\u3067\u53D6\u308A\u6D88\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        return true;
      }
      const edge = cornerEdge(p);
      if (sketchState.edges.length) cornerResult(edge);
      sketchState.edges.push(edge);
      if (sketchState.edges.length === 2) {
        showSketchOptions(screen(p));
        const input = $("sketch-option-fields").querySelector("input");
        input?.focus();
        input?.select();
      }
      panel();
      draw();
      return true;
    }
    if (["polyline", "spline"].includes(tool)) {
      const ps = sketchState.points;
      if (ps.length >= 3 && distance(ps[0], p) < 10 / view.s) {
        finishSketchPath(true);
        return true;
      }
      if (ps.length && distance(ps.at(-1), p) < 1e-8) throw Error("\u7570\u306A\u308B\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      if (ps.length >= 1e3) throw Error("\u9802\u70B9\u306F1000\u70B9\u307E\u3067\u3067\u3059\u3002");
      ps.push({ ...p });
      start = p;
      panel();
      draw();
      return true;
    }
    const candidate = sketchCandidate(p);
    if (candidate) {
      addEntity(candidate);
      sketchState.points = [];
      start = null;
    } else {
      if (sketchState.points.length && distance(sketchState.points.at(-1), p) < 1e-8) throw Error("\u7570\u306A\u308B\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      sketchState.points.push({ ...p });
      start = p;
    }
    clearAid();
    panel();
    draw();
    return true;
  }
  function paintSketchPreview() {
    if (!sketchTools.includes(tool)) return;
    try {
      if (tool === "hatch" && pointer) {
        if (!hatchCache || hatchCache.entities !== drawing.entities || hatchCache.layers !== drawing.layers) hatchCache = { entities: drawing.entities, layers: drawing.layers, loops: findHatchLoops(sceneEntities()) };
        paint(hatchFromLoops(hatchCache.loops, pointer, sketchSettings), uiColor("#ffc873"), true);
      }
      if (["chamfer", "fillet"].includes(tool)) {
        const r = sketchState.edges.length === 2 ? cornerResult() : sketchState.edges.length && pointer ? cornerResult(cornerEdge(pointer)) : null;
        if (r) for (const e of r.replacement) paint(e, uiColor("#ffc873"), true);
        for (const e of sketchState.edges) {
          const [a, b] = e.edge;
          paint({ type: "line", ...a, x2: b.x, y2: b.y }, uiColor("#6ce0c6"), true);
        }
      } else if (pointer && tool !== "hatch") {
        const e = sketchCandidate(pointer);
        if (e) paint(e, uiColor("#ffc873"), true);
        else if (sketchState.points.length) paint({ type: "line", ...sketchState.points.at(-1), x2: pointer.x, y2: pointer.y }, uiColor("#ffc873"), true);
      }
      for (const p of sketchState.points) {
        const q = screen(p);
        ctx.fillStyle = uiColor("#ffc873");
        ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
      }
    } catch {
    }
  }
  function paintExtra(e, color, dash) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = layerFor(e, drawing.layers).width;
    ctx.setLineDash(dash ? [6, 5] : layerDash(layerFor(e, drawing.layers)));
    ctx.beginPath();
    if (e.type === "point") {
      const p = screen(e);
      pathLine({ x: p.x - 4, y: p.y }, { x: p.x + 4, y: p.y });
      pathLine({ x: p.x, y: p.y - 4 }, { x: p.x, y: p.y + 4 });
    } else if (e.type === "ellipse") {
      const p = screen(e);
      ctx.ellipse(p.x, p.y, e.rx * view.s, e.ry * view.s, -e.rotation, 0, Math.PI * 2);
    } else if (e.type === "spline") {
      for (const [a, b, c, d] of splineSpans(e)) {
        const p = screen(a), q = screen(b), r = screen(c), s = screen(d);
        ctx.moveTo(p.x, p.y);
        ctx.bezierCurveTo(q.x, q.y, r.x, r.y, s.x, s.y);
      }
    } else {
      const ps = extraPath(e);
      for (let i = 1; i < ps.length; i++) pathLine(screen(ps[i - 1]), screen(ps[i]));
    }
    ctx.stroke();
    if (selected.has(e.id) && !dash && !e.block) {
      ctx.setLineDash([]);
      for (const p of e.vertices || [{ x: e.x, y: e.y }]) {
        const q = screen(p);
        ctx.fillRect(q.x - 4, q.y - 4, 8, 8);
      }
    }
    ctx.restore();
  }
  function paintHatch(e, color, dash, es) {
    const loops = hatchLoops(e, es);
    if (!loops.length) return;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = layerFor(e, drawing.layers).width;
    ctx.setLineDash([]);
    ctx.beginPath();
    for (const l of loops) {
      l.forEach((p, i) => {
        const q = screen(p);
        if (i) ctx.lineTo(q.x, q.y);
        else ctx.moveTo(q.x, q.y);
      });
      ctx.closePath();
    }
    if (e.pattern === "solid") {
      ctx.globalAlpha = dash ? 0.2 : 0.45;
      ctx.fill("evenodd");
    } else {
      ctx.clip("evenodd");
      const corners = [world({ x: 0, y: 0 }), world({ x: w, y: 0 }), world({ x: w, y: h }), world({ x: 0, y: h })];
      for (const angle2 of e.pattern === "cross" ? [e.angle, e.angle + 90] : [e.angle]) {
        const a = angle2 * Math.PI / 180, u = { x: Math.cos(a), y: Math.sin(a) }, n2 = { x: -u.y, y: u.x }, xs = corners.map((p) => p.x * u.x + p.y * u.y), ys = corners.map((p) => p.x * n2.x + p.y * n2.y), lo = Math.min(...xs), hi = Math.max(...xs), min = Math.min(...ys), max = Math.max(...ys), step = e.spacing * Math.max(1, Math.ceil(3 / (e.spacing * view.s)), Math.ceil((max - min) / e.spacing / 2e3));
        ctx.beginPath();
        for (let y = Math.ceil(min / step) * step; y <= max; y += step) pathLine(screen({ x: u.x * lo + n2.x * y, y: u.y * lo + n2.y * y }), screen({ x: u.x * hi + n2.x * y, y: u.y * hi + n2.y * y }));
        ctx.stroke();
      }
    }
    ctx.restore();
    if (selected.has(e.id)) {
      ctx.save();
      ctx.strokeStyle = uiColor("#66e0c4");
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (const l of loops) for (let i = 1; i < l.length; i++) pathLine(screen(l[i - 1]), screen(l[i]));
      ctx.stroke();
      ctx.restore();
    }
  }
  function beginVertexDrag040(p, pointerId) {
    if (tool !== "select" || selected.size !== 1) return false;
    const e = drawing.entities.find((e2) => selected.has(e2.id));
    if (!e?.vertices || e.block) return false;
    let index = e.vertices.findIndex((q) => distance(screen(q), p) < 8);
    if (index < 0) return false;
    try {
      requireLayerSelection();
      vertexDrag = { original: e, index, preview: null };
      canvas.setPointerCapture(pointerId);
      return true;
    } catch (err) {
      status(err.message);
      return true;
    }
  }
  function moveVertexDrag040(p) {
    if (!vertexDrag) return;
    const q = snapped(world(p));
    vertexDrag.preview = { ...vertexDrag.original, vertices: vertexDrag.original.vertices.map((v, i) => i === vertexDrag.index ? q : v) };
    draw();
  }
  function finishVertexDrag040(p) {
    if (!vertexDrag) return;
    moveVertexDrag(p);
    const state = vertexDrag;
    vertexDrag = null;
    try {
      const next = validateExtra(state.preview);
      commit(drawing.entities.map((e) => e.id === next.id ? next : e), "\u9802\u70B9\u3092\u79FB\u52D5\u3057\u307E\u3057\u305F");
      panel();
    } catch (err) {
      status(err.message);
      draw();
    }
  }
  $("sketch-options").onsubmit = (e) => {
    e.preventDefault();
    try {
      readSketchSettings();
      if (["polyline", "spline"].includes(tool)) finishSketchPath();
      else if (["chamfer", "fillet"].includes(tool) && sketchState.edges.length === 2) confirmCorner();
      else {
        showSketchOptions();
        panel();
        draw();
      }
      canvas.focus();
    } catch (err) {
      $("sketch-option-error").textContent = err.message;
    }
  };
  $("sketch-options").addEventListener("input", () => {
    try {
      readSketchSettings();
      $("sketch-option-error").textContent = "";
      draw();
    } catch (err) {
      $("sketch-option-error").textContent = err.message;
    }
  });
  $("sketch-options").addEventListener("change", () => {
    try {
      readSketchSettings();
      showSketchOptions();
      panel();
      draw();
    } catch (err) {
      $("sketch-option-error").textContent = err.message;
    }
  });
  $("sketch-options-close").onclick = () => setTool("select");
  $("sketch-path-close").onclick = () => safeAction(() => finishSketchPath(true));
  function layoutRibbon() {
    for (const id of ["menu-sketch", "menu-favorites", "menu-layout", "menu-output", "menu-settings"]) {
      const el = $(id);
      if (el.hidden || !el.querySelectorAll) continue;
      const groups = [...el.querySelectorAll(".sketch-group")].filter((g) => getComputedStyle(g).display !== "none");
      const width2 = groups.reduce((s, g) => {
        const n2 = [...g.querySelectorAll(".tool-tile")].filter((t) => getComputedStyle(t).display !== "none").length;
        return s + (n2 ? n2 * 51.2 + Math.max(0, n2 - 1) * 6.4 + 20 : Math.max(144, g.scrollWidth || 0));
      }, 0) + 19.2;
      const room = id === "menu-sketch" && window.innerWidth > 720 ? $("sketch-workbench").clientWidth - 280 : el.clientWidth;
      el.classList.toggle("two-rows", width2 > room || el.classList.contains("simple56"));
    }
    requestAnimationFrame(() => window.refreshRibbonScroll56?.());
  }
  function update() {
    productUI?.refresh();renderLayerWidget();
    renderAppearanceControls();
    renderObjectProperties();
    refreshPaperUI();
    renderLayerPanel();
    dirty = drawingSnapshot() !== saved || documentName !== savedName;
    renderDocumentTabs();
    const guideCount = drawing.entities.filter((e) => e.type === "construction").length;
    $("count").textContent = drawing.entities.length - guideCount + " \u8981\u7D20" + (drawing.entities.some((e) => e.type === "hatch" && !hatchLoops(e, drawing.entities).length) ? " / \u30CF\u30C3\u30C1\u5883\u754C\u3092\u518D\u6307\u5B9A" : "") + (guideCount ? " / " + guideCount + " \u88DC\u52A9\u7DDA" : "");
    $("clear-construction").disabled = !guideCount;
    $("undo").disabled = !drawing.past.length;
    $("redo").disabled = !drawing.future.length;
    $("delete").disabled = !selected.size;
    $("zoom").textContent = Math.round(view.s / 5 * 100) + "%";
    draw();
  }
  function captureWorkspace() {
    return { view: { ...view, width: w, height: h }, paperViewActive, currentLayer: drawing.currentLayer || "standard", creationAppearance: drawing.creationAppearance || {}, snaps: { ...aidSettings(), ortho: $("ortho").checked }, dimensions: { ...dimDefaults }, text: { ...textDefaults }, sketch: { ...sketchSettings }, offsetDistance, chainMode, centerOverrun };
  }
  function restoreWorkspace(settings) {
    centerOverrun=settings?.centerOverrun??2;if (!settings) return;
    const a = settings.snaps;
    if (a) {
      for (const k of aidKeys) if (a[k] !== void 0) $("snap-" + k).checked = a[k];
      for (const [key, id] of [["ortho", "ortho"], ["angle", "angle-lock"], ["grid", "grid-snap"]]) if (a[key] !== void 0) $(id).checked = a[key];
      if (a.angleStep !== void 0) $("angle-step").value = String(a.angleStep);
      if (a.spacing !== void 0) $("spacing").value = String(a.spacing);
    }
    if (settings.dimensions) dimDefaults = { ...dimDefaults, ...settings.dimensions };
    if (settings.text) textDefaults = { ...textDefaults, ...settings.text };
    if (settings.sketch) sketchSettings = { ...sketchSettings, ...settings.sketch };
    if (settings.offsetDistance !== void 0) offsetDistance = settings.offsetDistance;
    if (settings.chainMode) chainMode = settings.chainMode;
  }
  function captureTab() {
    if(editStack.length)return;const tab = documentTabs.find((t) => t.id === activeTabId);
    if (tab) Object.assign(tab, { name: documentName, drawing, view: { ...view }, paperViewActive, workspace: captureWorkspace(), saved, savedName });
  }
  function tabSnapshot(tab) {
    return JSON.stringify({ entities: tab.drawing.entities, blocks: tab.drawing.blocks, layers: tab.drawing.layers, paper: tab.drawing.paper, palette: tab.drawing.palette });
  }
  function tabDirty(tab) {
    return tabSnapshot(tab) !== tab.saved || tab.name !== tab.savedName;
  }
  function renderDocumentTabs() {
    captureTab();
    const structure = documentTabs.map((t) => t.id).join("|");
    if (structure !== tabStructure) {
      tabStructure = structure;
      $("document-tabs").innerHTML = documentTabs.map((t) => `<span class="document-tab" id="doc-shell-${t.id}"><button type="button" role="tab" id="doc-tab-${t.id}" data-document="${t.id}" aria-controls="cad-workspace"><span class="tab-name" id="doc-label-${t.id}"></span><span class="tab-dirty" id="doc-dirty-${t.id}" aria-label="\u672A\u4FDD\u5B58" hidden>\u25CF</span></button><input class="tab-rename" id="doc-rename-${t.id}" aria-label="\u56F3\u9762\u540D\u3092\u5909\u66F4" maxlength="80" hidden><button type="button" class="document-close" id="doc-close-${t.id}" data-close-document="${t.id}">\xD7</button></span>`).join("");
    }
    for (const t of documentTabs) {
      const active = t.id === activeTabId, editing = t.id === renamingTabId, button = $("doc-tab-" + t.id);
      $("doc-shell-" + t.id).classList?.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      button.hidden = editing;
      button.title = (t.name || "\u7121\u984C") + (tabDirty(t) ? "\uFF08\u672A\u4FDD\u5B58\uFF09" : "") + " \u2014 \u30C0\u30D6\u30EB\u30AF\u30EA\u30C3\u30AF\u307E\u305F\u306FF2\u3067\u540D\u524D\u5909\u66F4";
      $("doc-label-" + t.id).textContent = t.name || "\u7121\u984C";
      $("doc-dirty-" + t.id).hidden = !tabDirty(t);
      $("doc-rename-" + t.id).hidden = !editing;
      $("doc-close-" + t.id).setAttribute("aria-label", (t.name || "\u7121\u984C") + "\u3092\u9589\u3058\u308B");
    }
  }
  function beginTabRename(id = activeTabId) {
    if (renamingTabId) finishTabRename();
    const tab = documentTabs.find((t) => t.id === id);
    if (!tab) return;
    switchDocument(id);
    renamingTabId = id;
    renderDocumentTabs();
    const input = $("doc-rename-" + id);
    input.value = tab.name;
    input.onblur = () => finishTabRename();
    input.onkeydown = (e) => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        finishTabRename(e.key === "Escape");
        $("doc-tab-" + id)?.focus();
      }
    };
    input.focus();
    input.select();
    input.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }
  function finishTabRename(cancel = false) {
    const id = renamingTabId;
    if (!id) return;
    const input = $("doc-rename-" + id), tab = documentTabs.find((t) => t.id === id);
    renamingTabId = null;
    input.onblur = null;
    if (tab && !cancel) {
      tab.name = input.value.trim().slice(0, 80) || "\u7121\u984C";
      if (id === activeTabId) documentName = tab.name;
    }
    update();
  }
  function switchDocument(id, { capture = true } = {}) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    deletingLayer = null;
    $("layer-delete-form").hidden = true;
    if (renamingTabId) finishTabRename();
    if (id === activeTabId) return;
    const tab = documentTabs.find((t) => t.id === id);
    if (!tab) return;
    if (capture) captureTab();
    closePaperSettings();
    closeScalePopup();
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    blockState = null;
    box = null;
    pan = null;
    space = false;
    shift = false;
    selected = /* @__PURE__ */ new Set();
    start = null;
    pointer = null;
    lastPixel = null;
    anchorSource = null;
    anchorCache = [];
    activeTabId = id;
    drawing = tab.drawing;
    view = { ...tab.view };
    paperViewActive = tab.paperViewActive ?? false;
    saved = tab.saved;
    savedName = tab.savedName;
    documentName = tab.name;
    restoreWorkspace(tab.workspace);
    clearAid();
    setTool("select");
    canvas.focus();
    $("doc-tab-" + id)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    status("\u56F3\u9762\u3092\u5207\u308A\u66FF\u3048\u307E\u3057\u305F");
  }
  function addDocument(loaded = null, name = null) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    if (renamingTabId) finishTabRename();
    captureTab();
    const doc = loaded ? new Drawing(loaded.entities, loaded.blocks, loaded.layers, loaded.paper, loaded.palette) : new Drawing([], [], defaultLayers(), newPaper()), label = name?.trim().slice(0, 80) || "\u7121\u984C", tab = { id: crypto.randomUUID(), name: label, drawing: doc, view: { x: w * 0.3, y: h * 0.7, s: 5 }, saved: "", savedName: label };
    const ws = loaded?.workspace;
    if (ws) {
      tab.workspace = ws;
      doc.currentLayer = ws.currentLayer || "standard";
      doc.creationAppearance = ws.creationAppearance || {};
      tab.paperViewActive = ws.paperViewActive ?? false;
      if (ws.view) {
        tab.view = { x: ws.view.x + (w - (ws.view.width ?? w)) / 2, y: ws.view.y + (h - (ws.view.height ?? h)) / 2, s: ws.view.s };
      }
    }
    tab.saved = tabSnapshot(tab);
    documentTabs.push(tab);
    switchDocument(tab.id);
    if (ws?.view) update();
    else if (loaded) fit();
    else fitPaperView();
    captureTab();
    return tab.id;
  }
  function downloadDocument(tab,saveAs=false){const data=nativeFile(tab.drawing,tab.name,tab.workspace||{}),text=JSON.stringify(data,null,2);if(window.atelierDesktop){const result=window.atelierDesktop.save({text,name:tab.name,token:tab.fileToken,saveAs});if(result.error)throw Error(result.error);if(result.canceled)return false;tab.fileToken=result.token;}else{const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob);try{const a=document.createElement('a');a.href=url;a.download=(tab.name.replace(/[\\/:*?"<>|]/g,'_')||'drawing')+'.atelier';a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}tab.saved=tabSnapshot(tab);tab.savedName=tab.name;if(tab.id===activeTabId){saved=tab.saved;savedName=tab.savedName;}return true;}
  function saveActiveDocument(saveAs=false) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    try {
      if (renamingTabId) finishTabRename();
      captureTab();
      const ok=downloadDocument(documentTabs.find((t) => t.id === activeTabId),saveAs===true);
      update();
      status(ok?"図面を保存しました":"保存を取り消しました");
    } catch (err) {
      status(ok?"図面を保存しました":"保存を取り消しました");
    }
  }
  function removeDocumentTab(id) {
    const index = documentTabs.findIndex((t) => t.id === id);
    if (index < 0) return;
    captureTab();
    documentTabs.splice(index, 1);
    if (id === activeTabId) {
      if (!documentTabs.length) {
        activeTabId = null;
        addDocument();
      } else switchDocument(documentTabs[Math.min(index, documentTabs.length - 1)].id, { capture: false });
    } else renderDocumentTabs();
  }
  function requestCloseDocument(id) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    if (renamingTabId) finishTabRename();
    captureTab();
    const tab = documentTabs.find((t) => t.id === id);
    if (!tab) return;
    if (!tabDirty(tab)) {
      removeDocumentTab(id);
      return;
    }
    pendingCloseId = id;
    $("close-document-message").textContent = "\u300C" + (tab.name || "\u7121\u984C\u306E\u56F3\u9762") + "\u300D\u306B\u672A\u4FDD\u5B58\u306E\u5909\u66F4\u304C\u3042\u308A\u307E\u3059\u3002";
    $("close-document-error").textContent = "";
    $("close-document-dialog").showModal();
    $("close-document-cancel").focus();
  }
  function resolveCloseDocument(action) {
    const id = pendingCloseId;
    if (!id) return;
    try {
      if (action === "save") {
        captureTab();
        const tab = documentTabs.find((t) => t.id === id);
        if (tab) downloadDocument(tab);
      }
      pendingCloseId = null;
      $("close-document-dialog").close();
      if (action !== "cancel") removeDocumentTab(id);
      else $("doc-tab-" + activeTabId)?.focus();
    } catch (err) {
      $("close-document-error").textContent = "\u4FDD\u5B58\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002\u30BF\u30D6\u306F\u9589\u3058\u3066\u3044\u307E\u305B\u3093\u3002" + err.message;
    }
  }
  function paperContentBounds() {
    let b = null;
    for (const e of sceneEntities()) {
      if (e.type === "construction") continue;
      for (const p of points(e, drawing.entities)) {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        if (!b) b = { minX: p.x, maxX: p.x, minY: p.y, maxY: p.y };
        else {
          b.minX = Math.min(b.minX, p.x);
          b.maxX = Math.max(b.maxX, p.x);
          b.minY = Math.min(b.minY, p.y);
          b.maxY = Math.max(b.maxY, p.y);
        }
      }
    }
    return b;
  }
  function refreshPaperUI() {
    const p = drawing.paper;
    $("paper-size-status").textContent = paperLabel(p);
    $("paper-scale-status").textContent = scaleLabel(p.scale);
    $("paper-size-status").title = "\u7528\u7D19\u8A2D\u5B9A\u3092\u958B\u304F\uFF1A" + p.width + " \xD7 " + p.height + " mm";
    $("paper-scale-status").title = "\u5370\u5237\u7E2E\u5C3A\u3092\u5909\u66F4\uFF08\u753B\u9762\u306E\u30BA\u30FC\u30E0\u3068\u306F\u5225\uFF09";
    $("layout-border").setAttribute("aria-pressed", String(p.frame.template !== "none" && p.frame.borderVisible !== false));
    $("layout-title").setAttribute("aria-pressed", String(!["none", "border"].includes(p.frame.template) && p.frame.titleVisible !== false));
    const b = paperContentBounds();
    $("paper-fit-status").textContent = (p.visible || p.frame.template !== "none") && !fitsPaper(p, b) ? "\u4F5C\u56F3\u7BC4\u56F2\u5916\u3042\u308A" : "";
  }
  function applyPaper(p) {
    p = validatePaper(p);
    if (JSON.stringify(p) !== JSON.stringify(drawing.paper)) drawing.commit(rescaleDimensions(drawing.entities, p.scale), drawing.blocks, drawing.layers, p);
    update();
    status("\u7528\u7D19\u8A2D\u5B9A\u3092\u5909\u66F4\u3057\u307E\u3057\u305F\u3002\u56F3\u5F62\u306E\u5B9F\u5BF8\u306F\u5909\u308F\u308A\u307E\u305B\u3093\u3002");
  }
  function paintFrame() {
    let p = paperDraft || scaleDraft || drawing.paper;
    if (tool === "paper-position" && pointer) p = { ...p, x: pointer.x, y: pointer.y };
    const layout = frameLayout(p);
    if (!layout.lines.length && !layout.cells.length) return;
    const f = p.frame, factor = view.s / p.scale, r = paperRect(p), pt = (x, y) => screen({ x: r.minX + x / p.scale, y: r.minY + y / p.scale });
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = Math.max(0.5, f.lineWidth * factor);
    ctx.strokeStyle = activeTheme === "paper" ? "#BDB6AB" : "#3A4656";
    ctx.fillStyle = activeTheme === "paper" ? "#FFFFFF" : "#11171E";
    for (const c of layout.cells) {
      const a = pt(c.x, c.y + c.height);
      ctx.fillRect(a.x, a.y, c.width * factor, c.height * factor);
    }
    ctx.beginPath();
    for (const [x, y, x2, y2] of layout.lines) pathLine(pt(x, y), pt(x2, y2));
    ctx.stroke();
    for (const c of layout.circles || []) {
      const q = pt(c.x, c.y);
      ctx.beginPath();
      ctx.arc(q.x, q.y, c.r * factor, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.textBaseline = "top";
    ctx.fillStyle = uiColor("#e0e7ef");
    for (const t of frameTextItems(p, documentName)) {
      const q = pt(t.x, t.y), available = t.maxWidth * factor, font = t.height * factor;
      ctx.textAlign = t.align;
      ctx.font = `${font}px sans-serif`;
      const measured = ctx.measureText(t.text).width;
      ctx.font = `${Math.min(font, measured > available ? font * available / measured : font)}px sans-serif`;
      ctx.fillText(t.text, q.x, q.y, available);
    }
    ctx.restore();
  }
  function paintPaper() {
    let p = paperDraft || scaleDraft || drawing.paper;
    if (tool === "paper-position" && pointer) p = { ...p, x: pointer.x, y: pointer.y, visible: true };
    ctx.save();
    ctx.fillStyle = activeTheme === "paper" ? "#E9E6DF" : "#0A0E12";
    ctx.fillRect(0, 0, w, h);
    if (p.visible) {
      const r = paperRect(p), a = screen({ x: r.minX, y: r.maxY }), ww = p.width / p.scale * view.s, hh = p.height / p.scale * view.s;
      ctx.fillStyle = activeTheme === "paper" ? "#FFFFFF" : "#11171E";
      ctx.fillRect(a.x, a.y, ww, hh);
      ctx.lineWidth = 1;
      ctx.strokeStyle = activeTheme === "paper" ? "#D6D1C8" : "#2B3542";
      ctx.strokeRect(a.x, a.y, ww, hh);
    }
    ctx.restore();
  }
  function paintOrigin() {
    const o = screen({ x: 0, y: 0 });
    if (o.x < 0 || o.y < 0 || o.x > w || o.y > h) return;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.font = "bold 12px sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    for (const [dx, dy, label, color] of [[48, 0, "X", uiColor("#66e0c4")], [0, -48, "Y", uiColor("#7ca9b8")]]) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.beginPath();
      pathLine(o, { x: o.x + dx, y: o.y + dy });
      ctx.stroke();
      const x = o.x + dx, y = o.y + dy;
      ctx.beginPath();
      ctx.moveTo(x, y);
      if (dx) {
        ctx.lineTo(x - 7, y - 3.5);
        ctx.lineTo(x - 7, y + 3.5);
      } else {
        ctx.lineTo(x - 3.5, y + 7);
        ctx.lineTo(x + 3.5, y + 7);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillText(label, x + (dx ? 5 : 7), y + (dx ? -8 : -2));
    }
    ctx.strokeStyle = uiColor("#5e7288");
    ctx.beginPath();
    ctx.arc(o.x, o.y, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = uiColor("#5e7288");
    ctx.fillText("0", o.x - 12, o.y + 12);
    ctx.restore();
  }
  function fitPaperView(p = drawing.paper) {
    paperViewActive = true;
    if (w <= 0 || h <= 0) return;
    const r = paperRect(p);
    view.s = Math.max(1e-5, Math.min(500, Math.min(Math.max(40, w - 80) / (r.maxX - r.minX), Math.max(40, h - 80) / (r.maxY - r.minY))));
    view.x = w / 2 - p.x * view.s;
    view.y = h / 2 + p.y * view.s;
    update();
  }
  function refreshFrameFields(p) {
    const keys = p.frame.template === "wide" ? ["company", "number", "title", "date", "finish", "material", "thickness", "sales", "approval", "check", "author"] : p.frame.template === "mechanical" ? ["title", "number", "revision", "material", "quantity", "author", "date"] : p.frame.template === "simple" ? ["title", "number", "date"] : [];
    for (const k of Object.keys(FRAME_FIELDS)) $("frame-field-" + k).hidden = !keys.includes(k);
    $("frame-width-label").hidden = ["none", "border"].includes(p.frame.template);
  }
  function selectPaperPane(mode) {
    const title = mode === "title";
    $("paper-pane").hidden = title;
    $("title-pane").hidden = !title;
    $("paper-pane-tab").setAttribute("aria-pressed", String(!title));
    $("title-pane-tab").setAttribute("aria-pressed", String(title));
  }
  function fillPaperSettings(p) {
    refreshFrameFields(p);
    $("frame-layout-note").textContent = frameLayout(p).compact ? "\u5C0F\u3055\u3044\u7528\u7D19\u5411\u3051\u306E\u30B3\u30F3\u30D1\u30AF\u30C8\u914D\u7F6E\u3092\u4F7F\u7528\u3057\u307E\u3059\u3002" : "\u8868\u984C\u6B04\u306F\u56F3\u67A0\u306E\u53F3\u4E0B\u306B\u914D\u7F6E\u3057\u307E\u3059\u3002\u7E2E\u5C3A\u306F\u81EA\u52D5\u8868\u793A\u3067\u3059\u3002";
    $("frame-template").value = p.frame.template;
    $("frame-line-width").value = p.frame.lineWidth;
    $("frame-text-height").value = p.frame.textHeight;
    $("frame-width").value = p.frame.width;
    for (const k of Object.keys(FRAME_FIELDS)) $("frame-" + k).value = p.frame.fields[k];
    $("paper-size").value = p.size;
    $("paper-orientation").value = p.orientation;
    $("paper-width").value = p.width;
    $("paper-height").value = p.height;
    $("paper-scale").value = scaleLabel(p.scale);
    $("frame-border-visible").checked = p.frame.borderVisible !== false && p.frame.template !== "none";
    $("frame-title-visible").checked = p.frame.titleVisible !== false && !["none", "border"].includes(p.frame.template);
    for (const k of ["top", "right", "bottom", "left"]) $("paper-margin-" + k).value = p.margins[k];
    $("paper-width").disabled = $("paper-height").disabled = p.size !== "custom";
    $("paper-error").textContent = "";
  }
  function readPaperSettings() {
    for (const id of ["paper-width", "paper-height", ...["top", "right", "bottom", "left"].map((k) => "paper-margin-" + k)]) if (String($(id).value).trim() === "") throw Error("\u7528\u7D19\u5BF8\u6CD5\u30FB\u4F59\u767D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    let template = $("frame-template").value;
    const templateChanged = template !== paperDraft.frame.template;
    if (template === paperDraft.frame.template && (template === "none" && ($("frame-border-visible").checked || $("frame-title-visible").checked) || template === "border" && $("frame-title-visible").checked)) {
      template = "wide";
      $("frame-template").value = template;
    }
    const p = validatePaper({ ...paperDraft, frame: { template, borderVisible: templateChanged ? true : $("frame-border-visible").checked, titleVisible: templateChanged ? true : $("frame-title-visible").checked, lineWidth: Number($("frame-line-width").value), textHeight: Number($("frame-text-height").value), width: Number($("frame-width").value), fields: Object.fromEntries(Object.keys(FRAME_FIELDS).map((k) => [k, $("frame-" + k).value])) }, size: $("paper-size").value, orientation: $("paper-orientation").value, width: Number($("paper-width").value), height: Number($("paper-height").value), scale: $("paper-scale").value === scaleLabel(paperDraft.scale) ? paperDraft.scale : parseScale($("paper-scale").value), visible: true, margins: Object.fromEntries(["top", "right", "bottom", "left"].map((k) => [k, Number($("paper-margin-" + k).value)])) });
    return p;
  }
  function previewPaperSettings() {
    try {
      const p = readPaperSettings();
      paperDraft = p;
      $("frame-border-visible").checked = p.frame.borderVisible && p.frame.template !== "none";
      $("frame-title-visible").checked = p.frame.titleVisible && !["none", "border"].includes(p.frame.template);
      refreshFrameFields(p);
      $("frame-layout-note").textContent = frameLayout(p).compact ? "\u5C0F\u3055\u3044\u7528\u7D19\u5411\u3051\u306E\u30B3\u30F3\u30D1\u30AF\u30C8\u914D\u7F6E\u3092\u4F7F\u7528\u3057\u307E\u3059\u3002" : "\u8868\u984C\u6B04\u306F\u56F3\u67A0\u306E\u53F3\u4E0B\u306B\u914D\u7F6E\u3057\u307E\u3059\u3002\u7E2E\u5C3A\u306F\u81EA\u52D5\u8868\u793A\u3067\u3059\u3002";
      $("paper-error").textContent = "";
      $("paper-width").disabled = $("paper-height").disabled = p.size !== "custom";
      if (p.size !== "custom") {
        $("paper-width").value = p.width;
        $("paper-height").value = p.height;
      }
      draw();
      return p;
    } catch (e) {
      $("paper-error").textContent = e.message;
      return null;
    }
  }
  function openPaperSettings(mode = "paper") {
    closeScalePopup();
    setTool("select");
    toggleProperties(false);
    toggleAids(false);
    showLayers(false);
    $("block-panel").hidden = true;
    paperDraft = structuredClone(drawing.paper);
    fillPaperSettings(paperDraft);
    selectPaperPane(mode);
    $("paper-dialog").hidden = false;
    $("toggle-paper").setAttribute("aria-expanded", "true");
    $("paper-size-status").setAttribute("aria-expanded", "true");
    $(mode === "title" ? "frame-company" : "paper-size").focus();
  }
  function closePaperSettings() {
    if(productUI?.pinned('paper-dialog'))return;paperDraft = null;
    $("paper-dialog").hidden = true;
    $("toggle-paper").setAttribute("aria-expanded", "false");
    $("paper-size-status").setAttribute("aria-expanded", "false");
  }
  function finishPaperSettings(position = false) {
    const p = previewPaperSettings();
    if (!p) return;
    closePaperSettings();
    applyPaper(p);
    if (position) {
      setTool("paper-position");
      canvas.focus();
    } else $("paper-size-status").focus();
  }
  function autoPaper(mode, from = "drawing") {
    try {
      const p = from === "settings" ? readPaperSettings() : from === "scale" ? { ...drawing.paper, scale: parseScale($("quick-scale").value) } : drawing.paper, b = paperContentBounds(), next = mode === "center" ? centerPaper(p, b) : fitPaperToBounds(p, b, mode === "standard");
      if (from === "settings") {
        paperDraft = next;
        fillPaperSettings(next);
        draw();
      } else if (from === "scale") {
        scaleDraft = next;
        $("quick-scale").value = scaleLabel(next.scale);
        $("scale-error").textContent = "";
        draw();
      } else {
        applyPaper(next);
        fitPaperView(next);
      }
    } catch (e) {
      if (from === "settings") $("paper-error").textContent = e.message;
      else if (from === "scale") $("scale-error").textContent = e.message;
      else status(e.message);
    }
  }
  function closeScalePopup() {
    scaleDraft = null;
    $("scale-popup").hidden = true;
    $("paper-scale-status").setAttribute("aria-expanded", "false");
  }
  function openScalePopup() {
    if (!$("scale-popup").hidden) {
      closeScalePopup();
      draw();
      return;
    }
    setTool("select");
    scaleDraft = structuredClone(drawing.paper);
    $("quick-scale").value = scaleLabel(drawing.paper.scale);
    $("scale-error").textContent = "";
    $("scale-popup").hidden = false;
    $("paper-scale-status").setAttribute("aria-expanded", "true");
    $("quick-scale").focus();
    $("quick-scale").select();
  }
  function previewScale() {
    try {
      scaleDraft = { ...scaleDraft || drawing.paper, scale: scaleDraft && $("quick-scale").value === scaleLabel(scaleDraft.scale) ? scaleDraft.scale : parseScale($("quick-scale").value) };
      $("scale-error").textContent = "";
      draw();
      return scaleDraft;
    } catch (e) {
      $("scale-error").textContent = e.message;
      return null;
    }
  }
  $("paper-size").innerHTML = Object.keys(PAPER_SIZES).map((k) => `<option value="${k}">${k}${k[0] === "B" ? " (JIS)" : ""}</option>`).join("") + '<option value="custom">\u81EA\u7531\u30B5\u30A4\u30BA</option>';
  $("paper-scale-options").innerHTML = STANDARD_SCALES.map((s) => `<option value="${scaleLabel(s)}"></option>`).join("");
  $("toggle-paper").onclick = () => {
    if ($("paper-dialog").hidden) openPaperSettings();
    else {
      closePaperSettings();
      draw();
    }
  };
  $("paper-size-status").onclick = openPaperSettings;
  $("paper-scale-status").onclick = openScalePopup;
  $("paper-form").addEventListener("input", previewPaperSettings);
  $("paper-orientation").addEventListener("change", () => {
    if ($("paper-size").value === "custom") {
      const a = $("paper-width").value;
      $("paper-width").value = $("paper-height").value;
      $("paper-height").value = a;
    }
    previewPaperSettings();
  });
  $("paper-form").onsubmit = (e) => {
    e.preventDefault();
    finishPaperSettings();
  };
  $("paper-cancel").onclick = () => {
    closePaperSettings();
    draw();
    $("paper-size-status").focus();
  };
  $("paper-close").onclick = $("paper-cancel").onclick;
  $("paper-position").onclick = () => finishPaperSettings(true);
  $("paper-center").onclick = () => autoPaper("center", "settings");
  $("paper-standard").onclick = () => autoPaper("standard", "settings");
  $("paper-exact").onclick = () => autoPaper("exact", "settings");
  $("paper-origin").onclick = () => {
    closePaperSettings();
    closeScalePopup();
    applyPaper(paperAtOrigin(drawing.paper));
    fitPaperView();
    status("\u56F3\u67A0\u306E\u5DE6\u4E0B\u89D2\u3092\u539F\u70B9\u306B\u5408\u308F\u305B\u307E\u3057\u305F\u3002\u56F3\u5F62\u306E\u5EA7\u6A19\u306F\u5909\u66F4\u3057\u3066\u3044\u307E\u305B\u3093\u3002");
  };
  $("paper-view").onclick = () => {
    if (paperDraft) {
      paperDraft = { ...paperDraft, visible: true };
      fitPaperView(paperDraft);
      return;
    }
    if (!drawing.paper.visible) applyPaper({ ...drawing.paper, visible: true });
    fitPaperView();
  };
  $("paper-pane-tab").onclick = () => selectPaperPane("paper");
  $("title-pane-tab").onclick = () => selectPaperPane("title");
  $("layout-title-edit").onclick = () => openPaperSettings("title");
  $("layout-print").onclick = () => $("print-drawing").click();
  function toggleFramePart(part) {
    closePaperSettings();
    const f = drawing.paper.frame, active = part === "borderVisible" ? f.template !== "none" && f.borderVisible !== false : !["none", "border"].includes(f.template) && f.titleVisible !== false;
    const next = { ...f, [part]: !active };
    if (f.template === "none" || part === "titleVisible" && f.template === "border") {
      next.template = "wide";
      next.borderVisible = part === "borderVisible";
      next.titleVisible = part === "titleVisible";
    }
    applyPaper({ ...drawing.paper, frame: next });
  }
  $("layout-border").onclick = () => toggleFramePart("borderVisible");
  $("layout-title").onclick = () => toggleFramePart("titleVisible");
  $("frame-save-defaults").onclick = () => {
    try {
      const p = readPaperSettings();
      saveFrameDefaults(localStorage, p.frame);
      $("paper-error").textContent = "\u793E\u540D\u30FB\u66F8\u5F0F\u3092\u65B0\u898F\u56F3\u9762\u306E\u6A19\u6E96\u8A2D\u5B9A\u3068\u3057\u3066\u4FDD\u5B58\u3057\u307E\u3057\u305F\u3002";
    } catch (e) {
      $("paper-error").textContent = "\u6A19\u6E96\u8A2D\u5B9A\u3092\u4FDD\u5B58\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message;
    }
  };
  $("frame-external").onclick = () => {
    $("frame-company").value = "\u793E\u540D";
    previewPaperSettings();
    $("paper-error").textContent = "\u3053\u306E\u56F3\u9762\u306E\u793E\u540D\u3092\u300C\u793E\u540D\u300D\u306B\u5909\u66F4\u3057\u307E\u3057\u305F\u3002\u65B0\u898F\u56F3\u9762\u306B\u3082\u4F7F\u3046\u5834\u5408\u306F\u6A19\u6E96\u306B\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
  };
  $("paper-size").addEventListener("change", () => {
    if ($("paper-size").value === "custom") $("paper-details").open = true;
    previewPaperSettings();
  });
  $("quick-scale").addEventListener("input", previewScale);
  $("quick-scale-form").onsubmit = (e) => {
    e.preventDefault();
    const p = previewScale();
    if (p) {
      closeScalePopup();
      applyPaper(p);
      $("paper-scale-status").focus();
    }
  };
  $("quick-scale-cancel").onclick = () => {
    closeScalePopup();
    draw();
    $("paper-scale-status").focus();
  };
  $("quick-standard").onclick = () => autoPaper("standard", "scale");
  $("quick-exact").onclick = () => autoPaper("exact", "scale");
  function drawingSnapshot() {
    return JSON.stringify({ entities: drawing.entities, blocks: drawing.blocks, layers: drawing.layers, paper: drawing.paper, palette: drawing.palette });
  }
  function commit(es, msg = "\u56F3\u9762\u3092\u66F4\u65B0\u3057\u307E\u3057\u305F", defs = drawing.blocks) {
    const old = new Map(drawing.entities.map((e) => [e.id, e]));
    es = es.map((e) => e.userLayer ? e : old.has(e.id) ? { ...e, ...old.get(e.id).userLayer ? { userLayer: old.get(e.id).userLayer } : {} } : { ...e, ...currentUserLayer() !== "standard" ? { userLayer: currentUserLayer() } : {} });
    es = es.map((e) => old.has(e.id) && e.appearance === void 0 && old.get(e.id).appearance ? { ...e, appearance: { ...old.get(e.id).appearance } } : e);
    es = es.map((e) => !old.has(e.id) && !e.appearance && !e.block && !["copy", "mirror", "rectpattern", "circlepattern", "offset", "trim", "fillet", "chamfer"].includes(tool) && Object.keys(drawing.creationAppearance || {}).length ? { ...e, appearance: { ...drawing.creationAppearance } } : e);
    const before = es.length;
    es = pruneDimensions(es);
    assertLayerChanges(drawing.entities, es, drawing.layers);
    if (es.length < before) msg += "\uFF08\u95A2\u9023\u3059\u308B\u5BF8\u6CD5\u30FB\u4E2D\u5FC3\u7DDA\u30FB\u6CE8\u8A18\u3082\u524A\u9664\uFF09";
    if (es.length > 2e4) throw Error("\u6700\u592720,000\u56F3\u5F62\u3067\u3059\u3002");
    readBlockDocument(documentData(es, defs, drawing.layers));
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    drawing.commit(es, defs);
    anchorSource = null;
    status(msg);
    update();
  }
  function setTool(t) {
    pointDimension47=t==="pointdimension";const displayTool47=t;if(pointDimension47){t="dimension";dimDefaults={...dimDefaults,kind:"auto",source:"points"};}
    if(!['select','paste','basecopy','bom-place','block-create','block-insert'].includes(t))lastCommand42=displayTool47;baseCopy42=null;balloonState42=null;snapOnce42=null;
    quickDraw=null;const held=productUI?.held()||[];if($('quick-draw'))$('quick-draw').hidden=true;pasteState = null;
    selectionDrag = null;
    closeNumeric();
    affineState = null;
    measureState = null;
    $("measure-popup").hidden = true;
    resetSketch();
    closePaperSettings();
    closeScalePopup();
    blockState = null;
    $("block-create-form").hidden = true;
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    tool = t;
    chainState = null;
    dimensionCenter = null;
    $("guide-angle-box").hidden = t !== "guide-angle";
    if (constructionTools.includes(t) || t === "paper-position") selected.clear();
    dimState = { refs: [] };
    start = null;
    pointer = null;
    box = null;
    clearAid();
    if (["offset", "trim", "text", "dimension", "chaindimension", "stretch", "centermark", "extend", "leader"].includes(t)) selected.clear();
    document.querySelectorAll("[data-tool]").forEach((b) => {
      b.classList.toggle("active", b.dataset.tool === displayTool47);
      b.setAttribute("aria-pressed", String(b.dataset.tool === displayTool47));
    });
    $("tool-label").textContent = pointDimension47?"2点寸法":names2[t];
    if (repeatTools.includes(t)) beginRepeat(t);
    if (sketchTools.includes(t)) {
      selected.clear();
      showSketchOptions();
    }
    if (["rotate", "scale"].includes(t)) affineState = { base: null, reference: null, preview: null };
    if (t === "measure") {
      selected.clear();
      measureState = { points: [], edges: [], mode: "distance" };
      openMeasure();
    }
    panel();
    update();
    if (t === "guide-angle") openNumeric("guide");productUI?.restore(held);
  }
  function blockMessage(message) {
    $("block-message").textContent = message;
  }
  function renderBlockLibrary() {
    if ($("block-panel").hidden) return;
    const scope = $("block-scope").value || "drawing", defs = scope === "common" ? blockLibrary : drawing.blocks, entries = blockEntries(defs, { search: $("block-search").value || "", sort: $("block-sort").value || "name" });
    $("block-library-list").innerHTML = entries.length ? entries.map(({ definition: d, index: i }) => {
      const count2 = scope === "drawing" ? new Set(drawing.entities.filter((e) => e.block?.definitionId === d.id).map((e) => e.block.id)).size : null, key = JSON.stringify({ id: d.id, entities: d.entities });
      let thumbnail = blockThumbnailCache.get(key);
      if (!thumbnail) {
        try {
          thumbnail = blockThumbnail(d);
        } catch {
          thumbnail = '<span class="thumbnail-unavailable">\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u8868\u793A\u3067\u304D\u307E\u305B\u3093</span>';
        }
        if (blockThumbnailCache.size >= 220) blockThumbnailCache.clear();
        blockThumbnailCache.set(key, thumbnail);
      }
      const date = d.createdAt === void 0 ? "\u767B\u9332\u65E5\u4E0D\u660E" : new Date(d.createdAt).toLocaleDateString("ja-JP");
      return `<article class="block-card"><button type="button" class="block-card-insert" data-block-action="insert" data-index="${i}" title="${esc(d.name)}\u3092\u914D\u7F6E" aria-label="${esc(d.name)}\u3092\u914D\u7F6E"><span class="block-thumbnail">${thumbnail}</span><b>${esc(d.name)}</b></button><small>${d.entities.length}\u8981\u7D20${count2 !== null ? " \xB7 " + count2 + "\u914D\u7F6E" : ""} \xB7 ${esc(date)}</small><details class="block-card-menu"><summary aria-label="${esc(d.name)}\u306E\u64CD\u4F5C">\u305D\u306E\u4ED6</summary><div><button type="button" data-block-action="rename" data-index="${i}">\u540D\u524D\u30FB\u8AAD\u307F\u3092\u7DE8\u96C6</button><button type="button" data-block-action="export" data-index="${i}">\u30D5\u30A1\u30A4\u30EB\u4FDD\u5B58</button>${scope === "drawing" ? `<button type="button" data-block-action="common" data-index="${i}">\u5171\u901A\u3078\u767B\u9332</button>` : ""}<button type="button" data-block-action="delete" data-index="${i}" ${count2 ? 'disabled title="\u914D\u7F6E\u4E2D\u306F\u524A\u9664\u3067\u304D\u307E\u305B\u3093"' : ""}>\u767B\u9332\u524A\u9664</button></div></details></article>`;
    }).join("") : '<p class="block-empty">' + (defs.length ? "\u4E00\u81F4\u3059\u308B\u30D6\u30ED\u30C3\u30AF\u306F\u3042\u308A\u307E\u305B\u3093\u3002" : "\u767B\u9332\u3055\u308C\u305F\u30D6\u30ED\u30C3\u30AF\u306F\u3042\u308A\u307E\u305B\u3093\u3002") + "</p>";
    $("block-result-count").textContent = entries.length + " / " + defs.length + "\u4EF6";
    $("block-library-note").textContent = scope === "common" ? "\u3053\u306EPC\u30FB\u3053\u306E\u30D6\u30E9\u30A6\u30B6\u3067\u5171\u901A\u3002\u5927\u5207\u306A\u30D6\u30ED\u30C3\u30AF\u306F\u30D5\u30A1\u30A4\u30EB\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u3053\u306E\u56F3\u9762\u3068\u4E00\u7DD2\u306B\u4FDD\u5B58\u3055\u308C\u307E\u3059\u3002\u30AB\u30FC\u30C9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u914D\u7F6E\u3002";
  }
  function showBlocks() {
    const panel2 = $("block-panel");
    panel2.hidden = false;
    renderBlockLibrary();
    if (blockLibraryError) blockMessage(blockLibraryError);
  }
  function beginBlockCreate() {
    try {
      requireLayerSelection();
      const src = blockSources(drawing.entities, selected);
      setTool("block-create");
      selected = new Set(src.map((e) => e.id));
      blockState = { phase: "name", ids: new Set(selected) };
      showBlocks();
      $("block-create-form").hidden = false;
      $("block-name").value = "";
      $("block-reading").value = "";
      $("block-create-scope").value = "drawing";
      blockMessage("\u540D\u524D\u3092\u5165\u529B\u3057\u3066\u300C\u57FA\u6E96\u70B9\u3092\u6307\u5B9A\u300D\u3092\u62BC\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      $("block-name").focus();
      panel();
      draw();
    } catch (err) {
      status(err.message);
    }
  }
  function prepareBlockBase(event) {
    event.preventDefault();
    try {
      if (!blockState || tool !== "block-create") return;
      const name = $("block-name").value.trim();
      if (!name || name.length > 80) throw Error("\u540D\u524D\u30921\u301C80\u6587\u5B57\u3067\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      blockState = { ...blockState, name, reading: $("block-reading").value.trim(), scope: $("block-create-scope").value, phase: "base" };
      blockMessage("\u56F3\u9762\u4E0A\u3067\u57FA\u6E96\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002Esc\u3067\u53D6\u6D88\u3002");
      canvas.focus();
      panel();
      draw();
    } catch (err) {
      blockMessage(err.message);
    }
  }
  function saveCommonDefinition(def){if(blockLibraryError)throw Error(blockLibraryError);const r=registerBlock(blockLibrary,def);blockLibrary=saveBlockLibrary(durableStorage,r.blocks);return r.definition;}
  function blockCanvasClick(p){if(tool==='block-create'){if(blockState?.phase!=='base'){status('名前と基準点を指定してください。');return;}const result=createBlock(drawing.entities,blockState.ids,blockState.name,p,drawing.blocks),reg=registerBlock(drawing.blocks,{...result.definition,reading:blockState.reading||''},result.entities);for(const e of result.entities)if(result.ids.has(e.id))e.block.definitionId=reg.definition.id;readBlockDocument(documentData(result.entities,reg.blocks,drawing.layers));assertLayerChanges(drawing.entities,result.entities,drawing.layers);if(blockState.scope==='common')saveCommonDefinition(reg.definition);commit(result.entities,'ブロックを登録しました',reg.blocks);setTool('select');selected=result.ids;blockMessage('登録しました。同名の一覧は最新の内容に更新されます。');panel();update();return;}if(!blockState?.definition)return;let def=blockState.definition,defs=drawing.blocks;if(!defs.some(d=>d.id===def.id)){const r=registerBlock(defs,def,drawing.entities);def=r.definition;defs=r.blocks;blockState.definition=def;}const members=instantiateBlock(def,p);commit([...drawing.entities,...members],'ブロックを配置しました',defs);selected=new Set(members.map(e=>e.id));panel();draw();}
  function startBlockInsert(def, scope) {
    assertLayerCreation(instantiateBlock(def, { x: 0, y: 0 }).map((e) => ({ ...e, userLayer: currentUserLayer() })), drawing.layers);
    const chosen = def;
    setTool("block-insert");
    blockState = { phase: "insert", definition: chosen };
    selected.clear();
    blockMessage("\u57FA\u6E96\u70B9\u3092\u5408\u308F\u305B\u3066\u30AF\u30EA\u30C3\u30AF\u3002Esc\u3067\u7D42\u4E86\u3002");
    canvas.focus();
    panel();
    draw();
  }
  function paintBlockSelection(es) {
    const ids = new Set(es.filter((e) => e.block && selected.has(e.id)).map((e) => e.block.id));
    ctx.save();
    ctx.strokeStyle = uiColor("#66e0c4");
    ctx.setLineDash([5, 4]);
    for (const id of ids) {
      const members = es.filter((e) => e.block?.id === id), ps = members.filter(isVisible).flatMap((e) => points(e, es)), b = ps.length ? { minX: Math.min(...ps.map((p) => p.x)), minY: Math.min(...ps.map((p) => p.y)), maxX: Math.max(...ps.map((p) => p.x)), maxY: Math.max(...ps.map((p) => p.y)) } : null;
      if (!b) continue;
      const a = screen({ x: b.minX, y: b.maxY }), z = screen({ x: b.maxX, y: b.minY });
      ctx.strokeRect(a.x - 5, a.y - 5, z.x - a.x + 10, z.y - a.y + 10);
      const origin = screen(members[0].block);
      ctx.strokeRect(origin.x - 4, origin.y - 4, 8, 8);
    }
    ctx.restore();
  }
  function paintBlockPreview() {
    if (tool !== "block-insert" || !blockState?.definition || !pointer) return;
    try {
      const members = instantiateBlock(blockState.definition, pointer);
      for (const e of members) paint(e, uiColor("#66e0c4"), true, members);
      const p = screen(pointer);
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.strokeRect(p.x - 5, p.y - 5, 10, 10);
    } catch {
    }
  }
  function dissolveSelectedBlocks(){try{const r=explodeBlockLevel(drawing.entities,selected,drawing.blocks);commit(r.entities,'ブロックを1段解除しました',r.blocks);panel();update();}catch(e){status(e.message);}}
  function downloadBlock(def) {
    const blob = new Blob([JSON.stringify(blockFile(def), null, 2)], { type: "application/json" }), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url;
    a.download = (def.name.replace(/[\\/:*?"<>|]/g, "_") || "block") + ".atelier-block.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  function blockLibraryAction(action, index) {
    try {
      const scope = $("block-scope").value || "drawing", defs = scope === "common" ? blockLibrary : drawing.blocks, def = defs[index];
      if (!def) return;
      if (action === "rename") {
        openBlockRename(def, scope);
        return;
      }
      if (action === "insert") startBlockInsert(def, scope);
      if (action === "export") {
        downloadBlock(def);
        blockMessage("\u30D6\u30ED\u30C3\u30AF\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F\u3002");
      }
      if (action === "common") {
        saveCommonDefinition(def);
        blockMessage("\u5171\u901A\u30E9\u30A4\u30D6\u30E9\u30EA\u306B\u767B\u9332\u3057\u307E\u3057\u305F\u3002");
      }
      if (action === "delete") {
        if (scope === "drawing") {
          if (drawing.entities.some((e) => e.block?.definitionId === def.id)) throw Error("\u914D\u7F6E\u4E2D\u306E\u30D6\u30ED\u30C3\u30AF\u306F\u767B\u9332\u524A\u9664\u3067\u304D\u307E\u305B\u3093\u3002\u914D\u7F6E\u3092\u524A\u9664\u30FB\u89E3\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          commit(drawing.entities, "\u30D6\u30ED\u30C3\u30AF\u767B\u9332\u3092\u524A\u9664\u3057\u307E\u3057\u305F", defs.filter((d) => d.id !== def.id));
        } else {
          if (!confirm("\u5171\u901A\u30E9\u30A4\u30D6\u30E9\u30EA\u304B\u3089\u300C" + def.name + "\u300D\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F\u914D\u7F6E\u6E08\u307F\u306E\u56F3\u9762\u306F\u5909\u308F\u308A\u307E\u305B\u3093\u3002")) return;
          blockLibrary = saveBlockLibrary(durableStorage, defs.filter((d) => d.id !== def.id));
        }
        blockMessage("\u767B\u9332\u3092\u524A\u9664\u3057\u307E\u3057\u305F\u3002");
      }
      renderBlockLibrary();
    } catch (err) {
      blockMessage(err.message);
    }
  }
  async function importBlock(event) {
    const f = event.target.files?.[0];
    if (!f) return;
    try {
      if (f.size > 16e6) throw Error("16 MB\u4EE5\u4E0B\u306E\u30D6\u30ED\u30C3\u30AF\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const def = readBlockFile(JSON.parse(await f.text()));
      if ($("block-scope").value === "common") saveCommonDefinition(def);
      else {
        const r=registerBlock(drawing.blocks,def,drawing.entities);commit(drawing.entities,'ブロックを読み込みました',r.blocks);
      }
      renderBlockLibrary();
      blockMessage("\u8AAD\u307F\u8FBC\u307F\u307E\u3057\u305F\u3002\u4E00\u89A7\u306E\u300C\u914D\u7F6E\u300D\u304B\u3089\u4F7F\u3048\u307E\u3059\u3002");
    } catch (err) {
      blockMessage("\u8AAD\u307F\u8FBC\u307F\u5931\u6557\uFF1A" + err.message);
    } finally {
      event.target.value = "";
    }
  }
  function sceneEntities() {
    return visibleByLayer(drawing.entities, drawing.layers);
  }
  function isVisible(e) {
    return layerFor(e, drawing.layers).visible;
  }
  function requireLayerSelection(ids = selected) {
    assertLayerSelection(drawing.entities, ids, drawing.layers);
  }
  function safeAction(action) {
    try {
      return action();
    } catch (err) {
      status(err.message);
    }
  }
  var layerView = "user";
  var deletingLayer = null;
  function currentUserLayer() {
    if (!userLayers(drawing.layers).some((l) => l.id === drawing.currentLayer)) drawing.currentLayer = "standard";
    return drawing.currentLayer;
  }
  function layerOptions(value, exclude = null) {
    return userLayers(drawing.layers).filter((l) => l.id !== exclude).map((l) => `<option value="${esc(l.id)}" ${l.id === value ? "selected" : ""}>${esc(l.name)}</option>`).join("");
  }
  function previewLayerId() {
    const ids = new Set(drawing.entities.filter((e) => selected.has(e.id)).map(userLayerId));
    return ids.size === 1 ? [...ids][0] : ids.size > 1 ? "mixed" : currentUserLayer();
  }
  function renderLayerPreview() {
    const id = previewLayerId(), l = drawing.layers.find((l2) => l2.kind === "user" && l2.id === id), hasSelection = selected.size > 0;
    $("layer-preview-label").textContent = hasSelection ? "\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC" : "\u4F5C\u6210\u5148\u30EC\u30A4\u30E4\u30FC";
    $("layer-current").innerHTML = (id === "mixed" ? '<option value="mixed">\u8907\u6570\u306E\u30EC\u30A4\u30E4\u30FC</option>' : "") + layerOptions(id);
    $("layer-current").value = id;
    $("layer-swatch").style.background = l ? displayLayerColor(layerFor({ type: "line", userLayer: id }, drawing.layers)) : "transparent";
    $("layer-quick-visible").disabled = $("layer-quick-lock").disabled = !l;
    const display = l ? layerDisplayState(l) : "hidden";
    $("layer-quick-visible").innerHTML = layerStateIcon(display);
    $("layer-quick-visible").title = { visible: "\u901A\u5E38\u8868\u793A", dimmed: "\u534A\u900F\u660E\u8868\u793A", hidden: "\u975E\u8868\u793A" }[display] + "\uFF1A\u30AF\u30EA\u30C3\u30AF\u3067\u5207\u66FF";
    $("layer-quick-visible").setAttribute("aria-label", $("layer-quick-visible").title);
    $("layer-quick-visible").setAttribute("aria-pressed", String(!!l?.visible));
    $("layer-quick-lock").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="' + (l?.locked ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0") + '"/><path d="M12 14v3"/></svg>';
    $("layer-quick-lock").title = l?.locked ? "\u30ED\u30C3\u30AF\u4E2D\uFF1A\u30AF\u30EA\u30C3\u30AF\u3067\u89E3\u9664" : "\u30ED\u30C3\u30AF\u306A\u3057\uFF1A\u30AF\u30EA\u30C3\u30AF\u3067\u30ED\u30C3\u30AF";
    $("layer-quick-lock").setAttribute("aria-label", $("layer-quick-lock").title);
    $("layer-quick-lock").setAttribute("aria-pressed", String(!!l?.locked));
    $("layer-preview-note").textContent = hasSelection ? "\u9078\u629E\u6B04\u304B\u3089\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC\u3092\u5909\u66F4\u3067\u304D\u307E\u3059\u3002" : "\u65B0\u3057\u3044\u56F3\u5F62\u306E\u4F5C\u6210\u5148\u3002\u9078\u629E\u89E3\u9664\u5F8C\u3082\u7DAD\u6301\u3057\u307E\u3059\u3002";
  }
  function renderLayerPanel() {
    renderLayerPreview();
    const custom = layerView === "user";
    $("layer-tab-user").setAttribute("aria-selected", String(custom));
    $("layer-tab-feature").setAttribute("aria-selected", String(!custom));
    $("layer-add-form").hidden = !custom;
    const counts = {};
    for (const e of drawing.entities) {
      const id = custom ? userLayerId(e) : entityLayer(e);
      counts[id] = (counts[id] || 0) + 1;
    }
    const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const lock = (l) => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="${l ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0"}"/><path d="M12 14v3"/></svg>`;
    $("layer-list").innerHTML = '<table class="layer-grid"><thead><tr><th>\u4F5C\u6210\u5148</th><th>\u540D\u524D</th><th>\u8868\u793A</th><th>\u30ED\u30C3\u30AF</th><th>\u8272</th><th>\u7DDA\u7A2E</th><th>\u7DDA\u5E45 (mm)</th><th>\u7834\u7DDA\u500D\u7387</th><th>\u524A\u9664</th></tr></thead><tbody>' + drawing.layers.filter((l) => l.kind === "user" === custom).map((l) => {
      const id = esc(l.id), name = esc(l.name), attrs = (k) => `data-layer="${id}" data-setting="${k}"`, current = custom && l.id === currentUserLayer(), options = { solid: "\u5B9F\u7DDA", dashed: "\u7834\u7DDA", dashdot: "\u4E00\u70B9\u9396\u7DDA" };
      return `<tr class="${current ? "is-current" : ""}"><td>${custom ? `<button type="button" class="layer-icon layer-current-mark" data-current-layer="${id}" aria-label="${name}\u3092\u4F5C\u6210\u5148\u306B\u8A2D\u5B9A" aria-pressed="${current}" title="\u4F5C\u6210\u5148\u306B\u8A2D\u5B9A">${current ? "\u2713" : "\u25CB"}</button>` : '<span class="layer-fixed" title="\u6A5F\u80FD\u5225\u306E\u56FA\u5B9A\u5206\u985E">\u2014</span>'}</td><td class="layer-name-cell">${custom ? `<input aria-label="\u30EC\u30A4\u30E4\u30FC\u540D" title="${l.id === "standard" ? "\u6A19\u6E96\u306E\u540D\u524D\u306F\u5909\u66F4\u3067\u304D\u307E\u305B\u3093" : "\u30C0\u30D6\u30EB\u30AF\u30EA\u30C3\u30AF\u307E\u305F\u306FF2\u3067\u540D\u524D\u3092\u5909\u66F4"}" ${attrs("name")} value="${name}" maxlength="80" readonly ${l.id === "standard" ? "disabled" : ""}>` : `<b>${name}</b>`}<small>${counts[l.id] || 0}</small></td><td><button type="button" class="layer-icon ${l.visible ? "" : "is-off"}" ${attrs("visible")} aria-label="${name}\u3092${l.visible ? "\u975E\u8868\u793A" : "\u8868\u793A"}\u306B\u3059\u308B" aria-pressed="${l.visible}" title="${l.visible ? "\u8868\u793A\u4E2D" : "\u975E\u8868\u793A"}">${eye}</button></td><td><button type="button" class="layer-icon ${l.locked ? "is-locked" : "is-off"}" ${attrs("locked")} aria-label="${name}\u306E\u30ED\u30C3\u30AF\u3092${l.locked ? "\u89E3\u9664" : "\u8A2D\u5B9A"}" aria-pressed="${l.locked}" title="${l.locked ? "\u30ED\u30C3\u30AF\u4E2D" : "\u30ED\u30C3\u30AF\u306A\u3057"}">${lock(l.locked)}</button></td><td><div class="layer-color-cell">${custom ? `<select aria-label="${name}\u306E\u8272\u306E\u6307\u5B9A\u65B9\u6CD5" ${attrs("colorMode")}><option value="inherit" ${l.color === null ? "selected" : ""}>\u6A5F\u80FD\u306B\u5F93\u3046</option><option value="custom" ${l.color !== null ? "selected" : ""}>\u6307\u5B9A\u8272</option></select>` : ""}<input type="color" aria-label="${name}\u306E\u8272" ${attrs("color")} value="${l.color || "#b85c6b"}" ${custom && l.color === null ? "disabled" : ""}></div></td><td><select aria-label="${name}\u306E\u7DDA\u7A2E" ${attrs("lineType")}>${custom ? `<option value="inherit" ${l.lineType === null ? "selected" : ""}>\u6A5F\u80FD\u306B\u5F93\u3046</option>` : ""}${Object.entries(options).map(([k, v]) => `<option value="${k}" ${l.lineType === k ? "selected" : ""}>${v}</option>`).join("")}</select></td><td><input type="number" min="0.125" max="1.5" step="any" list="lineweight-presets" placeholder="\u81EA\u52D5" aria-label="${name}\u306E\u7DDA\u5E45\u3002\u7A7A\u6B04\u306F\u6A5F\u80FD\u306B\u5F93\u3046" ${attrs("width")} value="${l.width === null ? "" : round(l.width * 0.25)}"></td><td><select aria-label="${name}\u306E\u7834\u7DDA\u500D\u7387" ${attrs("dashScale")}>${custom ? `<option value="inherit" ${l.dashScale == null ? "selected" : ""}>\u6A5F\u80FD\u306B\u5F93\u3046</option>` : ""}${[0.5, 1, 2, 4].map((v) => `<option value="${v}" ${(l.dashScale ?? (custom ? null : 1)) === v ? "selected" : ""}>${v}\xD7</option>`).join("")}</select></td><td>${custom ? `<button type="button" class="layer-icon layer-remove" data-delete-layer="${id}" aria-label="${name}\u3092\u524A\u9664" title="\u30EC\u30A4\u30E4\u30FC\u3092\u524A\u9664" ${l.id === "standard" ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg></button>` : '<span class="layer-fixed">\u2014</span>'}</td></tr>`;
    }).join("") + "</tbody></table>";
  }
  function setCurrentLayer(id) {
    if (!userLayers(drawing.layers).some((l) => l.id === id)) return;
    drawing.currentLayer = id;
    start = null;
    resetSketch();
    clearAid();
    panel();
    update();
    $("layer-message").textContent = "\u4F5C\u6210\u5148\uFF1A" + drawing.layers.find((l) => l.id === id).name;
  }
  function startLayerRename(t) {
    if (!t || t.dataset.setting !== "name" || t.disabled) return;
    t.readOnly = false;
    t.dataset.original = t.value;
    t.focus();
    t.select();
  }
  function finishLayerRename(t, cancel = false) {
    if (t.readOnly) return;
    t.readOnly = true;
    if (cancel) {
      t.value = t.dataset.original;
      return;
    }
    setLayerSetting(t.dataset.layer, "name", t.value.trim());
  }
  function setLayerSetting(id, key, value) {
    try {
      const l = drawing.layers.find((l2) => l2.id === id);
      if (!l) return;
      const custom = l.kind === "user";
      if (key === "colorMode") {
        key = "color";
        value = value === "inherit" ? null : "#b85c6b";
      }
      if (!["visible", "locked", "color", "lineType", "width", "dashScale", "dimmed", "name"].includes(key)) return;
      if (key === "name" && (!custom || id === "standard")) throw Error("\u56FA\u5B9A\u5206\u985E\u30FB\u6A19\u6E96\u306E\u540D\u524D\u306F\u5909\u66F4\u3067\u304D\u307E\u305B\u3093\u3002");
      if (custom && value === "inherit") value = null;
      if (key === "dashScale" && value !== null) value = Number(value);
      const next = validateLayers(drawing.layers.map((l2) => l2.id === id ? { ...l2, [key]: value } : l2));
      if (JSON.stringify(next) === JSON.stringify(drawing.layers)) return;
      drawing.commit(drawing.entities, drawing.blocks, next);
      anchorSource = null;
      clearAid();
      update();
      $("layer-message").textContent = "\u30EC\u30A4\u30E4\u30FC\u8A2D\u5B9A\u3092\u66F4\u65B0\u3057\u307E\u3057\u305F\u3002\u56F3\u9762\u3068\u4E00\u7DD2\u306B\u4FDD\u5B58\u3055\u308C\u307E\u3059\u3002";
    } catch (err) {
      $("layer-message").textContent = err.message;
      renderLayerPanel();
    }
  }
  function chooseUserLayer(id) {
    if (!userLayers(drawing.layers).some((l) => l.id === id)) return;
    try {
      if (selected.size) {
        const ids = blockSelection(drawing.entities, selected);
        commit(assignUserLayer(drawing.entities, ids, id, drawing.layers), "\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
        panel();
      } else {
        drawing.currentLayer = id;
        start = null;
        resetSketch();
        if (sketchTools.includes(tool)) showSketchOptions();
        clearAid();
        panel();
        update();
        status("\u4F5C\u6210\u5148\uFF1A" + drawing.layers.find((l) => l.id === id).name);
      }
    } catch (err) {
      status(err.message);
      renderLayerPreview();
    }
  }
  function addUserLayer(name) {
    name = name.trim();
    if (!name) throw Error("\u30EC\u30A4\u30E4\u30FC\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const l = { ...standardLayer(), id: crypto.randomUUID(), name };
    drawing.commit(drawing.entities, drawing.blocks, validateLayers([...drawing.layers, l]));
    update();
    $("layer-message").textContent = "\u30EC\u30A4\u30E4\u30FC\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F\u3002\u540D\u524D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
    return l.id;
  }
  function beginDeleteLayer(id) {
    if (id === "standard") return;
    const l = drawing.layers.find((l2) => l2.kind === "user" && l2.id === id);
    if (!l) return;
    deletingLayer = id;
    $("layer-delete-label").textContent = "\u300C" + l.name + "\u300D\u3092\u524A\u9664";
    $("layer-delete-target").innerHTML = layerOptions("standard", id);
    $("layer-delete-form").hidden = false;
  }
  function confirmDeleteLayer() {
    if (!deletingLayer) return;
    try {
      const result2 = removeUserLayer(drawing.entities, drawing.layers, deletingLayer, $("layer-delete-target").value);
      drawing.commit(result2.entities, drawing.blocks, result2.layers);
      if (drawing.currentLayer === deletingLayer) drawing.currentLayer = $("layer-delete-target").value;
      deletingLayer = null;
      $("layer-delete-form").hidden = true;
      anchorSource = null;
      panel();
      update();
      $("layer-message").textContent = "\u6240\u5C5E\u56F3\u5F62\u3092\u79FB\u52D5\u3057\u3001\u30EC\u30A4\u30E4\u30FC\u3092\u524A\u9664\u3057\u307E\u3057\u305F\u3002";
    } catch (e) {
      $("layer-message").textContent = e.message;
    }
  }
  function showLayers(show) {
    if(!show&&productUI?.pinned('layer-panel'))return;if (show) {
      closePaperSettings();
      toggleProperties(false);
      toggleAids(false);
      draw();
    }
    $("layer-panel").hidden = !show;
    $("toggle-layers").setAttribute("aria-expanded", String(show));
    if(!show&&productUI?.pinned('layer-panel'))return;if (show) {
      $("block-panel").hidden = true;
      renderLayerPanel();
    }
  }
  function field(key, label, value) {
    return `<label class="field">${label}<input name="${key}" type="number" step="any" required value="${value}"></label>`;
  }
  var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var dimNames = { horizontal: "\u6C34\u5E73\u8DDD\u96E2", vertical: "\u5782\u76F4\u8DDD\u96E2", aligned: "\u5B9F\u8DDD\u96E2\uFF08\u659C\u3081\uFF09", diameter: "\u76F4\u5F84 \u03C6", radius: "\u534A\u5F84 R", angular: "\u89D2\u5EA6" };
  var linearDim = () => ["auto", "horizontal", "vertical", "aligned"].includes(dimDefaults.kind);
  function choices(name, label, options, value) {
    return `<label class="field wide">${label}<select name="${name}">${Object.entries(options).map(([k, v]) => `<option value="${k}" ${k === value ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
  }
  function textFields(e) {
    return `<label class="field wide">\u6587\u5B57\u5185\u5BB9\uFF08\u8907\u6570\u884C\uFF09<textarea name="text" rows="4" maxlength="4000" required placeholder="\u6750\u8CEA\uFF1ASUS304&#10;\u677F\u539A\uFF1A2.3">${esc(e.text)}</textarea></label>` + field("height", "\u6587\u5B57\u9AD8\u3055 (mm)", e.height) + field("rotation", "\u56DE\u8EE2\u89D2 (\xB0)", e.rotation) + field("x", "\u914D\u7F6E X (mm)", e.x) + field("y", "\u914D\u7F6E Y (mm)", e.y);
  }
  function dimensionFields(e, editing = false) {
    let html = "";
    if (editing) {
      const l = annotationLayout(e, drawing.entities);
      html = `<p class="wide measured">${esc(dimNames[e.kind])}\uFF1A<strong>${esc(l.text.text)}${l.invalid || ["diameter", "radius", "angular"].includes(e.kind) ? "" : " mm"}</strong></p>${l.invalid ? `<p class="wide">${esc(l.error)}</p>` : ""}` + field("x", "\u914D\u7F6E X (mm)", e.x) + field("y", "\u914D\u7F6E Y (mm)", e.y);
    } else {
      html = choices("dimKind", "\u5BF8\u6CD5\u30E2\u30FC\u30C9", { auto: "\u30B9\u30DE\u30FC\u30C8\u5BF8\u6CD5\uFF08\u81EA\u52D5\uFF09", angular: "\u89D2\u5EA6\u5BF8\u6CD5", horizontal: "\u6C34\u5E73\u8DDD\u96E2\uFF08\u624B\u52D5\uFF09", vertical: "\u5782\u76F4\u8DDD\u96E2\uFF08\u624B\u52D5\uFF09", aligned: "\u5B9F\u8DDD\u96E2\uFF08\u624B\u52D5\uFF09", diameter: "\u76F4\u5F84\uFF08\u624B\u52D5\uFF09", radius: "\u534A\u5F84\uFF08\u624B\u52D5\uFF09" }, e.kind);
      if (linearDim()) html += choices("dimSource", "\u5BFE\u8C61\u306E\u6307\u5B9A", { line: "\u7DDA\u5206\u30FB\u8FBA\u3092\u9078\u629E", points: "2\u70B9\u3092\u6307\u5B9A" }, e.source);
    }
    if(!editing&&pointDimension47)html=choices("dimKind","2点寸法",{auto:"自動（水平・垂直・実距離）",horizontal:"水平",vertical:"垂直",aligned:"実距離"},e.kind);
    if (!editing) html += choices("dimPaper", "\u5BF8\u6CD5\u30B5\u30A4\u30BA", { on: "\u7E2E\u5C3A\u306B\u5408\u308F\u305B\u308B\uFF08\u7D19\u9762mm\uFF09", off: "\u56F3\u9762\u306E\u5B9F\u5BF8mm" }, e.paperSized ? "on" : "off");
    if (!editing) html += choices("dimStack", "\u6BB5\u306E\u7B49\u9593\u9694\u914D\u7F6E", { off: "\u30AA\u30D5\uFF1A\u81EA\u7531\u914D\u7F6E", on: "\u30AA\u30F3\uFF1A\u6BB5\u9593\u9694\u306B\u305D\u308D\u3048\u308B" }, e.stackOn ? "on" : "off") + field("stackSpacing", e.paperSized ? "\u6BB5\u9593\u9694\uFF08\u7D19\u9762mm\uFF09" : "\u6BB5\u9593\u9694 (mm)", e.spacing);
    if (!editing) html += '<p id="dim-preview-kind" class="wide measured" role="status"></p>';
    return html + field("height", editing ? e.paperScale ? "\u6587\u5B57\u9AD8\u3055\uFF08\u7D19\u9762mm\uFF09" : "\u6587\u5B57\u9AD8\u3055 (mm)" : e.paperSized ? "\u6587\u5B57\u9AD8\u3055\uFF08\u7D19\u9762mm\uFF09" : "\u6587\u5B57\u9AD8\u3055 (mm)", editing ? e.height * (e.paperScale || 1) : e.height) + (!editing ? '<button type="button" id="dimension-apply-existing" class="wide">\u65E2\u5B58\u5BF8\u6CD5\u306B\u3082\u9069\u7528</button>' : "") + field("precision", "\u5C0F\u6570\u70B9\u4EE5\u4E0B\u306E\u6841\u6570", e.precision) + dimensionFormatFields(e.dimensionFormat);
  }
  function dimensionReady() {
    return dimState.refs.length === (roundDimension() ? 1 : 2);
  }
  function dimensionInstruction() {
    if(pointDimension47)return dimensionReady()?"寸法の位置をクリック。Tabで水平・垂直・実距離を切り替え。":dimState.refs.length?"2点目を指定してください（端点を優先）":"1点目を指定してください（端点を優先）";
    if (dimState.refs[0]?.kind === "edge") return "\u7F6E\u304F\u5074\u3067\u89D2\u5EA6\u3092\u9078\u3073\u3001\u30AF\u30EA\u30C3\u30AF\u3067\u78BA\u5B9A\u3002";
    if (dimState.smartEdge) return "\u5BF8\u6CD5\u3092\u914D\u7F6E\u3001\u307E\u305F\u306F\u5225\u306E\u7DDA\u5206\u3092\u9078\u3093\u3067\u89D2\u5EA6\u5BF8\u6CD5\u3078\u3002";
    if (dimensionReady()) return dimDefaults.kind === "auto" ? "\u914D\u7F6E\u4F4D\u7F6E\u3067\u7A2E\u985E\u3092\u81EA\u52D5\u5224\u5B9A\u3002Tab\u3067\u5019\u88DC\u3092\u5207\u308A\u66FF\u3048\u3001\u30AF\u30EA\u30C3\u30AF\u3067\u78BA\u5B9A\u3002" : "\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3001\u5BF8\u6CD5\u7DDA\u30FB\u6587\u5B57\u3092\u914D\u7F6E\u3059\u308B\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (dimDefaults.kind === "auto") return dimState.refs.length ? "2\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF \u2192 \u4E0A\u4E0B\u3067\u6C34\u5E73\u3001\u5DE6\u53F3\u3067\u5782\u76F4\u3001\u659C\u3081\u5074\u3067\u5B9F\u8DDD\u96E2\u3092\u914D\u7F6E\u3002" : dimDefaults.source === "points" ? "\u70B9\u30FB\u7DDA\u5206\u30FB\u5186\u3092\u30AF\u30EA\u30C3\u30AF\u30022\u672C\u306E\u7DDA\u5206\u3092\u9078\u3076\u3068\u89D2\u5EA6\u5BF8\u6CD5\u306B\u306A\u308A\u307E\u3059\u3002" : "\u7DDA\u5206\u30FB\u8FBA\u3001\u5186\u307E\u305F\u306F\u5186\u5F27\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
    if (["diameter", "radius"].includes(dimDefaults.kind)) return "\u5BF8\u6CD5\u3092\u4ED8\u3051\u308B\u5186\u307E\u305F\u306F\u5186\u5F27\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (dimDefaults.kind === "angular") return dimState.refs.length ? "2\u672C\u76EE\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u914D\u7F6E\u3059\u308B\u5074\u3067\u89D2\u5EA6\u304C\u5909\u308F\u308A\u307E\u3059\u3002" : "1\u672C\u76EE\u306E\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (dimDefaults.source === "line") return "\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF \u2192 \u5BF8\u6CD5\u7DDA\u306E\u914D\u7F6E\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    return `${dimState.refs.length ? 2 : 1}\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u30B9\u30CA\u30C3\u30D7\u3057\u305F\u70B9\u306B\u306F\u8FFD\u5F93\u3057\u3001\u7A7A\u767D\u306E\u70B9\u306F\u56FA\u5B9A\u5EA7\u6A19\u306B\u306A\u308A\u307E\u3059\u3002`;
  }
  function roundDimension() {
    return ["diameter", "radius"].includes(dimDefaults.kind) || dimDefaults.kind === "auto" && dimState.refs[0]?.kind === "circle";
  }
  function resolvedDimensionKind(p) {
    if (dimState.refs[0]?.kind === "edge") return "angular";
    if (dimDefaults.kind !== "auto") return dimDefaults.kind;
    if (dimState.override) return dimState.override;
    if (roundDimension()) {
      const e = drawing.entities.find((e2) => e2.id === dimState.refs[0].entityId);
      return e?.type === "arc" ? "radius" : "diameter";
    }
    const [a, b] = dimState.refs.map((r) => resolveRef(r, drawing.entities));
    const kind = inferLinearDimension(a, b, p, view.s, dimState.autoKind);
    dimState.autoKind = kind;
    return kind;
  }
  function cycleDimensionKind(reverse = false) {
    if (dimDefaults.kind !== "auto" || !dimensionReady() || dimState.refs[0]?.kind === "edge") return;
    const choices2 = roundDimension() ? ["diameter", "radius"] : linearDimensionCandidates(...dimState.refs.map((r) => resolveRef(r, drawing.entities)));
    if (!choices2.length) return;
    const current = dimState.override || resolvedDimensionKind(pointer || { x: 0, y: 0 });
    if (!dimState.override) {
      dimState.override = choices2[(choices2.indexOf(current) + (reverse ? choices2.length - 1 : 1)) % choices2.length];
    } else {
      const options = [...choices2, null], i = options.indexOf(dimState.override);
      dimState.override = options[(i + (reverse ? options.length - 1 : 1)) % options.length];
    }
    draw();
    status(dimState.override ? "\u5BF8\u6CD5\u306E\u7A2E\u985E\u3092\u56FA\u5B9A\uFF1A" + dimNames[dimState.override] + "\uFF08Tab\u3067\u5207\u66FF\uFF09" : "\u30AB\u30FC\u30BD\u30EB\u4F4D\u7F6E\u306B\u3088\u308B\u81EA\u52D5\u5224\u5B9A\u306B\u623B\u3057\u307E\u3057\u305F");
  }
  function autoRoundTarget(p) {
    if(pointDimension47)return null;
    if (tool !== "dimension" || dimDefaults.kind !== "auto" || dimState.refs.length) return null;
    const id = pick(p, (e2) => e2.type === "circle" || e2.type === "arc"), e = drawing.entities.find((e2) => e2.id === id);
    return e && hit(e, p) < distance(e, p) ? e : null;
  }
  function syncDimensionSettings(v) {
    if(pointDimension47)v={...v,dimKind:["horizontal","vertical","aligned"].includes(v.dimKind)?v.dimKind:"auto",dimSource:"points"};
    const stackOn = v.dimStack === void 0 ? dimDefaults.stackOn : v.dimStack === "on", spacing = v.stackSpacing === void 0 ? dimDefaults.spacing : v.stackSpacing;
    if (!Number.isFinite(spacing) || spacing <= 0 || spacing > 1e7) throw Error("\u6BB5\u9593\u9694\u306F0\u3088\u308A\u5927\u304D\u3044\u6570\u5024\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const kind = v.dimKind || dimDefaults.kind, source = v.dimSource || dimDefaults.source;
    if (!(kind === "auto" || dimNames[kind]) || !["line", "points"].includes(source) || !Number.isFinite(v.height) || v.height <= 0 || !Number.isInteger(v.precision) || v.precision < 0 || v.precision > 6) throw Error("\u6587\u5B57\u9AD8\u3055\u306F0\u3088\u308A\u5927\u304D\u304F\u3001\u6841\u6570\u306F0\u301C6\u306E\u6574\u6570\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (kind !== dimDefaults.kind || source !== dimDefaults.source) dimState = { refs: [] };
    dimDefaults = { paperSized: v.dimPaper === void 0 ? dimDefaults.paperSized : v.dimPaper === "on", kind, source, height: v.height, precision: v.precision, stackOn, spacing, dimensionFormat: readDimensionFormat(v, dimDefaults.dimensionFormat) };
  }
  function createText(v, p) {
    const e = validateAnnotation({ id: crypto.randomUUID(), type: "text", text: v.text, height: v.height, rotation: v.rotation, x: p.x, y: p.y });
    textDefaults = { ...v, x: p.x, y: p.y };
    addEntity(e);
    clearAid();
    panel();
    update();
  }
  function pickEdge(p) {
    let best = null, d = 9 / view.s;
    for (const e of sceneEntities().filter((e2) => ["line", "rect", "polyline"].includes(e2.type))) {
      segments(e).forEach(([a, b], index) => {
        const n2 = hit({ type: "line", ...a, x2: b.x, y2: b.y }, p);
        if (n2 < d) {
          d = n2;
          best = { entityId: e.id, kind: "edge", index, a, b };
        }
      });
    }
    return best;
  }
  function placeDimension(e, p) {
    const stacked = snapDimensionPlacement(e, drawing.entities, p, { enabled: dimDefaults.stackOn, spacing: dimDefaults.spacing / (dimDefaults.paperSized ? drawing.paper.scale : 1), accept: isVisible }), center = snapDimensionCenter(e, drawing.entities, stacked, view.s);
    dimensionCenter = center.snapped ? center.point : null;
    return center.point;
  }
  function newDimension(p) {
    const e = { id: crypto.randomUUID(), type: "dimension", kind: resolvedDimensionKind(p), refs: structuredClone(dimState.refs), x: p.x, y: p.y, ...dimensionSizing(dimDefaults.height, drawing.paper.scale, dimDefaults.paperSized), precision: dimDefaults.precision, ...dimDefaults.dimensionFormat ? { dimensionFormat: dimDefaults.dimensionFormat } : {} };
    return { ...e, ...placeDimension(e, p) };
  }
  function edgeRef(edge) {
    return { kind: "edge", entityId: edge.entityId, index: edge.index };
  }
  function edgePointRefs(edge) {
    const e = drawing.entities.find((e2) => e2.id === edge.entityId);
    return [edge.index, e.type === "line" ? 1 : (edge.index + 1) % (e.type === "polyline" ? e.vertices.length : 4)].map((index) => ({ kind: "endpoint", entityId: e.id, index }));
  }
  function secondSmartEdge(p) {
    if (!dimState.smartEdge || dimState.refs[0]?.kind === "edge") return null;
    const edge = pickEdge(p), first = dimState.smartEdge;
    return edge && (edge.entityId !== first.entityId || edge.index !== first.index) ? edge : null;
  }
  function chooseSmartAngle(edge) {
    const first = dimState.smartEdge, [a, b] = resolveRef(first, drawing.entities), v = { x: b.x - a.x, y: b.y - a.y }, u = { x: edge.b.x - edge.a.x, y: edge.b.y - edge.a.y };
    if (Math.abs(v.x * u.y - v.y * u.x) < 1e-8 * Math.hypot(v.x, v.y) * Math.hypot(u.x, u.y)) throw Error("\u5E73\u884C\u306A\u7DDA\u3067\u3059\u3002\u5BF8\u6CD5\u306E\u914D\u7F6E\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    dimState = { refs: [first, edgeRef(edge)] };
    clearAid();
    panel();
    draw();
  }
  function dimensionClick(p) {
    syncDimensionSettings(readForm());
    const second = !pointDimension47 && dimDefaults.kind === "auto" && secondSmartEdge(p);
    if (second) {
      chooseSmartAngle(second);
      return;
    }
    if (dimensionReady()) {
      const e = newDimension(p);
      dimensionLayout(e, drawing.entities);
      addEntity(e);
      dimState = { refs: [] };
      clearAid();
      panel();
      update();
      return;
    }
    const smartEdge = !pointDimension47 && dimDefaults.kind === "auto" && !dimState.refs.length && !aidResult?.ref ? pickEdge(p) : null;
    const roundTarget = autoRoundTarget(p);
    if (roundTarget) {
      dimState.refs = [{ kind: "circle", entityId: roundTarget.id }];
    } else if (smartEdge) {
      dimState = { refs: edgePointRefs(smartEdge), smartEdge: edgeRef(smartEdge) };
    } else if (["diameter", "radius"].includes(dimDefaults.kind)) {
      const id = pick(p, (e) => e.type === "circle" || e.type === "arc");
      if (!id) throw Error("\u5186\u307E\u305F\u306F\u5186\u5F27\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      dimState.refs = [{ kind: "circle", entityId: id }];
    } else if (dimDefaults.kind === "angular") {
      const edge = pickEdge(p);
      if (!edge) throw Error("\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const r = { kind: "edge", entityId: edge.entityId, index: edge.index };
      if (dimState.refs.some((q) => q.entityId === r.entityId && q.index === r.index)) throw Error("\u7570\u306A\u308B2\u672C\u306E\u7DDA\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      if (dimState.refs.length) {
        const first = dimState.refs[0], e1 = drawing.entities.find((e) => e.id === first.entityId), [a, b] = segments(e1)[first.index], v = { x: b.x - a.x, y: b.y - a.y }, u = { x: edge.b.x - edge.a.x, y: edge.b.y - edge.a.y };
        if (Math.abs(v.x * u.y - v.y * u.x) < 1e-8 * Math.hypot(v.x, v.y) * Math.hypot(u.x, u.y)) throw Error("\u5E73\u884C\u306A\u7DDA\u306F\u89D2\u5EA6\u5BF8\u6CD5\u306B\u6307\u5B9A\u3067\u304D\u307E\u305B\u3093\u3002");
      }
      dimState.refs.push(r);
    } else if (dimDefaults.source === "line") {
      const edge = pickEdge(p);
      if (!edge) throw Error("\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const e = drawing.entities.find((e2) => e2.id === edge.entityId);
      dimState.refs = edgePointRefs(edge);
      if (dimDefaults.kind === "auto") dimState.smartEdge = edgeRef(edge);
    } else {
      const r = aidResult?.ref ? structuredClone(aidResult.ref) : { kind: "fixed", x: p.x, y: p.y };
      if (dimState.refs.length && distance(resolveRef(dimState.refs[0], drawing.entities), resolveRef(r, drawing.entities)) < 1e-8) throw Error("\u540C\u3058\u4F4D\u7F6E\u3067\u3059\u3002\u7570\u306A\u308B2\u70B9\u76EE\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      dimState.refs.push(r);
    }
    clearAid();
    panel();
    status(dimensionInstruction());
    draw();
  }
  function syncChainSettings(v) {
    const mode = v.chainMode || chainMode;
    if (!["baseline", "chain"].includes(mode) || !Number.isFinite(v.height) || v.height <= 0 || v.height > 1e7 || !Number.isInteger(v.precision) || v.precision < 0 || v.precision > 6) throw Error("\u6587\u5B57\u9AD8\u3055\u3068\u6841\u6570\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (mode !== chainMode) chainState = null;
    chainMode = mode;
    dimDefaults = { ...dimDefaults, height: v.height, precision: v.precision };
  }
  function chainInstruction() {
    return !chainState ? "\u6700\u521D\u306E\u5186\u30FB\u5186\u306E\u4E2D\u5FC3\u30FB\u7AEF\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : chainState.phase === "second" ? "2\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5186\u5468\u3092\u9078\u3093\u3067\u3082\u4E2D\u5FC3\u3092\u6307\u5B9A\u3067\u304D\u307E\u3059\u3002" : chainState.phase === "place" ? "\u4E0A\u4E0B\u3067\u6C34\u5E73\u3001\u5DE6\u53F3\u3067\u5782\u76F4\u3002\u5BF8\u6CD5\u7DDA\u306E\u9AD8\u3055\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u78BA\u5B9A\u3002" : "\u6B21\u306E\u5186\u30FB\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u540C\u3058\u9AD8\u3055\u306B\u8FFD\u52A0\u3002Esc\u3067\u7D42\u4E86\u3002";
  }
  function chainPoint(p) {
    let best = null, score = 10 / view.s;
    for (const e of sceneEntities().filter((e2) => ["circle", "arc"].includes(e2.type))) {
      const d = Math.min(distance(e, p), hit(e, p));
      if (d < score) {
        score = d;
        best = e;
      }
    }
    if (best) {
      const point3 = { x: best.x, y: best.y }, ref = { kind: "center", entityId: best.id };
      snapPoint = point3;
      aidResult = { point: point3, ref, kind: "center", label: "\u5186\u306E\u4E2D\u5FC3" };
      return { point: point3, ref };
    }
    const point2 = snapped(p);
    return { point: point2, ref: aidResult?.ref ? structuredClone(aidResult.ref) : { kind: "fixed", ...point2 } };
  }
  function chainDimension(ref, p, placing = false) {
    const st = chainState, aRef = chainMode === "baseline" ? st.first : st.last, a = resolveRef(aRef, drawing.entities), b = resolveRef(ref, drawing.entities);
    let kind = st.kind;
    if (placing) {
      const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), outsideY = Math.max(Math.min(a.y, b.y) - p.y, p.y - Math.max(a.y, b.y), 0), outsideX = Math.max(Math.min(a.x, b.x) - p.x, p.x - Math.max(a.x, b.x), 0);
      kind = dx < 1e-8 ? "vertical" : dy < 1e-8 ? "horizontal" : outsideY >= outsideX ? "horizontal" : "vertical";
    }
    const q = placing ? p : st.placement;
    let e = { id: crypto.randomUUID(), type: "dimension", kind, refs: [structuredClone(aRef), structuredClone(ref)], x: kind === "horizontal" ? (a.x + b.x) / 2 : q.x, y: kind === "horizontal" ? q.y : (a.y + b.y) / 2, ...dimensionSizing(dimDefaults.height, drawing.paper.scale, dimDefaults.paperSized), precision: dimDefaults.precision, ...dimDefaults.dimensionFormat ? { dimensionFormat: dimDefaults.dimensionFormat } : {}, ...chainMode === "baseline" ? { ordinate: true } : {} };
    if (placing) e = { ...e, ...snapDimensionPlacement(e, drawing.entities, e, { enabled: dimDefaults.stackOn, spacing: dimDefaults.spacing / (dimDefaults.paperSized ? drawing.paper.scale : 1), accept: isVisible }) };
    dimensionLayout(e, drawing.entities);
    return e;
  }
  function chainClick(p) {
    syncChainSettings(readForm());
    if (chainState?.phase === "place") {
      const e = chainDimension(chainState.next, p, true), next = chainState.next;
      addEntity(e);
      chainState = { ...chainState, phase: "continue", kind: e.kind, placement: { x: e.x, y: e.y }, last: next, used: [chainState.first, next] };
    } else {
      const { point: point2, ref } = chainPoint(p);
      if (!chainState) {
        chainState = { phase: "second", first: ref, last: ref };
      } else if (chainState.phase === "second") {
        if (distance(resolveRef(chainState.first, drawing.entities), point2) < 1e-8) throw Error("\u7570\u306A\u308B2\u70B9\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        chainState.next = ref;
        chainState.phase = "place";
      } else {
        const coordinate = (q) => chainState.kind === "horizontal" ? q.x : q.y;
        if (chainState.used.some((r) => Math.abs(coordinate(resolveRef(r, drawing.entities)) - coordinate(point2)) < 1e-8)) throw Error("\u3053\u306E\u4F4D\u7F6E\u306E\u5BF8\u6CD5\u306F\u8FFD\u52A0\u6E08\u307F\u3067\u3059\u3002\u5225\u306E\u70B9\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        const e = chainDimension(ref, p);
        addEntity(e);
        chainState.last = ref;
        chainState.used.push(ref);
      }
    }
    clearAid();
    panel();
    draw();
    status(chainInstruction());
  }
  function paintChainPreview() {
    if (tool !== "chaindimension" || !chainState || !pointer) return;
    try {
      if (chainState.phase === "place") paint(chainDimension(chainState.next, pointer, true), uiColor("#ffc873"), true);
      else if (chainState.phase === "continue") {
        const ref = aidResult?.ref || { kind: "fixed", ...pointer };
        paint(chainDimension(ref, pointer), uiColor("#ffc873"), true);
      }
      for (const ref of [chainState.first, chainState.next].filter(Boolean)) {
        const q = screen(resolveRef(ref, drawing.entities));
        ctx.strokeStyle = uiColor("#ffc873");
        ctx.strokeRect(q.x - 5, q.y - 5, 10, 10);
      }
    } catch {
    }
  }
  function paintDimensionCenter() {
    if (!dimensionCenter || !dimensionDrag && !(tool === "dimension" && pointer && dimensionReady())) return;
    const p = screen(dimensionCenter);
    ctx.save();
    ctx.strokeStyle = uiColor("#66e0c4");
    ctx.fillStyle = uiColor("#66e0c4");
    ctx.setLineDash([]);
    ctx.strokeRect(p.x - 5, p.y - 5, 10, 10);
    ctx.restore();
  }
  function interactionPoint(p) {
    if(tool==="dimension"&&pointDimension47&&!dimensionReady())return pointDimensionSnap47(p);
    if (["chamfer", "fillet", "hatch"].includes(tool)) {
      clearAid();
      return p;
    }
    if (tool === "chaindimension") {
      if (chainState?.phase === "place") {
        clearAid();
        return p;
      }
      return chainPoint(p).point;
    }
    if (tool === "leader" && !leaderState) {
      clearAid();
      return p;
    }
    if (tool === "mirror" && repeat?.mode === "line") {
      clearAid();
      return p;
    }
    if (autoRoundTarget(p)) {
      snapPoint = null;
      aidResult = null;
      return p;
    }
    if (["select", "trim", "offset", "stretch", "centermark", "extend"].includes(tool) || tool === "dimension" && (!linearDim() || dimDefaults.source === "line" || dimensionReady())) {
      snapPoint = null;
      aidResult = null;
      return p;
    }
    return snapped(p);
  }
  function paintAnnotation(e, color, dash, es) {
    const l = annotationLayout(e, es);
    ctx.save();
    ctx.strokeStyle = l.invalid ? uiColor("#ff7d89") : color;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = layerFor(e, drawing.layers).width + (selected.has(e.id) ? 0.6 : 0);
    ctx.setLineDash(dash ? [6, 5] : layerDash(layerFor(e, drawing.layers)));
    ctx.beginPath();
    for (const [a, b] of l.lines) pathLine(screen(a), screen(b));
    for (const a of l.arcs) {
      const q = screen(a);
      ctx.moveTo(q.x + a.r * view.s * Math.cos(a.start), q.y - a.r * view.s * Math.sin(a.start));
      ctx.arc(q.x, q.y, a.r * view.s, -a.start, -a.start - a.sweep, true);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    for (const a of l.arrows) {
      const q = screen(a.tip), v = { x: a.dir.x, y: -a.dir.y }, size = e.height * 0.85 * view.s;
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x + v.x * size - v.y * size * 0.3, q.y + v.y * size + v.x * size * 0.3);
      ctx.lineTo(q.x + v.x * size + v.y * size * 0.3, q.y + v.y * size - v.x * size * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    for (const t2 of l.textRuns || [l.text]) {
      const q = screen(t2);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(-t2.rotation * Math.PI / 180);
      ctx.font = `${t2.height * view.s}px monospace`;
      ctx.textAlign = t2.align;
      ctx.textBaseline = t2.top ? "top" : "middle";
      t2.text.split("\n").forEach((row, i) => ctx.fillText(row, 0, i * t2.height * view.s * 1.35));
      ctx.restore();
    }
    const t = l.text;
    if (selected.has(e.id) && !dash && !e.block) {
      const box2 = textBox(t);
      ctx.strokeStyle = uiColor("#66e0c4");
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      box2.forEach((p, i) => pathLine(screen(p), screen(box2[(i + 1) % 4])));
      ctx.stroke();
      for (const p of box2) {
        const q = screen(p);
        ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
      }
    }
    ctx.restore();
  }
  function paintDimensionKind(kind) {
    const automatic = dimDefaults.kind === "auto" && kind !== "angular", label = (automatic ? dimState.override ? "\u56FA\u5B9A\uFF1A" : "\u81EA\u52D5\uFF1A" : "") + dimNames[kind] + (automatic ? " \xB7 Tab\u3067\u5207\u66FF" : "");
    $("dim-preview-kind").textContent = label;
    const p = screen(pointer);
    ctx.save();
    ctx.font = '14px "Segoe UI",sans-serif';
    const width2 = ctx.measureText(label).width + 16, x = Math.max(4, Math.min(w - width2 - 4, p.x + 16)), y = Math.max(4, Math.min(h - 31, p.y + 18));
    ctx.fillStyle = uiColor("#17232f");
    ctx.fillRect(x, y, width2, 27);
    ctx.strokeStyle = uiColor("#816b42");
    ctx.strokeRect(x, y, width2, 27);
    ctx.fillStyle = uiColor("#ffd997");
    ctx.fillText(label, x + 8, y + 18);
    ctx.restore();
  }
  function paintAnnotationPreview() {
    if (tool === "dimension" && !dimensionDrag) {
      const ids = new Set(dimState.refs.map((r) => r.entityId));
      for (const e of drawing.entities.filter((e2) => ids.has(e2.id))) paint(e, uiColor("#ffc873"), true);
      if (pointer && dimensionReady()) {
        try {
          const preview = newDimension(pointer);
          paint(preview, uiColor("#ffc873"), true);
          paintDimensionKind(preview.kind);
          const edge = secondSmartEdge(pointer);
          if (edge) {
            paint(drawing.entities.find((e) => e.id === edge.entityId), uiColor("#66e0c4"), true);
            $("dim-preview-kind").textContent = "\u30AF\u30EA\u30C3\u30AF\u30672\u672C\u306E\u7DDA\u306E\u89D2\u5EA6\u3092\u6307\u5B9A";
          }
        } catch (err) {
          $("dim-preview-kind").textContent = err.message;
        }
      }
    }
    if (tool === "text" && pointer && textDefaults.text.trim() && textDefaults.height > 0) paint({ ...textDefaults, type: "text", id: "text-preview", x: pointer.x, y: pointer.y }, uiColor("#66e0c4"), true);
  }
  function cancelStretch() {
    stretch = null;
    $("stretch-popup").hidden = true;
    $("stretch-hint").hidden = true;
    $("geometry").inert = false;
  }
  function stretchHint(message) {
    $("stretch-message").textContent = message;
    $("stretch-hint").hidden = false;
    $("stretch-confirm").hidden = stretch?.phase !== "preview";
    status(message);
  }
  function openStretch(d, pixel) {
    if (tool !== "stretch") return false;
    try {
      requireLayerSelection(/* @__PURE__ */ new Set([d.id, ...d.refs.flatMap((r) => [r.entityId, r.otherId].filter(Boolean))]));
    } catch (err) {
      status(err.message);
      return false;
    }
    if (d.block || ["diameter", "radius"].includes(d.kind) && d.refs.some((r) => drawing.entities.some((e) => e.id === r.entityId && e.block))) {
      status("\u5F62\u72B6\u3092\u5909\u66F4\u3059\u308B\u306B\u306F\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    if (!stretchSupported(d)) {
      status("\u6C34\u5E73\u30FB\u5782\u76F4\u30FB\u5B9F\u8DDD\u96E2\u3001\u5186\u306E\u76F4\u5F84\u30FB\u534A\u5F84\u5BF8\u6CD5\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    let value;
    try {
      value = dimensionLayout(d, drawing.entities).value;
    } catch (err) {
      status(err.message);
      return false;
    }
    if (d.refs.some((r) => r.kind === "intersection")) {
      status("\u4EA4\u70B9\u3092\u57FA\u6E96\u306B\u3057\u305F\u5BF8\u6CD5\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002\u7AEF\u70B9\u30FB\u4E2D\u70B9\u306E\u5BF8\u6CD5\u3092\u4F7F\u3063\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    const radial = ["diameter", "radius"].includes(d.kind);
    if (radial && drawing.entities.find((e) => e.id === d.refs[0].entityId)?.type !== "circle") {
      status("\u5186\u5F27\u306E\u534A\u5F84\u5909\u66F4\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002\u5186\u306E\u5BF8\u6CD5\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    selected = /* @__PURE__ */ new Set([d.id]);
    panel();
    stretch = { phase: "input", radial, dimensionId: d.id, current: value, box: null, preview: null };
    $("geometry").inert = true;
    const form = $("stretch-popup");
    form.hidden = false;
    form.style.left = Math.max(8, Math.min(w - 196, pixel.x + 12)) + "px";
    form.style.top = Math.max(8, Math.min(h - 136, pixel.y + 12)) + "px";
    $("stretch-label").textContent = radial ? d.kind === "diameter" ? "\u76F4\u5F84 \u2300 (mm)" : "\u534A\u5F84 R (mm)" : "\u5BF8\u6CD5 (mm)";
    $("stretch-value").value = String(value);
    $("stretch-error").textContent = "";
    $("stretch-value").focus();
    $("stretch-value").select();
    update();
    return true;
  }
  function submitStretch(event) {
    event.preventDefault();
    if (!stretch) return;
    const raw = $("stretch-value").value.trim(), target = Number(raw);
    if (!raw || !Number.isFinite(target) || target <= 0 || target > 1e7) {
      $("stretch-error").textContent = "0\u3088\u308A\u5927\u304D\u3044\u5BF8\u6CD5\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (Math.abs(target - stretch.current) < 1e-9) {
      $("stretch-error").textContent = "\u73FE\u5728\u3068\u7570\u306A\u308B\u5BF8\u6CD5\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    stretch.target = target;
    if (stretch.radial) {
      try {
        stretch.preview = circleStretchPreview(drawing.entities, stretch.dimensionId, target);
        assertLayerChanges(drawing.entities, stretch.preview.entities, drawing.layers);
        stretch.phase = "preview";
        $("stretch-popup").hidden = true;
        canvas.focus();
        stretchHint(`${stretch.current} \u2192 ${target} mm\uFF5C\u4E2D\u5FC3\u56FA\u5B9A\u3002Enter\u3067\u78BA\u5B9A\u3001Esc\u3067\u53D6\u6D88\u3002`);
        draw();
      } catch (err) {
        $("stretch-error").textContent = err.message;
      }
      return;
    }
    stretch.phase = "range";
    $("stretch-popup").hidden = true;
    canvas.focus();
    stretchHint(`\u5909\u66F4\u5F8C ${target} mm\uFF1A\u52D5\u304B\u3059\u7AEF\u70B9\u30FB\u5186\u4E2D\u5FC3\u30FB\u30D6\u30ED\u30C3\u30AF\u4E2D\u5FC3\u3092\u30C9\u30E9\u30C3\u30B0\u3067\u56F2\u3093\u3067\u304F\u3060\u3055\u3044\u3002Esc\u3067\u30AD\u30E3\u30F3\u30BB\u30EB\u3002`);
    draw();
  }
  function finishStretchRange(p) {
    if (!stretch?.box) return;
    stretch.box.b = p;
    try {
      const visibleResult = stretchPreview(drawing.entities, stretch.dimensionId, stretch.target, stretch.box.a, p, sceneEntities());
      stretch.preview = { ...visibleResult, entities: drawing.entities.map((e) => visibleResult.entities.find((q) => q.id === e.id) || e) };
      assertLayerChanges(drawing.entities, stretch.preview.entities, drawing.layers);
      stretch.phase = "preview";
      stretchHint(`${stretch.current} \u2192 ${stretch.target} mm\uFF5C${stretch.preview.chosen.length}\u70B9\uFF08\u7AEF\u70B9\u30FB\u5186\uFF0F\u30D6\u30ED\u30C3\u30AF\u4E2D\u5FC3\uFF09\u3092\u79FB\u52D5\u3002Enter\u3067\u78BA\u5B9A\u3001\u56F2\u307F\u76F4\u3057\u3067\u518D\u9078\u629E\u3001Esc\u3067\u53D6\u6D88\u3002`);
    } catch (err) {
      stretch.preview = null;
      stretch.phase = "range";
      stretchHint(err.message + " Esc\u3067\u30AD\u30E3\u30F3\u30BB\u30EB\u3002");
    }
    draw();
  }
  function confirmStretch() {
    if (stretch?.phase !== "preview") return;
    const result2 = stretch.preview;
    cancelStretch();
    commit(result2.entities, `${result2.current} \u2192 ${result2.target} mm\u306B\u30B9\u30C8\u30EC\u30C3\u30C1\u3057\u307E\u3057\u305F`);
    panel();
    canvas.focus();
  }
  function paintStretch() {
    if (!stretch || stretch.phase === "input") return;
    const b = stretch.box;
    if (b) {
      const a = screen(b.a), p = screen(b.b);
      ctx.save();
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.fillStyle = uiColor("#ffc87315");
      ctx.setLineDash([5, 4]);
      ctx.fillRect(a.x, a.y, p.x - a.x, p.y - a.y);
      ctx.strokeRect(a.x, a.y, p.x - a.x, p.y - a.y);
      ctx.setLineDash([]);
      for (const q of endpointsInWindow(sceneEntities(), b.a, b.b)) {
        const t = screen(q.point);
        ctx.fillStyle = uiColor("#ffc873");
        ctx.fillRect(t.x - 4, t.y - 4, 8, 8);
      }
      ctx.restore();
    }
    if (stretch.preview) {
      for (const e of drawing.entities.filter((e2) => stretch.preview.changedIds.includes(e2.id))) paint(e, uiColor("#ad6e76"), true);
      for (const e of stretch.preview.entities.filter((e2) => stretch.preview.changedIds.includes(e2.id))) paint(e, uiColor("#66e0c4"), false, stretch.preview.entities);
    }
  }
  $("stretch-popup").onsubmit = submitStretch;
  $("stretch-input-cancel").onclick = $("stretch-cancel").onclick = () => {
    cancelStretch();
    canvas.focus();
    draw();
    status("\u30B9\u30C8\u30EC\u30C3\u30C1\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
  };
  $("stretch-confirm").onclick = confirmStretch;
  function renderPanel() {
    if (tool === "hole56") {
      $("geometry").hidden = true;
      $("instruction").textContent = window.holeInstruction59 ? window.holeInstruction59() : "";
      return;
    }
    if (tool === "paste") {
      $("geometry").hidden = true;
      $("instruction").textContent = "\u30AF\u30EA\u30C3\u30AF\u3067\u8CBC\u308A\u4ED8\u3051\u3002Esc\u3067\u53D6\u6D88\u3002\u30B3\u30D4\u30FC\u7BC4\u56F2\u306E\u5DE6\u4E0B\u304C\u57FA\u6E96\u70B9\u3067\u3059\u3002";
      return;
    }
    if (["rotate", "scale", "measure"].includes(tool)) {
      $("geometry").hidden = tool === "measure";
      if (tool !== "measure") {
        $("fields").innerHTML = field("baseX", "\u57FA\u6E96 X (mm)", affineState?.base?.x ?? 0) + field("baseY", "\u57FA\u6E96 Y (mm)", affineState?.base?.y ?? 0) + field("affineValue", tool === "rotate" ? "\u89D2\u5EA6 (\xB0)" : "\u500D\u7387", tool === "rotate" ? 90 : 1) + choices("affineCopy", "\u5143\u306E\u56F3\u5F62", { no: "\u5909\u66F4", yes: "\u6B8B\u3057\u3066\u8907\u5199" }, "no") + (tool === "scale" ? choices("affineText", "\u6587\u5B57\u30FB\u77E2\u5370", { no: "\u5927\u304D\u3055\u3092\u7DAD\u6301", yes: "\u4E00\u7DD2\u306B\u62E1\u5927\u7E2E\u5C0F" }, "no") : "");
        $("apply").textContent = "\u30D7\u30EC\u30D3\u30E5\u30FC\u3057\u3066\u78BA\u5B9A";
      }
      $("selection").textContent = selected.size ? selected.size + " \u56F3\u5F62\u3092\u9078\u629E\u4E2D" : "";
      $("instruction").textContent = tool === "measure" ? "\u8DDD\u96E2\u306F2\u70B9\u3001\u89D2\u5EA6\u306F3\u70B9\u307E\u305F\u306F2\u672C\u306E\u76F4\u7DDA\u3067\u8A08\u6E2C\u3002Esc\u3067\u7D42\u4E86\u3002" : !selected.size ? "\u9078\u629E\u30C4\u30FC\u30EB\u3067\u5BFE\u8C61\u3092\u9078\u3076\u304B\u3001\u56F3\u5F62\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : !affineState?.base ? "\u57FA\u6E96\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3001Enter\u3067\u78BA\u5B9A\u3002";
      return;
    }
    if (extraPanel()) return;
    if (tool === "paper-position") {
      $("geometry").hidden = true;
      $("selection").textContent = "";
      $("instruction").textContent = "\u7528\u7D19\u306E\u4E2D\u5FC3\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002Esc\u3067\u53D6\u6D88\u3002";
      return;
    }
    if (["block-create", "block-insert"].includes(tool)) {
      $("geometry").hidden = true;
      $("selection").textContent = "";
      $("instruction").textContent = blockState?.phase === "base" ? "\u30D6\u30ED\u30C3\u30AF\u306E\u57FA\u6E96\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u7AEF\u70B9\u30FB\u4E2D\u5FC3\u306B\u30B9\u30CA\u30C3\u30D7\u3067\u304D\u307E\u3059\u3002" : tool === "block-insert" ? "\u57FA\u6E96\u70B9\u3092\u5408\u308F\u305B\u3066\u30AF\u30EA\u30C3\u30AF\u3067\u914D\u7F6E\u3002\u7D9A\u3051\u3066\u914D\u7F6E\u3067\u304D\u307E\u3059\u3002Esc\u3067\u7D42\u4E86\u3002" : "\u540D\u524D\u3068\u4FDD\u5B58\u5148\u3092\u5165\u529B\u3057\u3066\u3001\u57FA\u6E96\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (tool === "select" && drawing.entities.some((e2) => selected.has(e2.id) && e2.block)) {
      $("geometry").hidden = true;
      const groups = new Set(drawing.entities.filter((e2) => selected.has(e2.id) && e2.block).map((e2) => e2.block.id));
      $("selection").textContent = groups.size + " \u30D6\u30ED\u30C3\u30AF\u3092\u9078\u629E\u4E2D";
      $("instruction").textContent = "\u79FB\u52D5\u30FB\u30B3\u30D4\u30FC\u30FB\u524A\u9664\u306F\u30D6\u30ED\u30C3\u30AF\u5168\u4F53\u306B\u9069\u7528\u3002\u4E2D\u8EAB\u3092\u7DE8\u96C6\u3059\u308B\u3068\u304D\u306F\u300C\u30D6\u30ED\u30C3\u30AF\u89E3\u9664\u300D\u3002";
      return;
    }
    if (tool === "chaindimension") {
      $("geometry").hidden = false;
      $("selection").textContent = "";
      $("fields").innerHTML = choices("chainMode", "\u9023\u7D9A\u5BF8\u6CD5\u306E\u65B9\u5F0F", { baseline: "\u5171\u901A\u57FA\u6E96\uFF0820\u30FB40\u30FB60\uFF09", chain: "\u96A3\u540C\u58EB\uFF0820\u30FB20\u30FB20\uFF09" }, chainMode) + field("height", dimDefaults.paperSized ? "\u6587\u5B57\u9AD8\u3055\uFF08\u7D19\u9762mm\uFF09" : "\u6587\u5B57\u9AD8\u3055 (mm)", dimDefaults.height) + field("precision", "\u5C0F\u6570\u70B9\u4EE5\u4E0B\u306E\u6841\u6570", dimDefaults.precision);
      $("instruction").textContent = chainInstruction();
      $("apply").textContent = "\u8A2D\u5B9A\u3092\u9069\u7528";
      return;
    }
    if (constructionTools.includes(tool)) {
      $("geometry").hidden = true;
      $("selection").textContent = "";
      $("instruction").textContent = "\u901A\u904E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u9023\u7D9A\u914D\u7F6E\u3002Esc\u3067\u7D42\u4E86\u3002\u88DC\u52A9\u7DDA\u306E\u4EA4\u70B9\u306F\u300C\u4EA4\u70B9\u300D\u30B9\u30CA\u30C3\u30D7\u3067\u5229\u7528\u3067\u304D\u307E\u3059\u3002";
      return;
    }
    const e = drawing.entities.find((e2) => selected.has(e2.id));
    let html = "";
    $("selection").textContent = selected.size ? selected.size + " \u56F3\u5F62\u3092\u9078\u629E\u4E2D" : "";
    $("geometry").hidden = false;
    if (tool === "leader" || tool === "extend") {
      $("geometry").hidden = true;
      $("instruction").textContent = tool === "extend" ? "\u4F38\u3070\u3057\u305F\u3044\u7AEF\u306B\u8FD1\u3044\u5074\u3078\u30AB\u30FC\u30BD\u30EB\u3092\u91CD\u306D\u3001\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3066\u30AF\u30EA\u30C3\u30AF\u3002" : !leaderState ? "\u6CE8\u8A18\u306E\u77E2\u5370\u3092\u4ED8\u3051\u308B\u56F3\u5F62\u4E0A\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : !leaderState.bend ? "\u5F15\u51FA\u7DDA\u306E\u6298\u308C\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : leaderState.phase === "input" ? "\u6587\u5B57\u3092\u5165\u529B\u3057\u3001\u78BA\u5B9A\u30DC\u30BF\u30F3\u307E\u305F\u306FCtrl\uFF0BEnter\u3002" : "\u5DE6\u53F3\u3078\u52D5\u304B\u3057\u3066\u6587\u5B57\u306E\u958B\u59CB\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u6C34\u5E73\u7DDA\u306F\u6587\u5B57\u5E45\u306B\u5408\u308F\u305B\u3066\u5EF6\u3073\u307E\u3059\u3002";
      return;
    }
    if (repeatTools.includes(tool)) {
      $("geometry").hidden = true;
      $("instruction").textContent = repeat ? $("repeat-instruction").textContent : "\u9078\u629E\u30C4\u30FC\u30EB\u3067\u5BFE\u8C61\u3092\u9078\u3093\u3067\u304B\u3089\u3001\u3053\u306E\u30C4\u30FC\u30EB\u3092\u62BC\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (tool === "centermark" || tool === "select" && e?.type === "centermark") {
      $("geometry").hidden = true;
      $("instruction").textContent = tool === "centermark" ? "\u4E2D\u5FC3\u7DDA\u3092\u8FFD\u52A0\u3059\u308B\u5186\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5186\u5468\u304B\u3089\u5C11\u3057\u306F\u307F\u51FA\u3059\u5341\u5B57\u306E\u4E00\u70B9\u9396\u7DDA\u3092\u8FFD\u52A0\u3057\u307E\u3059\u3002" : "\u5186\u306B\u8FFD\u5F93\u3059\u308B\u4E2D\u5FC3\u7DDA\u3067\u3059\u3002\u524A\u9664\u3059\u308B\u3068\u4E2D\u5FC3\u7DDA\u3060\u3051\u3092\u53D6\u308A\u9664\u3051\u307E\u3059\u3002";
      return;
    }
    if (tool === "stretch") {
      $("geometry").hidden = true;
      $("instruction").textContent = "\u5909\u66F4\u3059\u308B\u5BF8\u6CD5\u5024\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u8DDD\u96E2\u306F\u7AEF\u70B9\u30FB\u5186\u4E2D\u5FC3\u3092\u56F2\u307F\u3001\u76F4\u5F84\u30FB\u534A\u5F84\u306F\u4E2D\u5FC3\u56FA\u5B9A\u3067\u5909\u66F4\u3057\u307E\u3059\u3002";
      return;
    }
    if (tool === "select" && selected.size === 1 && e && isAnnotation(e)) {
      html = e.type === "leader" ? leaderFields(e) : e.type === "text" ? textFields(e) : dimensionFields(e, true);
      $("instruction").textContent = e.type === "leader" ? "\u6587\u7AE0\u30FB\u6587\u5B57\u9AD8\u3055\u30FB\u914D\u7F6E\u4F4D\u7F6E\u3092\u7DE8\u96C6\u3067\u304D\u307E\u3059\u3002\u79FB\u52D5\u30C4\u30FC\u30EB\u3067\u306F\u6298\u308C\u70B9\u3068\u6587\u5B57\u3092\u307E\u3068\u3081\u3066\u79FB\u52D5\u3057\u307E\u3059\u3002" : e.type === "text" ? "\u5185\u5BB9\u30FB\u6587\u5B57\u9AD8\u3055\u30FB\u56DE\u8EE2\u89D2\u30FB\u914D\u7F6E\u4F4D\u7F6E\u3092\u7DE8\u96C6\u3067\u304D\u307E\u3059\u3002" : "\u8868\u793A\u5024\u306F\u5F62\u72B6\u304B\u3089\u81EA\u52D5\u8A08\u7B97\u3002\u914D\u7F6E\u4F4D\u7F6E\u3068\u8868\u793A\u8A2D\u5B9A\u3092\u5909\u66F4\u3067\u304D\u307E\u3059\u3002";
      $("apply").textContent = "\u5909\u66F4\u3092\u9069\u7528";
    } else if (tool === "text") {
      html = textFields(textDefaults);
      $("instruction").textContent = "\u5185\u5BB9\u3092\u5165\u529B \u2192 \u914D\u7F6E\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u6570\u5024\u306EX\u30FBY\u3067\u914D\u7F6E\u3059\u308B\u5834\u5408\u306F\u300C\u6587\u5B57\u3092\u8FFD\u52A0\u300D\u3002";
      $("apply").textContent = "\u6587\u5B57\u3092\u8FFD\u52A0";
    } else if (tool === "dimension") {
      html = dimensionFields(dimDefaults);
      $("instruction").textContent = dimensionInstruction();
      $("apply").textContent = "\u8A2D\u5B9A\u3092\u9069\u7528";
    } else if (tool === "select") {
      if (selected.size > 1) {
        $("geometry").hidden = true;
        $("instruction").textContent = "\u79FB\u52D5\u30FB\u30B3\u30D4\u30FC\u3067\u307E\u3068\u3081\u3066\u64CD\u4F5C\u3067\u304D\u307E\u3059\u3002Shift\uFF0B\u30AF\u30EA\u30C3\u30AF\u3067\u9078\u629E\u3092\u8FFD\u52A0\u30FB\u89E3\u9664\u3002";
        return;
      }
      if (!e) {
        $("geometry").hidden = true;
        $("instruction").textContent = "\u56F3\u5F62\u3092\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u79FB\u52D5\u3002Shift\uFF0B\u30AF\u30EA\u30C3\u30AF\u3067\u8FFD\u52A0\u30FB\u89E3\u9664\u3002\u7A7A\u767D\u304B\u3089\u30C9\u30E9\u30C3\u30B0\u3067\u7BC4\u56F2\u9078\u629E\u3002Ctrl\uFF0BA\u3067\u5168\u9078\u629E\u3002";
        return;
      }
      html = field("x", "X (mm)", e.x) + field("y", "Y (mm)", e.y);
      if (["circle", "arc"].includes(e.type)) {
        html += field("diameter", "\u76F4\u5F84 (mm)", round(e.r * 2));
        if (e.type === "arc") html += field("startAngle", "\u958B\u59CB\u89D2 (\xB0)", round(e.start * 180 / Math.PI)) + field("sweep", "\u5186\u5F27\u89D2 (\xB0)", round(e.sweep * 180 / Math.PI));
      } else if (e.type === "construction") html += field("angle", "\u89D2\u5EA6 (\xB0)", e.angle);
      else html += field("x2", "\u7D42\u70B9 X (mm)", e.x2) + field("y2", "\u7D42\u70B9 Y (mm)", e.y2);
      $("instruction").textContent = names2[e.type] + "\u3092\u9078\u629E\u4E2D\u3002\u6570\u5024\u3092\u5909\u66F4\u3057\u3066\u9069\u7528\u3067\u304D\u307E\u3059\u3002";
      $("apply").textContent = "\u5909\u66F4\u3092\u9069\u7528";
    } else if (tool === "move" || tool === "copy") {
      html = field("dx", "\u0394X (mm)", 10) + field("dy", "\u0394Y (mm)", 0);
      $("instruction").textContent = e ? "\u6570\u5024\u3067\u79FB\u52D5\u91CF\u3092\u6307\u5B9A\u3001\u307E\u305F\u306F\u57FA\u6E96\u70B9 \u2192 \u79FB\u52D5\u5148\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : "\u5148\u306B\u79FB\u52D5\u30FB\u30B3\u30D4\u30FC\u3059\u308B\u56F3\u5F62\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
      $("apply").textContent = tool === "move" ? "\u79FB\u52D5\u3092\u9069\u7528" : "\u30B3\u30D4\u30FC\u3092\u4F5C\u6210";
    } else if (tool === "offset") {
      html = field("offset", "\u8DDD\u96E2 (mm)", offsetDistance);
      $("instruction").textContent = e ? "\u4F5C\u6210\u3059\u308B\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3066\u78BA\u5B9A\u3057\u307E\u3059\u3002" : "\u8DDD\u96E2\u3092\u5165\u529B\u3057\u3001\u5143\u306E\u56F3\u5F62\u3092\u30AF\u30EA\u30C3\u30AF \u2192 \u4F5C\u6210\u3059\u308B\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5143\u306E\u56F3\u5F62\u306F\u6B8B\u308A\u307E\u3059\u3002";
      $("apply").textContent = "\u8DDD\u96E2\u3092\u8A2D\u5B9A";
    } else if (tool === "trim") {
      $("geometry").hidden = true;
      $("instruction").textContent = "\u307B\u304B\u306E\u56F3\u5F62\u3068\u306E\u4EA4\u70B9\u3067\u533A\u5207\u3089\u308C\u305F\u3001\u6D88\u3059\u90E8\u5206\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u8D64\u3044\u30D7\u30EC\u30D3\u30E5\u30FC\u304C\u524A\u9664\u7BC4\u56F2\u3067\u3059\u3002\u9577\u65B9\u5F62\u306F\u7DDA\u5206\u3001\u5186\u306F\u5186\u5F27\u306B\u306A\u308A\u307E\u3059\u3002";
      return;
    } else {
      html = field("x", tool === "circle" ? "\u4E2D\u5FC3 X (mm)" : "\u59CB\u70B9 X (mm)", start?.x ?? 0) + field("y", tool === "circle" ? "\u4E2D\u5FC3 Y (mm)" : "\u59CB\u70B9 Y (mm)", start?.y ?? 0);
      if (["line", "centerline"].includes(tool)) html += field("length", "\u9577\u3055 (mm)", 100) + field("angle", "\u89D2\u5EA6 (\xB0)", 0);
      if (tool === "rect") html += field("width", "\u5E45 (mm)", 100) + field("height", "\u9AD8\u3055 (mm)", 60);
      if (tool === "circle") html += field("diameter", "\u76F4\u5F84 (mm)", 5);
      $("instruction").textContent = tool === "circle" ? "中心 → 円周の点をクリック。数字キーで直径（R付きで半径）を直接入力できます。" : "始点 → 終点の2点をクリック。数字キーで 長さ／dX,dY／長さ<角度 を直接入力できます。";
      $("apply").textContent = "\u56F3\u5F62\u3092\u8FFD\u52A0";
    }
    $("fields").innerHTML = html;
  }
  var appearanceColors = { "#202020": "\u9ED2", "#ffffff": "\u767D", "#c44c5e": "\u8D64", "#d59636": "\u9EC4", "#47856c": "\u7DD1", "#437ec0": "\u9752", "#8665ad": "\u7D2B" };
  function selectedEntities() {
    return drawing.entities.filter((e) => selected.has(e.id));
  }
  function styleSelectionLocked(es) {
    try {
      assertLayerSelection(drawing.entities, new Set(es.map((e) => e.id)), drawing.layers);
      return false;
    } catch {
      return true;
    }
  }
  function renderAppearanceControls() {
    renderRegisteredColors();const es = selectedEntities(), defaults = drawing.creationAppearance || {}, color = appearanceValue(es, "color", defaults), line = appearanceValue(es, "lineType", defaults), locked = es.length > 0 && styleSelectionLocked(es);
    $("appearance-target").textContent = es.length ? `\u9078\u629E\u56F3\u5F62\u306E\u8A2D\u5B9A \xB7 ${es.length}\u4EF6` : "\u4F5C\u6210\u8A2D\u5B9A";
    const custom = color !== "inherit" && color !== "mixed" && !appearanceColors[color];
    $("object-color").innerHTML = (color === "mixed" ? '<option value="mixed" disabled>\u6DF7\u5728</option>' : "") + '<option value="inherit">\u30EC\u30A4\u30E4\u30FC\u306B\u5F93\u3046</option>' + Object.entries(appearanceColors).map(([k, v]) => `<option value="${k}">${v}</option>`).join("") + (custom ? `<option value="${color}">${color}</option>` : "") + '<option value="custom">\u305D\u306E\u4ED6\u306E\u8272\u2026</option>';
    $("object-color").value = color;
    $("object-color-picker").value = color.startsWith("#") ? color : "#b85c6b";
    $("object-line-type").innerHTML = (line === "mixed" ? '<option value="mixed" disabled>\u6DF7\u5728</option>' : "") + '<option value="inherit">\u30EC\u30A4\u30E4\u30FC\u306B\u5F93\u3046</option><option value="solid">\u2501\u2501\u2501\u2501 \u5B9F\u7DDA</option><option value="dashed">\u2504\u2504\u2504\u2504 \u7834\u7DDA</option><option value="dashdot">\u2501\xB7\u2501\xB7 \u4E00\u70B9\u9396\u7DDA</option>';
    $("object-line-type").value = line;
    for (const id of ["object-color", "object-color-picker", "object-line-type"]) $(id).disabled = locked;
    $("appearance-target").title = locked ? "\u30ED\u30C3\u30AF\u3055\u308C\u305F\u56F3\u5F62\u3092\u542B\u3080\u305F\u3081\u5909\u66F4\u3067\u304D\u307E\u305B\u3093" : es.length ? "\u9078\u629E\u3057\u305F\u56F3\u5F62\u3060\u3051\u3092\u5909\u66F4\u3057\u307E\u3059" : "\u9078\u629E\u89E3\u9664\u4E2D\u306F\u3001\u3053\u308C\u304B\u3089\u4F5C\u56F3\u3059\u308B\u56F3\u5F62\u306E\u521D\u671F\u8A2D\u5B9A\u3067\u3059";
    const effective = es[0] || { type: "line", userLayer: currentUserLayer(), appearance: defaults }, style = layerFor(effective, drawing.layers);
    if (color === "inherit") $("object-color-picker").value = displayLayerColor(style);
    $("object-line-preview").setAttribute("stroke-dasharray", line === "mixed" ? "2 3" : layerDash(style).join(" "));
    $("object-line-preview").setAttribute("stroke", displayLayerColor(style));
  }
  function setObjectAppearance(key, value) {
    try {
      const es = selectedEntities();
      if (es.length) {
        assertLayerSelection(drawing.entities, selected, drawing.layers);
        const next = drawing.entities.map((e) => selected.has(e.id) ? { ...e, appearance: appearancePatch(e.appearance, key, value) } : e);
        if (JSON.stringify(next) !== JSON.stringify(drawing.entities)) {
          drawing.commit(next);
          status("\u9078\u629E\u3057\u305F\u56F3\u5F62\u306E" + (key === "color" ? "\u8272" : "\u7DDA\u7A2E") + "\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
        }
      } else {
        drawing.creationAppearance = appearancePatch(drawing.creationAppearance, key, value);
        status("\u3053\u308C\u304B\u3089\u4F5C\u56F3\u3059\u308B\u56F3\u5F62\u306E" + (key === "color" ? "\u8272" : "\u7DDA\u7A2E") + "\u3092\u8A2D\u5B9A\u3057\u307E\u3057\u305F");
      }
      update();
    } catch (e) {
      status(e.message);
      renderAppearanceControls();
    }
  }
  function renderObjectProperties() {
    const info = selectionProperties(selectedEntities(), drawing.layers);
    $("object-properties-title").textContent = info.title;
    $("object-properties-values").innerHTML = info.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("object-properties-note").textContent = info.note;
  }
  function selectPropertiesPane(mode) {
    propertiesMode = mode === "object" ? "object" : "drawing";
    $("drawing-pane").hidden = propertiesMode !== "drawing";
    $("object-properties-pane").hidden = propertiesMode !== "object";
    for (const [id, key] of [["properties-drawing-tab", "drawing"], ["properties-object-tab", "object"]]) {
      $(id).setAttribute("aria-selected", String(propertiesMode === key));
      $(id).tabIndex = propertiesMode === key ? 0 : -1;
    }
    renderObjectProperties();
  }
  $("object-color").onchange = () => {
    const value = $("object-color").value;
    if (value === "custom") {
      renderAppearanceControls();
      $("object-color-picker").click();
    } else setObjectAppearance("color", value);
  };
  $("object-color-picker").onchange = () => setObjectAppearance("color", $("object-color-picker").value);
  $("object-line-type").onchange = () => setObjectAppearance("lineType", $("object-line-type").value);
  $("properties-drawing-tab").onclick = () => selectPropertiesPane("drawing");
  $("properties-object-tab").onclick = () => selectPropertiesPane("object");
  for (const id of ["properties-drawing-tab", "properties-object-tab"]) $(id).addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      selectPropertiesPane(e.key === "Home" ? "drawing" : e.key === "End" ? "object" : propertiesMode === "drawing" ? "object" : "drawing");
      $(propertiesMode === "drawing" ? "properties-drawing-tab" : "properties-object-tab").focus();
    }
  });
  function panel() {
    renderAppearanceControls();
    renderObjectProperties();
    renderLayerPreview();
    renderBlockLibrary();
    renderPanel();if(tool==='centerline'){$('fields').innerHTML+=field('centerOverrun','両端のはみ出し（用紙上 mm）',centerOverrun);$('geometry').hidden=false;}
    let guide2 = $("instruction").textContent;
    if (start && ["line", "centerline", "rect", "circle", "move", "copy"].includes(tool)) guide2 = tool === "circle" ? "\u5186\u5468\u4E0A\u306E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : tool === "move" || tool === "copy" ? tool === "copy" ? "\u914D\u7F6E\u5148\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u7D9A\u3051\u3066\u8907\u5199\u3001Esc\u3067\u7D42\u4E86\u3002" : "\u79FB\u52D5\u5148\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u7D42\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
    if(tool==="balloon")guide2=balloonState42?"番号の配置位置をクリック":"対象の図形 → 番号の配置位置をクリック";if(tool==="basecopy")guide2="コピーの基準点をクリック。貼り付けはCtrl＋V";if(tool==="bom-place")guide2="部品表の左上をクリック";$("operation-guide").textContent = names2[tool] + "：" + guide2;
  }
  function selectMenu(tab) {
    $("sketch-workbench").hidden = tab !== "sketch";
    for (const name of ["sketch", "favorites", "layout", "output", "settings"]) {
      const active = name === tab;
      $("menu-" + name).hidden = !active;
      $("tab-" + name).setAttribute("aria-selected", String(active));
      $("tab-" + name).tabIndex = active ? 0 : -1;
    }
    layoutRibbon();
  }
  function toggleProperties(open) {
    if(!open&&productUI?.pinned('properties'))return;if (open) {
      closePaperSettings();
      toggleAids(false);
      showLayers(false);
      draw();
    }
    $("properties").hidden = !open;
    $("toggle-properties").setAttribute("aria-expanded", String(open));
    if (!open && $("properties").contains(document.activeElement)) $("toggle-properties").focus();
  }
  function toggleAids(open) {
    if(!open&&productUI?.pinned('aid-settings'))return;if (open) {
      closePaperSettings();
      toggleProperties(false);
      showLayers(false);
      draw();
    }
    $("aid-settings").hidden = !open;
    $("toggle-aids").setAttribute("aria-expanded", String(open));
    if (open) $("close-aids").focus();
    else if ($("aid-settings").contains(document.activeElement)) $("toggle-aids").focus();
  }
  document.querySelectorAll("[data-menu]").forEach((b) => {
    b.onclick = () => selectMenu(b.dataset.menu);
    b.addEventListener("keydown", (e) => {
      const tabs = ["sketch", "favorites", "layout", "output", "settings"], i = tabs.indexOf(b.dataset.menu);
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
        selectMenu(tabs[next]);
        $("tab-" + tabs[next]).focus();
      }
    });
  });
  $("toggle-properties").onclick = () => toggleProperties($("properties").hidden);
  $("close-properties").onclick = () => toggleProperties(false);
  $("toggle-aids").onclick = () => toggleAids($("aid-settings").hidden);
  $("close-aids").onclick = () => toggleAids(false);
  $("aid-settings").addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      toggleAids(false);
    }
  });
  function paintCenterMark(e, color, dash, es) {
    const c = centerMark(e, es), origin = screen(c), arms = centerSegments(e, es);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = layerFor(e, drawing.layers).width + (selected.has(e.id) ? 0.5 : 0);
    const long = 12, gap = 3, short = 2, cycle = long + gap + short + gap;
    ctx.setLineDash(dash ? [6, 5] : layerDash(layerFor(e, drawing.layers)));
    for (const [a, b] of arms) {
      const p = screen(a), q = screen(b), length = distance(p, origin);
      ctx.lineDashOffset = ((long / 2 - length) % cycle + cycle) % cycle;
      ctx.beginPath();
      pathLine(p, q);
      ctx.stroke();
    }
    ctx.restore();
  }
  function cancelRepeat() {
    repeat = null;
    $("repeat-panel").hidden = true;
  }
  function repeatHelp(text) {
    $("repeat-instruction").textContent = text;
    $("operation-guide").textContent = names2[tool] + "\uFF1A" + text;
  }
  function beginRepeat(kind) {
    try {
      requireLayerSelection();
      const src = patternSources(drawing.entities, selected, null, kind === "mirror");
      repeat = { kind, ids: new Set(src.map((e) => e.id)), axis: [], axisId: null, center: null, preview: null, mode: "line" };
      $("repeat-title").textContent = names2[kind];
      let html = "";
      if (kind === "mirror") html = choices("axisMode", "\u57FA\u6E96\u8EF8", { line: "\u7DDA\u5206\u30FB\u4E2D\u5FC3\u7DDA\u3092\u9078\u629E", points: "2\u70B9\u3067\u6307\u5B9A" }, "line") + choices("removeSource", "\u5143\u306E\u56F3\u5F62", { no: "\u6B8B\u3059", yes: "\u524A\u9664" }, "no");
      else if (kind === "rectpattern") html = field("nx", "\u6A2A\u306E\u500B\u6570\uFF08\u5143\u3092\u542B\u3080\uFF09", 2) + field("dx", "\u6A2A\u306E\u9593\u9694 (mm)", 20) + field("ny", "\u7E26\u306E\u500B\u6570\uFF08\u5143\u3092\u542B\u3080\uFF09", 1) + field("dy", "\u7E26\u306E\u9593\u9694 (mm)", 20);
      else html = field("n", "\u500B\u6570\uFF08\u5143\u3092\u542B\u3080\uFF09", 6) + field("angle", "\u914D\u7F6E\u89D2\u5EA6 (\xB0)", 360) + choices("direction", "\u56DE\u8EE2\u65B9\u5411", { ccw: "\u53CD\u6642\u8A08\u56DE\u308A", cw: "\u6642\u8A08\u56DE\u308A" }, "ccw") + choices("rotate", "\u56F3\u5F62\u306E\u5411\u304D", { yes: "\u914D\u7F6E\u306B\u5408\u308F\u305B\u3066\u56DE\u8EE2", no: "\u5143\u306E\u5411\u304D\u3092\u7DAD\u6301" }, "yes");
      $("repeat-fields").innerHTML = html;
      $("repeat-panel").hidden = false;
      $("repeat-confirm").disabled = true;
      $("repeat-repick").hidden = kind === "rectpattern";
      $("repeat-error").textContent = "";
      repeatHelp(kind === "mirror" ? "\u57FA\u6E96\u306B\u3059\u308B\u7DDA\u5206\u3001\u307E\u305F\u306F\u4E2D\u5FC3\u7DDA\u306E\u7E26\u30FB\u6A2A\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : kind === "circlepattern" ? "\u914D\u7F6E\u306E\u4E2D\u5FC3\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5186\u306E\u4E2D\u5FC3\u306B\u3082\u30B9\u30CA\u30C3\u30D7\u3067\u304D\u307E\u3059\u3002" : "\u500B\u6570\u30FB\u9593\u9694\u3092\u5165\u529B\u3002\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3066Enter\u3067\u78BA\u5B9A\u3002");
      if (kind === "rectpattern") refreshRepeat();
    } catch (err) {
      status(err.message);
    }
  }
  function repeatValues() {
    return Object.fromEntries(new FormData($("repeat-form")));
  }
  function refreshRepeat() {
    if (!repeat) return;
    repeat.preview = null;
    $("repeat-confirm").disabled = true;
    try {
      const v = repeatValues();
      if (repeat.kind === "mirror") {
        const mode = v.axisMode || "line";
        if (mode !== repeat.mode) {
          repeat.axis = [];
          repeat.axisId = null;
          repeat.mode = mode;
          repeatHelp(mode === "points" ? "\u57FA\u6E96\u8EF8\u306E1\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : "\u57FA\u6E96\u306B\u3059\u308B\u7DDA\u5206\u3001\u307E\u305F\u306F\u4E2D\u5FC3\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3002");
        }
        if (repeat.axis.length === 2) repeat.preview = mirrorPreview(drawing.entities, repeat.ids, ...repeat.axis, { remove: v.removeSource === "yes", axisId: repeat.axisId });
      } else if (repeat.kind === "rectpattern") repeat.preview = rectangularPreview(drawing.entities, repeat.ids, { nx: Number(v.nx), ny: Number(v.ny), dx: Number(v.dx), dy: Number(v.dy) });
      else if (repeat.center) repeat.preview = circularPreview(drawing.entities, repeat.ids, repeat.center, { n: Number(v.n), angle: Number(v.angle), clockwise: v.direction === "cw", rotate: v.rotate === "yes" });
      if (repeat.preview) assertLayerChanges(drawing.entities, repeat.preview.entities, drawing.layers);
      $("repeat-error").textContent = "";
      $("repeat-confirm").disabled = !repeat.preview;
      if (repeat.preview) repeatHelp(`${repeat.preview.copies.length}\u8981\u7D20\u3092\u751F\u6210\u3002Enter\u3067\u78BA\u5B9A\u3001Esc\u3067\u53D6\u6D88\u3002`);
    } catch (err) {
      repeat.preview = null;
      $("repeat-confirm").disabled = true;
      $("repeat-error").textContent = err.message;
    }
    draw();
  }
  function repeatClick(p) {
    if (!repeat) {
      status("\u9078\u629E\u30C4\u30FC\u30EB\u3067\u5BFE\u8C61\u3092\u9078\u3093\u3067\u304B\u3089\u3001\u3053\u306E\u30C4\u30FC\u30EB\u3092\u62BC\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return;
    }
    if (repeat.kind === "mirror") {
      if (repeat.mode === "line") {
        let best = null, d = 9 / view.s;
        for (const e of sceneEntities().filter((e2) => e2.type === "line" || e2.type === "centermark" || e2.type === "construction")) for (const [a, b] of e.type === "centermark" ? centerSegments(e, drawing.entities) : e.type === "construction" ? [clipConstruction(e, { minX: p.x - 1e4, maxX: p.x + 1e4, minY: p.y - 1e4, maxY: p.y + 1e4 })].filter(Boolean) : segments(e)) {
          const n2 = hit({ type: "line", ...a, x2: b.x, y2: b.y }, p);
          if (n2 < d) {
            d = n2;
            best = { axis: [a, b], id: e.id };
          }
        }
        if (!best) {
          status("\u57FA\u6E96\u306B\u3059\u308B\u7DDA\u5206\u307E\u305F\u306F\u4E2D\u5FC3\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          return;
        }
        repeat.axis = best.axis;
        repeat.axisId = best.id;
      } else {
        if (repeat.axis.length === 2) repeat.axis = [];
        repeat.axis.push({ x: p.x, y: p.y });
        repeat.axisId = null;
        if (repeat.axis.length === 1) repeatHelp("\u57FA\u6E96\u8EF8\u306E2\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF\u3002");
      }
    } else if (repeat.kind === "circlepattern") repeat.center = { x: p.x, y: p.y };
    refreshRepeat();
  }
  function confirmRepeat() {
    if (!repeat) return;
    refreshRepeat();
    if (!repeat?.preview) return;
    const r = repeat.preview, label = names2[repeat.kind];
    cancelRepeat();
    commit(r.entities, label + "\u3092\u78BA\u5B9A\u3057\u307E\u3057\u305F");
    setTool("select");
    selected = r.ids;
    panel();
    update();
    canvas.focus();
  }
  function paintRepeat() {
    if (!repeat) return;
    if (repeat.preview) {
      for (const e of repeat.preview.removed) paint(e, uiColor("#ad6e76"), true, drawing.entities);
      for (const e of repeat.preview.copies) paint(e, uiColor("#66e0c4"), true, repeat.preview.entities);
    }
    ctx.save();
    ctx.strokeStyle = uiColor("#ffc873");
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 1;
    if (repeat.axis.length === 2) {
      const [a, b] = repeat.axis, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
      if (l > 1e-8) {
        const t = (w + h) / view.s;
        ctx.beginPath();
        pathLine(screen({ x: a.x - dx / l * t, y: a.y - dy / l * t }), screen({ x: b.x + dx / l * t, y: b.y + dy / l * t }));
        ctx.stroke();
      }
    } else if (repeat.axis.length === 1 && pointer) {
      ctx.beginPath();
      pathLine(screen(repeat.axis[0]), screen(pointer));
      ctx.stroke();
    }
    if (repeat.center) {
      const c = screen(repeat.center);
      ctx.setLineDash([]);
      ctx.beginPath();
      pathLine({ x: c.x - 8, y: c.y }, { x: c.x + 8, y: c.y });
      pathLine({ x: c.x, y: c.y - 8 }, { x: c.x, y: c.y + 8 });
      ctx.stroke();
    }
    ctx.restore();
  }
  $("repeat-form").onsubmit = (e) => {
    e.preventDefault();
    confirmRepeat();
  };
  $("repeat-form").addEventListener("input", refreshRepeat);
  $("repeat-form").addEventListener("change", refreshRepeat);
  $("repeat-cancel").onclick = () => {
    setTool("select");
    canvas.focus();
  };
  $("repeat-repick").onclick = () => {
    if (!repeat) return;
    repeat.axis = [];
    repeat.axisId = null;
    repeat.center = null;
    repeat.preview = null;
    repeatHelp(repeat.kind === "mirror" ? "\u57FA\u6E96\u8EF8\u3092\u3082\u3046\u4E00\u5EA6\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u914D\u7F6E\u306E\u4E2D\u5FC3\u70B9\u3092\u3082\u3046\u4E00\u5EA6\u30AF\u30EA\u30C3\u30AF\u3002");
    refreshRepeat();
    canvas.focus();
  };
  function constructionAngle() {
    if (tool === "guide-horizontal") return 0;
    if (tool === "guide-vertical") return 90;
    const raw = $("guide-angle").value.trim(), n2 = Number(raw);
    if (!raw || !Number.isFinite(n2) || Math.abs(n2) > 1e7) throw Error("\u89D2\u5EA6\u306B\u6709\u52B9\u306A\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return n2;
  }
  function paintConstruction(e, preview = false) {
    if (!isVisible(e)) return;
    const layer = layerFor(e, drawing.layers);
    const a = world({ x: 0, y: h }), b = world({ x: w, y: 0 }), segment = clipConstruction(e, { minX: a.x, minY: a.y, maxX: b.x, maxY: b.y });
    if (!segment) return;
    ctx.save();
    ctx.strokeStyle = preview ? uiColor("#ffc873") : selected.has(e.id) ? uiColor("#66e0c4") : displayLayerColor(layer) + (activeTheme === "paper" ? "a0" : "6e");
    ctx.lineWidth = layer.width;
    ctx.setLineDash(layerDash(layer));
    ctx.beginPath();
    pathLine(screen(segment[0]), screen(segment[1]));
    ctx.stroke();
    ctx.restore();
  }
  $("clear-construction").onclick = () => safeAction(() => {
    const n2 = drawing.entities.filter((e) => e.type === "construction").length;
    if (!n2) return;
    commit(drawing.entities.filter((e) => e.type !== "construction"), n2 + "\u672C\u306E\u88DC\u52A9\u7DDA\u3092\u524A\u9664\u3057\u307E\u3057\u305F");
    clearAid();
    panel();
  });
  $("guide-angle").addEventListener("input", () => {
    try {
      constructionAngle();
      $("guide-angle").setCustomValidity("");
    } catch (err) {
      $("guide-angle").setCustomValidity(err.message);
    }
    draw();
  });
  $("guide-angle").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      try {
        constructionAngle();
        canvas.focus();
      } catch (err) {
        status(err.message);
      }
    }
  });
  function extensionAt(p) {
    const id = pick(p, (e2) => e2.type === "line" && !e2.block), e = drawing.entities.find((e2) => e2.id === id);
    return e ? extendLine(e, sceneEntities(), p) : null;
  }
  function leaderFields(e) {
    return `<label class="field wide">\u6CE8\u8A18\u5185\u5BB9<textarea name="text" rows="4" maxlength="4000" required>${esc(e.text)}</textarea></label>` + field("height", "\u6587\u5B57\u9AD8\u3055 (mm)", e.height) + field("x", "\u6587\u5B57\u306E\u958B\u59CB X", e.x) + field("y", "\u6C34\u5E73\u90E8\u5206\u306E Y", e.y) + field("bendX", "\u6298\u308C\u70B9 X", e.bendX);
  }
  function cancelLeader() {
    leaderState = null;
    $("leader-popup").hidden = true;
  }
  function leaderClick(p) {
    if (!leaderState) {
      const id = pick(p, isGeometry), e = drawing.entities.find((e2) => e2.id === id);
      if (!e) throw Error("\u6CE8\u8A18\u306E\u77E2\u5370\u3092\u4ED8\u3051\u308B\u56F3\u5F62\u4E0A\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      leaderState = { ref: leaderRef(e, p), bend: null, end: null, phase: "bend" };
    } else if (!leaderState.bend) {
      if (distance(leaderAnchor(leaderState.ref, drawing.entities), p) < 1e-6) throw Error("\u5BFE\u8C61\u304B\u3089\u96E2\u308C\u305F\u6298\u308C\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      leaderState.bend = { ...p };
      leaderState.phase = "end";
    } else if (leaderState.phase !== "input") {
      if (Math.abs(p.x - leaderState.bend.x) < 1e-6) throw Error("\u6298\u308C\u70B9\u304B\u3089\u5DE6\u53F3\u306B\u96E2\u308C\u305F\u4F4D\u7F6E\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      leaderState.end = { x: p.x, y: leaderState.bend.y };
      leaderState.phase = "input";
      const q = screen(leaderState.end), f = $("leader-popup");
      f.hidden = false;
      f.style.left = Math.max(8, Math.min(w - 276, q.x + 12)) + "px";
      f.style.top = Math.max(8, Math.min(h - 270, q.y + 12)) + "px";
      $("leader-text").value = "";
      $("leader-height").value = "3";
      $("leader-error").textContent = "";
      $("leader-text").focus();
    } else $("leader-text").focus();
    clearAid();
    panel();
    draw();
  }
  function pendingLeader(p) {
    if (!leaderState?.bend) return null;
    const end = leaderState.end || { x: p.x, y: leaderState.bend.y }, raw = $("leader-text").value || "\u6CE8\u8A18", height = Number($("leader-height").value) || 3;
    return { id: "leader-preview", type: "leader", refs: [leaderState.ref], bendX: leaderState.bend.x, x: end.x, y: end.y, text: raw, height: height > 0 ? height : 3 };
  }
  function paintLeaderPreview() {
    if (tool !== "leader" || !leaderState) return;
    try {
      if (leaderState.bend && (pointer || leaderState.end)) {
        paint(pendingLeader(pointer || leaderState.end), uiColor("#ffc873"), true);
      } else if (pointer) {
        paint({ type: "line", ...leaderAnchor(leaderState.ref, drawing.entities), x2: pointer.x, y2: pointer.y }, uiColor("#ffc873"), true);
      }
    } catch {
    }
  }
  function submitLeader() {
    if (leaderState?.phase !== "input") return;
    try {
      const e = validateLeader({ ...pendingLeader(leaderState.end), id: crypto.randomUUID(), text: $("leader-text").value, height: Number($("leader-height").value) });
      leaderAnchor(e.refs[0], drawing.entities);
      commit([...drawing.entities, e], "\u6CE8\u8A18\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F");
      panel();
      canvas.focus();
    } catch (err) {
      $("leader-error").textContent = err.message;
    }
  }
  $("leader-popup").onsubmit = (e) => {
    e.preventDefault();
    submitLeader();
  };
  $("leader-popup").addEventListener("input", draw);
  $("leader-cancel").onclick = () => {
    cancelLeader();
    panel();
    canvas.focus();
    draw();
  };
  function cancelDimensionEdit() {
    dimensionCenter = null;
    dimensionDrag = null;
    dimEditId = null;
    $("dimension-size").hidden = true;
  }
  function showDimensionSize(d, p) {
    dimEditId = d.id;
    selected = /* @__PURE__ */ new Set([d.id]);
    const f = $("dimension-size");
    f.hidden = false;
    f.style.left = Math.max(8, Math.min(w - 228, p.x + 14)) + "px";
    f.style.top = Math.max(8, Math.min(h - 128, p.y + 18)) + "px";
    $("dimension-height").value = String(d.height * (d.paperScale || 1));
    $("dimension-height-label").textContent = d.paperScale ? "\u6587\u5B57\u9AD8\u3055\uFF08\u7D19\u9762mm\uFF09" : "\u6587\u5B57\u9AD8\u3055 (mm)";
    $("dimension-size-error").textContent = "";
  }
  function beginDimensionDrag(d, p, id) {
    try {
      requireLayerSelection(/* @__PURE__ */ new Set([d.id]));
    } catch (err) {
      status(err.message);
      return;
    }
    if (d.block) {
      status("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u5BF8\u6CD5\u3092\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return;
    }
    cancelDimensionEdit();
    selected = /* @__PURE__ */ new Set([d.id]);
    const layout = dimensionLayout(d, drawing.entities);
    dimensionDrag = { original: d, startPixel: p, startWorld: world(p), base: layout.position || { x: d.x, y: d.y }, preview: null };
    canvas.setPointerCapture(id);
    clearAid();
    status("\u30C9\u30E9\u30C3\u30B0\u3067\u5BF8\u6CD5\u3092\u914D\u7F6E\u3002\u96E2\u3059\u3068\u78BA\u5B9A\u3001Esc\u3067\u53D6\u6D88\u3002");
    draw();
  }
  function moveDimensionDrag(p) {
    if (!dimensionDrag) return;
    const g = dimensionDrag;
    if (!g.preview && distance(p, g.startPixel) < 3) return;
    const q = world(p), raw = { x: g.base.x + q.x - g.startWorld.x, y: g.base.y + q.y - g.startWorld.y };
    g.preview = { ...g.original, ...placeDimension(g.original, raw) };
    draw();
  }
  function finishDimensionDrag(p) {
    if (!dimensionDrag) return;
    moveDimensionDrag(p);
    const g = dimensionDrag, d = g.preview || g.original;
    try {
      if (g.preview && (d.x !== g.original.x || d.y !== g.original.y)) commit(drawing.entities.map((e) => e.id === d.id ? d : e), "\u5BF8\u6CD5\u306E\u914D\u7F6E\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
      else dimensionDrag = null;
      showDimensionSize(d, p);
      draw();
    } catch (err) {
      cancelDimensionEdit();
      draw();
      status(err.message);
    }
  }
  $("dimension-size").onsubmit = (e) => {
    e.preventDefault();
    const d = drawing.entities.find((e2) => e2.id === dimEditId), raw = $("dimension-height").value.trim(), height = Number(raw);
    if (!d) return;
    if (!raw || !Number.isFinite(height) || height <= 0 || height > 1e7) {
      $("dimension-size-error").textContent = "0\u3088\u308A\u5927\u304D\u3044\u6587\u5B57\u9AD8\u3055\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    const f = $("dimension-size"), pos2 = { x: parseFloat(f.style.left) - 14, y: parseFloat(f.style.top) - 18 };
    if (height !== d.height * (d.paperScale || 1)) {
      const n2 = { ...d, height: height / (d.paperScale || 1) };
      commit(drawing.entities.map((e2) => e2.id === d.id ? n2 : e2), "\u5BF8\u6CD5\u306E\u6587\u5B57\u9AD8\u3055\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
      showDimensionSize(n2, pos2);
    }
    canvas.focus();
    draw();
  };
  $("dimension-size-close").onclick = () => {
    cancelDimensionEdit();
    canvas.focus();
    draw();
  };
  function readForm() {
    const o = {};
    for (const [k, v] of new FormData($("geometry"))) {
      if (["text", "dimKind", "dimSource", "dimStack", "dimPaper", "chainMode", "tolMode", "tolPrefix", "tolSuffix", "tolFit", "tolReference", "affineCopy", "affineText"].includes(k)) {
        o[k] = v;
        continue;
      }
      o[k] = Number(v);
      if (v.trim() === "" || !Number.isFinite(o[k]) || Math.abs(o[k]) > 1e7) throw Error("\u6709\u52B9\u306A\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
    return o;
  }
  function applyForm(event) {
    event.preventDefault();
    try {
      if (["rotate", "scale"].includes(tool)) {
        const v2 = readForm();
        requireLayerSelection();
        affineState = { base: { x: v2.baseX, y: v2.baseY }, reference: null };
        openNumeric("affine", lastPixel, v2.affineValue);
        const copy = $("numeric-fields").querySelector("[name=copy]"), text = $("numeric-fields").querySelector("[name=scaleText]");
        if (copy) copy.checked = v2.affineCopy === "yes";
        if (text) text.checked = v2.affineText === "yes";
        refreshNumeric();
        return;
      }
      if (applyExtraForm()) return;
      if (tool === "select" && drawing.entities.some((e2) => selected.has(e2.id) && e2.block)) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u4E2D\u8EAB\u3092\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const v = readForm(), e = drawing.entities.find((e2) => selected.has(e2.id));
      if (tool === "chaindimension") {
        syncChainSettings(v);
        panel();
        draw();
        return;
      }
      if (tool === "text") {
        createText(v, { x: v.x, y: v.y });
        return;
      }
      if (tool === "dimension") {
        syncDimensionSettings(v);
        panel();
        draw();
        return;
      }
      if (tool === "select" && e && isAnnotation(e)) {
        const next = ["text", "leader"].includes(e.type) ? { ...e, ...v } : { ...e, x: v.x, y: v.y, height: v.height / (e.paperScale || 1), precision: v.precision, dimensionFormat: readDimensionFormat(v) };
        validateAnnotation(next);
        commit(drawing.entities.map((q) => q.id === e.id ? next : q));
        panel();
        return;
      }
      if (tool === "select") {
        if (selected.size > 1) {
          $("geometry").hidden = true;
          $("instruction").textContent = "\u79FB\u52D5\u30FB\u30B3\u30D4\u30FC\u3067\u307E\u3068\u3081\u3066\u64CD\u4F5C\u3067\u304D\u307E\u3059\u3002Shift\uFF0B\u30AF\u30EA\u30C3\u30AF\u3067\u9078\u629E\u3092\u8FFD\u52A0\u30FB\u89E3\u9664\u3002";
          return;
        }
        if (!e) return;
        let next = { ...e, x: v.x, y: v.y };
        if (["circle", "arc"].includes(e.type)) {
          if (v.diameter <= 0) throw Error("\u76F4\u5F84\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          next.r = v.diameter / 2;
          if (e.type === "arc") {
            if (v.sweep <= 0 || v.sweep >= 360) throw Error("\u5186\u5F27\u89D2\u306F0\u3088\u308A\u5927\u304D\u304F360\u672A\u6E80\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
            next.start = v.startAngle * Math.PI / 180;
            next.sweep = v.sweep * Math.PI / 180;
          }
        } else if (e.type === "construction") {
          next.angle = (v.angle % 180 + 180) % 180;
        } else {
          next.x2 = v.x2;
          next.y2 = v.y2;
          if (distance(next, { x: next.x2, y: next.y2 }) < 1e-8) throw Error("\u59CB\u70B9\u3068\u7D42\u70B9\u304C\u540C\u3058\u3067\u3059\u3002");
        }
        commit(drawing.entities.map((q) => selected.has(q.id) ? next : q));
      } else if (tool === "move" || tool === "copy") {
        if (!e) throw Error("\u56F3\u5F62\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        transform(v.dx, v.dy);
      } else if (tool === "offset") {
        setOffset(v.offset);
        status("\u8DDD\u96E2\u3092\u8A2D\u5B9A\u3057\u307E\u3057\u305F\u3002\u5143\u306E\u56F3\u5F62\u3068\u4F5C\u6210\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044");
        draw();
      } else {
        const a = { x: v.x, y: v.y };
        let b;
        if (["line", "centerline"].includes(tool)) {
          if (v.length <= 0) throw Error("\u9577\u3055\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          b = { x: a.x + v.length * Math.cos(v.angle * Math.PI / 180), y: a.y + v.length * Math.sin(v.angle * Math.PI / 180) };
        }
        if (tool === "rect") {
          if (v.width <= 0 || v.height <= 0) throw Error("\u5E45\u3068\u9AD8\u3055\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          b = { x: a.x + v.width, y: a.y + v.height };
        }
        if (tool === "circle") {
          if (v.diameter <= 0) throw Error("\u76F4\u5F84\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          b = { x: a.x + v.diameter / 2, y: a.y };
        }
        addEntity(entity(tool, a, b));
        start = null;
        clearAid();
        panel();
        update();
      }
    } catch (e) {
      status(e.message);
    }
  }
  function addEntity(e) {
    if (drawing.entities.length >= 2e4) throw Error("1\u56F3\u9762\u306B\u914D\u7F6E\u3067\u304D\u308B\u56F3\u5F62\u306F\u6700\u592720,000\u4EF6\u3067\u3059\u3002");
    commit([...drawing.entities, e], names2[e.type] + "\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F");
  }
  function transform(dx, dy) {
    if (!selected.size) return;
    closeNumeric();
    requireLayerSelection();
    const result2 = transformSelection(drawing.entities, selected, dx, dy, tool === "copy");
    commit(result2.entities, selected.size + " \u56F3\u5F62\u3092" + (tool === "copy" ? "\u30B3\u30D4\u30FC" : "\u79FB\u52D5") + "\u3057\u307E\u3057\u305F");
    if (tool !== "copy") {
      selected = result2.ids;
      start = null;
    }
    clearAid();
    panel();
    update();
  }
  function remove() {
    try {
      if (!selected.size) return;
      requireLayerSelection();
      selected = blockSelection(drawing.entities, selected);
      commit(drawing.entities.filter((e) => !selected.has(e.id)), selected.size + " \u56F3\u5F62\u3092\u524A\u9664\u3057\u307E\u3057\u305F");
      selected.clear();
      panel();
      update();
    } catch (err) {
      status(err.message);
    }
  }
  function setOffset(d) {
    if (!Number.isFinite(d) || d <= 0 || d > 1e7) throw Error("\u8DDD\u96E2\u306F0\u3088\u308A\u5927\u304D\u3044\u6709\u52B9\u306A\u6570\u5024\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    offsetDistance = d;
  }
  function offsetValue() {
    const input = $("fields").querySelector('[name="offset"]');
    if (input) setOffset(Number(input.value));
    return offsetDistance;
  }
  function trimAt(p) {
    const id = pick(p, isGeometry), e = drawing.entities.find((e2) => e2.id === id);
    return e ? { id, ...trimEntity(e, sceneEntities().filter((q) => q.id !== id && (isGeometry(q) || q.type === "construction")), p) } : null;
  }
  function pick(p, accept = () => true) {
    let best = null, d = 9 / view.s;
    for (const e of sceneEntities()) {
      if (e.type === "hatch" || e.type === "construction" || !accept(e)) continue;
      const n2 = hit(e, p, drawing.entities);
      if (n2 < d) {
        best = e.id;
        d = n2;
      }
    }
    if (!best) best = sceneEntities().find((e) => e.type === "construction" && accept(e) && hit(e, p, drawing.entities) < 9 / view.s)?.id || null;
    if (!best) best = sceneEntities().find((e) => e.type === "hatch" && accept(e) && hit(e, p, drawing.entities) < 9 / view.s)?.id || null;
    return best;
  }
  var pointAidKeys = ["endpoint", "midpoint", "center", "quadrant", "intersection"];
  var aidKeys = [...pointAidKeys, "perpendicular", "parallel", "tangent", "extension", "alignment"];
  function clearAid() {
    snapPoint = null;
    aidResult = null;
    reference = null;
    $("aid-reference").textContent = "";
  }
  function aidSettings() {
    const o = Object.fromEntries(aidKeys.map((k) => [k, $("snap-" + k).checked]));
    return snapSettings42({ ...o, ortho: shift || $("ortho").checked, angle: $("angle-lock").checked, angleStep: Number($("angle-step").value), grid: $("grid-snap").checked, spacing: Number($("spacing").value) });
  }
  function snapped(p) {
    const settings = aidSettings();
    if (["line", "centerline"].includes(tool) && (settings.parallel || settings.perpendicular)) {
      const r = nearestReference(sceneEntities(), p, 10 / view.s);
      if (r) reference = r;
    } else reference = null;
    if (anchorSource !== drawing.entities) {
      anchorSource = drawing.entities;
      anchorCache = aidAnchors(sceneEntities().filter(isGeometry), drawing.entities);
    }
    aidResult = resolveAid({ entities: sceneEntities().filter(isGeometry), constructionPoints: settings.intersection ? constructionSnaps(sceneEntities(), p, 10 / view.s) : [], p, start, tool: tool === "centerline" ? "line" : tool, scale: view.s, settings, reference, anchors: anchorCache });
    snapPoint = aidResult.kind ? aidResult.point : null;
    $("aid-reference").textContent = reference ? "\u57FA\u6E96\u7DDA\u3092\u5F37\u8ABF\u8868\u793A\u4E2D\u3002\u5225\u306E\u7DDA\u306B\u91CD\u306D\u308B\u3068\u5207\u308A\u66FF\u308F\u308A\u307E\u3059\u3002" : ["line", "centerline"].includes(tool) && (settings.parallel || settings.perpendicular) ? "\u57FA\u6E96\u306B\u3057\u305F\u3044\u7DDA\u306B\u30AB\u30FC\u30BD\u30EB\u3092\u91CD\u306D\u3066\u304F\u3060\u3055\u3044\u3002" : "";
    return { ...aidResult.point };
  }
  function refreshAid() {
    if (vertexDrag) {
      draw();
      return;
    }
    if (dimensionDrag) {
      draw();
      return;
    }
    if (stretch) {
      draw();
      return;
    }
    if (lastPixel && ["paste", "line", "centerline", "rect", "circle", "move", "copy", "text", "dimension", "chaindimension", "block-create", "block-insert", ...sketchTools, ...constructionTools].includes(tool)) {
      pointer = interactionPoint(world(lastPixel));
      $("coords").textContent = `X ${pointer.x.toFixed(3)}\u3000Y ${pointer.y.toFixed(3)}`;
    }
    draw();
  }
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function clickWorld(p, add2 = false) {
    try {if(quickDraw)return;if(tool==="hole56"){holeClick59(p);return;}if(assemblyClick42(p)){snapOnce42=null;return;}snapOnce42=null;
      if (pasteState) {
        finishPaste(p);
        return;
      }
      if (extensionClick(p)) return;
      if (sketchClick(p)) return;
      if (tool === "paper-position") {
        applyPaper({ ...drawing.paper, x: p.x, y: p.y, visible: true });
        setTool("select");
        return;
      }
      const creating = { centerline: "line", line: "line", rect: "rect", circle: "circle", text: "text", dimension: "dimension", chaindimension: "dimension", leader: "leader", centermark: "centermark", "guide-horizontal": "construction", "guide-vertical": "construction", "guide-angle": "construction" }[tool];
      if (creating) assertLayerCreation([{ type: creating, ...tool === "centerline" ? { feature: "center" } : {}, userLayer: currentUserLayer() }], drawing.layers);
      if (["trim", "offset", "extend", "centermark"].includes(tool)) {
        const target = pick(p);
        if (target) requireLayerSelection(/* @__PURE__ */ new Set([target]));
      }
      if (["block-create", "block-insert"].includes(tool)) {
        blockCanvasClick(p);
        return;
      }
      if (["trim", "offset", "extend", "centermark"].includes(tool)) {
        const id = pick(p), e = drawing.entities.find((e2) => e2.id === id);
        if (e?.block) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u4E2D\u8EAB\u3092\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      if (tool === "chaindimension") {
        chainClick(p);
        return;
      }
      if (tool === "leader") {
        leaderClick(p);
        return;
      }
      if (tool === "extend") {
        const r = extensionAt(p);
        if (!r) throw Error("\u5EF6\u9577\u3057\u305F\u3044\u7DDA\u5206\u306E\u7AEF\u306B\u8FD1\u3044\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        commit(drawing.entities.map((e) => e.id === r.entity.id ? r.entity : e), "\u7DDA\u5206\u3092\u5EF6\u9577\u3057\u307E\u3057\u305F");
        panel();
        return;
      }
      if (constructionTools.includes(tool)) {
        const angle2 = constructionAngle();
        commit([...drawing.entities, constructionLine(p, angle2)], names2[tool] + "\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F\u3002\u7D9A\u3051\u3066\u914D\u7F6E\u3067\u304D\u307E\u3059\u3002");
        clearAid();
        panel();
        return;
      }
      if (repeatTools.includes(tool)) {
        repeatClick(p);
        return;
      }
      if (tool === "centermark") {
        const id = pick(p, (e) => e.type === "circle");
        if (!id) throw Error("\u4E2D\u5FC3\u7DDA\u3092\u8FFD\u52A0\u3059\u308B\u5186\u5468\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        if (drawing.entities.some((e) => e.type === "centermark" && e.circleId === id)) throw Error("\u3053\u306E\u5186\u306B\u306F\u4E2D\u5FC3\u7DDA\u304C\u3042\u308A\u307E\u3059\u3002");
        addEntity(newCenterMark(drawing.entities.find((e) => e.id === id)));
        return;
      }
      if (tool === "text") {
        createText(readForm(), p);
        return;
      }
      if (tool === "dimension") {
        dimensionClick(p);
        return;
      }
      if (tool === "select") {
        const id = pick(p);
        if (!add2) selected.clear();
        if (id) {
          const group = blockSelection(drawing.entities, /* @__PURE__ */ new Set([id]));
          if (add2 && selected.has(id)) {
            for (const member of group) selected.delete(member);
          } else for (const member of group) selected.add(member);
        }
        panel();
        update();
        return;
      }
      if (tool === "offset") {
        if (numericState?.kind === "offset") {
          status("\u8DDD\u96E2\u3092Enter\u3067\u6C7A\u5B9A\u3057\u3066\u304B\u3089\u4F5C\u6210\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          return;
        }
        if (!selected.size) {
          const id = pick(p, (e2) => isGeometry(e2) || e2.type === "construction");
          offsetValue();
          if (id) selected.add(id);
          panel();
          update();
          if (id) openNumeric("offset", screen(p));
          return;
        }
        const e = drawing.entities.find((e2) => selected.has(e2.id)), n2 = offsetEntity(e, offsetValue(), p);
        addEntity(n2);
        selected.clear();
        panel();
        update();
        status("\u30AA\u30D5\u30BB\u30C3\u30C8\u3092\u4F5C\u6210\u3057\u307E\u3057\u305F\u3002\u6B21\u306E\u5143\u56F3\u5F62\u3092\u9078\u629E\u3067\u304D\u307E\u3059");
        return;
      }
      if (tool === "trim") {
        const r = trimAt(p);
        if (!r) {
          status("\u6D88\u3059\u90E8\u5206\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044");
          return;
        }
        commit(drawing.entities.flatMap((e) => e.id === r.id ? r.entities : [e]), "\u30AF\u30EA\u30C3\u30AF\u3057\u305F\u533A\u9593\u3092\u30C8\u30EA\u30E0\u3057\u307E\u3057\u305F");
        return;
      }
      if (tool === "move" || tool === "copy") {
        if (!selected.size) {
          const id = pick(p);
          if (id) selected = blockSelection(drawing.entities, /* @__PURE__ */ new Set([id]));
          panel();
          update();
          return;
        }
        if (!start) {
          start = p;
          panel();
          openNumeric("move", screen(p));
          status("\u79FB\u52D5\u91CF\u3092\u5165\u529B\u3001\u307E\u305F\u306F\u79FB\u52D5\u5148\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044");
        } else transform(p.x - start.x, p.y - start.y);
        draw();
        return;
      }
      if (!start) {
        start = p;
        panel();
        status(tool === "circle" ? "\u5186\u5468\u4E0A\u306E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044" : "\u7D42\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044");
      } else {
        if (distance(start, p) < 1e-6 || tool === "rect" && (Math.abs(start.x - p.x) < 1e-6 || Math.abs(start.y - p.y) < 1e-6)) {
          status("\u5927\u304D\u3055\u304C0\u306E\u56F3\u5F62\u306F\u4F5C\u6210\u3067\u304D\u307E\u305B\u3093");
          return;
        }
        addEntity(makeSketchEntity(tool, start, p));
        start = null;
        clearAid();
        panel();
      }
      update();
    } catch (err) {
      status(err.message);
    }
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 && e.button !== 1) return;
    canvas.focus();
    e.preventDefault();
    if (paperDraft) {
      closePaperSettings();
      draw();
    }
    const p = pos(e);
    lastPixel = p;
    if(quickDraw){$('quick-width').focus();return;}
    shift = !!e.shiftKey;
    if (e.button === 1 || space) {
      paperViewActive = false;
      pan = { p, x: view.x, y: view.y, middle: e.button === 1, time: e.timeStamp, moved: false };
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    if (stretch) {
      if (stretch.phase === "input") {
        $("stretch-value").focus();
        return;
      }
      if (stretch.radial) return;
      stretch.preview = null;
      stretch.phase = "range";
      stretch.box = { a: world(p), b: world(p) };
      canvas.setPointerCapture(e.pointerId);
      stretchHint("\u52D5\u304B\u3059\u7AEF\u70B9\u30FB\u5186\u4E2D\u5FC3\u30FB\u30D6\u30ED\u30C3\u30AF\u4E2D\u5FC3\u3092\u56F2\u3093\u3067\u3001\u30DE\u30A6\u30B9\u3092\u96E2\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      draw();
      return;
    }
    if (tool === "dimension" && !dimState.refs.length) {
      const d = [...sceneEntities()].reverse().find((d2) => d2.type === "dimension" && dimensionTextContains(d2, drawing.entities, world(p), 2 / view.s));
      if (d) {
        beginDimensionDrag(d, p, e.pointerId);
        return;
      }
      cancelDimensionEdit();
    }
    if (tool === "stretch") {
      const d = [...sceneEntities()].reverse().find((d2) => d2.type === "dimension" && dimensionTextContains(d2, drawing.entities, world(p), 2 / view.s));
      if (d) openStretch(d, p);
      else status("\u5909\u66F4\u3059\u308B\u5BF8\u6CD5\u5024\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return;
    }
    if (beginVertexDrag(p, e.pointerId)) return;
    if (tool === "select" && beginSelectionDrag(p, e)) return;
    if (tool === "select" && !pick(world(p))) {
      box = { a: world(p), b: world(p), pixel: p, add: e.shiftKey };
      canvas.setPointerCapture(e.pointerId);
      return;
    }
    clickWorld(interactionPoint(world(p)), e.shiftKey);
  });
  canvas.addEventListener("pointermove", (e) => {
    const p = pos(e);
    lastPixel = p;
    if(quickDraw)return;
    if (pan) {
      if (distance(p, pan.p) > 4) {
        pan.moved = true;
        middleClick = null;
      }
      view.x = pan.x + p.x - pan.p.x;
      view.y = pan.y + p.y - pan.p.y;
      draw();
      return;
    }
    if (selectionDrag) {
      moveSelectionDrag(p);
      return;
    }
    if (vertexDrag) {
      moveVertexDrag(p);
      return;
    }
    if (dimensionDrag) {
      moveDimensionDrag(p);
      return;
    }
    if (stretch) {
      if (stretch.phase === "range" && stretch.box && e.buttons & 1) {
        stretch.box.b = world(p);
        draw();
      }
      return;
    }
    if (box) {
      box.b = world(p);
      draw();
      return;
    }
    pointer = interactionPoint(world(p));
    if (["select", "trim", "offset", "stretch", "centermark", "extend"].includes(tool)) clearAid();
    $("coords").textContent = `X ${pointer.x.toFixed(3)}\u3000Y ${pointer.y.toFixed(3)}`;
    draw();
  });
  canvas.addEventListener("pointerup", (e) => {
    const wasPan = pan;
    pan = null;
    if (wasPan) {
      if (wasPan.middle && !wasPan.moved && distance(pos(e), wasPan.p) <= 4 && e.timeStamp - wasPan.time < 400) {
        const p = pos(e);
        if (middleClick && e.timeStamp - middleClick.time < 400 && distance(p, middleClick.p) < 6) {
          middleClick = null;
          fit();
        } else {
          middleClick = { time: e.timeStamp, p };
          draw();
        }
      } else {
        middleClick = null;
        draw();
      }
      return;
    }
    if (selectionDrag) {
      finishSelectionDrag(pos(e));
      return;
    }
    if (vertexDrag) {
      finishVertexDrag(pos(e));
      return;
    }
    if (dimensionDrag) {
      finishDimensionDrag(pos(e));
      return;
    }
    if (stretch?.phase === "range" && stretch.box) {
      finishStretchRange(world(pos(e)));
      return;
    }
    if (box) {
      const p = pos(e);
      if (!box.add) selected.clear();
      if (distance(p, box.pixel) > 3) for (const id of windowSelection(sceneEntities(), box.a, world(p), drawing.entities)) for (const member of blockSelection(drawing.entities, /* @__PURE__ */ new Set([id]))) selected.add(member);
      box = null;
      panel();
      update();
    }
  });
  canvas.addEventListener("auxclick", (e) => {
    if (e.button === 1) e.preventDefault();
  });
  canvas.addEventListener("pointercancel", () => {
    middleClick = null;
    selectionDrag = null;
    clearAid();
    draw();
    vertexDrag = null;
    cancelDimensionEdit();
    pan = null;
    box = null;
    if (stretch && !stretch.radial && stretch.phase !== "input") {
      stretch.box = null;
      stretch.preview = null;
      stretch.phase = "range";
      stretchHint("\u7BC4\u56F2\u9078\u629E\u304C\u4E2D\u65AD\u3055\u308C\u307E\u3057\u305F\u3002\u3082\u3046\u4E00\u5EA6\u56F2\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
    }
    draw();
  });
  canvas.addEventListener("pointerleave", () => {
    if (selectionDrag) return;
    pointer = null;
    lastPixel = null;
    clearAid();
    draw();
  });
  canvas.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    selectionDrag = null;
    if (numericState || ["rotate", "scale", "measure"].includes(tool)) {
      setTool("select");
      return;
    }
    if (sketchTools.includes(tool)) {
      setTool("select");
      return;
    }
    if (blockState) {
      setTool("select");
      status("\u30D6\u30ED\u30C3\u30AF\u64CD\u4F5C\u3092\u7D42\u4E86\u3057\u307E\u3057\u305F");
      return;
    }
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    start = null;
    chainState = null;
    dimState = { refs: [] };
    box = null;
    clearAid();
    if (tool === "offset") selected.clear();
    panel();
    draw();
    status("\u64CD\u4F5C\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
  });
  function zoom(f, p = { x: w / 2, y: h / 2 }) {
    paperViewActive = false;
    const q = world(p);
    view.s = Math.max(0.03, Math.min(500, view.s * f));
    view.x = p.x - q.x * view.s;
    view.y = p.y + q.y * view.s;
    refreshAid();
    update();
  }
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 1e-3), pos(e));
  }, { passive: false });
  function fit() {
    paperViewActive = false;
    const ps = sceneEntities().filter((e) => e.type !== "construction").flatMap((e) => points(e, drawing.entities)).filter((p2) => Number.isFinite(p2.x) && Number.isFinite(p2.y));
    const p = drawing.paper, f = p.frame;
    if (p.visible || f.template !== "none" && (f.borderVisible || !["none", "border"].includes(f.template) && f.titleVisible)) {
      const r = paperRect(p);
      ps.push({ x: r.minX, y: r.minY }, { x: r.maxX, y: r.maxY });
    }
    if (!ps.length) {
      fitPaperView();
      return;
    }
    const b = ps.reduce((b2, p2) => ({ minX: Math.min(b2.minX, p2.x), maxX: Math.max(b2.maxX, p2.x), minY: Math.min(b2.minY, p2.y), maxY: Math.max(b2.maxY, p2.y) }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
    view.s = Math.max(1e-5, Math.min(500, Math.min(Math.max(40, w - 64) / Math.max(10, b.maxX - b.minX), Math.max(40, h - 64) / Math.max(10, b.maxY - b.minY))));
    view.x = w / 2 - (b.minX + b.maxX) / 2 * view.s;
    view.y = h / 2 + (b.minY + b.maxY) / 2 * view.s;
    update();
  }
  function pathLine(a, b) {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  // Main-scene painter. Shapes whose bounds lie off-screen are skipped, and plain unselected
  // lines/rectangles/circles/arcs are stroked directly without a save/restore per shape.
  // (Merging many shapes into one path was measured too: it was slower with software rendering.)
  // Everything else (selection, hatches, text, dimensions, polylines) still goes through paint().
  function quickBounds(e) {
    if (e.type === "line" || e.type === "rect") return [Math.min(e.x, e.x2), Math.min(e.y, e.y2), Math.max(e.x, e.x2), Math.max(e.y, e.y2)];
    if (e.type === "circle" || e.type === "arc") return [e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r];
    return null;
  }
  function paintEntitiesFast(es) {
    const ordered = es.some((e) => e.type === "hatch") ? [...es].sort((a2, b2) => (a2.type === "hatch" ? 0 : 1) - (b2.type === "hatch" ? 0 : 1)) : es;
    const lo = world({ x: -20, y: h + 20 }), hi = world({ x: w + 20, y: -20 });
    const alpha = ctx.globalAlpha;
    for (const e of ordered) {
      const bb = quickBounds(e);
      if (bb && (bb[2] < lo.x || bb[0] > hi.x || bb[3] < lo.y || bb[1] > hi.y)) continue;
      if (!bb || selected.has(e.id)) {
        paint(e, selected.has(e.id) ? uiColor("#66e0c4") : null, false, es);
        continue;
      }
      const layer = layerFor(e, drawing.layers);
      if (!layer.visible) continue;
      ctx.globalAlpha = layer.dimmed ? alpha * 0.3 : alpha;
      ctx.strokeStyle = displayLayerColor(layer);
      ctx.lineWidth = layer.width;
      ctx.setLineDash(layerDash(layer));
      ctx.beginPath();
      if (e.type === "circle" || e.type === "arc") {
        const p = screen(e);
        if (e.type === "arc") ctx.arc(p.x, p.y, e.r * view.s, -e.start, -e.start - e.sweep, true);
        else ctx.arc(p.x, p.y, e.r * view.s, 0, Math.PI * 2);
      } else for (const [a, b] of segments(e)) pathLine(screen(a), screen(b));
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.setLineDash([]);
  }
  function paint(e, color = null, dash = false, es = drawing.entities) {
    ctx.save();
    if (!selected.has(e.id) && !dash && layerFor(e, drawing.layers).dimmed) ctx.globalAlpha *= 0.3;
    try {
      paintEntity(e, color, dash, es);
    } finally {
      ctx.restore();
    }
  }
  function paintEntity(e, color = null, dash = false, es = drawing.entities) {
    if (!isVisible(e)) return;
    color = color || displayLayerColor(layerFor(e, drawing.layers));
    if (e.type === "construction") {
      paintConstruction(e, dash);
      return;
    }
    if (extraTypes.includes(e.type)) {
      paintExtra(e, color, dash);
      return;
    }
    if (e.type === "hatch") {
      paintHatch(e, color, dash, es);
      return;
    }
    if (e.type === "centermark") {
      paintCenterMark(e, color, dash, es);
      return;
    }
    if (isAnnotation(e)) {
      paintAnnotation(e, color, dash, es);
      return;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = layerFor(e, drawing.layers).width + (selected.has(e.id) ? 0.6 : 0);
    ctx.setLineDash(dash ? [6, 5] : layerDash(layerFor(e, drawing.layers)));
    ctx.beginPath();
    if (["circle", "arc"].includes(e.type)) {
      let p = screen(e);
      if (e.type === "arc") ctx.arc(p.x, p.y, e.r * view.s, -e.start, -e.start - e.sweep, true);
      else ctx.arc(p.x, p.y, e.r * view.s, 0, Math.PI * 2);
    } else for (const [a, b] of segments(e)) pathLine(screen(a), screen(b));
    ctx.stroke();
    ctx.setLineDash([]);
    if (selected.has(e.id) && !dash && !e.block) {
      ctx.fillStyle = uiColor("#66e0c4");
      for (const p of points(e)) {
        let q = screen(p);
        ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
      }
    }
  }
  function paintGuides() {
    if (!pointer) return;
    ctx.save();
    ctx.strokeStyle = uiColor("#7ca9b8");
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    for (const g of aidResult?.guides || []) {
      let a = screen(g.a), b = screen(g.b);
      if (g.infinite) {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
        if (len < 1e-9) continue;
        const reach = w + h;
        a = { x: a.x - dx / len * reach, y: a.y - dy / len * reach };
        b = { x: b.x + dx / len * reach, y: b.y + dy / len * reach };
      }
      ctx.beginPath();
      pathLine(a, b);
      ctx.stroke();
    }
    if (reference && ["line", "centerline"].includes(tool)) {
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.beginPath();
      pathLine(screen(reference.a), screen(reference.b));
      ctx.stroke();
    }
    ctx.restore();
  }
  function paintAidMarker() {
    if (!snapPoint || !aidResult?.kind || !pointer) return;
    const p = screen(snapPoint);
    ctx.save();
    ctx.strokeStyle = uiColor("#ffc873");
    ctx.fillStyle = uiColor("#ffc873");
    ctx.lineWidth = 1.8;
    ctx.setLineDash([]);
    ctx.beginPath();
    switch (aidResult.kind) {
      case "midpoint":
        ctx.moveTo(p.x, p.y - 7);
        ctx.lineTo(p.x - 6, p.y + 5);
        ctx.lineTo(p.x + 6, p.y + 5);
        ctx.closePath();
        break;
      case "center":
      case "tangent":
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        break;
      case "intersection":
        pathLine({ x: p.x - 5, y: p.y - 5 }, { x: p.x + 5, y: p.y + 5 });
        pathLine({ x: p.x - 5, y: p.y + 5 }, { x: p.x + 5, y: p.y - 5 });
        break;
      case "quadrant":
        ctx.moveTo(p.x, p.y - 7);
        ctx.lineTo(p.x + 7, p.y);
        ctx.lineTo(p.x, p.y + 7);
        ctx.lineTo(p.x - 7, p.y);
        ctx.closePath();
        break;
      default:
        ctx.rect(p.x - 5, p.y - 5, 10, 10);
    }
    ctx.stroke();
    ctx.font = '14px "Segoe UI",sans-serif';
    const label = aidResult.label, width2 = Math.min(w - 8, ctx.measureText(label).width + 16), x = Math.max(4, Math.min(w - width2 - 4, p.x + 16)), y = Math.max(4, Math.min(h - 30, p.y + 16));
    ctx.fillStyle = uiColor("#17232f");
    ctx.fillRect(x, y, width2, 27);
    ctx.strokeStyle = uiColor("#816b42");
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width2, 27);
    ctx.fillStyle = uiColor("#ffd997");
    ctx.fillText(label, x + 8, y + 18);
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    paintPaper();
    if(grid48!==false){
    let step = Number($("spacing").value);
    while (step * view.s < 20) step *= 5;
    while (step * view.s > 150) step /= 5;
    let a = world({ x: 0, y: h }), b = world({ x: w, y: 0 });
    ctx.lineWidth = 1;
    ctx.strokeStyle = uiColor("#1d2734");
    ctx.beginPath();
    for (let x = Math.ceil(a.x / step) * step; x <= b.x; x += step) {
      let p = screen({ x, y: 0 });
      pathLine({ x: p.x, y: 0 }, { x: p.x, y: h });
    }
    for (let y = Math.ceil(a.y / step) * step; y <= b.y; y += step) {
      let p = screen({ x: 0, y });
      pathLine({ x: 0, y: p.y }, { x: w, y: p.y });
    }
    ctx.stroke();
    }
    paintGuides();
    paintFrame();paintEditBackground();
    const visibleEntities = selectionDrag?.preview ? selectionDrag.preview.entities : vertexDrag?.preview ? drawing.entities.map((e) => e.id === vertexDrag.original.id ? vertexDrag.preview : e) : dimensionDrag?.preview ? drawing.entities.map((e) => e.id === dimensionDrag.original.id ? dimensionDrag.preview : e) : stretch?.preview?.entities || repeat?.preview?.retained || drawing.entities;
    paintEntitiesFast(visibleEntities);
    if (start && pointer && !numericState?.preview) {
      if (["line", "centerline", "rect", "circle"].includes(tool)) {
        const preview = makeSketchEntity(tool, start, pointer);
        paint(preview, uiColor("#66e0c4"), true);
        const p = screen(pointer);
        ctx.fillStyle = uiColor("#66e0c4");
        ctx.font = "12px monospace";
        const label = tool === "circle" ? "\u03C6 " + (distance(start, pointer) * 2).toFixed(2) : tool === "rect" ? Math.abs(pointer.x - start.x).toFixed(2) + " \xD7 " + Math.abs(pointer.y - start.y).toFixed(2) : distance(start, pointer).toFixed(2) + " mm";
        ctx.fillText(label, p.x + 14, p.y - 12);
      } else if (tool === "move" || tool === "copy") {
        const preview = transformSelection(drawing.entities, selected, pointer.x - start.x, pointer.y - start.y, false).entities;
        for (const e of preview.filter((e2) => selected.has(e2.id))) paint(e, uiColor("#66e0c4"), true, preview);
      }
    }
    if (box) {
      const a2 = screen(box.a), b2 = screen(box.b);
      ctx.fillStyle = box.a.x>box.b.x?"#4c987820":"#518abb20";
      ctx.fillRect(a2.x, a2.y, b2.x - a2.x, b2.y - a2.y);
      ctx.strokeStyle = box.a.x>box.b.x?"#4c9878":"#518abb";
      ctx.setLineDash(box.a.x>box.b.x?[5,4]:[]);
      ctx.strokeRect(a2.x, a2.y, b2.x - a2.x, b2.y - a2.y);
      ctx.setLineDash([]);
    }
    if (pointer && tool === "offset" && selected.size) {
      try {
        const e = drawing.entities.find((e2) => selected.has(e2.id));
        paint(offsetEntity(e, offsetValue(), pointer), uiColor("#ffc873"), true);
      } catch {
      }
    }
    if (pointer && tool === "trim") {
      try {
        const r = trimAt(pointer);
        if (r) paint(r.removed, uiColor("#ff7d89"), true);
      } catch {
      }
    }
    paintClipboardPreview();
    paintExtensionPreview();
    paintOrigin();
    paintSketchPreview();
    paintBlockSelection(visibleEntities);paintSelectionHandles();paintQuickDraw();
    paintBlockPreview();
    paintAnnotationPreview();
    paintChainPreview();
    paintDimensionCenter();
    paintAidMarker();
    paintStretch();
    paintRepeat();
    paintLeaderPreview();
    if (pointer && tool === "extend") {
      try {
        const r = extensionAt(pointer);
        if (r) paint(r.added, uiColor("#66e0c4"), true);
      } catch {
      }
    }
    if (pointer && constructionTools.includes(tool)) {
      try {
        paintConstruction(constructionLine(pointer, constructionAngle()), true);
      } catch {
      }
    }
    if (pointer && tool !== "select") {
      let p = screen(pointer);
      ctx.strokeStyle = uiColor("#79968f");
      ctx.lineWidth = 1;
      ctx.beginPath();
      pathLine({ x: p.x - 11, y: p.y }, { x: p.x + 11, y: p.y });
      pathLine({ x: p.x, y: p.y - 11 }, { x: p.x, y: p.y + 11 });
      ctx.stroke();
    }
  }
  new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), d = devicePixelRatio || 1, oldW = w, oldH = h;
    w = r.width;
    h = r.height;
    if (!paperViewActive && oldW > 0 && oldH > 0) {
      view.x += (w - oldW) / 2;
      view.y += (h - oldH) / 2;
    }
    canvas.width = w * d;
    canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (stretch?.phase === "input") {
      const f = $("stretch-popup");
      f.style.left = Math.max(8, Math.min(w - 196, parseFloat(f.style.left) || 8)) + "px";
      f.style.top = Math.max(8, Math.min(h - 136, parseFloat(f.style.top) || 8)) + "px";
    }
    positionLayerWidget();
    if (paperViewActive) fitPaperView(paperDraft || scaleDraft || drawing.paper);
    else draw();
    for (const id of ["numeric-popup", "measure-popup"]) if (!$(id).hidden) placePopover(id, { x: Math.min(parseFloat($(id).style.left) || 8, w - 240) - 18, y: Math.min(parseFloat($(id).style.top) || 8, h - 280) - 16 });
  }).observe(canvas);
  $("toggle-layers").onclick = () => showLayers($("layer-panel").hidden);
  $("close-layers").onclick = () => showLayers(false);
  $("layer-list").onchange = (e) => {
    const t = e.target;
    if (!t.dataset.layer || t.dataset.setting === "name") return;
    setLayerSetting(t.dataset.layer, t.dataset.setting, ["visible", "locked"].includes(t.dataset.setting) ? t.checked : t.dataset.setting === "width" ? t.value.trim() === "" && drawing.layers.find((l) => l.id === t.dataset.layer)?.kind === "user" ? null : Number(t.value) / 0.25 : t.value);
  };
  $("block-create").onclick = beginBlockCreate;
  $("block-explode").onclick = dissolveSelectedBlocks;
  $("block-library").onclick = () => {
    if ($("block-panel").hidden) showBlocks();
    else $("block-panel").hidden = true;
  };
  $("block-close").onclick = () => {
    if (blockState) setTool("select");
    $("block-panel").hidden = true;
  };
  $("block-create-form").onsubmit = prepareBlockBase;
  $("block-scope").onchange = () => {
    blockMessage("");
    renderBlockLibrary();
  };
  $("block-import").onclick = () => $("block-file").click();
  $("block-file").onchange = importBlock;
  $("block-library-list").onclick = (e) => {
    const button = e.target.closest("[data-block-action]");
    if (button) blockLibraryAction(button.dataset.blockAction, Number(button.dataset.index));
  };
  document.querySelectorAll("[data-tool]").forEach((b) => b.onclick = () => setTool(b.dataset.tool));
  $("geometry").onsubmit = applyForm;
  $("geometry").addEventListener("input", () => {
    if (tool === "chaindimension") {
      try {
        syncChainSettings(readForm());
      } catch {
      }
    }
    if (tool === "text") {
      try {
        const v = readForm();
        textDefaults = { ...textDefaults, ...v };
      } catch {
      }
    }
    if (tool === "dimension") {
      try {
        syncDimensionSettings(readForm());
      } catch {
      }
    }
    draw();
  });
  $("geometry").addEventListener("change", (e) => {
    if (tool === "chaindimension" && e.target.name === "chainMode") {
      try {
        syncChainSettings(readForm());
        panel();
        draw();
      } catch (err) {
        status(err.message);
      }
    }
    if (tool === "dimension" && ["dimKind", "dimSource", "dimStack", "dimPaper"].includes(e.target.name)) {
      try {
        syncDimensionSettings(readForm());
        panel();
        draw();
      } catch (err) {
        status(err.message);
      }
    }
  });
  $("delete").onclick = remove;
  function undo() {
    selectionDrag = null;
    closeNumeric();
    affineState = null;
    measureState = null;
    $("measure-popup").hidden = true;
    resetSketch();
    closePaperSettings();
    closeScalePopup();
    if (blockState) setTool("select");
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    drawing.undo();
    anchorSource = null;
    chainState = null;
    dimState = { refs: [] };
    selected = /* @__PURE__ */ new Set();
    start = null;
    clearAid();
    panel();
    update();
    status("\u5143\u306B\u623B\u3057\u307E\u3057\u305F");
  }
  function redo() {
    selectionDrag = null;
    closeNumeric();
    affineState = null;
    measureState = null;
    $("measure-popup").hidden = true;
    resetSketch();
    closePaperSettings();
    closeScalePopup();
    if (blockState) setTool("select");
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    drawing.redo();
    anchorSource = null;
    chainState = null;
    dimState = { refs: [] };
    selected = /* @__PURE__ */ new Set();
    start = null;
    clearAid();
    panel();
    update();
    status("\u3084\u308A\u76F4\u3057\u307E\u3057\u305F");
  }
  $("undo").onclick = undo;
  $("redo").onclick = redo;
  $("fit").onclick = fit;
  $("zoom-in").onclick = () => zoom(1.25);
  $("zoom-out").onclick = () => zoom(0.8);
  $("spacing").onchange = refreshAid;
  for (const id of [...aidKeys.map((k) => "snap-" + k), "grid-snap", "ortho", "angle-lock"]) $(id).onchange = () => {
    if (id === "ortho" && $("ortho").checked) $("angle-lock").checked = false;
    if (id === "angle-lock" && $("angle-lock").checked) $("ortho").checked = false;
    refreshAid();
  };
  $("angle-step").oninput = () => {
    const n2 = Number($("angle-step").value);
    $("angle-step").setCustomValidity(Number.isFinite(n2) && n2 > 0 && n2 <= 180 ? "" : "0\u3088\u308A\u5927\u304D\u304F180\u4EE5\u4E0B\u306E\u89D2\u5EA6\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
    refreshAid();
  };
  $("about-open").onclick = () => $("about-dialog").showModal();
  if (window.atelierDesktop?.diagnostics) {
    $("diag-logs58").hidden = false;
    $("diag-compat58").hidden = false;
    $("diag-logs58").onclick = () => window.atelierDesktop.diagnostics.openLogs();
    $("diag-compat58").onclick = () => {
      if (confirm("GPUを使わずにATELIER CADを再起動します。\n表示が崩れる・起動が不安定なときに使います。保存していない図面がある場合は、終了前に確認が出ます。")) window.atelierDesktop.diagnostics.restartCompatible();
    };
  }
  $("about-close").onclick = () => $("about-dialog").close();
  $("new").onclick = () => {
    addDocument();
    status("\u65B0\u3057\u3044\u56F3\u9762\u30BF\u30D6\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F");
  };
  $("add-document").onclick = $("new").onclick;
  $("save").onclick = saveActiveDocument;
  $("document-tabs").addEventListener("dblclick", (e) => {
    const tab = e.target.closest("[data-document]");
    if (tab) {
      e.preventDefault();
      beginTabRename(tab.dataset.document);
    }
  });
  $("document-tabs").addEventListener("wheel", (e) => {
    const list = $("document-tabs");
    if (e.ctrlKey || e.metaKey || list.scrollWidth <= list.clientWidth) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (delta) {
      e.preventDefault();
      list.scrollLeft += delta * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? list.clientWidth : 1);
    }
  }, { passive: false });
  $("document-tabs").onclick = (e) => {
    const close = e.target.closest("[data-close-document]"), tab = e.target.closest("[data-document]");
    if (close) requestCloseDocument(close.dataset.closeDocument);
    else if (tab) switchDocument(tab.dataset.document);
  };
  $("document-tabs").addEventListener("keydown", (e) => {
    const button = e.target.closest("[data-document]");
    if (!button || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const i = documentTabs.findIndex((t) => t.id === button.dataset.document), n2 = documentTabs.length, j = e.key === "Home" ? 0 : e.key === "End" ? n2 - 1 : (i + (e.key === "ArrowRight" ? 1 : n2 - 1)) % n2;
    switchDocument(documentTabs[j].id);
    $("doc-tab-" + documentTabs[j].id).focus();
  });
  $("close-document-save").onclick = () => resolveCloseDocument("save");
  $("close-document-discard").onclick = () => resolveCloseDocument("discard");
  $("close-document-cancel").onclick = () => resolveCloseDocument("cancel");
  $("close-document-dialog").addEventListener("cancel", (e) => {
    e.preventDefault();
    resolveCloseDocument("cancel");
  });
  var dxfPending = null;
  var dxfRequest = 0;
  function closeDxfImport() {
    dxfRequest++;
    dxfPending = null;
    if ($("dxf-dialog").open) $("dxf-dialog").close();
    $("dxf-file").value = "";
  }
  function updateDxfConfirmation() {
    const p = dxfPending;
    $("dxf-confirm").disabled = !p?.result?.entities.length || !!p.result.warnings.length && !$("dxf-accept").checked;
  }
  function dxfUserLayerCount(result2) {
    return new Set(result2.entities.map((e) => e.sourceLayer || "0").filter((n2) => n2 !== "0")).size;
  }
  function dxfDocument(result2) {
    const styles = new Map((result2.layerStyles || []).map((l) => [l.name.toUpperCase(), l])), ids = /* @__PURE__ */ new Map(), byName = /* @__PURE__ */ new Map(), user = [];
    // ATELIER自身のDXF出力は「ユーザーレイヤー／機能分類」の名前・既定の描画色で書き出すので、元のレイヤー名と色に戻す
    const base = defaultLayers().filter((l) => l.kind !== "user"), functional = base.map((l) => l.name), inks = new Set(base.map((l) => String(l.color).toLowerCase()));
    const ink = (c) => c && !inks.has(String(c).toLowerCase()) ? c : null;
    const userName = (name) => {
      const parts = name.split("\uFF0F");
      return parts.length === 2 && functional.includes(parts[1].trim()) ? parts[0].trim() : name.trim();
    };
    if (dxfUserLayerCount(result2) <= 199) {
      for (const name of new Set(result2.entities.map((e) => e.sourceLayer || "0"))) {
        if (name === "0") continue;
        const st = styles.get(name.toUpperCase()) || {}, label = userName(name).slice(0, 80) || "DXF";
        if (label === "\u6A19\u6E96") {
          ids.set(name, null);
          continue;
        }
        if (!byName.has(label)) {
          const id = crypto.randomUUID();
          byName.set(label, id);
          user.push({ id, kind: "user", name: label, visible: !st.hidden, locked: false, color: ink(st.color), lineType: st.lineType ?? null, width: null });
        }
        ids.set(name, byName.get(label));
      }
    }
    const entities = result2.entities.map(({ sourceLayer, ...e }) => {
      if (e.appearance?.color && !ink(e.appearance.color)) {
        const { color, ...rest } = e.appearance;
        e = Object.keys(rest).length ? { ...e, appearance: rest } : (({ appearance, ...x }) => x)(e);
      }
      return ids.get(sourceLayer) ? { ...e, userLayer: ids.get(sourceLayer) } : e;
    });
    return readBlockDocument(documentData(entities, [], user.length ? [...defaultLayers(), ...user] : void 0));
  }
  function refreshDxfImport() {
    if (!dxfPending) return;
    dxfPending.result = null;
    $("dxf-accept").checked = false;
    $("dxf-confirm").disabled = true;
    try {
      const decoded = decodeDxf(dxfPending.bytes, $("dxf-encoding").value), factor = Number($("dxf-factor").value), result2 = parseDxf(decoded.text, { unitScale: factor, includeHidden: $("dxf-hidden").checked });
      dxfPending.result = result2;
      dxfPending.encoding = decoded.encoding;
      const typeCounts = {};
      for (const e of result2.entities) typeCounts[e.type] = (typeCounts[e.type] || 0) + 1;
      const labels = { line: "\u7DDA\u5206", circle: "\u5186", arc: "\u5186\u5F27", text: "\u6587\u5B57", point: "\u70B9", polyline: "\u30DD\u30EA\u30E9\u30A4\u30F3", ellipse: "\u6955\u5186" };
      $("dxf-summary").textContent = `${result2.version} / ${decoded.encoding}
${result2.entities.length.toLocaleString()} \u8981\u7D20\uFF1A` + Object.entries(typeCounts).map(([k, v]) => labels[k] + " " + v).join("\u3001") + `
\u5143\u306E\u30EC\u30A4\u30E4\u30FC\uFF1A${result2.layers.length} \u500B\uFF08` + (dxfUserLayerCount(result2) > 199 ? "200\u500B\u3092\u8D85\u3048\u308B\u305F\u3081\u6A19\u6E96\u30EC\u30A4\u30E4\u30FC\u3078\u7D71\u5408" : "\u30E6\u30FC\u30B6\u30FC\u30EC\u30A4\u30E4\u30FC\u3068\u3057\u3066\u53D6\u308A\u8FBC\u307F\u3001\u8272\u30FB\u7DDA\u7A2E\u3082\u5F15\u304D\u7D99\u304E") + "\uFF09";
      $("dxf-warnings").textContent = result2.warnings.map((w2) => `${w2.message}\uFF1A${w2.count} \u4EF6`).join("\n");
      $("dxf-warning-box").hidden = !result2.warnings.length;
      $("dxf-error").textContent = result2.entities.length ? "" : "\u53D6\u308A\u8FBC\u3081\u308B\u56F3\u5F62\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u5BFE\u5FDC\u8981\u7D20\u3092\u542B\u30802D DXF\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      updateDxfConfirmation();
    } catch (e) {
      $("dxf-summary").textContent = "";
      $("dxf-warnings").textContent = "";
      $("dxf-warning-box").hidden = true;
      $("dxf-error").textContent = e.message;
    }
  }
  async function beginDxfImport(file) {
    const request = ++dxfRequest;
    try {
      if (file.size > 16e6) throw Error("DXF\u306F16 MB\u4EE5\u4E0B\u3067\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
      const bytes = await file.arrayBuffer();
      if (request !== dxfRequest) return;
      setTool("select");
      dxfPending = { bytes, name: file.name.replace(/\.dxf$/i, "").slice(0, 80) || "DXF\u56F3\u9762", result: null };
      $("dxf-filename").textContent = file.name;
      $("dxf-encoding").value = "auto";
      $("dxf-hidden").checked = false;
      $("dxf-factor").value = "1";
      $("dxf-unit").value = "1";
      $("dxf-unit-note").textContent = "\u5358\u4F4D\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      if (!$("dxf-dialog").open) $("dxf-dialog").showModal();
      try {
        const decoded = decodeDxf(bytes), info = parseDxf(decoded.text);
        if (info.unit) {
          $("dxf-factor").value = String(info.unit[1]);
          $("dxf-unit").value = ["1", "10", "1000", "25.4", "304.8"].includes(String(info.unit[1])) ? String(info.unit[1]) : "custom";
          $("dxf-unit-note").textContent = "\u30D5\u30A1\u30A4\u30EB\u306E\u5358\u4F4D\u60C5\u5831\uFF1A" + info.unit[0] + "\u3002\u51FA\u529B\u5143\u306E\u8A2D\u5B9A\u3068\u5408\u3063\u3066\u3044\u308B\u304B\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
        } else $("dxf-unit-note").textContent = "\u5358\u4F4D\u60C5\u5831\u304C\u306A\u3044\u3001\u307E\u305F\u306F\u672A\u5BFE\u5FDC\u3067\u3059\u3002mm\u3092\u4EEE\u8A2D\u5B9A\u3057\u3066\u3044\u307E\u3059\u3002\u5FC5\u305A\u5143\u56F3\u9762\u306E\u5358\u4F4D\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002";
      } catch (e) {
        $("dxf-unit-note").textContent = "\u6587\u5B57\u30B3\u30FC\u30C9\u3068\u5358\u4F4D\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      }
      refreshDxfImport();
      $("dxf-unit").focus();
    } catch (e) {
      status("DXF\u8AAD\u307F\u8FBC\u307F\u5931\u6557\uFF1A" + e.message);
    }
  }
  $("import-dxf").onclick = () => $("dxf-file").click();
  $("dxf-file").onchange = (e) => {
    const f = e.target.files[0];
    if (f) beginDxfImport(f);
    e.target.value = "";
  };
  $("dxf-cancel").onclick = closeDxfImport;
  $("dxf-dialog").addEventListener("cancel", (e) => {
    e.preventDefault();
    closeDxfImport();
  });
  $("dxf-encoding").onchange = refreshDxfImport;
  $("dxf-hidden").onchange = refreshDxfImport;
  $("dxf-factor").onchange = () => {
    $("dxf-unit").value = "custom";
    refreshDxfImport();
  };
  $("dxf-unit").onchange = () => {
    if ($("dxf-unit").value !== "custom") $("dxf-factor").value = $("dxf-unit").value;
    refreshDxfImport();
  };
  $("dxf-accept").onchange = updateDxfConfirmation;
  $("dxf-form").onsubmit = (e) => {
    e.preventDefault();
    if (!dxfPending) return;
    const previous = dxfPending.result, accepted = $("dxf-accept").checked;
    refreshDxfImport();
    if (!dxfPending.result) return;
    const result2 = dxfPending.result;
    if (result2.warnings.length && (!accepted || JSON.stringify(result2.warnings) !== JSON.stringify(previous?.warnings))) {
      $("dxf-error").textContent = "\u7701\u7565\u30FB\u8FD1\u4F3C\u3055\u308C\u308B\u5185\u5BB9\u3092\u78BA\u8A8D\u3057\u3066\u30C1\u30A7\u30C3\u30AF\u3092\u5165\u308C\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (!result2.entities.length) return;
    try {
      const loaded = dxfDocument(result2), name = dxfPending.name;
      closeDxfImport();
      addDocument(loaded, name);
      saved = "";
      update();
      status(`DXF\u304B\u3089${result2.entities.length}\u8981\u7D20\u3092\u53D6\u308A\u8FBC\u307F\u307E\u3057\u305F\u3002ATELIER\u5F62\u5F0F\u3067\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002`);
    } catch (error) {
      $("dxf-error").textContent = "\u53D6\u308A\u8FBC\u307F\u5931\u6557\uFF1A" + error.message;
    }
  };
function openDesktopDocument(result){if(result.canceled)return;if(result.error){status('読み込み失敗：'+result.error);return;}try{const loaded=readNativeFile(JSON.parse(result.text)),id=addDocument(loaded,loaded.name);documentTabs.find(t=>t.id===id).fileToken=result.token;status('図面を新しいタブに読み込みました');}catch(err){status('読み込み失敗：'+err.message);}}
  $("open").onclick=()=>{if(window.atelierDesktop)openDesktopDocument(window.atelierDesktop.open());else $("file").click();};
  $("file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (/\.dxf$/i.test(f.name || "")) {
      await beginDxfImport(f);
      e.target.value = "";
      return;
    }
    try {
      if (f.size > 16e6) throw Error("16 MB\u4EE5\u4E0B\u306E\u56F3\u9762\u3092\u958B\u3044\u3066\u304F\u3060\u3055\u3044\u3002");
      const d = JSON.parse(await f.text()), loaded = readNativeFile(d);
      addDocument(loaded, loaded.name);
      status("\u56F3\u9762\u3092\u65B0\u3057\u3044\u30BF\u30D6\u306B\u8AAD\u307F\u8FBC\u307F\u307E\u3057\u305F");
    } catch (err) {
      status("\u8AAD\u307F\u8FBC\u307F\u5931\u6557\uFF1A" + err.message);
    } finally {
      e.target.value = "";
    }
  };
  window.addEventListener("beforeunload", (e) => {
    captureTab();
    if (editStack.length||documentTabs.some(tabDirty)) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
  window.addEventListener("keydown", (e) => {
    if (clipboardKey(e)) return;
    if (extensionKey(e)) return;
    if ($("output-dialog").open || $("about-dialog").open || $("block-edit-dialog").open) return;
    if (e.key === "F2" && !["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName) && !pendingCloseId && !$("dxf-dialog").open) {
      e.preventDefault();
      beginTabRename();
      return;
    }
    if (vertexDrag && e.key === "Escape") {
      e.preventDefault();
      vertexDrag = null;
      draw();
      return;
    }
    if (sketchTools.includes(tool) && e.key === "Escape") {
      e.preventDefault();
      setTool("select");
      canvas.focus();
      return;
    }
    if (sketchTools.includes(tool) && !["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) {
      if (e.key === "Enter") {
        e.preventDefault();
        safeAction(() => {
          if (["polyline", "spline"].includes(tool)) finishSketchPath();
          else if (["chamfer", "fillet"].includes(tool)) confirmCorner();
        });
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        sketchState.points.pop();
        start = sketchState.points.at(-1) || null;
        panel();
        draw();
        return;
      }
    }
    if (!$("scale-popup").hidden) {
      if (e.key === "Escape") {
        e.preventDefault();
        closeScalePopup();
        draw();
        $("paper-scale-status").focus();
      }
      return;
    }
    if (pendingCloseId || $("dxf-dialog").open) return;
    if (e.key === "Escape" && !$("paper-dialog").hidden) {
      e.preventDefault();
      closePaperSettings();
      draw();
      return;
    }
    if (blockState && e.key === "Escape") {
      e.preventDefault();
      setTool("select");
      canvas.focus();
      status("\u30D6\u30ED\u30C3\u30AF\u64CD\u4F5C\u3092\u7D42\u4E86\u3057\u307E\u3057\u305F");
      return;
    }
    if (tool === "chaindimension" && e.key === "Escape") {
      e.preventDefault();
      setTool("select");
      canvas.focus();
      status("\u9023\u7D9A\u5BF8\u6CD5\u3092\u7D42\u4E86\u3057\u307E\u3057\u305F");
      return;
    }
    if (dimensionDrag && (e.key === "Escape" || (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z")) {
      e.preventDefault();
      cancelDimensionEdit();
      draw();
      status("\u5BF8\u6CD5\u306E\u79FB\u52D5\u3092\u53D6\u308A\u6D88\u3057\u307E\u3057\u305F");
      return;
    }
    if (dimEditId && e.key === "Escape") {
      e.preventDefault();
      cancelDimensionEdit();
      canvas.focus();
      draw();
      return;
    }
    if (tool === "leader" && e.key === "Escape") {
      e.preventDefault();
      setTool("select");
      canvas.focus();
      status("\u6CE8\u8A18\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
      return;
    }
    if (leaderState?.phase === "input" && (e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      submitLeader();
      return;
    }
    if (e.key === "Escape" && constructionTools.includes(tool)) {
      e.preventDefault();
      setTool("select");
      canvas.focus();
      status("\u88DC\u52A9\u7DDA\u306E\u914D\u7F6E\u3092\u7D42\u4E86\u3057\u307E\u3057\u305F");
      return;
    }
    if (repeat) {
      if (e.key === "Escape") {
        e.preventDefault();
        setTool("select");
        canvas.focus();
        status("\u64CD\u4F5C\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
        return;
      }
      if (e.key === "Enter" && !["INPUT", "SELECT"].includes(e.target.tagName)) {
        e.preventDefault();
        confirmRepeat();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        setTool("select");
        return;
      }
    }

    if (stretch) {
      if (e.key === "Escape") {
        e.preventDefault();
        cancelStretch();
        canvas.focus();
        draw();
        status("\u30B9\u30C8\u30EC\u30C3\u30C1\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
        return;
      }
      if (stretch.phase === "input") return;
      if (e.key === "Enter") {
        e.preventDefault();
        confirmStretch();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        cancelStretch();
        draw();
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        space = true;
      }
      return;
    }
    const editing = ["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName);
    shift = e.shiftKey;
    refreshAid();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      $("save").click();
      return;
    }
    if (editing) return;
    if (e.key === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey && tool === "dimension" && dimDefaults.kind === "auto" && dimensionReady()) {
      e.preventDefault();
      cycleDimensionKind(e.shiftKey);
      return;
    }
    if (e.code === "Space") {
      e.preventDefault();
      space = true;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
      e.preventDefault();
      const locked = lockedBlockIds(drawing.entities, drawing.layers);
      selected = blockSelection(drawing.entities, new Set(sceneEntities().filter((e2) => !layerFor(e2, drawing.layers).locked && (!e2.block || !locked.has(e2.block.id))).map((e2) => e2.id)));
      setTool("select");
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape") {
      selected = /* @__PURE__ */ new Set();
      setTool("select");
      status("\u64CD\u4F5C\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
    }
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove();
    }
    const t = { v: "select", l: "line", r: "rect", c: "circle", m: "move", o: "offset", t: "trim", d: "dimension" }[e.key.toLowerCase()];
    if (t) setTool(t);
    if (e.key.toLowerCase() === "f") fit();
  });
  window.addEventListener("keyup", (e) => {
    shift = e.shiftKey;
    refreshAid();
    if (e.code === "Space") space = false;
  });
  window.addEventListener("blur", () => {
    middleClick = null;
    layerWidgetDrag = null;
    selectionDrag = null;
    vertexDrag = null;
    if (dimensionDrag) cancelDimensionEdit();
    space = false;
    shift = false;
    pan = null;
    box = null;
    pointer = null;
    lastPixel = null;
    clearAid();
    draw();
  });
  if (document.modelContext?.registerTool) {
    try {
      document.modelContext.registerTool({ name: "read_cad_drawing", description: "Read all geometry in millimetres from the open drawing.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true }, execute: () => documentData(drawing.entities, drawing.blocks, drawing.layers, drawing.paper) });
      document.modelContext.registerTool({ name: "add_cad_entities", description: "Add line, rect or circle entities to the open drawing, in millimetres.", inputSchema: { type: "object", properties: { entities: { type: "array", items: { type: "object" } } }, required: ["entities"], additionalProperties: false }, annotations: { readOnlyHint: false }, execute: (input) => {
        const es = validateDocument({ ...documentData(input.entities) });
        if (es.length + drawing.entities.length > 2e4) throw Error("Too many entities");
        commit([...drawing.entities, ...es]);
        fit();
        return { added: es.length, total: drawing.entities.length };
      } });
    } catch (e) {
      console.warn("Optional CAD tools unavailable", e);
    }
  }
  panel();
  update();
  new ResizeObserver(layoutRibbon).observe($("menu-sketch"));
  layoutRibbon();
  $("geometry").addEventListener("change", (e) => {
    if (e.target.name === "vertexIndex") {
      const entity2 = drawing.entities.find((q) => selected.has(q.id)), p = entity2?.vertices?.[Number(e.target.value)];
      if (p) {
        const x = $("fields").querySelector("[name=vertexX]"), y = $("fields").querySelector("[name=vertexY]");
        if (x) x.value = p.x;
        if (y) y.value = p.y;
      }
    }
  });
  $("layer-current").onchange = () => chooseUserLayer($("layer-current").value);
  $("layer-quick-visible").onclick = () => {
    const id = previewLayerId();
    if (drawing.layers.some((l) => l.id === id)) cycleDisplay(id);
  };
  $("layer-quick-lock").onclick = () => {
    const id = previewLayerId(), l = drawing.layers.find((l2) => l2.id === id);
    if (l) setLayerSetting(id, "locked", !l.locked);
  };
  for (const mode of ["user", "feature"]) $("layer-tab-" + mode).onclick = () => {
    layerView = mode;
    deletingLayer = null;
    $("layer-delete-form").hidden = true;
    renderLayerPanel();
  };
  $("layer-add-form").onsubmit = (e) => {
    e.preventDefault();
    try {
      let n2 = 1;
      while (userLayers(drawing.layers).some((l) => l.name === "\u30EC\u30A4\u30E4\u30FC" + n2)) n2++;
      const id = addUserLayer("\u30EC\u30A4\u30E4\u30FC" + n2);
      const input = $("layer-list").querySelector(`[data-layer="${id}"][data-setting="name"]`);
      startLayerRename(input);
    } catch (err) {
      $("layer-message").textContent = err.message;
    }
  };
  $("layer-list").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.deleteLayer) beginDeleteLayer(b.dataset.deleteLayer);
    else if (b.dataset.currentLayer) setCurrentLayer(b.dataset.currentLayer);
    else if (["visible", "locked"].includes(b.dataset.setting)) {
      const l = drawing.layers.find((l2) => l2.id === b.dataset.layer);
      if (l) setLayerSetting(l.id, b.dataset.setting, !l[b.dataset.setting]);
    }
  };
  $("layer-list").ondblclick = (e) => startLayerRename(e.target);
  $("layer-list").onkeydown = (e) => {
    const t = e.target;
    if (t.dataset.setting !== "name") return;
    e.stopPropagation();
    if (e.isComposing) return;
    if (e.key === "F2") {
      e.preventDefault();
      startLayerRename(t);
    } else if (e.key === "Enter") {
      e.preventDefault();
      finishLayerRename(t);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      finishLayerRename(t, true);
    }
  };
  $("layer-list").addEventListener("focusout", (e) => {
    if (e.target.dataset.setting === "name") finishLayerRename(e.target);
  });
  $("layer-delete-form").onsubmit = (e) => {
    e.preventDefault();
    confirmDeleteLayer();
  };
  $("layer-delete-cancel").onclick = () => {
    deletingLayer = null;
    $("layer-delete-form").hidden = true;
  };
  installOutputUI(() => ({ entities: drawing.entities, layers: drawing.layers, paper: drawing.paper, name: documentName }));
  new ResizeObserver(layoutRibbon).observe($("menu-layout"));
  new ResizeObserver(layoutRibbon).observe($("menu-settings"));
  fitPaperView();
  function placePopover(id, at3 = lastPixel || { x: w * 0.5, y: h * 0.4 }) {
    if(productUI?.placeSaved(id))return;const f = $(id);
    f.style.left = Math.max(8, Math.min(w - (f.offsetWidth || 238) - 8, at3.x + 18)) + "px";
    f.style.top = Math.max(8, Math.min(h - (f.offsetHeight || 270) - 8, at3.y + 16)) + "px";
  }
  function closeNumeric() {
    numericState = null;
    $("numeric-popup").hidden = true;
  }
  function numericValues() {
    const out = {};
    for (const [k, v] of new FormData($("numeric-popup"))) out[k] = v;
    for (const k of ["value", "dx", "dy", "current", "target"]) if (k in out) {
      if (String(out[k]).trim() === "" || !Number.isFinite(Number(out[k]))) throw Error("\u6709\u52B9\u306A\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      out[k] = Number(out[k]);
    }
    return out;
  }
  function openNumeric(kind, at3 = null, value = null) {
    numericState = { kind, preview: null };
    const f = $("numeric-popup");
    f.hidden = false;
    $("numeric-title").textContent = kind === "offset" ? "\u30AA\u30D5\u30BB\u30C3\u30C8\u8DDD\u96E2" : kind === "guide" ? "\u88DC\u52A9\u7DDA\u306E\u89D2\u5EA6" : names2[tool];
    let html = kind === "offset" ? field("value", "\u8DDD\u96E2 (mm)", offsetDistance) : kind === "guide" ? field("value", "\u89D2\u5EA6 (\xB0)", Number($("guide-angle").value) || 0) : kind === "move" ? field("dx", "\u0394X (mm)", 0) + field("dy", "\u0394Y (mm)", 0) : field("value", tool === "rotate" ? "\u56DE\u8EE2\u89D2 (\xB0)" : "\u500D\u7387", value ?? (tool === "rotate" ? 90 : 1));
    if (kind === "affine") {
      html += '<label class="check"><input type="checkbox" name="copy">\u5143\u306E\u56F3\u5F62\u3092\u6B8B\u3057\u3066\u8907\u5199</label>';
      if (tool === "scale") html += '<label class="check"><input type="checkbox" name="scaleText">\u6587\u5B57\u30FB\u77E2\u5370\u3082\u62E1\u5927\u7E2E\u5C0F</label><details class="wide"><summary>\u57FA\u6E96\u9577\u304B\u3089\u500D\u7387\u3092\u8A08\u7B97</summary><div class="compact-fields">' + field("current", "\u73FE\u5728\u306E\u9577\u3055 (mm)", 100) + field("target", "\u5909\u66F4\u5F8C (mm)", 100) + '</div><button id="scale-reference" type="button">\u500D\u7387\u306B\u53CD\u6620</button></details>';
    }
    $("numeric-fields").innerHTML = html;
    $("numeric-error").textContent = "";
    $("numeric-apply").textContent = kind === "offset" ? "\u8DDD\u96E2\u3092\u6C7A\u5B9A \u21B5" : kind === "guide" ? "\u89D2\u5EA6\u3092\u8A2D\u5B9A \u21B5" : "\u78BA\u5B9A \u21B5";
    $("numeric-reference").hidden = kind !== "affine" || tool !== "rotate";
    $("numeric-help").textContent = kind === "offset" ? "\u8DDD\u96E2\u3092\u6C7A\u5B9A \u2192 \u4F5C\u6210\u5074\u3092\u30AF\u30EA\u30C3\u30AF" : "Enter \u78BA\u5B9A \xB7 Esc \u53D6\u6D88";
    placePopover("numeric-popup", at3 || lastPixel || void 0);
    const input = $("numeric-fields").querySelector("input");
    input?.focus();
    input?.select();
    const ref = $("scale-reference");
    if (ref) ref.onclick = () => {
      try {
        const v = numericValues(), n2 = referenceScale(v.current, v.target);
        $("numeric-fields").querySelector("[name=value]").value = n2;
        refreshNumeric();
      } catch (e) {
        $("numeric-error").textContent = e.message;
      }
    };
    refreshNumeric();
  }
  function refreshNumeric() {
    if (!numericState) return;
    numericState.preview = null;
    try {
      const v = numericValues();
      if (numericState.kind === "affine" && affineState?.base) {
        numericState.preview = affineSelection(drawing.entities, selected, affineState.base, { angle: tool === "rotate" ? v.value : 0, factor: tool === "scale" ? v.value : 1, copy: !!v.copy, scaleText: !!v.scaleText });
        assertLayerChanges(drawing.entities, numericState.preview.entities, drawing.layers);
      }
      if (numericState.kind === "move" && selected.size) numericState.preview = transformSelection(drawing.entities, selected, v.dx, v.dy, tool === "copy");
      if (numericState.kind === "guide") {
        if (!Number.isFinite(v.value)) throw Error("\u89D2\u5EA6\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      if (numericState.kind === "offset") {
        if (!(v.value > 0)) throw Error("\u8DDD\u96E2\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      $("numeric-error").textContent = "";
    } catch (e) {
      numericState.preview = null;
      $("numeric-error").textContent = e.message;
    }
    draw();
  }
  function submitNumeric(event) {
    event?.preventDefault();
    if (!numericState) return;
    try {
      const v = numericValues(), kind = numericState.kind;
      if (kind === "offset") {
        setOffset(v.value);
        closeNumeric();
        panel();
        status("\u4F5C\u6210\u3059\u308B\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      } else if (kind === "guide") {
        if (Math.abs(v.value) > 1e7) throw Error("\u89D2\u5EA6\u304C\u5927\u304D\u3059\u304E\u307E\u3059\u3002");
        $("guide-angle").value = String(v.value);
        closeNumeric();
        status("\u901A\u904E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u88DC\u52A9\u7DDA\u3092\u914D\u7F6E\u3057\u307E\u3059\u3002");
      } else if (kind === "move") transform(v.dx, v.dy);
      else {
        refreshNumeric();
        if (!numericState.preview) throw Error($("numeric-error").textContent || "\u5024\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        const r = numericState.preview;
        commit(r.entities, names2[tool] + "\u3092\u9069\u7528\u3057\u307E\u3057\u305F");
        selected = r.ids;
        setTool("select");
      }
      canvas.focus();
      draw();
    } catch (e) {
      $("numeric-error").textContent = e.message;
    }
  }
  function extensionClick(p) {
    if (numericState?.kind === "guide") {
      status("\u89D2\u5EA6\u3092Enter\u3067\u6C7A\u5B9A\u3057\u3066\u304B\u3089\u901A\u904E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return true;
    }
    if (tool === "measure") {
      try {
        measureClick(p);
      } catch (e) {
        resetMeasure();
        throw e;
      }
      return true;
    }
    if (!["rotate", "scale"].includes(tool)) return false;
    if (!selected.size) {
      const id = pick(p);
      if (id) {
        selected = blockSelection(drawing.entities, /* @__PURE__ */ new Set([id]));
        requireLayerSelection();
      }
      panel();
      update();
      return true;
    }
    requireLayerSelection();
    affineState ??= { base: null, reference: null };
    if (!affineState.base) {
      affineState.base = { ...p };
      start = p;
      openNumeric("affine", screen(p));
      panel();
      return true;
    }
    if (affineState.reference) {
      if (distance(p, affineState.base) < 1e-8) throw Error("\u57FA\u6E96\u70B9\u304B\u3089\u96E2\u308C\u305F\u65B9\u5411\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      affineState.reference.push(p);
      if (affineState.reference.length === 1) status("\u5909\u66F4\u5F8C\u306E\u65B9\u5411\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      else {
        const [a, b] = affineState.reference, o = affineState.base;
        let angle2 = (Math.atan2(b.y - o.y, b.x - o.x) - Math.atan2(a.y - o.y, a.x - o.x)) * 180 / Math.PI;
        angle2 = (angle2 + 540) % 360 - 180;
        affineState.reference = null;
        openNumeric("affine", screen(p), angle2);
      }
      draw();
      return true;
    }
    status("\u5165\u529B\u6B04\u3067\u5024\u3092\u78BA\u8A8D\u3057\u3066Enter\u3067\u78BA\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return true;
  }
  function paintExtensionPreview() {
    const preview = numericState?.preview;
    if (preview) {
      const ids = preview.ids;
      for (const e of preview.entities.filter((e2) => ids.has(e2.id))) paint(e, uiColor("#ffc873"), true, preview.entities);
    }
    if (affineState?.base) {
      const p = screen(affineState.base);
      ctx.save();
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.stroke();
      if (affineState.reference && pointer) {
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        pathLine(p, screen(pointer));
        ctx.stroke();
      }
      ctx.restore();
    }
    if (measureState) {
      const ps = measureState.points;
      ctx.save();
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ps.forEach((p, i) => {
        const q = screen(p);
        ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
        if (i) pathLine(screen(ps[i - 1]), q);
      });
      if (ps.length && pointer && !measureState.result) pathLine(screen(ps.at(-1)), screen(pointer));
      for (const edge of measureState.edges) pathLine(screen(edge[0]), screen(edge[1]));
      ctx.stroke();
      ctx.restore();
    }
  }
  function extensionKey(e) {
    if ($("block-edit-dialog").open) return true;
    if (selectionDrag && (e.key === "Escape" || (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z")) {
      e.preventDefault();
      selectionDrag = null;
      clearAid();
      draw();
      status("\u30C9\u30E9\u30C3\u30B0\u79FB\u52D5\u3092\u53D6\u308A\u6D88\u3057\u307E\u3057\u305F");
      return true;
    }
    if ($("filter-dialog").open || $("backup-dialog").open) return true;
    if (e.key === "Escape" && (numericState || ["rotate", "scale", "measure"].includes(tool))) {
      e.preventDefault();
      setTool("select");
      canvas.focus();
      status("\u64CD\u4F5C\u3092\u53D6\u308A\u6D88\u3057\u307E\u3057\u305F");
      return true;
    }
    if (numericState && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      setTool("select");
      return true;
    }
    if (numericState && e.key === "Enter" && !["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(e.target.tagName)) {
      e.preventDefault();
      submitNumeric();
      return true;
    }
    return false;
  }
  function dimensionFormatFields(format) {
    const f = validateDimensionFormat(format);
    const str = (name, label, value) => `<label class="field">${label}<input name="${name}" type="text" maxlength="80" value="${esc(value)}"></label>`;
    return '<details class="dimension-format"><summary>\u516C\u5DEE\u30FB\u306F\u3081\u3042\u3044\u30FB\u63A5\u982D\u8F9E\uFF0F\u63A5\u5C3E\u8F9E</summary><div class="compact-fields">' + choices("tolMode", "\u8868\u793A", { none: "\u901A\u5E38", symmetric: "\u5BFE\u79F0\u516C\u5DEE \xB1", limits: "\u4E0A\u9650\u30FB\u4E0B\u9650\uFF08\u4E0A\u4E0B2\u6BB5\uFF09", fit: "\u306F\u3081\u3042\u3044\u8A18\u53F7" }, f.mode) + field("tolUpper", "\u4E0A\u9650 / \xB1\u5024", f.upper) + field("tolLower", "\u4E0B\u9650", f.lower) + str("tolFit", "\u306F\u3081\u3042\u3044\uFF08\u4F8B H7\uFF09", f.fit) + str("tolPrefix", "\u63A5\u982D\u8F9E\uFF08\u4F8B 4\xD7\uFF09", f.prefix) + str("tolSuffix", "\u63A5\u5C3E\u8F9E\uFF08\u4F8B \u6DF1\u30555\uFF09", f.suffix) + choices("tolReference", "\u53C2\u8003\u5BF8\u6CD5", { no: "\u901A\u5E38", yes: "\u62EC\u5F27\u4ED8\u304D" }, f.reference ? "yes" : "no") + "</div></details>";
  }
  function readDimensionFormat(v, fallback) {
    if (v.tolMode === void 0) return fallback;
    return validateDimensionFormat({ mode: v.tolMode, upper: v.tolUpper, lower: v.tolLower, fit: v.tolFit, prefix: v.tolPrefix, suffix: v.tolSuffix, reference: v.tolReference === "yes" });
  }
  function openMeasure() {
    const f = $("measure-popup");
    f.hidden = false;
    $("measure-mode").value = "distance";
    $("measure-result").value = "2\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044";
    placePopover("measure-popup");
  }
  function resetMeasure() {
    if (!measureState) return;
    measureState = { mode: $("measure-mode").value, points: [], edges: [] };
    start = null;
    $("measure-result").value = measureState.mode === "distance" ? "2\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044" : measureState.mode === "edges" ? "2\u672C\u306E\u76F4\u7DDA\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044" : "\u59CB\u70B9 \u2192 \u9802\u70B9 \u2192 \u7D42\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044";
    draw();
  }
  function measurementEdge(p) {
    const id = pick(p, (e2) => ["line", "rect", "polyline", "construction"].includes(e2.type)), e = drawing.entities.find((e2) => e2.id === id);
    if (!e) throw Error("\u7DDA\u5206\u30FB\u8FBA\u307E\u305F\u306F\u88DC\u52A9\u7DDA\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
    if (e.type === "construction") {
      const a = e.angle * Math.PI / 180;
      return [{ x: e.x, y: e.y }, { x: e.x + Math.cos(a), y: e.y + Math.sin(a) }];
    }
    return segments(e).sort((a, b) => hit({ type: "line", ...a[0], x2: a[1].x, y2: a[1].y }, p) - hit({ type: "line", ...b[0], x2: b[1].x, y2: b[1].y }, p))[0];
  }
  function measureClick(p) {
    const st = measureState;
    if (!st) return;
    if (st.result) resetMeasure();
    const m = measureState;
    if (m.mode === "edges") {
      m.edges.push(measurementEdge(p));
      if (m.edges.length === 2) {
        const [[a, b], [c, d]] = m.edges;
        const angle2 = angleBetween({ x: b.x - a.x, y: b.y - a.y }, { x: d.x - c.x, y: d.y - c.y });
        m.result = `\u89D2\u5EA6 ${Math.min(angle2, 180 - angle2).toFixed(4)}\xB0
\u88DC\u89D2 ${Math.max(angle2, 180 - angle2).toFixed(4)}\xB0`;
      }
    } else {
      m.points.push({ ...p });
      start = p;
      if (m.points.length === (m.mode === "distance" ? 2 : 3)) {
        const r = measurePoints(m.points, m.mode);
        m.result = m.mode === "distance" ? `\u8DDD\u96E2 ${r.distance.toFixed(4)} mm
\u0394X ${r.dx.toFixed(4)} mm
\u0394Y ${r.dy.toFixed(4)} mm` : `\u89D2\u5EA6 ${r.angle.toFixed(4)}\xB0`;
      }
    }
    if (m.result) {
      $("measure-result").value = m.result;
      start = null;
      placePopover("measure-popup", screen(p));
    } else $("measure-result").value = m.mode === "edges" ? "2\u672C\u76EE\u306E\u76F4\u7DDA\u3092\u9078\u629E" : `${m.points.length + 1}\u70B9\u76EE\u3092\u6307\u5B9A`;
    draw();
  }
  function refreshFilter() {
    filterMatches = filterSelection(drawing.entities, drawing.layers, selected, { type: $("filter-type").value, layer: $("filter-layer").value, color: $("filter-color").value, lineType: $("filter-line").value, scope: $("filter-scope").value });
    $("filter-count").textContent = `\u4E00\u81F4\uFF1A${filterMatches.size} \u8981\u7D20\uFF08\u30D6\u30ED\u30C3\u30AF\u5168\u4F53\u3092\u542B\u3080\uFF09`;
  }
  function openFilter() {
    setTool("select");
    const options = (values) => '<option value="">\u3059\u3079\u3066</option>' + values.map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("");
    $("filter-type").innerHTML = options([...new Set(drawing.entities.map((e) => e.type))].map((t) => [t, names2[t] || t]));
    $("filter-layer").innerHTML = options(userLayers(drawing.layers).map((l) => [l.id, l.name]));
    $("filter-color").innerHTML = options([...new Set(drawing.entities.map((e) => layerFor(e, drawing.layers).color))].map((c) => [c, appearanceColors[c] || c]));
    for (const id of ["filter-type", "filter-layer", "filter-color", "filter-line"]) $(id).value = "";
    $("filter-scope").value = "all";
    $("filter-action").value = "replace";
    refreshFilter();
    $("filter-dialog").showModal();
  }
  function backupSnapshot() {
    captureTab();
    return documentTabs.map((t) => ({ name: t.name, document: {...documentData(t.drawing.entities, t.drawing.blocks, t.drawing.layers, t.drawing.paper),palette:t.drawing.palette}, currentLayer: t.drawing.currentLayer, creationAppearance: t.drawing.creationAppearance || {}, view: t.view, paperViewActive: t.paperViewActive }));
  }
  function saveBackup() {
    if (!backupStore) return;
    try {
      backupStore.save(backupSnapshot(), documentTabs.findIndex((t) => t.id === activeTabId));
    } catch (e) {
      status("\u81EA\u52D5\u4FDD\u5B58\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message);
      $("backup-error").textContent = e.message;
    }
  }
  function showBackup() {
    try {
      if (!backupStore) backupStore = new BackupStore(durableStorage);
      const data = backupStore.read();
      $("backup-enabled").checked = backupStore.enabled;
      $("backup-info").textContent = data ? new Date(data.time).toLocaleString() + " / " + data.tabs.map((t) => t.name || "\u7121\u984C").join("\u3001") + (backupStore.paused ? "\n\u524D\u56DE\u30C7\u30FC\u30BF\u3092\u4FDD\u8B77\u4E2D\u3002\u5FA9\u5143\u3001\u307E\u305F\u306F\u73FE\u5728\u306E\u4F5C\u696D\u3067\u66F4\u65B0\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002" : "") : "\u4FDD\u5B58\u3055\u308C\u305F\u5FA9\u5143\u30C7\u30FC\u30BF\u306F\u3042\u308A\u307E\u305B\u3093\u3002";
      $("backup-restore").disabled = !data;
      $("backup-delete").disabled = !data;
      $("backup-error").textContent = "";
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
    $("backup-dialog").showModal();
  }
  function restoreBackup() {
    try {
      const data = backupStore?.read();
      if (!data) return;
      const tabs = data.tabs.map((t) => {
        const loaded = readBlockDocument(t.document), d = new Drawing(loaded.entities, loaded.blocks, loaded.layers, loaded.paper, loaded.palette);
        d.currentLayer = userLayers(d.layers).some((l) => l.id === t.currentLayer) ? t.currentLayer : "standard";
        d.creationAppearance = validateAppearance(t.creationAppearance || {});
        const v = t.view;
        return { id: crypto.randomUUID(), name: typeof t.name === "string" ? t.name.slice(0, 80) : "\u7121\u984C", drawing: d, view: v && [v.x, v.y, v.s].every(Number.isFinite) && v.s > 0 ? { ...v } : { x: 150, y: 350, s: 5 }, paperViewActive: t.paperViewActive !== false, saved: "", savedName: t.name || "\u7121\u984C" };
      });
      captureTab();
      const empty = documentTabs.length === 1 && !drawing.entities.length && !tabDirty(documentTabs[0]);
      documentTabs = empty ? tabs : [...documentTabs, ...tabs];
      const target = tabs[Math.min(tabs.length - 1, Math.max(0, Number.isInteger(data.active) ? data.active : 0))];
      activeTabId = "";
      tabStructure = "";
      switchDocument(target.id, { capture: false });
      backupStore.resume();
      $("backup-dialog").close();
      $("backup-error").textContent = "";
      status("\u524D\u56DE\u306E\u56F3\u9762\u3092\u5FA9\u5143\u3057\u307E\u3057\u305F\u3002\u56F3\u9762\u30D5\u30A1\u30A4\u30EB\u306B\u3082\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  }
  $("numeric-popup").onsubmit = submitNumeric;
  $("numeric-popup").addEventListener("input", refreshNumeric);
  $("numeric-popup").addEventListener("change", refreshNumeric);
  $("numeric-close").onclick = () => {
    setTool("select");
    canvas.focus();
  };
  $("numeric-reference").onclick = () => {
    closeNumeric();
    affineState.reference = [];
    status("\u57FA\u6E96\u70B9\u304B\u3089\u898B\u305F\u73FE\u5728\u306E\u65B9\u5411\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    canvas.focus();
  };
  $("measure-mode").onchange = resetMeasure;
  $("measure-reset").onclick = resetMeasure;
  $("measure-close").onclick = () => setTool("select");
  $("measure-copy").onclick = async () => {
    const t = $("measure-result");
    t.focus();
    t.select();
    try {
      if (!navigator.clipboard) throw Error();
      await navigator.clipboard.writeText(t.value);
      status("\u8A08\u6E2C\u7D50\u679C\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F");
    } catch {
      status("\u7D50\u679C\u3092\u9078\u629E\u3057\u307E\u3057\u305F\u3002Ctrl+C\u3067\u30B3\u30D4\u30FC\u3067\u304D\u307E\u3059\u3002");
    }
  };
  $("filter-open").onclick = openFilter;
  $("filter-close").onclick = () => $("filter-dialog").close();
  $("filter-form").addEventListener("change", refreshFilter);
  $("filter-form").onsubmit = (e) => {
    e.preventDefault();
    refreshFilter();
    selected = combineSelection(selected, filterMatches, $("filter-action").value);
    $("filter-dialog").close();
    panel();
    update();
  };
  $("backup-open").onclick = showBackup;
  $("backup-close").onclick = () => $("backup-dialog").close();
  $("backup-new").onclick = () => {
    if (backupStore?.expected) backupStore.paused = true;
    $("backup-dialog").close();
    status("\u524D\u56DE\u30C7\u30FC\u30BF\u3092\u4FDD\u6301\u3057\u3066\u7D9A\u3051\u307E\u3059\u3002\u81EA\u52D5\u4FDD\u5B58\u306E\u518D\u958B\u306F\u300C\u8A2D\u5B9A \u2192 \u81EA\u52D5\u5FA9\u5143\u300D\u304B\u3089\u9078\u3079\u307E\u3059\u3002");
  };
  $("backup-restore").onclick = restoreBackup;
  $("backup-enabled").onchange = () => {
    try {
      backupStore?.setEnabled($("backup-enabled").checked);
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  $("backup-resume").onclick = () => {
    try {
      if (backupStore?.read() && !confirm("\u524D\u56DE\u306E\u30D0\u30C3\u30AF\u30A2\u30C3\u30D7\u3092\u73FE\u5728\u306E\u4F5C\u696D\u5185\u5BB9\u3067\u66F4\u65B0\u3057\u307E\u3059\u3002\u3088\u308D\u3057\u3044\u3067\u3059\u304B\uFF1F")) return;
      backupStore.resume();
      backupStore.setEnabled(true);
      saveBackup();
      showBackup();
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  $("backup-delete").onclick = () => {
    if (confirm("\u4FDD\u5B58\u3055\u308C\u3066\u3044\u308B\u5FA9\u5143\u30C7\u30FC\u30BF\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F \u73FE\u5728\u306E\u56F3\u9762\u306F\u6B8B\u308A\u307E\u3059\u3002")) try {
      backupStore.remove();
      showBackup();
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  try {
    backupStore = new BackupStore(durableStorage);
    if (backupStore.expected) showBackup();
    else backupStore.lastContent = JSON.stringify({ tabs: backupSnapshot(), active: documentTabs.findIndex((t) => t.id === activeTabId) });
  } catch (e) {
    status("\u81EA\u52D5\u5FA9\u5143\u3092\u5229\u7528\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message);
  }
  if (typeof setInterval === "function") setInterval(saveBackup, 3e4);
  window.addEventListener("pagehide", saveBackup);
  function beginSelectionDrag(pixel, event) {
    if (event.shiftKey) return false;
    const p = world(pixel),handle=selectionHandleAt(pixel),id=handle?.id||pick(p);
    if (!id) return false;
    if (!selected.has(id)) selected = blockSelection(drawing.entities, /* @__PURE__ */ new Set([id]));
    panel();
    update();
    try {
      requireLayerSelection();
    } catch (e) {
      status(e.message);
      return true;
    }
    const ids = new Set(selected), own = drawing.entities.filter((e) => ids.has(e.id)), anchor = handle?.point||aidAnchors(own).filter((a) => distance(a.point, p) < 10 / view.s).sort((a, b) => distance(a.point, p) - distance(b.point, p))[0]?.point || p;
    const others = sceneEntities().filter((e) => !ids.has(e.id));
    selectionDrag = { pixel: { ...pixel }, down: p, anchor: { ...anchor }, ids, source: drawing.entities, others, anchors: aidAnchors(others.filter(isGeometry)), active: false, preview: null };
    canvas.setPointerCapture(event.pointerId);
    return true;
  }
  function moveSelectionDrag(pixel) {
    const st = selectionDrag;
    if (!st) return;
    if (!st.active && distance(pixel, st.pixel) < 4) return;
    st.active = true;
    if (st.source !== drawing.entities) {
      selectionDrag = null;
      clearAid();
      draw();
      return;
    }
    const p = world(pixel), raw = { x: st.anchor.x + p.x - st.down.x, y: st.anchor.y + p.y - st.down.y }, settings = aidSettings();
    aidResult = resolveAid({ entities: st.others.filter(isGeometry), p: raw, start: st.anchor, tool: "move", scale: view.s, settings, anchors: st.anchors, constructionPoints: settings.intersection ? constructionSnaps(st.others, raw, 10 / view.s) : [] });
    snapPoint = aidResult.kind ? aidResult.point : null;
    pointer = aidResult.point;
    st.dx = pointer.x - st.anchor.x;
    st.dy = pointer.y - st.anchor.y;
    st.preview = transformSelection(st.source, st.ids, st.dx, st.dy);
    status(`\u79FB\u52D5 \u0394X ${round(st.dx)} / \u0394Y ${round(st.dy)} mm \xB7 \u96E2\u3057\u3066\u78BA\u5B9A \xB7 Esc\u53D6\u6D88`);
    draw();
  }
  function finishSelectionDrag(pixel) {
    moveSelectionDrag(pixel);snapOnce42=null;
    const st = selectionDrag;
    selectionDrag = null;
    try {
      if (st?.active && st.preview && Math.hypot(st.dx, st.dy) > 1e-8) {
        commit(st.preview.entities, "\u30C9\u30E9\u30C3\u30B0\u3067\u79FB\u52D5\u3057\u307E\u3057\u305F");
        selected = st.preview.ids;
      }
    } catch (e) {
      status(e.message);
    }
    clearAid();
    panel();
    update();
  }
  function layerStateIcon(state) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/>' + (state === "hidden" ? '<path d="M3 3l18 18"/>' : state === "dimmed" ? '<path d="M12 8a4 4 0 0 0 0 8Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="4"/>' : '<circle cx="12" cy="12" r="3"/>') + "</svg>";
  }
  function layerLockIcon(locked) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="' + (locked ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0") + '"/><path d="M12 14v3"/></svg>';
  }
  function renderLayerWidget() {
    const row = (l) => {
      const state = layerDisplayState(l), label = { visible: "\u901A\u5E38\u8868\u793A", dimmed: "\u534A\u900F\u660E\u8868\u793A", hidden: "\u975E\u8868\u793A" }[state], id = esc(l.id), name = esc(l.name);
      return `<div class="floating-layer-row ${state} ${l.id === currentUserLayer() ? "current" : ""}"><span title="${name}">${name}</span><button type="button" data-floating-layer="${id}" data-action="display" title="${name}\uFF1A${label}\u3002\u30AF\u30EA\u30C3\u30AF\u3067\u901A\u5E38\u2192\u534A\u900F\u660E\u2192\u975E\u8868\u793A" aria-label="${name}\uFF1A${label}\u3002\u8868\u793A\u72B6\u614B\u3092\u5207\u308A\u66FF\u3048\u308B">${layerStateIcon(state)}</button><button type="button" data-floating-layer="${id}" data-action="lock" class="${l.locked ? "locked" : ""}" aria-pressed="${l.locked}" title="${name}\uFF1A${l.locked ? "\u30ED\u30C3\u30AF\u89E3\u9664" : "\u30ED\u30C3\u30AF\u3059\u308B"}" aria-label="${name}\uFF1A${l.locked ? "\u30ED\u30C3\u30AF\u89E3\u9664" : "\u30ED\u30C3\u30AF\u3059\u308B"}">${layerLockIcon(l.locked)}</button></div>`;
    };
    $("floating-user-layers").innerHTML = userLayers(drawing.layers).map(row).join("");
    $("floating-feature-layers").innerHTML = drawing.layers.filter((l) => l.kind !== "user").map(row).join("");
    positionLayerWidget();
  }
  function cycleDisplay(id) {
    try {
      const next = validateLayers(drawing.layers.map((l) => l.id === id ? cycleLayerDisplay(l) : l));
      drawing.commit(drawing.entities, drawing.blocks, next);
      anchorSource = null;
      clearAid();
      update();
      status("\u30EC\u30A4\u30E4\u30FC\u306E\u8868\u793A\u72B6\u614B\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
    } catch (e) {
      status(e.message);
    }
  }
  function positionLayerWidget() {
    const f = $("floating-layers");
    if (!w || !h) return;
    const width2 = f.offsetWidth || 212, height = f.offsetHeight || 90;
    // Default sits below the (minimised) snap-settings bar, which occupies the same top-right corner.
    const p = layerWidgetPosition || { x: w - width2 - 16, y: 56 };
    f.style.left = Math.max(4, Math.min(Math.max(4, w - width2 - 4), p.x)) + "px";
    f.style.top = Math.max(4, Math.min(Math.max(4, h - height - 4), p.y)) + "px";
  }
  function saveLayerWidgetPosition() {
    try {
      localStorage.setItem("atelier-layer-widget-position-v1", JSON.stringify(layerWidgetPosition));
    } catch {
    }
  }
  function openBlockRename(def, scope) {
    blockEditTarget = { id: def.id, scope };
    $("block-edit-name").value = def.name;
    $("block-edit-reading").value = def.reading || "";
    $("block-edit-error").textContent = "";
    $("block-edit-dialog").showModal();
    $("block-edit-name").focus();
  }
  $("block-search").oninput = renderBlockLibrary;
  $("block-sort").onchange = renderBlockLibrary;
  $("block-edit-close").onclick = () => {
    $("block-edit-dialog").close();
    blockEditTarget = null;
  };
  $("block-edit-form").onsubmit = (e) => {
    e.preventDefault();
    if (!blockEditTarget) return;
    try {
      const { id, scope } = blockEditTarget, defs = scope === "common" ? blockLibrary : drawing.blocks, updated = validateBlockDefinitions(defs.map((d) => d.id === id ? { ...d, name: $("block-edit-name").value.trim(), reading: $("block-edit-reading").value.trim() } : d));
      if (scope === "common") {
        if (blockLibraryError) throw Error(blockLibraryError);
        blockLibrary = saveBlockLibrary(durableStorage, updated);
      } else commit(drawing.entities, "\u30D6\u30ED\u30C3\u30AF\u306E\u540D\u524D\u30FB\u8AAD\u307F\u3092\u5909\u66F4\u3057\u307E\u3057\u305F", updated);
      $("block-edit-dialog").close();
      blockEditTarget = null;
      renderBlockLibrary();
    } catch (err) {
      $("block-edit-error").textContent = err.message;
    }
  };
  $("floating-layers").onclick = (e) => {
    const b = e.target.closest("[data-floating-layer]");
    if (!b) return;
    const id = b.dataset.floatingLayer, l = drawing.layers.find((l2) => l2.id === id);
    if (!l) return;
    if (b.dataset.action === "display") cycleDisplay(id);
    else setLayerSetting(id, "locked", !l.locked);
  };
  $("floating-layer-features").addEventListener("toggle", positionLayerWidget);
  $("floating-layers-reset").onclick = () => {
    layerWidgetPosition = null;
    saveLayerWidgetPosition();
    positionLayerWidget();
  };
  $("floating-layers-handle").addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const f = $("floating-layers");
    layerWidgetDrag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, left: parseFloat(f.style.left) || 0, top: parseFloat(f.style.top) || 0 };
    $("floating-layers-handle").setPointerCapture(e.pointerId);
  });
  $("floating-layers-handle").addEventListener("pointermove", (e) => {
    const d = layerWidgetDrag;
    if (!d || d.pointerId !== e.pointerId) return;
    layerWidgetPosition = { x: d.left + e.clientX - d.x, y: d.top + e.clientY - d.y };
    positionLayerWidget();
  });
  $("floating-layers-handle").addEventListener("pointerup", () => {
    if (!layerWidgetDrag) return;
    layerWidgetPosition = { x: parseFloat($("floating-layers").style.left) || 0, y: parseFloat($("floating-layers").style.top) || 0 };
    layerWidgetDrag = null;
    saveLayerWidgetPosition();
  });
  $("floating-layers-handle").addEventListener("pointercancel", () => {
    layerWidgetDrag = null;
  });
  try {
    const v = JSON.parse(localStorage.getItem("atelier-layer-widget-position-v1") || "null");
    if (v && Number.isFinite(v.x) && Number.isFinite(v.y)) layerWidgetPosition = v;
  } catch {
  }
  renderLayerWidget();
  function copySelection(cut = false) {
    const clip = captureClipboard(drawing, selected);
    if (cut) {
      const ids = new Set(clip.entities.map((e) => e.id));
      commit(drawing.entities.filter((e) => !ids.has(e.id)), "\u5207\u308A\u53D6\u308A\u307E\u3057\u305F");
      selected.clear();
    }
    cadClipboard = clip;
    status(clip.entities.length + " \u8981\u7D20\u3092" + (cut ? "\u5207\u308A\u53D6\u308A" : "\u30B3\u30D4\u30FC") + "\u307E\u3057\u305F\u3002\u5225\u306E\u56F3\u9762\u30BF\u30D6\u3067\u3082Ctrl\uFF0BV\u3067\u8CBC\u308A\u4ED8\u3051\u3067\u304D\u307E\u3059\u3002");
    panel();
    update();
  }
  function beginPaste() {
    const prepared = prepareClipboardPaste(cadClipboard, drawing);
    setTool("paste");
    selected.clear();
    pasteState = prepared;
    pointer = world({ x: w / 2, y: h / 2 });
    panel();
    update();
  }
  function finishPaste(p) {
    const state = pasteState, es = placeClipboardPaste(state, p);
    assertLayerCreation(es, state.layers);
    readBlockDocument(documentData([...drawing.entities, ...es], state.blocks, state.layers, drawing.paper));
    drawing.commit([...drawing.entities, ...es], state.blocks, state.layers);
    anchorSource = null;
    setTool("select");
    selected = new Set(es.map((e) => e.id));
    panel();
    update();
    status("\u8CBC\u308A\u4ED8\u3051\u307E\u3057\u305F\uFF08Ctrl\uFF0BZ\u3067\u5143\u306B\u623B\u3059\uFF09");
  }
  function paintClipboardPreview() {
    if (!pasteState || !pointer) return;
    const es = placeClipboardPaste(pasteState, pointer), all = [...drawing.entities, ...es];
    for (const e of es) paint({ ...e, userLayer: "standard" }, uiColor("#66e0c4"), true, all);
  }
  function clipboardKey(e) {
    const editing = ["INPUT", "SELECT", "TEXTAREA"].includes(e.target?.tagName) || e.target?.isContentEditable;
    if (editing || e.isComposing) return false;
    if (["output-dialog", "about-dialog", "block-edit-dialog", "filter-dialog", "backup-dialog", "dxf-dialog", "close-document-dialog"].some((id) => $(id)?.open)) return false;
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;
    const k = e.key.toLowerCase();
    if (!["c", "x", "v"].includes(k)) return false;
    e.preventDefault();
    try {
      if (k === "v") beginPaste();
      else copySelection(k === "x");
    } catch (err) {
      status(err.message);
    }
    return true;
  }
  $("menu-print").onclick = () => $("print-drawing").onclick();
  $("menu-dxf").onclick = () => $("export-dxf").onclick();
  $("menu-save").onclick = () => $("save").onclick();
  new ResizeObserver(layoutRibbon).observe($("menu-output"));
  $("fields").addEventListener("click", (e) => {
    if (e.target.id !== "dimension-apply-existing") return;
    safeAction(() => {
      syncDimensionSettings(readForm());
      const changed = drawing.entities.filter((e2) => e2.type === "dimension" && !e2.block && !layerFor(e2, drawing.layers).locked && layerFor(e2, drawing.layers).visible);
      if (!changed.length) {
        status("\u9069\u7528\u3067\u304D\u308B\u5BF8\u6CD5\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u30D6\u30ED\u30C3\u30AF\u5185\u30FB\u975E\u8868\u793A\u30FB\u30ED\u30C3\u30AF\u4E2D\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002");
        return;
      }
      const ids = new Set(changed.map((e2) => e2.id));
      commit(drawing.entities.map((e2) => {
        if (!ids.has(e2.id)) return e2;
        const n2 = { ...e2, ...dimensionSizing(dimDefaults.height, drawing.paper.scale, dimDefaults.paperSized) };
        if (!dimDefaults.paperSized) delete n2.paperScale;
        return n2;
      }), "\u65E2\u5B58\u5BF8\u6CD5\u306E\u6587\u5B57\u30FB\u77E2\u5370\u30B5\u30A4\u30BA\u3092\u66F4\u65B0\u3057\u307E\u3057\u305F\uFF08\u914D\u7F6E\u306F\u7DAD\u6301\uFF09");
      panel();
    });
  });
  function makeSketchEntity(kind,a,b){if(kind!=='centerline')return entity(kind,a,b);const length=distance(a,b),over=centerOverrun/drawing.paper.scale;if(length<1e-8)return entity(kind,a,b);const dx=(b.x-a.x)/length*over,dy=(b.y-a.y)/length*over;return entity(kind,{x:a.x-dx,y:a.y-dy},{x:b.x+dx,y:b.y+dy});}
  function renderRegisteredColors(){const el=$('registered-colors');if(!el)return;el.innerHTML=(drawing.palette||[]).map(c=>`<button type="button" data-saved-color="${c}" style="--swatch:${c}" title="${c} · 適用／右クリックで削除" aria-label="登録色 ${c}"></button>`).join('');}
  function registerDrawingColor(color){color=String(color).toLowerCase();validatePalette([color]);if(drawing.palette.includes(color))return;if(drawing.palette.length>=128)throw Error('登録色は128色までです。');drawing.commit(drawing.entities);drawing.palette.push(color);update();status('図面に色を登録しました。図面ファイルにも保存されます。');}
  function removeDrawingColor(color){drawing.commit(drawing.entities);drawing.palette=drawing.palette.filter(c=>c!==color);update();}
  function selectionHandles(){const es=selectedEntities(),out=[],groups=new Set();for(const e of es){if(e.block){if(groups.has(e.block.id))continue;groups.add(e.block.id);const b=bounds(drawing.entities.filter(q=>q.block?.id===e.block.id));out.push({id:e.id,kind:'base',point:{x:e.block.x,y:e.block.y}});if(b)out.push({id:e.id,kind:'center',point:{x:(b.minX+b.maxX)/2,y:(b.minY+b.maxY)/2}});}else if(['circle','arc','ellipse'].includes(e.type))out.push({id:e.id,kind:'center',point:{x:e.x,y:e.y}});else if(e.type==='line'&&es.length===1)out.push({id:e.id,kind:'endpoint',point:{x:e.x,y:e.y}},{id:e.id,kind:'endpoint',point:{x:e.x2,y:e.y2}});}return out;}
  function selectionHandleAt(pixel){return selectionHandles().filter(h=>distance(screen(h.point),pixel)<9).sort((a,b)=>distance(screen(a.point),pixel)-distance(screen(b.point),pixel))[0];}
  function paintSelectionHandles(){if(tool!=='select'||selectionDrag?.active)return;ctx.save();ctx.strokeStyle='#4479bd';ctx.fillStyle=activeTheme==='paper'?'#fffaf4':'#233246';ctx.lineWidth=1.5;ctx.setLineDash([]);for(const h of selectionHandles()){const p=screen(h.point);ctx.beginPath();if(h.kind==='center'){ctx.arc(p.x,p.y,4,0,Math.PI*2);ctx.fill();ctx.stroke();pathLine({x:p.x-7,y:p.y},{x:p.x+7,y:p.y});pathLine({x:p.x,y:p.y-7},{x:p.x,y:p.y+7});ctx.stroke();}else{ctx.fillRect(p.x-3.5,p.y-3.5,7,7);ctx.strokeRect(p.x-3.5,p.y-3.5,7,7);}}ctx.restore();}
  function beginVertexDrag(p,pointerId){if(tool!=='select'||selected.size!==1)return false;const e=drawing.entities.find(e=>selected.has(e.id));if(!e||e.block||(!e.vertices&&e.type!=='line'))return false;const vertices=e.type==='line'?[{x:e.x,y:e.y},{x:e.x2,y:e.y2}]:e.vertices,index=vertices.findIndex(q=>distance(screen(q),p)<8);if(index<0)return false;try{requireLayerSelection();vertexDrag={original:e,index,preview:null,down:{...p},active:false};canvas.setPointerCapture(pointerId);return true;}catch(err){status(err.message);return true;}}
  function moveVertexDrag(p){if(!vertexDrag)return;if(!vertexDrag.active&&distance(p,vertexDrag.down)<4)return;vertexDrag.active=true;const others=sceneEntities().filter(e=>e.id!==vertexDrag.original.id),settings=aidSettings();aidResult=resolveAid({entities:others.filter(isGeometry),p:world(p),tool:'move',scale:view.s,settings,anchors:aidAnchors(others.filter(isGeometry)),constructionPoints:settings.intersection?constructionSnaps(others,world(p),10/view.s):[]});const q=aidResult.point,e=vertexDrag.original;vertexDrag.preview=e.type==='line'?{...e,...(vertexDrag.index===0?{x:q.x,y:q.y}:{x2:q.x,y2:q.y})}:{...e,vertices:e.vertices.map((v,i)=>i===vertexDrag.index?q:v)};draw();}
  function finishVertexDrag(p){if(!vertexDrag)return;moveVertexDrag(p);const st=vertexDrag;vertexDrag=null;try{if(st.active&&st.preview){const next=st.preview.type==='line'?st.preview:validateExtra(st.preview);if(next.type==='line'&&distance(next,{x:next.x2,y:next.y2})<1e-8)throw Error('長さ0の線分にはできません。');commit(drawing.entities.map(e=>e.id===next.id?next:e),'端点を移動しました');}}catch(e){status(e.message);}clearAid();panel();draw();}
  function beginBlockEdit(){requireLayerSelection();const es=selectedEntities(),groups=new Set(es.map(e=>e.block?.id));if(groups.size!==1||groups.has(undefined))throw Error('編集するブロックを1つ選択してください。');const member=es[0],def=drawing.blocks.find(d=>d.id===member.block.definitionId),ids=blockSelection(drawing.entities,selected),own=drawing.entities.filter(e=>ids.has(e.id)),opened=explodeBlockLevel(own,ids,drawing.blocks),parent=drawing;editStack.push({parent,ids,name:def.name,reading:def.reading||'',base:{x:member.block.x,y:member.block.y},groupId:member.block.id});drawing=new Drawing(opened.entities,opened.blocks,parent.layers,parent.paper,parent.palette);drawing.currentLayer=parent.currentLayer;drawing.creationAppearance={...parent.creationAppearance};selected=new Set();setTool('select');refreshEditBar();status('ブロック編集中：修正後に「編集完了」。内側のブロックも編集できます。');}
  function finishBlockEdit(cancel=false){if(!editStack.length)return;const f=editStack.at(-1);let result,defs;if(!cancel){if(!drawing.entities.length)throw Error('空のブロックにはできません。');result=createBlock(drawing.entities,new Set(drawing.entities.map(e=>e.id)),f.name,f.base,drawing.blocks);const outside=f.parent.entities.filter(e=>!f.ids.has(e.id)),reg=registerBlock(drawing.blocks,{...result.definition,reading:f.reading},outside);defs=reg.blocks;for(const e of result.entities)e.block={...e.block,definitionId:reg.definition.id,id:f.groupId};result.entities=pruneDimensions([...outside,...result.entities]);readBlockDocument(documentData(result.entities,defs,f.parent.layers,f.parent.paper));}const palette=drawing.palette;drawing=f.parent;editStack.pop();setTool('select');if(!cancel){commit(result.entities,'ブロック編集を完了しました',defs);drawing.palette=[...palette];selected=result.ids;}else selected=new Set(f.ids);refreshEditBar();panel();update();status(cancel?'この階層の編集を取り消しました':'編集完了。一覧も更新しました。');}
  function refreshEditBar(){const e=$('block-session');if(!e)return;e.hidden=!editStack.length;$('block-session-path').textContent=editStack.map(x=>x.name).join(' › ');}
  function paintEditBackground(){if(!editStack.length)return;ctx.save();ctx.globalAlpha=.16;for(const f of editStack)for(const e of f.parent.entities.filter(e=>!f.ids.has(e.id)))paint(e,null,false,f.parent.entities);ctx.restore();}
  function beginQuickDraw(){if(!start||!['rect','circle'].includes(tool))return false;const p=pointer||{x:start.x+10,y:start.y+10};quickDraw={kind:tool,base:{...start},sx:p.x<start.x?-1:1,sy:p.y<start.y?-1:1};$('quick-draw').hidden=false;$('quick-width-label').textContent=tool==='circle'?'φ':'幅';$('quick-height-wrap').hidden=tool==='circle';$('quick-width').value=String(round(tool==='circle'?distance(start,p)*2:Math.abs(p.x-start.x))||10);$('quick-height').value=String(round(Math.abs(p.y-start.y))||10);$('quick-error').textContent='';placePopover('quick-draw',lastPixel||screen(start));$('quick-width').focus();$('quick-width').select();draw();return true;}
  function quickDrawEntity(){if(!quickDraw)return null;const a=Number($('quick-width').value),b=Number($('quick-height').value);if(!(a>0)||a>1e7||quickDraw.kind==='rect'&&(!(b>0)||b>1e7))throw Error('0より大きい寸法を入力してください。');const q=quickDraw;return q.kind==='circle'?entity('circle',q.base,{x:q.base.x+a/2,y:q.base.y}):entity('rect',q.base,{x:q.base.x+q.sx*a,y:q.base.y+q.sy*b});}
  function submitQuickDraw(event){event?.preventDefault();try{const e=quickDrawEntity();if(!e)return;assertLayerCreation([{...e,userLayer:currentUserLayer()}],drawing.layers);addEntity(e);quickDraw=null;$('quick-draw').hidden=true;start=null;pointer=null;clearAid();panel();draw();canvas.focus();status('指定寸法で作成しました。');}catch(e){$('quick-error').textContent=e.message;}}
  function paintQuickDraw(){if(!quickDraw)return;try{paint(quickDrawEntity(),uiColor('#ffc873'),true);}catch{}}
  function productivityKey(e){if(e.isComposing)return false;if(document.querySelector?.('dialog[open]'))return false;if(quickDraw){if(e.key==='Escape'){e.preventDefault();quickDraw=null;$('quick-draw').hidden=true;canvas.focus();draw();return true;}if(e.key==='Tab'){e.preventDefault();const el=quickDraw.kind==='circle'||document.activeElement?.id==='quick-height'?$('quick-width'):$('quick-height');el.focus();el.select();return true;}if(e.key==='Enter'){e.preventDefault();submitQuickDraw();return true;}return false;}if(e.key==='Tab'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(e.target?.tagName)&&start&&['rect','circle'].includes(tool)){e.preventDefault();return beginQuickDraw();}if(e.key!=='Escape')return false;if(productUI?.closeBlock47()){e.preventDefault();canvas.focus();return true;}if(tool!=='select'||selectionDrag||vertexDrag||dimensionDrag||stretch||numericState){selectionDrag=null;vertexDrag=null;setTool('select');canvas.focus();draw();e.preventDefault();return true;}if(productUI?.closeUnpinned()){e.preventDefault();canvas.focus();return true;}if(productUI?.anyPinned()){selected.clear();clearAid();panel();update();e.preventDefault();return true;}return false;}
  function installProductivity(){
    if(!document.createElement)return;
    $('quick-draw').onsubmit=submitQuickDraw;for(const id of ['quick-width','quick-height'])$(id).addEventListener('input',()=>{try{quickDrawEntity();$('quick-error').textContent='';}catch(e){$('quick-error').textContent=e.message;}draw();});
    $('register-color').onclick=()=>safeAction(()=>registerDrawingColor($('object-color-picker').value));$('registered-colors').onclick=e=>{const c=e.target.dataset.savedColor;if(c)setObjectAppearance('color',c);};$('registered-colors').oncontextmenu=e=>{const c=e.target.dataset.savedColor;if(c){e.preventDefault();removeDrawingColor(c);}};
    $('block-session-open').onclick=()=>safeAction(beginBlockEdit);$('block-session-done').onclick=()=>safeAction(()=>finishBlockEdit());$('block-session-cancel').onclick=()=>safeAction(()=>finishBlockEdit(true));
    $('geometry').addEventListener('input',e=>{if(e.target.name==='centerOverrun'){const n=Number(e.target.value);if(Number.isFinite(n)&&n>=0&&n<=100){centerOverrun=n;draw();}else status('はみ出し量は0〜100 mmで指定してください。');}});
    window.addEventListener('keydown',e=>{const pl=document.getElementById('palette60');if(pl&&!pl.hidden)return;if(productivityKey(e))e.stopImmediatePropagation();},true);
    const storeKey='atelier-ui-v041';let prefs={pins:{},positions:{},favorites:[]};try{const p=JSON.parse(localStorage.getItem(storeKey));if(p)prefs={pins:p.pins||{},positions:p.positions||{},favorites:Array.isArray(p.favorites)?p.favorites:[]};}catch{}
    const save=()=>{try{localStorage.setItem(storeKey,JSON.stringify(prefs));}catch{status('表示設定を保存できません。ブラウザの保存容量を確認してください。');}};
    const panelNames={'bom-panel42':'部品表','snap-once42':'一時スナップ','properties':'作図・プロパティ','aid-settings':'スナップ設定','block-panel':'ブロック一覧','layer-panel':'レイヤー','paper-dialog':'用紙・図枠','numeric-popup':'数値入力','measure-popup':'計測','sketch-options':'作図オプション','stretch-popup':'ストレッチ','leader-popup':'注記','dimension-size':'寸法の文字','repeat-panel':'ミラー・パターン','scale-popup':'縮尺','quick-draw':'数値作図','output-dialog':'出力','filter-dialog':'選択フィルター','about-dialog':'ATELIER','backup-dialog':'自動復元','block-edit-dialog':'ブロック名'};
    const closeIds={'bom-panel42':'bom-close42','snap-once42':'snap-once-close42','properties':'close-properties','aid-settings':'close-aids','block-panel':'block-close','layer-panel':'close-layers','paper-dialog':'paper-close','numeric-popup':'numeric-close','measure-popup':'measure-close','sketch-options':'sketch-options-close','stretch-popup':'stretch-input-cancel','leader-popup':'leader-cancel','dimension-size':'dimension-size-close','repeat-panel':'repeat-cancel','scale-popup':'quick-scale-cancel','output-dialog':'output-close','filter-dialog':'filter-close','about-dialog':'about-close','backup-dialog':'backup-close','block-edit-dialog':'block-edit-close'};
    const panes=new Map(),forced=new Set();let z=80;
    function visible(el){return el.tagName==='DIALOG'?el.open:!el.hidden;}
    function pin(id){return !!prefs.pins[id]&&!forced.has(id);}
    function clamp(id){const pos=prefs.positions[id],el=$(id);if(!pos||!el)return false;const r=el.getBoundingClientRect(),width=r.width||el.offsetWidth||230,height=r.height||el.offsetHeight||80;pos.x=Math.max(6,Math.min(window.innerWidth-width-6,pos.x));pos.y=Math.max(6,Math.min(window.innerHeight-height-6,pos.y));for(const [k,v]of Object.entries({position:'fixed',left:pos.x+'px',top:pos.y+'px',right:'auto',bottom:'auto',margin:'0',transform:'none'}))if(el.style[k]!==v)el.style[k]=v;return true;}
    function idle(id){return id==='numeric-popup'?!numericState:id==='measure-popup'?!measureState:id==='sketch-options'?!sketchTools.includes(tool):id==='stretch-popup'?!stretch||stretch.phase!=='input':id==='leader-popup'?!leaderState||leaderState.phase!=='input':id==='dimension-size'?!dimEditId:id==='repeat-panel'?!repeat:id==='quick-draw'?!quickDraw:false;}
    function refreshPane(id){const p=panes.get(id);if(!p)return;p.el.classList.toggle('pane-idle',idle(id));p.pin.setAttribute('aria-pressed',String(!!prefs.pins[id]));p.pin.title=prefs.pins[id]?'ピン止め解除：Escで閉じる':'ピン止め：Escでも残す';if(visible(p.el)){p.shown=true;clamp(id);}}
    function closePane(id){const p=panes.get(id);if(!p)return;forced.add(id);p.shown=false;if(id==='quick-draw'){quickDraw=null;draw();}else if(closeIds[id])$(closeIds[id])?.click();if(p.el.tagName==='DIALOG')p.el.close();else p.el.hidden=true;forced.delete(id);canvas.focus();}
    for(const [id,title]of Object.entries(panelNames)){const el=$(id);if(!el)continue;el.classList.add('managed-pane');const grip=document.createElement('div');grip.className='pane-grip';grip.innerHTML=`<span class="pane-drag-mark" aria-hidden="true">⠿</span><span class="pane-caption"></span><button type="button" class="pane-pin" aria-label="${title}をピン止め"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m7 2 6 0-1 5 3 4H5l3-4zM10 11v7"/></svg></button><button type="button" class="pane-close" aria-label="${title}を閉じる">×</button>`;grip.querySelector('.pane-caption').textContent=title;el.prepend(grip);const note=document.createElement('small');note.className='pane-idle-note';note.textContent='操作を選択すると入力できます';el.append(note);const pinButton=grip.querySelector('.pane-pin'),p={el,grip,pin:pinButton,shown:visible(el)};panes.set(id,p);pinButton.onclick=()=>{prefs.pins[id]=!prefs.pins[id];p.shown=visible(el);refreshPane(id);save();};grip.querySelector('.pane-close').onclick=()=>closePane(id);let drag=null;
      grip.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button'))return;e.preventDefault();const r=el.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,left:r.left,top:r.top};el.style.width=r.width+'px';el.style.zIndex=String(++z);grip.setPointerCapture(e.pointerId);});grip.addEventListener('pointermove',e=>{if(!drag)return;prefs.positions[id]={x:drag.left+e.clientX-drag.x,y:drag.top+e.clientY-drag.y};clamp(id);});grip.addEventListener('pointerup',()=>{if(drag){drag=null;save();}});grip.addEventListener('pointercancel',()=>{drag=null;});grip.ondblclick=e=>{if(e.target.closest('button'))return;delete prefs.positions[id];el.removeAttribute('style');save();};
      el.addEventListener('cancel',e=>{if(pin(id)){e.preventDefault();}else p.shown=false;});
      new MutationObserver(()=>{if(el.hidden&&p.shown&&pin(id)&&el.tagName!=='DIALOG'){el.hidden=false;}else if(el.hidden&&!pin(id))p.shown=false;refreshPane(id);}).observe(el,{attributes:true,attributeFilter:['hidden','open']});
      const originalClose=$(closeIds[id]);if(originalClose){originalClose.classList.add('original-pane-close');originalClose.addEventListener('click',()=>{forced.add(id);p.shown=false;queueMicrotask(()=>{el.hidden=true;forced.delete(id);});},true);}
      refreshPane(id);
    }
    const api={pinned:pin,placeSaved:clamp,held:()=>[...panes].filter(([id,p])=>pin(id)&&visible(p.el)).map(([id])=>id),restore:ids=>{for(const id of ids){const p=panes.get(id);if(!forced.has(id)&&p.el.tagName!=='DIALOG'){p.el.hidden=false;p.shown=true;refreshPane(id);}}},refresh:()=>{for(const id of panes.keys())refreshPane(id);refreshEditBar();for(const b of $('favorite-buttons').children){const src=originals.get(b.dataset.favorite);if(src){b.disabled=src.disabled;b.classList.toggle('active',src.classList.contains('active'));b.setAttribute('aria-pressed',src.getAttribute('aria-pressed')||'false');}}},closeBlock47:()=>{const p=panes.get('block-panel');if(p&&visible(p.el)){closePane('block-panel');return true;}return false;},closeUnpinned:()=>{let closed=false;for(const [id,p]of panes)if(id!=='aid-settings'&&visible(p.el)&&!pin(id)){closePane(id);closed=true;}return closed;},anyPinned:()=>[...panes].some(([id,p])=>pin(id)&&visible(p.el))};
    window.addEventListener('resize',()=>{for(const id of panes.keys())clamp(id);});
    // Favorite commands reuse the original button actions and stay in one personal order.
    const originals=new Map();document.querySelectorAll('.ribbon .tool-tile').forEach(b=>{if(b.closest('#menu-favorites'))return;const key=b.dataset.tool?'tool:'+b.dataset.tool:'id:'+b.id;if(key==='id:')return;originals.set(key,b);b.addEventListener('contextmenu',e=>{e.preventDefault();showFavoriteMenu(e,key,false);});});
    const menu=$('favorite-context');let dragKey=null;function renderFavorites(){const box=$('favorite-buttons');box.replaceChildren();prefs.favorites=prefs.favorites.filter(k=>originals.has(k));for(const key of prefs.favorites){const src=originals.get(key),b=src.cloneNode(true);b.removeAttribute('id');b.removeAttribute('data-tool');b.dataset.favorite=key;b.draggable=true;b.onclick=()=>{if(!src.disabled)src.click();};b.addEventListener('contextmenu',e=>{e.preventDefault();showFavoriteMenu(e,key,true);});b.addEventListener('dragstart',e=>{dragKey=key;e.dataTransfer.setData('text/plain',key);});b.addEventListener('dragover',e=>e.preventDefault());b.addEventListener('drop',e=>{e.preventDefault();if(!dragKey||dragKey===key)return;const list=prefs.favorites.filter(x=>x!==dragKey);list.splice(list.indexOf(key),0,dragKey);prefs.favorites=list;dragKey=null;save();renderFavorites();});box.append(b);} $('favorite-empty').hidden=!!prefs.favorites.length;layoutRibbon();}
    function showFavoriteMenu(e,key,remove){menu.replaceChildren();const button=document.createElement('button');button.type='button';button.textContent=remove?'お気に入りから削除':prefs.favorites.includes(key)?'登録済み':'お気に入りに追加';button.disabled=!remove&&prefs.favorites.includes(key);button.onclick=()=>{prefs.favorites=remove?prefs.favorites.filter(x=>x!==key):[...prefs.favorites,key];save();renderFavorites();menu.hidden=true;};menu.append(button);menu.hidden=false;menu.style.left=Math.max(4,Math.min(innerWidth-185,e.clientX))+'px';menu.style.top=Math.max(4,Math.min(innerHeight-42,e.clientY))+'px';}
    document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.hidden=true;});renderFavorites();
    let hoverTimer=null;const hint=$('block-hover');canvas.addEventListener('pointermove',e=>{clearTimeout(hoverTimer);hint.hidden=true;if(e.buttons||tool!=='select')return;const pixel=pos(e),id=selectionHandleAt(pixel)?.id||pick(world(pixel)),obj=drawing.entities.find(x=>x.id===id);if(!obj?.block)return;const name=drawing.blocks.find(d=>d.id===obj.block.definitionId)?.name;if(!name)return;hoverTimer=setTimeout(()=>{hint.textContent=name;hint.style.left=Math.min(innerWidth-180,e.clientX+14)+'px';hint.style.top=Math.min(innerHeight-35,e.clientY+17)+'px';hint.hidden=false;},350);});canvas.addEventListener('pointerleave',()=>{clearTimeout(hoverTimer);hint.hidden=true;});canvas.addEventListener('pointerdown',()=>{clearTimeout(hoverTimer);hint.hidden=true;});
    // UI commands that change the document cannot interrupt a block edit transaction.
    document.addEventListener('click',e=>{if(!editStack.length)return;const b=e.target.closest('button');if(!b)return;if(['new','new-document','open','import-dxf','save','export-dxf','print','print-drawing','layout-print','backup-open'].includes(b.id)||b.dataset.document||b.dataset.closeDocument||b.closest('#menu-output')){e.preventDefault();e.stopImmediatePropagation();status('ブロック編集を完了または取消してください。');}},true);
    return api;
  }
  pointDimension47=false;
  installRibbon44();
