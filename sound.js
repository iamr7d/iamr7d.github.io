// The two sound buttons on the home page, made like the ones in the pieces: glass, off until pressed, only one plays at a time.
// Kannadi: its own instruments from joy_sound.js (rain, a drone, sparse bells), the rain plinks following the live water here.
// Mayilpeeli: the feather page's FM bell, pitched at the turquoise ring's peak light forty octaves down, rounded to raga Mohanam.
(() => {
  const btns = [...document.querySelectorAll(".gbtn--snd")]; if (!btns.length) return;
  const ICON = on => `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5h4.5L16 7v18l-6.5-5.5H5z"/>` +
    (on ? `<path d="M20.5 11.5c1.6 1.3 2.4 2.8 2.4 4.5s-.8 3.2-2.4 4.5"/><path d="M23.8 8.4c2.6 2.2 3.9 4.7 3.9 7.6s-1.3 5.4-3.9 7.6"/>` : `<path d="M21 12l7 8M28 12l-7 8"/>`) + `</svg>`;
  let AC = null, playing = null;
  const FILES = new Map(); btns.forEach(b => { if (b.dataset.src) { const a = new Audio(); a.preload = "none"; a.src = b.dataset.src; a.loop = true; a.volume = .8; FILES.set(b.dataset.w, a); } });
  const ac = () => AC || (AC = new (window.AudioContext || window.webkitAudioContext)());

  // Kannadi
  let K = null, kTimer = null;
  const kTick = () => { if (playing === "kannadi") K.bell(AC.currentTime); kTimer = setTimeout(kTick, K.nextBellGap() * 1000); };
  addEventListener("kannadirain", () => { if (playing === "kannadi" && K) K.rain(AC.currentTime); });

  // Mayilpeeli
  const F = window.FEATHER, SA = 146.83, NOTES = [];
  for (let o = 0; o < 4; o++) for (const r of [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3]) NOTES.push(SA * r * 2 ** o);
  const snap = f => NOTES.reduce((a, c) => Math.abs(Math.log2(c / f)) < Math.abs(Math.log2(a / f)) ? c : a);
  let P = null, last = 0, lastT = 0;
  function buildP() {
    const M = AC.createGain(); M.gain.value = 0;
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    const rev = AC.createConvolver(), n = AC.sampleRate * 2.6, ir = AC.createBuffer(2, n, AC.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
    rev.buffer = ir; const wet = AC.createGain(); wet.gain.value = 0.28;
    M.connect(comp); M.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(AC.destination); return M;
  }
  function bell(f, t, amp) {
    const car = AC.createOscillator(), mod = AC.createOscillator(), mg = AC.createGain(), g = AC.createGain();
    car.frequency.value = f; mod.frequency.value = f * 3.5;
    mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.08, t + 1.6); mod.connect(mg); mg.connect(car.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(amp, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
    const lo = AC.createOscillator(), lg = AC.createGain(); lo.frequency.value = f / 2;
    lg.gain.setValueAtTime(0.0001, t); lg.gain.exponentialRampToValueAtTime(amp * 0.35, t + 0.02); lg.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    car.connect(g); lo.connect(lg); g.connect(P); lg.connect(P); [car, mod, lo].forEach(o => { o.start(t); o.stop(t + 3.4); });
  }
  addEventListener("peeliangle", e => {
    if (playing !== "peeli" || !P || !F) return;
    const a = e.detail, x = Math.min(F.nang - 1, a / F.td_step), i = Math.floor(x), j = Math.min(F.nang - 1, i + 1);
    const nm = F.peak_nm[1][i] + (F.peak_nm[1][j] - F.peak_nm[1][i]) * (x - i), f = snap(299792458 / (nm * 1e-9) / 2 ** 40), now = AC.currentTime;
    if ((f !== last && now - lastT > 0.6) || now - lastT > 2.6) { bell(f * 2, now + 0.02, 0.07); last = f; lastT = now; }
  });

  function set(w) {
    try {
      ac().resume();
      if (w === "kannadi" && !K && window.makeSnd) { K = makeSnd(AC); kTick(); }
      if (w === "peeli" && !P) P = buildP();
      if (K) K.fade(w === "kannadi", AC.currentTime);
      if (P) P.gain.setTargetAtTime(w === "peeli" ? 0.5 : 0, AC.currentTime, 0.4);
      FILES.forEach((a, k) => { if (k === w) { a.currentTime = a.currentTime || 0; a.play().catch(() => {}); } else a.pause(); });
      playing = w;
    } catch (e) { playing = null; }
    btns.forEach(b => { const on = playing === b.dataset.w; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Sound on, press to mute" : "Sound off, press to play"); b.innerHTML = ICON(on); });
  }
  btns.forEach(b => { b.innerHTML = ICON(false); b.onclick = () => set(playing === b.dataset.w ? null : b.dataset.w); });
  document.querySelectorAll(".wswitch button").forEach(b => b.addEventListener("click", () => { if (playing && playing !== b.dataset.w) set(null); }));
})();
