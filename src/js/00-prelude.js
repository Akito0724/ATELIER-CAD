  if(!crypto.randomUUID)crypto.randomUUID=()=>{const b=crypto.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=[...b].map(n=>n.toString(16).padStart(2,"0")).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);};
  // Shared geometric tolerances (mm). Every module used to declare its own EPS (1e-6 … 1e-9), so snapping,
  // trimming and intersection tests could disagree on whether two points coincide.
  var GEOM_EPS = 1e-8;   // coincidence / degeneracy tests for points, lengths and parameters
  var JOIN_EPS = 1e-6;   // looser tolerance for chaining boundary loops (hatch regions)
