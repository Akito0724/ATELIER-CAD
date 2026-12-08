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
