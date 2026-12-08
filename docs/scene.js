// Low-poly winter diorama. Procedural geometry only. x = longitude, z = -latitude, 1 degree ~ 10 units
// (origin shifted to the middle of the map so numbers stay small).
import * as THREE from 'three';

const V3 = THREE.Vector3;
const LL = (lon, lat) => new V3((lon - 24.5) * 10, 0, -(lat - 43.7) * 10);
const PL = {
  sofia: LL(23.32, 42.70), montana: LL(23.23, 43.41), vidin: LL(22.92, 44.00), craiova: LL(23.80, 44.32),
  slatina: LL(24.37, 44.43), buch: LL(26.10, 44.43), therme: LL(26.07, 44.60), ruse: LL(25.97, 43.88),
  byala: LL(25.74, 43.46), vt: LL(25.63, 43.08), gabrovo: LL(25.32, 42.87),
};
const DANUBE = [[22.1, 44.75], [22.5, 44.5], [22.7, 44.2], [22.88, 44.0], [23.24, 43.83], [23.96, 43.74], [24.90, 43.70], [25.35, 43.62], [25.95, 43.86], [26.6, 44.05], [27.1, 44.22]].map(([a, b]) => LL(a, b));

// ------------------------------------------------------------------ moods (time of day)
// order = story order; mood index is interpolated, so the keyframe table can use fractions
const M = { fri: 0, dusk: 1, night: 2, day: 3, sunset: 4, night2: 5, morn: 6, gold: 7, dusk2: 8, late: 9 };
const MOODS = [
  /* 0 fri 15:30 pale gold */ { top: '#9DB4D8', bot: '#F9E4D6', hs: '#EEF2FB', hg: '#BDB9D2', hi: 1.15, dc: '#FFE2CC', di: 1.1, stars: 0, lights: 0, snow: 0.2, scrim: 0.2, car: 1 },
  /* 1 dusk at the bridge   */ { top: '#3B3F7A', bot: '#E9907F', hs: '#9A90C8', hg: '#5A5078', hi: 0.95, dc: '#FF9E8A', di: 0.8, stars: 0.25, lights: 0.35, snow: 0.35, scrim: 0.68, car: 0.92 },
  /* 2 night                */ { top: '#0B1030', bot: '#2B3672', hs: '#6C7EC8', hg: '#303A66', hi: 1.15, dc: '#9AA8FF', di: 0.55, stars: 1, lights: 1, snow: 1, scrim: 0.88, car: 0.82 },
  /* 3 sat crisp day        */ { top: '#69AEE8', bot: '#E6F2FA', hs: '#E8F2FF', hg: '#B9C4D2', hi: 1.2, dc: '#FFF6E6', di: 1.7, stars: 0, lights: 0, snow: 0.1, scrim: 0.18, car: 1 },
  /* 4 sat 17:00 sunset     */ { top: '#4B3F86', bot: '#FF9F7B', hs: '#A894C8', hg: '#6A5A88', hi: 1.0, dc: '#FFA88A', di: 1.0, stars: 0.1, lights: 0.45, snow: 0.3, scrim: 0.62, car: 0.94 },
  /* 5 night bucharest      */ { top: '#0E0F34', bot: '#3A2A66', hs: '#8070C8', hg: '#3A3060', hi: 1.15, dc: '#B8A0FF', di: 0.55, stars: 1, lights: 1, snow: 0.6, scrim: 0.88, car: 0.82 },
  /* 6 sun soft morning     */ { top: '#B9C6E6', bot: '#FBE3E0', hs: '#EAEFFB', hg: '#CDBBBC', hi: 1.15, dc: '#FFE9D6', di: 1.3, stars: 0, lights: 0.05, snow: 0.2, scrim: 0.18, car: 1 },
  /* 7 sun golden afternoon */ { top: '#86A8DC', bot: '#FFDDC0', hs: '#F4EEF6', hg: '#BAB2CC', hi: 1.1, dc: '#FFD2AA', di: 1.1, stars: 0, lights: 0, snow: 0.15, scrim: 0.25, car: 1 },
  /* 8 dusk at Gabrovo      */ { top: '#2A2E6A', bot: '#D8707A', hs: '#8A80B8', hg: '#524A70', hi: 0.95, dc: '#EE8A74', di: 0.8, stars: 0.45, lights: 0.65, snow: 0.35, scrim: 0.72, car: 0.9 },
  /* 9 late night           */ { top: '#0B1030', bot: '#242E6A', hs: '#6C7EC8', hg: '#303A66', hi: 1.15, dc: '#9AA8FF', di: 0.55, stars: 1, lights: 1, snow: 0.8, scrim: 0.88, car: 0.82 },
];

// ------------------------------------------------------------------ keyframe table (edit me)
// section id -> list of [p, where, mood, zoom, detourWeight]
//   p     0..1 progress through that section (reference line ~55% down the viewport)
//   where waypoint name: sofia montana vidin- vidin vidin+ craiova slatina buch ruse- ruse ruse+ byala vt gabrovo
//   mood  index into MOODS (fractions blend)   zoom 0 = far (drives) .. 1 = close (stops)
//   dw    1 keeps the Sunday detour (Therme / city loop) applied, 0 = car on the plain route
export const KEYS = {
  envelope:      [[0, 'sofia', M.fri, 0.62], [1, 'sofia', M.fri, 0.62]],
  letter:        [[0, 'sofia', M.fri, 0.62], [1, 'sofia', M.fri, 0.72]],
  sp1:           [[0, 'sofia', M.fri, 0.72], [1, 'sofia', M.fri, 0.85]],
  sofia:         [[0, 'sofia', M.fri, 0.72], [1, 'sofia', M.fri, 0.72]],
  'dr-vidin':    [[0, 'sofia', M.fri, 0.35], [0.28, 'montana', 0.45, 0.25], [0.5, 'vidin-', 0.85, 0.6], [0.6, 'vidin', M.dusk, 0.72], [0.7, 'vidin+', 1.1, 0.6], [1, 'craiova', M.night, 0.4]],
  'craiova-fri': [[0, 'craiova', M.night, 0.55], [1, 'craiova', M.night, 0.55]],
  'craiova-sat': [[0, 'craiova', M.night, 0.55], [0.45, 'craiova', M.day, 0.55], [1, 'craiova', M.day, 0.55]],
  'dr-east':     [[0, 'craiova', M.day, 0.7], [0.5, 'slatina', 3.6, 0.3], [1, 'slatina', M.sunset, 0.3]],
  bucharest:     [[0, 'slatina', M.sunset, 0.3], [0.8, 'buch', M.night2, 0.5], [1, 'buch', M.night2, 0.5]],
  sunday:        [[0, 'buch', M.night2, 0.5, 1], [0.35, 'buch', M.morn, 0.6, 1], [1, 'buch', M.morn, 0.6, 1]],
  'dr-ruse':     [[0, 'buch', M.morn, 0.7, 1], [0.12, 'buch', 6.4, 0.55, 0], [0.45, 'ruse-', M.gold, 0.55, 0], [0.58, 'ruse', M.gold, 0.72, 0], [0.7, 'ruse+', M.gold, 0.55, 0], [1, 'byala', M.gold, 0.35, 0]],
  gabrovo:       [[0, 'byala', M.gold, 0.4], [0.7, 'vt', 7.7, 0.55], [1, 'vt', 7.9, 0.6]],
  'dr-gab':      [[0, 'vt', 7.9, 0.6], [1, 'gabrovo', M.dusk2, 0.7]],
  polaroid:      [[0, 'gabrovo', M.dusk2, 0.7], [1, 'gabrovo', M.late, 0.7]],
  finale:        [[0, 'gabrovo', M.late, 0.7], [1, 'gabrovo', M.late, 0.7]],
};

// ------------------------------------------------------------------ small helpers
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-rate * dt));
const smooth = (t) => t * t * (3 - 2 * t);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a);
const C = (h) => new THREE.Color(h);

function xf(geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const m = new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V3(...s));
  geo.applyMatrix4(m); return geo;
}
// merge [geometry, colour] pairs into one vertex-coloured, non-indexed geometry
function mc(parts) {
  const pos = [], nor = [], col = [];
  for (const [g, c] of parts) {
    const ng = g.index ? g.toNonIndexed() : g;
    const p = ng.attributes.position.array, n = ng.attributes.normal.array, cc = C(c);
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    for (let i = 0; i < p.length / 3; i++) col.push(cc.r, cc.g, cc.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}
const box = (w, h, d, p, c, r) => [xf(new THREE.BoxGeometry(w, h, d), p, r), c];
const cone = (r, h, seg, p, c, r2, s) => [xf(new THREE.ConeGeometry(r, h, seg), p, r2, s), c];
const cyl = (rt, rb, h, seg, p, c, r2, s) => [xf(new THREE.CylinderGeometry(rt, rb, h, seg), p, r2, s), c];
const sph = (r, p, c, s, ws = 10, hs = 7) => [xf(new THREE.SphereGeometry(r, ws, hs), p, [0, 0, 0], s), c];
function gable(w, h, d, p, c) {
  const a = [-w / 2, 0, d / 2], b = [w / 2, 0, d / 2], t = [0, h, d / 2], a2 = [-w / 2, 0, -d / 2], b2 = [w / 2, 0, -d / 2], t2 = [0, h, -d / 2];
  const v = [...a, ...b, ...t, ...b2, ...a2, ...t2, ...a, ...t, ...t2, ...a, ...t2, ...a2, ...b, ...b2, ...t2, ...b, ...t2, ...t];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return [xf(g, p), c];
}
function house(x, z, s = 1, wall = '#E9DFD6', roof = '#A8452F', rotY = 0) {
  const g = mc([box(0.5 * s, 0.34 * s, 0.4 * s, [0, 0.17 * s, 0], wall), gable(0.6 * s, 0.3 * s, 0.48 * s, [0, 0.34 * s, 0], roof), gable(0.62 * s, 0.07 * s, 0.5 * s, [0, 0.6 * s, 0], '#FFFFFF')]);
  g.rotateY(rotY); g.translate(x, 0, z); return g;
}

const SHARED = {};
const lam = (opts) => new THREE.MeshLambertMaterial({ flatShading: true, ...opts });
const VC = () => (SHARED.vc ||= lam({ vertexColors: true }));

// ================================================================== init
let started = false;
export async function init({ canvas, carUrl, reduced = false }) {
  if (started) return; started = true;
  const lvhEl = document.getElementById('lvh');
  const rootStyle = document.documentElement.style;
  const varCache = {};
  const setVar = (k, v) => { if (varCache[k] !== v) { varCache[k] = v; rootStyle.setProperty(k, v); } };
  const PHONE = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;

  // ---------- GL (optional)
  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' });
  } catch (e) { renderer = null; }

  // ---------- route
  const dan = new THREE.CatmullRomCurve3(DANUBE, false, 'centripetal'); dan.arcLengthDivisions = 600;
  const danPts = dan.getSpacedPoints(300);
  const nearestRiver = (p) => {
    let bi = 0, bd = 1e9;
    danPts.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.z - p.z) ** 2; if (d < bd) { bd = d; bi = i; } });
    const t = dan.getTangentAt(bi / 300); const q = danPts[bi].clone();
    return { p: q, t: new V3(t.x, 0, t.z).normalize() };
  };
  const bridge = {};
  for (const [name, dirZ] of [['vidin', -1], ['ruse', 1]]) {
    const n = nearestRiver(PL[name]);
    let a = new V3(-n.t.z, 0, n.t.x); if (Math.sign(a.z) !== dirZ) a.negate();
    bridge[name] = { c: n.p, a, rotY: -Math.atan2(a.z, a.x) };
  }
  const BY = 0.52; // deck height
  const at = (b, k, y) => b.c.clone().addScaledVector(b.a, k).setY(y);
  const vb = bridge.vidin, rb = bridge.ruse;
  const nm = {};
  const pts = [];
  const add = (name, v) => { nm[name] = pts.length; pts.push(v); };
  add('sofia', PL.sofia.clone().setY(0.05));
  add('montana', PL.montana.clone().setY(0.05));
  add('v--', at(vb, -2.9, 0.05)); add('vidin-', at(vb, -1.6, BY)); add('vidin', at(vb, 0, BY)); add('vidin+', at(vb, 1.6, BY)); add('v++', at(vb, 2.9, 0.05));
  add('craiova', PL.craiova.clone().setY(0.05));
  add('slatina', PL.slatina.clone().setY(0.05));
  add('buch', PL.buch.clone().setY(0.05));
  add('ruse--', at(rb, -2.9, 0.05)); add('ruse-', at(rb, -1.6, BY)); add('ruse', at(rb, 0, BY)); add('ruse+', at(rb, 1.6, BY)); add('r++', at(rb, 2.9, 0.05));
  add('byala', PL.byala.clone().setY(0.05));
  add('vt', PL.vt.clone().setY(0.05));
  add('gabrovo', PL.gabrovo.clone().setY(0.05));
  const route = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); route.arcLengthDivisions = 1500;
  const ROUTE_LEN = route.getLength();
  const LUT_N = 1200;
  const lut = route.getSpacedPoints(LUT_N);
  const U = {};
  for (const [name, i] of Object.entries(nm)) {
    let bi = 0, bd = 1e9;
    lut.forEach((q, k) => { const d = q.distanceToSquared(pts[i]); if (d < bd) { bd = d; bi = k; } });
    U[name] = bi / LUT_N;
  }
  // some name lookups for KEYS
  const uOf = (w) => (typeof w === 'number' ? w : U[w]);

  // ---------- scene & lights
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#26306A', 20, 60);
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1);
  const sun = new THREE.DirectionalLight('#fff', 1);
  sun.position.set(-6, 11, 7);
  scene.add(hemi, sun, sun.target);

  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 140);
  const world = new THREE.Group(); scene.add(world);

  // ---------- ground slab
  const gg = new THREE.PlaneGeometry(52, 36, 52, 36).toNonIndexed();
  gg.rotateX(-Math.PI / 2);
  { const n = gg.attributes.position.count, col = new Float32Array(n * 3); const tones = ['#FAF8F5', '#F2F4F7', '#EAF1F7', '#FBF3EE', '#E4EEF1', '#F4F6F8'].map(C);
    for (let i = 0; i < n; i += 3) { const t = tones[Math.floor(rnd() * tones.length)]; for (let k = 0; k < 3; k++) { col[(i + k) * 3] = t.r; col[(i + k) * 3 + 1] = t.g; col[(i + k) * 3 + 2] = t.b; } }
    gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const ground = new THREE.Mesh(gg, VC()); ground.position.set(0.5, 0, 5); world.add(ground);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(51.6, 1.3, 35.6), lam({ color: '#2B2F58' })); slab.position.set(0.5, -0.7, 5); world.add(slab);

  // ---------- Danube
  {
    const N = 220, ps = dan.getSpacedPoints(N), pos = [], idx = [];
    const ribbon = (w, y) => {
      const base = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const t = dan.getTangentAt(i / N), nx = -t.z, nz = t.x, l = Math.hypot(nx, nz) || 1, wd = w * (1 + 0.18 * Math.sin(i * 0.21));
        pos.push(ps[i].x + (nx / l) * wd, y, ps[i].z + (nz / l) * wd, ps[i].x - (nx / l) * wd, y, ps[i].z - (nz / l) * wd);
      }
      for (let i = 0; i < N; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    };
    ribbon(0.62, 0.015); const k1 = idx.length; ribbon(0.46, 0.03);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); { const na = g.attributes.normal; for (let i = 0; i < na.count; i++) na.setXYZ(i, 0, 1, 0); };
    g.addGroup(0, k1, 0); g.addGroup(k1, idx.length - k1, 1);
    SHARED.bank = lam({ color: '#FFFFFF' }); SHARED.water = lam({ color: '#3C6E9A', side: THREE.DoubleSide });
    SHARED.bank.side = THREE.DoubleSide;
    world.add(new THREE.Mesh(g, [SHARED.bank, SHARED.water]));
  }

  // ---------- road
  const DASH_N = Math.floor(ROUTE_LEN / 0.36);
  const dashGeo = new THREE.BoxGeometry(0.26, 0.025, 0.1);
  const dashDim = new THREE.InstancedMesh(dashGeo, new THREE.MeshBasicMaterial({ color: '#8C93AD', transparent: true, opacity: 0.55 }), DASH_N);
  const dashLit = new THREE.InstancedMesh(dashGeo, new THREE.MeshBasicMaterial({ color: '#FFC866' }), DASH_N);
  { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(1, 1, 1);
    for (let i = 0; i < DASH_N; i++) {
      const u = (i + 0.5) / DASH_N, p = route.getPointAt(u), t = route.getTangentAt(u);
      q.setFromAxisAngle(new V3(0, 1, 0), -Math.atan2(t.z, t.x));
      m.compose(new V3(p.x, p.y + 0.045, p.z), q, s); dashDim.setMatrixAt(i, m); dashLit.setMatrixAt(i, m);
    }
    dashLit.count = 0; dashDim.frustumCulled = dashLit.frustumCulled = false; world.add(dashDim, dashLit); }
  // asphalt ribbon under the dashes
  { const N = 500, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const u = i / N, p = route.getPointAt(u), t = route.getTangentAt(u), l = Math.hypot(t.x, t.z) || 1, nx = -t.z / l * 0.17, nz = t.x / l * 0.17; pos.push(p.x + nx, p.y + 0.02, p.z + nz, p.x - nx, p.y + 0.02, p.z - nz); }
    for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); { const na = g.attributes.normal; for (let i = 0; i < na.count; i++) na.setXYZ(i, 0, 1, 0); };
    SHARED.road = lam({ color: '#4B5270', side: THREE.DoubleSide }); world.add(new THREE.Mesh(g, SHARED.road)); }

  // ---------- emissive things
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff' });
  const warmMat = new THREE.MeshBasicMaterial({ color: '#FFC866' });
  const winTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d');
    const cm = document.createElement('canvas'); cm.width = 64; cm.height = 128; const y = cm.getContext('2d');
    x.fillStyle = '#7C849F'; x.fillRect(0, 0, 64, 128); y.fillStyle = '#000'; y.fillRect(0, 0, 64, 128);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      const on = rnd() < 0.62; x.fillStyle = on ? '#C9C0A8' : '#4E5573'; x.fillRect(c * 16 + 3, r * 16 + 4, 10, 9);
      if (on) { y.fillStyle = rnd() < 0.5 ? '#FFC866' : '#FFE2A0'; y.fillRect(c * 16 + 3, r * 16 + 4, 10, 9); }
    }
    const a = new THREE.CanvasTexture(cv), b = new THREE.CanvasTexture(cm);
    for (const t of [a, b]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; }
    return [a, b];
  })();
  const winMat = new THREE.MeshLambertMaterial({ map: winTex[0], emissive: '#fff', emissiveMap: winTex[1], emissiveIntensity: 0 });
  function tower(x, z, w, h, d) {
    const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 0.7, uv.getY(i) * h / 1.1);
    const m = new THREE.Mesh(g, winMat); m.position.set(x, h / 2, z); world.add(m); return m;
  }
  function glowTex(inner = 'rgba(255,200,102,1)', outer = 'rgba(255,200,102,0)') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const glowT = glowTex();
  const halos = [];
  function halo(x, y, z, s, color = '#FFC866', o = 0.7) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(x, y, z); sp.scale.set(s, s, 1); sp.userData.o = o; world.add(sp); halos.push(sp); return sp;
  }

  // bulbs (instanced)
  const bulbSpots = [];
  const bulbCols = ['#FFC866', '#FFE2A0', '#F58CA6', '#FFFFFF', '#FFC866'];
  const pushBulb = (x, y, z, c) => bulbSpots.push([x, y, z, c || bulbCols[Math.floor(rnd() * bulbCols.length)]]);
  const stringLights = (a, b, sag, n) => { for (let i = 0; i <= n; i++) { const t = i / n; pushBulb(lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)); } };

  // ---------- landmarks
  const labels = [];
  const labelDefs = [];
  const label = (text, v, y, small) => labelDefs.push({ text, v, y, small });

  // Sofia: Alexander Nevsky style cathedral
  { const s = PL.sofia, cx = s.x + 1.55, cz = s.z - 0.5;
    const g = mc([
      box(1.5, 0.55, 1.0, [0, 0.28, 0], '#EFE6D6'), box(0.9, 0.36, 0.9, [0, 0.73, 0], '#F4ECDC'),
      cyl(0.34, 0.36, 0.28, 10, [0, 1.05, 0], '#F4ECDC'), sph(0.34, [0, 1.19, 0], '#E8B73C', [1, 0.95, 1], 12, 8),
      sph(0.2, [0.62, 0.62, 0.3], '#E8B73C', [1, 1, 1], 8, 6), sph(0.2, [-0.62, 0.62, 0.3], '#E8B73C', [1, 1, 1], 8, 6),
      sph(0.2, [0.62, 0.62, -0.3], '#E8B73C', [1, 1, 1], 8, 6), sph(0.2, [-0.62, 0.62, -0.3], '#E8B73C', [1, 1, 1], 8, 6),
      box(0.3, 1.35, 0.3, [-0.95, 0.68, 0.55], '#EFE6D6'), cone(0.25, 0.4, 6, [-0.95, 1.55, 0.55], '#E8B73C'),
      box(0.2, 0.3, 0.06, [0, 0.2, 0.52], '#8A6A48'), cone(0.04, 0.2, 4, [0, 1.52, 0], '#E8B73C'),
    ]);
    const m = new THREE.Mesh(g, VC()); m.position.set(cx, 0, cz); world.add(m);
    for (const [dx, dz, c] of [[-2.1, 0.3, '#D9C9B2'], [-1.1, 1.0, '#E2D4C0'], [2.4, 0.8, '#D8CBB8'], [1.2, 1.2, '#E9DDCB']]) world.add(new THREE.Mesh(house(s.x + dx + 0.4, s.z + dz - 0.6, 0.9, c, '#A8452F', rr(-0.3, 0.3)), VC()));
    label('София', s, 2.6); }

  // Montana, Slatina, Byala, Veliko Tarnovo: tiny hamlets
  for (const [n, p, lab] of [['montana', PL.montana, 'Монтана'], ['slatina', PL.slatina, 'Слатина'], ['byala', PL.byala, 'Бяла'], ['vt', PL.vt, 'В. Търново']]) {
    const parts = [];
    for (let i = 0; i < 4; i++) { const side = i % 2 ? 1 : -1; parts.push(house(p.x + side * rr(0.8, 1.5), p.z + rr(-0.8, 0.8), rr(0.8, 1.0), ['#E9DFD6', '#EAD3C0', '#D9E0E6'][i % 3], ['#A8452F', '#8E1F3C', '#6B3A2C'][i % 3], rr(-0.5, 0.5))); }
    parts.forEach((g) => world.add(new THREE.Mesh(g, VC())));
    label(lab, p, 1.35, true);
  }

  // Vidin: cable-stayed bridge  &  Ruse: steel truss
  { const grp = new THREE.Group(); grp.position.copy(vb.c); grp.rotation.y = vb.rotY; world.add(grp);
    const L = 3.3;
    const parts = [box(L, 0.1, 0.55, [0, BY - 0.06, 0], '#B9C0D0'), box(L, 0.05, 0.62, [0, BY - 0.12, 0], '#6F7790'),
      box(0.14, 1.9, 0.14, [-0.7, 0.95, 0.38], '#F0F0F4'), box(0.14, 1.9, 0.14, [-0.7, 0.95, -0.38], '#F0F0F4'),
      box(0.14, 1.9, 0.14, [0.7, 0.95, 0.38], '#F0F0F4'), box(0.14, 1.9, 0.14, [0.7, 0.95, -0.38], '#F0F0F4'),
      box(0.14, 0.1, 0.9, [-0.7, 1.55, 0], '#F0F0F4'), box(0.14, 0.1, 0.9, [0.7, 1.55, 0], '#F0F0F4'),
      box(0.22, 0.6, 0.22, [-0.7, 0.1, 0.38], '#8A93A8'), box(0.22, 0.6, 0.22, [0.7, 0.1, -0.38], '#8A93A8'), box(0.22, 0.6, 0.22, [-0.7, 0.1, -0.38], '#8A93A8'), box(0.22, 0.6, 0.22, [0.7, 0.1, 0.38], '#8A93A8'),
      // ramps
      box(1.3, 0.1, 0.55, [-(L / 2 + 0.55), BY / 2 - 0.12, 0], '#B9C0D0', [0, 0, 0.36]), box(1.3, 0.1, 0.55, [(L / 2 + 0.55), BY / 2 - 0.12, 0], '#B9C0D0', [0, 0, -0.36])];
    grp.add(new THREE.Mesh(mc(parts), VC()));
    const lp = [];
    for (const px of [-0.7, 0.7]) for (const side of [-1, 1]) for (let k = 1; k <= 5; k++) for (const dir of [-1, 1]) lp.push(px, 1.8, side * 0.38, px + dir * k * 0.26, BY, side * 0.26);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    grp.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#F6F1F4', transparent: true, opacity: 0.8 })));
    label('Видин', vb.c, 2.6); }
  { const grp = new THREE.Group(); grp.position.copy(rb.c); grp.rotation.y = rb.rotY; world.add(grp);
    const L = 3.3, parts = [box(L, 0.1, 0.6, [0, BY - 0.06, 0], '#8795AB'), box(1.3, 0.1, 0.6, [-(L / 2 + 0.55), BY / 2 - 0.12, 0], '#8795AB', [0, 0, 0.36]), box(1.3, 0.1, 0.6, [(L / 2 + 0.55), BY / 2 - 0.12, 0], '#8795AB', [0, 0, -0.36])];
    for (const side of [-1, 1]) {
      parts.push(box(L, 0.07, 0.07, [0, BY + 0.7, side * 0.32], '#6F7F98'));
      for (let i = 0; i <= 8; i++) {
        const x = -L / 2 + (i * L) / 8;
        parts.push(box(0.05, 0.7, 0.05, [x, BY + 0.35, side * 0.32], '#6F7F98'));
        if (i < 8) parts.push(box(0.05, 0.86, 0.05, [x + L / 16, BY + 0.35, side * 0.32], '#6F7F98', [0, 0, (i % 2 ? 1 : -1) * 0.7]));
      }
    }
    for (const x of [-1.0, 1.0]) parts.push(box(0.28, 0.7, 0.8, [x, 0.1, 0], '#6F7790'));
    grp.add(new THREE.Mesh(mc(parts), VC()));
    label('Русе', rb.c, 2.2); }

  // Craiova: Christmas market
  { const c = PL.craiova, tx = c.x + 0.4, tz = c.z - 1.7;
    const parts = [cone(0.85, 1.0, 9, [0, 0.95, 0], '#1F5A4A'), cone(0.68, 0.9, 9, [0, 1.5, 0], '#25695A'), cone(0.5, 0.8, 9, [0, 2.0, 0], '#2B7762'), cyl(0.09, 0.12, 0.5, 6, [0, 0.25, 0], '#5A3B2A'),
      cone(0.8, 0.28, 9, [0, 0.82, 0], '#FFFFFF'), cone(0.46, 0.22, 9, [0, 1.52, 0], '#FFFFFF'), cone(0.3, 0.2, 9, [0, 2.02, 0], '#FFFFFF')];
    const tree = new THREE.Mesh(mc(parts), VC()); tree.position.set(tx, 0, tz); world.add(tree);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), warmMat); star.position.set(tx, 2.6, tz); world.add(star); SHARED.star = star;
    for (let i = 0; i < 46; i++) { const t = i / 46, y = 0.55 + t * 1.85, r = lerp(0.8, 0.1, t) + 0.04, a = t * 17; pushBulb(tx + Math.cos(a) * r, y, tz + Math.sin(a) * r); }
    halo(tx, 1.6, tz, 3.6, '#FFC866', 0.5);
    // huts
    const huts = [];
    const roofs = ['#8E1F3C', '#F6F1F4', '#8E1F3C', '#1F5A4A', '#F6F1F4'];
    const hp = [[-1.9, -1.0], [-1.1, -2.2], [1.9, -2.2], [2.7, -1.1], [-0.2, -2.9]];
    hp.forEach(([dx, dz], i) => {
      const x = c.x + dx, z = c.z + dz, ry = Math.atan2(-dx + 0.4, -dz - 1.7) * 0.4;
      const g = mc([box(0.62, 0.42, 0.45, [0, 0.21, 0], '#B07A4A'), box(0.5, 0.06, 0.08, [0, 0.34, 0.26], '#FFE2A0'), gable(0.78, 0.34, 0.6, [0, 0.42, 0], roofs[i]), gable(0.8, 0.06, 0.62, [0, 0.74, 0], '#FFFFFF'), box(0.06, 0.4, 0.06, [-0.3, 0.2, 0.26], '#6B4A30'), box(0.06, 0.4, 0.06, [0.3, 0.2, 0.26], '#6B4A30')]);
      g.rotateY(ry); g.translate(x, 0, z); world.add(new THREE.Mesh(g, VC()));
      pushBulb(x - 0.3, 0.48, z + 0.3, '#FFE2A0'); pushBulb(x, 0.46, z + 0.34, '#FFC866'); pushBulb(x + 0.3, 0.48, z + 0.3, '#FFE2A0');
      halo(x, 0.5, z + 0.2, 1.1, '#FFC866', 0.55);
    });
    // strings of lights
    for (let i = 0; i < hp.length - 1; i++) stringLights([c.x + hp[i][0], 0.95, c.z + hp[i][1]], [c.x + hp[i + 1][0], 0.95, c.z + hp[i + 1][1]], 0.18, 8);
    stringLights([tx - 2.0, 1.2, tz + 0.4], [tx, 2.5, tz], 0.0, 8); stringLights([tx, 2.5, tz], [tx + 2.2, 1.2, tz + 0.2], 0.0, 8);
    // Ferris wheel
    const wx = c.x + 3.1, wz = c.z - 2.5, R = 0.95;
    const wh = new THREE.Group(); wh.position.set(wx, R + 0.35, wz); world.add(wh);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.035, 5, 28), lam({ color: '#F6F1F4' })); wh.add(ring);
    const spokes = []; for (let i = 0; i < 8; i++) spokes.push([xf(new THREE.BoxGeometry(R * 2, 0.025, 0.025), [0, 0, 0], [0, 0, (i * Math.PI) / 8]), '#F6F1F4']);
    wh.add(new THREE.Mesh(mc(spokes), VC()));
    const gond = []; const gcols = ['#8E1F3C', '#FFC866', '#F58CA6', '#1F5A4A'];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const col = C(gcols[i % 4]); const g = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: col.clone() })); g.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); g.userData.a = a; g.userData.col = col; wh.add(g); gond.push(g); }
    const legs = new THREE.Mesh(mc([box(0.07, R + 0.4, 0.07, [-0.45, (R + 0.4) / 2, 0.12], '#9AA3B8', [0, 0, 0.35]), box(0.07, R + 0.4, 0.07, [0.45, (R + 0.4) / 2, 0.12], '#9AA3B8', [0, 0, -0.35]), box(0.07, R + 0.4, 0.07, [-0.45, (R + 0.4) / 2, -0.12], '#9AA3B8', [0, 0, 0.35]), box(0.07, R + 0.4, 0.07, [0.45, (R + 0.4) / 2, -0.12], '#9AA3B8', [0, 0, -0.35])]), VC()); legs.position.set(wx, 0, wz); world.add(legs);
    SHARED.wheel = wh; SHARED.gond = gond;
    halo(wx, R + 0.35, wz, 3.0, '#F58CA6', 0.4);
    label('Крайова', c, 3.45); }

  // Bucharest: arch, blocks
  { const b = PL.buch;
    const arch = mc([box(0.28, 0.9, 0.5, [-0.38, 0.45, 0], '#E4DACB'), box(0.28, 0.9, 0.5, [0.38, 0.45, 0], '#E4DACB'), box(1.2, 0.34, 0.55, [0, 1.07, 0], '#EDE3D4'), box(1.28, 0.1, 0.6, [0, 1.3, 0], '#D6C8B2'), box(0.9, 0.12, 0.45, [0, 1.41, 0], '#E4DACB')]);
    const am = new THREE.Mesh(arch, VC()); am.position.set(b.x + 0.9, 0, b.z - 0.05); world.add(am);
    pushBulb(b.x + 0.9, 1.5, b.z + 0.25, '#FFE2A0'); halo(b.x + 0.9, 1.0, b.z + 0.1, 1.6, '#FFC866', 0.35);
    tower(b.x + 2.3, b.z - 0.5, 0.8, 2.3, 0.8); tower(b.x + 3.4, b.z + 0.6, 0.75, 1.7, 0.75); tower(b.x + 2.6, b.z + 1.7, 0.9, 2.7, 0.9);
    tower(b.x - 2.4, b.z + 1.0, 0.8, 1.9, 0.8); tower(b.x - 3.4, b.z - 0.3, 0.9, 2.5, 0.8); tower(b.x - 2.0, b.z - 1.1, 0.7, 1.5, 0.7); tower(b.x + 1.6, b.z + 2.2, 0.7, 1.4, 0.7);
    for (let i = 0; i < 5; i++) { const g = house(b.x + rr(-3.6, 4.2), b.z + rr(0.9, 2.8), 0.9, ['#E9DFD6', '#D9E0E6', '#EAD3C0'][i % 3], '#8E4A3A', rr(-0.4, 0.4)); world.add(new THREE.Mesh(g, VC())); }
    label('Букурещ', new V3(b.x - 0.2, 0, b.z + 1.5), 0.9); }

  // Therme: glass dome with palms and steam
  const steam = [];
  { const t = PL.therme;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#BFEAF2', transparent: true, opacity: 0.32, flatShading: true, depthWrite: false, side: THREE.DoubleSide }));
    dome.position.set(t.x, 0, t.z - 0.1); dome.renderOrder = 5; world.add(dome);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(1.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)), new THREE.LineBasicMaterial({ color: '#F6F1F4', transparent: true, opacity: 0.8 }));
    edges.position.copy(dome.position); world.add(edges);
    { const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.12, 20), lam({ color: '#E7C9A0' })); pad.position.set(t.x, 0.05, t.z - 0.1); world.add(pad);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(0.62, 14), lam({ color: '#52C0D6' })); pool.position.set(t.x + 0.1, 0.125, t.z + 0.15); pool.rotation.x = -Math.PI / 2; world.add(pool); }
    const palm = (x, z, h) => { const p = [cyl(0.03, 0.05, h, 5, [0, h / 2, 0], '#8B6A45', [0.1, 0, 0.1])]; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.push([xf(new THREE.ConeGeometry(0.07, 0.55, 3), [Math.cos(a) * 0.22, h - 0.05, Math.sin(a) * 0.22], [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25]), '#2E8B57']); } const m = new THREE.Mesh(mc(p), VC()); m.position.set(t.x + x, 0.1, t.z - 0.1 + z); world.add(m); };
    palm(-0.5, -0.1, 0.8); palm(0.45, -0.35, 0.95); palm(-0.1, 0.5, 0.7); palm(0.6, 0.3, 0.6);
    const sm = new THREE.SpriteMaterial({ map: glowTex('rgba(255,255,255,.9)', 'rgba(255,255,255,0)'), transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 7; i++) { const s = new THREE.Sprite(sm.clone()); s.userData.ph = i / 7; s.userData.dx = rr(-0.35, 0.35); s.userData.dz = rr(-0.3, 0.3); world.add(s); steam.push(s); }
    SHARED.thermeP = t;
    halo(t.x, 0.7, t.z - 0.1, 3.0, '#7FE0F0', 0.32);
    label('Терме', t, 2.4); }

  // Gabrovo
  { const g0 = PL.gabrovo;
    const hills = [];
    for (const [dx, dz, r, h, col] of [[-1.9, -0.5, 1.5, 0.8, '#E8EEF0'], [1.9, -0.3, 1.4, 0.7, '#DFE9E6'], [0.2, -1.6, 1.8, 1.0, '#EAF0F2'], [-0.8, 1.6, 1.3, 0.6, '#E2ECEA']]) hills.push(cone(r, h, 7, [dx, h / 2, dz], col));
    world.add(new THREE.Mesh(mc(hills), VC()));
    const hs = [];
    for (let i = 0; i < 10; i++) { const a = rr(0, 6.28), rad = rr(0.9, 2.2); const x = g0.x + Math.cos(a) * rad * 1.1, z = g0.z + Math.sin(a) * rad * 0.7 - 0.5; if (Math.hypot(x - g0.x, z - g0.z) < 0.7) continue; const g = house(x, z, rr(0.7, 1.0), ['#F2E6D6', '#E9D8C4', '#DCE6EA'][i % 3], ['#A8452F', '#B5533C', '#7A3A2C'][i % 3], rr(-0.6, 0.6)); g.translate(0, 0.25, 0); hs.push(g); }
    hs.forEach((g) => world.add(new THREE.Mesh(g, VC())));
    // stone bridge over a creek
    const sx = g0.x + 1.0, sz = g0.z + 0.85;
    const cr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2.6), lam({ color: '#4F7FA3' })); cr.rotation.x = -Math.PI / 2; cr.position.set(sx, 0.03, sz - 0.4); world.add(cr);
    const sb = mc([[xf(new THREE.TorusGeometry(0.32, 0.12, 5, 8, Math.PI), [0, 0.0, 0], [0, 0, 0]), '#A9A39A'], box(0.9, 0.12, 0.34, [0, 0.38, 0], '#B9B3AA')]); const sbm = new THREE.Mesh(sb, VC()); sbm.position.set(sx, 0, sz); sbm.rotation.y = Math.PI / 2; world.add(sbm);
    // clock tower
    const ct = mc([box(0.3, 1.1, 0.3, [0, 0.55, 0], '#E8DECF'), box(0.38, 0.14, 0.38, [0, 1.15, 0], '#B5533C'), cone(0.28, 0.4, 4, [0, 1.42, 0], '#8E1F3C', [0, Math.PI / 4, 0]), cyl(0.11, 0.11, 0.03, 12, [0, 0.9, 0.16], '#FFF6D8', [Math.PI / 2, 0, 0])]);
    const ctm = new THREE.Mesh(ct, VC()); ctm.position.set(g0.x - 0.95, 0, g0.z + 0.5); world.add(ctm);
    label('Габрово', g0, 2.3); }

  // Balkan mountains
  { const parts = [];
    const mt = (x, z, r, h) => { r *= 0.72; h *= 0.85; parts.push(cone(r, h, 7, [x, h / 2, z], '#5F6F8C', [0, rr(0, 6), 0])); parts.push(cone(r * 0.46, h * 0.46, 7, [x, h * 0.77, z], '#FFFFFF', [0, 0, 0])); };
    const sw = PL.sofia, mo = PL.montana;
    const m1 = LL(23.02, 43.12), m2 = LL(23.62, 43.1);
    [[m1.x, m1.z, 1.6, 2.6], [m1.x - 1.6, m1.z + 0.6, 1.3, 1.9], [m1.x - 0.4, m1.z - 1.5, 1.4, 2.2], [m1.x - 2.2, m1.z - 1.3, 1.5, 2.3], [m1.x - 0.8, m1.z + 1.5, 1.2, 1.6],
      [m2.x, m2.z, 1.7, 2.7], [m2.x + 1.8, m2.z - 0.4, 1.4, 2.0], [m2.x + 0.9, m2.z - 1.9, 1.5, 2.2], [m2.x + 2.7, m2.z + 1.0, 1.3, 1.7], [m2.x + 0.5, m2.z + 1.6, 1.1, 1.5],
    ].forEach((a) => mt(...a));
    const g1 = LL(25.0, 42.92), g2 = LL(25.68, 42.78), g3 = LL(24.2, 43.0), g4 = LL(26.2, 42.9);
    [[g1.x, g1.z, 1.6, 2.4], [g1.x - 1.3, g1.z + 1.2, 1.3, 1.8], [g2.x, g2.z, 1.5, 2.2], [g2.x + 1.8, g2.z - 0.2, 1.3, 1.7], [g3.x, g3.z, 1.5, 2.0], [g3.x - 1.8, g3.z + 0.8, 1.2, 1.5], [g4.x, g4.z, 1.6, 2.1], [g1.x + 0.6, g1.z + 2.2, 1.0, 1.3], [-18.5, 8.5, 1.4, 1.7], [20.5, 9.0, 1.5, 1.9]].forEach((a) => mt(...a));
    world.add(new THREE.Mesh(mc(parts), VC())); }

  // ---------- fir trees (instanced)
  { const geo = mc([cyl(0.04, 0.06, 0.2, 5, [0, 0.1, 0], '#5A3B2A'), cone(0.3, 0.55, 6, [0, 0.45, 0], '#1F5A4A'), cone(0.24, 0.5, 6, [0, 0.75, 0], '#25695A'), cone(0.17, 0.42, 6, [0, 1.02, 0], '#2B7762'), cone(0.21, 0.16, 6, [0, 0.9, 0], '#FFFFFF'), cone(0.14, 0.14, 6, [0, 1.12, 0], '#FFFFFF')]);
    const COUNT = PHONE ? 420 : 760, keep = [];
    const avoid = [...lut.filter((_, i) => i % 3 === 0).map((p) => [p.x, p.z, 0.75]), ...danPts.filter((_, i) => i % 2 === 0).map((p) => [p.x, p.z, 0.95]),
      ...['sofia', 'craiova', 'buch', 'therme', 'gabrovo', 'montana', 'slatina', 'byala', 'vt'].map((k) => [PL[k].x + (k === 'sofia' ? 1 : 0), PL[k].z, k === 'buch' ? 4.8 : 3.4])];
    for (let tries = 0; keep.length < COUNT && tries < 12000; tries++) {
      const x = rr(-24, 25), z = rr(-11.8, 20);
      if (avoid.some(([ax, az, r]) => (ax - x) ** 2 + (az - z) ** 2 < r * r)) continue;
      keep.push([x, z]);
    }
    const im = new THREE.InstancedMesh(geo, VC(), keep.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    keep.forEach(([x, z], i) => { const s = rr(0.5, 0.95); q.setFromAxisAngle(new V3(0, 1, 0), rr(0, 6)); m.compose(new V3(x, 0, z), q, new V3(s, s * rr(0.9, 1.3), s)); im.setMatrixAt(i, m); c.setScalar(rr(0.85, 1.1)); im.setColorAt(i, c); });
    im.frustumCulled = false; world.add(im); }

  // ---------- bulbs instanced
  const bulbIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.055, 0), bulbMat, bulbSpots.length);
  { const m = new THREE.Matrix4(); bulbSpots.forEach(([x, y, z, col], i) => { m.makeTranslation(x, y, z); bulbIM.setMatrixAt(i, m); bulbIM.setColorAt(i, C(col)); }); bulbIM.frustumCulled = false; world.add(bulbIM); }

  // ---------- jumping fish at the bridges
  const jumpers = [];
  { const fg = mc([sph(0.07, [0, 0, 0], '#F58CA6', [1.7, 0.8, 0.8], 7, 5), cone(0.07, 0.14, 4, [-0.15, 0, 0], '#FFC866', [0, 0, Math.PI / 2])]);
    for (const b of [vb, rb]) for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(fg, VC()); m.userData = { b, off: rr(-1.2, 1.2), side: rr(-0.5, 0.5), ph: rr(0, 3), per: rr(2.2, 3.2) }; m.visible = false; world.add(m); jumpers.push(m); } }

  // ---------- labels
  async function makeLabels() {
    try { await Promise.race([document.fonts.load('400 40px "Yeseva One"', 'Крайова'), new Promise((r) => setTimeout(r, 3500))]); } catch (e) { /* ignore */ }
    for (const d of labelDefs) {
      const cv = document.createElement('canvas'); const fs = d.small ? 34 : 46; const x = cv.getContext('2d');
      x.font = `400 ${fs}px "Yeseva One", Georgia, serif`; const tw = Math.ceil(x.measureText(d.text).width); const W = tw + 44, H = fs + 30;
      cv.width = W; cv.height = H;
      x.font = `400 ${fs}px "Yeseva One", Georgia, serif`;
      x.fillStyle = 'rgba(246,241,244,.94)'; x.beginPath(); x.roundRect(2, 2, W - 4, H - 4, 10); x.fill();
      x.strokeStyle = '#8E1F3C'; x.lineWidth = 3; x.setLineDash([9, 6]); x.beginPath(); x.roundRect(8, 8, W - 16, H - 16, 7); x.stroke();
      x.setLineDash([]); x.fillStyle = '#1B1F3B'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(d.text, W / 2, H / 2 + 2);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, fog: false }));
      const hgt = d.small ? 0.42 : 0.58; sp.scale.set((W / H) * hgt, hgt, 1); sp.position.set(d.v.x, d.y, d.v.z); sp.renderOrder = 20; sp.userData.base = d.y; world.add(sp); labels.push(sp);
    }
  }
  makeLabels();

  // ---------- car
  const CAR_ASPECT = 499 / 720;
  const car = new THREE.Group(); scene.add(car);
  const carMat = new THREE.SpriteMaterial({ transparent: true, alphaTest: 0.03, depthWrite: false, depthTest: false, sizeAttenuation: true });
  const carSpr = new THREE.Sprite(carMat); carSpr.center.set(0.5, 0.04); carSpr.renderOrder = 50; car.add(carSpr);
  if (carUrl) { const img = new Image(); img.onload = () => { const t = new THREE.Texture(img); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.ClampToEdgeWrapping; t.needsUpdate = true; carMat.map = t; carMat.needsUpdate = true; }; img.src = carUrl; }
  const blobT = glowTex('rgba(0,0,0,.55)', 'rgba(0,0,0,0)');
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.55), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); blob.rotation.x = -Math.PI / 2; blob.position.y = 0.06; blob.renderOrder = 2; car.add(blob);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,225,150,.9)', 'rgba(255,225,150,0)'), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); beam.rotation.x = -Math.PI / 2; beam.position.y = 0.09; beam.renderOrder = 3; car.add(beam);
  const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: '#FFE9B0', transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })); lamp.scale.set(0.9, 0.9, 1); lamp.renderOrder = 51; car.add(lamp);

  // ---------- snow
  const SNOW_N = PHONE ? 380 : 800, SW = 28, SH = 14, SD = 24;
  const snowPos = new Float32Array(SNOW_N * 3), snowV = new Float32Array(SNOW_N * 2);
  for (let i = 0; i < SNOW_N; i++) { snowPos[i * 3] = rr(-SW / 2, SW / 2); snowPos[i * 3 + 1] = rr(0, SH); snowPos[i * 3 + 2] = rr(-SD / 2, SD / 2); snowV[i * 2] = rr(0.5, 1.1); snowV[i * 2 + 1] = rr(0, 6); }
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ size: 0.12, map: glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), color: '#fff', transparent: true, depthWrite: false, opacity: 0.9, fog: false }));
  snow.frustumCulled = false; scene.add(snow);

  // ================================================================== sizing
  let W = 0, H = 0, portrait = true;
  function resize() {
    const w = innerWidth, h = lvhEl.offsetHeight || innerHeight;
    if (w === W && h === H) return;
    W = w; H = h; portrait = w < h;
    if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); }
    camera.aspect = w / h; camera.fov = portrait ? 50 : 38; camera.updateProjectionMatrix();
    applyView();
  }
  function applyView() { camera.setViewOffset(W, H, 0, H * (portrait ? 0.2 : 0.13), W, H); }
  let rt = 0; const onResize = () => { clearTimeout(rt); rt = setTimeout(resize, 120); };
  addEventListener('resize', onResize); addEventListener('orientationchange', () => setTimeout(resize, 300));
  resize();

  // ================================================================== scroll mapping
  const rows = [];
  let layoutDirty = true;
  const app = document.getElementById('app');
  function layout() {
    rows.length = 0;
    for (const [id, keys] of Object.entries(KEYS)) {
      const el = document.getElementById(id); if (!el) continue;
      const r = el.getBoundingClientRect(); rows.push({ id, top: r.top + scrollY, h: Math.max(1, r.height), keys: keys.map((k) => ({ p: k[0], u: uOf(k[1]), m: k[2], z: k[3], dw: k[4] ?? 0 })) });
    }
    rows.sort((a, b) => a.top - b.top); layoutDirty = false;
  }
  if ('ResizeObserver' in window) new ResizeObserver(() => { layoutDirty = true; }).observe(app);
  addEventListener('load', () => { layoutDirty = true; });
  addEventListener('resize', () => { layoutDirty = true; });
  function sample(keys, p) {
    if (p <= keys[0].p) return keys[0];
    for (let i = 1; i < keys.length; i++) {
      if (p <= keys[i].p) { const a = keys[i - 1], b = keys[i], t = (p - a.p) / (b.p - a.p || 1); return { u: lerp(a.u, b.u, t), m: lerp(a.m, b.m, t), z: lerp(a.z, b.z, t), dw: lerp(a.dw, b.dw, t) }; }
    }
    return keys[keys.length - 1];
  }
  const tg = { u: 0, m: 0, z: 0.6, dw: 0 };
  function readScroll() {
    if (layoutDirty) layout();
    if (!rows.length) return;
    const y = scrollY + innerHeight * 0.55;
    let r = rows[0];
    for (const row of rows) { if (row.top <= y) r = row; else break; }
    const s = sample(r.keys, clamp((y - r.top) / r.h));
    tg.u = s.u; tg.m = s.m; tg.z = s.z; tg.dw = s.dw;
  }

  // ================================================================== state
  const st = { u: U.sofia, m: 0, z: 0.6, dw: 0, tx: PL.sofia.x, tz: PL.sofia.z, ty: 0, thermeA: 0, loopA: 0 };
  let choice = null;
  addEventListener('sunday-choice', (e) => { choice = e.detail; });
  const lightsNow = { lights: 0, snow: 0, car: 1 };
  const tmpC = new THREE.Color(), tmpD = new THREE.Color();
  function applyMood(m) {
    const i = clamp(Math.floor(m), 0, MOODS.length - 1), j = Math.min(i + 1, MOODS.length - 1), f = clamp(m - i);
    const a = MOODS[i], b = MOODS[j];
    const L = (k) => lerp(a[k], b[k], f);
    const col = (k, out) => out.set(a[k]).lerp(tmpD.set(b[k]), f);
    setVar('--sky-top', '#' + col('top', tmpC).getHexString());
    setVar('--sky-bot', '#' + col('bot', tmpC).getHexString());
    setVar('--stars', L('stars').toFixed(2));
    setVar('--scrim', L('scrim').toFixed(2));
    lightsNow.lights = L('lights'); lightsNow.snow = reduced ? 0 : L('snow'); lightsNow.car = L('car');
    if (!renderer) return;
    scene.fog.color.copy(col('bot', tmpC)); scene.fog.near = 19; scene.fog.far = 62;
    hemi.color.copy(col('hs', tmpC)); hemi.groundColor.copy(col('hg', tmpC)); hemi.intensity = L('hi') * 2.2;
    sun.color.copy(col('dc', tmpC)); sun.intensity = L('di') * 1.5;
    const lt = lightsNow.lights;
    winMat.emissiveIntensity = lt * 1.1;
    bulbMat.color.setScalar(lerp(0.32, 1, lt));
    if (SHARED.gond) SHARED.gond.forEach((g) => g.material.color.copy(g.userData.col).multiplyScalar(lerp(0.4, 1, lt)));
    SHARED.water.color.copy(C('#3C6E9A')).multiplyScalar(lerp(0.55, 1, 1 - lt * 0.6));
    halos.forEach((h) => { h.material.opacity = h.userData.o * lt; });
    beam.material.opacity = 0.75 * lt; lamp.material.opacity = 0.9 * lt;
    carMat.color.setScalar(lightsNow.car);
    snow.visible = lightsNow.snow > 0.02; snow.material.opacity = 0.85 * Math.min(1, lightsNow.snow * 1.6);
  }

  // ================================================================== loop
  let lastT = performance.now();
  let running = false, raf = 0, face = 1, faceS = 1, vx = 0, prevX = null, prevU = st.u, speed = 0, time = 0;
  const camTarget = new V3(), tmp = new V3();
  const camElev = (50 * Math.PI) / 180;
  const loopOff = (x) => { const a = x * Math.PI * 2, r = 0.9; return [r * (Math.cos(a) - 1) * -1 - r * 0, r * Math.sin(a)]; };

  function frame() {
    raf = requestAnimationFrame(frame);
    const nowT = performance.now(); const dt = Math.min((nowT - lastT) / 1000, 0.1); lastT = nowT; time += dt;
    readScroll();
    // smooth everything (frame-rate independent); car lags a little behind fast scrolling
    st.u = damp(st.u, tg.u, 3.2, dt);
    st.m = damp(st.m, tg.m, 2.2, dt);
    st.z = damp(st.z, tg.z, 2.4, dt);
    st.dw = damp(st.dw, tg.dw, 4, dt);
    st.thermeA = damp(st.thermeA, choice === 'terme' ? 1 : 0, 1.6, dt);
    const loopTarget = choice === 'walk' ? 1 : 0;
    if (st.dw < 0.05 && choice === 'walk' && st.loopA >= 1) st.loopA = 0;
    if (loopTarget === 1) { if (st.dw > 0.5) st.loopA = Math.min(1, st.loopA + dt * 0.28); } else if (st.loopA > 0 && st.loopA < 1) st.loopA = Math.max(0, st.loopA - dt * 0.28); else if (loopTarget === 0 && st.loopA >= 1) st.loopA = 0;
    applyMood(st.m);

    const p = route.getPointAt(clamp(st.u));
    let cx = p.x, cz = p.z, cy = p.y;
    const dw = clamp(st.dw);
    if (dw > 0.001) {
      const B = PL.buch, T = PL.therme;
      const a = smooth(st.thermeA);
      cx += dw * (a * (T.x - B.x + 0.05)); cz += dw * (a * (T.z - B.z + 0.2));
      const lo = loopOff(st.loopA); cx += dw * lo[0]; cz += dw * lo[1];
    }
    // facing: sign of screen-x motion, with hysteresis
    if (prevX !== null && dt > 0) { vx = lerp(vx, (cx - prevX) / dt, 1 - Math.exp(-dt * 6)); }
    prevX = cx;
    if (vx > 0.35) face = 1; else if (vx < -0.35) face = -1;
    faceS = damp(faceS, face, 16, dt);
    speed = damp(speed, Math.min(1, Math.hypot(vx, (cz - (car.userData.pz ?? cz)) / Math.max(dt, 1e-3)) / 1.2), 6, dt); car.userData.pz = cz;
    const bounce = reduced ? 0 : Math.abs(Math.sin(time * 11)) * 0.05 * speed;
    car.position.set(cx, cy + bounce, cz);
    carMat.rotation = reduced ? 0 : Math.sin(time * 9) * 0.025 * speed * face;
    blob.position.y = 0.06 - bounce; blob.material.opacity = 0.9;
    // dashes fill in behind the car
    dashLit.count = Math.floor(clamp(st.u) * DASH_N);

    // camera: fixed azimuth (looking north), pan + zoom only
    camTarget.set(cx, 0.2, cz);
    const k = 1 - Math.exp(-3.2 * dt);
    st.tx += (camTarget.x - st.tx) * k; st.tz += (camTarget.z - st.tz) * k;
    const zoom = clamp(st.z);
    const far = portrait ? 25 : 23, close = portrait ? 10 : 10;
    const d = lerp(far, close, zoom);
    camera.position.set(st.tx, 0.2 + Math.sin(camElev) * d, st.tz + Math.cos(camElev) * d);
    camera.lookAt(st.tx, 0.2, st.tz);
    // car: upright billboard sized relative to the viewport (about 33% of a phone's width at stops, 22% on drives)
    { const vh = 2 * d * Math.tan((camera.fov * Math.PI) / 360), refW = vh * Math.min(camera.aspect, 0.46);
      const w = refW * lerp(0.22, 0.33, clamp(zoom / 0.7)), h = w * CAR_ASPECT, sgn = faceS < 0 ? -1 : 1;
      carSpr.scale.set(Math.max(0.001, w * Math.abs(faceS)), h, 1);
      if (carMat.map) { carMat.map.repeat.x = sgn; carMat.map.offset.x = sgn < 0 ? 1 : 0; }
      const k2 = w / 1.6; blob.scale.set(k2 * (1 - bounce * 2), k2, 1);
      beam.scale.set(k2 * 0.9, k2 * 0.9, 1); beam.position.set(w * 0.55 * faceS, 0.09, 0.05);
      lamp.scale.set(w * 0.5, w * 0.5, 1); lamp.position.set(w * 0.46 * faceS, h * 0.22, 0.05); }

    // ambient animation
    if (!reduced) {
      if (SHARED.wheel) { SHARED.wheel.rotation.z = -time * 0.18; SHARED.gond.forEach((g) => g.rotation.z = SHARED.wheel.rotation.z * -1); }
      if (SHARED.star) { SHARED.star.rotation.y = time; }
      // steam
      const T = SHARED.thermeP;
      steam.forEach((s) => { const t = (time * 0.18 + s.userData.ph) % 1; s.position.set(T.x + s.userData.dx, 0.9 + t * 1.5, T.z - 0.1 + s.userData.dz); const sc = 0.5 + t * 0.9; s.scale.set(sc, sc, 1); s.material.opacity = Math.sin(t * Math.PI) * 0.45; });
      // snow
      if (snow.visible) {
        const a = snowGeo.attributes.position.array;
        for (let i = 0; i < SNOW_N; i++) {
          a[i * 3 + 1] -= snowV[i * 2] * dt * 1.4; a[i * 3] += Math.sin(time * 0.7 + snowV[i * 2 + 1]) * dt * 0.25;
          if (a[i * 3 + 1] < 0) a[i * 3 + 1] += SH;
        }
        snowGeo.attributes.position.needsUpdate = true;
        snow.position.set(st.tx, 0, st.tz + 3);
      }
      // jumping fish near the bridges while the car is close
      for (const f of jumpers) {
        const b = f.userData.b, bu = b === vb ? U.vidin : U.ruse;
        const near = Math.abs(st.u - bu) * ROUTE_LEN < 5;
        const s = ((time + f.userData.ph) % f.userData.per) / 0.95;
        if (!near || s > 1) { f.visible = false; continue; }
        f.visible = true;
        const base = b.c.clone().addScaledVector(b.a, f.userData.off).addScaledVector(new V3(-b.a.z, 0, b.a.x), f.userData.side + (f.userData.side > 0 ? 0.5 : -0.5));
        f.position.set(base.x, 0.04 + Math.sin(s * Math.PI) * 0.65, base.z);
        f.rotation.set(0, b.rotY + (f.userData.off > 0 ? 0 : Math.PI), (f.userData.off > 0 ? 1 : -1) * (0.9 - s * 1.8));
      }
    }
    // bulbs twinkle slightly via colour only when lit (cheap): skip
    if (renderer) renderer.render(scene, camera);
  }

  function start() { if (!running) { running = true; lastT = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  // jump straight to the right state on first frame (no fly-in)
  readScroll(); st.u = tg.u; st.m = tg.m; st.z = tg.z; { const p = route.getPointAt(st.u); st.tx = p.x; st.tz = p.z; }
  if (!renderer) canvas.style.display = 'none';
  start();
}
