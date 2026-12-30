// Joining PDFs without losing anything: every page goes over whole, with its form boxes, notes and links, and then the
// things that belong to the file and not to a page: bookmarks, the form itself, attachments, layers.
const each = (a, f) => { if (a && a.isArray()) for (let i = 0; i < a.length; i++) f(a.get(i), i); };
const has = o => !!o && !o.isNull();
const root = d => d.getTrailer().get("Root");
const sub = (d, o, key, list) => { let v = o.get(key); if (!has(v)) { o.put(key, list ? d.newArray() : d.newDictionary()); v = o.get(key); } return v; };

/** Every name and what it stands for, from a PDF's name tree. */
function names(tree, out = [], deep = 0) {
  if (!has(tree) || deep > 40) return out;
  const n = tree.get("Names"); if (has(n)) for (let i = 0; i + 1 < n.length; i += 2) out.push([n.get(i).asString(), n.get(i + 1)]);
  each(tree.get("Kids"), k => names(k, out, deep + 1)); return out;
}
/** Where a link or a bookmark goes, written so it still fits in another file: the page as its number in this one. */
function spots(src, pages) {
  const at = new Map(pages.map((p, i) => [p.asIndirect(), i])), named = new Map(names(root(src).get("Names", "Dests"))), old = root(src).get("Dests"); if (has(old)) old.forEach((v, k) => named.set(String(k), v));
  return d => {
    if (!has(d)) return null; if (d.isString() || d.isName()) d = named.get(d.isName() ? d.asName() : d.asString()); if (!d) return null; if (d.isDictionary()) d = d.get("D"); if (!d.isArray() || !d.length) return null;
    const p = d.get(0), i = p.isIndirect() ? at.get(p.asIndirect()) : p.isNumber() ? p.asNumber() : null; if (i == null || !pages[i]) return null;
    const a = src.newArray(); a.push(i); for (let k = 1; k < d.length; k++) a.push(d.get(k)); return a;
  };
}
/** Links and bookmarks: { Dest } or { A: GoTo }. Both end up as Dest. */
function aim(o, spot) {
  const act = o.get("A"), d = has(o.get("Dest")) ? o.get("Dest") : has(act) && act.isDictionary() && String(act.get("S")) === "/GoTo" ? act.get("D") : null; if (!d) return;
  const a = spot(d); o.delete("Dest"); if (has(act) && String(act.get("S")) === "/GoTo") o.delete("A"); if (a) o.put("Dest", a);
}
const land = (o, pages) => { const d = o.get("Dest"); if (has(d) && d.isArray() && d.get(0).isNumber()) d.put(0, pages[d.get(0).asNumber()]); };

/** Puts all of src at the end of out. src is a copy made for this, and is changed on the way. */
export function append(out, src) {
  const n = src.countPages(), from = []; for (let i = 0; i < n; i++) from.push(src.findPage(i));
  const spot = spots(src, from), map = out.newGraftMap(), to = [], R = root(out), S = root(src);
  // pages stand alone first: what they had from the page above them is written on them, and nothing points at another page
  for (const p of from) {
    for (const k of ["Resources", "MediaBox", "CropBox", "Rotate"]) { const v = p.getInheritable(k); if (has(v)) p.put(k, v); }
    each(p.get("Annots"), a => { if (!a.isDictionary()) return; aim(a, spot); a.delete("P"); a.delete("StructParent"); });
  }
  for (const p of from) for (const k of ["Parent", "StructParents", "B"]) p.delete(k);
  for (const p of from) { const g = map.graftObject(p); out.insertPage(-1, g); to.push(out.findPage(out.countPages() - 1)); }
  for (const p of to) each(p.get("Annots"), a => { if (a.isDictionary()) { a.put("P", p); land(a, to); } });
  form(out, src, R, S, map); marks(out, src, R, S, map, spot, to); layers(out, R, S, map);
  for (const k of ["EmbeddedFiles", "JavaScript"]) { // what's attached, and what a form reckons with
    const more = names(S.get("Names", k)); if (!more.length) continue; const all = new Map(names(R.get("Names", k)).map(([a, v]) => [a, v]));
    for (const [a, v] of more) { let b = a; for (let i = 2; all.has(b); i++) b = a + " " + i; all.set(b, map.graftObject(v)); }
    const list = out.newArray(); for (const a of [...all.keys()].sort((x, y) => x < y ? -1 : 1)) { list.push(out.newString(a)); list.push(all.get(a)); } const t = out.newDictionary(); t.put("Names", list); sub(out, R, "Names").put(k, t);
  }
  map.destroy();
}
/** The form: its boxes came with the pages; here they join the list. Two boxes with one name would fill in together, so a second one is renamed. */
function form(out, src, R, S, map) {
  const f = S.get("AcroForm"); if (!has(f) || !has(f.get("Fields")) || !f.get("Fields").length) return;
  const g = sub(out, R, "AcroForm"), list = sub(out, g, "Fields", true), used = new Set(); each(list, x => used.add(x.get("T").asString()));
  each(f.get("Fields"), x => { const y = map.graftObject(x), t = has(y.get("T")) ? y.get("T").asString() : ""; if (t) { let u = t; for (let i = 2; used.has(u); i++) u = t + " " + i; used.add(u); if (u !== t) y.put("T", out.newString(u)); }
    for (const k of ["DA", "Q"]) if (!has(y.get(k)) && has(f.get(k))) y.put(k, map.graftObject(f.get(k))); list.push(y); });
  const dr = f.get("DR"); if (has(dr)) { const mine = sub(out, g, "DR"); dr.forEach((v, k) => { if (!v.isDictionary()) return; const m = sub(out, mine, String(k)); v.forEach((w, j) => { if (!has(m.get(String(j)))) m.put(String(j), map.graftObject(w)); }); }); }
  if (!has(g.get("DA")) && has(f.get("DA"))) g.put("DA", map.graftObject(f.get("DA"))); if (String(f.get("NeedAppearances")) === "true") g.put("NeedAppearances", true);
  if (has(f.get("CO"))) { const co = sub(out, g, "CO", true); each(f.get("CO"), x => co.push(map.graftObject(x))); } g.delete("XFA");
}
/** Bookmarks, one by one (a long chain copied in one go could run out of room). */
function marks(out, src, R, S, map, spot, to) {
  const top = S.get("Outlines"); if (!has(top) || !has(top.get("First"))) return; const mine = sub(out, R, "Outlines"); if (!mine.isIndirect()) { R.put("Outlines", out.addObject(mine)); } const home = R.get("Outlines"), seen = new Set();
  const copy = (first, parent, deep) => { let last = has(parent.get("Last")) ? parent.get("Last") : null, open = 0;
    for (let x = first; has(x) && !seen.has(x.asIndirect()) && deep < 60; x = x.get("Next")) {
      seen.add(x.asIndirect()); aim(x, spot); const y = out.addObject(out.newDictionary()); for (const k of ["Title", "Dest", "A", "C", "F"]) if (has(x.get(k))) y.put(k, map.graftObject(x.get(k))); land(y, to);
      y.put("Parent", parent); if (last) { last.put("Next", y); y.put("Prev", last); } else parent.put("First", y); last = y; parent.put("Last", y); open++;
      if (has(x.get("First"))) { const k = copy(x.get("First"), y, deep + 1), shown = x.get("Count").asNumber() > 0; y.put("Count", shown ? k : -k); if (shown) open += k; }
    } return open; };
  const had = has(home.get("Count")) ? Math.max(0, home.get("Count").asNumber()) : 0; home.put("Count", had + copy(top.get("First"), home, 0));
}
/** Layers: which are there, and which are hidden. */
function layers(out, R, S, map) {
  const o = S.get("OCProperties"); if (!has(o) || !has(o.get("OCGs"))) return; const g = sub(out, R, "OCProperties"), all = sub(out, g, "OCGs", true), d = sub(out, g, "D"), sd = o.get("D"), on = new Set(), off = []; each(sd.get("ON"), x => on.add(x.asIndirect()));
  each(o.get("OCGs"), x => { all.push(map.graftObject(x)); if (String(sd.get("BaseState")) === "/OFF" && !on.has(x.asIndirect())) off.push(x); }); each(sd.get("OFF"), x => off.push(x));
  if (off.length) { const l = sub(out, d, "OFF", true); for (const x of off) l.push(map.graftObject(x)); } const more = sd.get("Order"); if (has(more)) { const l = sub(out, d, "Order", true); each(more, x => l.push(map.graftObject(x))); }
}
