  function layoutRibbon() {
    for (const id of ["menu-sketch", "menu-favorites", "menu-layout", "menu-output", "menu-settings"]) {
      const el = $(id);
      if (el.hidden || !el.querySelectorAll) continue;
      const groups = [...el.querySelectorAll(".sketch-group")].filter((g) => getComputedStyle(g).display !== "none");
      const width2 = groups.reduce((s, g) => {
        const n2 = [...g.querySelectorAll(".tool-tile")].filter((t) => getComputedStyle(t).display !== "none").length;
        return s + (n2 ? n2 * 51.2 + Math.max(0, n2 - 1) * 6.4 + 20 : Math.max(144, g.scrollWidth || 0));
      }, 0) + 19.2;
      const room = id === "menu-sketch" && window.innerWidth > 720 ? $("sketch-workbench").clientWidth - 280 : el.clientWidth;
      el.classList.toggle("two-rows", width2 > room || el.classList.contains("simple56"));
    }
    requestAnimationFrame(() => window.refreshRibbonScroll56?.());
  }
  function update() {
    productUI?.refresh();renderLayerWidget();
    renderAppearanceControls();
    renderObjectProperties();
    refreshPaperUI();
    renderLayerPanel();
    dirty = drawingSnapshot() !== saved || documentName !== savedName;
    renderDocumentTabs();
    const guideCount = drawing.entities.filter((e) => e.type === "construction").length;
    $("count").textContent = drawing.entities.length - guideCount + " \u8981\u7D20" + (drawing.entities.some((e) => e.type === "hatch" && !hatchLoops(e, drawing.entities).length) ? " / \u30CF\u30C3\u30C1\u5883\u754C\u3092\u518D\u6307\u5B9A" : "") + (guideCount ? " / " + guideCount + " \u88DC\u52A9\u7DDA" : "");
    $("clear-construction").disabled = !guideCount;
    $("undo").disabled = !drawing.past.length;
    $("redo").disabled = !drawing.future.length;
    $("delete").disabled = !selected.size;
    $("zoom").textContent = Math.round(view.s / 5 * 100) + "%";
    draw();
  }
  function captureWorkspace() {
    return { view: { ...view, width: w, height: h }, paperViewActive, currentLayer: drawing.currentLayer || "standard", creationAppearance: drawing.creationAppearance || {}, snaps: { ...aidSettings(), ortho: $("ortho").checked }, dimensions: { ...dimDefaults }, text: { ...textDefaults }, sketch: { ...sketchSettings }, offsetDistance, chainMode, centerOverrun };
  }
  function restoreWorkspace(settings) {
    centerOverrun=settings?.centerOverrun??2;if (!settings) return;
    const a = settings.snaps;
    if (a) {
      for (const k of aidKeys) if (a[k] !== void 0) $("snap-" + k).checked = a[k];
      for (const [key, id] of [["ortho", "ortho"], ["angle", "angle-lock"], ["grid", "grid-snap"]]) if (a[key] !== void 0) $(id).checked = a[key];
      if (a.angleStep !== void 0) $("angle-step").value = String(a.angleStep);
      if (a.spacing !== void 0) $("spacing").value = String(a.spacing);
    }
    if (settings.dimensions) dimDefaults = { ...dimDefaults, ...settings.dimensions };
    if (settings.text) textDefaults = { ...textDefaults, ...settings.text };
    if (settings.sketch) sketchSettings = { ...sketchSettings, ...settings.sketch };
    if (settings.offsetDistance !== void 0) offsetDistance = settings.offsetDistance;
    if (settings.chainMode) chainMode = settings.chainMode;
  }
  function captureTab() {
    if(editStack.length)return;const tab = documentTabs.find((t) => t.id === activeTabId);
    if (tab) Object.assign(tab, { name: documentName, drawing, view: { ...view }, paperViewActive, workspace: captureWorkspace(), saved, savedName });
  }
  function tabSnapshot(tab) {
    return JSON.stringify({ entities: tab.drawing.entities, blocks: tab.drawing.blocks, layers: tab.drawing.layers, paper: tab.drawing.paper, palette: tab.drawing.palette });
  }
  function tabDirty(tab) {
    return tabSnapshot(tab) !== tab.saved || tab.name !== tab.savedName;
  }
  function renderDocumentTabs() {
    captureTab();
    const structure = documentTabs.map((t) => t.id).join("|");
    if (structure !== tabStructure) {
      tabStructure = structure;
      $("document-tabs").innerHTML = documentTabs.map((t) => `<span class="document-tab" id="doc-shell-${t.id}"><button type="button" role="tab" id="doc-tab-${t.id}" data-document="${t.id}" aria-controls="cad-workspace"><span class="tab-name" id="doc-label-${t.id}"></span><span class="tab-dirty" id="doc-dirty-${t.id}" aria-label="\u672A\u4FDD\u5B58" hidden>\u25CF</span></button><input class="tab-rename" id="doc-rename-${t.id}" aria-label="\u56F3\u9762\u540D\u3092\u5909\u66F4" maxlength="80" hidden><button type="button" class="document-close" id="doc-close-${t.id}" data-close-document="${t.id}">\xD7</button></span>`).join("");
    }
    for (const t of documentTabs) {
      const active = t.id === activeTabId, editing = t.id === renamingTabId, button = $("doc-tab-" + t.id);
      $("doc-shell-" + t.id).classList?.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
      button.hidden = editing;
      button.title = (t.name || "\u7121\u984C") + (tabDirty(t) ? "\uFF08\u672A\u4FDD\u5B58\uFF09" : "") + " \u2014 \u30C0\u30D6\u30EB\u30AF\u30EA\u30C3\u30AF\u307E\u305F\u306FF2\u3067\u540D\u524D\u5909\u66F4";
      $("doc-label-" + t.id).textContent = t.name || "\u7121\u984C";
      $("doc-dirty-" + t.id).hidden = !tabDirty(t);
      $("doc-rename-" + t.id).hidden = !editing;
      $("doc-close-" + t.id).setAttribute("aria-label", (t.name || "\u7121\u984C") + "\u3092\u9589\u3058\u308B");
    }
  }
  function beginTabRename(id = activeTabId) {
    if (renamingTabId) finishTabRename();
    const tab = documentTabs.find((t) => t.id === id);
    if (!tab) return;
    switchDocument(id);
    renamingTabId = id;
    renderDocumentTabs();
    const input = $("doc-rename-" + id);
    input.value = tab.name;
    input.onblur = () => finishTabRename();
    input.onkeydown = (e) => {
      e.stopPropagation();
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        finishTabRename(e.key === "Escape");
        $("doc-tab-" + id)?.focus();
      }
    };
    input.focus();
    input.select();
    input.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }
  function finishTabRename(cancel = false) {
    const id = renamingTabId;
    if (!id) return;
    const input = $("doc-rename-" + id), tab = documentTabs.find((t) => t.id === id);
    renamingTabId = null;
    input.onblur = null;
    if (tab && !cancel) {
      tab.name = input.value.trim().slice(0, 80) || "\u7121\u984C";
      if (id === activeTabId) documentName = tab.name;
    }
    update();
  }
  function switchDocument(id, { capture = true } = {}) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    deletingLayer = null;
    $("layer-delete-form").hidden = true;
    if (renamingTabId) finishTabRename();
    if (id === activeTabId) return;
    const tab = documentTabs.find((t) => t.id === id);
    if (!tab) return;
    if (capture) captureTab();
    closePaperSettings();
    closeScalePopup();
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    blockState = null;
    box = null;
    pan = null;
    space = false;
    shift = false;
    selected = /* @__PURE__ */ new Set();
    start = null;
    pointer = null;
    lastPixel = null;
    anchorSource = null;
    anchorCache = [];
    activeTabId = id;
    drawing = tab.drawing;
    view = { ...tab.view };
    paperViewActive = tab.paperViewActive ?? false;
    saved = tab.saved;
    savedName = tab.savedName;
    documentName = tab.name;
    restoreWorkspace(tab.workspace);
    clearAid();
    setTool("select");
    canvas.focus();
    $("doc-tab-" + id)?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    status("\u56F3\u9762\u3092\u5207\u308A\u66FF\u3048\u307E\u3057\u305F");
  }
  function addDocument(loaded = null, name = null) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    if (renamingTabId) finishTabRename();
    captureTab();
    const doc = loaded ? new Drawing(loaded.entities, loaded.blocks, loaded.layers, loaded.paper, loaded.palette) : new Drawing([], [], defaultLayers(), newPaper()), label = name?.trim().slice(0, 80) || "\u7121\u984C", tab = { id: crypto.randomUUID(), name: label, drawing: doc, view: { x: w * 0.3, y: h * 0.7, s: 5 }, saved: "", savedName: label };
    const ws = loaded?.workspace;
    if (ws) {
      tab.workspace = ws;
      doc.currentLayer = ws.currentLayer || "standard";
      doc.creationAppearance = ws.creationAppearance || {};
      tab.paperViewActive = ws.paperViewActive ?? false;
      if (ws.view) {
        tab.view = { x: ws.view.x + (w - (ws.view.width ?? w)) / 2, y: ws.view.y + (h - (ws.view.height ?? h)) / 2, s: ws.view.s };
      }
    }
    tab.saved = tabSnapshot(tab);
    documentTabs.push(tab);
    switchDocument(tab.id);
    if (ws?.view) update();
    else if (loaded) fit();
    else fitPaperView();
    captureTab();
    return tab.id;
  }
  function downloadDocument(tab,saveAs=false){const data=nativeFile(tab.drawing,tab.name,tab.workspace||{}),text=JSON.stringify(data,null,2);if(window.atelierDesktop){const result=window.atelierDesktop.save({text,name:tab.name,token:tab.fileToken,saveAs});if(result.error)throw Error(result.error);if(result.canceled)return false;tab.fileToken=result.token;}else{const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob);try{const a=document.createElement('a');a.href=url;a.download=(tab.name.replace(/[\\/:*?"<>|]/g,'_')||'drawing')+'.atelier';a.click();}finally{setTimeout(()=>URL.revokeObjectURL(url),1000);}}tab.saved=tabSnapshot(tab);tab.savedName=tab.name;if(tab.id===activeTabId){saved=tab.saved;savedName=tab.savedName;}return true;}
  function saveActiveDocument(saveAs=false) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    try {
      if (renamingTabId) finishTabRename();
      captureTab();
      const ok=downloadDocument(documentTabs.find((t) => t.id === activeTabId),saveAs===true);
      update();
      status(ok?"図面を保存しました":"保存を取り消しました");
    } catch (err) {
      status(ok?"図面を保存しました":"保存を取り消しました");
    }
  }
  function removeDocumentTab(id) {
    const index = documentTabs.findIndex((t) => t.id === id);
    if (index < 0) return;
    captureTab();
    documentTabs.splice(index, 1);
    if (id === activeTabId) {
      if (!documentTabs.length) {
        activeTabId = null;
        addDocument();
      } else switchDocument(documentTabs[Math.min(index, documentTabs.length - 1)].id, { capture: false });
    } else renderDocumentTabs();
  }
  function requestCloseDocument(id) {
    if(editStack.length){status('ブロック編集を完了または取消してください。');return;}
    if (renamingTabId) finishTabRename();
    captureTab();
    const tab = documentTabs.find((t) => t.id === id);
    if (!tab) return;
    if (!tabDirty(tab)) {
      removeDocumentTab(id);
      return;
    }
    pendingCloseId = id;
    $("close-document-message").textContent = "\u300C" + (tab.name || "\u7121\u984C\u306E\u56F3\u9762") + "\u300D\u306B\u672A\u4FDD\u5B58\u306E\u5909\u66F4\u304C\u3042\u308A\u307E\u3059\u3002";
    $("close-document-error").textContent = "";
    $("close-document-dialog").showModal();
    $("close-document-cancel").focus();
  }
  function resolveCloseDocument(action) {
    const id = pendingCloseId;
    if (!id) return;
    try {
      if (action === "save") {
        captureTab();
        const tab = documentTabs.find((t) => t.id === id);
        if (tab) downloadDocument(tab);
      }
      pendingCloseId = null;
      $("close-document-dialog").close();
      if (action !== "cancel") removeDocumentTab(id);
      else $("doc-tab-" + activeTabId)?.focus();
    } catch (err) {
      $("close-document-error").textContent = "\u4FDD\u5B58\u306B\u5931\u6557\u3057\u307E\u3057\u305F\u3002\u30BF\u30D6\u306F\u9589\u3058\u3066\u3044\u307E\u305B\u3093\u3002" + err.message;
    }
  }
