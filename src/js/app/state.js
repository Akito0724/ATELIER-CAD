  // .sites-checkout/dist/app.mjs
  var $ = (id) => document.getElementById(id);
  var canvas = $("canvas");
  var ctx = canvas.getContext("2d");
  var selectionDrag = null;
  var blockEditTarget = null;
  var blockThumbnailCache = /* @__PURE__ */ new Map();
  var numericState = null;
  var affineState = null;
  var measureState = null;
  var backupStore = null;
  var DURABLE_KEYS = ["atelier-cad-recovery-v1", "atelier-cad-recovery-pending", "atelier-cad-backup-enabled", "atelier-cad-block-library-v1"];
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
  // Screen colours: drawings store the original (dark-theme) palette; each theme maps it for display.
  // Print, PDF, SVG and DXF output keep using themeColor(color, "paper").
  var screenInk={paper:{"#090e17":"#e9e6df","#17212e":"#ffffff","#17232f":"#ffffff","#1d2734":"#ece9e2","#354454":"#d6d1c8","#506577":"#bdb6ab","#5e7288":"#8a8f98","#66e0c4":"#c2410c","#66e0c418":"#c2410c1c","#6ce0c6":"#c2410c","#79968f":"#7c8a86","#7ca9b8":"#4a7a8c","#816b42":"#a16207","#8c9cac":"#9aa0a8","#93a5b8":"#6b7078","#ad6e76":"#b4646e","#b6c9d8":"#4b5058","#c2cbd5":"#565b63","#e0e7ef":"#2a2d33","#ff7d89":"#b42318","#ffaaaa":"#c24a4a","#ffc873":"#d97706","#ffc87315":"#d9770618","#ffd997":"#92400e","#d6e3ee":"#22252a","#eac48d":"#1d4ed8","#8997aa":"#8a8f98","#d68888":"#c0626c"},
  dark:{"#090e17":"#0a0e12","#17212e":"#11171e","#17232f":"#11171e","#1d2734":"#1a222c","#354454":"#2a3441","#506577":"#3a4656","#66e0c4":"#4ea8ff","#66e0c418":"#4ea8ff22","#6ce0c6":"#4ea8ff","#e0e7ef":"#e6edf3","#d6e3ee":"#dce4ec","#ff7d89":"#ff8a80"}};
  var uiColor = (color) => { const m = screenInk[activeTheme] || {}, k = color && String(color).toLowerCase(); return k && m[k] || color; };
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
  var names2 = { "print-window":"印刷範囲",balloon:"バルーン",basecopy:"基準点コピー","bom-place":"部品表配置", paste: "\u8CBC\u308A\u4ED8\u3051", centerline: "\u4E2D\u5FC3\u7DDA", construction: "\u88DC\u52A9\u7DDA", rotate: "\u56DE\u8EE2", scale: "\u62E1\u5927\u7E2E\u5C0F", measure: "\u8A08\u6E2C", polyline: "\u30DD\u30EA\u30E9\u30A4\u30F3", point: "\u70B9", ellipse: "\u6955\u5186", polygon: "\u30DD\u30EA\u30B4\u30F3", spline: "\u30B9\u30D7\u30E9\u30A4\u30F3", hatch: "\u30CF\u30C3\u30C1\u30F3\u30B0", chamfer: "\u9762\u53D6\u308A", fillet: "\u30D5\u30A3\u30EC\u30C3\u30C8", "paper-position": "\u7528\u7D19\u4F4D\u7F6E", "block-create": "\u30D6\u30ED\u30C3\u30AF\u4F5C\u6210", "block-insert": "\u30D6\u30ED\u30C3\u30AF\u914D\u7F6E", extend: "\u5EF6\u9577", leader: "\u6CE8\u8A18", "guide-horizontal": "\u6C34\u5E73\u88DC\u52A9\u7DDA", "guide-vertical": "\u5782\u76F4\u88DC\u52A9\u7DDA", "guide-angle": "\u89D2\u5EA6\u88DC\u52A9\u7DDA", centermark: "\u4E2D\u5FC3\u30DE\u30FC\u30AF", mirror: "\u30DF\u30E9\u30FC", rectpattern: "\u77E9\u5F62\u30D1\u30BF\u30FC\u30F3", circlepattern: "\u5186\u5F62\u30D1\u30BF\u30FC\u30F3", stretch: "\u30B9\u30C8\u30EC\u30C3\u30C1", select: "\u9078\u629E", line: "\u7DDA\u5206", rect: "\u9577\u65B9\u5F62", circle: "\u5186", move: "\u79FB\u52D5", copy: "\u8907\u5199", offset: "\u30AA\u30D5\u30BB\u30C3\u30C8", trim: "\u30C8\u30EA\u30E0", arc: "\u5186\u5F27", text: "\u6587\u5B57", dimension: "\u30B9\u30DE\u30FC\u30C8\u5BF8\u6CD5", chaindimension: "\u9023\u7D9A\u5BF8\u6CD5" };
  var world = (p) => ({ x: (p.x - view.x) / view.s, y: (view.y - p.y) / view.s });
  var screen = (p) => ({ x: p.x * view.s + view.x, y: view.y - p.y * view.s });
  var status = (t) => $("status").textContent = t;
  var round = (n2) => Number(n2.toFixed(4));
  var sketchTools = ["polyline", "arc", "point", "ellipse", "polygon", "spline", "hatch", "chamfer", "fillet"];
  var sketchState = { points: [], edges: [] };
  var vertexDrag = null;
  var hatchCache = null;
  var sketchSettings = { arcMode: "three", direction: "ccw", sides: 6, polygonMode: "inscribed", pattern: "lines", angle: 45, spacing: 3, radius: 3, chamferMode: "equal", d1: 2, d2: 2 };
