  // .sites-checkout/dist/selection-filter.mjs
  function filterSelection(es, layers, current, { type = "", layer = "", color = "", lineType = "", scope = "all" } = {}) {
    const blocked = new Set(es.filter((e) => e.block && (!layerFor(e, layers).visible || layerFor(e, layers).locked)).map((e) => e.block.id));
    const eligible = (e) => {
      const l = layerFor(e, layers);
      return l.visible && !l.locked && (!e.block || !blocked.has(e.block.id));
    };
    const matches = es.filter((e) => eligible(e) && (scope !== "selection" || current.has(e.id)) && (!type || e.type === type) && (!layer || userLayerId(e) === layer) && (!color || layerFor(e, layers).color.toLowerCase() === color.toLowerCase()) && (!lineType || layerFor(e, layers).lineType === lineType));
    return blockSelection(es, new Set(matches.map((e) => e.id)));
  }
  function combineSelection(current, matched, mode = "replace") {
    if (mode === "add") return /* @__PURE__ */ new Set([...current, ...matched]);
    if (mode === "remove") return new Set([...current].filter((id) => !matched.has(id)));
    return new Set(matched);
  }

