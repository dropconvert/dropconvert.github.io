// The PDF work, off to the side so the page never freezes. MuPDF does it, on this device: nothing is sent anywhere.
import * as mupdf from "./lib/mupdf.js";
import { append } from "./merge.js";
const docs = new Map(); let next = 1;
const RGB = mupdf.ColorSpace.DeviceRGB, SAVE = "garbage=deduplicate,compress";
class Say extends Error {} // (words meant for the person, not a fault)

function open(bytes, pw) {
  let d;
  try { d = mupdf.Document.openDocument(bytes, "application/pdf"); } catch (e) { throw new Say("damaged"); }
  if (!d.isPDF()) { d.destroy(); throw new Say("damaged"); } // (MuPDF would take a photo too)
  if (d.needsPassword() && !(pw != null && d.authenticatePassword(pw))) { d.destroy(); throw new Say("locked"); }
  let n = 0; try { n = d.countPages(); } catch (e) { /* none */ }
  if (!n) { d.destroy(); throw new Say("damaged"); }
  return d;
}
const fresh = id => { const k = docs.get(id); return open(k.bytes, k.pw); }; // a copy to change; the listed one stays as it was
function save(d, opt = "") { const b = d.saveToBuffer(SAVE + opt), out = b.asUint8Array().slice(); b.destroy(); d.destroy(); return out; }
function size(d, i) { const p = d.loadPage(i), [x0, y0, x1, y1] = p.getBounds(); p.destroy(); return [x1 - x0, y1 - y0]; }
/** A page as a picture. At most `most` pixels, so a poster can't use up the phone's memory. */
function draw(d, i, z, type, most = 40e6) {
  const p = d.loadPage(i), [x0, y0, x1, y1] = p.getBounds(), w = x1 - x0, h = y1 - y0;
  z = Math.min(z, Math.sqrt(most / (w * h)));
  const m = p.toPixmap([z, 0, 0, z, 0, 0], RGB, false, true), out = { w: m.getWidth(), h: m.getHeight() };
  if (type === "png") m.setResolution(Math.round(72 * z), Math.round(72 * z));
  out.bytes = (type === "png" ? m.asPNG() : m.asJPEG(type === "thumb" ? 80 : 92)).slice(); m.destroy(); p.destroy();
  return out;
}
const num = v => +v.toFixed(3);
/** Adds drawing on top of a page. The page's own is wrapped up first, so it can't move or hide it. */
function stamp(d, o, s) {
  const old = o.get("Contents"), all = d.newArray(); all.push(d.addStream("q\n", {}));
  if (old && old.isArray()) for (let k = 0; k < old.length; k++) all.push(old.get(k)); else if (old && !old.isNull()) all.push(old);
  all.push(d.addStream(s, {})); o.put("Contents", all);
}
/** A page's number in the middle of its foot, upright however the page is turned. By design as in the Windows app: just
 *  the number on plain paper, on a small white pill where the page is busy. */
function number(d, i, font, ref) {
  const p = d.loadPage(i), [bx, by, x1, y1] = p.getBounds(), o = p.getObject(), back = mupdf.Matrix.invert(p.getTransform()), size = 10, t = String(i + 1), tw = [...t].reduce((n, c) => n + font.advanceGlyph(font.encodeCharacter(c.charCodeAt(0))), 0) * size, x = bx + (x1 - bx - tw) / 2, y = y1 - 26;
  const m = p.toPixmap([.5, 0, 0, .5, 0, 0], mupdf.ColorSpace.DeviceGray, false, true), px = m.getPixels(), w = m.getWidth(), h = m.getHeight(), row = m.getStride(), X = v => Math.max(0, Math.min(w, Math.round((v - bx) / 2))), Y = v => Math.max(0, Math.min(h, Math.round((v - by) / 2))); let dark = 0, all = 0;
  for (let b = Y(y - size - 5); b < Y(y + 7); b++) for (let a = X(x - 10); a < X(x + tw + 10); a++) { all++; if (px[b * row + a] < 235) dark++; } m.destroy();
  let s = "\nQ q " + back.map(v => +v.toFixed(6)).join(" ") + " cm\n";
  if (dark > all * .04) { const a = x - 8, b = y - size - 3, c = x + tw + 8, e = y + 5, r = Math.min(c - a, e - b) / 2, k = r * .4477, P = (...v) => v.map(num).join(" "); s += `1 g .82 G .6 w ${P(a + r, b)} m ${P(c - r, b)} l ${P(c - k, b, c, b + k, c, b + r)} c ${P(c, e - r)} l ${P(c, e - k, c - k, e, c - r, e)} c ${P(a + r, e)} l ${P(a + k, e, a, e - k, a, e - r)} c ${P(a, b + r)} l ${P(a, b + k, a + k, b, a + r, b)} c b\n`; }
  s += `BT .2 g /DcNum ${size} Tf 1 0 0 -1 ${num(x)} ${num(y)} Tm (${t}) Tj ET Q\n`;
  let res = o.getInheritable("Resources"); if (!res || res.isNull()) { o.put("Resources", d.newDictionary()); res = o.get("Resources"); } let f = res.get("Font"); if (!f || f.isNull()) { res.put("Font", d.newDictionary()); f = res.get("Font"); } f.put("DcNum", ref); stamp(d, o, s); p.destroy();
}
/** Where a photo goes on its page: some are stored on their side, with a tag saying how to turn them (o). */
const place = (o, x, y, w, h) => (o === 3 ? [-w, 0, 0, -h, x + w, y + h] : o === 6 ? [0, -h, w, 0, x, y + h] : o === 8 ? [0, h, -w, 0, x + w, y] : [w, 0, 0, h, x, y]).map(num).join(" ");

// ---------- forms and marks, for the viewer
const boxOf = (q, x, y) => { const X = [q[0], q[2], q[4], q[6]], Y = [q[1], q[3], q[5], q[7]], l = Math.min(...X), t = Math.min(...Y); return [l - x, t - y, Math.max(...X) - l, Math.max(...Y) - t]; };
const isOn = w => { const a = w.getObject().get("AS"); return !!a && a.isName() && a.asName() !== "Off"; };
/** A box on a form, or null for what can't be filled in here (a plain button, a place for a certificate, one that's locked). */
function fieldOf(w, n, bx, by) {
  const k = w.getFieldType(), [x0, y0, x1, y1] = w.getBounds(); if (!["checkbox", "radiobutton", "text", "combobox", "listbox"].includes(k) || w.isReadOnly()) return null;
  const f = { n, k, name: w.getName(), label: w.getLabel(), x: x0 - bx, y: y0 - by, w: x1 - x0, h: y1 - y0, v: k === "checkbox" || k === "radiobutton" ? isOn(w) : w.getValue() };
  if (k === "text") { f.lines = w.isMultiline(); f.secret = w.isPassword(); f.most = w.getMaxLen(); } if (k === "combobox" || k === "listbox") { f.say = w.getOptions(); f.options = w.getOptions(true); } return f;
}
/** What's switched off goes first: the one that's on in a group has the last word. */
function fillIn(d, set) {
  const by = new Map(); for (const [i, n, v] of [...set].sort((a, b) => (a[2] === true) - (b[2] === true))) by.has(i) ? by.get(i).push([n, v]) : by.set(i, [[n, v]]);
  for (const only of [false, true]) for (const [i, list] of by) {
    const p = d.loadPage(i), ws = p.getWidgets();
    for (const [n, v] of list) { if ((v === true) !== only) continue; const w = ws[n]; if (!w) continue;
      if (v === true || v === false) { if (isOn(w) !== v) { if (v || w.isCheckbox()) w.toggle(); else { const o = w.getObject(), up = o.get("Parent"); o.put("AS", d.newName("Off")); if (up && !up.isNull()) up.put("V", d.newName("Off")); } } }
      else if (w.isChoice()) w.setChoiceValue(v); else w.setTextValue(v);
      w.update(); }
    p.update(); p.destroy();
  }
}
const WIN = "\u20ac\0\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\0\u017d\0\0\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\0\u017e\u0178"; // (Windows' own letters, 0x80 to 0x9f)
const codes = t => [...t].map(c => { const n = c.codePointAt(0), k = WIN.indexOf(c); return (n < 256 ? n : k < 0 ? 63 : 128 + k).toString(16).padStart(2, "0"); }).join("");
/** From the page as seen with q quarter turns to the page as it is: [w, h] is its size as it is. */
const unturn = (q, w, h) => q === 1 ? [0, -1, 1, 0, 0, h] : q === 2 ? [-1, 0, 0, -1, w, h] : q === 3 ? [0, 1, -1, 0, w, 0] : [1, 0, 0, 1, 0, 0];
const mul = ([a, b, c, d, e, f], [A, B, C, D, E, F]) => [a * A + b * C, a * B + b * D, c * A + d * C, c * B + d * D, e * A + f * C + E, e * B + f * D + F];
function into(d, o, kind, name, ref) { let r = o.getInheritable("Resources"); if (!r || r.isNull()) { o.put("Resources", d.newDictionary()); r = o.get("Resources"); } let k = r.get(kind); if (!k || k.isNull()) { r.put(kind, d.newDictionary()); k = r.get(kind); } k.put(name, ref); }
/** Text, ticks and pen lines are drawn on the page; highlights and notes are real ones, that any PDF reader can open. As in the Windows app. */
function putMarks(d, i, marks, helv, turn, total) {
  const p = d.loadPage(i), [bx, by, x1, y1] = p.getBounds(), back = mupdf.Matrix.invert(p.getTransform()), o = p.getObject(), W = x1 - bx, H = y1 - by; let s = "", pics = 0;
  for (const m of marks) {
    const see = mul(unturn(m.t || 0, W, H), [1, 0, 0, 1, bx, by]), rgb = (m.rgb || [0, 0, 0]).map(num).join(" ");
    if (m.k === "hl") { const a = p.createAnnotation("Highlight"); a.setQuadPoints(m.boxes.map(([x, y, w, h]) => { x += bx; y += by; return [x, y, x + w, y, x, y + h, x + w, y + h]; })); a.setColor(m.rgb); a.update(); continue; }
    if (m.k === "note") { // (its icon stays upright by turning round its corner: on a turned page it has to start one icon away)
      const T = unturn(turn, W, H), k = ((total % 360) + 360) % 360, u = k === 90 || k === 180 ? -20 : 0, v = k > 90 ? -20 : 0, x = m.x + 10, y = m.y + 10, in_ = (c, lo, hi) => Math.max(lo + 10, Math.min(c, hi - 10));
      const X = in_(x * see[0] + y * see[2] + see[4], bx, x1) - 10 + u * T[0] + v * T[2], Y = in_(x * see[1] + y * see[3] + see[5], by, y1) - 10 + u * T[1] + v * T[3], n = p.createAnnotation("Text"); n.setRect([X, Y, X + 20, Y + 20]); n.setIcon("Note"); n.setContents(m.text); n.setColor([1, .84, .25]); n.update(); continue;
    }
    s += "q " + mul(see, back).map(v => +v.toFixed(6)).join(" ") + " cm 1 J 1 j\n";
    if (m.png) { const im = new mupdf.Image(new Uint8Array(m.png)), n = "DcIm" + i + "x" + pics++; into(d, o, "XObject", n, d.addImage(im)); im.destroy(); s += `${num(m.w)} 0 0 ${num(-m.h)} ${num(m.x)} ${num(m.y + m.h)} cm /${n} Do\n`; }
    else if (m.k === "text") { into(d, o, "Font", "DcText", helv()); s += `BT ${rgb} rg /DcText ${num(m.size)} Tf\n`; m.text.split("\n").forEach((l, k) => { if (l) s += `1 0 0 -1 ${num(m.x)} ${num(m.y + m.size * (.95 + 1.2 * k))} Tm <${codes(l)}> Tj\n`; }); s += "ET\n"; }
    else if (m.k === "tick") s += `${rgb} RG ${num(Math.max(1.2, m.h * .14))} w ` + [[.08, .55, "m"], [.38, .85, "l"], [.92, .12, "l"]].map(([u, v, c]) => `${num(m.x + u * m.w)} ${num(m.y + v * m.h)} ${c}`).join(" ") + " S\n";
    else { const z = m.w / m.sig.w; s += m.sig.fill ? rgb + " rg\n" : rgb + " RG " + num(m.sig.line * z) + " w\n"; for (const path of m.sig.paths) s += path.map(([k, ...v]) => v.map((n, j) => num((j % 2 ? m.y : m.x) + n * z)).join(" ") + " " + k).join(" ") + (m.sig.fill ? " h\n" : " S\n"); if (m.sig.fill) s += "f\n"; }
    s += "Q\n";
  }
  if (s) stamp(d, o, "\nQ " + s); p.update(); p.destroy();
}

const ops = {
  open({ bytes, pw }) { bytes = new Uint8Array(bytes); const d = open(bytes, pw), id = next++; docs.set(id, { bytes, pw, d }); return { id, pages: d.countPages(), locked: pw != null }; },
  close({ id }) { const k = docs.get(id); if (k) { k.d.destroy(); docs.delete(id); } },
  page({ id, i, px }) { const d = docs.get(id).d, [w, h] = size(d, i); return { ...draw(d, i, px / Math.max(w, h), "thumb"), pw: w, ph: h }; },

  photoStart() { const d = new mupdf.PDFDocument(), id = next++; docs.set(id, { d }); return id; },
  photoAdd({ id, bytes, o, paper }) {
    const d = docs.get(id).d; let im; try { im = new mupdf.Image(new Uint8Array(bytes)); } catch (e) { throw new Say("photo"); }
    let w = im.getWidth(), h = im.getHeight(); if (o === 6 || o === 8) [w, h] = [h, w];
    let W, H, m = 36;
    if (paper) { [W, H, m] = paper; if (w > h) [W, H] = [H, W]; } else { m = 0; const z = 792 / Math.max(w, h); W = w * z; H = h * z; }
    const z = Math.min((W - 2 * m) / w, (H - 2 * m) / h), iw = w * z, ih = h * z;
    const page = d.addPage([0, 0, W, H], 0, { XObject: { Im0: d.addImage(im) } }, `q ${place(o, (W - iw) / 2, (H - ih) / 2, iw, ih)} cm /Im0 Do Q`);
    d.insertPage(-1, page); im.destroy();
  },
  photoEnd({ id }) { const d = docs.get(id).d; docs.delete(id); return save(d); },

  /** The first PDF is the base; the others go in after it whole (merge.js). */
  merge({ ids }, step) {
    const out = fresh(ids[0]); let done = 0;
    for (const id of ids.slice(1)) { const src = fresh(id); append(out, src); src.destroy(); step(++done / ids.length); }
    return save(out, ",decrypt");
  },
  take({ id, pages }) { const d = fresh(id); d.rearrangePages(pages); return save(d); },
  /** A picture most browsers can't open (TIFF, JPEG 2000...), as a PNG. Of several pages, the first. */
  picture({ bytes }) { let im; try { im = new mupdf.Image(new Uint8Array(bytes)); } catch (e) { throw new Say("photo"); } let m = im.toPixmap(); const c = m.getColorSpace(); if (c && !c.isRGB() && !c.isGray()) { const q = m.convertToColorSpace(RGB, true); m.destroy(); m = q; } const out = m.asPNG().slice(); m.destroy(); im.destroy(); return out; },
  /** The same pages with smaller pictures, as the Windows app does it (shrink_images): the longest side at most `most`, JPEG at `q`.
   *  Words and lines stay as they are. A picture that wouldn't get smaller is left alone, and so is the file. */
  compress({ id, most, q }, step) {
    const k = docs.get(id), d = fresh(id), n = d.countObjects(), has = v => v && !v.isNull();
    for (let i = 1; i < n; i++) {
      if (i % 20 === 0) step(i / n); let im, m, dev;
      try {
        const o = d.newIndirect(i); if (!o.isStream() || String(o.get("Subtype")) !== "/Image" || has(o.get("ImageMask")) && o.get("ImageMask").asBoolean() || has(o.get("Mask")) || has(o.get("SMask")) && has(o.get("SMask", "Matte"))) continue;
        const raw = o.readRawStream(), was = raw.getLength(); raw.destroy(); im = d.loadImage(o); const w = im.getWidth(), h = im.getHeight(), z = Math.min(1, most / Math.max(w, h)), W = Math.max(1, Math.round(w * z)), H = Math.max(1, Math.round(h * z)); if (Math.max(w, h) < 600 && was < 1e5 || im.getBitsPerComponent() === 1) continue;
        const cs = im.getColorSpace(), gray = !!cs && cs.isGray(); m = new mupdf.Pixmap(gray ? mupdf.ColorSpace.DeviceGray : RGB, [0, 0, W, H], false); m.clear(255); dev = new mupdf.DrawDevice(mupdf.Matrix.identity, m); dev.fillImage(im, [W, 0, 0, H, 0, 0], 1); dev.close();
        const jpg = m.asJPEG(q).slice(); if (jpg.length >= was * .9) continue; o.writeRawStream(jpg);
        for (const x of ["DecodeParms", "Decode", "Intent"]) o.delete(x); o.put("Filter", d.newName("DCTDecode")); o.put("Width", W); o.put("Height", H); o.put("BitsPerComponent", 8); o.put("ColorSpace", d.newName(gray ? "DeviceGray" : "DeviceRGB"));
      } catch (e) { /* an odd one stays as it was */ } finally { for (const x of [dev, m, im]) if (x) x.destroy(); }
    }
    const out = save(d); return out.length < k.bytes.length * .98 ? { bytes: out } : { bytes: k.bytes.slice(), same: true };
  },
  /** Under so many bytes, with the best pictures that still fit: three tries find the right step. far: even the last one is too big. */
  fit({ id, limit }, step) {
    const was = docs.get(id).bytes; if (was.length <= limit) return { bytes: was.slice(), under: true };
    const STEPS = [[2600, 85], [2200, 80], [1800, 75], [1500, 70], [1250, 62], [1100, 55], [1000, 45]]; let lo = 0, hi = STEPS.length - 1, best = null, last = null, n = 0;
    while (lo <= hi) { const m = lo + hi >> 1, r = this.compress({ id, most: STEPS[m][0], q: STEPS[m][1] }, p => step(Math.min(1, (n + p) / 3))); n++; if (r.bytes.length <= limit) { best = r; hi = m - 1; } else { if (m === STEPS.length - 1) last = r; lo = m + 1; } }
    return best || { ...last, far: true };
  },
  /** Whether there are words to take out, going by a dozen pages from all through it. */
  hasWords({ id }) { const { d } = docs.get(id), n = d.countPages(), k = Math.min(n, 12); for (let i = 0; i < k; i++) { const p = d.loadPage(Math.floor(i * n / k)), t = p.toStructuredText(), s = t.asText(); t.destroy(); p.destroy(); if (/\S{2}\s*\S{2}/.test(s)) return true; } return false; },
  /** The words, page after page, as the Windows app writes them. empty: how many pages have none. */
  text({ id }, step) {
    const d = docs.get(id).d, n = d.countPages(), out = []; let empty = 0;
    for (let i = 0; i < n; i++) { const p = d.loadPage(i), t = p.toStructuredText("preserve-whitespace"), s = t.asText(); t.destroy(); p.destroy(); if (!s.trim()) empty++; out.push(s); step((i + 1) / n); }
    if (empty === n) throw new Say("notext"); return { text: out.join("\n\f"), empty };
  },
  /** With a password (AES-256), or without one. */
  lock({ id, pw }) { const q = pw && '"' + pw.replace(/"/g, '""') + '"'; return save(fresh(id), pw ? `,encrypt=aes-256,user-password=${q},owner-password=${q}` : ",decrypt"); }, // (in quotes, or a comma would end it)
  shot({ id, i, type, dpi }) { return draw(docs.get(id).d, i, dpi / 72, type); },

  // ---------- View/Edit PDF (view.js). Places are in the page as it's seen, in points, before any turn made in the viewer.
  sizes({ id }) { const d = docs.get(id).d, n = d.countPages(), out = []; for (let i = 0; i < n; i++) out.push(size(d, i)); return out; },
  fields({ id, i }) { const p = docs.get(id).d.loadPage(i), [bx, by] = p.getBounds(), out = p.getWidgets().map((w, n) => fieldOf(w, n, bx, by)).filter(Boolean); p.destroy(); return out; },
  /** Puts values into the copy that's looked at, so the page shows them as they'll be. set = [[page, which box, value]...] */
  fill({ id, set }) { fillIn(docs.get(id).d, set); },
  /** Every word on a page in reading order: [x, y, w, h, which line]. */
  words({ id, i }) {
    const p = docs.get(id).d.loadPage(i), t = p.toStructuredText("preserve-whitespace"), [x, y] = p.getBounds(), out = []; let line = -1, w = null; const end = () => { if (w) out.push([w[0] - x, w[1] - y, w[2] - w[0], w[3] - w[1], line].map(num)); w = null; };
    t.walk({ beginLine() { line++; }, endLine: end, onChar(c, _, __, ___, q) { if (!c.trim()) return end(); const [l, u, W, H] = boxOf(q, 0, 0); w = w ? [Math.min(w[0], l), Math.min(w[1], u), Math.max(w[2], l + W), Math.max(w[3], u + H)] : [l, u, l + W, u + H]; } }); t.destroy(); p.destroy(); return out;
  },
  find({ id, q }) {
    const d = docs.get(id).d, n = d.countPages(), out = []; let all = 0;
    for (let i = 0; i < n && all < 2000; i++) { const p = d.loadPage(i), [x, y] = p.getBounds(); for (const hit of p.search(q, "ignore-case")) { out.push({ i, boxes: hit.map(k => boxOf(k, x, y)) }); all++; } p.destroy(); } return out;
  },
  /** Everything done in the viewer, into a copy: pages = [[which, quarter turns] or [-1, turns, w, h] for a blank one]; marks on
   *  them (m.p: which of those pages); fills as in fill(); numbers at the foot of each. */
  /** Another PDF's pages at the end of this one; where they show is the viewer's to say. What it was before is kept: if they're all taken out again, nothing of that PDF stays behind. */
  join({ id, other }) {
    const k = docs.get(id), out = fresh(id), src = fresh(other), n = out.countPages(); try { append(out, src); } finally { src.destroy(); }
    const bytes = save(out), d = open(bytes, k.pw); k.was = [...k.was || [], { n, bytes: k.bytes }]; k.d.destroy(); k.bytes = bytes; k.d = d; return d.countPages();
  },
  edit({ id, pages, marks, fills, numbers }, step) {
    const k_ = docs.get(id), last = Math.max(-1, ...pages.map(p => p[0])), was = (k_.was || []).find(w => w.n > last), d = open(was ? was.bytes : k_.bytes, k_.pw), count = d.countPages(), font = new mupdf.Font("Helvetica"); let ref = null, at = count; const helv = () => ref || (ref = d.addSimpleFont(font));
    fillIn(d, fills.filter(f => f[0] < count)); const from = pages.map(([i, , w, h]) => { if (i >= 0) return i; d.insertPage(-1, d.addPage([0, 0, w, h], 0, d.newDictionary(), "")); return at++; });
    const turn = from.map((i, k) => { const r = d.findPage(i).getInheritable("Rotate"); return (((r && r.isNumber() ? r.asNumber() : 0) + pages[k][1] * 90) % 360 + 360) % 360; });
    pages.forEach(([, t], k) => { const m = marks.filter(m => m.p === k); if (m.length) putMarks(d, from[k], m, helv, t, turn[k]); step((k + 1) / pages.length * .8); });
    if (from.length !== at || from.some((i, k) => i !== k)) d.rearrangePages(from); pages.forEach((p, k) => { if (p[1]) d.findPage(k).put("Rotate", turn[k]); });
    if (numbers) pages.forEach((_, k) => number(d, k, font, helv())); return save(d);
  },
};
onmessage = ({ data: { n, op, a } }) => {
  try {
    const r = ops[op](a, p => postMessage({ n, p })), b = r instanceof Uint8Array ? r : r && r.bytes;
    postMessage({ n, r }, b ? [b.buffer] : []);
  } catch (e) { postMessage({ n, e: e instanceof Say ? e.message : "failed", why: String(e && e.message || e) }); }
};
postMessage({ ready: 1 });
