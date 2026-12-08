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
