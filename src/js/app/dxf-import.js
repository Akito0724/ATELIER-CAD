  function closeDxfImport() {
    dxfRequest++;
    dxfPending = null;
    if ($("dxf-dialog").open) $("dxf-dialog").close();
    $("dxf-file").value = "";
  }
  function updateDxfConfirmation() {
    const p = dxfPending;
    $("dxf-confirm").disabled = !p?.result?.entities.length || !!p.result.warnings.length && !$("dxf-accept").checked;
  }
  function dxfUserLayerCount(result2) {
    return new Set(result2.entities.map((e) => e.sourceLayer || "0").filter((n2) => n2 !== "0")).size;
  }
  function dxfDocument(result2) {
    const styles = new Map((result2.layerStyles || []).map((l) => [l.name.toUpperCase(), l])), ids = /* @__PURE__ */ new Map(), byName = /* @__PURE__ */ new Map(), user = [];
    // ATELIER自身のDXF出力は「ユーザーレイヤー／機能分類」の名前・既定の描画色で書き出すので、元のレイヤー名と色に戻す
    const base = defaultLayers().filter((l) => l.kind !== "user"), functional = base.map((l) => l.name), inks = new Set(base.map((l) => String(l.color).toLowerCase()));
    const ink = (c) => c && !inks.has(String(c).toLowerCase()) ? c : null;
    const userName = (name) => {
      const parts = name.split("\uFF0F");
      return parts.length === 2 && functional.includes(parts[1].trim()) ? parts[0].trim() : name.trim();
    };
    if (dxfUserLayerCount(result2) <= 199) {
      for (const name of new Set(result2.entities.map((e) => e.sourceLayer || "0"))) {
        if (name === "0") continue;
        const st = styles.get(name.toUpperCase()) || {}, label = userName(name).slice(0, 80) || "DXF";
        if (label === "\u6A19\u6E96") {
          ids.set(name, null);
          continue;
        }
        if (!byName.has(label)) {
          const id = crypto.randomUUID();
          byName.set(label, id);
          user.push({ id, kind: "user", name: label, visible: !st.hidden, locked: false, color: ink(st.color), lineType: st.lineType ?? null, width: null });
        }
        ids.set(name, byName.get(label));
      }
    }
    const entities = result2.entities.map(({ sourceLayer, ...e }) => {
      if (e.appearance?.color && !ink(e.appearance.color)) {
        const { color, ...rest } = e.appearance;
        e = Object.keys(rest).length ? { ...e, appearance: rest } : (({ appearance, ...x }) => x)(e);
      }
      return ids.get(sourceLayer) ? { ...e, userLayer: ids.get(sourceLayer) } : e;
    });
    return readBlockDocument(documentData(entities, [], user.length ? [...defaultLayers(), ...user] : void 0));
  }
  function refreshDxfImport() {
    if (!dxfPending) return;
    dxfPending.result = null;
    $("dxf-accept").checked = false;
    $("dxf-confirm").disabled = true;
    try {
      const decoded = decodeDxf(dxfPending.bytes, $("dxf-encoding").value), factor = Number($("dxf-factor").value), result2 = parseDxf(decoded.text, { unitScale: factor, includeHidden: $("dxf-hidden").checked });
      dxfPending.result = result2;
      dxfPending.encoding = decoded.encoding;
      const typeCounts = {};
      for (const e of result2.entities) typeCounts[e.type] = (typeCounts[e.type] || 0) + 1;
      const labels = { line: "\u7DDA\u5206", circle: "\u5186", arc: "\u5186\u5F27", text: "\u6587\u5B57", point: "\u70B9", polyline: "\u30DD\u30EA\u30E9\u30A4\u30F3", ellipse: "\u6955\u5186" };
      $("dxf-summary").textContent = `${result2.version} / ${decoded.encoding}
${result2.entities.length.toLocaleString()} \u8981\u7D20\uFF1A` + Object.entries(typeCounts).map(([k, v]) => labels[k] + " " + v).join("\u3001") + `
\u5143\u306E\u30EC\u30A4\u30E4\u30FC\uFF1A${result2.layers.length} \u500B\uFF08` + (dxfUserLayerCount(result2) > 199 ? "200\u500B\u3092\u8D85\u3048\u308B\u305F\u3081\u6A19\u6E96\u30EC\u30A4\u30E4\u30FC\u3078\u7D71\u5408" : "\u30E6\u30FC\u30B6\u30FC\u30EC\u30A4\u30E4\u30FC\u3068\u3057\u3066\u53D6\u308A\u8FBC\u307F\u3001\u8272\u30FB\u7DDA\u7A2E\u3082\u5F15\u304D\u7D99\u304E") + "\uFF09";
      $("dxf-warnings").textContent = result2.warnings.map((w2) => `${w2.message}\uFF1A${w2.count} \u4EF6`).join("\n");
      $("dxf-warning-box").hidden = !result2.warnings.length;
      $("dxf-error").textContent = result2.entities.length ? "" : "\u53D6\u308A\u8FBC\u3081\u308B\u56F3\u5F62\u304C\u3042\u308A\u307E\u305B\u3093\u3002\u5BFE\u5FDC\u8981\u7D20\u3092\u542B\u30802D DXF\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      updateDxfConfirmation();
    } catch (e) {
      $("dxf-summary").textContent = "";
      $("dxf-warnings").textContent = "";
      $("dxf-warning-box").hidden = true;
      $("dxf-error").textContent = e.message;
    }
  }
  async function beginDxfImport(file) {
    const request = ++dxfRequest;
    try {
      if (file.size > 16e6) throw Error("DXF\u306F16 MB\u4EE5\u4E0B\u3067\u8AAD\u307F\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002");
      const bytes = await file.arrayBuffer();
      if (request !== dxfRequest) return;
      setTool("select");
      dxfPending = { bytes, name: file.name.replace(/\.dxf$/i, "").slice(0, 80) || "DXF\u56F3\u9762", result: null };
      $("dxf-filename").textContent = file.name;
      $("dxf-encoding").value = "auto";
      $("dxf-hidden").checked = false;
      $("dxf-factor").value = "1";
      $("dxf-unit").value = "1";
      $("dxf-unit-note").textContent = "\u5358\u4F4D\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      if (!$("dxf-dialog").open) $("dxf-dialog").showModal();
      try {
        const decoded = decodeDxf(bytes), info = parseDxf(decoded.text);
        if (info.unit) {
          $("dxf-factor").value = String(info.unit[1]);
          $("dxf-unit").value = ["1", "10", "1000", "25.4", "304.8"].includes(String(info.unit[1])) ? String(info.unit[1]) : "custom";
          $("dxf-unit-note").textContent = "\u30D5\u30A1\u30A4\u30EB\u306E\u5358\u4F4D\u60C5\u5831\uFF1A" + info.unit[0] + "\u3002\u51FA\u529B\u5143\u306E\u8A2D\u5B9A\u3068\u5408\u3063\u3066\u3044\u308B\u304B\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
        } else $("dxf-unit-note").textContent = "\u5358\u4F4D\u60C5\u5831\u304C\u306A\u3044\u3001\u307E\u305F\u306F\u672A\u5BFE\u5FDC\u3067\u3059\u3002mm\u3092\u4EEE\u8A2D\u5B9A\u3057\u3066\u3044\u307E\u3059\u3002\u5FC5\u305A\u5143\u56F3\u9762\u306E\u5358\u4F4D\u3092\u9078\u3093\u3067\u304F\u3060\u3055\u3044\u3002";
      } catch (e) {
        $("dxf-unit-note").textContent = "\u6587\u5B57\u30B3\u30FC\u30C9\u3068\u5358\u4F4D\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002";
      }
      refreshDxfImport();
      $("dxf-unit").focus();
    } catch (e) {
      status("DXF\u8AAD\u307F\u8FBC\u307F\u5931\u6557\uFF1A" + e.message);
    }
  }
  $("import-dxf").onclick = () => $("dxf-file").click();
  $("dxf-file").onchange = (e) => {
    const f = e.target.files[0];
    if (f) beginDxfImport(f);
    e.target.value = "";
  };
  $("dxf-cancel").onclick = closeDxfImport;
  $("dxf-dialog").addEventListener("cancel", (e) => {
    e.preventDefault();
    closeDxfImport();
  });
  $("dxf-encoding").onchange = refreshDxfImport;
  $("dxf-hidden").onchange = refreshDxfImport;
  $("dxf-factor").onchange = () => {
    $("dxf-unit").value = "custom";
    refreshDxfImport();
  };
  $("dxf-unit").onchange = () => {
    if ($("dxf-unit").value !== "custom") $("dxf-factor").value = $("dxf-unit").value;
    refreshDxfImport();
  };
  $("dxf-accept").onchange = updateDxfConfirmation;
  $("dxf-form").onsubmit = (e) => {
    e.preventDefault();
    if (!dxfPending) return;
    const previous = dxfPending.result, accepted = $("dxf-accept").checked;
    refreshDxfImport();
    if (!dxfPending.result) return;
    const result2 = dxfPending.result;
    if (result2.warnings.length && (!accepted || JSON.stringify(result2.warnings) !== JSON.stringify(previous?.warnings))) {
      $("dxf-error").textContent = "\u7701\u7565\u30FB\u8FD1\u4F3C\u3055\u308C\u308B\u5185\u5BB9\u3092\u78BA\u8A8D\u3057\u3066\u30C1\u30A7\u30C3\u30AF\u3092\u5165\u308C\u3066\u304F\u3060\u3055\u3044\u3002";
      return;
    }
    if (!result2.entities.length) return;
    try {
      const loaded = dxfDocument(result2), name = dxfPending.name;
      closeDxfImport();
      addDocument(loaded, name);
      saved = "";
      update();
      status(`DXF\u304B\u3089${result2.entities.length}\u8981\u7D20\u3092\u53D6\u308A\u8FBC\u307F\u307E\u3057\u305F\u3002ATELIER\u5F62\u5F0F\u3067\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002`);
    } catch (error) {
      $("dxf-error").textContent = "\u53D6\u308A\u8FBC\u307F\u5931\u6557\uFF1A" + error.message;
    }
  };
function openDesktopDocument(result){if(result.canceled)return;if(result.error){status('読み込み失敗：'+result.error);return;}if(result.dxf){beginDxfImport(new File([result.dxf],result.name||'図面.dxf'));return;}try{const loaded=readNativeFile(JSON.parse(result.text)),id=addDocument(loaded,loaded.name);documentTabs.find(t=>t.id===id).fileToken=result.token;status('図面を新しいタブに読み込みました');}catch(err){status('読み込み失敗：'+err.message);}}
  $("open").onclick=()=>{if(window.atelierDesktop)openDesktopDocument(window.atelierDesktop.open());else $("file").click();};
  $("file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (/\.dxf$/i.test(f.name || "")) {
      await beginDxfImport(f);
      e.target.value = "";
      return;
    }
    try {
      if (f.size > 16e6) throw Error("16 MB\u4EE5\u4E0B\u306E\u56F3\u9762\u3092\u958B\u3044\u3066\u304F\u3060\u3055\u3044\u3002");
      const d = JSON.parse(await f.text()), loaded = readNativeFile(d);
      addDocument(loaded, loaded.name);
      status("\u56F3\u9762\u3092\u65B0\u3057\u3044\u30BF\u30D6\u306B\u8AAD\u307F\u8FBC\u307F\u307E\u3057\u305F");
    } catch (err) {
      status("\u8AAD\u307F\u8FBC\u307F\u5931\u6557\uFF1A" + err.message);
    } finally {
      e.target.value = "";
    }
  };
