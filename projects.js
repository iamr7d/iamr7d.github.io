/* Live centrepieces for the Creative projects screens. */
(() => {
  const REDUCED = false;
  const seen = (el, fn) => new IntersectionObserver(es => fn(es[0].isIntersecting), { rootMargin: "200px" }).observe(el);

  /* ── JOY: the film seen through a moving fovea ───────────────
     The whole frame is blurred; only a circle around the current
     fixation is sharp. Where to look next comes from the frame
     itself: local contrast on a coarse grid (bottom-up salience),
     a pull towards the centre, and inhibition of return on the
     places it has just looked. Look durations vary like a viewer's. */
  (() => {
    const box = document.querySelector(".joyeye"); if (!box) return;
    const v = box.querySelector("video"), cv = box.querySelector("canvas"), g = cv.getContext("2d");
    const small = document.createElement("canvas"), sg = small.getContext("2d", { willReadFrequently: true });
    const GW = 32, GH = 18; small.width = GW; small.height = GH;
    const durCv = document.getElementById("jDurs"), dg = durCv && durCv.getContext("2d");
    const fixEl = document.getElementById("jFix"), durEl = document.getElementById("jDur"), ampEl = document.getElementById("jAmp");
    let on = false, fx = .5, fy = .5, tx = .5, ty = .5, next = 0, n = 0, hist = [], durs = [], W = 0, H = 0;
    const size = () => { const r = box.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = cv.width = r.width * d; H = cv.height = r.height * d; };
    addEventListener("resize", size); size();
    function pick() {
      sg.drawImage(v, 0, 0, GW, GH);
      const px = sg.getImageData(0, 0, GW, GH).data, L = new Float32Array(GW * GH);
      for (let i = 0; i < L.length; i++) L[i] = .3 * px[i * 4] + .59 * px[i * 4 + 1] + .11 * px[i * 4 + 2];
      let best = -1, bx = .5, by = .5;
      for (let y = 1; y < GH - 1; y++) for (let x = 1; x < GW - 1; x++) {
        const i = y * GW + x, c = L[i];
        let s = Math.abs(c - L[i - 1]) + Math.abs(c - L[i + 1]) + Math.abs(c - L[i - GW]) + Math.abs(c - L[i + GW]);
        const u = (x + .5) / GW, w = (y + .5) / GH;
        s *= 1 - .9 * Math.hypot(u - .5, (w - .5) * .7);                       // centre bias
        for (const h of hist) s *= 1 - .85 * Math.exp(-((u - h[0]) ** 2 + (w - h[1]) ** 2) / .012); // inhibition of return
        s *= .75 + .5 * Math.random();
        if (s > best) { best = s; bx = u; by = w; }
      }
      return [bx, by];
    }
    function drawDurs() {
      if (!dg) return; const w = durCv.width, h = durCv.height; dg.clearRect(0, 0, w, h);
      const bw = w / 24; durs.slice(-24).forEach((d, i) => { const bh = Math.min(1, d / 600) * (h - 8); dg.fillStyle = i === Math.min(23, durs.length - 1) ? "#ff3d00" : "#1877F2"; dg.fillRect(i * bw + 1, h - bh, bw - 3, bh); });
      dg.fillStyle = "rgba(0,0,0,.35)"; dg.font = "10px Inter, sans-serif"; dg.fillText("600 ms", 2, 9);
    }
    function frame(t) {
      if (!on) return;
      if (v.readyState >= 2 && W) {
        if (t > next) {
          const [nx, ny] = pick(), amp = Math.hypot(nx - tx, ny - ty);
          tx = nx; ty = ny; hist.push([nx, ny]); if (hist.length > 6) hist.shift();
          const d = Math.round(160 + Math.random() * 260 + (amp < .08 ? 120 : 0)); durs.push(d); n++;
          next = t + d; if (fixEl) { fixEl.textContent = n; durEl.textContent = d; ampEl.textContent = Math.round(amp * 100); } drawDurs();
        }
        fx += (tx - fx) * .35; fy += (ty - fy) * .35;
        const vw = v.videoWidth, vh = v.videoHeight, sc = Math.max(W / vw, H / vh), dw = vw * sc, dh = vh * sc, ox = (W - dw) / 2, oy = (H - dh) / 2;
        g.filter = "blur(" + Math.round(W / 90) + "px) saturate(.7)"; g.drawImage(v, ox, oy, dw, dh); g.filter = "none";
        const cx = ox + fx * dw, cy = oy + fy * dh, R = W * .09;
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.drawImage(v, ox, oy, dw, dh); g.restore();
        g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
        g.strokeStyle = "rgba(255,61,0,.85)"; g.lineWidth = 1.5; g.beginPath();
        hist.forEach((h, i) => { const x = ox + h[0] * dw, y = oy + h[1] * dh; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
        hist.forEach((h, i) => { g.fillStyle = "rgba(255,61,0," + (.25 + i * .12) + ")"; g.beginPath(); g.arc(ox + h[0] * dw, oy + h[1] * dh, 4 + i, 0, 7); g.fill(); });
      }
      requestAnimationFrame(frame);
    }
    seen(box, vis => { if (vis && !on) { on = true; v.play().catch(() => {}); requestAnimationFrame(frame); } else if (!vis) { on = false; v.pause(); } });
    box.querySelector(".joyeye__full").onclick = () => { const p = document.createElement("dialog"); p.className = "cp-player"; p.innerHTML = '<video src="media/video/joy-full.mp4" controls autoplay playsinline></video><button type="button" aria-label="Close">&times;</button>'; document.body.append(p); p.showModal(); const c = () => { p.close(); p.remove(); }; p.querySelector("button").onclick = c; p.onclick = e => { if (e.target === p) c(); }; };
  })();

  /* ── Silhouette: the cloth, the lamps, the figures ────────── */
  (() => {
    const box = document.querySelector(".cloth"); if (!box) return;
    const lamps = [...box.querySelectorAll(".cloth__lamps i")], rama = box.querySelector(".cloth__pup--rama");
    const cv = document.getElementById("sLamps"), g = cv && cv.getContext("2d");
    const lv = lamps.map(() => .8), hist = lamps.map(() => []);
    let on = false, depth = .35, want = .35;
    box.addEventListener("pointermove", e => { const r = box.getBoundingClientRect(); want = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); });
    box.addEventListener("pointerleave", () => { want = .35; });
    function tick() {
      if (!on) return;
      lamps.forEach((l, i) => { lv[i] += (.62 + Math.random() * .38 - lv[i]) * .35; l.style.opacity = lv[i].toFixed(2); hist[i].push(lv[i]); if (hist[i].length > 60) hist[i].shift(); });
      box.style.setProperty("--glow", (lv.reduce((a, b) => a + b) / lv.length).toFixed(3));
      depth += (want - depth) * .08;           // 0 = against the cloth, 1 = drawn back to the lamps
      rama.style.setProperty("--d", depth.toFixed(3));
      if (g) { const w = cv.width, h = cv.height; g.clearRect(0, 0, w, h); hist.forEach((hs, i) => { g.strokeStyle = `hsla(${28 + i},95%,${45 + (i % 3) * 6}%,.5)`; g.beginPath(); hs.forEach((y, k) => { const x = k / 59 * w, yy = h - 4 - (y - .55) / .45 * (h - 10); k ? g.lineTo(x, yy) : g.moveTo(x, yy); }); g.stroke(); }); }
      setTimeout(() => requestAnimationFrame(tick), 70);
    }
    seen(box, vis => { if (vis && !on) { on = true; tick(); } else if (!vis) on = false; });
  })();

  /* ── Gradient: the agents hand the bulletin along ────────── */
  (() => {
    const list = document.getElementById("gAgents"); if (!list) return;
    const items = [...list.children], log = document.getElementById("gLog");
    const say = ["12 stories in from the wires", "3 failed the source check", "Scored by what matters today", "Script written, 94 seconds", "Signed off", "Running order set", "On air"];
    let i = 0, on = false;
    function step() { if (!on) return; items.forEach((li, k) => { li.classList.toggle("is-on", k === i); li.classList.toggle("is-done", k < i); }); log.textContent = say[i]; i = (i + 1) % items.length; setTimeout(step, i === 0 ? 2600 : 1300); }
    seen(list, vis => { if (vis && !on) { on = true; step(); } else if (!vis) on = false; });
  })();

  /* pitute numbers count up once */
  (() => { const st = document.querySelector(".pstats"); if (!st) return;
    new IntersectionObserver((es, io) => { if (!es[0].isIntersecting) return; io.disconnect();
      st.querySelectorAll("b[data-n]").forEach(b => { const N = +b.dataset.n, t0 = performance.now();
        const f = t => { const k = Math.min(1, (t - t0) / 1400), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(N * e).toLocaleString("en-GB") + "+"; if (k < 1) requestAnimationFrame(f); }; if (!REDUCED) requestAnimationFrame(f); }); }, { threshold: .4 }).observe(st); })();

  /* ── pitute: open opportunities on a dot map, in pitute's palette, with its agents ── */
  (() => {
    const box = document.querySelector(".pmap"); if (!box) return;
    const cv = box.querySelector("canvas"), g = cv.getContext("2d"), tip = box.querySelector(".pmap__tip");
    const STEPS = [[175,219,241,1],[120,194,240,1],[87,156,237,1],[81,108,231,1],[80,73,203,1],[83,35,174,1]];  // pitute.org legend, fewer to more
    let D = null, dots = null, cuts = [], W = 0, H = 0, cell = 0, ox = 0, oy = 0, on = false, agents = [], sayI = -1;
    const merc = l => -Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360));
    const bucket = n => { let b = 0; while (b < cuts.length && n >= cuts[b]) b++; return b; };
    new Promise(res => { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); res(); } }, { rootMargin: "1200px 0px" }); o.observe(box); }).then(() => fetch("media/map-dots.json")).then(r => r.json()).then(d => {
      D = d; const b = atob(d.dots), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); dots = new Uint16Array(u.buffer);
      const v = d.countries.map(c => c.n).filter(n => n > 0).sort((a, b) => a - b);
      cuts = [1, 2, 3, 4, 5].map(q => v[Math.floor(v.length * q / 6)] || 1);
      const maxN = v[v.length - 1];
      
      const layer = document.createElement("div"); layer.className = "pmap__agents"; layer.setAttribute("aria-hidden", "true");
      (window.PITUTE_AGENTS || []).forEach((a, i) => { const el = document.createElement("span"); el.className = "pmap__agent"; el.style.backgroundImage = a.tile; el.style.setProperty("--d", ((i * 37) % 23) * 140 + "ms"); el.innerHTML = `<img src="${a.src}" alt="" decoding="async">`; layer.append(el); agents.push({ el, a }); });
      box.append(layer);
      size(); draw(0);
    });
    function proj(lon, lat) { const yN = merc(D.latN), yS = merc(D.latS), x = ((lon - D.centre + 540) % 360 - 180) / 360 + .5, y = (merc(lat) - yN) / (yS - yN); return [ox + x * cell * D.cols, oy + y * cell * D.rows]; }
    function size() {
      const r = box.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = cv.width = r.width * d; H = cv.height = r.height * d; if (!D) return;
      cell = Math.min(W / D.cols, H / D.rows); ox = (W - cell * D.cols) / 2; oy = (H - cell * D.rows) / 2;
      agents.forEach(o => { const [x, y] = proj(o.a.at[0], o.a.at[1]); o.el.style.left = x / d + "px"; o.el.style.top = y / d + "px"; o.el.classList.toggle("is-east", x / d > r.width - 90); o.el.classList.toggle("is-west", x / d < 90); });
    }
    addEventListener("resize", () => { size(); draw(performance.now()); });
    function draw(t) {
      if (!D) return; g.clearRect(0, 0, W, H);
      for (let j = 0; j < dots.length; j += 3) {
        const c = D.countries[dots[j + 2]], n = c ? c.n : 0, x = ox + (dots[j] + .5) * cell, y = oy + (dots[j + 1] + .5) * cell;
        if (n) { const s = STEPS[bucket(n)], tw = REDUCED ? 1 : .9 + .1 * Math.sin(t / 700 + dots[j] * .3 + dots[j + 1] * .7); g.fillStyle = `rgba(${s[0]},${s[1]},${s[2]},${s[3] * tw})`; g.beginPath(); g.arc(x, y, cell * .36, 0, 7); g.fill(); }
        else { g.fillStyle = "rgb(214,218,224)"; g.beginPath(); g.arc(x, y, cell * .3, 0, 7); g.fill(); }
      }
      if (on && !REDUCED) setTimeout(() => requestAnimationFrame(draw), 90);
    }
    function say() { if (!on || !agents.length) return; if (sayI >= 0) agents[sayI].el.classList.remove("is-say"); let n; do n = Math.floor(Math.random() * agents.length); while (n === sayI && agents.length > 1); sayI = n; agents[n].el.classList.add("is-say"); }
    
    box.addEventListener("pointermove", e => {
      if (!D) return; const r = box.getBoundingClientRect(), d = cv.width / r.width, cx = Math.floor(((e.clientX - r.left) * d - ox) / cell), cy = Math.floor(((e.clientY - r.top) * d - oy) / cell);
      let hit = null; for (let j = 0; j < dots.length; j += 3) if (dots[j] === cx && dots[j + 1] === cy) { hit = D.countries[dots[j + 2]]; break; }
      if (hit) { tip.hidden = false; tip.textContent = `${hit.name}: ${hit.n.toLocaleString("en-GB")} open`; tip.style.left = (e.clientX - r.left + 12) + "px"; tip.style.top = (e.clientY - r.top + 12) + "px"; } else tip.hidden = true;
    });
    box.addEventListener("pointerleave", () => tip.hidden = true);
    seen(box, vis => { if (vis && !on) { on = true; draw(performance.now()); } else if (!vis) on = false; });
    const land = document.querySelector("[data-pland]");
    if (land) land.onclick = e => { e.preventDefault(); const p = document.createElement("dialog"); p.className = "cp-player cp-player--scroll"; p.innerHTML = '<div><img src="media/work/pitute-landing.webp" alt="The pitute.org landing page"></div><button type="button" aria-label="Close">&times;</button>'; document.body.append(p); p.showModal(); const c = () => { p.close(); p.remove(); }; p.querySelector("button").onclick = c; p.onclick = ev => { if (ev.target === p) c(); }; };
  })();
})();

/* ── animtrack: held-out comparison with Oxford (docs/RESULTS.md) ── */
(() => {
  const bars = document.getElementById("tkBars"), clips = document.getElementById("tkClips") || document.createElement("div"); if (!bars) return;
  const M = [["HOTA", .456, .395], ["IDF1", .528, .461], ["AssA", .514, .404], ["DetA", .406, .388]];
  const row = (k, o, x, mx, fmt, note) => `<div class="tk-row"><b>${k}${note ? `<small>${note}</small>` : ""}</b><div class="tk-pair"><span class="o" style="--v:${o / mx}"><em>${fmt(o)}</em></span><span class="x" style="--v:${x / mx}"><em>${fmt(x)}</em></span></div></div>`;
  bars.innerHTML = `<p class="tk-legend"><i class="o"></i>animtrack <i class="x"></i>Oxford (Gui et al. 2025)</p>` +
    M.map(([k, o, x]) => row(k, o, x, .56, v => v.toFixed(3), "higher is better")).join("") +
    row("ID switches", 107, 152, 160, v => v, "lower is better");
  const C = [["Sing", 1, .401, .452], ["Sing", 2, .509, .485], ["Sing", 3, .797, .589], ["Sing", 4, .419, .546], ["Sing", 5, .534, .421], ["Pets", 1, .667, .497], ["Pets", 2, .478, .359], ["Pets", 3, .906, .661], ["Pets", 4, .523, .306], ["Pets", 5, .283, .309]];
  const W = 296, rh = 31, top = 4, H = top + C.length * rh + 30, x0 = 56, lo = .2, sx = v => x0 + (v - lo) / (1 - lo) * (W - x0 - 12);
  let g = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="IDF1 per held-out clip, animtrack against Oxford">`;
  [0, .25, .5, .75, 1].forEach(t => g += `<line x1="${sx(t)}" x2="${sx(t)}" y1="${top}" y2="${H - 30}" stroke="rgba(0,0,0,${t % .5 ? .05 : .12})"/><text x="${sx(t)}" y="${H - 16}" font-size="11" text-anchor="middle" fill="#777">${t}</text>`);
  g += `<text x="${sx(.5)}" y="${H - 1}" font-size="11" text-anchor="middle" fill="#777">IDF1 (higher is better)</text>`;
  C.forEach(([f, n, o, x], i) => { const y = top + i * rh + rh / 2, win = o > x;
    if (i === 5) g += `<line x1="0" x2="${W}" y1="${y - rh / 2}" y2="${y - rh / 2}" stroke="rgba(0,0,0,.12)" stroke-dasharray="3 3"/>`;
    g += `<text x="0" y="${y + 3.5}" font-size="12.5" fill="#333">${f} ${n}</text><line x1="${sx(Math.min(o, x))}" x2="${sx(Math.max(o, x))}" y1="${y}" y2="${y}" stroke="${win ? "#ff3d00" : "#1877F2"}" stroke-opacity=".45" stroke-width="3"/><circle cx="${sx(x)}" cy="${y}" r="5.5" fill="#1877F2"/><circle cx="${sx(o)}" cy="${y}" r="5.5" fill="#ff3d00"/>`; });
  clips.innerHTML = `<p class="tk-legend tk-legend--sm"><i class="o"></i>animtrack <i class="x"></i>Oxford</p>` + g + "</svg>";
  new IntersectionObserver((es, io) => { if (es[0].isIntersecting) { bars.parentElement.classList.add("tk-on"); io.disconnect(); } }, { threshold: .3 }).observe(bars);
})();

/* ── DinoSynthesis: play the model's own outputs, one at a time ── */
(() => {
  const btns = [...document.querySelectorAll(".dsnd")]; if (!btns.length) return;
  let cur = null, raf = 0;
  const stop = () => { if (!cur) return; cur.a.pause(); cur.b.classList.remove("is-on"); cur.b.style.setProperty("--p", 0); cancelAnimationFrame(raf); cur = null; };
  btns.forEach(b => { const a = new Audio(); a.preload = "none"; a.src = b.dataset.src;
    a.onended = stop;
    b.onclick = () => { const same = cur && cur.b === b; stop(); if (same) return;
      const call = document.getElementById("dino-a-call"); if (call) call.pause();
      cur = { a, b }; a.currentTime = 0; a.play().catch(() => {}); b.classList.add("is-on");
      const tick = () => { if (!cur || cur.b !== b) return; b.style.setProperty("--p", a.duration ? a.currentTime / a.duration : 0); raf = requestAnimationFrame(tick); }; tick(); };
  });
})();

(function () {
  /* ── Narrative DNA ───────────────────────────────────────────
     A script sequenced scene by scene into a strand of sub genres, the
     helix turning as it is read, then a BiLSTM reading it both ways.
     Its own names throughout: ShadowStage above shares this scope. */
  var dna = document.querySelector("#p-ndna .dna");
  if (!dna) return;
  var REDUCED = false;
  var whenSeen = function (el, start, stop) { new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(el); };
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

  var legend = document.querySelector("#p-ndna .dna__legend");
  GENRES.forEach(function (g) {
    var li = document.createElement("li");
    li.style.setProperty("--c", g.c); li.innerHTML = '<i></i><span>' + g.name + '</span><b data-g="' + g.k + '">0%</b>';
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
    GENRES.forEach(function (g, gi) { var pc = Math.round(n[gi] / N * 100), b = legend.querySelector('[data-g="' + g.k + '"]'); b.textContent = pc + "%"; b.parentNode.style.setProperty("--p", pc / Math.max(1, Math.max.apply(null, n) / N * 100)); });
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
  whenSeen(dna, dnaPlay, dnaClear);
})();

/* ── windmill.ai: a line typed, the deck clock running ── */
(() => {
  const el = document.getElementById("wmType"); if (!el) return;
  const lines = ["A talk on how films guide where we look", "Ten slides on artificial viewers", "Pitch deck for a campus radio run by AI"];
  const tEl = document.querySelector(".wmill__t"), ag = [...document.querySelectorAll(".wmill__agents span")];
  let li = 0, ci = 0, secs = 600, phase = 0;
  setInterval(() => { secs = secs > 0 ? secs - 1 : 600; if (tEl) tEl.textContent = Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0"); }, 1000);
  (function type() {
    const L = lines[li];
    if (phase === 0) { el.textContent = L.slice(0, ++ci); if (ci >= L.length) { phase = 1; ci = 0; } setTimeout(type, phase ? 300 : 55); }
    else if (phase === 1) { ag.forEach((a, k) => a.classList.toggle("is-on", k === ci)); ci++; if (ci > ag.length) { phase = 2; } setTimeout(type, 600); }
    else { ag.forEach(a => a.classList.remove("is-on")); li = (li + 1) % lines.length; ci = 0; phase = 0; el.textContent = ""; setTimeout(type, 900); }
  })();
})();

/* ── project screens: height from their own content, doodles between them ── */
(() => {
  const st = [...document.querySelectorAll(".stage--cp")]; if (!st.length) return;
  const fit = () => st.forEach(s => {
    s.style.removeProperty("min-height");
    if (innerWidth < 1280) return;
    const Z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1; // rects are zoomed, CSS px are not
    const top = s.getBoundingClientRect().top;
    let b = 0; s.querySelectorAll(".kinfo, .rcol, .trio__mid").forEach(e => { b = Math.max(b, e.getBoundingClientRect().bottom - top); });
    s.style.setProperty("min-height", Math.ceil((b + 34) / Z) + "px", "important");
    for (let k = 0; k < 4; k++) {
      const S = s.getBoundingClientRect(); let over = 0;
      s.querySelectorAll(".kinfo, .rcol, .trio__mid").forEach(e => { const r = e.getBoundingClientRect(); over = Math.max(over, r.bottom - (S.bottom - 30)); });
      if (over <= 0) break;
      s.style.setProperty("min-height", Math.ceil((S.height + over) / Z) + "px", "important");
    }
  });
  const io2 = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io2.unobserve(e.target); setTimeout(fit, 1400); } }), { threshold: .2 }); st.forEach(x => io2.observe(x));
  addEventListener("load", fit); addEventListener("resize", () => { clearTimeout(fit.t); fit.t = setTimeout(fit, 150); }); setTimeout(fit, 400); setTimeout(fit, 2500);
})();

/* group headings: the underline draws in */
(() => { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-drawn"); io.unobserve(e.target); } }), { threshold: .6 }); document.querySelectorAll(".cp-sub").forEach(d => io.observe(d)); })();

/* ── animtrack: illustrated scene, original characters, names kept across cuts ── */
(() => {
  const box = document.getElementById("tkScene"); if (!box) return;
  const W = 320, H = 240, NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Illustration: three cartoon characters move and cross; each keeps its tracking box and name across shot cuts");
  const C = [
    { id: "Pip", col: "#ff3d00", draw: '<ellipse cx="0" cy="6" rx="22" ry="20" fill="#ffb27a"/><path d="M-16-8l-6-16 14 8zM16-8l6-16-14 8z" fill="#ff9a52"/><circle cx="-7" cy="2" r="3.2" fill="#222"/><circle cx="7" cy="2" r="3.2" fill="#222"/><path d="M-4 11q4 4 8 0" stroke="#222" stroke-width="2" fill="none" stroke-linecap="round"/>' },
    { id: "Bo", col: "#1877F2", draw: '<rect x="-15" y="-26" width="30" height="54" rx="15" fill="#8fc1ff"/><circle cx="-6" cy="-10" r="3" fill="#222"/><circle cx="6" cy="-10" r="3" fill="#222"/><path d="M-3-2h6l-3 5z" fill="#ffb020"/><path d="M-15 6l-9 6M15 6l9 6" stroke="#5c9ee8" stroke-width="4" stroke-linecap="round"/>' },
    { id: "Moss", col: "#12a150", draw: '<ellipse cx="0" cy="10" rx="20" ry="13" fill="#8ad99f"/><circle cx="-9" cy="-3" r="7" fill="#8ad99f"/><circle cx="9" cy="-3" r="7" fill="#8ad99f"/><circle cx="-9" cy="-3" r="3" fill="#222"/><circle cx="9" cy="-3" r="3" fill="#222"/><path d="M-6 13q6 4 12 0" stroke="#222" stroke-width="2" fill="none" stroke-linecap="round"/>' }
  ];
  const BG = [["#e9f3ff", "#cfe3f7"], ["#fff2e2", "#f6dcc0"], ["#eef8ea", "#d3ebc9"]];
  const sky = document.createElementNS(NS, "rect"), ground = document.createElementNS(NS, "rect");
  sky.setAttribute("width", W); sky.setAttribute("height", H); ground.setAttribute("y", 170); ground.setAttribute("width", W); ground.setAttribute("height", 70);
  svg.append(sky, ground);
  const G = C.map(c => { const g = document.createElementNS(NS, "g"), ch = document.createElementNS(NS, "g"), r = document.createElementNS(NS, "rect"), t = document.createElementNS(NS, "g");
    ch.innerHTML = c.draw; r.setAttribute("fill", "none"); r.setAttribute("stroke", c.col); r.setAttribute("stroke-width", "2"); r.setAttribute("rx", "4");
    t.innerHTML = `<rect height="15" rx="3" fill="${c.col}"/><text x="5" y="11" font-size="10" font-weight="700" font-family="Inter,sans-serif" fill="#fff">${c.id}</text>`;
    t.firstChild.setAttribute("width", c.id.length * 6.6 + 10); g.append(ch, r, t); svg.append(g); return { g, ch, r, t }; });
  box.prepend(svg);
  const lab = box.querySelector(".tkscene__cut");
  // each shot: start/end x and y and scale per character (shots reframe the scene)
  const SH = [
    [[40, 300, 150, 1], [280, 30, 140, 1], [160, 160, 175, .9]],
    [[60, 250, 120, 1.4], [250, 70, 135, 1.3], [-40, -40, 180, 1]],
    [[300, 120, 150, .8], [20, 200, 155, .8], [140, 40, 170, .8]]
  ];
  const DUR = 4200; let t0 = performance.now(), shot = -1, run = false, raf = 0;
  const frame = now => {
    const k = Math.floor((now - t0) / DUR) % SH.length, p = ((now - t0) % DUR) / DUR, e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    if (k !== shot) { shot = k; sky.setAttribute("fill", BG[k][0]); ground.setAttribute("fill", BG[k][1]); lab.textContent = "Shot " + (k + 1); }
    SH[k].forEach(([a, b, y, s], i) => { const o = G[i], x = a + (b - a) * e, bob = Math.sin(now / 160 + i * 2) * 3;
      const vis = x > -30 && x < W + 30; o.g.style.display = vis ? "" : "none";
      o.ch.setAttribute("transform", `translate(${x} ${y + bob}) scale(${s})`);
      const hw = 26 * s, hh = 32 * s; o.r.setAttribute("x", x - hw); o.r.setAttribute("y", y + bob - hh); o.r.setAttribute("width", hw * 2); o.r.setAttribute("height", hh * 2);
      o.t.setAttribute("transform", `translate(${x - hw} ${y + bob - hh - 17})`); });
    // whoever is lower on screen is drawn in front
    G.map((o, i) => [o, SH[k][i][2]]).sort((a, b) => a[1] - b[1]).forEach(([o]) => svg.append(o.g));
    if (run) raf = requestAnimationFrame(frame);
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  new IntersectionObserver(es => { const on = es[0].isIntersecting && !reduce; if (on && !run) { run = true; raf = requestAnimationFrame(frame); } else if (!on) { run = false; cancelAnimationFrame(raf); } }).observe(box);
  frame(performance.now() + DUR * .1);
})();
