  function paperContentBounds() {
    let b = null;
    for (const e of sceneEntities()) {
      if (e.type === "construction") continue;
      for (const p of points(e, drawing.entities)) {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
        if (!b) b = { minX: p.x, maxX: p.x, minY: p.y, maxY: p.y };
        else {
          b.minX = Math.min(b.minX, p.x);
          b.maxX = Math.max(b.maxX, p.x);
          b.minY = Math.min(b.minY, p.y);
          b.maxY = Math.max(b.maxY, p.y);
        }
      }
    }
    return b;
  }
  function refreshPaperUI() {
    const p = drawing.paper;
    $("paper-size-status").textContent = paperLabel(p);
    $("paper-scale-status").textContent = scaleLabel(p.scale);
    $("paper-size-status").title = "\u7528\u7D19\u8A2D\u5B9A\u3092\u958B\u304F\uFF1A" + p.width + " \xD7 " + p.height + " mm";
    $("paper-scale-status").title = "\u5370\u5237\u7E2E\u5C3A\u3092\u5909\u66F4\uFF08\u753B\u9762\u306E\u30BA\u30FC\u30E0\u3068\u306F\u5225\uFF09";
    $("layout-border").setAttribute("aria-pressed", String(p.frame.template !== "none" && p.frame.borderVisible !== false));
    $("layout-title").setAttribute("aria-pressed", String(!["none", "border"].includes(p.frame.template) && p.frame.titleVisible !== false));
    const b = paperContentBounds();
    $("paper-fit-status").textContent = (p.visible || p.frame.template !== "none") && !fitsPaper(p, b) ? "\u4F5C\u56F3\u7BC4\u56F2\u5916\u3042\u308A" : "";
  }
  function applyPaper(p) {
    p = validatePaper(p);
    if (JSON.stringify(p) !== JSON.stringify(drawing.paper)) drawing.commit(rescaleDimensions(drawing.entities, p.scale), drawing.blocks, drawing.layers, p);
    update();
    status("\u7528\u7D19\u8A2D\u5B9A\u3092\u5909\u66F4\u3057\u307E\u3057\u305F\u3002\u56F3\u5F62\u306E\u5B9F\u5BF8\u306F\u5909\u308F\u308A\u307E\u305B\u3093\u3002");
  }
  function paintFrame() {
    let p = paperDraft || scaleDraft || drawing.paper;
    if (tool === "paper-position" && pointer) p = { ...p, x: pointer.x, y: pointer.y };
    const layout = frameLayout(p);
    if (!layout.lines.length && !layout.cells.length) return;
    const f = p.frame, factor = view.s / p.scale, r = paperRect(p), pt = (x, y) => screen({ x: r.minX + x / p.scale, y: r.minY + y / p.scale });
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = Math.max(0.5, f.lineWidth * factor);
    ctx.strokeStyle = activeTheme === "paper" ? "#BDB6AB" : "#3A4656";
    ctx.fillStyle = activeTheme === "paper" ? "#FFFFFF" : "#11171E";
    for (const c of layout.cells) {
      const a = pt(c.x, c.y + c.height);
      ctx.fillRect(a.x, a.y, c.width * factor, c.height * factor);
    }
    ctx.beginPath();
    for (const [x, y, x2, y2] of layout.lines) pathLine(pt(x, y), pt(x2, y2));
    ctx.stroke();
    for (const c of layout.circles || []) {
      const q = pt(c.x, c.y);
      ctx.beginPath();
      ctx.arc(q.x, q.y, c.r * factor, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.textBaseline = "top";
    ctx.fillStyle = uiColor("#e0e7ef");
    for (const t of frameTextItems(p, documentName)) {
      const q = pt(t.x, t.y), available = t.maxWidth * factor, font = t.height * factor;
      ctx.textAlign = t.align;
      ctx.font = `${font}px sans-serif`;
      const measured = ctx.measureText(t.text).width;
      ctx.font = `${Math.min(font, measured > available ? font * available / measured : font)}px sans-serif`;
      ctx.fillText(t.text, q.x, q.y, available);
    }
    ctx.restore();
  }
  function paintPaper() {
    let p = paperDraft || scaleDraft || drawing.paper;
    if (tool === "paper-position" && pointer) p = { ...p, x: pointer.x, y: pointer.y, visible: true };
    ctx.save();
    ctx.fillStyle = activeTheme === "paper" ? "#E9E6DF" : "#0A0E12";
    ctx.fillRect(0, 0, w, h);
    if (p.visible) {
      const r = paperRect(p), a = screen({ x: r.minX, y: r.maxY }), ww = p.width / p.scale * view.s, hh = p.height / p.scale * view.s;
      ctx.fillStyle = activeTheme === "paper" ? "#FFFFFF" : "#11171E";
      ctx.fillRect(a.x, a.y, ww, hh);
      ctx.lineWidth = 1;
      ctx.strokeStyle = activeTheme === "paper" ? "#D6D1C8" : "#2B3542";
      ctx.strokeRect(a.x, a.y, ww, hh);
    }
    ctx.restore();
  }
  function paintOrigin() {
    const o = screen({ x: 0, y: 0 });
    if (o.x < 0 || o.y < 0 || o.x > w || o.y > h) return;
    ctx.save();
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.font = "bold 12px sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    for (const [dx, dy, label, color] of [[48, 0, "X", uiColor("#66e0c4")], [0, -48, "Y", uiColor("#7ca9b8")]]) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.beginPath();
      pathLine(o, { x: o.x + dx, y: o.y + dy });
      ctx.stroke();
      const x = o.x + dx, y = o.y + dy;
      ctx.beginPath();
      ctx.moveTo(x, y);
      if (dx) {
        ctx.lineTo(x - 7, y - 3.5);
        ctx.lineTo(x - 7, y + 3.5);
      } else {
        ctx.lineTo(x - 3.5, y + 7);
        ctx.lineTo(x + 3.5, y + 7);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillText(label, x + (dx ? 5 : 7), y + (dx ? -8 : -2));
    }
    ctx.strokeStyle = uiColor("#5e7288");
    ctx.beginPath();
    ctx.arc(o.x, o.y, 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = uiColor("#5e7288");
    ctx.fillText("0", o.x - 12, o.y + 12);
    ctx.restore();
  }
  function fitPaperView(p = drawing.paper) {
    paperViewActive = true;
    if (w <= 0 || h <= 0) return;
    const r = paperRect(p);
    view.s = Math.max(1e-5, Math.min(500, Math.min(Math.max(40, w - 80) / (r.maxX - r.minX), Math.max(40, h - 80) / (r.maxY - r.minY))));
    view.x = w / 2 - p.x * view.s;
    view.y = h / 2 + p.y * view.s;
    update();
  }
  function refreshFrameFields(p) {
    const keys = p.frame.template === "wide" ? ["company", "number", "title", "date", "finish", "material", "thickness", "sales", "approval", "check", "author"] : p.frame.template === "mechanical" ? ["title", "number", "revision", "material", "quantity", "author", "date"] : p.frame.template === "simple" ? ["title", "number", "date"] : [];
    for (const k of Object.keys(FRAME_FIELDS)) $("frame-field-" + k).hidden = !keys.includes(k);
    $("frame-width-label").hidden = ["none", "border"].includes(p.frame.template);
  }
  function selectPaperPane(mode) {
    const title = mode === "title";
    $("paper-pane").hidden = title;
    $("title-pane").hidden = !title;
    $("paper-pane-tab").setAttribute("aria-pressed", String(!title));
    $("title-pane-tab").setAttribute("aria-pressed", String(title));
  }
  function fillPaperSettings(p) {
    refreshFrameFields(p);
    $("frame-layout-note").textContent = frameLayout(p).compact ? "\u5C0F\u3055\u3044\u7528\u7D19\u5411\u3051\u306E\u30B3\u30F3\u30D1\u30AF\u30C8\u914D\u7F6E\u3092\u4F7F\u7528\u3057\u307E\u3059\u3002" : "\u8868\u984C\u6B04\u306F\u56F3\u67A0\u306E\u53F3\u4E0B\u306B\u914D\u7F6E\u3057\u307E\u3059\u3002\u7E2E\u5C3A\u306F\u81EA\u52D5\u8868\u793A\u3067\u3059\u3002";
    $("frame-template").value = p.frame.template;
    $("frame-line-width").value = p.frame.lineWidth;
    $("frame-text-height").value = p.frame.textHeight;
    $("frame-width").value = p.frame.width;
    for (const k of Object.keys(FRAME_FIELDS)) $("frame-" + k).value = p.frame.fields[k];
    $("paper-size").value = p.size;
    $("paper-orientation").value = p.orientation;
    $("paper-width").value = p.width;
    $("paper-height").value = p.height;
    $("paper-scale").value = scaleLabel(p.scale);
    $("frame-border-visible").checked = p.frame.borderVisible !== false && p.frame.template !== "none";
    $("frame-title-visible").checked = p.frame.titleVisible !== false && !["none", "border"].includes(p.frame.template);
    for (const k of ["top", "right", "bottom", "left"]) $("paper-margin-" + k).value = p.margins[k];
    $("paper-width").disabled = $("paper-height").disabled = p.size !== "custom";
    $("paper-error").textContent = "";
  }
  function readPaperSettings() {
    for (const id of ["paper-width", "paper-height", ...["top", "right", "bottom", "left"].map((k) => "paper-margin-" + k)]) if (String($(id).value).trim() === "") throw Error("\u7528\u7D19\u5BF8\u6CD5\u30FB\u4F59\u767D\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    let template = $("frame-template").value;
    const templateChanged = template !== paperDraft.frame.template;
    if (template === paperDraft.frame.template && (template === "none" && ($("frame-border-visible").checked || $("frame-title-visible").checked) || template === "border" && $("frame-title-visible").checked)) {
      template = "wide";
      $("frame-template").value = template;
    }
    const p = validatePaper({ ...paperDraft, frame: { template, borderVisible: templateChanged ? true : $("frame-border-visible").checked, titleVisible: templateChanged ? true : $("frame-title-visible").checked, lineWidth: Number($("frame-line-width").value), textHeight: Number($("frame-text-height").value), width: Number($("frame-width").value), fields: Object.fromEntries(Object.keys(FRAME_FIELDS).map((k) => [k, $("frame-" + k).value])) }, size: $("paper-size").value, orientation: $("paper-orientation").value, width: Number($("paper-width").value), height: Number($("paper-height").value), scale: $("paper-scale").value === scaleLabel(paperDraft.scale) ? paperDraft.scale : parseScale($("paper-scale").value), visible: true, margins: Object.fromEntries(["top", "right", "bottom", "left"].map((k) => [k, Number($("paper-margin-" + k).value)])) });
    return p;
  }
  function previewPaperSettings() {
    try {
      const p = readPaperSettings();
      paperDraft = p;
      $("frame-border-visible").checked = p.frame.borderVisible && p.frame.template !== "none";
      $("frame-title-visible").checked = p.frame.titleVisible && !["none", "border"].includes(p.frame.template);
      refreshFrameFields(p);
      $("frame-layout-note").textContent = frameLayout(p).compact ? "\u5C0F\u3055\u3044\u7528\u7D19\u5411\u3051\u306E\u30B3\u30F3\u30D1\u30AF\u30C8\u914D\u7F6E\u3092\u4F7F\u7528\u3057\u307E\u3059\u3002" : "\u8868\u984C\u6B04\u306F\u56F3\u67A0\u306E\u53F3\u4E0B\u306B\u914D\u7F6E\u3057\u307E\u3059\u3002\u7E2E\u5C3A\u306F\u81EA\u52D5\u8868\u793A\u3067\u3059\u3002";
      $("paper-error").textContent = "";
      $("paper-width").disabled = $("paper-height").disabled = p.size !== "custom";
      if (p.size !== "custom") {
        $("paper-width").value = p.width;
        $("paper-height").value = p.height;
      }
      draw();
      return p;
    } catch (e) {
      $("paper-error").textContent = e.message;
      return null;
    }
  }
  function openPaperSettings(mode = "paper") {
    closeScalePopup();
    setTool("select");
    toggleProperties(false);
    toggleAids(false);
    showLayers(false);
    $("block-panel").hidden = true;
    paperDraft = structuredClone(drawing.paper);
    fillPaperSettings(paperDraft);
    selectPaperPane(mode);
    $("paper-dialog").hidden = false;
    $("toggle-paper").setAttribute("aria-expanded", "true");
    $("paper-size-status").setAttribute("aria-expanded", "true");
    $(mode === "title" ? "frame-company" : "paper-size").focus();
  }
  function closePaperSettings() {
    if(productUI?.pinned('paper-dialog'))return;paperDraft = null;
    $("paper-dialog").hidden = true;
    $("toggle-paper").setAttribute("aria-expanded", "false");
    $("paper-size-status").setAttribute("aria-expanded", "false");
  }
  function finishPaperSettings(position = false) {
    const p = previewPaperSettings();
    if (!p) return;
    closePaperSettings();
    applyPaper(p);
    if (position) {
      setTool("paper-position");
      canvas.focus();
    } else $("paper-size-status").focus();
  }
  function autoPaper(mode, from = "drawing") {
    try {
      const p = from === "settings" ? readPaperSettings() : from === "scale" ? { ...drawing.paper, scale: parseScale($("quick-scale").value) } : drawing.paper, b = paperContentBounds(), next = mode === "center" ? centerPaper(p, b) : fitPaperToBounds(p, b, mode === "standard");
      if (from === "settings") {
        paperDraft = next;
        fillPaperSettings(next);
        draw();
      } else if (from === "scale") {
        scaleDraft = next;
        $("quick-scale").value = scaleLabel(next.scale);
        $("scale-error").textContent = "";
        draw();
      } else {
        applyPaper(next);
        fitPaperView(next);
      }
    } catch (e) {
      if (from === "settings") $("paper-error").textContent = e.message;
      else if (from === "scale") $("scale-error").textContent = e.message;
      else status(e.message);
    }
  }
  function closeScalePopup() {
    scaleDraft = null;
    $("scale-popup").hidden = true;
    $("paper-scale-status").setAttribute("aria-expanded", "false");
  }
  function openScalePopup() {
    if (!$("scale-popup").hidden) {
      closeScalePopup();
      draw();
      return;
    }
    setTool("select");
    scaleDraft = structuredClone(drawing.paper);
    $("quick-scale").value = scaleLabel(drawing.paper.scale);
    $("scale-error").textContent = "";
    $("scale-popup").hidden = false;
    $("paper-scale-status").setAttribute("aria-expanded", "true");
    $("quick-scale").focus();
    $("quick-scale").select();
  }
  function previewScale() {
    try {
      scaleDraft = { ...scaleDraft || drawing.paper, scale: scaleDraft && $("quick-scale").value === scaleLabel(scaleDraft.scale) ? scaleDraft.scale : parseScale($("quick-scale").value) };
      $("scale-error").textContent = "";
      draw();
      return scaleDraft;
    } catch (e) {
      $("scale-error").textContent = e.message;
      return null;
    }
  }
  $("paper-size").innerHTML = Object.keys(PAPER_SIZES).map((k) => `<option value="${k}">${k}${k[0] === "B" ? " (JIS)" : ""}</option>`).join("") + '<option value="custom">\u81EA\u7531\u30B5\u30A4\u30BA</option>';
  $("paper-scale-options").innerHTML = STANDARD_SCALES.map((s) => `<option value="${scaleLabel(s)}"></option>`).join("");
  $("toggle-paper").onclick = () => {
    if ($("paper-dialog").hidden) openPaperSettings();
    else {
      closePaperSettings();
      draw();
    }
  };
  $("paper-size-status").onclick = openPaperSettings;
  $("paper-scale-status").onclick = openScalePopup;
  $("paper-form").addEventListener("input", previewPaperSettings);
  $("paper-orientation").addEventListener("change", () => {
    if ($("paper-size").value === "custom") {
      const a = $("paper-width").value;
      $("paper-width").value = $("paper-height").value;
      $("paper-height").value = a;
    }
    previewPaperSettings();
  });
  $("paper-form").onsubmit = (e) => {
    e.preventDefault();
    finishPaperSettings();
  };
  $("paper-cancel").onclick = () => {
    closePaperSettings();
    draw();
    $("paper-size-status").focus();
  };
  $("paper-close").onclick = $("paper-cancel").onclick;
  $("paper-position").onclick = () => finishPaperSettings(true);
  $("paper-center").onclick = () => autoPaper("center", "settings");
  $("paper-standard").onclick = () => autoPaper("standard", "settings");
  $("paper-exact").onclick = () => autoPaper("exact", "settings");
  $("paper-origin").onclick = () => {
    closePaperSettings();
    closeScalePopup();
    applyPaper(paperAtOrigin(drawing.paper));
    fitPaperView();
    status("\u56F3\u67A0\u306E\u5DE6\u4E0B\u89D2\u3092\u539F\u70B9\u306B\u5408\u308F\u305B\u307E\u3057\u305F\u3002\u56F3\u5F62\u306E\u5EA7\u6A19\u306F\u5909\u66F4\u3057\u3066\u3044\u307E\u305B\u3093\u3002");
  };
  $("paper-view").onclick = () => {
    if (paperDraft) {
      paperDraft = { ...paperDraft, visible: true };
      fitPaperView(paperDraft);
      return;
    }
    if (!drawing.paper.visible) applyPaper({ ...drawing.paper, visible: true });
    fitPaperView();
  };
  $("paper-pane-tab").onclick = () => selectPaperPane("paper");
  $("title-pane-tab").onclick = () => selectPaperPane("title");
  $("layout-title-edit").onclick = () => openPaperSettings("title");
  $("layout-print").onclick = () => $("print-drawing").click();
  function toggleFramePart(part) {
    closePaperSettings();
    const f = drawing.paper.frame, active = part === "borderVisible" ? f.template !== "none" && f.borderVisible !== false : !["none", "border"].includes(f.template) && f.titleVisible !== false;
    const next = { ...f, [part]: !active };
    if (f.template === "none" || part === "titleVisible" && f.template === "border") {
      next.template = "wide";
      next.borderVisible = part === "borderVisible";
      next.titleVisible = part === "titleVisible";
    }
    applyPaper({ ...drawing.paper, frame: next });
  }
  $("layout-border").onclick = () => toggleFramePart("borderVisible");
  $("layout-title").onclick = () => toggleFramePart("titleVisible");
  $("frame-save-defaults").onclick = () => {
    try {
      const p = readPaperSettings();
      saveFrameDefaults(localStorage, p.frame);
      $("paper-error").textContent = "\u793E\u540D\u30FB\u66F8\u5F0F\u3092\u65B0\u898F\u56F3\u9762\u306E\u6A19\u6E96\u8A2D\u5B9A\u3068\u3057\u3066\u4FDD\u5B58\u3057\u307E\u3057\u305F\u3002";
    } catch (e) {
      $("paper-error").textContent = "\u6A19\u6E96\u8A2D\u5B9A\u3092\u4FDD\u5B58\u3067\u304D\u307E\u305B\u3093\uFF1A" + e.message;
    }
  };
  $("frame-external").onclick = () => {
    $("frame-company").value = "\u793E\u540D";
    previewPaperSettings();
    $("paper-error").textContent = "\u3053\u306E\u56F3\u9762\u306E\u793E\u540D\u3092\u300C\u793E\u540D\u300D\u306B\u5909\u66F4\u3057\u307E\u3057\u305F\u3002\u65B0\u898F\u56F3\u9762\u306B\u3082\u4F7F\u3046\u5834\u5408\u306F\u6A19\u6E96\u306B\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
  };
  $("paper-size").addEventListener("change", () => {
    if ($("paper-size").value === "custom") $("paper-details").open = true;
    previewPaperSettings();
  });
  $("quick-scale").addEventListener("input", previewScale);
  $("quick-scale-form").onsubmit = (e) => {
    e.preventDefault();
    const p = previewScale();
    if (p) {
      closeScalePopup();
      applyPaper(p);
      $("paper-scale-status").focus();
    }
  };
  $("quick-scale-cancel").onclick = () => {
    closeScalePopup();
    draw();
    $("paper-scale-status").focus();
  };
  $("quick-standard").onclick = () => autoPaper("standard", "scale");
  $("quick-exact").onclick = () => autoPaper("exact", "scale");
