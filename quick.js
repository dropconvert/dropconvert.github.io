// Quick Convert: any file goes in, and only what it can become is offered. The converting is done by the tools that are
// already here: the one that's needed is borrowed (TOOLS in app.js), with the file, the choice and this tool's own screen.
"use strict";
/** What a file really is, whatever it's called: "pdf", "gif", "video", "audio", "office", "zip", or the kind of picture. */
async function quickKind(file) {
  const b = new Uint8Array(await file.slice(0, 16).arrayBuffer()), t = String.fromCharCode(...b), box = t.slice(4, 8), brand = t.slice(8, 12), type = file.type || "", end = (/\.([a-z0-9]{1,5})$/i.exec(file.name || "") || ["", ""])[1].toLowerCase();
  if (box === "ftyp") return /^(hei|hev|mif1|msf1)/.test(brand) ? "heic" : /^avi[fs]/.test(brand) ? "avif" : /^M4[AB]/.test(brand) ? "audio" : "video";
  if (/^(moov|mdat|wide)$/.test(box) || b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 || t.startsWith("RIFF") && brand === "AVI ") return "video";
  if (t.startsWith("RIFF") && brand === "WAVE" || /^(ID3|OggS|fLaC)/.test(t)) return "audio"; if (end === "pdf") return "pdf";
  if (/^(docx?|xlsx?|pptx?|odt|ods|odp|rtf|csv)$/.test(end)) return "office"; if (await isArchive(file)) return "zip";
  const k = await kindOf(file); if (/^(pdf|jpg|png|gif|webp|tiff)$/.test(k)) return k; if (/^video\//.test(type) || /^(mpe?g|wmv|3gp|mkv|ts)$/.test(end)) return "video"; if (/^audio\//.test(type)) return "audio";
  return /^image\//.test(type) || /^(jpe?g|bmp|svg|ico|tif|jp2|avif|heif)$/.test(end) ? end || "bmp" : "";
}
/** What each choice is called, the tool that makes it, and how that tool is set. */
const QUICK_TO = { jpg: ["JPG", "images", { type: "jpg" }], png: ["PNG", "images", { type: "png" }], webp: ["WebP", "images", { type: "webp" }], heic: ["HEIC", "images", { type: "heic" }], pdf: ["PDF", "photos", {}],
  txt: ["Text", "text", {}], small: ["Smaller PDF", "compress", {}], open: ["No password", "lock", { how: "off" }], one: ["One PDF", "merge", {}], gif: ["GIF", "video", { make: "gif" }], m4a: ["M4A", "video", { make: "sound", snd: "m4a" }], wav: ["WAV", "video", { make: "sound", snd: "wav" }], mp4: ["MP4", "video", { make: "gif" }] };
/** What each one is good for, in a few words. */
const QUICK_GOOD = { jpg: "Opens on anything", png: "Sharpest, but a bigger file", webp: "Small, for websites", heic: "Smallest, best on Apple devices", pdf: "Good for printing and sending" };
const QUICK_WHY = { big: "Suggested because it's a big file.", long: "Suggested because it's a long document.", scan: "Suggested because it's a long scan." };
const TALL = matchMedia("(min-height: 680px)"), quickFull = T => T.quick && wide && TALL.matches; TALL.addEventListener("change", () => at === "quick" && show(true));
const QUICK = {
  name: "Quick Convert", ic: "p_bolt", text: "Any photo, PDF, video or GIF", now: null, kind: "", to: "", mine: false, busy: false, start: () => ({}),
  /** What's loaded belongs to the borrowed tool. Putting something new here starts over. */
  get s() { return this.now ? this.now.s : this.blank; }, set s(v) { this.now = null; this.kind = this.to = ""; this.mine = false; this.blank = v; },
  /** Tool k with this tool's screen and history, and what's loaded. */
  borrow(k, s) { const t = Object.create(TOOLS[k], { key: { value: "quick" }, quick: { value: true }, draw: { value: () => this.draw() }, take: { value: f => this.take(f) } }); t.s = s; return t; },
  /** What it can become, the likeliest first. */
  can() {
    const s = this.s, d = s.doc;
    if (this.kind === "pdf") { if (!d) return ["one"]; const all = ["jpg", "png", ...(d.words === false ? [] : ["txt"]), "small"], w = this.why(), first = d.locked ? "open" : w === "big" || w === "scan" ? "small" : w === "long" ? "txt" : "jpg"; return [first, ...all.filter(k => k !== first)]; } if (this.kind === "gif") return ["mp4"];
    if (this.kind === "video") return ["gif", ...(d && d.sound.copy ? ["m4a"] : []), ...(d && d.sound.none ? [] : ["wav"])];
    const l = s.list || [], all = k => l.length > 0 && l.every(f => f.kind === k), pics = ["jpg", "png", "webp", "heic"].filter(k => !all(k)), phone = l.length > 0 && l.every(f => /^(heic|avif|webp|tiff)$/.test(f.kind)); // (those are changed because something won't open them)
    return all("jpg") || l.length > 1 && !phone ? ["pdf", ...pics] : [...pics, "pdf"];
  },
  /** What stands out about a PDF: "big" to send, a "long" document or a long "scan". A picture of every page is no use then. */
  why() { const d = this.kind === "pdf" && this.s.doc; return !d || d.locked ? "" : d.size > 8e6 && d.size / d.pages > 1.5e5 ? "big" : d.pages > 20 ? d.words === false ? "scan" : "long" : ""; },
  pick(to) { const s = this.s, [, k, set] = QUICK_TO[this.to = to]; Object.assign(s, set); this.now = this.borrow(k, s); },
  /** The likeliest one, unless one was picked that still fits. */
  guess() { const can = this.can(); this.pick(this.mine && can.includes(this.to) ? this.to : can[0]); },
  drop() { const s = this.s; near = null; for (const d of [s.doc, ...(s.list || [])]) if (d) d.id ? work("close", { id: d.id }) : d.url && URL.revokeObjectURL(d.url); this.s = {}; },
  /** (fresh: what's here is replaced, whatever kind it is, once there is something that can be opened) */
  async take(files, fresh) {
    if (this.busy) return; const kinds = await Promise.all(files.map(f => quickKind(f).catch(() => ""))), sort = k => /^(pdf|video)$/.test(k) || k === "gif" && files.length === 1 && (fresh || this.kind !== "pic") ? k : /^(audio|office|zip|)$/.test(k) ? "" : "pic";
    if (kinds.length === 1 && kinds[0] === "zip" && (fresh || !this.now)) { this.drop(); goTo("zip"); return TOOLS.zip.take(files); } // (that has a tool of its own)
    const first = kinds.findIndex(k => sort(k)); if (first < 0) return this.cant(files[0], kinds[0]);
    const kind = sort(kinds[first]); if (this.now && (fresh || kind !== this.kind || kind === "video" || kind === "gif")) { if (!fresh && kind !== this.kind && (this.s.list || []).length > 1 && await ask("Replace these files?", "Different kinds of files can't be converted together.", "Replace") !== "yes") return; this.drop(); }
    let good = files.filter((f, i) => sort(kinds[i]) === kind); if (kind === "video") good = good.slice(0, 1); const left = files.length - good.length; this.kind = kind;
    if (kind === "pic") {
      if (!this.now) { this.now = this.borrow("images", { ...TOOLS.photos.start(), ...TOOLS.images.start(), list: [] }); }
      const s = this.s, was = s.list; s.list = [...was, ...good.map(f => ({ kind: kinds[files.indexOf(f)] }))]; this.guess(); s.list = was; s.name = null; await takePhotos(this.now, good); if (this.now && this.s === s) s.list.length ? this.guess() : this.s = {};
    } else {
      this.busy = true; const s = this.s; if (!this.now) this.blank = {}; this.draw();
      try {
        if (kind === "pdf") {
          const docs = await openPDFs(good), all = [...(s.doc ? [s.doc] : s.list || []), ...docs], base = this.now ? s : { ...TOOLS.images.start(), ...TOOLS.compress.start() }; base.list = []; delete base.doc; base.name = null;
          if (all.length > 1) base.list = all; else if (all.length) { base.doc = all[0]; try { base.doc.words ??= await work("hasWords", { id: all[0].id }); } catch (e) { /* then it is not known */ } base.doc.picked = new Set(Array(all[0].pages).keys()); }
          if (all.length) { this.now = this.borrow("images", base); this.guess(); for (const d of base.list) if (!d.thumb) pageURL(d.id, 0, 130).then(r => r.url, () => "img/icon-192.png").then(u => { d.thumb = u; this.draw(); }); } else this.s = {};
        } else { const t = this.borrow("video", TOOLS.video.start()); await TOOLS.video.take.call(t, good); if (t.s.doc) { this.now = t; this.guess(); } else this.s = {}; }
      } finally { this.busy = false; }
    }
    this.draw(); if (left) await tell("One kind at a time", "The other files were left out. Convert them on their own.", false);
  },
  cant(f, kind) { const app = WINPC || PHONE; return tell("Couldn't open " + (f.name || "the file"), kind === "office" && app ? "This page can't open Word, Excel or PowerPoint files. The free Windows app can." : kind === "audio" && app ? "This page can't convert sounds. The free Windows app can." : kind === "zip" ? "Zips have a tool of their own: Zip & unzip." : "This page opens photos, PDFs, videos and GIFs."); },
  add(fresh) { choose(PICS + "," + PDFS + ",video/*,.mov,.mp4,.webm,.gif", true, f => this.take(f, fresh)); },
  suf() { return ""; },
  opts() {
    if (!this.now) return el("div.note", { style: "margin:0" }, "Add a file to see what it can become."); const t = this.now;
    return [el("div.lab", "Convert to"), el("div.qto", { role: "radiogroup", ariaLabel: "Convert to" }, this.can().map(k => el("button" + (k === this.to ? ".on" : ""), { type: "button", role: "radio", ariaChecked: String(k === this.to), onclick: () => { if (t.running != null) return; this.mine = true; this.pick(k); this.draw(); } }, QUICK_TO[k][0]))), this.to === this.can()[0] && QUICK_WHY[this.why()] && el("div.note", QUICK_WHY[this.why()]), t.opts()];
  },
  /** One picture, as big as fits. */
  one(f) {
    return el("div.card.qone", el("div.row", icon("file_full", "blue"), el("div.grow", el("div.n.cut", { style: "font-family:var(--semi);font-weight:600" }, raw(f.name)), el("div.muted.small", raw([f.kind && sayKind(f.kind), f.w && `${f.w} × ${f.h}`, kb(f.size)].filter(Boolean).join(" · ")))), ends(this.now, f.name)),
      el("div.qp", bigOf(this.now, f)), el("div.edt", fixBtns(this.now, f, true)));
  },
  /** One picture on a computer: the picture, an arrow, and what it becomes. */
  versus(f, foot) {
    const now = QUICK_TO[this.to][0], i = $("input", foot), out = el("b.cut"), say = () => { out.textContent = (i.value.trim() || bare(f.name)) + $(".suf", foot).textContent; }; i.addEventListener("input", say); say();
    return el("div.card.qvs", el("div.qtop", fixBtns(this.now, f), xBtn(this.now, f.name)), el("div", el("div.qpic", bigOf(this.now, f)), el("b.cut", { title: f.name }, raw(f.name)), el("div.muted.small", raw([f.kind && sayKind(f.kind), f.w && `${f.w} × ${f.h}`, kb(f.size)].filter(Boolean).join(" · ")))),
      el("span.qarrow", icon("p_right")), el("div", el("div.qpic", el("div.qsheet", now)), out, el("div.muted.small", QUICK_GOOD[this.to])));
  },
  /** The options as rows in one bar along the bottom: what it is on the left, the choice beside it. */
  bar(foot) {
    const t = this.now, box = el("div.card.qbar"), kids = this.opts().flat(3).filter(Boolean), names = { compress: "Quality", lock: "Password" }, notes = []; let lab = null;
    for (const k of kids) { if (k.matches(".note")) notes.push(k); else if (k.matches(".lab")) lab = k; else { box.append(lab || el("div.lab", QUICK_TO[this.to][1] in names ? names[QUICK_TO[this.to][1]] : ""), k); lab = null; } }
    if (notes.length) box.append(el("div"), el("div.qnotes", notes)); const go = $(".go", foot), many = (this.s.list || []).length > 1;
    box.append(el("div.lab", "Name"), el("div.qend", $(".box", foot), btn(many ? "Clear" : "Different file", () => { if (t.running == null) many ? letGo(t) : this.add(true); }, { ic: many && "trash" }), go)); return box;
  },
  /** On a computer it fills the window, as in the Windows app (the owner's pick): the file on top, the choices below. A low window has no room for that and gets the columns the other tools have. */
  desk() {
    if (this.now && !TALL.matches) return null; const [main, foot] = this.page();
    if (!this.now) { const d = $(".drop", staysHere(main)); return el("div.qfull.first", [...main.children], d && winCard()); }
    const s = this.s, top = this.kind === "pic" && s.list.length === 1 ? this.versus(s.list[0], foot) : main.firstElementChild.matches(".opts") ? main.lastElementChild : main.firstElementChild; return el("div.qfull", top, this.bar(foot));
  },
  page() {
    const s = this.s; if (this.now && this.kind === "pdf" && s.list.length === 1) { s.doc = s.list[0]; s.doc.picked = new Set(Array(s.doc.pages).keys()); s.list = []; this.guess(); } // (taken off the list until one was left)
    if (this.now && !s.doc && !(s.list || []).length && !this.busy) this.s = {}; else if (this.now && this.kind === "pic" && !this.can().includes(this.to)) this.guess();
    if (!this.now) return [el("main", this.busy ? el("div.spin") : dropOf(this, drop("Choose any file", "A photo, PDF, video or GIF", () => this.add(), "From Photos or Files", "Drop any file here"), pasteBtn()))];
    const [main, foot] = this.now.page(), parts = [...main.children], at_ = parts.findIndex(c => c.matches(".opts")), opts = el("div.card.opts", this.opts());
    if (this.kind === "pic" && s.list.length === 1) parts[0] = this.one(s.list[0]); at_ < 0 ? parts.push(opts) : parts[at_] = opts;
    return [el("main", parts), foot];
  },
};
// What was made, and whether it's still being made, is kept by the borrowed tool.
for (const k of ["result", "view", "running", "waiting"]) Object.defineProperty(QUICK, k, { get() { return this.now ? this.now[k] : undefined; }, set(v) { if (this.now) this.now[k] = v; } });
/** On the start screen of a phone, over the other tools. */
const quickCard = () => el("button.card.qhome", { type: "button", onclick: () => { history.pushState({ at: "quick" }, ""); show(); } }, icon("p_bolt"), el("span.grow", el("b", "Quick Convert"), el("span.muted.small", "Add any file and pick what it becomes.")), icon("p_right", "chevr"));
/** At the top right on a computer, as in the Windows app. */
/** (T: a finished file is being looked at, and goes along) */
const quickBtn = T => el("button.btn.blue.qbtn", { type: "button", onclick: () => T && canQuick(T) ? quickIt(T) : goTo("quick") }, icon("p_bolt"), "Quick Convert");
