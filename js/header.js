/* The site header: clear over the hero, frosted once you scroll, the section in
   view lit, Projects opening into a list of them, and on a phone a menu that
   opens over the page. */
(function () {
  "use strict";
  var head = document.querySelector(".site-head");
  if (!head) return;
  var btn = head.querySelector(".site-head__menu");
  var drop = head.querySelector(".site-head__drop");
  var group = head.querySelector(".site-head__group");
  var links = [].slice.call(head.querySelectorAll(".site-head__nav a"));

  function onScroll() { head.classList.toggle("is-scrolled", window.scrollY > 24); }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function setOpen(open) { head.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", open); }
  function setDrop(open) { group.classList.toggle("is-open", open); drop.setAttribute("aria-expanded", open); }
  btn.addEventListener("click", function () { setOpen(!head.classList.contains("is-open")); });
  drop.addEventListener("click", function (e) { e.stopPropagation(); setDrop(!group.classList.contains("is-open")); });
  /* on a mouse, Projects also opens on hover */
  if (window.matchMedia("(hover: hover) and (min-width: 1101px)").matches) {
    var t;
    group.addEventListener("mouseenter", function () { clearTimeout(t); setDrop(true); });
    group.addEventListener("mouseleave", function () { t = setTimeout(function () { setDrop(false); }, 180); });
  }
  links.forEach(function (a) { a.addEventListener("click", function () { setOpen(false); setDrop(false); }); });
  document.addEventListener("click", function (e) { if (!group.contains(e.target)) setDrop(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { setOpen(false); setDrop(false); } });

  /* the section in view lights its link; any project lights Projects */
  if (!("IntersectionObserver" in window)) return;
  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove("is-here"); });
      drop.classList.remove("is-here");
      var a = byId[e.target.id];
      if (!a) return;
      a.classList.add("is-here");
      if (group.contains(a)) drop.classList.add("is-here");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  Object.keys(byId).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
})();
