/* ═══════════════════════════════════════════════════════════
   Gradient's broadcast, in the television.

   Two knobs, both real: the upper one switches the set on and
   off, the lower one is volume. Nothing inside the tube takes
   the mouse.

   The picture is Gradient's own render, played from this site.
   Switching on warms the tube through snow and a colour-bar
   test card before the bulletin starts.

   The set is on when you arrive. Browsers only autoplay video
   silently, so it starts muted and unmutes on the first click
   or keypress anywhere on the page.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var REDUCED = false;

  /* every set on the page runs on its own: the one in the hero and the copy
     beside Gradient's panel, each with its own knobs */
  document.querySelectorAll(".tv").forEach(setUp);

  function setUp(tv) {
  var screenEl = tv.querySelector(".tv__screen");
  var powerEl = tv.querySelector(".tvknob--power input");
  var volEl = tv.querySelector(".tvknob--vol input");
  var powerLabel = tv.querySelector(".tvknob--power .tvknob__state");
  if (!screenEl || !powerEl || !volEl) return;

  var ready = false;     /* player has reported PLAYING at least once */
  var on = false;
  var inView = true;
  var unmuted = false;

  /* ── snow ───────────────────────────────────────────────
     Six pre-rendered fields cycled at about 18fps, which is what
     analogue snow looks like, plus a roll bar. Opaque, because it
     has to be able to hide a white logo underneath. */
  var noise = document.createElement("canvas");
  noise.className = "tv__noise";
  noise.width = 256; noise.height = 176;
  var nctx = noise.getContext("2d");
  var fields = [], idx = 0, lastSwap = 0, roll = 0, nraf = null;

  for (var f = 0; f < 6; f++) {
    var img = nctx.createImageData(noise.width, noise.height);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var v = 10 + Math.random() * 165;
      d[i] = d[i + 1] = d[i + 2] = v;
      d[i + 3] = 255;
    }
    fields.push(img);
  }

  function paintNoise(t) {
    if (t - lastSwap > 55) { idx = (idx + 1) % fields.length; lastSwap = t; }
    nctx.putImageData(fields[idx], 0, 0);
    roll = (roll + 0.9) % (noise.height + 60);
    var g = nctx.createLinearGradient(0, roll - 60, 0, roll);
    g.addColorStop(0, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.10)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    nctx.fillStyle = g;
    nctx.fillRect(0, roll - 60, noise.width, 60);
  }
  function loop(t) { paintNoise(t); nraf = requestAnimationFrame(loop); }
  function startNoise() { if (nraf === null && !REDUCED) nraf = requestAnimationFrame(loop); }
  function stopNoise() { if (nraf !== null) { cancelAnimationFrame(nraf); nraf = null; } }

  screenEl.appendChild(noise);
  paintNoise(0);

  /* ── player ───────────────────────────────────────────────
     Gradient's own render, served from this site. On power-up the
     tube shows snow, then the colour-bar test card for a moment,
     then the bulletin and the JOY film after it, round and round. */
  var PROGRAMME = [
    { src: "media/gradient-v2.mp4?v=1", poster: "media/gradient-poster.jpg?v=180", label: "Gradient, AI news broadcast" },
    { src: "media/joy-film-v2.mp4?v=1", poster: "media/joy-film-poster.jpg?v=181", label: "JOY, theatre cards film" }
  ];
  /* a set can be tuned to one channel: data-programme="gradient" */
  if (tv.getAttribute("data-programme") === "gradient") PROGRAMME = PROGRAMME.slice(0, 1);
  if (tv.getAttribute("data-programme") === "joy") PROGRAMME = PROGRAMME.slice(1, 2);
  var video = null, card = null, cardTimer = null, slot = 0;

  function cue(i) {
    slot = i % PROGRAMME.length;
    var p = PROGRAMME[slot];
    video.src = p.src; video.poster = p.poster;
    video.setAttribute("aria-label", p.label);
  }

  /* between programmes: a beat of snow, then the next one */
  function nextProgramme() {
    cue(slot + 1);
    ready = false; showPicture();
    clearTimeout(cardTimer);
    cardTimer = setTimeout(function () {
      if (!on) return;
      ready = true; showPicture();
      applyVol(); if (unmuted) post("unMute");
      if (inView) post("playVideo");
    }, REDUCED ? 0 : 450);
  }

  function post(func, args) {          /* same verbs the knobs already use */
    if (!video) return;
    if (func === "playVideo") { var v = video, p = v.play(); if (p && p.catch) p.catch(function () { v.muted = true; var q = v.play(); if (q && q.catch) q.catch(function () {}); }); }
    else if (func === "pauseVideo") video.pause();
    else if (func === "unMute") video.muted = false;
    else if (func === "setVolume") video.volume = Math.max(0, Math.min(1, (args && args[0] || 0) / 100));
  }

  function showPicture() {
    var lit = on && ready;
    screenEl.classList.toggle("is-tuned", lit);
    if (lit) setTimeout(function () { if (on && ready) stopNoise(); }, 1400);
    else if (on) startNoise();
    else stopNoise();
  }

  function build() {
    video = document.createElement("video");
    video.className = "tv__frame";
    video.muted = true; video.playsInline = true;
    video.preload = "auto";
    cue(0);
    video.addEventListener("ended", nextProgramme);
    screenEl.insertBefore(video, noise);      /* snow stays over it */

    card = document.createElement("img");
    card.className = "tv__card";
    card.src = "media/testcard.webp?v=180";
    card.alt = "";
    screenEl.insertBefore(card, noise);
  }

  /* snow, then the test card, then the picture */
  function tuneIn() {
    clearTimeout(cardTimer);
    ready = false; showPicture();
    if (card) card.classList.remove("is-up");
    video.pause();
    if (slot !== 0) cue(0); else try { video.currentTime = 0; } catch (e) {}
    cardTimer = setTimeout(function () {
      if (!on) return;
      card.classList.add("is-up");
      ready = true; showPicture();             /* snow clears off the card */
      cardTimer = setTimeout(function () {
        if (!on) return;
        card.classList.remove("is-up");
        applyVol(); if (unmuted) post("unMute");
        if (inView) post("playVideo");
      }, REDUCED ? 600 : 2200);
    }, REDUCED ? 0 : 700);
  }

  /* ── power ──────────────────────────────────────────────── */
  function applyPower() {
    mark(".tvknob--power", powerEl);
    var want = Number(powerEl.value) >= 50;
    if (powerLabel) powerLabel.textContent = want ? "on" : "off";
    if (want === on) return;
    on = want;
    tv.classList.toggle("is-live", on);
    screenEl.classList.toggle("is-live", on);

    if (on) {
      if (!video) build();
      tuneIn();
      startNoise();
    } else {
      clearTimeout(cardTimer);
      if (card) card.classList.remove("is-up");
      post("pauseVideo");
      ready = false;
      stopNoise();
    }
    showPicture();
  }

  /* ── knobs ──────────────────────────────────────────────── */
  function turn(el, input, apply, opts) {
    var dragging = false, a0 = 0, v0 = 0, moved = 0;
    function angle(ev) {
      var r = el.getBoundingClientRect();
      return Math.atan2(ev.clientY - (r.top + r.height / 2),
                        ev.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    }
    el.addEventListener("pointerdown", function (ev) {
      dragging = true; moved = 0; a0 = angle(ev); v0 = Number(input.value);
      el.setPointerCapture(ev.pointerId);
      input.focus({ preventScroll: true });
      ev.preventDefault();
    });
    el.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      var dd = angle(ev) - a0;
      if (dd > 180) dd -= 360;
      if (dd < -180) dd += 360;
      moved = Math.abs(dd);
      input.value = Math.max(0, Math.min(100, v0 + dd / 270 * 100));
      apply();
    });
    ["pointerup", "pointercancel"].forEach(function (e) {
      el.addEventListener(e, function () {
        if (!dragging) return;
        dragging = false;
        if (opts && opts.toggle) {
          /* a switch, not a dial: barely moved means it was a click, so flip
             it; otherwise settle to whichever end it was turned towards */
          input.value = moved < 8
            ? (v0 >= 50 ? 0 : 100)
            : (Number(input.value) >= 50 ? 100 : 0);
          apply();
        }
      });
    });
    input.addEventListener("input", apply);
  }

  function mark(sel, input) {
    var m = tv.querySelector(sel + " .tvknob__mark");
    if (m) m.style.transform = "rotate(" + (-135 + input.value / 100 * 270).toFixed(1) + "deg)";
  }

  function applyVol() {
    mark(".tvknob--vol", volEl);
    post("setVolume", [Math.round(Number(volEl.value))]);
  }

  turn(tv.querySelector(".tvknob--power"), powerEl, applyPower, { toggle: true });
  turn(tv.querySelector(".tvknob--vol"), volEl, applyVol);
  mark(".tvknob--vol", volEl);

  /* ── on when you arrive, and only while you are looking ── */
  function unmuteOnGesture() {
    if (unmuted) return;
    unmuted = true;
    post("unMute");
    applyVol();
  }
  document.addEventListener("pointerdown", unmuteOnGesture, { once: true });
  document.addEventListener("keydown", unmuteOnGesture, { once: true });

  /* switch on only when the set comes near the screen, so its film is not fetched with the page */
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { near.disconnect(); applyPower(); } }, { rootMargin: "50% 0px" });
    near.observe(tv);
  } else applyPower();

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      inView = es[0].isIntersecting;
      if (!video || !on) return;
      if (inView) { if (card && !card.classList.contains("is-up")) post("playVideo"); if (unmuted) post("unMute"); }
      else { post("pauseVideo"); }
    }, { threshold: 0.25 }).observe(tv);
  }
  }
})();
