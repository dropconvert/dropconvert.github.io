// ("no-cache" asks whether what the browser has is still the newest, and only fetches it again if not)
// Keeps the whole app on the device, so it works with no connection. Change V whenever any file changes.
const V = "dropconvert-web-52";
const FILES = ["./", "app.css", "app.js", "video.js", "gif.js", "look.js", "crisp.js", "icons.js", "worker.js", "convert.js", "merge.js", "words.js", "desk.js", "ink.js", "heic-to-jpg.html", "heic-to-pdf.html", "jpg-to-pdf.html", "pdf-to-jpg.html", "webp-to-png.html", "resize-image.html", "compress-image.html", "merge-pdf.html", "split-pdf.html", "compress-pdf.html", "sign-pdf.html", "pdf-to-text.html", "video-to-gif.html", "open-rar.html", "view.js", "quick.js", "zip.js", "arc.js", "meta.js", "crop.js", "archivo.ttf", "manifest.webmanifest",
  "lib/mupdf.js", "lib/mupdf-wasm.js", "lib/mupdf-wasm.wasm", "lib/webp_enc.js", "lib/webp_enc.wasm", "lib/elheif-wasm.js", "lib/LICENSE", "lib/CREDITS.txt", "img/icon-180.png", "img/icon-192.png", "img/icon-512.png", "img/icon-mask.png"];
const TOOLS = ["pdf", "convert", "merge", "split", "compress", "text", "password", "zip", "video", "edit-pdf", "quick"]; // (LINKS in app.js)
addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "no-cache" })))).then(() => skipWaiting())));
addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("dropconvert-web-") && k !== V).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  // Shared from another app (Android): the files are caught here, on the device, and handed to the page. Nothing goes out.
  if (e.request.method === "POST" && u.origin === location.origin && u.pathname === new URL("share", registration.scope).pathname) return e.respondWith((async () => {
    try { const files = (await e.request.formData()).getAll("files").filter(f => f && f.size), c = await caches.open("dropconvert-shared"); for (const k of await c.keys()) await c.delete(k); let n = 0; for (const f of files) await c.put("shared/" + n++, new Response(f, { headers: { "content-type": f.type || "application/octet-stream", "x-name": encodeURIComponent(f.name || "Shared") } })); } catch (x) { console.warn(x); }
    return Response.redirect("./?shared#quick-convert", 303); })());
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // An address without .html: a tool's own (/merge), which is the app itself, or a page for a search
  const name = e.request.mode === "navigate" && u.pathname.slice(new URL(registration.scope).pathname.length), kept = c => c.match(e.request, { ignoreSearch: true }).then(r => r || (name && (TOOLS.includes(name.replace(/\.html$/, "")) ? c.match("./") : c.match(name + ".html"))));
  e.respondWith(caches.open(V).then(kept).then(r => r || fetch(e.request).then(r => { if (r.ok && /\/lib\/libarchive/.test(u.pathname)) { const c = r.clone(); e.waitUntil(caches.open(V).then(k => k.put(e.request, c))); } return r; }))); // (the part for RAR and 7Z is big, so it's only kept once someone needs it)
});
