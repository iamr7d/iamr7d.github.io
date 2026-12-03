/* windmill.ai, making a deck in front of you: the ask typed, the slides
   arriving, a code slide typing itself, presenter mode with its timer, and
   the same slide through four of its themes. Loops while in view. */
(function () {
  "use strict";

  var root = document.querySelector(".wm");
  if (!root) return;
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var $ = function (s) { return root.querySelector(s); };
  var win = $(".wm__win"), typed = $(".wm__typed"), slide = $(".wm__slide");
  var now = $(".wm__now"), next = $(".wm__next"), clock = $(".wm__clock"), ring = $(".wm__ring");
  var mode = $(".wm__mode"), stepEl = $(".wm__step"), themeEl = $(".wm__theme");
  var thumbs = root.querySelectorAll(".wm__thumb");

  var THEMES = ["aurora", "midnight", "ocean", "sakura"];
  var NAMES = { aurora: "Aurora", midnight: "Midnight", ocean: "Ocean", sakura: "Sakura" };
  var ASK = "A ten minute talk on how films guide attention";

  var CODE = [
    '<i class="k">import</i> cv2, numpy <i class="k">as</i> np',
    '',
    '<i class="k">def</i> <i class="f">saliency</i>(frame):',
    '    s = cv2.saliency.StaticSaliencySpectralResidual_create()',
    '    ok, m = s.computeSaliency(frame)',
    '    <i class="k">return</i> (m * <i class="n">255</i>).astype(np.uint8)',
    '',
    '<i class="c"># where the eye lands first, frame by frame</i>'
  ];

  var SLIDES = {
    title: '<div class="wms wms--title"><p class="wms__kick">Lecture · Creative Computing</p><h4>How films guide attention</h4><p class="wms__by">Rahulraj P V</p></div>',
    points: '<div class="wms wms--points"><h5>Three things a cut does</h5><ul><li>Moves the eye</li><li>Holds a feeling</li><li>Sets the pace</li></ul></div>',
    code: '<div class="wms wms--code"><h5>Finding the salient region</h5><pre class="wms__code"></pre></div>',
    chart: '<div class="wms wms--chart"><h5>Where viewers looked</h5><div class="wms__bars"><i style="height:38%"></i><i style="height:72%"></i><i style="height:55%"></i><i style="height:90%"></i><i style="height:64%"></i></div></div>',
    end: '<div class="wms wms--end"><h4>Questions</h4><p class="wms__by">rahulrajpv.me</p></div>'
  };

  thumbs.forEach(function (t) { t.innerHTML = '<span class="wm__mini">' + SLIDES[t.getAttribute("data-k")] + "</span>"; });

  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function every(fn, ms) { var id = setInterval(fn, ms); timers.push(id); return id; }
  function clear() { timers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); timers = []; }

  function theme(t) {
    THEMES.forEach(function (x) { win.classList.toggle("wm--" + x, x === t); });
    themeEl.textContent = "Theme · " + NAMES[t];
  }
  function show(k, el) {
    (el || slide).innerHTML = SLIDES[k];
    (el || slide).classList.remove("is-in"); void (el || slide).offsetWidth; (el || slide).classList.add("is-in");
    thumbs.forEach(function (t) { t.classList.toggle("is-on", !el && t.getAttribute("data-k") === k); });
  }
  function stage(name, label) {
    root.setAttribute("data-step", name);
    stepEl.textContent = label;
    mode.textContent = name === "present" ? "Presenting" : "Editor";
  }

  /* ── the scenes ───────────────────────────────────────────── */
  function ask(done) {
    stage("ask", "1 · Ask");
    theme("aurora");
    typed.textContent = "";
    thumbs.forEach(function (t) { t.classList.remove("is-made", "is-on"); });
    slide.innerHTML = "";
    var i = 0;
    var id = every(function () {
      typed.textContent = ASK.slice(0, ++i);
      if (i >= ASK.length) {
        clearInterval(id);
        thumbs.forEach(function (t, n) { later(function () { t.classList.add("is-made"); }, 300 + n * 260); });
        later(done, 300 + thumbs.length * 260 + 500);
      }
    }, 34);
  }
  function title(done) {
    stage("title", "2 · Slides, written and laid out");
    show("title");
    later(function () { show("points"); }, 1700);
    later(done, 3400);
  }
  function code(done) {
    stage("code", "3 · Code on a slide");
    show("code");
    var pre = slide.querySelector(".wms__code"), n = 0;
    var id = every(function () {
      pre.innerHTML = CODE.slice(0, ++n).map(function (l) { return "<span>" + (l || "&nbsp;") + "</span>"; }).join("");
      if (n >= CODE.length) { clearInterval(id); later(done, 1500); }
    }, 300);
  }
  function present(done) {
    stage("present", "4 · Presenter mode");
    show("chart", now);
    show("end", next);
    thumbs.forEach(function (t) { t.classList.toggle("is-on", t.getAttribute("data-k") === "chart"); });
    var left = 600, total = 600;
    function tick() {
      var m = Math.floor(left / 60), s = left % 60;
      clock.textContent = (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
      ring.style.strokeDashoffset = (119.4 * (1 - left / total)).toFixed(1);
      root.classList.toggle("is-late", left <= 60);
    }
    tick();
    /* a talk's ten minutes, run quickly so the ring moves */
    var id = every(function () { left = Math.max(0, left - 7); tick(); if (!left) clearInterval(id); }, 60);
    later(done, 5200);
  }
  function themes(done) {
    stage("themes", "5 · One click, another theme");
    show("title");
    var k = 0;
    every(function () { k = (k + 1) % THEMES.length; theme(THEMES[k]); }, 900);
    later(done, 900 * THEMES.length + 200);
  }

  var SEQ = [ask, title, code, present, themes];
  var at = 0, running = false;
  function run() {
    if (!running) return;
    clear();
    SEQ[at](function () { at = (at + 1) % SEQ.length; run(); });
  }

  if (REDUCED) { theme("aurora"); stage("title", "Slides, written and laid out"); show("title"); typed.textContent = ASK; thumbs.forEach(function (t) { t.classList.add("is-made"); }); return; }

  new IntersectionObserver(function (es) {
    if (es[0].isIntersecting && !running) { running = true; at = 0; run(); }
    else if (!es[0].isIntersecting && running) { running = false; clear(); }
  }, { threshold: 0.3 }).observe(root);
})();
