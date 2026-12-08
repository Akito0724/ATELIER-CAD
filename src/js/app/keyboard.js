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
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && ["n", "o"].includes(e.key.toLowerCase())) {
      e.preventDefault();
      $(e.key.toLowerCase() === "n" ? "new" : "open").click();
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
