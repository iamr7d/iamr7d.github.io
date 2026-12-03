/* Two of the systems, running.
   ShadowStage: the puppet steps through its motion grammar while the lamps
   behind the cloth answer each gesture.
   Narrative DNA: a script sequenced scene by scene into a strand of sub genres,
   then read both ways by a BiLSTM that gives its verdict. */
(function () {
  "use strict";
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function whenSeen(el, start, stop) {
    if (!("IntersectionObserver" in window)) { start(); return; }
    var on = false;
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && !on) { on = true; start(); }
      else if (!es[0].isIntersecting && on) { on = false; stop(); }
    }, { threshold: 0.25 }).observe(el);
  }

  /* ── ShadowStage ─────────────────────────────────────────────
     Four short scenes from a night of Tholpavakkoothu, played with the
     real puppets in media/puppets. Each puppet glides on along the
     cloth from its own side, works through the motion grammar, and
     glides off the same way, level, as a puppeteer slides it on its
     stick. Beside the screen, who is on it and what the move means. */
  var shadow = document.querySelector(".shadow");
  if (shadow) {
    var steps = shadow.querySelectorAll(".shadow__seq b");
    var light = shadow.querySelector(".js-light");
    var cast = shadow.querySelector(".shadow__cast");
    var $s = function (q) { return shadow.querySelector(q); };

    var WHO = {
      ganesh: ["Ganapati", "The remover of obstacles, called on first so the night can begin. His puppet is a single round panel, cut almost entirely into holes."],
      rama: ["Rama", "Prince of Ayodhya and the hero of the Kamba Ramayana. The whole cycle of nights leads to his war with Ravana."],
      sita: ["Sita", "Rama’s wife, carried off to Lanka by Ravana. Her capture is what turns the story to war."],
      ravana: ["Ravana", "King of Lanka. His death is the night Bhadrakali missed while she fought the demon Darika, which is why the war is played for her."],
      vishnu: ["Vishnu", "Shown reclining, the god of whom Rama is an incarnation. A closing image as the lamps burn low."]
    };
    var MOVES = {
      enter: ["Enter", "The puppet is slid on along the cloth and pressed flat to it, so its shadow stays sharp and every punched hole lights up.", "steady, all 21 lamps"],
      address: ["Address", "The pulavar sings the verses for the figure. The puppets turn in toward each other as they speak, a small step on the stick.", "steady"],
      strike: ["Strike", "In battle one figure lunges. The struck one is drawn back from the cloth, so its shadow grows larger and softer and seems to loom.", "a sharp flare"],
      withdraw: ["Withdraw", "The figures are slid off along the cloth the way they came, making room for the next scene.", "low, a slow flicker"]
    };
    var SCENES = [
      { title: "The invocation", text: "A night opens with the gods before the story starts.", cast: { left: "ganesh" }, moves: ["enter", "address", "withdraw"] },
      { title: "Rama and Sita", text: "The prince and his wife, before Lanka.", cast: { left: "rama", right: "sita" }, moves: ["enter", "address", "withdraw"] },
      { title: "The war", text: "The battle Bhadrakali could not see, played again for her.", cast: { left: "rama", right: "ravana" }, moves: ["enter", "address", "strike", "withdraw"] },
      { title: "Vishnu", text: "The god behind Rama, as the night closes.", cast: { left: "vishnu" }, moves: ["enter", "address", "withdraw"] }
    ];
    var STEP_I = { enter: 0, address: 1, strike: 2, withdraw: 3 };

    var setMove = function (k) {
      shadow.setAttribute("data-move", STEP_I[k]);
      steps.forEach(function (b, i) { b.classList.toggle("is-on", i === STEP_I[k]); });
      light.textContent = MOVES[k][2];
      $s(".js-move-name").textContent = MOVES[k][0];
      $s(".js-move-text").textContent = MOVES[k][1];
    };
    var intro = $s(".js-intro"), desc = $s(".js-desc");
    var setScene = function (i, sc) {
      $s(".js-scene-n").textContent = i + 1;
      $s(".js-scene-title").textContent = sc.title;
    };
    /* the scene's opening words, large in the middle of the empty cloth */
    var showIntro = function (i, sc) {
      intro.querySelector(".shadow__ikick").textContent = "Scene " + (i + 1) + " of " + SCENES.length;
      intro.querySelector(".shadow__ititle").textContent = sc.title;
      intro.querySelector(".shadow__itext").textContent = sc.text;
      intro.classList.add("is-up");
      later(function () { intro.classList.remove("is-up"); }, 3200);
    };
    /* one figure's note, written beside it on the cloth */
    var showDesc = function (n, slot) {
      desc.className = "shadow__desc js-desc is-" + slot;
      desc.querySelector("b").textContent = WHO[n][0];
      desc.querySelector("span").textContent = WHO[n][1];
      void desc.offsetWidth; desc.classList.add("is-up");
    };
    var hideDesc = function () { desc.classList.remove("is-up"); };

    var figs = {}, timers = [], running = false, sceneI = 0;
    var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    var clearAll = function () { timers.forEach(clearTimeout); timers = []; };
    /* a figure at a pose: x is a share of the screen width, positive toward its partner */
    var pose = function (slot, x, rot, extra) {
      var dir = slot === "right" ? -1 : 1, W = cast.clientWidth;
      return {
        transform: "translateX(" + (dir * x * W).toFixed(0) + "px) rotate(" + (dir * rot) + "deg)" + (extra && extra.t ? " " + extra.t : ""),
        filter: extra && extra.f ? extra.f : "blur(0px)",
        opacity: extra && extra.o != null ? extra.o : 1
      };
    };
    var move = function (el, frames, ms, ease) {
      return el.animate(frames, { duration: ms, easing: ease || "cubic-bezier(0.45, 0, 0.2, 1)", fill: "forwards" });
    };

    var enterFig = function (el, s) {
      var off = 0.6;
      el.className = "shadow__fig is-" + s;
      move(el, [pose(s, -off, 0, { o: 0 }), pose(s, -off * 0.55, 0, { o: 1 }), pose(s, 0, 0)], 2200, "cubic-bezier(0.22, 0.7, 0.2, 1)");
    };
    var act = function (on, mv) {
      setMove(mv);
      on.forEach(function (o) {
        var el = o.el, s = o.slot;
        if (mv === "address") move(el, [pose(s, 0, 0), pose(s, 0.035, 2.5), pose(s, 0.02, 1)], 2600);
        else if (mv === "strike") {
          if (s === "left") move(el, [pose(s, 0.02, 1), pose(s, -0.02, -2), pose(s, 0.14, 7), pose(s, 0.14, 7), pose(s, 0.03, 1)], 2600, "ease-in-out");
          else move(el, [pose(s, 0.02, 1), pose(s, 0.02, 1), pose(s, -0.08, -6, { t: "scale(1.1)", f: "blur(3px)" }), pose(s, -0.08, -6, { t: "scale(1.1)", f: "blur(3px)" }), pose(s, 0.01, 0)], 2600, "ease-in-out");
        } else if (mv === "withdraw") {
          /* off the way it came, level along the cloth, fading only at the edge */
          move(el, [pose(s, 0.02, 0), pose(s, -0.3, 0, { o: 1 }), pose(s, -0.6, 0, { o: 0 })], 2200, "cubic-bezier(0.55, 0, 0.75, 0.3)");
        }
      });
    };

    /* a scene: its words in the middle, then each figure on in turn with its
       note beside it, then the figures together, then off */
    var play = function (i) {
      if (!running) return;
      var sc = SCENES[i];
      setScene(i, sc);
      var on = ["left", "right"].filter(function (s) { return sc.cast[s] && figs[sc.cast[s]]; })
        .map(function (s) { return { slot: s, name: sc.cast[s], el: figs[sc.cast[s]] }; });
      showIntro(i, sc);
      var t = 4000;
      on.forEach(function (o) {
        later(function () { setMove("enter"); enterFig(o.el, o.slot); }, t);
        later(function () { showDesc(o.name, o.slot); }, t + 1200);
        later(hideDesc, t + 5400);
        t += 6000;
      });
      sc.moves.filter(function (m) { return m !== "enter"; }).forEach(function (mv) {
        later(function () { act(on, mv); }, t);
        t += mv === "withdraw" ? 2600 : 3000;
      });
      later(function () { sceneI = (i + 1) % SCENES.length; play(sceneI); }, t + 400);
    };

    fetch("media/puppets/puppets.json?v=209").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
      .then(function (list) {
        if (!list || !list.length) return;
        shadow.classList.add("has-cast");
        list.forEach(function (p) {
          var el = document.createElement("div");
          el.className = "shadow__fig";
          if (p.w > p.h * 1.2) el.setAttribute("data-wide", "");
          el.innerHTML = '<img src="media/puppets/' + p.name + '.webp?v=210" alt="" decoding="async">';
          cast.appendChild(el);
          figs[p.name] = el;
        });
        if (REDUCED) { setScene(2, SCENES[2]); setMove("address"); showDesc("rama", "left"); figs.rama.className = "shadow__fig is-left is-still"; figs.ravana.className = "shadow__fig is-right is-still"; return; }
        whenSeen(shadow, function () { running = true; play(sceneI); },
                         function () {
                           running = false; clearAll();
                           /* off screen: clear the cloth, so it starts clean when it comes back */
                           intro.classList.remove("is-up"); hideDesc();
                           Object.keys(figs).forEach(function (k) { figs[k].getAnimations().forEach(function (a) { a.cancel(); }); figs[k].className = "shadow__fig"; });
                         });
      });

    /* the recording: off until asked for, and quiet whenever the screen is out of sight */
    var audio = shadow.querySelector(".shadow__audio"), btn = shadow.querySelector(".shadow__sound"), want = false;
    btn.addEventListener("click", function () {
      want = !want;
      btn.setAttribute("aria-pressed", want);
      btn.querySelector("span").textContent = want ? "Sound on" : "Sound off";
      if (want) { audio.volume = 0.8; var p = audio.play(); if (p && p.catch) p.catch(function () {}); } else audio.pause();
    });
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
      if (!want) return;
      if (es[0].isIntersecting) { var p = audio.play(); if (p && p.catch) p.catch(function () {}); } else audio.pause();
    }, { threshold: 0.2 }).observe(shadow);
  }

  /* ── Narrative DNA ───────────────────────────────────────────
     A script sequenced scene by scene into a strand of sub genres, the
     helix turning as it is read, then a BiLSTM reading it both ways.
     Its own names throughout: ShadowStage above shares this scope. */
  var dna = document.querySelector(".dna");
  if (!dna) return;
  var GENRES = [
    { k: "drama", name: "Drama", c: "#6aa8ff" },
    { k: "romance", name: "Romance", c: "#ff7fb6" },
    { k: "comedy", name: "Comedy", c: "#ffd166" },
    { k: "thriller", name: "Thriller", c: "#b18cff" },
    { k: "action", name: "Action", c: "#ff6b5b" },
    { k: "horror", name: "Horror", c: "#4fd6a0" }
  ];
  /* an example script's 60 scenes: drama and comedy set it up, romance and
     thriller braid through the middle, action runs the climb, drama lands it */
  var PLAN = "DDCDCRDCRRDTDRCTTRDTTATHRTDATTHAATRAHATAAHTAAADAARTDDRDDCDRD";
  var MAP = { D: 0, R: 1, C: 2, T: 3, A: 4, H: 5 };
  var seq = PLAN.split("").map(function (ch) { return MAP[ch]; });

  var svg = dna.querySelector(".dna__helix"), NS = "http://www.w3.org/2000/svg";
  var Wv = 600, Hv = 120, MID = 60, AMP = 42, N = seq.length, TURNS = 3;
  var rungs = [], read = [];
  var mk = function (tag, cls) { var e = document.createElementNS(NS, tag); if (cls) e.setAttribute("class", cls); svg.appendChild(e); return e; };
  var backA = mk("path", "dna__strand dna__strand--back"), backB = mk("path", "dna__strand dna__strand--back");
  for (var i = 0; i < N; i++) {
    var l = mk("line", "dna__rung");
    l.setAttribute("stroke", GENRES[seq[i]].c);
    var x = (i + 0.5) / N * Wv; l.setAttribute("x1", x); l.setAttribute("x2", x);
    rungs.push(l); read.push(false);
  }
  var frontA = mk("path", "dna__strand"), frontB = mk("path", "dna__strand dna__strand--b");
  var head = mk("line", "dna__head"); head.setAttribute("y1", 4); head.setAttribute("y2", Hv - 4);

  /* the helix at a turn: strand points, the half nearer the eye drawn over the rungs */
  var phase = 0;
  var drawHelix = function () {
    var fa = "", fb = "", ba = "", bb = "";
    for (var s = 0; s <= 150; s++) {
      var t = s / 150, x = (t * Wv).toFixed(1), a = t * TURNS * 2 * Math.PI + phase;
      var ya = (MID + Math.sin(a) * AMP).toFixed(1), yb = (MID - Math.sin(a) * AMP).toFixed(1);
      var nearA = Math.cos(a) > 0;
      fa += (nearA ? (fa && fa.slice(-1) !== "|" ? "L" : "M") + x + " " + ya : "|");
      ba += (!nearA ? (ba && ba.slice(-1) !== "|" ? "L" : "M") + x + " " + ya : "|");
      fb += (!nearA ? (fb && fb.slice(-1) !== "|" ? "L" : "M") + x + " " + yb : "|");
      bb += (nearA ? (bb && bb.slice(-1) !== "|" ? "L" : "M") + x + " " + yb : "|");
    }
    var clean = function (d) { return d.replace(/\|+/g, " ").trim(); };
    frontA.setAttribute("d", clean(fa)); backA.setAttribute("d", clean(ba));
    frontB.setAttribute("d", clean(fb)); backB.setAttribute("d", clean(bb));
    for (var r = 0; r < N; r++) {
      var ar = (r + 0.5) / N * TURNS * 2 * Math.PI + phase, sv = Math.sin(ar);
      rungs[r].setAttribute("y1", (MID + sv * AMP).toFixed(1));
      rungs[r].setAttribute("y2", (MID - sv * AMP).toFixed(1));
      /* a read rung burns brighter as it turns toward you */
      var depth = (Math.cos(ar) + 1) / 2;
      rungs[r].style.opacity = read[r] ? (0.35 + 0.65 * depth).toFixed(2) : (0.06 + 0.08 * depth).toFixed(2);
    }
  };

  var legend = dna.querySelector(".dna__legend");
  GENRES.forEach(function (g) {
    var li = document.createElement("li");
    li.innerHTML = '<i style="background:' + g.c + '"></i>' + g.name + ' <b data-g="' + g.k + '">0%</b>';
    legend.appendChild(li);
  });
  var fwd = dna.querySelector(".js-fwd"), bwd = dna.querySelector(".js-bwd");
  for (var c = 0; c < 8; c++) { fwd.appendChild(document.createElement("span")); bwd.appendChild(document.createElement("span")); }
  var verdict = dna.querySelector(".js-verdict"), prob = dna.querySelector(".js-prob");
  var lines = dna.querySelectorAll(".dna__script p");

  var dnaTimers = [], dnaRaf = null, dnaOn = false, last = 0;
  var dnaClear = function () {
    dnaTimers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); dnaTimers = [];
    if (dnaRaf) cancelAnimationFrame(dnaRaf); dnaRaf = null; dnaOn = false;
  };
  var spin = function (t) {
    if (!dnaOn) return;
    phase += Math.min(50, t - (last || t)) / 1000 * 0.9; last = t;
    drawHelix();
    dnaRaf = requestAnimationFrame(spin);
  };
  var count = function (upTo) {
    var n = [0, 0, 0, 0, 0, 0];
    for (var j = 0; j < upTo; j++) n[seq[j]]++;
    GENRES.forEach(function (g, gi) { legend.querySelector('[data-g="' + g.k + '"]').textContent = Math.round(n[gi] / N * 100) + "%"; });
  };

  var dnaPlay = function () {
    dnaTimers.forEach(function (t) { clearTimeout(t); clearInterval(t); }); dnaTimers = [];
    if (!dnaOn) { dnaOn = true; last = 0; dnaRaf = requestAnimationFrame(spin); }
    for (var r = 0; r < N; r++) { read[r] = false; rungs[r].classList.remove("is-read", "is-now"); }
    dna.classList.remove("is-done"); verdict.textContent = "Sequencing the script"; prob.textContent = "0.00";
    fwd.querySelectorAll("span").forEach(function (s) { s.className = ""; });
    bwd.querySelectorAll("span").forEach(function (s) { s.className = ""; });
    lines.forEach(function (p) { p.classList.remove("is-reading"); });
    count(0);
    var k = 0;
    /* sequencing: the head runs along the strand, each scene lights in its genre as it is read */
    var seqT = setInterval(function () {
      if (k > 0) rungs[k - 1].classList.remove("is-now");
      read[k] = true; rungs[k].classList.add("is-read", "is-now");
      var x = (k + 0.5) / N * Wv; head.setAttribute("x1", x); head.setAttribute("x2", x);
      count(++k);
      if (k >= N) { clearInterval(seqT); rungs[N - 1].classList.remove("is-now"); dnaRead(); }
    }, 70);
    dnaTimers.push(seqT);
  };
  /* the BiLSTM: the script's lines taken in turn, forward cells lighting left to
     right while the backward ones light right to left, then the verdict */
  var dnaRead = function () {
    verdict.textContent = "Reading both ways";
    var f = fwd.querySelectorAll("span"), b = bwd.querySelectorAll("span"), j = 0;
    var t = setInterval(function () {
      lines.forEach(function (p, pi) { p.classList.toggle("is-reading", pi === Math.floor(j / f.length * lines.length)); });
      f[j].className = "is-on"; b[b.length - 1 - j].className = "is-on";
      prob.textContent = (0.86 * (j + 1) / f.length).toFixed(2);
      if (++j >= f.length) {
        clearInterval(t);
        lines.forEach(function (p) { p.classList.remove("is-reading"); });
        verdict.textContent = "Likely to succeed";
        dna.classList.add("is-done");
        dnaTimers.push(setTimeout(dnaPlay, 4500));
      }
    }, 220);
    dnaTimers.push(t);
  };

  drawHelix();
  if (REDUCED) {
    for (var q = 0; q < N; q++) { read[q] = true; rungs[q].classList.add("is-read"); }
    drawHelix(); count(N);
    verdict.textContent = "Likely to succeed"; prob.textContent = "0.86"; dna.classList.add("is-done");
    return;
  }
  whenSeen(dna, dnaPlay, dnaClear);
})();
