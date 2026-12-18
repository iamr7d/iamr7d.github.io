/* ═══════════════════════════════════════════════════════════
   Multimodal viewer engagement analysis, as a replay.

   A viewer in glass (the MakeHuman base mesh, CC0) watches a film. On
   the face, the landmarks the pipeline tracks; beside it, what it reads
   off them in time: facial emotion, blinks and blink rate, and an
   engagement curve drawn along the film's own timeline, shot by shot.
   The session is synthetic, made to behave as the measurements do.
   ═══════════════════════════════════════════════════════════ */
import * as THREE from "three";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);

async function loadMesh(url) {
  const buf = await (await fetch(url)).arrayBuffer();
  const dv = new DataView(buf), nv = dv.getUint32(0, true), ni = dv.getUint32(4, true);
  const lo = [dv.getFloat32(8, true), dv.getFloat32(12, true), dv.getFloat32(16, true)], sc = dv.getFloat32(20, true);
  const q = new Int16Array(buf, 24, nv * 3), pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) pos[i] = (q[i] + 32500) * sc + lo[i % 3];
  const idx = new Uint16Array(buf.slice(24 + nv * 6, 24 + nv * 6 + ni * 2));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals(); return g;
}

/* the film: shots of different lengths and moods, and what a viewer does in each */
const SHOTS = [
  { len: 7, col: "#2c3e66", emo: "neutral", eng: 0.35 }, { len: 5, col: "#4b6b8f", emo: "neutral", eng: 0.45 },
  { len: 6, col: "#a8743a", emo: "joy", eng: 0.62 }, { len: 4, col: "#7d2f3a", emo: "surprise", eng: 0.88 },
  { len: 8, col: "#1d1b2e", emo: "fear", eng: 0.93 }, { len: 6, col: "#3a4c5e", emo: "sadness", eng: 0.7 },
  { len: 5, col: "#2b5d4f", emo: "neutral", eng: 0.5 }, { len: 7, col: "#c2913f", emo: "joy", eng: 0.82 },
];
const FILM = SHOTS.reduce((a, s) => a + s.len, 0);
const EMOS = ["joy", "surprise", "fear", "sadness", "neutral"];

export async function initEngage(root) {
  if (!root) return;
  const cv = root.querySelector(".eng__gl");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); renderer.setClearColor(0x000000, 0); } catch (e) { renderer = null; root.classList.add("is-flat"); }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);

  /* the viewer, drawn as glass with light in its edges and a scan line moving over it */
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uE: { value: 0.5 }, uScan: { value: 1.6 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
    fragmentShader: [
      "uniform float uT; uniform float uE; uniform float uScan; varying vec3 vN; varying vec3 vV; varying vec3 vP;",
      "void main(){",
      "  float rim = pow(1.0 - abs(dot(normalize(vV), normalize(vN))), 2.2);",
      "  float scan = exp(-pow((vP.y - uScan) * 28.0, 2.0));",
      "  float grid = smoothstep(0.92, 1.0, abs(sin(vP.y * 140.0))) * 0.25;",
      "  vec3 cool = vec3(0.09, 0.28, 0.75), warm = vec3(1.0, 0.24, 0.0);",
      "  vec3 c = mix(cool, warm, uE) * (rim * 1.0 + grid * rim) + vec3(0.09, 0.47, 0.95) * scan * 0.5;",
      "  gl_FragColor = vec4(c, clamp(rim * 0.85 + scan * 0.6 + 0.04, 0.0, 1.0));",
      "}"].join("\n"),
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide,
  });
  let geo; try { geo = renderer ? await loadMesh("media/human/human-body.bin?v=2") : new THREE.BufferGeometry(); } catch (e) { geo = new THREE.BufferGeometry(); }
  if (!geo.attributes.position) geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3));
  const body = new THREE.Mesh(geo, mat);
  body.position.y = 0; scene.add(body);
  const pa = body.geometry.attributes.position;

  /* 68 face landmarks, found once on the mesh (jaw, brows, nose, eyes, lips),
     drawn as a detector draws them: points, joined in their groups */
  const LM = {"le": [0.0351, 1.7623, 0.0166], "re": [-0.0351, 1.7623, 0.0166], "e": 0.0702, "pts": [[0.0669, 1.7422, 0.013], [0.0627, 1.7279, 0.0187], [0.0562, 1.7083, 0.0221], [0.0468, 1.697, 0.0281], [0.0411, 1.6836, 0.0291], [0.0307, 1.6758, 0.0347], [0.0148, 1.67, 0.0437], [0.0065, 1.6723, 0.0504], [0.0, 1.6716, 0.0521], [-0.0065, 1.6723, 0.0504], [-0.0148, 1.67, 0.0437], [-0.0307, 1.6758, 0.0347], [-0.0411, 1.6836, 0.0291], [-0.0468, 1.697, 0.0281], [-0.0562, 1.7083, 0.0221], [-0.0627, 1.7279, 0.0187], [-0.0669, 1.7422, 0.013], [0.0, 1.7938, 0.0495], [-0.0073, 1.7935, 0.0486], [-0.0168, 1.7936, 0.0465], [-0.0284, 1.7884, 0.0417], [-0.0388, 1.7828, 0.0365], [0.0, 1.7938, 0.0495], [0.0073, 1.7935, 0.0486], [0.0168, 1.7936, 0.0465], [0.0284, 1.7884, 0.0417], [0.0388, 1.7828, 0.0365], [0.0, 1.7523, 0.0498], [0.0, 1.7375, 0.058], [0.0, 1.7264, 0.0649], [0.0, 1.7195, 0.0663], [-0.0123, 1.7183, 0.0584], [-0.0067, 1.7204, 0.0641], [0.0, 1.7195, 0.0663], [0.0067, 1.7204, 0.0641], [0.0123, 1.7183, 0.0584], [0.0488, 1.7649, 0.0318], [0.0353, 1.7684, 0.0357], [0.0231, 1.7709, 0.0371], [0.0183, 1.7629, 0.0347], [0.0309, 1.7542, 0.0342], [0.0355, 1.7572, 0.0348], [-0.0183, 1.7629, 0.0347], [-0.0231, 1.7709, 0.0371], [-0.0353, 1.7684, 0.0357], [-0.0488, 1.7649, 0.0318], [-0.0355, 1.7572, 0.0348], [-0.0309, 1.7542, 0.0342], [0.0203, 1.6928, 0.049], [0.0124, 1.6944, 0.054], [0.0061, 1.6952, 0.0566], [0.0, 1.6937, 0.0573], [-0.0061, 1.6952, 0.0566], [-0.0124, 1.6944, 0.054], [-0.0203, 1.6928, 0.049], [-0.0158, 1.6909, 0.0505], [-0.0059, 1.6909, 0.0551], [0.0, 1.6937, 0.0573], [0.0059, 1.6909, 0.0551], [0.0158, 1.6909, 0.0505], [0.0092, 1.6951, 0.056], [0.0026, 1.6939, 0.057], [0.0, 1.6937, 0.0573], [-0.0026, 1.6939, 0.057], [-0.0092, 1.6951, 0.056], [-0.0061, 1.6952, 0.0566], [0.0, 1.6937, 0.0573], [0.0061, 1.6952, 0.0566]], "box": [-0.0668807664371597, 0.0668807664371597, 1.670034636140441, 1.828907504230304, 0.06627058209125451]};
  const P3 = LM.pts.map((q) => new THREE.Vector3(q[0], q[1], q[2] + 0.003));
  const lg = new THREE.BufferGeometry().setFromPoints(P3);
  const lmMat = new THREE.PointsMaterial({ color: 0x1877f2, size: 0.0055, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.NormalBlending });
  const face = new THREE.Group(); scene.add(face); face.add(new THREE.Points(lg, lmMat));
  const lineM = new THREE.LineBasicMaterial({ color: 0x1877f2, transparent: true, opacity: 0.45, blending: THREE.NormalBlending, depthWrite: false });
  const run = (a, b, loop) => { const pts = P3.slice(a, b); if (loop) pts.push(pts[0]); face.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineM)); };
  run(0, 17); run(17, 22); run(22, 27); run(27, 31); run(31, 36); run(36, 42, true); run(42, 48, true); run(48, 60, true); run(60, 68, true);
  /* the eye trackers, on the eyes themselves; they close on a blink */
  const eyeZ = Math.max(...LM.pts.slice(36, 48).map((q) => q[2])) + 0.004;
  const eyeMats = [LM.le, LM.re].map((c) => {
    const m = new THREE.LineBasicMaterial({ color: 0xff3d00, transparent: true, opacity: 0.95, blending: THREE.NormalBlending, depthWrite: false });
    const pts = []; for (let k = 0; k <= 32; k++) { const a = k / 32 * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * LM.e * 0.24, Math.sin(a) * LM.e * 0.11, 0)); }
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m); l.position.set(c[0], c[1], eyeZ); face.add(l); return { m, l };
  });
  const top = LM.box[3] + 0.05, eyeY = LM.le[1];
  const bw = LM.box[1] - LM.box[0] + 0.03, bh = LM.box[3] - LM.box[2] + 0.04;
  const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(bw, bh, 0.001)), new THREE.LineBasicMaterial({ color: 0x1877f2, transparent: true, opacity: 0.4, blending: THREE.NormalBlending }));
  box.position.set(0, (LM.box[2] + LM.box[3]) / 2, LM.box[4] + 0.01); face.add(box);
  /* the light of the screen on the viewer */
  const screenGlow = new THREE.PointLight(0xffffff, 0, 3);

  /* HUD: the film strip, the curve, emotion bars, blinks */
  const strip = root.querySelector(".eng__strip"), curve = root.querySelector(".eng__curve"), cx = curve.getContext("2d");
  const bars = {}; root.querySelectorAll(".eng__bar").forEach((b) => (bars[b.dataset.e] = b));
  const blinkEl = root.querySelector("[data-v=blinks]"), rateEl = root.querySelector("[data-v=rate]"), engEl = root.querySelector("[data-v=eng]"), tcEl = root.querySelector("[data-v=tc]"), shotEl = root.querySelector("[data-v=shot]");
  strip.innerHTML = SHOTS.map((s) => `<i style="flex:${s.len};background:${s.col}"></i>`).join("") + '<b class="eng__head"></b>';
  const head = strip.querySelector(".eng__head");

  function shotAt(t) { let a = 0; for (let i = 0; i < SHOTS.length; i++) { if (t < a + SHOTS[i].len) return [i, (t - a) / SHOTS[i].len]; a += SHOTS[i].len; } return [SHOTS.length - 1, 1]; }
  /* the session: engagement eases toward each shot's level, with noise; blinks are suppressed when engaged */
  let eng = 0.4, nextBlink = 1, blinks = 0, blinkT = -9, hist = [];
  const emo = { joy: 0.1, surprise: 0.05, fear: 0.05, sadness: 0.05, neutral: 0.75 };

  function size() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (renderer) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.setSize(w, h, false); }
    camera.aspect = w / h; camera.updateProjectionMatrix();
    curve.width = curve.clientWidth * 2; curve.height = curve.clientHeight * 2;
  }
  size(); window.addEventListener("resize", size);

  let seen = false, raf = 0, t0 = performance.now(), last = 0;
  function frame(now) {
    raf = 0;
    const T = (now - t0) / 1000, dt = Math.min(0.05, last ? T - last : 0.016); last = T;
    const ft = T % FILM, [si, su] = shotAt(ft), shot = SHOTS[si];
    if (ft < dt) { hist = []; blinks = 0; }
    /* measurements */
    const target = shot.eng + 0.06 * Math.sin(T * 1.7) + 0.04 * Math.sin(T * 4.3);
    eng += (target - eng) * dt * 1.6;
    EMOS.forEach((e) => { const want = e === shot.emo ? 0.55 + 0.3 * eng : e === "neutral" ? 0.35 * (1 - eng) : 0.05 + 0.04 * Math.random(); emo[e] += (want - emo[e]) * dt * 2.2; });
    if (T > nextBlink) { blinkT = T; blinks++; nextBlink = T + (1.6 + 4.5 * eng) * (0.6 + Math.random() * 0.8); }
    const blink = clamp(1 - Math.abs(T - blinkT) / 0.09);
    hist.push([ft, eng]);
    /* the viewer */
    camera.position.set(Math.sin(T * 0.25) * 0.12 + 0.08, eyeY - 0.05, 1.12); camera.lookAt(0.0, eyeY - 0.1, 0);
    body.rotation.y = Math.sin(T * 0.4) * 0.06;
    mat.uniforms.uT.value = T; mat.uniforms.uE.value = eng; mat.uniforms.uScan.value = top - ((T * 0.18) % 1) * 0.32;
    eyeMats.forEach(({ m, l }) => { m.color.setHex(blink > 0.2 ? 0x111111 : 0xff3d00); l.scale.y = 1 - 0.9 * blink; });
    face.rotation.y = body.rotation.y; lmMat.opacity = 0.6 + 0.4 * eng; lineM.opacity = 0.25 + 0.3 * eng;
    if (renderer) renderer.render(scene, camera);
    /* the read-out */
    head.style.left = (ft / FILM * 100).toFixed(2) + "%";
    EMOS.forEach((e) => { bars[e].style.setProperty("--v", clamp(emo[e]).toFixed(3)); bars[e].classList.toggle("is-top", e === shot.emo); });
    blinkEl.textContent = blinks; rateEl.textContent = (blinks / Math.max(ft, 1) * 60).toFixed(1); engEl.textContent = Math.round(eng * 100);
    tcEl.textContent = "00:" + String(Math.floor(ft)).padStart(2, "0") + ":" + String(Math.floor((ft % 1) * 24)).padStart(2, "0");
    shotEl.textContent = "Shot " + (si + 1) + " / " + SHOTS.length;
    /* the curve along the timeline */
    const W = curve.width, H = curve.height; cx.clearRect(0, 0, W, H);
    cx.strokeStyle = "rgba(20,24,40,0.08)"; cx.lineWidth = 1;
    for (let k = 1; k < 4; k++) { cx.beginPath(); cx.moveTo(0, H * k / 4); cx.lineTo(W, H * k / 4); cx.stroke(); }
    const grad = cx.createLinearGradient(0, 0, W, 0); grad.addColorStop(0, "#1877F2"); grad.addColorStop(1, "#ff3d00");
    cx.beginPath(); hist.forEach(([x, y], k) => { const px = x / FILM * W, py = H - y * H * 0.9; k ? cx.lineTo(px, py) : cx.moveTo(px, py); });
    cx.strokeStyle = grad; cx.lineWidth = 3; cx.stroke();
    if (hist.length) { const [x, y] = hist[hist.length - 1]; cx.lineTo(x / FILM * W, H); cx.lineTo(0, H); cx.closePath(); const f = cx.createLinearGradient(0, 0, 0, H); f.addColorStop(0, "rgba(24,119,242,0.14)"); f.addColorStop(1, "rgba(24,119,242,0)"); cx.fillStyle = f; cx.fill();
      cx.fillStyle = "#ff3d00"; cx.beginPath(); cx.arc(x / FILM * W, H - y * H * 0.9, 5, 0, 6.283); cx.fill(); }
    if (seen) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen && !raf) { last = 0; raf = requestAnimationFrame(frame); } }, { threshold: 0.05 }).observe(root);
}
