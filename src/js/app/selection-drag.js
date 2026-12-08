  function beginSelectionDrag(pixel, event) {
    if (event.shiftKey) return false;
    const p = world(pixel),handle=selectionHandleAt(pixel),id=handle?.id||pick(p);
    if (!id) return false;
    if (!selected.has(id)) selected = blockSelection(drawing.entities, /* @__PURE__ */ new Set([id]));
    panel();
    update();
    try {
      requireLayerSelection();
    } catch (e) {
      status(e.message);
      return true;
    }
    const ids = new Set(selected), own = drawing.entities.filter((e) => ids.has(e.id)), anchor = handle?.point||aidAnchors(own).filter((a) => distance(a.point, p) < 10 / view.s).sort((a, b) => distance(a.point, p) - distance(b.point, p))[0]?.point || p;
    const others = sceneEntities().filter((e) => !ids.has(e.id));
    selectionDrag = { pixel: { ...pixel }, down: p, anchor: { ...anchor }, ids, source: drawing.entities, others, anchors: aidAnchors(others.filter(isGeometry)), active: false, preview: null };
    canvas.setPointerCapture(event.pointerId);
    return true;
  }
  function moveSelectionDrag(pixel) {
    const st = selectionDrag;
    if (!st) return;
    if (!st.active && distance(pixel, st.pixel) < 4) return;
    st.active = true;
    if (st.source !== drawing.entities) {
      selectionDrag = null;
      clearAid();
      draw();
      return;
    }
    const p = world(pixel), raw = { x: st.anchor.x + p.x - st.down.x, y: st.anchor.y + p.y - st.down.y }, settings = aidSettings();
    aidResult = resolveAid({ entities: st.others.filter(isGeometry), p: raw, start: st.anchor, tool: "move", scale: view.s, settings, anchors: st.anchors, constructionPoints: settings.intersection ? constructionSnaps(st.others, raw, 10 / view.s) : [] });
    snapPoint = aidResult.kind ? aidResult.point : null;
    pointer = aidResult.point;
    st.dx = pointer.x - st.anchor.x;
    st.dy = pointer.y - st.anchor.y;
    st.preview = transformSelection(st.source, st.ids, st.dx, st.dy);
    status(`\u79FB\u52D5 \u0394X ${round(st.dx)} / \u0394Y ${round(st.dy)} mm \xB7 \u96E2\u3057\u3066\u78BA\u5B9A \xB7 Esc\u53D6\u6D88`);
    draw();
  }
  function finishSelectionDrag(pixel) {
    moveSelectionDrag(pixel);snapOnce42=null;
    const st = selectionDrag;
    selectionDrag = null;
    try {
      if (st?.active && st.preview && Math.hypot(st.dx, st.dy) > 1e-8) {
        commit(st.preview.entities, "\u30C9\u30E9\u30C3\u30B0\u3067\u79FB\u52D5\u3057\u307E\u3057\u305F");
        selected = st.preview.ids;
      }
    } catch (e) {
      status(e.message);
    }
    clearAid();
    panel();
    update();
  }
