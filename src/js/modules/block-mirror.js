  // .sites-checkout/dist/block-mirror.mjs
  function reflectBlockSetBase(es, src, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, ll = dx * dx + dy * dy, theta = Math.atan2(dy, dx);
    const fn = (p) => {
      const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / ll;
      return { x: 2 * (a.x + t * dx) - p.x, y: 2 * (a.y + t * dy) - p.y };
    };
    const r = transformSelection(src, new Set(src.map((e) => e.id)), 0, 0, true), copies = r.entities.filter((e) => r.ids.has(e.id)), map = new Map(src.map((e, i) => [e.id, copies[i].id]));
    return copies.map((e, i) => {
      const source = src[i], n2 = { ...e };
      if (Number.isFinite(e.x)) Object.assign(n2, fn(e));
      if (e.type === "line") {
        const q = fn({ x: e.x2, y: e.y2 });
        n2.x2 = q.x;
        n2.y2 = q.y;
      }
      if (e.type === "rect") {
        n2.type = "polyline";
        n2.vertices = points(source).map(fn);
        n2.closed = true;
        delete n2.x;
        delete n2.y;
        delete n2.x2;
        delete n2.y2;
      }
      if (e.vertices) n2.vertices = e.vertices.map(fn);
      if (e.type === "arc") n2.start = 2 * theta - e.start - e.sweep;
      if (e.type === "ellipse") n2.rotation = 2 * theta - e.rotation;
      if (e.type === "text") {
        let angle2 = 2 * theta * 180 / Math.PI - e.rotation;
        angle2 = ((angle2 + 90) % 180 + 180) % 180 - 90;
        n2.rotation = angle2;
      }
      if (e.type === "construction") n2.angle = ((2 * theta * 180 / Math.PI - e.angle) % 180 + 180) % 180;
      if (e.type === "hatch") Object.assign(n2, mapHatch(source, fn, es, map), { id: e.id, block: e.block });
      if (e.type === "leader") n2.bendX = fn({ x: source.bendX, y: source.y }).x;
      if (e.refs) n2.refs = source.refs.map((ref, j) => {
        if (["fixed", "endpoint", "midpoint", "quadrant", "intersection"].includes(ref.kind)) return { kind: "fixed", ...fn(resolveRef(ref, es)) };
        return { ...e.refs[j] };
      });
      if (e.type === "leader") {
        const ref = n2.refs[0], target = src.find((q) => q.id === source.refs[0].entityId);
        if (target?.type === "circle") ref.t = ((2 * theta - ref.t) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
        if (target?.type === "arc") ref.t = 1 - ref.t;
      }
      if (e.type === "dimension" && ["horizontal", "vertical"].includes(e.kind) && Math.abs(Math.sin(2 * theta)) > 1e-8) n2.kind = "aligned";
      if (e.type === "dimension" && e.kind === "angular") n2.refs.reverse();
      if (e.block) n2.block = { ...e.block, ...fn(e.block) };
      return n2;
    });
  }

