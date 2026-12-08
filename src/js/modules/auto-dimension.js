  // .sites-checkout/dist/auto-dimension.mjs
  function linearDimensionCandidates(a, b) {
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    if (Math.hypot(dx, dy) < 1e-8) return [];
    if (dx < 1e-8) return ["vertical"];
    if (dy < 1e-8) return ["horizontal"];
    return ["horizontal", "vertical", "aligned"];
  }
  function inferLinearDimension(a, b, p, scale = 1, previous = null) {
    const candidates = linearDimensionCandidates(a, b);
    if (!candidates.length) throw Error("\u7570\u306A\u308B2\u70B9\u3092\u6307\u5B9A\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (candidates.length === 1) return candidates[0];
    const minX = Math.min(a.x, b.x), maxX = Math.max(a.x, b.x), minY = Math.min(a.y, b.y), maxY = Math.max(a.y, b.y), pad = 8 / Math.max(1e-3, scale);
    const above = p.y >= maxY, below = p.y <= minY, left = p.x <= minX, right = p.x >= maxX;
    if (previous === "horizontal" && p.x >= minX - pad && p.x <= maxX + pad && (p.y >= maxY - pad || p.y <= minY + pad)) return "horizontal";
    if (previous === "vertical" && p.y >= minY - pad && p.y <= maxY + pad && (p.x <= minX + pad || p.x >= maxX - pad)) return "vertical";
    const inset = previous === "aligned" ? pad : 0;
    if ((above || below) && p.x >= minX + inset && p.x <= maxX - inset) return "horizontal";
    if ((left || right) && p.y >= minY + inset && p.y <= maxY - inset) return "vertical";
    return "aligned";
  }

