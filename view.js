// View/Edit PDF: read, search, fill in, sign and tidy a PDF. One tool, set out as in the Windows app on a computer; on a phone the
// tools are always at the bottom. What's added is kept as a list ("marks") and only goes into the PDF on Export (worker.js, edit).
//
// Places are in points, in the page as it was seen when the thing was put there: t is how many quarter turns the page had then. Each
// such view is a layer of its own over the page, turned along with it, so nothing has to be worked out again when a page turns.
"use strict";
const PENS = [["Black", [.07, .09, .15]], ["Blue", [.1, .25, .68]], ["Red", [.86, .15, .15]]], MARKERS = [["Yellow", [1, .88, .3]], ["Green", [.62, .92, .56]], ["Blue", [.56, .82, 1]], ["Pink", [1, .68, .84]]];
const inkCss = c => `rgb(${c.map(v => Math.round(v * 255))})`, pt = v => `calc(var(--z)*${+v.toFixed(2)}px)`, spot = (x, y, w, h) => `left:${pt(x)};top:${pt(y)};width:${pt(w)};height:${pt(h)}`;
/** A point of a W x H page, after q more quarter turns clockwise. */
const spin = (x, y, W, H, q) => { for (q = (q % 4 + 4) % 4; q; q--) { [x, y] = [H - y, x]; [W, H] = [H, W]; } return [x, y]; };
const FACE = "Helvetica, Arial, 'Liberation Sans', sans-serif", LATIN = /^[\n\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]*$/;
let ruler = null, pressing = false; for (const [k, v] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false]]) addEventListener(k, () => pressing = v, true);
/** How wide and high typed text is, in points. It's always measured at 16 pixels, as it's shown (view.css, .tx). */
function textSize(text, size) { ruler = ruler || el("canvas").getContext("2d"); ruler.font = "16px " + FACE; const l = text.split("\n"); return [(Math.max(8, ...l.map(s => ruler.measureText(s).width)) + 2) * size / 16, l.length * size * 1.2]; }
/** Letters the PDF's plain font doesn't have (Greek, Polish, Chinese...) go in as a sharp picture, drawn by this device: none is ever left out. */
async function textPicture(m) {
  const [w, h] = textSize(m.text, m.size), z = Math.min(6, 4000 / Math.max(w, h)), c = el("canvas", { width: Math.ceil(w * z), height: Math.ceil(h * z) }), g = c.getContext("2d"); g.scale(z * m.size / 16, z * m.size / 16); g.font = "16px " + FACE; g.fillStyle = inkCss(m.rgb);
  m.text.split("\n").forEach((l, i) => g.fillText(l, 0, 16 * (.95 + 1.2 * i))); const b = await new Promise(ok => c.toBlob(ok, "image/png")); return { png: await b.arrayBuffer(), w: c.width / z, h: c.height / z };
}
const KINDS = { text: ["Text", "text"], hl: ["Highlight", "marker"], note: ["Note", "note"], ink: ["Draw", "draw"], tick: ["Tick", "tick"], sign: ["Sign", "sign"] };
const HINTS = { text: "Tap where you want to type.", hl: "Drag over the words to highlight.", note: "Tap where the note should go.", ink: "Draw with your finger. Hold still at the end to make a shape neat.", tick: "Tap where the tick should go." };
const FIELD = 16; // (an iPhone zooms the whole page when smaller letters are typed: boxes are 16 pixels inside and shrunk to fit)

ICONS.rotate_all = ICONS.rotate + '<rect x="10" y="9.500" width="4" height="5" rx=".8" fill="currentColor"/>'; // (the same arrow, round a page)
const EDIT = {
  name: "View/Edit PDF", ic: "nav:View PDF", text: "Read, fill in, sign, tidy pages",
  start: () => ({ order: null, sel: new Set(), marks: [], fills: {}, nums: 0, blanks: {}, hist: [], fwd: [], tool: "", pen: 0, pal: 0, size: 13, line: 2, on: null, page: 0, zoom: 0, pages: false, find: null }),
  opts() { return el("div.note", { style: "margin:0" }, "Add text, highlights, notes, drawings and your signature, fill in forms, and move, turn, insert or delete pages."); },
  async take(files) {
    const s = this.s; if (s.doc && (await Promise.all(files.map(f => kindOf(f).catch(() => "")))).every((k, n) => k && k !== "pdf" && !/\.pdf$/i.test(files[n].name))) return this.insert(files); // (a photo dropped or pasted here can only be meant as a page)
    if (s.doc && !await this.mayLeave()) return; this.busy = true; if (!s.doc) this.draw(); const [d] = await openPDFs(files.slice(0, 1)); if (d) try { d.sizes = await work("sizes", { id: d.id }); } catch (e) { this.busy = false; await oops(e, d.name); return this.draw(); }
    this.busy = false; if (!d) return this.draw(); if (s.doc) work("close", { id: s.doc.id }); this.close(); d.small = {}; d.fields = {}; d.words = {}; d.was = {}; d.own = d.pages;
    this.s = { ...this.start(), doc: d, order: Array.from({ length: d.pages }, (_, i) => ({ i, t: 0 })), sel: new Set([0]) }; if (at === this.key) show();
  },
  /** Before this PDF goes: what was done to it and not saved is asked about, in the Windows app's words. True if it may go. On a computer "Save" saves it
   *  and goes on; a phone has its own way of saving, so there it leads to the finished PDF, and nothing is taken off. */
  async mayLeave() {
    this.stopTyping(); if (!this.unsaved()) return true; const s = this.s, a = await ask("Save your changes?", `To ${s.doc.name}. If you don't, your edits are lost.`, "Save", "Don't save"); if (a !== "yes") return a === "no"; if (DEVICE !== "computer") { this.go.click(); return false; }
    const or = this.named(); this.running = 0; this.go.classList.add("busy"); try { await saveIt(await this.make(clean(s.name ?? or, or), () => 0)); return true; } catch (e) { await oops(e); return false; } finally { this.running = null; this.go.classList.remove("busy"); }
  },
  /** Takes it off. */
  async off() { if (!await this.mayLeave()) return; if (!this.s.doc) return; work("close", { id: this.s.doc.id }); this.close(); this.s = this.start(); if (at === this.key) show(); },
  page() { return [el("main", this.busy ? el("div.spin") : drop("Choose a PDF", "Then read it, fill it in or sign it", () => choose(PDFS, false, f => this.take(f))))]; },

  // ---------- what's been done, and undoing it
  now() { const s = this.s; return { order: s.order, marks: s.marks.map(m => ({ ...m })), fills: { ...s.fills }, nums: s.nums }; },
  /** Call before a change. */
  keep() { const s = this.s; this.unpop(); s.hist.push(this.now()); if (s.hist.length > 100) s.hist.shift(); s.fwd = []; },
  back(from, to) { const s = this.s; if (!s[from].length) return; this.turn_ = null; this.stopTyping(); s[to].push(this.now()); Object.assign(s, s[from].pop()); s.on = null; for (const i of [...s.sel]) if (!s.order.some(p => p.i === i)) s.sel.delete(i); this.lay(); this.all(); this.sync(); this.tools(); },
  undo() { this.back("hist", "fwd"); }, redo() { this.back("fwd", "hist"); },
  changed() { const s = this.s, d = s.doc; return !!d && (s.marks.length > 0 || s.nums > 0 || s.order.length !== d.own || s.order.some((p, k) => p.i !== k || p.t) || Object.keys(s.fills).some(k => s.fills[k] !== d.was[k])); },
  stamp() { return JSON.stringify(this.now()); },
  /** Changed since it was last saved. */
  unsaved() { return this.changed() && this.stamp() !== this.s.kept; },
  change(order) { const s = this.s; this.turn_ = null; this.keep(); s.order = order; for (const i of [...s.sel]) if (!order.some(p => p.i === i)) s.sel.delete(i); if (!s.sel.size && wide) s.sel.add(order[Math.min(s.page, order.length - 1)].i); this.lay(); this.tools(); },
  base(i) { return this.s.doc.sizes[i] || this.s.blanks[i]; },
  dims(p) { const [w, h] = this.base(p.i); return p.t % 2 ? [h, w] : [w, h]; },
  turned(i) { return this.s.order.find(p => p.i === i); },

  // ---------- the pages, one under the other
  /** The pages stay as they are while the buttons round them are drawn again: what's typed and where it's scrolled to is kept. */
  sheets() {
    if (this.box && this.box.doc === this.s.doc) return this.box; this.close(); const b = this.box = el("div.vw", { tabIndex: -1 }); b.doc = this.s.doc; this.leaves = new Map(); this.z = 1;
    this.eye = new IntersectionObserver(es => { for (const e of es) { const l = e.target; l.near = e.isIntersecting; if (l.near && l.dirty && this.leaves) this.leaf(l); } this.pump(); }, { root: b, rootMargin: "500px" });
    let tick = 0; b.addEventListener("scroll", () => { if (b.isConnected) this.top = b.scrollTop; cancelAnimationFrame(tick); tick = requestAnimationFrame(() => this.where()); }, { passive: true });
    for (const k of ["wheel", "touchmove", "pointerdown", "keydown"]) b.addEventListener(k, () => this.sent = null, { passive: true }); // (sent there by an arrow or a small page: that stays the page until it's scrolled by hand)
    b.addEventListener("click", e => this.tap(e)); b.addEventListener("pointerdown", e => this.down(e)); this.fingers(b);
    b.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); this.zoomTo(this.z * Math.exp(-e.deltaY / 300), e.clientX, e.clientY); }, { passive: false });
    this.ro = new ResizeObserver(() => { if (!b.isConnected || !b.clientWidth) return; this.s.zoom ? 0 : this.fit(); }); this.ro.observe(b); this.lay(); return b;
  },
  close() { if (!this.box) return; this.eye.disconnect(); this.ro.disconnect(); for (const l of this.leaves.values()) if (l.url) URL.revokeObjectURL(l.url); this.box = this.leaves = this.board = this.boardOf = null; this.top = 0; },
  /** Pages in their order, each with what's on it. */
  lay() {
    if (!this.box) return; const s = this.s, keep = new Set(s.order.map(p => p.i)); for (const [i, l] of this.leaves) if (!keep.has(i)) { this.eye.unobserve(l); if (l.url) URL.revokeObjectURL(l.url); this.leaves.delete(i); }
    this.sent = null; const list = s.order.map((p, k) => { let l = this.leaves.get(p.i); if (!l) { l = el("div.leaf"); l.i = p.i; this.leaves.set(p.i, l); this.eye.observe(l); } const [w, h] = this.dims(p); l.style.cssText = `width:${pt(w)};height:${pt(h)}`; if (l.t !== p.t || l.n !== k || l.nums !== s.nums) { l.t = p.t; l.n = k; l.nums = s.nums; this.leaf(l); } return l; });
    const had = [...this.box.children]; if (list.length !== had.length || list.some((l, k) => l !== had[k])) this.box.replaceChildren(...list); this.fit(); this.where();
  },
  /** One page: its picture and form at the bottom, then a layer for each way up something was put on it. */
  leaf(l) {
    l.dirty = false;
    const s = this.s, [W, H] = this.base(l.i), layer = (t, cls = "") => { const [w, h] = t % 2 ? [H, W] : [W, H]; return el("div.lay" + cls, { style: `width:${pt(w)};height:${pt(h)};transform:translate(-50%,-50%) rotate(${(l.t - t) * 90}deg)` }); };
    if (!l.pic) l.pic = el("img", { alt: "", draggable: false }); const under = layer(0, ".under"); if (l.url) under.append(l.pic);
    for (const m of s.marks) if (m.i === l.i && m.k === "hl") m.boxes.forEach(b => under.append(Object.assign(el("div.hl" + (s.on === m.id ? ".on" : ""), { style: spot(...b) + ";background:" + inkCss(m.rgb) }), { m })));
    if (s.find) s.find.hits.forEach((h, k) => h.i === l.i && h.boxes.forEach(b => under.append(el("div.hit" + (k === s.find.at ? ".on" : ""), { style: spot(...b) }))));
    for (const f of s.doc.fields[l.i] || []) under.append(this.field(l.i, f)); const kids = [under], tops = {};
    for (const m of s.marks) if (m.i === l.i && m.k !== "hl") { if (!tops[m.t]) kids.push(tops[m.t] = layer(m.t)); tops[m.t].append(this.mark(m)); }
    if (s.nums) { const n = layer(l.t); const i = el("i", raw(String(l.n + 1))); n.append(el("span.pno", i)); kids.push(n); if (l.url && this.dark(l)) i.className = "on"; else requestAnimationFrame(() => this.over(l, i)); } l.replaceChildren(...kids); if (l.isConnected) crisp();
  },
  /** Is the page itself busy or dark where its number goes? Then it gets a white pill, as in the saved PDF (number() in worker.js: the same spot and measure). */
  dark(l) {
    const [W, H] = this.base(l.i), [w, h] = l.t % 2 ? [H, W] : [W, H], half = String(l.n + 1).length * 2.78 + 10, a = [w / 2 - half, h - 41], b = [w / 2 + half, h - 19], back = ([x, y]) => [[x, y], [y, H - x], [W - x, H - y], [W - y, x]][l.t], p = back(a), q = back(b), x = Math.min(p[0], q[0]), y = Math.min(p[1], q[1]), cw = Math.abs(p[0] - q[0]), ch = Math.abs(p[1] - q[1]), k = l.pic.naturalWidth / W; if (!k) return false;
    const c = el("canvas", { width: Math.ceil(cw), height: Math.ceil(ch) }), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(l.pic, x * k, y * k, cw * k, ch * k, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11 < 235) n++; return n > d.length / 4 * .04;
  },
  /** Or did something that was added end up under it? */
  over(l, i) { if (!i.isConnected) return; const r = i.getBoundingClientRect(); if ($$(".mk, .hl", l).some(m => { const q = m.getBoundingClientRect(); return q.right > r.left && q.left < r.right && q.bottom > r.top && q.top < r.bottom; })) i.className = "on"; },
  /** All of them again. The ones far from the screen wait until they're near: a long PDF would take a moment. */
  all() { if (this.box) for (const l of this.leaves.values()) l.near ? this.leaf(l) : l.dirty = true; },
  again(i) { const l = this.leaves && this.leaves.get(i); if (l) this.leaf(l); },
  /** Draws the pages that are near the screen, one at a time, and lets go of the far ones. Zooming in draws them again, sharper. */
  async pump() {
    if (this.pumping || !this.box) return; this.pumping = true; const box = this.box, d = this.s.doc;
    try {
      for (;;) {
        if (this.box !== box) break; const mid = this.top || 0, need = l => { const [w, h] = this.base(l.i); return Math.min(2600, Math.max(w, h) * this.z * Math.min(devicePixelRatio || 1, 3)); };
        const l = [...this.leaves.values()].filter(l => l.i >= 0 && l.near && !l.bad && (!l.url || l.stale || need(l) > l.px * 1.15)).sort((a, b) => !!a.url - !!b.url || Math.abs(a.offsetTop - mid) - Math.abs(b.offsetTop - mid))[0]; if (!l) break;
        const px = Math.round(need(l)); l.stale = false;
        try { if (!d.fields[l.i]) { d.fields[l.i] = await work("fields", { id: d.id, i: l.i }); for (const f of d.fields[l.i]) d.was[l.i + "." + f.n] = f.v; } const r = await pageURL(d.id, l.i, px), im = new Image(); im.src = r.url; try { await im.decode(); } catch (e) { /* shown when it can be */ } if (this.box !== box) { URL.revokeObjectURL(r.url); break; } if (l.url) URL.revokeObjectURL(l.url); const first = !l.url; l.url = r.url; l.px = px; im.alt = tr("Page " + (l.i + 1)); im.draggable = false; if (l.pic && l.pic.isConnected) l.pic.replaceWith(im); l.pic = im; if (first) this.leaf(l); }
        catch (e) { l.bad = true; console.warn(e); }
        const far = [...this.leaves.values()].filter(l => l.url && !l.near); if (far.length > 12) for (const l of far) { l.pic.remove(); URL.revokeObjectURL(l.url); l.url = l.pic = null; }
      }
    } finally { this.pumping = false; }
  },
  widest() { return Math.max(...this.s.order.map(p => this.dims(p)[0])); },
  fit() { const b = this.box; if (!b || !b.clientWidth) return; const z = this.s.zoom || Math.min(wide ? 4 : 2, Math.max(.05, (b.clientWidth - 24) / this.widest())); if (Math.abs(z - this.z) > 1e-4) this.setZ(z); else b.style.setProperty("--z", z); },
  /** Zooms with the point (x, y) of the screen staying where it is. */
  setZ(z, x, y) {
    const b = this.box, r = b.getBoundingClientRect(); x = x ?? r.left + r.width / 2; y = y ?? r.top + (b.scrollTop > 20 ? r.height / 2 : 0); let l = null; for (const k of b.children) { const q = k.getBoundingClientRect(); if (q.top > y && l) break; l = k; }
    const q = l && l.getBoundingClientRect(), u = q && (x - q.left) / q.width, v = q && (y - q.top) / q.height; this.z = z; b.style.setProperty("--z", z); if (q && q.width) { const n = l.getBoundingClientRect(); b.scrollTop += n.top + v * n.height - y; b.scrollLeft += n.left + u * n.width - x; } this.top = b.scrollTop; clearTimeout(this.soon); this.soon = setTimeout(() => this.pump(), 160);
  },
  zoomTo(z, x, y) { z = Math.max(.2, Math.min(6, z)); this.s.zoom = z; this.setZ(z, x, y); this.zlabel(); },
  zlabel() { for (const b of $$(".zl")) b.textContent = this.s.zoom ? Math.round(this.s.zoom * 75) + "%" : tr("Fit width"); },
  /** Zoom buttons: over the page, or in a narrow window beside the page arrows (app.css shows one of the two). */
  zooms() { const s = this.s; return el("div.zooms", round("minus", "Zoom out", () => this.zoomTo(this.z / 1.2)), el("button.btn.zl", { type: "button", onclick: () => { s.zoom = 0; this.fit(); this.zlabel(); } }, raw(s.zoom ? Math.round(s.zoom * 75) + "%" : tr("Fit width"))), round("plus", "Zoom in", () => this.zoomTo(this.z * 1.2))); },
  /** Two fingers zoom and move, whatever tool is on. */
  fingers(b) {
    let on = null; const at_ = e => { const [p, q] = e.touches; return [(p.clientX + q.clientX) / 2, (p.clientY + q.clientY) / 2, Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY)]; };
    b.addEventListener("touchstart", e => { if (e.touches.length === 2) { this.drop_ && this.drop_(); on = [...at_(e), this.z]; } }, { passive: true });
    b.addEventListener("touchmove", e => { if (!on || e.touches.length !== 2) return; e.preventDefault(); const [x, y, far] = at_(e); b.scrollLeft -= x - on[0]; b.scrollTop -= y - on[1]; on[0] = x; on[1] = y; this.zoomTo(on[3] * far / on[2], x, y); }, { passive: false });
    const end = e => { if (e.touches.length < 2) { if (on) this.still = Date.now(); on = null; } }; b.addEventListener("touchend", end); b.addEventListener("touchcancel", end); b.addEventListener("gesturestart", e => e.preventDefault());
  },
  /** Which page is in the middle of the screen. */
  where() {
    const b = this.box; if (!b || !b.isConnected || !b.clientHeight) return; const y = b.scrollTop + b.clientHeight * .4; let n = 0; [...b.children].forEach((l, k) => { if (l.offsetTop <= y) n = k; }); if (b.scrollTop + b.clientHeight >= b.scrollHeight - 2 && b.scrollTop > 2) n = b.children.length - 1; if (this.sent != null) n = Math.min(this.sent, b.children.length - 1); const s = this.s, was = s.page; s.page = n;
    if (wide && s.sel.size < 2 && !s.sel.has(s.order[n].i)) { this.unpop(); s.sel = new Set([s.order[n].i]); if (this.board) $$(".page", this.board).forEach((k, i) => { k.classList.toggle("on", i === n); k.setAttribute("aria-pressed", String(i === n)); }); } // (what Rotate and Delete work on is the page that's looked at)
    if (this.pageText) this.pageText.textContent = tr(`${n + 1} of ${this.s.order.length}`); if (this.arrows) { this.arrows[0].disabled = !n; this.arrows[1].disabled = n === this.s.order.length - 1; }
    if (wide && was !== n) this.current();
  },
  goTo(n, y = 0) { const l = this.box.children[n]; if (l) { this.sent = n; this.box.scrollTop = l.offsetTop - 12 + y; this.top = this.box.scrollTop; this.where(); } },

  // ---------- things on a page
  mark(m) {
    const on = this.s.on === m.id, b = el("div.mk." + m.k + (on ? ".on" : ""), { style: m.k === "note" ? `left:${pt(m.x)};top:${pt(m.y)}` : spot(m.x, m.y, m.w, m.h) }); b.m = m;
    if (m.k === "text") { const a = el("textarea", { value: m.text, rows: 1, spellcheck: false, autocapitalize: "sentences", ariaLabel: "Text", readOnly: true, tabIndex: -1, style: `color:${inkCss(m.rgb)};--f:${m.size}` }); const size = () => { a.style.width = m.w * 16 / m.size + "px"; a.style.height = m.h * 16 / m.size + "px"; }; size();
      a.addEventListener("input", () => { m.text = a.value.replace(/\r/g, ""); this.room(m); b.style.cssText = spot(m.x, m.y, m.w, m.h); size(); this.ready(); }); a.addEventListener("blur", () => this.typed(m)); a.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") a.blur(); }); b.append(a); }
    else if (m.k === "note") b.append(icon("note")); else if (m.k === "tick") { const g = document.createElementNS(SVG, "svg"); g.setAttribute("viewBox", `0 0 ${m.w} ${m.h}`); g.setAttribute("class", "ink"); g.innerHTML = `<polyline points="${[[.08, .55], [.38, .85], [.92, .12]].map(([u, v]) => u * m.w + "," + v * m.h).join(" ")}" fill="none" stroke="${inkCss(m.rgb)}" stroke-width="${Math.max(1.2, m.h * .14)}"/>`; b.append(g); }
    else b.append(inkOf(m.sig.img ? m.sig : { ...m.sig, rgb: m.rgb })); if (on && m.k !== "note") b.append(el("span.h")); return b;
  },
  get(id) { return this.s.marks.find(m => m.id === id); },
  pick(id) { const s = this.s, was = this.get(s.on); if (s.on === id) return; this.stopTyping(); this.unpop(); s.on = id; const m = this.get(id); if (was) this.again(was.i); if (m) this.again(m.i); this.tools(); },
  add(m, after) { const s = this.s; this.keep(); m.id = this.ids = (this.ids || 0) + 1; s.marks = [...s.marks, m]; s.on = m.id; this.again(m.i); if (after) after(); this.tools(); return m; },
  remove() { const s = this.s, m = this.get(s.on); if (!m) return; this.keep(); s.marks = s.marks.filter(x => x !== m); s.on = null; this.again(m.i); this.tools(); },
  /** Changes the thing that's picked. */
  alter(f) { const m = this.get(this.s.on); if (!m) return; this.keep(); f(m); if (m.k === "text") this.room(m); this.again(m.i); this.ready(); },
  /** Text that grew moves up or to the left rather than run off the page. */
  room(m) { const [W, H] = this.frame(m.i, m.t); [m.w, m.h] = textSize(m.text, m.size); m.x = Math.max(0, Math.min(m.x, W - m.w)); m.y = Math.max(0, Math.min(m.y, H - m.h)); },
  type(m) { const l = this.leaves.get(m.i), a = l && $$(".mk", l).find(b => b.m === m); if (!a) return; const t = $("textarea", a); a.classList.add("typing"); t.readOnly = false; t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); this.typing = { m, was: m.text, t }; this.seen(a); },
  typed(m) { const k = this.typing, s = this.s; if (!k || k.m !== m) return; this.typing = null; if (!m.text.trim()) { s.marks = s.marks.filter(x => x !== m); if (s.on === m.id) s.on = null; if (!k.was) s.hist.pop(); } else if (k.was && k.was !== m.text) { const n = this.now(), o = n.marks.find(x => x.id === m.id); o.text = k.was; [o.w, o.h] = textSize(k.was, o.size); s.hist.push(n); s.fwd = []; } this.settle(() => { this.again(m.i); this.tools(); }); },
  /** Leaving a box by pressing a button: the button has to stay where it is until the press is over, or it wouldn't count. */
  settle(f) { const go = () => setTimeout(() => { if (this.box) f(); }, 40); pressing ? addEventListener("pointerup", go, { once: true, capture: true }) : go(); },
  stopTyping() { if (this.typing) this.typing.t.blur(); else if (this.box && this.box.contains(document.activeElement)) document.activeElement.blur(); },
  /** Keeps what's being typed in above the keyboard. */
  seen(e) { setTimeout(() => { if (!e.isConnected) return; const b = this.box.getBoundingClientRect(), r = e.getBoundingClientRect(); if (r.bottom > b.bottom - 16) this.box.scrollTop += r.bottom - b.bottom + 40; else if (r.top < b.top + 8) this.box.scrollTop -= b.top - r.top + 40; }, DEVICE === "phone" ? 350 : 0); },
  noteBox(m, fresh) {
    const i = el("textarea.note_", { value: m.text, rows: 5, placeholder: "Write your note", ariaLabel: "Write your note", maxLength: 4000 });
    sheet(shut => { setTimeout(() => i.focus(), 60); return [el("h2", "Note"), i, el("div.btns", btn(fresh ? "Cancel" : "Delete", () => { shut(); if (!fresh) { this.s.on = m.id; this.remove(); } }), btn("OK", () => { shut(); const v = i.value.trim(); if (fresh) v && this.add({ ...m, text: v }); else if (v && v !== m.text) { this.s.on = m.id; this.alter(x => x.text = v); } }, { cls: "blue" }))]; }, { stay: true });
  },
  /** Where on a page a finger or the mouse is: [x, y] in the page as it's seen now, or at t turns. */
  spotOf(e, l, t = l.t) { const r = l.getBoundingClientRect(), p = { i: l.i, t: l.t }, [w, h] = this.dims(p); return spin((e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h, w, h, t - l.t); },
  frame(i, t) { return this.dims({ i, t }); },
  tap(e) {
    const s = this.s, l = e.target.closest(".leaf"); if (Date.now() - (this.still || 0) < 350) return; if (e.target.closest(".fld")) return; const k = e.target.closest(".mk"); if (k || !l) { if (!l) this.pick(null); return; }
    const [x, y] = this.spotOf(e, l), [W, H] = this.dims({ i: l.i, t: l.t }), rgb = PENS[s.pen][1], inside = (v, w, W) => Math.max(0, Math.min(v, W - w));
    if (this.typing || s.on && s.tool !== "tick") { const g = e.target.closest(".hl"); if (!g || g.m.id === s.on) return this.pick(null); } // (the first tap beside something only lets go of it)
    if (s.tool === "text") { const m = { i: l.i, t: l.t, k: "text", text: "", size: s.size, rgb }; [m.w, m.h] = textSize("", s.size); m.x = inside(x, 20, W); m.y = inside(y - m.h * .6, m.h, H); this.add(m, () => this.type(m)); }
    else if (s.tool === "tick") { const h = s.size * 1.1, w = h * 1.25; this.add({ i: l.i, t: l.t, k: "tick", x: inside(x - w / 2, w, W), y: inside(y - h / 2, h, H), w, h, rgb }); }
    else if (s.tool === "note") this.noteBox({ i: l.i, t: l.t, k: "note", x: inside(x - 10, 20, W), y: inside(y - 10, 20, H), w: 20, h: 20, text: "" }, true);
    else if (e.target.closest(".hl")) this.pick(e.target.closest(".hl").m.id); else this.pick(null);
  },
  down(e) {
    const s = this.s, k = e.target.closest(".mk"), l = e.target.closest(".leaf"); if (e.button || !l) return; if (k && !(s.tool === "ink" || s.tool === "hl") ) { if (!k.classList.contains("typing")) this.hold(e, k, l); return; }
    if (s.tool === "ink") this.pen(e, l); else if (s.tool === "hl") this.sweep(e, l);
  },
  /** Moving or resizing what's on a page. Without moving it's a tap: picked, or if it was already, opened to change. */
  hold(e, b, l) {
    const m = b.m, was = this.s.on === m.id, big = e.target.classList.contains("h"), o = { ...m }, [x0, y0] = this.spotOf(e, l, m.t), [W, H] = this.frame(m.i, m.t), cx = e.clientX, cy = e.clientY, box = this.box; let live = false; e.preventDefault(); this.stopTyping(); b.setPointerCapture(e.pointerId);
    const move = v => {
      if (!live) { if (Math.hypot(v.clientX - cx, v.clientY - cy) < 5) return; live = true; this.keep(); } const [x, y] = this.spotOf(v, l, m.t), dx = x - x0, dy = y - y0;
      if (big) { const r = o.h / o.w, w = Math.max(6, Math.min(o.w + Math.max(dx, dy / r), W - m.x, (H - m.y) / r)); if (m.k === "text") { m.size = Math.round(Math.max(5, Math.min(120, o.size * w / o.w)) * 2) / 2; [m.w, m.h] = textSize(m.text, m.size); const t = $("textarea", b); t.style.setProperty("--f", m.size); } else { m.w = w; m.h = w * r; } }
      else { m.x = Math.max(0, Math.min(W - m.w, o.x + dx)); m.y = Math.max(0, Math.min(H - m.h, o.y + dy)); } b.style.cssText = m.k === "note" ? `left:${pt(m.x)};top:${pt(m.y)}` : spot(m.x, m.y, m.w, m.h);
    };
    const end = v => { b.onpointermove = b.onpointerup = b.onpointercancel = this.drop_ = null; if (live) { if (this.s.on !== m.id) this.s.on = m.id; if (big && m.k === "text") this.s.size = m.size; this.again(m.i); this.tools(); return; } if (v && v.type === "pointerup") { if (m.k === "note") { this.pick(m.id); this.noteBox(m); } else if (was && m.k === "text") this.type(m); else this.pick(m.id); } };
    b.onpointermove = move; b.onpointerup = b.onpointercancel = end; this.drop_ = () => end(null);
  },
  pen(e, l) { // (ink.js) held still at the end, a line, arrow, circle or box is made neat
    const s = this.s, rgb = PENS[s.pen][1], id = e.pointerId, box = this.box, w = s.line, g = document.createElementNS(SVG, "svg"), [W, H] = this.dims({ i: l.i, t: l.t }), px = W / l.getBoundingClientRect().width; e.preventDefault(); this.stopTyping(); if (s.on) this.pick(null);
    const spotAt = q => { const [x, y] = this.spotOf(q, l); return [Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, y))]; }; let rest = [e.clientX, e.clientY], wait = 0, neat = null, held = null; const pen = penDown(e, spotAt), line = pen.line;
    g.setAttribute("class", "ink now"); g.setAttribute("viewBox", `0 0 ${W} ${H}`); g.innerHTML = "<path/>"; l.append(g); const p = g.firstChild, css = inkCss(rgb); box.setPointerCapture(id);
    const draw = () => { const k = neat && shapeSig(neat, rgb, w); p.setAttribute("d", k ? pathD(k.sig.paths) : pathD(penPath(line(), w))); p.setAttribute("transform", k ? `translate(${k.x} ${k.y})` : ""); p.setAttribute("fill", k ? "none" : css); p.setAttribute("stroke", k ? css : "none"); p.setAttribute("stroke-width", w); }; draw();
    const still = () => { const o = shapeOf(line(), px); if (!o) return; neat = o; held = { at: pen.end(), b: o.b }; draw(); try { navigator.vibrate?.(8); } catch (e) { /* not on this phone */ } }, again = () => { clearTimeout(wait); wait = setTimeout(still, 450); }; again();
    const off = () => { clearTimeout(wait); box.removeEventListener("pointermove", move); box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", off); g.remove(); this.drop_ = null; };
    const move = v => { if (v.pointerId !== id) return;
      if (neat) { const q = spotAt(v), dx = q[0] - held.at[0], dy = q[1] - held.at[1]; if (neat.b && Math.hypot(dx, dy) > 6 * px) { neat.b = [Math.max(0, Math.min(W, held.b[0] + dx)), Math.max(0, Math.min(H, held.b[1] + dy))]; draw(); } return; } // (the neat line's end can still be moved)
      pen.move(v);
      if (Math.hypot(v.clientX - rest[0], v.clientY - rest[1]) > 6) { rest = [v.clientX, v.clientY]; again(); } draw(); };
    const up = v => { if (v.pointerId !== id) return; const shape = neat; off(); const as = o => ({ x: o.x, y: o.y, w: o.sig.w, h: o.sig.h, sig: o.sig }), m = this.add({ i: l.i, t: l.t, k: "ink", rgb, ...as(penSig(line(), rgb, w)) }, () => this.s.on = null); if (shape) { this.keep(); Object.assign(m, as(shapeSig(shape, rgb, w))); this.tools(); } this.again(l.i); this.still = Date.now(); }; // (a neat shape is a step of its own: Undo brings back what was drawn)
    box.addEventListener("pointermove", move); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", off); this.drop_ = off;
  },
  /** Highlighting: whole words, from where the finger went down to where it is. On a scan, which has none, a plain bar. */
  async sweep(e, l) {
    const s = this.s, rgb = MARKERS[s.pal][1], id = e.pointerId, box = this.box, d = s.doc, a = this.spotOf(e, l, 0), g = e.target.closest(".hl"), sx = e.clientX, sy = e.clientY; let b = a, boxes = [], over = false; e.preventDefault(); this.stopTyping(); if (l.i < 0) return; box.setPointerCapture(id);
    const far = (w, [x, y]) => Math.hypot(Math.max(w[0] - x, 0, x - w[0] - w[2]), 3 * Math.max(w[1] - y, 0, y - w[1] - w[3])), near = p => { let k = -1, best = 1e9; d.words[l.i].forEach((w, n) => { const f = far(w, p); if (f < best) { best = f; k = n; } }); return [k, best]; };
    const draw = () => { const W = d.words[l.i]; if (!W) return; boxes = []; if (!W.length) { const w = Math.abs(b[0] - a[0]), h = Math.abs(b[1] - a[1]); if (w > 3 && h > 3) boxes = [[Math.min(a[0], b[0]), Math.min(a[1], b[1]), w, h]]; } else { const [i, f] = near(a), [j] = near(b); if (f < 60) { let line = null; for (let k = Math.min(i, j); k <= Math.max(i, j); k++) { const [x, y, w, h, n] = W[k], q = boxes[boxes.length - 1]; if (line === n) { const X = Math.max(q[0] + q[2], x + w), Y = Math.max(q[1] + q[3], y + h); q[0] = Math.min(q[0], x); q[1] = Math.min(q[1], y); q[2] = X - q[0]; q[3] = Y - q[1]; } else boxes.push([x, y, w, h]); line = n; } } }
      $$(".hl.now", l).forEach(k => k.remove()); const u = $(".under", l); if (u && live()) boxes.forEach(q => u.append(el("div.hl.now", { style: spot(...q) + ";background:" + inkCss(rgb) }))); };
    let went = false; const live = () => went, off = () => { over = true; box.removeEventListener("pointermove", move); box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", off); $$(".hl.now", l).forEach(k => k.remove()); this.drop_ = null; }, move = v => { if (v.pointerId !== id) return; b = this.spotOf(v, l, 0); went = went || Math.hypot(v.clientX - sx, v.clientY - sy) > 6; draw(); };
    const up = async v => { if (v.pointerId !== id) return; b = this.spotOf(v, l, 0); off(); this.still = Date.now(); await got; if (!went) return this.pick(g && g.m ? g.m.id : null); draw(); $$(".hl.now", l).forEach(k => k.remove()); if (boxes.length) this.add({ i: l.i, t: 0, k: "hl", boxes, rgb }, () => { this.s.on = null; this.again(l.i); }); };
    box.addEventListener("pointermove", move); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", off); this.drop_ = off; const got = d.words[l.i] ? 0 : work("words", { id: d.id, i: l.i }).then(w => { d.words[l.i] = w; if (!over) draw(); }, () => { d.words[l.i] = []; }); await got;
  },

  // ---------- forms: the PDF's own boxes. What's typed goes into the copy being looked at, and the page is drawn again from it.
  field(i, f) {
    const key = i + "." + f.n, s = this.s, v = key in s.fills ? s.fills[key] : f.v, set = v => this.fill(i, f, v), box = el("div.fld" + (f.k === "checkbox" || f.k === "radiobutton" ? ".chk" : ""), { style: spot(f.x, f.y, f.w, f.h) }), label = raw(f.label || f.name).data;
    if (f.k === "checkbox" || f.k === "radiobutton") { const b = el("button", { type: "button", role: f.k === "radiobutton" ? "radio" : "checkbox", onclick: () => { if (f.k === "radiobutton" && (s.fills[key] ?? f.v)) return; set(!(s.fills[key] ?? f.v)); } }); b.setAttribute("aria-checked", String(!!v)); b.setAttribute("aria-label", label); box.append(b); }
    else if (f.options) { const o = el("select", { onchange: e => set(e.target.value) }, !f.options.includes(v) && el("option", { value: v }, raw(v || "")), f.options.map((x, n) => el("option", { value: x }, raw(f.say[n] || x)))); o.value = v; o.setAttribute("aria-label", label); box.append(o); }
    else { const size = Math.max(5, Math.min(f.lines ? 11 : 12, f.h * .68)), a = el(f.lines ? "textarea" : "input", { value: v, spellcheck: false, autocomplete: "off", maxLength: f.most || 5000, type: f.lines ? undefined : f.secret ? "password" : "text", style: `--f:${size};width:${f.w * FIELD / size}px;height:${f.h * FIELD / size}px`, onfocus: () => { this.s.on && this.pick(null); this.seen(box); }, onblur: () => set(a.value), onkeydown: e => { e.stopPropagation(); if (e.key === "Enter" && !f.lines || e.key === "Escape") a.blur(); } }); a.setAttribute("aria-label", label); box.append(a); }
    return box;
  },
  fill(i, f, v) {
    const s = this.s, d = s.doc, key = i + "." + f.n; if ((s.fills[key] ?? f.v) === v) return; this.keep(); s.fills = { ...s.fills, [key]: v };
    if (f.k === "radiobutton" && v) for (const [j, list] of Object.entries(d.fields)) for (const g of list) if (g.name === f.name && g.k === f.k && !(+j === i && g.n === f.n) && (s.fills[j + "." + g.n] ?? g.v)) s.fills[j + "." + g.n] = false; this.settle(() => { this.sync(); this.tools(); });
  },
  /** Brings the copy that's looked at up to date, and draws the pages it changed. */
  async sync() {
    const d = this.s.doc; if (d.syncing) return d.more = true; d.syncing = true;
    try { do { d.more = false; const has = d.has = d.has || {}, want = { ...d.was, ...this.s.fills }, set = Object.keys(want).filter(k => (has[k] ?? d.was[k]) !== want[k]).map(k => [...k.split(".").map(Number), want[k]]); if (!set.length) break; await work("fill", { id: d.id, set }); for (const [i, n, v] of set) has[i + "." + n] = v; if (this.s.doc !== d) return; for (const l of this.leaves ? this.leaves.values() : []) if ((d.fields[l.i] || []).length) l.stale = true; for (const i of new Set(set.map(x => x[0]))) if (!(document.activeElement || {}).matches?.(".fld :is(input, textarea)")) this.again(i); this.pump(); } while (d.more); }
    catch (e) { oops(e); } finally { d.syncing = false; }
  },

  // ---------- finding words
  search(q) {
    const s = this.s; clearTimeout(this.wait); s.find = { ...(s.find || {}), q, hits: q.trim() ? (s.find || {}).hits || [] : [], at: 0, busy: !!q.trim() }; this.count(); if (!q.trim()) return this.all();
    this.wait = setTimeout(async () => { const d = s.doc; let hits; try { hits = await work("find", { id: d.id, q: q.trim() }); } catch (e) { hits = []; } if (this.s !== s || !s.find || s.find.q !== q) return; const at_ = new Map(s.order.map((p, k) => [p.i, k])); hits = hits.filter(h => at_.has(h.i)).sort((a, b) => at_.get(a.i) - at_.get(b.i)); let n = hits.findIndex(h => at_.get(h.i) >= s.page); s.find = { q, hits, at: Math.max(0, n), busy: false }; this.all(); this.toHit(0); }, 220);
  },
  toHit(k) { const s = this.s, f = s.find; if (!f || !f.hits.length) return this.count(); const was = f.hits[f.at].i; f.at = (f.at + k + f.hits.length) % f.hits.length; const h = f.hits[f.at]; this.again(was); this.again(h.i); const n = s.order.findIndex(p => p.i === h.i), p = s.order[n], [w, H] = this.base(h.i), y = Math.min(...[[0, 0], [1, 1]].map(([u, v]) => spin(h.boxes[0][0] + u * h.boxes[0][2], h.boxes[0][1] + v * h.boxes[0][3], w, H, p.t)[1])); this.goTo(n, y * this.z - this.box.clientHeight * .35); this.count(); },
  count() { const f = this.s.find, n = this.counter; if (n) n.textContent = !f || !f.q.trim() || f.busy ? "" : f.hits.length ? tr(`${f.at + 1} of ${f.hits.length}`) : tr("Not found"); if (this.steps) this.steps.forEach(b => b.disabled = !f || f.hits.length < 2); },
  findBox() {
    const s = this.s, i = el("input", { type: "text", value: s.find ? s.find.q : "", placeholder: "Find", ariaLabel: "Find", autocomplete: "off", spellcheck: false, enterKeyHint: "search", oninput: e => { this.search(e.target.value); if (this.steps) this.steps.forEach(b => b.hidden = wide && !e.target.value); }, onkeydown: e => { e.stopPropagation(); if (e.key === "Enter") this.toHit(e.shiftKey ? -1 : 1); if (e.key === "Escape") { i.value = ""; s.find = null; this.all(); wide ? this.tools() : this.tools(); } } });
    this.counter = el("span.muted.small.cnt"); this.steps = [round("p_up", "Find the one before", () => this.toHit(-1)), round("p_down", "Find the next one", () => this.toHit(1))]; this.finder = i; const b = el("div.box.find", icon("search"), i, this.counter, this.steps); this.steps.forEach(k => k.hidden = wide && !i.value); this.count(); return b;
  },

  // ---------- the buttons
  tool(k) {
    const s = this.s; this.stopTyping(); this.unpop(); if (k === "sign") { s.pages = false; s.tool = ""; this.tools(); return signature(sig => this.sign(sig)); }
    s.pages = false; s.tool = s.tool === k && !s.on ? "" : k; if (s.on) { const m = this.get(s.on); s.on = null; if (m) this.again(m.i); } if (s.find && !wide) { s.find = null; this.all(); } this.tools();
  },
  sign(sig) { const s = this.s, p = s.order[s.page], [W, H] = this.dims(p); let w = Math.min(170, W * .42), h = w * sig.h / sig.w; if (h > H * .2) { h = H * .2; w = h * sig.w / sig.h; } const l = this.box.children[s.page], r = l.getBoundingClientRect(), b = this.box.getBoundingClientRect(), y = Math.max(0, Math.min(H - h, ((Math.max(r.top, b.top) + Math.min(r.bottom, b.bottom)) / 2 - r.top) / this.z - h / 2)), k = s.marks.filter(m => m.i === p.i && m.k === "sign").length * 14; this.add({ i: p.i, t: p.t, k: "sign", sig: { ...sig }, rgb: sig.rgb, w, h, x: Math.min((W - w) / 2 + k, W - w), y: Math.min(y + k, H - h) }); },
  /** Colours, sizes and the bin, for the tool that's on or the thing that's picked. */
  row() {
    const s = this.s, m = this.get(s.on), k = m ? m.k : s.tool; if (!k) return []; const hl = k === "hl", list = hl ? MARKERS : PENS, cur = m && m.rgb ? list.findIndex(c => c[1].join() === m.rgb.join()) : hl ? s.pal : s.pen;
    const dots = k !== "note" && !(m && m.sig && m.sig.img) && el("div.dots", list.map(([n, c], i) => el("button.dotc" + (i === cur ? ".on" : ""), { type: "button", ariaLabel: n, ariaPressed: String(i === cur), onclick: () => { hl ? s.pal = i : s.pen = i; if (m) this.alter(x => x.rgb = c); this.tools(true); } }, el("i", { style: "background:" + inkCss(c) }))));
    const step = d => () => { if (k === "ink") { s.line = Math.max(1, Math.min(8, s.line + d)); if (m) this.alter(x => { const z = Math.max(.6, x.sig.line + d) / x.sig.line; x.sig = penLine(x.sig, x.sig.line * z); }); } else if (m && k !== "text") this.alter(x => { const z = d > 0 ? 1.15 : 1 / 1.15, [W, H] = this.frame(x.i, x.t); if (x.x + x.w * z <= W && x.y + x.h * z <= H && x.w * z > 5) { x.w *= z; x.h *= z; } }); else { s.size = Math.max(6, Math.min(72, (m ? m.size : s.size) + d * (s.size >= 24 ? 4 : 1))); if (m) this.alter(x => x.size = s.size); } this.tools(true); };
    const sizes = !hl && k !== "note" && (k === "text" ? [el("button.btn.sz", { type: "button", ariaLabel: "Smaller", onclick: step(-1) }, raw("A−")), el("button.btn.sz", { type: "button", ariaLabel: "Bigger", onclick: step(1) }, raw("A+"))] : [round(k === "ink" ? "minus" : "minus", k === "ink" ? "Thinner" : "Smaller", step(-1)), round("plus", k === "ink" ? "Thicker" : "Bigger", step(1))]);
    return [dots, el("span.grow"), !wide && (k === "text" || k === "tick") && !m && el("button.rb" + (s.tool === "tick" ? ".sel" : ""), { type: "button", ariaLabel: "Tick", ariaPressed: String(s.tool === "tick"), onclick: () => { s.tool = s.tool === "tick" ? "text" : "tick"; this.tools(); } }, icon("tick")), sizes, m && round("trash", "Delete", () => this.remove())];
  },
  hint() { const s = this.s, m = this.get(s.on), h = m ? m.k !== "hl" && m.k !== "note" && "Drag it into place. Pull its corner to resize it." : HINTS[s.tool]; return h && (DEVICE === "computer" ? { [HINTS.ink]: "Draw with the mouse. Hold still at the end to make a shape neat.", [HINTS.text]: "Click where you want to type.", [HINTS.note]: "Click where the note should go.", [HINTS.tick]: "Click where the tick should go." }[h] || h : h); },
  pill(cls = "") { const s = this.s; this.arrows = [round("p_left", "Previous page", () => this.goTo(s.page - 1)), round("p_right", "Next page", () => this.goTo(s.page + 1))]; this.pageText = el("span"); return el("div.pill" + cls, this.arrows[0], this.pageText, this.arrows[1]); },
  /** A quarter turn for the pages that are picked. "Rotate all" then pops up, until another page is picked or something else is changed. */
  turnThem() {
    this.pick(null); const s = this.s, ids = [...s.sel], key = ids.join(), was = this.turn_, n = was && was.key === key && !was.all ? was.n + 1 : 1, at_ = s.order.findIndex(p => p.i === ids[0]); this.change(s.order.map(p => s.sel.has(p.i) ? { i: p.i, t: (p.t + 1) % 4 } : p));
    if (wide && ids.length === 1) { this.sent = at_; s.sel = new Set(ids); this.where(); } this.turn_ = ids.length < s.order.length ? { key, ids, n } : null; this.pop();
  },
  /** The other pages, turned as far as those were: one step to undo. */
  turnAll() { const { key, ids, n } = this.turn_, on = this.s.page; this.change(this.s.order.map(p => ids.includes(p.i) ? p : { i: p.i, t: (p.t + n) % 4 })); if (wide) { this.goTo(on); this.s.sel = new Set(ids); this.where(); } this.turn_ = { key, ids, n, all: true }; this.pop(); },
  pop() {
    const s = this.s, t = this.turn_, host = $(".vwrap"), old = $(".turnp"); if (old) old.remove(); if (!t || !host || !wide && !s.pages) return;
    host.append(el("div.turnp", { role: "status" }, t.all ? [el("span", "All pages rotated"), btn("Undo", () => this.undo(), { ic: "undo" })] : btn("Rotate all", () => this.turnAll(), { ic: "rotate_all" }))); crisp();
  },
  /** Another page was picked, or something else done. */
  unpop() { if (this.turn_) { this.turn_ = null; this.pop(); } },
  deleteThem() { const s = this.s; this.change(s.order.filter(p => !s.sel.has(p.i))); },
  /** An empty page after the one that's picked (or after the last), the same size. */
  blank() { const s = this.s, k = Math.max(-1, ...s.order.map((p, n) => s.sel.has(p.i) ? n : -1)), n = k < 0 ? s.order.length - 1 : k, i = -1 - Object.keys(s.blanks).length, [w, h] = this.dims(s.order[n]); s.blanks[i] = [w, h]; s.doc.small[i] = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"/>`); s.sel = new Set([i]); this.change([...s.order.slice(0, n + 1), { i, t: 0 }, ...s.order.slice(n + 1)]); if (wide) this.goTo(n + 1); },
  /** Pages from other PDFs, or photos as pages, after the picked page: moved, turned, deleted and undone like any other (the owner's ask). */
  async insert(files) {
    const s = this.s, d = s.doc; if (this.busy || !files.length) return; this.stopTyping(); this.busy = true; this.tools(); const from = d.pages, spot = () => { const k = Math.max(-1, ...s.order.map((p, n) => s.sel.has(p.i) ? n : -1)); return k < 0 ? s.order.length - 1 : k; };
    try {
      for (const f of files) {
        let id = null; const kind = await kindOf(f).catch(() => "");
        if (kind === "pdf" || /\.pdf$/i.test(f.name)) { const [o] = await openPDFs([f]); if (o) id = o.id; } else { // (a photo fills a page as big as the one before it)
          let k = null; try { const p = await photoBytes(f), [w, h] = this.dims(s.order[spot()]); k = await work("photoStart"); await work("photoAdd", { id: k, ...p, paper: [Math.min(w, h), Math.max(w, h), 0] }, [p.bytes]); id = (await work("open", { bytes: await work("photoEnd", { id: k }) })).id; } catch (e) { if (k) work("close", { id: k }); await tell("Couldn't open " + f.name, WORDS.photo); }
        }
        if (id) { try { d.pages = await work("join", { id: d.id, other: id }); } finally { work("close", { id }); } }
      }
      if (d.pages > from) { d.sizes = await work("sizes", { id: d.id }); d.has = {}; }
    } catch (e) { await oops(e); } finally { this.busy = false; }
    if (this.s !== s || d.pages === from) return this.tools(); const n = spot(), more = Array.from({ length: d.pages - from }, (_, k) => ({ i: from + k, t: 0 }));
    s.sel = new Set(more.map(p => p.i)); this.change([...s.order.slice(0, n + 1), ...more, ...s.order.slice(n + 1)]); this.sync(); if (wide || !s.pages) this.goTo(n + 1); else { const b = this.board.querySelector(".page.on"); if (b) b.scrollIntoView({ block: "center" }); }
  },
  numbers() { this.unpop(); this.keep(); this.s.nums = this.s.nums ? 0 : 1; this.lay(); this.tools(); },
  acts() { const s = this.s, n = s.sel.size, all = n === s.order.length; return [["rotate", "Rotate", () => this.turnThem(), !n], ["trash", "Delete", () => this.deleteThem(), !n || all], ["numbers", "Numbers", () => this.numbers(), false, s.nums], ["blank", "Blank", () => this.blank()], ["insert", "Insert", () => choose(PDFS + "," + PICS, true, f => this.insert(f)), !!this.busy]]; },
  /** A page was tapped in the list of pages. */
  tapPage(i, e) { this.unpop(); const s = this.s, n = s.order.findIndex(p => p.i === i); if (!wide || e.ctrlKey || e.metaKey) { s.sel.has(i) ? s.sel.delete(i) : s.sel.add(i); } else if (e.shiftKey && s.sel.size) { const k = s.order.map((p, n) => s.sel.has(p.i) ? n : -1).filter(k => k >= 0), a = Math.min(n, ...k), b = Math.max(n, ...k); s.sel = new Set(s.order.slice(a, b + 1).map(p => p.i)); } else { s.sel = new Set([i]); this.goTo(n); } this.tools(); },
  current() { const s = this.s, b = this.board; if (!b || !b.isConnected) return; [...b.querySelectorAll(".page")].forEach((k, n) => k.classList.toggle("cur", n === s.page)); if (this.moved_ !== s.page) { this.moved_ = s.page; const k = b.querySelectorAll(".page")[s.page], p = b; if (k && (k.offsetTop < p.scrollTop || k.offsetTop + k.offsetHeight > p.scrollTop + p.clientHeight)) p.scrollTop = k.offsetTop - p.clientHeight / 2 + k.offsetHeight / 2; } },
  ready() { if (this.go) this.go.disabled = !!this.busy || !this.changed(); if (this.un) { this.un.disabled = !this.s.hist.length; } if (this.re) this.re.disabled = !this.s.fwd.length; },
  named() { return tr(bare(this.s.doc.name) + " edited"); },
  foot() { return dock(this, this.named(), ".pdf", this.changed(), (name, step) => this.make(name, step)); },
  /** The PDF with everything that was done to it. */
  async make(name, step) {
    this.stopTyping(); const s = this.s, d = s.doc, at_ = new Map(s.order.map((p, k) => [p.i, k])), marks = []; for (const m of s.marks) { const p = at_.get(m.i); if (p == null || m.k === "text" && !m.text.trim()) continue; const { id, i, ...o } = m; marks.push(m.k === "text" && !LATIN.test(m.text) ? { ...o, ...await textPicture(m), p } : m.sig && m.sig.img ? { ...o, sig: null, png: Uint8Array.from(atob(m.sig.img.split(",")[1]), c => c.charCodeAt(0)).buffer, p } : { ...o, p }); }
    const fills = Object.entries(s.fills).filter(([k, v]) => v !== d.was[k]).map(([k, v]) => [...k.split(".").map(Number), v]); // (a box switched on by accident and off again is left as it was)
    const stamp = this.stamp(), r = pdfResult(name, await work("edit", { id: d.id, pages: s.order.map(p => p.i < 0 ? [-1, p.t, ...s.blanks[p.i]] : [p.i, p.t]), marks, fills, numbers: s.nums }, [], step), s.order.length, d.locked && "It opens with the same password as before."); r.onsaved = () => { s.kept = stamp; }; return r;
  },

  // ---------- putting it together
  /** Draws the buttons again round the pages. light: only the row of colours and sizes. */
  tools(light) {
    if (at !== this.key || (history.state || {}).done || !this.parts || !this.box || !this.box.isConnected) return; if (wide !== !!this.parts.desk) return show(); const P = this.parts, top = $(".scroll") && $(".scroll").scrollTop;
    const swap = k => { if (k === "list" && this.boardOf === this.s.order && this.board.isConnected) return this.boardNow(); const n = P[k + "_"](); P[k].replaceWith(n); P[k] = n; }; for (const k of light ? ["row"] : wide ? ["list", "bar", "right"] : ["top", "mid", "row", "bar"]) swap(k); this.box.classList.toggle("nopan", ["ink", "hl"].includes(this.s.tool)); this.box.dataset.tool = this.s.tool;
    if (top != null && $(".scroll")) $(".scroll").scrollTop = top; this.where(); if (wide) this.current(); this.ready(); this.pop(); headings(); crisp();
  },
  soft() { this.boardOf = null; this.tools(); },
  /** The small pages. They're only made again when their order changed; else just what's picked. */
  boardNow() {
    const s = this.s; if (this.board && this.boardOf === s.order && this.boardWide === wide) $$(".page", this.board).forEach((k, n) => { const on = s.sel.has(s.order[n].i); k.classList.toggle("on", on); k.setAttribute("aria-pressed", String(on)); });
    else { this.board = el("div.scroll.thumbs", pageBoard(this, s.doc)); this.boardOf = s.order; this.boardWide = wide; } return this.board;
  },
  /** The whole screen for this tool once a PDF is open. */
  full() {
    const s = this.s, view = this.sheets(), y = this.top || 0; queueMicrotask(() => { if (!view.isConnected) return; if (!s.zoom) this.fit(); view.scrollTop = y; this.where(); if (wide) this.current(); this.ready(); this.box.classList.toggle("nopan", ["ink", "hl"].includes(s.tool)); this.box.dataset.tool = s.tool; crisp(); this.pump(); }); this.moved_ = null;
    const P = this.parts = { desk: wide }, change = () => ends(this, s.doc.name, () => choose(PDFS, false, f => this.take(f)));
    if (wide) {
      P.list_ = () => el("div.card.vlist", el("h2", "Pages"), this.boardNow());
      P.bar_ = () => { this.un = round("undo", "Undo", () => this.undo()); this.re = round("redo", "Redo", () => this.redo()); return el("div.vbar", this.un, this.re, this.keepFind(), this.zooms()); };
      P.row_ = () => el("div.vrow", this.row());
      P.right_ = () => { P.row = P.row_(); const h = this.hint(); return el("div.card.opts", el("h2", "Fill and sign"), el("div.g2", Object.entries(KINDS).map(([k, [t, ic]]) => { const b = btn(t, () => this.tool(k), { ic }); if (s.tool === k) b.classList.add("sel"); b.setAttribute("aria-pressed", String(s.tool === k)); return b; })), P.row, h && el("div.note.hintd", h), el("h2.next", "Pages"), el("div.g2", this.acts().map(([ic, t, f, off, on]) => { const b = btn(t, f, { ic, off }); if (on) b.classList.add("sel"); return b; }))); };
      P.list = P.list_(); P.bar = P.bar_(); P.right = P.right_();
      return el("div.vd", P.list, el("div.card.vmain", el("div.head", el("h2.cut.grow", raw(s.doc.name)), change()), P.bar, el("div.vwrap", view), el("div.vfoot", this.pill(), this.zooms())), el("div.rt", P.right, this.foot()));
    }
    const go = this.foot().querySelector(".go"); go.classList.add("sm"); this.go = go; this.un = this.re = null;
    P.top_ = () => s.find ? el("div.top.tool", round("p_left", "Back", () => { s.find = null; this.all(); this.tools(); }), this.keepFind()) :
      el("div.top.tool", round("p_left", "Back", () => history.back()), el("h1.grow.cut.fname", raw(s.doc.name)), xBtn(this, s.doc.name), s.hist.length > 0 && round("undo", "Undo", () => this.undo()), s.fwd.length > 0 ? round("redo", "Redo", () => this.redo()) : !s.tool && !s.pages && round("search", "Find", () => { s.find = { q: "", hits: [], at: 0 }; this.tools(); this.finder.focus(); }), go);
    P.mid_ = () => { if (s.pages) { view.hidden = true; return el("div.vpages", this.boardNow()); } view.hidden = false; const h = this.hint(); return el("div.vfl", h && !this.typing && !(s.on && s.tool === "tick") ? el("div.hintp", h) : !s.tool && !s.on ? this.pill() : el("span")); };
    P.row_ = () => { if (s.pages) return el("div.vacts", this.acts().map(([ic, t, f, off, on]) => el("button" + (on ? ".on" : ""), { type: "button", disabled: off, onclick: f }, icon(ic), el("span", t)))); const r = this.row(); return el("div.vrow", { hidden: !r.length }, r); };
    P.bar_ = () => { const m = this.get(s.on), lit = s.pages ? "pages" : m ? m.k : s.tool; return el("div.vtabs", ["text", "hl", "note", "ink", "sign"].map(k => [k, ...KINDS[k]]).concat([["pages", "Pages", "pages"]]).map(([k, t, ic]) => el("button" + (lit === k || lit === "tick" && k === "text" ? ".on" : ""), { type: "button", ariaPressed: String(lit === k), onclick: () => { if (k !== "pages") return this.tool(k); this.stopTyping(); s.pages = !s.pages; s.tool = ""; s.find = null; if (s.on) { const m = this.get(s.on); s.on = null; m && this.again(m.i); } if (s.pages) s.sel = new Set([s.order[s.page].i]); this.tools(); if (!s.pages) { this.fit(); this.box.scrollTop = this.top || 0; } } }, icon(ic), el("span", t)))); };
    P.top = P.top_(); P.mid = P.mid_(); P.row = P.row_(); P.bar = P.bar_(); return [P.top, el("div.vwrap", view, P.mid), P.row, P.bar];
  },
  /** The search box is kept while the rest is drawn again, so the cursor stays in it. */
  keepFind() { const b = this.findEl; if (b && b.s === this.s && b.wide === wide && this.s.find && this.finder.value === this.s.find.q) return b; const n = this.findEl = this.findBox(); n.s = this.s; n.wide = wide; return n; },
};
addEventListener("keydown", e => {
  const T = TOOLS.edit; if (at !== "edit" || !T.s.doc || (history.state || {}).done || $(".shade") || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "") && !document.activeElement.readOnly) return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey;
  if (c && k === "z") { e.preventDefault(); e.shiftKey ? T.redo() : T.undo(); } else if (c && k === "y") { e.preventDefault(); T.redo(); } else if ((k === "delete" || k === "backspace") && T.s.on) { e.preventDefault(); T.remove(); } else if (k === "escape") { if (T.s.on) T.pick(null); else if (T.s.tool) T.tool(T.s.tool); }
  else if (c && k === "f") { e.preventDefault(); if (!wide && !T.s.find) { T.s.find = { q: "", hits: [], at: 0 }; T.tools(); } T.finder.focus(); T.finder.select(); } else if (c && (k === "=" || k === "+")) { e.preventDefault(); T.zoomTo(T.z * 1.2); } else if (c && k === "-") { e.preventDefault(); T.zoomTo(T.z / 1.2); } else if (c && k === "0") { e.preventDefault(); T.s.zoom = 0; T.fit(); T.zlabel(); }
});
// A sideways swipe where there's nothing to scroll sideways makes some browsers go back a page: not in the middle of editing.
let swipe = null; addEventListener("touchstart", e => { const t = e.touches[0]; swipe = e.touches.length === 1 && document.body.classList.contains("viewing") ? [t.clientX, t.clientY] : null; }, { passive: true });
addEventListener("touchmove", e => {
  if (!swipe || !e.cancelable || e.touches.length !== 1) return; const t = e.touches[0], dx = t.clientX - swipe[0], dy = t.clientY - swipe[1]; if (Math.hypot(dx, dy) < 3) return; swipe = null; if (Math.abs(dx) <= Math.abs(dy)) return;
  for (let k = e.target; k && k.nodeType === 1; k = k.parentElement) if (k.matches("input, textarea") || k.scrollWidth > k.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(k).overflowX) && (dx > 0 ? k.scrollLeft > 0 : k.scrollLeft < k.scrollWidth - k.clientWidth - 1)) return; e.preventDefault();
}, { passive: false });
// The keyboard on a phone covers the page instead of making it shorter: this keeps the tools and what's typed above it.
if (window.visualViewport) { const room = () => { const on = document.body.classList.contains("viewing"); document.body.style.height = on && visualViewport.scale < 1.02 && innerHeight - visualViewport.height > 80 ? visualViewport.height + "px" : ""; if (on) scrollTo(0, 0); }; visualViewport.addEventListener("resize", room); }
