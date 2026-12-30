// What's written inside a photo besides the picture: when it was taken, with what, and where. Drawing a photo again loses it all, so the date and
// the camera are read here and put in the new file. The place only goes along if it's asked for. Our own code, for JPG, PNG, WebP, HEIC, AVIF and TIFF.
"use strict";
const META = (() => {
  const cut = async (f, a, b) => new Uint8Array(await f.slice(a, b).arrayBuffer()), V = b => new DataView(b.buffer, b.byteOffset, b.byteLength), S = (b, a, n) => String.fromCharCode(...b.subarray(a, a + n)), join = (...l) => { const o = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; }, asc = s => Uint8Array.from(s, c => c.charCodeAt(0));
  const isTiff = b => /^(II\*\0|MM\0\*)/.test(S(b, 0, 4));
  /** The boxes a HEIC is made of, between a and b. */
  function boxes(v, a, b) { const o = []; while (a + 8 <= b) { let n = v.getUint32(a), h = 8; if (n === 1) { n = Number(v.getBigUint64(a + 8)); h = 16; } else if (!n) n = b - a; if (n < h) break; o.push({ t: String.fromCharCode(v.getUint8(a + 4), v.getUint8(a + 5), v.getUint8(a + 6), v.getUint8(a + 7)), a, h, b: a + n }); a += n; } return o; }
  /** The items in a HEIC's meta box and where each one lies. */
  function items(m) {
    const v = V(m), k = boxes(v, 12, m.length), box = t => k.find(x => x.t === t), inf = box("iinf"), loc = box("iloc"), dat = box("idat"); if (!inf || !loc) return null; const kinds = new Map();
    for (const x of boxes(v, inf.a + 12 + (v.getUint8(inf.a + 8) ? 4 : 2), inf.b)) { const ver = v.getUint8(x.a + 8); if (x.t !== "infe" || ver < 2) continue; const p = x.a + 12, id = ver === 2 ? v.getUint16(p) : v.getUint32(p); kinds.set(id, S(m, p + (ver === 2 ? 4 : 6), 4)); }
    const ver = v.getUint8(loc.a + 8); let p = loc.a + 12; const s1 = v.getUint8(p), s2 = v.getUint8(p + 1), num = n => { let r = 0; for (; n--;) r = r * 256 + v.getUint8(p++); return r; }; p += 2; const n = num(ver < 2 ? 2 : 4), out = [];
    for (let i = 0; i < n; i++) { const id = num(ver < 2 ? 2 : 4), way = ver ? num(2) & 15 : 0; num(2); const at = p, base = num(s2 >> 4), ext = [], c = num(2); for (let j = 0; j < c; j++) { if (ver && s2 & 15) num(s2 & 15); const o = p; ext.push({ o, at: num(s1 >> 4), n: num(s1 & 15) }); } out.push({ id, kind: kinds.get(id), way, at, base, ext }); }
    return { list: out, sizes: { offset: s1 >> 4, base: s2 >> 4 }, dat, inf, loc, k, ver };
  }
  /** Where the block with the details lies: { at, n }, or null. */
  async function find(f) {
    const b = await cut(f, 0, 32), t = S(b, 0, 16); if (isTiff(b)) return f.size < 6e7 ? { at: 0, n: f.size } : null;
    if (b[0] === 255 && b[1] === 216) { const h = await cut(f, 0, 400000), v = V(h); let p = 2; while (p + 4 < h.length && h[p] === 255 && h[p + 1] !== 218) { const n = v.getUint16(p + 2); if (h[p + 1] === 225 && S(h, p + 4, 6) === "Exif\0\0") return { at: p + 10, n: n - 8 }; p += n + 2; } return null; }
    if (t.startsWith("\x89PNG")) { for (let p = 8, i = 0; p < f.size && i < 5000; i++) { const h = await cut(f, p, p + 8), n = V(h).getUint32(0), k = S(h, 4, 4); if (k === "eXIf") return { at: p + 8, n, png: p }; if (k === "IEND") return null; p += n + 12; } return null; }
    if (t.startsWith("RIFF") && t.slice(8, 12) === "WEBP") { for (let p = 12; p + 8 < f.size;) { const h = await cut(f, p, p + 14), n = V(h).getUint32(4, true); if (S(h, 0, 4) === "EXIF") { const x = S(h, 8, 6) === "Exif\0\0" ? 6 : 0; return { at: p + 8 + x, n: n - x }; } p += 8 + n + (n & 1); } return null; }
    if (t.slice(4, 8) !== "ftyp") return null; let p = 0, m = null; while (p + 8 < f.size) { const h = await cut(f, p, p + 16), v = V(h); let n = v.getUint32(0); if (n === 1) n = Number(v.getBigUint64(8)); if (!n || n < 8) break; if (S(h, 4, 4) === "meta") { m = { at: p, b: await cut(f, p, p + n) }; break; } p += n; } if (!m) return null;
    const all = items(m.b), x = all && all.list.find(i => i.kind === "Exif"); if (!x || !x.ext.length || x.way > 1) return null; const a = (x.way ? m.at + all.dat.a + all.dat.h : 0) + x.base + x.ext[0].at, h = await cut(f, a, a + 4), skip = 4 + V(h).getUint32(0); return { at: a + skip, n: x.ext[0].n - skip };
  }
  const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
  /** One table in the block: tag -> { type, n, at: where its value is, e: where its line is }. */
  function table(b, v, le, p) { const o = new Map(); if (!p || p + 2 > b.length) return o; const n = v.getUint16(p, le); for (let i = 0; i < n && p + 14 + i * 12 <= b.length; i++) { const e = p + 2 + i * 12, type = v.getUint16(e + 2, le), c = v.getUint32(e + 4, le), s = (SIZE[type] || 1) * c, at = s > 4 ? v.getUint32(e + 8, le) : e + 8; if (at + s <= b.length) o.set(v.getUint16(e, le), { type, n: c, at, s, e }); } o.at = p; o.n = n; return o; }
  function parts(b) { const v = V(b), le = b[0] === 73, one = table(b, v, le, v.getUint32(4, le)), sub = t => { const x = one.get(t); return x ? table(b, v, le, v.getUint32(x.e + 8, le)) : new Map(); }; return { v, le, one, exif: sub(0x8769), gps: sub(0x8825) }; }
  /** { date: "2026:07:04 18:30:00", ... , gps } of a photo, or null if it says nothing. */
  async function read(f) {
    try {
      const w = await find(f); if (!w) return null; const b = await cut(f, w.at, w.at + w.n); if (!isTiff(b)) return null; const { v, le, one, exif, gps } = parts(b), say = x => x && x.type === 2 ? S(b, x.at, x.n).replace(/\0[^]*$/, "").trim() : "", when = s => /^\d{4}:\d\d:\d\d \d\d:\d\d:\d\d$/.test(s) && !s.startsWith("0000") ? s : "";
      const m = { date: when(say(exif.get(0x9003))) || when(say(exif.get(0x9004))) || when(say(one.get(0x0132))), zone: say(exif.get(0x9011)) || say(exif.get(0x9010)), part: say(exif.get(0x9291)), make: say(one.get(0x010f)), model: say(one.get(0x0110)), gps: null };
      if (gps.has(2) && gps.has(4)) { m.gps = []; for (const [tag, x] of gps) { if (!SIZE[x.type] || x.s > 400) continue; const o = new Uint8Array(x.s), u = V(o), z = SIZE[x.type] === 8 ? 4 : SIZE[x.type]; for (let i = 0; i < x.s; i += z) z === 1 ? o[i] = b[x.at + i] : z === 2 ? u.setUint16(i, v.getUint16(x.at + i, le), true) : u.setUint32(i, v.getUint32(x.at + i, le), true); m.gps.push([tag, x.type, x.n, o]); } }
      return m.date || m.make || m.model || m.gps ? m : null;
    } catch (e) { console.info("no details", e); return null; }
  }
  /** A new block with just those. */
  function block(m, place) {
    const str = s => [2, s.length + 1, asc(s.replace(/[^\x20-\x7e]/g, "?") + "\0")], long = n => { const b = new Uint8Array(4); V(b).setUint32(0, n, true); return [4, 1, b]; }, short = n => [3, 1, new Uint8Array([n, 0])];
    const ex = [[0x9000, 7, 4, asc("0232")]]; if (m.date) { ex.push([0x9003, ...str(m.date)], [0x9004, ...str(m.date)]); if (m.zone) ex.push([0x9010, ...str(m.zone)], [0x9011, ...str(m.zone)]); if (m.part) ex.push([0x9291, ...str(m.part)]); }
    const gps = place && m.gps, top = p => [...(m.make ? [[0x010f, ...str(m.make)]] : []), ...(m.model ? [[0x0110, ...str(m.model)]] : []), [0x0112, ...short(1)], ...(m.date ? [[0x0132, ...str(m.date)]] : []), [0x8769, ...long(p[0])], ...(gps ? [[0x8825, ...long(p[1])]] : [])];
    const lay = (l, at) => { const head = new Uint8Array(6 + l.length * 12), v = V(head), more = []; let p = at + head.length; v.setUint16(0, l.length, true); l.sort((a, b) => a[0] - b[0]).forEach(([t, ty, n, d], i) => { const e = 2 + i * 12; v.setUint16(e, t, true); v.setUint16(e + 2, ty, true); v.setUint32(e + 4, n, true); if (d.length <= 4) head.set(d, e + 8); else { v.setUint32(e + 8, p, true); const x = d.length & 1 ? join(d, new Uint8Array(1)) : d; more.push(x); p += x.length; } }); return join(head, ...more); };
    const a = 8 + lay(top([0, 0]), 8).length, e = lay(ex, a), g = a + e.length; return join(new Uint8Array([73, 73, 42, 0, 8, 0, 0, 0]), lay(top([a, g]), 8), e, gps ? lay(m.gps, g) : new Uint8Array());
  }
  const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; }), crc = b => { let c = ~0; for (const x of b) c = TABLE[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; }, be = (n, s = 4) => { const b = new Uint8Array(s); for (let i = s; i--;) { b[i] = n & 255; n = Math.floor(n / 256); } return b; };
  /** The block put into a new HEIC: one more item, described where the others are, with its bytes at the very end. */
  function intoHeic(b, x) {
    const v = V(b), top = boxes(v, 0, b.length), mt = top.find(k => k.t === "meta"); if (!mt || mt.h !== 8) return null; const m = b.slice(mt.a, mt.b), q = items(m), main = boxes(V(m), 12, m.length).find(k => k.t === "pitm"); if (!q || !main || q.sizes.offset !== 4 && q.sizes.offset !== 8 || q.ver > 1) return null; const mv = V(m), id = Math.max(...q.list.map(i => i.id)) + 1, pv = mv.getUint8(main.a + 8), first = pv ? mv.getUint32(main.a + 12) : mv.getUint16(main.a + 12); if (id > 65535 || first > 65535 || mv.getUint8(q.inf.a + 8)) return null;
    const infe = join(be(21), asc("infe"), be(2, 1), be(1, 3), be(id, 2), be(0, 2), asc("Exif"), be(0, 1)), line = join(be(id, 2), q.ver ? be(0, 2) : new Uint8Array(), be(0, 2), be(0, q.sizes.base), be(1, 2), new Uint8Array(q.ver ? b[mt.a + q.loc.a + 13] & 15 : 0), be(0, q.sizes.offset), be(0, m[q.loc.a + 12] & 15)), ref = join(be(14), asc("cdsc"), be(id, 2), be(1, 2), be(first, 2)), old = q.k.find(k => k.t === "iref");
    if (old && mv.getUint8(old.a + 8)) return null; const grow = infe.length + line.length + (old ? ref.length : ref.length + 12), data = join(be(6), asc("Exif\0\0"), x), end = b.length + grow + 8;
    // the others lie further on now: by as much as was put in front of them
    for (const i of q.list) if (!i.way) { if (i.base) { if (i.base >= mt.b) m.set(be(i.base + grow, q.sizes.base), i.at); } else for (const e of i.ext) if (e.at >= mt.b) m.set(be(e.at + grow, q.sizes.offset), e.o); }
    const put = join(line.subarray(0, line.length - q.sizes.offset - (m[q.loc.a + 12] & 15)), be(end, q.sizes.offset), be(data.length, m[q.loc.a + 12] & 15)), out = [m.slice(0, 12)];
    for (const k of q.k) { const c = m.slice(k.a, k.b); if (k === q.inf) { const n = V(c).getUint16(12); c.set(be(n + 1, 2), 12); c.set(be(c.length + infe.length), 0); out.push(c, infe); } else if (k === q.loc) { const n = V(c).getUint16(14); c.set(be(n + 1, 2), 14); c.set(be(c.length + put.length), 0); out.push(c, put); } else if (k === old) { c.set(be(c.length + ref.length), 0); out.push(c, ref); } else out.push(c); }
    if (!old) out.push(be(ref.length + 12), asc("iref"), be(0), ref); const n = join(...out); n.set(be(n.length), 0); return n.length === m.length + grow ? join(b.subarray(0, mt.a), n, b.subarray(mt.b), be(data.length + 8), asc("mdat"), data) : null;
  }
  /** A picture that was just made, with the details in it. If they can't go in, the picture as it was. */
  async function write(blob, m, place) {
    if (!m || !(m.date || m.make || m.model || place && m.gps)) return blob; const x = block(m, place), h = await cut(blob, 0, 40), t = S(h, 0, 16), as = (...l) => new Blob(l, { type: blob.type });
    try {
      if (h[0] === 255 && h[1] === 216) return as(h.subarray(0, 2), new Uint8Array([255, 225]), be(x.length + 8, 2), asc("Exif\0\0"), x, blob.slice(2));
      if (t.startsWith("\x89PNG")) { const c = join(asc("eXIf"), x); return as(h.subarray(0, 33), be(x.length), c, be(crc(c)), blob.slice(33)); }
      if (t.startsWith("RIFF")) {
        const v = V(h), kind = S(h, 12, 4), pad = x.length & 1, le = (n, s) => be(n, s).reverse(); let head = null, rest = blob.slice(12);
        if (kind === "VP8X") { head = h.slice(12, 30); head[8] |= 8; rest = blob.slice(30); } else { const lossy = kind === "VP8 ", n = v.getUint32(21, true), w = lossy ? v.getUint16(26, true) & 16383 : (n & 16383) + 1, y = lossy ? v.getUint16(28, true) & 16383 : (n >>> 14 & 16383) + 1; head = join(asc("VP8X"), le(10, 4), new Uint8Array([8 | (!lossy && n >>> 28 & 1 ? 16 : 0), 0, 0, 0]), le(w - 1, 3), le(y - 1, 3)); }
        const size = 4 + head.length + rest.size + 8 + x.length + pad; return as(asc("RIFF"), le(size, 4), asc("WEBP"), head, rest, asc("EXIF"), le(x.length, 4), x, new Uint8Array(pad));
      }
      if (t.slice(4, 8) === "ftyp") { const n = intoHeic(await cut(blob, 0, blob.size), x); if (n) return as(n); }
    } catch (e) { console.info("details left out", e); } return blob;
  }
  /** The same photo, the picture untouched, without the place: those bytes are blanked where they are. */
  async function noPlace(f) {
    const w = await find(f); if (!w) return f; const b = await cut(f, w.at, w.at + w.n); if (!isTiff(b)) return f; const { one, gps } = parts(b), x = one.get(0x8825); if (!x || !gps.n) return f;
    for (const [, g] of gps) b.fill(0, g.at, g.at + g.s); b.fill(0, gps.at, Math.min(b.length, gps.at + 2 + gps.n * 12)); let out = [f.slice(0, w.at), b, f.slice(w.at + w.n)]; if (w.png != null) out = [f.slice(0, w.at), b, be(crc(join(asc("eXIf"), b))), f.slice(w.at + w.n + 4)];
    let r = new Blob(out, { type: f.type }); const h = await cut(r, 0, 400000); if (h[0] === 255) { let hit = false; const v = V(h); for (let p = 2; p + 4 < h.length && h[p] === 255 && h[p + 1] !== 218;) { const n = v.getUint16(p + 2); if (h[p + 1] === 225 && S(h, p + 4, 28) === "http://ns.adobe.com/xap/1.0/") { const a = p + 33, z = Math.min(h.length, p + 2 + n), s = new TextDecoder("latin1").decode(h.subarray(a, z)), l = [...s.matchAll(/exif:GPS\w+="[^"]*"|<exif:GPS(\w+)>[^<]*<\/exif:GPS\1>/g)]; for (const y of l) { hit = true; h.fill(32, a + y.index, a + y.index + y[0].length); } } p += n + 2; } if (hit) r = new Blob([h, r.slice(h.length)], { type: f.type }); } return r;
  }
  return { read, write, noPlace };
})();
