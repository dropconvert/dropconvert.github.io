// Makes and reads GIFs, in a worker of its own. Our own code, nothing borrowed.
"use strict";
/** How different two colours look: green counts most, blue least. */
const apart = (a, e, f) => 3 * a * a + 5 * e * e + 2 * f * f;
function nearest(pal, many, r, g, b) { let c = 0, best = 1e9; for (let q = 0, o = 0; q < many; q++, o += 3) { const e = pal[o + 1] - g, m = 5 * e * e; if (m >= best) continue; const a = pal[o] - r, f = pal[o + 2] - b, t = m + 3 * a * a + 2 * f * f; if (t < best) { best = t; c = q; } } return c; }
/** 255 colours that suit the sample pictures (median cut); the 256th means "same as before". */
function palette(samples) {
  const n = new Uint32Array(32768), sum = [new Float64Array(32768), new Float64Array(32768), new Float64Array(32768)];
  for (const s of samples) { const p = new Uint8Array(s); for (let i = 0; i < p.length; i += 4) { const k = p[i] >> 3 << 10 | p[i + 1] >> 3 << 5 | p[i + 2] >> 3; n[k]++; sum[0][k] += p[i]; sum[1][k] += p[i + 1]; sum[2][k] += p[i + 2]; } }
  const val = (k, c) => k >> (10 - 5 * c) & 31, box = keys => { let c = 0, best = -1, count = 0; for (let a = 0; a < 3; a++) { let lo = 31, hi = 0; for (const k of keys) { const v = val(k, a); if (v < lo) lo = v; if (v > hi) hi = v; } const w = (hi - lo) * [.9, 1.2, .7][a]; if (w > best) { best = w; c = a; } } for (const k of keys) count += n[k]; return { keys, c, score: best * Math.sqrt(count) }; };
  let all = []; for (let k = 0; k < 32768; k++) if (n[k]) all.push(k); let boxes = [box(all)];
  while (boxes.length < 255) {
    let b = 0; boxes.forEach((x, i) => { if (x.keys.length > 1 && (boxes[b].keys.length < 2 || x.score > boxes[b].score)) b = i; }); const { keys, c } = boxes[b]; if (keys.length < 2) break;
    keys.sort((x, y) => val(x, c) - val(y, c)); const half = keys.reduce((t, k) => t + n[k], 0) / 2; let t = 0, i = 0; while (i < keys.length - 1 && (t += n[keys[i]]) < half) i++; i = Math.min(i + 1, keys.length - 1);
    boxes.splice(b, 1, box(keys.slice(0, i)), box(keys.slice(i)));
  }
  const out = new Float64Array(768); boxes.forEach((b, i) => { let t = 0, v = [0, 0, 0]; for (const k of b.keys) { t += n[k]; for (let a = 0; a < 3; a++) v[a] += sum[a][k]; } for (let a = 0; a < 3; a++) out[i * 3 + a] = v[a] / t; }); const many = boxes.length;
  // then each colour moves to the middle of what it's really used for, twice over: the same 255 fit better
  for (let turn = 0; turn < 3; turn++) {
    const t = new Float64Array(many), v = new Float64Array(many * 3);
    for (const k of all) { const c = nearest(out, many, sum[0][k] / n[k], sum[1][k] / n[k], sum[2][k] / n[k]); t[c] += n[k]; for (let a = 0; a < 3; a++) v[c * 3 + a] += sum[a][k]; }
    for (let c = 0; c < many; c++) if (t[c]) for (let a = 0; a < 3; a++) out[c * 3 + a] = v[c * 3 + a] / t[c];
  }
  const pal = Uint8Array.from(out, Math.round); pal.count = many; return pal;
}
class Bytes { constructor() { this.b = new Uint8Array(1 << 16); this.n = 0; } room(k) { if (this.n + k > this.b.length) { const b = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); b.set(this.b); this.b = b; } } put(...v) { this.room(v.length); for (const x of v) this.b[this.n++] = x; } all(a) { this.room(a.length); this.b.set(a, this.n); this.n += a.length; } two(v) { this.put(v & 255, v >> 8 & 255); } }
/** LZW, 8 bits. Where the next colour would break a run, one that looks almost the same may take its place (alike), which it then does in px too. */
function squeeze(out, px, alike) {
  out.put(8); const block = new Uint8Array(255); let bn = 0, acc = 0, bits = 0, size = 9, next = 258, table = new Int32Array(1 << 20).fill(-1), used = [];
  const byte = b => { block[bn++] = b; if (bn === 255) { out.put(255); out.all(block); bn = 0; } }, code = c => { acc |= c << bits; bits += size; while (bits >= 8) { byte(acc & 255); acc >>>= 8; bits -= 8; } };
  code(256); let cur = px[0];
  for (let i = 1; i < px.length; i++) { const k = cur << 8 | px[i], t = table[k]; if (t >= 0) { cur = t; continue; } if (alike && px[i] !== 255) { const o = px[i] * 8; let q = 0; for (; q < 8; q++) { const c = alike[o + q]; if (c === 255) break; const u = table[cur << 8 | c]; if (u >= 0) { px[i] = c; cur = u; break; } } if (q < 8 && px[i] !== (k & 255)) continue; } code(cur); if (next < 4096) { table[k] = next++; used.push(k); if (next - 1 === 1 << size && size < 12) size++; } else { code(256); for (const u of used) table[u] = -1; used = []; next = 258; size = 9; } cur = px[i]; }
  code(cur); code(257); if (bits) byte(acc & 255); if (bn) { out.put(bn); out.all(block.subarray(0, bn)); } out.put(0);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v - 7.5);
/** A set of colours, with what's worked out about it once: the nearest to any colour, and which of them look almost the same. */
function tools(pal) {
  const near = new Int16Array(262144).fill(-1), alike = new Uint8Array(2048).fill(255);
  for (let i = 0; i < pal.count; i++) { const l = []; for (let q = 0; q < pal.count; q++) if (q !== i) { const m = apart(pal[q * 3] - pal[i * 3], pal[q * 3 + 1] - pal[i * 3 + 1], pal[q * 3 + 2] - pal[i * 3 + 2]); if (m < E.loose) l.push([m, q]); } l.sort((a, b) => a[0] - b[0]).slice(0, 8).forEach(([, q], k) => alike[i * 8 + k] = q); }
  return { pal, alike, of: (r, g, b) => { const k = r >> 2 << 12 | g >> 2 << 6 | b >> 2; return near[k] < 0 ? near[k] = nearest(pal, pal.count, r, g, b) : near[k]; } };
}
let E = null, D = null;
const ops = {
  start({ w, h, samples, still = 7, loose = 6, grain = .4, slow = 2.5 }) {
    const pal = palette(samples), out = new Bytes(); E = { w, h, out, first: pal, still: still * still * 10, loose: loose * loose * 10, grain, slow: slow * slow * 10, was: 1e9, last: null, seen: null, since: 99 }; E.use = tools(pal);
    out.all(new TextEncoder().encode("GIF89a")); out.two(w); out.two(h); out.put(0xf7, 0, 0); out.all(pal); out.put(0x21, 0xff, 11); out.all(new TextEncoder().encode("NETSCAPE2.0")); out.put(3, 1, 0, 0, 0);
  },
  add({ rgba, cs }) {
    const { w, h, out } = E, p = new Uint8Array(rgba), px = new Uint8Array(w * h).fill(255), clamp = v => v < 0 ? 0 : v > 255 ? 255 : v, first = !E.last, seen = E.seen || (E.seen = new Uint8Array(w * h * 3)), last = E.last || (E.last = new Uint8Array(w * h * 3)), drift = E.drift || (E.drift = new Float32Array(w * h * 3));
    // a scene the colours don't suit gets its own
    let off = 0, n = 0; for (let i = 0; i < w * h; i += 37, n++) { const c = E.use.of(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) * 3, q = E.use.pal; off += apart(q[c] - p[i * 4], q[c + 1] - p[i * 4 + 1], q[c + 2] - p[i * 4 + 2]); }
    E.since++; if (off / n > 160 && (E.since > 4 || off / n > E.was * 1.6)) { const own = tools(palette([rgba])); let o = 0; for (let i = 0; i < w * h; i += 37) { const c = own.of(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) * 3; o += apart(own.pal[c] - p[i * 4], own.pal[c + 1] - p[i * 4 + 1], own.pal[c + 2] - p[i * 4 + 2]); } if (o < off * .7) { E.use = own; E.since = 0; off = o; } } E.was = off / n;
    const { pal, of, alike } = E.use; let x0 = w, x1 = -1, y0 = h, y1 = -1;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let R = p[i * 4], G = p[i * 4 + 1], B = p[i * 4 + 2]; const o = i * 3;
      if (!first && apart(R - seen[o], G - seen[o + 1], B - seen[o + 2]) < E.still) { // the noise in a video, not a change; unless it keeps pointing the same way: then it's a slow one
        const a = drift[o] += (R - seen[o] - drift[o]) / 4, e = drift[o + 1] += (G - seen[o + 1] - drift[o + 1]) / 4, f = drift[o + 2] += (B - seen[o + 2] - drift[o + 2]) / 4; if (apart(a, e, f) < E.slow) continue; R = Math.round(seen[o] + a); G = Math.round(seen[o + 1] + e); B = Math.round(seen[o + 2] + f);
      } drift[o] = drift[o + 1] = drift[o + 2] = 0;
      seen[o] = R; seen[o + 1] = G; seen[o + 2] = B; const d = BAYER[(y & 3) * 4 + (x & 3)] * E.grain, c = of(clamp(R + d), clamp(G + d), clamp(B + d)); if (!first && pal[c * 3] === last[o] && pal[c * 3 + 1] === last[o + 1] && pal[c * 3 + 2] === last[o + 2]) continue;
      px[i] = c; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y;
    }
    if (x1 < 0) x0 = x1 = y0 = y1 = 0; const W = x1 - x0 + 1, H = y1 - y0 + 1, part = new Uint8Array(W * H); for (let y = 0; y < H; y++) part.set(px.subarray((y + y0) * w + x0, (y + y0) * w + x0 + W), y * W); // (only the part that changed)
    out.put(0x21, 0xf9, 4, 5); out.two(cs); out.put(255, 0, 0x2c); out.two(x0); out.two(y0); out.two(W); out.two(H); if (pal === E.first) out.put(0); else { out.put(0x87); out.all(pal); }
    squeeze(out, part, alike); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = part[y * W + x]; if (c === 255) continue; const o = ((y + y0) * w + x + x0) * 3; last[o] = pal[c * 3]; last[o + 1] = pal[c * 3 + 1]; last[o + 2] = pal[c * 3 + 2]; }
  },
  end() { E.out.put(0x3b); const b = E.out.b.slice(0, E.out.n); E = null; return b; },

  /** Reads a GIF's list of pictures; next() then gives them one by one, whole, on white. */
  open({ bytes }) {
    const b = new Uint8Array(bytes), two = p => b[p] | b[p + 1] << 8; if (b.length < 14 || String.fromCharCode(b[0], b[1], b[2]) !== "GIF") throw new Error("gif");
    const w = two(6), h = two(8), frames = []; let p = 13, gct = null, gc = {}; if (b[10] & 128) { const n = 3 << (b[10] & 7) + 1; gct = b.subarray(p, p + n); p += n; }
    const skip = () => { while (p < b.length && b[p]) p += b[p] + 1; p++; };
    while (p < b.length) {
      const t = b[p++]; if (t === 0x3b) break;
      if (t === 0x21) { if (b[p] === 0xf9) gc = { dispose: b[p + 2] >> 2 & 7, clear: b[p + 2] & 1 ? b[p + 5] : -1, cs: two(p + 3) }; p++; skip(); }
      else if (t === 0x2c) { const f = { x: two(p), y: two(p + 2), w: two(p + 4), h: two(p + 6), dispose: 0, clear: -1, cs: 10, ...gc }, k = b[p + 8]; p += 9; f.lace = k & 64; f.pal = gct; if (k & 128) { const n = 3 << (k & 7) + 1; f.pal = b.subarray(p, p + n); p += n; } f.at = p; p++; skip(); if (p > b.length + 1 || !f.pal) break; if (f.cs < 2) f.cs = 10; frames.push(f); gc = {}; }
      else break;
    }
    if (!frames.length || !w || !h || w * h > 5e7) throw new Error("gif"); D = { b, w, h, frames, i: 0, rgba: new Uint8ClampedArray(w * h * 4) }; return { w, h, cs: frames.map(f => f.cs) };
  },
  next() {
    if (D.i >= D.frames.length) { D.i = 0; D.rgba.fill(0); } const { b, w, h, rgba } = D, f = D.frames[D.i++], before = f.dispose === 3 ? rgba.slice() : null, min = b[f.at], clear = 1 << min, px = new Uint8Array(f.w * f.h);
    let p = f.at + 1, left = 0, acc = 0, bits = 0, size = min + 1, next = clear + 2, prev = -1, n = 0; const pre = new Int16Array(4097), end = new Uint8Array(4097), stack = new Uint8Array(4098); for (let i = 0; i < clear; i++) end[i] = i;
    const read = () => { while (bits < size) { if (!left) { left = b[p++]; if (!left) return -1; } if (p >= b.length) return -1; acc |= b[p++] << bits; bits += 8; left--; } const c = acc & (1 << size) - 1; acc >>>= size; bits -= size; return c; };
    let first = 0; while (n < px.length) { let c = read(); if (c < 0 || c === clear + 1) break; if (c === clear) { size = min + 1; next = clear + 2; prev = -1; continue; } if (c > next || prev < 0 && c >= clear) break; let s = 0, q = c; if (c === next) { stack[s++] = first; q = prev; } while (q >= clear) { stack[s++] = end[q]; q = pre[q]; } first = end[q]; stack[s++] = first; while (s && n < px.length) px[n++] = stack[--s]; if (prev >= 0 && next < 4096) { pre[next] = prev; end[next] = first; next++; if (next === 1 << size && size < 12) size++; } prev = c; }
    const rows = []; if (f.lace) for (const [a, s] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let y = a; y < f.h; y += s) rows.push(y);
    for (let r = 0; r < f.h; r++) { const y = (f.lace ? rows[r] : r) + f.y; if (y >= h) continue; for (let x = 0; x < f.w && x + f.x < w; x++) { const i = r * f.w + x, c = px[i]; if (i >= n || c === f.clear) continue; const o = (y * w + x + f.x) * 4; rgba[o] = f.pal[c * 3]; rgba[o + 1] = f.pal[c * 3 + 1]; rgba[o + 2] = f.pal[c * 3 + 2]; rgba[o + 3] = 255; } }
    const out = new Uint8ClampedArray(rgba.length); for (let i = 0; i < out.length; i += 4) { const a = rgba[i + 3]; out[i] = a ? rgba[i] : 255; out[i + 1] = a ? rgba[i + 1] : 255; out[i + 2] = a ? rgba[i + 2] : 255; out[i + 3] = 255; }
    if (before) D.rgba = before; else if (f.dispose === 2) for (let y = f.y; y < Math.min(h, f.y + f.h); y++) rgba.fill(0, (y * w + f.x) * 4, (y * w + Math.min(w, f.x + f.w)) * 4); return out;
  },
};
onmessage = ({ data: { n, op, a } }) => { try { const r = ops[op](a || {}); postMessage({ n, r }, r && r.buffer ? [r.buffer] : []); } catch (e) { postMessage({ n, e: e.message }); } };
