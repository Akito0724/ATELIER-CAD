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
  function beginVertexDragBase(p, pointerId) {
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
  function moveVertexDragBase(p) {
    if (!vertexDrag) return;
    const q = snapped(world(p));
    vertexDrag.preview = { ...vertexDrag.original, vertices: vertexDrag.original.vertices.map((v, i) => i === vertexDrag.index ? q : v) };
    draw();
  }
  function finishVertexDragBase(p) {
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
