  // .sites-checkout/dist/native-file.mjs
  var object = (v) => v && typeof v === "object" && !Array.isArray(v);
  var num = (v, min, max) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
  function validateWorkspace(input = {}) {
    if (!object(input)) throw Error("\u4F5C\u696D\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const out = {};
    if (input.view !== void 0) {
      const v = input.view;
      if (!object(v) || !num(v.x, -1e12, 1e12) || !num(v.y, -1e12, 1e12) || !num(v.s, 1e-9, 1e9)) throw Error("\u8868\u793A\u4F4D\u7F6E\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      out.view = { x: v.x, y: v.y, s: v.s };
      if (num(v.width, 0, 1e5) && num(v.height, 0, 1e5)) Object.assign(out.view, { width: v.width, height: v.height });
    }
    if (input.paperViewActive !== void 0) {
      if (typeof input.paperViewActive !== "boolean") throw Error("\u7528\u7D19\u8868\u793A\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      out.paperViewActive = input.paperViewActive;
    }
    if (input.currentLayer !== void 0) {
      if (typeof input.currentLayer !== "string" || input.currentLayer.length > 200) throw Error("\u4F5C\u6210\u5148\u30EC\u30A4\u30E4\u30FC\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      out.currentLayer = input.currentLayer;
    }
    if (input.creationAppearance !== void 0) out.creationAppearance = validateAppearance(input.creationAppearance);
    const schemas = {
      snaps: { endpoint: "b", midpoint: "b", center: "b", quadrant: "b", intersection: "b", perpendicular: "b", parallel: "b", tangent: "b", extension: "b", alignment: "b", ortho: "b", angle: "b", grid: "b", angleStep: [0.01, 180], spacing: [1, 5, 10, 25] },
      dimensions: { kind: ["auto", "horizontal", "vertical", "aligned", "diameter", "radius", "angular"], source: ["points", "line"], height: [1e-8, 1e7], precision: [0, 1, 2, 3, 4, 5, 6], paperSized: "b", stackOn: "b", spacing: [1e-8, 1e7] },
      text: { text: "text", height: [1e-8, 1e7], rotation: [-1e7, 1e7], x: [-1e7, 1e7], y: [-1e7, 1e7] },
      sketch: { arcMode: ["three", "center"], direction: ["cw", "ccw"], sides: "sides", polygonMode: ["inscribed", "circumscribed"], pattern: ["lines", "cross", "solid"], angle: [-1e7, 1e7], spacing: [1e-8, 1e7], radius: [1e-8, 1e7], chamferMode: ["equal", "two"], d1: [1e-8, 1e7], d2: [1e-8, 1e7] }
    };
    for (const [group, schema] of Object.entries(schemas)) {
      if (input[group] === void 0) continue;
      if (!object(input[group])) throw Error("\u4F5C\u56F3\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      const dest = {};
      for (const [key, rule] of Object.entries(schema)) {
        const v = input[group][key];
        if (v === void 0) continue;
        const valid = rule === "b" ? typeof v === "boolean" : rule === "text" ? typeof v === "string" && v.length <= 1e4 : rule === "sides" ? Number.isInteger(v) && v >= 3 && v <= 128 : Array.isArray(rule) && rule.length === 2 && typeof rule[0] === "number" ? num(v, ...rule) : rule.includes(v);
        if (!valid) throw Error("\u4F5C\u56F3\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\uFF1A" + group + "." + key);
        dest[key] = v;
      }
      out[group] = dest;
    }
    if (input.dimensions?.dimensionFormat !== void 0) out.dimensions.dimensionFormat = validateDimensionFormat(input.dimensions.dimensionFormat);
    if (input.offsetDistance !== void 0) {
      if (!num(input.offsetDistance, 1e-8, 1e7)) throw Error("\u30AA\u30D5\u30BB\u30C3\u30C8\u8DDD\u96E2\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      out.offsetDistance = input.offsetDistance;
    }
    if (input.chainMode !== void 0) {
      if (!["baseline", "chain"].includes(input.chainMode)) throw Error("\u9023\u7D9A\u5BF8\u6CD5\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      out.chainMode = input.chainMode;
    }
    if(input.centerOverrun!==undefined){if(!num(input.centerOverrun,0,100))throw Error('中心線のはみ出し量が不正です。');out.centerOverrun=input.centerOverrun;}return out;
  }
  function nativeFileBase(drawing2, name, workspace = {}) {
    const data = { ...documentData(drawing2.entities, drawing2.blocks, drawing2.layers, drawing2.paper), nativeVersion: 1, name: String(name || "\u7121\u984C").slice(0, 80), workspace: validateWorkspace(workspace) };
    readBlockDocument(data);
    return data;
  }
  function readNativeFile(data) {
    if (!object(data)) throw Error("ATELIER\u56F3\u9762\u30D5\u30A1\u30A4\u30EB\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u3002");
    if (data.nativeVersion !== void 0 && data.nativeVersion !== 1) throw Error("\u3053\u306E\u30D5\u30A1\u30A4\u30EB\u306F\u65B0\u3057\u3044ATELIER\u3067\u4FDD\u5B58\u3055\u308C\u3066\u3044\u307E\u3059\u3002\u5BFE\u5FDC\u7248\u3092\u4F7F\u7528\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const workspace = data.nativeVersion === 1 ? validateWorkspace(data.workspace) : null;
    const drawing2 = readBlockDocument(data);
    if (workspace?.currentLayer && !drawing2.layers.some((l) => l.kind === "user" && l.id === workspace.currentLayer)) throw Error("\u4F5C\u6210\u5148\u30EC\u30A4\u30E4\u30FC\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3002");
    return { ...drawing2, name: typeof data.name === "string" ? data.name.slice(0, 80) : "\u8AAD\u307F\u8FBC\u3093\u3060\u56F3\u9762", workspace };
  }

