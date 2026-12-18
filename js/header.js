/* header: projects menu, phone menu, and the current section lit */
(() => {
  const dd = document.querySelector(".hdr__dd"), btn = dd && dd.querySelector(".hdr__ddbtn");
  const nav = document.getElementById("hdrNav"), burger = document.querySelector(".hdr__burger");
  const setDD = (o) => { if (!dd) return; dd.classList.toggle("is-open", o); btn.setAttribute("aria-expanded", o); };
  if (btn) btn.addEventListener("click", (e) => { e.stopPropagation(); setDD(!dd.classList.contains("is-open")); });
  const setNav = (o) => { nav.classList.toggle("is-open", o); burger.setAttribute("aria-expanded", o); };
  if (burger) burger.addEventListener("click", (e) => { e.stopPropagation(); setNav(!nav.classList.contains("is-open")); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".hdr__dd")) setDD(false); if (!e.target.closest(".hdr")) setNav(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { setDD(false); setNav(false); } });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { setDD(false); setNav(false); }));
  /* scrollspy */
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const map = new Map();
  links.forEach(a => { const el = document.querySelector(a.getAttribute("href")); if (el) map.set(el, a); });
  const projEls = [...document.querySelectorAll('section[id^="p-"]')];
  const onScroll = () => {
    const y = innerHeight * 0.35; let cur = null;
    [...map.keys(), ...projEls].forEach(el => { const r = el.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = el; });
    links.forEach(a => a.classList.remove("on")); btn && btn.classList.remove("on");
    if (!cur) return;
    if (cur.id.startsWith("p-")) { btn && btn.classList.add("on"); nav.querySelectorAll(".hdr__panel a").forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + cur.id)); }
    else if (map.get(cur)) map.get(cur).classList.add("on");
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
(() => { const h = document.querySelector(".hdr"); if (!h) return; const f = () => h.classList.toggle("is-scrolled", scrollY > 40); addEventListener("scroll", f, { passive: true }); f(); })();

/* hide the header while scrolling; bring it back when scrolling pauses */
(function () {
  var h = document.querySelector("header.top3.hdr"); if (!h) return;
  var t = 0, last = scrollY;
  addEventListener("scroll", function () {
    var y = scrollY, moved = Math.abs(y - last) > 4; last = y;
    var open = h.querySelector(".hdr__nav.is-open, [aria-expanded='true']");
    if (y > 120 && moved && !open && !h.matches(":focus-within")) h.classList.add("is-away");
    clearTimeout(t); t = setTimeout(function () { h.classList.remove("is-away"); }, 260);
  }, { passive: true });
})();

/* Animated icons for the Projects menu */
(() => {
  const S = (inner) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  const I = {
    "p-joy": S('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle class="a-look" cx="12" cy="12" r="3"/>'),
    "p-adam": S('<circle cx="12" cy="8" r="3.2"/><path d="M5.5 19.5c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle class="a-ping" cx="12" cy="12" r="10" stroke-opacity=".5"/>'),
    "p-track": S('<circle class="a-move" cx="9" cy="12" r="2.2" fill="currentColor" stroke="none"/><rect class="a-move" x="5" y="8" width="8" height="8" rx="1.5" stroke-dasharray="2 2"/>'),
    "p-engage": S('<path class="a-draw" d="M2 12h4l2-5 3 10 3-7 2 2h6" stroke-dasharray="40" />'),
    "p-ndna": S('<g class="a-wave"><path d="M7 3c0 6 10 6 10 12s-10 6-10 6"/><path d="M17 3c0 6-10 6-10 12s10 6 10 6"/></g><path d="M9 7h6M9 17h6" stroke-opacity=".6"/>'),
    "p-gradient": S('<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M9 3l3 3 3-3"/><rect class="a-blink" x="6" y="9" width="12" height="6" rx="1" fill="currentColor" stroke="none" fill-opacity=".25"/>'),
    "p-dino": S('<path class="a-bar a1" d="M5 9v6"/><path class="a-bar a2" d="M9 6v12"/><path class="a-bar a3" d="M13 8v8"/><path class="a-bar a4" d="M17 5v14"/><path class="a-bar a5" d="M21 10v4"/>'),
    "p-kannadi": S('<ellipse cx="12" cy="9" rx="5" ry="6.5"/><path d="M5 21h14"/><path class="a-drop" d="M12 13.5c-1 1.4-1.6 2.3-1.6 3a1.6 1.6 0 003.2 0c0-.7-.6-1.6-1.6-3z" fill="currentColor" stroke="none"/>'),
    "p-mayilpeeli": S('<g class="a-sway"><path d="M12 22V8"/><path d="M12 3c3.6 2.2 4.6 6.6 0 11-4.6-4.4-3.6-8.8 0-11z"/><circle cx="12" cy="8" r="1.8"/></g>'),
    "p-silhouette": S('<path class="a-flame" d="M12 2.5c1.6 1.8 1.6 3.4 0 4.6-1.6-1.2-1.6-2.8 0-4.6z" fill="currentColor" stroke="none"/><path d="M9 21l1.5-6.5L8 11l4-2 4 2-2.5 3.5L15 21"/><path d="M12 9V7"/>'),
    "p-pitute": S('<path class="a-bounce" d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0C18.5 15 12 21 12 21z"/><circle class="a-bounce" cx="12" cy="10" r="2.3"/>'),
    "p-madhuri": S('<rect x="3" y="9" width="18" height="11" rx="2"/><path d="M7 9l10-5"/><circle cx="15.5" cy="14.5" r="2.5"/><path class="a-blink" d="M6.5 13h4M6.5 16h4"/>'),
    "p-shoo": S('<path class="a-pop1" d="M3 6.5A2.5 2.5 0 015.5 4h7A2.5 2.5 0 0115 6.5v3A2.5 2.5 0 0112.5 12H8l-3 2.5V12A2.5 2.5 0 013 9.5z"/><path class="a-pop2" d="M21 13.5A2.5 2.5 0 0018.5 11h-.5v1a3.5 3.5 0 01-3.5 3.5H11v.5a2.5 2.5 0 002.5 2.5H16l3 2.5V18.5a2.5 2.5 0 002-2.4z"/>'),
    "p-windmill": S('<path d="M12 12l-2.5 10h5z"/><g class="a-spin"><path d="M12 12V3.5l2.5 1.5zM12 12l7.4 4.2-2.6 1.3zM12 12l-7.4 4.2.2-2.9z"/></g>')
  };
  document.querySelectorAll("#hdrProj a").forEach(a => {
    const k = (a.getAttribute("href") || "").slice(1);
    if (!I[k] || a.querySelector(".hic")) return;
    const i = document.createElement("i"); i.className = "hic"; i.innerHTML = I[k]; a.prepend(i);
  });
})();

/* Icons for the top menu */
(() => {
  const S = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const I = {
    "#about": S('<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-3.8 3.8-6 7-6s6 2.2 7 6"/>'),
    "proj": S('<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>'),
    "#research-projects": S('<path d="M9 3h6M10 3v6l-5.5 9.5A1.6 1.6 0 005.9 21h12.2a1.6 1.6 0 001.4-2.5L14 9V3"/><path d="M7.5 15h9"/>'),
    "#publications": S('<path d="M14 3H6.5A1.5 1.5 0 005 4.5v15A1.5 1.5 0 006.5 21h11a1.5 1.5 0 001.5-1.5V8z"/><path d="M14 3v5h5M8.5 13h7M8.5 17h5"/>'),
    "#awards": S('<path d="M8 4h8v5a4 4 0 01-8 0z"/><path d="M8 6H5a2.5 2.5 0 003 3.5M16 6h3a2.5 2.5 0 01-3 3.5M12 13v4M8.5 21h7M9.5 17h5"/>'),
    "#talks": S('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>'),
    "#films": S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>'),
    "#story": S('<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h6.5a3 3 0 000-6h-5a3 3 0 010-6H16"/>'),
    "mailto": S('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>')
  };
  const nav = document.getElementById("hdrNav"); if (!nav) return;
  const put = (el, k) => { if (!I[k] || el.querySelector(".nic")) return; const i = document.createElement("i"); i.className = "nic"; i.innerHTML = I[k]; el.prepend(i); };
  nav.querySelectorAll(":scope > a").forEach(a => { const h = a.getAttribute("href") || ""; put(a, h.startsWith("mailto") ? "mailto" : h); });
  const dd = nav.querySelector(".hdr__ddbtn"); if (dd) put(dd, "proj");
})();

/* wrap menu labels so they can hide behind the icons */
(() => {
  const nav = document.getElementById("hdrNav"); if (!nav) return;
  [...nav.querySelectorAll(":scope > a"), nav.querySelector(".hdr__ddbtn")].forEach(el => {
    if (!el || el.querySelector(".ntx")) return;
    [...el.childNodes].forEach(n => { if (n.nodeType === 3 && n.textContent.trim()) { const s = document.createElement("span"); s.className = "ntx"; s.textContent = n.textContent.trim(); n.replaceWith(s); if (!el.getAttribute("aria-label")) el.setAttribute("aria-label", s.textContent); } });
  });
})();

/* keep the collapsed icon bar centred, but let hover labels grow to the right only */
(() => {
  const h = document.querySelector("header.hdr"), n = document.getElementById("hdrNav"); if (!h || !n) return;
  const place = () => {
    if (innerWidth <= 900) { h.classList.remove("hdr--anch"); n.style.marginLeft = ""; return; }
    h.classList.remove("hdr--anch"); n.style.marginLeft = "";
    const w = n.offsetWidth, hw = h.clientWidth;
    h.classList.add("hdr--anch"); n.style.marginLeft = Math.max(0, (hw - w) / 2 - (parseFloat(getComputedStyle(h).paddingLeft) || 0)) + "px";
  };
  addEventListener("resize", place); addEventListener("load", place); place();
})();

/* fine-centre the anchored bar from its real position */
(() => {
  const h = document.querySelector("header.hdr"), n = document.getElementById("hdrNav"); if (!h || !n) return;
  const fix = () => {
    if (innerWidth <= 900 || !h.classList.contains("hdr--anch")) return;
    const Z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const hr = h.getBoundingClientRect(), nr = n.getBoundingClientRect();
    let open = 0; n.querySelectorAll(".ntx").forEach(s => { const w = s.getBoundingClientRect().width; if (w > .5) open += w + parseFloat(getComputedStyle(s).marginLeft) * Z; });
    const d = ((hr.width - (nr.width - open)) / 2 - (nr.left - hr.left)) / Z;
    if (Math.abs(d) > .5) n.style.marginLeft = (parseFloat(n.style.marginLeft) || 0) + d + "px";
  };
  addEventListener("load", () => setTimeout(fix, 50)); addEventListener("resize", () => setTimeout(fix, 50)); setTimeout(fix, 300); n.addEventListener("mouseleave", () => setTimeout(fix, 600));
  if (document.fonts) document.fonts.ready.then(() => setTimeout(fix, 50));
})();

/* active section caption under its icon (does not change the bar width) */
(() => {
  const n = document.getElementById("hdrNav"); if (!n) return;
  [...n.querySelectorAll(":scope > a"), n.querySelector(".hdr__ddbtn")].forEach(el => {
    const t = el && el.querySelector(".ntx"); if (!t || el.querySelector(".ncap")) return;
    const c = document.createElement("span"); c.className = "ncap"; c.setAttribute("aria-hidden", "true"); c.textContent = t.textContent; el.append(c);
  });
})();
