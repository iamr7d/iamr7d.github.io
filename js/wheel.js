/* The mouse wheel at one even pace on every page, whatever the computer's scroll
   speed is set to. A mouse set to a high speed sends several screens per notch;
   here every notch moves at most STEP pixels, the wheel can only run AHEAD screens
   in front of the page, and the page glides to it. Trackpads send small steps and
   feel the same as before. Anything that scrolls on its own (a panel, a code block,
   the menu), zooming, sideways scrolling and text fields keep the browser's wheel. */
(function () {
  if (!("onwheel" in window)) return;
  var STEP = 110, AHEAD = 0.7, to = -1, at = 0, last = 0, raf = 0;
  var root = document.documentElement;

  function ownScroller(el) {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      if (/^(INPUT|TEXTAREA|SELECT|IFRAME|VIDEO)$/.test(el.tagName)) return true;
      var s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
    }
    return false;
  }

  window.addEventListener("wheel", function (e) {
    if (e.defaultPrevented || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    var d = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? window.innerHeight : 1);
    var y = window.scrollY, max = root.scrollHeight - window.innerHeight;
    if (!d || (d > 0 && y >= max - 1) || (d < 0 && y <= 0) || ownScroller(e.target)) return;
    e.preventDefault();
    if (to < 0) { to = at = y; }
    var reach = AHEAD * window.innerHeight;
    to = Math.max(0, Math.min(max, Math.max(y - reach, Math.min(y + reach, to + Math.max(-STEP, Math.min(STEP, d))))));
    if (!raf) { last = 0; raf = requestAnimationFrame(glide); }
  }, { passive: false });

  function glide(now) {
    raf = 0;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60; last = now;
    if (to < 0) return;
    if (Math.abs(window.scrollY - Math.round(at)) > 40) { to = -1; return; }   /* something else moved the page */
    at += (to - at) * (1 - Math.exp(-dt * 9));
    if (Math.abs(to - at) < 0.5) at = to;
    window.scrollTo({ top: Math.round(at), behavior: "instant" });
    if (at === to) { to = -1; return; }
    raf = requestAnimationFrame(glide);
  }
})();
