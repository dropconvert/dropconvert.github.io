// Crop and Rotate for a photo that's being converted. The photo itself is never touched: what was picked is kept beside it (f.fix) and done while exporting.
"use strict";
ICONS.crop = ["8,4.5 8,16 19.5,16", "4.5,8 16,8 16,19.5"].map(p => `<polyline points="${p}" fill="none" stroke="currentColor" stroke-width="1.8"/>`).join("");
/** f.fix: { turn: quarter turns to the right, box: [left, top, right, bottom] of the turned picture, 0 to 1 } */
const wideOf = im => im.naturalWidth || im.width || 1000, highOf = im => im.naturalHeight || im.height || 1000;
/** How big what's left of a w × h picture is. */
function leftOf(w, h, fix) { if (!fix) return [w, h]; const [W, H] = fix.turn % 2 ? [h, w] : [w, h], b = fix.box; return [Math.max(1, Math.round((b[2] - b[0]) * W)), Math.max(1, Math.round((b[3] - b[1]) * H))]; }
/** Draws what's left of the picture so that it fills w × h. */
function paint(g, im, w, h, fix) {
  if (!fix) return g.drawImage(im, 0, 0, w, h); const b = fix.box, W = w / (b[2] - b[0]), H = h / (b[3] - b[1]), t = fix.turn;
  g.save(); g.translate(-b[0] * W + (t === 1 || t === 2 ? W : 0), -b[1] * H + (t > 1 ? H : 0)); g.rotate(t * Math.PI / 2); t % 2 ? g.drawImage(im, 0, 0, H, W) : g.drawImage(im, 0, 0, W, H); g.restore();
}
// ---------- an exact size, and under a size (Convert images): for websites that only take "600 x 600, under 240 KB"
/** What was typed, as a whole number that makes sense, or 0. */
const typed = (v, most) => { const n = Math.round(+String(v || "").replace(",", ".")); return n >= 1 ? Math.min(n, most) : 0; };
const SIZING = {
  on: s => s.side === "exact" || !!s.max, w: s => typed(s.w, 8000), h: s => typed(s.h, 8000),
  /** The most a file may be, in bytes, 0 for any. (1 KB is 1000 here: then it passes whichever way a website counts) */
  most: s => s.max === "own" ? Math.round((+String(s.own || "").replace(",", ".") || 0) * (s.unit === "MB" ? 1e6 : 1e3)) : s.max || 0,
  ready: s => (s.side !== "exact" || SIZING.w(s) || SIZING.h(s)) && (s.max !== "own" || SIZING.most(s) >= 1000),
  both: s => s.side === "exact" && SIZING.w(s) && SIZING.h(s) ? SIZING.w(s) / SIZING.h(s) : 0,
  /** What's kept of a photo: what was cropped, and of that the middle that has the shape asked for. */
  fix(s, f) {
    const r = SIZING.both(s); if (!r) return f.fix; const [w, h] = f.full || [f.w, f.h], [a, b] = leftOf(w, h, f.fix), t = f.fix ? f.fix.turn : 0, x = f.fix ? f.fix.box : [0, 0, 1, 1]; if (Math.abs(a / b / r - 1) < .004) return f.fix;
    const kw = a / b > r ? b * r / a : 1, kh = a / b > r ? 1 : a / r / b, W = x[2] - x[0], H = x[3] - x[1]; return { turn: t, box: [x[0] + W * (1 - kw) / 2, x[1] + H * (1 - kh) / 2, x[2] - W * (1 - kw) / 2, x[3] - H * (1 - kh) / 2] };
  },
  /** How big it comes out, before it has to fit under a size. */
  out(s, f) {
    const [w, h] = leftOf(...(f.full || [f.w, f.h]), SIZING.fix(s, f)), W = SIZING.w(s), H = SIZING.h(s); if (s.side !== "exact") { const z = s.side ? Math.min(1, s.side / Math.max(w, h)) : 1; return [Math.max(1, Math.round(w * z)), Math.max(1, Math.round(h * z))]; }
    return W && H ? [W, H] : W ? [W, Math.min(8000, Math.max(1, Math.round(h * W / w)))] : H ? [Math.min(8000, Math.max(1, Math.round(w * H / h))), H] : [w, h];
  }
};
/** Is it right already? Then it goes through untouched. */
const asItIs = (s, t, f) => { const [w, h] = SIZING.out(s, f), m = SIZING.most(s); return !SIZING.fix(s, f) && f.kind === t && w === f.w && h === f.h && (!m || f.size <= m); };
async function encoded(c, type, q) {
  if (type !== "heic" && (type !== "webp" || WEBP)) return new Promise((ok, bad) => c.toBlob(b => b && b.type === MIME[type] ? ok(b) : bad(new Error("make")), MIME[type], q));
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data.buffer; return new Blob([(await codec(type, { rgba: d, w: c.width, h: c.height, q: Math.round(q * 100) }, [d])).bytes], { type: MIME[type] });
}
/** A photo made to an exact size, or as good as it can be under a size: first by saving it lighter, then, if its size is free, smaller. over: it can't be done. */
async function sizedPicture(f, type, s) {
  const most = SIZING.most(s), fix = SIZING.fix(s, f), exact = s.side === "exact", [w, h] = SIZING.out(s, f), [kw] = leftOf(...(f.full || [f.w, f.h]), fix), small = exact && w > kw * 1.05;
  if (asItIs(s, type, f)) return { blob: new Blob([s.place || !(f.meta && f.meta.gps) ? f.file : await META.noPlace(f.file)], { type: MIME[type] }), w, h };
  const im = await pictureOf(f.file), c = el("canvas"), g = c.getContext("2d"), limit = type === "heic" || type === "webp" && !WEBP ? IOS ? 16.7e6 : 50e6 : IOS ? 16.7e6 : 100e6, done = async q => META.write(await encoded(c, type, q), f.meta, s.place);
  if (exact && w * h > limit) throw new Error("make"); let z = Math.min(1, Math.sqrt(limit / (w * h)), !most || exact ? 1 : Math.sqrt(most / (type === "png" ? .4 : type === "heic" ? .045 : .09) / (w * h))), blob = null, best = null, at_ = null;
  try {
    for (let n = 0, ups = 0; n < 12; n++) {
      c.width = Math.max(1, Math.round(w * z)); c.height = Math.max(1, Math.round(h * z)); if (type === "jpg") { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); } g.imageSmoothingQuality = "high"; paint(g, im, c.width, c.height, fix);
      let fits = null; blob = await done(type === "webp" ? .9 : .92); if (!most || blob.size <= most) fits = blob;
      else if (type === "jpg" || type === "webp") { let lo = exact ? .04 : .55, hi = .9; blob = await done(lo); if (blob.size <= most) { fits = blob; for (let i = 0; i < 5; i++) { const q = (lo + hi) / 2, b = await done(q); if (b.size <= most) { fits = b; lo = q; } else hi = q; } } }
      if (fits) { best = fits; at_ = [c.width, c.height]; if (!most || exact || z >= 1 || fits.size > most * .75 || ups++ > 2) break; z = Math.min(1, z * Math.min(2, Math.sqrt(most / fits.size) * .96)); continue; } // (well under it: there's room for a bigger one)
      if (best || exact || Math.max(c.width, c.height) <= 48) break; z *= Math.min(.9, Math.sqrt(most / blob.size) * .97);
    }
    return { blob: best || blob, w: at_ ? at_[0] : c.width, h: at_ ? at_[1] : c.height, over: !best, small, less: !exact && !most && z < 1 };
  } finally { c.width = c.height = 0; }
}
/** The two boxes for an exact size, and the one for a size of your own. (Typing doesn't draw the page again, or the box would lose the cursor.) */
function sizeBox(T, k, label, end) {
  const s = T.s, i = el("input", { type: "text", inputMode: "decimal", value: s[k] || "", maxLength: 6, placeholder: label, ariaLabel: label, autocomplete: "off", enterKeyHint: "done", oninput: e => { s[k] = e.target.value; sizesNow(T); }, onkeydown: e => e.key === "Enter" && e.target.blur() });
  return el("div.box.szb", i, end && el("span.suf", raw(end)));
}
/** What to know about the size that's typed. */
function sizeNote(s) {
  const l = (s.list || []).filter(f => f.w); if (l.some(f => SIZING.out(s, f)[0] > leftOf(...(f.full || [f.w, f.h]), SIZING.fix(s, f))[0] * 1.05)) return "That's bigger than the photo, so it may look soft.";
  return l.some(f => SIZING.fix(s, f) !== f.fix) ? "The middle is kept. Tap Crop to keep another part." : "Leave one empty to keep the photo's shape.";
}
function sizesNow(T) { const s = T.s; if ($(".szm")) $(".szm").textContent = tr(sizeNote(s)); if (T.go && T.running == null) T.go.disabled = !SIZING.ready(s) || !(s.list || []).every(f => f.thumb); for (const f of s.list || []) f.cut = SIZING.both(s) ? SIZING.fix(s, f) : null; if (near && near.el && near.el.isConnected) seeBig(); }
const turned = fix => { const { turn, box: b } = fix || { turn: 0, box: [0, 0, 1, 1] }; return { turn: (turn + 1) % 4, box: [1 - b[3], b[0], 1 - b[1], b[2]] }; };
/** The photo last worked on, opened once and kept at a size for the screen: opening a big PNG again for every tap took a phone a second or more (the owner's find).
 *  c: all of it, el: what's on screen, fine: a sharper one of a small crop. */
let near = null;
const nearTo = (f, im) => { near = { f, c: toCanvas(im, 1.5e6), el: null, fine: null }; return near.c; };
/** Draws what's on screen again, in place. */
function seeBig() {
  const { f, c } = near, fine = f.cut ? null : near.fine, s = fine ? fine.c : c, fix = fine ? { turn: ((f.fix ? f.fix.turn : 0) - fine.turn + 4) % 4, box: [0, 0, 1, 1] } : f.cut || f.fix, [w, h] = leftOf(s.width, s.height, fix), e = near.el ||= el("canvas", { ariaHidden: "true" }), g = e.getContext("2d");
  e.width = w; e.height = h; g.imageSmoothingQuality = "high"; paint(g, s, w, h, fix); e.fix = JSON.stringify(f.cut || f.fix); return e;
}
/** The big picture for the page. If it isn't the one in hand, it's opened first. */
function bigOf(T, f) {
  if (near && near.f === f) return near.el && near.el.fix === JSON.stringify(f.cut || f.fix) ? near.el : seeBig();
  if (!f.making && f.w) { f.making = true; pictureOf(f.file).then(im => { if ((T.s.list || []).includes(f)) nearTo(f, im); }, e => console.warn(e)).then(() => { f.making = false; if (near && near.f === f) T.draw(); }); }
  return el("div.spin");
}
/** How far the small picture has to be turned: a square one, so that's exact, and nothing has to be drawn. */
const thumbTurn = f => ((f.fix ? f.fix.turn : 0) - (f.thumbAt || 0) + 4) % 4;
/** Keeps what was picked and shows it at once. (cropped: what's left of it changed too, so its small picture is made again) */
async function fixPhoto(T, f, fix, cropped) {
  f.full ??= [f.w, f.h]; const plain = !fix.turn && fix.box.every((v, i) => Math.abs(v - (i > 1)) < 1e-6);
  if (plain) delete f.fix; else f.fix = fix; [f.w, f.h] = leftOf(...f.full, f.fix); if (cropped && near && near.f === f) near.fine = null; T.draw(); if (!cropped) return;
  const n = f.crops = (f.crops || 0) + 1, now = f.fix, turn = now ? now.turn : 0, mine_ = () => n === f.crops && (T.s.list || []).includes(f);
  try {
    const c = near && near.f === f ? near.c : nearTo(f, await pictureOf(f.file)), small = await canvasBlob(toCanvas(c, 40000, now), .8); if (!mine_()) return; URL.revokeObjectURL(f.thumb); f.thumb = URL.createObjectURL(small); f.thumbAt = turn; T.draw();
    const [w, h] = leftOf(c.width, c.height, now); if (w * h > 4e5 || w >= f.w || !near.el || !near.el.isConnected) return; // (a small piece of a big photo would look soft)
    await new Promise(ok => setTimeout(ok, 300)); if (!mine_() || !near || near.f !== f) return; const im = await pictureOf(f.file); if (!mine_() || !near || near.f !== f) return; near.fine = { c: toCanvas(im, 1.2e6, now), turn }; seeBig();
  } catch (e) { oops(e, f.name); }
}
/** The two buttons: round ones in a row, with words under a big photo. */
function fixBtns(T, f, words) {
  const can = go => () => { if (T.running == null && f.w) go(); }, one = (t, ic, go) => { const b = words ? btn(t, can(go), { ic, off: !f.w }) : round(ic, t, can(go), !f.w); b.title = tr(t); b.classList.add("fx_" + ic); return b; };
  return [one("Crop", "crop", () => cropIt(T, f)), one("Rotate", "rotate", () => fixPhoto(T, f, turned(f.fix)))];
}
/** One photo on a computer: big, with the buttons under it (the owner's C). */
const bigPhoto = (T, f) => el("div.pvw", el("div.pvp", bigOf(T, f)), el("div.edt", fixBtns(T, f, true)));
/** As in the Windows app: Free, Square, 4:3, 16:9 (on their side for an upright photo), the size, Reset. It fills a phone's screen (the owner's ask: a big preview). */
function cropIt(T, f) {
  const full = f.full || [f.w, f.h], own = SIZING.both(T.s), clamp = (v, a, b) => Math.min(b, Math.max(a, v)); const first = own ? SIZING.fix(T.s, f) : f.fix; let fix = first ? { turn: first.turn, box: [...first.box] } : { turn: 0, box: [0, 0, 1, 1] }, shape = own ? "own" : 0, im = null, gone = false;
  const pic = el("canvas"), hole = el("div.hole"), dim = el("div.dim", hole), frame = el("div.frame", ["nw", "ne", "sw2", "se"].map(c => el("i." + c))), crp = el("div.crp", { hidden: true }, pic, dim, frame), stage = el("div.stage", el("div.spin"), crp), size = el("span.muted.small.csize"), shapes = el("div");
  const W = () => fix.turn % 2 ? full[1] : full[0], H = () => fix.turn % 2 ? full[0] : full[1], ratio = () => !shape ? 0 : shape === "own" ? own : shape === 1 ? 1 : H() > W() ? 1 / shape : shape;
  const put = () => { const b = fix.box, at_ = `left:${b[0] * 100}%;top:${b[1] * 100}%;width:${(b[2] - b[0]) * 100}%;height:${(b[3] - b[1]) * 100}%`; hole.style.cssText = frame.style.cssText = at_; size.textContent = leftOf(...full, fix).join(" × ") + (own ? " → " + SIZING.w(T.s) + " × " + SIZING.h(T.s) : "") + " px"; };
  const fit = () => { const r = stage.getBoundingClientRect(), z = Math.min((r.width - 24) / W(), (r.height - 24) / H(), wide ? 2 : 9); if (z > 0) { crp.style.width = Math.round(W() * z) + "px"; crp.style.height = Math.round(H() * z) + "px"; } };
  const draw = () => { if (!im) return; const k = Math.min(1, Math.sqrt(1.5e6 / (W() * H()))); pic.width = Math.max(1, Math.round(W() * k)); pic.height = Math.max(1, Math.round(H() * k)); const g = pic.getContext("2d"); g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, pic.width, pic.height); paint(g, im, pic.width, pic.height, { turn: fix.turn, box: [0, 0, 1, 1] }); fit(); put(); };
  const toShape = () => { let w = 1, h = W() / ratio() / H(); if (h > 1) { h = 1; w = H() * ratio() / W(); } fix.box = [(1 - w) / 2, (1 - h) / 2, (1 + w) / 2, (1 + h) / 2]; put(); };
  const pickShape = () => shapes.replaceChildren(own ? "" : seg([[0, "Free"], [1, "Square"], [4 / 3, "4:3"], [16 / 9, "16:9"]], shape, v => { shape = v; pickShape(); if (v) toShape(); })); // (an exact size has its own shape)
  crp.addEventListener("pointerdown", e => {
    if (crp.on != null || e.button) return; e.preventDefault(); crp.on = e.pointerId; crp.setPointerCapture(e.pointerId);
    const q = crp.getBoundingClientRect(), at_ = m => [(m.clientX - q.left) / q.width, (m.clientY - q.top) / q.height], s = at_(e), b0 = [...fix.box], c = e.target.matches(".frame i") ? e.target.className : "", min = [Math.min(1, 44 / q.width), Math.min(1, 44 / q.height)];
    const off = c ? [(/w/.test(c) ? b0[0] : b0[2]) - s[0], (/n/.test(c) ? b0[1] : b0[3]) - s[1]] : [0, 0]; // (the corner stays where it is under the finger)
    crp.onpointermove = m => {
      if (m.pointerId !== crp.on) return; const p = at_(m), w = b0[2] - b0[0], h = b0[3] - b0[1];
      if (!c) { const x = clamp(b0[0] + p[0] - s[0], 0, 1 - w), y = clamp(b0[1] + p[1] - s[1], 0, 1 - h); fix.box = [x, y, x + w, y + h]; return put(); }
      const left = /w/.test(c), top = /n/.test(c), ax = left ? b0[2] : b0[0], ay = top ? b0[3] : b0[1], mw = left ? ax : 1 - ax, mh = top ? ay : 1 - ay; let nw = clamp((p[0] + off[0] - ax) * (left ? -1 : 1), Math.min(min[0], mw), mw), nh = clamp((p[1] + off[1] - ay) * (top ? -1 : 1), Math.min(min[1], mh), mh);
      if (shape) { const k = W() / H() / ratio(); nw = Math.min(Math.max(nw, nh / k), mw, mh / k); nh = nw * k; }
      fix.box = [left ? ax - nw : ax, top ? ay - nh : ay, left ? ax : ax + nw, top ? ay : ay + nh]; put();
    };
    crp.onpointerup = crp.onpointercancel = m => { if (m.pointerId === crp.on) { crp.on = null; crp.onpointermove = crp.onpointerup = crp.onpointercancel = null; } };
  });
  const eye = new ResizeObserver(() => im && fit());
  sheet(shut => [el("div.head.shutter", el("h2.grow", "Crop"), round("p_x", "Close", () => shut())), stage, shapes,
    el("div.cbar", size, btn("Rotate", () => { fix = turned(fix); if (own) toShape(); draw(); }, { ic: "rotate" }), btn("Reset", () => { fix = { turn: 0, box: [0, 0, 1, 1] }; shape = own ? "own" : 0; pickShape(); if (own) toShape(); draw(); }, { ic: "undo" }), btn("Done", () => { if (!im) return; shut(); fixPhoto(T, f, fix, true); }, { cls: "blue" }))], { onclose: () => { gone = true; eye.disconnect(); im = null; pic.width = pic.height = 0; } });
  stage.closest(".modal").classList.add("cropper"); pickShape(); put(); crisp(); eye.observe(stage);
  const start = c => { im = c; $(".spin", stage).remove(); crp.hidden = false; draw(); };
  if (near && near.f === f) start(near.c); else pictureOf(f.file).then(p => { if (!gone) start(nearTo(f, p)); }, e => { if (!gone) { stage.closest(".shade").remove(); gone = true; oops(e, f.name); } });
}
