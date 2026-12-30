// The computer layout: the same page and tools as on a phone, set out like the Windows app. Tools down the left, files in the
// middle, options and Export on the right. app.js makes every piece; this puts them in place when the window is wide enough.
"use strict";
const ROOM = matchMedia("(min-width: 980px) and (min-height: 540px)"); // (the height keeps a phone on its side in the phone layout)
let wide = ROOM.matches;
// An iPad calls itself a Mac, but a Mac has no touch screen. What can't be told (Mac, Linux, anything else) hears nothing of the Windows app.
const WINPC = /Windows NT/.test(navigator.userAgent), PHONE = !WINPC && (/Android|iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1), PROJECT = "https://github.com/dropconvert/dropconvert", SETUP = PROJECT + "/releases/latest/download/dropconvert-setup.exe";
/** "tap" on a phone, "click" with a mouse. */
const hand = s => DEVICE === "computer" ? s.replace(/\btap\b/, "click").replace(/^Tap\b/, "Click") : s;

// ---------- the Windows app: a card on a Windows PC, a quiet line on phones and tablets, nothing anywhere else
const winOff = () => keep.get("win") === "off";
/** What it adds, on a Windows PC, until files are added or it's closed. By design it sits under the drop area; that's the one line in deskShow marked SPOT. */
const winCard = () => WINPC && !winOff() && el("div.win", icon("logo"), el("div.grow", el("b", "Get the full app, free"), el("ul", ["Word and Excel files", "Reads scanned pages", "Edits the words in PDFs", "Right-click in File Explorer"].map(t => el("li", icon("tick"), el("span", t))))),
  el("a.btn.blue", { href: SETUP, rel: "noopener" }, icon("drop"), "Download for Windows"), round("p_x", "Hide this", () => { keep.set("win", "off"); show(); }));
/** In the sidebar on a Windows PC, always there (the owner's pick: a clean card with a soft shadow). In a very low window it's one line. */
const winSide = () => WINPC && [el("div.wa", el("div.row", icon("logo"), el("div.grow", el("b", "Get the Windows app"), el("span", "Free, does more"))), el("a.btn.blue", { href: SETUP, rel: "noopener" }, icon("drop"), "Download")), el("a.link.wl", { href: SETUP, rel: "noopener" }, "Get the Windows app")];
/** One quiet line: on a phone or tablet, which can't install it, and in a Windows window too narrow for the card. */
const winLine = () => (PHONE || WINPC) && !winOff() && el("div.quiet", el("span", "On a Windows PC?"), " ", el("a.link", { href: PROJECT, target: "_blank", rel: "noopener" }, "Get the full app"));
const winRow = () => (PHONE || WINPC) && setRow("drop", "Get the Windows app", WINPC ? { href: SETUP } : { href: PROJECT, target: "_blank" });

// ---------- the page
function goTo(k) { const st = history.state || {}; if (at === k && !st.done) return; st.at && !st.done ? history.replaceState({ at: k }, "") : history.pushState({ at: k }, ""); show(); }
function side(on) {
  const dark = document.documentElement.classList.contains("dark");
  return el("nav.side", brand(".brand"), el("div.nav", Object.entries(TOOLS).filter(([k]) => k !== "quick").map(([k, t]) => el("button" + (k === on ? ".on" : ""), { type: "button", ariaCurrent: k === on ? "page" : null, onclick: () => goTo(k) }, icon(t.ic), el("span.cut", t.name)))),
    el("div.low", !WINPC && winLine(), winSide(), el("div.row", el("button.swrow.grow", { type: "button", role: "switch", ariaChecked: String(dark), onclick: () => { keep.set("look", dark ? "light" : "dark"); look(); show(); } }, el("span.sw"), el("span", "Dark mode")), round("cog", "Settings", settings)), el("div.foot", "FREE \u00a0·\u00a0 OFFLINE \u00a0·\u00a0 OPEN SOURCE")));
}
/** Said right where files are added (the owner's pick), under what the drop area takes. */
const staysHere = main => { const d = $(".drop", main); d && d.append(el("div.private", icon("lock"), el("span", `Your files stay on this ${DEVICE}. Nothing is uploaded.`))); return main; };
/** Everything on screen for tool T: working on files, finished, or looking at the result. */
function deskShow(T, st) {
  const over = st.done && T.result, view = over && st.view && T.view, empty = !over && !(T.s.doc || T.s.list && T.s.list.length);
  const land = empty && PAGE && PAGE.at === T.key && !(history.state || {}).at;
  const title = el("div.hd", over && round("p_left", "Back", () => history.back()), el("h1.cut", view ? raw(T.result.files.length > 1 ? T.result.name : T.result.files[0].name) : land ? PAGE.head : T.name), view && keepBtn(), quickBtn(view && T));
  if (over) { const m = view ? viewPage(T) : donePage(T); m.classList.add("card", "whole"); return [side(T.key), el("div.main", title, m)]; }
  if (T.full && T.s.doc) return [side(T.key), el("div.main", title, T.full())];
  if (T.key === "quick") { const all = T.desk(); if (all) return [side(T.key), el("div.main", title, all)]; }
  const [main, foot] = T.page(); staysHere(main); const mid = el("div.mid", [...main.children].filter(c => !c.matches(".opts")));
  if (empty) { const w = winCard(); w && mid.append(w); } // SPOT
  return [side(T.key), el("div.main", title, el("div.cols", mid, el("div.rt", el("div.card.opts", el("h2", "Options"), land && el("div.note", PAGE.text), T.opts(), land && points()), foot || dock(T, T.key === "photos" ? tr("Photos") : T.key === "merge" ? tr("Combined") : "", T.suf ? T.suf() : ".pdf", false))))];
}
/** The window went over the line. A box that's open stays, with what's typed or drawn in it. */
function reflow() {
  if (ROOM.matches === wide) return; const p = TOOLS[at];
  if (wide && p && !(history.state || {}).at && (p.s.doc || p.s.list && p.s.list.length)) history.pushState({ at }, ""); show(true);
}
ROOM.addEventListener("change", reflow);
