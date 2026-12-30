// Video to GIF, GIF to MP4, and a video's sound. The browser reads and writes the video itself; gif.js does the GIFs.
"use strict";
function gifWorker() {
  const w = new Worker("gif.js"), wait = new Map(); let n = 0; w.onmessage = ({ data: d }) => { const k = wait.get(d.n); wait.delete(d.n); d.e ? k[1](new Error(d.e)) : k[0](d.r); }; w.onerror = e => { e.preventDefault(); for (const k of wait.values()) k[1](new Error("engine")); };
  const f = (op, a, move = []) => new Promise((ok, bad) => { wait.set(++n, [ok, bad]); w.postMessage({ n, op, a }, move); }); f.stop = () => w.terminate(); return f;
}
const late = (p, ms, why) => Promise.race([p, new Promise((_, bad) => setTimeout(() => bad(new Error(why)), ms))]);
const once = (e, name) => new Promise(ok => e.addEventListener(name, ok, { once: true }));
/** A video element, ready to show and to be stepped through. */
async function openVideo(file) {
  const v = el("video", { muted: true, playsInline: true, preload: "auto" }); v.setAttribute("playsinline", ""); v.setAttribute("muted", ""); v.src = URL.createObjectURL(file);
  try {
    await late(new Promise((ok, bad) => { v.onloadeddata = ok; v.onerror = () => bad(new Error("video")); v.load(); if (IOS) v.play().then(() => v.pause()).catch(() => {}); }), 60000, "video");
    if (!isFinite(v.duration)) { v.currentTime = 1e7; await late(once(v, "seeked"), 30000, "video"); v.currentTime = 0; await once(v, "seeked"); }
    if (!v.videoWidth || !(v.duration > 0)) throw new Error("video"); return v;
  } catch (e) { URL.revokeObjectURL(v.src); v.removeAttribute("src"); throw e.name === "Error" ? e : new Error("video"); }
}
async function seekTo(v, t) {
  if (Math.abs(v.currentTime - t) < .0005 && !v.seeking) return;
  const drawn = v.requestVideoFrameCallback ? new Promise(ok => v.requestVideoFrameCallback(ok)) : null, there = once(v, "seeked"); v.currentTime = t; await late(there, 30000, "video");
  if (IOS) await Promise.race([drawn || new Promise(ok => setTimeout(ok, 40)), new Promise(ok => setTimeout(ok, 90))]); // (Safari says it's there a moment before the picture is)
}
/** The lengths worth offering for a video that long: 0 is all of it. None for a clip so short there's nothing to pick. */
const lengths = secs => { const l = [3, 5, 10, 30].filter(v => v < secs - .25); return l.length && secs <= 30.25 ? [...l, 0] : l; };
/** What goes into the GIF: { from, len, pick } in seconds, pick being the length chosen (0: all of it). */
function partOf(s) { const secs = s.doc.secs, l = lengths(secs), pick = l.includes(s.len) ? s.len : l.length && !l.includes(0) ? 5 : 0, len = pick || secs; return { from: pick ? Math.max(0, Math.min(s.from, secs - len)) : 0, len, pick }; }
Object.assign(ICONS, { play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/>' });
/** The video, playing just the part that's picked, over and over. The button stops it. */
function clipBox(T) {
  const s = T.s, d = s.doc, v = d.v, box = el("div.clip", v), b = el("button.playb", { type: "button", onclick: e => { e.stopPropagation(); if (s.make === "sound") return v.paused ? d.play() : v.pause(); d.still = !v.paused; d.still ? v.pause() : d.play(); } });
  const sign = () => { b.replaceChildren(icon(v.paused ? "play" : "pause")); b.setAttribute("aria-label", tr(v.paused ? "Play" : "Pause")); };
  d.still ??= matchMedia("(prefers-reduced-motion: reduce)").matches && "calm"; /* (motion switched off on this device: it starts once the part is moved) */ const snd = s.make === "sound", P = () => snd ? { from: 0, len: d.secs } : partOf(s); /* (for its sound: all of it, heard, and only when asked) */ v.muted = !snd; v.onplay = v.onpause = sign;
  d.play = () => { const p = P(); if (v.currentTime < p.from - .05 || v.currentTime >= p.from + p.len - .05) v.currentTime = p.from; v.play().then(() => tick()).catch(() => sign()); };
  // (no loop while the GIF is made: that steps through the same video, paused)
  const tick = () => { if (v.paused || !v.isConnected || T.running != null || snd) return; const p = P(), at = v.currentTime; if (at >= p.from + p.len - .03 || at < p.from - .3) v.currentTime = p.from; if (d.mark) d.mark.style.left = Math.max(0, Math.min(1, (at - p.from) / p.len)) * 100 + "%"; requestAnimationFrame(tick); };
  v.onended = () => { if (v.isConnected && T.running == null && !d.still && !snd) { v.currentTime = partOf(s).from; d.play(); } };
  box.append(b); sign(); setTimeout(() => { if (v.isConnected && T.running == null) snd ? v.pause() : d.still ? v.seeking || (v.currentTime = partOf(s).from) : d.play(); }); return box;
}
/** Small pictures from all along the video, drawn once, from a second copy so the one that's shown can keep playing. */
function filmOf(T, d) {
  if (d.film) return d.film; const n = 7, c = d.film = el("canvas", { width: n * 96, height: 96, ariaHidden: "true" }), g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  (async () => { let v; try { v = await openVideo(d.file); const k = 96 / Math.min(v.videoWidth, v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; for (let i = 0; i < n && T.s.doc === d; i++) { await seekTo(v, (i + .5) / n * d.secs); g.save(); g.beginPath(); g.rect(i * 96, 0, 96, 96); g.clip(); g.drawImage(v, i * 96 + (96 - w) / 2, (96 - h) / 2, w, h); g.restore(); } } catch (e) { /* the strip stays plain, and still works */ } finally { if (v) { URL.revokeObjectURL(v.src); v.removeAttribute("src"); v.load(); } } })(); return c;
}
/** The whole video as a strip, with a frame round the part that's used: drag it, or tap where it should be. */
function trimmer(T) {
  const s = T.s, d = s.doc, v = d.v, p = partOf(s), room = d.secs - p.len, say = el("span"), mark = d.mark = el("i"), part = el("div.part", mark), strip = el("div.strip", { tabIndex: 0, role: "slider", ariaLabel: "Part to use", ariaValueMin: "0", ariaValueMax: String(Math.round(room)) }, filmOf(T, d), part), W = `max(30px, ${p.len / d.secs * 100}%)`; part.style.width = W;
  const words = () => clock(s.from) + " – " + clock(s.from + p.len), put = t => { s.from = Math.round(Math.max(0, Math.min(room, t)) * 10) / 10; part.style.left = `calc((100% - ${W}) * ${room ? s.from / room : 0})`; say.textContent = words(); strip.setAttribute("aria-valuenow", s.from); strip.setAttribute("aria-valuetext", words()); };
  let want = null; const look = () => { if (v.seeking) { want = true; v.onseeked = () => { v.onseeked = null; if (want) { want = null; look(); } }; } else v.currentTime = s.from; }; put(p.from);
  strip.onpointerdown = e => {
    if (e.button || T.running != null) return; const a = strip.getBoundingClientRect(), b = part.getBoundingClientRect(), run = a.width - b.width, grab = e.clientX >= b.left && e.clientX <= b.right ? e.clientX - b.left : b.width / 2, move = q => { mark.style.left = 0; put((q.clientX - a.left - grab) / run * room); look(); };
    strip.setPointerCapture(e.pointerId); v.pause(); strip.classList.add("held"); if (grab === b.width / 2) move(e); strip.onpointermove = move; strip.onpointerup = strip.onpointercancel = () => { strip.onpointermove = strip.onpointerup = strip.onpointercancel = null; strip.classList.remove("held"); if (d.still === "calm") d.still = false; d.still ? look() : d.play(); };
  };
  strip.onkeydown = e => { const k = { ArrowLeft: -.5, ArrowDown: -.5, ArrowRight: .5, ArrowUp: .5, PageUp: 5, PageDown: -5, Home: -1e9, End: 1e9 }[e.key]; if (!k || T.running != null) return; e.preventDefault(); put(s.from + k); look(); };
  return [el("div.lab.row", el("span.grow", "Part to use"), say), strip];
}

/** A GIF of that part. Long ones have a few pictures a second fewer, and very big ones are squeezed a bit harder (gif.js), or they'd get huge. */
async function videoToGif(v, start, length, side, step) {
  v.pause(); const z = Math.min(1, side / Math.max(v.videoWidth, v.videoHeight)), w = Math.max(1, Math.round(v.videoWidth * z)), h = Math.max(1, Math.round(v.videoHeight * z)), c = el("canvas", { width: w, height: h }), g = c.getContext("2d", { willReadFrequently: true }), gif = gifWorker(); g.imageSmoothingQuality = "high";
  const end = Math.min(v.duration, start + length), FPS = length > 10.5 ? 10 : 12.5, n = Math.max(1, Math.round((end - start) * FPS)), many = Math.min(n, 12), shot = async t => { await seekTo(v, Math.min(t, Math.max(0, v.duration - .02))); g.drawImage(v, 0, 0, w, h); return g.getImageData(0, 0, w, h).data.buffer; };
  try {
    const samples = []; for (let i = 0; i < many; i++) { samples.push(await shot(start + (i + .5) / many * (end - start))); step((i + 1) / (n + many)); } await gif("start", { w, h, samples, ...(w * h * n > 4e7 && { still: 8, loose: 8, grain: .5 }) }, samples);
    for (let i = 0; i < n; i++) { const rgba = await shot(start + (i + .1) / FPS); await gif("add", { rgba, cs: 100 / FPS }, [rgba]); step((many + i + 1) / (n + many)); } return { bytes: await gif("end"), w, h, secs: n / FPS };
  } finally { gif.stop(); }
}

/** The best kind of H.264 this browser can write at that size, or null. */
async function mp4Kind(width, height, framerate) {
  if (typeof VideoEncoder === "undefined") return null;
  for (const codec of ["avc1.640033", "avc1.640028", "avc1.4d0028", "avc1.42e028", "avc1.42001f"]) { const c = { codec, width, height, framerate, bitrate: Math.round(Math.max(6e5, Math.min(12e6, width * height * framerate * .16))), latencyMode: "realtime", avc: { format: "avc" } }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) return c; } catch (e) { /* the next */ } }
  return null;
}
/** A picture in the colours video is meant to have (BT.709, 16 to 235). Left to itself the browser writes 0 to 255, which
 *  Windows and some phones play too strong. */
function frameOf(p, w, h, timestamp, duration) {
  const n = w * h, q = n >> 2, o = new Uint8Array(n + 2 * q);
  for (let i = 0; i < n; i++) o[i] = 16.5 + .18259 * p[i * 4] + .61423 * p[i * 4 + 1] + .06201 * p[i * 4 + 2];
  for (let y = 0, k = 0; y < h; y += 2) for (let x = 0; x < w; x += 2, k++) {
    const a = (y * w + x) * 4, c = a + w * 4, R = (p[a] + p[a + 4] + p[c] + p[c + 4]) / 4, G = (p[a + 1] + p[a + 5] + p[c + 1] + p[c + 5]) / 4, B = (p[a + 2] + p[a + 6] + p[c + 2] + p[c + 6]) / 4;
    o[n + k] = 128.5 - .10064 * R - .33857 * G + .43922 * B; o[n + q + k] = 128.5 + .43922 * R - .39894 * G - .04027 * B;
  }
  return new VideoFrame(o, { format: "I420", codedWidth: w, codedHeight: h, timestamp, duration, colorSpace: { fullRange: false, matrix: "bt709", primaries: "bt709", transfer: "bt709" } });
}
async function gifToMp4(file, step) {
  const gif = gifWorker(); let enc;
  try {
    const bytes = await file.arrayBuffer(), { w, h, cs } = await gif("open", { bytes }, [bytes]), once_ = cs.reduce((a, b) => a + b, 0), times = Math.max(1, Math.ceil(300 / once_)); // (a very short one is repeated until it lasts 3 seconds)
    let z = Math.min(1, 1920 / Math.max(w, h)); if (Math.min(w, h) * z < 64) z = 64 / Math.min(w, h); const W = Math.max(2, Math.round(w * z / 2) * 2), H = Math.max(2, Math.round(h * z / 2) * 2), kind = await mp4Kind(W, H, Math.max(5, Math.min(60, 100 * cs.length / once_))); if (!kind) throw new Error("nomp4");
    const chunks = []; let info = null, fault = null, at = 0, from = el("canvas", { width: w, height: h }), to = el("canvas", { width: W, height: H }), a = from.getContext("2d"), b = to.getContext("2d", { willReadFrequently: true }); b.imageSmoothingQuality = "high";
    enc = new VideoEncoder({ output: (k, m) => { const d = new Uint8Array(k.byteLength); k.copyTo(d); if (m && m.decoderConfig && m.decoderConfig.description) { const s = m.decoderConfig.description; info = new Uint8Array(s.buffer ? s.buffer.slice(s.byteOffset, s.byteOffset + s.byteLength) : s.slice(0)); } chunks.push({ d, key: k.type === "key" }); }, error: e => fault = e }); enc.configure(kind);
    const lens = []; for (let r = 0; r < times; r++) for (let i = 0; i < cs.length; i++) {
      a.putImageData(new ImageData(await gif("next"), w, h), 0, 0); b.drawImage(from, 0, 0, W, H); const f = frameOf(b.getImageData(0, 0, W, H).data, W, H, at * 1e4, cs[i] * 1e4); enc.encode(f, { keyFrame: lens.length % 50 === 0 }); f.close(); at += cs[i]; lens.push(cs[i]);
      while (enc.encodeQueueSize > 4 && !fault) await new Promise(ok => setTimeout(ok, 5)); if (fault) throw fault; step(lens.length / (times * cs.length + 1));
    }
    await enc.flush(); if (fault || !info || chunks.length !== lens.length) throw fault || new Error("failed"); return { bytes: mp4(W, H, info, chunks, lens), w: W, h: H, secs: at / 100 };
  } finally { gif.stop(); if (enc && enc.state !== "closed") enc.close(); }
}
/** Puts the pictures in an MP4 file. Time is counted in hundredths of a second, as in a GIF. */
function mp4(w, h, avcC, chunks, lens) {
  const u32 = (...v) => new Uint8Array(v.flatMap(x => [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255])), u16 = (...v) => new Uint8Array(v.flatMap(x => [x >> 8 & 255, x & 255])), str = s => new TextEncoder().encode(s), join = a => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
  const box = (t, ...k) => { const b = join(k); return join([u32(b.length + 8), str(t), b]); }, zero = n => new Uint8Array(n), same = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), all = lens.reduce((a, b) => a + b, 0), runs = []; for (const l of lens) runs.length && runs[runs.length - 1][1] === l ? runs[runs.length - 1][0]++ : runs.push([1, l]);
  const keys = chunks.map((c, i) => c.key ? i + 1 : 0).filter(Boolean), ftyp = box("ftyp", str("isom"), u32(512), str("isomiso2avc1mp41"));
  const moov = at => box("moov", box("mvhd", u32(0, 0, 0, 100, all, 0x10000), u16(0x100), zero(10), same, zero(24), u32(2)), box("trak", box("tkhd", u32(3, 0, 0, 1, 0, all), zero(8), u16(0, 0, 0, 0), same, u32(w * 65536, h * 65536)),
    box("mdia", box("mdhd", u32(0, 0, 0, 100, all), u16(0x55c4, 0)), box("hdlr", u32(0, 0), str("vide"), zero(12), str("Video\0")), box("minf", box("vmhd", u32(1), zero(8)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
      box("stbl", box("stsd", u32(0, 1), box("avc1", zero(6), u16(1), zero(16), u16(w, h), u32(0x480000, 0x480000, 0), u16(1), zero(32), u16(24, 0xffff), box("avcC", avcC), box("colr", str("nclx"), u16(1, 1, 1), zero(1)))), box("stts", u32(0, runs.length), u32(...runs.flat())), box("stss", u32(0, keys.length), u32(...keys)), box("stsc", u32(0, 1, 1, chunks.length, 1)), box("stsz", u32(0, 0, chunks.length), u32(...chunks.map(c => c.d.length))), box("stco", u32(0, 1, at)))))));
  return join([ftyp, moov(ftyp.length + moov(0).length + 8), box("mdat", ...chunks.map(c => c.d))]);
}

// ---------- just the sound
/** The sound track of an MP4 or MOV, found without reading the whole file: { copy: true, parts, sizes... } when it's AAC, which can be
 *  taken out as it is; { none: true } when there's no sound; {} for anything else (the browser has to decode it). */
async function soundTrack(file) {
  const read = async (a, b) => new DataView(await file.slice(a, b).arrayBuffer()), name = (v, p) => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3));
  let at = 0, moov = null, first = true;
  while (at + 8 <= file.size) {
    const h = await read(at, at + 16); let n = h.getUint32(0), t = name(h, 4); if (first && !/^(ftyp|moov|wide|mdat|free|skip)$/.test(t)) return {}; first = false;
    if (n === 1) n = h.getUint32(8) * 4294967296 + h.getUint32(12); else if (n === 0) n = file.size - at; if (n < 8) return {}; if (t === "moov") { if (n > 2e8) return {}; moov = await read(at, at + n); break; } at += n;
  }
  if (!moov) return {};
  /** The boxes between a and b: [type, start of what's in it, end] */
  const boxes = (a, b) => { const o = []; while (a + 8 <= b) { const n = moov.getUint32(a); if (n < 8 || a + n > b) break; o.push([name(moov, a + 4), a + 8, a + n]); a += n; } return o; };
  const inside = (b, ...path) => { for (const t of path) { b = b && boxes(b[1], b[2]).find(x => x[0] === t); } return b; }, u = p => moov.getUint32(p), top = boxes(8, moov.byteLength);
  if (top.some(b => b[0] === "mvex")) return {}; // (in pieces, as when streamed)
  const tracks = top.filter(b => b[0] === "trak" && (h => h && name(moov, h[1] + 8) === "soun")(inside(b, "mdia", "hdlr"))); if (!tracks.length) return { none: true };
  for (const t of tracks) {
    const stbl = inside(t, "mdia", "minf", "stbl"), g = k => inside(stbl, k), stsd = g("stsd"), mdhd = inside(t, "mdia", "mdhd"); if (!stsd || !mdhd || u(stsd[1] + 4) !== 1 || name(moov, stsd[1] + 12) !== "mp4a") continue;
    const e = stsd[1] + 8, end = e + u(e); let esds = null; for (let p = e + 36; p + 8 < end; p++) if (name(moov, p) === "esds" && u(p - 4) >= 12 && p - 4 + u(p - 4) <= end) { esds = new Uint8Array(moov.buffer.slice(p - 4, p - 4 + u(p - 4))); break; }
    const stsz = g("stsz"), stsc = g("stsc"), stts = g("stts"), co = g("stco") || g("co64"), wide64 = co && co[0] === "co64"; if (!esds || !stsz || !stsc || !stts || !co) continue;
    const same = u(stsz[1] + 4), n = u(stsz[1] + 8); if (!n) continue; const sizes = new Array(n); for (let i = 0; i < n; i++) sizes[i] = same || u(stsz[1] + 12 + i * 4);
    const parts = [], runs = u(stsc[1] + 4), chunks = u(co[1] + 4); let i = 0, r = 0;
    for (let c = 0; c < chunks && i < n; c++) {
      while (r + 1 < runs && u(stsc[1] + 8 + (r + 1) * 12) <= c + 1) r++; const p = co[1] + 8 + c * (wide64 ? 8 : 4), a = wide64 ? u(p) * 4294967296 + u(p + 4) : u(p); let len = 0; for (let k = u(stsc[1] + 12 + r * 12); k-- && i < n;) len += sizes[i++];
      const last = parts[parts.length - 1]; if (last && last[1] === a) last[1] += len; else parts.push([a, a + len]);
    }
    if (i < n || parts.some(p => p[1] > file.size)) continue; // (cut short: a damaged one)
    const v1 = moov.getUint8(mdhd[1]) === 1, rate = u(mdhd[1] + (v1 ? 20 : 12)), times = new Uint8Array(moov.buffer.slice(stts[1] - 8, stts[2])); let ticks = 0; for (let k = 0; k < u(stts[1] + 4); k++) ticks += u(stts[1] + 8 + k * 8) * u(stts[1] + 12 + k * 8);
    const elst = inside(t, "edts", "elst"); let skip = 0; if (elst && !moov.getUint8(elst[1])) for (let k = 0; k < u(elst[1] + 4); k++) { const m = moov.getInt32(elst[1] + 12 + k * 12); if (m >= 0) { skip = m; break; } } if (skip >= ticks) skip = 0;
    return { copy: true, parts, sizes, esds, times, rate, ticks, skip, ch: Math.max(1, moov.getUint16(e + 24)), hz: u(e + 32) >>> 16 || rate, secs: (ticks - skip) / rate };
  }
  return {};
}
/** That track in a file of its own, exactly as it was: an M4A. */
async function m4a(file, s) {
  const u32 = (...v) => { const o = new DataView(new ArrayBuffer(v.length * 4)); v.forEach((x, i) => o.setUint32(i * 4, x)); return new Uint8Array(o.buffer); }, u16 = (...v) => new Uint8Array(v.flatMap(x => [x >> 8 & 255, x & 255])), str = t => new TextEncoder().encode(t), zero = n => new Uint8Array(n);
  const box = (t, ...k) => { const n = k.reduce((a, x) => a + x.length, 8), o = new Uint8Array(n); o.set(u32(n)); o.set(str(t), 4); let p = 8; for (const x of k) { o.set(x, p); p += x.length; } return o; };
  const same = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000), len = s.ticks - s.skip, ftyp = box("ftyp", str("M4A "), u32(512), str("M4A isomiso2mp42")), sizes = zero(s.sizes.length * 4), v = new DataView(sizes.buffer); s.sizes.forEach((x, i) => v.setUint32(i * 4, x));
  const moov = at => box("moov", box("mvhd", u32(0, 0, 0, s.rate, len, 0x10000), u16(0x100), zero(10), same, zero(24), u32(2)), box("trak", box("tkhd", u32(7, 0, 0, 1, 0, len), zero(8), u16(0, 0, 0x100, 0), same, u32(0, 0)), box("edts", box("elst", u32(0, 1, len, s.skip, 0x10000))),
    box("mdia", box("mdhd", u32(0, 0, 0, s.rate, s.ticks), u16(0x55c4, 0)), box("hdlr", u32(0, 0), str("soun"), zero(12), str("Sound\0")), box("minf", box("smhd", zero(8)), box("dinf", box("dref", u32(0, 1), box("url ", u32(1)))),
      box("stbl", box("stsd", u32(0, 1), box("mp4a", zero(6), u16(1), zero(8), u16(s.ch, 16, 0, 0), u32(s.hz * 65536), s.esds)), s.times, box("stsc", u32(0, 1, 1, s.sizes.length, 1)), box("stsz", u32(0, 0, s.sizes.length), sizes), box("stco", u32(0, 1, at)))))));
  const data = await new Blob(s.parts.map(([a, b]) => file.slice(a, b))).arrayBuffer(), head = moov(0).length; return new Blob([ftyp, moov(ftyp.length + head + 8), u32(data.byteLength + 8), str("mdat"), data], { type: "audio/mp4" });
}
/** The sound as a WAV, 16 bits: the browser reads whatever it can play. */
async function wav(file, s, secs, step) {
  if (secs * (s.hz || 48000) * (s.ch || 2) > (DEVICE === "computer" ? 2e8 : 1e8)) throw new Error("longsound"); // (about 35 minutes in stereo, 17 on a phone: more may not fit in its memory)
  const bytes = await (s.copy ? await m4a(file, s) : file).arrayBuffer(), C = window.OfflineAudioContext || window.webkitOfflineAudioContext; step(.2); let a; try { a = await new C(1, 1, s.hz >= 8000 && s.hz <= 96000 ? s.hz : 48000).decodeAudioData(bytes); } catch (e) { throw new Error("nosound"); } if (!a.length) throw new Error("nosound"); step(.6);
  const ch = Math.min(2, a.numberOfChannels), n = a.length, o = new DataView(new ArrayBuffer(44 + n * ch * 2)), t = (p, x) => [...x].forEach((c, i) => o.setUint8(p + i, c.charCodeAt())), L = (p, v) => o.setUint32(p, v, true), S = (p, v) => o.setUint16(p, v, true);
  t(0, "RIFF"); L(4, 36 + n * ch * 2); t(8, "WAVEfmt "); L(16, 16); S(20, 1); S(22, ch); L(24, a.sampleRate); L(28, a.sampleRate * ch * 2); S(32, ch * 2); S(34, 16); t(36, "data"); L(40, n * ch * 2); const all = new Int16Array(o.buffer, 44);
  for (let c = 0; c < ch; c++) { const d = a.getChannelData(c); for (let i = 0, p = c; i < n; i++, p += ch) { const v = d[i]; all[p] = v >= 1 ? 32767 : v <= -1 ? -32768 : Math.round(v * 32767); } }
  return new Blob([o.buffer], { type: "audio/wav" });
}
