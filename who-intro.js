/* First load: the portrait fills in from the bottom with a glitchy scan edge while a
   loading counter runs 0 -> 100%. Then the photo goes static and the greeting, lead line,
   facts and buttons animate in one after another, so nobody misses them.
   Skipped when the page opens on another section (a #hash or already scrolled). */
(function () {
  var root = document.documentElement, who = document.querySelector(".who"),
      fig = document.querySelector(".who__photo--cut"), img = fig && fig.querySelector("img");
  function play() {
    root.classList.remove("js-intro");
    if (who) who.classList.add("intro-play");
  }
  function wrapText() {
    var hi = document.querySelector(".who__hi");
    if (hi) {
      hi.setAttribute("aria-label", hi.textContent.replace(/\s+/g, " ").trim());
      var n = 0;
      hi.querySelectorAll("span").forEach(function (s) {
        var t = s.textContent; s.textContent = "";
        s.setAttribute("aria-hidden", "true");
        for (var k = 0; k < t.length; k++) {
          var c = document.createElement("x-c"); c.textContent = t[k];
          c.style.setProperty("--i", n++); s.appendChild(c);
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
  if (!who || !fig || !img || (location.hash && location.hash !== "#top") || scrollY > 200) { play(); return; }

  var DUR = 2600, t0 = 0, raf = 0, W = 0, H = 0, tint = null;
  var dpr = Math.min(devicePixelRatio || 1, 2);
  var cv = document.createElement("canvas"); cv.className = "who__intro"; cv.setAttribute("aria-hidden", "true");
  var hud = document.createElement("div"); hud.className = "who__load"; hud.setAttribute("role", "status");
  hud.innerHTML = '<b>0%</b><span>Loading frames</span><i><s></s></i>';
  fig.appendChild(cv); fig.appendChild(hud);
  var num = hud.querySelector("b"), lab = hud.querySelector("span"), bar = hud.querySelector("s");
  var ctx = cv.getContext("2d");

  function Z() { return parseFloat(getComputedStyle(root).zoom) || 1; }
  function size() {
    var z = Z(), r = img.getBoundingClientRect(), f = fig.getBoundingClientRect();
    W = r.width / z; H = r.height / z;
    cv.style.left = (r.left - f.left) / z + "px"; cv.style.top = (r.top - f.top) / z + "px";
    cv.style.width = W + "px"; cv.style.height = H + "px";
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tint = document.createElement("canvas"); tint.width = cv.width; tint.height = cv.height;
    var t = tint.getContext("2d"); t.drawImage(img, 0, 0, tint.width, tint.height);
    t.globalCompositeOperation = "source-in"; t.fillStyle = "#ff3d00"; t.fillRect(0, 0, tint.width, tint.height);
  }
  // uneven progress with short stalls, like a real load
  var K = [[0, 0], [.16, .2], [.27, .24], [.5, .58], [.62, .62], [.86, .95], [1, 1]];
  function prog(u) {
    for (var i = 1; i < K.length; i++) if (u <= K[i][0]) {
      var a = K[i - 1], b = K[i], s = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * s;
    }
    return 1;
  }
  function slice(src, y, h, dx) {
    if (h <= 0 || y < 0 || y + h > H) return;
    if (src === img) ctx.drawImage(img, 0, y * img.naturalHeight / H, img.naturalWidth, h * img.naturalHeight / H, dx, y, W, h);
    else ctx.drawImage(tint, 0, y * dpr, tint.width, h * dpr, dx, y, W, h);
  }
  function frame(now) {
    if (!t0) t0 = now;
    var u = Math.min(1, (now - t0) / DUR), p = prog(u), edge = H * (1 - p);
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = .07; ctx.drawImage(img, 0, 0, W, H); ctx.globalAlpha = 1;       // faint ghost of what is coming
    ctx.save(); ctx.beginPath(); ctx.rect(0, edge, W, H - edge); ctx.clip();
    var jolt = Math.random() < .06 ? (Math.random() - .5) * 10 : 0;                    // the odd full-frame jolt
    ctx.drawImage(img, jolt, 0, W, H); ctx.restore();
    if (p < 1) {
      for (var k = 0; k < 12; k++) {                                                  // torn slices around the edge
        var y = edge - Math.random() * 80 + 18, h = 2 + Math.random() * 11;
        slice(Math.random() < .45 ? tint : img, y, h, (Math.random() - .5) * 46);
      }
      slice(tint, Math.max(0, edge - 2), 3, (Math.random() - .5) * 6);               // the scan line itself
    }
    var pc = Math.round(p * 100);
    num.textContent = pc + "%"; bar.style.width = pc + "%";
    lab.textContent = pc < 30 ? "Loading frames" : pc < 62 ? "Finding faces" : pc < 100 ? "Predicting gaze" : "Ready";
    if (u < 1) { raf = requestAnimationFrame(frame); return; }
    ctx.clearRect(0, 0, W, H); ctx.drawImage(img, 0, 0, W, H);                       // static, clean
    setTimeout(function () {
      img.style.opacity = ""; cv.remove(); hud.classList.add("is-done");
      play();
      setTimeout(function () { hud.remove(); }, 900);
    }, 280);
  }
  function start() {
    size();
    img.style.opacity = "0"; root.classList.add("intro-run");
    raf = requestAnimationFrame(frame);
  }
  if (img.complete && img.naturalWidth) start();
  else { img.addEventListener("load", start, { once: true }); img.addEventListener("error", play, { once: true }); }
})();
