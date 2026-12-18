/* Scroll down: the portrait turns into its pixel matrix and the pixels fall.
   As the page scrolls, numbered matrix cells (same look as the hover: colour wheel,
   brightness from the photo, grey value written on each) appear over the photo while
   the photo fades, then each cell drops, drifts and spins away. Tied to scroll position,
   so scrolling back up puts the face back together. */
(function () {
  var fig = document.querySelector(".who__photo--cut"), img = fig && fig.querySelector("img");
  if (!fig || !img) return;
  var CELL = 18, FALL = 620, DIST = 560;
  var cv = document.createElement("canvas"); cv.className = "who__fall"; cv.setAttribute("aria-hidden", "true");
  fig.appendChild(cv);
  var ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), cells = [], W = 0, H = 0, raf = 0, src = null, sw = 0, sh = 0;
  var reduce = false; // he asked for the motion, so it stays on
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function hsv(h, s, v) {
    var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return "rgb(" + Math.round(f(5) * 255) + "," + Math.round(f(3) * 255) + "," + Math.round(f(1) * 255) + ")";
  }
  function build() {
    if (!src) return;
    var Z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1; // rects are zoomed, CSS px are not
    var r = img.getBoundingClientRect(), f = fig.getBoundingClientRect(); W = r.width / Z; H = r.height / Z;
    cv.style.left = (r.left - f.left) / Z + "px"; cv.style.top = (r.top - f.top) / Z + "px";
    cv.style.width = W + "px"; cv.style.height = (H + FALL) + "px";
    cv.width = Math.round(W * dpr); cv.height = Math.round((H + FALL) * dpr);
    cells = []; var i = 0, cx0 = W / 2, cy0 = H * .45, R = Math.max(W, H) * .6;
    for (var y = 0; y + CELL <= H; y += CELL) for (var x = 0; x + CELL <= W; x += CELL) {
      var x0 = Math.floor(x / W * sw), y0 = Math.floor(y / H * sh), x1 = Math.min(sw, Math.ceil((x + CELL) / W * sw)), y1 = Math.min(sh, Math.ceil((y + CELL) / H * sh));
      var rr = 0, g = 0, b = 0, a = 0, n = 0;
      for (var yy = y0; yy < y1; yy += 3) for (var xx = x0; xx < x1; xx += 3) { var k = (yy * sw + xx) * 4; rr += src[k]; g += src[k + 1]; b += src[k + 2]; a += src[k + 3]; n++; }
      if (!n || a / n < 170) continue;
      rr /= n; g /= n; b /= n; i++;
      var l = (.299 * rr + .587 * g + .114 * b) / 255, dx = x + CELL / 2 - cx0, dy = y + CELL / 2 - cy0;
      var hue = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, sat = Math.min(1, Math.sqrt(dx * dx + dy * dy) / R * 1.4);
      cells.push({ x: x, y: y, v: Math.round(l * 255), l: l, col: hsv(hue, sat, .5 + .5 * l),
        d: .18 + .5 * rnd(i) + .2 * (1 - y / H), sp: .7 + .6 * rnd(i + 9), dx: (rnd(i + 3) - .5) * 90, rot: (rnd(i + 5) - .5) * 2.4 });
    }
    render();
  }
  function progress() {
    var fr = fig.getBoundingClientRect(), start = fr.top + scrollY + fr.height * .45; // only once the photo is half past the top
    return Math.max(0, Math.min(1, (scrollY + 80 - start) / DIST));
  }
  function render() {
    raf = 0; var p = progress(), w = W, h = H + FALL;
    img.style.opacity = String(1 - Math.min(1, Math.max(0, (p - .04) / .18)));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    if (p <= 0) return;
    ctx.font = "700 7.5px ui-monospace, Menlo, Consolas, monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    var appear = Math.min(1, p / .14);
    // the pixels fade out before they reach the meme story below
    var stop = document.querySelector("#education") || document.querySelector(".hstory"), floor = stop ? (stop.getBoundingClientRect().top - img.getBoundingClientRect().top) / (parseFloat(getComputedStyle(document.documentElement).zoom) || 1) - 10 : h;
    for (var j = 0; j < cells.length; j++) {
      var c = cells[j], t = Math.max(0, Math.min(1, (p - c.d) / .32)), e = t * t;
      var a = appear * (1 - t); if (a <= .01) continue;
      var x = c.x + c.dx * e, y = c.y + FALL * c.sp * e, r = c.rot * e;
      a *= Math.max(0, Math.min(1, (floor - y - CELL) / 90)); if (a <= .01) continue;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x + CELL / 2, y + CELL / 2); ctx.rotate(r);
      ctx.fillStyle = "#050507"; ctx.fillRect(-CELL / 2, -CELL / 2, CELL, CELL);
      ctx.fillStyle = c.col; ctx.fillRect(-CELL / 2 + 1, -CELL / 2 + 1, CELL - 2, CELL - 2);
      var dark = c.l > .35;
      ctx.lineWidth = 1.6; ctx.strokeStyle = dark ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.6)"; ctx.strokeText(c.v, 0, .5);
      ctx.fillStyle = dark ? "#000" : "#fff"; ctx.fillText(c.v, 0, .5);
      ctx.restore();
    }
  }
  function ask() { if (!raf) raf = requestAnimationFrame(render); }
  var colour = new Image(); colour.src = "media/me/portrait-cut-wide.webp";
  colour.onload = function () {
    var c = document.createElement("canvas"); sw = c.width = colour.naturalWidth; sh = c.height = colour.naturalHeight;
    var x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(colour, 0, 0); src = x.getImageData(0, 0, sw, sh).data;
    img.complete ? build() : img.addEventListener("load", build);
  };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", function () { build(); });
})();
