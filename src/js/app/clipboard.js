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
