// Mayilpeeli lab: reflectance peaks of the four rings from the feather model (feather_data.js, transfer matrix fit)
(() => {
  const F = window.FEATHER; if (!F) return;
  const sp = document.getElementById("pSpec"), gr = document.getElementById("pGraph"), lab = document.getElementById("pAng");
  if (!sp || !gr) return;
  const RC = ["#1b2a8f", "#0fa3a3", "#b07a2a", "#3f9a3a"];
  const N = F.nang, STEP = F.td_step, AMAX = (N - 1) * STEP;
  const wl2rgb = w => { let r = 0, g = 0, b = 0;
    if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; }
    else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
    const f = w < 420 ? .3 + .7 * (w - 380) / 40 : w > 700 ? .3 + .7 * (780 - w) / 80 : 1;
    return `rgb(${255 * r * f | 0},${255 * g * f | 0},${255 * b * f | 0})`; };
  const at = (arr, a) => { const x = Math.min(N - 1, a / STEP), i = Math.floor(x), t = x - i; return arr[i] + (arr[Math.min(N - 1, i + 1)] - arr[i]) * t; };
  const prep = c => { const d = devicePixelRatio || 1, w = c.width, h = c.height; c.width = w * d; c.height = h * d; c.style.width = w + "px"; c.style.height = h + "px"; const x = c.getContext("2d"); x.scale(d, d); return [x, w, h]; };
  const [sx, SW, SH] = prep(sp), [gx, GW, GH] = prep(gr);
  const L0 = 380, L1 = 720, X = (w, W) => 4 + (w - L0) / (L1 - L0) * (W - 8);
  function spectrum(a) {
    sx.clearRect(0, 0, SW, SH);
    for (let w = L0; w < L1; w += 2) { sx.fillStyle = wl2rgb(w); sx.fillRect(X(w, SW), SH - 8, X(w + 2, SW) - X(w, SW) + .5, 6); }
    sx.strokeStyle = "rgba(0,0,0,.12)"; sx.beginPath(); sx.moveTo(4, SH - 12); sx.lineTo(SW - 4, SH - 12); sx.stroke();
    for (let r = 0; r < 4; r++) {
      const pk = at(F.peak_nm[r], a), R = at(F.peak_R[r], a), hgt = (R / 0.3) * (SH - 22), s = 22;
      sx.beginPath(); for (let w = L0; w <= L1; w += 2) { const y = SH - 12 - hgt * Math.exp(-((w - pk) ** 2) / (2 * s * s)); w === L0 ? sx.moveTo(X(w, SW), y) : sx.lineTo(X(w, SW), y); }
      sx.strokeStyle = RC[r]; sx.lineWidth = 1.6; sx.stroke(); sx.globalAlpha = .1; sx.lineTo(X(L1, SW), SH - 12); sx.lineTo(X(L0, SW), SH - 12); sx.fillStyle = RC[r]; sx.fill(); sx.globalAlpha = 1;
    }
    sx.fillStyle = "#8a8a90"; sx.font = "9px Inter, sans-serif"; sx.fillText("400", X(400, SW) - 7, 9); sx.fillText("550", X(550, SW) - 7, 9); sx.fillText("700 nm", X(700, SW) - 14, 9);
  }
  function graph(a) {
    gx.clearRect(0, 0, GW, GH); const y = nm => 6 + (560 - nm) / (560 - 370) * (GH - 18), x = d => 4 + d / AMAX * (GW - 8);
    gx.strokeStyle = "rgba(0,0,0,.08)"; for (const nm of [400, 450, 500, 550]) { gx.beginPath(); gx.moveTo(4, y(nm)); gx.lineTo(GW - 4, y(nm)); gx.stroke(); }
    for (let r = 0; r < 4; r++) { gx.beginPath(); F.peak_nm[r].forEach((v, i) => { const px = x(i * STEP), py = y(Math.min(560, v)); i ? gx.lineTo(px, py) : gx.moveTo(px, py); }); gx.strokeStyle = RC[r]; gx.lineWidth = 1.5; gx.stroke();
      gx.beginPath(); gx.arc(x(a), y(Math.min(560, at(F.peak_nm[r], a))), 3, 0, 7); gx.fillStyle = RC[r]; gx.fill(); }
    gx.strokeStyle = "rgba(17,17,17,.5)"; gx.setLineDash([2, 3]); gx.beginPath(); gx.moveTo(x(a), 2); gx.lineTo(x(a), GH - 10); gx.stroke(); gx.setLineDash([]);
    gx.fillStyle = "#8a8a90"; gx.font = "9px Inter, sans-serif"; gx.fillText("0°", 4, GH - 1); gx.fillText(AMAX + "°", GW - 22, GH - 1);
  }
  let vis = false; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(sp);
  const t0 = performance.now();
  (function loop(t) { requestAnimationFrame(loop); if (!vis || !sp.offsetParent) return;
    const a = AMAX / 2 * (1 - Math.cos((t - t0) / 8000 * 2 * Math.PI)); spectrum(a); graph(a); if (lab) lab.textContent = Math.round(a) + "°"; dispatchEvent(new CustomEvent("peeliangle", { detail: a })); })(t0);
})();
