/* A small live copy of Kannadi's water, for the home page: the same damped wave equation, the same rain
   (R2 low discrepancy positions, no random numbers), the same overhead-light camera on a 64 x 64 grid, and the
   same randomness check (largest lag correlation, chance line 0.052). Constants copied from kannadi/live/index.html. */
(() => {
  const N = 640, C2 = 0.25, DAMP = 0.9993, G = 64, S = N / G, CH = 0.052;
  let u = new Float32Array(N * N), up = new Float32Array(N * N), un = new Float32Array(N * N);
  const A1 = 1 / 1.32471795724474602596, A2 = A1 * A1;
  let k = 0, step = 0, spf = 4, run = true;
  function drop(cx, cy, amp) { const s = 4, w = 13, kk = amp * 2.5 / s;
    for (let y = Math.max(1, cy - w | 0); y <= Math.min(N - 2, cy + w | 0); y++) for (let x = Math.max(1, cx - w | 0); x <= Math.min(N - 2, cx + w | 0); x++)
      u[y * N + x] -= kk * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s)); }
  function rain() { k++; if (k % 3 === 0) dispatchEvent(new Event("kannadirain")); drop(((0.5 + k * A1) % 1) * (N - 40) + 20, ((0.5 + k * A2) % 1) * (N - 40) + 20, 0.7); }
  function wave() { for (let y = 1; y < N - 1; y++) { const r = y * N; for (let i = r + 1; i < r + N - 1; i++)
      un[i] = (2 * u[i] - up[i] + C2 * (u[i - 1] + u[i + 1] + u[i - N] + u[i + N] - 4 * u[i])) * DAMP; }
    const t = up; up = u; u = un; un = t; }
  function lumAt(i, j) { const x = i * S + S / 2, y = j * S + S / 2, K = 7;
    const gx = (u[y * N + x + 1] - u[y * N + x - 1]) * K, gy = (u[(y + 1) * N + x] - u[(y - 1) * N + x]) * K;
    const nz = 1 / Math.sqrt(1 + gx * gx + gy * gy); let s = nz; for (let q = 0; q < 6; q++) s *= s; const f = 1 - nz;
    return 0.2126 * Math.min(255, 6 + 22 * nz + 60 * f + 235 * s) + 0.7152 * Math.min(255, 16 + 46 * nz + 90 * f + 238 * s) + 0.0722 * Math.min(255, 22 + 58 * nz + 110 * f + 232 * s); }
  function rankZ(v) { const idx = Array.from(v.keys()).sort((p, q) => v[p] - v[q]), z = new Float32Array(v.length);
    for (let a = 0; a < idx.length; a++) { const p = (a + 0.5) / idx.length; z[idx[a]] = Math.SQRT2 * erfinv(2 * p - 1); } return z; }
  function erfinv(x) { const w = -Math.log((1 - x) * (1 + x)); let p;
    if (w < 5) { const t = w - 2.5; p = 2.81022636e-08; for (const c of [3.43273939e-07, -3.5233877e-06, -4.39150654e-06, 0.00021858087, -0.00125372503, -0.00417768164, 0.246640727, 1.50140941]) p = c + p * t; }
    else { const t = Math.sqrt(w) - 3; p = -0.000200214257; for (const c of [0.000100950558, 0.00134934322, -0.00367342844, 0.00573950773, -0.0076224613, 0.00943887047, 1.00167406, 2.83297682]) p = c + p * t; }
    return p * x; }
  function lagMax(z) { let m = 0; for (let s = 1; s <= 8; s++) { let sx = 0, sy = 0, n = 0;
      for (let y = 0; y + s < G; y++) for (let x = 0; x < G; x++) { sy += z[y * G + x] * z[(y + s) * G + x]; sx += z[x * G + y] * z[x * G + y + s]; n++; }
      m = Math.max(m, Math.abs(sx / n), Math.abs(sy / n)); } return m; }

  const $ = id => document.getElementById(id);
  const wc = $("labWater"), cc = $("labCam"), gc = $("labGraph"); if (!wc || !cc || !gc) return;
  const wx = wc.getContext("2d"), cx = cc.getContext("2d"), gx = gc.getContext("2d");
  const WI = wx.createImageData(160, 160), CI = cx.createImageData(160, 160), L160 = new Float32Array(160 * 160), cam = new Float32Array(G * G), hist = [];
  const stepEl = $("labStep"), rhoEl = $("labRho");
  function frame() {
    if (run) {
      for (let s = 0; s < spf; s++) { if (step % 10 === 0) rain(); wave(); step++; }
      for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) { const h = u[(y * 4 + 2) * N + x * 4 + 2], o = (y * 160 + x) * 4, v = Math.max(-1, Math.min(1, h * 4));
        WI.data[o] = 120 + 110 * v; WI.data[o + 1] = 150 + 70 * v; WI.data[o + 2] = 200 + 50 * v; WI.data[o + 3] = 255; }
      wx.putImageData(WI, 0, 0);
      for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) cam[j * G + i] = lumAt(i, j);   // the 64 x 64 numbers the model gets
      // what the camera sees: the same overhead-light shading at 4 px, contrast stretched so the slopes show
      let lo = 1e9, hi = -1e9;
      for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) { const X = 240 + x, Y = 240 + y;
        const gxs = (u[Y * N + X + 1] - u[Y * N + X - 1]) * 7, gys = (u[(Y + 1) * N + X] - u[(Y - 1) * N + X]) * 7, l = 1 - 1 / Math.sqrt(1 + gxs * gxs + gys * gys);
        L160[y * 160 + x] = l; if (l < lo) lo = l; if (l > hi) hi = l; }
      const sc = 1 / Math.max(1e-6, hi - lo);
      for (let q = 0; q < 160 * 160; q++) { const v = Math.pow((L160[q] - lo) * sc, 0.6), o = q * 4;
        CI.data[o] = 20 + 225 * v; CI.data[o + 1] = 24 + 205 * v; CI.data[o + 2] = 34 + 170 * v; CI.data[o + 3] = 255; }
      cx.putImageData(CI, 0, 0);
      if (step % 24 === 0) { const r = lagMax(rankZ(cam)); hist.push(r); if (hist.length > 150) hist.shift(); rhoEl.textContent = r.toFixed(3) + (r <= CH ? " · random" : " · mixing"); draw(); }
      stepEl.textContent = step.toLocaleString("en-GB");
    }
    requestAnimationFrame(frame);
  }
  function draw() { const W = gc.width, H = gc.height, top = 0.2, y = v => H - 4 - (Math.min(v, top) / top) * (H - 8);
    gx.clearRect(0, 0, W, H); gx.fillStyle = "rgba(24,201,120,.14)"; gx.fillRect(0, y(CH), W, H - y(CH));
    gx.strokeStyle = "rgba(24,160,100,.7)"; gx.setLineDash([3, 3]); gx.beginPath(); gx.moveTo(0, y(CH)); gx.lineTo(W, y(CH)); gx.stroke(); gx.setLineDash([]);
    gx.strokeStyle = "#6a2bff"; gx.lineWidth = 1.5; gx.beginPath(); hist.forEach((v, i) => { const X = W - (hist.length - 1 - i) * (W / 149); i ? gx.lineTo(X, y(v)) : gx.moveTo(X, y(v)); }); gx.stroke(); }
  new IntersectionObserver(e => { run = e[0].isIntersecting; }).observe(wc);
  wc.addEventListener("pointerdown", e => { const r = wc.getBoundingClientRect(); drop((e.clientX - r.left) / r.width * N, (e.clientY - r.top) / r.height * N, 2); });
  requestAnimationFrame(frame);
})();
