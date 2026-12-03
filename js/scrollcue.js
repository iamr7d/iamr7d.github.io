/* The scroll arrow, always on the home page.
   In the story it plays the story slowly by itself whenever nobody is scrolling:
   any wheel, touch, key or click pauses it, and it picks up again after a few quiet
   seconds. Tapping it pauses or plays. After the story it steps to the next section,
   and at the very end it takes you back up to the map. */
(function () {
  var story = document.querySelector(".bloom"), hero = document.querySelector(".hero");
  if (!story) return;
  var root = document.documentElement;
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FIRST = 6000, IDLE = 4000;                        /* quiet time before it plays: on arrival, then after a scroll */
  var LENGTH = window.innerWidth < 700 ? 80 : 100;      /* seconds for the whole story */

  var btn = document.createElement("button");
  btn.type = "button"; btn.className = "scrollcue"; btn.dataset.mode = "story";
  btn.innerHTML = '<span class="scrollcue__label"></span><span class="scrollcue__ring"><svg viewBox="0 0 44 44" aria-hidden="true">' +
    '<circle class="scrollcue__track" cx="22" cy="22" r="20"/><circle class="scrollcue__fill" cx="22" cy="22" r="20" pathLength="1"/>' +
    '<path class="scrollcue__chev" d="M15.5 19.5 22 26l6.5-6.5"/></svg></span>';
  document.body.appendChild(btn);
  var label = btn.querySelector(".scrollcue__label"), fill = btn.querySelector(".scrollcue__fill");

  var playing = false, held = false, touched = false, lastUser = performance.now(), pos = 0, last = 0, raf = 0, mode = "", text = "";

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function storyP() { var r = story.getBoundingClientRect(), span = r.height - window.innerHeight; return span > 0 ? clamp(-r.top / span) : 1; }
  function span() { return story.offsetHeight - window.innerHeight; }

  function play() {
    if (playing) return;
    playing = true; pos = window.scrollY;
    root.style.scrollBehavior = "auto";               /* the page scrolls smoothly by CSS; the play loop needs every step to land at once */
    btn.classList.add("is-playing"); go();
  }
  function stop() {
    if (!playing) return;
    playing = false; root.style.scrollBehavior = "";
    btn.classList.remove("is-playing");
  }

  /* any sign of a reader pauses it */
  function user(e) { if (e && e.target instanceof Node && btn.contains(e.target)) return; touched = true; lastUser = performance.now(); stop(); }
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (t) { window.addEventListener(t, user, { passive: true }); });
  /* the wheel's own pace, the same on every page, is js/wheel.js */
  var startEl = story.querySelector(".bloom__start:not(.bloom__skip2)");
  if (startEl) startEl.addEventListener("click", function () { held = false; if (!REDUCED) play(); });

  btn.addEventListener("click", function () {
    if (mode === "story") {
      if (playing) { stop(); held = true; } else { held = false; touched = true; play(); }
    } else if (mode === "top") {
      if (hero) window.scrollTo({ top: hero.getBoundingClientRect().top + window.scrollY, behavior: "smooth" });
    } else {
      var next = nextSection();
      if (next) window.scrollTo({ top: next.getBoundingClientRect().top + window.scrollY, behavior: "smooth" });
    }
    render();
  });

  function nextSection() {
    var els = document.querySelectorAll("body > section, body > footer");
    for (var i = 0; i < els.length; i++) {
      var el = els[i]; if (el === story || !el.offsetHeight) continue;
      if (el.getBoundingClientRect().top > 8) return el;
    }
    return null;
  }

  function render() {
    var p = storyP(), inStory = p < 0.97;
    var atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 8;
    var m = inStory ? "story" : atEnd ? "top" : "page";
    if (m !== mode) {
      mode = btn.dataset.mode = m;
      btn.setAttribute("aria-label", m === "story" ? "Play or pause the story" : m === "top" ? "Back to the top" : "Next section");
    }
    var t = m !== "story" ? "" : playing ? "Playing · tap to pause" : held ? "Tap to play" : "Scroll";
    if (t !== text) { text = t; label.textContent = t; }
    var f = m === "story" ? p : clamp(window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
    fill.style.strokeDashoffset = (1 - f).toFixed(4);
    return p;
  }

  function tick(now) {
    raf = 0;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    var p = render();
    if (playing) {
      if (Math.abs(window.scrollY - pos) > 40) { user(); }                 /* dragged the scrollbar */
      else if (p >= 0.999) { stop(); }                                      /* the story is told: hand over to the page */
      else { pos += span() / LENGTH * dt; window.scrollTo(0, Math.round(pos)); }
    } else if (!held && !REDUCED && p < 0.97 && root.classList.contains("is-loaded") && document.visibilityState === "visible" &&
               now - lastUser > (touched ? IDLE : FIRST)) {
      play();
    }
    if (playing || storyOn) raf = requestAnimationFrame(tick); else last = 0;
  }
  function go() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

  /* the loop only runs while the story is on screen; after that a scroll is enough */
  var storyOn = true;
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { storyOn = es[0].isIntersecting; if (storyOn) go(); }).observe(story);
  window.addEventListener("scroll", function () { if (!raf) render(); }, { passive: true });
  window.addEventListener("resize", function () { if (!raf) render(); });
  render(); go();
})();
