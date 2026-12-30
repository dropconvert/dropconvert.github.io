"use strict";
/* Drawing on a page (view.js) and signing (app.js): a line that looks like a pen's, and shapes made neat by holding still at the end. */

/** How thick the line is at a spot, next to its usual: thinner when drawn fast, or by how hard a real pen is pressed. */
const pressOf = (e, speed) => e.pointerType === "pen" && e.pressure > 0 && e.pressure !== .5 ? .45 + 1.1 * e.pressure : Math.max(.58, Math.min(1.12, 1.15 - .32 * speed));

/** A line being drawn: every move of the pen, calmed a little. `at`: where an event is, in the drawing's own measure. */
function penDown(e, at) {
  let raw = at(e), thick = pressOf(e, .3), was = e; const pts = [[...raw, thick]];
  return { line: () => [...pts, [...raw, thick]], end: () => raw, move(v) {
    for (const q of v.getCoalescedEvents?.().length ? v.getCoalescedEvents() : [v]) {
      const far = Math.hypot(q.clientX - was.clientX, q.clientY - was.clientY), z = pts[pts.length - 1], pull = Math.min(1, .5 + far / 40); raw = at(q); if (far < 1) continue;
      thick += (pressOf(q, far / Math.max(1, q.timeStamp - was.timeStamp)) - thick) * .25; was = q; const a = [z[0] + (raw[0] - z[0]) * pull, z[1] + (raw[1] - z[1]) * pull, thick]; if (Math.hypot(a[0] - z[0], a[1] - z[1]) > .5) pts.push(a);
    }
  } };
}
/** Lines as one signature, with the empty room round them cut off. */
function signSig(lines, rgb, line = 3.2) {
  const all = lines.flat(), xs = all.map(q => q[0]), ys = all.map(q => q[1]), x = Math.min(...xs) - line, y = Math.min(...ys) - line, r = v => Math.round(v * 100) / 100;
  return { fill: true, paths: lines.flatMap(l => penPath(l.map(([a, b, f]) => [a - x, b - y, f]), line, true)), rgb, line, w: r(Math.max(...xs) + line - x), h: r(Math.max(...ys) + line - y) };
}
/** The outline of a pen line through these points ([x, y, how thick]), to be filled: soft at both ends. `fine`: with no more corners than can be seen. */
function penPath(pts, line, fine) {
  const gap = Math.max(.7, Math.min(2, line * .45)), out = [], p = []; let a = pts[0], left = 0, last = null;
  const put = (x, y, f) => { if (last) left += Math.hypot(x - last[0], y - last[1]); if (!last || left >= gap) { p.push([x, y, f]); left = 0; } last = [x, y, f]; };
  put(...a); // evenly spaced spots along a smooth curve through them all
  for (let i = 1; i < pts.length; i++) {
    const q = pts[i], n = pts[i + 1], b = n ? [(q[0] + n[0]) / 2, (q[1] + n[1]) / 2, (q[2] + n[2]) / 2] : q, far = Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(b[0] - q[0], b[1] - q[1]), k = Math.max(1, Math.ceil(far / gap * 2));
    for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t; put(...[0, 1, 2].map(c => u * u * a[c] + 2 * u * t * q[c] + t * t * b[c])); } a = b;
  }
  if (left > .01 || p.length < 2) p.push(last);
  const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const all = at[at.length - 1], soft = line * 2.4, half = p.map((q, i) => line / 2 * (all < line * 2 ? 1 : q[2] * Math.min(1, .4 + .6 * Math.min(at[i], all - at[i]) / soft)));
  const way = p.map((q, i) => { const u = p[Math.max(0, i - 1)], v = p[Math.min(p.length - 1, i + 1)]; return Math.atan2(v[1] - u[1], v[0] - u[0]); }), turn = (u, v) => Math.abs(Math.atan2(Math.sin(u - v), Math.cos(u - v)));
  const step = i => Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]), run = (i, j) => { // one piece, both sides of it and a round end at each
    const one = [], two = [], spot = (k, w) => [p[k][0] + Math.cos(w) * half[k], p[k][1] + Math.sin(w) * half[k]], cap = (k, w) => Array.from({ length: 7 }, (_, n) => spot(k, w + Math.PI / 2 - Math.PI * (n + 1) / 8));
    for (let k = i; k <= j; k++) { const w = k === i ? step(i) : k === j ? step(j - 1) : way[k]; one.push(spot(k, w + Math.PI / 2)); two.unshift(spot(k, w - Math.PI / 2)); }
    const e = fine ? [...thin(one), ...cap(j, step(j - 1)), ...thin(two), ...cap(i, step(i) + Math.PI)] : [...one, ...cap(j, step(j - 1)), ...two, ...cap(i, step(i) + Math.PI)]; out.push(e.map((q, n) => [n ? "l" : "m", ...q.map(v => Math.round(v * 100) / 100)]));
  };
  let from = 0; for (let i = 1; i < p.length - 1; i++) if (turn(step(i - 1), step(i)) * half[i] > gap * .7) { run(from, i); from = i; } // (a sharp corner starts a new piece, or the fill gets holes)
  run(from, p.length - 1); return out;
}
/** Fewer points for the same line, off by nothing that shows. */
function thin(p, off = .035) {
  const keep = new Set([0, p.length - 1]), todo = [[0, p.length - 1]];
  while (todo.length) { const [i, j] = todo.pop(), [x, y] = p[i], dx = p[j][0] - x, dy = p[j][1] - y, n = Math.hypot(dx, dy) || 1e-6; let far = off, at = 0; for (let k = i + 1; k < j; k++) { const d = Math.abs(dy * (p[k][0] - x) - dx * (p[k][1] - y)) / n; if (d > far) { far = d; at = k; } } if (at) { keep.add(at); todo.push([i, at], [at, j]); } }
  return p.filter((_, i) => keep.has(i));
}
/** A drawn line as something on the page: its points stay with it, so it can get thicker or thinner later. */
function penSig(pts, rgb, line) {
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x = Math.min(...xs) - line, y = Math.min(...ys) - line, own = pts.map(([a, b, f]) => [a - x, b - y, f].map(v => Math.round(v * 100) / 100));
  return { x, y, sig: { pts: own, fill: true, paths: penPath(own, line, true), rgb, line, w: Math.max(...xs) + line - x, h: Math.max(...ys) + line - y } };
}
const penLine = (sig, line) => sig.pts ? { ...sig, line, paths: penPath(sig.pts, line, true) } : { ...sig, line };

/** What someone meant to draw: a line, an arrow, a circle or a box. Null for anything else, and then it stays as it is. `px`: a screen pixel, on the page. */
function shapeOf(pts, px) {
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, big = Math.max(w, h), a = pts[0], z = pts[pts.length - 1];
  const long = p => p.slice(1).reduce((n, q, i) => n + dist(p[i], q), 0), all = long(pts); if (big < 24 * px) return null;
  if (dist(a, z) <= .3 * big && all >= 1.8 * big && Math.min(w, h) >= .15 * big) { // it comes back to where it began
    const cx = x0 + w / 2, cy = y0 + h / 2, rx = w / 2, ry = h / 2, mean = f => pts.reduce((n, q) => n + f(q), 0) / pts.length, r = Math.min(rx, ry);
    const round = mean(([x, y]) => Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1)) * r, box = mean(([x, y]) => Math.min(rx - Math.abs(x - cx), ry - Math.abs(y - cy))); if (Math.min(round, box) > .2 * r) return null;
    const even = Math.min(w, h) / big > .82, [W, H] = even ? [(w + h) / 2, (w + h) / 2] : [w, h]; return { kind: round <= box ? "circle" : "box", x: cx - W / 2, y: cy - H / 2, w: W, h: H };
  }
  const most = Math.max(...pts.map(q => dist(a, q))); let n = pts.findIndex(q => dist(a, q) >= most * .95); while (n < pts.length - 1 && dist(a, pts[n + 1]) > dist(a, pts[n])) n++; /* (the first time it gets there: an arrow's head goes through its tip again) */ const tip = pts[n], chord = dist(a, tip), dx = tip[0] - a[0], dy = tip[1] - a[1], off = q => Math.abs(dy * (q[0] - a[0]) - dx * (q[1] - a[1])) / chord, shaft = pts.slice(0, n + 1), rest = pts.slice(n);
  if (Math.max(...shaft.map(off)) > Math.max(4 * px, .09 * chord) || long(shaft) > 1.2 * chord) return null;
  const head = Math.max(...rest.map(q => dist(tip, q))), side = Math.max(...rest.map(off)); if (head > .5 * chord) return null;
  return { kind: head > Math.max(7 * px, .07 * chord) && side > 3 * px ? "arrow" : "line", a: [a[0], a[1]], b: [tip[0], tip[1]] };
}
/** That shape as something on the page. Lines that are nearly level or upright become so. */
function shapeSig(o, rgb, line) {
  let parts;
  if (o.a) {
    const a = o.a, b = [...o.b], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy); if (Math.abs(dy) < n * .07) b[1] = a[1]; else if (Math.abs(dx) < n * .07) b[0] = a[0]; parts = [[["m", ...a], ["l", ...b]]];
    if (o.kind === "arrow") { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), r = Math.min(n * .45, 7 + line * 2.4), c = s => [b[0] - r * Math.cos(t + s * .5), b[1] - r * Math.sin(t + s * .5)]; parts.push([["m", ...c(1)], ["l", ...b], ["l", ...c(-1)]]); }
  } else if (o.kind === "box") parts = [[["m", o.x, o.y], ["l", o.x + o.w, o.y], ["l", o.x + o.w, o.y + o.h], ["l", o.x, o.y + o.h], ["l", o.x, o.y], ["l", o.x + .01, o.y]]];
  else { const rx = o.w / 2, ry = o.h / 2, x = o.x + rx, y = o.y + ry, k = .5523, c = (u, v, s, t, q, r) => ["c", x + u * rx, y + v * ry, x + s * rx, y + t * ry, x + q * rx, y + r * ry]; parts = [[["m", x + rx, y], c(1, k, k, 1, 0, 1), c(-k, 1, -1, k, -1, 0), c(-1, -k, -k, -1, 0, -1), c(k, -1, 1, -k, 1, 0)]]; }
  const q = parts.flat(), xs = q.flatMap(v => v.slice(1).filter((_, i) => !(i % 2))), ys = q.flatMap(v => v.slice(1).filter((_, i) => i % 2)), x = Math.min(...xs) - line, y = Math.min(...ys) - line, r = v => Math.round(v * 100) / 100;
  return { x, y, sig: { paths: parts.map(p => p.map(([k, ...v]) => [k, ...v.map((n, i) => r(n - (i % 2 ? y : x)))])), rgb, line, w: r(Math.max(...xs) + line - x), h: r(Math.max(...ys) + line - y) } };
}
