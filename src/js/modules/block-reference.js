  // .sites-checkout/dist/block-reference.mjs
  var BLOCK_SHAPES = ["line", "rect", "circle", "arc", "point", "polyline", "ellipse", "spline"];
  function groupCenter(group, member, es) {
    const ps = group.flatMap((e) => points(e, es));
    if (!ps.length) return { x: member.block.x, y: member.block.y };
    const b = ps.reduce((b2, p) => ({ minX: Math.min(b2.minX, p.x), maxX: Math.max(b2.maxX, p.x), minY: Math.min(b2.minY, p.y), maxY: Math.max(b2.maxY, p.y) }), { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
    return { x: (b.minX + b.maxX) / 2, y: (b.minY + b.maxY) / 2 };
  }
  function blockCenter(es, member) {
    return groupCenter(es.filter((e) => e.block?.id === member.block?.id && BLOCK_SHAPES.includes(e.type)), member, es);
  }
  // Groups members in one pass; calling blockCenter per block was O(blocks x shapes) on every mouse move.
  function blockAnchors(es) {
    const groups = /* @__PURE__ */ new Map(), out = [];
    for (const e of es) {
      if (!e.block || !BLOCK_SHAPES.includes(e.type)) continue;
      const g = groups.get(e.block.id);
      if (g) g.members.push(e);
      else groups.set(e.block.id, { first: e, members: [e] });
    }
    for (const { first: e, members } of groups.values()) {
      out.push({ point: groupCenter(members, e, es), kind: "center", id: e.id, ref: { kind: "blockcenter", entityId: e.id } });
      out.push({ point: { x: e.block.x, y: e.block.y }, kind: "center", id: e.id, ref: { kind: "blockbase", entityId: e.id } });
    }
    return out;
  }

