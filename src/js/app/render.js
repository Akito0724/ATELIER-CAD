  function pathLine(a, b) {
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  // Main-scene painter. Shapes whose bounds lie off-screen are skipped, and plain unselected
  // lines/rectangles/circles/arcs are stroked directly without a save/restore per shape.
  // (Merging many shapes into one path was measured too: it was slower with software rendering.)
  // Everything else (selection, hatches, text, dimensions, polylines) still goes through paint().
  function quickBounds(e) {
    if (e.type === "line" || e.type === "rect") return [Math.min(e.x, e.x2), Math.min(e.y, e.y2), Math.max(e.x, e.x2), Math.max(e.y, e.y2)];
    if (e.type === "circle" || e.type === "arc") return [e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r];
    return null;
  }
  function paintEntitiesFast(es) {
    const ordered = es.some((e) => e.type === "hatch") ? [...es].sort((a2, b2) => (a2.type === "hatch" ? 0 : 1) - (b2.type === "hatch" ? 0 : 1)) : es;
    const lo = world({ x: -20, y: h + 20 }), hi = world({ x: w + 20, y: -20 });
    const alpha = ctx.globalAlpha;
    for (const e of ordered) {
      const bb = quickBounds(e);
      if (bb && (bb[2] < lo.x || bb[0] > hi.x || bb[3] < lo.y || bb[1] > hi.y)) continue;
      if (!bb || selected.has(e.id)) {
        paint(e, selected.has(e.id) ? uiColor("#66e0c4") : null, false, es);
        continue;
      }
      const layer = layerFor(e, drawing.layers);
      if (!layer.visible) continue;
      ctx.globalAlpha = layer.dimmed ? alpha * 0.3 : alpha;
      ctx.strokeStyle = displayLayerColor(layer);
      ctx.lineWidth = layer.width;
      ctx.setLineDash(layerDash(layer));
      ctx.beginPath();
      if (e.type === "circle" || e.type === "arc") {
        const p = screen(e);
        if (e.type === "arc") ctx.arc(p.x, p.y, e.r * view.s, -e.start, -e.start - e.sweep, true);
        else ctx.arc(p.x, p.y, e.r * view.s, 0, Math.PI * 2);
      } else for (const [a, b] of segments(e)) pathLine(screen(a), screen(b));
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    ctx.setLineDash([]);
  }
  function paint(e, color = null, dash = false, es = drawing.entities) {
    ctx.save();
    if (!selected.has(e.id) && !dash && layerFor(e, drawing.layers).dimmed) ctx.globalAlpha *= 0.3;
    try {
      paintEntity(e, color, dash, es);
    } finally {
      ctx.restore();
    }
  }
  function paintEntity(e, color = null, dash = false, es = drawing.entities) {
    if (!isVisible(e)) return;
    color = color || displayLayerColor(layerFor(e, drawing.layers));
    if (e.type === "construction") {
      paintConstruction(e, dash);
      return;
    }
    if (extraTypes.includes(e.type)) {
      paintExtra(e, color, dash);
      return;
    }
    if (e.type === "hatch") {
      paintHatch(e, color, dash, es);
      return;
    }
    if (e.type === "centermark") {
      paintCenterMark(e, color, dash, es);
      return;
    }
    if (isAnnotation(e)) {
      paintAnnotation(e, color, dash, es);
      return;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = layerFor(e, drawing.layers).width + (selected.has(e.id) ? 0.6 : 0);
    ctx.setLineDash(dash ? [6, 5] : layerDash(layerFor(e, drawing.layers)));
    ctx.beginPath();
    if (["circle", "arc"].includes(e.type)) {
      let p = screen(e);
      if (e.type === "arc") ctx.arc(p.x, p.y, e.r * view.s, -e.start, -e.start - e.sweep, true);
      else ctx.arc(p.x, p.y, e.r * view.s, 0, Math.PI * 2);
    } else for (const [a, b] of segments(e)) pathLine(screen(a), screen(b));
    ctx.stroke();
    ctx.setLineDash([]);
    if (selected.has(e.id) && !dash && !e.block) {
      ctx.fillStyle = uiColor("#66e0c4");
      for (const p of points(e)) {
        let q = screen(p);
        ctx.fillRect(q.x - 3, q.y - 3, 6, 6);
      }
    }
  }
  function paintGuides() {
    if (!pointer) return;
    ctx.save();
    ctx.strokeStyle = uiColor("#7ca9b8");
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    for (const g of aidResult?.guides || []) {
      let a = screen(g.a), b = screen(g.b);
      if (g.infinite) {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
        if (len < 1e-9) continue;
        const reach = w + h;
        a = { x: a.x - dx / len * reach, y: a.y - dy / len * reach };
        b = { x: b.x + dx / len * reach, y: b.y + dy / len * reach };
      }
      ctx.beginPath();
      pathLine(a, b);
      ctx.stroke();
    }
    if (reference && ["line", "centerline"].includes(tool)) {
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.beginPath();
      pathLine(screen(reference.a), screen(reference.b));
      ctx.stroke();
    }
    ctx.restore();
  }
  function paintAidMarker() {
    if (!snapPoint || !aidResult?.kind || !pointer) return;
    const p = screen(snapPoint);
    ctx.save();
    ctx.strokeStyle = uiColor("#ffc873");
    ctx.fillStyle = uiColor("#ffc873");
    ctx.lineWidth = 1.8;
    ctx.setLineDash([]);
    ctx.beginPath();
    switch (aidResult.kind) {
      case "midpoint":
        ctx.moveTo(p.x, p.y - 7);
        ctx.lineTo(p.x - 6, p.y + 5);
        ctx.lineTo(p.x + 6, p.y + 5);
        ctx.closePath();
        break;
      case "center":
      case "tangent":
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        break;
      case "intersection":
        pathLine({ x: p.x - 5, y: p.y - 5 }, { x: p.x + 5, y: p.y + 5 });
        pathLine({ x: p.x - 5, y: p.y + 5 }, { x: p.x + 5, y: p.y - 5 });
        break;
      case "quadrant":
        ctx.moveTo(p.x, p.y - 7);
        ctx.lineTo(p.x + 7, p.y);
        ctx.lineTo(p.x, p.y + 7);
        ctx.lineTo(p.x - 7, p.y);
        ctx.closePath();
        break;
      default:
        ctx.rect(p.x - 5, p.y - 5, 10, 10);
    }
    ctx.stroke();
    ctx.font = '14px "Segoe UI",sans-serif';
    const label = aidResult.label, width2 = Math.min(w - 8, ctx.measureText(label).width + 16), x = Math.max(4, Math.min(w - width2 - 4, p.x + 16)), y = Math.max(4, Math.min(h - 30, p.y + 16));
    ctx.fillStyle = uiColor("#17232f");
    ctx.fillRect(x, y, width2, 27);
    ctx.strokeStyle = uiColor("#816b42");
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width2, 27);
    ctx.fillStyle = uiColor("#ffd997");
    ctx.fillText(label, x + 8, y + 18);
    ctx.restore();
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    paintPaper();
    if(grid48!==false){
    let step = Number($("spacing").value);
    while (step * view.s < 20) step *= 5;
    while (step * view.s > 150) step /= 5;
    let a = world({ x: 0, y: h }), b = world({ x: w, y: 0 });
    ctx.lineWidth = 1;
    ctx.strokeStyle = uiColor("#1d2734");
    ctx.beginPath();
    for (let x = Math.ceil(a.x / step) * step; x <= b.x; x += step) {
      let p = screen({ x, y: 0 });
      pathLine({ x: p.x, y: 0 }, { x: p.x, y: h });
    }
    for (let y = Math.ceil(a.y / step) * step; y <= b.y; y += step) {
      let p = screen({ x: 0, y });
      pathLine({ x: 0, y: p.y }, { x: w, y: p.y });
    }
    ctx.stroke();
    }
    paintGuides();
    paintFrame();paintEditBackground();
    const visibleEntities = selectionDrag?.preview ? selectionDrag.preview.entities : vertexDrag?.preview ? drawing.entities.map((e) => e.id === vertexDrag.original.id ? vertexDrag.preview : e) : dimensionDrag?.preview ? drawing.entities.map((e) => e.id === dimensionDrag.original.id ? dimensionDrag.preview : e) : stretch?.preview?.entities || repeat?.preview?.retained || drawing.entities;
    paintEntitiesFast(visibleEntities);
    if (start && pointer && !numericState?.preview) {
      if (["line", "centerline", "rect", "circle"].includes(tool)) {
        const preview = makeSketchEntity(tool, start, pointer);
        paint(preview, uiColor("#66e0c4"), true);
        const p = screen(pointer);
        ctx.fillStyle = uiColor("#66e0c4");
        ctx.font = "12px monospace";
        const label = tool === "circle" ? "\u03C6 " + (distance(start, pointer) * 2).toFixed(2) : tool === "rect" ? Math.abs(pointer.x - start.x).toFixed(2) + " \xD7 " + Math.abs(pointer.y - start.y).toFixed(2) : distance(start, pointer).toFixed(2) + " mm";
        ctx.fillText(label, p.x + 14, p.y - 12);
      } else if (tool === "move" || tool === "copy") {
        const preview = transformSelection(drawing.entities, selected, pointer.x - start.x, pointer.y - start.y, false).entities;
        for (const e of preview.filter((e2) => selected.has(e2.id))) paint(e, uiColor("#66e0c4"), true, preview);
      }
    }
    if (box) {
      const a2 = screen(box.a), b2 = screen(box.b);
      ctx.fillStyle = box.a.x>box.b.x?"#4c987820":"#518abb20";
      ctx.fillRect(a2.x, a2.y, b2.x - a2.x, b2.y - a2.y);
      ctx.strokeStyle = box.a.x>box.b.x?"#4c9878":"#518abb";
      ctx.setLineDash(box.a.x>box.b.x?[5,4]:[]);
      ctx.strokeRect(a2.x, a2.y, b2.x - a2.x, b2.y - a2.y);
      ctx.setLineDash([]);
    }
    if (pointer && tool === "offset" && selected.size) {
      try {
        const e = drawing.entities.find((e2) => selected.has(e2.id));
        paint(offsetEntity(e, offsetValue(), pointer), uiColor("#ffc873"), true);
      } catch {
      }
    }
    if (pointer && tool === "trim") {
      try {
        const r = trimAt(pointer);
        if (r) paint(r.removed, uiColor("#ff7d89"), true);
      } catch {
      }
    }
    paintClipboardPreview();
    paintExtensionPreview();
    paintOrigin();
    paintSketchPreview();
    paintBlockSelection(visibleEntities);paintSelectionHandles();paintQuickDraw();
    paintBlockPreview();
    paintAnnotationPreview();
    paintChainPreview();
    paintDimensionCenter();
    paintAidMarker();
    paintStretch();
    paintRepeat();
    paintLeaderPreview();
    if (pointer && tool === "extend") {
      try {
        const r = extensionAt(pointer);
        if (r) paint(r.added, uiColor("#66e0c4"), true);
      } catch {
      }
    }
    if (pointer && constructionTools.includes(tool)) {
      try {
        paintConstruction(constructionLine(pointer, constructionAngle()), true);
      } catch {
      }
    }
    if (pointer && tool !== "select") {
      let p = screen(pointer);
      ctx.strokeStyle = uiColor("#79968f");
      ctx.lineWidth = 1;
      ctx.beginPath();
      pathLine({ x: p.x - 11, y: p.y }, { x: p.x + 11, y: p.y });
      pathLine({ x: p.x, y: p.y - 11 }, { x: p.x, y: p.y + 11 });
      ctx.stroke();
    }
  }
  new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), d = devicePixelRatio || 1, oldW = w, oldH = h;
    w = r.width;
    h = r.height;
    if (!paperViewActive && oldW > 0 && oldH > 0) {
      view.x += (w - oldW) / 2;
      view.y += (h - oldH) / 2;
    }
    canvas.width = w * d;
    canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (stretch?.phase === "input") {
      const f = $("stretch-popup");
      f.style.left = Math.max(8, Math.min(w - 196, parseFloat(f.style.left) || 8)) + "px";
      f.style.top = Math.max(8, Math.min(h - 136, parseFloat(f.style.top) || 8)) + "px";
    }
    positionLayerWidget();
    if (paperViewActive) fitPaperView(paperDraft || scaleDraft || drawing.paper);
    else draw();
    for (const id of ["numeric-popup", "measure-popup"]) if (!$(id).hidden) placePopover(id, { x: Math.min(parseFloat($(id).style.left) || 8, w - 240) - 18, y: Math.min(parseFloat($(id).style.top) || 8, h - 280) - 16 });
  }).observe(canvas);
  $("toggle-layers").onclick = () => showLayers($("layer-panel").hidden);
  $("close-layers").onclick = () => showLayers(false);
  $("layer-list").onchange = (e) => {
    const t = e.target;
    if (!t.dataset.layer || t.dataset.setting === "name") return;
    setLayerSetting(t.dataset.layer, t.dataset.setting, ["visible", "locked"].includes(t.dataset.setting) ? t.checked : t.dataset.setting === "width" ? t.value.trim() === "" && drawing.layers.find((l) => l.id === t.dataset.layer)?.kind === "user" ? null : Number(t.value) / 0.25 : t.value);
  };
  $("block-create").onclick = beginBlockCreate;
  $("block-explode").onclick = dissolveSelectedBlocks;
  $("block-library").onclick = () => {
    if ($("block-panel").hidden) showBlocks();
    else $("block-panel").hidden = true;
  };
  $("block-close").onclick = () => {
    if (blockState) setTool("select");
    $("block-panel").hidden = true;
  };
  $("block-create-form").onsubmit = prepareBlockBase;
  $("block-scope").onchange = () => {
    blockMessage("");
    renderBlockLibrary();
  };
  $("block-import").onclick = () => $("block-file").click();
  $("block-file").onchange = importBlock;
  $("block-library-list").onclick = (e) => {
    const button = e.target.closest("[data-block-action]");
    if (button) blockLibraryAction(button.dataset.blockAction, Number(button.dataset.index));
  };
