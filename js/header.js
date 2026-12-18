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
