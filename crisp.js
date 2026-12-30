// Copied from next/ui/base.js: icons drawn for the exact pixels they are shown at.
"use strict";
// ---------- crisp icons: drawn for the very size they're shown at, on whole pixels
const drawn = new Map(), R1 = v => Math.round(v * 100) / 100;
/** An icon's shapes at n pixels: line widths whole, straight edges on the pixel grid. */
function drawIcon(k, n) {
  const key = k + n;
  if (drawn.has(key)) return drawn.get(key);
  const z = n / (k === "logo" ? 256 : 24), out = (ICONS[k] || "").replace(/<(polyline|polygon|rect|circle)([^>]*)\/>/g, (_, tag, at) => {
    const a = Object.fromEntries([...at.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])), line = a.stroke && a["stroke-width"];
    const w = line ? Math.max(1, Math.floor(a["stroke-width"] * z + .66)) : 0, // (whole, and never thinner than its neighbours)
      snap = w % 2 ? v => Math.floor(v) + .5 : v => Math.round(v);
    if (line) a["stroke-width"] = w;
    if (tag === "circle") { // its edges on the grid, all four alike
      const D = Math.max(2, Math.round(2 * a.r * z + w)), mid = v => Math.round(v * z - D / 2) + D / 2;
      Object.assign(a, { cx: mid(a.cx), cy: mid(a.cy), r: (D - w) / 2 });
    } else if (tag === "rect") {
      const x = +a.x * z, y = +a.y * z, r = x + a.width * z, b = y + a.height * z, x0 = snap(x), y0 = snap(y);
      Object.assign(a, { x: x0, y: y0, width: Math.max(1, snap(r) - x0), height: Math.max(1, snap(b) - y0) }); if (a.rx) a.rx = R1(a.rx * z);
    } else {
      const p = a.points.trim().split(/\s+/).map(q => q.split(",").map(v => v * z)), q = p.map(v => [...v]), last = tag === "polygon" ? p.length : p.length - 1;
      const fix = [new Map(), new Map()]; // where the straight edges go; the points between move along with them
      for (let i = 0; i < last; i++) { const j = (i + 1) % p.length, dx = Math.abs(p[i][0] - p[j][0]), dy = Math.abs(p[i][1] - p[j][1]); if (dy < .06 && dx >= 1.6) fix[1].set(R1(p[i][1]), snap(p[i][1])); if (dx < .06 && dy >= 1.6) fix[0].set(R1(p[i][0]), snap(p[i][0])); }
      for (const ax of [0, 1]) {
        const f = [...fix[ax]].sort((u, v) => u[0] - v[0]); if (!f.length) continue;
        for (const v of q) { const c = v[ax]; let k = f.findIndex(g => g[0] >= c - .03); v[ax] = k === 0 ? c + f[0][1] - f[0][0] : k < 0 ? c + f[f.length - 1][1] - f[f.length - 1][0] : f[k - 1][1] + (c - f[k - 1][0]) * (f[k][1] - f[k - 1][1]) / (f[k][0] - f[k - 1][0]); }
      }
      a.points = q.map(v => R1(v[0]) + "," + R1(v[1])).join(" ");
    }
    return "<" + tag + Object.entries(a).map(([n1, v]) => ` ${n1}="${v}"`).join("") + "/>";
  });
  const whole = out.replace(/<(path|ellipse)([^>]*)\/>/g, `<$1 transform="scale(${R1(z * 100) / 100})"$2/>`);
  drawn.set(key, whole);
  return whole;
}
/** Draw every icon on screen for the size it has there. (The engine puts it on whole pixels.) */
function crisp() {
  const d = devicePixelRatio || 1, todo = [];
  // (the sizes are this page's own addition) at 125% a 22-pixel icon would fill 27.5 dots and be squeezed into 27: it gets 28
  for (const s of document.querySelectorAll("svg:not(.ov)")) if (s.k && s.d !== d) { if (s.sized) { s.style.width = s.style.height = ""; s.sized = false; } const w = s.clientWidth; if (w) todo.push([s, Math.round(w * d), w]); }
  for (const [s, n, w] of todo) { s.d = d; s.setAttribute("viewBox", `0 0 ${n} ${n}`); s.innerHTML = drawIcon(s.k, n); if (Math.abs(w * d - n) > .01) { s.style.width = s.style.height = n / d + "px"; s.sized = true; } }
}
