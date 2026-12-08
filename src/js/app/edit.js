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
