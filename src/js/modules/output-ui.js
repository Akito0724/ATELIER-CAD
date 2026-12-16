  // .sites-checkout/dist/output-ui.mjs
  function installOutputUI(getDocument, hooks = {}) {
    const $2 = (id) => document.getElementById(id);
    let snapshot = null, printReady = false, selection = [], windowRect = null;
    const rangeMode = () => $2("output-range").value;
    try {
      const saved = JSON.parse(localStorage.getItem("atelier-print-range") || "null");
      if (saved?.mode && saved.mode !== "window") $2("output-range").value = saved.mode;
      if (saved?.scaleMode) $2("output-scale-mode").value = saved.scaleMode;
      if (typeof saved?.frame === "boolean") $2("output-range-frame").checked = saved.frame;
    } catch {
    }
    const remember = () => {
      try {
        localStorage.setItem("atelier-print-range", JSON.stringify({ mode: rangeMode(), scaleMode: $2("output-scale-mode").value, frame: $2("output-range-frame").checked }));
      } catch {
      }
    };
    const close = () => {
      $2("output-dialog").close();
      snapshot = null;
    };
    function preview() {
      try {
        printReady = false;
        $2("output-print").disabled = true;
        const mode = rangeMode();
        $2("output-range-options").hidden = mode === "paper";
        $2("output-pick-window").hidden = mode !== "window";
        $2("output-range").querySelector('[value="selection"]').textContent = "\u9078\u629E\u3057\u305F\u56F3\u5F62" + (selection.length ? "\uFF08" + selection.length + "\u500B\uFF09" : "\uFF08\u672A\u9078\u629E\uFF09");
        const range = printRange(snapshot, { mode, ids: selection, rect: windowRect, scaleMode: $2("output-scale-mode").value, frame: $2("output-range-frame").checked });
        $2("output-summary").textContent = snapshot.name + " \xB7 " + paperLabel(range.doc.paper) + " \xB7 \u7E2E\u5C3A " + (mode !== "paper" && $2("output-scale-mode").value === "fit" ? "\u7D04 " + scaleLabel(Number(range.doc.paper.scale.toPrecision(3))) : scaleLabel(range.doc.paper.scale));
        const result2 = printHTML(range.doc, { color: $2("output-color").value === "color", name: snapshot.name, frame: range.frame ?? true, clip: range.clip });
        $2("output-preview").innerHTML = result2.svg;
        $2("output-message").textContent = result2.warnings.join("\n");
        const frame = $2("output-print-frame");
        frame.onload = () => {
          printReady = true;
          $2("output-print").disabled = false;
        };
        frame.srcdoc = result2.html;
      } catch (err) {
        $2("output-preview").innerHTML = "";
        $2("output-message").textContent = err.message;
      }
    }
    function open(mode) {
      snapshot = structuredClone(getDocument());
      selection = hooks.selection ? hooks.selection() : [];
      $2("output-title").textContent = mode === "print" ? "\u5370\u5237\u30D7\u30EC\u30D3\u30E5\u30FC" : "DXF\u4FDD\u5B58";
      $2("output-print-options").hidden = mode !== "print";
      $2("output-dxf-options").hidden = mode !== "dxf";
      $2("output-preview").hidden = mode !== "print";
      $2("output-print").hidden = mode !== "print";
      $2("output-download").hidden = mode !== "dxf";
      $2("output-message").textContent = "";
      $2("output-summary").textContent = snapshot.name + " \xB7 " + paperLabel(snapshot.paper) + " \xB7 \u7E2E\u5C3A " + scaleLabel(snapshot.paper.scale);
      $2("output-dialog").showModal();
      if (mode === "print") preview();
    }
    $2("menu-print").onclick = () => open("print");
    $2("menu-dxf").onclick = () => open("dxf");
    $2("output-close").onclick = close;
    $2("output-color").onchange = preview;
    const pickWindow = () => {
      if (!hooks.pickWindow) return;
      close();
      hooks.pickWindow((rect) => {
        windowRect = rect;
        $2("output-range").value = "window";
        open("print");
      });
    };
    $2("output-range").onchange = () => {
      remember();
      if (rangeMode() === "window" && !windowRect) pickWindow();
      else preview();
    };
    $2("output-pick-window").onclick = pickWindow;
    $2("output-scale-mode").onchange = () => {
      remember();
      preview();
    };
    $2("output-range-frame").onchange = () => {
      remember();
      preview();
    };
    $2("output-dialog").addEventListener("cancel", () => {
      snapshot = null;
    });
    $2("output-print").onclick = async () => {
      if (!printReady) return;
      try {
        const f = $2("output-print-frame");
        await f.contentDocument.fonts.ready;
        f.contentWindow.focus();
        f.contentWindow.print();
      } catch (err) {
        $2("output-message").textContent = "\u5370\u5237\u753B\u9762\u3092\u958B\u3051\u307E\u305B\u3093\u3067\u3057\u305F\uFF1A" + err.message;
      }
    };
    try {
      const v = localStorage.getItem("atelier-dxf-explode-hatch");
      if (v !== null) $2("output-explode-hatch").checked = v === "1";
    } catch {
    }
    $2("output-explode-hatch").addEventListener("change", (e) => {
      try {
        localStorage.setItem("atelier-dxf-explode-hatch", e.target.checked ? "1" : "0");
      } catch {
      }
    });
    $2("output-download").onclick = () => {
      try {
        const r = exportDXF(snapshot, { visibleOnly: $2("output-visible-only").checked, frame: $2("output-frame").checked, explodeHatch: $2("output-explode-hatch").checked, name: snapshot.name }), blob = new Blob([r.text], { type: "application/dxf;charset=utf-8" }), url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url;
        a.download = (snapshot.name.replace(/[\\/:*?"<>|]/g, "_") || "\u7121\u984C") + ".dxf";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1e3);
        $2("output-message").textContent = "DXF\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F\uFF08" + r.count + " \u8981\u7D20\uFF09\u3002" + (r.warnings.length ? "\n" + r.warnings.join("\n") : "");
      } catch (err) {
        $2("output-message").textContent = err.message;
      }
    };
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        if (!$2("output-dialog").open) open("print");
      }
    });
  }

