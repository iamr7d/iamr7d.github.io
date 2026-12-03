/* ═══════════════════════════════════════════════════════════
   Madhuri — the set works.

   The audio runs through a real Web Audio graph rather than a
   bare <audio> tag, so the tuning knob can genuinely detune
   her: off-station the signal is rolled off and buried in
   band-passed noise, on-station it comes through clean.

       <audio> ─▶ lowpass ─▶ stationGain ─┐
                                          ├─▶ master ─▶ analyser ─▶ out
       noise ──▶ bandpass ─▶ noiseGain ───┘
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var radio = document.getElementById("radio");
  var audio = document.getElementById("madhuri-audio");
  if (!radio || !audio) return;

  var statusEl = document.getElementById("radio-status");
  var stateEl = document.getElementById("screen-state");
  var stateText = stateEl && stateEl.querySelector("span");
  var volEl = document.getElementById("vol");
  var tuneEl = document.getElementById("tune");
  var vu = document.getElementById("vu");
  var dial = document.getElementById("dial");
  var vuCtx = vu.getContext("2d");
  var dialCtx = dial.getContext("2d");

  /* Madhuri sits here on the band; the set starts detuned so there is
     something to actually tune in. */
  var STATION = 0.62;
  var BAND_LO = 88, BAND_HI = 108;
  var LOCK = 0.075;                 /* how forgiving the lock is */

  var ctx = null, srcNode = null, lowpass = null, stationGain = null;
  var noiseSrc = null, noiseFilter = null, noiseGain = null;
  var master = null, analyser = null, freqData = null;

  var on = false, muted = false;
  var raf = null;

  function tuning() { return tuneEl.value / 100; }
  function volume() { return volEl.value / 100; }
  function offset() { return Math.abs(tuning() - STATION); }
  function lock() { return Math.max(0, Math.min(1, 1 - offset() / LOCK)); }
  function mhz() { return BAND_LO + tuning() * (BAND_HI - BAND_LO); }

  /* ── graph ─────────────────────────────────────────────── */
  function ensureAudio() {
    if (ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();

    srcNode = ctx.createMediaElementSource(audio);
    lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    stationGain = ctx.createGain();

    /* two seconds of white noise, looped, band-passed into radio hiss */
    var len = ctx.sampleRate * 2;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;
    noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.value = 2200;
    noiseFilter.Q.value = 0.6;
    noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;

    master = ctx.createGain();
    master.gain.value = 0;
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.75;
    freqData = new Uint8Array(analyser.frequencyBinCount);

    srcNode.connect(lowpass).connect(stationGain).connect(master);
    noiseSrc.connect(noiseFilter).connect(noiseGain).connect(master);
    master.connect(analyser).connect(ctx.destination);
    noiseSrc.start(0);
    return true;
  }

  function applyTuning() {
    var l = lock();
    if (ctx) {
      var t = ctx.currentTime;
      stationGain.gain.setTargetAtTime(l, t, 0.05);
      lowpass.frequency.setTargetAtTime(600 + 9400 * l * l, t, 0.05);
      /* hiss fills whatever the station does not */
      noiseGain.gain.setTargetAtTime(on ? (1 - l) * 0.16 : 0, t, 0.08);
      master.gain.setTargetAtTime(on && !muted ? volume() : 0, t, 0.05);
    }
    var deg = -135 + tuning() * 270;
    radio.querySelector(".knob--tune .knob__pointer").style.transform =
      "rotate(" + deg.toFixed(1) + "deg)";
    drawDial();
    say();
  }

  function applyVolume() {
    if (ctx) master.gain.setTargetAtTime(on && !muted ? volume() : 0, ctx.currentTime, 0.05);
    var deg = -135 + volume() * 270;
    radio.querySelector(".knob--vol .knob__pointer").style.transform =
      "rotate(" + deg.toFixed(1) + "deg)";
    say();
  }

  /* ── status line ───────────────────────────────────────── */
  function clock(s) {
    if (!isFinite(s)) return "0:00";
    var m = Math.floor(s / 60), r = Math.floor(s % 60);
    return m + ":" + (r < 10 ? "0" : "") + r;
  }
  function note(msg) { if (statusEl) statusEl.textContent = msg; }
  function state(word) { if (stateText) stateText.textContent = word; }

  function say() {
    if (!on) { note("Set is off. Press the first key"); state("off"); return; }
    var f = mhz().toFixed(1) + " MHz";
    if (lock() < 0.25) { note(f + ", static"); state("static"); return; }
    if (audio.paused) { note(f + ", Madhuri standing by"); state("standby"); return; }
    state(muted ? "muted" : "on air");
    note(f + ", Madhuri on air · " +
      clock(audio.currentTime) + " / " + clock(audio.duration) +
      (muted ? " · muted" : ""));
  }

  /* ── dial ──────────────────────────────────────────────── */
  function drawDial() {
    var w = dial.width, h = dial.height;
    dialCtx.clearRect(0, 0, w, h);
    if (!on) return;

    dialCtx.font = "500 " + Math.round(h * 0.34) + "px 'Inter', system-ui, sans-serif";
    dialCtx.textAlign = "center";
    dialCtx.textBaseline = "middle";

    for (var f = BAND_LO; f <= BAND_HI; f += 2) {
      var pad = w * 0.02;
      var x = ((f - BAND_LO) / (BAND_HI - BAND_LO)) * (w - pad * 2) + pad;
      dialCtx.strokeStyle = "rgba(255,235,200,0.5)";
      dialCtx.lineWidth = Math.max(1, h * 0.014);
      dialCtx.beginPath();
      dialCtx.moveTo(x, h * 0.1);
      dialCtx.lineTo(x, h * 0.34);
      dialCtx.stroke();
      dialCtx.fillStyle = "rgba(255,235,200,0.55)";
      dialCtx.fillText(String(f), x, h * 0.66);
    }

    /* Madhuri's mark */
    var sx = STATION * (w - w * 0.04) + w * 0.02;
    dialCtx.fillStyle = "rgba(236,72,153,0.9)";
    dialCtx.beginPath();
    dialCtx.arc(sx, h * 0.22, Math.max(3, h * 0.07), 0, Math.PI * 2);
    dialCtx.fill();

    /* needle */
    var nx = tuning() * (w - w * 0.04) + w * 0.02;
    var gw = Math.max(8, h * 0.18);
    var glow = dialCtx.createLinearGradient(nx - gw, 0, nx + gw, 0);
    glow.addColorStop(0, "rgba(255,90,31,0)");
    glow.addColorStop(0.5, "rgba(255,120,60," + (0.5 + 0.5 * lock()).toFixed(2) + ")");
    glow.addColorStop(1, "rgba(255,90,31,0)");
    dialCtx.fillStyle = glow;
    dialCtx.fillRect(nx - gw, 0, gw * 2, h);
    dialCtx.strokeStyle = "rgba(255,140,80,0.95)";
    dialCtx.lineWidth = Math.max(1.5, h * 0.028);
    dialCtx.beginPath();
    dialCtx.moveTo(nx, 0);
    dialCtx.lineTo(nx, h);
    dialCtx.stroke();
  }

  /* ── spectrum ───────────────────────────────────────────
     The display does not sit on one colour. The palette drifts slowly
     through violet -> magenta -> amber, and it desaturates towards grey
     as she goes off-station, so the colour itself reports the tuning. */
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HUE_LO = 258, HUE_SPAN = 116;      /* violet round to amber */
  var BARS = 56;
  var SOURCE_RATE = 22050;   /* the intro was downsampled to this */
  var peaks = new Float32Array(BARS);

  function baseHue(t) {
    if (REDUCED) return HUE_LO + HUE_SPAN * 0.5;
    return HUE_LO + HUE_SPAN * (0.5 + 0.5 * Math.sin(t * 0.00035));  /* ~18s round trip */
  }

  function drawVU() {
    var w = vu.width, h = vu.height;
    vuCtx.clearRect(0, 0, w, h);
    if (!on || !analyser) return;

    analyser.getByteFrequencyData(freqData);

    var base = baseHue(performance.now());
    var l = lock();
    var sat = Math.round(14 + 66 * l);   /* static reads almost grey */
    var floor = h * 0.985;

    var bw = w / BARS;
    var bar = bw * 0.58;
    var pad = (bw - bar) / 2;

    /* The analyser's bins span 0..sampleRate/2 — 24 kHz on a 48 kHz context.
       The intro is 22.05 kHz, so it carries nothing above 11 kHz and the top
       half of the bins are always empty, which left the right half of the
       display dead. Map the bars across the useful range only. */
    var top = Math.min(1, (SOURCE_RATE / 2) / (ctx.sampleRate / 2));

    for (var i = 0; i < BARS; i++) {
      /* weight the low end, where speech actually lives */
      var idx = Math.floor(Math.pow(i / BARS, 1.25) * (freqData.length - 1) * top);
      var v = freqData[idx] / 255;
      var bh = Math.pow(v, 1.35) * h * 0.62;

      peaks[i] = bh > peaks[i] ? bh : Math.max(bh, peaks[i] - h * 0.006);

      var hue = (base + (i / BARS) * 52) % 360;
      var x = i * bw + pad;

      if (bh >= 1) {
        var g = vuCtx.createLinearGradient(0, floor, 0, floor - bh);
        g.addColorStop(0, "hsla(" + hue.toFixed(0) + "," + sat + "%,52%,0.95)");
        g.addColorStop(0.55, "hsla(" + ((hue + 26) % 360).toFixed(0) + "," + sat + "%,58%,0.7)");
        g.addColorStop(1, "hsla(" + ((hue + 52) % 360).toFixed(0) + "," + sat + "%,66%,0.12)");
        vuCtx.fillStyle = g;
        vuCtx.fillRect(x, floor - bh, bar, bh);
      }

      /* peak caps, falling slowly */
      if (peaks[i] > 2) {
        vuCtx.fillStyle = "hsla(" + ((hue + 40) % 360).toFixed(0) + "," +
          Math.min(100, sat + 18) + "%,78%,0.85)";
        vuCtx.fillRect(x, floor - peaks[i] - h * 0.012, bar, h * 0.012);
      }
    }
  }

  function loop() {
    drawVU();
    if (!audio.paused) say();
    raf = requestAnimationFrame(loop);
  }
  function startLoop() { if (raf === null) raf = requestAnimationFrame(loop); }
  function stopLoop() { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } }

  /* ── keys ──────────────────────────────────────────────── */
  function press(el, state) { if (el) el.setAttribute("aria-pressed", state ? "true" : "false"); }

  var keys = {};
  radio.querySelectorAll(".radio__keys button").forEach(function (b) {
    keys[b.dataset.key] = b;
    b.addEventListener("click", function () { onKey(b.dataset.key); });
  });

  /* Every failure used to be reported only through the status line, which is
     gone — so a blocked or unsupported playback said nothing at all. Errors
     now surface on the display itself. */
  function startPlay() {
    return audio.play().then(function () {
      press(keys.play, true);
      radio.classList.add("is-playing");
      say();
    }).catch(function () {
      note("The browser blocked playback");
      state("blocked");
    });
  }

  function onKey(k) {
    if (k === "power") {
      if (!ensureAudio()) { note("No audio support here"); state("no audio"); return; }
      on = !on;
      radio.classList.toggle("is-on", on);
      press(keys.power, on);
      if (on) {
        if (ctx.state === "suspended") ctx.resume();
        startLoop();
        /* Switching a radio on should make a noise. Start her straight away
           and let the dial glide off static onto her frequency. */
        startPlay();
        setTimeout(function () { if (on) snapTo(STATION); }, 500);
      } else {
        audio.pause();
        press(keys.play, false);
        radio.classList.remove("is-playing");
        stopLoop();
        drawVU(); drawDial();
      }
      applyTuning(); applyVolume();
      return;
    }

    if (!on) { note("Switch the set on first"); return; }

    if (k === "play") {
      if (audio.paused) {
        startPlay();
      } else {
        audio.pause();
        press(keys.play, false);
        radio.classList.remove("is-playing");
        say();
      }
    } else if (k === "rewind") {
      audio.currentTime = 0;
      say();
    } else if (k === "tune") {
      snapTo(STATION);
    } else if (k === "mute") {
      muted = !muted;
      press(keys.mute, muted);
      applyVolume();
      say();
    }
  }

  /* glide the tuning across rather than jumping. rAF does not run in a hidden
     tab, so the glide would stall there — jump straight to the mark instead,
     and do the same when motion is not wanted. */
  function snapTo(target) {
    if (document.hidden ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      tuneEl.value = Math.round(target * 100);
      applyTuning();
      return;
    }
    var from = tuning(), t0 = performance.now();
    (function step(now) {
      var p = Math.min(1, (now - t0) / 700);
      var e = p * p * (3 - 2 * p);
      tuneEl.value = Math.round((from + (target - from) * e) * 100);
      applyTuning();
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ── knobs: rotary drag, plus arrow keys via the range input ── */
  function wireKnob(sel, input, apply) {
    var el = radio.querySelector(sel);
    var dragging = false, startAngle = 0, startVal = 0;

    function angleAt(ev) {
      var r = el.getBoundingClientRect();
      return Math.atan2(ev.clientY - (r.top + r.height / 2),
                        ev.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
    }

    el.addEventListener("pointerdown", function (ev) {
      dragging = true;
      startAngle = angleAt(ev);
      startVal = Number(input.value);
      el.setPointerCapture(ev.pointerId);
      input.focus({ preventScroll: true });
      ev.preventDefault();
    });
    el.addEventListener("pointermove", function (ev) {
      if (!dragging) return;
      var d = angleAt(ev) - startAngle;
      if (d > 180) d -= 360;
      if (d < -180) d += 360;
      input.value = Math.max(0, Math.min(100, startVal + d / 270 * 100));
      apply();
    });
    ["pointerup", "pointercancel"].forEach(function (e) {
      el.addEventListener(e, function () { dragging = false; });
    });
    input.addEventListener("input", apply);
  }

  wireKnob(".knob--vol", volEl, applyVolume);
  wireKnob(".knob--tune", tuneEl, applyTuning);

  audio.addEventListener("ended", function () {
    press(keys.play, false);
    radio.classList.remove("is-playing");
    say();
  });
  audio.addEventListener("loadedmetadata", say);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopLoop(); else if (on) startLoop();
  });

  /* Draw in device pixels — every draw call derives from canvas.width/height,
     so no transform is needed and none is applied twice. */
  function fit() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    [vu, dial].forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      el.width = Math.round(r.width * dpr);
      el.height = Math.round(r.height * dpr);
    });
    drawDial(); drawVU();
  }
  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt); rt = setTimeout(fit, 150);
  });

  /* ── on by default ────────────────────────────────────────
     The set switches itself on, tuned in. Browsers will not start audio
     without a gesture, so if play() is refused the set still lights up and
     the first click or key anywhere starts the sound.
     Playback follows the viewport: the radio only sounds while it is on
     screen, so it never talks over the television further down. */
  var inView = true, waitingForGesture = false;

  function resumeAudio() {
    if (!on || !inView || !ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    audio.play().then(function () {
      press(keys.play, true);
      radio.classList.add("is-playing");
      say();
    }).catch(function () {
      if (waitingForGesture) return;
      waitingForGesture = true;
      var go = function () {
        waitingForGesture = false;
        document.removeEventListener("pointerdown", go);
        document.removeEventListener("keydown", go);
        resumeAudio();
      };
      document.addEventListener("pointerdown", go, { once: true });
      document.addEventListener("keydown", go, { once: true });
    });
  }

  function autoStart() {
    if (!ensureAudio()) return;
    on = true;
    radio.classList.add("is-on");
    press(keys.power, true);
    tuneEl.value = Math.round(STATION * 100);
    startLoop();
    applyTuning();
    applyVolume();
    resumeAudio();
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      inView = es[0].isIntersecting;
      if (!on) return;
      if (inView) { startLoop(); resumeAudio(); }
      else {
        audio.pause();
        press(keys.play, false);
        radio.classList.remove("is-playing");
        stopLoop();
      }
    }, { threshold: 0.25 }).observe(radio);
  }

  applyVolume();
  applyTuning();
  fit();
  autoStart();
})();
