// DropConvert for phones. Everything happens on the device: files go from the picker to worker.js and back, nowhere else.
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
/** el("div.row", {onclick}, child, "text"): text is put in the person's language; raw() is for their own words, like file names. */
const raw = s => document.createTextNode(s);
function el(tag, props, ...kids) {
  const [name, ...cls] = tag.split("."), e = document.createElement(name || "div"); if (cls.length) e.className = cls.join(" ");
  if (props && (props.nodeType || typeof props !== "object" || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props || {}) { let v = props[k]; if (v == null || v === false) continue; if (k === "ariaLabel" || k === "placeholder") v = tr(v); if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "style") e.style.cssText = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); }
  for (const k of kids.flat(3)) if (k != null && k !== false) e.append(tr(k));
  return e;
}
const SVG = "http://www.w3.org/2000/svg";
function icon(k, cls) { const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", k === "logo" ? "0 0 256 256" : "0 0 24 24"); s.setAttribute("aria-hidden", "true"); if (cls) s.setAttribute("class", cls); s.innerHTML = ICONS[k]; s.k = k; return s; }
const btn = (text, onclick, { cls = "", ic, off } = {}) => el("button.btn" + (cls && "." + cls.split(" ").join(".")), { onclick, disabled: off, type: "button" }, ic && icon(ic), text);
const round = (ic, label, onclick, off) => el("button.rb", { onclick, type: "button", ariaLabel: label, disabled: off }, icon(ic));
const seg = (items, value, pick) => el("div.seg", { role: "radiogroup" }, items.map(([v, t]) => el("button" + (v === value ? ".on" : ""), { type: "button", role: "radio", ariaChecked: String(v === value), onclick: () => pick(v) }, t)));
const point = n => n.toLocaleString(LANG, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** Seconds, with a thin space before the s (the owner's ask: a normal one is too wide). */
const sec = n => n + "\u202fs";
const kb = n => n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : point(n / 1048576) + " MB";
const many = (n, one, more = one + "s") => n + " " + (n === 1 ? one : more);
const bare = n => n.replace(/\.[^.]{1,5}$/, "");
const clean = (n, or) => n.replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "").slice(0, 120) || or;
const DEVICE = matchMedia("(pointer: coarse)").matches && !/Windows NT/.test(navigator.userAgent) ? "phone" : "computer";
/** The name, in the Windows app's letters. Only Windows has that font (Segoe UI Bold), so everywhere else its outline is drawn: a phone's own font gave the e another shape. */
const NAME = ["M13.3 24H9.6V22.35H9.55Q8.29 24.29 5.84 24.29Q3.59 24.29 2.21 22.71Q0.84 21.12 0.84 18.27Q0.84 15.29 2.36 13.5Q3.87 11.71 6.32 11.71Q8.64 11.71 9.55 13.37H9.6V6.23H13.3ZM9.67 18.16V17.26Q9.67 16.09 8.99 15.32Q8.31 14.54 7.22 14.54Q5.99 14.54 5.3 15.51Q4.61 16.48 4.61 18.16Q4.61 19.75 5.27 20.6Q5.94 21.46 7.12 21.46Q8.25 21.46 8.96 20.55Q9.67 19.65 9.67 18.16ZM23.95 15.34Q23.28 14.98 22.39 14.98Q21.18 14.98 20.5 15.86Q19.82 16.75 19.82 18.27V24H16.12V12H19.82V14.23H19.87Q20.75 11.79 23.03 11.79Q23.62 11.79 23.95 11.93ZM31.09 24.29Q28.09 24.29 26.37 22.61Q24.65 20.93 24.65 18.05Q24.65 15.07 26.44 13.39Q28.22 11.71 31.25 11.71Q34.24 11.71 35.94 13.39Q37.64 15.07 37.64 17.84Q37.64 20.82 35.89 22.56Q34.13 24.29 31.09 24.29ZM31.18 14.54Q29.87 14.54 29.14 15.45Q28.42 16.35 28.42 18Q28.42 21.46 31.2 21.46Q33.86 21.46 33.86 17.91Q33.86 14.54 31.18 14.54ZM43.49 22.61H43.44V29.52H39.74V12H43.44V13.8H43.49Q44.86 11.71 47.35 11.71Q49.68 11.71 50.95 13.31Q52.22 14.91 52.22 17.66Q52.22 20.66 50.74 22.48Q49.26 24.29 46.8 24.29Q44.63 24.29 43.49 22.61ZM43.39 17.68V18.64Q43.39 19.89 44.04 20.67Q44.7 21.46 45.76 21.46Q47.03 21.46 47.73 20.48Q48.42 19.5 48.42 17.71Q48.42 14.54 45.96 14.54Q44.83 14.54 44.11 15.4Q43.39 16.27 43.39 17.68Z", "M63.42 23.57Q62.16 24.29 59.8 24.29Q57.03 24.29 55.32 22.62Q53.61 20.94 53.61 18.29Q53.61 15.23 55.44 13.47Q57.28 11.71 60.35 11.71Q62.47 11.71 63.42 12.27V15.41Q62.26 14.54 60.83 14.54Q59.23 14.54 58.3 15.47Q57.37 16.41 57.37 18.05Q57.37 19.64 58.26 20.55Q59.15 21.46 60.71 21.46Q62.09 21.46 63.42 20.59ZM71.26 24.29Q68.26 24.29 66.54 22.61Q64.83 20.93 64.83 18.05Q64.83 15.07 66.61 13.39Q68.39 11.71 71.43 11.71Q74.41 11.71 76.11 13.39Q77.81 15.07 77.81 17.84Q77.81 20.82 76.06 22.56Q74.31 24.29 71.26 24.29ZM71.36 14.54Q70.04 14.54 69.32 15.45Q68.59 16.35 68.59 18Q68.59 21.46 71.38 21.46Q74.04 21.46 74.04 17.91Q74.04 14.54 71.36 14.54ZM91.5 24H87.81V17.33Q87.81 14.54 85.82 14.54Q84.86 14.54 84.24 15.28Q83.62 16.02 83.62 17.16V24H79.91V12H83.62V13.9H83.66Q84.99 11.71 87.52 11.71Q91.5 11.71 91.5 16.65ZM105.56 12 101.1 24H96.88L92.62 12H96.58L98.67 19.39Q99.02 20.65 99.08 21.53H99.13Q99.21 20.7 99.56 19.46L101.69 12ZM117.62 19.05H109.8Q109.98 21.67 113.09 21.67Q115.07 21.67 116.57 20.73V23.4Q114.9 24.29 112.24 24.29Q109.34 24.29 107.73 22.68Q106.13 21.07 106.13 18.19Q106.13 15.2 107.86 13.45Q109.6 11.71 112.13 11.71Q114.75 11.71 116.19 13.27Q117.62 14.82 117.62 17.5ZM114.19 16.78Q114.19 14.2 112.1 14.2Q111.21 14.2 110.56 14.94Q109.91 15.68 109.77 16.78ZM127.35 15.34Q126.69 14.98 125.8 14.98Q124.59 14.98 123.91 15.86Q123.23 16.75 123.23 18.27V24H119.53V12H123.23V14.23H123.28Q124.16 11.79 126.44 11.79Q127.03 11.79 127.35 11.93ZM136.4 23.86Q135.58 24.29 133.93 24.29Q130.01 24.29 130.01 20.23V14.73H128.07V12H130.01V9.41L133.71 8.36V12H136.4V14.73H133.71V19.58Q133.71 21.46 135.19 21.46Q135.78 21.46 136.4 21.12Z"];
const wordmark = more => { const w = el("div.word" + more); if (/Windows/.test(navigator.userAgent)) w.append("drop", el("i", "convert")); else w.innerHTML = `<svg viewBox="0 0 136.63 32" role="img" aria-label="dropconvert"><path fill="currentColor" d="${NAME[0]}"/><path fill="var(--accent)" d="${NAME[1]}"/></svg>`; return w; };
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;

// ---------- the worker
let W = null, sent = 0, early = null; const waiting = new Map();
function boot() {
  if (W) return; W = new Worker("worker.js", { type: "module" }); early = []; // (what's asked before the engine is up waits here, or it would be lost)
  W.onmessage = ({ data: d }) => { if (d.ready) { saveOffline(); const q = early; early = null; for (const m of q) W.postMessage(...m); return; } const w = waiting.get(d.n); if (!w) return; if ("p" in d) return w.step && w.step(d.p); waiting.delete(d.n); if (d.e) { const e = new Error(d.e); e.why = d.why; w.bad(e); } else w.ok(d.r); };
  W.onerror = e => { e.preventDefault(); W = null; for (const w of waiting.values()) w.bad(new Error("engine")); waiting.clear(); };
}
const work = (op, a, move = [], step) => new Promise((ok, bad) => { boot(); const n = ++sent; waiting.set(n, { ok, bad, step }); early ? early.push([{ n, op, a }, move]) : W.postMessage({ n, op, a }, move); });

/** WebP and HEIC, in a worker of their own (convert.js). It's let go once it has nothing to do: it holds on to a lot of memory. */
let CW = null, codes = 0; const coding = new Map();
const codec = (op, a, move = []) => new Promise((ok, bad) => {
  if (!CW) { const w = CW = new Worker("convert.js", { type: "module" }), end = k => { coding.delete(k); clearTimeout(w.rest); w.rest = setTimeout(() => { if (!coding.size && CW === w) { w.terminate(); CW = null; } }, 8000); };
    w.onmessage = ({ data: d }) => { const k = coding.get(d.n); if (!k) return; end(d.n); d.e ? k[1](new Error(d.e)) : k[0](d.r); }; w.onerror = e => { e.preventDefault(); CW = null; for (const k of coding.values()) k[1](new Error("engine")); coding.clear(); w.terminate(); }; }
  const n = ++codes; coding.set(n, [ok, bad]); CW.postMessage({ n, op, a }, move);
});

// ---------- boxes
function sheet(kids, { stay, onclose } = {}) {
  const shut = v => { s.remove(); removeEventListener("keydown", key); onclose && onclose(v); }, key = e => e.key === "Escape" && shut(null);
  const s = el("div.shade", { onclick: e => e.target === s && !stay && shut(null) }, el("div.modal", { role: "dialog", ariaModal: "true" }, kids(shut)));
  document.body.append(s); addEventListener("keydown", key); crisp(); return shut;
}
const tell = (title, text, bad = true) => new Promise(ok => sheet(shut => [el("div.say" + (bad ? ".bad" : ""), icon(bad ? "alert" : "info"), el("div", el("h2", title), text && el("p", text))), el("div.btns", btn("OK", () => shut(), { cls: "blue" }))], { onclose: ok }));
const WORDS = { video: "This " + DEVICE + " can't read this kind of video.", gif: "It may be damaged, or not really a GIF.", nomp4: "This browser can't make an MP4. Try Chrome, or Safari on an iPhone.", damaged: "It may be damaged, or not really a PDF.", nosound: "There's no sound in this video, or this browser can't read it.", longsound: "That's too long for a WAV here. Pick M4A, or use the Windows app.", notext: "It has no text in it. It's probably a scan, which is a picture of a page.", photo: "This " + DEVICE + " can't read this kind of picture.", make: "This browser ran out of room for a picture that big. Try a smaller size.", engine: "The PDF part of the app didn't load. Check the connection and open the page again. A very old browser can't run it." };
Object.assign(WORDS, { arcbad: "It may be damaged, or only part of it.", arcempty: "There are no files in it.", arclocked: "It has a password. This page can only open locked ZIPs, not a locked RAR or 7Z.", arcload: "The part that opens these files didn't load. Check the connection and try again.", arcbig: "It's too big for this browser to open. Try a program on your computer.", arcread: "A file couldn't be read. Try adding it again.", zipbig: "That's too much for one ZIP here. Try it in two parts." });
const oops = (e, name) => { console.warn(e, e.why || ""); return tell(name ? "Couldn't open " + name : "That didn't work", WORDS[e.message] || (e.name === "NotReadableError" ? "The file couldn't be read. Try adding it again." : "Something went wrong. With very big files, try fewer at a time.")); };
/** Asks for a PDF's password until it opens. Null if they give up. */
const askPassword = (name, attempt, title = "This PDF has a password") => new Promise(done => {
  sheet(shut => {
    const i = el("input", { type: "password", autocomplete: "off", placeholder: "Password", ariaLabel: "Password" }), err = el("div.err", { hidden: true }, "That password didn't work. Try again.");
    const go = async () => { try { shut(await attempt(i.value)); } catch (e) { if (e.message !== "locked") { shut(null); return oops(e, name); } err.hidden = false; i.select(); } };
    setTimeout(() => i.focus(), 60);
    return [el("div.say", icon("lock"), el("div", el("h2", title), el("p", raw(name)))), el("div.box", i), err, el("div.btns", btn("Skip this file", () => shut(null)), btn("Open", go, { cls: "blue" }))].map((k, n) => (n === 1 && i.addEventListener("keydown", e => e.key === "Enter" && go()), k));
  }, { stay: true, onclose: done });
});

// ---------- files in
const PDFS = ".pdf,application/pdf", PICS = "image/*,.heic,.heif,.tif,.tiff"; // (named, or some file windows leave them out)
function choose(accept, multiple, got) {
  used = true;
  const i = $("#pick") || document.body.appendChild(el("input", { id: "pick", type: "file", hidden: true }));
  i.accept = accept; i.multiple = multiple; i.value = ""; i.onchange = () => i.files.length && got([...i.files]); i.click();
}
/** A whole folder, with the ones inside it (the owner's ask): every tool takes what it can use from it. */
const CAN_FOLDER = "webkitdirectory" in HTMLInputElement.prototype && (DEVICE === "computer" || IOS || +(/Chrome\/(\d+)/.exec(navigator.userAgent) || [0, 0])[1] >= 132); // (Android's Chrome can since 132)
const JUNK = /^(\..*|Thumbs\.db|desktop\.ini)$/i, FITS = { pic: /\.(jpe?g|jfif|png|gif|webp|heic|heif|avif|bmp|tiff?|svg)$/i, pdf: /\.pdf$/i, film: /\.(mp4|m4v|mov|webm|mkv|avi|gif)$/i };
const FOLDERS = { photos: ["pic"], images: ["pic", "pdf"], merge: ["pdf"], split: ["pdf"], compress: ["pdf"], text: ["pdf"], lock: ["pdf"], edit: ["pdf"], video: ["film"], quick: ["pic", "pdf", "film"] }, MANY = { photos: "pic", images: "pic", merge: "pdf", quick: "pic pdf" }; // (what each takes, the likeliest first, and what it takes more than one of)
async function fromFolder(T, files) {
  if (T.folders) return files.length ? T.take(files) : tell("Nothing to use in that folder", "It has no files this tool can open.", false);
  const k = FOLDERS[T.key].find(k => files.some(f => FITS[k].test(f.name))), l = k ? files.filter(f => FITS[k].test(f.name)) : []; if (!k) return tell("Nothing to use in that folder", "It has no files this tool can open.", false);
  if (l.length > 1 && !(MANY[T.key] || "").includes(k)) return tell("One file at a time", `That folder has ${l.length} files that fit. Choose the one you want.`, false);
  const at_ = f => (f.at || "") + f.name; l.sort((a, b) => at_(a).localeCompare(at_(b), undefined, { numeric: true })); await T.take(l); const left = files.length - l.length; if (left && T.s && (T.s.doc || T.s.list && T.s.list.length)) { T.s.left = (T.s.left || 0) + left; T.draw(); }
}
function chooseFolder(T) {
  used = true; const i = $("#pickdir") || document.body.appendChild(el("input", { id: "pickdir", type: "file", hidden: true, webkitdirectory: true, multiple: true })); i.value = "";
  i.onchange = () => { const l = [...i.files].filter(f => !JUNK.test(f.name)); for (const f of l) f.at = f.webkitRelativePath.slice(0, -f.name.length); i.files.length && fromFolder(T, l); }; i.click();
}
const folderBtn = T => CAN_FOLDER && btn("Choose a folder", () => chooseFolder(T), { ic: "folder", cls: "dirb" });
/** The drop area with what else can be pressed there: under it on a phone, in it on a computer. */
const dropOf = (T, box, paste) => { const f = folderBtn(T); return wide && DEVICE === "computer" ? f ? [el("div.dropw", box, f)] : [box] : [box, (paste || f) && el("div.ways", paste, f)]; };
/** Opens PDFs one after the other, asking for passwords. */
async function openPDFs(files) {
  const out = [];
  for (const f of files) {
    const bytes = () => f.arrayBuffer().then(b => [b]);
    const go = async pw => { const [b] = await bytes(); return work("open", { bytes: b, pw }, [b]); };
    try { let r; try { r = await go(); } catch (e) { if (e.message !== "locked") throw e; r = await askPassword(f.name, go); } if (r) out.push({ ...r, name: f.name, size: f.size }); } catch (e) { await oops(e, f.name); }
  }
  return out;
}
const urls = new WeakMap(), blobURL = b => { if (!urls.has(b)) urls.set(b, URL.createObjectURL(b)); return urls.get(b); };
const pageURL = async (id, i, px) => { const r = await work("page", { id, i, px }); return { ...r, url: URL.createObjectURL(new Blob([r.bytes], { type: "image/jpeg" })) }; };

/** How a JPEG says it should be turned (1 to 8), 0 if it isn't a JPEG. */
function turnOf(b) {
  const v = new DataView(b); if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return 0;
  for (let p = 2; p + 10 < v.byteLength;) {
    if (v.getUint8(p) !== 0xff) break; const k = v.getUint8(p + 1), n = v.getUint16(p + 2); if (k === 0xda) break;
    if (k === 0xe1 && v.getUint32(p + 4) === 0x45786966) {
      const t = p + 10, le = v.getUint16(t) === 0x4949; try { const d = t + v.getUint32(t + 4, le); for (let i = 0; i < v.getUint16(d, le); i++) if (v.getUint16(d + 2 + i * 12, le) === 0x112) { const o = v.getUint16(d + 10 + i * 12, le); return o >= 1 && o <= 8 ? o : 1; } } catch (e) { /* cut short */ }
      return 1;
    }
    p += 2 + n;
  }
  return 1;
}
/** Any picture, ready to draw: by the browser itself, or else HEIC by convert.js and TIFF and the like by MuPDF. */
async function pictureOf(file) {
  const im = new Image(), u = URL.createObjectURL(file); im.src = u; try { await im.decode(); return im; } catch (e) { /* the browser can't */ } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); }
  const k = await kindOf(file); if (/^(jpg|png|gif|webp|svg|pdf)$/.test(k)) throw new Error("photo"); const bytes = await file.arrayBuffer();
  if (k !== "heic") { let p; try { p = await work("picture", { bytes }, [bytes]); } catch (e) { throw new Error("photo"); } return pictureOf(new Blob([p], { type: "image/png" })); }
  const { rgba, w, h } = await codec("open", { bytes }, [bytes]), c = el("canvas", { width: w, height: h }), g = c.getContext("2d"); if (!g) throw new Error("photo"); g.putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0); return c;
}
function toCanvas(im, most, fix) { // (fix: turned and cropped, crop.js)
  const [w, h] = leftOf(wideOf(im), highOf(im), fix), z = Math.min(1, Math.sqrt(most / (w * h))), c = el("canvas", { width: Math.max(1, Math.round(w * z)), height: Math.max(1, Math.round(h * z)) });
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; paint(g, im, c.width, c.height, fix); return c;
}
/** What a picture really is, whatever it's called: "jpg", "png", "webp", "heic"... */
async function kindOf(file) {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer()), t = String.fromCharCode(...b); if (t.startsWith("%PDF")) return "pdf"; if (b[0] === 0xff && b[1] === 0xd8) return "jpg"; if (t.startsWith("\x89PNG")) return "png"; if (t.startsWith("GIF8")) return "gif"; if (t.startsWith("RIFF") && t.slice(8, 12) === "WEBP") return "webp";
  if (t.slice(4, 8) === "ftyp") return /^avi/.test(t.slice(8)) ? "avif" : "heic"; if (/^(II\*\0|MM\0\*)/.test(t)) return "tiff"; const e = /\.([a-z0-9]{1,5})$/i.exec(file.name || ""); return e ? e[1].toLowerCase() : "";
}
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic" }, SAY = { jpg: "JPG", png: "PNG", webp: "WebP", heic: "HEIC" }, sayKind = k => SAY[k] || k.toUpperCase();
/** Safari can read WebP but not make it: it would quietly hand back a PNG. (convert.js makes it there.) */
const WEBP = (() => { try { return el("canvas", { width: 1, height: 1 }).toDataURL(MIME.webp).startsWith("data:image/webp"); } catch (e) { return false; } })();
/** im on a canvas, no longer than side (0: as it is). A browser that can't hold one so big gets the biggest it can: less is true then. */
function sized(im, side, type, fix) {
  const [w, h] = leftOf(wideOf(im), highOf(im), fix), long = Math.max(w, h), z = Math.min(1, side ? side / long : 1, type === "webp" ? 16383 / long : 1);
  for (const most of type === "heic" || type === "webp" && !WEBP ? [IOS ? 16.7e6 : 50e6, 16.7e6, 4e6] : [100e6, 16.7e6, 4e6]) {
    const k = Math.min(z, Math.sqrt(most / (w * h))), c = el("canvas", { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) }), g = c.getContext("2d"); if (!g) continue;
    try { g.fillStyle = "#fff"; g.fillRect(c.width - 1, c.height - 1, 1, 1); if (g.getImageData(c.width - 1, c.height - 1, 1, 1).data[3] !== 255) throw 0; } catch (e) { c.width = c.height = 0; continue; } // (too big for this browser)
    type === "jpg" ? g.fillRect(0, 0, c.width, c.height) : g.clearRect(0, 0, c.width, c.height); g.imageSmoothingQuality = "high"; paint(g, im, c.width, c.height, fix); return { c, less: k < z };
  }
  throw new Error("photo");
}
async function canvasAs(c, type) {
  if (type !== "heic" && (type !== "webp" || WEBP)) return drawnAs(c, type); const w = c.width, h = c.height; let d; try { d = c.getContext("2d").getImageData(0, 0, w, h).data.buffer; } finally { c.width = c.height = 0; }
  return new Blob([(await codec(type, { rgba: d, w, h }, [d])).bytes], { type: MIME[type] });
}
const drawnAs = (c, type) => new Promise((ok, bad) => c.toBlob(b => { c.width = c.height = 0; b && b.type === MIME[type] ? ok(b) : bad(new Error("photo")); }, MIME[type], type === "webp" ? .9 : .92));
/** A picture as another kind, or smaller. One that's already right goes through untouched. */
async function convertPicture(f, type, side, place) {
  if (!f.fix && f.kind === type && (!side || Math.max(f.w, f.h) <= side)) return { blob: new Blob([place || !(f.meta && f.meta.gps) ? f.file : await META.noPlace(f.file)], { type: MIME[type] }) };
  const { c, less } = sized(await pictureOf(f.file), side, type, f.fix); return { blob: await META.write(await canvasAs(c, type), f.meta, place), less }; // (drawing it again loses when and where it was taken: meta.js)
}
/** Two files can't have the same name in one folder (an iPhone calls every photo "image"). */
function ownNames(list, end) { const had = new Set(); return list.map(n => { let k = 1, t = n; while (had.has(t.toLowerCase())) t = n + " " + ++k; had.add(t.toLowerCase()); return t + end; }); }
const canvasBlob = (c, q) => new Promise((ok, bad) => c.toBlob(b => { c.width = c.height = 0; b ? ok(b) : bad(new Error("photo")); }, "image/jpeg", q));
/** A photo ready for a PDF: a JPEG or PNG goes in untouched; anything else is made into a JPEG first. */
async function photoBytes(file, fix, kind) {
  if (fix) { const c = toCanvas(await pictureOf(file), 16e6, fix); return { bytes: await (await (kind === "png" ? drawnAs(c, "png") : canvasBlob(c, .92))).arrayBuffer(), o: 1 }; }
  const b = await (await META.noPlace(file).catch(() => file)).arrayBuffer() /* (a PDF is for sending: not where a photo was taken) */, o = turnOf(b), png = b.byteLength > 8 && new DataView(b).getUint32(0) === 0x89504e47;
  if (png) return { bytes: b, o: 1 }; if ([1, 3, 6, 8].includes(o)) return { bytes: b, o };
  return { bytes: await (await canvasBlob(toCanvas(await pictureOf(file), 16e6), .92)).arrayBuffer(), o: 1 };
}

// ---------- files out
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
/** A plain ZIP, nothing squeezed (PDFs and pictures already are). */
async function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const f of files) {
    const now = f.date ? new Date(f.date.replace(/^(\d+):(\d+):(\d+) /, "$1-$2-$3T")) : new Date(), date = (Math.max(1980, now.getFullYear()) - 1980) << 9 | (now.getMonth() + 1) << 5 | now.getDate(), time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1; // (a photo unpacks with the day it was taken)
    const b = new Uint8Array(await f.blob.arrayBuffer()), name = new TextEncoder().encode(f.name); let c = ~0; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; c = ~c >>> 0;
    const head = (sig, n) => { const v = new DataView(new ArrayBuffer(n)); let p = 0; v.setUint32(0, sig, true); p = 4; if (n === 46) { v.setUint16(4, 20, true); p = 6; } [20, 0x800, 0, time, date].forEach((x, i) => v.setUint16(p + i * 2, x, true)); p += 10; v.setUint32(p, c, true); v.setUint32(p + 4, b.length, true); v.setUint32(p + 8, b.length, true); v.setUint16(p + 12, name.length, true); return v; };
    const c1 = head(0x04034b50, 30), c2 = head(0x02014b50, 46); c2.setUint32(42, at, true); parts.push(c1, name, f.blob); list.push(c2, name); at += 30 + name.length + b.length;
  }
  const n = list.reduce((s, x) => s + x.byteLength, 0), end = new DataView(new ArrayBuffer(22)); end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, n, true); end.setUint32(16, at, true);
  return new Blob([...parts, ...list, end], { type: "application/zip" });
}
function download(blob, name) { const a = el("a", { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
const asFiles = r => r.files.map(f => new File([f.blob], f.name, { type: f.blob.type }));
const canShare = r => { try { return !!navigator.canShare && navigator.canShare({ files: asFiles(r) }); } catch (e) { return false; } };
const saved = r => { r.saved = true; if (r.onsaved) r.onsaved(); };
async function share(r) { try { await navigator.share({ files: asFiles(r) }); saved(r); } catch (e) { if (e.name !== "AbortError") await saveIt(r); } }
async function saveIt(r) { saved(r); r.files.length === 1 ? download(r.files[0].blob, r.files[0].name) : download(await zip(r.files), r.name + ".zip"); }

// ---------- pieces the tools share
const top_ = (title, more) => el("div.top.tool", round("p_left", "Back", () => history.back()), el("h1.grow.cut", title), more);
/** An iPhone's menu (Photo Library, Take Photo, Choose Files) grows out of whatever was tapped, so a big box gave a huge grey circle. Small unseen
 *  spots over the box, each with its own click listener (that's how Safari decides what was tapped), make it start at the finger. */
const spots = b => { if (IOS) b.append(el("span.spots", { ariaHidden: "true" }, Array.from({ length: 300 }, () => el("s", { onclick() { /* the box itself does the work */ } })))); return b; };
const drop = (title, text, onclick, from = IOS ? "From Files or iCloud" : "From your files", here = "Drop a PDF here") => wide && DEVICE === "computer" ? el("button.drop", { type: "button", onclick }, el("i", icon("drop")), el("b", here), el("span", "or click to choose"), el("span.from", text)) : spots(el("button.drop", { type: "button", onclick }, el("i", icon("drop")), el("b", title), el("span", text), el("span.from", icon("folder_full"), from)));
const moreStrip = add => wide && el("button.more", { type: "button", onclick: add }, el("i", icon("drop")), DEVICE === "computer" ? "Drop more files here" : "Add");
const addBtn = (text, onclick) => el("button.btn.blue", { type: "button", onclick }, el("span.add", icon("plus")), text);
function dock(T, or, suf, ready, run) {
  const s = T.s, fill = p => { T.running = p; T.go.style.setProperty("--p", Math.max(4, p * 100) + "%"); }, go = T.go = el("button.go" + (T.running != null ? ".busy" : ""), { type: "button", disabled: !ready, onclick: async () => {
    if (T.running != null) return; T.go.classList.add("busy"); fill(0); boot();
    try { const r = await run(clean(s.name ?? or, or), fill); r.of = T.s; T.result = r; T.view = null; T.running = null; if (at === T.key && !(history.state || {}).done) { history.pushState({ at: T.key, done: 1 }, ""); show(); } else T.waiting = true; }
    catch (e) { T.running = null; await oops(e); } finally { T.go.classList.remove("busy"); }
  } }, el("span", icon("drop"), "EXPORT"), el("span.fill", { ariaHidden: "true" }, icon("drop"), "EXPORT")); if (T.running != null) fill(T.running);
  return el("div.dock" + (wide ? ".card" : ""), wide && el("div.lab", "Name"), el("label.box", icon("file_full"), el("input", { value: s.name ?? or, disabled: wide && !or, ariaLabel: "File name", autocomplete: "off", enterKeyHint: "done", oninput: e => s.name = e.target.value, onkeydown: e => e.key === "Enter" && e.target.blur() }), el("span.suf", suf)), go);
}
/** A list of files that can be dragged by the dots. */
function fileList(list, { remove, changed, becomes, tools }) {
  const box = el("div.files", list.map(f => {
    const th = "dir" in f ? face(f) : f.thumb ? el("img.th", { src: f.thumb, alt: "", style: thumbTurn(f) ? `transform:rotate(${thumbTurn(f) * 90}deg)` : "" }) : el("div.th.wait", el("div.spin"));
    const row = el("div.file" + (becomes ? ".still" : "") + (tools ? ".tools" : ""), !becomes && el("span.grip", { ariaHidden: "true" }, icon("dots")), th, el("div.grow", el("div.n.cut", raw(f.name)), becomes ? el("div.muted.small.cut", becomes(f)) : el("div.muted.small", [f.pages && many(f.pages, "page"), kb(f.size)].filter(Boolean).join(" · "))), tools && tools(f), round("p_x", "Remove " + f.name, () => remove(f)));
    row.f = f; if (!becomes) $(".grip", row).addEventListener("pointerdown", e => hold(e, row)); return row;
  }));
  function hold(e, row) {
    e.preventDefault(); const g = e.currentTarget; g.setPointerCapture(e.pointerId); row.classList.add("held"); const pane = row.closest(".scroll") || document.scrollingElement, edge = pane === document.scrollingElement ? [90, innerHeight - 190] : (b => [b.top + 50, b.bottom - 50])(pane.getBoundingClientRect()), step = row.offsetHeight + 8, from = list.indexOf(row.f), rows = [...box.children], y0 = e.clientY + pane.scrollTop; let to = from, y = e.clientY, live = true;
    const put = () => { const dy = y + pane.scrollTop - y0; row.style.transform = `translateY(${dy}px)`; to = Math.max(0, Math.min(list.length - 1, from + Math.round(dy / step))); rows.forEach((r, i) => { if (r !== row) { r.style.transition = "transform .15s"; r.style.transform = i > from && i <= to ? `translateY(${-step}px)` : i < from && i >= to ? `translateY(${step}px)` : ""; } }); };
    const roll = () => { if (!live) return; const d = y < edge[0] ? -7 : y > edge[1] ? 7 : 0; if (d) { pane.scrollTop += d; put(); } requestAnimationFrame(roll); }; requestAnimationFrame(roll);
    g.onpointermove = m => { y = m.clientY; put(); };
    g.onpointerup = g.onpointercancel = () => { live = false; g.onpointermove = g.onpointerup = g.onpointercancel = null; list.splice(to, 0, ...list.splice(from, 1)); changed(); };
  }
  return box;
}
/** Every page small, to tap. They're drawn as they come into view. */
function pageGrid(T, d, picked, tap) {
  const eye = new IntersectionObserver(es => es.forEach(async e => { if (!e.isIntersecting) return; eye.unobserve(e.target); const i = e.target.i; try { d.small[i] = d.small[i] || (await pageURL(d.id, i, 330)).url; e.target.replaceChildren(el("img", { src: d.small[i], alt: "" })); } catch (x) { e.target.replaceChildren(); } }), { rootMargin: "300px" });
  d.small = d.small || {};
  return el("div.pages", Array.from({ length: d.pages }, (_, i) => { const pic = el("div.pic", d.small[i] ? el("img", { src: d.small[i], alt: "" }) : el("div.spin")); pic.i = i; if (!d.small[i]) eye.observe(pic);
    const on = picked.has(i); return el("button.page" + (on ? ".on" : ""), { type: "button", ariaPressed: String(on), ariaLabel: "Page " + (i + 1), onclick: () => tap(i) }, pic, el("span", i + 1), el("i.tick", icon("tick"))); }));
}
/** [0,1,2,4] is "1-3, 5" */
function ranges(p) { const out = []; for (let i = 0; i < p.length; i++) { let j = i; while (p[j + 1] === p[j] + 1) j++; out.push(j > i ? p[i] + 1 + "-" + (p[j] + 1) : p[i] + 1 + ""); i = j; } return out.join(", "); }
/** Pages to put in order: tap to pick, drag by the dots (or with the mouse, anywhere on the page). s.order: { i: which page, t: quarter turns }. */
function pageBoard(T, d) {
  const s = T.s, l = s.order, eye = new IntersectionObserver(es => es.forEach(async e => { if (!e.isIntersecting) return; eye.unobserve(e.target); const { i, t } = e.target.p; try { d.small[i] = d.small[i] || (await pageURL(d.id, i, 330)).url; e.target.replaceChildren(look(i, t)); } catch (x) { e.target.replaceChildren(); } }), { rootMargin: "300px" });
  d.small = d.small || {}; const look = (i, t) => el("img" + (t % 2 ? ".turned" : ""), { src: d.small[i], alt: "", style: t ? `transform:rotate(${t * 90}deg)` : "" });
  const box = el("div.pages.board", l.map((p, n) => {
    const pic = el("div.pic", d.small[p.i] ? look(p.i, p.t) : el("div.spin")), on = s.sel.has(p.i); pic.p = p; if (!d.small[p.i]) eye.observe(pic);
    const b = el("button.page" + (on ? ".on" : ""), { type: "button", ariaPressed: String(on), ariaLabel: "Page " + (p.i + 1), onclick: e => { if (b.moved) return b.moved = false; T.tapPage(p.i, e); } }, pic, el("span", n + 1), el("i.tick", icon("tick")), el("i.grip", { onclick: e => e.stopPropagation() }, icon("dots")));
    b.addEventListener("pointerdown", e => { const g = e.target.closest(".grip"); if (g || e.pointerType === "mouse" && e.button === 0) hold(e, b, n, g); }); return b;
  }));
  function hold(e, b, from, grip) {
    if (grip) e.preventDefault(); const all = [...box.children], spot = all.map(k => [k.offsetLeft, k.offsetTop]), pane = b.closest(".scroll") || document.scrollingElement, edge = pane === document.scrollingElement ? [90, innerHeight - 190] : (r => [r.top + 50, r.bottom - 50])(pane.getBoundingClientRect()), x0 = e.clientX, y0 = e.clientY + pane.scrollTop; let to = from, x = x0, y = e.clientY, live = false, off = false;
    const put = () => { const dx = x - x0, dy = y + pane.scrollTop - y0; b.style.transform = `translate(${dx}px,${dy}px)`; let best = 1e9; spot.forEach(([a, c], k) => { const far = Math.hypot(a - spot[from][0] - dx, c - spot[from][1] - dy); if (far < best) { best = far; to = k; } });
      all.forEach((k, n) => { if (k === b) return; const m = n > from && n <= to ? n - 1 : n < from && n >= to ? n + 1 : n; k.style.transition = "transform .15s"; k.style.transform = m === n ? "" : `translate(${spot[m][0] - spot[n][0]}px,${spot[m][1] - spot[n][1]}px)`; }); };
    const roll = () => { if (off) return; const v = y < edge[0] ? -7 : y > edge[1] ? 7 : 0; if (v && live) { pane.scrollTop += v; put(); } requestAnimationFrame(roll); }; requestAnimationFrame(roll);
    b.setPointerCapture(e.pointerId);
    b.onpointermove = m => { x = m.clientX; y = m.clientY; if (!live && !grip && Math.hypot(x - x0, y + pane.scrollTop - y0) < 6) return; if (!live) { live = true; b.classList.add("held"); } put(); };
    b.onpointerup = b.onpointercancel = () => { off = true; b.onpointermove = b.onpointerup = b.onpointercancel = null; if (!live) return; b.moved = true; const next = [...l]; next.splice(to, 0, ...next.splice(from, 1)); to === from ? T.draw() : T.change(next); };
  }
  return box;
}
const picks = d => [...d.picked].sort((a, b) => a - b);
/** A question: "yes", "no" (only if there is a word for it), or null for Cancel and for clicking beside it. Enter says yes. */
function ask(title, text, yes, no) {
  return new Promise(ok => { sheet(shut => [el("div.say", icon("quest"), el("div", el("h2", title), el("p", text))), el("div.btns" + (no ? ".three" : ""), no && btn(no, () => shut("no")), btn("Cancel", () => shut(null)), btn(yes, () => shut("yes"), { cls: "blue" }))], { onclose: ok }); $(".modal .btn.blue").focus({ preventScroll: true }); });
}
/** Takes everything off tool T, back to its empty screen (the owner's ask: a wrong file must be easy to take off, in every tool). The choices stay. */
function letGo(T) {
  if (T.running != null || T.busy) return; if (T.quick) { QUICK.drop(); return QUICK.draw(); } if (T.off) return T.off();
  for (const d of [T.s.doc, ...(T.s.list || [])]) if (d) { if (d.id) work("close", { id: d.id }); if (d.v) d.v.pause(); if (near && near.f === d) near = null; for (const u of [d.url, d.thumb]) if (/^blob:/.test(u || "")) URL.revokeObjectURL(u); }
  T.s = { ...T.start(), ...(T.kept ? T.kept() : {}) }; T.draw();
}
const xBtn = (T, name) => { const x = round("p_x", "Remove " + name, () => letGo(T)); x.classList.add("qx"); return x; };
/** Beside the name of a single file: another one instead, or none. A phone has room for the X alone, which leads to the same screen. */
const ends = (T, name, pick) => [wide && !quickFull(T) && btn("Change", T.quick ? () => QUICK.add(true) : pick), xBtn(T, name)];
/** Over a list of two or more: all of them off at once. */
const clearBtn = (T, l) => l.length > 1 && !quickFull(T) && btn("Clear", () => letGo(T), { cls: "quiet", ic: "trash" });
async function oneDoc(T, files) { if (T.quick) return QUICK.take(files, true); T.busy = true; T.draw(); const [d] = await openPDFs(files.slice(0, 1)); T.busy = false; if (!d) return T.draw(); if (T.s.doc) work("close", { id: T.s.doc.id }); T.s = { ...T.start(), ...(T.kept ? T.kept() : {}), doc: d }; d.picked = new Set(T.key === "images" ? [...Array(d.pages).keys()] : []); T.draw(); }
const docCard = (T, d) => el("div.card", el("div.row", icon("file_full", "blue"), el("div.grow", el("div.n.cut", { style: "font-family:var(--semi);font-weight:600" }, raw(d.name)), el("div.muted.small", many(d.pages, "page") + " · " + kb(d.size))), ends(T, d.name)));
function pagesCard(T, every) {
  const d = T.s.doc, all = d.picked.size === d.pages, full = new Set([...Array(d.pages).keys()]), flip = !every && btn(all ? "None" : "All", () => { d.picked = all ? new Set() : full; T.draw(); });
  const head = wide ? el("div.head", el("h2.cut", raw(d.name)), el("span.muted.small.grow", every ? many(d.pages, "page") : `${d.picked.size} of ${d.pages} picked`), flip, ends(T, d.name, () => choose(PDFS, false, f => oneDoc(T, f)))) : el("div.head", el("h2", "Pages"), el("span.muted.small.grow", `${d.picked.size} of ${d.pages} picked`), flip);
  return el("div.card" + (wide ? ".scroll" : "") + (every ? ".every" : ""), head, pageGrid(T, d, every ? full : d.picked, i => { if (every) return; d.picked.has(i) ? d.picked.delete(i) : d.picked.add(i); T.draw(); }));
}
/** One page at a time, as big as fits. */
function pager(T, d, view) {
  const box = el("div.sheet", { style: wide ? "" : "min-height:340px" }), n = view.page = Math.min(view.page || 0, d.pages - 1), go = k => { view.page = n + k; T.draw(); }; box.append(el("div.spin"));
  (async () => {
    try {
      const r = d["big" + n] || await pageURL(d.id, n, Math.min(2000, 900 * Math.min(devicePixelRatio, 2.2))); d["big" + n] = r; view.pw = r.pw; view.ph = r.ph;
      const fit = () => { const z = Math.min((box.clientWidth - 24) / r.pw, (box.clientHeight - 24) / r.ph); paper.style.width = r.pw * z + "px"; paper.style.height = r.ph * z + "px"; view.z = z; };
      const paper = el("div.paper", el("img", { src: r.url, alt: tr("Page " + (n + 1)), style: "height:100%" })); box.replaceChildren(paper); fit(); new ResizeObserver(() => box.isConnected && fit()).observe(box);
    } catch (e) { oops(e); }
  })();
  return [box, el("div", { style: "display:flex;justify-content:center" }, el("div.pill", round("p_left", "Previous page", () => go(-1), n === 0), el("span", `${n + 1} of ${d.pages}`), round("p_right", "Next page", () => go(1), n === d.pages - 1)))];
}

const clock = t => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");

// ---------- the tools
/** Photos into tool T's list, each with a small picture. What this browser can't read is left out, and said. */
async function takePhotos(T, files) {
  const list = files.map(f => ({ name: f.name || "Photo.jpg", size: f.size, file: f })); T.s.list.push(...list); T.draw(); let bad = [];
  for (const f of list) { try { f.kind = await kindOf(f.file); f.meta = await META.read(f.file); const im = await pictureOf(f.file); f.w = im.naturalWidth || im.width; f.h = im.naturalHeight || im.height; const one = T.s.list.length === 1; if (one) { nearTo(f, im); T.draw(); } f.thumb = URL.createObjectURL(await canvasBlob(toCanvas(one ? near.c : im, 40000), .8)); } catch (e) { bad.push(f); T.s.list = T.s.list.filter(x => x !== f); } }
  T.draw(); if (bad.length) await tell(bad.length === 1 ? "Couldn't open " + bad[0].name : many(bad.length, "file") + " left out", WORDS.photo);
}
/** The page sizes, as in the Windows app: [points across, points down, edge, its size in words]. Photo paper is filled to the edge. */
const PAPERS = { Letter: [612, 792, 36, "8.5 × 11 in"], A4: [595.28, 841.89, 36, "210 × 297 mm"], Legal: [612, 1008, 36, "8.5 × 14 in"], Tabloid: [792, 1224, 36, "11 × 17 in"], A3: [841.89, 1190.55, 36, "297 × 420 mm"], A5: [419.53, 595.28, 36, "148 × 210 mm"], "Photo 4×6": [288, 432, 0, "4 × 6 in"], "Photo 5×7": [360, 504, 0, "5 × 7 in"], "Photo 8×10": [576, 720, 0, "8 × 10 in"] };
/** Auto, Letter, A4, and the rest behind More, which then carries the name of the one that's picked. */
function paperPick(now, set) {
  const first = ["Auto", "Letter", "A4"], other = !first.includes(now);
  return seg([...first.map(k => [k, k]), ["more", other ? now : "More"]], other ? "more" : now, v => v !== "more" ? set(v) : sheet(shut => [el("div.head.shutter", el("h2.grow", "Page size"), round("p_x", "Close", () => shut())),
    el("div.rows", Object.entries(PAPERS).filter(([k]) => !first.includes(k)).map(([k, p]) => el("button.rowb" + (k === now ? ".on" : ""), { type: "button", ariaPressed: String(k === now), onclick: () => { shut(); set(k); } }, el("b.grow", k), el("span.val", raw(p[3])), k === now && icon("tick"))))]));
}
const TOOLS = {
  photos: { name: "Photos to PDF", ic: "nav:Convert files to PDF", text: "Many photos, one PDF", start: () => ({ list: [], paper: "Auto" }), kept() { return { paper: this.s.paper }; },
    opts() { const s = this.s; return [el("div.lab", "Page size"), paperPick(s.paper, v => { s.paper = v; this.draw(); }), s.paper === "Auto" && el("div.note", "Auto makes each page exactly the size of its photo."), s.list.length > 1 && el("div.note", "Drag a photo by its dots to change the order.")]; },
    take(files) { return takePhotos(this, files); },
    page() {
      const s = this.s, add = () => choose(DEVICE === "computer" ? PICS : "image/*", true, f => this.take(f)); if (!s.list.length) return [el("main", dropOf(this, drop("Choose photos", "JPG, PNG, HEIC and more", add, "From Photos or Files", "Drop photos here"), pasteBtn()))];
      return [el("main", el("div.card" + (wide ? ".scroll" : ""), el("div.head", el("h2", "Photos"), el("span.muted.small.grow", s.list.length), clearBtn(this, s.list), addBtn("Add", add)), wide && s.list.length === 1 && bigPhoto(this, s.list[0]), fileList(s.list, { remove: f => { s.list = s.list.filter(x => x !== f); this.draw(); }, changed: () => this.draw(), tools: !(wide && s.list.length === 1) && (f => fixBtns(this, f)) }), moreStrip(add)), el("div.card.opts", this.opts())),
        dock(this, this.quick && s.list.length === 1 ? bare(s.list[0].name) : tr("Photos"), ".pdf", true, async (name, step) => {
          const id = await work("photoStart"), list = [...s.list], paper = s.paper === "Auto" ? null : PAPERS[s.paper].slice(0, 3); let i = 0;
          for (const f of list) { try { const p = await photoBytes(f.file, f.fix, f.kind); await work("photoAdd", { id, ...p, paper }, [p.bytes]); } catch (e) { work("close", { id }); e.message === "photo" && (WORDS.photoNow = f.name + " couldn't be read. Take it off the list and try again.", e.message = "photoNow"); throw e; } step(++i / list.length); }
          return pdfResult(name, await work("photoEnd", { id }), list.length);
        })];
    } },
  images: { name: "Convert images", ic: "nav:PDF to images", text: "PNG, JPG, HEIC or PDF pages", start: () => ({ type: null, dpi: 300, side: 0, place: false, max: 0, unit: "KB", list: [] }), kept() { const { type, dpi, side, place, w, h, max, own, unit } = this.s; return { type, dpi, side, place, w, h, max, own, unit }; },
    /** What it makes: what was picked, or else JPG, unless that's what they all are already (and only the kind is to change). */
    type() { const s = this.s, l = s.list; return s.type || (l.length && l.every(f => f.kind === "jpg") && !SIZING.on(s) ? "png" : "jpg"); }, suf() { return "." + this.type(); },
    opts() {
      const s = this.s, t = this.type(), l = s.list, set = k => v => { s[k] = v; this.draw(); }, none = !s.doc && !l.length, only = PAGE && PAGE.at === "images" && (/^PDF/.test(PAGE.head) ? "pdf" : "pic"), /* (a page for a search is about one of the two) */ same = f => asItIs(s, t, f), m = s.max, typing = !this.quick && (s.side === "exact" || m === "own");
      return [!this.quick && [el("div.lab", "Convert to"), seg(["png", "jpg", "webp", "heic"].map(k => [k, SAY[k]]), t, set("type"))],
        !s.doc && !(none && only === "pdf") && [el("div.lab", none ? "Picture size" : "Size"), seg([[0, "Original"], [2048, "2048 px"], [1280, "1280 px"], !this.quick && ["exact", "Exact"]].filter(Boolean), s.side, set("side")),
          s.side === "exact" && [el("div.szr", sizeBox(this, "w", "Width"), el("span.muted", raw("×")), sizeBox(this, "h", "Height"), el("span.muted", raw("px"))), el("div.note.szm", sizeNote(s))],
          !this.quick && (!none || m !== 0) && [el("div.lab", "No bigger than"), seg([[0, "Any size"], [5e6, "5 MB"], [2e6, "2 MB"], ["own", "Other"]], m, set("max")), m === "own" && el("div.szr", sizeBox(this, "own", "Size"), seg([["KB", "KB"], ["MB", "MB"]], s.unit, set("unit"))), m !== 0 && (t === "png" || t === "heic") && el("div.note", "A JPG stays sharper under a size.")]],
        (s.doc || none && only !== "pic") && [el("div.lab", none ? "PDF quality" : "Quality"), seg([[150, "150 dpi"], [300, "300 dpi"], [600, "600 dpi"]], s.dpi, set("dpi"))],
        s.doc && el("div.note", { 150: "Small files, fine on a screen.", 300: "Sharp, and good for printing.", 600: "Very sharp, but big and slow." }[s.dpi]),
        l.some(f => f.meta && f.meta.gps) && el("button.swrow.place", { type: "button", role: "switch", ariaChecked: String(!!s.place), onclick: () => set("place")(!s.place) }, el("span.sw"), el("span", el("b", "Keep the location"), el("span.muted.small", s.place ? "Anyone you send it to can see where it was taken." : "Off takes out where it was taken. The date stays."))),
        l.length > 0 && (!typing && l.every(same) ? !(!s.place && l.some(f => f.meta && f.meta.gps)) && el("div.note", l.length === 1 ? `It's a ${SAY[t]} already, so it's saved as it is.` : `They're all ${SAY[t]} already, so they're saved as they are.`) : t === "jpg" && l.some(f => /^(png|webp|gif|avif|svg|tiff)$/.test(f.kind)) && el("div.note", "See-through parts turn white in a JPG."))];
    },
    async take(files) {
      const s = this.s, kinds = await Promise.all(files.map(f => kindOf(f).catch(() => ""))), pdfs = files.filter((f, i) => kinds[i] === "pdf" || /\.pdf$/i.test(f.name)), pics = files.filter(f => !pdfs.includes(f));
      if (pdfs.length && !pics.length) { if (s.list.length > 1 && await ask("Replace these files?", "Different kinds of files can't be converted together.", "Replace") !== "yes") return; if (s.list.length) letGo(this); return oneDoc(this, pdfs); }
      if (pics.length) { if (s.doc) { work("close", { id: s.doc.id }); this.s = { ...this.start(), ...this.kept() }; } this.s.name = null; await takePhotos(this, pics); }
      if (pdfs.length) await tell("One kind at a time", "Convert the pictures first, then the PDF.", false);
    },
    page() {
      const s = this.s, d = s.doc, l = s.list, t = this.type(), add = () => choose(PICS + (l.length ? "" : "," + PDFS), true, f => this.take(f));
      if (!d && !l.length) return [el("main", this.busy ? el("div.spin") : dropOf(this, PAGE && PAGE.at === this.key && (PAGE.set.side || PAGE.set.max) ? drop("Choose photos", "JPG, PNG, HEIC and more", add, "From Photos or Files", "Drop photos here") : drop("Choose pictures or a PDF", "PNG, JPG, HEIC, or the pages of a PDF", add, "From Photos or Files", "Drop pictures or a PDF here"), pasteBtn()))];
      if (d) { const n = picks(d); return [el("main", !wide && docCard(this, d), el("div.card.opts", this.opts()), pagesCard(this)),
        dock(this, bare(d.name), "." + t, n.length, async (name, step) => {
          const files = []; for (const i of n) { const r = await work("shot", { id: d.id, i, type: t === "jpg" ? "jpg" : "png", dpi: s.dpi }); let blob = new Blob([r.bytes], { type: MIME[t === "jpg" ? "jpg" : "png"] }); if (t === "webp" || t === "heic") blob = await canvasAs(sized(await pictureOf(blob), 0, t).c, t); files.push({ name: (n.length > 1 ? `${name} ${String(i + 1).padStart(String(d.pages).length, "0")}` : name) + "." + t, blob }); step(files.length / n.length); }
          return this.made(files, name);
        })]; }
      for (const f of l) f.cut = !this.quick && f.w && SIZING.both(s) ? SIZING.fix(s, f) : null; // (what's seen is what comes out)
      const one = l.length === 1, foot = dock(this, one ? bare(l[0].name) : tr("Each keeps its own name"), "." + t, l.every(f => f.thumb) && SIZING.ready(s), async (name, step) => {
        const now = [...l], names = ownNames(one ? [name] : now.map(f => clean(bare(f.name), tr("Picture"))), "." + t), files = [], own = !this.quick && SIZING.on(s); let less = false, over = 0, last = null;
        for (const f of now) { try { const r = last = own ? await sizedPicture(f, t, s) : await convertPicture(f, t, s.side, s.place); less = less || r.less; over += !!r.over; files.push({ name: names[files.length], blob: r.blob, date: f.meta && f.meta.date }); } catch (e) { if (e.message === "photo") { WORDS.photoNow = f.name + " couldn't be read. Take it off the list and try again."; e.message = "photoNow"; } throw e; } step(files.length / now.length); }
        const out = this.made(files, one ? name : tr("Pictures")); if (own && now.length === 1) out.text = last.w + " × " + last.h + " · " + kb(files[0].blob.size); const at_ = s.max === "own" ? `${String(s.own).trim()} ${s.unit}` : s.max / 1e6 + " MB";
        return { ...out, note: over ? now.length === 1 ? s.side === "exact" ? `It can't get under ${at_} at this size. This is as small as it goes.` : `It can't get under ${at_}. This is as small as it goes.` : `${over} of them can't get under ${at_}. They're as small as they go.` : less && "Very big pictures came out smaller: this browser can't make them any bigger." };
      }); if (!one) $("input", foot).disabled = true;
      return [el("main", el("div.card" + (wide ? ".scroll" : ""), el("div.head", el("h2", "Pictures"), el("span.muted.small.grow", l.length), clearBtn(this, l), addBtn("Add", add)),
        wide && one && bigPhoto(this, l[0]), fileList(l, { remove: f => { s.list = l.filter(x => x !== f); s.name = null; this.draw(); }, changed: () => 0, tools: !(wide && one) && (f => fixBtns(this, f)), becomes: f => [raw(sayKind(f.kind || "")), f.kind !== t && f.kind && el("span.to", raw(" → " + SAY[t])), el("span.kb", raw((f.kind ? " · " : "") + (f.fix ? f.w + " × " + f.h : kb(f.size))))] }), moreStrip(add)), el("div.card.opts", this.opts())), foot];
    },
    made(files, name) { return { files, name, title: files.length > 1 ? "Your pictures are ready" : "Your picture is ready", text: many(files.length, "picture") + " · " + kb(files.reduce((n, f) => n + f.blob.size, 0)) }; } },
  merge: { name: "Merge", ic: "nav:Merge PDFs", text: "Join PDFs into one", start: () => ({ list: [] }),
    opts() { return el("div.note", this.s.list.length === 1 ? "Add at least one more PDF to join them." : "They're joined from top to bottom. Drag one by its dots to move it."); },
    async take(files) { this.busy = true; this.draw(); const got = await openPDFs(files); this.busy = false; this.s.list.push(...got); this.draw(); for (const d of got) { try { d.thumb = (await pageURL(d.id, 0, 130)).url; } catch (e) { d.thumb = "img/icon-192.png"; } } this.draw(); },
    page() {
      const s = this.s, add = () => choose(PDFS, true, f => this.take(f)); if (!s.list.length) return [el("main", this.busy ? el("div.spin") : dropOf(this, drop("Choose PDFs", "Two or more", add, undefined, "Drop PDFs here")))];
      const pages = s.list.reduce((n, d) => n + d.pages, 0);
      return [el("main", el("div.card" + (wide ? ".scroll" : ""), el("div.head", el("h2", "PDFs"), el("span.muted.small.grow", many(pages, "page")), clearBtn(this, s.list), addBtn("Add", add)), fileList(s.list, { remove: d => { work("close", { id: d.id }); s.list = s.list.filter(x => x !== d); this.draw(); }, changed: () => this.draw() }), wide ? moreStrip(add) : this.opts())),
        dock(this, tr("Combined"), ".pdf", s.list.length > 1, async (name, step) => pdfResult(name, await work("merge", { ids: s.list.map(d => d.id) }, [], step), pages, s.list.some(d => d.locked) && "The new PDF has no password."))];
    } },
  split: { name: "Split", ic: "nav:Split PDF", text: "Take out pages, or split it up", start: () => ({ how: "take" }), kept() { return { how: this.s.how }; },
    opts() { const s = this.s; return [seg([["take", "Take pages out"], ["each", "One PDF per page"]], s.how, v => { s.how = v; this.draw(); }), el("div.note", s.how === "take" ? hand("Tap the pages you want. They go into a new PDF.") : "Every page becomes a PDF of its own.")]; },
    take(f) { return oneDoc(this, f); },
    page() {
      const s = this.s, d = s.doc; if (!d) return [el("main", this.busy ? el("div.spin") : drop("Choose a PDF", hand("Then tap the pages you want"), () => choose(PDFS, false, f => this.take(f))))];
      const take = s.how === "take", n = picks(d), lock = d.locked && (take ? "It opens with the same password as before." : "They open with the same password as before.");
      return [el("main", !wide && docCard(this, d), el("div.card.opts", this.opts()), (take || wide) && pagesCard(this, !take)),
        dock(this, take && n.length ? tr(`${bare(d.name)}, ${n.length > 1 ? "pages" : "page"} ${ranges(n)}`) : bare(d.name), ".pdf", !take || n.length, async (name, step) => {
          if (take) return pdfResult(name, await work("take", { id: d.id, pages: n }), n.length, lock);
          const files = []; for (let i = 0; i < d.pages; i++) { files.push({ name: `${name} ${String(i + 1).padStart(String(d.pages).length, "0")}.pdf`, blob: new Blob([await work("take", { id: d.id, pages: [i] })], { type: "application/pdf" }) }); step((i + 1) / d.pages); }
          return { files, name, title: files.length > 1 ? "Your PDFs are ready" : "Your PDF is ready", text: many(files.length, "PDF"), note: lock };
        })];
    } },
  compress: { name: "Compress", ic: "nav:Compress PDF", text: "A smaller PDF, easier to send", start: () => ({ how: "good", limit: 10 }), kept() { return { how: this.s.how, limit: this.s.limit }; },
    opts() { const s = this.s, set = k => v => { s[k] = v; this.draw(); }, fit = s.how === "fit"; return [seg([["good", "Good quality"], ["small", "Smallest"], ["fit", "Under a size"]], s.how, set("how")), fit && [el("div.lab", "No bigger than"), seg([5, 10, 25].map(n => [n, n + " MB"]), s.limit, set("limit"))], el("div.note", fit ? s.doc && s.doc.size <= s.limit * 1e6 ? `It's under ${s.limit} MB already.` : "Pictures shrink only as much as it takes to fit." : s.how === "good" ? "Pictures stay sharp enough to read and print." : "Pictures get softer. Fine on a screen."), el("div.note", "Only pictures shrink. Text stays as sharp as it was.")]; },
    take(f) { return oneDoc(this, f); },
    page() {
      const s = this.s, d = s.doc; if (!d) return [el("main", this.busy ? el("div.spin") : drop("Choose a PDF", "Its pictures get smaller, its text stays sharp", () => choose(PDFS, false, f => this.take(f))))];
      return [el("main", !wide && docCard(this, d), el("div.card.opts", this.opts()), wide && pagesCard(this, true)), dock(this, tr(bare(d.name) + " (compressed)"), ".pdf", true, async (name, step) => {
        if (s.how === "fit") { const n = s.limit, r = await work("fit", { id: d.id, limit: n * 1e6 }, [], step), out = pdfResult(name, r.bytes, d.pages, r.under ? `It was under ${n} MB already, so it's just as it was.` : r.far ? `It can't get under ${n} MB and still be readable. This is as small as it goes.` : `It's under ${n} MB now.`); if (!r.under && !r.same) out.text = `${kb(d.size)} → ${kb(r.bytes.length)}`; return out; }
        const r = await work("compress", { id: d.id, ...(s.how === "good" ? { most: 1600, q: 75 } : { most: 1000, q: 55 }) }, [], step), out = pdfResult(name, r.bytes, d.pages, r.same ? "It was already about as small as it gets." : `${Math.round((1 - r.bytes.length / d.size) * 100)}% smaller`); if (!r.same) out.text = `${kb(d.size)} → ${kb(r.bytes.length)}`; return out; })];
    } },
  text: { name: "PDF to text", ic: "nav:PDF to text", text: "Get the words out of a PDF", start: () => ({}), suf: () => ".txt",
    opts() { return el("div.note", { style: "margin:0" }, "Makes a text file with all the words, without the layout or pictures."); },
    take(f) { return oneDoc(this, f); },
    page() {
      const s = this.s, d = s.doc; if (!d) return [el("main", this.busy ? el("div.spin") : drop("Choose a PDF", "Its words become a text file", () => choose(PDFS, false, f => this.take(f))))];
      return [el("main", !wide && docCard(this, d), el("div.card.opts", this.opts()), wide && pagesCard(this, true)), dock(this, bare(d.name), ".txt", true, async (name, step) => {
        const r = await work("text", { id: d.id }, [], step), blob = new Blob(["\ufeff" + r.text], { type: "text/plain" }); // (the mark at the start tells phones the letters are UTF-8)
        return { files: [{ name: name + ".txt", blob }], name, title: "Your text is ready", label: name + ".txt", text: `${many(d.pages, "page")} · ${kb(blob.size)}`, words: r.text, note: r.empty && (r.empty === 1 ? "1 page has no text in it. It's probably a scan." : `${r.empty} pages have no text in them. They're probably scans.`) }; })];
    } },
  lock: { name: "Password", ic: "lock", text: "Lock a PDF, or unlock it", start: () => ({ how: "off", pw: "" }),
    /** A PDF that's locked can lose its password or get another; one that isn't can only get one. */
    adds() { const s = this.s; return !(s.doc && s.doc.locked) || s.how === "new"; },
    opts() {
      const s = this.s, d = s.doc, i = el("input", { type: "text", value: s.pw, maxLength: 60, placeholder: "New password", ariaLabel: "New password", autocomplete: "off", autocapitalize: "off", spellcheck: false, enterKeyHint: "done", oninput: e => { s.pw = e.target.value; if (d && this.go) this.go.disabled = !s.pw.trim(); }, onkeydown: e => e.key === "Enter" && e.target.blur() });
      return [d && d.locked && seg([["off", "Remove it"], ["new", "Change it"]], s.how, v => { s.how = v; this.draw(); }), this.adds() ? [el("div.box", { style: d && d.locked ? "margin-top:12px" : "" }, icon("lock"), i), el("div.note", "You'll need it to open the new PDF. Keep it somewhere safe: a lost password can't be recovered.")] : el("div.note", "The new PDF opens without a password.")];
    },
    take(f) { return oneDoc(this, f); },
    page() {
      const s = this.s, d = s.doc; if (!d) return [el("main", this.busy ? el("div.spin") : drop("Choose a PDF", "Add a password, or remove one you know", () => choose(PDFS, false, f => this.take(f))))];
      const add = this.adds(); return [el("main", !wide && docCard(this, d), el("div.card.opts", this.opts()), wide && pagesCard(this, true)), dock(this, tr(bare(d.name) + (add ? " locked" : " unlocked")), ".pdf", !add || s.pw.trim(), async name => pdfResult(name, await work("lock", { id: d.id, pw: add ? s.pw : null }), d.pages, add ? "It asks for the password when it's opened." : "It opens without a password now."))];
    } },
  zip: ZIP, // (zip.js)
  video: { name: "Video & GIF", ic: "nav:Convert video and audio", text: "To a GIF, or just the sound", start: () => ({ from: 0, len: 5, side: 480, make: "gif", snd: "m4a" }), kept() { const { len, side, make, snd } = this.s; return { len, side, make, snd }; }, suf() { return this.s.make === "sound" ? "." + this.sound() : ".gif"; },
    /** What the sound is saved as: as it is in the video (M4A) if that can be done, else a WAV. */
    sound() { const d = this.s.doc; return d && !d.sound.copy ? "wav" : this.s.snd; },
    opts() {
      const s = this.s, d = s.doc, set = k => v => { s[k] = v; this.draw(); }; if (d && d.gif) return el("div.note", { style: "margin:0" }, "Makes an MP4 video, which more apps accept than a GIF." + (d.secs < 3 ? " It's repeated to last at least 3 seconds." : ""));
      const make = this.quick ? [] : [el("div.lab", "Make"), seg([["gif", "GIF"], ["sound", "Sound"]], s.make, set("make"))];
      if (s.make === "sound") return [...make, d && d.sound.none ? el("div.note", "This video has no sound.") : [(!d || d.sound.copy) && !this.quick && [el("div.lab", "Format"), seg([["m4a", "M4A"], ["wav", "WAV"]], s.snd, set("snd"))], el("div.note", this.sound() === "m4a" ? "The sound just as it is in the video. Small, and plays on nearly anything." : "Full-quality sound, but big files.")]].flat(2);
      const p = d ? partOf(s) : { len: s.len, pick: s.len }, l = d ? lengths(d.secs) : [3, 5, 10, 30];
      return [...make, l.length > 0 && el("div.lab", "Length"), l.length > 0 && seg(l.map(v => [v, v ? sec(v) : "Whole"]), p.pick, set("len")), ...(d && p.pick ? trimmer(this) : []), el("div.lab", "Size"), seg([[320, "Small"], [480, "Medium"], [640, "Large"]], s.side, set("side")), el("div.note", p.len > 5.5 || s.side > 480 ? "Long or large GIFs get big and take a while." : "No sound: a GIF is only pictures.")];
    },
    async take(files) {
      const f = files[0], gif = f.type === "image/gif" || /\.gif$/i.test(f.name) || await kindOf(f) === "gif"; this.busy = true; this.draw();
      try {
        let d; if (gif) { const g = gifWorker(); try { const b = await f.arrayBuffer(), r = await g("open", { bytes: b }, [b]); d = { gif, w: r.w, h: r.h, secs: r.cs.reduce((a, b) => a + b, 0) / 100, n: r.cs.length, url: URL.createObjectURL(f) }; } catch (e) { throw new Error("gif"); } finally { g.stop(); } } else { const v = await openVideo(f); d = { v, w: v.videoWidth, h: v.videoHeight, secs: v.duration, url: v.src, sound: await soundTrack(f).catch(() => ({})) }; }
        if (this.s.doc) URL.revokeObjectURL(this.s.doc.url); this.s = { ...this.start(), len: this.s.len, side: this.s.side, make: this.s.make, snd: this.s.snd, doc: Object.assign(d, { file: f, name: f.name, size: f.size }) };
      } catch (e) { await oops(e, f.name); } finally { this.busy = false; } this.draw();
    },
    page() {
      const s = this.s, d = s.doc, pick = () => choose("video/*,image/gif,.gif,.mp4,.mov,.webm", false, f => this.take(f)); if (!d) return [el("main", this.busy ? el("div.spin") : drop("Choose a video or GIF", "A video becomes a GIF or a sound, a GIF an MP4", pick, "From Photos or Files", "Drop a video or GIF here"))];
            const card = el("div.card", el("div.row", icon("file_full", "blue"), el("div.grow", el("div.n.cut", { style: "font-family:var(--semi);font-weight:600" }, raw(d.name)), el("div.muted.small", `${d.secs < 10 ? sec(point(d.secs)) : clock(d.secs)} · ${d.w} × ${d.h} · ${kb(d.size)}`)), ends(this, d.name, pick)), d.gif ? el("div.clip", el("img", { src: d.url, alt: "" })) : clipBox(this));
      if (d.gif) return [el("main", card, el("div.card.opts", this.opts())), dock(this, bare(d.name), ".mp4", true, async (name, step) => { const r = await gifToMp4(d.file, step), blob = new Blob([r.bytes], { type: "video/mp4" }); return { files: [{ name: name + ".mp4", blob }], name, title: "Your video is ready", label: name + ".mp4", text: `${sec(point(r.secs))} · ${kb(blob.size)}` }; })];
      if (s.make === "sound") { const k = this.sound(); return [el("main", card, el("div.card.opts", this.opts())), dock(this, bare(d.name), "." + k, !d.sound.none, async (name, step) => { d.v.pause(); const blob = await (k === "m4a" ? m4a(d.file, d.sound) : wav(d.file, d.sound, d.secs, step)); return { files: [{ name: name + "." + k, blob }], name, title: "Your sound is ready", label: name + "." + k, text: `${d.secs < 10 ? sec(point(d.secs)) : clock(d.secs)} · ${kb(blob.size)}` }; })]; }
      return [el("main", card, el("div.card.opts", this.opts())),
        dock(this, bare(d.name), ".gif", true, async (name, step) => { const r = await videoToGif(d.v, partOf(s).from, partOf(s).len, s.side, step), blob = new Blob([r.bytes], { type: "image/gif" }); return { files: [{ name: name + ".gif", blob }], name, title: "Your GIF is ready", label: name + ".gif", text: `${sec(point(r.secs))} · ${kb(blob.size)}` }; })];
    } },
  edit: EDIT, // (view.js)
  quick: QUICK, // (quick.js: not in the lists of tools, it has a place of its own)
};
const pdfResult = (name, bytes, pages, note) => { const blob = new Blob([bytes], { type: "application/pdf" }); return { files: [{ name: name + ".pdf", blob }], name, title: "Your PDF is ready", label: name + ".pdf", text: `${many(pages, "page")} · ${kb(blob.size)}`, note }; };

// ---------- signing
const pathD = (paths, x = 0, y = 0) => paths.map(p => p.map(([k, ...v]) => ({ m: "M", l: "L", c: "C" })[k] + v.join(" ")).join("")).join("");
function inkOf(sig) { if (sig.img) return el("img.ink", { src: sig.img, alt: "", draggable: false }); const s = document.createElementNS(SVG, "svg"), p = document.createElementNS(SVG, "path"); s.setAttribute("class", "ink"); s.setAttribute("viewBox", `0 0 ${sig.w} ${sig.h}`); p.setAttribute("d", pathD(sig.paths)); const c = `rgb(${sig.rgb.map(v => Math.round(v * 255))})`; p.setAttribute("fill", sig.fill ? c : "none"); if (!sig.fill) { p.setAttribute("stroke", c); p.setAttribute("stroke-width", sig.line); } s.append(p); return s; }
const INKS = [["Black", [.07, .09, .15]], ["Blue", [.1, .25, .68]]];
let mine = null; try { mine = JSON.parse(keep.get("sig")); } catch (e) { /* none kept */ }
/** A photo or scan of a signature with its paper made see-through, as in the Windows app. Each spot is measured against the paper
 *  round it, so a shadow over a phone's photo doesn't stay behind. Null if there's no signature to be seen. It never leaves the device. */
async function photoSig(file) {
  const im = await pictureOf(file), w0 = im.naturalWidth || im.width, h0 = im.naturalHeight || im.height, z = Math.min(1, 1100 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * z)), h = Math.max(1, Math.round(h0 * z)), c = el("canvas", { width: w, height: h }), g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, w, h);
  const D = g.getImageData(0, 0, w, h), d = D.data; let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) clear++;
  if (clear < w * h * .1) { // (not see-through already) the paper: the brightest spot in each small square, smoothed over its neighbours
    const B = Math.max(8, Math.round(Math.max(w, h) / 40)), W = Math.ceil(w / B), H = Math.ceil(h / B), top = new Float32Array(W * H), lum = i => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = (y / B | 0) * W + (x / B | 0), v = lum((y * w + x) * 4); if (v > top[k]) top[k] = v; }
    const paper = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m = 0, n = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H) { m += top[(y + b) * W + x + a]; n++; } paper[y * W + x] = Math.max(30, m / n); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.min(W - 1, Math.max(0, x / B - .5)), v = Math.min(H - 1, Math.max(0, y / B - .5)), a = u | 0, b = v | 0, a1 = Math.min(W - 1, a + 1), b1 = Math.min(H - 1, b + 1), p = (paper[b * W + a] * (1 - u + a) + paper[b * W + a1] * (u - a)) * (1 - v + b) + (paper[b1 * W + a] * (1 - u + a) + paper[b1 * W + a1] * (u - a)) * (v - b), i = (y * w + x) * 4, r = lum(i) / p; for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, d[i + k] * 235 / p); d[i + 3] = Math.max(0, Math.min(255, (.8 - r) * 900)); }
  }
  const row = new Uint32Array(h), col = new Uint32Array(w); let ink = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 110) { row[y]++; col[x]++; ink++; } const from = a => a.findIndex(v => v > 1), to = a => a.length - 1 - [...a].reverse().findIndex(v => v > 1), x0 = from(col), y0 = from(row); if (ink < 60 || ink > w * h * .4 || x0 < 0 || y0 < 0) return null;
  const x1 = Math.min(w - 1, to(col) + 2), y1 = Math.min(h - 1, to(row) + 2), X = Math.max(0, x0 - 2), Y = Math.max(0, y0 - 2), k = Math.min(1, 800 / (x1 - X + 1)), o = el("canvas", { width: Math.max(1, Math.round((x1 - X + 1) * k)), height: Math.max(1, Math.round((y1 - Y + 1) * k)) }), q = o.getContext("2d"); g.putImageData(D, 0, 0); q.imageSmoothingQuality = "high"; q.drawImage(c, X, Y, x1 - X + 1, y1 - Y + 1, 0, 0, o.width, o.height); return { img: o.toDataURL("image/png"), w: o.width, h: o.height };
}
function signature(use) {
  const pad = shut => {
    let strokes = [], ink = 0, remember = !!keep.get("sig"), now = null; const c = el("canvas.pad", { ariaLabel: "Draw your signature here" }), g = c.getContext("2d");
    const paint = () => { const d = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); ok.disabled = clear.disabled = !strokes.length; if (!strokes.length) return;
      g.fillStyle = `rgb(${INKS[ink][1].map(v => v * 255)})`; for (const s of strokes) g.fill(s.done || new Path2D(pathD(penPath(s.line(), 3.2)))); };
    const at = e => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = e => { e.preventDefault(); if (now) return; c.setPointerCapture(e.pointerId); now = { id: e.pointerId, s: penDown(e, at) }; strokes.push(now.s); paint(); };
    c.onpointermove = e => { if (!now || e.pointerId !== now.id) return; now.s.move(e); paint(); };
    c.onpointerup = c.onpointercancel = e => { if (now && e.pointerId === now.id) { now.s.done = new Path2D(pathD(penPath(now.s.line(), 3.2))); now = null; } };
    const inks = INKS.map(([n], i) => el("button.inkb" + (i ? "" : ".on"), { type: "button", ariaLabel: n + " ink", onclick: () => { ink = i; inks.forEach((b, k) => b.classList.toggle("on", k === i)); paint(); } }, el("i", { style: `background:rgb(${INKS[i][1].map(v => v * 255)})` })));
    const sw = el("button.swrow", { type: "button", role: "switch", ariaChecked: String(remember), onclick: () => { remember = !remember; sw.setAttribute("aria-checked", remember); } }, el("span.sw"), el("span", "Remember it on this " + DEVICE));
    let photo = null, busy = false; const clear = btn("Clear", () => { strokes = []; paint(); }, { cls: "quiet" }), ok = btn("Use it", () => { mine = photo || signSig(strokes.map(s => s.line()), INKS[ink][1]); try { keep.set("sig", remember ? JSON.stringify(mine) : null); } catch (e) { /* no room: used this once */ } shut(); use(mine); }, { cls: "blue" });
    const body = el("div.padbox", c), side_ = el("div.row", clear), dots = el("div.row", { style: "gap:0" }, inks), kinds = el("div"), pickIt = () => choose(DEVICE === "computer" ? PICS : "image/*", false, async f => { busy = true; how("photo"); let bad = null; try { photo = await photoSig(f[0]) || (bad = "No signature found in that picture. Dark ink on white paper works best.", null); } catch (e) { photo = null; bad = WORDS.photo; } busy = false; if (body.isConnected) how("photo", bad); });
    /** Drawn here, or a picture of one: a photo of it on paper, or a scan. */
    const how = (k, bad) => { const p = k === "photo"; kinds.replaceChildren(seg([["draw", "Draw it"], ["photo", "Use a picture"]], k, v => how(v))); dots.hidden = p; body.classList.toggle("line", !p);
      body.replaceChildren(!p ? c : busy ? el("div.pad.pic_", el("div.spin")) : photo ? el("div.pad.pic_", inkOf(photo)) : spots(el("button.pad.pic_", { type: "button", onclick: pickIt }, icon("nav:PDF to images"), el("b", "Choose a picture"), el("span.small" + (bad ? ".err" : ""), bad || "Dark ink on white paper works best.")))); side_.replaceChildren(p ? photo && !busy ? btn("Change", pickIt, { cls: "quiet" }) : "" : clear); p ? ok.disabled = !photo || busy : paint(); crisp(); };
    setTimeout(() => how("draw")); new ResizeObserver(() => c.isConnected && paint()).observe(c);
    return [el("div.row", { style: "min-height:40px" }, el("h2.grow", "Your signature"), dots), kinds, body, el("div.row", el("div.grow", sw), side_), el("div.btns", btn("Cancel", () => shut()), ok)];
  };
  const draw = () => sheet(pad, { stay: true });
  if (!mine) return draw();
  sheet(shut => [el("h2", "Your signature"), el("div.had", inkOf(mine)), el("div.btns", btn("Make a new one", () => { shut(); draw(); }), btn("Use it", () => { shut(); use(mine); }, { cls: "blue" })), keep.get("sig") && btn("Forget it on this " + DEVICE, () => { keep.set("sig", null); mine = null; shut(); }, { cls: "quiet" })]);
}
// ---------- keeping it on the home screen
// The phone's own buttons, drawn the way a phone draws them: thin, round lines. Not from the app's icons, and not Apple's or Google's files.
const PHONE_ICONS = { dots: "M5.5 12h.01M12 12h.01M18.5 12h.01", dots_up: "M12 5.5v.01M12 12v.01M12 18.5v.01", lines: "M5 7h14M5 12h14M5 17h14", share: "M8.6 9.2H7.4A2.4 2.4 0 0 0 5 11.6v7A2.4 2.4 0 0 0 7.4 21h9.2a2.4 2.4 0 0 0 2.4-2.4v-7a2.4 2.4 0 0 0-2.4-2.4h-1.2M12 14.6V2.9M8.5 6.2 12 2.7l3.5 3.5", plus: "M8.4 4h7.2A4.4 4.4 0 0 1 20 8.4v7.2a4.4 4.4 0 0 1-4.4 4.4H8.4A4.4 4.4 0 0 1 4 15.6V8.4A4.4 4.4 0 0 1 8.4 4zM12 8.2v7.6M8.2 12h7.6", out: "M10 5.5H8.2A3.2 3.2 0 0 0 5 8.7v7.1A3.2 3.2 0 0 0 8.2 19h7.1a3.2 3.2 0 0 0 3.2-3.2V14M13.5 5H19v5.5M18.6 5.4 11.5 12.5" };
const phoneIcon = k => { const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.innerHTML = `<path d="${PHONE_ICONS[k]}" fill="none" stroke="currentColor" stroke-width="${k.startsWith("dots") ? 3.4 : 1.6}" stroke-linecap="round" stroke-linejoin="round"/>`; return el("span.ph", s); };
/** Where "Add to Home Screen" is, in the browser that's open: [the browser, its steps]. Every one hides it somewhere else (the owner's ask: the exact path). */
function homeSteps() {
  const u = navigator.userAgent, add = d => ["plus", "Tap Add to Home Screen", d], share = d => ["share", "Tap Share", d], down = "Scroll down to find it";
  if (IOS) {
    if (/CriOS/.test(u)) return ["In Chrome", [share("The square with an arrow, in the address bar"), add(down)]];
    if (/FxiOS|EdgiOS|OPT\/|OPiOS|DuckDuckGo|Brave|GSA\//.test(u)) return ["", [share("In the browser's bar or its menu"), add("Not there? Open this page in Safari.")]];
    if (!/Safari\//.test(u)) return ["", [["out", "Open this page in Safari", "An app's built-in browser can't add it"], ["plus", "Tap Add there", "It shows you the next steps"]]];
    return ["In Safari", +(/Version\/(\d+)/.exec(u) || [])[1] >= 26 && /iPhone/.test(u) ? [["dots", "Tap the three dots", "Beside the address. No dots? Start at step 2."], share("The square with an arrow"), add("Scroll down to find it, or tap View More")] : [share("The square with an arrow, in the browser's bar"), add(down)]];
  }
  if (/; wv\)/.test(u)) return ["", [["out", "Open this page in Chrome", "An app's built-in browser can't add it"], ["plus", "Tap Add there", "It shows you the next steps"]]];
  if (/SamsungBrowser/.test(u)) return ["In Samsung Internet", [["lines", "Tap the three lines", "At the bottom right"], ["plus", "Tap Add to", "Then choose Home screen"]]];
  const fire = /Firefox/.test(u), known = fire || !/EdgA|OPR\/|DuckDuckGo|Brave/.test(u) && /Chrome\//.test(u); return [fire ? "In Firefox" : known ? "In Chrome" : "", [["dots_up", known ? "Tap the three dots" : "Open the browser's menu", known ? "Beside the address" : "Often three dots, at the top or bottom"], ["plus", "Tap Add to home screen", known && !fire ? "Then tap Install" : "Some browsers call it Install"]]];
}
ICONS.plus_box = ["5,5 19,5 19,19 5,19 5,5", "12,8.5 12,15.5", "8.5,12 15.5,12"].map(p => `<polyline points="${p}" fill="none" stroke="currentColor" stroke-width="1.8"/>`).join(""); // (for the row in Settings; only this page has it)
let addHome = null; const inApp = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true, noTip = () => { keep.set("tip", "off"); if (!at) show(); };
/** The phone's own install box if the browser offers it; otherwise how to do it by hand (an iPhone never lets a page do it). */
async function addIt() {
  if (addHome) { const p = addHome; addHome = null; p.prompt(); const c = await p.userChoice; if (c && c.outcome === "accepted") noTip(); return; }
  const [where, steps] = homeSteps();
  sheet(shut => [el("h2", "Add it to your home screen"), where && el("div.muted.where", where), steps.map(([ic, t, d], n) => el("div.row.hstep", phoneIcon(ic), el("div.grow", el("b", n + 1 + ". ", t), el("div.muted.small", d)))), el("div.btns", btn("OK", () => shut(), { cls: "blue" }))]);
}
/** By design one slim line under the tools, on phones only. Gone for good after the X, or once it's on the home screen. */
const tip = () => DEVICE === "phone" && !inApp() && keep.get("tip") !== "off" && el("div.card.tip", icon("logo"), el("div.grow", el("b", "Keep it on your phone"), el("div.muted.small", "Works offline")), btn("Add", addIt, { cls: "blue" }), round("p_x", "Hide this tip", noTip));

// ---------- the screens
let at = null, ready = false, used = false; // (used: a file was picked or dropped, so there may be work to lose)
function donePage(T) {
  const r = T.result, multi = r.files.length > 1, pics = /^(image|video|audio)/.test(r.files[0].blob.type), sh = canShare(r), first = IOS && sh;
  const SIGN = { Save: "save", "Save all": "save", "Save or share": "share", Share: "share", "Save as a ZIP": "zip2", "Save to a folder": "folder2", Copy: "copy2", "Copy the text": "copy2", Open: "look", "Keep editing": "pencil", "Make another": "plus" }, said = (b, t) => { b.lastChild.data = tr(t); };
  const B = (t, f, cls) => { const b = btn(t, f, { cls: "wide " + cls, ic: SIGN[t] }); if (cls !== "link") b.style.height = "52px"; return b; };
  const again = B("Make another", () => { if (T.s.doc) T.s.doc.id ? work("close", { id: T.s.doc.id }) : T.s.doc.url && URL.revokeObjectURL(T.s.doc.url); for (const d of T.s.list || []) if (d.id) work("close", { id: d.id }); if (T.key === "zip") { T.forget(); arcStop(); } T.s = T.start(); T.result = null; back = true; history.back(); }, "link"), ends = el("div.carry", B("Keep editing", keepOn, "link"), again);
  const zipped = () => arc("zip", { files: r.files.map(f => ({ name: f.path, file: f.blob })) }).then(b => { saved(r); download(b, r.name + ".zip"); }, oops), folder = r.out && multi && !first && "showDirectoryPicker" in window;
  return el("main.done", el("div.big", icon("ready")), el("h2", r.title), el("div.muted", { style: "overflow-wrap:anywhere" }, r.label && raw(r.label + " · "), r.text), !!r.note && el("div.muted.small", r.note), el("div", { style: "display:grid;gap:10px;width:100%;margin-top:14px" },
    r.out && multi ? [first ? B("Save or share", () => share(r), "blue") : folder ? B("Save to a folder", e => saveFolder(r, e.currentTarget), "blue") : B("Save all", e => saveEach(r, e.currentTarget), "blue"), B("Save as a ZIP", zipped, ""), !first && sh && B("Share", () => share(r), "")] :
    [first ? B("Save or share", () => share(r), "blue") : B(multi ? "Save as a ZIP" : "Save", () => saveIt(r), "blue"), first ? multi && B("Save as a ZIP", () => saveIt(r), "") : sh && B("Share", () => share(r), "")],
    canCopy(r) && B("Copy", async e => { const b = e.currentTarget; if (b.classList.contains("busy")) return; const w = copyPic(r); waits(b, "Copying…"); try { const z = await w; waits(b); said(b, "Copied"); if (z) b.lastChild.data += " · " + z; setTimeout(() => said(b, "Copy"), 3500); } catch (x) { waits(b); said(b, "Copy"); oops(x); } }, ""),
    r.words && navigator.clipboard && B("Copy the text", async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(r.words); saved(r); said(b, "Copied"); } catch (x) { oops(x); } }, ""),
    (r.out || r.zip ? pics && r.files.length < 60 && r.files.every(f => /^image\/(jpeg|png|webp|gif)/.test(f.blob.type)) : pics || !multi) && B("Open", async () => { if (r.words) T.view = { words: r.words }; else if (!pics) { const b = await r.files[0].blob.arrayBuffer(); let d; const go = pw => work("open", { bytes: b.slice(0), pw }); try { try { d = await go(); } catch (e) { if (e.message !== "locked") throw e; d = await askPassword(r.files[0].name, go); } } catch (e) { return oops(e); } if (!d) return; T.view = { doc: d, page: 0 }; } else T.view = { page: 0 }; history.pushState({ at: T.key, done: 1, view: 1 }, ""); show(); }, ""),
    ends));
}
/** One finished photo can be copied, to paste in a message or a document. (PNG is the only kind every phone and computer pastes; a page can't copy a PDF, and a GIF would stand still.) */
const canCopy = r => r.files.length === 1 && /^image\/(?!gif)/.test(r.files[0].blob.type) && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write;
/** The picture's kept once made, so copying again is instant. A phone gets one of 2560 dots at most: a whole camera photo as a PNG is some 20 MB, slow to copy and slower to paste. (made while it's being copied: an iPhone only allows it right at the tap) Gives its size if it was made smaller. */
function copyPic(r) {
  const blob = r.files[0].blob, phone = DEVICE !== "computer"; let less = "";
  r.png ??= blob.type === "image/png" && !(phone && blob.size > 6e6) ? Promise.resolve([blob, ""]) : (async () => {
    const im = await pictureOf(blob), w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, z = phone ? Math.min(1, 2560 / Math.max(w, h)) : 1, c = toCanvas(im, Math.min(16e6, w * h * z * z)), size = z < 1 ? c.width + " × " + c.height : ""; r.mark = { w: c.width, h: c.height, dots: tiny(c) };
    return new Promise((ok, bad) => c.toBlob(b => { c.width = c.height = 0; b ? ok([b, size]) : bad(new Error("photo")); }, "image/png")); })();
  r.png.catch(() => { r.png = null; });
  return navigator.clipboard.write([new ClipboardItem({ "image/png": r.png.then(([b, z]) => { less = z; return b; }) })]).then(() => { lastCopy = r.mark && { ...r.mark, file: r.files[0] }; return less; });
}
/** The last photo copied here. Pasted back in, the finished file itself is used, not the smaller copy (the owner's worry). It's known by its size and by how it looks: an iPhone may write the PNG anew. */
let lastCopy = null;
const tiny = im => { const c = el("canvas", { width: 32, height: 32 }), g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, 32, 32); return g.getImageData(0, 0, 32, 32).data; };
async function original(f) {
  if (!lastCopy || f.type !== "image/png") return f;
  try { const v = new DataView(await f.slice(0, 24).arrayBuffer()); if (v.getUint32(16) !== lastCopy.w || v.getUint32(20) !== lastCopy.h) return f; const d = tiny(await pictureOf(f)); let off = 0; for (let i = 0; i < d.length; i++) off += Math.abs(d[i] - lastCopy.dots[i]); return off / d.length < 1.5 ? new File([lastCopy.file.blob], lastCopy.file.name, { type: lastCopy.file.blob.type }) : f; } catch (e) { return f; }
}
/** A button that's at work: a turning ring for its icon, and it can't be pressed again. Without words it's over. */
function waits(b, words) { b.classList.toggle("busy", !!words); b.ariaBusy = String(!!words); if (words) b.lastChild.data = tr(words); }
let back = false;
/** From the finished file, or from looking at it, to the tool with everything still in it (by design). */
const keepOn = () => { back = !!(history.state || {}).view; history.back(); }, keepBtn = () => btn(innerWidth < 380 ? "Edit" : "Keep editing", keepOn, { cls: "keep", ic: "pencil" }); // (short on a small phone, or the name has no room)
const viewEnds = T => [keepBtn(), canQuick(T) && (b => (b.classList.add("qround"), b))(round("p_bolt", "Quick Convert", () => quickIt(T)))];
/** A HEIC to look at: most browsers can't show one, so it's opened as any other would be. */
function heicView(f) { const box = el("div", el("div.spin")); (async () => { try { f.look = f.look || URL.createObjectURL(await canvasBlob(toCanvas(await pictureOf(f.blob), 3e6), .9)); box.replaceChildren(el("img", { src: f.look, alt: f.name })); } catch (e) { box.replaceChildren(); } })(); return box; }
const viewPage = T => el("main", T.view.words ? el("div.words", raw(T.view.words.slice(0, 3e5))) : T.view.doc ? pager({ draw: show }, T.view.doc, T.view) : el("div.shots", T.result.files.map(f => el("div", f.blob.type === "video/mp4" ? el("video", { src: blobURL(f.blob), controls: true, playsInline: true, loop: true, muted: true, autoplay: true }) : /^audio/.test(f.blob.type) ? el("audio", { src: blobURL(f.blob), controls: true, style: "width:100%" }) : f.blob.type === MIME.heic ? heicView(f) : el("img", { src: blobURL(f.blob), alt: f.name, loading: "lazy" }), el("div.muted.small", { style: "margin-top:5px" }, raw(f.name))))));
function home() {
  return [el("div.top", brand(""), round("cog", "Settings", settings)),
    el("main", el("h1.lead", "Add your files"), el("div.private", icon("lock"), `Your files stay on this ${DEVICE}. Nothing is uploaded.`), quickCard(),
      el("div.card.tools", Object.entries({ images: 0, photos: 0, edit: 0, ...TOOLS }).filter(([k]) => k !== "quick").map(/* what a phone is used for most comes first; on a computer it's the app's order */([k, t]) => el("button", { type: "button", onclick: () => { history.pushState({ at: k }, ""); show(); } }, el("span.ico", icon(t.ic)), el("span.grow", el("b", t.name), el("span.muted.small", t.text)), icon("p_right", "chevr")))), tip(),
      el("div.end", winLine(), el("div.foot", "FREE \u00a0·\u00a0 OFFLINE \u00a0·\u00a0 OPEN SOURCE")))];
}
/** A page for a search, like heic-to-jpg.html (tools/pages.py): the same app, opened on one tool under the name people look for. The rest is a press away. */
const PAGE = (() => { try { return JSON.parse(document.documentElement.dataset.page); } catch (e) { return null; } })();
/** Three short things worth knowing, only what's true of every file (the owner's pick: no more words than this). Only on a computer: a phone has the home screen tip instead. */
const points = () => el("ul.points", ["It's free, with no sign-up", "Works without a connection", PAGE.at === "images" && !/^PDF/.test(PAGE.head) && !PAGE.set.side && !PAGE.set.max ? "Full size, right way up" : "Your original stays as it was"].map(t => el("li", icon("tick"), el("span", t))));
/** The logo and the name: always the way to the main page (the owner's ask), also from a page for a search. What's open in the tools stays. */
const brand = more => el("a.home" + more, { href: "./", ariaLabel: "DropConvert", onclick: e => { if (PAGE || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if ((history.state || {}).at) history.pushState(null, ""); show(); } }, icon("logo", "logo"), wordmark(""));
function landing() {
  const T = TOOLS[PAGE.at], main = T.page()[0], o = [T.opts()].flat(3).filter(Boolean);
  return [el("div.top", brand(""), round("cog", "Settings", settings)), el("main.lp", el("h1.lead", PAGE.head), el("p.muted", PAGE.text), el("div.private", icon("lock"), `Your files stay on this ${DEVICE}. Nothing is uploaded.`), [...main.children], o.some(k => k.matches(".seg, .box")) && el("div.card.opts", o), el("div.lpend", tip(), el("a.btn.wide", { href: "./" }, "See all the tools")), el("div.end", winLine(), el("div.foot", "FREE \u00a0·\u00a0 OFFLINE \u00a0·\u00a0 OPEN SOURCE")))];
}
/** Gives the count a line of its own under a heading, but only where the two don't fit side by side. */
function headings() {
  for (const h of $$(".head")) { const n = $("h2", h), c = $(".muted", h); if (!c) continue; h.classList.remove("tight"); if (c.scrollWidth > c.clientWidth + 1 || n.scrollWidth > n.clientWidth + 1 && n.clientWidth < 200) h.classList.add("tight"); }
}
/** Each tool's own address (#merge), so it can be linked to and survives a reload. The start screen has none. */
const LINKS = { photos: "pdf", images: "convert", merge: "merge", split: "split", compress: "compress", text: "text", lock: "password", zip: "zip", video: "video", edit: "edit-pdf", quick: "quick" }; // (the owner's names; each has a file of its own, made by tools/pages.py, and sw.js knows them too)
const WERE = { "photos-to-pdf": "photos", "convert-images": "images", "pdf-to-text": "text", "video-to-gif": "video", "quick-convert": "quick" }, BASE = new URL(".", location.href).pathname, FIRST = location.pathname, TITLE = document.title;
/** The tool an address is for: /merge, or an old link with #merge. */
const linked = () => { const h = location.hash.slice(1), n = location.pathname.slice(BASE.length).replace(/\.html$/, ""), of = v => Object.keys(LINKS).find(k => LINKS[k] === v); return h && (WERE[h] || of(h)) || of(n); };
function address() { const k = (history.state || {}).at, to = (k ? BASE + LINKS[k] : PAGE ? FIRST : BASE) + location.search; if (location.pathname + location.search + location.hash !== to) history.replaceState(history.state, "", to); document.title = k ? tr(TOOLS[k].name) + " | DropConvert" : TITLE; }
function show(boxes) { // (boxes: leave what's open in front where it is)
  const was = wide; wide = ROOM.matches; let st = history.state || {}, T = TOOLS[st.at] || (wide ? TOOLS[PAGE ? PAGE.at : "photos"] : null); const key = T ? T.key : null;
  if (T && T.waiting && !st.done) { T.waiting = false; history.pushState(st = { at: key, done: 1 }, ""); } address(); // (it finished while they were in another tool)
  const same = at === key && !st.done && was === wide, pane = $(".scroll"), y = same ? was && pane ? pane.scrollTop : scrollY : 0; at = key; if (boxes !== true) for (const s of $$(".shade")) s.remove();
  let kids; if (wide) kids = deskShow(T, st); else if (!T) kids = PAGE ? landing() : home(); else if (st.done && T.result) kids = [top_(st.view && T.view ? raw(T.result.files.length > 1 ? T.result.name : T.result.files[0].name) : T.name, st.view && T.view && viewEnds(T)), st.view && T.view ? viewPage(T) : donePage(T)]; else kids = T.full && T.s.doc ? T.full() : [top_(T.name), ...T.page()];
  for (const k of [...document.body.children]) if (!k.matches("script,noscript,#pick,#pickdir,.shade")) k.remove(); document.body.classList.toggle("desk", wide); document.body.classList.toggle("viewing", !!(T && T.full && T.s.doc && !(st.done && T.result))); document.body.style.height = "";
  document.body.append(...kids.flat().filter(Boolean)); if (wide) { if ($(".scroll")) $(".scroll").scrollTop = y; } else scrollTo(0, y); headings(); crisp();
}
for (const [k, t] of Object.entries(TOOLS)) { t.key = k; t.s = t.start(); t.draw = () => { if (at === null && PAGE && PAGE.at === k && !wide) return show(); if (at === k && !(history.state || {}).done) t.soft && t.s.doc ? t.soft() : show(); }; }
/** A row to press in Settings: an icon, what it does, an arrow. */
const setRow = (ic, text, props) => el(props.href ? "a.rowb" : "button.rowb", props.href ? { rel: "noopener", ...props } : { type: "button", ...props }, icon(ic), el("b.grow", text), icon("p_right"));
/** By design short: the look, a few rows, and what it's made of in three quiet lines. It closes with an X, as in the Windows app, or a tap beside it. */
function settings() {
  sheet(shut => {
    const box = el("div"), draw = () => box.replaceChildren(seg([["auto", "System default"], ["light", "Light"], ["dark", "Dark"]], keep.get("look") || "auto", v => { keep.set("look", v); look(); draw(); })); draw(); $(".seg", box).ariaLabel = tr("Look");
    const own = keep.get("lang"), words = el("select", { ariaLabel: "Language", onchange: e => { keep.set("lang", e.target.value || null); setLang(); show(); settings(); } }, el("option", { value: "" }, "System default"), Object.entries(LANGS).map(([k, n]) => el("option", { value: k }, raw(n)))); words.value = own || "";
    const link = (text, href) => el("a", { href, target: "_blank", rel: "noopener" }, text), dot = () => raw(" \u00a0·\u00a0 ");
    return [el("div.head.shutter", el("h2.grow", "Settings"), round("p_x", "Close", () => shut())), box,
      el("div.rows", el("div.rowb", icon("text"), el("b.grow", "Language"), el("span.val", LANGS[own] ? raw(LANGS[own]) : "System default"), icon("chev"), words),
        DEVICE === "phone" && !inApp() && setRow("plus_box", "Add to home screen", { onclick: () => { shut(); addIt(); } }), winRow()),
      el("div.legal", ready ? el("div.okl", icon("tick"), el("span", "Ready to use without a connection")) : el("div", "Not ready to use without a connection yet. Leave the page open for a moment."), el("div", "Free and open source"), el("div", link("Credits", "lib/CREDITS.txt"), dot(), link("License", "lib/LICENSE"), dot(), link("Source code", PROJECT)))]; });
}
addEventListener("popstate", () => { if (!history.state && linked()) history.replaceState({ at: linked() }, ""); /* (a link was followed, or typed) */ if (back && (history.state || {}).done) return history.back(); back = false; show(); });
addEventListener("resize", () => { headings(); crisp(); });
addEventListener("beforeinstallprompt", e => { e.preventDefault(); addHome = e; });
addEventListener("appinstalled", noTip);
addEventListener("dragover", e => { e.preventDefault(); if (e.dataTransfer.types.includes("Files")) document.body.classList.add("over"); }); addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("over"); });
addEventListener("drop", e => { e.preventDefault(); document.body.classList.remove("over"); arrive([...e.dataTransfer.files], e.dataTransfer); });
/** Files dropped or pasted go to the tool that's open; on the start screen Quick Convert takes them. */
function arrive(f, data) { const in_ = data && dropped(data); if (!f.length && !in_ || $(".shade") || (history.state || {}).done) return false; if (!TOOLS[at]) goTo(PAGE ? PAGE.at : "quick"); const T = TOOLS[at]; if (T.running != null || T.busy) return false; used = true; in_ ? in_.then(l => fromFolder(T, l)) : T.take(f); return true; }
/** On a phone there's no Ctrl+V: a button for a copied photo. (An iPhone hands a page nothing but pictures, so only where those go.) */
const pasteBtn = () => DEVICE !== "computer" && navigator.clipboard && navigator.clipboard.read && btn("Paste a photo", pasteIt, { ic: "paste", cls: "paste" });
let pastes = 0, pasted = 0; // (taps on the button, and the last one of them that's been dealt with)
/** Tapped again and again, because an iPhone takes its time: the first photo that comes counts for all the taps so far. */
async function pasteIt(e) {
  const b = e.currentTarget, n = ++pastes, over = () => { waits(b); b.lastChild.data = tr("Paste a photo"); }, got = []; let items, some = false, link = false;
  $(".nopaste") && $(".nopaste").remove(); waits(b, "Pasting…");
  try { items = await navigator.clipboard.read(); } catch (x) {
    if (n <= pasted || n < pastes) return; over(); console.warn(x); if (x.name === "DataError") return noPhoto();
    if (!IOS && x.name === "NotAllowedError") return tell("Your phone didn't allow it", "Allow pasting for this page in the browser, then try again.", false);
    return b.isConnected && b.after(el("div.muted.small.nopaste", "Nothing was pasted. You can also choose the photo above.")); // (on an iPhone: tapped beside its own Paste bubble, or it wouldn't)
  }
  if (n <= pasted) return; pasted = pastes;
  for (const it of items) {
    const l = it.types.filter(t => /^image\//.test(t)).sort((x, y) => /svg/.test(x) - /svg/.test(y)); if (l.length || !it.types.length) some = true;
    for (const t of l) { const p = await it.getType(t).catch(() => null); if (!p || !p.size) continue; got.push(new File([p], tr("Pasted picture") + (got.length ? " " + (got.length + 1) : "") + "." + t.slice(6).replace("jpeg", "jpg").replace(/\+.*/, ""), { type: t })); break; }
    const w = !l.length && it.types.find(t => /^text\/(uri-list|plain)$/.test(t)); if (w) link = /^\s*https?:\/\/\S+\s*$/i.test(await it.getType(w).then(x => x.text()).catch(() => "")) || link;
  }
  if (got.length === 1) got[0] = await original(got[0]);
  over(); pasted = pastes; if (got.length) return arrive(got); if (some || !items.length) return noPhoto();
  return link ? tell("That's a link, not a photo", "Open the photo, touch and hold it, tap Copy, then paste it here.", false) : tell("No photo to paste", "Copy a photo first, then tap Paste a photo.", false);
}
/** An iPhone doesn't always hand over what was copied in Photos: then it's chosen there instead, in one tap. */
const noPhoto = () => sheet(shut => [el("div.say", icon("info"), el("div", el("h2", "That photo can't be pasted"), el("p", "Your phone didn't hand it over. Choose it from your photos instead."))), el("div.btns", btn("Cancel", () => shut()), btn("Choose photos", () => { shut(); choose("image/*", true, arrive); }, { cls: "blue" }))]);
/** The finished screen's own signs, one set: the same line everywhere, on whole dots at 24 px (by design: a computer's screen shows every uneven one). */
for (const [k, lines, more] of [
  ["save", ["12,4 12,15", "7,10 12,15 17,10", "4,16 4,18 4.07,18.52 4.27,19 4.59,19.41 5,19.73 5.48,19.93 6,20 18,20 18.52,19.93 19,19.73 19.41,19.41 19.73,19 19.93,18.52 20,18 20,16"]],
  ["share", ["12,15 12,3", "8,7 12,3 16,7", "8,10 7,10 6.48,10.07 6,10.27 5.59,10.59 5.27,11 5.07,11.48 5,12 5,19 5.07,19.52 5.27,20 5.59,20.41 6,20.73 6.48,20.93 7,21 17,21 17.52,20.93 18,20.73 18.41,20.41 18.73,20 18.93,19.52 19,19 19,12 18.93,11.48 18.73,11 18.41,10.59 18,10.27 17.52,10.07 17,10 16,10"]],
  ["copy2", ["15,6 14.93,5.48 14.73,5 14.41,4.59 14,4.27 13.52,4.07 13,4 6,4 5.48,4.07 5,4.27 4.59,4.59 4.27,5 4.07,5.48 4,6 4,13 4.07,13.52 4.27,14 4.59,14.41 5,14.73 5.48,14.93 6,15"], '<rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>'],
  ["look", ["3,12 3.9,10.86 4.8,9.84 5.7,8.94 6.6,8.16 7.5,7.5 8.4,6.96 9.3,6.54 10.2,6.24 11.1,6.06 12,6 12.9,6.06 13.8,6.24 14.7,6.54 15.6,6.96 16.5,7.5 17.4,8.16 18.3,8.94 19.2,9.84 20.1,10.86 21,12 20.1,13.14 19.2,14.16 18.3,15.06 17.4,15.84 16.5,16.5 15.6,17.04 14.7,17.46 13.8,17.76 12.9,17.94 12,18 11.1,17.94 10.2,17.76 9.3,17.46 8.4,17.04 7.5,16.5 6.6,15.84 5.7,15.06 4.8,14.16 3.9,13.14 3,12"], '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/>']
]) ICONS[k] = lines.map(p => `<polyline points="${p}" fill="none" stroke="currentColor" stroke-width="1.6"/>`).join("") + (more || "");
ICONS.ready = '<circle cx="12" cy="12" r="12" fill="currentColor" opacity=".18"/><circle cx="12" cy="12" r="9.143" fill="currentColor"/><path d="M8.714 12.286 11.143 14.714 15.429 10" fill="none" stroke-width="1.43"/>'; // (the green check: a solid circle in a soft ring, the owner's D)
ICONS.zip2 = ICONS["nav:Unzip files"].replaceAll("1.8", "1.6"); ICONS.folder2 = ICONS.folder.replaceAll("1.8", "1.6");
ICONS.paste = ["M9 20H6A2 2 0 0 1 4 18V7A2 2 0 0 1 6 5H7M14 5H15A2 2 0 0 1 17 7V8", "M13 11H19A1.5 1.5 0 0 1 20.5 12.5V19.5A1.5 1.5 0 0 1 19 21H13A1.5 1.5 0 0 1 11.5 19.5V12.5A1.5 1.5 0 0 1 13 11Z"].map(d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>`).join("") + '<rect x="7" y="2.8" width="7" height="4.4" rx="1.5" fill="currentColor"/>'; // (the usual sign for paste: a clipboard with a page in front)
/** The finished file that's being looked at, straight into Quick Convert. */
const canQuick = T => T && T.result && T.result.files.every(f => /^image\/|^video\/|pdf$/.test(f.blob.type) || /\.pdf$/i.test(f.name));
function quickIt(T) { const f = T.result.files.map(f => new File([f.blob], f.name, { type: f.blob.type })); used = true; goTo("quick"); return QUICK.take(f, true); }
addEventListener("paste", e => { if (e.target.closest && e.target.closest("input, textarea, [contenteditable]") && !e.target.readOnly) return; const f = [...e.clipboardData.files].map(f => /^image\.(png|jpe?g)$/i.test(f.name) ? new File([f], tr("Pasted picture") + f.name.slice(5), { type: f.type }) : f); if (arrive(f)) e.preventDefault(); }); // (a screenshot is always called image.png)
/** Something made or changed that isn't saved anywhere yet. Files only added are still where they came from. */
const unsaved = () => Object.values(TOOLS).some(T => T.running != null || T.result && !T.result.saved && T.result.of === T.s) || EDIT.unsaved();
let leaving = 0; addEventListener("click", e => { const a = e.target.closest && e.target.closest("a[href]"); if (a && a.href === SETUP) leaving = Date.now(); }, true); // (the app's download is a link too, but the page stays)
addEventListener("beforeunload", e => { if (Date.now() - leaving > 1500 && unsaved()) { e.preventDefault(); e.returnValue = true; } });
// The offline copy is saved once the page and its engine are here: both at once would fetch the same big file twice, each waiting for the other.
function saveOffline() { if (!("serviceWorker" in navigator) || saveOffline.done) return; saveOffline.done = true; navigator.serviceWorker.register("sw.js").catch(e => console.warn(e)); navigator.serviceWorker.ready.then(() => ready = true); }
setTimeout(saveOffline, 20000); // (also if the engine can't start)
// A newer version was just saved: show it now, not at the next visit, but only while nothing has been started. Where they were stays open.
let newer = false; const freshen = () => { if (!newer || used || $(".shade")) return; newer = false; location.reload(); };
if ("serviceWorker" in navigator) {
  let had = !!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener("controllerchange", () => { if (had) { newer = true; freshen(); } had = true; });
  addEventListener("visibilitychange", () => { if (!document.hidden && !used) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => 0); }); // (left open on a phone for days)
}
addEventListener("popstate", () => freshen());
for (const k in MANY) if (k !== "quick") { const T = TOOLS[k], o = T.opts; T.opts = function () { return [o.call(this), this.s.left > 0 && el("div.note", many(this.s.left, "file") + " left out")].flat(); }; } // (what a folder had that doesn't fit)
if (PAGE) { const T = TOOLS[PAGE.at], take = T.take; Object.assign(T.s, PAGE.set); T.take = function (f) { if (at === null) goTo(PAGE.at); return take.call(this, f); }; } // (once there's a file it's the tool as always, and Back comes here)
// Opened by a link to a tool, or loaded again: straight to it. Back then goes to the start screen on a phone, which has one.
{ const k = linked(), st = history.state; if (k && !(st && st.at) && !ROOM.matches) { history.replaceState(null, "", (PAGE ? FIRST : BASE) + location.search); history.pushState({ at: k }, ""); } else history.replaceState(k ? { at: k } : null, ""); } show(); setTimeout(boot, 400);
// Shared from another app on Android: sw.js caught the files on the device and left them in a cache of their own.
if (/[?&]shared\b/.test(location.search)) (async () => {
  history.replaceState(history.state, "", location.pathname + location.hash); let f = [];
  try { const c = await caches.open("dropconvert-shared"); for (const q of await c.keys()) { const r = await c.match(q); f.push(new File([await r.blob()], decodeURIComponent(r.headers.get("x-name")), { type: r.headers.get("content-type") || "" })); } await caches.delete("dropconvert-shared"); } catch (e) { console.warn(e); }
  if (!f.length) return tell("That didn't work", "The shared files didn't arrive. Open them here instead."); if (at !== "quick") goTo("quick"); used = true; QUICK.take(f);
})();
