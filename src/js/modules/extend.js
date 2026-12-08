  // .sites-checkout/dist/extend.mjs
  function extendLine(e, es, p) {
    if (e?.block) throw Error("\u30D6\u30ED\u30C3\u30AF\u3092\u89E3\u9664\u3057\u3066\u304B\u3089\u7DE8\u96C6\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (e?.type !== "line") throw Error("\u5EF6\u9577\u3059\u308B\u7DDA\u5206\u306E\u7AEF\u306B\u8FD1\u3044\u5074\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const ends = [{ x: e.x, y: e.y }, { x: e.x2, y: e.y2 }], index = distance(p, ends[0]) < distance(p, ends[1]) ? 0 : 1, a = ends[index], b = ends[1 - index], length = distance(a, b);
    if (length < 1e-8) throw Error("\u9577\u30550\u306E\u7DDA\u5206\u306F\u5EF6\u9577\u3067\u304D\u307E\u305B\u3093\u3002");
    const u = { x: (a.x - b.x) / length, y: (a.y - b.y) / length }, others = es.filter((q) => q.id !== e.id && isGeometry(q));
    const cross6 = (v, w2) => v.x * w2.y - v.y * w2.x, sub6 = (v, w2) => ({ x: v.x - w2.x, y: v.y - w2.y });
    let best = Infinity;
    for (const q of others.filter((q2) => q2.type === "line" || q2.type === "rect")) for (const [c, d] of segments(q)) {
      const v = sub6(d, c), w2 = sub6(c, a), den = cross6(u, v);
      if (Math.abs(den) < 1e-10 * Math.max(1, distance(c, d))) {
        if (Math.abs(cross6(w2, u)) < 1e-7) for (const end2 of [c, d]) {
          const t2 = (end2.x - a.x) * u.x + (end2.y - a.y) * u.y;
          if (t2 > 1e-7) best = Math.min(best, t2);
        }
        continue;
      }
      const t = cross6(w2, v) / den, s = cross6(w2, u) / den;
      if (t > 1e-7 && s >= -1e-9 && s <= 1 + 1e-9) best = Math.min(best, t);
    }
    if (!Number.isFinite(best)) throw Error("\u4F38\u3073\u305F\u5148\u306B\u5230\u9054\u3059\u308B\u7DDA\u5206\u30FB\u9577\u65B9\u5F62\u306E\u8FBA\u304C\u3042\u308A\u307E\u305B\u3093\u3002");
    const end = { x: a.x + u.x * best, y: a.y + u.y * best };
    if (Math.abs(end.x) > 1e7 || Math.abs(end.y) > 1e7) throw Error("\u5EF6\u9577\u5148\u304C\u56F3\u9762\u306E\u5EA7\u6A19\u7BC4\u56F2\u3092\u8D85\u3048\u307E\u3059\u3002");
    return { entity: { ...e, ...index ? { x2: end.x, y2: end.y } : { x: end.x, y: end.y } }, added: { type: "line", ...a, x2: end.x, y2: end.y }, index };
  }

