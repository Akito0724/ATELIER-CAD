  function sceneEntities() {
    return visibleByLayer(drawing.entities, drawing.layers);
  }
  function isVisible(e) {
    return layerFor(e, drawing.layers).visible;
  }
  function requireLayerSelection(ids = selected) {
    assertLayerSelection(drawing.entities, ids, drawing.layers);
  }
  function safeAction(action) {
    try {
      return action();
    } catch (err) {
      status(err.message);
    }
  }
  var layerView = "user";
  var deletingLayer = null;
  function currentUserLayer() {
    if (!userLayers(drawing.layers).some((l) => l.id === drawing.currentLayer)) drawing.currentLayer = "standard";
    return drawing.currentLayer;
  }
  function layerOptions(value, exclude = null) {
    return userLayers(drawing.layers).filter((l) => l.id !== exclude).map((l) => `<option value="${esc(l.id)}" ${l.id === value ? "selected" : ""}>${esc(l.name)}</option>`).join("");
  }
  function previewLayerId() {
    const ids = new Set(drawing.entities.filter((e) => selected.has(e.id)).map(userLayerId));
    return ids.size === 1 ? [...ids][0] : ids.size > 1 ? "mixed" : currentUserLayer();
  }
  function renderLayerPreview() {
    const id = previewLayerId(), l = drawing.layers.find((l2) => l2.kind === "user" && l2.id === id), hasSelection = selected.size > 0;
    $("layer-preview-label").textContent = hasSelection ? "\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC" : "\u4F5C\u6210\u5148\u30EC\u30A4\u30E4\u30FC";
    $("layer-current").innerHTML = (id === "mixed" ? '<option value="mixed">\u8907\u6570\u306E\u30EC\u30A4\u30E4\u30FC</option>' : "") + layerOptions(id);
    $("layer-current").value = id;
    $("layer-swatch").style.background = l ? displayLayerColor(layerFor({ type: "line", userLayer: id }, drawing.layers)) : "transparent";
    $("layer-quick-visible").disabled = $("layer-quick-lock").disabled = !l;
    const display = l ? layerDisplayState(l) : "hidden";
    $("layer-quick-visible").innerHTML = layerStateIcon(display);
    $("layer-quick-visible").title = { visible: "\u901A\u5E38\u8868\u793A", dimmed: "\u534A\u900F\u660E\u8868\u793A", hidden: "\u975E\u8868\u793A" }[display] + "\uFF1A\u30AF\u30EA\u30C3\u30AF\u3067\u5207\u66FF";
    $("layer-quick-visible").setAttribute("aria-label", $("layer-quick-visible").title);
    $("layer-quick-visible").setAttribute("aria-pressed", String(!!l?.visible));
    $("layer-quick-lock").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="' + (l?.locked ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0") + '"/><path d="M12 14v3"/></svg>';
    $("layer-quick-lock").title = l?.locked ? "\u30ED\u30C3\u30AF\u4E2D\uFF1A\u30AF\u30EA\u30C3\u30AF\u3067\u89E3\u9664" : "\u30ED\u30C3\u30AF\u306A\u3057\uFF1A\u30AF\u30EA\u30C3\u30AF\u3067\u30ED\u30C3\u30AF";
    $("layer-quick-lock").setAttribute("aria-label", $("layer-quick-lock").title);
    $("layer-quick-lock").setAttribute("aria-pressed", String(!!l?.locked));
    $("layer-preview-note").textContent = hasSelection ? "\u9078\u629E\u6B04\u304B\u3089\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC\u3092\u5909\u66F4\u3067\u304D\u307E\u3059\u3002" : "\u65B0\u3057\u3044\u56F3\u5F62\u306E\u4F5C\u6210\u5148\u3002\u9078\u629E\u89E3\u9664\u5F8C\u3082\u7DAD\u6301\u3057\u307E\u3059\u3002";
  }
  function renderLayerPanel() {
    renderLayerPreview();
    const custom = layerView === "user";
    $("layer-tab-user").setAttribute("aria-selected", String(custom));
    $("layer-tab-feature").setAttribute("aria-selected", String(!custom));
    $("layer-add-form").hidden = !custom;
    const counts = {};
    for (const e of drawing.entities) {
      const id = custom ? userLayerId(e) : entityLayer(e);
      counts[id] = (counts[id] || 0) + 1;
    }
    const eye = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
    const lock = (l) => `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="${l ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0"}"/><path d="M12 14v3"/></svg>`;
    $("layer-list").innerHTML = '<table class="layer-grid"><thead><tr><th>\u4F5C\u6210\u5148</th><th>\u540D\u524D</th><th>\u8868\u793A</th><th>\u30ED\u30C3\u30AF</th><th>\u8272</th><th>\u7DDA\u7A2E</th><th>\u7DDA\u5E45 (mm)</th><th>\u7834\u7DDA\u500D\u7387</th><th>\u524A\u9664</th></tr></thead><tbody>' + drawing.layers.filter((l) => l.kind === "user" === custom).map((l) => {
      const id = esc(l.id), name = esc(l.name), attrs = (k) => `data-layer="${id}" data-setting="${k}"`, current = custom && l.id === currentUserLayer(), options = { solid: "\u5B9F\u7DDA", dashed: "\u7834\u7DDA", dashdot: "\u4E00\u70B9\u9396\u7DDA" };
      return `<tr class="${current ? "is-current" : ""}"><td>${custom ? `<button type="button" class="layer-icon layer-current-mark" data-current-layer="${id}" aria-label="${name}\u3092\u4F5C\u6210\u5148\u306B\u8A2D\u5B9A" aria-pressed="${current}" title="\u4F5C\u6210\u5148\u306B\u8A2D\u5B9A">${current ? "\u2713" : "\u25CB"}</button>` : '<span class="layer-fixed" title="\u6A5F\u80FD\u5225\u306E\u56FA\u5B9A\u5206\u985E">\u2014</span>'}</td><td class="layer-name-cell">${custom ? `<input aria-label="\u30EC\u30A4\u30E4\u30FC\u540D" title="${l.id === "standard" ? "\u6A19\u6E96\u306E\u540D\u524D\u306F\u5909\u66F4\u3067\u304D\u307E\u305B\u3093" : "\u30C0\u30D6\u30EB\u30AF\u30EA\u30C3\u30AF\u307E\u305F\u306FF2\u3067\u540D\u524D\u3092\u5909\u66F4"}" ${attrs("name")} value="${name}" maxlength="80" readonly ${l.id === "standard" ? "disabled" : ""}>` : `<b>${name}</b>`}<small>${counts[l.id] || 0}</small></td><td><button type="button" class="layer-icon ${l.visible ? "" : "is-off"}" ${attrs("visible")} aria-label="${name}\u3092${l.visible ? "\u975E\u8868\u793A" : "\u8868\u793A"}\u306B\u3059\u308B" aria-pressed="${l.visible}" title="${l.visible ? "\u8868\u793A\u4E2D" : "\u975E\u8868\u793A"}">${eye}</button></td><td><button type="button" class="layer-icon ${l.locked ? "is-locked" : "is-off"}" ${attrs("locked")} aria-label="${name}\u306E\u30ED\u30C3\u30AF\u3092${l.locked ? "\u89E3\u9664" : "\u8A2D\u5B9A"}" aria-pressed="${l.locked}" title="${l.locked ? "\u30ED\u30C3\u30AF\u4E2D" : "\u30ED\u30C3\u30AF\u306A\u3057"}">${lock(l.locked)}</button></td><td><div class="layer-color-cell">${custom ? `<select aria-label="${name}\u306E\u8272\u306E\u6307\u5B9A\u65B9\u6CD5" ${attrs("colorMode")}><option value="inherit" ${l.color === null ? "selected" : ""}>\u6A5F\u80FD\u306B\u5F93\u3046</option><option value="custom" ${l.color !== null ? "selected" : ""}>\u6307\u5B9A\u8272</option></select>` : ""}<input type="color" aria-label="${name}\u306E\u8272" ${attrs("color")} value="${l.color || "#b85c6b"}" ${custom && l.color === null ? "disabled" : ""}></div></td><td><select aria-label="${name}\u306E\u7DDA\u7A2E" ${attrs("lineType")}>${custom ? `<option value="inherit" ${l.lineType === null ? "selected" : ""}>\u6A5F\u80FD\u306B\u5F93\u3046</option>` : ""}${Object.entries(options).map(([k, v]) => `<option value="${k}" ${l.lineType === k ? "selected" : ""}>${v}</option>`).join("")}</select></td><td><input type="number" min="0.125" max="1.5" step="any" list="lineweight-presets" placeholder="\u81EA\u52D5" aria-label="${name}\u306E\u7DDA\u5E45\u3002\u7A7A\u6B04\u306F\u6A5F\u80FD\u306B\u5F93\u3046" ${attrs("width")} value="${l.width === null ? "" : round(l.width * 0.25)}"></td><td><select aria-label="${name}\u306E\u7834\u7DDA\u500D\u7387" ${attrs("dashScale")}>${custom ? `<option value="inherit" ${l.dashScale == null ? "selected" : ""}>\u6A5F\u80FD\u306B\u5F93\u3046</option>` : ""}${[0.5, 1, 2, 4].map((v) => `<option value="${v}" ${(l.dashScale ?? (custom ? null : 1)) === v ? "selected" : ""}>${v}\xD7</option>`).join("")}</select></td><td>${custom ? `<button type="button" class="layer-icon layer-remove" data-delete-layer="${id}" aria-label="${name}\u3092\u524A\u9664" title="\u30EC\u30A4\u30E4\u30FC\u3092\u524A\u9664" ${l.id === "standard" ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7"/></svg></button>` : '<span class="layer-fixed">\u2014</span>'}</td></tr>`;
    }).join("") + "</tbody></table>";
  }
  function setCurrentLayer(id) {
    if (!userLayers(drawing.layers).some((l) => l.id === id)) return;
    drawing.currentLayer = id;
    start = null;
    resetSketch();
    clearAid();
    panel();
    update();
    $("layer-message").textContent = "\u4F5C\u6210\u5148\uFF1A" + drawing.layers.find((l) => l.id === id).name;
  }
  function startLayerRename(t) {
    if (!t || t.dataset.setting !== "name" || t.disabled) return;
    t.readOnly = false;
    t.dataset.original = t.value;
    t.focus();
    t.select();
  }
  function finishLayerRename(t, cancel = false) {
    if (t.readOnly) return;
    t.readOnly = true;
    if (cancel) {
      t.value = t.dataset.original;
      return;
    }
    setLayerSetting(t.dataset.layer, "name", t.value.trim());
  }
  function setLayerSetting(id, key, value) {
    try {
      const l = drawing.layers.find((l2) => l2.id === id);
      if (!l) return;
      const custom = l.kind === "user";
      if (key === "colorMode") {
        key = "color";
        value = value === "inherit" ? null : "#b85c6b";
      }
      if (!["visible", "locked", "color", "lineType", "width", "dashScale", "dimmed", "name"].includes(key)) return;
      if (key === "name" && (!custom || id === "standard")) throw Error("\u56FA\u5B9A\u5206\u985E\u30FB\u6A19\u6E96\u306E\u540D\u524D\u306F\u5909\u66F4\u3067\u304D\u307E\u305B\u3093\u3002");
      if (custom && value === "inherit") value = null;
      if (key === "dashScale" && value !== null) value = Number(value);
      const next = validateLayers(drawing.layers.map((l2) => l2.id === id ? { ...l2, [key]: value } : l2));
      if (JSON.stringify(next) === JSON.stringify(drawing.layers)) return;
      drawing.commit(drawing.entities, drawing.blocks, next);
      anchorSource = null;
      clearAid();
      update();
      $("layer-message").textContent = "\u30EC\u30A4\u30E4\u30FC\u8A2D\u5B9A\u3092\u66F4\u65B0\u3057\u307E\u3057\u305F\u3002\u56F3\u9762\u3068\u4E00\u7DD2\u306B\u4FDD\u5B58\u3055\u308C\u307E\u3059\u3002";
    } catch (err) {
      $("layer-message").textContent = err.message;
      renderLayerPanel();
    }
  }
  function chooseUserLayer(id) {
    if (!userLayers(drawing.layers).some((l) => l.id === id)) return;
    try {
      if (selected.size) {
        const ids = blockSelection(drawing.entities, selected);
        commit(assignUserLayer(drawing.entities, ids, id, drawing.layers), "\u6240\u5C5E\u30EC\u30A4\u30E4\u30FC\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
        panel();
      } else {
        drawing.currentLayer = id;
        start = null;
        resetSketch();
        if (sketchTools.includes(tool)) showSketchOptions();
        clearAid();
        panel();
        update();
        status("\u4F5C\u6210\u5148\uFF1A" + drawing.layers.find((l) => l.id === id).name);
      }
    } catch (err) {
      status(err.message);
      renderLayerPreview();
    }
  }
  function addUserLayer(name) {
    name = name.trim();
    if (!name) throw Error("\u30EC\u30A4\u30E4\u30FC\u540D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const l = { ...standardLayer(), id: crypto.randomUUID(), name };
    drawing.commit(drawing.entities, drawing.blocks, validateLayers([...drawing.layers, l]));
    update();
    $("layer-message").textContent = "\u30EC\u30A4\u30E4\u30FC\u3092\u8FFD\u52A0\u3057\u307E\u3057\u305F\u3002\u540D\u524D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
    return l.id;
  }
  function beginDeleteLayer(id) {
    if (id === "standard") return;
    const l = drawing.layers.find((l2) => l2.kind === "user" && l2.id === id);
    if (!l) return;
    deletingLayer = id;
    $("layer-delete-label").textContent = "\u300C" + l.name + "\u300D\u3092\u524A\u9664";
    $("layer-delete-target").innerHTML = layerOptions("standard", id);
    $("layer-delete-form").hidden = false;
  }
  function confirmDeleteLayer() {
    if (!deletingLayer) return;
    try {
      const result2 = removeUserLayer(drawing.entities, drawing.layers, deletingLayer, $("layer-delete-target").value);
      drawing.commit(result2.entities, drawing.blocks, result2.layers);
      if (drawing.currentLayer === deletingLayer) drawing.currentLayer = $("layer-delete-target").value;
      deletingLayer = null;
      $("layer-delete-form").hidden = true;
      anchorSource = null;
      panel();
      update();
      $("layer-message").textContent = "\u6240\u5C5E\u56F3\u5F62\u3092\u79FB\u52D5\u3057\u3001\u30EC\u30A4\u30E4\u30FC\u3092\u524A\u9664\u3057\u307E\u3057\u305F\u3002";
    } catch (e) {
      $("layer-message").textContent = e.message;
    }
  }
  // The layer list lives in the inspector; "showing" it means switching to its tab.
  function showLayers(show) {
    if (!show) return;
    closePaperSettings();
    showPane("layers");
    renderLayerPanel();
  }
  function layerStateIcon(state) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z"/>' + (state === "hidden" ? '<path d="M3 3l18 18"/>' : state === "dimmed" ? '<path d="M12 8a4 4 0 0 0 0 8Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="4"/>' : '<circle cx="12" cy="12" r="3"/>') + "</svg>";
  }
  function layerLockIcon(locked) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="' + (locked ? "M8 10V7a4 4 0 0 1 8 0v3" : "M8 10V7a4 4 0 0 1 8 0") + '"/><path d="M12 14v3"/></svg>';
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
