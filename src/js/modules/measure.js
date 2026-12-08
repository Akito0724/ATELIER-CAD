  // .sites-checkout/dist/measure.mjs
  function measurePoints(ps, mode = "distance") {
    if (mode === "distance") {
      if (ps.length !== 2) throw Error("2\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      const dx = ps[1].x - ps[0].x, dy = ps[1].y - ps[0].y;
      return { distance: Math.hypot(dx, dy), dx, dy };
    }
    if (ps.length !== 3) throw Error("\u59CB\u70B9 \u2192 \u9802\u70B9 \u2192 \u7D42\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    const [a, v, b] = ps, u = { x: a.x - v.x, y: a.y - v.y }, w2 = { x: b.x - v.x, y: b.y - v.y };
    return { angle: angleBetween(u, w2) };
  }
  function angleBetween(a, b) {
    const d = Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y);
    if (d < 1e-12) throw Error("\u7570\u306A\u308B\u70B9\u3067\u65B9\u5411\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y) / d))) * 180 / Math.PI;
  }

