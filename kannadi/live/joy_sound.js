// joy_sound.js: the sound of Kannadi, made live with Web Audio. No recordings and no random numbers (a fixed LCG).
// makeSnd(ac) builds the same instruments on a live AudioContext (the piece) or an OfflineAudioContext (the
// documentation film's soundtrack, joy_sound_render.html), so the film sounds exactly like the piece.
// Every sound takes its start time t in the context's seconds.
function makeSnd(ac) {
  let seed = 12345, lastPlink = -1;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const PENTA = [0, 2, 4, 7, 9], D3 = 146.83, note = (step, oct) => D3 * 2 ** ((PENTA[step % 5] + 12 * (oct + Math.floor(step / 5))) / 12);
  function impulse(sec, decay) { const n = ac.sampleRate * sec | 0, b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * (1 - i / n) ** decay; } return b; }
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(ac.destination);
  const out = ac.createGain(); out.gain.value = 0; out.connect(comp);
  const rev = ac.createConvolver(); rev.buffer = impulse(3.8, 2.6); const wet = ac.createGain(); wet.gain.value = 0.5; rev.connect(wet); wet.connect(out);
  // rain bed: looping filtered noise
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1;
  const src = ac.createBufferSource(); src.buffer = nb; src.loop = true;
  const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2600; bp.Q.value = 0.35;
  const hp = ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 700;
  const rainG = ac.createGain(); rainG.gain.value = 0.03; src.connect(bp); bp.connect(hp); hp.connect(rainG); rainG.connect(out); src.start();
  // drone: D2 and A2, two slightly detuned saws each, through a slowly breathing low pass
  const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 340; lp.Q.value = 0.7;
  const lfo = ac.createOscillator(), lfoG = ac.createGain(); lfo.frequency.value = 0.05; lfoG.gain.value = 120; lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
  const dg = ac.createGain(); dg.gain.value = 0.016; lp.connect(dg); dg.connect(out); dg.connect(rev);
  for (const [f, d] of [[73.42, 0], [73.42, 1.8], [110, -1.2], [110, 0.9]]) { const o = ac.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = d * 4; o.connect(lp); o.start(); }

  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function bell(f, amp, dec, t) {        // FM bell: carrier and an inharmonic modulator whose depth dies away
    const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.value = f; m.frequency.value = f * 3.5; mg.gain.setValueAtTime(f * 2.2, t); mg.gain.exponentialRampToValueAtTime(f * 0.05, t + dec);
    m.connect(mg); mg.connect(c.frequency); c.connect(g); g.connect(rev); g.connect(out); env(g, t, 0.008, amp, dec);
    c.start(t); m.start(t); c.stop(t + dec + 0.1); m.stop(t + dec + 0.1);
  }
  function chirp(f0, f1, dur, amp, t) {  // a water drop: a short sine whose pitch rises as the bubble closes
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); g.connect(out); g.connect(rev); env(g, t, 0.003, amp, dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  return {
    ac,
    fade(on, t, sec = 1.2) { out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(on ? 0.9 : 0, t + sec); },
    bell(t) { bell(note(Math.floor(rnd() * 8), 1), 0.045, 4.5, t); },           // sparse pentatonic bells
    nextBellGap() { return 2.6 + 3.4 * rnd(); },                                // every 2.6 to 6 s
    rain(t) { if (t - lastPlink < 0.14) return; lastPlink = t;                  // at most one plink every 140 ms
      const k = rnd(); chirp(900 + 900 * k, (900 + 900 * k) * 1.7, 0.05, 0.012 + 0.012 * rnd(), t); },
    drip(lum, r, t) {                    // bell metal partials 1, 2.76, 5.40, 8.93 (a struck bowl), brighter paint is a heavier drop and rings lower
      const f = 392 - 170 * lum, a = 0.05 + 0.07 * lum;
      [[1, 1, 3.2], [2.76, 0.5, 2.2], [5.4, 0.26, 1.3], [8.93, 0.12, 0.8]].forEach(([k, w, dec]) => { const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = f * k; o.connect(g); g.connect(out); g.connect(rev); env(g, t, 0.004, a * w, dec); o.start(t); o.stop(t + dec + 0.1); });
      chirp(500, 1100, 0.07, 0.03, t); },
    bubble(t) { chirp(650, 1500, 0.06, 0.02, t); },
    swell(t) {                           // a soft chord when a dream arrives on the mirror
      [note(0, 0), note(3, 0), note(1, 1), note(4, 1)].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.value = f;
        o.connect(g); g.connect(rev); g.connect(out); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + 2.2 + i * 0.3);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 9); o.start(t); o.stop(t + 9.2); }); },
  };
}
