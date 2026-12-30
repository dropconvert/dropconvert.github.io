// Opening ZIP, RAR, 7Z, TAR and GZ, and making ZIPs, off to the side so the page never freezes. ZIPs are our own code (the browser does the
// squeezing), locked ones too; they're read from the file bit by bit, never loaded whole. libarchive does the rest, and only loads when it's needed.
"use strict";
class Say extends Error {}
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), CRC = Uint32Array.from(TABLE);
const crc = (c, b) => { for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return c; };
const bytesOf = async (f, a, b) => new Uint8Array(await f.slice(a, b).arrayBuffer()), view = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
const same = (b, ...v) => v.every((x, i) => b[i] === x);

// ---------- names
const OLD = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■\u00a0";
const text = (b, utf) => { try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { return utf ? new TextDecoder().decode(b) : [...b].map(c => c < 128 ? String.fromCharCode(c) : OLD[c - 128]).join(""); } };
/** A path that can only end up inside the folder it's saved in, with names every system takes. */
const safe = n => n.replace(/\\/g, "/").split("/").map(p => p.replace(/[:*?"<>|\u0000-\u001f]/g, "_").replace(/^\s+|[\s.]+$/g, "").replace(/^(con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i, "_$1").slice(0, 180)).filter(Boolean).join("/");
const junk = n => /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$)/i.test(n);

// ---------- ZIP, in
async function zipList(f) {
  const n = f.size, tail = await bytesOf(f, Math.max(0, n - 66000), n), v = view(tail); let e = tail.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Say("arcbad");
  const base = n - tail.length, big = (d, p) => Number(d.getBigUint64(p, true)); let count = v.getUint16(e + 10, true), size = v.getUint32(e + 12, true), at = v.getUint32(e + 16, true), end = base + e;
  if ((count === 65535 || at === 0xffffffff || size === 0xffffffff) && e >= 20 && v.getUint32(e - 20, true) === 0x07064b50) { const d = view(await bytesOf(f, big(v, e - 12), big(v, e - 12) + 56)); if (d.byteLength < 56 || d.getUint32(0, true) !== 0x06064b50) throw new Say("arcbad"); end = big(v, e - 12); count = big(d, 32); size = big(d, 40); at = big(d, 48); }
  const more = end - size - at, dir = await bytesOf(f, at + more, at + more + size), d = view(dir), out = []; if (more < 0) throw new Say("arcbad"); // (more: a program stuck on the front, as in a file that unzips itself)
  for (let p = 0, i = 0; i < count && p + 46 <= dir.length; i++) {
    if (d.getUint32(p, true) !== 0x02014b50) throw new Say("arcbad"); const flags = d.getUint16(p + 8, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true);
    const x = { i, how: d.getUint16(p + 10, true), time: d.getUint16(p + 12, true), crc: d.getUint32(p + 16, true), packed: d.getUint32(p + 20, true), size: d.getUint32(p + 24, true), at: d.getUint32(p + 42, true), flags, locked: !!(flags & 1) }; let name = text(dir.subarray(p + 46, p + 46 + nl), flags & 2048);
    for (let q = p + 46 + nl, z = q + xl; q + 4 <= z;) { const id = d.getUint16(q, true), l = d.getUint16(q + 2, true); let r = q + 4; if (r + l > z) break;
      if (id === 1) { for (const k of ["size", "packed", "at"]) if (x[k] === 0xffffffff && r + 8 <= q + 4 + l) { x[k] = big(d, r); r += 8; } } else if (id === 0x7075 && l > 5) name = text(dir.subarray(r + 5, r + l), true); else if (id === 0x9901 && l >= 7) { x.aes = dir[r + 4]; x.ae = d.getUint16(r, true); x.how = d.getUint16(r + 5, true); } q += 4 + l; }
    x.at += more; x.name = name; x.dir = /[\\/]$/.test(name); out.push(x); p += 46 + nl + xl + cl;
  }
  return out;
}
const chunks = async (stream, got) => { const r = stream.getReader(); for (let x; !(x = await r.read()).done;) got(x.value); };
/** One file out of a ZIP, checked against the sum it was packed with. */
async function zipTake(f, x, pw) {
  const h = view(await bytesOf(f, x.at, x.at + 30)); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Say("arcbad"); const a = x.at + 30 + h.getUint16(26, true) + h.getUint16(28, true); let body = f.slice(a, a + x.packed);
  if (x.locked) body = new Blob([await (x.aes ? unAES : unOld)(new Uint8Array(await body.arrayBuffer()), x, pw)]); if (x.how !== 0 && x.how !== 8) throw new Say("how");
  const parts = []; let c = ~0, n = 0; try { await chunks(x.how ? body.stream().pipeThrough(new DecompressionStream("deflate-raw")) : body.stream(), b => { c = crc(c, b); n += b.length; if (n > x.size + 65536) throw 0; parts.push(b.length > 65536 ? new Blob([b]) : b); }); } catch (e) { throw new Say("arcbad"); }
  if (n !== x.size || !(x.aes && x.ae === 2) && (~c >>> 0) !== x.crc) throw new Say("arcbad"); return new Blob(parts);
}

// ---------- locked ZIPs: the old way, and AES
function keysOf(pw) { const k = [0x12345678, 0x23456789, 0x34567890]; for (const b of pw) turn(k, b); return k; }
function turn(k, b) { k[0] = CRC[(k[0] ^ b) & 255] ^ k[0] >>> 8; k[1] = Math.imul(k[1] + (k[0] & 255), 134775813) + 1 >>> 0; k[2] = CRC[(k[2] ^ k[1] >>> 24) & 255] ^ k[2] >>> 8; }
function unOld(b, x, pw) { const k = keysOf(new TextEncoder().encode(pw)), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) { const t = k[2] | 2, p = b[i] ^ (Math.imul(t, t ^ 1) >>> 8 & 255); o[i] = p; turn(k, p); if (i === 11 && p !== (x.flags & 8 ? x.time >>> 8 : x.crc >>> 24)) throw new Say("locked"); } return o.subarray(12); }
const BOX = (() => { const s = new Uint8Array(256); let p = 1, q = 1; do { p = p ^ p << 1 ^ (p & 128 ? 0x11b : 0); p &= 255; q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9; const r = q ^ (q << 1 | q >> 7) ^ (q << 2 | q >> 6) ^ (q << 3 | q >> 5) ^ (q << 4 | q >> 4); s[p] = (r ^ 0x63) & 255; } while (p !== 1); s[0] = 0x63; return s; })();
const MIX = [0, 8, 16, 24].map(r => Uint32Array.from(BOX, s => { const d = s << 1 ^ (s & 128 ? 0x11b : 0), w = (d << 24 | s << 16 | s << 8 | s ^ d) >>> 0; return r ? (w >>> r | w << 32 - r) >>> 0 : w; }));
function schedule(key) { const n = key.length / 4, R = n + 6, w = new Uint32Array(4 * (R + 1)), v = view(key), sub = t => BOX[t >>> 24] << 24 | BOX[t >>> 16 & 255] << 16 | BOX[t >>> 8 & 255] << 8 | BOX[t & 255]; let rc = 1; for (let i = 0; i < w.length; i++) { if (i < n) { w[i] = v.getUint32(i * 4); continue; } let t = w[i - 1]; if (i % n === 0) { t = sub(t << 8 | t >>> 24) ^ rc << 24; rc = rc << 1 ^ (rc & 128 ? 0x11b : 0); } else if (n > 6 && i % n === 4) t = sub(t); w[i] = w[i - n] ^ t; } return w; }
/** AES the way ZIPs use it: a counter that runs the other way round from the browser's own. */
function counter(b, key) {
  const w = schedule(key), R = w.length / 4 - 1, [A, B, C, D] = MIX, o = new Uint8Array(b.length), S = BOX; let n = 0;
  for (let i = 0; i < b.length; i += 16) {
    n++; let a = ((n & 255) << 24 | (n >>> 8 & 255) << 16 | (n >>> 16 & 255) << 8 | n >>> 24) ^ w[0], c = w[1], d = w[2], e = w[3], k = 4;
    for (let r = 1; r < R; r++, k += 4) { const p = A[a >>> 24] ^ B[c >>> 16 & 255] ^ C[d >>> 8 & 255] ^ D[e & 255] ^ w[k], q = A[c >>> 24] ^ B[d >>> 16 & 255] ^ C[e >>> 8 & 255] ^ D[a & 255] ^ w[k + 1], s = A[d >>> 24] ^ B[e >>> 16 & 255] ^ C[a >>> 8 & 255] ^ D[c & 255] ^ w[k + 2], t = A[e >>> 24] ^ B[a >>> 16 & 255] ^ C[c >>> 8 & 255] ^ D[d & 255] ^ w[k + 3]; a = p; c = q; d = s; e = t; }
    const L = [a, c, d, e]; for (let j = 0; j < 4; j++) { const x = (S[L[j] >>> 24] << 24 | S[L[j + 1 & 3] >>> 16 & 255] << 16 | S[L[j + 2 & 3] >>> 8 & 255] << 8 | S[L[j + 3 & 3] & 255]) ^ w[k + j], z = i + j * 4; o[z] = b[z] ^ x >>> 24; o[z + 1] = b[z + 1] ^ x >>> 16; o[z + 2] = b[z + 2] ^ x >>> 8; o[z + 3] = b[z + 3] ^ x; }
  }
  return o;
}
async function unAES(b, x, pw) {
  const n = 8 + x.aes * 8, salt = n / 2, k = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-1", salt: b.subarray(0, salt), iterations: 1000 }, await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]), (2 * n + 2) * 8));
  if (k[2 * n] !== b[salt] || k[2 * n + 1] !== b[salt + 1]) throw new Say("locked"); const body = b.subarray(salt + 2, b.length - 10), mac = new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", k.subarray(n, 2 * n), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]), body));
  if (!same(b.subarray(b.length - 10), ...mac.subarray(0, 10))) throw new Say("arcbad"); return counter(body, k.subarray(0, n));
}

// ---------- everything else, through libarchive
let lib = null;
const loaded = () => lib ||= (async () => {
  try { if (!self.libarchive) importScripts("lib/libarchive.js"); const M = await self.libarchive({ locateFile: f => "lib/" + f, print() {}, printErr() {} }), c = (n, r, a) => M.cwrap("archive_" + n, r, a), N = "number";
    new Int32Array(M.HEAPU8.buffer)[223432 >> 2] = 223432; // (without this, letters like é and 日 come out as *. It's right for exactly this lib/libarchive.wasm: look for the place anew if that ever changes, zip_test tells)
    return { M, open: c("read_new_memory", N, [N, N, "string"]), next: c("read_next_entry", N, [N]), name: c("entry_pathname_utf8", "string", [N]), size: c("entry_size", N, [N]), locked: c("entry_is_encrypted", N, [N]), type: c("entry_filetype", N, [N]), read: c("read_data", N, [N, N, N]), why: c("error_string", "string", [N]), free: c("read_free", N, [N]) };
  } catch (e) { lib = null; throw new Say("arcload"); } })();
/** Goes through the file from front to back. each(entry, take): take() gives what's in it. */
async function walk(f, each) {
  const L = await loaded(), M = L.M; let q = 0, a = 0; try { q = M._malloc(f.size); if (!q) throw 0; for (let p = 0; p < f.size; p += 16e6) M.HEAPU8.set(await bytesOf(f, p, p + 16e6), q + p); } catch (e) { if (q) M._free(q); throw new Say("arcbig"); }
  const say = () => /crypt|passphrase/i.test(L.why(a) || "") ? "arclocked" : "arcbad", buf = M._malloc(1 << 20);
  try {
    a = L.open(q, f.size, null); if (!a) throw new Say("arcbad"); let i = 0;
    for (let e; (e = L.next(a)); i++) { const x = { i, name: L.name(e) || "", size: L.size(e), dir: L.type(e) === 0x4000, plain: L.type(e) === 0x8000, locked: !!L.locked(e) };
      const take = () => { const parts = []; for (let n; (n = L.read(a, buf, 1 << 20)) !== 0;) { if (n < 0) throw new Say(say()); parts.push(new Blob([M.HEAPU8.slice(buf, buf + n)])); } return new Blob(parts); }; if (await each(x, take) === false) return; }
    if (!i) throw new Say(say());
  } finally { if (a) L.free(a); M._free(buf); M._free(q); }
}

// ---------- ZIP, out
const DONE = /\.(jpe?g|png|gif|webp|heic|heif|avif|mp4|mov|m4[av]|webm|mkv|mp3|ogg|zip|rar|7z|gz|docx|xlsx|pptx|epub|apk)$/i; // (squeezed already)
async function makeZip(files, step) {
  const parts = [], list = [], total = files.reduce((n, f) => n + f.file.size, 0) || 1; let at = 0, seen = 0; if (total > 4.2e9 || files.length > 65000) throw new Say("zipbig");
  for (const { name, file } of files) {
    const say = () => step(seen / total), nm = new TextEncoder().encode(name), t = new Date(file.lastModified || Date.now()), y = Math.max(1980, Math.min(2107, t.getFullYear())); let c = ~0, body = file, how = 0;
    const count = new TransformStream({ transform(b, k) { c = crc(c, b); seen += b.length; say(); k.enqueue(b); } }), run = file.stream().pipeThrough(count);
    try { if (!DONE.test(name) && self.CompressionStream && file.size > 60) { const out = []; await chunks(run.pipeThrough(new CompressionStream("deflate-raw")), b => out.push(b)); const z = new Blob(out); if (z.size < file.size) { body = z; how = 8; } } else await chunks(run, () => 0); }
    catch (e) { if (e instanceof TypeError && !seen) { c = ~0; await chunks(file.stream(), b => { c = crc(c, b); seen += b.length; say(); }); } else throw new Say("arcread"); }
    const n = nm.length, h = new Uint8Array(46 + n), v = view(h); v.setUint32(0, 0x02014b50, true); v.setUint16(4, 20, true); v.setUint16(6, 20, true); v.setUint16(8, 0x800, true); v.setUint16(10, how, true); v.setUint16(12, t.getHours() << 11 | t.getMinutes() << 5 | t.getSeconds() >> 1, true); v.setUint16(14, y - 1980 << 9 | t.getMonth() + 1 << 5 | t.getDate(), true); v.setUint32(16, ~c >>> 0, true); v.setUint32(20, body.size, true); v.setUint32(24, file.size, true); v.setUint16(28, n, true); v.setUint32(42, at, true); h.set(nm, 46);
    const l = new Uint8Array(30 + n); view(l).setUint32(0, 0x04034b50, true); l.set(h.subarray(6, 32), 4); view(l).setUint16(28, 0, true); l.set(nm, 30); parts.push(l, body); list.push(h); at += l.length + body.size;
  }
  const size = list.reduce((n, h) => n + h.length, 0), e = new Uint8Array(22), v = view(e); if (at + size > 4294967000) throw new Say("zipbig"); v.setUint32(0, 0x06054b50, true); v.setUint16(8, list.length, true); v.setUint16(10, list.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); return new Blob([...parts, ...list, e], { type: "application/zip" });
}

// ---------- what the page asks for
let now = null;
const DO = {
  /** Looks inside: { files: [{ i, path, size }] }. A locked ZIP says "locked" until the password is right. */
  async open({ file, pw }) {
    const b = await bytesOf(file, 0, 300); let f = file, kind = same(b, 80, 75) ? "zip" : "lib", list = [];
    if (same(b, 31, 139)) { let g; try { g = await new Response(file.stream().pipeThrough(new DecompressionStream("gzip"))).blob(); } catch (e) { throw new Say("arcbad"); } f = g; if (text((await bytesOf(g, 257, 262)), 0) !== "ustar") { now = { one: g }; return { files: [{ i: 0, path: safe(file.name.replace(/\.gz$/i, "")) || "File", size: g.size }] }; } }
    if (kind === "zip") { list = await zipList(f); const l = list.filter(x => x.locked && !x.dir).sort((p, q) => p.packed - q.packed)[0]; if (l) { if (pw == null) throw new Say("locked"); try { await zipTake(f, l, pw); } catch (e) { if (l.aes && e.message !== "locked" || e.message === "how") { /* the password was right */ } else throw new Say("locked"); } } }
    else await walk(f, x => { if (x.locked) throw new Say("arclocked"); list.push(x); });
    now = { f, kind, list, pw }; const files = list.filter(x => !x.dir && (x.plain ?? true) && !junk(x.name)).map(x => ({ i: x.i, path: safe(x.name) || "File", size: x.size })); if (!files.length) throw new Say("arcempty"); return { files };
  },
  /** The ones asked for: { got: [[i, blob]], bad: how many were damaged } */
  async take({ want }, step) {
    if (now.one) return { got: [[0, now.one]], bad: 0 }; const got = [], todo = new Set(want), all = want.length; let bad = 0; const did = () => step((got.length + bad) / all);
    if (now.kind === "zip") for (const x of now.list) { if (!todo.has(x.i)) continue; try { got.push([x.i, await zipTake(now.f, x, now.pw)]); todo.delete(x.i); did(); } catch (e) { if (e.message !== "how" || x.locked) { bad++; todo.delete(x.i); did(); } } } // (what's packed some rarer way is left for the library)
    if (todo.size) { const byName = now.kind === "zip" && new Set(now.list.filter(x => todo.has(x.i)).map(x => x.name)); try { await walk(now.f, (x, take) => { const i = byName ? byName.has(x.name) ? now.list.find(y => y.name === x.name && todo.has(y.i))?.i : null : todo.has(x.i) ? x.i : null; if (i == null) return; const b = take(); got.push([i, b]); todo.delete(i); did(); if (!todo.size) return false; }); } catch (e) { if (e.message === "arcload" || e.message === "arcbig") throw e; } bad += todo.size; }
    if (!got.length) throw new Say("arcbad"); return { got, bad };
  },
  async zip({ files }, step) { return await makeZip(files, step); },
};
let line = Promise.resolve();
onmessage = ({ data: { n, op, a } }) => { line = line.then(async () => { let last = 0; try { postMessage({ n, r: await DO[op](a, p => { const t = Date.now(); if (t - last > 60) { last = t; postMessage({ n, p }); } }) }); } catch (e) { console.warn(op, e); postMessage({ n, e: e instanceof Say ? e.message : "arcread" }); } }); };
