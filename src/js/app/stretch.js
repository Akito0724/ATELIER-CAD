  function cancelStretch() {
    stretch = null;
    $("stretch-popup").hidden = true;
    $("stretch-hint").hidden = true;
    $("geometry").inert = false;
  }
  function stretchHint(message) {
    $("stretch-message").textContent = message;
    $("stretch-hint").hidden = false;
    $("stretch-confirm").hidden = stretch?.phase !== "preview";
    status(message);
  }
  function openStretch(d, pixel) {
    if (tool !== "stretch") return false;
    try {
      requireLayerSelection(/* @__PURE__ */ new Set([d.id, ...d.refs.flatMap((r) => [r.entityId, r.otherId].filter(Boolean))]));
    } catch (err) {
      status(err.message);
      return false;
    }
    if (d.block || ["diameter", "radius"].includes(d.kind) && d.refs.some((r) => drawing.entities.some((e) => e.id === r.entityId && e.block))) {
      status("\u5F62\u72B6\u3092\u5909\u66F4\u3059\u308B\u306B\u306F\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    if (!stretchSupported(d)) {
      status("\u6C34\u5E73\u30FB\u5782\u76F4\u30FB\u5B9F\u8DDD\u96E2\u3001\u5186\u306E\u76F4\u5F84\u30FB\u534A\u5F84\u5BF8\u6CD5\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    let value;
    try {
      value = dimensionLayout(d, drawing.entities).value;
    } catch (err) {
      status(err.message);
      return false;
    }
    if (d.refs.some((r) => r.kind === "intersection")) {
      status("\u4EA4\u70B9\u3092\u57FA\u6E96\u306B\u3057\u305F\u5BF8\u6CD5\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002\u7AEF\u70B9\u30FB\u4E2D\u70B9\u306E\u5BF8\u6CD5\u3092\u4F7F\u3063\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    const radial = ["diameter", "radius"].includes(d.kind);
    if (radial && drawing.entities.find((e) => e.id === d.refs[0].entityId)?.type !== "circle") {
      status("\u5186\u5F27\u306E\u534A\u5F84\u5909\u66F4\u306F\u5BFE\u8C61\u5916\u3067\u3059\u3002\u5186\u306E\u5BF8\u6CD5\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return false;
    }
    selected = /* @__PURE__ */ new Set([d.id]);
    panel();
    stretch = { phase: "input", radial, dimensionId: d.id, current: value, box: null, preview: null };
    $("geometry").inert = true;
    const form = $("stretch-popup");
    form.hidden = false;
    form.style.left = Math.max(8, Math.min(w - 196, pixel.x + 12)) + "px";
    form.style.top = Math.max(8, Math.min(h - 136, pixel.y + 12)) + "px";
    $("stretch-label").textContent = radial ? d.kind === "diameter" ? "\u76F4\u5F84 \u2300 (mm)" : "\u534A\u5F84 R (mm)" : "\u5BF8\u6CD5 (mm)";
    $("stretch-value").value = String(value);
    $("stretch-error").textContent = "";
    $("stretch-value").focus();
    $("stretch-value").select();
    update();
    return true;
  }
  function submitStretch(event) {
    event.preventDefault();
    if (!stretch) return;
    const raw = $("stretch-value").value.trim(), target = Number(raw);
    if (!raw || !Number.isFinite(target) || target <= 0 || target > 1e7) {
      $("stretch-error").textContent = "0\u3088\u308A\u5927\u304D\u3044\u5BF8\u6CD5\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (Math.abs(target - stretch.current) < 1e-9) {
      $("stretch-error").textContent = "\u73FE\u5728\u3068\u7570\u306A\u308B\u5BF8\u6CD5\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    stretch.target = target;
    if (stretch.radial) {
      try {
        stretch.preview = circleStretchPreview(drawing.entities, stretch.dimensionId, target);
        assertLayerChanges(drawing.entities, stretch.preview.entities, drawing.layers);
        stretch.phase = "preview";
        $("stretch-popup").hidden = true;
        canvas.focus();
        stretchHint(`${stretch.current} \u2192 ${target} mm\uFF5C\u4E2D\u5FC3\u56FA\u5B9A\u3002Enter\u3067\u78BA\u5B9A\u3001Esc\u3067\u53D6\u6D88\u3002`);
        draw();
      } catch (err) {
        $("stretch-error").textContent = err.message;
      }
      return;
    }
    stretch.phase = "range";
    $("stretch-popup").hidden = true;
    canvas.focus();
    stretchHint(`\u5909\u66F4\u5F8C ${target} mm\uFF1A\u52D5\u304B\u3059\u7AEF\u70B9\u30FB\u5186\u4E2D\u5FC3\u30FB\u30D6\u30ED\u30C3\u30AF\u4E2D\u5FC3\u3092\u30C9\u30E9\u30C3\u30B0\u3067\u56F2\u3093\u3067\u304F\u3060\u3055\u3044\u3002Esc\u3067\u30AD\u30E3\u30F3\u30BB\u30EB\u3002`);
    draw();
  }
  function finishStretchRange(p) {
    if (!stretch?.box) return;
    stretch.box.b = p;
    try {
      const visibleResult = stretchPreview(drawing.entities, stretch.dimensionId, stretch.target, stretch.box.a, p, sceneEntities());
      stretch.preview = { ...visibleResult, entities: drawing.entities.map((e) => visibleResult.entities.find((q) => q.id === e.id) || e) };
      assertLayerChanges(drawing.entities, stretch.preview.entities, drawing.layers);
      stretch.phase = "preview";
      stretchHint(`${stretch.current} \u2192 ${stretch.target} mm\uFF5C${stretch.preview.chosen.length}\u70B9\uFF08\u7AEF\u70B9\u30FB\u5186\uFF0F\u30D6\u30ED\u30C3\u30AF\u4E2D\u5FC3\uFF09\u3092\u79FB\u52D5\u3002Enter\u3067\u78BA\u5B9A\u3001\u56F2\u307F\u76F4\u3057\u3067\u518D\u9078\u629E\u3001Esc\u3067\u53D6\u6D88\u3002`);
    } catch (err) {
      stretch.preview = null;
      stretch.phase = "range";
      stretchHint(err.message + " Esc\u3067\u30AD\u30E3\u30F3\u30BB\u30EB\u3002");
    }
    draw();
  }
  function confirmStretch() {
    if (stretch?.phase !== "preview") return;
    const result2 = stretch.preview;
    cancelStretch();
    commit(result2.entities, `${result2.current} \u2192 ${result2.target} mm\u306B\u30B9\u30C8\u30EC\u30C3\u30C1\u3057\u307E\u3057\u305F`);
    panel();
    canvas.focus();
  }
  function paintStretch() {
    if (!stretch || stretch.phase === "input") return;
    const b = stretch.box;
    if (b) {
      const a = screen(b.a), p = screen(b.b);
      ctx.save();
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.fillStyle = uiColor("#ffc87315");
      ctx.setLineDash([5, 4]);
      ctx.fillRect(a.x, a.y, p.x - a.x, p.y - a.y);
      ctx.strokeRect(a.x, a.y, p.x - a.x, p.y - a.y);
      ctx.setLineDash([]);
      for (const q of endpointsInWindow(sceneEntities(), b.a, b.b)) {
        const t = screen(q.point);
        ctx.fillStyle = uiColor("#ffc873");
        ctx.fillRect(t.x - 4, t.y - 4, 8, 8);
      }
      ctx.restore();
    }
    if (stretch.preview) {
      for (const e of drawing.entities.filter((e2) => stretch.preview.changedIds.includes(e2.id))) paint(e, uiColor("#ad6e76"), true);
      for (const e of stretch.preview.entities.filter((e2) => stretch.preview.changedIds.includes(e2.id))) paint(e, uiColor("#66e0c4"), false, stretch.preview.entities);
    }
  }
  $("stretch-popup").onsubmit = submitStretch;
  $("stretch-input-cancel").onclick = $("stretch-cancel").onclick = () => {
    cancelStretch();
    canvas.focus();
    draw();
    status("\u30B9\u30C8\u30EC\u30C3\u30C1\u3092\u30AD\u30E3\u30F3\u30BB\u30EB\u3057\u307E\u3057\u305F");
  };
  $("stretch-confirm").onclick = confirmStretch;
