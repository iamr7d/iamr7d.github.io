/* What pitute does: each card plays its scene from pitute's onboarding tour
   (pitute src/components/interests/quick-start-intro.tsx) when it comes into
   view, and again every few seconds while it stays there. The scene is put
   back fresh each time, so its CSS animations play from the start. */
(function () {
  "use strict";

  var section = document.getElementById("pitute-does");
  if (!section) return;
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var AGENTS = window.PITUTE_AGENTS || [];
  var byFace = {};
  AGENTS.forEach(function (a) { byFace[a.face] = a; });

  var SCENE_W = 320, SCENE_H = 220, REPLAY = 7600;

  function face(el, size) {
    var a = byFace[el.getAttribute("data-face")];
    if (!a) return;
    el.style.backgroundImage = a.tile;
    el.style.width = el.style.height = size + "px";
    el.style.borderRadius = Math.round(size * 0.27) + "px";
    el.innerHTML = '<img src="' + a.src + '" alt="" decoding="async">';
  }

  /* ── the moving parts that CSS alone cannot do ─────────────── */
  function typed(el, timers) {
    var text = el.getAttribute("data-text"), i = 0;
    var speed = +el.getAttribute("data-speed") || 36;
    el.textContent = "";
    if (REDUCED) { el.textContent = text; return; }
    timers.push(setTimeout(function step() {
      el.textContent = text.slice(0, ++i);
      if (i < text.length) timers.push(setTimeout(step, speed));
    }, +el.getAttribute("data-delay") || 0));
  }

  function countUp(el, timers) {
    var to = +el.getAttribute("data-to");
    if (REDUCED) { el.textContent = to; return; }
    var t0 = null, delay = +el.getAttribute("data-delay") || 0;
    timers.push(setTimeout(function () {
      function f(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / 700);
        el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    }, delay));
  }

  var BRIEF = [
    ["PhD in neuroscience, Netherlands", "Strong match"],
    ["Three deadlines this week", "The nearest in 9 days"],
    ["Draft the proposal on Tuesday", "Joy put it in your plan"]
  ];
  function briefTabs(card, timers) {
    var tabs = card.querySelectorAll(".js-tabs span"), at = 0;
    if (REDUCED) return;
    timers.push(setInterval(function () {
      at = (at + 1) % tabs.length;
      tabs.forEach(function (t, i) { t.classList.toggle("is-on", i === at); });
      var row = card.querySelector(".js-tabrow"), fresh = row.cloneNode(true);
      fresh.querySelector("b").textContent = BRIEF[at][0];
      fresh.querySelector("i").textContent = BRIEF[at][1];
      row.parentNode.replaceChild(fresh, row);
    }, 1300));
  }

  function countdown(card, timers) {
    var left = 20 * 86400 + 7 * 3600 + 41 * 60 + 30;
    var b = card.querySelectorAll(".js-countdown b");
    function show() {
      var v = [Math.floor(left / 86400), Math.floor((left % 86400) / 3600), Math.floor((left % 3600) / 60), left % 60];
      v.forEach(function (n, i) { b[i].textContent = (n < 10 ? "0" : "") + n; });
    }
    show();
    timers.push(setInterval(function () { left = Math.max(0, left - 1); show(); }, 1000));
  }

  var DECK = [
    { part: "Abstract", tint: "linear-gradient(135deg, rgba(139,92,246,.42), rgba(217,70,239,.14))", body: '<span class="pf-lines"><i></i><i style="width:80%"></i><i style="width:92%"></i></span>' },
    { part: "Method", tint: "linear-gradient(135deg, rgba(14,165,233,.42), rgba(6,182,212,.14))", body: '<span class="pf-steps"><i></i><i></i><i></i></span>' },
    { part: "Results", tint: "linear-gradient(135deg, rgba(245,158,11,.42), rgba(249,115,22,.14))", body: '<span class="pf-bars"><i style="height:40%"></i><i style="height:65%;animation-delay:90ms"></i><i style="height:52%;animation-delay:180ms"></i><i style="height:86%;animation-delay:270ms"></i></span>' },
    { part: "Conclusion", tint: "linear-gradient(135deg, rgba(16,185,129,.42), rgba(20,184,166,.14))", body: '<span class="pf-done"><svg viewBox="0 0 24 24"><use href="#i-check"/></svg></span>' }
  ];
  function deck(card, timers) {
    var slot = card.querySelector(".js-deck"), dots = card.querySelectorAll(".js-dots span"), at = 0;
    function show() {
      var d = DECK[at], el = document.createElement("div");
      el.className = "pf-deck__card s-flip";
      el.innerHTML = '<span class="pf-cap">' + d.part + '</span><span class="pf-deck__art" style="background:' + d.tint + '">' + d.body + '</span><span class="pf-l"></span><span class="pf-l pf-l--s"></span>';
      slot.parentNode.replaceChild(el, slot); slot = el;
      dots.forEach(function (t, i) { t.classList.toggle("is-on", i === at); });
    }
    show();
    if (!REDUCED) timers.push(setInterval(function () { at = (at + 1) % DECK.length; show(); }, 1150));
  }

  /* ── play a card's scene, fresh ───────────────────────────── */
  function play(card) {
    stop(card);
    var timers = [];
    card._timers = timers;
    var scene = card.querySelector(".pf__scene");
    if (!scene) return;
    if (!card._tpl) card._tpl = scene.innerHTML;
    scene.innerHTML = card._tpl;
    scene.querySelectorAll("[data-face]").forEach(function (el) { face(el, 38); });
    scene.querySelectorAll(".js-typed").forEach(function (el) { typed(el, timers); });
    scene.querySelectorAll(".js-count").forEach(function (el) { countUp(el, timers); });
    var kind = card.getAttribute("data-scene");
    if (kind === "brief") briefTabs(scene, timers);
    if (kind === "deadline") countdown(scene, timers);
    if (kind === "papers") deck(scene, timers);
  }
  function stop(card) {
    (card._timers || []).forEach(function (t) { clearTimeout(t); clearInterval(t); });
    card._timers = [];
  }

  /* each scene is drawn at 320 x 220 and scaled to fit its card */
  function fit() {
    section.querySelectorAll(".pf__stage").forEach(function (st) {
      var w = st.clientWidth, s = Math.min(1.35, w / SCENE_W);
      st.style.height = Math.round(SCENE_H * s) + "px";
      st.firstElementChild.style.transform = "scale(" + s + ")";
      st.firstElementChild.style.left = Math.max(0, (w - SCENE_W * s) / 2) + "px";
    });
  }

  /* the crowd: every agent, popping in from the middle out, then bobbing */
  function crowd() {
    var box = section.querySelector(".js-crowd");
    if (!box) return;
    var cols = 13, rows = Math.ceil(AGENTS.length / cols);
    AGENTS.forEach(function (a, i) {
      var x = i % cols, y = Math.floor(i / cols);
      var d = Math.round(Math.hypot(x - (cols - 1) / 2, y - (rows - 1) / 2) * 90);
      var el = document.createElement("span");
      el.className = "pf-crowd__face";
      el.title = a.name + ", watching " + a.city;
      el.style.setProperty("--d", d + "ms");
      el.innerHTML = '<span class="pf-cube" style="background-image:' + a.tile + '"><img src="' + a.src + '" alt="" loading="lazy" decoding="async"><i class="pf-cube__glare"></i></span>';
      box.appendChild(el);
    });
    tilt(box);
  }

  /* glass cubes: each tile turns toward the pointer, the nearest lift out of
     the grid, and a glare slides across the glass where the light would be */
  function tilt(box) {
    if (REDUCED || !window.matchMedia("(hover: hover)").matches) return;
    var cubes = [].slice.call(box.querySelectorAll(".pf-cube")), raf = 0, mx = 0, my = 0;
    function apply() {
      raf = 0;
      cubes.forEach(function (c) {
        var r = c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var dx = (mx - cx) / r.width, dy = (my - cy) / r.height, dist = Math.hypot(dx, dy);
        var pull = Math.max(0, 1 - dist / 4.5);
        var ry = Math.max(-1, Math.min(1, dx / 2.5)) * 26 * pull, rx = -Math.max(-1, Math.min(1, dy / 2.5)) * 26 * pull;
        var lift = Math.max(0, 1 - dist / 1.6);
        c.style.transform = "rotateX(" + rx.toFixed(1) + "deg) rotateY(" + ry.toFixed(1) + "deg) translateZ(" + (lift * 26).toFixed(1) + "px) scale(" + (1 + lift * 0.12).toFixed(3) + ")";
        c.style.setProperty("--gx", (50 + Math.max(-1, Math.min(1, dx)) * 50).toFixed(0) + "%");
        c.style.setProperty("--gy", (50 + Math.max(-1, Math.min(1, dy)) * 50).toFixed(0) + "%");
        c.style.setProperty("--ga", (0.25 + pull * 0.55).toFixed(2));
        c.style.zIndex = lift > 0 ? 2 : "";
      });
    }
    box.addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(apply); });
    box.addEventListener("pointerleave", function () {
      cubes.forEach(function (c) { c.style.transform = ""; c.style.removeProperty("--ga"); c.style.zIndex = ""; });
    });
  }
  function replayCrowd() {
    var box = section.querySelector(".js-crowd");
    if (!box || REDUCED) return;
    box.classList.remove("is-on"); void box.offsetWidth; box.classList.add("is-on");
  }

  crowd();
  fit();
  var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(fit, 150); });

  var cards = section.querySelectorAll(".pf");
  if (!("IntersectionObserver" in window)) { cards.forEach(play); replayCrowd(); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var card = e.target;
      if (e.isIntersecting) {
        if (card.getAttribute("data-scene") === "crowd") { replayCrowd(); return; }
        play(card);
        clearInterval(card._loop);
        if (!REDUCED) card._loop = setInterval(function () { play(card); }, REPLAY);
      } else {
        clearInterval(card._loop);
        stop(card);
      }
    });
  }, { threshold: 0.35 });
  cards.forEach(function (c) { io.observe(c); });
})();
