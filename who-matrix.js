/* Hover the portrait: the black-and-white photo turns into a round RGB LED panel under
   the mouse. Each cell is one pixel of a glowing matrix on a black board, labelled with its grey
   value (0-255); its colour comes from a colour wheel
   centred on the cursor (hue by angle, white in the middle) and its brightness from the
   photo, so the face still reads through the lights. A small tag beside the cursor gives the pixel's (x,y) and
   RGB values. Cells fade out behind the cursor. */
(function () {
  var fig = document.querySelector(".who__photo--cut"), img = fig && fig.querySelector("img");
  if (!fig || !img || matchMedia("(hover: none)").matches) return;
  var CELL = 18, R = 74, LIFE = 1100, tag = null;
  var cv = document.createElement("canvas"); cv.className = "who__matrix"; cv.setAttribute("aria-hidden", "true");
  fig.appendChild(cv);
  var ctx = cv.getContext("2d"), src = null, sw = 0, sh = 0, cells = new Map(), raf = 0, dpr = Math.min(devicePixelRatio || 1, 2);
  var colour = new Image(); colour.src = "media/me/portrait-cut-wide.webp";
  colour.onload = function () {
    var c = document.createElement("canvas"); sw = c.width = colour.naturalWidth; sh = c.height = colour.naturalHeight;
    var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(colour, 0, 0); src = x.getImageData(0, 0, sw, sh).data;
  };
  // rects come back in zoomed screen pixels; CSS sizes inside the page are not zoomed
  function Z() { return parseFloat(getComputedStyle(document.documentElement).zoom) || 1; }
  function size() {
    var z = Z(), r = img.getBoundingClientRect(), f = fig.getBoundingClientRect();
    cv.style.left = (r.left - f.left) / z + "px"; cv.style.top = (r.top - f.top) / z + "px";
    cv.style.width = r.width / z + "px"; cv.style.height = r.height / z + "px";
    cv.width = Math.round(r.width / z * dpr); cv.height = Math.round(r.height / z * dpr);
  }
  // average the source pixels under one cell
  function sample(cx, cy, w, h) {
    var x0 = Math.floor(cx / w * sw), y0 = Math.floor(cy / h * sh), x1 = Math.min(sw, Math.ceil((cx + CELL) / w * sw)), y1 = Math.min(sh, Math.ceil((cy + CELL) / h * sh));
    var r = 0, g = 0, b = 0, a = 0, n = 0;
    for (var y = y0; y < y1; y += 2) for (var x = x0; x < x1; x += 2) { var i = (y * sw + x) * 4; r += src[i]; g += src[i + 1]; b += src[i + 2]; a += src[i + 3]; n++; }
    return n ? [r / n, g / n, b / n, a / n] : [0, 0, 0, 0];
  }
  var mouse = { x: -999, y: -999 };
  function hsv(h, sat, v) {
    var f = function (n) { var k = (n + h / 60) % 6; return v - v * sat * Math.max(0, Math.min(k, 4 - k, 1)); };
    return "rgb(" + Math.round(f(5) * 255) + "," + Math.round(f(3) * 255) + "," + Math.round(f(1) * 255) + ")";
  }
  function wheel(c) {
    var dx = c.x + CELL / 2 - mouse.x, dy = c.y + CELL / 2 - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
    var hue = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, sat = Math.min(1, d / R * 1.25);
    return hsv(hue, sat, .55 + .45 * c.l);
  }
  function led(p) {
    var mx = Math.max(p[0], p[1], p[2], 1), mn = Math.min(p[0], p[1], p[2]), k = 255 / mx;
    var r = p[0] * k, g = p[1] * k, b = p[2] * k, avg = (r + g + b) / 3, s = mx - mn < 18 ? 1 : 2.2;
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(avg + (v - avg) * s))); };
    return "rgb(" + f(r) + "," + f(g) + "," + f(b) + ")";
  }
  function draw() {
    var now = performance.now(), w = cv.width / dpr, h = cv.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = .5; ctx.font = "700 7.5px ui-monospace, Menlo, Consolas, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    cells.forEach(function (c, k) {
      var t = 1 - (now - c.t) / LIFE; if (t <= 0) { cells.delete(k); return; }
      ctx.globalAlpha = Math.min(1, t * 1.5) * (.35 + .65 * c.f);
      // one pixel = one glowing matrix cell in the wheel colour, with its value written on it
      var col = wheel(c);
      ctx.shadowBlur = 0; ctx.fillStyle = "#050507"; ctx.fillRect(c.x, c.y, CELL, CELL);
      ctx.shadowColor = col; ctx.shadowBlur = CELL * .7; ctx.fillStyle = col;
      ctx.fillRect(c.x + 1, c.y + 1, CELL - 2, CELL - 2);
      // number always readable: dark on bright cells, white on dim ones, with a thin outline
      ctx.shadowBlur = 0; var dark = c.l > .35;
      ctx.lineWidth = 1.6; ctx.strokeStyle = dark ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.6)";
      ctx.strokeText(c.v, c.x + CELL / 2, c.y + CELL / 2 + .5);
      ctx.fillStyle = dark ? "#000" : "#fff"; ctx.fillText(c.v, c.x + CELL / 2, c.y + CELL / 2 + .5);
      ctx.lineWidth = .5;
    });
    ctx.globalAlpha = 1;
    if (tag && now - tag.t < LIFE) {
      var a = 1 - (now - tag.t) / LIFE; ctx.globalAlpha = Math.min(1, a * 2);
      ctx.font = "500 9px ui-monospace, Menlo, Consolas, monospace"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      var txt = "(" + tag.px + "," + tag.py + ")  R" + tag.r + " G" + tag.g + " B" + tag.b, tw = ctx.measureText(txt).width;
      var tx = Math.min(w - tw - 10, tag.x + 16), ty = Math.max(14, tag.y - 14);
      ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.fillRect(tx - 4, ty - 10, tw + 8, 14);
      ctx.strokeStyle = "#000"; ctx.lineWidth = .6; ctx.strokeRect(tx - 4 + .3, ty - 10 + .3, tw + 7.4, 13.4);
      ctx.fillStyle = "#111"; ctx.fillText(txt, tx, ty);
      ctx.globalAlpha = 1;
    }
    raf = cells.size || (tag && now - tag.t < LIFE) ? requestAnimationFrame(draw) : 0;
  }
  fig.addEventListener("pointermove", function (e) {
    if (!src) return;
    var z = Z(), b = cv.getBoundingClientRect(), r = { width: b.width / z, height: b.height / z }, mx = (e.clientX - b.left) / z, my = (e.clientY - b.top) / z, now = performance.now();
    mouse.x = mx; mouse.y = my;
    for (var gy = Math.floor((my - R) / CELL) * CELL; gy <= my + R; gy += CELL)
      for (var gx = Math.floor((mx - R) / CELL) * CELL; gx <= mx + R; gx += CELL) {
        var dx = gx + CELL / 2 - mx, dy = gy + CELL / 2 - my, d2 = dx * dx + dy * dy; if (d2 > R * R) continue;
        if (gx < 0 || gy < 0 || gx + CELL > r.width || gy + CELL > r.height) continue;
        var f = 1 - Math.sqrt(d2) / R, k = gx + "," + gy, old = cells.get(k);
        if (old) { old.t = now; old.f = Math.max(old.f, f); continue; }
        var p = sample(gx, gy, r.width, r.height); if (p[3] < 160) continue;
        var m = (p[0] + p[1] + p[2]) / 3, s = 1.35, cl = function (v) { return Math.max(0, Math.min(255, Math.round(m + (v - m) * s))); };
        cells.set(k, { x: gx, y: gy, t: now, f: f, col: led(p), v: Math.round(.299 * p[0] + .587 * p[1] + .114 * p[2]), l: (.299 * p[0] + .587 * p[1] + .114 * p[2]) / 255 });
      }
    var cp = sample(Math.max(0, mx - CELL / 2), Math.max(0, my - CELL / 2), r.width, r.height);
    if (cp[3] > 160) tag = { x: mx, y: my, t: now, px: Math.round(mx / r.width * sw), py: Math.round(my / r.height * sh), r: Math.round(cp[0]), g: Math.round(cp[1]), b: Math.round(cp[2]) };
    if (!raf) raf = requestAnimationFrame(draw);
  });
  addEventListener("resize", size); img.complete ? size() : img.addEventListener("load", size); size();
})();
