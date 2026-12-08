  function backupSnapshot() {
    captureTab();
    return documentTabs.map((t) => ({ name: t.name, document: {...documentData(t.drawing.entities, t.drawing.blocks, t.drawing.layers, t.drawing.paper),palette:t.drawing.palette}, currentLayer: t.drawing.currentLayer, creationAppearance: t.drawing.creationAppearance || {}, view: t.view, paperViewActive: t.paperViewActive }));
  }
  // Recovery: the control copy is only kept while some drawing has unsaved content.
  // On start-up a left-over copy (= the previous session ended without saving) moves to
  // RECOVERY_PENDING and is offered in a non-blocking bar; autosave of the new session continues.
  var RECOVERY_PENDING = "atelier-cad-recovery-pending";
  function backupWorth() {
    return documentTabs.some((t) => t.drawing.entities.length && tabDirty(t));
  }
  function saveBackup() {
    if (!backupStore) return;
    try {
      captureTab();
      if (!backupWorth()) {
        if (backupStore.expected && !backupStore.paused && durableStorage.getItem(BACKUP_KEY) === backupStore.expected) backupStore.remove();
        return;
      }
      backupStore.save(backupSnapshot(), documentTabs.findIndex((t) => t.id === activeTabId));
    } catch (e) {
      status("\u81EA\u52D5\u4FDD\u5B58\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message);
      $("backup-error").textContent = e.message;
    }
  }
  function readRecovery(key) {
    const raw = durableStorage.getItem(key);
    return raw ? new BackupStore({ getItem: () => raw }).read() : null;
  }
  function recoveryHasContent(data) {
    return !!data?.tabs.some((t) => Array.isArray(t.document?.entities) && t.document.entities.length);
  }
  function recoverySummary(data) {
    const d = new Date(data.time), names = data.tabs.map((t) => t.name || "\u7121\u984C");
    return d.toLocaleString("ja-JP", { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) + "\u3000" + names.slice(0, 3).join("\u3001") + (names.length > 3 ? " \u307B\u304B" + (names.length - 3) + "\u4EF6" : "");
  }
  function pendingRecovery() {
    try {
      return readRecovery(RECOVERY_PENDING);
    } catch {
      return null;
    }
  }
  function refreshRecoveryBar() {
    const data = pendingRecovery();
    $("recovery-bar").hidden = !data;
    if (data) $("recovery-info").textContent = recoverySummary(data);
  }
  function discardRecovery() {
    try {
      durableStorage.removeItem(RECOVERY_PENDING);
    } catch (e) {
      status(e.message);
    }
    $("recovery-bar").hidden = true;
  }
  function showBackup() {
    try {
      if (!backupStore) backupStore = new BackupStore(durableStorage);
      $("backup-enabled").checked = backupStore.enabled;
      let pending = null, current = null, problem = "";
      try {
        pending = readRecovery(RECOVERY_PENDING);
      } catch (e) {
        problem = e.message;
      }
      try {
        current = backupStore.read();
      } catch (e) {
        problem ||= e.message;
      }
      $("backup-info").textContent = pending ? "\u524D\u56DE\u4FDD\u5B58\u305B\u305A\u306B\u9589\u3058\u305F\u4F5C\u696D\uFF1A" + recoverySummary(pending) : current ? "\u4ECA\u306E\u4F5C\u696D\u306E\u63A7\u3048\uFF1A" + recoverySummary(current) : "\u63A7\u3048\u306F\u3042\u308A\u307E\u305B\u3093\uFF08\u3059\u3079\u3066\u4FDD\u5B58\u6E08\u307F\u3001\u307E\u305F\u306F\u672A\u5909\u66F4\uFF09\u3002";
      $("backup-restore").disabled = !pending;
      $("backup-delete").disabled = !pending && !current && !problem;
      $("backup-error").textContent = problem;
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
    $("backup-dialog").showModal();
  }
  function restoreBackup() {
    try {
      const data = readRecovery(RECOVERY_PENDING);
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
      discardRecovery();
      if ($("backup-dialog").open) $("backup-dialog").close();
      $("backup-error").textContent = "";
      saveBackup();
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
  $("backup-restore").onclick = restoreBackup;
  $("backup-enabled").onchange = () => {
    try {
      backupStore?.setEnabled($("backup-enabled").checked);
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  $("backup-delete").onclick = () => {
    if (confirm("\u63A7\u3048\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F \u73FE\u5728\u958B\u3044\u3066\u3044\u308B\u56F3\u9762\u306F\u6B8B\u308A\u307E\u3059\u3002")) try {
      if (durableStorage.getItem(RECOVERY_PENDING) !== null) discardRecovery();
      else backupStore?.remove();
      showBackup();
    } catch (e) {
      $("backup-error").textContent = e.message;
    }
  };
  $("recovery-restore").onclick = restoreBackup;
  $("recovery-discard").onclick = () => {
    discardRecovery();
    status("\u524D\u56DE\u306E\u63A7\u3048\u3092\u7834\u68C4\u3057\u307E\u3057\u305F\u3002");
    canvas.focus();
  };
  $("recovery-later").onclick = () => {
    $("recovery-bar").hidden = true;
    status("\u63A7\u3048\u306F\u6B8B\u3057\u3066\u3042\u308A\u307E\u3059\u3002\u6B6F\u8ECA \u2192\u300C\u81EA\u52D5\u5FA9\u5143\u300D\u304B\u3089\u3044\u3064\u3067\u3082\u5FA9\u5143\u3067\u304D\u307E\u3059\u3002");
    canvas.focus();
  };
  try {
    const left = durableStorage.getItem(BACKUP_KEY);
    if (left !== null) {
      let data = null;
      try {
        data = readRecovery(BACKUP_KEY);
      } catch {
      }
      if (recoveryHasContent(data)) durableStorage.setItem(RECOVERY_PENDING, left);
      durableStorage.removeItem(BACKUP_KEY);
    }
    backupStore = new BackupStore(durableStorage);
    refreshRecoveryBar();
  } catch (e) {
    status("\u81EA\u52D5\u5FA9\u5143\u3092\u5229\u7528\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message);
  }
  if (typeof setInterval === "function") setInterval(saveBackup, 3e4);
  window.addEventListener("pagehide", saveBackup);
