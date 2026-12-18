/* Drishyam, rated every 5% of the film by two viewers (MTech thesis, Figure 4.2) */
(function () {
  var box = document.querySelector(".rg"); if (!box) return;
  var P = [5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100];
  var U = [[80,60,70,70,80,80,70,70,80,80,90,80,80,80,90,90,90,90,95,100],
           [30,40,45,50,55,50,55,65,60,70,80,65,70,75,80,85,90,85,95,100]];
  var C = ["#1877F2", "#ff3d00"], W = 380, H = 250, L = 30, R = 18, T = 10, B = 36;
  var x = function (p) { return L + (p - 0) / 100 * (W - L - R); };
  var y = function (v) { return T + (1 - v / 100) * (H - T - B); };
  var NS = "http://www.w3.org/2000/svg", svg = box.querySelector("svg");
  function el(n, a, parent) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; }
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  [0,25,50,75,100].forEach(function (v) {
    el("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "rg__grid" });
    el("text", { x: L - 8, y: y(v) + 4, class: "rg__lab", "text-anchor": "end" }).textContent = v;
  });
  [0,20,40,60,80,100].forEach(function (p) { el("text", { x: x(p), y: H - B + 18, class: "rg__lab", "text-anchor": "middle" }).textContent = p + "%"; });
  el("text", { x: (L + W - R) / 2, y: H - 4, class: "rg__ax", "text-anchor": "middle" }).textContent = "how far into the film";
  function path(vals) { // smooth curve through the points
    var pts = vals.map(function (v, i) { return [x(P[i]), y(v)]; }), d = "M" + pts[0];
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      d += " C" + (p1[0] + (p2[0] - p0[0]) / 6) + "," + (p1[1] + (p2[1] - p0[1]) / 6) + " " + (p2[0] - (p3[0] - p1[0]) / 6) + "," + (p2[1] - (p3[1] - p1[1]) / 6) + " " + p2;
    }
    return d;
  }
  var lines = U.map(function (vals, k) { return el("path", { d: path(vals), class: "rg__line", stroke: C[k] }); });
  var guide = el("line", { y1: T, y2: H - B, class: "rg__guide" });
  var dots = U.map(function (_, k) { return el("circle", { r: 5, fill: C[k], class: "rg__dot" }); });
  var tip = box.querySelector(".rg__tip");
  function show(i) {
    var X = x(P[i]); guide.setAttribute("x1", X); guide.setAttribute("x2", X);
    dots.forEach(function (d, k) { d.setAttribute("cx", X); d.setAttribute("cy", y(U[k][i])); });
    tip.innerHTML = "<b>" + P[i] + "%</b><span style='color:" + C[0] + "'>Viewer 1: " + U[0][i] + "</span><span style='color:" + C[1] + "'>Viewer 2: " + U[1][i] + "</span>";
    box.classList.add("is-on");
  }
  var hovering = false, lens = [];
  svg.addEventListener("pointermove", function (e) {
    hovering = true;
    var r = svg.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, p = (px - L) / (W - L - R) * 100;
    show(Math.max(0, Math.min(P.length - 1, Math.round(p / 5) - 1)));
  });
  svg.addEventListener("pointerleave", function () { hovering = false; scrub(); });
  // scrolling draws the two lines and walks the readout through the film
  lines.forEach(function (l) { var n = l.getTotalLength(); lens.push(n); l.style.strokeDasharray = n; l.style.strokeDashoffset = n; l.style.transition = "none"; });
  function scrub() {
    var r = box.getBoundingClientRect(), vh = innerHeight;
    var p = Math.max(0, Math.min(1, (vh * .9 - r.top) / (vh * .55)));
    lines.forEach(function (l, k) { l.style.strokeDashoffset = lens[k] * (1 - p); });
    if (hovering) return;
    if (p <= 0) { box.classList.remove("is-on"); tip.textContent = "Scroll, or move over the graph, to read each rating"; return; }
    show(Math.max(0, Math.min(P.length - 1, Math.round(p * (P.length - 1)))));
  }
  addEventListener("scroll", function () { requestAnimationFrame(scrub); }, { passive: true });
  addEventListener("resize", scrub); scrub();
})();
