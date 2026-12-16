  // Print range: pick a window on the drawing (two corners), then go back to the print dialog.
  var printWindowPick = null; // { start, done }
  function startPrintWindow(done) {
    setTool("print-window");
    printWindowPick = { start: null, done };
    status("印刷する範囲の角をクリックしてください。Escで取消。");
    panel();
    draw();
    canvas.focus();
  }
  function printWindowClick(p) {
    if (!printWindowPick) {
      setTool("select");
      return;
    }
    if (!printWindowPick.start) {
      printWindowPick.start = { x: p.x, y: p.y };
      panel();
      draw();
      return;
    }
    const a = printWindowPick.start, r = { minX: Math.min(a.x, p.x), maxX: Math.max(a.x, p.x), minY: Math.min(a.y, p.y), maxY: Math.max(a.y, p.y) };
    if (r.maxX - r.minX < 1e-6 || r.maxY - r.minY < 1e-6) throw Error("範囲が小さすぎます。対角の角をクリックしてください。");
    const done = printWindowPick.done;
    printWindowPick = null;
    setTool("select");
    draw();
    done(r);
  }
  function printWindowInstruction() {
    return printWindowPick?.start ? "対角の角をクリックして印刷範囲を確定。Escで取消。" : "印刷する範囲の角をクリック。Escで取消。";
  }
  function paintPrintWindow() {
    if (tool !== "print-window") {
      printWindowPick = null;
      return;
    }
    if (!printWindowPick?.start || !pointer) return;
    const a = screen(printWindowPick.start), b = screen(pointer);
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = uiColor("#66e0c4");
    ctx.lineWidth = 1.5;
    ctx.fillStyle = uiColor("#66e0c418");
    ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    ctx.restore();
  }
