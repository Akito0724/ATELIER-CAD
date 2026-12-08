  function field(key, label, value) {
    return `<label class="field">${label}<input name="${key}" type="number" step="any" required value="${value}"></label>`;
  }
  var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  var dimNames = { horizontal: "\u6C34\u5E73\u8DDD\u96E2", vertical: "\u5782\u76F4\u8DDD\u96E2", aligned: "\u5B9F\u8DDD\u96E2\uFF08\u659C\u3081\uFF09", diameter: "\u76F4\u5F84 \u03C6", radius: "\u534A\u5F84 R", angular: "\u89D2\u5EA6" };
  var linearDim = () => ["auto", "horizontal", "vertical", "aligned"].includes(dimDefaults.kind);
  function choices(name, label, options, value) {
    return `<label class="field wide">${label}<select name="${name}">${Object.entries(options).map(([k, v]) => `<option value="${k}" ${k === value ? "selected" : ""}>${v}</option>`).join("")}</select></label>`;
  }
  function textFields(e) {
    return `<label class="field wide">\u6587\u5B57\u5185\u5BB9\uFF08\u8907\u6570\u884C\uFF09<textarea name="text" rows="4" maxlength="4000" required placeholder="\u6750\u8CEA\uFF1ASUS304&#10;\u677F\u539A\uFF1A2.3">${esc(e.text)}</textarea></label>` + field("height", "\u6587\u5B57\u9AD8\u3055 (mm)", e.height) + field("rotation", "\u56DE\u8EE2\u89D2 (\xB0)", e.rotation) + field("x", "\u914D\u7F6E X (mm)", e.x) + field("y", "\u914D\u7F6E Y (mm)", e.y);
  }
  function dimensionFields(e, editing = false) {
    let html = "";
    if (editing) {
      const l = annotationLayout(e, drawing.entities);
      html = `<p class="wide measured">${esc(dimNames[e.kind])}\uFF1A<strong>${esc(l.text.text)}${l.invalid || ["diameter", "radius", "angular"].includes(e.kind) ? "" : " mm"}</strong></p>${l.invalid ? `<p class="wide">${esc(l.error)}</p>` : ""}` + field("x", "\u914D\u7F6E X (mm)", e.x) + field("y", "\u914D\u7F6E Y (mm)", e.y);
    } else {
      html = choices("dimKind", "\u5BF8\u6CD5\u30E2\u30FC\u30C9", { auto: "\u30B9\u30DE\u30FC\u30C8\u5BF8\u6CD5\uFF08\u81EA\u52D5\uFF09", angular: "\u89D2\u5EA6\u5BF8\u6CD5", horizontal: "\u6C34\u5E73\u8DDD\u96E2\uFF08\u624B\u52D5\uFF09", vertical: "\u5782\u76F4\u8DDD\u96E2\uFF08\u624B\u52D5\uFF09", aligned: "\u5B9F\u8DDD\u96E2\uFF08\u624B\u52D5\uFF09", diameter: "\u76F4\u5F84\uFF08\u624B\u52D5\uFF09", radius: "\u534A\u5F84\uFF08\u624B\u52D5\uFF09" }, e.kind);
      if (linearDim()) html += choices("dimSource", "\u5BFE\u8C61\u306E\u6307\u5B9A", { line: "\u7DDA\u5206\u30FB\u8FBA\u3092\u9078\u629E", points: "2\u70B9\u3092\u6307\u5B9A" }, e.source);
    }
    if(!editing&&pointDimensionMode)html=choices("dimKind","2点寸法",{auto:"自動（水平・垂直・実距離）",horizontal:"水平",vertical:"垂直",aligned:"実距離"},e.kind);
    if (!editing) html += choices("dimPaper", "\u5BF8\u6CD5\u30B5\u30A4\u30BA", { on: "\u7E2E\u5C3A\u306B\u5408\u308F\u305B\u308B\uFF08\u7D19\u9762mm\uFF09", off: "\u56F3\u9762\u306E\u5B9F\u5BF8mm" }, e.paperSized ? "on" : "off");
    if (!editing) html += choices("dimStack", "\u6BB5\u306E\u7B49\u9593\u9694\u914D\u7F6E", { off: "\u30AA\u30D5\uFF1A\u81EA\u7531\u914D\u7F6E", on: "\u30AA\u30F3\uFF1A\u6BB5\u9593\u9694\u306B\u305D\u308D\u3048\u308B" }, e.stackOn ? "on" : "off") + field("stackSpacing", e.paperSized ? "\u6BB5\u9593\u9694\uFF08\u7D19\u9762mm\uFF09" : "\u6BB5\u9593\u9694 (mm)", e.spacing);
    if (!editing) html += '<p id="dim-preview-kind" class="wide measured" role="status"></p>';
    return html + field("height", editing ? e.paperScale ? "\u6587\u5B57\u9AD8\u3055\uFF08\u7D19\u9762mm\uFF09" : "\u6587\u5B57\u9AD8\u3055 (mm)" : e.paperSized ? "\u6587\u5B57\u9AD8\u3055\uFF08\u7D19\u9762mm\uFF09" : "\u6587\u5B57\u9AD8\u3055 (mm)", editing ? e.height * (e.paperScale || 1) : e.height) + (!editing ? '<button type="button" id="dimension-apply-existing" class="wide">\u65E2\u5B58\u5BF8\u6CD5\u306B\u3082\u9069\u7528</button>' : "") + field("precision", "\u5C0F\u6570\u70B9\u4EE5\u4E0B\u306E\u6841\u6570", e.precision) + dimensionFormatFields(e.dimensionFormat);
  }
  function dimensionReady() {
    return dimState.refs.length === (roundDimension() ? 1 : 2);
  }
  function dimensionInstruction() {
    if(pointDimensionMode)return dimensionReady()?"寸法の位置をクリック。Tabで水平・垂直・実距離を切り替え。":dimState.refs.length?"2点目を指定してください（端点を優先）":"1点目を指定してください（端点を優先）";
    if (dimState.refs[0]?.kind === "edge") return "\u7F6E\u304F\u5074\u3067\u89D2\u5EA6\u3092\u9078\u3073\u3001\u30AF\u30EA\u30C3\u30AF\u3067\u78BA\u5B9A\u3002";
    if (dimState.smartEdge) return "\u5BF8\u6CD5\u3092\u914D\u7F6E\u3001\u307E\u305F\u306F\u5225\u306E\u7DDA\u5206\u3092\u9078\u3093\u3067\u89D2\u5EA6\u5BF8\u6CD5\u3078\u3002";
    if (dimensionReady()) return dimDefaults.kind === "auto" ? "\u914D\u7F6E\u4F4D\u7F6E\u3067\u7A2E\u985E\u3092\u81EA\u52D5\u5224\u5B9A\u3002Tab\u3067\u5019\u88DC\u3092\u5207\u308A\u66FF\u3048\u3001\u30AF\u30EA\u30C3\u30AF\u3067\u78BA\u5B9A\u3002" : "\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3001\u5BF8\u6CD5\u7DDA\u30FB\u6587\u5B57\u3092\u914D\u7F6E\u3059\u308B\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (dimDefaults.kind === "auto") return dimState.refs.length ? "2\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF \u2192 \u4E0A\u4E0B\u3067\u6C34\u5E73\u3001\u5DE6\u53F3\u3067\u5782\u76F4\u3001\u659C\u3081\u5074\u3067\u5B9F\u8DDD\u96E2\u3092\u914D\u7F6E\u3002" : dimDefaults.source === "points" ? "\u70B9\u30FB\u7DDA\u5206\u30FB\u5186\u3092\u30AF\u30EA\u30C3\u30AF\u30022\u672C\u306E\u7DDA\u5206\u3092\u9078\u3076\u3068\u89D2\u5EA6\u5BF8\u6CD5\u306B\u306A\u308A\u307E\u3059\u3002" : "\u7DDA\u5206\u30FB\u8FBA\u3001\u5186\u307E\u305F\u306F\u5186\u5F27\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
    if (["diameter", "radius"].includes(dimDefaults.kind)) return "\u5BF8\u6CD5\u3092\u4ED8\u3051\u308B\u5186\u307E\u305F\u306F\u5186\u5F27\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (dimDefaults.kind === "angular") return dimState.refs.length ? "2\u672C\u76EE\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u914D\u7F6E\u3059\u308B\u5074\u3067\u89D2\u5EA6\u304C\u5909\u308F\u308A\u307E\u3059\u3002" : "1\u672C\u76EE\u306E\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    if (dimDefaults.source === "line") return "\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF \u2192 \u5BF8\u6CD5\u7DDA\u306E\u914D\u7F6E\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
    return `${dimState.refs.length ? 2 : 1}\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u30B9\u30CA\u30C3\u30D7\u3057\u305F\u70B9\u306B\u306F\u8FFD\u5F93\u3057\u3001\u7A7A\u767D\u306E\u70B9\u306F\u56FA\u5B9A\u5EA7\u6A19\u306B\u306A\u308A\u307E\u3059\u3002`;
  }
  function roundDimension() {
    return ["diameter", "radius"].includes(dimDefaults.kind) || dimDefaults.kind === "auto" && dimState.refs[0]?.kind === "circle";
  }
  function resolvedDimensionKind(p) {
    if (dimState.refs[0]?.kind === "edge") return "angular";
    if (dimDefaults.kind !== "auto") return dimDefaults.kind;
    if (dimState.override) return dimState.override;
    if (roundDimension()) {
      const e = drawing.entities.find((e2) => e2.id === dimState.refs[0].entityId);
      return e?.type === "arc" ? "radius" : "diameter";
    }
    const [a, b] = dimState.refs.map((r) => resolveRef(r, drawing.entities));
    const kind = inferLinearDimension(a, b, p, view.s, dimState.autoKind);
    dimState.autoKind = kind;
    return kind;
  }
  function cycleDimensionKind(reverse = false) {
    if (dimDefaults.kind !== "auto" || !dimensionReady() || dimState.refs[0]?.kind === "edge") return;
    const choices2 = roundDimension() ? ["diameter", "radius"] : linearDimensionCandidates(...dimState.refs.map((r) => resolveRef(r, drawing.entities)));
    if (!choices2.length) return;
    const current = dimState.override || resolvedDimensionKind(pointer || { x: 0, y: 0 });
    if (!dimState.override) {
      dimState.override = choices2[(choices2.indexOf(current) + (reverse ? choices2.length - 1 : 1)) % choices2.length];
    } else {
      const options = [...choices2, null], i = options.indexOf(dimState.override);
      dimState.override = options[(i + (reverse ? options.length - 1 : 1)) % options.length];
    }
    draw();
    status(dimState.override ? "\u5BF8\u6CD5\u306E\u7A2E\u985E\u3092\u56FA\u5B9A\uFF1A" + dimNames[dimState.override] + "\uFF08Tab\u3067\u5207\u66FF\uFF09" : "\u30AB\u30FC\u30BD\u30EB\u4F4D\u7F6E\u306B\u3088\u308B\u81EA\u52D5\u5224\u5B9A\u306B\u623B\u3057\u307E\u3057\u305F");
  }
  function autoRoundTarget(p) {
    if(pointDimensionMode)return null;
    if (tool !== "dimension" || dimDefaults.kind !== "auto" || dimState.refs.length) return null;
    const id = pick(p, (e2) => e2.type === "circle" || e2.type === "arc"), e = drawing.entities.find((e2) => e2.id === id);
    return e && hit(e, p) < distance(e, p) ? e : null;
  }
  function syncDimensionSettings(v) {
    if(pointDimensionMode)v={...v,dimKind:["horizontal","vertical","aligned"].includes(v.dimKind)?v.dimKind:"auto",dimSource:"points"};
    const stackOn = v.dimStack === void 0 ? dimDefaults.stackOn : v.dimStack === "on", spacing = v.stackSpacing === void 0 ? dimDefaults.spacing : v.stackSpacing;
    if (!Number.isFinite(spacing) || spacing <= 0 || spacing > 1e7) throw Error("\u6BB5\u9593\u9694\u306F0\u3088\u308A\u5927\u304D\u3044\u6570\u5024\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const kind = v.dimKind || dimDefaults.kind, source = v.dimSource || dimDefaults.source;
    if (!(kind === "auto" || dimNames[kind]) || !["line", "points"].includes(source) || !Number.isFinite(v.height) || v.height <= 0 || !Number.isInteger(v.precision) || v.precision < 0 || v.precision > 6) throw Error("\u6587\u5B57\u9AD8\u3055\u306F0\u3088\u308A\u5927\u304D\u304F\u3001\u6841\u6570\u306F0\u301C6\u306E\u6574\u6570\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (kind !== dimDefaults.kind || source !== dimDefaults.source) dimState = { refs: [] };
    dimDefaults = { paperSized: v.dimPaper === void 0 ? dimDefaults.paperSized : v.dimPaper === "on", kind, source, height: v.height, precision: v.precision, stackOn, spacing, dimensionFormat: readDimensionFormat(v, dimDefaults.dimensionFormat) };
  }
  function createText(v, p) {
    const e = validateAnnotation({ id: crypto.randomUUID(), type: "text", text: v.text, height: v.height, rotation: v.rotation, x: p.x, y: p.y });
    textDefaults = { ...v, x: p.x, y: p.y };
    addEntity(e);
    clearAid();
    panel();
    update();
  }
  function pickEdge(p) {
    let best = null, d = 9 / view.s;
    for (const e of sceneEntities().filter((e2) => ["line", "rect", "polyline"].includes(e2.type))) {
      segments(e).forEach(([a, b], index) => {
        const n2 = hit({ type: "line", ...a, x2: b.x, y2: b.y }, p);
        if (n2 < d) {
          d = n2;
          best = { entityId: e.id, kind: "edge", index, a, b };
        }
      });
    }
    return best;
  }
  function placeDimension(e, p) {
    const stacked = snapDimensionPlacement(e, drawing.entities, p, { enabled: dimDefaults.stackOn, spacing: dimDefaults.spacing / (dimDefaults.paperSized ? drawing.paper.scale : 1), accept: isVisible }), center = snapDimensionCenter(e, drawing.entities, stacked, view.s);
    dimensionCenter = center.snapped ? center.point : null;
    return center.point;
  }
  function newDimension(p) {
    const e = { id: crypto.randomUUID(), type: "dimension", kind: resolvedDimensionKind(p), refs: structuredClone(dimState.refs), x: p.x, y: p.y, ...dimensionSizing(dimDefaults.height, drawing.paper.scale, dimDefaults.paperSized), precision: dimDefaults.precision, ...dimDefaults.dimensionFormat ? { dimensionFormat: dimDefaults.dimensionFormat } : {} };
    return { ...e, ...placeDimension(e, p) };
  }
  function edgeRef(edge) {
    return { kind: "edge", entityId: edge.entityId, index: edge.index };
  }
  function edgePointRefs(edge) {
    const e = drawing.entities.find((e2) => e2.id === edge.entityId);
    return [edge.index, e.type === "line" ? 1 : (edge.index + 1) % (e.type === "polyline" ? e.vertices.length : 4)].map((index) => ({ kind: "endpoint", entityId: e.id, index }));
  }
  function secondSmartEdge(p) {
    if (!dimState.smartEdge || dimState.refs[0]?.kind === "edge") return null;
    const edge = pickEdge(p), first = dimState.smartEdge;
    return edge && (edge.entityId !== first.entityId || edge.index !== first.index) ? edge : null;
  }
  function chooseSmartAngle(edge) {
    const first = dimState.smartEdge, [a, b] = resolveRef(first, drawing.entities), v = { x: b.x - a.x, y: b.y - a.y }, u = { x: edge.b.x - edge.a.x, y: edge.b.y - edge.a.y };
    if (Math.abs(v.x * u.y - v.y * u.x) < 1e-8 * Math.hypot(v.x, v.y) * Math.hypot(u.x, u.y)) throw Error("\u5E73\u884C\u306A\u7DDA\u3067\u3059\u3002\u5BF8\u6CD5\u306E\u914D\u7F6E\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    dimState = { refs: [first, edgeRef(edge)] };
    clearAid();
    panel();
    draw();
  }
  function dimensionClick(p) {
    syncDimensionSettings(readForm());
    const second = !pointDimensionMode && dimDefaults.kind === "auto" && secondSmartEdge(p);
    if (second) {
      chooseSmartAngle(second);
      return;
    }
    if (dimensionReady()) {
      const e = newDimension(p);
      dimensionLayout(e, drawing.entities);
      addEntity(e);
      dimState = { refs: [] };
      clearAid();
      panel();
      update();
      return;
    }
    const smartEdge = !pointDimensionMode && dimDefaults.kind === "auto" && !dimState.refs.length && !aidResult?.ref ? pickEdge(p) : null;
    const roundTarget = autoRoundTarget(p);
    if (roundTarget) {
      dimState.refs = [{ kind: "circle", entityId: roundTarget.id }];
    } else if (smartEdge) {
      dimState = { refs: edgePointRefs(smartEdge), smartEdge: edgeRef(smartEdge) };
    } else if (["diameter", "radius"].includes(dimDefaults.kind)) {
      const id = pick(p, (e) => e.type === "circle" || e.type === "arc");
      if (!id) throw Error("\u5186\u307E\u305F\u306F\u5186\u5F27\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      dimState.refs = [{ kind: "circle", entityId: id }];
    } else if (dimDefaults.kind === "angular") {
      const edge = pickEdge(p);
      if (!edge) throw Error("\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const r = { kind: "edge", entityId: edge.entityId, index: edge.index };
      if (dimState.refs.some((q) => q.entityId === r.entityId && q.index === r.index)) throw Error("\u7570\u306A\u308B2\u672C\u306E\u7DDA\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      if (dimState.refs.length) {
        const first = dimState.refs[0], e1 = drawing.entities.find((e) => e.id === first.entityId), [a, b] = segments(e1)[first.index], v = { x: b.x - a.x, y: b.y - a.y }, u = { x: edge.b.x - edge.a.x, y: edge.b.y - edge.a.y };
        if (Math.abs(v.x * u.y - v.y * u.x) < 1e-8 * Math.hypot(v.x, v.y) * Math.hypot(u.x, u.y)) throw Error("\u5E73\u884C\u306A\u7DDA\u306F\u89D2\u5EA6\u5BF8\u6CD5\u306B\u6307\u5B9A\u3067\u304D\u307E\u305B\u3093\u3002");
      }
      dimState.refs.push(r);
    } else if (dimDefaults.source === "line") {
      const edge = pickEdge(p);
      if (!edge) throw Error("\u7DDA\u5206\u307E\u305F\u306F\u9577\u65B9\u5F62\u306E\u8FBA\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const e = drawing.entities.find((e2) => e2.id === edge.entityId);
      dimState.refs = edgePointRefs(edge);
      if (dimDefaults.kind === "auto") dimState.smartEdge = edgeRef(edge);
    } else {
      const r = aidResult?.ref ? structuredClone(aidResult.ref) : { kind: "fixed", x: p.x, y: p.y };
      if (dimState.refs.length && distance(resolveRef(dimState.refs[0], drawing.entities), resolveRef(r, drawing.entities)) < 1e-8) throw Error("\u540C\u3058\u4F4D\u7F6E\u3067\u3059\u3002\u7570\u306A\u308B2\u70B9\u76EE\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      dimState.refs.push(r);
    }
    clearAid();
    panel();
    status(dimensionInstruction());
    draw();
  }
  function syncChainSettings(v) {
    const mode = v.chainMode || chainMode;
    if (!["baseline", "chain"].includes(mode) || !Number.isFinite(v.height) || v.height <= 0 || v.height > 1e7 || !Number.isInteger(v.precision) || v.precision < 0 || v.precision > 6) throw Error("\u6587\u5B57\u9AD8\u3055\u3068\u6841\u6570\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (mode !== chainMode) chainState = null;
    chainMode = mode;
    dimDefaults = { ...dimDefaults, height: v.height, precision: v.precision };
  }
  function chainInstruction() {
    return !chainState ? "\u6700\u521D\u306E\u5186\u30FB\u5186\u306E\u4E2D\u5FC3\u30FB\u7AEF\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : chainState.phase === "second" ? "2\u70B9\u76EE\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5186\u5468\u3092\u9078\u3093\u3067\u3082\u4E2D\u5FC3\u3092\u6307\u5B9A\u3067\u304D\u307E\u3059\u3002" : chainState.phase === "place" ? "\u4E0A\u4E0B\u3067\u6C34\u5E73\u3001\u5DE6\u53F3\u3067\u5782\u76F4\u3002\u5BF8\u6CD5\u7DDA\u306E\u9AD8\u3055\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u78BA\u5B9A\u3002" : "\u6B21\u306E\u5186\u30FB\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u540C\u3058\u9AD8\u3055\u306B\u8FFD\u52A0\u3002Esc\u3067\u7D42\u4E86\u3002";
  }
  function chainPoint(p) {
    let best = null, score = 10 / view.s;
    for (const e of sceneEntities().filter((e2) => ["circle", "arc"].includes(e2.type))) {
      const d = Math.min(distance(e, p), hit(e, p));
      if (d < score) {
        score = d;
        best = e;
      }
    }
    if (best) {
      const point3 = { x: best.x, y: best.y }, ref = { kind: "center", entityId: best.id };
      snapPoint = point3;
      aidResult = { point: point3, ref, kind: "center", label: "\u5186\u306E\u4E2D\u5FC3" };
      return { point: point3, ref };
    }
    const point2 = snapped(p);
    return { point: point2, ref: aidResult?.ref ? structuredClone(aidResult.ref) : { kind: "fixed", ...point2 } };
  }
  function chainDimension(ref, p, placing = false) {
    const st = chainState, aRef = chainMode === "baseline" ? st.first : st.last, a = resolveRef(aRef, drawing.entities), b = resolveRef(ref, drawing.entities);
    let kind = st.kind;
    if (placing) {
      const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), outsideY = Math.max(Math.min(a.y, b.y) - p.y, p.y - Math.max(a.y, b.y), 0), outsideX = Math.max(Math.min(a.x, b.x) - p.x, p.x - Math.max(a.x, b.x), 0);
      kind = dx < 1e-8 ? "vertical" : dy < 1e-8 ? "horizontal" : outsideY >= outsideX ? "horizontal" : "vertical";
    }
    const q = placing ? p : st.placement;
    let e = { id: crypto.randomUUID(), type: "dimension", kind, refs: [structuredClone(aRef), structuredClone(ref)], x: kind === "horizontal" ? (a.x + b.x) / 2 : q.x, y: kind === "horizontal" ? q.y : (a.y + b.y) / 2, ...dimensionSizing(dimDefaults.height, drawing.paper.scale, dimDefaults.paperSized), precision: dimDefaults.precision, ...dimDefaults.dimensionFormat ? { dimensionFormat: dimDefaults.dimensionFormat } : {}, ...chainMode === "baseline" ? { ordinate: true } : {} };
    if (placing) e = { ...e, ...snapDimensionPlacement(e, drawing.entities, e, { enabled: dimDefaults.stackOn, spacing: dimDefaults.spacing / (dimDefaults.paperSized ? drawing.paper.scale : 1), accept: isVisible }) };
    dimensionLayout(e, drawing.entities);
    return e;
  }
  function chainClick(p) {
    syncChainSettings(readForm());
    if (chainState?.phase === "place") {
      const e = chainDimension(chainState.next, p, true), next = chainState.next;
      addEntity(e);
      chainState = { ...chainState, phase: "continue", kind: e.kind, placement: { x: e.x, y: e.y }, last: next, used: [chainState.first, next] };
    } else {
      const { point: point2, ref } = chainPoint(p);
      if (!chainState) {
        chainState = { phase: "second", first: ref, last: ref };
      } else if (chainState.phase === "second") {
        if (distance(resolveRef(chainState.first, drawing.entities), point2) < 1e-8) throw Error("\u7570\u306A\u308B2\u70B9\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        chainState.next = ref;
        chainState.phase = "place";
      } else {
        const coordinate = (q) => chainState.kind === "horizontal" ? q.x : q.y;
        if (chainState.used.some((r) => Math.abs(coordinate(resolveRef(r, drawing.entities)) - coordinate(point2)) < 1e-8)) throw Error("\u3053\u306E\u4F4D\u7F6E\u306E\u5BF8\u6CD5\u306F\u8FFD\u52A0\u6E08\u307F\u3067\u3059\u3002\u5225\u306E\u70B9\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
        const e = chainDimension(ref, p);
        addEntity(e);
        chainState.last = ref;
        chainState.used.push(ref);
      }
    }
    clearAid();
    panel();
    draw();
    status(chainInstruction());
  }
  function paintChainPreview() {
    if (tool !== "chaindimension" || !chainState || !pointer) return;
    try {
      if (chainState.phase === "place") paint(chainDimension(chainState.next, pointer, true), uiColor("#ffc873"), true);
      else if (chainState.phase === "continue") {
        const ref = aidResult?.ref || { kind: "fixed", ...pointer };
        paint(chainDimension(ref, pointer), uiColor("#ffc873"), true);
      }
      for (const ref of [chainState.first, chainState.next].filter(Boolean)) {
        const q = screen(resolveRef(ref, drawing.entities));
        ctx.strokeStyle = uiColor("#ffc873");
        ctx.strokeRect(q.x - 5, q.y - 5, 10, 10);
      }
    } catch {
    }
  }
  function paintDimensionCenter() {
    if (!dimensionCenter || !dimensionDrag && !(tool === "dimension" && pointer && dimensionReady())) return;
    const p = screen(dimensionCenter);
    ctx.save();
    ctx.strokeStyle = uiColor("#66e0c4");
    ctx.fillStyle = uiColor("#66e0c4");
    ctx.setLineDash([]);
    ctx.strokeRect(p.x - 5, p.y - 5, 10, 10);
    ctx.restore();
  }
  function interactionPoint(p) {
    if(tool==="dimension"&&pointDimensionMode&&!dimensionReady())return pointDimensionSnap(p);
    if (["chamfer", "fillet", "hatch"].includes(tool)) {
      clearAid();
      return p;
    }
    if (tool === "chaindimension") {
      if (chainState?.phase === "place") {
        clearAid();
        return p;
      }
      return chainPoint(p).point;
    }
    if (tool === "leader" && !leaderState) {
      clearAid();
      return p;
    }
    if (tool === "mirror" && repeat?.mode === "line") {
      clearAid();
      return p;
    }
    if (autoRoundTarget(p)) {
      snapPoint = null;
      aidResult = null;
      return p;
    }
    if (["select", "trim", "offset", "stretch", "centermark", "extend"].includes(tool) || tool === "dimension" && (!linearDim() || dimDefaults.source === "line" || dimensionReady())) {
      snapPoint = null;
      aidResult = null;
      return p;
    }
    return snapped(p);
  }
  function paintAnnotation(e, color, dash, es) {
    const l = annotationLayout(e, es);
    ctx.save();
    ctx.strokeStyle = l.invalid ? uiColor("#ff7d89") : color;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = layerFor(e, drawing.layers).width + (selected.has(e.id) ? 0.6 : 0);
    ctx.setLineDash(dash ? [6, 5] : layerDash(layerFor(e, drawing.layers)));
    ctx.beginPath();
    for (const [a, b] of l.lines) pathLine(screen(a), screen(b));
    for (const a of l.arcs) {
      const q = screen(a);
      ctx.moveTo(q.x + a.r * view.s * Math.cos(a.start), q.y - a.r * view.s * Math.sin(a.start));
      ctx.arc(q.x, q.y, a.r * view.s, -a.start, -a.start - a.sweep, true);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    for (const a of l.arrows) {
      const q = screen(a.tip), v = { x: a.dir.x, y: -a.dir.y }, size = e.height * 0.85 * view.s;
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x + v.x * size - v.y * size * 0.3, q.y + v.y * size + v.x * size * 0.3);
      ctx.lineTo(q.x + v.x * size + v.y * size * 0.3, q.y + v.y * size - v.x * size * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    for (const t2 of l.textRuns || [l.text]) {
      const q = screen(t2);
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(-t2.rotation * Math.PI / 180);
      ctx.font = `${t2.height * view.s}px monospace`;
      ctx.textAlign = t2.align;
      ctx.textBaseline = t2.top ? "top" : "middle";
      t2.text.split("\n").forEach((row, i) => ctx.fillText(row, 0, i * t2.height * view.s * 1.35));
      ctx.restore();
    }
    const t = l.text;
    if (selected.has(e.id) && !dash && !e.block) {
      const box2 = textBox(t);
      ctx.strokeStyle = uiColor("#66e0c4");
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      box2.forEach((p, i) => pathLine(screen(p), screen(box2[(i + 1) % 4])));
      ctx.stroke();
      for (const p of box2) {
        const q = screen(p);
        ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
      }
    }
    ctx.restore();
  }
  function paintDimensionKind(kind) {
    const automatic = dimDefaults.kind === "auto" && kind !== "angular", label = (automatic ? dimState.override ? "\u56FA\u5B9A\uFF1A" : "\u81EA\u52D5\uFF1A" : "") + dimNames[kind] + (automatic ? " \xB7 Tab\u3067\u5207\u66FF" : "");
    $("dim-preview-kind").textContent = label;
    const p = screen(pointer);
    ctx.save();
    ctx.font = '14px "Segoe UI",sans-serif';
    const width2 = ctx.measureText(label).width + 16, x = Math.max(4, Math.min(w - width2 - 4, p.x + 16)), y = Math.max(4, Math.min(h - 31, p.y + 18));
    ctx.fillStyle = uiColor("#17232f");
    ctx.fillRect(x, y, width2, 27);
    ctx.strokeStyle = uiColor("#816b42");
    ctx.strokeRect(x, y, width2, 27);
    ctx.fillStyle = uiColor("#ffd997");
    ctx.fillText(label, x + 8, y + 18);
    ctx.restore();
  }
  function paintAnnotationPreview() {
    if (tool === "dimension" && !dimensionDrag) {
      const ids = new Set(dimState.refs.map((r) => r.entityId));
      for (const e of drawing.entities.filter((e2) => ids.has(e2.id))) paint(e, uiColor("#ffc873"), true);
      if (pointer && dimensionReady()) {
        try {
          const preview = newDimension(pointer);
          paint(preview, uiColor("#ffc873"), true);
          paintDimensionKind(preview.kind);
          const edge = secondSmartEdge(pointer);
          if (edge) {
            paint(drawing.entities.find((e) => e.id === edge.entityId), uiColor("#66e0c4"), true);
            $("dim-preview-kind").textContent = "\u30AF\u30EA\u30C3\u30AF\u30672\u672C\u306E\u7DDA\u306E\u89D2\u5EA6\u3092\u6307\u5B9A";
          }
        } catch (err) {
          $("dim-preview-kind").textContent = err.message;
        }
      }
    }
    if (tool === "text" && pointer && textDefaults.text.trim() && textDefaults.height > 0) paint({ ...textDefaults, type: "text", id: "text-preview", x: pointer.x, y: pointer.y }, uiColor("#66e0c4"), true);
  }
