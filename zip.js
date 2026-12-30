// Zip & unzip: a ZIP, RAR or 7Z is opened and shown as one list (the owner's A, as in the Windows app); any other files go into a new ZIP. arc.js does the work.
"use strict";
let AW = null, arcs = 0; const arcing = new Map();
const arc = (op, a, step) => new Promise((ok, bad) => {
  if (!AW) { AW = new Worker("arc.js"); AW.onmessage = ({ data: d }) => { const k = arcing.get(d.n); if (!k) return; if ("p" in d) return k.step && k.step(d.p); arcing.delete(d.n); d.e ? k.bad(new Error(d.e)) : k.ok(d.r); }; AW.onerror = e => { e.preventDefault(); const l = [...arcing.values()]; arcStop(); for (const k of l) k.bad(new Error("arcload")); }; }
  const n = ++arcs; arcing.set(n, { ok, bad, step }); AW.postMessage({ n, op, a });
});
/** Lets go of the worker and all it holds. */
const arcStop = () => { if (AW) AW.terminate(); AW = null; arcing.clear(); };
/** Whether a file is one to open, by what's in it. A Word file is a ZIP inside too, but nobody means that. */
async function isArchive(f) {
  if (/\.(docx|xlsx|pptx|dotx|odt|ods|odp|epub|apk|jar|xpi|kmz|cbz|pages|numbers|key)$/i.test(f.name)) return false; const b = new Uint8Array(await f.slice(0, 263).arrayBuffer()), t = String.fromCharCode(...b);
  return /^(PK(\x03\x04|\x05\x06)|Rar!\x1a\x07|7z\xbc\xaf\x27\x1c|\x1f\x8b)/.test(t) || t.slice(257, 262) === "ustar";
}
/** The files dropped, with the folders they're in. It has to be asked during the drop itself. */
function dropped(data) {
  const all = [...data.items || []].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean); if (!all.some(e => e.isDirectory)) return null; const out = [];
  const go = async (e, at) => { if (e.isFile) { try { const f = await new Promise((ok, bad) => e.file(ok, bad)); if (!JUNK.test(f.name)) { f.at = at; out.push(f); } } catch (x) { /* it can't be read */ } return; } const r = e.createReader(); for (let l; (l = await new Promise((ok, bad) => r.readEntries(ok, bad))).length;) for (const x of l) await go(x, at + e.name + "/"); };
  return (async () => { for (const e of all) await go(e, ""); return out; })();
}
const extOf = n => (/\.([a-z0-9]{1,5})$/i.exec(n) || ["", ""])[1].toUpperCase(), baseOf = p => p.slice(p.lastIndexOf("/") + 1), dirOf = p => p.slice(0, Math.max(0, p.lastIndexOf("/")));
/** A small picture, or the kind of file on a blue badge. */
const face = f => f.thumb ? el("img.th", { src: f.thumb, alt: "" }) : el("span.th.ext" + (extOf(f.name).length > 3 ? ".long" : ""), raw(extOf(f.name) || "···"));
const PICTURE = /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp)$/i;
async function smallOf(blob) { return URL.createObjectURL(await canvasBlob(toCanvas(await pictureOf(blob), 20000), .8)); }
const ZIP = {
  name: "Zip & unzip", ic: "nav:Unzip files", text: "Open or make a ZIP", folders: true, start: () => ({ list: [] }), suf: () => ".zip",
  opts() { const d = this.s.doc; return el("div.note", { style: "margin:0" }, d ? hand("Tap a file to leave it out. The rest come out just as they were packed.") : "The files go into one ZIP, which every phone and computer can open."); },
  add() { choose("", true, f => this.take(f)); },
  async take(files) {
    if (this.busy || !files.length) return; let s = this.s;
    if (files.length === 1 && !s.list.length && await isArchive(files[0])) return this.open(files[0]);
    if (s.doc) { if (await ask("Make a new ZIP?", `${s.doc.name} is closed, and these files go into a new ZIP.`, "New ZIP") !== "yes") return; this.off(); s = this.s; }
    const add = files.map(f => ({ name: f.name, size: f.size, file: f, dir: f.at || "" })); s.list.push(...add); this.draw();
    let n = 0; for (const f of add) if (PICTURE.test(f.name) && f.size < 4e7 && n++ < 60) { try { f.thumb = await smallOf(f.file); } catch (e) { continue; } const row = this.rows && this.rows.get(f); if (row && row.isConnected) $(".th", row).replaceWith(face(f)); }
  },
  async open(f) {
    this.busy = true; this.draw(); let r = null; const go = pw => arc("open", { file: f, pw });
    try { arcStop(); try { r = await go(); } catch (e) { if (e.message !== "locked") throw e; r = await askPassword(f.name, go, "This file has a password"); } } catch (e) { await oops(e, f.name); } this.busy = false;
    if (r) { const l = r.files.map(x => ({ ...x, name: baseOf(x.path), dir: dirOf(x.path) })); this.forget(); this.s = { list: [], doc: { name: f.name, size: f.size, files: l, all: l.reduce((n, x) => n + x.size, 0) }, on: new Set(l.map(x => x.i)) }; } this.draw(); if (r) this.faces();
  },
  off() { arcStop(); this.forget(); this.s = this.start(); this.draw(); },
  forget() { for (const f of [...(this.s.doc ? this.s.doc.files : []), ...this.s.list]) if (f.thumb) URL.revokeObjectURL(f.thumb); },
  /** Small pictures of the first photos, if there isn't too much to unpack for them. */
  async faces() {
    const d = this.s.doc, l = d.files.filter(x => PICTURE.test(x.name) && x.size < 3e7).slice(0, 40); if (!l.length || d.all > 3e8) return;
    try { for (const [i, blob] of (await arc("take", { want: l.map(x => x.i) })).got) { const f = l.find(x => x.i === i); if (this.s.doc !== d) return; try { f.thumb = await smallOf(blob); } catch (e) { continue; } const row = this.rows.get(f); if (row && row.isConnected) $(".th", row).replaceWith(face(f)); } } catch (e) { /* then there are none */ }
  },
  page() {
    const s = this.s, d = s.doc; this.rows = new Map(); if (!d && !s.list.length) return [el("main", this.busy ? el("div.spin") : dropOf(this, drop("Choose files", "A ZIP, RAR or 7Z to open, or any files to zip", () => this.add(), "From Photos or Files", "Drop files or folders here"), pasteBtn()))];
    if (!d) {
      const one = s.list.length === 1, list = fileList(s.list, { remove: f => { s.list = s.list.filter(x => x !== f); if (f.thumb) URL.revokeObjectURL(f.thumb); this.draw(); }, changed: () => 0, becomes: f => [f.dir && raw(f.dir.replace(/\/$/, "") + " · "), raw(kb(f.size))] }); for (const row of list.children) this.rows.set(row.f, row);
      return [el("main", el("div.card" + (wide ? ".scroll" : ""), el("div.head", el("h2", "Files"), el("span.muted.small.grow", raw(`${s.list.length} · ${kb(s.list.reduce((n, f) => n + f.size, 0))}`)), clearBtn(this, s.list), addBtn("Add", () => this.add())), list, moreStrip(() => this.add())), el("div.card.opts", this.opts())),
        dock(this, one ? bare(s.list[0].name) : tr("Files"), ".zip", true, async (name, step) => { const names = new Set(), files = s.list.map(f => { const m = /^(.*?)(\.[^./]*)?$/.exec(f.name); let n = f.dir + f.name, k = 1; while (names.has(n.toLowerCase())) n = f.dir + m[1] + " " + ++k + (m[2] || ""); names.add(n.toLowerCase()); return { name: n, file: f.file }; }), was = s.list.reduce((n, f) => n + f.size, 0), blob = await arc("zip", { files }, step);
          return { files: [{ name: name + ".zip", blob }], name, zip: true, title: "Your ZIP is ready", label: name + ".zip", text: `${many(files.length, "file")} · ${kb(blob.size)}`, note: blob.size < was * .95 && `${Math.round((1 - blob.size / was) * 100)}% smaller` }; })];
    }
    const all = d.files, on = s.on, count = el("span.muted.small.grow"), flip = btn("None", () => { const full = on.size === all.length; on.clear(); if (!full) for (const f of all) on.add(f.i); for (const f of all) mark(f); fresh(); }), pick = () => choose("", false, f => { arcStop(); this.forget(); this.s = this.start(); this.take(f); });
    const mark = f => { const r = this.rows.get(f), y = on.has(f.i); r.classList.toggle("on", y); r.setAttribute("aria-pressed", y); };
    const foot = () => { const one = on.size === 1 && all.find(f => on.has(f.i)), or = one ? bare(one.name) : bare(d.name), end = one ? one.name.slice(bare(one.name).length) : ""; if (s.was !== !!one) { s.was = !!one; s.name = null; } return dock(this, or, end, on.size > 0, (name, step) => this.unpack(name, end, step)); };
    let bar = foot(); const fresh = () => { count.textContent = tr(`${on.size} of ${all.length} picked`); flip.textContent = tr(on.size === all.length ? "None" : "All"); const n = foot(); if (wide) n.className = bar.className; bar.replaceWith(n); bar = n; };
    const list = el("div.files", all.map(f => { const r = el("button.file.still.zr", { type: "button", onclick: () => { if (this.running != null) return; on.has(f.i) ? on.delete(f.i) : on.add(f.i); mark(f); fresh(); } }, face(f), el("div.grow", el("div.n.cut", raw(f.name)), el("div.muted.small.cut", raw(f.dir ? f.dir + " · " + kb(f.size) : kb(f.size)))), el("i.tick", icon("tick"))); this.rows.set(f, r); mark(f); return r; }));
    count.textContent = tr(`${on.size} of ${all.length} picked`); if (on.size !== all.length) flip.textContent = tr("All");
    return [el("main", !wide && el("div.card", el("div.row", icon("file_full", "blue"), el("div.grow", el("div.n.cut", { style: "font-family:var(--semi);font-weight:600" }, raw(d.name)), el("div.muted.small", many(all.length, "file") + " · " + kb(d.size))), ends(this, d.name, pick))),
      el("div.card" + (wide ? ".scroll" : ""), wide ? el("div.head", el("h2.cut", raw(d.name)), count, flip, ends(this, d.name, pick)) : el("div.head", el("h2", "Files"), count, flip), list), el("div.card.opts", this.opts())), bar];
  },
  async unpack(name, end, step) {
    const s = this.s, by = new Map(s.doc.files.map(f => [f.i, f])), { got, bad } = await arc("take", { want: [...s.on] }, step), one = s.on.size === 1, names = new Set();
    const files = got.sort((a, b) => a[0] - b[0]).map(([i, blob]) => { const f = by.get(i), m = /^(.*?)(\.[^./]*)?$/.exec(f.name), at = f.dir ? f.dir + "/" : ""; let path = one ? name + end : f.path, k = 1; while (names.has(path.toLowerCase())) path = at + m[1] + " " + ++k + (m[2] || ""); names.add(path.toLowerCase()); const kind = MIME[extOf(path).toLowerCase().replace("jpeg", "jpg")] || { PDF: "application/pdf", TXT: "text/plain", MP4: "video/mp4", GIF: "image/gif" }[extOf(path)] || ""; return { name: baseOf(path), path, blob: kind ? blob.slice(0, blob.size, kind) : blob }; });
    return { files, name, out: true, title: files.length > 1 ? "Your files are ready" : "Your file is ready", label: files.length > 1 ? "" : files[0].name, text: files.length > 1 ? `${many(files.length, "file")} · ${kb(files.reduce((n, f) => n + f.blob.size, 0))}` : kb(files[0].blob.size), note: bad > 0 && (bad === 1 ? "1 file was damaged and left out." : `${bad} files were damaged and left out.`) };
  },
};
/** Everything into a folder of its own, in the folder that's picked, with the folders it had. */
async function saveFolder(r, b) {
  let into; try { into = await showDirectoryPicker({ id: "unzip", mode: "readwrite", startIn: "downloads" }); } catch (e) { if (e.name === "AbortError") return; return saveEach(r, b); }
  const words = b.textContent, say = t => { b.lastChild.data = t; }; b.disabled = true; // (the icon stays)
  try {
    let n = r.name, k = 1; for (;; n = r.name + " " + ++k) try { await into.getDirectoryHandle(n); } catch (e) { if (e.name === "TypeMismatchError") continue; if (e.name !== "NotFoundError") throw e; break; }
    const top = await into.getDirectoryHandle(n, { create: true }), dirs = new Map([["", top]]), dir = async p => { if (!dirs.has(p)) dirs.set(p, await (await dir(dirOf(p))).getDirectoryHandle(baseOf(p), { create: true })); return dirs.get(p); }; let left = 0;
    for (const f of r.files) { try { const w = await (await (await dir(dirOf(f.path))).getFileHandle(f.name, { create: true })).createWritable(); await w.write(f.blob); await w.close(); } catch (e) { if (e.name === "QuotaExceededError") throw e; left++; } }
    saved(r); say(tr("Saved")); if (left) await tell(many(left, "file") + " left out", "The browser wouldn't save them. Try Save as a ZIP.");
  } catch (e) { say(words); await tell("That didn't work", "The folder couldn't be written to. Try another one."); } finally { b.disabled = false; }
}
async function saveEach(r, b) { saved(r); b.disabled = true; for (const f of r.files) { download(f.blob, f.name); await new Promise(ok => setTimeout(ok, 350)); } b.disabled = false; }
