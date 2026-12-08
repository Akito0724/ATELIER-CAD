  // .sites-checkout/dist/blocks.mjs
  var BLOCK_LIMIT = 200;
  var uid2 = () => crypto.randomUUID();
  function blockSelection(es, ids) {const assemblyAnnotations=new Set(es.filter(e=>ids.has(e.id)&&e.assembly42).map(e=>e.assembly42.group));ids=new Set([...ids,...es.filter(e=>assemblyAnnotations.has(e.assembly42?.group)).map(e=>e.id)]);
    const groups = new Set(es.filter((e) => ids.has(e.id) && e.block).map((e) => e.block.id));
    return new Set(es.filter((e) => ids.has(e.id) || e.block && groups.has(e.block.id)).map((e) => e.id));
  }
  function stripBlock(e) {
    const { block, ...rest } = e;
    return rest;
  }
  function blockSources(es, ids) {
    ids = blockSelection(es, ids);
    let chosen = es.filter((e) => ids.has(e.id));
    if (!chosen.length) throw Error("\u5148\u306B\u56F3\u5F62\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (chosen.some((e) => e.type === "construction")) throw Error("\u88DC\u52A9\u7DDA\u306F\u30D6\u30ED\u30C3\u30AF\u306B\u542B\u3081\u3089\u308C\u307E\u305B\u3093\u3002");
    for (const e of es) if (e.type === "centermark" && ids.has(e.circleId) && !ids.has(e.id)) {
      ids.add(e.id);
      chosen.push(e);
    }
    for (const e of chosen) {
      const refs = [...e.type === "hatch" ? e.boundaries.flat().map((r) => r.id) : [], ...referenceIds(e), ...e.circleId ? [e.circleId] : []];
      if (refs.some((id) => !ids.has(id))) throw Error("\u5BF8\u6CD5\u30FB\u6CE8\u8A18\u30FB\u4E2D\u5FC3\u7DDA\u306E\u53C2\u7167\u5143\u306E\u56F3\u5F62\u3082\u4E00\u7DD2\u306B\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    }
    return chosen;
  }
  function shiftBlockEntity(e, dx, dy) {
    const n2 = translate(e, dx, dy);
    if (e.refs) n2.refs = e.refs.map((r) => r.kind === "fixed" ? { ...r, x: r.x + dx, y: r.y + dy } : { ...r });
    return n2;
  }
  function validateBlockDefinitionBase(d) {
    if (!d || typeof d.id !== "string" || !d.id || d.id.length > 160 || typeof d.name !== "string" || !d.name.trim() || d.name.length > 80 || !Array.isArray(d.entities) || !d.entities.length || d.entities.length > 2e4) throw Error("\u30D6\u30ED\u30C3\u30AF\u306E\u540D\u524D\u307E\u305F\u306F\u5185\u5BB9\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    if (d.entities.some((e) => !e || e.block || e.type === "construction")) throw Error("\u5165\u308C\u5B50\u306E\u30D6\u30ED\u30C3\u30AF\u30FB\u88DC\u52A9\u7DDA\u306F\u767B\u9332\u3067\u304D\u307E\u305B\u3093\u3002");
    const entities = validateDocument(documentData(d.entities), { preserveIds: true });
    const metadata = {};
    if (d.reading !== void 0) {
      if (typeof d.reading !== "string" || d.reading.length > 80 || /[\r\n\x00-\x1f]/.test(d.reading)) throw Error("\u8AAD\u307F\u306F80\u6587\u5B57\u4EE5\u5185\u3067\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      metadata.reading = d.reading.trim();
    }
    if (d.createdAt !== void 0) {
      if (!Number.isSafeInteger(d.createdAt) || d.createdAt < 0 || d.createdAt > 864e13) throw Error("\u767B\u9332\u65E5\u6642\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      metadata.createdAt = d.createdAt;
    }
    return { id: d.id, name: d.name.trim(), entities, ...metadata };
  }
  function validateBlockDefinitions(defs) {
    if (!Array.isArray(defs) || defs.length > 1000 || defs.filter(d=>!d.archived).length > BLOCK_LIMIT) throw Error("\u30D6\u30ED\u30C3\u30AF\u306F200\u4EF6\u4EE5\u5185\u3067\u767B\u9332\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const ids = /* @__PURE__ */ new Set();
    let total = 0;
    return defs.map((d) => {
      const n2 = validateBlockDefinition(d);
      total += n2.entities.length;
      if (ids.has(n2.id) || total > 5e4) throw Error("\u30D6\u30ED\u30C3\u30AF\u306EID\u91CD\u8907\u307E\u305F\u306F\u4FDD\u5B58\u4E0A\u9650\u3092\u8D85\u3048\u3066\u3044\u307E\u3059\u3002");
      ids.add(n2.id);
      return n2;
    });
  }
  function createBlockBase(es, ids, name, base) {
    if (!base || !Number.isFinite(base.x) || !Number.isFinite(base.y)) throw Error("\u57FA\u6E96\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const chosen = blockSources(es, ids), definition = validateBlockDefinition({ id: uid2(), name, createdAt: Date.now(), entities: chosen.map((e) => shiftBlockEntity(e, -base.x, -base.y)) }), groupId = uid2(), members = new Set(chosen.map((e) => e.id));
    return { definition, ids: members, entities: es.map((e) => members.has(e.id) ? { ...e, block: { id: groupId, definitionId: definition.id, memberId: e.id, x: base.x, y: base.y } } : e) };
  }
  function instantiateBlockBase(def, base) {
    const d = validateBlockDefinition(def), group = uid2(), map = new Map(d.entities.map((e) => [e.id, uid2()]));
    return d.entities.map((e) => {
      const n2 = shiftBlockEntity(e, base.x, base.y);
      delete n2.userLayer;
      n2.appearance = { ...e.appearance };
      n2.id = map.get(e.id);
      if (e.refs) n2.refs = n2.refs.map((r) => ({ ...r, ...r.entityId ? { entityId: map.get(r.entityId) } : {}, ...r.otherId ? { otherId: map.get(r.otherId) } : {} }));
      if (e.type === "hatch") n2.boundaries = e.boundaries.map((l) => l.map((r) => ({ ...r, id: map.get(r.id) })));
      if (e.circleId) n2.circleId = map.get(e.circleId);
      n2.block = { id: group, definitionId: d.id, memberId: e.id, x: base.x, y: base.y };
      return n2;
    });
  }
  function explodeBlocks(es, ids) {
    ids = blockSelection(es, ids);
    if (!es.some((e) => ids.has(e.id) && e.block)) throw Error("\u89E3\u9664\u3059\u308B\u30D6\u30ED\u30C3\u30AF\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return es.map((e) => {
      let n2 = ids.has(e.id) ? stripBlock(e) : e;
      if (e.refs) n2 = { ...n2, refs: e.refs.map((ref) => {
        const member = es.find((q) => q.id === ref.entityId);
        return ["blockcenter", "blockbase"].includes(ref.kind) && ids.has(ref.entityId) ? { kind: "fixed", ...ref.kind === "blockcenter" ? blockCenter(es, member) : { x: member.block.x, y: member.block.y } } : ref;
      }) };
      return n2;
    });
  }
  function readBlockDocumentBase(data) {
    if (JSON.stringify(data).length > 4e6) throw Error("\u56F3\u9762\u306E\u4FDD\u5B58\u4E0A\u9650\u3092\u8D85\u3048\u3066\u3044\u307E\u3059\u3002\u4E0D\u8981\u306A\u30D6\u30ED\u30C3\u30AF\u767B\u9332\u3092\u524A\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const blocks = validateBlockDefinitions(data.blocks || []), entities = validateDocument(data);
    const defs = new Map(blocks.map((d) => [d.id, d])), groups = /* @__PURE__ */ new Map();
    for (const e of entities) {
      if (!e.block) continue;
      const b = e.block, d = defs.get(b.definitionId);
      if (!d || !d.entities.some((m) => m.id === b.memberId)) throw Error("\u30D6\u30ED\u30C3\u30AF\u306E\u5B9A\u7FA9\u30FB\u90E8\u54C1\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093\u3002");
      let g = groups.get(b.id);
      if (!g) {
        g = { definitionId: b.definitionId, x: b.x, y: b.y, members: /* @__PURE__ */ new Set() };
        groups.set(b.id, g);
      }
      if (g.definitionId !== b.definitionId || g.x !== b.x || g.y !== b.y || g.members.has(b.memberId)) throw Error("\u30D6\u30ED\u30C3\u30AF\u306E\u69CB\u6210\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      g.members.add(b.memberId);
      for (const id of [...referenceIds(e), ...e.circleId ? [e.circleId] : []]) if (!entities.some((q) => q.id === id && q.block?.id === b.id)) throw Error("\u30D6\u30ED\u30C3\u30AF\u5185\u306E\u53C2\u7167\u5148\u304C\u5916\u90E8\u306B\u3042\u308A\u307E\u3059\u3002");
    }
    for (const g of groups.values()) if (g.members.size !== defs.get(g.definitionId).entities.length) throw Error("\u30D6\u30ED\u30C3\u30AF\u306E\u90E8\u54C1\u304C\u4E0D\u8DB3\u3057\u3066\u3044\u307E\u3059\u3002");
    return { entities, blocks, layers: validateLayers(data.layers), paper: validatePaper(data.paper) };
  }
  function blockFile(def) {
    return { format: "atelier-block", version: 1, units: "mm", block: validateBlockDefinition(def) };
  }
  function readBlockFile(data) {
    if (data?.format !== "atelier-block" || data.version !== 1 || data.units !== "mm") throw Error("\u5BFE\u5FDC\u3059\u308B\u30D6\u30ED\u30C3\u30AF\u30D5\u30A1\u30A4\u30EB\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u3002");
    return { ...validateBlockDefinition(data.block), id: uid2() };
  }
  function addBlockDefinition(defs, def) {
    if (defs.length >= BLOCK_LIMIT) throw Error("\u30D6\u30ED\u30C3\u30AF\u306F200\u4EF6\u307E\u3067\u3067\u3059\u3002");
    let name = def.name, i = 2;
    while (defs.some((d) => d.name === name)) name = def.name.slice(0, 70) + " (" + i++ + ")";
    return { ...def, id: uid2(), name, createdAt: Date.now() };
  }
  var KEY = "atelier-cad-block-library-v1";
  function loadBlockLibrary(storage) {
    const raw = storage.getItem(KEY);
    return raw ? validateBlockDefinitions(JSON.parse(raw)) : [];
  }
  function saveBlockLibrary(storage, defs) {
    const clean = validateBlockDefinitions(defs), raw = JSON.stringify(clean);
    if (raw.length > (storage.maxBytes || 4e6)) throw Error("\u5171\u901A\u30E9\u30A4\u30D6\u30E9\u30EA\u304C\u5927\u304D\u3059\u304E\u307E\u3059\u3002\u30D5\u30A1\u30A4\u30EB\u4FDD\u5B58\u5F8C\u306B\u4E0D\u8981\u306A\u767B\u9332\u3092\u524A\u9664\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    storage.setItem(KEY, raw);
    return clean;
  }

