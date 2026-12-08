  // .sites-checkout/dist/center-mark.mjs
  function centerMark(e, es = []) {
    const c = e.circleId ? es.find((q) => q.id === e.circleId && q.type === "circle") : e;
    return c || e;
  }
  function centerSegments(e, es = []) {
    const c = centerMark(e, es), l = c.r + Math.max(2, Math.min(10, c.r * 0.2));
    return [[{ x: c.x - l, y: c.y }, { x: c.x + l, y: c.y }], [{ x: c.x, y: c.y - l }, { x: c.x, y: c.y + l }]];
  }
  function newCenterMark(c) {
    return { id: crypto.randomUUID(), type: "centermark", circleId: c.id, x: c.x, y: c.y, r: c.r };
  }
  function validateCenterMark(e) {
    if (["x", "y", "r"].some((k) => !Number.isFinite(e[k]) || Math.abs(e[k]) > 1e7) || e.r <= 0 || e.circleId !== void 0 && (typeof e.circleId !== "string" || !e.circleId || e.circleId.length > 160)) throw Error("\u4E2D\u5FC3\u7DDA\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    return { id: e.id, type: "centermark", x: e.x, y: e.y, r: e.r, ...e.circleId ? { circleId: e.circleId } : {} };
  }

