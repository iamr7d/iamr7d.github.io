// The meme's four director graphs, redrawn as live SVG. Each plays when it scrolls into view;
// move the mouse along a graph to scrub it; the play button replays it, the skip button jumps to the end.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const X0 = 24, X1 = 276, Y = 96, TICKS = 10, G0 = 12;  // every graph's timeline sits on the same line
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const xAt = t => X0 + (X1 - X0) * t;

  function frame(svg, y, color, endsOnly) {
    const g = el('g', {}, svg);
    if (endsOnly) { el('path', { d: `M${X0} ${y - 7} v14 M${X1} ${y - 7} v14 M${X0} ${y} h${G0} M${X1} ${y} h-${G0}`, stroke: '#2a2730', 'stroke-width': 3, fill: 'none' }, g); }
    else el('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: color || '#2a2730', 'stroke-width': 3, 'stroke-linecap': 'butt' }, g);
    for (let i = 0; i <= TICKS && !endsOnly; i++) { const x = xAt(i / TICKS), end = i === 0 || i === TICKS; el('line', { x1: x, x2: x, y1: y - (end ? 7 : 3), y2: y + (end ? 7 : 3), stroke: color || '#2a2730', 'stroke-width': end ? 3 : 1.2 }, g); }
    el('text', { x: X0 - 6, y: y + 20, class: 'mg__lab' }, g).textContent = 'START';
    el('text', { x: X1 + 6, y: y + 20, class: 'mg__lab', 'text-anchor': 'end' }, g).textContent = 'THE END';
    return g;
  }
  function controls(svg, y, api) {
    const g = el('g', { class: 'mg__ctl', transform: `translate(${150 - 40} ${y})` }, svg);
    const play = el('g', { class: 'mg__btn', role: 'button', tabindex: 0, 'aria-label': 'Play' }, g);
    el('rect', { x: -6, y: -9, width: 18, height: 18, fill: 'transparent' }, play);
    const tri = el('path', { d: 'M0 -6 L9 0 L0 6 Z', fill: '#2a2730' }, play);
    el('path', { d: 'M22 -5 v10 M27 -5 v10', stroke: '#2a2730', 'stroke-width': 2 }, g);
    const skip = el('g', { class: 'mg__btn', role: 'button', tabindex: 0, 'aria-label': 'Skip to the end' }, g);
    el('rect', { x: 38, y: -9, width: 24, height: 18, fill: 'transparent' }, skip);
    el('path', { d: 'M40 -5 L46 0 L40 5 Z M47 -5 L53 0 L47 5 Z M55 -5 v10', fill: '#2a2730', stroke: '#2a2730', 'stroke-width': 1.4 }, skip);
    el('path', { d: 'M66 -3 h3 l4 -4 v14 l-4 -4 h-3 Z M77 -3 q3 3 0 6 M80 -6 q6 6 0 12', fill: '#2a2730', stroke: '#2a2730', 'stroke-width': 1.4, 'fill-opacity': 1 }, g);
    const go = f => e => { e.stopPropagation(); f(); };
    play.addEventListener('click', go(api.replay)); skip.addEventListener('click', go(api.end));
    play.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); api.replay(); } });
    skip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); api.end(); } });
    return tri;
  }

  // ---------- Tarantino: the film bleeds more as it goes, one huge drip near the end
  function tarantino(svg) {
    const y = Y;
    const drips = [[.09, 8, 3.5], [.16, 6, 3], [.25, 14, 3.5], [.36, 9, 3], [.44, 6, 3], [.52, 5, 3], [.64, 5, 3], [.83, 44, 8]];
    const fill = el('path', { fill: '#d0213f' }, svg);
    const dripEls = drips.map(() => el('path', { fill: '#d0213f' }, svg));
    const drops = drips.map(() => el('circle', { r: 0, fill: '#d0213f' }, svg));
    frame(svg, y);
    const head = el('circle', { r: 4.5, cy: y, fill: '#d0213f', class: 'mg__head' }, svg);
    return t => {
      const xe = xAt(t);
      // pooled blood under the line up to the playhead
      let d = `M${X0} ${y + 1.5}`;
      for (let x = X0; x <= xe; x += 3) { const u = (x - X0) / (X1 - X0); const depth = 2.5 + 3 * Math.sin(u * 19) ** 2 + (u > .7 && u < .92 ? 9 * Math.sin((u - .7) / .22 * Math.PI) : 0); d += ` L${x} ${y + 1.5 + depth}`; }
      d += ` L${xe} ${y + 1.5} Z`; fill.setAttribute('d', d);
      drips.forEach(([p, L, w], i) => {
        const k = clamp((t - p) * 5), len = L * ease(k), x = xAt(p), y0 = y + 3;
        dripEls[i].setAttribute('d', len < .5 ? '' : `M${x - w} ${y0} C${x - w * .5} ${y0 + len * .5} ${x - 1.2} ${y0 + len * .8} ${x} ${y0 + len} C${x + 1.2} ${y0 + len * .8} ${x + w * .5} ${y0 + len * .5} ${x + w} ${y0} Z`);
        drops[i].setAttribute('cx', x); drops[i].setAttribute('cy', y0 + len + 2.5); drops[i].setAttribute('r', k > .2 && k < 1 ? 1.8 : (k >= 1 ? 1.6 : 0));
      });
      head.setAttribute('cx', xe);
    };
  }

  // ---------- Nolan: time jumps back and forth along the timeline
  function nolan(svg) {
    const y = Y;
    const jumps = [[.06, .3], [.5, .17], [.3, .6], [.82, .44], [.6, .9]];
    frame(svg, y);
    const arcs = jumps.map(([a, b]) => {
      const xa = xAt(a), xb = xAt(b), h = 22 + Math.abs(b - a) * 70;
      const p = el('path', { d: `M${xa} ${y - 6} C${xa} ${y - 6 - h} ${xb} ${y - 6 - h} ${xb} ${y - 7}`, fill: 'none', stroke: '#2a2730', 'stroke-width': 1.6 }, svg);
      const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`;
      const tip = el('path', { d: `M${xb - 4} ${y - 15} L${xb} ${y - 7} L${xb + 4} ${y - 15}`, fill: 'none', stroke: '#2a2730', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, svg);
      return { p, L, tip };
    });
    const head = el('circle', { r: 4.5, cx: X0, cy: y, fill: '#ff3d00', class: 'mg__head' }, svg);
    return t => {
      const n = arcs.length, f = t * n;
      arcs.forEach((a, i) => {
        const k = clamp(f - i), e = ease(k);
        a.p.style.strokeDashoffset = a.L * (1 - e);
        a.tip.style.opacity = k >= .98 ? 1 : 0;
      });
      if (t <= 0) { head.setAttribute('cx', xAt(jumps[0][0])); head.setAttribute('cy', y); return; }
      const i = Math.min(n - 1, Math.floor(f)), a = arcs[i], pt = a.p.getPointAtLength(a.L * ease(clamp(f - i)));
      head.setAttribute('cx', pt.x); head.setAttribute('cy', pt.y);
    };
  }

  // ---------- Fincher: a real maze, and the one way through it from START to THE END
  function fincher(svg) {
    const y = Y, cols = 21, rows = 5, G = (X1 - X0) / cols, left = X0, bottom = y - 8, top = bottom - rows * G;
    let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // carve a perfect maze (depth-first), so there is exactly one route
    const id = (c, r) => r * cols + c, open = new Set(), seen = new Array(cols * rows).fill(false);
    const key = (a, b) => a < b ? a + ',' + b : b + ',' + a;
    const stack = [[0, rows - 1]]; seen[id(0, rows - 1)] = true;
    while (stack.length) {
      const [c, r] = stack[stack.length - 1];
      const nb = [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen[id(a, b)]);
      if (!nb.length) { stack.pop(); continue; }
      const [a, b] = nb[Math.floor(rnd() * nb.length)];
      open.add(key(id(c, r), id(a, b))); seen[id(a, b)] = true; stack.push([a, b]);
    }
    // walls wherever there is no passage
    const walls = el('g', { stroke: '#2a2730', 'stroke-width': 1.4, 'stroke-linecap': 'square' }, svg);
    const wl = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2 }, walls);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = left + c * G, yy = top + r * G;
      if (r === 0) wl(x, yy, x + G, yy);
      if (c === 0) wl(x, yy, x, yy + G);
      if (c === cols - 1 || !open.has(key(id(c, r), id(c + 1, r)))) wl(x + G, yy, x + G, yy + G);
      const entry = r === rows - 1 && (c === 0 || c === cols - 1);
      if (!entry && (r === rows - 1 || !open.has(key(id(c, r), id(c, r + 1))))) wl(x, yy + G, x + G, yy + G);
    }
    // the solution, found by walking the passages
    const goal = id(cols - 1, rows - 1), prev = new Map([[id(0, rows - 1), -1]]), q = [id(0, rows - 1)];
    while (q.length) { const n = q.shift(); if (n === goal) break; const c = n % cols, r = (n / cols) | 0;
      for (const [a, b] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) { if (a < 0 || b < 0 || a >= cols || b >= rows) continue; const m = id(a, b); if (prev.has(m) || !open.has(key(n, m))) continue; prev.set(m, n); q.push(m); } }
    const cells = []; for (let n = goal; n !== -1; n = prev.get(n)) cells.unshift(n);
    const pts = [[X0, y], [X0, bottom + 0], ...cells.map(n => [left + (n % cols) * G + G / 2, top + ((n / cols) | 0) * G + G / 2])];
    pts.splice(2, 0, [left + G / 2, bottom]); pts.push([X1 - G / 2, bottom], [X1, bottom], [X1, y]);
    frame(svg, y, null, true);
    const route = el('path', { d: 'M' + pts.map(p => p.join(' ')).join(' L'), fill: 'none', stroke: '#2a2730', 'stroke-width': 4, 'stroke-linejoin': 'miter', 'stroke-linecap': 'square' }, svg);
    const L = route.getTotalLength(); route.style.strokeDasharray = `${L} ${L}`;
    const head = el('circle', { r: 4.5, fill: '#ff3d00', class: 'mg__head' }, svg);
    return t => { route.style.strokeDashoffset = L * (1 - t); const p = route.getPointAtLength(L * t); head.setAttribute('cx', p.x); head.setAttribute('cy', p.y); };
  }

  // ---------- Hitchcock: suspense, the whole film is held tight and stretched to the end
  function hitchcock(svg) {
    const y = Y;
    const band = el('path', { fill: '#9aa6c9', 'fill-opacity': .55, stroke: '#7f8bb5', 'stroke-width': 1 }, svg);
    const core = el('line', { x1: X0, x2: X1, y1: y, y2: y, stroke: '#3a3550', 'stroke-width': 2 }, svg);
    frame(svg, y, '#3a3550');
    const head = el('circle', { r: 4.5, cy: y, fill: '#ff3d00', class: 'mg__head' }, svg);
    let clock = 0;
    const draw = t => {
      const tension = ease(t);
      let up = '', dn = '';
      for (let x = X0; x <= X1; x += 2) {
        const u = (x - X0) / (X1 - X0);
        const pinch = Math.pow(Math.sin(u * Math.PI), .8);           // thin in the middle, flared at the ends
        const hw = 1.5 + 11 * (1 - tension * pinch);
        const shake = tension * 1.4 * Math.sin(u * 60 + clock * 9) * pinch;
        up += `${x === X0 ? 'M' : 'L'}${x} ${y - hw + shake} `; dn = `L${x} ${y + hw + shake} ` + dn;
      }
      band.setAttribute('d', up + dn + 'Z');
      head.setAttribute('cx', xAt(t));
    };
    draw.tick = dt => { clock += dt; };
    return draw;
  }

  const MAKERS = { tarantino, nolan, fincher, hitchcock };
  document.querySelectorAll('.mg').forEach((card, idx) => {
    const svg = card.querySelector('svg');
    const draw = MAKERS[card.dataset.who](svg);
    const ctlY = 136;
    let t = 0, playing = false, last = 0, scrub = false, hold = 0;
    const loop = now => {
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      if (draw.tick) draw.tick(dt);
      if (playing && !scrub) { if (t >= 1) { hold += dt; if (hold > 1.4) { t = 0; hold = 0; } } else t = clamp(t + dt / 4.2); }
      draw(t);
      if (playing || draw.tick) requestAnimationFrame(loop); else running = false;
    };
    let running = false;
    const kick = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } };
    const api = { replay: () => { t = 0; hold = 0; playing = true; kick(); }, end: () => { t = 1; hold = 0; playing = true; kick(); } };
    controls(svg, ctlY, api);
    draw(0);
    svg.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (e.clientX - r.left) / r.width * vb.width;
      scrub = true; playing = false; t = clamp((x - X0) / (X1 - X0)); kick();
    });
    svg.addEventListener('pointerleave', () => { scrub = false; playing = true; kick(); });
    new IntersectionObserver((es, io) => es.forEach(en => { if (en.isIntersecting) { io.disconnect(); setTimeout(api.replay, idx * 350); } }), { threshold: .5 }).observe(card);
  });
})();
