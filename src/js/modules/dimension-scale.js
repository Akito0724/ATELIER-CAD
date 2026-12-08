  // .sites-checkout/dist/dimension-scale.mjs
  function dimensionSizing(height, scale, on = true) {
    return on ? { height: height / scale, paperScale: scale } : { height };
  }
  function rescaleDimensions(es, scale) {
    return es.map((e) => e.type === "dimension" && e.paperScale && !e.block ? { ...e, height: e.height * e.paperScale / scale, paperScale: scale } : e);
  }

