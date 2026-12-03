/* ═══════════════════════════════════════════════════════════
   The opening: a lotus in blown glass, on black.

   Kerala's flower, built here rather than filmed: three rings of
   petals, each a bent plane in transmissive glass with veins painted
   into its glow, round a seed pod lit from inside. The page's scroll
   drives two things at once: the bloom (open, fold to a bud, open
   again) and a camera that walks half way round it.
   ═══════════════════════════════════════════════════════════ */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const LITE = window.matchMedia("(max-width: 700px), (pointer: coarse)").matches || (navigator.hardwareConcurrency || 8) <= 4;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => x * x * (3 - 2 * x);

/* bloom across the scroll: half open, then full, and it stays open
   so it can be looked down into */
const KEYS = [[0, 0.3], [0.26, 1], [1, 1]];
function bloomAt(p) {
  for (let i = 1; i < KEYS.length; i++) {
    const [p1, b1] = KEYS[i], [p0, b0] = KEYS[i - 1];
    if (p <= p1) return b0 + (b1 - b0) * smooth((p - p0) / (p1 - p0));
  }
  return 1;
}

/* the light in a petal, painted once: almost nothing in the body, so the
   glass stays clear; fine gold veins fanning from the base; a warm throat;
   rose and lilac gathering at the tip and along the rim. The same veins,
   as heights, become a normal map so light catches them. */
function veinMaps() {
  const W = 512, H = 1024;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,226,205,0.1)"; g.fillRect(0, 0, W, H);
  const throat = g.createLinearGradient(0, H, 0, H * 0.45);
  throat.addColorStop(0, "rgba(255,196,110,0.6)"); throat.addColorStop(0.5, "rgba(255,200,150,0.35)"); throat.addColorStop(1, "rgba(255,190,140,0)");
  g.fillStyle = throat; g.fillRect(0, 0, W, H);
  const tip = g.createLinearGradient(0, 0, 0, H * 0.4);
  tip.addColorStop(0, "rgba(255,140,185,0.85)"); tip.addColorStop(0.45, "rgba(255,170,200,0.3)"); tip.addColorStop(1, "rgba(255,170,200,0)");
  g.fillStyle = tip; g.fillRect(0, 0, W, H);
  const rim = g.createLinearGradient(0, 0, W, 0);
  rim.addColorStop(0, "rgba(255,160,200,0.6)"); rim.addColorStop(0.1, "rgba(255,160,200,0)"); rim.addColorStop(0.9, "rgba(255,160,200,0)"); rim.addColorStop(1, "rgba(255,160,200,0.6)");
  g.fillStyle = rim; g.fillRect(0, 0, W, H);
  const h = document.createElement("canvas"); h.width = W; h.height = H;
  const hg = h.getContext("2d"); hg.fillStyle = "#000"; hg.fillRect(0, 0, W, H);
  g.lineCap = hg.lineCap = "round";
  for (let i = 0; i < 41; i++) {
    const t = i / 40 - 0.5, x = W / 2 + t * 470, y = 40 + Math.pow(Math.abs(t) * 2, 1.6) * 520;
    const path = (ctx) => { ctx.beginPath(); ctx.moveTo(W / 2 + t * 30, H); ctx.bezierCurveTo(W / 2 + t * 90, 760, W / 2 + t * 330, 420, x, y); ctx.stroke(); };
    const grd = g.createLinearGradient(W / 2, H, x, y);
    grd.addColorStop(0, "rgba(255,210,110,1)"); grd.addColorStop(0.75, "rgba(255,205,120,0.75)"); grd.addColorStop(1, "rgba(255,200,160,0)");
    g.strokeStyle = grd; g.lineWidth = i === 20 ? 3.2 : i % 2 ? 1.1 : 1.8; path(g);
    hg.strokeStyle = "#fff"; hg.lineWidth = i === 20 ? 6 : i % 2 ? 2 : 3; hg.filter = "blur(2px)"; path(hg);
    /* a few branches off each vein */
    if (i % 3 === 0) for (let k = 0; k < 3; k++) {
      const f = 0.35 + k * 0.18, bx = W / 2 + t * 30 + (x - W / 2) * f, by = H - (H - y) * f, dir = t >= 0 ? 1 : -1;
      g.lineWidth = 0.8; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + dir * 18, by - 30, bx + dir * 30, by - 70); g.stroke();
    }
  }
  /* sparkle along the veins, as in cut glass */
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * W, y = Math.random() * H * 0.9;
    g.fillStyle = "rgba(255,240,200," + (0.3 + Math.random() * 0.6) + ")"; g.fillRect(x, y, 1.6, 1.6);
  }
  const src = hg.getImageData(0, 0, W, H).data, out = g.createImageData(W, H), d = out.data;
  const at = (x, y) => src[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 2.4, dy = (at(x, y + 1) - at(x, y - 1)) * 2.4;
    const l = Math.hypot(dx, dy, 1), k = (y * W + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  const n = document.createElement("canvas"); n.width = W; n.height = H; n.getContext("2d").putImageData(out, 0, 0);
  const glow = new THREE.CanvasTexture(c); glow.colorSpace = THREE.SRGBColorSpace; glow.anisotropy = 4;
  return { glow, normal: new THREE.CanvasTexture(n) };
}

/* an iris, painted: a gold collarette round the pupil, fibres running
   out through hazel to a dark limbal ring, a few crypts */
function irisTexture() {
  const S = 512, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d"), m = S / 2;
  const rg = g.createRadialGradient(m, m, 30, m, m, 250);
  rg.addColorStop(0, "#f2b45a"); rg.addColorStop(0.22, "#c7782f"); rg.addColorStop(0.5, "#7a4220");
  rg.addColorStop(0.82, "#46240f"); rg.addColorStop(0.95, "#1d0e06"); rg.addColorStop(1, "#0b0503");
  g.fillStyle = rg; g.beginPath(); g.arc(m, m, 250, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 1400; i++) {
    const a = Math.random() * Math.PI * 2, r0 = 40 + Math.random() * 30, r1 = 150 + Math.random() * 95;
    const light = Math.random() < 0.5;
    g.strokeStyle = light ? "rgba(255,214,150," + (0.05 + Math.random() * 0.12) + ")" : "rgba(30,12,4," + (0.08 + Math.random() * 0.16) + ")";
    g.lineWidth = 0.6 + Math.random() * 1.4;
    const w = (Math.random() - 0.5) * 0.12;
    g.beginPath(); g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0);
    g.quadraticCurveTo(m + Math.cos(a + w) * (r0 + r1) / 2, m + Math.sin(a + w) * (r0 + r1) / 2, m + Math.cos(a) * r1, m + Math.sin(a) * r1);
    g.stroke();
  }
  g.strokeStyle = "rgba(255,226,160,0.55)"; g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, r = 92 + Math.sin(a * 9) * 7 + Math.sin(a * 23) * 3; g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); }
  g.stroke();
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, r = 110 + Math.random() * 90;
    g.save(); g.translate(m + Math.cos(a) * r, m + Math.sin(a) * r); g.rotate(a);
    g.fillStyle = "rgba(25,10,4,0.45)"; g.beginPath(); g.ellipse(0, 0, 9 + Math.random() * 10, 3 + Math.random() * 3, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* one lotus petal: long and pointed, widest a little below the middle,
   cupped across, a raised midrib, the point lifting at the end */
function petalGeometry(L, W, cup, curl, seed = 1) {
  const geo = new THREE.PlaneGeometry(1, 1, 20, 40), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i) + 0.5;
    const w = Math.pow(Math.sin(Math.PI * Math.pow(v, 0.8)), 0.55) * (1 - 0.1 * v);
    const wob = 1 + 0.02 * Math.sin(v * 13 + seed * 2.3);
    const x = u * W * w * wob;
    let z = -cup * W * (1 - Math.cos(Math.PI * u)) * 0.5 * Math.pow(w, 0.7);
    z += curl * Math.pow(v, 2.5) - 0.05 * L * Math.pow(v, 6);
    z += 0.01 * Math.exp(-Math.pow(u / 0.03, 2)) * Math.sin(Math.PI * v);
    pos.setXYZ(i, x, v * L, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/* a dark room with three softboxes, for the glass to catch */
function studio(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.MeshBasicMaterial({ color: 0x050407, side: THREE.BackSide })));
  const box = (w, h, col, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(14, 5, 0xfff0f6, 0, 12, 4);
  box(3, 14, 0xff9fc4, 0, 0, -12);
  box(5, 9, 0xffc79a, -12, 2, 3);
  box(4, 9, 0xb9c8ff, 11, 1, -6);
  box(6, 2, 0xffffff, 3, 4, 12);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.035).texture; pm.dispose();
  return env;
}

export function initBloom(root) {
  /* everything the opening needs before the loader lifts: each load reports in */
  const need = { moon: 0, name: 0, body: 0, hand: 0, map: 0, frames: 0 };
  const tell = (pct) => { window.__bloomPct = pct; window.dispatchEvent(new CustomEvent("r7d:progress", { detail: pct })); };
  const done = (k) => { need[k] = 1; const n = Object.values(need).reduce((a, b) => a + b, 0), t = Object.keys(need).length; tell(Math.round(60 + 40 * n / t)); if (n === t) { root.classList.add("is-ready"); window.dispatchEvent(new Event("r7d:ready")); } };
  window.__bloomDone = done;
  if (!root) return;
  const cv = root.querySelector(".bloom__gl");
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }); }
  catch (e) { root.classList.add("is-flat"); return; }
  renderer.setClearColor(0x060408, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  if ("transmissionResolutionScale" in renderer) renderer.transmissionResolutionScale = 0.75;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 200);

  const veins = veinMaps();
  /* blown glass: light goes through it and bends, splits a little at the
     edges, is tinted rose by the thickness it crosses, and the lit heart of
     the flower shows through every petal */
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, transmission: 1, thickness: 0.22, roughness: 0.05, ior: 1.5, dispersion: 6,
    attenuationColor: new THREE.Color(0xffe0ea), attenuationDistance: 6,
    specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.04,
    iridescence: 0.5, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 700],
    sheen: 0.3, sheenColor: new THREE.Color(0xffd8e6), sheenRoughness: 0.3,
    normalMap: veins.normal, normalScale: new THREE.Vector2(0.55, 0.55),
    emissive: 0xffffff, emissiveMap: veins.glow, emissiveIntensity: 1.1,
    side: THREE.DoubleSide, envMapIntensity: 2,
  });
  /* a bright rim where the glass turns away, the way thick glass edges catch light */
  glass.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>",
      "float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);\n" +
      "totalEmissiveRadiance += vec3(1.0, 0.86, 0.95) * rim * 0.55;\n#include <lights_physical_fragment>");
  };
  const flower = new THREE.Group(); scene.add(flower);

  /* three rings, outer first; each opens a little after the one outside it */
  const RINGS = [
    { n: 8, L: 1.3, W: 0.8, r: 0.17, shut: 0.22, open: 1.18, lag: 0, cup: 0.42, curl: 0.22 },
    { n: 8, L: 1.24, W: 0.78, r: 0.15, shut: 0.16, open: 0.9, lag: 0.08, cup: 0.45, curl: 0.16 },
    { n: 8, L: 1.14, W: 0.74, r: 0.06, shut: 0.1, open: 0.64, lag: 0.16, cup: 0.48, curl: 0.1 },
    { n: 6, L: 1.0, W: 0.7, r: 0.09, shut: 0.05, open: 0.4, lag: 0.24, cup: 0.52, curl: 0.04 },
    { n: 5, L: 0.82, W: 0.62, r: 0.12, shut: 0.02, open: 0.2, lag: 0.32, cup: 0.56, curl: 0 },
  ];
  const petals = [];
  RINGS.forEach((R, k) => {
    for (let i = 0; i < R.n; i++) {
      const geo = petalGeometry(R.L * (0.95 + Math.random() * 0.1), R.W * (0.94 + Math.random() * 0.12), R.cup, R.curl, i + k * 10);
      const turn = new THREE.Group();
      turn.rotation.y = (i / R.n) * Math.PI * 2 + (k % 2) * Math.PI / R.n + k * 0.11;
      const hinge = new THREE.Group(); hinge.position.set(0, -0.05 + k * 0.03, R.r); turn.add(hinge);
      const m = new THREE.Mesh(geo, glass); m.rotation.z = (Math.random() - 0.5) * 0.08; hinge.add(m);
      flower.add(turn);
      petals.push({ hinge, R, phase: Math.random() * 6.28 });
    }
  });

  /* the seed pod, its seeds lit, and a ring of stamens round it */
  const podMat = new THREE.MeshPhysicalMaterial({ color: 0xffb6cf, roughness: 0.3, clearcoat: 1, emissive: 0xff8fb8, emissiveIntensity: 1.1 });
  const podG = new THREE.Group(); flower.add(podG);
  const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.09, 0.26, 40), podMat); pod.position.y = 0.36; podG.add(pod);
  const seedMat = new THREE.MeshBasicMaterial({ color: 0xfff0f4 });
  for (let i = 0; i < 21; i++) {
    const a = i * 2.39996, r = i ? 0.03 + 0.12 * Math.sqrt(i / 20) : 0;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), seedMat);
    s.position.set(Math.cos(a) * r, 0.492, Math.sin(a) * r); podG.add(s);
  }
  const stamenMat = new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true });
  const stamens = new THREE.Group(); flower.add(stamens);
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * Math.PI * 2 + Math.random() * 0.05, len = 0.26 + Math.random() * 0.22;
    const g = new THREE.Group(); g.rotation.y = a; g.position.y = 0.26;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0026, len, 4), stamenMat);
    st.position.set(0, len / 2, 0.17); st.rotation.x = 0.25 + Math.random() * 0.45;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 5), tipMat);
    tip.position.set(0, len, 0); st.add(tip);
    g.add(st); stamens.add(g);
  }
  /* the eye at the heart of it, which rises when you come close: a white
     with its top cut away, the iris under a clear cornea, a pupil that
     breathes. It looks where the pointer is. */
  const EYE = 0.22, IRIS = 0.13, cap = Math.asin(IRIS / EYE), irisY = EYE * Math.cos(cap);
  const eye = new THREE.Group(); eye.visible = false; scene.add(eye);
  const look = new THREE.Group(); eye.add(look);
  look.add(new THREE.Mesh(new THREE.SphereGeometry(EYE, 64, 40, 0, Math.PI * 2, cap, Math.PI - cap),
    new THREE.MeshPhysicalMaterial({ color: 0xf6eee8, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.1, sheen: 0.5, sheenColor: new THREE.Color(0xffc8c8), emissive: 0xfff0ec, emissiveIntensity: 0.22 })));
  const irisTex = irisTexture();
  const iris = new THREE.Mesh(new THREE.CircleGeometry(IRIS, 72), new THREE.MeshStandardMaterial({ map: irisTex, emissiveMap: irisTex, emissive: 0xffffff, emissiveIntensity: 0.16, roughness: 0.55 }));
  iris.rotation.x = -Math.PI / 2; iris.position.y = irisY; look.add(iris);
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.042, 48), new THREE.MeshBasicMaterial({ color: 0x020101 }));
  pupil.rotation.x = -Math.PI / 2; pupil.position.y = irisY + 0.0015; look.add(pupil);
  const cTheta = 1.0, cR = IRIS / Math.sin(cTheta);
  const cornea = new THREE.Mesh(new THREE.SphereGeometry(cR, 64, 24, 0, Math.PI * 2, 0, cTheta),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.04, roughness: 0, ior: 1.376, clearcoat: 1, clearcoatRoughness: 0, specularIntensity: 1, envMapIntensity: 2.2 }));
  cornea.position.y = irisY - cR * Math.cos(cTheta); look.add(cornea);
  let mx = 0, my = 0, gx = 0, gy = 0, nextDart = 0;
  window.addEventListener("pointermove", (e) => { mx = e.clientX / window.innerWidth * 2 - 1; my = e.clientY / window.innerHeight * 2 - 1; }, { passive: true });

  const glowTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,210,170,1)"); r.addColorStop(0.35, "rgba(255,150,140,0.35)"); r.addColorStop(1, "rgba(255,120,140,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.position.y = 0.45; glow.scale.setScalar(0.75); flower.add(glow);
  const core = new THREE.PointLight(0xffb27a, 5, 4, 1.4); core.position.y = 0.42; flower.add(core);

  /* the stem, in the same glass, bending down out of frame */
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0), new THREE.Vector3(0.04, -0.9, 0.02), new THREE.Vector3(-0.1, -2, -0.04), new THREE.Vector3(0.06, -3.4, 0.05),
    new THREE.Vector3(-0.05, -5.2, 0), new THREE.Vector3(0.07, -7.4, -0.04), new THREE.Vector3(-0.04, -12, 0.03), new THREE.Vector3(0.05, -20, 0), new THREE.Vector3(0, -40, 0),
  ]);
  /* the stem and the cup the petals grow from: pale glass, lit evenly, bright at the edges */
  const stemGlass = glass.clone(); stemGlass.onBeforeCompile = glass.onBeforeCompile;
  stemGlass.emissiveMap = null; stemGlass.normalMap = null; stemGlass.emissive = new THREE.Color(0xffdde6); stemGlass.emissiveIntensity = 0.2;
  stemGlass.attenuationColor = new THREE.Color(0xffeef2); stemGlass.attenuationDistance = 8;
  const cupProfile = [[0.046, -0.36], [0.05, -0.26], [0.075, -0.17], [0.12, -0.09], [0.165, -0.03], [0.185, 0.02], [0.17, 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
  const cupMat = stemGlass.clone(); cupMat.onBeforeCompile = glass.onBeforeCompile; cupMat.emissive = new THREE.Color(0xffe2cc); cupMat.emissiveIntensity = 0.32; cupMat.side = THREE.DoubleSide;
  flower.add(new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 48), cupMat));
  flower.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 220, 0.045, 14), stemGlass));

  /* ═══ the story after the flower ═══════════════════════════════════
     Two worlds: the flower (with the eye in it), and space, where the
     big bang, the cell and its division happen. A black veil covers the
     dive through the pupil; a white one the burst of the cells. */
  const ramp = (x, a, b) => clamp((x - a) / (b - a));
  const lerp = (a, b, k) => a + (b - a) * k;
  const flowerWorld = new THREE.Group(); scene.add(flowerWorld);
  scene.remove(flower); flowerWorld.add(flower);
  scene.remove(eye); flowerWorld.add(eye);
  const space = new THREE.Group(); space.visible = false; scene.add(space);

  /* a field of the same lotus: a few in glass between the camera and
     this one, which it passes on the way in; many more far behind, drawn
     from a blurred picture of this one, as a lens out of focus sees them */
  petals.forEach(({ hinge, R }) => { hinge.rotation.x = R.shut + (R.open - R.shut) * 0.85; });
  const NEAR = [];
  {
    const want = window.innerWidth < 700 ? 10 : 24; let guard = 0;
    while (NEAR.length < want && guard++ < 500) {
      const x = (Math.random() - 0.5) * 20, z = -12 + Math.random() * 25, y = -0.9 + Math.random() * 0.9;
      if (Math.hypot(x, z) < 2.6) continue;                       /* room round this one */
      if (z > 0 && Math.abs(x) < 1.7 + z * 0.05) continue;         /* the camera's way in */
      if (NEAR.some(([a, , c]) => Math.hypot(a - x, c - z) < 1.75)) continue;
      NEAR.push([x, y, z, 0.8 + Math.random() * 0.35]);
    }
  }
  /* a whole lotus folded into one geometry (petals, pod, seeds, stamens),
     and its stem into another, so a field of them is a couple of draw calls */
  function bakeFlower(withStem, light) {
    flower.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(flower.matrixWorld).invert(), bodies = [], stems = [];
    flower.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      if (light) { o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius < 0.06) return; }
      let g = o.geometry.clone();
      const pr = o.geometry.parameters;
      if (light && pr && pr.widthSegments === 20 && pr.heightSegments === 40) {
        /* a petal at a fraction of its detail: every 4th column, every 5th row of its grid */
        const idx = [], C = 21;
        for (let r = 0; r < 40; r += 5) for (let c = 0; c < 20; c += 4) {
          const a = r * C + c, b = a + 4, d = a + 5 * C, e = d + 4; idx.push(a, d, b, d, e, b);
        }
        g.setIndex(idx);
      }
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      Object.keys(g.attributes).forEach((k) => { if (k !== "position" && k !== "normal") g.deleteAttribute(k); });
      const ng = g.index ? g.toNonIndexed() : g;
      (o.material === stemGlass ? stems : bodies).push(ng);
    });
    return { body: mergeGeometries(bodies), stem: withStem && stems.length ? mergeGeometries(stems) : null };
  }
  const fieldGlass = glass.clone(); fieldGlass.transmission = 0; fieldGlass.transparent = true; fieldGlass.opacity = 0.62; fieldGlass.depthWrite = false;
  fieldGlass.emissiveIntensity = 1.25; fieldGlass.emissiveMap = null; fieldGlass.normalMap = null; fieldGlass.emissive = new THREE.Color(0xffa8c4); fieldGlass.emissiveIntensity = 0.5; fieldGlass.color = new THREE.Color(0xffd6e4);
  fieldGlass.onBeforeCompile = glass.onBeforeCompile;
  const fieldStem = stemGlass.clone(); fieldStem.transmission = 0; fieldStem.transparent = true; fieldStem.opacity = 0.55; fieldStem.depthWrite = false; fieldStem.onBeforeCompile = glass.onBeforeCompile;
  let baked = null;
  const nearFlowers = [];
  function buildNear() {
    baked = baked || bakeFlower(true, true);
    const ib = new THREE.InstancedMesh(baked.body, fieldGlass, NEAR.length), is = new THREE.InstancedMesh(baked.stem, fieldStem, NEAR.length);
    NEAR.forEach(([x, y, z, k], i) => {
      dummyF.position.set(x, y, z); dummyF.scale.setScalar(k); dummyF.rotation.set(0, i * 1.7, 0); dummyF.updateMatrix();
      ib.setMatrixAt(i, dummyF.matrix); is.setMatrixAt(i, dummyF.matrix);
    });
    flowerWorld.add(ib, is); nearFlowers.push(ib, is);
  }
  const dummyF = new THREE.Object3D();
  const _unusedNear = NEAR.map(([x, y, z, k], i) => {
    return null;
  });
  /* the pond the field stands in: dark water that moves, catching light in
     ripples, and every flower mirrored under it */
  const rtR = new THREE.WebGLRenderTarget(LITE ? 320 : 640, LITE ? 320 : 640);
  rtR.texture.colorSpace = THREE.SRGBColorSpace;
  const mirCam = new THREE.PerspectiveCamera();
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const clipP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function mirrorWater() {
    return new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uTex: { value: rtR.texture }, uTM: { value: new THREE.Matrix4() }, uMoon: { value: new THREE.Vector3(-0.6, 6.4, -20) }, uBio: { value: 1 } },
      vertexShader: "uniform mat4 uTM; varying vec4 vUv; varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vUv = uTM * w; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: [
        "uniform float uT; uniform sampler2D uTex; uniform vec3 uMoon; uniform float uBio; varying vec4 vUv; varying vec3 vW;",
        "float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }",
        "float specks(vec2 q, float sc, float th) { vec2 c = q * sc; vec2 g = floor(c); float h = hash(g); vec2 f = fract(c) - 0.5 - (vec2(hash(g + 3.1), hash(g + 7.7)) - 0.5) * 0.7; return smoothstep(0.16, 0.0, length(f)) * step(th, h) * pow(0.5 + 0.5 * sin(uT * (1.2 + h * 2.0) + h * 40.0), 3.0); }",
        "void main() {",
        "  vec2 q = vW.xz;",
        "  vec2 n = vec2(0.0); float amp = 1.0, fr = 1.4; for (int i = 0; i < 5; i++) { float a = float(i) * 1.7; vec2 d = vec2(cos(a), sin(a)); float ph = dot(q, d) * fr + uT * (0.6 + 0.25 * float(i)); n += d * cos(ph) * amp; amp *= 0.62; fr *= 1.85; }",
        "",
        "",
        "  vec3 v = normalize(cameraPosition - vW);",
        "  float d = length(cameraPosition - vW);",
        "  float k = clamp(7.0 / d, 0.25, 1.4); vec4 uv = vUv; uv.x += n.x * uv.w * 0.004 * k; uv.y += n.y * uv.w * 0.014 * k;",
        "  vec3 refl = texture2DProj(uTex, uv).rgb;",
        "  float fres = 0.32 + 0.6 * pow(1.0 - clamp(v.y, 0.0, 1.0), 4.0);",
        "  vec3 nn = normalize(vec3(n.x * 0.09, 1.0, n.y * 0.09)); vec3 rr = reflect(-v, nn);",
        "  float moonRoad = pow(max(dot(rr, normalize(uMoon - vW)), 0.0), 900.0) * 3.0 + pow(max(dot(rr, normalize(uMoon - vW)), 0.0), 60.0) * 0.12;",
        "  float spark = moonRoad;",
        "  vec3 col = mix(vec3(0.01, 0.012, 0.022), vec3(0.03, 0.03, 0.05), fres) + refl * fres * vec3(0.86, 0.88, 1.0) + vec3(1.0, 0.94, 0.88) * spark;",
        "  vec2 qb = q + n * 0.04 + vec2(uT * 0.05, -uT * 0.03);",
        "  float bio = specks(qb, 4.0, 0.7) * 2.6 + specks(qb + 9.0, 9.0, 0.62) * 1.6 + specks(qb + 3.0, 18.0, 0.55) * 0.9;",
        "  float drift = pow(0.5 + 0.5 * sin(qb.x * 0.6 + uT * 0.2) * sin(qb.y * 0.8 - uT * 0.17), 4.0) * 0.18;",
        "  col += vec3(0.12, 0.72, 1.0) * (bio + drift) * uBio * exp(-d * 0.03);",
        "  gl_FragColor = vec4(col, 1.0);",
        "}"].join("\n"),
    });
  }
  function renderMirror(water) {
    const wy = water.getWorldPosition(tmpV).y;
    camera.updateMatrixWorld();
    mirCam.copy(camera);
    mirCam.position.copy(camera.position); mirCam.position.y = 2 * wy - camera.position.y;
    const dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = -dir.y;
    mirCam.up.set(0, -1, 0);
    mirCam.lookAt(mirCam.position.clone().add(dir));
    mirCam.updateMatrixWorld(); mirCam.updateProjectionMatrix();
    water.material.uniforms.uTM.value.copy(bias).multiply(mirCam.projectionMatrix).multiply(mirCam.matrixWorldInverse);
    water.visible = false;
    clipP.constant = -wy;
    const prevClip = renderer.clippingPlanes, prevFog = scene.fog;
    renderer.clippingPlanes = [clipP];
    const hid = pool.filter((m) => m.visible); hid.forEach((m) => (m.visible = false));
    renderer.setRenderTarget(rtR); renderer.clear(); renderer.render(scene, mirCam); renderer.setRenderTarget(null);
    hid.forEach((m) => (m.visible = true));
    renderer.clippingPlanes = prevClip; scene.fog = prevFog;
    water.visible = true;
  }
  const WY = -2.2;
  const waterMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    vertexShader: "varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: [
      "uniform float uT; varying vec3 vW;",
      "void main() {",
      "  float r = sin(vW.x * 2.6 + uT * 0.5) * sin(vW.z * 2.1 - uT * 0.35) + 0.45 * sin((vW.x * 0.7 + vW.z) * 6.5 + uT * 1.1) + 0.25 * sin(vW.x * 13.0 - vW.z * 4.0 + uT * 1.7);",
      "  float spark = smoothstep(1.05, 1.5, r);",
      "  float d = length(vW.xz);",
      "  float near = exp(-d * 0.05);",
      "  vec3 col = vec3(0.02, 0.016, 0.026) + vec3(1.0, 0.82, 0.9) * spark * 0.28 * near;",
      "  gl_FragColor = vec4(col, 0.7 + 0.25 * (1.0 - near) + spark * 0.2);",
      "}"].join("\n"),
    transparent: true, depthWrite: false,
  });
  const pondWater = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), mirrorWater());
  pondWater.rotation.x = -Math.PI / 2; pondWater.position.y = WY; pondWater.renderOrder = 2; flowerWorld.add(pondWater);
  const mirror = new THREE.Group(); mirror.visible = false;

  { const D = []; mirror.traverse((o) => { if (o.isMesh && o.material === stemGlass) D.push(o); }); D.forEach((o) => o.parent.remove(o)); }
  const farFlowers = [];
  let farTex = null;
  function snapFlower() {
    /* one picture of the open flower on black, stem and all, for the soft field behind */
    const keep = []; scene.children.forEach((o) => { if (o !== flowerWorld) { keep.push([o, o.visible]); o.visible = false; } });
    nearFlowers.forEach((f) => (f.visible = false)); eye.visible = false;
    camera.position.set(0, 0.9, 9); camera.lookAt(0, -1.3, 0); camera.updateMatrixWorld();
    renderer.render(scene, camera);
    const pics = [3, 9].map((blur) => {
      const W = 256, H = 416, c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d"), sh = cv.height * 0.98, sw = sh * W / H;
      g.filter = "blur(" + blur + "px)";
      g.drawImage(cv, (cv.width - sw) / 2, cv.height * 0.01, sw, sh, 0, 0, W, H);
      g.filter = "none"; g.globalCompositeOperation = "destination-in";
      const fade = g.createLinearGradient(0, 0, 0, H); fade.addColorStop(0, "rgba(0,0,0,1)"); fade.addColorStop(0.55, "rgba(0,0,0,1)"); fade.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fade; g.fillRect(0, 0, W, H);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    });
    keep.forEach(([o, v]) => (o.visible = v)); nearFlowers.forEach((f) => (f.visible = true));
    const add = (n, tex, z0, z1, op) => {
      for (let i = 0; i < n; i++) {
        const sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op * (0.55 + Math.random() * 0.45), fog: true }));
        const z = z0 + Math.random() * (z1 - z0), spread = 8 + (-z) * 1.1;
        const w = 2.2 + Math.random() * 1.4;
        sm.scale.set(w, w * 1.625, 1);
        sm.position.set((Math.random() - 0.5) * 2 * spread, -0.6 + Math.random() * 1.4 - w * 0.45, z);
        sm.userData.ph = Math.random() * 6.28;
        flowerWorld.add(sm); farFlowers.push(sm);
      }
    };
    add(window.innerWidth < 700 ? 30 : 60, pics[0], -13, -4, 0.5);
    add(window.innerWidth < 700 ? 50 : 90, pics[1], -52, -12, 0.6);
  }
  const fog = new THREE.FogExp2(0x060408, 0.028);

  /* petals on the wind: one pool, used by every scene */
  const NP = 72, pool = [];
  const pgeo = [petalGeometry(0.4, 0.26, 0.45, 0.05, 7), petalGeometry(0.34, 0.24, 0.5, 0.08, 3), petalGeometry(0.46, 0.3, 0.4, 0.04, 11)];
  for (let i = 0; i < NP; i++) {
    const m = new THREE.Mesh(pgeo[i % 3], glass);
    const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    m.userData = { r1: Math.random(), r2: Math.random(), r3: Math.random(), ph: Math.random() * 6.28, sp: 0.5 + Math.random(), dir: d };
    m.visible = false; scene.add(m); pool.push(m);
  }

  /* dust in the dark, in both worlds */
  const N = 900, dp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const r = 9 + Math.random() * 10, a = Math.random() * 6.283, y = (Math.random() - 0.5) * 16; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = y; dp[i * 3 + 2] = Math.sin(a) * r; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.04, map: glowTex, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  /* the big bang, and later the burst: points flung out from one place,
     white hot first, cooling into gold, rose and blue */
  function burstPoints(n, spread, spiral = false) {
    const g = new THREE.BufferGeometry(), dir = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n);
    const pal = [[1, 1, 1], [1, 0.85, 0.55], [1, 0.62, 0.78], [0.62, 0.74, 1], [1, 0.74, 0.42]];
    for (let i = 0; i < n; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const sp = Math.pow(Math.random(), 0.55) * spread;
      if (spiral) {
        /* four arms winding out from the centre, a bright bulge, a thin disc */
        const r = Math.pow(Math.random(), 0.7) * spread, arm = (i % 4) * Math.PI / 2;
        const th = arm + r * 1.15 + (Math.random() - 0.5) * (0.35 + 0.5 / (r + 0.6));
        const bulge = r < spread * 0.12 ? 1 : 0.18;
        dir[i * 3] = Math.cos(th) * r; dir[i * 3 + 1] = (Math.random() - 0.5) * bulge * (0.3 + spread * 0.12); dir[i * 3 + 2] = Math.sin(th) * r;
      } else { dir[i * 3] = v.x * sp; dir[i * 3 + 1] = v.y * sp * 0.8; dir[i * 3 + 2] = v.z * sp; }
      const c = pal[(Math.random() * pal.length) | 0]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      sz[i] = Math.random() < 0.04 ? 3 + Math.random() * 3 : 0.6 + Math.random() * 1.6;
    }
    g.setAttribute("position", new THREE.BufferAttribute(dir, 3));
    g.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 1 }, uPx: { value: 1 }, uB: { value: 1 } },
      vertexShader: [
        "attribute vec3 aCol; attribute float aSize; uniform float uT; uniform float uPx; uniform float uB; varying vec3 vC; varying float vB;",
        "void main() {",
        "  float k = 1.0 - exp(-uT * 3.0);",
        "  vec3 p = position * k;",
        "  float a = uT * 0.12 * length(position);",
        "  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0);",
        "  gl_Position = projectionMatrix * mv;",
        "  float heat = exp(-uT * 2.5);",
        "  gl_PointSize = aSize * uPx * (1.4 + 4.0 * heat) * (16.0 / max(0.5, -mv.z)) * uB; vB = uB;",
        "  vC = mix(aCol, vec3(1.0, 0.96, 0.88), heat);",
        "}"].join("\n"),
      fragmentShader: [
        "uniform float uA; varying vec3 vC; varying float vB;",
        "void main() {",
        "  float r = length(gl_PointCoord - 0.5);",
        "  float a = smoothstep(0.5, 0.0, r); a *= a; a /= vB * vB;",
        "  gl_FragColor = vec4(vC * a * uA, a * uA);",
        "}"].join("\n"),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; return pts;
  }
  const bang = burstPoints(18000, 6, true); bang.rotation.x = 1.05; space.add(bang);
  const burst = burstPoints(3500, 13); space.add(burst);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xfff1e0 }));
  space.add(flash);

  /* a human cell in the same glass: a membrane, a nucleus lit gold, a
     nucleolus, mitochondria, a haze of ribosomes. It lights from inside
     when the petals reach it. */
  function blob(r, seg, amp, f) {
    const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), pos = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).normalize();
      const d = 1 + amp * Math.sin(v.x * f + 1.3) * Math.sin(v.y * f * 1.2 + 0.4) * Math.sin(v.z * f * 0.9 + 2.1);
      pos.setXYZ(i, v.x * r * d, v.y * r * d, v.z * r * d);
    }
    g.computeVertexNormals(); return g;
  }
  function glassLike(emissive, ei, att, dist, thick) {
    const m = glass.clone(); m.onBeforeCompile = glass.onBeforeCompile;
    m.emissiveMap = null; m.normalMap = null; m.emissive = new THREE.Color(emissive); m.emissiveIntensity = ei;
    m.attenuationColor = new THREE.Color(att); m.attenuationDistance = dist; m.thickness = thick; m.side = THREE.FrontSide;
    return m;
  }
  const cellGlass = glassLike(0xffb8cc, 0.03, 0xffe6ee, 9, 0.25); cellGlass.iridescence = 0.8; cellGlass.roughness = 0.03;
  const nucMat = new THREE.MeshPhysicalMaterial({ color: 0xf2e8ff, roughness: 0.2, clearcoat: 1, emissive: 0xd8c4ff, emissiveIntensity: 1.2 });
  const orgMat = new THREE.MeshPhysicalMaterial({ color: 0xffb3c9, roughness: 0.3, clearcoat: 1, emissive: 0xff8fb0, emissiveIntensity: 0.3 });
  const cell = new THREE.Group(); cell.visible = false; space.add(cell);
  cell.add(new THREE.Mesh(blob(1, 96, 0.035, 3), cellGlass));
  const nucleus = new THREE.Mesh(blob(0.36, 64, 0.06, 4), nucMat); nucleus.position.set(0, 0, 0); nucleus.scale.setScalar(0.32); cell.add(nucleus);
  /* Tesla-coil arcs: jagged, branching, flickering, each ending in a spark on the glass */
  const ARCS = 11, SEG = 22, arcs = [];
  const arcCore = new THREE.LineBasicMaterial({ color: 0xf4ecff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
  const arcGlow = new THREE.LineBasicMaterial({ color: 0xb48cff, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
  for (let i = 0; i < ARCS; i++) {
    const mk = (mat) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(SEG * 3), 3)); const l = new THREE.Line(g, mat); l.frustumCulled = false; l.renderOrder = 20; cell.add(l); return l; };
    const core = mk(arcCore), glowL = mk(arcGlow), br = mk(arcGlow);
    const tip = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xd9c4ff, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); tip.renderOrder = 20;
    tip.scale.setScalar(0.22); cell.add(tip);
    arcs.push({ core, glowL, br, tip, end: new THREE.Vector3(1, 0, 0), next: 0 });
  }
  const plasma = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xe6d6ff, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); plasma.renderOrder = 20;
  plasma.scale.setScalar(0.75); cell.add(plasma);
  const jag = new THREE.Vector3();
  function bolt(line, a, b, amp, n = SEG) {
    const pa = line.geometry.attributes.position;
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1), w = Math.sin(Math.PI * u);
      jag.lerpVectors(a, b, u).add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(amp * w));
      pa.setXYZ(k, jag.x, jag.y, jag.z);
    }
    for (let k = n; k < SEG; k++) pa.setXYZ(k, b.x, b.y, b.z);
    pa.needsUpdate = true;
  }
  const origin = new THREE.Vector3();
  /* the discharge drawn as real lightning: each bolt split again and again
     by midpoint displacement, forking as it goes, a purple glow round a
     white-hot core; redrawn a dozen times a second onto a disc that faces
     the camera inside the glass */
  /* three canvases: the sharp bolts (kept a moment, fading, as the eye
     keeps a flash), and the final picture, built as a wide violet bloom, a
     tighter glow and the sharp white-hot cores on top */
  const S0 = 640;
  const BC = document.createElement("canvas"); BC.width = BC.height = S0; const bx = BC.getContext("2d");
  const LC = document.createElement("canvas"); LC.width = LC.height = S0;
  const lx = LC.getContext("2d"), lightTex = new THREE.CanvasTexture(LC); lightTex.colorSpace = THREE.SRGBColorSpace;
  const lightning = new THREE.Sprite(new THREE.SpriteMaterial({ map: lightTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
  lightning.scale.setScalar(2.05); lightning.renderOrder = 21; cell.add(lightning);
  arcs.forEach((A) => { A.core.visible = A.glowL.visible = A.br.visible = false; A.core.parent.remove(A.core); A.glowL.parent.remove(A.glowL); A.br.parent.remove(A.br); A.tip.material.opacity = 0; });
  const bolts = Array.from({ length: 8 }, (_, i) => ({ a: (i / 8) * 6.283 + Math.random(), drift: (Math.random() - 0.5) * 2, life: 0 }));
  function path(x0, y0, x1, y1, rough, depth, out) {
    if (depth === 0) { out.push([x1, y1]); return; }
    const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / (L || 1), ny = (x1 - x0) / (L || 1);
    const off = (Math.random() - 0.5) * rough * L;
    const mx = (x0 + x1) / 2 + nx * off, my = (y0 + y1) / 2 + ny * off;
    path(x0, y0, mx, my, rough, depth - 1, out); path(mx, my, x1, y1, rough, depth - 1, out);
  }
  /* a tapering stroke: thick and bright at the root, thin at the tip */
  function strokeBolt(x0, y0, x1, y1, w, gen, bright) {
    const pts = [[x0, y0]]; path(x0, y0, x1, y1, gen ? 0.5 : 0.38, gen ? 5 : 7, pts);
    const n = pts.length;
    for (let k = 1; k < n; k++) {
      const u = k / n, ww = w * (1 - 0.75 * u);
      bx.beginPath(); bx.moveTo(pts[k - 1][0], pts[k - 1][1]); bx.lineTo(pts[k][0], pts[k][1]);
      bx.lineWidth = ww * 2.4; bx.strokeStyle = "rgba(186,130,255," + (0.5 * bright).toFixed(3) + ")"; bx.stroke();
      bx.lineWidth = Math.max(0.5, ww * 0.8); bx.strokeStyle = "rgba(255,250,255," + (0.95 * bright).toFixed(3) + ")"; bx.stroke();
    }
    if (gen < 4) for (let k = 3; k < n - 3; k++) {
      if (Math.random() < (gen === 0 ? 0.045 : gen === 1 ? 0.035 : 0.025)) {
        const [qx, qy] = pts[k], dir = Math.atan2(pts[k + 1][1] - qy, pts[k + 1][0] - qx), ang = dir + (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.7);
        const len = Math.hypot(x1 - qx, y1 - qy) * (0.3 + Math.random() * 0.5);
        strokeBolt(qx, qy, qx + Math.cos(ang) * len, qy + Math.sin(ang) * len, w * 0.5, gen + 1, bright * 0.85);
      }
    }
    return pts[n - 1];
  }
  function compose() {
    const S = S0, c = S / 2;
    lx.globalCompositeOperation = "source-over"; lx.clearRect(0, 0, S, S);
    lx.globalCompositeOperation = "lighter";
    lx.filter = "blur(18px)"; lx.globalAlpha = 0.9; lx.drawImage(BC, 0, 0);
    lx.filter = "blur(5px)"; lx.globalAlpha = 0.85; lx.drawImage(BC, 0, 0);
    lx.filter = "none"; lx.globalAlpha = 1; lx.drawImage(BC, 0, 0);
    const g = lx.createRadialGradient(c, c, 0, c, c, S * 0.13);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.3, "rgba(232,210,255,0.85)"); g.addColorStop(1, "rgba(150,90,255,0)");
    lx.fillStyle = g; lx.beginPath(); lx.arc(c, c, S * 0.13, 0, 6.283); lx.fill();
    lightTex.needsUpdate = true;
  }
  /* the same discharge in every dividing cell, and one great one when they burst */
  const splitL = Array.from({ length: 24 }, () => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lightTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); sp.renderOrder = 21; sp.visible = false; space.add(sp); return sp; });
  const burstL = new THREE.Sprite(new THREE.SpriteMaterial({ map: lightTex, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, color: 0xe8dcff })); burstL.renderOrder = 21; burstL.visible = false; space.add(burstL);
  let nextDraw = 0;
  function drawLightning(t, on) {
    const S = S0, c = S / 2, R = S * 0.47;
    /* what was drawn fades rather than vanishing */
    bx.globalCompositeOperation = "destination-out"; bx.fillStyle = "rgba(0,0,0,0.55)"; bx.fillRect(0, 0, S, S);
    bx.globalCompositeOperation = "lighter"; bx.lineCap = "round"; bx.lineJoin = "round";
    bolts.forEach((b) => {
      b.life -= 1;
      if (b.life <= 0) { b.a += b.drift * 0.25 + (Math.random() - 0.5) * 0.9; b.life = 1 + ((Math.random() * 3) | 0); }
      else b.a += (Math.random() - 0.5) * 0.08;
      if (Math.random() < 0.2) return;                       /* not every bolt in every frame: it flickers */
      const r = R * (0.88 + Math.random() * 0.1), bright = on * (0.65 + Math.random() * 0.35);
      const [ex, ey] = strokeBolt(c, c, c + Math.cos(b.a) * r, c + Math.sin(b.a) * r, 3.4 * on, 0, bright);
      /* where it lands on the glass, a small hot splash */
      const sp = bx.createRadialGradient(ex, ey, 0, ex, ey, 16); sp.addColorStop(0, "rgba(255,245,255," + (0.9 * bright).toFixed(3) + ")"); sp.addColorStop(1, "rgba(160,100,255,0)");
      bx.fillStyle = sp; bx.beginPath(); bx.arc(ex, ey, 16, 0, 6.283); bx.fill();
    });
    /* now and then one great strike, much brighter */
    if (Math.random() < 0.12) { const a = Math.random() * 6.283; strokeBolt(c, c, c + Math.cos(a) * R * 0.97, c + Math.sin(a) * R * 0.97, 5.5 * on, 0, 1.2); }
    compose();
  }
  function stepArcs(t, on) {
    if (t > nextDraw) { nextDraw = t + 0.05; drawLightning(t, on); }
    lightning.material.opacity = Math.min(1, 0.4 + on);
    plasma.material.opacity = 0.35 * on;
    return;
    plasma.material.opacity = on * (0.75 + 0.25 * Math.random());
    arcs.forEach((A, i) => {
      if (t > A.next) {
        /* the end wanders over the wall, now and then jumping somewhere new */
        if (Math.random() < 0.25) A.end.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
        else A.end.add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.35));
        A.end.normalize().multiplyScalar(0.97);
        A.next = t + 0.04 + Math.random() * 0.06;
        bolt(A.core, origin, A.end, 0.22); bolt(A.glowL, origin, A.end, 0.26);
        const mid = new THREE.Vector3().lerpVectors(origin, A.end, 0.45 + Math.random() * 0.2);
        const off = A.end.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.8)).normalize().multiplyScalar(0.9);
        bolt(A.br, mid, off, 0.16, 12);
        A.tip.position.copy(A.end);
      }
      const f = on * (0.55 + 0.45 * Math.random());
      A.core.material.opacity = 1; A.core.visible = A.glowL.visible = f > 0.05; A.br.visible = f > 0.05 && i % 2 === 0;
      A.tip.material.opacity = f * 0.8;
    });
    arcCore.opacity = on;
  }
  const nucleolus = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xff9fc0 }));
  nucleolus.position.set(0.18, 0.09, 0.07); nucleolus.visible = false; cell.add(nucleolus);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 6, 12), orgMat);
    const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = 0.5 + Math.random() * 0.32, q = Math.sqrt(1 - z * z);
    m.position.set(Math.cos(a) * q * r, z * r, Math.sin(a) * q * r);
    m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3); m.visible = false; cell.add(m);
  }
  {
    const n = 600, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.42 + Math.random() * 0.5); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    cell.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd99a, size: 0.014, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));
  }
  const cellLight = new THREE.PointLight(0xffc6a0, 0, 5, 1.5); cell.add(cellLight);
  const cellHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  cellHalo.scale.setScalar(4.2); cell.add(cellHalo);

  /* division: a binary tree of positions, six generations deep */
  const GEN = 6, MAXC = 64;
  const memI = new THREE.InstancedMesh(blob(1, 48, 0.03, 3), cellGlass, MAXC); memI.count = 0; memI.frustumCulled = false; space.add(memI);
  const nucI = new THREE.InstancedMesh(blob(0.11, 24, 0.05, 4), nucMat, MAXC); nucI.count = 0; nucI.frustumCulled = false; space.add(nucI);
  const sc = (g) => 1.6 * Math.pow(0.78, g);
  const tree = [[new THREE.Vector3()]];
  for (let g = 1; g <= GEN; g++) {
    tree[g] = [];
    for (let i = 0; i < (1 << (g - 1)); i++) {
      const ax = new THREE.Vector3(Math.random() - 0.5, (Math.random() - 0.5) * 0.7, Math.random() - 0.5).normalize();
      const sep = sc(g) * 1.05;
      tree[g][i * 2] = tree[g - 1][i].clone().addScaledVector(ax, -sep);
      tree[g][i * 2 + 1] = tree[g - 1][i].clone().addScaledVector(ax, sep);
    }
  }
  const dummy = new THREE.Object3D(), tmpV = new THREE.Vector3();

  /* a person in the same glass, floating in the air: tapered tubes for
     the limbs, a turned body, a light in the chest that shows through */
  function limb(points, r0, r1, seg = 40) {
    const curve = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(q[0], q[1], q[2])));
    const RS = 14, geo = new THREE.TubeGeometry(curve, seg, 1, RS, false), pos = geo.attributes.position;
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      const u = i / seg; curve.getPointAt(u, c);
      const r = lerp(r0, r1, u) * (1 + 0.1 * Math.sin(Math.PI * u));
      for (let j = 0; j <= RS; j++) { const k = i * (RS + 1) + j; v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, v.x, v.y, v.z); }
    }
    geo.computeVertexNormals(); return geo;
  }
  const humanMat = glassLike(0xffd6e0, 0.1, 0xffe3ec, 5, 0.45); humanMat.iridescence = 0.7; humanMat.transparent = true;
  const human = new THREE.Group(); human.visible = false; space.add(human);
  const part = (geo, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, humanMat); m.position.set(x, y, z); human.add(m); return m; };
  const body = part(new THREE.LatheGeometry([[0.001, -0.06], [0.12, -0.04], [0.16, 0.06], [0.15, 0.2], [0.125, 0.31], [0.145, 0.43], [0.18, 0.53], [0.19, 0.6], [0.16, 0.665], [0.07, 0.7], [0.048, 0.72]].map(([r, y]) => new THREE.Vector2(r, y)), 48));
  body.scale.z = 0.62;
  part(new THREE.CylinderGeometry(0.045, 0.052, 0.12, 24), 0, 0.76, 0);
  const head = part(new THREE.SphereGeometry(0.11, 40, 32), 0, 0.89, 0.01); head.scale.set(0.92, 1.18, 1.02); head.rotation.x = -0.15;
  const sym = (f) => { f(-1); f(1); };
  sym((sd) => {
    part(limb([[0.17 * sd, 0.6, 0], [0.34 * sd, 0.38, 0.05], [0.5 * sd, 0.17, 0.1]], 0.052, 0.03));
    part(new THREE.SphereGeometry(0.056, 24, 18), 0.17 * sd, 0.6, 0);
    const hand = part(new THREE.SphereGeometry(1, 20, 16), 0.53 * sd, 0.12, 0.11); hand.scale.set(0.03, 0.068, 0.018); hand.rotation.z = 0.5 * sd;
    const kn = sd < 0 ? [-0.1, -0.44, 0.07] : [0.11, -0.4, 0.15], an = sd < 0 ? [-0.08, -0.86, -0.02] : [0.12, -0.78, 0.04];
    part(limb([[0.085 * sd, 0.0, 0], kn, an], 0.078, 0.04));
    part(new THREE.SphereGeometry(0.08, 24, 18), 0.085 * sd, 0.0, 0);
    const foot = part(new THREE.SphereGeometry(1, 20, 16), an[0], an[1] - 0.06, an[2] + 0.02); foot.scale.set(0.04, 0.09, 0.05); foot.rotation.x = 0.3;
  });
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 16), new THREE.MeshBasicMaterial({ color: 0xffdcae })); heart.position.set(0.02, 0.47, 0.02); human.add(heart);
  const heartLight = new THREE.PointLight(0xffc69a, 0, 3, 1.6); heartLight.position.copy(heart.position); human.add(heartLight);
  const heartGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  heartGlow.position.copy(heart.position); heartGlow.scale.setScalar(1.3); human.add(heartGlow);
  /* he is light more than glass: a faint body, a bright edge where it turns away */
  humanMat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_fragment>",
      "float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.4);\n" +
      "totalEmissiveRadiance += vec3(1.0, 0.82, 0.9) * rim * 2.6;\n#include <lights_physical_fragment>");
  };
  humanMat.customProgramCacheKey = () => "soul";
  humanMat.transmission = 0; humanMat.blending = THREE.AdditiveBlending; humanMat.depthWrite = false; humanMat.color = new THREE.Color(0xffe6ee); humanMat.side = THREE.FrontSide;
  /* sparks: points taken from his surface, rising off it, fading as they go */
  human.updateMatrixWorld(true);
  const parts = human.children.filter((m) => m.isMesh && m.material === humanMat);
  const NS = 4200, sp = new Float32Array(NS * 3), seed = new Float32Array(NS), vv = new THREE.Vector3();
  for (let i = 0; i < NS; i++) {
    const m = parts[(Math.random() * parts.length) | 0], pa = m.geometry.attributes.position;
    vv.fromBufferAttribute(pa, (Math.random() * pa.count) | 0).applyMatrix4(m.matrix);
    sp[i * 3] = vv.x; sp[i * 3 + 1] = vv.y; sp[i * 3 + 2] = vv.z; seed[i] = Math.random();
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
  const sparkMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 } },
    vertexShader: [
      "attribute float aSeed; uniform float uT; uniform float uPx; varying float vA; varying float vS;",
      "void main() {",
      "  float ph = fract(uT * 0.11 * (0.6 + aSeed) + aSeed * 7.0);",
      "  vec3 p = position; p.y += ph * ph * 0.7; p.xz *= 1.0 + ph * 0.45;",
      "  p.x += sin(uT * 0.9 + aSeed * 30.0) * 0.03 * ph;",
      "  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;",
      "  float tw = 0.6 + 0.4 * sin(uT * 3.0 + aSeed * 50.0);",
      "  vA = sin(3.14159 * ph) * tw; vS = aSeed;",
      "  gl_PointSize = (1.6 + 3.4 * aSeed * aSeed) * uPx * (15.0 / max(0.5, -mv.z));",
      "}"].join("\n"),
    fragmentShader: [
      "uniform float uA; varying float vA; varying float vS;",
      "void main() {",
      "  float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, r); a *= a;",
      "  vec3 c = mix(vec3(1.0, 0.82, 0.5), vec3(1.0, 0.86, 0.95), vS);",
      "  gl_FragColor = vec4(c * a * vA * uA, a * vA * uA);",
      "}"].join("\n"),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(sg, sparkMat); sparks.frustumCulled = false; human.add(sparks);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, color: 0xffb8d6 }));
  aura.position.set(0, 0.1, -0.4); aura.scale.set(2.6, 3.6, 1); human.add(aura);
  const tiltM = [0.35, -0.55, 1.15].map((a) => new THREE.Matrix4().makeRotationX(a));

  /* the AERONET years: derivations written in light, flying past the
     camera on both sides while the internship line is on screen */
  const EQS = [
    ["Beer\u2013Lambert", "I(\u03bb) = I\u2080(\u03bb) exp(\u2212\u03c4m)"],
    ["optical depth", "\u03c4(\u03bb) = \u2212 (1/m) ln( I / I\u2080 )"],
    ["\u00c5ngstr\u00f6m exponent", "\u03b1 = \u2212 ln(\u03c4\u2081/\u03c4\u2082) / ln(\u03bb\u2081/\u03bb\u2082)"],
    ["air mass", "m(\u03b8) \u2248 1 / cos \u03b8"],
    ["\u00c5ngstr\u00f6m law", "\u03c4(\u03bb) = \u03b2 \u03bb\u207b\u1d45"],
    ["single-scattering albedo", "\u03c9\u2080 = \u03c3\u209b / (\u03c3\u209b + \u03c3\u2090)"],
    ["Mie size parameter", "x = 2\u03c0r / \u03bb"],
    ["Rayleigh", "\u03c4\u1d63 \u221d \u03bb\u207b\u2074"],
    ["radiative transfer", "dI/ds = \u2212\u03ba I + j"],
    ["extinction", "\u03c3\u2091 = \u03c3\u209b + \u03c3\u2090"],
    ["photon energy", "E = h\u03bd = hc / \u03bb"],
    ["Planck", "B(\u03bb,T) = 2hc\u00b2 / [\u03bb\u2075 (exp(hc/\u03bbkT) \u2212 1)]"],
    ["asymmetry", "g = \u27e8cos \u0398\u27e9"],
    ["fine mode fraction", "\u03b7 = \u03c4_f / \u03c4"],
    ["Wien", "\u03bb\u2098\u2090\u2093 T = b"],
    ["log form", "ln \u03c4 = ln \u03b2 \u2212 \u03b1 ln \u03bb"],
  ];
  const eqCards = [];
  function drawEq(c, eq) {
    const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height);
    g.textAlign = "center"; g.fillStyle = "rgba(255,214,170,0.85)";
    g.font = "500 30px ui-monospace, Consolas, monospace"; g.fillText(eq[0].toUpperCase().split("").join(" "), 512, 58);
    g.shadowColor = "rgba(255,180,210,0.9)"; g.shadowBlur = 18; g.fillStyle = "#fff4f8";
    g.font = "300 66px 'Source Serif 4', Georgia, serif"; g.fillText(eq[1], 512, 150);
  }
  for (let i = 0; i < 26; i++) {
    const eq = EQS[i % EQS.length], c = document.createElement("canvas"); c.width = 1024; c.height = 200; drawEq(c, eq);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.51), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    const side = i % 2 ? 1 : -1;
    m.userData = { c, eq, tex, x: side * (2.2 + Math.random() * 1.8), y: (Math.random() - 0.5) * 3.2, z: -34 + i * 1.5 + Math.random(), ry: -side * (0.25 + Math.random() * 0.2) };
    m.visible = false; space.add(m); eqCards.push(m);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => eqCards.forEach((m) => { drawEq(m.userData.c, m.userData.eq); m.userData.tex.needsUpdate = true; }));

  /* a film camera in glass: the pupil becomes its lens, the view pulls
     back to see it whole, reels turning, then goes in through the lens */
  const cine = new THREE.Group(); cine.visible = false; space.add(cine);
  const CZ = 13.5; cine.position.set(0, 0, CZ); cine.rotation.y = Math.PI;
  const camGlass = humanMat.clone(); camGlass.onBeforeCompile = humanMat.onBeforeCompile; camGlass.customProgramCacheKey = () => "soul";
  camGlass.opacity = 0.3; camGlass.emissiveIntensity = 0.04; camGlass.color = new THREE.Color(0xc9b3c2); camGlass.side = THREE.DoubleSide;
  const reelGlass = camGlass.clone(); reelGlass.onBeforeCompile = humanMat.onBeforeCompile; reelGlass.customProgramCacheKey = () => "soul";
  reelGlass.emissive = new THREE.Color(0xffc77a); reelGlass.emissiveIntensity = 0.35; reelGlass.opacity = 0.7;
  const cpart = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); cine.add(m); return m; };
  {
    const sh = new THREE.Shape(), w = 0.36, h = 0.46, r = 0.12;
    sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.quadraticCurveTo(w, -h, w, -h + r); sh.lineTo(w, h - r); sh.quadraticCurveTo(w, h, w - r, h);
    sh.lineTo(-w + r, h); sh.quadraticCurveTo(-w, h, -w, h - r); sh.lineTo(-w, -h + r); sh.quadraticCurveTo(-w, -h, -w + r, -h);
    const bodyGeo = new THREE.ExtrudeGeometry(sh, { depth: 1.5, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 10 });
    bodyGeo.translate(0, 0, -0.75);
    cpart(bodyGeo, camGlass, 0, 0, 0);
  }
  const reels = [];
  [[0.5, 0.95], [-0.42, 0.95]].forEach(([z, y]) => {
    const g = new THREE.Group(); g.position.set(0, y, z); cine.add(g);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 12, 64), reelGlass); rim.rotation.y = Math.PI / 2; g.add(rim);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.05, 64), camGlass); disc.rotation.z = Math.PI / 2; g.add(disc);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 24), reelGlass); hub.rotation.z = Math.PI / 2; g.add(hub);
    for (let k = 0; k < 3; k++) {
      const hole = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.02, 8, 32), reelGlass);
      const a = k * Math.PI * 2 / 3; hole.position.set(0, Math.cos(a) * 0.26, Math.sin(a) * 0.26); hole.rotation.y = Math.PI / 2; g.add(hole);
    }
    reels.push(g);
  });
  /* film running between the reels and into the body */
  const film = new THREE.Mesh(limb([[0, 0.95, 0.5 - 0.47], [0, 0.62, 0.1], [0, 0.5, 0], [0, 0.62, -0.1], [0, 0.95, -0.42 + 0.47]], 0.012, 0.012), reelGlass); cine.add(film);
  /* the lens: a barrel, a matte hood, and a black eye in it */
  const barrel = cpart(new THREE.CylinderGeometry(0.2, 0.22, 0.42, 48, 1, true), camGlass, 0, -0.02, 0.98); barrel.rotation.x = Math.PI / 2;
  const hood = cpart(new THREE.CylinderGeometry(0.34, 0.24, 0.2, 48, 1, true), camGlass, 0, -0.02, 1.28); hood.rotation.x = Math.PI / 2;
  const lensRing = cpart(new THREE.TorusGeometry(0.2, 0.018, 12, 64), reelGlass, 0, -0.02, 1.19);
  const lensEye = cpart(new THREE.CircleGeometry(0.19, 64), new THREE.MeshBasicMaterial({ color: 0x000000 }), 0, -0.02, 1.185);
  const lensGlass = cpart(new THREE.SphereGeometry(0.2, 48, 24, 0, Math.PI * 2, 0, 0.7), camGlass, 0, -0.02, 1.05); lensGlass.rotation.x = Math.PI / 2;
  /* viewfinder and crank */
  const vf = cpart(new THREE.CylinderGeometry(0.09, 0.09, 0.42, 32, 1, true), camGlass, -0.2, 0.3, -0.98); vf.rotation.x = Math.PI / 2;
  const eyepiece = cpart(new THREE.TorusGeometry(0.11, 0.02, 12, 48), reelGlass, -0.2, 0.3, -1.2);
  const gate = cpart(new THREE.PlaneGeometry(0.34, 0.25), new THREE.MeshBasicMaterial({ color: 0xffd9b0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 0.05, 0.25);
  const gateGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6, color: 0xffcfa0 }));
  gateGlow.position.set(0, 0.05, 0.25); gateGlow.scale.setScalar(0.9); cine.add(gateGlow);
  const crank = cpart(new THREE.TorusGeometry(0.12, 0.02, 8, 32), reelGlass, 0.45, -0.1, -0.1); crank.rotation.y = Math.PI / 2;
  const cineLight = new THREE.PointLight(0xffd2b0, 3, 6, 1.4); cineLight.position.set(1.5, 1.6, 2.5); cine.add(cineLight);

  /* a director's hands, framing a shot: thumbs and forefingers make the
     rectangle, the other fingers folded. The view comes round behind them,
     to the director's eye, and goes through the frame into the bang. */
  const hands = new THREE.Group(); hands.visible = false; space.add(hands);
  hands.position.set(0, 0, CZ);
  const handMat = camGlass.clone(); handMat.onBeforeCompile = humanMat.onBeforeCompile; handMat.customProgramCacheKey = () => "soul";
  handMat.color = new THREE.Color(0xe6cbd5); handMat.opacity = 0.42; handMat.emissiveIntensity = 0.08;
  function hand() {
    const g = new THREE.Group();
    const add = (geo, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, handMat); m.position.set(x, y, z); g.add(m); return m; };
    const palm = add(new THREE.SphereGeometry(1, 32, 24), -1.0, -0.6, 0.02); palm.scale.set(0.19, 0.22, 0.075); palm.rotation.z = 0.75;
    /* forefinger up the left edge, thumb along the bottom */
    add(limb([[-0.9, -0.5, 0], [-0.86, -0.15, 0], [-0.84, 0.3, 0.01]], 0.05, 0.036));
    add(new THREE.SphereGeometry(0.037, 16, 12), -0.84, 0.3, 0.01);
    add(limb([[-1.0, -0.66, 0.04], [-0.62, -0.5, 0.02], [-0.18, -0.49, 0.01]], 0.058, 0.042));
    add(new THREE.SphereGeometry(0.043, 16, 12), -0.18, -0.49, 0.01);
    /* the other three folded in */
    [[-1.02, -0.43], [-1.12, -0.48], [-1.2, -0.56]].forEach(([x, y], k) => {
      add(limb([[x, y, 0], [x + 0.05, y + 0.12, 0.08], [x + 0.08, y + 0.05, 0.16], [x + 0.06, y - 0.06, 0.12]], 0.047 - k * 0.004, 0.035));
    });
    /* wrist and forearm, going away out of frame */
    add(limb([[-1.12, -0.74, 0.03], [-1.45, -1.15, 0.2], [-1.85, -1.75, 0.5]], 0.085, 0.11));
    return g;
  }
  const handL = new THREE.Group(), handR = new THREE.Group(); hands.add(handL, handR);

  /* real anatomy: the MakeHuman base mesh (CC0), cut to a body and a hand
     and packed small (media/human/*.bin: counts, offset and scale, int16
     positions, uint16 indices). Drawn as glass with light running in veins. */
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
  const veinMat = (scale) => new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uS: { value: scale } },
    vertexShader: [
      "varying vec3 vN; varying vec3 vV; varying vec3 vP;",
      "void main() { vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }"].join("\n"),
    fragmentShader: [
      "uniform float uT; uniform float uA; uniform float uS; varying vec3 vN; varying vec3 vV; varying vec3 vP;",
      "float line(float v, float w) { float f = abs(fract(v) - 0.5); return smoothstep(w, 0.0, f); }",
      "void main() {",
      "  vec3 p = vP * uS;",
      "  float rim = pow(1.0 - abs(dot(normalize(vV), normalize(vN))), 2.0);",
      "  float a = line(p.y * 2.2 + sin(p.x * 3.1 + p.z * 2.3) * 0.9 + sin(p.z * 5.0) * 0.25, 0.05);",
      "  float b = line(p.x * 1.7 + p.z * 1.3 + sin(p.y * 2.7) * 1.1, 0.04);",
      "  float c = line((p.x - p.z) * 2.6 + sin(p.y * 4.0 + p.x) * 0.6, 0.03);",
      "  float veins = max(a, max(b * 0.8, c * 0.6));",
      "  float pulse = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(p.y * 1.4 - uT * 1.6), 3.0);",
      "  vec3 col = vec3(1.0, 0.86, 0.92) * rim * 0.95 + vec3(1.0, 0.78, 0.45) * veins * pulse * 0.85 + vec3(0.95, 0.8, 0.9) * 0.05;",
      "  float al = clamp(rim * 0.9 + veins * pulse * 0.7 + 0.06, 0.0, 1.0) * uA;",
      "  gl_FragColor = vec4(col * uA, al);",
      "}"].join("\n"),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const bodyVein = veinMat(9), handVein = veinMat(9);
  loadMesh("media/human/human-body.bin?v=2").finally(() => done("body")).then((g) => {
    human.children.forEach((o) => { if (o.isMesh && o.material === humanMat) o.visible = false; });
    const body = new THREE.Mesh(g, bodyVein); body.position.set(0, -0.92, 0); human.add(body);
    /* the sparks now rise off the real body */
    const pa = g.attributes.position, sp = sparks.geometry.attributes.position;
    for (let i = 0; i < sp.count; i++) { const k = (Math.random() * pa.count) | 0; sp.setXYZ(i, pa.getX(k), pa.getY(k) - 0.92, pa.getZ(k)); }
    sp.needsUpdate = true; heart.position.set(0, 0.42, 0.05); heartLight.position.copy(heart.position); heartGlow.position.copy(heart.position);
    heart.scale.setScalar(0.6);
  }).catch(() => {});
  loadMesh("media/human/hand.bin?v=5").finally(() => done("hand")).then((g) => {
    /* palms to the viewer, fingers up, thumbs reaching in to make the frame */
    [[handL, 1], [handR, -1]].forEach(([h, sd]) => {
      const m = new THREE.Mesh(g, handVein); m.scale.set(sd * 0.85, 0.85, 0.85);
      m.scale.set(0.85, 0.85, 0.85); h.add(m); h.rotation.z = sd > 0 ? 0 : Math.PI;
    });
  }).catch(() => {});
  const frameLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.8, -0.45, 0), new THREE.Vector3(0.8, -0.45, 0), new THREE.Vector3(0.8, 0.45, 0), new THREE.Vector3(-0.8, 0.45, 0)]),
    new THREE.LineBasicMaterial({ color: 0xffd6a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  hands.add(frameLine);

  /* ═══ the journey: Kerala, a flight round a glass globe, London ═══ */
  const trip = new THREE.Group(); trip.visible = false; scene.add(trip);
  const lightMat = (col, op, ei) => {
    const m = humanMat.clone(); m.onBeforeCompile = humanMat.onBeforeCompile; m.customProgramCacheKey = () => "soul";
    m.color = new THREE.Color(col); m.opacity = op; m.emissiveIntensity = ei; m.side = THREE.DoubleSide; return m;
  };
  const waterPlane = () => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ color: 0x05070b, transparent: true, opacity: 0.88, depthWrite: false, depthTest: false }));
    w.rotation.x = -Math.PI / 2; w.position.y = 0.002; return w;
  };

  /* Kerala: glass coconut palms over the backwater, their reflections under it */
  const kerala = new THREE.Group(); trip.add(kerala);
  const palms = new THREE.Group(); kerala.add(palms);
  const trunkMat = lightMat(0xead6c0, 0.5, 0.12);
  const coconutMat = lightMat(0x9fbf6a, 0.45, 0.08); coconutMat.emissive = new THREE.Color(0x8fa850);
  const frondGeo = petalGeometry(1.6, 0.26, 0.2, 0.45, 5);
  [[-3.2, -1.5, 2.9, 0.16], [-1.3, -3.4, 3.5, -0.1], [0.7, -1.1, 2.6, 0.12], [2.5, -2.8, 3.2, -0.18], [4.2, -0.7, 2.4, 0.24], [-5.3, -3.6, 3.1, -0.14], [6.0, -4.2, 3.4, -0.08]].forEach(([x, z, h, lean], i) => {
    const top = [x + lean * h, h, z];
    palms.add(new THREE.Mesh(limb([[x, 0.0, z], [x + lean * h * 0.35, h * 0.5, z], top], 0.075, 0.045), trunkMat));
    const crown = new THREE.Group(); crown.position.set(top[0], top[1], top[2]); palms.add(crown);
    for (let k = 0; k < 11; k++) {
      const f = new THREE.Group(); f.rotation.y = k / 11 * Math.PI * 2 + i;
      const m = new THREE.Mesh(frondGeo, glass); m.rotation.x = 1.75 + Math.random() * 0.6; f.add(m); crown.add(f);
    }
    for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), coconutMat); const a = k * 0.8 + i; c.scale.set(1, 1.1, 1); c.position.set(Math.cos(a) * 0.1, -0.1 - (k % 3) * 0.055, Math.sin(a) * 0.1); crown.add(c); }
  });
  const palmsRefl = palms.clone(); palmsRefl.scale.y = -1; kerala.add(palmsRefl);
  const kWater = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), mirrorWater()); kWater.rotation.x = -Math.PI / 2; kWater.position.y = 0.002; kerala.add(kWater);
  palmsRefl.visible = false; kWater.renderOrder = 0;
  /* the moon, low over the backwater, and its broken road of light on the water */
  /* the moon, a real sphere: maria, thousands of craters with bright rims
     and dark floors, rays from the young ones; lit by its own sun so that
     the edge darkens and the terminator shows on one side */
  const moonTex = (() => {
    const W = 2048, H = 1024, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    g.fillStyle = "#a8a39b"; g.fillRect(0, 0, W, H);
    const blob = (x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(" + col + "," + a + ")"); gr.addColorStop(1, "rgba(" + col + ",0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.8, Math.random() * 3, 0, 6.283); g.fill(); };
    /* the dark seas */
    [[700, 380, 260], [900, 300, 200], [560, 520, 180], [1050, 470, 150], [820, 600, 160], [1500, 420, 140], [1350, 560, 120], [300, 450, 120]].forEach(([x, y, r]) => { for (let k = 0; k < 14; k++) blob(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r * 0.7, r * (0.3 + Math.random() * 0.5), "78,76,76", 0.22); });
    /* fine grain */
    const id = g.getImageData(0, 0, W, H), dd = id.data;
    for (let i = 0; i < dd.length; i += 4) { const n = (Math.random() - 0.5) * 26; dd[i] += n; dd[i + 1] += n; dd[i + 2] += n; }
    g.putImageData(id, 0, 0);
    /* craters, big to small */
    for (let i = 0; i < 3200; i++) {
      const r = Math.pow(Math.random(), 6) * 44 + 1.2, x = Math.random() * W, y = H * 0.08 + Math.random() * H * 0.84;
      const fl = g.createRadialGradient(x + r * 0.15, y + r * 0.15, 0, x, y, r);
      fl.addColorStop(0, "rgba(50,48,46,0.16)"); fl.addColorStop(0.75, "rgba(70,68,65,0.1)"); fl.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fl; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
      g.strokeStyle = "rgba(235,232,225," + (0.05 + Math.random() * 0.1).toFixed(2) + ")"; g.lineWidth = Math.max(0.5, r * 0.08);
      g.beginPath(); g.arc(x - r * 0.08, y - r * 0.08, r, Math.PI * 0.9, Math.PI * 1.9); g.stroke();
    }
    /* two young craters with rays */
    [[1180, 720, 26], [640, 210, 18]].forEach(([x, y, r]) => {
      for (let k = 0; k < 40; k++) { const a = Math.random() * 6.283, L = r * (3 + Math.random() * 9); g.strokeStyle = "rgba(240,238,232,0.08)"; g.lineWidth = 2 + Math.random() * 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.6); g.stroke(); }
      g.fillStyle = "rgba(250,248,242,0.85)"; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const lroc = new THREE.TextureLoader().load("media/moon.webp?v=1", () => done("moon"), undefined, () => done("moon")); lroc.colorSpace = THREE.SRGBColorSpace; lroc.anisotropy = 8;
  const moonMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: lroc }, uSun: { value: new THREE.Vector3(0.55, 0.25, 0.8).normalize() }, uFar: { value: 1 }, uNight: { value: 1 }, uT: { value: 0 } },
    vertexShader: "varying vec2 vU; varying vec3 vN; varying vec3 vO; void main(){ vU = uv; vO = position; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: [
      "uniform sampler2D uMap; uniform vec3 uSun; uniform float uFar; uniform float uNight; uniform float uT; varying vec2 vU; varying vec3 vN; varying vec3 vO;",
      "float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }",
      "float stars(vec3 p, float sc){ vec3 g = floor(p * sc), f = fract(p * sc) - 0.5; float r = h3(g); float tw = 0.55 + 0.45 * sin(uT * (1.5 + r * 4.0) + r * 60.0); return smoothstep(0.12, 0.0, length(f)) * step(0.88, r) * tw; }",
      "void main(){ vec3 c = texture2D(uMap, vU).rgb; float l = max(dot(normalize(vN), uSun), 0.0);",
      "  l = pow(l, 0.55); vec3 col = c * (0.03 + 1.25 * l) * vec3(1.0, 0.98, 0.95); col = mix(col, vec3(1.7, 1.66, 1.6), smoothstep(0.35, 1.0, uFar));",
      "  vec3 n = normalize(vO); float rim = pow(1.0 - abs(dot(normalize(vN), vec3(0.0, 0.0, 1.0))), 2.5);",
      "  vec3 night = c * vec3(0.12, 0.2, 0.42) * 0.55 + vec3(0.02, 0.05, 0.14);",
      "  night += vec3(0.75, 0.85, 1.0) * (stars(n, 18.0) + stars(n + 3.1, 34.0) * 0.7 + stars(n + 7.7, 60.0) * 0.45);",
      "  vec2 gg = vec2(vU.x * 260.0, vU.y * 130.0), cell = floor(gg), fc = fract(gg) - 0.5;",
      "  vec3 cs = texture2D(uMap, (cell + 0.5) / vec2(260.0, 130.0)).rgb; float lum = dot(cs, vec3(0.3, 0.59, 0.11));",
      "  float dotm = smoothstep(0.36, 0.24, length(fc * vec2(1.0, 1.0)));",
      "  float hr = h3(vec3(cell, 1.0)), lit = smoothstep(0.32, 0.62, lum);",
      "  float hu = h3(vec3(cell, 7.0)); vec3 ledC = clamp(abs(fract(hu + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); ledC = mix(vec3(0.6), ledC, 0.85) * (0.75 + 0.25 * lit);",
      "  float flick = 0.75 + 0.25 * sin(uT * (1.0 + hr * 3.0) + hr * 50.0);",
      "  night = night * 0.35 + ledC * dotm * (0.35 + 0.9 * lit) * flick;",
      "  night += vec3(0.25, 0.45, 1.0) * rim * 0.9;",
      "  col = mix(col, night, uNight);",
      "  gl_FragColor = vec4(col, 1.0); }"].join("\n"),
  });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.62, 128, 96), moonMat);
  moon.position.set(-0.6, 6.4, -20); moon.scale.setScalar(1.3); kerala.add(moon);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8, color: 0xffe6d6 }));
  moonHalo.position.copy(moon.position); moonHalo.position.z -= 0.9; moonHalo.scale.setScalar(5.5); kerala.add(moonHalo);
  const glints = [];
  for (let i = 0; i < 70; i++) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.035), new THREE.MeshBasicMaterial({ color: 0xffeedd, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    const d = Math.random();
    g.rotation.x = -Math.PI / 2; g.renderOrder = 4;
    g.position.set(-0.6 + (Math.random() - 0.5) * (0.4 + d * 2.2), 0.01, -20 + d * 27);
    g.scale.x = 0.25 + Math.random() * 0.9 * (0.4 + d);
    g.userData = { ph: Math.random() * 6.28, sp: 1 + Math.random() * 2 };
    g.visible = false; glints.push(g);
  }
  /* a thoni: the long country boat of the backwaters, a punt pole, a lamp */
  const thoni = new THREE.Group(); thoni.position.set(3.6, 0.04, -1.4); thoni.rotation.y = -0.55; thoni.scale.setScalar(0.75); kerala.add(thoni);
  {
    /* the hull: half-round in section, narrow and long, both ends sweeping up */
    const NU = 64, NV = 16, hp = [], hi = [];
    for (let i = 0; i <= NU; i++) {
      const u = i / NU * 2 - 1, taper = Math.pow(Math.max(0, 1 - u * u), 0.55);
      const wdt = 0.34 * taper + 0.006, dep = 0.2 * Math.pow(Math.max(0, 1 - u * u), 0.45) + 0.004, rise = 0.34 * Math.pow(Math.abs(u), 3.2);
      for (let k = 0; k <= NV; k++) {
        const th = k / NV * Math.PI;
        hp.push(u * 2.1, rise - dep * Math.sin(th) + 0.08, wdt * Math.cos(th));
      }
    }
    for (let i = 0; i < NU; i++) for (let k = 0; k < NV; k++) {
      const q = i * (NV + 1) + k; hi.push(q, q + NV + 1, q + 1, q + 1, q + NV + 1, q + NV + 2);
    }
    const hull = new THREE.BufferGeometry(); hull.setAttribute("position", new THREE.Float32BufferAttribute(hp, 3)); hull.setIndex(hi); hull.computeVertexNormals();
    const hullMat = lightMat(0xc9a896, 0.86, 0.12); hullMat.emissive = new THREE.Color(0xd8906a); hullMat.blending = THREE.NormalBlending; hullMat.depthWrite = true; hullMat.side = THREE.DoubleSide;
    thoni.add(new THREE.Mesh(hull, hullMat));
    /* gunwales along both edges */
    [-1, 1].forEach((sd) => {
      const pts = [];
      for (let i = 0; i <= 20; i++) { const u = i / 10 - 1, taper = Math.pow(Math.max(0, 1 - u * u), 0.55); pts.push([u * 2.1, 0.34 * Math.pow(Math.abs(u), 3.2) + 0.08, sd * (0.34 * taper + 0.006)]); }
      thoni.add(new THREE.Mesh(limb(pts, 0.014, 0.014, 60), reelGlass));
    });
    /* ribs across the hull */
    for (let r = -5; r <= 5; r++) {
      const u = r / 6.5, taper = Math.pow(1 - u * u, 0.55), wdt = 0.34 * taper, dep = 0.2 * Math.pow(1 - u * u, 0.45), rise = 0.34 * Math.pow(Math.abs(u), 3.2), pts = [];
      for (let k = 0; k <= 8; k++) { const th = k / 8 * Math.PI; pts.push([u * 2.1, rise - dep * Math.sin(th) * 0.92 + 0.085, wdt * 0.94 * Math.cos(th)]); }
      thoni.add(new THREE.Mesh(limb(pts, 0.008, 0.008, 16), reelGlass));
    }
    /* a small woven canopy over the middle, as the backwater boats have */
    const canopyMat = lightMat(0xe8c9a8, 0.32, 0.12);
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.1, 32, 6, true, 0, Math.PI), canopyMat);
    canopy.rotation.z = Math.PI / 2; canopy.rotation.y = 0; canopy.position.set(-0.2, 0.08, 0); canopy.scale.set(1, 1, 0.94); thoni.add(canopy);
    const canopyEdges = new THREE.LineSegments(new THREE.EdgesGeometry(canopy.geometry, 10), new THREE.LineBasicMaterial({ color: 0xffe0c0, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    canopyEdges.rotation.copy(canopy.rotation); canopyEdges.position.copy(canopy.position); canopyEdges.visible = false; thoni.add(canopyEdges);
    for (let r = 0; r <= 6; r++) {
      const xx = -0.75 + r * (1.1 / 6), pts = [];
      const hw = 0.34 * Math.pow(Math.max(0, 1 - (xx / 2.1) ** 2), 0.55), gy = 0.34 * Math.pow(Math.abs(xx / 2.1), 3.2) + 0.08;
      for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI; pts.push([xx, gy + Math.sin(a) * hw * 1.05, Math.cos(a) * hw]); }
      thoni.add(new THREE.Mesh(limb(pts, 0.01, 0.01, 20), reelGlass));
    }
    const pole = new THREE.Mesh(limb([[1.35, -0.5, 0.42], [1.25, 0.9, 0.18], [1.12, 2.2, -0.02]], 0.014, 0.011), trunkMat); thoni.add(pole);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, depthWrite: false })); lamp.position.set(-1.6, 0.55, 0); lamp.visible = false; thoni.add(lamp);
    const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.7, color: 0xffc88a })); lampGlow.position.copy(lamp.position); lampGlow.scale.setScalar(0.9); lampGlow.visible = false; thoni.add(lampGlow);
    const thoniRefl = thoni.clone(); thoniRefl.scale.set(0.7, -0.7, 0.7); thoniRefl.position.y = 0; thoniRefl.traverse((o) => (o.renderOrder = 1));
    kerala.add(thoniRefl); thoniRefl.visible = false; thoni.userData.refl = thoniRefl; thoni.traverse((o) => (o.renderOrder = 3));
  }
  /* the night sky over the backwater: a field of stars, Orion rising,
     and now and then a meteor */
  const sky = new THREE.Group(); kerala.add(sky);
  {
    const n = 1400, a = new Float32Array(n * 3), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI - Math.PI / 2 + Math.PI, el = Math.pow(Math.random(), 0.7) * 1.35 + 0.03, r = 40;
      a[i * 3] = Math.sin(th) * Math.cos(el) * r; a[i * 3 + 1] = Math.sin(el) * r; a[i * 3 + 2] = Math.cos(th) * Math.cos(el) * r - 6;
      const w = Math.random(); c[i * 3] = 0.8 + 0.2 * w; c[i * 3 + 1] = 0.82 + 0.1 * w; c[i * 3 + 2] = 1 - 0.15 * w;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    sky.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })));
  }
  /* Orion: the shoulders, the belt, the sword, the feet */
  const ORI = [
    ["Betelgeuse", -1.0, 1.3, 1.5, 0xffb27a], ["Bellatrix", 0.8, 1.15, 1.0, 0xcfe0ff], ["Meissa", -0.05, 2.05, 0.6, 0xdfe8ff],
    ["Alnitak", -0.32, 0.0, 0.9, 0xd8e4ff], ["Alnilam", 0.0, 0.1, 0.95, 0xd8e4ff], ["Mintaka", 0.32, 0.22, 0.85, 0xd8e4ff],
    ["sword1", -0.1, -0.45, 0.45, 0xe8eeff], ["Nebula", -0.12, -0.65, 0.6, 0xffc4e0], ["sword3", -0.14, -0.85, 0.4, 0xe8eeff],
    ["Saiph", -0.75, -1.4, 0.95, 0xd0ddff], ["Rigel", 0.95, -1.25, 1.55, 0xbcd2ff],
  ];
  const orion = new THREE.Group(); orion.visible = false; orion.position.set(8.5, 9.2, -30); orion.scale.setScalar(2.2); orion.rotation.z = -0.25; sky.add(orion);
  const oriPos = {};
  ORI.forEach(([nm, x, y, m, col]) => {
    const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: nm === "Nebula" ? 0.45 : 0.95 }));
    st.position.set(x, y, 0); st.scale.setScalar(0.32 * m); st.userData.tw = Math.random() * 6; orion.add(st); oriPos[nm] = st.position;
    if (nm !== "Nebula") { const core = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); core.position.copy(st.position); core.scale.setScalar(0.035 * m); orion.add(core); }
  });
  {
    const L = [["Betelgeuse", "Meissa"], ["Meissa", "Bellatrix"], ["Betelgeuse", "Alnitak"], ["Bellatrix", "Mintaka"], ["Alnitak", "Alnilam"], ["Alnilam", "Mintaka"], ["Alnitak", "Saiph"], ["Mintaka", "Rigel"]];
    const pts = []; L.forEach(([a, b]) => pts.push(oriPos[a].clone(), oriPos[b].clone()));
    orion.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xbfd0ff, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false })));
  }
  /* meteors: a bright head and a fading tail, crossing every few seconds */
  const meteors = [];
  for (let i = 0; i < 70; i++) {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array([1, 0.95, 0.9, 0, 0, 0]), 3));
    const ln = new THREE.Line(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    ln.userData = { t0: -99, dur: 1.1, from: new THREE.Vector3(), dir: new THREE.Vector3() }; sky.add(ln); meteors.push(ln);
  }
  function stepSky(t) {
    orion.children.forEach((o) => { if (o.isSprite && o.userData.tw !== undefined) o.material.opacity = 0.75 + 0.25 * Math.sin(t * 2.3 + o.userData.tw); });
    meteors.forEach((m, i) => {
      const u = m.userData, k = (t - u.t0) / u.dur;
      if (k > 1 && Math.random() < 0.05) {
        u.t0 = t; u.dur = 0.8 + Math.random() * 0.7;
        u.from.set(-8 + Math.random() * 22, 6 + Math.random() * 9, -24 + Math.random() * 3);
        u.dir.set(-(0.85 + Math.random() * 0.2), -(0.42 + Math.random() * 0.12), 0).normalize();
      }
      const kk = clamp((t - u.t0) / u.dur), pa = m.geometry.attributes.position;
      if (kk >= 1) { m.visible = false; return; }
      m.visible = true;
      const head = u.from.clone().addScaledVector(u.dir, kk * 9), tail = head.clone().addScaledVector(u.dir, -1.8 * Math.sin(Math.PI * kk) - 0.15);
      pa.setXYZ(0, head.x, head.y, head.z); pa.setXYZ(1, tail.x, tail.y, tail.z); pa.needsUpdate = true;
      m.material.opacity = Math.sin(Math.PI * kk);
    });
  }
  /* the name, as a studio's title: real extruded letters, a chrome face,
     a gold bevel, curving slightly round the moon, held in front of the camera */
  /* its own studio to reflect: a pale sky above, a dark floor below, two long softboxes and a blue rim light */
  const titleEnv = (() => {
    const sc = new THREE.Scene();
    const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide,
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.05,0.06,0.09), vec3(0.95,0.97,1.0), smoothstep(-0.15, 0.35, h)); c = mix(c, vec3(0.55,0.62,0.75), smoothstep(0.35,1.0,h)*0.5); gl_FragColor = vec4(c,1.0); }" }));
    sc.add(sky);
    const box = (w, h, col, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
    box(12, 1.2, 0xffffff, 0, 3, 6); box(1.4, 6, 0xfff2dc, -7, 1, 3); box(1.2, 5, 0x9fc4ff, 7, 0, 2); box(8, 0.6, 0xffffff, 0, -1, 7);
    const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(sc, 0.02).texture; pm.dispose(); return t;
  })();
  const title3d = new THREE.Group(); title3d.visible = false;
  const chromeM = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.12, envMap: titleEnv, envMapIntensity: 1.25, transparent: true });
  const goldM = new THREE.MeshStandardMaterial({ color: 0xffc35a, metalness: 1, roughness: 0.18, envMap: titleEnv, envMapIntensity: 1.3, transparent: true });
  /* the face: chrome that reads as a sky over a dark horizon, top to bottom of each letter */
  const faceTex = (() => {
    const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#fbfdff"); gr.addColorStop(0.38, "#cfdbec"); gr.addColorStop(0.5, "#3b4a66"); gr.addColorStop(0.6, "#9db2d2"); gr.addColorStop(1, "#f2f6fb");
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1 / 800, -1 / 760); t.offset.set(0.5, 0.5 + 360 / 760 + 0.02); return t;
  })();
  /* petal glass, as the lotus: clear rose glass that bends the moon behind it, iridescent, a warm glow at its heart */
  const veinT = veins.glow.clone(); veinT.needsUpdate = true; veinT.wrapS = veinT.wrapT = THREE.RepeatWrapping; veinT.repeat.set(1 / 420, 1 / 760); veinT.offset.set(0.5, 0.5);
  const petalGlassT = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.6, roughness: 0.05, ior: 1.5, dispersion: 6,
    attenuationColor: new THREE.Color(0xff9fc2), attenuationDistance: 0.5, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [250, 700], clearcoat: 1, clearcoatRoughness: 0.02,
    specularIntensity: 1, emissive: 0xffd2a0, emissiveMap: veinT, emissiveIntensity: 0.12, envMap: titleEnv, envMapIntensity: 1.1, transparent: true, side: THREE.FrontSide });
  petalGlassT.onBeforeCompile = glass.onBeforeCompile;
  chromeM.map = faceTex; chromeM.color = new THREE.Color(0xffffff); chromeM.metalness = 0.7; chromeM.roughness = 0.15; chromeM.envMapIntensity = 1.0;
  const sideM = new THREE.MeshStandardMaterial({ color: 0x8e9bb0, metalness: 1, roughness: 0.28, envMap: titleEnv, envMapIntensity: 0.9, transparent: true });
  fetch("media/name-glyphs.json?v=4").then((r) => r.json()).finally(() => setTimeout(() => done("name"), 0)).then((J) => {
    const half = J.w / 2;
    J.glyphs.forEach((G) => {
      const sp = new THREE.ShapePath(); let cur = null, start = null;
      G.c.forEach((c) => {
        const op = c[0], P = c.slice(1);
        if (op === "moveTo") { sp.moveTo(P[0][0], P[0][1]); cur = P[0]; start = P[0]; }
        else if (op === "lineTo") { sp.lineTo(P[0][0], P[0][1]); cur = P[0]; }
        else if (op === "qCurveTo") {
          for (let i = 0; i < P.length - 1; i++) {
            const c1 = P[i], end = i === P.length - 2 ? P[i + 1] : [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2];
            sp.quadraticCurveTo(c1[0], c1[1], end[0], end[1]); cur = end;
          }
        } else if (op === "curveTo") { sp.bezierCurveTo(P[0][0], P[0][1], P[1][0], P[1][1], P[2][0], P[2][1]); cur = P[2]; }
        else if (op === "closePath" || op === "endPath") { if (start && cur && (cur[0] !== start[0] || cur[1] !== start[1])) sp.lineTo(start[0], start[1]); }
      });
      const shapes = sp.toShapes(true), cx = (G.x0 + G.x1) / 2;
      /* each letter planar, turned to face the middle, so the row curves without bending any face */
      const L = new THREE.Group(), u = (cx - half) / half;
      L.position.set(cx - half, 0, -u * u * 500); L.rotation.y = -u * 0.35; title3d.add(L);
      const body = new THREE.ExtrudeGeometry(shapes, { depth: 90, bevelEnabled: true, bevelThickness: 6, bevelSize: 3, bevelSegments: 3, curveSegments: 18 });
      body.translate(-cx, -330, 0);
      const m = new THREE.Mesh(body, [petalGlassT, petalGlassT]); L.add(m);
      /* the gold edge: the same letter, a little fatter, a thin plate just behind the face */
      const rim = new THREE.ExtrudeGeometry(shapes, { depth: 2, bevelEnabled: true, bevelThickness: 3, bevelSize: 6, bevelSegments: 2, curveSegments: 18 });
      rim.translate(-cx, -330, 90 - 8);
      L.add(new THREE.Mesh(rim, [goldM, goldM]));
    });
    title3d.userData.k = 1.35 / J.w;
  }).catch(() => {});
  title3d.position.set(0, 0.03, -1.6); title3d.rotation.x = -0.04; camera.add(title3d);
  const titleKey = new THREE.DirectionalLight(0xfff2e0, 1.4); titleKey.position.set(-1.5, 2.5, 2); camera.add(titleKey);
  const titleRim = new THREE.PointLight(0x9fc4ff, 3, 6); titleRim.position.set(1.4, 0.6, -1.6); camera.add(titleRim);
  /* the FPV path: down from the wide frame, skimming the water through the lotuses, round the boat, under */
  const fpv = new THREE.CatmullRomCurve3([[-2.4, 0.32, 9.2], [-1.4, 0.2, 6.6], [-0.2, 0.17, 4.6], [1.2, 0.17, 2.6], [2.5, 0.22, 1.0], [4.4, 0.3, 0.5], [5.6, 0.4, -1.3], [4.9, 0.55, -3.3], [3.0, 0.75, -0.6], [1.6, 1.15, 3.6], [0.4, 1.6, 8.0], [-0.6, 1.9, 11.5]].map((q) => new THREE.Vector3(q[0], q[1], q[2])), false, "catmullrom", 0.5);
  const milky = (() => {
    const n = LITE ? 5000 : 16000, a = new Float32Array(n * 3), c = new Float32Array(n * 3), axis = new THREE.Vector3(0.35, 1, -0.25).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis), v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const th = Math.random() * Math.PI * 2, w = (Math.random() + Math.random() + Math.random() - 1.5) * 0.22 * (Math.random() < 0.15 ? 2.2 : 1);
      v.set(Math.cos(th), w, Math.sin(th)).normalize().applyQuaternion(q).multiplyScalar(60);
      a[i * 3] = v.x; a[i * 3 + 1] = v.y + 10; a[i * 3 + 2] = v.z - 20;
      const k = Math.random(), core = Math.exp(-Math.abs(w) * 9);
      c[i * 3] = 0.7 + 0.3 * k; c[i * 3 + 1] = 0.72 + 0.2 * core; c[i * 3 + 2] = 0.95 - 0.25 * core * k;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.12, map: glowTex, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.renderOrder = -1; kerala.add(pts); return pts;
  })();
  const pond = [];
  {
    const pondGlass = glass.clone(); pondGlass.transmission = 0; pondGlass.transparent = true; pondGlass.opacity = 0.62; pondGlass.depthWrite = false; pondGlass.emissiveIntensity = 1.25; pondGlass.onBeforeCompile = glass.onBeforeCompile;
    const pondPos = []; let guard = 0;
    while (pondPos.length < (LITE ? 140 : 320) && guard++ < 9000) {
      const x = (Math.random() - 0.5) * 24, z = -18 + Math.random() * 20.5;
      if (pondPos.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.48)) continue;
      if (x > 0.9 && x < 5.8 && Math.abs(z + 1.4) < 0.8) continue;
      pondPos.push([x, z, 0.12 + Math.random() * 0.1, Math.random() * 6.28]);
    }
    const pondI = new THREE.InstancedMesh(new THREE.BufferGeometry(), fieldGlass, pondPos.length); pondI.renderOrder = 3; pondI.frustumCulled = false; kerala.add(pondI);
    pond.push(pondI); pondI.userData.pos = pondPos;
    pondI.userData.place = (t) => {
      pondPos.forEach(([x, z, k, r], i) => { dummyF.position.set(x, 0.03 + Math.sin(t * 0.9 + i) * 0.012, z); dummyF.scale.setScalar(k); dummyF.rotation.set(0, r + t * 0.02, 0); dummyF.updateMatrix(); pondI.setMatrixAt(i, dummyF.matrix); });
      pondI.instanceMatrix.needsUpdate = true;
    };
    pool.forEach((m) => (m.material = pondGlass));
    /* their pads, flat discs of glass on the water */
    const padMat = lightMat(0x8fbf9c, 0.16, 0.08);
    const padI = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24, 0.25, Math.PI * 1.9).rotateX(-Math.PI / 2), padMat, pondPos.length); padI.renderOrder = 3;
    pondPos.forEach(([x, z, k], i) => { dummyF.position.set(x + 0.15, 0.012, z + 0.1); dummyF.scale.setScalar(1.4 * k); dummyF.rotation.set(0, 0, 0); dummyF.updateMatrix(); padI.setMatrixAt(i, dummyF.matrix); });
    kerala.add(padI);
  }
  const dusk = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, color: 0xffb0c8 }));
  dusk.position.set(0.5, 1.2, -18); dusk.scale.setScalar(14); dusk.material.opacity = 0.3; kerala.add(dusk);
  {
    const n = 90, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * 16; a[i * 3 + 1] = 0.3 + Math.random() * 3; a[i * 3 + 2] = -5 + Math.random() * 7; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    kerala.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd98a, size: 0.018, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })));
  }

  /* the globe, in glass, with the same dots as the night map; a plane of
     light flies the great circle from Kerala to London, a gold trail behind */
  const globeG = new THREE.Group(); globeG.visible = false; trip.add(globeG);
  const GR = 2;
  globeG.add(new THREE.Mesh(new THREE.SphereGeometry(GR, 96, 64), lightMat(0xa9b8ff, 0.2, 0.05)));
  const ll = (lat, lon, r) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(o) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(o) * r); };
  fetch("media/map-dots.json?v=181").then((r) => r.json()).finally(() => done("map")).then((d) => {
    const raw = atob(d.dots), u = new Uint16Array(raw.length / 2);
    for (let i = 0; i < u.length; i++) u[i] = raw.charCodeAt(i * 2) | (raw.charCodeAt(i * 2 + 1) << 8);
    const mY = (lat) => -Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)), mInv = (m) => 2 * Math.atan(Math.exp(-m)) - Math.PI / 2;
    const yN = mY(d.latN), yS = mY(d.latS), out = [];
    for (let i = 0; i < u.length; i += 3) {
      const lon = ((u[i] + 0.5) / d.cols - 0.5) * 360 + d.centre, la = mInv(yN + (u[i + 1] + 0.5) / d.rows * (yS - yN)), lo = lon * Math.PI / 180;
      out.push(Math.cos(la) * Math.sin(lo) * GR * 1.004, Math.sin(la) * GR * 1.004, Math.cos(la) * Math.cos(lo) * GR * 1.004);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(out), 3));
    globeG.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffc4dd, size: 0.03, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })));
  }).catch(() => {});
  const KER = ll(10, 76.3, 1).normalize(), LDN = ll(51.5, -0.13, 1).normalize();
  const arcAt = (sv, out) => {
    const om = Math.acos(KER.dot(LDN)), a = Math.sin((1 - sv) * om) / Math.sin(om), b = Math.sin(sv * om) / Math.sin(om);
    return out.copy(KER).multiplyScalar(a).addScaledVector(LDN, b).normalize().multiplyScalar(GR + 0.04 + 0.34 * Math.sin(Math.PI * sv));
  };
  [KER, LDN].forEach((v) => {
    const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, color: 0xffd28a }));
    g.position.copy(v).multiplyScalar(GR * 1.01); g.scale.setScalar(0.35); globeG.add(g);
  });
  const NT = 160, trailPos = new Float32Array(NT * 3);
  for (let i = 0; i < NT; i++) { arcAt(i / (NT - 1), tmpV); trailPos[i * 3] = tmpV.x; trailPos[i * 3 + 1] = tmpV.y; trailPos[i * 3 + 2] = tmpV.z; }
  const trailG = new THREE.BufferGeometry(); trailG.setAttribute("position", new THREE.BufferAttribute(trailPos, 3)); trailG.setDrawRange(0, 0);
  globeG.add(new THREE.Line(trailG, new THREE.LineBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })));
  const planeMat = lightMat(0xd8c8ff, 0.18, 0.05);
  const plane = new THREE.Group(); globeG.add(plane);
  { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.26, 8, 16), planeMat); f.rotation.x = Math.PI / 2; plane.add(f); }
  { const w = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.008, 0.075), planeMat); w.position.z = 0.01; plane.add(w); }
  { const tp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.006, 0.04), planeMat); tp.position.z = -0.13; plane.add(tp); }
  { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.075, 0.05), planeMat); fin.position.set(0, 0.04, -0.13); plane.add(fin); }
  const planeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.6, color: 0xffe2f0 }));
  planeGlow.scale.setScalar(0.5); plane.add(planeGlow);
  plane.scale.setScalar(1.3);
  plane.children.slice().forEach((m) => {
    if (!m.isMesh) return;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 18), new THREE.LineBasicMaterial({ color: 0xfff0f8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
    e.position.copy(m.position); e.rotation.copy(m.rotation); plane.add(e);
  });
  planeGlow.material.opacity = 0.35; planeGlow.scale.setScalar(0.35);

  /* London: Tower Bridge in glass, Gothic windows lit, reflected in the Thames */
  const bridgeG = new THREE.Group(); bridgeG.visible = false; trip.add(bridgeG);
  const winTex = (() => {
    const c = document.createElement("canvas"); c.width = 128; c.height = 512;
    const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 128, 512);
    g.fillStyle = "rgba(255,210,150,0.07)"; g.fillRect(0, 0, 128, 512);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 2; k++) {
      const x = 30 + k * 50, y = 40 + r * 58, w = 22, h = 36, on = 0.45 + Math.random() * 0.55;
      g.fillStyle = "rgba(255,196,120," + on + ")";
      g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + 10); g.quadraticCurveTo(x + w / 2, y - 8, x + w, y + 10); g.lineTo(x + w, y + h); g.closePath(); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const towerMat = lightMat(0xf3e6ea, 0.42, 1.0); towerMat.emissive = new THREE.Color(0xffc890); towerMat.emissiveMap = winTex;
  const structMat = lightMat(0xf0dde6, 0.38, 0.15);
  function towerBridge() {
    const g = new THREE.Group();
    const box = (w, h, d, x, y, z, m = structMat) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    [-1, 1].forEach((sd) => {
      const X = 2.3 * sd;
      box(1.7, 0.5, 1.5, X, 0.25, 0);
      box(1.15, 3.6, 1.0, X, 2.3, 0, towerMat);
      [[-0.5, -0.42], [0.5, -0.42], [-0.5, 0.42], [0.5, 0.42]].forEach(([dx, dz]) => {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.0, 10), structMat); c.position.set(X + dx, 4.6, dz); g.add(c);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.45, 10), structMat); cap.position.set(X + dx, 5.32, dz); g.add(cap);
      });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.15, 4), towerMat); roof.position.set(X, 4.68, 0); roof.rotation.y = Math.PI / 4; g.add(roof);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5, 6), structMat); spire.position.set(X, 5.5, 0); g.add(spire);
      box(4.2, 0.1, 0.9, sd * 5.0, 0.95, 0);
      box(0.7, 1.4, 1.1, sd * 7.2, 0.7, 0, towerMat);
      [-0.45, 0.45].forEach((dz) => {
        g.add(new THREE.Mesh(limb([[sd * 2.85, 3.3, dz], [sd * 4.1, 1.75, dz], [sd * 5.6, 1.3, dz], [sd * 6.85, 1.7, dz]], 0.04, 0.04), structMat));
        for (let k = 0; k < 6; k++) { const hx = sd * (3.3 + k * 0.6), hy = 1.0 + (k < 3 ? 2.2 - k * 0.6 : 0.5 + (k - 3) * 0.12); box(0.015, hy - 1.0, 0.015, hx, 1.0 + (hy - 1.0) / 2, dz); }
      });
      const bas = new THREE.Group(); bas.name = sd < 0 ? "bascL" : "bascR"; bas.position.set(sd * 1.72, 0.95, 0); g.add(bas);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.1, 0.9), structMat); deck.position.x = -sd * 0.86; bas.add(deck);
    });
    [-0.32, 0.32].forEach((dz) => box(3.5, 0.32, 0.26, 0, 3.55, dz, towerMat));
    return g;
  }
  /* the Elizabeth Tower: a tall shaft, four lit clock faces, the belfry,
     the pointed roof and spire, gold edges where the light catches */
  function bigBen() {
    const g = new THREE.Group();
    const box = (w, h, d, y, m = structMat) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.y = y; g.add(o); return o; };
    box(1.15, 0.5, 1.15, 0.25); box(0.95, 5.2, 0.95, 3.1, towerMat); box(1.08, 0.12, 1.08, 5.75);
    box(1.18, 1.25, 1.18, 6.45);
    const faceTex = (() => {
      const c = document.createElement("canvas"); c.width = c.height = 256; const x = c.getContext("2d");
      x.fillStyle = "#000"; x.fillRect(0, 0, 256, 256);
      const r = x.createRadialGradient(128, 128, 10, 128, 128, 118); r.addColorStop(0, "rgba(255,236,200,0.95)"); r.addColorStop(1, "rgba(255,196,130,0.75)");
      x.fillStyle = r; x.beginPath(); x.arc(128, 128, 112, 0, 6.283); x.fill();
      x.strokeStyle = "rgba(90,50,20,0.9)"; x.lineWidth = 3;
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); x.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); x.stroke(); }
      x.lineWidth = 6; x.beginPath(); x.moveTo(128, 128); x.lineTo(128, 62); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(128, 128); x.lineTo(176, 140); x.stroke();
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const fm = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CircleGeometry(0.46, 48), fm), a = i * Math.PI / 2;
      f.position.set(Math.sin(a) * 0.6, 6.45, Math.cos(a) * 0.6); f.rotation.y = a; g.add(f);
    }
    box(1.0, 0.75, 1.0, 7.45, towerMat);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.7, 4), towerMat); roof.position.y = 8.65; roof.rotation.y = Math.PI / 4; g.add(roof);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.9, 6), structMat); sp.position.y = 9.9; g.add(sp);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const pin = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 6), structMat); pin.position.set(a * 0.55, 8.1, b * 0.55); g.add(pin); });
    return g;
  }
  const bb = bigBen(), bbRefl = bigBen(); bbRefl.scale.y = -1;
  bb.position.set(-4.6, 0, 4.5); bbRefl.position.copy(bb.position); bb.scale.setScalar(0.9); bbRefl.scale.set(0.9, -0.9, 0.9);
  bridgeG.add(bb, bbRefl); bbRefl.traverse((o) => (o.renderOrder = 1)); bb.traverse((o) => (o.renderOrder = 3));
  const tb = towerBridge(), tbRefl = towerBridge(); tbRefl.scale.y = -1; tb.visible = tbRefl.visible = false;
  const bWater = waterPlane(); bridgeG.add(tb, tbRefl, bWater);
  tbRefl.traverse((o) => (o.renderOrder = 1)); bWater.renderOrder = 2; tb.traverse((o) => (o.renderOrder = 3));
  const bascs = [tb, tbRefl].flatMap((g) => [g.getObjectByName("bascL"), g.getObjectByName("bascR")]);
  {
    const n = 900, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * 70; a[i * 3 + 1] = Math.random() < 0.85 ? Math.random() * 1.6 : Math.random() * 4.5; a[i * 3 + 2] = -14 - Math.random() * 18; }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    bridgeG.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.07, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending })));
  }
  const tbGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35, color: 0xffc6a0 }));
  tbGlow.position.set(0, 2.6, -2); tbGlow.scale.setScalar(12); bridgeG.add(tbGlow);

  /* Digital University Kerala, in glass: a long building curving towards
     the viewer, three storeys of windows, a tall central tower with a hipped
     roof over the entrance, and a tower at each end. Drawn as lit edges and
     faint glass, as an architect's line drawing would be. */
  const duk = new THREE.Group(); duk.visible = false; space.add(duk);
  const dukBody = new THREE.Group(); duk.add(dukBody);
  {
    /* real depth: floor slabs that stand out of the facade, windows set back
       into it with mullions, parapets and roof boxes, hipped roofs on the
       towers; all merged, so it is a handful of draw calls */
    const glassM = lightMat(0xcfe0f4, 0.3, 0.06); glassM.side = THREE.FrontSide;
    const slabM = lightMat(0xf3e8dc, 0.62, 0.14); slabM.side = THREE.FrontSide;
    const winM = new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    const mulM = new THREE.MeshBasicMaterial({ color: 0x1a1410 });
    const edgeM = new THREE.LineBasicMaterial({ color: 0xfff0dc, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
    const G = { glass: [], slab: [], win: [], mul: [] };
    const put = (list, geo, x, y, z, ry = 0) => { geo.rotateY(ry); geo.translate(x, y, z); list.push(geo.index ? geo.toNonIndexed() : geo); };
    const facade = (cx, cz, ry, W, H, D, floors, bays, y0) => {
      const fx = Math.sin(ry), fz = Math.cos(ry), sx = Math.cos(ry), sz = -Math.sin(ry);
      put(G.glass, new THREE.BoxGeometry(W, H, D), cx, y0 + H / 2, cz, ry);
      for (let f = 0; f <= floors; f++) put(G.slab, new THREE.BoxGeometry(W * 1.01, 0.06, D + 0.22), cx + fx * 0.04, y0 + f * H / floors, cz + fz * 0.04, ry);
      const fh = H / floors;
      for (let f = 0; f < floors; f++) for (let k = 0; k < bays; k++) {
        const u = (k + 0.5) / bays - 0.5, ox = u * W, wy = y0 + f * fh + fh * 0.52, ww = W / bays * 0.7, wh = fh * 0.55;
        const px = cx + sx * ox + fx * (D / 2 - 0.03), pz = cz + sz * ox + fz * (D / 2 - 0.03);
        put(G.win, new THREE.BoxGeometry(ww, wh, 0.02), px, wy, pz, ry);
        put(G.mul, new THREE.BoxGeometry(0.018, wh, 0.03), px + fx * 0.005, wy, pz + fz * 0.005, ry);
        put(G.mul, new THREE.BoxGeometry(ww, 0.018, 0.03), px + fx * 0.005, wy + wh * 0.15, pz + fz * 0.005, ry);
      }
    };
    const hip = (w, dd, h, x, y, z, ry) => { const g = new THREE.ConeGeometry(Math.SQRT1_2, h, 4, 1); g.rotateY(Math.PI / 4); g.scale(w, 1, dd); put(G.slab, g, x, y + h / 2, z, ry); };
    const R = 9, N = 9, H = 1.75, Y0 = -1.6;
    [-1, 1].forEach((sd) => {
      for (let i = 0; i < N; i++) {
        const th = sd * (0.065 + (i + 0.5) / N * 0.5), x = R * Math.sin(th), z = R * (1 - Math.cos(th)), segW = 2 * R * Math.sin(0.5 / N / 2) * 2.03;
        facade(x, z, -th, segW, H, 1.15, 3, 3, Y0);
        put(G.slab, new THREE.BoxGeometry(segW * 1.01, 0.16, 0.08), x + Math.sin(-th) * 0.62, Y0 + H + 0.08, z + Math.cos(-th) * 0.62, -th);
        if (i % 3 === 1) put(G.slab, new THREE.BoxGeometry(0.45, 0.24, 0.4), x, Y0 + H + 0.12, z, -th);
      }
      const te = sd * 0.61, tx = R * Math.sin(te), tz = R * (1 - Math.cos(te));
      facade(tx, tz, -te, 1.25, 2.75, 1.25, 5, 3, Y0);
      put(G.slab, new THREE.BoxGeometry(1.5, 0.1, 1.5), tx, Y0 + 2.8, tz, -te);
      hip(1.75, 1.75, 0.75, tx, Y0 + 2.85, tz, -te);
    });
    /* the central tower, its pointed glass spine, the canopy and the steps */
    facade(0, 0.3, 0, 1.6, 3.15, 1.45, 6, 4, Y0);
    put(G.slab, new THREE.BoxGeometry(1.95, 0.1, 1.8), 0, Y0 + 3.2, 0.3);
    hip(2.0, 1.85, 0.9, 0, Y0 + 3.25, 0.3, 0);
    put(G.slab, new THREE.BoxGeometry(0.24, 2.6, 0.12), 0, Y0 + 1.75, 1.06);
    put(G.slab, new THREE.ConeGeometry(0.17, 0.4, 4).rotateY(Math.PI / 4), 0, Y0 + 3.25, 1.06);
    put(G.slab, new THREE.BoxGeometry(2.1, 0.08, 1.0), 0, Y0 + 0.78, 1.35);
    [-0.95, 0.95].forEach((x) => put(G.slab, new THREE.BoxGeometry(0.07, 0.78, 0.07), x, Y0 + 0.39, 1.8));
    for (let k = 0; k < 5; k++) put(G.slab, new THREE.BoxGeometry(1.5 - k * 0.04, 0.045, 0.28), 0, Y0 + 0.022 + k * 0.045, 2.0 - k * 0.1);
    const merged = (list, m) => { const g = mergeGeometries(list.map((x) => { Object.keys(x.attributes).forEach((k) => { if (k !== "position" && k !== "normal") x.deleteAttribute(k); }); return x; })); g.computeVertexNormals(); const o = new THREE.Mesh(g, m); dukBody.add(o); return g; };
    const gGlass = merged(G.glass, glassM); merged(G.slab, slabM); merged(G.win, winM); merged(G.mul, mulM);
    dukBody.add(new THREE.LineSegments(new THREE.EdgesGeometry(gGlass, 25), edgeM));
    /* the forecourt: dark glass with the building's light in it */
    const court = new THREE.Mesh(new THREE.CircleGeometry(12, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0a12, transparent: true, opacity: 0.75, depthWrite: false }));
    court.position.set(0, Y0 - 0.005, 3); dukBody.add(court);
    const glowM = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35, color: 0xffb070 }));
    glowM.position.set(0, Y0 + 0.4, 2); glowM.scale.set(16, 3, 1); dukBody.add(glowM);
    const keyL = new THREE.DirectionalLight(0xffe2c4, 1.4); keyL.position.set(-4, 6, 8); duk.add(keyL);
    /* a small wireframe, held beside the words, not across the scene */
    dukBody.children.slice().forEach((o) => {
      if (o.isMesh && (o.material === glassM || o.material === slabM)) { dukBody.add(new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 25), edgeM)); o.visible = false; }
      else if (o.isMesh && o.material === mulM) o.visible = false;
      else if (o === court || o === glowM) o.visible = false;
    });
    edgeM.opacity = 0.75; winM.opacity = 0.3; edgeM.depthTest = false; winM.depthTest = false;
    dukBody.traverse((o) => (o.renderOrder = 30));
    scene.add(camera); space.remove(duk); camera.add(duk);
    duk.position.set(-2.45, -1.32, -6); duk.scale.setScalar(0.062); dukBody.rotation.x = 0.12;
  }
  /* fire glitter: sparks rising and drifting, some sharp, some soft as out-of-focus light */
  const sparks2 = (() => {
    const n = 2600, a = new Float32Array(n * 3), sd = new Float32Array(n);
    for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - 0.5) * 22; a[i * 3 + 1] = Math.random() * 14; a[i * 3 + 2] = -8 + Math.random() * 14; sd[i] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(a, 3)); g.setAttribute("aS", new THREE.BufferAttribute(sd, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 } },
      vertexShader: [
        "attribute float aS; uniform float uT; uniform float uPx; varying float vS; varying float vF;",
        "void main(){ vec3 p = position; float sp = 0.5 + aS * 1.4;",
        "  p.y = mod(p.y + uT * sp, 14.0) - 7.0; p.x += sin(uT * (0.6 + aS) + aS * 40.0) * 0.6 + p.y * 0.12;",
        "  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;",
        "  float big = step(0.975, aS); vS = big; vF = 0.6 + 0.4 * sin(uT * (5.0 + aS * 9.0) + aS * 70.0);",
        "  gl_PointSize = (big > 0.5 ? 30.0 + aS * 34.0 : 3.0 + aS * 4.5) * uPx * (9.0 / max(1.0, -mv.z)); }"].join("\n"),
      fragmentShader: [
        "uniform float uA; varying float vS; varying float vF;",
        "void main(){ float r = length(gl_PointCoord - 0.5); float a = vS > 0.5 ? smoothstep(0.5, 0.3, r) * 0.35 : pow(smoothstep(0.5, 0.0, r), 1.6);",
        "  vec3 c = mix(vec3(1.0, 0.45, 0.08), vec3(1.0, 0.85, 0.45), vF);",
        "  gl_FragColor = vec4(c * a * vF * uA, a * vF * uA); }"].join("\n"),
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; space.add(pts); return pts;
  })();

  /* the words */
  const lines = [].slice.call(root.querySelectorAll(".bloom__line")).map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b, j: el.dataset.j === "1", c: el.dataset.c === "1", i: el.dataset.i === "1" }));
  const titleEl = root.querySelector(".bloom__hello"), skipEl = root.querySelector(".bloom__skip"), ringEl = root.querySelector(".bloom__ring");
  const goMap = () => { const hero = document.querySelector(".hero"); if (hero) window.scrollTo({ top: hero.getBoundingClientRect().top + window.scrollY, behavior: "smooth" }); };
  const skip2 = root.querySelector(".bloom__skip2"); if (skip2) skip2.addEventListener("click", (e) => { e.stopPropagation(); goMap(); });
  if (skipEl) skipEl.addEventListener("click", () => { const hero = document.querySelector(".hero"); if (hero) window.scrollTo({ top: hero.getBoundingClientRect().top + window.scrollY, behavior: "smooth" }); });
  window.addEventListener("scroll", () => { if (skipEl) skipEl.classList.toggle("is-gone", root.getBoundingClientRect().bottom < window.innerHeight * 1.2); }, { passive: true });
  const deep = root.querySelector(".bloom__deep");
  const mist = root.querySelector(".bloom__mist"), veil = root.querySelector(".bloom__veil"), white = root.querySelector(".bloom__flash"), cue = root.querySelector(".bloom__cue");

  const halo = root.querySelector(".bloom__halo"), hx = halo && halo.getContext("2d");
  function size() {
    const w = cv.clientWidth, h = cv.clientHeight;
    const pr = Math.min(window.devicePixelRatio || 1, LITE ? 1.25 : 1.5);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 700 ? 44 : 32;
    camera.updateProjectionMatrix();
    bang.material.uniforms.uPx.value = burst.material.uniforms.uPx.value = pr * h / 800;
    if (typeof sparks2 !== "undefined") sparks2.material.uniforms.uPx.value = pr * h / 800;
    if (typeof sparkMat !== "undefined") sparkMat.uniforms.uPx.value = pr * h / 800;
    if (halo) { halo.width = Math.round(w / 3); halo.height = Math.round(h / 3); }
  }
  size(); window.addEventListener("resize", size);

  function progress() {
    const r = root.getBoundingClientRect(), span = r.height - window.innerHeight;
    return span > 0 ? clamp(-r.top / span) : 0;
  }

  /* the header waits until the story is told */
  let endFade = 0;
  function headerVis() { document.documentElement.classList.toggle("is-blooming", endFade < 0.5 && root.getBoundingClientRect().bottom > window.innerHeight * 0.6); }
  window.addEventListener("scroll", headerVis, { passive: true }); headerVis();

  const stickEl = root.querySelector(".bloom__stick"), heroEl = document.querySelector(".hero");
  let framesDrawn = 0;
  let p = progress(), seen = true, raf = 0, t0 = performance.now(), snapped = false, dawn = 0, dawnT0 = -1, wentIn = false;
  const startEl = root.querySelector(".bloom__start:not(.bloom__skip2)");
  const begin = () => { if (dawnT0 < 0) { dawnT0 = performance.now(); root.classList.add("is-started"); } };
  if (startEl) startEl.addEventListener("click", begin);
  window.addEventListener("wheel", begin, { passive: true, once: true }); window.addEventListener("touchmove", begin, { passive: true, once: true });
  function frame(now) {
    raf = 0;
    const t = (now - t0) / 1000;
    { const pr = progress(); p = Math.abs(pr - p) > 0.12 || pr > 0.999 ? pr : p + (pr - p) * (REDUCED ? 1 : 0.09); }   /* a jump (Skip, a header link) lands at once instead of replaying the story */
    /* the end: the last frame dissolves, the map underneath appears through it, the header comes back */
    { const ef = smooth(ramp(p, 0.95, 0.995)); endFade = ef; stickEl.style.opacity = (1 - ef).toFixed(3); stickEl.style.pointerEvents = ef > 0.9 ? "none" : ""; stickEl.style.visibility = ef > 0.995 ? "hidden" : ""; root.classList.toggle("is-ended", ef > 0.9);
      if (ef > 0.05 && heroEl && !heroEl.classList.contains("is-arrived")) { heroEl.classList.add("is-arrived"); window.dispatchEvent(new Event("r7d:arrived")); }
      headerVis(); }
    if (dawnT0 >= 0) dawn = smooth(clamp((now - dawnT0) / 2600)); if (p > 0.004) { dawn = Math.max(dawn, 1); if (dawnT0 < 0) dawnT0 = now - 9999; root.classList.add("is-started"); }
    if (p > 0.02) wentIn = true;
    /* only a reader who went into the story and came back to the top sees the night moon again */
    if (wentIn && p < 0.0015 && progress() < 0.0015) { wentIn = false; dawnT0 = -1; dawn = 0; root.classList.remove("is-started"); }
    if (!need.frames && ++framesDrawn > 6 && need.moon && need.name) { try { renderer.compile(scene, camera); } catch (e) {} done("frames"); }
    if (!snapped) { snapped = true; try { buildNear(); pond[0].geometry = baked.body; } catch (err) { console.error(err); } try { snapFlower(); } catch (err) {} }
    const RAW = p, M = ramp(RAW, 0, 0.045), I = ramp(RAW, 0.045, 0.115), inIntro = RAW < 0.115, jr = 0, j = 0, inTrip = false;
    const P = clamp((RAW - 0.115) / 0.885), cam = ramp(P, 0.245, 0.305), inCine = P >= 0.245 && P < 0.305;
    p = P < 0.245 ? P : Math.max(0.245, P - 0.06);
    const R0 = window.innerWidth < 700 ? 7.6 : 6.4;
    const inFlower = !inIntro && p < 0.245;
    flowerWorld.visible = inFlower; space.visible = !inFlower && !inTrip && !inIntro; cine.visible = false; hands.visible = inCine; trip.visible = inTrip || inIntro;
    scene.fog = inFlower ? fog : null;
    if (mist) mist.style.opacity = "0";
    const bump = (x, a, m, b) => ramp(x, a, m) * (1 - ramp(x, m, b));
    const tripVeil = Math.max(inIntro ? smooth(ramp(I, 0.86, 1)) : 0, !inIntro && P < 0.03 ? 1 - ramp(P, 0, 0.03) : 0, inTrip ? bump(j, 0.27, 0.3, 0.34) : 0, bump(j, 0.62, 0.66, 0.7), ramp(j, 0.95, 1));
    if (veil) veil.style.opacity = Math.max(inFlower ? ramp(p, 0.222, 0.245) : inCine ? 1 - smooth(ramp(cam, 0, 0.05)) : 0, tripVeil).toFixed(3);
    if (white) white.style.opacity = (ramp(p, 0.585, 0.596) * (1 - ramp(p, 0.6, 0.635))).toFixed(3);
    const wind = Math.sin(t * 0.35) * 0.5 + 0.5;

    if (inFlower) {
      const b = REDUCED ? 1 : 0.3 + 0.7 * smooth(ramp(p, 0, 0.09));
      petals.forEach(({ hinge, R, phase }) => {
        const bi = clamp((b - R.lag) / (1 - R.lag));
        hinge.rotation.x = R.shut + (R.open - R.shut) * smooth(bi) + Math.sin(t * 0.9 + phase) * 0.015 + Math.sin(t * 1.3 + phase * 2) * 0.012 * wind;
      });
      /* round it, up over it, down to the eye, and into the pupil */
      const a = ramp(p, 0, 0.1), up = smooth(ramp(p, 0.1, 0.17)), close = smooth(ramp(p, 0.15, 0.2)), dive = smooth(ramp(p, 0.2, 0.245));
      const spin = smooth(ramp(p, 0.115, 0.215)) * Math.PI * 1.6;
      const orbit = a * Math.PI * 0.6 + up * Math.PI * 0.4 + spin + dive * 0.6;
      const phi = lerp(1.27 - 0.1 * a, 0.03, up);
      const arrive = smooth(ramp(p, 0, 0.085));
      const rad = lerp(lerp(lerp(R0 * 2.35, R0, arrive), 2.1, close), 0.15, dive);
      const e = smooth(ramp(p, 0.13, 0.19));
      const ty = 0.05 + 0.2 * e;
      camera.position.set(rad * Math.sin(phi) * Math.sin(orbit), ty + rad * Math.cos(phi), rad * Math.sin(phi) * Math.cos(orbit));
      camera.lookAt(0, ty, 0);
      flower.rotation.y = t * 0.05; pondWater.material.uniforms.uT.value = t;

      farFlowers.forEach((sm) => { sm.material.rotation = Math.sin(t * 0.3 + sm.userData.ph) * 0.04; });
      flower.position.y = Math.sin(t * 0.6) * 0.03;

      podG.scale.setScalar(Math.max(0.001, 1 - e));
      eye.visible = e > 0.001;
      if (eye.visible) {
        eye.position.y = 0.02 + 0.2 * e + flower.position.y;
        eye.scale.setScalar(0.4 + 0.6 * e);
        if (now > nextDart) { gx = (Math.random() - 0.5) * 0.12; gy = (Math.random() - 0.5) * 0.12; nextDart = now + 1400 + Math.random() * 2200; }
        const cr = Math.cos(orbit), sr = Math.sin(orbit), hold = 1 - dive;
        const ax = (my * 0.42 + gy) * hold, az = (-mx * 0.42 + gx) * hold;
        look.rotation.x += ((ax * cr - az * sr) - look.rotation.x) * 0.12;
        look.rotation.z += ((az * cr + ax * sr) - look.rotation.z) * 0.12;
        pupil.scale.setScalar(1 + 0.18 * Math.sin(t * 0.8) + 0.25 * (1 - e) + 0.8 * dive);
      }
      stamens.scale.setScalar((0.35 + 0.65 * b) * (1 + 0.25 * e));
      stamenMat.opacity = tipMat.opacity = 1 - 0.75 * e;
      glass.emissiveIntensity = 1.1 - 0.45 * e;
      glow.material.opacity = (0.12 + 0.25 * b) * (1 - 0.85 * e);
      core.intensity = (2 + 3 * b) * (1 - 0.75 * e);
    } else if (inTrip || inIntro) {
      kerala.visible = inIntro; globeG.visible = inTrip && j < 0.66; bridgeG.visible = inTrip && j >= 0.66;
      if (kerala.visible) {
        /* the backwater under the moon, then down to the lotuses on the water */
        /* from the moon in his eye, back to the backwater, then down to the lotuses */
        const pull = Math.pow(smooth(M), 1.6), k = smooth(ramp(I, 0, 0.5)), d = smooth(ramp(I, 0.42, 1));
        const cp = new THREE.Vector3(lerp(lerp(-3.6, 1.6, k), 0.4, d), lerp(1.5 + Math.sin(t * 0.3) * 0.05, 0.42, d), lerp(10.5, 3.2, d));
        const cl = new THREE.Vector3(lerp(lerp(-1.6, 0.8, k), 0.2, d), lerp(2.0, -0.25, d), lerp(-1.6, -3.5, d));
        const mp = moon.position, mc = new THREE.Vector3(mp.x + 0.35, mp.y - 0.1, mp.z + 2.4);
        moon.rotation.y = t * 0.02 + 0.6; moonHalo.material.opacity = 0.25 + 0.55 * pull; moonMat.uniforms.uFar.value = pull; moonMat.uniforms.uT.value = t; moonMat.uniforms.uNight.value = 1 - dawn; moon.rotation.y -= (1 - dawn) * 2.4;
        const dir = cp.clone().sub(mp), far = dir.length(); dir.normalize();
        const back = smooth(M), dist = 3.3 * Math.pow(far / 3.3, back);
        camera.position.copy(mp).addScaledVector(dir, dist);
        if (back > 0.999) camera.position.copy(cp);
        camera.lookAt(mp.clone().lerp(cl, smooth(ramp(M, 0.55, 1))));
        pond[0].userData.place(t);
        kWater.material.uniforms.uT.value = t; stepSky(t);
        palms.children.forEach((o, i) => { if (o.type === "Group") o.rotation.z = Math.sin(t * 0.6 + i) * 0.04; });
        thoni.position.x = 3.6 - k * 0.9; thoni.position.y = 0.04 + Math.sin(t * 1.1) * 0.015; thoni.rotation.z = Math.sin(t * 0.9) * 0.02;
        thoni.userData.refl.position.x = thoni.position.x; thoni.userData.refl.position.z = thoni.position.z;
        glints.forEach((g) => { g.material.opacity = Math.max(0, Math.sin(t * g.userData.sp + g.userData.ph)) * 0.7; });
      } else if (globeG.visible) {
        const sv = smooth(ramp(j, 0.34, 0.6)), intro = smooth(ramp(j, 0.3, 0.36));
        globeG.scale.setScalar(0.7 + 0.3 * intro);
        arcAt(sv, plane.position);
        const ahead = arcAt(Math.min(1, sv + 0.01), new THREE.Vector3());
        plane.up.copy(plane.position).normalize(); plane.lookAt(ahead.multiplyScalar(globeG.scale.x).add(globeG.position));
        trailG.setDrawRange(0, Math.max(0, Math.round(sv * (NT - 1))));
        const outK = smooth(ramp(j, 0.3, 0.38)), inL = smooth(ramp(j, 0.58, 0.66));
        let dir = KER.clone().lerp(plane.position.clone().normalize(), smooth(ramp(j, 0.36, 0.44))).normalize();
        dir.lerp(LDN, inL).normalize();
        const dist = lerp(lerp(3.2, 7.4, outK), 3.9, inL);
        camera.position.copy(dir).multiplyScalar(dist).add(new THREE.Vector3(0, 0.6, 0));
        camera.lookAt(dir.clone().multiplyScalar(0.6));
      } else {
        const k = smooth(ramp(j, 0.66, 0.9)), f = smooth(ramp(j, 0.9, 1));
        camera.position.set(lerp(lerp(1.2, -3.2, k), -4.6, f) + Math.sin(t * 0.2) * 0.15, lerp(lerp(3.0, 4.6, k), 5.8, f), lerp(lerp(19, 13, k), 6.2, f));
        camera.lookAt(-4.6, lerp(4.6, 5.8, f), 4.5);
        const lift = smooth(ramp(j, 0.76, 0.88)) * 0.55;
        bascs.forEach((b) => { if (b) b.rotation.z = (b.name === "bascL" ? 1 : -1) * lift; });
      }
    } else if (inCine) {
      /* palm side first, round behind to the director's eye, then through */
      const C = hands.position, rv = smooth(ramp(cam, 0.05, 0.42)), thru = smooth(ramp(cam, 0.42, 0.8)), out = smooth(ramp(cam, 0.8, 1));
      const ang = 0, R = lerp(3.4, 2.5, rv);
      const pos = new THREE.Vector3(C.x, C.y + 0.05, C.z + R);
      const look = C.clone();
      if (thru > 0) { pos.set(0, 0.05 * (1 - thru), lerp(C.z + 2.5, C.z - 1.5, thru)); look.set(0, 0, pos.z - 3); }
      if (out > 0) { pos.lerp(new THREE.Vector3(0, 0.1, 9), out); look.lerp(new THREE.Vector3(0, 0, 0), out); }
      camera.position.copy(pos); camera.lookAt(look);
      const part = 1 - Math.pow(1 - ramp(cam, 0.05, 0.62), 3);   /* fast at first, slowing to a stop just short of touching */
      /* the director's frame: one hand an L at the lower left, the other turned over at the upper right */
      handL.position.set(-lerp(0.78, 0.5, part), -lerp(0.74, 0.44, part) + Math.sin(t * 0.8) * 0.01, 0); handR.position.set(lerp(0.78, 0.5, part), lerp(0.74, 0.44, part) - Math.sin(t * 0.8) * 0.01, 0);
      handVein.uniforms.uT.value = t;
      frameLine.visible = false;
      /* nothing waits behind the frame: the dark holds until the bang itself */
      bang.visible = false; flash.visible = false;
      cell.visible = false; memI.count = nucI.count = 0; human.visible = false; burst.visible = false;
      eqCards.forEach((m) => (m.visible = false));
    } else {
      glass.emissiveIntensity = 1.1;
      /* space: the cell drifts in through the words, the camera meets it,
         pulls back while it divides, comes in to the storm, then to him */
      let zc = 9;
      zc = lerp(zc, 5.2, smooth(ramp(p, 0.4, 0.46)));
      zc = lerp(zc, 12, smooth(ramp(p, 0.5, 0.58)));
      zc = lerp(zc, 6.5, smooth(ramp(p, 0.6, 0.64)));
      zc = lerp(zc, 6.6, smooth(ramp(p, 0.72, 0.8)));
      const swing = 0.5 + 0.4 * ramp(p, 0.72, 0.8);
      camera.position.set(Math.sin(t * 0.12) * swing, 0.1 + Math.sin(t * 0.07) * 0.2, zc);
      camera.lookAt(0, -0.2 * ramp(p, 0.72, 0.8), 0);

      const bt = 0.55 + ramp(p, 0.248, 0.5) * 1.15;
      bang.material.uniforms.uB.value = lerp(1.6, 1, ramp(p, 0.245, 0.27));
      bang.material.uniforms.uT.value = bt;
      const ignite = smooth(ramp(p, 0.245, 0.256));    /* out of the dark, all at once */
      bang.visible = true;
      bang.material.uniforms.uA.value = ignite * (1 - 0.62 * ramp(p, 0.29, 0.34) - 0.18 * ramp(p, 0.4, 0.46) - 0.12 * ramp(p, 0.6, 0.66));
      bang.rotation.y = t * 0.05;
      flash.visible = bt < 1.2;
      flash.material.opacity = ignite * Math.exp(-bt * 4);
      flash.scale.setScalar(1.5 + bt * 14);

      const pass = smooth(ramp(p, 0.285, 0.41));
      const grow = smooth(ramp(p, 0.48, 0.5)), lit = smooth(ramp(p, 0.43, 0.48));
      const split = ramp(p, 0.5, 0.585) * (GEN - 0.001), pop = ramp(p, 0.586, 0.6);
      const cs = smooth(ramp(p, 0.28, 0.3)) * (1 + 0.5 * grow);
      cell.visible = cs > 0.001 && split < 0.02;
      cell.scale.setScalar(Math.max(0.001, cs));
      cell.rotation.y = t * 0.12; cell.rotation.x = Math.sin(t * 0.2) * 0.2;
      cell.position.set(lerp(-6.8, 0, pass), Math.sin(Math.PI * pass) * 0.7 + Math.sin(t * 0.7) * 0.06, lerp(-1.5, 0, pass));
      cellGlass.emissiveIntensity = 0.02 + 0.03 * lit + 1.4 * pop;
      nucMat.emissiveIntensity = 0.2 + 2.2 * lit;
      orgMat.emissiveIntensity = 0.3 + 1.0 * lit;
      cellLight.intensity = 7 * lit;
      cellHalo.material.opacity = 0.35 * lit;
      if (cell.visible) stepArcs(t, 0.35 + 0.65 * lit);

      if (split >= 0.02 && pop < 1) {
        const g = Math.floor(split), f = smooth(split - g), n = 1 << (g + 1);
        const k = lerp(sc(g), sc(g + 1), f) * (1 + 0.4 * pop) * (1 - smooth(pop));
        for (let i = 0; i < n; i++) {
          tmpV.lerpVectors(tree[g][i >> 1], tree[g + 1][i], f);
          dummy.position.copy(tmpV); dummy.rotation.set(t * 0.1 + i, t * 0.08, 0); dummy.scale.setScalar(Math.max(0.001, k)); dummy.updateMatrix();
          memI.setMatrixAt(i, dummy.matrix);
          dummy.updateMatrix();
          nucI.setMatrixAt(i, dummy.matrix);
        }
        memI.count = nucI.count = n;
        memI.instanceMatrix.needsUpdate = nucI.instanceMatrix.needsUpdate = true;
        const step = Math.max(1, Math.ceil(n / splitL.length));
        splitL.forEach((sp, j) => {
          const i = j * step; sp.visible = i < n;
          if (!sp.visible) return;
          tmpV.lerpVectors(tree[g][i >> 1], tree[g + 1][i], f);
          sp.position.copy(tmpV); sp.scale.setScalar(2.0 * k); sp.material.opacity = 0.85 * (1 - smooth(pop));
        });
        if (t > nextDraw) { nextDraw = t + 0.09; drawLightning(t, 1); }
      } else { memI.count = nucI.count = 0; splitL.forEach((sp) => (sp.visible = false)); }

      /* the derivations come at the camera and pass it */
      const fly = ramp(p, 0.315, 0.43), eqOn = p > 0.31 && p < 0.44;
      eqCards.forEach((m) => {
        const u = m.userData; m.visible = eqOn;
        if (!eqOn) return;
        const z = u.z + fly * 42;
        m.position.set(u.x, u.y, z); m.rotation.set(0, u.ry, 0);
        const near = zc - z;
        m.material.opacity = smooth(clamp((22 - near) / 10)) * smooth(clamp((near - 0.6) / 2.5)) * 0.9;
      });

      /* DUK: the building rises while the cells divide behind the words; fire glitter from then to London */
      const dukIn = smooth(ramp(p, 0.49, 0.53)) * (1 - smooth(ramp(p, 0.575, 0.6)));
      duk.visible = dukIn > 0.001;
      duk.visible = duk.visible && space.visible; if (duk.visible) { duk.position.y = -1.32 - (1 - dukIn) * 0.15; duk.rotation.set(0, 0, 0); }
      sparks2.material.uniforms.uT.value = t; sparks2.material.uniforms.uA.value = 0.55 * smooth(ramp(p, 0.49, 0.52)) * (1 - smooth(ramp(p, 0.6, 0.665)));
      sparks2.visible = sparks2.material.uniforms.uA.value > 0.001;
      burst.visible = p > 0.585;
      const bl = ramp(p, 0.586, 0.68);
      burstL.visible = false;
      if (burstL.visible) {
        burstL.scale.setScalar(3 + bl * 14); burstL.material.opacity = Math.sin(Math.PI * Math.min(1, bl * 1.6)) * (1 - bl * 0.5);
        burstL.material.rotation = t * 0.3;
        if (t > nextDraw) { nextDraw = t + 0.07; drawLightning(t, 1.4); }
      }
      burst.material.uniforms.uT.value = ramp(p, 0.59, 0.67) * 2;
      burst.material.uniforms.uA.value = 1 - ramp(p, 0.67, 0.76);

      /* him: he comes up out of the light, and stays */
      const hm = smooth(ramp(p, 0.72, 0.8));
      human.visible = hm > 0.001;
      if (human.visible) {
        humanMat.opacity = 0.42 * hm;
        humanMat.emissiveIntensity = 0.18 + 0.6 * (1 - hm) * hm * 4;
        sparkMat.uniforms.uT.value = t; sparkMat.uniforms.uA.value = 1.4 * hm;
        aura.material.opacity = 0.5 * hm * (0.9 + 0.1 * Math.sin(t * 1.2));
        human.position.set(window.innerWidth < 700 || camera.aspect < 1 ? 0 : 1.25, lerp(-0.5, 0.05, hm) + Math.sin(t * 0.8) * 0.04, 0);
        human.rotation.y = Math.sin(t * 0.25) * 0.35; human.rotation.x = -0.32;
        bodyVein.uniforms.uT.value = t; bodyVein.uniforms.uA.value = hm;
        human.rotation.z = Math.sin(t * 0.5) * 0.03;
        heartLight.intensity = 4 * hm * (0.85 + 0.15 * Math.sin(t * 2.4));
        heartGlow.material.opacity = 0.55 * hm * (0.85 + 0.15 * Math.sin(t * 2.4));
      }
    }

    /* the petals: on the wind round the flower; drawn in to the cell; a
       storm out of the burst; then circling him */
    const cellR = cell.scale.x * 1.03;
    pool.forEach((m, i) => {
      const u = m.userData; let vis = false;
      if (p < 0.245) {
        if (i < 34) {
          vis = true;
          const span = 18, x = ((u.r1 * span + t * (0.1 + 0.12 * wind) * u.sp + p * 5) % span) - span / 2;
          m.position.set(x, -1.2 + u.r2 * 4.4 + Math.sin(t * 0.3 * u.sp + u.ph) * 0.35 - (x + span / 2) * 0.03, -5 + u.r3 * 12);
          m.rotation.set(t * 0.3 * u.sp + u.ph, t * 0.18 * u.sp, Math.sin(t * 0.25 + u.ph) * 0.6);
          m.scale.setScalar(0.3);
        }
      } else if (p >= 0.4 && p < 0.5) {
        if (i < 20) {
          vis = true;
          const k = smooth(ramp(p, 0.405 + u.r1 * 0.015, 0.44 + u.r1 * 0.03));
          tmpV.copy(u.dir).multiplyScalar(lerp(5 + u.r2 * 2, cellR, k)).add(cell.position);
          m.position.copy(tmpV);
          m.position.y += Math.sin(t * 0.8 + u.ph) * 0.3 * (1 - k);
          m.rotation.set(t * 0.5 * u.sp * (1 - k) + u.ph, u.ph * 2, u.ph);
          m.scale.setScalar(0.45 * (1 - 0.8 * ramp(p, 0.47, 0.5)));
        }
      } else if (p >= 0.6) {
        vis = true;
        const s1 = smooth(ramp(p, 0.595, 0.64)), k = smooth(ramp(p, 0.72, 0.8));
        const ang = u.r1 * 6.283 + t * (0.12 + 0.2 * u.sp) * (u.r2 > 0.5 ? 1 : -1) + p * 3;
        const rr = (0.6 + u.r2 * 4.6) * (0.1 + 0.9 * s1);
        const sx = Math.cos(ang) * rr, sy = Math.sin(ang) * rr * 0.7, sz = -3 + u.r3 * 7;
        const ring = i % 3, oa = u.r1 * 6.283 + t * (0.32 - ring * 0.07) * (ring === 1 ? -1 : 1);
        const or = 0.85 + 0.28 * ring + u.r2 * 0.3;
        tmpV.set(Math.cos(oa) * or, (u.r3 - 0.5) * 0.3, Math.sin(oa) * or).applyMatrix4(tiltM[ring]);
        tmpV.y += 0.1 + human.position.y; tmpV.x += human.position.x;
        m.position.set(lerp(sx, tmpV.x, k), lerp(sy, tmpV.y, k), lerp(sz, tmpV.z, k));
        m.rotation.set(t * 0.6 * u.sp + u.ph, t * 0.35 * u.sp, Math.sin(t * 0.4 + u.ph));
        m.scale.setScalar(lerp(0.65, 0.36, k) * smooth(ramp(p, 0.6, 0.66)));
      }
      m.visible = vis && !inCine && !inTrip;
    });
    dust.rotation.y = t * 0.01; dust.visible = !inIntro;

    if (inIntro && kerala.visible) renderMirror(kWater);
    else if (inFlower) renderMirror(pondWater);
    renderer.render(scene, camera);
    /* a lens glow: the frame, small and blurred, screened over itself */
    if (hx) {
      hx.globalCompositeOperation = "copy"; hx.filter = "blur(6px) brightness(0.9) contrast(1.8)";
      hx.drawImage(cv, 0, 0, halo.width, halo.height);
    }

    lines.forEach((L) => {
      const v = L.i ? (inIntro ? I : 2) : L.j ? (inTrip ? j : -1) : L.c ? (inCine ? cam : (P < 0.245 ? -1 : 2)) : p;
      const o = smooth(ramp(v, L.a, L.a + 0.014)) * (1 - smooth(ramp(v, L.b - 0.014, L.b))) * (L.j || L.i ? 1 : 1 - ramp(jr, 0, 0.045));
      L.el.style.opacity = o.toFixed(3);
      L.el.style.transform = "translate(-50%, calc(-50% + " + ((1 - o) * 16).toFixed(1) + "px))";
      L.el.style.filter = o < 0.999 ? "blur(" + ((1 - o) * 8).toFixed(1) + "px)" : "none";
    });
    if (cue) cue.classList.toggle("is-gone", RAW > 0.01);
    /* the name over the moon, and the skip button's petal ring filling with the story */
    { if (title3d.userData.k) title3d.scale.setScalar(title3d.userData.k * Math.min(1, camera.aspect / 1.75) * (camera.aspect < 1 ? (camera.fov > 40 ? 1.25 : 0.92) : 1)); const o3 = (1 - smooth(ramp(RAW, 0.006, 0.03))) * (1 - smooth(clamp(dawn * 2.2))); title3d.visible = o3 > 0.01; chromeM.opacity = goldM.opacity = sideM.opacity = petalGlassT.opacity = o3; title3d.position.y = 0.03 + (1 - o3) * 0.22; title3d.rotation.y = Math.sin(t * 0.3) * 0.05; titleKey.intensity = 1.4 * o3; titleRim.intensity = 3 * o3; }
    if (titleEl) { const o = 1 - smooth(ramp(RAW, 0.006, 0.03)); titleEl.style.opacity = o.toFixed(3); titleEl.style.transform = "translate(-50%, calc(-50% - " + ((1 - o) * 30).toFixed(1) + "px))"; titleEl.style.filter = o < 0.999 ? "blur(" + ((1 - o) * 6).toFixed(1) + "px)" : "none"; }
    if (ringEl) ringEl.style.strokeDashoffset = (1 - RAW).toFixed(4);

    p = RAW;
    if (seen) raf = requestAnimationFrame(frame);
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; if (seen) go(); }, { threshold: 0 }).observe(root);
  root.classList.add("is-live");
  if (heroEl && "IntersectionObserver" in window) {
    document.documentElement.classList.add("has-bloom");
    new IntersectionObserver((es) => { if (es[0].isIntersecting && !heroEl.classList.contains("is-arrived")) { heroEl.classList.add("is-arrived"); window.dispatchEvent(new Event("r7d:arrived")); } }, { threshold: 0.3 }).observe(heroEl);
  }
  go();
}
