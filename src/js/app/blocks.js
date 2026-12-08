  function blockMessage(message) {
    $("block-message").textContent = message;
  }
  function renderBlockLibrary() {
    if ($("block-panel").hidden) return;
    const scope = $("block-scope").value || "drawing", defs = scope === "common" ? blockLibrary : drawing.blocks, entries = blockEntries(defs, { search: $("block-search").value || "", sort: $("block-sort").value || "name" });
    $("block-library-list").innerHTML = entries.length ? entries.map(({ definition: d, index: i }) => {
      const count2 = scope === "drawing" ? new Set(drawing.entities.filter((e) => e.block?.definitionId === d.id).map((e) => e.block.id)).size : null, key = JSON.stringify({ id: d.id, entities: d.entities });
      let thumbnail = blockThumbnailCache.get(key);
      if (!thumbnail) {
        try {
          thumbnail = blockThumbnail(d);
        } catch {
          thumbnail = '<span class="thumbnail-unavailable">\u30D7\u30EC\u30D3\u30E5\u30FC\u3092\u8868\u793A\u3067\u304D\u307E\u305B\u3093</span>';
        }
        if (blockThumbnailCache.size >= 220) blockThumbnailCache.clear();
        blockThumbnailCache.set(key, thumbnail);
      }
      const date = d.createdAt === void 0 ? "\u767B\u9332\u65E5\u4E0D\u660E" : new Date(d.createdAt).toLocaleDateString("ja-JP");
      return `<article class="block-card"><button type="button" class="block-card-insert" data-block-action="insert" data-index="${i}" title="${esc(d.name)}\u3092\u914D\u7F6E" aria-label="${esc(d.name)}\u3092\u914D\u7F6E"><span class="block-thumbnail">${thumbnail}</span><b>${esc(d.name)}</b></button><small>${d.entities.length}\u8981\u7D20${count2 !== null ? " \xB7 " + count2 + "\u914D\u7F6E" : ""} \xB7 ${esc(date)}</small><details class="block-card-menu"><summary aria-label="${esc(d.name)}\u306E\u64CD\u4F5C">\u305D\u306E\u4ED6</summary><div><button type="button" data-block-action="rename" data-index="${i}">\u540D\u524D\u30FB\u8AAD\u307F\u3092\u7DE8\u96C6</button><button type="button" data-block-action="export" data-index="${i}">\u30D5\u30A1\u30A4\u30EB\u4FDD\u5B58</button>${scope === "drawing" ? `<button type="button" data-block-action="common" data-index="${i}">\u5171\u901A\u3078\u767B\u9332</button>` : ""}<button type="button" data-block-action="delete" data-index="${i}" ${count2 ? 'disabled title="\u914D\u7F6E\u4E2D\u306F\u524A\u9664\u3067\u304D\u307E\u305B\u3093"' : ""}>\u767B\u9332\u524A\u9664</button></div></details></article>`;
    }).join("") : '<p class="block-empty">' + (defs.length ? "\u4E00\u81F4\u3059\u308B\u30D6\u30ED\u30C3\u30AF\u306F\u3042\u308A\u307E\u305B\u3093\u3002" : "\u767B\u9332\u3055\u308C\u305F\u30D6\u30ED\u30C3\u30AF\u306F\u3042\u308A\u307E\u305B\u3093\u3002") + "</p>";
    $("block-result-count").textContent = entries.length + " / " + defs.length + "\u4EF6";
    $("block-library-note").textContent = scope === "common" ? "\u3053\u306EPC\u30FB\u3053\u306E\u30D6\u30E9\u30A6\u30B6\u3067\u5171\u901A\u3002\u5927\u5207\u306A\u30D6\u30ED\u30C3\u30AF\u306F\u30D5\u30A1\u30A4\u30EB\u4FDD\u5B58\u3057\u3066\u304F\u3060\u3055\u3044\u3002" : "\u3053\u306E\u56F3\u9762\u3068\u4E00\u7DD2\u306B\u4FDD\u5B58\u3055\u308C\u307E\u3059\u3002\u30AB\u30FC\u30C9\u3092\u30AF\u30EA\u30C3\u30AF\u3057\u3066\u914D\u7F6E\u3002";
  }
  function showBlocks() {
    showPane("blocks");
    renderBlockLibrary();
    if (blockLibraryError) blockMessage(blockLibraryError);
  }
  function beginBlockCreate() {
    try {
      requireLayerSelection();
      const src = blockSources(drawing.entities, selected);
      setTool("block-create");
      selected = new Set(src.map((e) => e.id));
      blockState = { phase: "name", ids: new Set(selected) };
      showBlocks();
      $("block-create-form").hidden = false;
      $("block-name").value = "";
      $("block-reading").value = "";
      $("block-create-scope").value = "drawing";
      blockMessage("\u540D\u524D\u3092\u5165\u529B\u3057\u3066\u300C\u57FA\u6E96\u70B9\u3092\u6307\u5B9A\u300D\u3092\u62BC\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      $("block-name").focus();
      panel();
      draw();
    } catch (err) {
      status(err.message);
    }
  }
  function prepareBlockBase(event) {
    event.preventDefault();
    try {
      if (!blockState || tool !== "block-create") return;
      const name = $("block-name").value.trim();
      if (!name || name.length > 80) throw Error("\u540D\u524D\u30921\u301C80\u6587\u5B57\u3067\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      blockState = { ...blockState, name, reading: $("block-reading").value.trim(), scope: $("block-create-scope").value, phase: "base" };
      blockMessage("\u56F3\u9762\u4E0A\u3067\u57FA\u6E96\u70B9\u3092\u30AF\u30EA\u30C3\u30AF\u3002Esc\u3067\u53D6\u6D88\u3002");
      canvas.focus();
      panel();
      draw();
    } catch (err) {
      blockMessage(err.message);
    }
  }
  function saveCommonDefinition(def){if(blockLibraryError)throw Error(blockLibraryError);const r=registerBlock(blockLibrary,def);blockLibrary=saveBlockLibrary(durableStorage,r.blocks);return r.definition;}
  function blockCanvasClick(p){if(tool==='block-create'){if(blockState?.phase!=='base'){status('名前と基準点を指定してください。');return;}const result=createBlock(drawing.entities,blockState.ids,blockState.name,p,drawing.blocks),reg=registerBlock(drawing.blocks,{...result.definition,reading:blockState.reading||''},result.entities);for(const e of result.entities)if(result.ids.has(e.id))e.block.definitionId=reg.definition.id;readBlockDocument(documentData(result.entities,reg.blocks,drawing.layers));assertLayerChanges(drawing.entities,result.entities,drawing.layers);if(blockState.scope==='common')saveCommonDefinition(reg.definition);commit(result.entities,'ブロックを登録しました',reg.blocks);setTool('select');selected=result.ids;blockMessage('登録しました。同名の一覧は最新の内容に更新されます。');panel();update();return;}if(!blockState?.definition)return;let def=blockState.definition,defs=drawing.blocks;if(!defs.some(d=>d.id===def.id)){const r=registerBlock(defs,def,drawing.entities);def=r.definition;defs=r.blocks;blockState.definition=def;}const members=instantiateBlock(def,p);commit([...drawing.entities,...members],'ブロックを配置しました',defs);selected=new Set(members.map(e=>e.id));panel();draw();}
  function startBlockInsert(def, scope) {
    assertLayerCreation(instantiateBlock(def, { x: 0, y: 0 }).map((e) => ({ ...e, userLayer: currentUserLayer() })), drawing.layers);
    const chosen = def;
    setTool("block-insert");
    blockState = { phase: "insert", definition: chosen };
    selected.clear();
    blockMessage("\u57FA\u6E96\u70B9\u3092\u5408\u308F\u305B\u3066\u30AF\u30EA\u30C3\u30AF\u3002Esc\u3067\u7D42\u4E86\u3002");
    canvas.focus();
    panel();
    draw();
  }
  function paintBlockSelection(es) {
    const ids = new Set(es.filter((e) => e.block && selected.has(e.id)).map((e) => e.block.id));
    ctx.save();
    ctx.strokeStyle = uiColor("#66e0c4");
    ctx.setLineDash([5, 4]);
    for (const id of ids) {
      const members = es.filter((e) => e.block?.id === id), ps = members.filter(isVisible).flatMap((e) => points(e, es)), b = ps.length ? { minX: Math.min(...ps.map((p) => p.x)), minY: Math.min(...ps.map((p) => p.y)), maxX: Math.max(...ps.map((p) => p.x)), maxY: Math.max(...ps.map((p) => p.y)) } : null;
      if (!b) continue;
      const a = screen({ x: b.minX, y: b.maxY }), z = screen({ x: b.maxX, y: b.minY });
      ctx.strokeRect(a.x - 5, a.y - 5, z.x - a.x + 10, z.y - a.y + 10);
      const origin = screen(members[0].block);
      ctx.strokeRect(origin.x - 4, origin.y - 4, 8, 8);
    }
    ctx.restore();
  }
  function paintBlockPreview() {
    if (tool !== "block-insert" || !blockState?.definition || !pointer) return;
    try {
      const members = instantiateBlock(blockState.definition, pointer);
      for (const e of members) paint(e, uiColor("#66e0c4"), true, members);
      const p = screen(pointer);
      ctx.strokeStyle = uiColor("#ffc873");
      ctx.strokeRect(p.x - 5, p.y - 5, 10, 10);
    } catch {
    }
  }
  function dissolveSelectedBlocks(){try{const r=explodeBlockLevel(drawing.entities,selected,drawing.blocks);commit(r.entities,'ブロックを1段解除しました',r.blocks);panel();update();}catch(e){status(e.message);}}
  function downloadBlock(def) {
    const blob = new Blob([JSON.stringify(blockFile(def), null, 2)], { type: "application/json" }), url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url;
    a.download = (def.name.replace(/[\\/:*?"<>|]/g, "_") || "block") + ".atelier-block.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
  }
  function blockLibraryAction(action, index) {
    try {
      const scope = $("block-scope").value || "drawing", defs = scope === "common" ? blockLibrary : drawing.blocks, def = defs[index];
      if (!def) return;
      if (action === "rename") {
        openBlockRename(def, scope);
        return;
      }
      if (action === "insert") startBlockInsert(def, scope);
      if (action === "export") {
        downloadBlock(def);
        blockMessage("\u30D6\u30ED\u30C3\u30AF\u30D5\u30A1\u30A4\u30EB\u3092\u4FDD\u5B58\u3057\u307E\u3057\u305F\u3002");
      }
      if (action === "common") {
        saveCommonDefinition(def);
        blockMessage("\u5171\u901A\u30E9\u30A4\u30D6\u30E9\u30EA\u306B\u767B\u9332\u3057\u307E\u3057\u305F\u3002");
      }
      if (action === "delete") {
        if (scope === "drawing") {
          if (drawing.entities.some((e) => e.block?.definitionId === def.id)) throw Error("\u914D\u7F6E\u4E2D\u306E\u30D6\u30ED\u30C3\u30AF\u306F\u767B\u9332\u524A\u9664\u3067\u304D\u307E\u305B\u3093\u3002\u914D\u7F6E\u3092\u524A\u9664\u30FB\u89E3\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
          commit(drawing.entities, "\u30D6\u30ED\u30C3\u30AF\u767B\u9332\u3092\u524A\u9664\u3057\u307E\u3057\u305F", defs.filter((d) => d.id !== def.id));
        } else {
          if (!confirm("\u5171\u901A\u30E9\u30A4\u30D6\u30E9\u30EA\u304B\u3089\u300C" + def.name + "\u300D\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F\u914D\u7F6E\u6E08\u307F\u306E\u56F3\u9762\u306F\u5909\u308F\u308A\u307E\u305B\u3093\u3002")) return;
          blockLibrary = saveBlockLibrary(durableStorage, defs.filter((d) => d.id !== def.id));
        }
        blockMessage("\u767B\u9332\u3092\u524A\u9664\u3057\u307E\u3057\u305F\u3002");
      }
      renderBlockLibrary();
    } catch (err) {
      blockMessage(err.message);
    }
  }
  async function importBlock(event) {
    const f = event.target.files?.[0];
    if (!f) return;
    try {
      if (f.size > 16e6) throw Error("16 MB\u4EE5\u4E0B\u306E\u30D6\u30ED\u30C3\u30AF\u30D5\u30A1\u30A4\u30EB\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const def = readBlockFile(JSON.parse(await f.text()));
      if ($("block-scope").value === "common") saveCommonDefinition(def);
      else {
        const r=registerBlock(drawing.blocks,def,drawing.entities);commit(drawing.entities,'ブロックを読み込みました',r.blocks);
      }
      renderBlockLibrary();
      blockMessage("\u8AAD\u307F\u8FBC\u307F\u307E\u3057\u305F\u3002\u4E00\u89A7\u306E\u300C\u914D\u7F6E\u300D\u304B\u3089\u4F7F\u3048\u307E\u3059\u3002");
    } catch (err) {
      blockMessage("\u8AAD\u307F\u8FBC\u307F\u5931\u6557\uFF1A" + err.message);
    } finally {
      event.target.value = "";
    }
  }
  function openBlockRename(def, scope) {
    blockEditTarget = { id: def.id, scope };
    $("block-edit-name").value = def.name;
    $("block-edit-reading").value = def.reading || "";
    $("block-edit-error").textContent = "";
    $("block-edit-dialog").showModal();
    $("block-edit-name").focus();
  }
  $("block-search").oninput = renderBlockLibrary;
  $("block-sort").onchange = renderBlockLibrary;
  $("block-edit-close").onclick = () => {
    $("block-edit-dialog").close();
    blockEditTarget = null;
  };
  $("block-edit-form").onsubmit = (e) => {
    e.preventDefault();
    if (!blockEditTarget) return;
    try {
      const { id, scope } = blockEditTarget, defs = scope === "common" ? blockLibrary : drawing.blocks, updated = validateBlockDefinitions(defs.map((d) => d.id === id ? { ...d, name: $("block-edit-name").value.trim(), reading: $("block-edit-reading").value.trim() } : d));
      if (scope === "common") {
        if (blockLibraryError) throw Error(blockLibraryError);
        blockLibrary = saveBlockLibrary(durableStorage, updated);
      } else commit(drawing.entities, "\u30D6\u30ED\u30C3\u30AF\u306E\u540D\u524D\u30FB\u8AAD\u307F\u3092\u5909\u66F4\u3057\u307E\u3057\u305F", updated);
      $("block-edit-dialog").close();
      blockEditTarget = null;
      renderBlockLibrary();
    } catch (err) {
      $("block-edit-error").textContent = err.message;
    }
  };
