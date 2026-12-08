  // .sites-checkout/dist/dimension-format.mjs
  function validateDimensionFormat(f = {}) {
    if (!f || typeof f !== "object") throw Error("\u5BF8\u6CD5\u8868\u793A\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const mode = f.mode || "none";
    if (!["none", "symmetric", "limits", "fit"].includes(mode)) throw Error("\u516C\u5DEE\u306E\u7A2E\u985E\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const out = { mode, prefix: f.prefix || "", suffix: f.suffix || "", fit: f.fit || "", reference: !!f.reference, upper: f.upper ?? 0, lower: f.lower ?? 0 };
    for (const k of ["prefix", "suffix", "fit"]) if (typeof out[k] !== "string" || out[k].length > 80 || /[\r\n\x00-\x1f]/.test(out[k])) throw Error("\u63A5\u982D\u8F9E\u30FB\u63A5\u5C3E\u8F9E\u30FB\u306F\u3081\u3042\u3044\u306F80\u6587\u5B57\u4EE5\u5185\u306E1\u884C\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    if (![out.upper, out.lower].every((n2) => typeof n2 === "number" && Number.isFinite(n2) && Math.abs(n2) <= 1e7) || mode === "symmetric" && out.upper < 0 || mode === "limits" && out.upper < out.lower) throw Error("\u516C\u5DEE\u306E\u4E0A\u9650\u30FB\u4E0B\u9650\u3092\u78BA\u8A8D\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    return out;
  }
  var width = (s, h2) => [...s].reduce((n2, c) => n2 + (c.charCodeAt(0) < 256 ? 0.65 : 1), 0) * h2;
  function decorateDimension(label, t, format) {
    if (!format) return { text: t };
    const f = validateDimensionFormat(format), sign = (v) => (v > 0 ? "+" : "") + String(v);
    let main = f.prefix + label + (f.mode === "symmetric" ? " \xB1" + f.upper : f.mode === "fit" && f.fit ? " " + f.fit : "") + (f.suffix ? " " + f.suffix : "");
    if (f.reference) main = "(" + main + ")";
    if (f.mode !== "limits") return { text: { ...t, text: main } };
    const up = sign(f.upper), down = sign(f.lower), small = t.height * 0.65, gap = t.height * 0.25, mainWidth = width(main, t.height), tolWidth = Math.max(width(up, small), width(down, small)), total = mainWidth + gap + tolWidth;
    const a = t.rotation * Math.PI / 180, pt = (x, y) => ({ x: t.x + x * Math.cos(a) - y * Math.sin(a), y: t.y + x * Math.sin(a) + y * Math.cos(a) });
    const textRuns = [{ ...t, ...pt(-total / 2, 0), text: main, align: "left" }, { ...t, ...pt(-total / 2 + mainWidth + gap, t.height * 0.43), text: up, height: small, align: "left" }, { ...t, ...pt(-total / 2 + mainWidth + gap, -t.height * 0.43), text: down, height: small, align: "left" }];
    return { text: { ...t, text: main + " " + up + "/" + down }, textRuns };
  }

