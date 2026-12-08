  // .sites-checkout/dist/appearance.mjs
  var LINE_TYPES = { solid: "\u5B9F\u7DDA", dashed: "\u7834\u7DDA", dashdot: "\u4E00\u70B9\u9396\u7DDA" };
  function validateAppearance(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("\u7DDA\u306E\u8A2D\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const result2 = {};
    if (value.color != null) {
      if (typeof value.color !== "string" || !/^#[0-9a-f]{6}$/i.test(value.color)) throw Error("\u8272\u306E\u6307\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      result2.color = value.color.toLowerCase();
    }
    if (value.lineType != null) {
      if (!Object.hasOwn(LINE_TYPES, value.lineType)) throw Error("\u7DDA\u7A2E\u306E\u6307\u5B9A\u304C\u4E0D\u6B63\u3067\u3059\u3002");
      result2.lineType = value.lineType;
    }
    if(value.width!=null){if(!Number.isFinite(value.width)||value.width<=0||value.width>6)throw Error("線幅が不正です");result2.width=value.width;}
    return result2;
  }
  function appearancePatch(previous, key, value) {
    if (!["color", "lineType"].includes(key)) throw Error("\u7DDA\u306E\u8A2D\u5B9A\u9805\u76EE\u304C\u4E0D\u6B63\u3067\u3059\u3002");
    const next = { ...previous };
    if (value === "inherit") delete next[key];
    else next[key] = value;
    return validateAppearance(next);
  }
  function appearanceValue(es, key, defaults = {}) {
    if (!es.length) return defaults[key] || "inherit";
    const values = new Set(es.map((e) => e.appearance?.[key] || "inherit"));
    return values.size === 1 ? [...values][0] : "mixed";
  }

