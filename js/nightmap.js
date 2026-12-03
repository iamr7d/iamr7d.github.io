/* ═══════════════════════════════════════════════════════════
   The hero's world at night.

   pitute's landing map, redrawn for a dark sky: the land as a
   fine grid of dots (precomputed in tools/build_map.py, same
   Mercator framing as pitute: 10.8°E, 78°N to 56°S), each
   country tinted by how many open opportunities pitute held
   there when the snapshot was taken. Over it, the route from
   Kerala to London: a ring ripples at each stop and a glass
   card surfaces beside it, one at a time.

   Two canvases. The dots are painted once to an offscreen
   canvas (again on resize); the top canvas animates the
   twinkle, the route, the rings. Hover a country for its count.
   Reduced motion: no twinkle or ripple, cards change in place.
   ═══════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var root = document.getElementById("nightmap");
  if (!root) return;
  var base = root.querySelector(".nightmap__base");
  var live = root.querySelector(".nightmap__live");
  var cardEl = root.querySelector(".nightmap__card");
  var picEl = cardEl.querySelector(".nightmap__pic");
  var tipEl = root.querySelector(".nightmap__tip");
  var REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* The route, in order. [longitude, latitude]. */
  var STOPS = [
    { at: [75.37, 11.87], kind: "Study · 2019–22", title: "MSc Physics, then a PG Diploma in Data Science", place: "Kannur University, Kerala", img: "kannur" },
    { at: [77.21, 28.61], kind: "Research · 2021", title: "Atmospheric analysis on NASA AERONET data", place: "CSIR National Physical Laboratory, New Delhi" },
    { at: [76.94, 8.52], kind: "Study · 2022–24", title: "MTech in Computer Science & Engineering (AI)", place: "Digital University Kerala, Thiruvananthapuram", img: "duk" },
    { at: [75.78, 11.25], kind: "Research · 2023", title: "Language models and enterprise information systems", place: "IIM Kozhikode", img: "iimk" },
    { at: [76.94, 8.52], kind: "Built · 2024", title: "Madhuri, a campus radio station run entirely by AI", place: "Digital University Kerala", img: "duk-crowd" },
    { at: [75.78, 11.25], kind: "Founded · 2024", title: "KnowLumi, adaptive interview simulation", place: "Kozhikode, Kerala", img: "portrait" },
    { at: [-0.13, 51.51], kind: "Research · 2025–26", title: "MRes Creative Computing, on a £25,000 scholarship", place: "UAL Creative Computing Institute, London" },
    { at: [-0.12, 51.51], kind: "Recognition · 2026", title: "Runner-up, Makerversity Under 30s", place: "Somerset House, London" },
    { at: [-0.13, 51.51], kind: "Building · 2026", title: "pitute, the network for researchers", place: "London, live at pitute.org" }
  ];
  var CARD_EVERY = 3600, RING_LIFE = 1900;

  var data = null, dots = null, grid = null, countN = null, maxN = 1;
  var W = 0, H = 0, dpr = 1, step = 0, ox = 0, oy = 0, mapW = 0, mapH = 0;
  var raf = null, inView = true, stopIdx = -1, stopT = 0, hoverC = -1;

  function mercY(lat) { var p = lat * Math.PI / 180; return -Math.log(Math.tan(Math.PI / 4 + p / 2)); }
  function project(lon, lat) {
    var yN = mercY(data.latN), yS = mercY(data.latS);
    var x = ((lon - data.centre + 540) % 360 - 180) / 360 + 0.5;
    var y = (mercY(lat) - yN) / (yS - yN);
    return { x: ox + x * mapW, y: oy + y * mapH };
  }

  /* night palette, in six steps by rank as pitute's legend: unlit land, then
     steel blue through to violet where pitute holds the most */
  var LAND = [120, 140, 185];
  var STEPS = [[64, 120, 214, 0.55], [86, 140, 240, 0.65], [104, 134, 255, 0.75],
               [132, 115, 255, 0.85], [160, 98, 246, 0.95], [190, 92, 255, 1]];
  var cuts = [];
  function makeCuts() {
    var v = countN.filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; });
    cuts = [1, 2, 3, 4, 5].map(function (q) { return v[Math.floor(v.length * q / 6)] || 1; });
  }
  function bucket(n) { var b = 0; while (b < cuts.length && n >= cuts[b]) b++; return b; }
  function tint(n) { return n ? STEPS[bucket(n)] : null; }

  function layout() {
    var r = root.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    [base, live].forEach(function (c) { c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px"; });
    /* fill the width; on a tall screen keep the whole world and centre it */
    var aspect = data.rows / data.cols;
    /* two columns: a little wider than its panel, trimming only the far Pacific
       at either edge, so the land fills the space rather than floating in it */
    var wide = window.innerWidth > 900, zoom = wide ? 1.16 : 1;
    mapW = W * zoom; mapH = mapW * aspect;
    if (mapH > H * 0.98) { mapH = H * 0.98; mapW = mapH / aspect; }
    step = mapW / data.cols;
    ox = (W - mapW) / 2; oy = (H - mapH) / 2;
    /* two columns: the world sits high, leaving the set the sea below it */
    if (wide) oy = Math.max(H * 0.07, (H - mapH) * 0.35);
    paintBase();
    placeAgents();
  }

  /* pitute's agents, each keeping watch over a city of its own (js/agents.js) */
  var agentEls = [], sayIdx = -1;
  function makeAgents() {
    var list = window.PITUTE_AGENTS || [];
    var layer = document.createElement("div");
    layer.className = "nightmap__agents";
    layer.setAttribute("aria-hidden", "true");
    list.forEach(function (a, i) {
      var el = document.createElement("span");
      el.className = "nightmap__agent";
      el.style.backgroundImage = a.tile;
      el.style.setProperty("--d", ((i * 37) % 23) * 140 + "ms");
      var img = document.createElement("img");
      img.src = a.src; img.alt = ""; img.decoding = "async"; img.loading = "lazy";
      var say = document.createElement("span");
      say.className = "nightmap__say";
      say.textContent = a.name + " · " + a.city;
      el.appendChild(img); el.appendChild(say);
      layer.appendChild(el);
      agentEls.push({ el: el, a: a });
    });
    root.appendChild(layer);
  }
  function placeAgents() {
    agentEls.forEach(function (o) {
      var p = project(o.a.at[0], o.a.at[1]);
      o.el.style.left = p.x + "px"; o.el.style.top = p.y + "px";
      o.el.classList.toggle("is-east", p.x > W - 90);
      o.el.classList.toggle("is-west", p.x < 90);
    });
  }
  /* what pitute's early testers said (pitute.org, "What our early testers say"),
     one small card at a time, over open sea so it never sits on a stop */
  var REVIEWS = [
    ["It's almost another 'Google' for researchers.", "Akshay Sundar", "AS"],
    ["It's an all-in-one platform for your applications.", "Sakshi Dry", "SD"],
    ["It's a really functional application that I can find many opportunities.", "Mingde Liu", "ML"],
    ["Intuitive, very useful for finding opportunities in one place.", "Amisha", "A"],
    ["Useful platform for accessing all you need, jobs and opportunities tailored for you.", "Hannah Forrester", "HF"],
    ["Reminded me of the old school RSS based blogs.", "Praneet", "P"],
    ["Really impressive piece of work. Love the personalisation aspect and how the UI is user friendly and adaptable.", "Remene", "R"]
  ];
  var SEAS = [[-128, -8], [-24, -24], [-150, 22], [-38, 8]];
  var reviewEl = null, reviewIdx = -1;
  function makeReview() {
    reviewEl = document.createElement("figure");
    reviewEl.className = "nightmap__review";
    reviewEl.setAttribute("aria-live", "off");
    root.appendChild(reviewEl);
  }
  function showReview() {
    if (!reviewEl) return;
    reviewIdx = (reviewIdx + 1) % REVIEWS.length;
    var r = REVIEWS[reviewIdx];
    reviewEl.classList.remove("is-up");
    setTimeout(function () {
      reviewEl.innerHTML =
        '<p class="nightmap__stars"><b>4.8</b><span aria-label="4.8 out of 5">★★★★★</span><i>early testers</i></p>' +
        '<blockquote>“' + r[0] + '”</blockquote>' +
        '<figcaption><span class="nightmap__av">' + r[2] + '</span>' + r[1] + ', early tester</figcaption>';
      var cw = reviewEl.offsetWidth || 220, ch = reviewEl.offsetHeight || 90;
      /* the first sea, from this one on, that clears the stop's card and the words */
      var left, top, clear = false;
      for (var n = 0; n < SEAS.length && !clear; n++) {
        var p = project(SEAS[(reviewIdx + n) % SEAS.length][0], SEAS[(reviewIdx + n) % SEAS.length][1]);
        left = Math.max(12, Math.min(W - cw - 12, p.x - cw / 2));
        top = Math.max(12, Math.min(H - ch - 12, p.y - ch / 2));
        clear = !blocked(left, top, cw, ch, cardEl.classList.contains("is-up") ? cardEl : null);
      }
      if (!clear) return;                          /* nowhere free: skip this one */
      reviewEl.style.transform = "translate(" + left + "px," + top + "px)";
      reviewEl.classList.add("is-up");
    }, REDUCED ? 0 : 420);
  }

  /* what a card must never cover: the name, the bio, the legend, the set */
  function blocked(x, y, w, h, extra) {
    var rr = root.getBoundingClientRect();
    var els = [].slice.call(document.querySelectorAll(".hero .title, .hero .bio, .nightmap__legend, .hero-tv, .latest"));
    if (extra) els.push(extra);
    for (var i = 0; i < els.length; i++) {
      var r = els[i].getBoundingClientRect();
      if (!r.width) continue;
      var bx = r.left - rr.left, by = r.top - rr.top;
      if (!(x + w + 10 < bx || x > bx + r.width + 10 || y + h + 10 < by || y > by + r.height + 10)) return true;
    }
    return false;
  }

  /* one at a time, an agent looks up and says where it is watching */
  function agentSays() {
    if (!agentEls.length) return;
    if (sayIdx >= 0) agentEls[sayIdx].el.classList.remove("is-say");
    var n;
    do { n = Math.floor(Math.random() * agentEls.length); } while (n === sayIdx && agentEls.length > 1);
    sayIdx = n;
    agentEls[n].el.classList.add("is-say");
  }

  /* after the opening, the countries come on one by one, out from London */
  var shown = document.documentElement.classList.contains("has-bloom") ? {} : null;
  function reveal() {
    if (!shown || !dots) { shown = null; return; }
    var sx = {}, sy = {}, sn = {}, L = project(-0.13, 51.5), order = [];
    for (var i = 0; i < dots.length; i += 3) { var k = dots[i + 2]; sx[k] = (sx[k] || 0) + ox + (dots[i] + 0.5) * step; sy[k] = (sy[k] || 0) + oy + (dots[i + 1] + 0.5) * step; sn[k] = (sn[k] || 0) + 1; }
    Object.keys(sn).forEach(function (k) { order.push([Math.hypot(sx[k] / sn[k] - L.x, sy[k] / sn[k] - L.y), +k]); });
    order.sort(function (a, b) { return a[0] - b[0]; });
    var at = 0, per = Math.max(1, Math.ceil(order.length / 70));
    var id = setInterval(function () {
      for (var j = 0; j < per && at < order.length; j++) shown[order[at++][1]] = 1;
      paintBase();
      if (at >= order.length) { clearInterval(id); shown = null; paintBase(); }
    }, 55);
  }
  window.addEventListener("r7d:arrived", function () { if (dots) reveal(); else window.__r7dReveal = true; });

  function paintBase() {
    var ctx = base.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var r = Math.max(0.7, step * 0.3);
    for (var i = 0; i < dots.length; i += 3) {
      var c = dots[i], row = dots[i + 1], k = dots[i + 2];
      var x = ox + (c + 0.5) * step, y = oy + (row + 0.5) * step;
      if (shown && !shown[k]) continue;
      var col = tint(countN[k]);
      var hl = k === hoverC;
      if (col && bucket(countN[k]) === 5) {        /* the busiest countries glow */
        ctx.fillStyle = "rgba(190, 92, 255, 0.10)";
        ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 6.2832); ctx.fill();
      }
      if (col) ctx.fillStyle = "rgba(" + (col[0] | 0) + "," + (col[1] | 0) + "," + (col[2] | 0) + "," + (hl ? 1 : col[3]) + ")";
      else ctx.fillStyle = "rgba(" + LAND[0] + "," + LAND[1] + "," + LAND[2] + "," + (hl ? 0.55 : 0.2) + ")";
      ctx.beginPath(); ctx.arc(x, y, hl ? r * 1.15 : r, 0, 6.2832); ctx.fill();
    }
  }

  /* the map as an LED board, country by country: a few countries at a time
     light up whole, each in its own colour, hold, and fade, while the next
     ones come on somewhere else */
  var LED = [[0, 229, 255], [255, 70, 205], [255, 190, 60], [120, 255, 140], [150, 125, 255], [255, 112, 84], [80, 160, 255], [255, 230, 90]];
  var byCountry = [], lit = [], LIT_AT_ONCE = 7, LIT_LIFE = 3200;
  function pickLights() {
    byCountry = [];
    for (var i = 0; i < dots.length; i += 3) (byCountry[dots[i + 2]] || (byCountry[dots[i + 2]] = [])).push(i);
    lit = [];
  }
  function nextCountry(now) {
    var busy = {}, k, tries = 0;
    lit.forEach(function (L) { busy[L.k] = 1; });
    do { k = (Math.random() * byCountry.length) | 0; tries++; }
    while ((!byCountry[k] || busy[k] || (byCountry[k].length < 25 && Math.random() < 0.75)) && tries < 60);
    return { k: k, t0: now, c: LED[(Math.random() * LED.length) | 0] };
  }
  function drawCountries(ctx, now, r) {
    while (lit.length < LIT_AT_ONCE) {             /* the first ones staggered through their cycle */
      var L0 = nextCountry(now);
      L0.t0 = now - lit.length * (LIT_LIFE / LIT_AT_ONCE);
      lit.push(L0);
    }
    for (var n = 0; n < lit.length; n++) {
      var L = lit[n], age = (now - L.t0) / LIT_LIFE;
      if (age < 0) continue;
      if (age >= 1) { lit[n] = nextCountry(now); continue; }
      /* on fast, hold, off slow, with an LED flicker as it comes on */
      var a = age < 0.15 ? age / 0.15 : age < 0.65 ? 1 : 1 - (age - 0.65) / 0.35;
      if (age < 0.15) a *= 0.75 + 0.25 * Math.sin(age * 120);
      var list = byCountry[L.k], c = L.c;
      ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (a * 0.2) + ")";
      for (var j = 0; j < list.length; j++) {
        var i = list[j];
        ctx.beginPath(); ctx.arc(ox + (dots[i] + 0.5) * step, oy + (dots[i + 1] + 0.5) * step, r * 2.4, 0, 6.2832); ctx.fill();
      }
      ctx.fillStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (a * 0.95) + ")";
      for (j = 0; j < list.length; j++) {
        i = list[j];
        ctx.beginPath(); ctx.arc(ox + (dots[i] + 0.5) * step, oy + (dots[i + 1] + 0.5) * step, r, 0, 6.2832); ctx.fill();
      }
    }
  }

  function ring(ctx, p, age) {
    var k = Math.min(1, age / RING_LIFE);
    ctx.save();
    for (var j = 0; j < 2; j++) {
      var kk = (k + j * 0.5) % 1;
      ctx.strokeStyle = "rgba(255, 196, 120," + (0.6 * (1 - kk)) + ")";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 6 + kk * 34, 0, 6.2832); ctx.stroke();
    }
    ctx.fillStyle = "#ffd59a";
    ctx.shadowColor = "rgba(255, 190, 110, 0.9)"; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function frame(t) {
    var ctx = live.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (!REDUCED) {
      var r = Math.max(0.8, step * 0.34);
      ctx.globalCompositeOperation = "lighter";      /* LEDs add light, as on a real board */
      drawCountries(ctx, t, r);
      ctx.globalCompositeOperation = "source-over";
    }
    if (stopIdx >= 0) {
      var s = STOPS[stopIdx], p = project(s.at[0], s.at[1]);
      ring(ctx, p, REDUCED ? RING_LIFE * 0.4 : (t - stopT) % (RING_LIFE * 1.6));
    }
    if (!REDUCED && inView) raf = requestAnimationFrame(frame);
    else raf = null;
  }
  function kick() { if (raf === null) raf = requestAnimationFrame(frame); }

  function showStop() {
    stopIdx = (stopIdx + 1) % STOPS.length;
    stopT = performance.now();
    var s = STOPS[stopIdx], p = project(s.at[0], s.at[1]);
    cardEl.classList.remove("is-up");
    setTimeout(function () {
      cardEl.querySelector(".nightmap__kind").textContent = s.kind;
      cardEl.querySelector(".nightmap__title").textContent = s.title;
      cardEl.querySelector(".nightmap__place").textContent = s.place;
      if (s.img) { picEl.src = "media/places/" + s.img + ".webp?v=182"; picEl.hidden = false; }
      else { picEl.hidden = true; picEl.removeAttribute("src"); }
      /* sit beside the point, on whichever side has room, never off the panel */
      var cw = cardEl.offsetWidth || 240, ch = cardEl.offsetHeight || 96;
      var spots = [[p.x + 40, p.y - ch / 2], [p.x - 40 - cw, p.y - ch / 2], [p.x - cw / 2, p.y - 40 - ch], [p.x - cw / 2, p.y + 40]];
      var left, top, ok = false;
      for (var q = 0; q < spots.length && !ok; q++) {
        left = Math.max(12, Math.min(W - cw - 12, spots[q][0]));
        top = Math.max(12, Math.min(H - ch - 12, spots[q][1]));
        ok = !blocked(left, top, cw, ch);
      }
      if (!ok) return;                             /* no room clear of the words: the ring alone */
      cardEl.style.transform = "translate(" + left + "px," + top + "px)";
      cardEl.classList.add("is-up");
      /* the stop's card has the right of way: a review under it steps aside */
      if (reviewEl && reviewEl.classList.contains("is-up")) {
        var a1 = { x: left, y: top, w: cw, h: ch };
        var m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(reviewEl.style.transform || "");
        if (m) {
          var bx = +m[1], by = +m[2], bw = reviewEl.offsetWidth, bh = reviewEl.offsetHeight;
          if (!(a1.x + a1.w + 12 < bx || a1.x > bx + bw + 12 || a1.y + a1.h + 12 < by || a1.y > by + bh + 12)) showReview();
        }
      }
    }, REDUCED ? 0 : 280);
    kick();
  }

  function onMove(e) {
    if (e.target.closest && e.target.closest(".bio, .title, .hero-tv, .nightmap__legend")) {
      tipEl.classList.remove("is-up");
      if (hoverC !== -1) { hoverC = -1; paintBase(); }
      return;
    }
    var r = root.getBoundingClientRect();
    var col = Math.floor((e.clientX - r.left - ox) / step), row = Math.floor((e.clientY - r.top - oy) / step);
    var k = (col >= 0 && row >= 0 && col < data.cols && row < data.rows) ? grid[row * data.cols + col] - 1 : -1;
    if (k !== hoverC) { hoverC = k; paintBase(); }
    if (k >= 0) {
      var c = data.countries[k];
      tipEl.textContent = c.name + (c.n ? " · " + c.n.toLocaleString("en-GB") + " open on pitute" : "");
      tipEl.style.transform = "translate(" + (e.clientX - r.left + 14) + "px," + (e.clientY - r.top - 34) + "px)";
      tipEl.classList.add("is-up");
    } else tipEl.classList.remove("is-up");
  }

  fetch("media/map-dots.json?v=181").then(function (res) { return res.json(); }).then(function (d) {
    data = d;
    var bin = atob(d.dots), buf = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    dots = new Uint16Array(buf.buffer);
    countN = d.countries.map(function (c) { return c.n; });
    maxN = Math.max.apply(null, countN.concat([1]));
    makeCuts();
    grid = new Uint16Array(d.cols * d.rows);
    for (var j = 0; j < dots.length; j += 3) grid[dots[j + 1] * d.cols + dots[j]] = dots[j + 2] + 1;
    var tot = document.querySelector(".nightmap__total");
    if (tot) tot.textContent = d.total.toLocaleString("en-GB") + " open in " + d.withListings + " countries";
    makeAgents();
    if (window.__r7dReveal) setTimeout(reveal, 50);
    layout(); pickLights(); root.classList.add("is-ready");
    if (!REDUCED) setInterval(function () { if (inView) agentSays(); }, 2600);
    makeReview(); showReview();
    setInterval(function () { if (inView) showReview(); }, 5200);
    showStop(); setInterval(function () { if (inView) showStop(); }, CARD_EVERY);
    var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { layout(); kick(); }, 150); });
    if (window.matchMedia("(hover: hover)").matches) {
      var hero = root.parentElement;               /* the text layer sits over the map, so listen on the hero */
      hero.addEventListener("pointermove", onMove);
      hero.addEventListener("pointerleave", function () { tipEl.classList.remove("is-up"); if (hoverC !== -1) { hoverC = -1; paintBase(); } });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { inView = es[0].isIntersecting; if (inView) kick(); }, { threshold: 0.05 }).observe(root);
    }
  }).catch(function () { root.classList.add("is-failed"); });
})();
