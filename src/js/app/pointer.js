  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function clickWorld(p, add2 = false) {
    try {if(quickDraw)return;if(tool==="hole-tool"){holeClick(p);return;}if(tool==="keyboard-place"){keyboardClick(p);return;}if(assemblyClick(p)){snapOnce=null;return;}snapOnce=null;
      if (pasteState) {
        finishPaste(p);
        return;
      }
      if (extensionClick(p)) return;
      if (sketchClick(p)) return;
      if (tool === "print-window") {
        printWindowClick(p);
        return;
      }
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
