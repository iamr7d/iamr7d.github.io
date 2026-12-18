/* ═══════════════════════════════════════════════════════════
   The animal, and the call the model gave it.

   The dinosaur is Baryonyx Indominus Rex hybrid thing by Absolute
   spino, CC Attribution 4.0, which is why the credit in the colophon
   is not optional. Downloaded rather than framed from Sketchfab, so
   the page owns what it serves: FBX converted to glTF, textures down
   to 512, geometry meshopt compressed, 15.6MB down to 1.3.

   It ships with a full biped rig and no animation clips at all, so
   the walk is driven here, bone by bone: hips and knees counter
   phased, the pelvis dropping onto each step, the tail sweeping a
   beat behind the hips, the head holding level while the body moves
   under it. The animal stays where it is and the waves go past, which
   is how you walk forward inside a fixed frame.

   Nothing in the rig is assumed. Which local axis flexes a knee, and
   which sign swings it forward, are measured at load by nudging the
   bone and watching where its own tip lands, so a differently built
   export cannot silently splay the legs sideways.
   ═══════════════════════════════════════════════════════════ */

export function initDino(stage) {
  const REDUCED = false;  /* the walk always plays; it is the point of the piece */
  const box = stage.querySelector(".dino__canvas");
  const waves = stage.querySelector(".dino__waves");
  const audio = document.getElementById("dino-a-call");
  if (!box || !audio) return;

  const wctx = waves ? waves.getContext("2d") : null;

  let renderer, scene, cam, root, T;
  let raf = null, ctx, analyser = null;
  let level = 0, inView = false;
  const bins = new Uint8Array(512);
  const wavebuf = new Uint8Array(1024);

  /* small offscreen target, only ever used at load to fit the animal */
  const FIT_W = 192, FIT_H = 144;
  let fitRT = null, fitPx = null;

  /* ── the sound ──────────────────────────────────────────────
     It loops and it starts itself, with no control, which is what was
     asked for. It still runs only while the section is on screen, so it
     does not follow you down the rest of the page.

     Autoplay is not ours to grant: with audible sound, browsers want user
     activation first, so the play() here is attempted and allowed to fail,
     and the first click, key or touch anywhere on the document tries it
     again. On a page the visitor has engaged with before, the first
     attempt tends to be the one that lands. */
  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.78;
    analyser.connect(ctx.destination);
    try {
      ctx.createMediaElementSource(audio).connect(analyser);
    } catch (e) {
      analyser = null;
    }
  }

  const GESTURES = ["pointerdown", "keydown", "touchstart"];

  function sync() {
    if (inView && audio.paused) {
      ensure();
      if (ctx && ctx.state === "suspended") ctx.resume();
      audio.play().then(drop).catch(function () {});
    } else if (!inView && !audio.paused) {
      audio.pause();
    }
    tick();
  }

  /* stop listening for a gesture once one has actually got it playing */
  function drop() {
    GESTURES.forEach(function (e) { removeEventListener(e, sync); });
  }
  GESTURES.forEach(function (e) {
    addEventListener(e, sync, { passive: true });
  });

  /* ── the ground it walks on ─────────────────────────────────
     Four stroked sines across the frame read as scribble over the animal:
     they crossed the body, they were brighter than the subject, and a bare
     sine says nothing about this project. Filled scallops were no better,
     because abs(sin) repeats on a fixed period and a fixed period reads as
     a decorative fringe rather than as sound.

     So it is a waveform, properly: a scrolling history of the call drawn as
     bars hanging from a horizon line, on the magma ramp the project's own
     spectrograms use. The animal is fitted so its feet land on that line,
     which makes the ground it walks over the record of what it just said.
     New samples arrive on the right and travel left, so the ground moves
     the way it would if the animal were covering distance. */
  const GROUND = -0.36;            /* the horizon, in NDC: feet land here */
  const BARS = 104;
  const hist = new Float32Array(BARS);
  let histAt = 0, pushAcc = 0, lastT = 0, gainRef = 0;

  const MAGMA = [
    [22, 12, 44], [64, 18, 92], [126, 32, 100], [180, 52, 82],
    [222, 88, 54], [246, 146, 40], [250, 200, 110]
  ];
  function magma(v) {
    v = Math.max(0, Math.min(1, v)) * (MAGMA.length - 1);
    const i = Math.floor(v), f = v - i;
    const a = MAGMA[i], b = MAGMA[Math.min(i + 1, MAGMA.length - 1)];
    return "rgb(" + Math.round(a[0] + (b[0] - a[0]) * f) + "," +
                    Math.round(a[1] + (b[1] - a[1]) * f) + "," +
                    Math.round(a[2] + (b[2] - a[2]) * f) + ")";
  }

  function fitWaves() {
    if (!wctx) return false;
    const r = waves.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (!w || !h) return false;
    if (waves.width !== w || waves.height !== h) { waves.width = w; waves.height = h; }
    return true;
  }

  function drawWaves(t) {
    if (!fitWaves()) return;
    const w = waves.width, h = waves.height;
    const mid = Math.round((0.5 - GROUND / 2) * h);
    const dpr = Math.min(devicePixelRatio || 1, 2);

    /* one column every 34ms rather than every frame, so the ground travels
       at the same speed whatever the refresh rate is */
    const dt = lastT ? Math.min(t - lastT, 0.25) : 0;
    lastT = t;
    pushAcc += dt;
    while (pushAcc > 0.034) {
      pushAcc -= 0.034;
      let v;
      if (analyser && !audio.paused) {
        /* Unsmoothed RMS, normalised against the loudest thing heard lately
           rather than a constant. Every constant I picked for this was wrong:
           a mean across the spectrum buried the call, a band peak pinned at
           1.0, and a hand tuned gain pinned every bar at full height. Auto
           gain is what a meter does, and it cannot be wrong about the
           material because it is measured from it. */
        analyser.getByteTimeDomainData(wavebuf);
        let sq = 0;
        for (let k = 0; k < wavebuf.length; k++) {
          const d = (wavebuf[k] - 128) / 128;
          sq += d * d;
        }
        const rms = Math.sqrt(sq / wavebuf.length);
        gainRef = Math.max(gainRef * 0.997, rms);
        v = gainRef > 0.01 ? Math.pow(Math.min(1, rms / gainRef), 0.8) : 0;
      } else {
        /* quiet, but not dead: three partials that do not share a period,
           so the idle ground does not visibly repeat either */
        v = 0.23 + 0.085 * (Math.sin(t * 0.7) + Math.sin(t * 1.13 + 1.7) * 0.6
                            + Math.sin(t * 2.09 + 0.4) * 0.35);
      }
      hist[histAt] = v;
      histAt = (histAt + 1) % BARS;
    }

    wctx.clearRect(0, 0, w, h);

    const step = w / BARS;
    const bw = Math.max(1, step * 0.56);
    const top = h * 0.21;              /* the deepest a full scale sample goes */

    for (let i = 0; i < BARS; i++) {
      const v = hist[(histAt + i) % BARS];       /* oldest at the left */
      const len = Math.max(1, v * top);
      wctx.fillStyle = magma(v * 1.15);
      wctx.globalAlpha = 0.26 + v * 0.52;
      wctx.fillRect(i * step, mid, bw, len);
    }
    wctx.globalAlpha = 1;

    /* Feather both ends. Drawn to the edges the field stopped dead on a
       vertical cut, which read as the box that was just taken away. */
    const mask = wctx.createLinearGradient(0, 0, w, 0);
    mask.addColorStop(0.00, "rgba(0,0,0,0)");
    mask.addColorStop(0.14, "rgba(0,0,0,1)");
    mask.addColorStop(0.86, "rgba(0,0,0,1)");
    mask.addColorStop(1.00, "rgba(0,0,0,0)");
    wctx.globalCompositeOperation = "destination-in";
    wctx.fillStyle = mask;
    wctx.fillRect(0, 0, w, h);
    wctx.globalCompositeOperation = "source-over";

    /* the horizon, brightest under the animal and gone by the edges */
    const g = wctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(224,160,74,0)");
    g.addColorStop(0.5, "rgba(224,160,74,0.42)");
    g.addColorStop(1, "rgba(224,160,74,0)");
    wctx.fillStyle = g;
    wctx.fillRect(0, mid, w, Math.max(1, Math.round(dpr)));
  }

  /* ── the rig ────────────────────────────────────────────────
     Measured, not assumed. Nudge the bone, see where its own tip goes
     in the model's space, keep the axis and sign that move it the way
     a leg is supposed to move. */
  const B = {};
  let FWD = 1;

  function localOf(o) {
    return root.worldToLocal(o.getWorldPosition(new T.Vector3()));
  }

  function calibrate(bone, tip, mode) {
    /* "swing": the tip should travel along the length of the animal.
       "sweep": the tip should travel across it. */
    const rest = bone.rotation.clone();
    root.updateMatrixWorld(true);
    const p0 = localOf(tip).clone();
    let best = null;
    ["x", "y", "z"].forEach(function (ax) {
      bone.rotation.copy(rest);
      bone.rotation[ax] += 0.45;
      root.updateMatrixWorld(true);
      const d = localOf(tip).sub(p0);
      const along = d.z * FWD, across = d.x, up = d.y;
      const score = mode === "swing"
        ? Math.hypot(along, up) - Math.abs(across)
        : Math.abs(across) - Math.hypot(along, up);
      const sign = mode === "swing" ? (along >= 0 ? 1 : -1) : (across >= 0 ? 1 : -1);
      if (!best || score > best.score) best = { ax: ax, sign: sign, score: score };
    });
    bone.rotation.copy(rest);
    root.updateMatrixWorld(true);
    return { ax: best.ax, sign: best.sign, rest: rest };
  }

  const rig = { hip: {}, knee: {}, foot: {}, tail: [], jaw: null, head: null, spine: null };

  function buildRig() {
    ["l", "r"].forEach(function (s) {
      const hip = B["bip_hip_" + s], knee = B["bip_knee_" + s];
      const foot = B["bip_foot_" + s], toe = B["bip_toe_" + s];
      if (hip && foot) rig.hip[s] = calibrate(hip, foot, "swing");
      if (knee && (toe || foot)) rig.knee[s] = calibrate(knee, toe || foot, "swing");
      if (foot && toe) rig.foot[s] = calibrate(foot, toe, "swing");
    });
    for (let i = 1; i <= 8; i++) {
      const b = B["bip_tail_" + i];
      const tip = B["bip_tail_" + (i + 1)] || B["bip_tail_8_end"];
      if (b && tip) {
        const c = calibrate(b, tip, "sweep");
        rig.tail.push({ bone: b, ax: c.ax, sign: c.sign, rest: c.rest });
      }
    }
    if (B["bip_jaw"] && B["bip_tongue"]) {
      const c = calibrate(B["bip_jaw"], B["bip_tongue"], "swing");
      /* the jaw drops, so take the sign that swings the tip the other way */
      rig.jaw = { bone: B["bip_jaw"], ax: c.ax, sign: -c.sign, rest: c.rest };
    }
    if (B["bip_head"]) rig.head = { bone: B["bip_head"], rest: B["bip_head"].rotation.clone() };
    if (B["bip_spine_1"]) rig.spine = { bone: B["bip_spine_1"], rest: B["bip_spine_1"].rotation.clone() };
  }

  const CADENCE = 0.62;                  /* strides a second: five tonnes is unhurried */

  function pose(t) {
    const ph = t * Math.PI * 2 * CADENCE;

    ["l", "r"].forEach(function (s, i) {
      const p = ph + i * Math.PI;        /* the two legs are half a cycle apart */
      const h = rig.hip[s], k = rig.knee[s], f = rig.foot[s];
      const hipB = B["bip_hip_" + s], kneeB = B["bip_knee_" + s], footB = B["bip_foot_" + s];

      if (h && hipB) {
        hipB.rotation.copy(h.rest);
        hipB.rotation[h.ax] += h.sign * Math.sin(p) * 0.30;
      }
      if (k && kneeB) {
        /* a knee folds one way only, and folds most as the foot lifts */
        const fold = Math.max(0, -Math.sin(p + 0.9));
        kneeB.rotation.copy(k.rest);
        kneeB.rotation[k.ax] += -k.sign * (0.10 + fold * 0.62);
      }
      if (f && footB) {
        footB.rotation.copy(f.rest);
        footB.rotation[f.ax] += -f.sign * Math.sin(p) * 0.22;
      }
    });

    /* the pelvis drops onto whichever leg is carrying, twice a stride */
    const pv = root.userData.pelvis;
    if (pv) {
      pv.position.copy(pv.userData.rest);
      pv.position.y -= Math.abs(Math.sin(ph)) * (root.userData.bob || 0);
    }

    /* the tail sweeps a beat behind the hips, each joint later than the last */
    rig.tail.forEach(function (seg, i) {
      seg.bone.rotation.copy(seg.rest);
      seg.bone.rotation[seg.ax] += seg.sign * Math.sin(ph - i * 0.42) * (0.055 + i * 0.008);
    });

    /* the head holds level while the body moves under it */
    if (rig.head) {
      rig.head.bone.rotation.copy(rig.head.rest);
      rig.head.bone.rotation.x += Math.sin(ph * 2) * 0.03;
    }
    if (rig.spine) {
      rig.spine.bone.rotation.copy(rig.spine.rest);
      rig.spine.bone.rotation.z += Math.sin(ph) * 0.035;
    }
    if (rig.jaw) {
      rig.jaw.bone.rotation.copy(rig.jaw.rest);
      rig.jaw.bone.rotation[rig.jaw.ax] += rig.jaw.sign * level * 0.42;
    }

    /* the whole animal rides the step: up on the push, rolling with it */
    root.position.y = root.userData.baseY + Math.abs(Math.sin(ph)) * (root.userData.rise || 0);
    root.rotation.z = Math.sin(ph) * 0.022;
  }

  function tick() {
    if (raf !== null || !inView || !root) return;
    if (REDUCED && audio.paused) return;   /* still, until the sound is asked for */
    raf = requestAnimationFrame(step);
  }

  function step(now) {
    const t = now / 1000;

    if (analyser && !audio.paused) {
      analyser.getByteFrequencyData(bins);
      /* RMS of the waveform, not the spectrum. A mean across eighty mostly
         silent bins buried the call and left the jaw barely moving; the peak
         of the band went the other way and sat pinned at 1.0, so the jaw
         hung open the whole time. Loudness over time is what opens a mouth. */
      analyser.getByteTimeDomainData(wavebuf);
      let sum = 0;
      for (let i = 0; i < wavebuf.length; i++) {
        const v = (wavebuf[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / wavebuf.length);
      level += (Math.min(1, rms * 3.2) - level) * 0.28;
    } else {
      level += (0 - level) * 0.06;
    }

    if (root) pose(t);
    drawWaves(t);
    renderer.render(scene, cam);

    if (inView && !(REDUCED && audio.paused)) raf = requestAnimationFrame(step);
    else raf = null;
  }


  /* ── fitting it to the frame ────────────────────────────────
     Centring on the bounding box put the animal well left of middle and
     ran its tail 0.22 off the edge while half the right of the frame sat
     empty. So measure instead: project the box, learn what one world unit
     is worth in the frame at this depth, then scale and centre against
     that. Two passes, because perspective means the second measurement
     is not the first one scaled. */
  function ndcBox() {
    /* Against drawn pixels, not the bounding box. That box is conservative
       by about two thirds here, and fitting to it shrank the animal to half
       the frame. Render the silhouette into a small target, read the alpha
       back, and take the extents of what is genuinely on screen. */
    root.updateMatrixWorld(true);
    if (!fitRT) {
      fitRT = new T.WebGLRenderTarget(FIT_W, FIT_H);
      fitPx = new Uint8Array(FIT_W * FIT_H * 4);
    }
    renderer.setRenderTarget(fitRT);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(fitRT, 0, 0, FIT_W, FIT_H, fitPx);
    renderer.setRenderTarget(null);

    let mnx = FIT_W, mxx = -1, mny = FIT_H, mxy = -1;
    for (let y = 0; y < FIT_H; y++) {
      for (let x = 0; x < FIT_W; x++) {
        if (fitPx[(y * FIT_W + x) * 4 + 3] > 24) {
          if (x < mnx) mnx = x;
          if (x > mxx) mxx = x;
          if (y < mny) mny = y;
          if (y > mxy) mxy = y;
        }
      }
    }
    if (mxx < 0) return null;                 /* nothing drawn: leave it alone */

    /* readRenderTargetPixels starts bottom left, which is the way NDC runs */
    const l = (mnx / FIT_W) * 2 - 1, r = ((mxx + 1) / FIT_W) * 2 - 1;
    const b = (mny / FIT_H) * 2 - 1, t = ((mxy + 1) / FIT_H) * 2 - 1;
    return { cx: (l + r) / 2, cy: (b + t) / 2, w: r - l, h: t - b };
  }


  /* One pose is not the animal. Fitting to the rest pose left four pixels
     between the snout and the edge, and the walk swings further than that,
     so measure the union of the silhouette across a full stride and fit
     the widest thing it ever becomes. */
  function ndcBoxStride() {
    const keep = root.userData.baseY;
    root.userData.baseY = root.position.y;
    let u = null;
    for (let i = 0; i < 8; i++) {
      pose(i * (1 / (CADENCE * 8)));
      const b = ndcBox();
      if (!b) continue;
      const l = b.cx - b.w / 2, r = b.cx + b.w / 2;
      const d = b.cy - b.h / 2, t = b.cy + b.h / 2;
      u = u ? { l: Math.min(u.l, l), r: Math.max(u.r, r), d: Math.min(u.d, d), t: Math.max(u.t, t) }
            : { l: l, r: r, d: d, t: t };
    }
    pose(0);
    root.userData.baseY = keep;
    if (!u) return null;
    return { cx: (u.l + u.r) / 2, cy: (u.d + u.t) / 2, w: u.r - u.l, h: u.t - u.d };
  }

  function perUnit(axis) {
    const before = ndcBoxStride();
    root.position[axis] += 0.5;
    const after = ndcBoxStride();
    root.position[axis] -= 0.5;
    if (!before || !after) return null;
    const b = axis === "x" ? before.cx : before.cy;
    const a = axis === "x" ? after.cx : after.cy;
    return { d: (a - b) / 0.5, at: b };
  }

  function fitFrame(fill) {
    for (let pass = 0; pass < 2; pass++) {
      const b = ndcBoxStride();
      if (!b) return;
      /* width against the frame, height against the room above the horizon,
         because the feet are going to sit on it rather than in the middle */
      root.scale.multiplyScalar(Math.min((2 * fill) / b.w, ((1 - GROUND) * 0.94) / b.h));

      const px = perUnit("x");
      if (px && Math.abs(px.d) > 1e-6) root.position.x -= px.at / px.d;

      /* stand it on the line: match the bottom of what is drawn to the
         horizon, not the centre of it to the centre of the frame */
      const b2 = ndcBoxStride();
      const py = perUnit("y");
      if (b2 && py && Math.abs(py.d) > 1e-6) {
        root.position.y += (GROUND - (b2.cy - b2.h / 2)) / py.d;
      }
    }
    if (fitRT) { fitRT.dispose(); fitRT = null; fitPx = null; }
    root.updateMatrixWorld(true);
  }


  /* Fit, then derive everything that depends on the scale the fit landed on.
     Re-runnable, because the frame changes shape: the field goes square
     under 900px, so a phone turned on its side would otherwise walk the
     animal straight off the edge it was fitted to. */
  function settle() {
    if (!root) return;
    const sz = root.userData.sz;
    fitFrame(0.88);
    root.userData.baseY = root.position.y;
    root.userData.rise = sz.y * root.scale.x * 0.012;
    root.userData.drop = sz.y * root.scale.x * 0.030;

    const pv = B["bip_pelvis"];
    if (pv) {
      /* a bone's local units are its own business: this pelvis sits at
         y = 0.01 in a rig scaled up inside the armature, so an offset taken
         from the model's bounding box moves it twenty times too far and
         throws the whole animal out of frame. Measure what one local unit is
         worth on screen, then ask for the drop in the frame's terms. */
      root.userData.pelvis = pv;
      if (!pv.userData.rest) pv.userData.rest = pv.position.clone();
      root.updateMatrixWorld(true);
      const w0 = pv.getWorldPosition(new T.Vector3());
      pv.position.y += 1;
      root.updateMatrixWorld(true);
      const perLocal = pv.getWorldPosition(new T.Vector3()).distanceTo(w0);
      pv.position.copy(pv.userData.rest);
      root.updateMatrixWorld(true);
      root.userData.bob = perLocal > 1e-6 ? root.userData.drop / perLocal : 0;
    }
  }

  let refitT = null;

  function size() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    clearTimeout(refitT);
    refitT = setTimeout(settle, 180);
  }

  /* ── bring it in ────────────────────────────────────────── */
  Promise.all([
    import("three"),
    import("three/addons/loaders/GLTFLoader.js"),
    import("three/addons/libs/meshopt_decoder.module.js")
  ]).then(function (mods) {
    const three = mods[0], gltf = mods[1], meshopt = mods[2];
    T = three;
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    box.appendChild(renderer.domElement);

    scene = new T.Scene();
    cam = new T.PerspectiveCamera(38, 1, 0.1, 4000);

    scene.add(new T.HemisphereLight(0xd8c6ff, 0x241c30, 1.5));
    const key = new T.DirectionalLight(0xffd9a8, 2.1);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new T.DirectionalLight(0x8ab4ff, 1.1);
    rim.position.set(-4, 2, -3);
    scene.add(rim);

    const loader = new gltf.GLTFLoader();
    loader.setMeshoptDecoder(meshopt.MeshoptDecoder);
    loader.load(box.dataset.model, function (g) {
      root = g.scene;

      /* setFromObject, not a mesh-only box. The one mesh here is skinned,
         so its geometry.boundingBox is in bind space and does not agree
         with matrixWorld: that box comes out 44 x 74 x 200 against the
         scene's true 3.8 x 6.3 x 17.2, and normalising by it shrinks the
         animal to a speck. */
      const bb = new T.Box3().setFromObject(root);
      const sz = bb.getSize(new T.Vector3());
      const ctr = bb.getCenter(new T.Vector3());
      const s = 3.9 / Math.max(sz.x, sz.y, sz.z);
      root.scale.setScalar(s);
      root.position.set(-ctr.x * s, -ctr.y * s, -ctr.z * s);
      /* a step toward the lens, for the perspective rather than the size:
         the fit below takes care of how big it lands */
      root.position.z += 0.42;
      root.userData.baseY = root.position.y;
      /* the fit poses the animal to measure it, and pose() reads these:
         undefined here would put NaN into position.y and lose the model
         for good, since baseY is read back off it afterwards */
      root.userData.rise = 0;
      root.userData.bob = 0;

      root.traverse(function (o) {
        if (o.name) B[o.name] = o;
        if (o.isMesh && o.material) {
          o.material.side = T.FrontSide;
          if ("roughness" in o.material) {
            o.material.roughness = Math.min(o.material.roughness == null ? 1 : o.material.roughness, 0.85);
          }
        }
      });

      scene.add(root);
      cam.position.set(0, 0.15, 4.9);
      cam.lookAt(0, 0, 0);
      size();

      /* which end is the nose, in the model's own space */
      root.updateMatrixWorld(true);
      if (B["bip_head"] && B["bip_tail_8"]) {
        FWD = localOf(B["bip_head"]).z >= localOf(B["bip_tail_8"]).z ? 1 : -1;
      }

      /* turn it broadside, then look at where the nose actually landed on
         screen and flip it if it came out on the wrong side. It walks to
         the right, into the drift of the waves behind it. */
      root.rotation.y = -Math.PI * 0.5;
      root.updateMatrixWorld(true);
      if (B["bip_head"] && B["bip_tail_8"]) {
        const hx = B["bip_head"].getWorldPosition(new T.Vector3()).project(cam).x;
        const tx = B["bip_tail_8"].getWorldPosition(new T.Vector3()).project(cam).x;
        if (hx < tx) root.rotation.y += Math.PI;
      }
      root.rotation.y += 0.34;                  /* a shade toward the lens */
      root.updateMatrixWorld(true);

      /* Order matters here. The rig has to be calibrated before the fit,
         because the fit walks the animal to see how much room it needs; the
         pelvis has to be calibrated after it, because its drop is measured
         in the frame and the fit is what settles the scale. */
      root.userData.sz = sz.clone();
      buildRig();

      /* The hips drop onto the loaded leg, but a bone's local units are its
         own business: this pelvis sits at y = 0.01 in a rig scaled up inside
         the armature, so an offset taken from the model's bounding box moves
         it twenty times too far and throws the whole animal off screen.
         Measure what one local unit is worth in the frame, then ask for a
         drop in the frame's terms. */
      settle();

      addEventListener("resize", size);
      stage.classList.add("is-live");

      pose(0);
      drawWaves(0);
      renderer.render(scene, cam);

      new IntersectionObserver(function (es) {
        inView = es[0].isIntersecting;
        if (!inView && raf !== null) { cancelAnimationFrame(raf); raf = null; }
        sync();
      }, { threshold: 0.2 }).observe(stage);
    }, undefined, function () { stage.classList.add("is-failed"); });
  }).catch(function () { stage.classList.add("is-failed"); });
}
