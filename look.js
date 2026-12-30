// Light or dark, before anything is drawn (so it never flashes). "auto" follows the phone.
"use strict";
const darkPhone = matchMedia("(prefers-color-scheme: dark)");
const keep = { get(k) { try { return localStorage.getItem("dc-" + k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem("dc-" + k) : localStorage.setItem("dc-" + k, v); } catch (e) { /* private window */ } } };
// On a phone dark is black, like the phone's own apps (the owner's B). Chrome on an iPhone has gray bars of its own, always the same
// (background_color in its public code), so there the page is that gray and runs into them; from the Home Screen there are no bars.
const handy = /iPhone|iPod|Android.*Mobile/.test(navigator.userAgent), grayBars = /CriOS/.test(navigator.userAgent) && navigator.standalone !== true;
document.documentElement.classList.toggle("handy", handy); document.documentElement.classList.toggle("graybars", handy && grayBars);
function look() {
  const l = keep.get("look") || "auto", dark = l === "dark" || l === "auto" && darkPhone.matches;
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector("meta[name=theme-color]").content = dark ? handy ? grayBars ? "#353739" : "#000000" : "#1d232c" : "#f3f5f9";
}
darkPhone.addEventListener("change", look); look();
// A file that got lost on a bad connection would leave the page blank: load it again, three times at most.
addEventListener("error", e => {
  if (!e.target || !/^(SCRIPT|LINK)$/.test(e.target.tagName || "")) return;
  let n = 0; try { n = +sessionStorage.getItem("dc-again") || 0; sessionStorage.setItem("dc-again", n + 1); } catch (x) { return; }
  if (n < 3) setTimeout(() => location.reload(), 400 * (n + 1));
}, true);
addEventListener("load", () => { if (typeof show === "function") try { sessionStorage.removeItem("dc-again"); } catch (x) { /* fine */ } });
