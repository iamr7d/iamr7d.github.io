/* First load. The page stays blank except the portrait area, which starts empty and fills
   from the bottom with a matrix of numbered pixel cells (grey value written on each, colour
   from a moving gradient, brightness from the photo). The growing edge glitches, and a small
   "% + status" tag rides up with it. At 100% the cells resolve into the real photo, the photo
   goes static, and the rest of the page (header, greeting, text, buttons) comes in.
   Skipped when the page opens on another section (a #hash or already scrolled). */
(function () {
  var root = document.documentElement, who = document.querySelector(".who"),
      fig = document.querySelector(".who__photo--cut"), img = fig && fig.querySelector("img");
  function play() {
    root.classList.remove("js-intro", "intro-run"); root.classList.add("intro-after");
    if (who) who.classList.add("intro-play");
  }
  function wrapText() {
    var hi = document.querySelector(".who__hi");
    if (hi) {
      hi.setAttribute("aria-label", hi.textContent.replace(/\s+/g, " ").trim());
      var n = 0;
      hi.querySelectorAll("span").forEach(function (s) {
        var t = s.textContent; s.textContent = ""; s.setAttribute("aria-hidden", "true");
        for (var k = 0; k < t.length; k++) {
          var c = document.createElement("x-c"); c.textContent = t[k]; c.style.setProperty("--i", n++); s.appendChild(c);
        }
      });
    }
    var lead = document.querySelector(".who__lead");
    if (lead) {
      var words = lead.textContent.trim().split(/\s+/); lead.textContent = "";
      words.forEach(function (w, i) {
        var e = document.createElement("x-w"); e.textContent = w; e.style.setProperty("--i", i);
        lead.appendChild(e); lead.appendChild(document.createTextNode(" "));
      });
    }
    document.querySelectorAll(".who__facts li").forEach(function (li, i) { li.style.setProperty("--i", i); });
    document.querySelectorAll(".who__links a").forEach(function (a, i) { a.style.setProperty("--i", i); });
  }
  wrapText();
  if (!who || !fig || !img || (location.hash && location.hash !== "#about") || scrollY > 200) { play(); return; }
  root.classList.add("intro-run");

  var FILL = 3400, RESOLVE = 750, CELL = 13, t0 = 0, W = 0, H = 0, cols = 0, rows = 0, grey = null, alpha = null;
  var dpr = Math.min(devicePixelRatio || 1, 2);
  var cv = document.createElement("canvas"); cv.className = "who__intro"; cv.setAttribute("aria-hidden", "true");
  var hud = document.createElement("div"); hud.className = "who__load"; hud.setAttribute("role", "status");
  hud.innerHTML = "<b>0%</b><span>loading frames</span>";
  fig.appendChild(cv);
  var num = hud.querySelector("b"), lab = hud.querySelector("span"), ctx = cv.getContext("2d"), offY = 0;

  function Z() { return parseFloat(getComputedStyle(root).zoom) || 1; }
  function size() {
    var z = Z(), r = img.getBoundingClientRect(), f = fig.getBoundingClientRect();
    W = r.width / z; H = r.height / z; offY = (r.top - f.top) / z;
    cv.style.left = (r.left - f.left) / z + "px"; cv.style.top = offY + "px";
    cv.style.width = W + "px"; cv.style.height = H + "px";
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / CELL); rows = Math.ceil(H / CELL);
    var c = document.createElement("canvas"); c.width = cols; c.height = rows;
    var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0, cols, rows);
    var d = x.getImageData(0, 0, cols, rows).data; grey = new Uint8Array(cols * rows); alpha = new Uint8Array(cols * rows);
    for (var i = 0; i < cols * rows; i++) { grey[i] = Math.round(d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11); alpha[i] = d[i * 4 + 3]; }
  }
  // uneven progress with short stalls, like a real load
  var K = [[0, 0], [.14, .12], [.24, .15], [.48, .5], [.6, .53], [.85, .93], [1, 1]];
  function prog(u) {
    for (var i = 1; i < K.length; i++) if (u <= K[i][0]) { var a = K[i - 1], b = K[i]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); }
    return 1;
  }
  function hsv(h, s, v) {
    var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return "rgb(" + Math.round(f(5) * 255) + "," + Math.round(f(3) * 255) + "," + Math.round(f(1) * 255) + ")";
  }
  function cells(fromRow, time, jitterRows) {
    ctx.font = "600 5.5px ui-monospace, Menlo, Consolas, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    for (var r = Math.max(0, fromRow); r < rows; r++) {
      var dx = jitterRows && jitterRows[r] ? jitterRows[r] : 0;
      for (var c = 0; c < cols; c++) {
        var i = r * cols + c; if (alpha[i] < 90) continue;
        var g = grey[i], v = .18 + .82 * g / 255;
        var h = (time * .06 + c * 6 + r * 4) % 360;
        var x = c * CELL + dx, y = r * CELL;
        ctx.fillStyle = hsv(h, .85, v); ctx.fillRect(x + .6, y + .6, CELL - 1.2, CELL - 1.2);
        ctx.fillStyle = v > .62 ? "rgba(0,0,0,.7)" : "rgba(255,255,255,.85)";
        ctx.fillText(g, x + CELL / 2, y + CELL / 2 + .3);
      }
    }
  }
  function frame(now) {
    if (!t0) t0 = now;
    var el = now - t0, u = Math.min(1, el / FILL), p = prog(u), edge = H * (1 - p), edgeRow = Math.floor(edge / CELL);
    ctx.clearRect(0, 0, W, H);
    if (u < 1) {
      var jit = {};                                                                    // a few rows torn sideways near the edge
      for (var k = 0; k < 4; k++) jit[edgeRow + Math.floor(Math.random() * 5)] = (Math.random() - .5) * 34;
      if (Math.random() < .05) for (var j = edgeRow; j < rows; j += 3) jit[j] = (Math.random() - .5) * 8; // odd jolt
      cells(edgeRow, el, jit);
      for (var s = 0; s < 14; s++) {                                                   // stray cells flicker above the edge
        var rr = edgeRow - 1 - Math.floor(Math.random() * 6), cc = Math.floor(Math.random() * cols), ii = rr * cols + cc;
        if (rr < 0 || alpha[ii] < 90) continue;
        ctx.fillStyle = Math.random() < .5 ? "#ff3d00" : hsv((el * .06 + cc * 6) % 360, .85, .9);
        ctx.fillRect(cc * CELL + (Math.random() - .5) * 20, rr * CELL, CELL - 1.2, CELL - 1.2);
      }
      var pc = Math.round(p * 100);
      num.textContent = pc + "%";
      lab.textContent = pc < 25 ? "loading frames" : pc < 52 ? "finding faces" : pc < 80 ? "reading pixels" : "predicting gaze";
      requestAnimationFrame(frame); return;
    }
    var v = Math.min(1, (el - FILL) / RESOLVE);                                        // cells resolve into the photo
    cells(0, el, Math.random() < .25 ? (function () { var o = {}; o[Math.floor(Math.random() * rows)] = (Math.random() - .5) * 20; return o; })() : null);
    ctx.globalAlpha = v; ctx.drawImage(img, 0, 0, W, H); ctx.globalAlpha = 1;
    num.textContent = "100%"; lab.textContent = "ready";
    if (v < 1) { requestAnimationFrame(frame); return; }
    ctx.clearRect(0, 0, W, H); ctx.drawImage(img, 0, 0, W, H);                         // static, clean
    setTimeout(function () {
      img.style.opacity = "";
      fig.style.transition = "translate .9s cubic-bezier(.65,0,.25,1)"; fig.style.translate = "";   // glide back to its place
      setTimeout(function () { fig.style.transition = ""; play(); requestAnimationFrame(function () { cv.remove(); }); }, 900);
      
    }, 250);
  }
  function centre() {                                                                  // portrait sits in the middle of the screen while it loads
    var z = Z(), f = fig.getBoundingClientRect();
    fig.style.translate = ((innerWidth / 2 - (f.left + f.width / 2)) / z) + "px " + ((innerHeight / 2 - (f.top + f.height / 2)) / z) + "px";
  }
  function start() { centre(); size(); img.style.opacity = "0"; requestAnimationFrame(frame); }
  if (img.complete && img.naturalWidth) start();
  else { img.addEventListener("load", start, { once: true }); img.addEventListener("error", play, { once: true }); }
})();
