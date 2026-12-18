/* A ball of yarn at the start of the story; its thread unwinds down the page as you scroll.
   Each chapter is a new colour, tied to the last with a visible knot. */
function yarnThread(ID, getGeom) {
  var COLS = ["#ff3d00", "#1877F2", "#f2b705", "#12a36b", "#8b3dd9", "#e0186c", "#00a6c8", "#ff8a00", "#5b6cff", "#ff3d00"];
  var NS = "http://www.w3.org/2000/svg";
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function shade(hex, f) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    var m = function (c) { return Math.round(f < 0 ? c * (1 + f) : c + (255 - c) * f); }; return "rgb(" + m(r) + "," + m(g) + "," + m(b) + ")"; }
  var svg = el("svg", { class: "yarn", "aria-hidden": "true" }); document.body.appendChild(svg);
  var defs = el("defs", {}, svg);
  var clip = el("clipPath", { id: "yarnClip" + ID }, defs), clipRect = el("rect", { x: 0, y: 0, width: 99999, height: 0 }, clip);
  var f = el("filter", { id: "yarnShadow" + ID, x: "-20%", y: "-20%", width: "140%", height: "140%" }, defs);
  el("feDropShadow", { dx: 1.5, dy: 2.5, stdDeviation: 1.6, "flood-color": "#000", "flood-opacity": .28 }, f);
  var g0 = el("radialGradient", { id: "yarnBall" + ID, cx: "38%", cy: "32%", r: "75%" }, defs);
  el("stop", { offset: "0", "stop-color": shade(COLS[0], .35) }, g0); el("stop", { offset: ".6", "stop-color": COLS[0] }, g0); el("stop", { offset: "1", "stop-color": shade(COLS[0], -.35) }, g0);
  var stops = g0.querySelectorAll("stop");
  var bc = el("clipPath", { id: "yarnBallClip" + ID }, defs); var bcC = el("circle", { r: 34 }, bc);
  var lines = el("g", { "clip-path": "url(#yarnClip" + ID + ")", filter: "url(#yarnShadow" + ID + ")" }, svg);
  var knots = el("g", { "clip-path": "url(#yarnClip" + ID + ")", filter: "url(#yarnShadow" + ID + ")" }, svg);
  var ball = el("g", { filter: "url(#yarnShadow" + ID + ")" }, svg);
  var dangle = el("path", { d: "M0,0 C1,22 -5,38 7,50 C15,58 26,54 30,46", stroke: COLS[0], "stroke-width": 6, fill: "none", "stroke-linecap": "round" }, ball);
  var spin = el("g", {}, ball);
  el("circle", { r: 34, fill: "url(#yarnBall" + ID + ")" }, spin);
  var wraps = el("g", { "clip-path": "url(#yarnBallClip" + ID + ")", fill: "none" }, spin);
  for (var i = 0; i < 16; i++) {
    var a = i * 23 % 180, rx = 34 - (i % 4) * 3, ry = 9 + (i * 7 % 22);
    el("ellipse", { rx: rx, ry: ry, transform: "rotate(" + a + ")", stroke: COLS[i % 9], "stroke-width": 3, opacity: .9 }, wraps);
  }
  var X, segs = [], xFn, bnds = [], lastSeg = -1;
  function smooth(pts) {
    var d = "M" + pts[0];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + "," + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + " " + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + "," + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + " " + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    return d;
  }
  function strand(d, c) {
    el("path", { d: d, stroke: c, "stroke-width": 7, fill: "none", "stroke-linecap": "round" }, lines);
    el("path", { d: d, stroke: shade(c, -.38), "stroke-width": 7, fill: "none", "stroke-dasharray": "1.4 3.6", opacity: .55 }, lines);
    el("path", { d: d, stroke: "#fff", "stroke-width": 1.4, fill: "none", opacity: .35, transform: "translate(-1.6,0)" }, lines);
  }
  function knot(x, y, a, b) {
    var k0 = el("g", { transform: "translate(" + x + "," + y + ")" }, knots), k = el("g", { class: "yarn-knot" }, k0); k.dataset.y = y;
    el("path", { d: "M0,0 q15,-3 24,-15", stroke: a, "stroke-width": 4.5, fill: "none", "stroke-linecap": "round" }, k);
    el("path", { d: "M0,0 q17,7 21,20", stroke: b, "stroke-width": 4.5, fill: "none", "stroke-linecap": "round" }, k);
    el("ellipse", { rx: 10, ry: 8, fill: a }, k);
    el("ellipse", { rx: 10, ry: 8, fill: "none", stroke: shade(a, -.38), "stroke-width": 3, "stroke-dasharray": "1.4 3", opacity: .6 }, k);
    el("path", { d: "M-9,-4 C-3,6 4,6 9,-4", stroke: b, "stroke-width": 4.5, fill: "none", "stroke-linecap": "round" }, k);
    el("path", { d: "M-8,3 C-2,-6 3,-6 8,4", stroke: shade(b, -.2), "stroke-width": 3.5, fill: "none", "stroke-linecap": "round" }, k);
  }
  function layout() {
    var docH = document.documentElement.scrollHeight, W = document.documentElement.clientWidth;
    svg.setAttribute("width", W); svg.setAttribute("height", docH); svg.style.height = docH + "px";
    while (lines.firstChild) lines.removeChild(lines.firstChild);
    while (knots.firstChild) knots.removeChild(knots.firstChild);
    var G = getGeom(); svg.style.display = G ? "" : "none"; if (!G) return;
    var xA = G.xA, xB = G.xB, bx = G.bx, by = G.by, bounds = G.bounds;
    ball.setAttribute("transform", "translate(" + bx + "," + by + ")");
    segs = [];
    var xAt = function (y) { var t = Math.min(1, Math.max(0, (y - (bounds[1] - 160)) / 160)); var base = xA + (xB - xA) * (t * t * (3 - 2 * t)); return base + Math.sin(y / 150) * 7 + Math.sin(y / 53) * 2; };
    for (var s = 0; s < bounds.length - 1; s++) {
      var y0 = bounds[s], y1 = bounds[s + 1], pts = [];
      if (s === 0) pts.push([bx + 6, y0 - 4]);
      for (var y = y0; y < y1; y += 40) pts.push([xAt(y), y]);
      pts.push([xAt(y1), y1]);
      strand(smooth(pts), COLS[s % COLS.length]);
      segs.push(y1);
    }
    var ex = xAt(bounds[bounds.length - 1]), ey = bounds[bounds.length - 1], lc = COLS[(bounds.length - 2) % COLS.length];
    svg.dataset.xs = JSON.stringify(bounds.map(function (y) { return [y, xAt(y)]; }));
    for (var s2 = 1; s2 < bounds.length - 1; s2++) knot(xAt(bounds[s2]), bounds[s2], COLS[(s2 - 1) % COLS.length], COLS[s2 % COLS.length]);
    svg.dataset.by = by; svg.dataset.end = bounds[bounds.length - 1]; svg.dataset.bx = bx; xFn = xAt; bnds = bounds;
    tick();
  }
  function tick() {
    var by = +svg.dataset.by, end = +svg.dataset.end, reach = scrollY + innerHeight * .62;
    clipRect.setAttribute("height", Math.max(0, reach > end ? end + 110 : reach));
    var p = Math.max(0, Math.min(1, (reach - by) / (end - by)));
    var ty = Math.max(by, Math.min(end, reach)), tx = (ty <= by + 30 || !xFn) ? +svg.dataset.bx : xFn(ty);
    ball.setAttribute("transform", "translate(" + tx.toFixed(1) + "," + ty.toFixed(1) + ")");
    ball.style.opacity = reach > end + 60 ? 0 : 1;
    spin.setAttribute("transform", "rotate(" + (p * 2160) + ") scale(" + (1.1 - p * .3) + ")");
    var seg = 0; for (var i = 1; i < bnds.length; i++) if (ty >= bnds[i]) seg = i;
    if (seg !== lastSeg) { lastSeg = seg; var c = COLS[seg % COLS.length];
      stops[0].setAttribute("stop-color", shade(c, .35)); stops[1].setAttribute("stop-color", c); stops[2].setAttribute("stop-color", shade(c, -.35)); dangle.setAttribute("stroke", c); }
    dangle.style.opacity = reach > end ? 0 : 1;
    [].forEach.call(knots.querySelectorAll(".yarn-knot"), function (k) { k.classList.toggle("is-tied", reach > +k.dataset.y + 4); });
  }
  addEventListener("scroll", function () { requestAnimationFrame(tick); }, { passive: true });
  var t; function later() { clearTimeout(t); t = setTimeout(layout, 120); }
  addEventListener("resize", later); addEventListener("load", layout);
  if (window.ResizeObserver) new ResizeObserver(later).observe(document.body);
  layout();
}
/* the story */
(function () {
  var story = document.querySelector(".hstory"), chap = document.querySelector(".hchap");
  if (!story || !chap) return;
  yarnThread("S", function () {
    if (!chap.getBoundingClientRect().height || !story.getBoundingClientRect().height) return null;   /* section hidden on this screen */
    var sy = scrollY, head = story.querySelector(".fbh__t") || story;
    var hr = head.getBoundingClientRect(), row = story.querySelector(".hstory__row") || story;
    var rowL = row.getBoundingClientRect().left, ol = chap.querySelector("ol").getBoundingClientRect();
    var xA = Math.max(30, rowL - 34), xB = Math.max(30, ol.left - 64);
    var bx = Math.max(44, xA + 4), by = hr.top + sy + hr.height / 2;
    var bounds = [by + 30].concat([].filter.call(chap.querySelectorAll(":scope > ol > li"), function (li) { return li.getBoundingClientRect().height > 0; }).map(function (li) { return li.getBoundingClientRect().top + sy + 6; }));
    bounds.push(chap.getBoundingClientRect().bottom + sy - 30);
    return { xA: xA, xB: xB, bx: bx, by: by, bounds: bounds };
  });
})();
/* the projects: one colour per project, knotted between them */
(function () {
  var head = document.querySelector("#projects"), st = [].slice.call(document.querySelectorAll(".stage--cp"));
  if (!head || st.length < 2) return;
  yarnThread("P", function () {
    var sy = scrollY, hr = head.getBoundingClientRect();
    var k = st[0].querySelector(".kinfo") || st[0], kl = k.getBoundingClientRect().left;
    var x = Math.max(22, Math.min(kl - 46, 90));
    var by = hr.top + sy + hr.height / 2;
    var bounds = [by + 30].concat(st.slice(1).map(function (s) { return s.getBoundingClientRect().top + sy; }));
    bounds.push(st[st.length - 1].getBoundingClientRect().bottom + sy - 30);
    return { xA: x, xB: x, bx: Math.max(44, x + 4), by: by, bounds: bounds };
  });
})();
