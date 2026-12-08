  function renderPanel() {
    if (tool === "hole56") {
      $("geometry").hidden = true;
      $("instruction").textContent = window.holeInstruction59 ? window.holeInstruction59() : "";
      return;
    }
    if (tool === "paste") {
      $("geometry").hidden = true;
      $("instruction").textContent = "\u30AF\u30EA\u30C3\u30AF\u3067\u8CBC\u308A\u4ED8\u3051\u3002Esc\u3067\u53D6\u6D88\u3002\u30B3\u30D4\u30FC\u7BC4\u56F2\u306E\u5DE6\u4E0B\u304C\u57FA\u6E96\u70B9\u3067\u3059\u3002";
      return;
    }
    if (["rotate", "scale", "measure"].includes(tool)) {
      $("geometry").hidden = tool === "measure";
      if (tool !== "measure") {
        $("fields").innerHTML = field("baseX", "\u57FA\u6E96 X (mm)", affineState?.base?.x ?? 0) + field("baseY", "\u57FA\u6E96 Y (mm)", affineState?.base?.y ?? 0) + field("affineValue", tool === "rotate" ? "\u89D2\u5EA6 (\xB0)" : "\u500D\u7387", tool === "rotate" ? 90 : 1) + choices("affineCopy", "\u5143\u306E\u56F3\u5F62", { no: "\u5909\u66F4", yes: "\u6B8B\u3057\u3066\u8907\u5199" }, "no") + (tool === "scale" ? choices("affineText", "\u6587\u5B57\u30FB\u77E2\u5370", { no: "\u5927\u304D\u3055\u3092\u7DAD\u6301", yes: "\u4E00\u7DD2\u306B\u62E1\u5927\u7E2E\u5C0F" }, "no") : "");
        $("apply").textContent = "\u30D7\u30EC\u30D3\u30E5\u30FC\u3057\u3066\u78BA\u5B9A";
      }
      $("selection").textContent = selected.size ? selected.size + " \u56F3\u5F62\u3092\u9078\u629E\u4E2D" : "";
      $("instruction").textContent = tool === "measure" ? "\u8DDD\u96E2\u306F2\u70B9\u3001\u89D2\u5EA6\u306F3\u70B9\u307E\u305F\u306F2\u672C\u306E\u76F4\u7DDA\u3067\u8A08\u6E2C\u3002Esc\u3067\u7D42\u4E86\u3002" : !selected.size ? "\u9078\u629E\u30C4\u30FC\u30EB\u3067\u5BFE\u8C61\u3092\u9078\u3076\u304B\u3001\u56F3\u5F62\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : !affineState?.base ? "\u57FA\u6E96\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u6570\u5024\u3092\u5165\u529B\u3057\u3066\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3001Enter\u3067\u78BA\u5B9A\u3002";
      return;
    }
    if (extraPanel()) return;
    if (tool === "paper-position") {
      $("geometry").hidden = true;
      $("selection").textContent = "";
      $("instruction").textContent = "\u7528\u7D19\u306E\u4E2D\u5FC3\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002Esc\u3067\u53D6\u6D88\u3002";
      return;
    }
    if (["block-create", "block-insert"].includes(tool)) {
      $("geometry").hidden = true;
      $("selection").textContent = "";
      $("instruction").textContent = blockState?.phase === "base" ? "\u30D6\u30ED\u30C3\u30AF\u306E\u57FA\u6E96\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u7AEF\u70B9\u30FB\u4E2D\u5FC3\u306B\u30B9\u30CA\u30C3\u30D7\u3067\u304D\u307E\u3059\u3002" : tool === "block-insert" ? "\u57FA\u6E96\u70B9\u3092\u5408\u308F\u305B\u3066\u30AF\u30EA\u30C3\u30AF\u3067\u914D\u7F6E\u3002\u7D9A\u3051\u3066\u914D\u7F6E\u3067\u304D\u307E\u3059\u3002Esc\u3067\u7D42\u4E86\u3002" : "\u540D\u524D\u3068\u4FDD\u5B58\u5148\u3092\u5165\u529B\u3057\u3066\u3001\u57FA\u6E96\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (tool === "select" && drawing.entities.some((e2) => selected.has(e2.id) && e2.block)) {
      $("geometry").hidden = true;
      const groups = new Set(drawing.entities.filter((e2) => selected.has(e2.id) && e2.block).map((e2) => e2.block.id));
      $("selection").textContent = groups.size + " \u30D6\u30ED\u30C3\u30AF\u3092\u9078\u629E\u4E2D";
      $("instruction").textContent = "\u79FB\u52D5\u30FB\u30B3\u30D4\u30FC\u30FB\u524A\u9664\u306F\u30D6\u30ED\u30C3\u30AF\u5168\u4F53\u306B\u9069\u7528\u3002\u4E2D\u8EAB\u3092\u7DE8\u96C6\u3059\u308B\u3068\u304D\u306F\u300C\u30D6\u30ED\u30C3\u30AF\u89E3\u9664\u300D\u3002";
      return;
    }
    if (tool === "chaindimension") {
      $("geometry").hidden = false;
      $("selection").textContent = "";
      $("fields").innerHTML = choices("chainMode", "\u9023\u7D9A\u5BF8\u6CD5\u306E\u65B9\u5F0F", { baseline: "\u5171\u901A\u57FA\u6E96\uFF0820\u30FB40\u30FB60\uFF09", chain: "\u96A3\u540C\u58EB\uFF0820\u30FB20\u30FB20\uFF09" }, chainMode) + field("height", dimDefaults.paperSized ? "\u6587\u5B57\u9AD8\u3055\uFF08\u7D19\u9762mm\uFF09" : "\u6587\u5B57\u9AD8\u3055 (mm)", dimDefaults.height) + field("precision", "\u5C0F\u6570\u70B9\u4EE5\u4E0B\u306E\u6841\u6570", dimDefaults.precision);
      $("instruction").textContent = chainInstruction();
      $("apply").textContent = "\u8A2D\u5B9A\u3092\u9069\u7528";
      return;
    }
    if (constructionTools.includes(tool)) {
      $("geometry").hidden = true;
      $("selection").textContent = "";
      $("instruction").textContent = "\u901A\u904E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u9023\u7D9A\u914D\u7F6E\u3002Esc\u3067\u7D42\u4E86\u3002\u88DC\u52A9\u7DDA\u306E\u4EA4\u70B9\u306F\u300C\u4EA4\u70B9\u300D\u30B9\u30CA\u30C3\u30D7\u3067\u5229\u7528\u3067\u304D\u307E\u3059\u3002";
      return;
    }
    const e = drawing.entities.find((e2) => selected.has(e2.id));
    let html = "";
    $("selection").textContent = selected.size ? selected.size + " \u56F3\u5F62\u3092\u9078\u629E\u4E2D" : "";
    $("geometry").hidden = false;
    if (tool === "leader" || tool === "extend") {
      $("geometry").hidden = true;
      $("instruction").textContent = tool === "extend" ? "\u4F38\u3070\u3057\u305F\u3044\u7AEF\u306B\u8FD1\u3044\u5074\u3078\u30AB\u30FC\u30BD\u30EB\u3092\u91CD\u306D\u3001\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3066\u30AF\u30EA\u30C3\u30AF\u3002" : !leaderState ? "\u6CE8\u8A18\u306E\u77E2\u5370\u3092\u4ED8\u3051\u308B\u56F3\u5F62\u4E0A\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : !leaderState.bend ? "\u5F15\u51FA\u7DDA\u306E\u6298\u308C\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : leaderState.phase === "input" ? "\u6587\u5B57\u3092\u5165\u529B\u3057\u3001\u78BA\u5B9A\u30DC\u30BF\u30F3\u307E\u305F\u306FCtrl\uFF0BEnter\u3002" : "\u5DE6\u53F3\u3078\u52D5\u304B\u3057\u3066\u6587\u5B57\u306E\u958B\u59CB\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u6C34\u5E73\u7DDA\u306F\u6587\u5B57\u5E45\u306B\u5408\u308F\u305B\u3066\u5EF6\u3073\u307E\u3059\u3002";
      return;
    }
    if (repeatTools.includes(tool)) {
      $("geometry").hidden = true;
      $("instruction").textContent = repeat ? $("repeat-instruction").textContent : "\u9078\u629E\u30C4\u30FC\u30EB\u3067\u5BFE\u8C61\u3092\u9078\u3093\u3067\u304B\u3089\u3001\u3053\u306E\u30C4\u30FC\u30EB\u3092\u62BC\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (tool === "centermark" || tool === "select" && e?.type === "centermark") {
      $("geometry").hidden = true;
      $("instruction").textContent = tool === "centermark" ? "\u4E2D\u5FC3\u7DDA\u3092\u8FFD\u52A0\u3059\u308B\u5186\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5186\u5468\u304B\u3089\u5C11\u3057\u306F\u307F\u51FA\u3059\u5341\u5B57\u306E\u4E00\u70B9\u9396\u7DDA\u3092\u8FFD\u52A0\u3057\u307E\u3059\u3002" : "\u5186\u306B\u8FFD\u5F93\u3059\u308B\u4E2D\u5FC3\u7DDA\u3067\u3059\u3002\u524A\u9664\u3059\u308B\u3068\u4E2D\u5FC3\u7DDA\u3060\u3051\u3092\u53D6\u308A\u9664\u3051\u307E\u3059\u3002";
      return;
    }
    if (tool === "stretch") {
      $("geometry").hidden = true;
      $("instruction").textContent = "\u5909\u66F4\u3059\u308B\u5BF8\u6CD5\u5024\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u8DDD\u96E2\u306F\u7AEF\u70B9\u30FB\u5186\u4E2D\u5FC3\u3092\u56F2\u307F\u3001\u76F4\u5F84\u30FB\u534A\u5F84\u306F\u4E2D\u5FC3\u56FA\u5B9A\u3067\u5909\u66F4\u3057\u307E\u3059\u3002";
      return;
    }
    if (tool === "select" && selected.size === 1 && e && isAnnotation(e)) {
      html = e.type === "leader" ? leaderFields(e) : e.type === "text" ? textFields(e) : dimensionFields(e, true);
      $("instruction").textContent = e.type === "leader" ? "\u6587\u7AE0\u30FB\u6587\u5B57\u9AD8\u3055\u30FB\u914D\u7F6E\u4F4D\u7F6E\u3092\u7DE8\u96C6\u3067\u304D\u307E\u3059\u3002\u79FB\u52D5\u30C4\u30FC\u30EB\u3067\u306F\u6298\u308C\u70B9\u3068\u6587\u5B57\u3092\u307E\u3068\u3081\u3066\u79FB\u52D5\u3057\u307E\u3059\u3002" : e.type === "text" ? "\u5185\u5BB9\u30FB\u6587\u5B57\u9AD8\u3055\u30FB\u56DE\u8EE2\u89D2\u30FB\u914D\u7F6E\u4F4D\u7F6E\u3092\u7DE8\u96C6\u3067\u304D\u307E\u3059\u3002" : "\u8868\u793A\u5024\u306F\u5F62\u72B6\u304B\u3089\u81EA\u52D5\u8A08\u7B97\u3002\u914D\u7F6E\u4F4D\u7F6E\u3068\u8868\u793A\u8A2D\u5B9A\u3092\u5909\u66F4\u3067\u304D\u307E\u3059\u3002";
      $("apply").textContent = "\u5909\u66F4\u3092\u9069\u7528";
    } else if (tool === "text") {
      html = textFields(textDefaults);
      $("instruction").textContent = "\u5185\u5BB9\u3092\u5165\u529B \u2192 \u914D\u7F6E\u4F4D\u7F6E\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u6570\u5024\u306EX\u30FBY\u3067\u914D\u7F6E\u3059\u308B\u5834\u5408\u306F\u300C\u6587\u5B57\u3092\u8FFD\u52A0\u300D\u3002";
      $("apply").textContent = "\u6587\u5B57\u3092\u8FFD\u52A0";
    } else if (tool === "dimension") {
      html = dimensionFields(dimDefaults);
      $("instruction").textContent = dimensionInstruction();
      $("apply").textContent = "\u8A2D\u5B9A\u3092\u9069\u7528";
    } else if (tool === "select") {
      if (selected.size > 1) {
        $("geometry").hidden = true;
        $("instruction").textContent = "\u79FB\u52D5\u30FB\u30B3\u30D4\u30FC\u3067\u307E\u3068\u3081\u3066\u64CD\u4F5C\u3067\u304D\u307E\u3059\u3002Shift\uFF0B\u30AF\u30EA\u30C3\u30AF\u3067\u9078\u629E\u3092\u8FFD\u52A0\u30FB\u89E3\u9664\u3002";
        return;
      }
      if (!e) {
        $("geometry").hidden = true;
        $("instruction").textContent = "\u56F3\u5F62\u3092\u30C9\u30E9\u30C3\u30B0\u3057\u3066\u79FB\u52D5\u3002Shift\uFF0B\u30AF\u30EA\u30C3\u30AF\u3067\u8FFD\u52A0\u30FB\u89E3\u9664\u3002\u7A7A\u767D\u304B\u3089\u30C9\u30E9\u30C3\u30B0\u3067\u7BC4\u56F2\u9078\u629E\u3002Ctrl\uFF0BA\u3067\u5168\u9078\u629E\u3002";
        return;
      }
      html = field("x", "X (mm)", e.x) + field("y", "Y (mm)", e.y);
      if (["circle", "arc"].includes(e.type)) {
        html += field("diameter", "\u76F4\u5F84 (mm)", round(e.r * 2));
        if (e.type === "arc") html += field("startAngle", "\u958B\u59CB\u89D2 (\xB0)", round(e.start * 180 / Math.PI)) + field("sweep", "\u5186\u5F27\u89D2 (\xB0)", round(e.sweep * 180 / Math.PI));
      } else if (e.type === "construction") html += field("angle", "\u89D2\u5EA6 (\xB0)", e.angle);
      else html += field("x2", "\u7D42\u70B9 X (mm)", e.x2) + field("y2", "\u7D42\u70B9 Y (mm)", e.y2);
      $("instruction").textContent = names2[e.type] + "\u3092\u9078\u629E\u4E2D\u3002\u6570\u5024\u3092\u5909\u66F4\u3057\u3066\u9069\u7528\u3067\u304D\u307E\u3059\u3002";
      $("apply").textContent = "\u5909\u66F4\u3092\u9069\u7528";
    } else if (tool === "move" || tool === "copy") {
      html = field("dx", "\u0394X (mm)", 10) + field("dy", "\u0394Y (mm)", 0);
      $("instruction").textContent = e ? "\u6570\u5024\u3067\u79FB\u52D5\u91CF\u3092\u6307\u5B9A\u3001\u307E\u305F\u306F\u57FA\u6E96\u70B9 \u2192 \u79FB\u52D5\u5148\u3092\u30AF\u30EA\u30C3\u30AF\u3002" : "\u5148\u306B\u79FB\u52D5\u30FB\u30B3\u30D4\u30FC\u3059\u308B\u56F3\u5F62\u306E\u7DDA\u3092\u30AF\u30EA\u30C3\u30AF\u3002";
      $("apply").textContent = tool === "move" ? "\u79FB\u52D5\u3092\u9069\u7528" : "\u30B3\u30D4\u30FC\u3092\u4F5C\u6210";
    } else if (tool === "offset") {
      html = field("offset", "\u8DDD\u96E2 (mm)", offsetDistance);
      $("instruction").textContent = e ? "\u4F5C\u6210\u3059\u308B\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u78BA\u8A8D\u3057\u3066\u78BA\u5B9A\u3057\u307E\u3059\u3002" : "\u8DDD\u96E2\u3092\u5165\u529B\u3057\u3001\u5143\u306E\u56F3\u5F62\u3092\u30AF\u30EA\u30C3\u30AF \u2192 \u4F5C\u6210\u3059\u308B\u5074\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u5143\u306E\u56F3\u5F62\u306F\u6B8B\u308A\u307E\u3059\u3002";
      $("apply").textContent = "\u8DDD\u96E2\u3092\u8A2D\u5B9A";
    } else if (tool === "trim") {
      $("geometry").hidden = true;
      $("instruction").textContent = "\u307B\u304B\u306E\u56F3\u5F62\u3068\u306E\u4EA4\u70B9\u3067\u533A\u5207\u3089\u308C\u305F\u3001\u6D88\u3059\u90E8\u5206\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u8D64\u3044\u30D7\u30EC\u30D3\u30E5\u30FC\u304C\u524A\u9664\u7BC4\u56F2\u3067\u3059\u3002\u9577\u65B9\u5F62\u306F\u7DDA\u5206\u3001\u5186\u306F\u5186\u5F27\u306B\u306A\u308A\u307E\u3059\u3002";
      return;
    } else {
      html = field("x", tool === "circle" ? "\u4E2D\u5FC3 X (mm)" : "\u59CB\u70B9 X (mm)", start?.x ?? 0) + field("y", tool === "circle" ? "\u4E2D\u5FC3 Y (mm)" : "\u59CB\u70B9 Y (mm)", start?.y ?? 0);
      if (["line", "centerline"].includes(tool)) html += field("length", "\u9577\u3055 (mm)", 100) + field("angle", "\u89D2\u5EA6 (\xB0)", 0);
      if (tool === "rect") html += field("width", "\u5E45 (mm)", 100) + field("height", "\u9AD8\u3055 (mm)", 60);
      if (tool === "circle") html += field("diameter", "\u76F4\u5F84 (mm)", 5);
      $("instruction").textContent = tool === "circle" ? "中心 → 円周の点をクリック。数字キーで直径（R付きで半径）を直接入力できます。" : "始点 → 終点の2点をクリック。数字キーで 長さ／dX,dY／長さ<角度 を直接入力できます。";
      $("apply").textContent = "\u56F3\u5F62\u3092\u8FFD\u52A0";
    }
    $("fields").innerHTML = html;
  }
  var appearanceColors = { "#202020": "\u9ED2", "#ffffff": "\u767D", "#c44c5e": "\u8D64", "#d59636": "\u9EC4", "#47856c": "\u7DD1", "#437ec0": "\u9752", "#8665ad": "\u7D2B" };
  function selectedEntities() {
    return drawing.entities.filter((e) => selected.has(e.id));
  }
  function styleSelectionLocked(es) {
    try {
      assertLayerSelection(drawing.entities, new Set(es.map((e) => e.id)), drawing.layers);
      return false;
    } catch {
      return true;
    }
  }
  function renderAppearanceControls() {
    renderRegisteredColors();const es = selectedEntities(), defaults = drawing.creationAppearance || {}, color = appearanceValue(es, "color", defaults), line = appearanceValue(es, "lineType", defaults), locked = es.length > 0 && styleSelectionLocked(es);
    $("appearance-target").textContent = es.length ? `\u9078\u629E\u56F3\u5F62\u306E\u8A2D\u5B9A \xB7 ${es.length}\u4EF6` : "\u4F5C\u6210\u8A2D\u5B9A";
    const custom = color !== "inherit" && color !== "mixed" && !appearanceColors[color];
    $("object-color").innerHTML = (color === "mixed" ? '<option value="mixed" disabled>\u6DF7\u5728</option>' : "") + '<option value="inherit">\u30EC\u30A4\u30E4\u30FC\u306B\u5F93\u3046</option>' + Object.entries(appearanceColors).map(([k, v]) => `<option value="${k}">${v}</option>`).join("") + (custom ? `<option value="${color}">${color}</option>` : "") + '<option value="custom">\u305D\u306E\u4ED6\u306E\u8272\u2026</option>';
    $("object-color").value = color;
    $("object-color-picker").value = color.startsWith("#") ? color : "#b85c6b";
    $("object-line-type").innerHTML = (line === "mixed" ? '<option value="mixed" disabled>\u6DF7\u5728</option>' : "") + '<option value="inherit">\u30EC\u30A4\u30E4\u30FC\u306B\u5F93\u3046</option><option value="solid">\u2501\u2501\u2501\u2501 \u5B9F\u7DDA</option><option value="dashed">\u2504\u2504\u2504\u2504 \u7834\u7DDA</option><option value="dashdot">\u2501\xB7\u2501\xB7 \u4E00\u70B9\u9396\u7DDA</option>';
    $("object-line-type").value = line;
    for (const id of ["object-color", "object-color-picker", "object-line-type"]) $(id).disabled = locked;
    $("appearance-target").title = locked ? "\u30ED\u30C3\u30AF\u3055\u308C\u305F\u56F3\u5F62\u3092\u542B\u3080\u305F\u3081\u5909\u66F4\u3067\u304D\u307E\u305B\u3093" : es.length ? "\u9078\u629E\u3057\u305F\u56F3\u5F62\u3060\u3051\u3092\u5909\u66F4\u3057\u307E\u3059" : "\u9078\u629E\u89E3\u9664\u4E2D\u306F\u3001\u3053\u308C\u304B\u3089\u4F5C\u56F3\u3059\u308B\u56F3\u5F62\u306E\u521D\u671F\u8A2D\u5B9A\u3067\u3059";
    const effective = es[0] || { type: "line", userLayer: currentUserLayer(), appearance: defaults }, style = layerFor(effective, drawing.layers);
    if (color === "inherit") $("object-color-picker").value = displayLayerColor(style);
    $("object-line-preview").setAttribute("stroke-dasharray", line === "mixed" ? "2 3" : layerDash(style).join(" "));
    $("object-line-preview").setAttribute("stroke", displayLayerColor(style));
  }
  function setObjectAppearance(key, value) {
    try {
      const es = selectedEntities();
      if (es.length) {
        assertLayerSelection(drawing.entities, selected, drawing.layers);
        const next = drawing.entities.map((e) => selected.has(e.id) ? { ...e, appearance: appearancePatch(e.appearance, key, value) } : e);
        if (JSON.stringify(next) !== JSON.stringify(drawing.entities)) {
          drawing.commit(next);
          status("\u9078\u629E\u3057\u305F\u56F3\u5F62\u306E" + (key === "color" ? "\u8272" : "\u7DDA\u7A2E") + "\u3092\u5909\u66F4\u3057\u307E\u3057\u305F");
        }
      } else {
        drawing.creationAppearance = appearancePatch(drawing.creationAppearance, key, value);
        status("\u3053\u308C\u304B\u3089\u4F5C\u56F3\u3059\u308B\u56F3\u5F62\u306E" + (key === "color" ? "\u8272" : "\u7DDA\u7A2E") + "\u3092\u8A2D\u5B9A\u3057\u307E\u3057\u305F");
      }
      update();
    } catch (e) {
      status(e.message);
      renderAppearanceControls();
    }
  }
  function renderObjectProperties() {
    const info = selectionProperties(selectedEntities(), drawing.layers);
    $("object-properties-title").textContent = info.title;
    $("object-properties-values").innerHTML = info.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("object-properties-note").textContent = info.note;
  }
  function selectPropertiesPane(mode) {
    propertiesMode = mode === "object" ? "object" : "drawing";
    $("drawing-pane").hidden = propertiesMode !== "drawing";
    $("object-properties-pane").hidden = propertiesMode !== "object";
    for (const [id, key] of [["properties-drawing-tab", "drawing"], ["properties-object-tab", "object"]]) {
      $(id).setAttribute("aria-selected", String(propertiesMode === key));
      $(id).tabIndex = propertiesMode === key ? 0 : -1;
    }
    renderObjectProperties();
  }
  $("object-color").onchange = () => {
    const value = $("object-color").value;
    if (value === "custom") {
      renderAppearanceControls();
      $("object-color-picker").click();
    } else setObjectAppearance("color", value);
  };
  $("object-color-picker").onchange = () => setObjectAppearance("color", $("object-color-picker").value);
  $("object-line-type").onchange = () => setObjectAppearance("lineType", $("object-line-type").value);
  $("properties-drawing-tab").onclick = () => selectPropertiesPane("drawing");
  $("properties-object-tab").onclick = () => selectPropertiesPane("object");
  for (const id of ["properties-drawing-tab", "properties-object-tab"]) $(id).addEventListener("keydown", (e) => {
    if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
      e.preventDefault();
      selectPropertiesPane(e.key === "Home" ? "drawing" : e.key === "End" ? "object" : propertiesMode === "drawing" ? "object" : "drawing");
      $(propertiesMode === "drawing" ? "properties-drawing-tab" : "properties-object-tab").focus();
    }
  });
  function panel() {
    renderAppearanceControls();
    renderObjectProperties();
    renderLayerPreview();
    renderBlockLibrary();
    renderPanel();if(tool==='centerline'){$('fields').innerHTML+=field('centerOverrun','両端のはみ出し（用紙上 mm）',centerOverrun);$('geometry').hidden=false;}
    let guide2 = $("instruction").textContent;
    if (start && ["line", "centerline", "rect", "circle", "move", "copy"].includes(tool)) guide2 = tool === "circle" ? "\u5186\u5468\u4E0A\u306E\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : tool === "move" || tool === "copy" ? tool === "copy" ? "\u914D\u7F6E\u5148\u3092\u30AF\u30EA\u30C3\u30AF\u3002\u7D9A\u3051\u3066\u8907\u5199\u3001Esc\u3067\u7D42\u4E86\u3002" : "\u79FB\u52D5\u5148\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u7D42\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
    if(tool==="balloon")guide2=balloonState42?"番号の配置位置をクリック":"対象の図形 → 番号の配置位置をクリック";if(tool==="basecopy")guide2="コピーの基準点をクリック。貼り付けはCtrl＋V";if(tool==="bom-place")guide2="部品表の左上をクリック";$("operation-guide").textContent = names2[tool] + "：" + guide2;
  }
  function selectMenu(tab) {
    $("sketch-workbench").hidden = tab !== "sketch";
    for (const name of ["sketch", "favorites", "layout", "output", "settings"]) {
      const active = name === tab;
      $("menu-" + name).hidden = !active;
      $("tab-" + name).setAttribute("aria-selected", String(active));
      $("tab-" + name).tabIndex = active ? 0 : -1;
    }
    layoutRibbon();
  }
  function toggleProperties(open) {
    if(!open&&productUI?.pinned('properties'))return;if (open) {
      closePaperSettings();
      toggleAids(false);
      showLayers(false);
      draw();
    }
    $("properties").hidden = !open;
    $("toggle-properties").setAttribute("aria-expanded", String(open));
    if (!open && $("properties").contains(document.activeElement)) $("toggle-properties").focus();
  }
  function toggleAids(open) {
    if(!open&&productUI?.pinned('aid-settings'))return;if (open) {
      closePaperSettings();
      toggleProperties(false);
      showLayers(false);
      draw();
    }
    $("aid-settings").hidden = !open;
    $("toggle-aids").setAttribute("aria-expanded", String(open));
    if (open) $("close-aids").focus();
    else if ($("aid-settings").contains(document.activeElement)) $("toggle-aids").focus();
  }
  document.querySelectorAll("[data-menu]").forEach((b) => {
    b.onclick = () => selectMenu(b.dataset.menu);
    b.addEventListener("keydown", (e) => {
      const tabs = ["sketch", "favorites", "layout", "output", "settings"], i = tabs.indexOf(b.dataset.menu);
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
        e.preventDefault();
        const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
        selectMenu(tabs[next]);
        $("tab-" + tabs[next]).focus();
      }
    });
  });
  $("toggle-properties").onclick = () => toggleProperties($("properties").hidden);
  $("close-properties").onclick = () => toggleProperties(false);
  $("toggle-aids").onclick = () => toggleAids($("aid-settings").hidden);
  $("close-aids").onclick = () => toggleAids(false);
  $("aid-settings").addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      toggleAids(false);
    }
  });
