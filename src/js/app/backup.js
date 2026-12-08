  function backupSnapshot() {
    captureTab();
    return documentTabs.map((t) => ({ name: t.name, document: {...documentData(t.drawing.entities, t.drawing.blocks, t.drawing.layers, t.drawing.paper),palette:t.drawing.palette}, currentLayer: t.drawing.currentLayer, creationAppearance: t.drawing.creationAppearance || {}, view: t.view, paperViewActive: t.paperViewActive }));
  }
  function saveBackup() {
    if (!backupStore) return;
    try {
      backupStore.save(backupSnapshot(), documentTabs.findIndex((t) => t.id === activeTabId));
    } catch (e) {
      status("\u81EA\u52D5\u4FDD\u5B58\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message);
      $("backup-error").textContent = e.message;
    }
  }
  function showBackup() {
    try {
      if (!backupStore) backupStore = new BackupStore(durableStorage);
      const data = backupStore.read();
      $("backup-enabled").checked = backupStore.enabled;
      $("backup-info").textContent = data ? new Date(data.time).toLocaleString() + " / " + data.tabs.map((t) => t.name || "\u7121\u984C").join("\u3001") + (backupStore.paused ? "\n\u524D\u56DE\u30C7\u30FC\u30BF\u3092\u4FDD\u8B77\u4E2D\u3002\u5FA9\u5143\u3001\u307E\u305F\u306F\u73FE\u5728\u306E\u4F5C\u696D\u3067\u66F4\u65B0\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002" : "") : "\u4FDD\u5B58\u3055\u308C\u305F\u5FA9\u5143\u30C7\u30FC\u30BF\u306F\u3042\u308A\u307E\u305B\u3093\u3002";
      $("backup-restore").disabled = !data;
      $("backup-delete").disabled = !data;
      $("backup-error").textContent = "";
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
    $("backup-dialog").showModal();
  }
  function restoreBackup() {
    try {
      const data = backupStore?.read();
      if (!data) return;
      const tabs = data.tabs.map((t) => {
        const loaded = readBlockDocument(t.document), d = new Drawing(loaded.entities, loaded.blocks, loaded.layers, loaded.paper, loaded.palette);
        d.currentLayer = userLayers(d.layers).some((l) => l.id === t.currentLayer) ? t.currentLayer : "standard";
        d.creationAppearance = validateAppearance(t.creationAppearance || {});
        const v = t.view;
        return { id: crypto.randomUUID(), name: typeof t.name === "string" ? t.name.slice(0, 80) : "\u7121\u984C", drawing: d, view: v && [v.x, v.y, v.s].every(Number.isFinite) && v.s > 0 ? { ...v } : { x: 150, y: 350, s: 5 }, paperViewActive: t.paperViewActive !== false, saved: "", savedName: t.name || "\u7121\u984C" };
      });
      captureTab();
      const empty = documentTabs.length === 1 && !drawing.entities.length && !tabDirty(documentTabs[0]);
      documentTabs = empty ? tabs : [...documentTabs, ...tabs];
      const target = tabs[Math.min(tabs.length - 1, Math.max(0, Number.isInteger(data.active) ? data.active : 0))];
      activeTabId = "";
      tabStructure = "";
      switchDocument(target.id, { capture: false });
      backupStore.resume();
      $("backup-dialog").close();
      $("backup-error").textContent = "";
      status("\u524D\u56DE\u306E\u56F3\u9762\u3092\u5FA9\u5143\u3057\u307E\u3057\u305F\u3002\u56F3\u9762\u30D5\u30A1\u30A4\u30EB\u306B\u3082\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  }
  $("numeric-popup").onsubmit = submitNumeric;
  $("numeric-popup").addEventListener("input", refreshNumeric);
  $("numeric-popup").addEventListener("change", refreshNumeric);
  $("numeric-close").onclick = () => {
    setTool("select");
    canvas.focus();
  };
  $("numeric-reference").onclick = () => {
    closeNumeric();
    affineState.reference = [];
    status("\u57FA\u6E96\u70B9\u304B\u3089\u898B\u305F\u73FE\u5728\u306E\u65B9\u5411\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    canvas.focus();
  };
  $("measure-mode").onchange = resetMeasure;
  $("measure-reset").onclick = resetMeasure;
  $("measure-close").onclick = () => setTool("select");
  $("measure-copy").onclick = async () => {
    const t = $("measure-result");
    t.focus();
    t.select();
    try {
      if (!navigator.clipboard) throw Error();
      await navigator.clipboard.writeText(t.value);
      status("\u8A08\u6E2C\u7D50\u679C\u3092\u30B3\u30D4\u30FC\u3057\u307E\u3057\u305F");
    } catch {
      status("\u7D50\u679C\u3092\u9078\u629E\u3057\u307E\u3057\u305F\u3002Ctrl+C\u3067\u30B3\u30D4\u30FC\u3067\u304D\u307E\u3059\u3002");
    }
  };
  $("filter-open").onclick = openFilter;
  $("filter-close").onclick = () => $("filter-dialog").close();
  $("filter-form").addEventListener("change", refreshFilter);
  $("filter-form").onsubmit = (e) => {
    e.preventDefault();
    refreshFilter();
    selected = combineSelection(selected, filterMatches, $("filter-action").value);
    $("filter-dialog").close();
    panel();
    update();
  };
  $("backup-open").onclick = showBackup;
  $("backup-close").onclick = () => $("backup-dialog").close();
  $("backup-new").onclick = () => {
    if (backupStore?.expected) backupStore.paused = true;
    $("backup-dialog").close();
    status("\u524D\u56DE\u30C7\u30FC\u30BF\u3092\u4FDD\u6301\u3057\u3066\u7D9A\u3051\u307E\u3059\u3002\u81EA\u52D5\u4FDD\u5B58\u306E\u518D\u958B\u306F\u300C\u8A2D\u5B9A \u2192 \u81EA\u52D5\u5FA9\u5143\u300D\u304B\u3089\u9078\u3079\u307E\u3059\u3002");
  };
  $("backup-restore").onclick = restoreBackup;
  $("backup-enabled").onchange = () => {
    try {
      backupStore?.setEnabled($("backup-enabled").checked);
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  $("backup-resume").onclick = () => {
    try {
      if (backupStore?.read() && !confirm("\u524D\u56DE\u306E\u30D0\u30C3\u30AF\u30A2\u30C3\u30D7\u3092\u73FE\u5728\u306E\u4F5C\u696D\u5185\u5BB9\u3067\u66F4\u65B0\u3057\u307E\u3059\u3002\u3088\u308D\u3057\u3044\u3067\u3059\u304B\uFF1F")) return;
      backupStore.resume();
      backupStore.setEnabled(true);
      saveBackup();
      showBackup();
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  $("backup-delete").onclick = () => {
    if (confirm("\u4FDD\u5B58\u3055\u308C\u3066\u3044\u308B\u5FA9\u5143\u30C7\u30FC\u30BF\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F \u73FE\u5728\u306E\u56F3\u9762\u306F\u6B8B\u308A\u307E\u3059\u3002")) try {
      backupStore.remove();
      showBackup();
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  try {
    backupStore = new BackupStore(durableStorage);
    if (backupStore.expected) showBackup();
    else backupStore.lastContent = JSON.stringify({ tabs: backupSnapshot(), active: documentTabs.findIndex((t) => t.id === activeTabId) });
  } catch (e) {
    status("\u81EA\u52D5\u5FA9\u5143\u3092\u5229\u7528\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message);
  }
  if (typeof setInterval === "function") setInterval(saveBackup, 3e4);
  window.addEventListener("pagehide", saveBackup);
