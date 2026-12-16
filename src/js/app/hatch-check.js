  // Hatch: regions bounded by crossing lines, and showing where an outline is still open.
  var hatchCheck = null; // { gaps, ends, idx, at, entities }
  var HATCH_GAP = "#dc2626", HATCH_END = "#ea580c";
  function hatchSceneCache() {
    if (!hatchCache || hatchCache.entities !== drawing.entities || hatchCache.layers !== drawing.layers) hatchCache = { entities: drawing.entities, layers: drawing.layers, loops: findHatchLoops(sceneEntities()) };
    return hatchCache;
  }
  // Center lines, hidden lines and other non-solid lines do not split regions.
  function hatchRegionGraph() {
    const c = hatchSceneCache();
    if (!c.graph) c.graph = hatchGraph(sceneEntities().filter((e) => (layerFor(e, drawing.layers).lineType || "solid") === "solid"));
    return c.graph;
  }
  // The smallest region around p: an outline chained end to end (it follows later edits), or, when lines
  // cross or meet in a T, the region they enclose.
  function hatchPick(p, settings = sketchSettings) {
    let chained = null, failure = null;
    try {
      chained = hatchFromLoops(hatchSceneCache().loops, p, settings);
    } catch (err) {
      failure = err;
    }
    const g = hatchRegionGraph(), r = g.tooBig ? null : hatchRegionAt(g, p);
    if (r && (!chained || area(r.loops[0]) < area(chained.loops[0]) * (1 - 1e-6)))
      return validateHatch({ id: crypto.randomUUID(), type: "hatch", pattern: "lines", angle: 45, spacing: 3, ...settings, boundaries: [], loops: r.loops.slice(0, 200) });
    if (chained) return chained;
    throw failure;
  }
  var hatchCheckTol = () => Math.min(20, Math.max(0.5, 40 / view.s));
  function runHatchCheck(at = null) {
    const g = hatchRegionGraph();
    if (g.tooBig) {
      hatchCheck = null;
      status("図形が多すぎるため、切れ目を調べられません。範囲を別の図面に分けてください。");
      return null;
    }
    const r = hatchGaps(g, hatchCheckTol()), ref = at || world({ x: w / 2, y: h / 2 });
    const dist = (q) => Math.hypot(q.x - ref.x, q.y - ref.y);
    r.gaps.sort((a, b) => dist(a.a) - dist(b.a));
    r.ends.sort((a, b) => dist(a) - dist(b));
    hatchCheck = { ...r, idx: -1, at, entities: drawing.entities };
    renderHatchCheck();
    draw();
    return r;
  }
  function hatchCheckSpots() {
    return hatchCheck ? [...hatchCheck.gaps.map((g) => ({ x: (g.a.x + g.b.x) / 2, y: (g.a.y + g.b.y) / 2 })), ...hatchCheck.ends] : [];
  }
  function hatchCheckSummary() {
    if (!hatchCheck) return "";
    const n = hatchCheck.gaps.length, m = hatchCheck.ends.length;
    if (!n && !m) return "切れ目は見つかりませんでした。";
    return (n ? "すき間 " + n + " か所（赤）" : "") + (n && m ? "・" : "") + (m ? "線の端 " + m + " か所（オレンジ）" : "");
  }
  function renderHatchCheck() {
    const box = $("hatch-check");
    if (!box) return;
    const spots = hatchCheckSpots().length, gaps = hatchCheck?.gaps.length || 0;
    box.innerHTML = '<button type="button" data-hc="run">切れ目をチェック</button>' + (hatchCheck ? '<p class="hc-summary">' + hatchCheckSummary() + "</p>" + (spots ? '<div class="hc-actions"><button type="button" data-hc="next">次の場所へ' + (hatchCheck.idx >= 0 ? "（" + (hatchCheck.idx + 1) + "/" + spots + "）" : "") + "</button>" + (gaps ? '<button type="button" data-hc="close" class="primary">すき間をつなぐ</button>' : "") + "</div>" : "") : '<p class="hc-summary">閉じていない輪郭の切れ目を赤で表示します。</p>');
  }
  function hatchCheckGo(i) {
    const spots = hatchCheckSpots();
    if (!spots.length) return;
    hatchCheck.idx = (i + spots.length) % spots.length;
    const q = spots[hatchCheck.idx];
    view.s = Math.max(view.s, Math.min(40, 300 / Math.max(hatchCheckTol(), 5)));
    view.x = w / 2 - q.x * view.s;
    view.y = h / 2 + q.y * view.s;
    paperViewActive = false;
    renderHatchCheck();
    refreshAid();
    update();
  }
  function hatchCheckOnScreen(q) {
    const s = screen(q);
    return s.x > 20 && s.y > 20 && s.x < w - 20 && s.y < h - 20;
  }
  function hatchCloseGaps() {
    const gaps = hatchCheck?.gaps || [];
    if (!gaps.length) return;
    let es = [...drawing.entities];
    const find = (id) => es.find((e) => e.id === id), same = (x, y, p) => Math.hypot(x - p.x, y - p.y) <= 1e-6, add = [];
    for (const g of gaps) {
      if (g.kind === "end") {
        let moved = false;
        for (const [id, from, to] of [[g.ids[0], g.a, g.b], [g.ids[1], g.b, g.a]]) {
          const e = find(id);
          if (moved || !e || e.type !== "line" || e.block) continue;
          const next = same(e.x, e.y, from) ? { ...e, x: to.x, y: to.y } : same(e.x2, e.y2, from) ? { ...e, x2: to.x, y2: to.y } : null;
          if (!next) continue;
          es = es.map((q) => q.id === id ? next : q);
          moved = true;
        }
        if (moved) continue;
      }
      const src = find(g.ids[0]);
      add.push({ id: crypto.randomUUID(), type: "line", x: g.a.x, y: g.a.y, x2: g.b.x, y2: g.b.y, ...src?.userLayer ? { userLayer: src.userLayer } : {}, ...src?.appearance ? { appearance: { ...src.appearance } } : {} });
    }
    commit([...es, ...add], "すき間を " + gaps.length + " か所つなぎました");
    const at = hatchCheck.at;
    hatchCheck = null;
    if (at) try {
      addEntity(hatchPick(at));
      status("すき間を " + gaps.length + " か所つないで、ハッチングしました。");
    } catch {
      runHatchCheck(at);
      status("すき間をつなぎました。まだ閉じていない場所があります：" + hatchCheckSummary());
    }
    renderHatchCheck();
    panel();
    draw();
  }
  // Called when a click could not find a closed region.
  function hatchFailed(p, err) {
    if (hatchRegionGraph().tooBig) {
      status(err.message);
      return;
    }
    const r = runHatchCheck(p);
    if (!r) return;
    if (!r.gaps.length && !r.ends.length) {
      status(err.message);
      return;
    }
    const spots = hatchCheckSpots();
    if (!hatchCheckOnScreen(spots[0])) hatchCheckGo(0);
    status("閉じた領域になっていません。" + hatchCheckSummary() + "を表示しました。" + (r.gaps.length ? "「すき間をつなぐ」でまとめて閉じられます。" : "線をつなげてから、もう一度クリックしてください。"));
  }
  function paintHatchCheck() {
    if (tool !== "hatch") {
      hatchCheck = null;
      return;
    }
    if (!hatchCheck) return;
    if (hatchCheck.entities !== drawing.entities) {
      const keep = hatchCheck.at;
      runHatchCheck(keep);
      if (!hatchCheck) return;
    }
    const spots = hatchCheckSpots(), cur = hatchCheck.idx >= 0 ? spots[hatchCheck.idx] : null;
    ctx.save();
    ctx.font = "600 11px system-ui, sans-serif";
    const ring = (q, r, color, width = 2) => {
      ctx.beginPath();
      ctx.arc(q.x, q.y, r, 0, 2 * Math.PI);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    };
    for (const g of hatchCheck.gaps) {
      const a = screen(g.a), b = screen(g.b);
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = HATCH_GAP;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ring(a, 9, HATCH_GAP);
      if (g.kind === "end") ring(b, 9, HATCH_GAP);
      else {
        ctx.fillStyle = HATCH_GAP;
        ctx.fillRect(b.x - 3, b.y - 3, 6, 6);
      }
      const label = "すき間 " + (g.d < 0.001 ? "0.001未満" : g.d.toFixed(g.d < 1 ? 3 : 2)), m = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 16 }, tw = ctx.measureText(label).width;
      ctx.fillStyle = HATCH_GAP;
      ctx.beginPath();
      ctx.roundRect(m.x - tw / 2 - 6, m.y - 9, tw + 12, 18, 9);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, m.x, m.y + 0.5);
    }
    for (const q of hatchCheck.ends) {
      const s = screen(q);
      ring(s, 6, HATCH_END);
      ctx.fillStyle = HATCH_END;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (cur) {
      ring(screen(cur), 18, uiColor("#66e0c4"), 2.5);
    }
    ctx.restore();
  }
  $("sketch-options").addEventListener("click", (e) => {
    const b = e.target.closest("[data-hc]");
    if (!b) return;
    e.preventDefault();
    try {
      if (b.dataset.hc === "run") {
        const r = runHatchCheck(null);
        if (r) status(hatchCheckSummary());
      } else if (b.dataset.hc === "next") hatchCheckGo((hatchCheck?.idx ?? -1) + 1);
      else if (b.dataset.hc === "close") hatchCloseGaps();
    } catch (err) {
      status(err.message);
    }
  });
