/* ═══════════════════════════════════════════════════════════
   Text arrives as you reach it.

   Each block rises and fades in, staggered within its section
   so the eye is led down rather than hit with everything at
   once. The hero runs on load; everything else waits for the
   scroll.

   Under prefers-reduced-motion nothing moves: every element is
   marked shown immediately, so the page is complete and static
   rather than stuck invisible.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var STEP = 60;        /* ms between siblings */
  var MAX = 420;        /* never make the last item wait longer than this */

  /* what animates, in the order it should arrive */
  var SEQUENCE = [
    ".about__title", ".about__tag", ".about__lede", ".about__body",
    ".feats li", ".label--kit", ".kit li", ".about__cue",
    ".about__meta", ".links a", ".store", ".yt", ".pit__chip", ".phone"
  ].join(",");

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* the written sections arrive the same way, a beat per row */
  var WORK_SEQUENCE = [
    ".work__label", ".work__title", ".work__lede", ".work__note",
    ".work__kicker", ".strands li", ".entries > li", ".sys__points li", ".prizes > li",
    ".rooms li", ".mail", ".elsewhere", ".colophon"
  ].join(",");

  function collect() {
    var out = [];
    document.querySelectorAll(".about, .work").forEach(function (panel) {
      var kids = panel.querySelectorAll(
        panel.classList.contains("work") ? WORK_SEQUENCE : SEQUENCE);
      var i = 0;
      kids.forEach(function (el) {
        if (out.indexOf(el) !== -1) return;      /* .links a also matches .store */
        el.dataset.riseDelay = Math.min(i * STEP, MAX);
        i++;
        out.push(el);
      });
    });
    return out;
  }

  var items = collect();
  var hero = document.querySelectorAll(".hero .title span, .hero .bio > *");

  if (reduced) {
    items.forEach(function (el) { el.classList.add("is-shown"); });
    hero.forEach(function (el) { el.classList.add("is-shown"); });
    return;
  }

  items.forEach(function (el) { el.classList.add("rise"); });
  hero.forEach(function (el, i) {
    el.classList.add("rise");
    el.dataset.riseDelay = 120 + i * 90;
  });

  function show(el) {
    var d = Number(el.dataset.riseDelay) || 0;
    if (d) setTimeout(function () { el.classList.add("is-shown"); }, d);
    else el.classList.add("is-shown");
  }

  if (!("IntersectionObserver" in window)) {
    items.concat([].slice.call(hero)).forEach(function (el) { el.classList.add("is-shown"); });
    return;
  }

  var io = new IntersectionObserver(function (entries, obs) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      show(e.target);
      obs.unobserve(e.target);      /* once only; this is an arrival, not a toggle */
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.15 });

  items.forEach(function (el) { io.observe(el); });

  /* The hero is already on screen, so it plays on load. */
  var namePlayed = false;
  function playName() {
    if (namePlayed) return;
    namePlayed = true;
    hero.forEach(show);
  }
  /* No head opening any more: the name and bio arrive with the page. */
  setTimeout(playName, 150);
})();
