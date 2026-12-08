  document.querySelectorAll("[data-tool]").forEach((b) => b.onclick = () => setTool(b.dataset.tool));
  $("geometry").onsubmit = applyForm;
  $("geometry").addEventListener("input", () => {
    if (tool === "chaindimension") {
      try {
        syncChainSettings(readForm());
      } catch {
      }
    }
    if (tool === "text") {
      try {
        const v = readForm();
        textDefaults = { ...textDefaults, ...v };
      } catch {
      }
    }
    if (tool === "dimension") {
      try {
        syncDimensionSettings(readForm());
      } catch {
      }
    }
    draw();
  });
  $("geometry").addEventListener("change", (e) => {
    if (tool === "chaindimension" && e.target.name === "chainMode") {
      try {
        syncChainSettings(readForm());
        panel();
        draw();
      } catch (err) {
        status(err.message);
      }
    }
    if (tool === "dimension" && ["dimKind", "dimSource", "dimStack", "dimPaper"].includes(e.target.name)) {
      try {
        syncDimensionSettings(readForm());
        panel();
        draw();
      } catch (err) {
        status(err.message);
      }
    }
  });
  $("delete").onclick = remove;
  function undo() {
    selectionDrag = null;
    closeNumeric();
    affineState = null;
    measureState = null;
    $("measure-popup").hidden = true;
    resetSketch();
    closePaperSettings();
    closeScalePopup();
    if (blockState) setTool("select");
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    drawing.undo();
    anchorSource = null;
    chainState = null;
    dimState = { refs: [] };
    selected = /* @__PURE__ */ new Set();
    start = null;
    clearAid();
    panel();
    update();
    status("\u5143\u306B\u623B\u3057\u307E\u3057\u305F");
  }
  function redo() {
    selectionDrag = null;
    closeNumeric();
    affineState = null;
    measureState = null;
    $("measure-popup").hidden = true;
    resetSketch();
    closePaperSettings();
    closeScalePopup();
    if (blockState) setTool("select");
    cancelDimensionEdit();
    cancelLeader();
    cancelRepeat();
    cancelStretch();
    drawing.redo();
    anchorSource = null;
    chainState = null;
    dimState = { refs: [] };
    selected = /* @__PURE__ */ new Set();
    start = null;
    clearAid();
    panel();
    update();
    status("\u3084\u308A\u76F4\u3057\u307E\u3057\u305F");
  }
  $("undo").onclick = undo;
  $("redo").onclick = redo;
  $("fit").onclick = fit;
  $("zoom-in").onclick = () => zoom(1.25);
  $("zoom-out").onclick = () => zoom(0.8);
  $("spacing").onchange = refreshAid;
  for (const id of [...aidKeys.map((k) => "snap-" + k), "grid-snap", "ortho", "angle-lock"]) $(id).onchange = () => {
    if (id === "ortho" && $("ortho").checked) $("angle-lock").checked = false;
    if (id === "angle-lock" && $("angle-lock").checked) $("ortho").checked = false;
    refreshAid();
  };
  $("angle-step").oninput = () => {
    const n2 = Number($("angle-step").value);
    $("angle-step").setCustomValidity(Number.isFinite(n2) && n2 > 0 && n2 <= 180 ? "" : "0\u3088\u308A\u5927\u304D\u304F180\u4EE5\u4E0B\u306E\u89D2\u5EA6\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044");
    refreshAid();
  };
  $("about-open").onclick = () => $("about-dialog").showModal();
  if (window.atelierDesktop?.diagnostics) {
    $("diag-logs").hidden = false;
    $("diag-compat").hidden = false;
    $("diag-logs").onclick = () => window.atelierDesktop.diagnostics.openLogs();
    $("diag-compat").onclick = () => {
      if (confirm("GPUを使わずにATELIER CADを再起動します。\n表示が崩れる・起動が不安定なときに使います。保存していない図面がある場合は、終了前に確認が出ます。")) window.atelierDesktop.diagnostics.restartCompatible();
    };
  }
  $("about-close").onclick = () => $("about-dialog").close();
  // Keep in sync with LINKS in electron/main.cjs.
  var PROJECT_LINKS = { source: "https://github.com/Akito0724/ATELIER-CAD", support: "https://moegilab.booth.pm/items/9330076" };
  const openProjectLink = (id) => {
    if (window.atelierDesktop?.openLink) window.atelierDesktop.openLink(id);
    else window.open(PROJECT_LINKS[id], "_blank", "noopener");
  };
  $("about-support").hidden = !PROJECT_LINKS.support;
  $("about-source").onclick = () => openProjectLink("source");
  $("about-support").onclick = () => openProjectLink("support");
  $("new").onclick = () => {
    addDocument();
    status("\u65B0\u3057\u3044\u56F3\u9762\u30BF\u30D6\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F");
  };
  $("add-document").onclick = $("new").onclick;
  $("save").onclick = saveActiveDocument;
  $("document-tabs").addEventListener("dblclick", (e) => {
    const tab = e.target.closest("[data-document]");
    if (tab) {
      e.preventDefault();
      beginTabRename(tab.dataset.document);
    }
  });
  $("document-tabs").addEventListener("wheel", (e) => {
    const list = $("document-tabs");
    if (e.ctrlKey || e.metaKey || list.scrollWidth <= list.clientWidth) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (delta) {
      e.preventDefault();
      list.scrollLeft += delta * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? list.clientWidth : 1);
    }
  }, { passive: false });
  $("document-tabs").onclick = (e) => {
    const close = e.target.closest("[data-close-document]"), tab = e.target.closest("[data-document]");
    if (close) requestCloseDocument(close.dataset.closeDocument);
    else if (tab) switchDocument(tab.dataset.document);
  };
  $("document-tabs").addEventListener("keydown", (e) => {
    const button = e.target.closest("[data-document]");
    if (!button || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const i = documentTabs.findIndex((t) => t.id === button.dataset.document), n2 = documentTabs.length, j = e.key === "Home" ? 0 : e.key === "End" ? n2 - 1 : (i + (e.key === "ArrowRight" ? 1 : n2 - 1)) % n2;
    switchDocument(documentTabs[j].id);
    $("doc-tab-" + documentTabs[j].id).focus();
  });
  $("close-document-save").onclick = () => resolveCloseDocument("save");
  $("close-document-discard").onclick = () => resolveCloseDocument("discard");
  $("close-document-cancel").onclick = () => resolveCloseDocument("cancel");
  $("close-document-dialog").addEventListener("cancel", (e) => {
    e.preventDefault();
    resolveCloseDocument("cancel");
  });
  var dxfPending = null;
  var dxfRequest = 0;
