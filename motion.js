/* Two small motion graphics for the featured row.
   gaze: viewers' gaze points drift over a JOY film frame and gather into a heat cloud.
   flow: soft coloured lines drift behind the UAL CCI wordmark. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DPR = Math.min(devicePixelRatio || 1, 2);

  function fit(c) {
    const r = c.getBoundingClientRect();
    c.width = Math.max(1, Math.round(r.width * DPR)); c.height = Math.max(1, Math.round(r.height * DPR));
  }
  function loop(c, draw) {
    const ctx = c.getContext('2d'); let on = true, t0 = performance.now();
    new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) requestAnimationFrame(f); }).observe(c);
    addEventListener('resize', () => fit(c)); fit(c);
    function f(now) { if (!on) return; draw(ctx, c.width, c.height, (now - t0) / 1000); if (!reduce) requestAnimationFrame(f); }
    requestAnimationFrame(f);
  }

  /* ---------- gaze ---------- */
  const g = document.getElementById('gaze');
  if (g) {
    const frame = new Image(); frame.src = 'media/video/joy-film.jpg';
    const N = 26;
    // each viewer has its own small offset and speed; all are pulled to a shared point that moves like a scene's focus
    const viewers = Array.from({ length: N }, (_, i) => ({ ox: (Math.random() - .5) * .22, oy: (Math.random() - .5) * .18, ph: Math.random() * 6.28, sp: .6 + Math.random() * .8, x: .5, y: .5, trail: [] }));
    const hues = ['#ff3a1f', '#ff1fb4', '#6a2bff', '#18c9e6'];
    loop(g, (ctx, w, h, t) => {
      ctx.clearRect(0, 0, w, h);
      if (frame.complete && frame.naturalWidth) {
        const s = Math.max(w / frame.naturalWidth, h / frame.naturalHeight), iw = frame.naturalWidth * s, ih = frame.naturalHeight * s;
        ctx.globalAlpha = .55; ctx.drawImage(frame, (w - iw) / 2, (h - ih) / 2, iw, ih); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = 'rgba(8,8,12,.35)'; ctx.fillRect(0, 0, w, h);
      // the shared focus: cuts between a few places, easing between them
      const shot = Math.floor(t / 3.2), k = Math.min(1, (t % 3.2) / .9), e = k * k * (3 - 2 * k);
      const P = [[.62, .42], [.35, .55], [.7, .62], [.48, .32], [.3, .38]];
      const a = P[shot % P.length], b = P[(shot + 1) % P.length];
      const fx = a[0] + (b[0] - a[0]) * e, fy = a[1] + (b[1] - a[1]) * e;
      // heat cloud
      const heat = ctx.createRadialGradient(fx * w, fy * h, 0, fx * w, fy * h, Math.min(w, h) * .32);
      heat.addColorStop(0, 'rgba(255,58,31,.55)'); heat.addColorStop(.45, 'rgba(255,31,180,.25)'); heat.addColorStop(1, 'rgba(106,43,255,0)');
      ctx.fillStyle = heat; ctx.fillRect(0, 0, w, h);
      viewers.forEach((v, i) => {
        const tx = fx + v.ox * (1 - .6 * e) + .025 * Math.sin(t * v.sp + v.ph), ty = fy + v.oy * (1 - .6 * e) + .025 * Math.cos(t * v.sp * 1.3 + v.ph);
        v.x += (tx - v.x) * .08; v.y += (ty - v.y) * .08;
        v.trail.push([v.x, v.y]); if (v.trail.length > 14) v.trail.shift();
        ctx.strokeStyle = hues[i % 4] + '88'; ctx.lineWidth = 1.2 * DPR; ctx.beginPath();
        v.trail.forEach(([x, y], j) => j ? ctx.lineTo(x * w, y * h) : ctx.moveTo(x * w, y * h)); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(v.x * w, v.y * h, 2.6 * DPR, 0, 6.283); ctx.fill();
        ctx.strokeStyle = hues[i % 4]; ctx.lineWidth = 1.4 * DPR; ctx.beginPath(); ctx.arc(v.x * w, v.y * h, 5 * DPR, 0, 6.283); ctx.stroke();
      });
    });
  }

  /* ---------- flow ---------- */
  const fl = document.getElementById('flow');
  if (fl) {
    const cols = ['255,58,31', '255,31,180', '106,43,255', '24,201,230'];
    loop(fl, (ctx, w, h, t) => {
      ctx.clearRect(0, 0, w, h);
      for (let L = 0; L < 18; L++) {
        const c = cols[L % 4], y0 = h * (.08 + L * .045);
        ctx.strokeStyle = `rgba(${c},${.18 + .02 * (L % 5)})`; ctx.lineWidth = 1.5 * DPR; ctx.beginPath();
        for (let x = 0; x <= w; x += 6 * DPR) {
          const u = x / w;
          const y = y0 + Math.sin(u * 5 + t * .6 + L * .5) * h * .05 + Math.sin(u * 11 - t * .9 + L) * h * .02;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    });
  }
})();
