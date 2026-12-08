  function placePopover(id, at3 = lastPixel || { x: w * 0.5, y: h * 0.4 }) {
    if(productUI?.placeSaved(id))return;const f = $(id);
    f.style.left = Math.max(8, Math.min(w - (f.offsetWidth || 238) - 8, at3.x + 18)) + "px";
    f.style.top = Math.max(8, Math.min(h - (f.offsetHeight || 270) - 8, at3.y + 16)) + "px";
  }
  function closeNumeric() {
    numericState = null;
    $("numeric-popup").hidden = true;
  }
  function numericValues() {
    const out = {};
    for (const [k, v] of new FormData($("numeric-popup"))) out[k] = v;
    for (const k of ["value", "dx", "dy", "current", "target"]) if (k in out) {
      if (String(out[k]).trim() === "" || !Number.isFinite(Number(out[k]))) throw Error("\u6709\u52B9\u306A\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      out[k] = Number(out[k]);
    }
    return out;
  }
  function openNumeric(kind, at3 = null, value = null) {
    numericState = { kind, preview: null };
    const f = $("numeric-popup");
    f.hidden = false;
    $("numeric-title").textContent = kind === "offset" ? "\u30AA\u30D5\u30BB\u30C3\u30C8\u8DDD\u96E2" : kind === "guide" ? "\u88DC\u52A9\u7DDA\u306E\u89D2\u5EA6" : names2[tool];
    let html = kind === "offset" ? field("value", "\u8DDD\u96E2 (mm)", offsetDistance) : kind === "guide" ? field("value", "\u89D2\u5EA6 (\xB0)", Number($("guide-angle").value) || 0) : kind === "move" ? field("dx", "\u0394X (mm)", 0) + field("dy", "\u0394Y (mm)", 0) : field("value", tool === "rotate" ? "\u56DE\u8EE2\u89D2 (\xB0)" : "\u500D\u7387", value ?? (tool === "rotate" ? 90 : 1));
    if (kind === "affine") {
      html += '<label class="check"><input type="checkbox" name="copy">\u5143\u306E\u56F3\u5F62\u3092\u6B8B\u3057\u3066\u8907\u5199</label>';
      if (tool === "scale") html += '<label class="check"><input type="checkbox" name="scaleText">\u6587\u5B57\u30FB\u77E2\u5370\u3082\u62E1\u5927\u7E2E\u5C0F</label><details class="wide"><summary>\u57FA\u6E96\u9577\u304B\u3089\u500D\u7387\u3092\u8A08\u7B97</summary><div class="compact-fields">' + field("current", "\u73FE\u5728\u306E\u9577\u3055 (mm)", 100) + field("target", "\u5909\u66F4\u5F8C (mm)", 100) + '</div><button id="scale-reference" type="button">\u500D\u7387\u306B\u53CD\u6620</button></details>';
    }
    $("numeric-fields").innerHTML = html;
    $("numeric-error").textContent = "";
    $("numeric-apply").textContent = kind === "offset" ? "\u8DDD\u96E2\u3092\u6C7A\u5B9A \u21B5" : kind === "guide" ? "\u89D2\u5EA6\u3092\u8A2D\u5B9A \u21B5" : "\u78BA\u5B9A \u21B5";
    $("numeric-reference").hidden = kind !== "affine" || tool !== "rotate";
    $("numeric-help").textContent = kind === "offset" ? "\u8DDD\u96E2\u3092\u6C7A\u5B9A \u2192 \u4F5C\u6210\u5074\u3092\u30AF\u30EA\u30C3\u30AF" : "Enter \u78BA\u5B9A \xB7 Esc \u53D6\u6D88";
    placePopover("numeric-popup", at3 || lastPixel || void 0);
    const input = $("numeric-fields").querySelector("input");
    input?.focus();
    input?.select();
    const ref = $("scale-reference");
    if (ref) ref.onclick = () => {
      try {
        const v = numericValues(), n2 = referenceScale(v.current, v.target);
        $("numeric-fields").querySelector("[name=value]").value = n2;
        refreshNumeric();
      } catch (e) {
        $("numeric-error").textContent = e.message;
      }
    };
    refreshNumeric();
  }
  function refreshNumeric() {
    if (!numericState) return;
    numericState.preview = null;
    try {
      const v = numericValues();
      if (numericState.kind === "affine" && affineState?.base) {
        numericState.preview = affineSelection(drawing.entities, selected, affineState.base, { angle: tool === "rotate" ? v.value : 0, factor: tool === "scale" ? v.value : 1, copy: !!v.copy, scaleText: !!v.scaleText });
        assertLayerChanges(drawing.entities, numericState.preview.entities, drawing.layers);
      }
      if (numericState.kind === "move" && selected.size) numericState.preview = transformSelection(drawing.entities, selected, v.dx, v.dy, tool === "copy");
      if (numericState.kind === "guide") {
        if (!Number.isFinite(v.value)) throw Error("\u89D2\u5EA6\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      if (numericState.kind === "offset") {
        if (!(v.value > 0)) throw Error("\u8DDD\u96E2\u306F0\u3088\u308A\u5927\u304D\u304F\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      $("numeric-error").textContent = "";
    } catch (e) {
      numericState.preview = null;
      $("numeric-error").textContent = e.message;
    }
    draw();
  }
  function submitNumeric(event) {
    event?.preventDefault();
    if (!numericState) return;
    try {
      const v = numericValues(), kind = numericState.kind;
      if (kind === "offset") {
        setOffset(v.value);
        closeNumeric();
        panel();
        status("\u4F5C\u6210\u3059\u308B\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      } else if (kind === "guide") {
        if (Math.abs(v.value) > 1e7) throw Error("\u89D2\u5EA6\u304C\u5927\u304D\u3059\u304E\u307E\u3059\u3002");
        $("guide-angle").value = String(v.value);
        closeNumeric();
        status("\u901A\u904E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u88DC\u52A9\u7DDA\u3092\u914D\u7F6E\u3057\u307E\u3059\u3002");
      } else if (kind === "move") transform(v.dx, v.dy);
      else {
        refreshNumeric();
        if (!numericState.preview) throw Error($("numeric-error").textContent || "\u5024\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        const r = numericState.preview;
        commit(r.entities, names2[tool] + "\u3092\u9069\u7528\u3057\u307E\u3057\u305F");
        selected = r.ids;
        setTool("select");
      }
      canvas.focus();
      draw();
    } catch (e) {
      $("numeric-error").textContent = e.message;
    }
  }
  function extensionClick(p) {
    if (numericState?.kind === "guide") {
      status("\u89D2\u5EA6\u3092Enter\u3067\u6C7A\u5B9A\u3057\u3066\u304B\u3089\u901A\u904E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      return true;
    }
    if (tool === "measure") {
      try {
        measureClick(p);
      } catch (e) {
        resetMeasure();
        throw e;
      }
      return true;
    }
    if (!["rotate", "scale"].includes(tool)) return false;
    if (!selected.size) {
      const id = pick(p);
      if (id) {
        selected = blockSelection(drawing.entities, /* @__PURE__ */ new Set([id]));
        requireLayerSelection();
      }
      panel();
      update();
      return true;
    }
    requireLayerSelection();
    affineState ??= { base: null, reference: null };
    if (!affineState.base) {
      affineState.base = { ...p };
      start = p;
      openNumeric("affine", screen(p));
      panel();
      return true;
    }
    if (affineState.reference) {
      if (distance(p, affineState.base) < 1e-8) throw Error("\u57FA\u6E96\u70B9\u304B\u3089\u96E2\u308C\u305F\u65B9\u5411\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      affineState.reference.push(p);
      if (affineState.reference.length === 1) status("\u5909\u66F4\u5F8C\u306E\u65B9\u5411\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      else {
        const [a, b] = affineState.reference, o = affineState.base;
        let angle2 = (Math.atan2(b.y - o.y, b.x - o.x) - Math.atan2(a.y - o.y, a.x - o.x)) * 180 / Math.PI;
        angle2 = (angle2 + 540) % 360 - 180;
        affineState.reference = null;
        openNumeric("affine", screen(p), angle2);
      }
      draw();
      return true;
    }
    status("\u5165\u529B\u6B04\u3067\u5024\u3092\u78BA\u8A8D\u3057\u3066Enter\u3067\u78BA\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return true;
  }
  function paintExtensionPreview() {
    const preview = numericState?.preview;
    if (preview) {
      const ids = preview.ids;
      for (const e of preview.entities.filter((e2) => ids.has(e2.id))) paint(e, uiColor("#ffc873"), true, preview.entities);
    }
    if (affineState?.base) {
      const p = screen(affineState.base);
      ctx.save();
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.stroke();
      if (affineState.reference && pointer) {
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        pathLine(p, screen(pointer));
        ctx.stroke();
      }
      ctx.restore();
    }
    if (measureState) {
      const ps = measureState.points;
      ctx.save();
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ps.forEach((p, i) => {
        const q = screen(p);
        ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
        if (i) pathLine(screen(ps[i - 1]), q);
      });
      if (ps.length && pointer && !measureState.result) pathLine(screen(ps.at(-1)), screen(pointer));
      for (const edge of measureState.edges) pathLine(screen(edge[0]), screen(edge[1]));
      ctx.stroke();
      ctx.restore();
    }
  }
  function extensionKey(e) {
    if ($("block-edit-dialog").open) return true;
    if (selectionDrag && (e.key === "Escape" || (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z")) {
      e.preventDefault();
      selectionDrag = null;
      clearAid();
      draw();
      status("\u30C9\u30E9\u30C3\u30B0\u79FB\u52D5\u3092\u53D6\u308A\u6D88\u3057\u307E\u3057\u305F");
      return true;
    }
    if ($("filter-dialog").open || $("backup-dialog").open) return true;
    if (e.key === "Escape" && (numericState || ["rotate", "scale", "measure"].includes(tool))) {
      e.preventDefault();
      setTool("select");
      canvas.focus();
      status("\u64CD\u4F5C\u3092\u53D6\u308A\u6D88\u3057\u307E\u3057\u305F");
      return true;
    }
    if (numericState && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      setTool("select");
      return true;
    }
    if (numericState && e.key === "Enter" && !["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(e.target.tagName)) {
      e.preventDefault();
      submitNumeric();
      return true;
    }
    return false;
  }
  function dimensionFormatFields(format) {
    const f = validateDimensionFormat(format);
    const str = (name, label, value) => `<label class="field">${label}<input name="${name}" type="text" maxlength="80" value="${esc(value)}"></label>`;
    return '<details class="dimension-format"><summary>\u516C\u5DEE\u30FB\u306F\u3081\u3042\u3044\u30FB\u63A5\u982D\u8F9E\uFF0F\u63A5\u5C3E\u8F9E</summary><div class="compact-fields">' + choices("tolMode", "\u8868\u793A", { none: "\u901A\u5E38", symmetric: "\u5BFE\u79F0\u516C\u5DEE \xB1", limits: "\u4E0A\u9650\u30FB\u4E0B\u9650\uFF08\u4E0A\u4E0B2\u6BB5\uFF09", fit: "\u306F\u3081\u3042\u3044\u8A18\u53F7" }, f.mode) + field("tolUpper", "\u4E0A\u9650 / \xB1\u5024", f.upper) + field("tolLower", "\u4E0B\u9650", f.lower) + str("tolFit", "\u306F\u3081\u3042\u3044\uFF08\u4F8B H7\uFF09", f.fit) + str("tolPrefix", "\u63A5\u982D\u8F9E\uFF08\u4F8B 4\xD7\uFF09", f.prefix) + str("tolSuffix", "\u63A5\u5C3E\u8F9E\uFF08\u4F8B \u6DF1\u30555\uFF09", f.suffix) + choices("tolReference", "\u53C2\u8003\u5BF8\u6CD5", { no: "\u901A\u5E38", yes: "\u62EC\u5F27\u4ED8\u304D" }, f.reference ? "yes" : "no") + "</div></details>";
  }
  function readDimensionFormat(v, fallback) {
    if (v.tolMode === void 0) return fallback;
    return validateDimensionFormat({ mode: v.tolMode, upper: v.tolUpper, lower: v.tolLower, fit: v.tolFit, prefix: v.tolPrefix, suffix: v.tolSuffix, reference: v.tolReference === "yes" });
  }
  function openMeasure() {
    const f = $("measure-popup");
    f.hidden = false;
    $("measure-mode").value = "distance";
    $("measure-result").value = "2\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044";
    placePopover("measure-popup");
  }
  function resetMeasure() {
    if (!measureState) return;
    measureState = { mode: $("measure-mode").value, points: [], edges: [] };
    start = null;
    $("measure-result").value = measureState.mode === "distance" ? "2\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044" : measureState.mode === "edges" ? "2\u672C\u306E\u76F4\u7DDA\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044" : "\u59CB\u70B9 \u2192 \u9802\u70B9 \u2192 \u7D42\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044";
    draw();
  }
  function measurementEdge(p) {
    const id = pick(p, (e2) => ["line", "rect", "polyline", "construction"].includes(e2.type)), e = drawing.entities.find((e2) => e2.id === id);
    if (!e) throw Error("\u7DDA\u5206\u30FB\u8FBA\u307E\u305F\u306F\u88DC\u52A9\u7DDA\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
    if (e.type === "construction") {
      const a = e.angle * Math.PI / 180;
      return [{ x: e.x, y: e.y }, { x: e.x + Math.cos(a), y: e.y + Math.sin(a) }];
    }
    return segments(e).sort((a, b) => hit({ type: "line", ...a[0], x2: a[1].x, y2: a[1].y }, p) - hit({ type: "line", ...b[0], x2: b[1].x, y2: b[1].y }, p))[0];
  }
  function measureClick(p) {
    const st = measureState;
    if (!st) return;
    if (st.result) resetMeasure();
    const m = measureState;
    if (m.mode === "edges") {
      m.edges.push(measurementEdge(p));
      if (m.edges.length === 2) {
        const [[a, b], [c, d]] = m.edges;
        const angle2 = angleBetween({ x: b.x - a.x, y: b.y - a.y }, { x: d.x - c.x, y: d.y - c.y });
        m.result = `\u89D2\u5EA6 ${Math.min(angle2, 180 - angle2).toFixed(4)}\xB0
\u88DC\u89D2 ${Math.max(angle2, 180 - angle2).toFixed(4)}\xB0`;
      }
    } else {
      m.points.push({ ...p });
      start = p;
      if (m.points.length === (m.mode === "distance" ? 2 : 3)) {
        const r = measurePoints(m.points, m.mode);
        m.result = m.mode === "distance" ? `\u8DDD\u96E2 ${r.distance.toFixed(4)} mm
\u0394X ${r.dx.toFixed(4)} mm
\u0394Y ${r.dy.toFixed(4)} mm` : `\u89D2\u5EA6 ${r.angle.toFixed(4)}\xB0`;
      }
    }
    if (m.result) {
      $("measure-result").value = m.result;
      start = null;
      placePopover("measure-popup", screen(p));
    } else $("measure-result").value = m.mode === "edges" ? "2\u672C\u76EE\u306E\u76F4\u7DDA\u3092\u9078\u629E" : `${m.points.length + 1}\u70B9\u76EE\u3092\u6307\u5B9A`;
    draw();
  }
  function refreshFilter() {
    filterMatches = filterSelection(drawing.entities, drawing.layers, selected, { type: $("filter-type").value, layer: $("filter-layer").value, color: $("filter-color").value, lineType: $("filter-line").value, scope: $("filter-scope").value });
    $("filter-count").textContent = `\u4E00\u81F4\uFF1A${filterMatches.size} \u8981\u7D20\uFF08\u30D6\u30ED\u30C3\u30AF\u5168\u4F53\u3092\u542B\u3080\uFF09`;
  }
  function openFilter() {
    setTool("select");
    const options = (values) => '<option value="">\u3059\u3079\u3066</option>' + values.map(([k, v]) => `<option value="${esc(k)}">${esc(v)}</option>`).join("");
    $("filter-type").innerHTML = options([...new Set(drawing.entities.map((e) => e.type))].map((t) => [t, names2[t] || t]));
    $("filter-layer").innerHTML = options(userLayers(drawing.layers).map((l) => [l.id, l.name]));
    $("filter-color").innerHTML = options([...new Set(drawing.entities.map((e) => layerFor(e, drawing.layers).color))].map((c) => [c, appearanceColors[c] || c]));
    for (const id of ["filter-type", "filter-layer", "filter-color", "filter-line"]) $(id).value = "";
    $("filter-scope").value = "all";
    $("filter-action").value = "replace";
    refreshFilter();
    $("filter-dialog").showModal();
  }
