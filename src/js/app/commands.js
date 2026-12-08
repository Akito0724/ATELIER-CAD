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
    syncContextChip();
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
