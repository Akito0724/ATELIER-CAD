  function layerStateIcon(state) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/>' + (state === "hidden" ? '<path d="M3 3l18 18"/>' : state === "dimmed" ? '<path d="M12 8a4 4 0 0 0 0 8Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="4"/>' : '<circle cx="12" cy="12" r="3"/>') + "</svg>";
  }
  function layerLockIcon(locked) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="' + (locked ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0") + '"/><path d="M12 14v3"/></svg>';
  }
  function renderLayerWidget() {
    const row = (l) => {
      const state = layerDisplayState(l), label = { visible: "\u901A\u5E38\u8868\u793A", dimmed: "\u534A\u900F\u660E\u8868\u793A", hidden: "\u975E\u8868\u793A" }[state], id = esc(l.id), name = esc(l.name);
      return `<div class="floating-layer-row ${state} ${l.id === currentUserLayer() ? "current" : ""}"><span title="${name}">${name}</span><button type="button" data-floating-layer="${id}" data-action="display" title="${name}\uFF1A${label}\u3002\u30AF\u30EA\u30C3\u30AF\u3067\u901A\u5E38\u2192\u534A\u900F\u660E\u2192\u975E\u8868\u793A" aria-label="${name}\uFF1A${label}\u3002\u8868\u793A\u72B6\u614B\u3092\u5207\u308A\u66FF\u3048\u308B">${layerStateIcon(state)}</button><button type="button" data-floating-layer="${id}" data-action="lock" class="${l.locked ? "locked" : ""}" aria-pressed="${l.locked}" title="${name}\uFF1A${l.locked ? "\u30ED\u30C3\u30AF\u89E3\u9664" : "\u30ED\u30C3\u30AF\u3059\u308B"}" aria-label="${name}\uFF1A${l.locked ? "\u30ED\u30C3\u30AF\u89E3\u9664" : "\u30ED\u30C3\u30AF\u3059\u308B"}">${layerLockIcon(l.locked)}</button></div>`;
    };
    $("floating-user-layers").innerHTML = userLayers(drawing.layers).map(row).join("");
    $("floating-feature-layers").innerHTML = drawing.layers.filter((l) => l.kind !== "user").map(row).join("");
    positionLayerWidget();
  }
  function cycleDisplay(id) {
    try {
      const next = validateLayers(drawing.layers.map((l) => l.id === id ? cycleLayerDisplay(l) : l));
      drawing.commit(drawing.entities, drawing.blocks, next);
      anchorSource = null;
      clearAid();
      update();
      status("\u30EC\u30A4\u30E4\u30FC\u306E\u8868\u793A\u72B6\u614B\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
    } catch (e) {
      status(e.message);
    }
  }
  function positionLayerWidget() {
    const f = $("floating-layers");
    if (!w || !h) return;
    const width2 = f.offsetWidth || 212, height = f.offsetHeight || 90;
    // Default sits below the (minimised) snap-settings bar, which occupies the same top-right corner.
    const p = layerWidgetPosition || { x: w - width2 - 16, y: 56 };
    f.style.left = Math.max(4, Math.min(Math.max(4, w - width2 - 4), p.x)) + "px";
    f.style.top = Math.max(4, Math.min(Math.max(4, h - height - 4), p.y)) + "px";
  }
  function saveLayerWidgetPosition() {
    try {
      localStorage.setItem("atelier-layer-widget-position-v1", JSON.stringify(layerWidgetPosition));
    } catch {
    }
  }
  function openBlockRename(def, scope) {
    blockEditTarget = { id: def.id, scope };
    $("block-edit-name").value = def.name;
    $("block-edit-reading").value = def.reading || "";
    $("block-edit-error").textContent = "";
    $("block-edit-dialog").showModal();
    $("block-edit-name").focus();
  }
  $("block-search").oninput = renderBlockLibrary;
  $("block-sort").onchange = renderBlockLibrary;
  $("block-edit-close").onclick = () => {
    $("block-edit-dialog").close();
    blockEditTarget = null;
  };
  $("block-edit-form").onsubmit = (e) => {
    e.preventDefault();
    if (!blockEditTarget) return;
    try {
      const { id, scope } = blockEditTarget, defs = scope === "common" ? blockLibrary : drawing.blocks, updated = validateBlockDefinitions(defs.map((d) => d.id === id ? { ...d, name: $("block-edit-name").value.trim(), reading: $("block-edit-reading").value.trim() } : d));
      if (scope === "common") {
        if (blockLibraryError) throw Error(blockLibraryError);
        blockLibrary = saveBlockLibrary(durableStorage, updated);
      } else commit(drawing.entities, "\u30D6\u30ED\u30C3\u30AF\u306E\u540D\u524D\u30FB\u8AAD\u307F\u3092\u5909\u66F4\u3057\u307E\u3057\u305F", updated);
      $("block-edit-dialog").close();
      blockEditTarget = null;
      renderBlockLibrary();
    } catch (err) {
      $("block-edit-error").textContent = err.message;
    }
  };
  $("floating-layers").onclick = (e) => {
    const b = e.target.closest("[data-floating-layer]");
    if (!b) return;
    const id = b.dataset.floatingLayer, l = drawing.layers.find((l2) => l2.id === id);
    if (!l) return;
    if (b.dataset.action === "display") cycleDisplay(id);
    else setLayerSetting(id, "locked", !l.locked);
  };
  $("floating-layer-features").addEventListener("toggle", positionLayerWidget);
  $("floating-layers-reset").onclick = () => {
    layerWidgetPosition = null;
    saveLayerWidgetPosition();
    positionLayerWidget();
  };
  $("floating-layers-handle").addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const f = $("floating-layers");
    layerWidgetDrag = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, left: parseFloat(f.style.left) || 0, top: parseFloat(f.style.top) || 0 };
    $("floating-layers-handle").setPointerCapture(e.pointerId);
  });
  $("floating-layers-handle").addEventListener("pointermove", (e) => {
    const d = layerWidgetDrag;
    if (!d || d.pointerId !== e.pointerId) return;
    layerWidgetPosition = { x: d.left + e.clientX - d.x, y: d.top + e.clientY - d.y };
    positionLayerWidget();
  });
  $("floating-layers-handle").addEventListener("pointerup", () => {
    if (!layerWidgetDrag) return;
    layerWidgetPosition = { x: parseFloat($("floating-layers").style.left) || 0, y: parseFloat($("floating-layers").style.top) || 0 };
    layerWidgetDrag = null;
    saveLayerWidgetPosition();
  });
  $("floating-layers-handle").addEventListener("pointercancel", () => {
    layerWidgetDrag = null;
  });
  try {
    const v = JSON.parse(localStorage.getItem("atelier-layer-widget-position-v1") || "null");
    if (v && Number.isFinite(v.x) && Number.isFinite(v.y)) layerWidgetPosition = v;
  } catch {
  }
  renderLayerWidget();
