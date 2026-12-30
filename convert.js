// Making WebP and HEIC, and opening HEIC, where the browser itself can't. Off to the side, so the page never freezes, and only
// loaded when it's needed. libwebp (through jSquash) does the WebP; libheif, libde265 and kvazaar (through elheif) the HEIC.
const loaded = {};
const heif = () => loaded.heif ||= (async () => { await import("./lib/elheif-wasm.js"); const m = {}; await new Promise((ok, bad) => { m.onRuntimeInitialized = ok; m.onAbort = bad; globalThis.__init__ELHEIF_MODULE(m); }); return m; })();
const webp = () => loaded.webp ||= (async () => (await import("./lib/webp_enc.js")).default({ noInitialRun: true }))();
const WEBP = { quality: 90, target_size: 0, target_PSNR: 0, method: 4, sns_strength: 50, filter_strength: 60, filter_sharpness: 0, filter_type: 1, partitions: 0, segments: 4, pass: 1, show_compressed: 0, preprocessing: 0, autofilter: 0, partition_limit: 0,
  alpha_compression: 1, alpha_filtering: 1, alpha_quality: 100, lossless: 0, exact: 0, image_hint: 0, emulate_jpeg_size: 0, thread_level: 0, low_memory: 0, near_lossless: 100, use_delta_palette: 0, use_sharp_yuv: 0 };
const DO = {
  /** A HEIC file's picture (the first, if it holds several), turned the way it should be: { rgba, w, h } */
  async open({ bytes }) { const r = (await heif()).jsDecodeImage(new Uint8Array(bytes)); if (r.err || !r.data.length) throw new Error("photo"); const p = r.data[0]; return { rgba: p.data.slice(0, p.width * p.height * 4).buffer, w: p.width, h: p.height }; }, // (elheif hands back twice the length, the rest of it empty)
  async heic({ rgba, w, h }) { const r = (await heif()).jsEncodeImage(new Uint8Array(rgba), w, h); if (r.err || !r.data.length) throw new Error("make"); return { bytes: r.data.slice().buffer }; },
  async webp({ rgba, w, h, q }) { const r = (await webp()).encode(new Uint8ClampedArray(rgba), w, h, q ? { ...WEBP, quality: q } : WEBP); if (!r) throw new Error("make"); return { bytes: r.slice().buffer }; }
};
let turn = Promise.resolve(); // (one at a time: each needs a lot of memory)
onmessage = ({ data: { n, op, a } }) => { turn = turn.then(async () => { try { const r = await DO[op](a); postMessage({ n, r }, [r.bytes || r.rgba]); } catch (e) { console.warn(op, e); postMessage({ n, e: e && ["photo", "make"].includes(e.message) ? e.message : op === "open" ? "photo" : "make" }); } }); };
