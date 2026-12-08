  // .sites-checkout/dist/layers.mjs
  var presets = [["geometry", "\u56F3\u5F62", "#d6e3ee", "solid", 1.4], ["center", "\u4E2D\u5FC3\u7DDA", "#d6e3ee", "dashdot", 1], ["dimension", "\u5BF8\u6CD5", "#eac48d", "solid", 1.2], ["text", "\u6587\u5B57", "#d6e3ee", "solid", 1.2], ["leader", "\u6CE8\u8A18", "#d6e3ee", "solid", 1.2], ["hatch", "\u30CF\u30C3\u30C1\u30F3\u30B0", "#8997aa", "solid", 1], ["construction", "\u88DC\u52A9\u7DDA", "#d68888", "solid", 1]];
  var standardLayer = () => ({ id: "standard", kind: "user", name: "\u6A19\u6E96", color: null, lineType: null, width: null, visible: true, locked: false });
  var userLayerId = (e) => e.userLayer || "standard";
  var userLayers = (layers) => layers.filter((l) => l.kind === "user");
  function defaultLayers() {
    return [...presets.map(([id, name, color, lineType, width2]) => ({ id, name, color, lineType, width: width2, visible: true, locked: false })), standardLayer()];
  }
  function entityLayer(e) {
    if (e.type === "line" && e.feature === "center") return "center";
    return { hatch: "hatch", centermark: "center", dimension: "dimension", text: "text", leader: "leader", construction: "construction" }[e.type] || "geometry";
  }
  function validateLayers(input) {
    if (input === void 0) return defaultLayers();
    if (!Array.isArray(input) || input.length > 207) throw Error("\u30EC\u30A4\u30E4\u30FC\u306F200\u4EF6\u307E\u3067\u3067\u3059\u3002");
    const fixed = input.filter((l) => l?.kind !== "user");
    if (![6, 7].includes(fixed.length)) throw Error("\u6A5F\u80FD\u5206\u985E\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    if (fixed.length === 6 && !fixed.some((l) => l.id === "hatch")) fixed.push(defaultLayers().find((l) => l.id === "hatch"));
    const goodColor = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c), goodWidth = (n2) => typeof n2 === "number" && Number.isFinite(n2) && n2 >= 0.5 && n2 <= 6;
    const opacity = (l) => {
      if (l.dimmed === void 0) return {};
      if (typeof l.dimmed !== "boolean") throw Error("\u534A\u900F\u660E\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      return { dimmed: l.dimmed };
    };
    const dash = (l) => {
      if (l.dashScale === void 0) return {};
      if (l.dashScale === null && l.kind === "user") return { dashScale: null };
      if (typeof l.dashScale !== "number" || !Number.isFinite(l.dashScale) || l.dashScale < 0.1 || l.dashScale > 10) throw Error("\u7834\u7DDA\u500D\u7387\u306F0.1\u301C10\u3067\u3059\u3002");
      return { dashScale: l.dashScale };
    };
    const result2 = defaultLayers().filter((l) => l.kind !== "user").map((base) => {
      const matches = fixed.filter((l2) => l2?.id === base.id);
      if (matches.length !== 1) throw Error("\u6A5F\u80FD\u5206\u985E\u306EID\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      const l = matches[0];
      if (typeof l.visible !== "boolean" || typeof l.locked !== "boolean" || !goodColor(l.color) || !["solid", "dashed", "dashdot"].includes(l.lineType) || !goodWidth(l.width)) throw Error("\u8272\u30FB\u7DDA\u7A2E\u30FB\u7DDA\u5E45\uFF080.125\u301C1.5 mm\uFF09\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return { ...base, visible: l.visible, locked: l.locked, color: l.color, lineType: l.lineType, width: l.width, ...dash(l), ...opacity(l) };
    });
    let custom = input.filter((l) => l?.kind === "user");
    if (!custom.length) custom = [standardLayer()];
    if (!custom.some((l) => l.id === "standard")) throw Error("\u6A19\u6E96\u30EC\u30A4\u30E4\u30FC\u304C\u5FC5\u8981\u3067\u3059\u3002");
    const ids = new Set(result2.map((l) => l.id));
    for (const l of custom) {
      if (typeof l.id !== "string" || !l.id || l.id.length > 160 || ids.has(l.id) || typeof l.name !== "string" || !l.name.trim() || l.name.length > 80 || typeof l.visible !== "boolean" || typeof l.locked !== "boolean" || l.color !== null && !goodColor(l.color) || l.lineType !== null && !["solid", "dashed", "dashdot"].includes(l.lineType) || l.width !== null && !goodWidth(l.width)) throw Error("\u30E6\u30FC\u30B6\u30FC\u30EC\u30A4\u30E4\u30FC\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      ids.add(l.id);
      result2.push({ id: l.id, kind: "user", name: l.id === "standard" ? "\u6A19\u6E96" : l.name.trim(), visible: l.visible, locked: l.locked, color: l.color, lineType: l.lineType, width: l.width, ...dash(l), ...opacity(l) });
    }
    return result2;
  }
  function layerFor(e, layers) {
    const base = layers.find((l) => l.id === entityLayer(e)), custom = layers.find((l) => l.kind === "user" && l.id === userLayerId(e)) || standardLayer();
    return { ...base, name: custom.name + " / " + base.name, visible: base.visible && custom.visible, locked: base.locked || custom.locked, dimmed: !!(base.dimmed || custom.dimmed), color: e.appearance?.color ?? custom.color ?? base.color, lineType: e.appearance?.lineType ?? custom.lineType ?? base.lineType, width: e.appearance?.width ?? custom.width ?? base.width, dashScale: custom.dashScale ?? base.dashScale ?? 1, colorOverride: !!e.appearance?.color || custom.color !== null, entityColorOverride: !!e.appearance?.color, entityLineTypeOverride: !!e.appearance?.lineType };
  }
  function assignUserLayer(es, ids, id, layers) {
    if (!userLayers(layers).some((l) => l.id === id)) throw Error("\u79FB\u52D5\u5148\u306E\u30EC\u30A4\u30E4\u30FC\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    assertLayerSelection(es, ids, layers);
    const next = es.map((e) => ids.has(e.id) ? { ...e, userLayer: id } : e);
    assertLayerCreation(next.filter((e) => ids.has(e.id)), layers);
    return next;
  }
  function removeUserLayer(es, layers, id, target) {
    if (id === "standard") throw Error("\u6A19\u6E96\u30EC\u30A4\u30E4\u30FC\u306F\u524A\u9664\u3067\u304D\u307E\u305B\u3093\u3002");
    if (!userLayers(layers).some((l) => l.id === id)) throw Error("\u524A\u9664\u3059\u308B\u30EC\u30A4\u30E4\u30FC\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    if (target === id || !userLayers(layers).some((l) => l.id === target)) throw Error("\u5225\u306E\u79FB\u52D5\u5148\u30EC\u30A4\u30E4\u30FC\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const ids = new Set(es.filter((e) => userLayerId(e) === id).map((e) => e.id));
    return { entities: assignUserLayer(es, ids, target, layers), layers: validateLayers(layers.filter((l) => l.id !== id)) };
  }
  function layerDash(layer) {
    return (layer.lineType === "dashed" ? [8, 4] : layer.lineType === "dashdot" ? [12, 3, 2, 3] : []).map((v) => v * (layer.dashScale || 1));
  }
  function visibleByLayer(es, layers) {
    return es.filter((e) => layerFor(e, layers).visible);
  }
  function lockedBlockIds(es, layers) {
    return new Set(es.filter((e) => e.block && layerFor(e, layers).locked).map((e) => e.block.id));
  }
  function assertLayerSelection(es, ids, layers) {
    const locked = lockedBlockIds(es, layers);
    for (const e of es.filter((e2) => ids.has(e2.id))) {
      const l = layerFor(e, layers);
      if (l.locked || e.block && locked.has(e.block.id)) throw Error("\u30ED\u30C3\u30AF\u3055\u308C\u305F\u30EC\u30A4\u30E4\u30FC\u3092\u542B\u307F\u307E\u3059\u3002\u300C\u30EC\u30A4\u30E4\u30FC\u300D\u3067\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      if (!l.visible && !e.block) throw Error("\u300C" + l.name + "\u300D\u30EC\u30A4\u30E4\u30FC\u3092\u8868\u793A\u3057\u3066\u304B\u3089\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
  }
  function assertLayerCreation(es, layers) {
    const visibleGroups = new Set(es.filter((e) => e.block && layerFor(e, layers).visible).map((e) => e.block.id));
    for (const e of es) {
      const l = layerFor(e, layers);
      if (l.locked) throw Error("\u300C" + l.name + "\u300D\u30EC\u30A4\u30E4\u30FC\u304C\u30ED\u30C3\u30AF\u4E2D\u3067\u3059\u3002\u300C\u30EC\u30A4\u30E4\u30FC\u300D\u3067\u89E3\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      if (!l.visible && !(e.block && visibleGroups.has(e.block.id))) throw Error("\u300C" + l.name + "\u300D\u30EC\u30A4\u30E4\u30FC\u304C\u975E\u8868\u793A\u3067\u3059\u3002\u300C\u30EC\u30A4\u30E4\u30FC\u300D\u3067\u8868\u793A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
  }
  function assertLayerChanges(before, after, layers) {
    const next = new Map(after.map((e) => [e.id, e])), old = new Set(before.map((e) => e.id)), changed = new Set(before.filter((e) => !next.has(e.id) || JSON.stringify(e) !== JSON.stringify(next.get(e.id))).map((e) => e.id));
    assertLayerSelection(before, changed, layers);
    assertLayerCreation(after.filter((e) => !old.has(e.id) || before.find((q) => q.id === e.id)?.userLayer !== e.userLayer), layers);
  }
  var layerDisplayState = (l) => !l.visible ? "hidden" : l.dimmed ? "dimmed" : "visible";
  function cycleLayerDisplay(l) {
    return !l.visible ? { ...l, visible: true, dimmed: false } : l.dimmed ? { ...l, visible: false, dimmed: false } : { ...l, visible: true, dimmed: true };
  }

