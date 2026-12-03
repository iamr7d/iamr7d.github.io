/* ═══════════════════════════════════════════════════════════
   pitute, on the machine.

   The real interface, not a rebuild of it. pitute run locally
   against its own embedded Postgres, seeded with its own scripts,
   signed in through its own local-only dev route, and
   photographed by Playwright at 1440 by 900 on a 2x screen.

   The whole page is taller than the lid, so the screen scrolls:
   it drifts down on its own while you are looking at it and hands
   over the moment you touch it, which is the only way a thing
   that moves by itself is not infuriating to read.

   The key on the deck switches it off.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var lap = document.getElementById("lap");
  var screenEl = document.getElementById("lap-screen");
  var power = document.getElementById("lap-power");
  if (!lap || !screenEl || !power) return;

  var on = true, inView = false, raf = null, held = false, holdT = null;
  var pos = 0, last = 0, SPEED = 16;      /* px a second, about reading pace */

  function limit() { return Math.max(0, screenEl.scrollHeight - screenEl.clientHeight); }

  function step(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    if (!held) {
      var max = limit();
      pos += SPEED * dt;
      if (max > 0 && pos > max + 40) pos = 0;       /* round again after a beat */
      screenEl.scrollTop = Math.min(pos, max);
    }
    raf = requestAnimationFrame(step);
  }

  function start() {
    if (raf !== null || REDUCED || !on || !inView) return;
    last = 0; pos = screenEl.scrollTop;
    raf = requestAnimationFrame(step);
  }
  function stop() { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } }

  /* your wheel wins, and it picks itself up again once you stop */
  function hold() {
    held = true;
    clearTimeout(holdT);
    holdT = setTimeout(function () { held = false; pos = screenEl.scrollTop; }, 3200);
  }
  ["wheel", "pointerdown", "touchstart", "keydown"].forEach(function (e) {
    screenEl.addEventListener(e, hold, { passive: true });
  });
  screenEl.addEventListener("scroll", function () {
    if (held) pos = screenEl.scrollTop;
  }, { passive: true });

  function apply() {
    lap.classList.toggle("is-on", on);
    power.setAttribute("aria-pressed", String(on));
    if (on && inView) start(); else stop();
  }
  power.addEventListener("click", function () { on = !on; apply(); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      inView = es[0].isIntersecting;
      apply();
    }, { threshold: 0.25 }).observe(lap);
  } else { inView = true; }

  apply();
})();
