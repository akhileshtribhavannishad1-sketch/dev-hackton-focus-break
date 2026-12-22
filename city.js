(() => {
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const keys = {};

let save = { unlocked: 0, best: [0, 0, 0], grades: ['-', '-', '-'] };
try { save = Object.assign(save, JSON.parse(localStorage.fb || '{}')); } catch (e) {}
function persist() { try { localStorage.fb = JSON.stringify(save); } catch (e) {} }

const LV = [
  {
    name: 'The Notification Storm',
    time: 105, fog: 0x1c0f40, accent: 0x36f1ff,
    story: '8:40 PM. Your exam notes are waiting at the library beacon. Sprint through the neon storm, dodge notification swarms, and reach the gold beacon.',
    tasks: [], en: [0, 0, 0, 0, 2]
  },
  {
    name: 'The Procrastination Maze',
    time: 155, fog: 0x260d3d, accent: 0xff48b0,
    story: '"Just five minutes." Complete all three cyan study terminals (hold E), steer around pink scroll vortexes, and unlock the exit.',
    tasks: [[-24, 14], [24, -2], [-18, -23]], en: [0, 0, 1, 1, 2]
  },
  {
    name: 'The Final Deadline',
    time: 165, fog: 0x350d26, accent: 0xffcb5c,
    story: 'Assignment due tonight! Complete three focus sessions at the central Focus Desk (hold E), recharge on green pads between blocks, then enter the Focus Core.',
    tasks: [[0, 0], [0, 0], [0, 0]], en: [0, 0, 1, 2, 3]
  }
];

/* ========== RENDERER & BLOOM ========== */
const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
R.setSize(innerWidth, innerHeight);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.0;
R.outputEncoding = THREE.sRGBEncoding;
document.body.prepend(R.domElement);

const cam = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 320);
let fx = null, highGfx = true;
function setupFX() {
  if (!sc) return;
  try {
    if (highGfx && THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass && THREE.GammaCorrectionShader) {
      fx = new THREE.EffectComposer(R);
      fx.addPass(new THREE.RenderPass(sc, cam));
      fx.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.48, 0.4, 0.74));
      fx.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));
    } else fx = null;
  } catch (e) { fx = null; }
}
addEventListener('resize', () => {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  R.setSize(innerWidth, innerHeight);
  if (fx) fx.setSize(innerWidth, innerHeight);
});

/* ========== AUDIO ENGINE ========== */
let AC = null, sound = true, beatOn = false, beatIv = null;
function initAudio() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); }
function beep(f, d = 0.12, t = 'triangle', vol = 0.08, delay = 0) {
  if (!sound) return;
  initAudio();
  const s = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = t; o.frequency.setValueAtTime(f, s);
  g.gain.setValueAtTime(0.001, s);
  g.gain.linearRampToValueAtTime(vol, s + 0.01);
  g.gain.exponentialRampToValueAtTime(0.001, s + d);
  o.connect(g).connect(AC.destination);
  o.start(s); o.stop(s + d + 0.02);
}
function toggleBeat() {
  initAudio();
  if (beatOn) {
    clearInterval(beatIv); beatIv = null; beatOn = false;
    $('btn-beat').textContent = '🎵 Synth';
    return;
  }
  const notes = [110, 110, 130.8, 98, 110, 146.8, 130.8, 98];
  let step = 0;
  beatIv = setInterval(() => {
    if (!sound && state !== 'play') return;
    const f = notes[step % notes.length];
    const t = AC.currentTime;
    const o = AC.createOscillator(), g = AC.createGain(), flt = AC.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t);
    flt.type = 'lowpass'; flt.frequency.setValueAtTime(420, t);
    g.gain.setValueAtTime(0.04, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(flt).connect(g).connect(AC.destination);
    o.start(t); o.stop(t + 0.24);
    if (step % 2 === 0) {
      const k = AC.createOscillator(), kg = AC.createGain();
      k.frequency.setValueAtTime(125, t); k.frequency.exponentialRampToValueAtTime(38, t + 0.12);
      kg.gain.setValueAtTime(0.08, t); kg.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      k.connect(kg).connect(AC.destination); k.start(t); k.stop(t + 0.15);
    }
    step++;
  }, 240);
  beatOn = true;
  $('btn-beat').textContent = '🎵 Synth ON';
}

/* ========== SCENE GLOBALS ========== */
let sc, P, shieldMesh, G, boxes = [], foes = [], gems = [], zones = [], pads = [], goal, homeDoor, limbs = [], rain, stars, cars = [], streetLights = [], laneMarks = [], particles = [];
let yaw = 0, pitch = 0.38, state = 'menu', L = 0, shake = 0, hitFlash = 0, combo = 1, comboT = 0;

const mat = (c, g = 0, o = {}) => new THREE.MeshStandardMaterial(Object.assign({
  color: c, emissive: c, emissiveIntensity: g, roughness: 0.45, metalness: 0.25
}, o));
function mesh(geo, m, x = 0, y = 0, z = 0, par = sc, cast = true) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  par.add(o);
  return o;
}
const Box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function tex(draw, w = 128, h = 256) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

const windows = [0, 1, 2].map(() => tex((g, w, h) => {
  g.fillStyle = '#120b2e'; g.fillRect(0, 0, w, h);
  for (let x = 8; x < w; x += 22) for (let y = 10; y < h; y += 22) {
    const r = Math.random();
    g.fillStyle = r < 0.48 ? ['#36f1ff', '#ff48b0', '#ffcb5c', '#a98bff'][rnd(0, 4) | 0] : '#09051a';
    g.fillRect(x, y, 12, 11);
  }
}));
const groundTexture = tex((g, w, h) => {
  g.fillStyle = '#17142a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
    g.fillStyle = ((x + y) / 64) % 2 ? '#1b1830' : '#19162d';
    g.fillRect(x + 2, y + 2, 60, 60);
  }
  g.strokeStyle = 'rgba(126,151,194,0.16)'; g.lineWidth = 2;
  for (let n = 0; n <= 8; n++) {
    const p = n * 64;
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke();
  }
  g.fillStyle = 'rgba(196,205,235,0.16)';
  for (let n = 0; n < 700; n++) g.fillRect(rnd(0, w), rnd(0, h), 1.5, 1.5);
}, 512, 512);
groundTexture.wrapS = groundTexture.wrapT = THREE.RepeatWrapping;
groundTexture.repeat.set(3, 3);

function sign(text, color, x, y, z, s = 9) {
  const t = tex((g, w, h) => {
    g.fillStyle = 'rgba(14,8,34,0.92)'; g.fillRect(0, 0, w, h);
    g.strokeStyle = color; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = color; g.font = 'bold 46px sans-serif'; g.textAlign = 'center';
    g.fillText(text, w / 2, h / 2 + 16, w - 34);
  }, 512, 128);
  const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
  o.position.set(x, y, z); o.scale.set(s, s / 4, 1); sc.add(o);
  return o;
}

function building(x, z, w, d, h) {
  const m = new THREE.MeshStandardMaterial({
    map: windows[rnd(0, 3) | 0],
    emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0.72,
    roughness: 0.4, metalness: 0.3
  });
  m.emissiveMap = m.map;
  mesh(Box(w, h, d), m, x, h / 2, z);
  const trimCol = Math.random() < 0.5 ? 0x36f1ff : 0xff48b0;
  mesh(Box(w + 0.36, 0.32, d + 0.36), mat(trimCol, 1.5), x, h, z, sc, false);
  if (h > 11 && Math.random() < 0.6) {
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6), mat(0x3a3260, 0.2), x, h + 1.8, z, sc, false);
    mesh(new THREE.SphereGeometry(0.22, 8, 8), mat(0xff48b0, 1.8), x, h + 3.6, z, sc, false);
  }
  boxes.push({ x, z, w, d, h });
}

function streetLamp(x, z, col = 0x36f1ff) {
  mesh(new THREE.CylinderGeometry(0.09, 0.13, 4.6, 8), mat(0x28224a, 0.2), x, 2.3, z, sc, false);
  const bulb = mesh(new THREE.SphereGeometry(0.26, 10, 10), mat(col, 1.9), x, 4.65, z, sc, false);
  mesh(new THREE.TorusGeometry(0.36, 0.035, 6, 18), mat(col, 1.15), x, 4.65, z, sc, false);
  streetLights.push({ bulb, phase: x * 0.17 + z * 0.11 });
}

function ring(x, z, r, c) {
  mesh(new THREE.CylinderGeometry(r, r, 0.06, 36), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.26 }), x, 0.05, z, sc, false);
  const t = mesh(new THREE.TorusGeometry(r, 0.14, 10, 44), mat(c, 1.6), x, 0.16, z, sc, false);
  t.rotation.x = Math.PI / 2;
  const inner = mesh(new THREE.TorusGeometry(r * 0.62, 0.05, 8, 32), mat(c, 1.2), x, 0.12, z, sc, false);
  inner.rotation.x = Math.PI / 2;
  return { x, z, r, t, inner };
}

function beacon(x, z, c, label) {
  const g = new THREE.Group(); g.position.set(x, 0, z); sc.add(g);
  const core = mesh(new THREE.OctahedronGeometry(0.95), mat(c, 1.5), 0, 2.2, 0, g);
  const halo = mesh(new THREE.TorusGeometry(1.5, 0.09, 8, 32), mat(c, 1.3), 0, 0.22, 0, g, false);
  halo.rotation.x = Math.PI / 2;
  const beam = mesh(new THREE.CylinderGeometry(0.65, 0.85, 34, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.2, side: 2, depthWrite: false }), 0, 17, 0, g, false);
  g.userData = { core, halo, beam };
  if (label) sign(label, '#' + c.toString(16).padStart(6, '0'), x, 4.8, z, 6.5);
  return g;
}

function creature(type) {
  const g = new THREE.Group();
  const colors = [0xff3d6e, 0x3b9dff, 0xc9b6ff, 0xff2855];
  const c = colors[type];
  if (type === 0) {
    // Ping Swarm
    mesh(new THREE.SphereGeometry(0.58, 16, 12), mat(c, 0.9), 0, 0, 0, g);
    const orbit = mesh(new THREE.TorusGeometry(0.92, 0.05, 8, 24), mat(0xffcb5c, 1.4), 0, 0, 0, g, false);
    orbit.rotation.x = Math.PI / 2;
    mesh(new THREE.SphereGeometry(0.24, 12, 12), mat(0xff1e42, 2.0), 0.52, 0.48, 0.15, g, false);
  } else if (type === 1) {
    // Pop-Up Wall
    mesh(Box(1.9, 2.2, 0.32), mat(c, 0.85), 0, 0.2, 0, g);
    mesh(Box(1.92, 0.36, 0.36), mat(0xff48b0, 1.5), 0, 1.15, 0, g, false);
  } else if (type === 2) {
    // Ghost Alert
    mesh(new THREE.ConeGeometry(0.88, 2.1, 10), mat(c, 0.9, { transparent: true, opacity: 0.84 }), 0, 0.1, 0, g);
    const r = mesh(new THREE.TorusGeometry(0.95, 0.04, 8, 22), mat(0x36f1ff, 1.5), 0, -0.7, 0, g, false);
    r.rotation.x = Math.PI / 2;
  } else {
    // Deadline Boss
    mesh(new THREE.IcosahedronGeometry(1.35, 0), mat(0x6b0e28, 1.1), 0, 0.3, 0, g);
    const o1 = mesh(new THREE.TorusGeometry(2.0, 0.09, 8, 36), mat(0xff48b0, 1.8), 0, 0.3, 0, g, false);
    o1.rotation.x = Math.PI / 3;
    const o2 = mesh(new THREE.TorusGeometry(2.35, 0.07, 8, 36), mat(0xffcb5c, 1.6), 0, 0.3, 0, g, false);
    o2.rotation.y = Math.PI / 3;
    g.userData.orbits = [o1, o2];
  }
  // Glowing eyes
  const ez = type === 3 ? 1.25 : 0.56;
  for (const s of [-0.26, 0.26]) mesh(new THREE.SphereGeometry(type === 3 ? 0.2 : 0.12), mat(0xffffff, 2.2), s, 0.18, ez, g, false);
  // Ground danger ring
  const dr = mesh(new THREE.TorusGeometry(type === 3 ? 2.1 : 1.05, 0.04, 6, 28), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.45 }), 0, -1.2, 0, g, false);
  dr.rotation.x = Math.PI / 2;
  sc.add(g);
  return g;
}

function burst(x, y, z, col, count = 12, spd = 6) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(rnd(0.1, 0.22)), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 }));
    m.position.set(x, y, z);
    sc.add(m);
    const a = Math.random() * Math.PI * 2;
    particles.push({
      m, vx: Math.cos(a) * rnd(0.5, spd), vy: rnd(1.5, spd * 0.9), vz: Math.sin(a) * rnd(0.5, spd),
      life: rnd(0.35, 0.8), max: 0.8
    });
  }
}

function callout(txt, cls = 'cy') {
  const d = document.createElement('div');
  d.className = 'flt ' + cls;
  d.textContent = txt;
  $('floats').append(d);
  setTimeout(() => d.remove(), 1150);
}

/* ========== LOAD LEVEL ========== */
function load(i) {
  L = i;
  const l = LV[i];
  if (sc) sc.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  sc = new THREE.Scene();
  sc.background = new THREE.Color(l.fog);
  sc.fog = new THREE.FogExp2(l.fog, 0.0065);
  boxes = []; cars = []; streetLights = []; laneMarks = []; particles = [];

  // Lighting
  sc.add(new THREE.HemisphereLight(0xaec8ff, 0x381054, 0.85));
  const sun = new THREE.DirectionalLight(0xffd6f4, 0.78);
  sun.position.set(22, 42, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52 });
  sc.add(sun);

  // Giant synthwave sun on north horizon
  const orb = mesh(new THREE.CircleGeometry(24, 48), new THREE.MeshBasicMaterial({
    color: i === 2 ? 0xff4d6d : 0xff48b0, transparent: true, opacity: 0.42, fog: false
  }), 0, 18, -92, sc, false);
  for (let s = 0; s < 5; s++) {
    mesh(new THREE.PlaneGeometry(52, 1.3), new THREE.MeshBasicMaterial({ color: l.fog, fog: false }), 0, 6 + s * 3.8, -91.2, sc, false);
  }
  // Distant stars
  const sp = [];
  for (let n = 0; n < 240; n++) sp.push(rnd(-110, 110), rnd(18, 70), rnd(-100, -48));
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  stars = new THREE.Points(sg, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.65, fog: false, transparent: true, opacity: 0.8
  }));
  sc.add(stars);

  // Floor & neon road grid
  const gr = mesh(new THREE.PlaneGeometry(94, 94), mat(0xffffff, 0.025, {
    map: groundTexture, roughness: 0.82, metalness: 0.16
  }), 0, 0, 0, sc, false);
  gr.rotation.x = -Math.PI / 2;
  mesh(Box(10, 0.02, 84), new THREE.MeshStandardMaterial({
    color: 0x252139, roughness: 0.92, metalness: 0.08
  }), 0, 0.015, 0, sc, false);
  const grid = new THREE.GridHelper(90, 30, 0x36f1ff, 0x3d227a);
  grid.position.y = 0.036; sc.add(grid);
  // Central runway stripe
  mesh(Box(0.16, 0.025, 72), mat(0x36f1ff, 0.55), -4.55, 0.046, 0, sc, false);
  mesh(Box(0.16, 0.025, 72), mat(0xff48b0, 0.55), 4.55, 0.046, 0, sc, false);
  for (let z = -32; z <= 32; z += 8) {
    laneMarks.push(mesh(Box(0.16, 0.025, 2.8), mat(0xffcb5c, 0.3), 0, 0.046, z, sc, false));
  }

  // Perimeter skyline
  for (let p = -40; p <= 40; p += 10) {
    building(-45, p, 7.5, 8.2, rnd(10, 26));
    building(45, p, 7.5, 8.2, rnd(10, 26));
    building(p, -45, 8.2, 7.5, rnd(12, 28));
    building(p, 45, 8.2, 7.5, rnd(5, 10));
  }
  // Streetlamps
  for (const z of [-24, -8, 8, 24]) {
    streetLamp(-8, z, 0x36f1ff);
    streetLamp(8, z, 0xff48b0);
  }

  // Level-specific layout
  if (i === 1) {
    for (const [z, o] of [[22, -14], [8, 14], [-6, -14], [-18, 12]]) {
      building(o - 24, z, 30, 2.5, 4.4);
      building(o + 24, z, 30, 2.5, 4.4);
    }
  } else if (i === 2) {
    // Epic central Focus Desk arena
    for (const [bx, bz] of [[-24, -18], [24, -18], [-24, 18], [24, 18], [-15, 0], [15, 0]]) {
      building(bx, bz, 5.5, 5.5, rnd(7, 14));
    }
    mesh(Box(3.4, 1.1, 1.8), mat(0x28345e, 0.4), 0, 0.55, 0, sc);
    mesh(Box(3.6, 0.08, 2.0), mat(0x36f1ff, 1.4), 0, 1.12, 0, sc, false);
  } else {
    for (let x = -27; x <= 27; x += 18) for (let z = -20; z <= 22; z += 14) {
      building(x + rnd(-2.5, 2.5), z + rnd(-2, 2), rnd(4, 7), rnd(4, 6), rnd(5, 14));
    }
  }

  // Overhead holographic billboards
  ['99+ UNREAD', 'ONE MORE REEL?', 'LIVE NOW', 'STREAK ENDING!', '50% OFF TODAY', 'YOU WERE TAGGED']
    .forEach((t, n) => sign(t, ['#ff48b0', '#36f1ff', '#ffcb5c'][n % 3], n % 2 ? -33 : 33, rnd(8, 13), 26 - n * 11, 11));

  // Flying neon traffic/data streaks
  for (let n = 0; n < 14; n++) {
    const col = n % 2 ? 0x36f1ff : 0xff48b0;
    const length = rnd(2.4, 4.2), vx = (n % 2 ? 1 : -1) * rnd(9, 18);
    const c = new THREE.Group();
    c.position.set(rnd(-42, 42), rnd(14, 24), rnd(-36, 36));
    sc.add(c);
    mesh(Box(length, 0.16, 0.42), mat(col, 1.45), 0, 0, 0, c, false);
    mesh(Box(0.48, 0.24, 0.52), mat(0xe4faff, 1.15), 0, 0.02, 0, c, false);
    mesh(Box(length * 0.95, 0.035, 0.08), mat(col, 0.8),
      vx > 0 ? -length * 0.85 : length * 0.85, 0, 0, c, false);
    cars.push({ m: c, vx, baseY: c.position.y, phase: n * 1.7 });
  }

  // Scroll vortexes & green recovery pads
  zones = (i === 1 ? [[10, 15], [-12, 0], [14, -22]] : i === 2 ? [[10, 12], [-10, -12], [12, -16], [-12, 14]] : [[12, 8], [-10, -13]])
    .map(([x, z]) => { sign('∞ SCROLL', '#ff48b0', x, 3.6, z, 5); return ring(x, z, 4.1, 0xff48b0); });
  pads = (i === 2 ? [[-18, 16], [18, 16], [-18, -16], [18, -16]] : [[-34, 29], [34, -29], [9, 28]])
    .map(([x, z]) => ring(x, z, 3.1, 0x4fffb0));

  goal = beacon(0, -35, 0xffcb5c, i === 2 ? 'FOCUS CORE' : 'EXIT');
  G = { f: 85, e: 100, t: l.time, xp: 0, done: 0, gems: 0, lost: 0, open: 0, skip: 0, peek: 0, hits: 0, dodged: 0, hold: 0, note: 6.5, cool: 0 };
  combo = 1; comboT = 0;

  G.tasks = l.tasks.map(([x, z], idx) => ({ x, z, m: beacon(x, z, 0x36f1ff, i === 2 ? `SESSION ${idx + 1}` : `TASK ${idx + 1}`) }));
  if (i === 2) G.tasks.forEach((t, n) => t.m.visible = !n);

  gems = [...Array(14)].map(() => {
    const gx = rnd(-35, 35), gz = rnd(-33, 30);
    if (hit(gx, gz)) return null;
    return mesh(new THREE.OctahedronGeometry(0.48), mat(0x6effff, 1.5), gx, 1.25, gz, sc, false);
  }).filter(Boolean);

  foes = l.en.map((type, n) => {
    const m = creature(type);
    m.position.set(rnd(-28, 28), 1.35, rnd(-30, 8));
    return { m, type, cd: 0, near: false, p: n * 2.1 };
  });

  // Upgraded Runner Hero + Focus Shield Sphere
  P = new THREE.Group(); P.position.set(0, 0, 34); sc.add(P);
  homeDoor = { x: 7, z: 34, portal: ring(7, 34, 1.75, 0xff48b0) };
  mesh(Box(0.16, 3.1, 0.18), mat(0x36f1ff, 2.0), homeDoor.x - 1.08, 1.55, homeDoor.z, sc, false);
  mesh(Box(0.16, 3.1, 0.18), mat(0xff48b0, 2.0), homeDoor.x + 1.08, 1.55, homeDoor.z, sc, false);
  mesh(Box(2.32, 0.16, 0.18), mat(0xffcb5c, 2.0), homeDoor.x, 3.12, homeDoor.z, sc, false);
  homeDoor.surface = mesh(new THREE.PlaneGeometry(1.95, 2.85), new THREE.MeshBasicMaterial({
    color: 0x532c96, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false
  }), homeDoor.x, 1.5, homeDoor.z + 0.05, sc, false);
  homeDoor.outer = mesh(new THREE.TorusGeometry(1.02, 0.075, 10, 48), mat(0xff48b0, 1.8),
    homeDoor.x, 1.5, homeDoor.z + 0.13, sc, false);
  homeDoor.inner = mesh(new THREE.TorusGeometry(0.68, 0.035, 8, 40), mat(0x36f1ff, 1.5),
    homeDoor.x, 1.5, homeDoor.z + 0.14, sc, false);
  homeDoor.orbiters = [0xffcb5c, 0x36f1ff, 0xff48b0].map((color, n) =>
    mesh(new THREE.OctahedronGeometry(0.14), mat(color, 1.8), homeDoor.x, 1.5, homeDoor.z + 0.2, sc, false)
  );
  sign('BEDROOM', '#ff48b0', homeDoor.x, 4.15, homeDoor.z, 6);
  mesh(Box(0.84, 1.04, 0.52), mat(0xffcb5c, 0.25), 0, 1.36, 0, P);
  mesh(new THREE.SphereGeometry(0.36, 18, 14), mat(0xffd9be, 0.05), 0, 2.22, 0, P);
  mesh(Box(0.46, 0.5, 0.08), mat(0x36f1ff, 0.75), 0, 1.48, -0.3, P, false);
  mesh(Box(0.78, 0.13, 0.56), mat(0x252447, 0.45), 0, 0.92, 0, P);
  for (const x of [-0.25, 0.25]) {
    mesh(Box(0.32, 0.2, 0.42), mat(0x20243d, 0.3), x, 0.1, -0.04, P);
    mesh(Box(0.28, 0.045, 0.32), mat(0xff48b0, 1.1), x, 0.18, -0.06, P, false);
  }
  // Glowing cyber visor
  mesh(Box(0.56, 0.16, 0.14), mat(0x36f1ff, 1.8), 0, 2.24, -0.32, P, false);
  // Backpack + glowing bar
  mesh(Box(0.58, 0.72, 0.28), mat(0x1b2142, 0.3), 0, 1.4, 0.38, P);
  mesh(Box(0.44, 0.09, 0.05), mat(0x36f1ff, 1.7), 0, 1.58, 0.53, P, false);
  limbs = [-0.25, 0.25, -0.56, 0.56].map((x, n) => {
    const j = new THREE.Group(); j.position.set(x, n < 2 ? 0.86 : 1.76, 0); P.add(j);
    mesh(Box(0.24, 0.84, 0.26), mat(n < 2 ? 0x3b2f88 : 0xffcb5c, 0.15), 0, -0.42, 0, j);
    return j;
  });
  shieldMesh = mesh(new THREE.SphereGeometry(1.75, 22, 16), new THREE.MeshBasicMaterial({
    color: 0x36f1ff, transparent: true, opacity: 0, wireframe: true
  }), 0, 1.35, 0, P, false);
  P.vy = 0;

  // Neon rain streaks
  const pts = [];
  for (let n = 0; n < 650; n++) pts.push(rnd(-46, 46), rnd(0, 34), rnd(-46, 46));
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  rain = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xffa8df, size: 0.2, transparent: true, opacity: 0.75 }));
  sc.add(rain);

  yaw = 0; pitch = 0.38;
  $('toasts').innerHTML = '';
  setupFX();
}

const hit = (x, z, y = 0) => boxes.some(b => y < b.h && Math.abs(x - b.x) < b.w / 2 + 0.55 && Math.abs(z - b.z) < b.d / 2 + 0.55);
const near = (a, r) => Math.hypot(P.position.x - a.x, P.position.z - a.z) < r;

/* ========== NOTIFICATIONS ========== */
const msgs = [
  'Riya sent 14 messages',
  'Your reel is trending!',
  'Group chat: "u up??"',
  'Flash sale ends in 2 min',
  'New comment on your story'
];
function notify() {
  if ($('toasts').children.length) return;
  beep(880, 0.1, 'sine'); beep(1180, 0.12, 'sine', 0.06, 0.09);
  const d = document.createElement('div'); d.className = 'toast';
  d.innerHTML = `<div class="toast-h"><span class="toast-dot"></span><span class="toast-t">${msgs[rnd(0, msgs.length) | 0]}</span></div>
    <div class="toast-bar"><i></i></div><div class="toast-btns"></div>`;
  const row = d.querySelector('.toast-btns');
  [['1 Ignore', 'skip', 4, 0], ['2 Open', 'open', -18, 7], ['3 Peek', 'peek', -6, 2]].forEach(([lbl, k, f, t]) => {
    const b = document.createElement('button'); b.textContent = lbl;
    b.onclick = () => {
      G[k]++; G.f += f; G.t -= t; G.lost += t;
      if (f > 0) { G.xp += 15; callout('IGNORED +15 XP', 'gr'); beep(660, 0.18); }
      else { combo = 1; callout(`${f} Focus`, 'rd'); beep(160, 0.25, 'sawtooth'); }
      d.remove();
    };
    row.append(b);
  });
  $('toasts').append(d);
  d.ttl = 7; d.max = 7;
}

/* ========== UI SCREENS ========== */
function show(html, btns) {
  $('screen').style.display = 'flex';
  $('screen').innerHTML = `<div class="card">${html}<div class="btn-row"></div></div>`;
  const box = $('screen').querySelector('.btn-row');
  for (const [n, fn, cls = ''] of btns) {
    const b = document.createElement('button');
    b.className = 'btn ' + cls;
    b.textContent = n;
    b.onclick = () => { initAudio(); beep(540, 0.06); fn(); };
    box.append(b);
  }
}
function play() {
  state = 'play';
  $('screen').style.display = 'none';
  $('hud').style.display = 'flex';
  $('radar-wrap').style.display = 'block';
  $('top-btns').style.display = 'flex';
  $('keys-hint').style.display = 'flex';
  $('pad').className = 'on';
}
function intro(i) {
  load(i); state = 'card';
  show(`<p class="eyebrow">Level ${i + 1} of 3</p>
    <h2 style="margin:0;font:700 32px/1.1 var(--disp);color:#fff">${LV[i].name}</h2>
    <p class="desc" style="margin-top:10px">${LV[i].story}</p>
    <div class="tip-box">⏱ <b>Time Limit:</b> ${LV[i].time}s · Hold <b>F</b> to activate your <b>Focus Shield</b> · Hold <b>E</b> at cyan terminals to study.</div>`,
    [['▶ Start Level', play, 'btn-primary'], ['← Main Menu', menu]]);
}
function menu() {
  state = 'menu';
  $('hud').style.display = 'none';
  $('radar-wrap').style.display = 'none';
  $('top-btns').style.display = 'none';
  $('keys-hint').style.display = 'none';
  $('pad').className = '';
  $('toasts').innerHTML = '';

  const lvCards = LV.map((lv, i) => {
    const locked = i > save.unlocked;
    return `<button class="lv-card" data-lv="${i}" ${locked ? 'disabled' : ''}>
      <div class="lv-num">${locked ? '🔒 LOCKED' : 'LEVEL ' + (i + 1)}</div>
      <div class="lv-name">${lv.name}</div>
      <div class="lv-best">Best: ${save.best[i]} · Grade ${save.grades[i] || '-'}</div>
    </button>`;
  }).join('');

  show(`<p class="eyebrow">3D Neon Attention Runner</p>
    <h1>FOCUS<br>//BREAK</h1>
    <div class="sub">Distraction City — Your attention is under attack.</div>
    <p class="desc">Every ping steals more than a glance. Sprint across the neon city inside your head, shield your focus, and beat the deadline.</p>
    <div class="lv-grid">${lvCards}</div>`,
    [
      ['▶ Play Level ' + (save.unlocked + 1), () => intro(save.unlocked), 'btn-primary'],
      ['🏠 One Day Bedroom', () => location.href = 'index.html', 'btn-pink'],
      ['Sound: ' + (sound ? 'ON' : 'OFF'), () => { sound = !sound; menu(); }],
      ['Bloom: ' + (highGfx ? 'HIGH' : 'FAST'), () => { highGfx = !highGfx; R.shadowMap.enabled = highGfx; R.setPixelRatio(highGfx ? Math.min(devicePixelRatio, 1.6) : 1); setupFX(); menu(); }]
    ]);
  $('screen').querySelectorAll('[data-lv]').forEach(el => {
    el.onclick = () => { initAudio(); intro(+el.dataset.lv); };
  });
}

function end(win, why) {
  state = 'end';
  $('toasts').innerHTML = '';
  $('keys-hint').style.display = 'none';
  $('radar-wrap').style.display = 'none';
  const eff = Math.round(G.f);
  const score = win ? Math.round(G.xp + eff * 6 + G.t * 5) : G.xp;
  const grade = !win ? 'D' : eff > 75 ? 'S' : eff > 50 ? 'A' : eff > 25 ? 'B' : 'C';
  if (win) {
    if (score >= save.best[L]) { save.best[L] = score; save.grades[L] = grade; }
    save.unlocked = Math.max(save.unlocked, Math.min(2, L + 1));
    persist();
    [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.25, 'triangle', 0.08, i * 0.09));
  } else {
    beep(130, 0.55, 'sawtooth', 0.09);
  }
  const tip = G.open + G.peek > G.skip ? 'You checked more alerts than you ignored. Next run, press 1 to ignore fast — just like silencing notifications.'
    : G.hits > 3 ? 'Notification creatures caught you often. Hold F (Focus Shield) before crossing open streets!'
    : G.lost > 10 ? 'Pink scroll zones drained precious time. Jump out or arc wide around them.'
    : 'Awesome discipline! Short study sprints + green recovery pads beat every deadline.';

  show(`<div class="end-head">
      <div>
        <p class="eyebrow">${win ? 'Stage Cleared' : 'Run Ended'}</p>
        <h2 style="margin:0;font:700 32px/1.05 var(--disp);color:#fff">${win ? LV[L].name : why}</h2>
      </div>
      <div class="grade-orb ${win ? '' : 'bad'}">${grade}</div>
    </div>
    <div class="stat-grid">
      <div class="stat-box"><span>Score</span><b>${score}</b></div>
      <div class="stat-box"><span>Focus Left</span><b>${eff}%</b></div>
      <div class="stat-box"><span>Time Lost</span><b>${Math.round(G.lost)}s</b></div>
      <div class="stat-box"><span>Crystals</span><b>${G.gems}</b></div>
      <div class="stat-box"><span>Ignored</span><b>${G.skip}</b></div>
      <div class="stat-box"><span>Dodged</span><b>${G.dodged}</b></div>
    </div>
    <div class="tip-box"><b>Insight:</b> ${tip}</div>`,
    [
      ...(win && L < 2 ? [['Next Level →', () => intro(L + 1), 'btn-primary']] : []),
      ['↻ Replay', () => intro(L), win && L < 2 ? '' : 'btn-primary'],
      ['🏠 One Day Bedroom', () => location.href = 'index.html', 'btn-pink'],
      ['Main Menu', menu]
    ]);
}

function pause() {
  if (state !== 'play') return;
  state = 'pause';
  show('<p class="eyebrow">Paused</p><h2 style="margin:0 0 12px;font:700 30px/1 var(--disp)">Hold your focus.</h2>',
    [['▶ Resume', play, 'btn-primary'], ['↻ Restart', () => intro(L)], ['🏠 Bedroom', () => location.href = 'index.html', 'btn-pink'], ['Main Menu', menu]]);
}

/* ========== INPUTS ========== */
$('btn-snd').onclick = () => { sound = !sound; $('btn-snd').textContent = sound ? '🔊 SFX' : '🔇 Muted'; };
$('btn-beat').onclick = toggleBeat;
$('btn-pause').onclick = pause;

addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (e.code === 'Escape' || e.code === 'KeyP') {
    if (state === 'pause') play(); else if (state === 'play') pause();
  }
  const n = +e.key, t = $('toasts').firstChild;
  if (state === 'play' && t && n >= 1 && n <= 3) t.querySelectorAll('button')[n - 1].click();
  if (state === 'play' && (e.code === 'Space' || e.code.startsWith('Arrow'))) e.preventDefault();
});
addEventListener('keyup', e => keys[e.code] = 0);
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

let drag = 0;
R.domElement.onpointerdown = e => drag = [e.clientX, e.clientY, e.pointerId];
addEventListener('pointerup', e => { if (drag && drag[2] === e.pointerId) drag = 0; });
addEventListener('pointermove', e => {
  if (!drag || drag[2] !== e.pointerId) return;
  yaw -= (e.clientX - drag[0]) * 0.0065;
  pitch = Math.max(0.14, Math.min(1.08, pitch + (e.clientY - drag[1]) * 0.004));
  drag = [e.clientX, e.clientY, e.pointerId];
});
for (const b of $('pad').querySelectorAll('button')) {
  b.onpointerdown = () => keys[b.dataset.k] = 1;
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys[b.dataset.k] = 0;
}

/* ========== RADAR DRAW ========== */
const rCtx = $('radar').getContext('2d');
function drawRadar() {
  const s = 124, c = s / 2, scR = 1.42;
  rCtx.fillStyle = 'rgba(10,6,26,0.92)';
  rCtx.fillRect(0, 0, s, s);
  rCtx.strokeStyle = 'rgba(54,241,255,0.16)'; rCtx.lineWidth = 1;
  rCtx.beginPath(); rCtx.arc(c, c, 28, 0, Math.PI * 2); rCtx.arc(c, c, 54, 0, Math.PI * 2); rCtx.stroke();
  const px = P.position.x, pz = P.position.z;
  const plot = (wx, wz, col, r) => {
    const dx = (wx - px) * scR, dz = (wz - pz) * scR;
    const x = c + dx, y = c + dz;
    if (Math.hypot(dx, dz) < 58) { rCtx.fillStyle = col; rCtx.beginPath(); rCtx.arc(x, y, r, 0, Math.PI * 2); rCtx.fill(); }
  };
  zones.forEach(z => plot(z.x, z.z, 'rgba(255,72,176,0.5)', 5));
  pads.forEach(p => plot(p.x, p.z, '#4fffb0', 3.5));
  G.tasks.forEach(t => { if (t.m.visible) plot(t.x, t.z, '#36f1ff', 4); });
  if (goal.visible) plot(goal.position.x, goal.position.z, '#ffcb5c', 5.2);
  foes.forEach(f => plot(f.m.position.x, f.m.position.z, '#ff4d6d', 2.8));
  // Player arrow
  rCtx.fillStyle = '#fff'; rCtx.beginPath(); rCtx.arc(c, c, 3.2, 0, Math.PI * 2); rCtx.fill();
}

/* ========== UPDATE ========== */
function update(dt, now) {
  const p = P.position;
  const focus = !!(keys.KeyF && G.e > 1);
  const guard = focus ? 0.38 : 1;

  // Player movement
  let ix = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
  let iz = ((keys.KeyS || keys.ArrowDown) ? 1 : 0) - ((keys.KeyW || keys.ArrowUp) ? 1 : 0);
  const moving = !!(ix || iz);
  const run = moving && (keys.ShiftLeft || keys.ShiftRight) && G.e > 2;
  const sp = (run ? 14.5 : 8.8) * (G.f < 25 ? 0.72 : 1) * dt;
  if (moving) {
    const l = Math.hypot(ix, iz);
    const dx = (ix * Math.cos(yaw) + iz * Math.sin(yaw)) / l * sp;
    const dz = (iz * Math.cos(yaw) - ix * Math.sin(yaw)) / l * sp;
    if (!hit(p.x + dx, p.z, p.y)) p.x += dx;
    if (!hit(p.x, p.z + dz, p.y)) p.z += dz;
    P.rotation.y = Math.atan2(-dx, -dz);
  }
  if (near(homeDoor, 2.25)) {
    location.href = 'index.html';
    return;
  }
  p.x = Math.max(-39, Math.min(39, p.x));
  p.z = Math.max(-39, Math.min(39, p.z));

  // Dynamic sprint FOV
  cam.fov += ((run ? 72 : focus ? 58 : 62) - cam.fov) * Math.min(1, dt * 8);
  cam.updateProjectionMatrix();

  // Jump & gravity
  const wasAir = p.y > 0.01;
  if (keys.Space && p.y === 0) { P.vy = 9.8; beep(340, 0.1, 'sine'); burst(p.x, 0.2, p.z, 0x36f1ff, 6, 4); }
  P.vy -= 26 * dt;
  p.y = Math.max(0, p.y + P.vy * dt);
  if (!p.y && wasAir) { P.vy = 0; burst(p.x, 0.15, p.z, 0xffffff, 5, 3); }
  else if (!p.y) P.vy = 0;

  limbs.forEach((j, n) => j.rotation.x = moving ? Math.sin(now * (run ? 17 : 11) + (n === 1 || n === 2 ? Math.PI : 0)) * (run ? 0.95 : 0.7) : 0);

  // Focus shield visual
  shieldMesh.material.opacity = focus ? 0.28 + Math.sin(now * 14) * 0.08 : Math.max(0, shieldMesh.material.opacity - dt * 3);
  shieldMesh.rotation.y += dt * 1.5;

  // Drain / recover
  G.e += (run ? -17 : focus ? -13 : 5) * dt;
  G.t -= dt;
  let inScroll = false;

  for (const q of pads) {
    q.inner.rotation.z += dt * 1.8;
    if (near(q, q.r)) { G.e += 26 * dt; G.f += 7 * dt; }
  }
  for (const q of zones) {
    q.inner.rotation.z -= dt * 2.4;
    if (near(q, q.r) && p.y < 1) {
      inScroll = true;
      G.f -= 10 * guard * dt; G.t -= dt * guard; G.lost += dt * guard;
      const dx = q.x - p.x, dz = q.z - p.z;
      if (!hit(p.x + dx * dt * 0.55, p.z + dz * dt * 0.55)) { p.x += dx * dt * 0.55; p.z += dz * dt * 0.55; }
    }
  }

  // Combo timer
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 1; }

  // Notification creatures
  for (const f of foes) {
    const m = f.m.position, dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1;
    f.cd -= dt;
    const speed = [6.2, 2.6, 3.6, 1.8 + (1 - G.t / LV[L].time) * 4.2][f.type] * (focus ? 0.45 : 1) * (G.f < 35 ? 0.78 : 1);
    if (d < (f.type === 3 ? 99 : 19) && f.cd < 0) { m.x += dx / d * speed * dt; m.z += dz / d * speed * dt; }
    else { m.x += Math.sin(now * 0.6 + f.p) * dt * 3; m.z += Math.cos(now * 0.5 + f.p) * dt * 3; }
    if (f.type === 1 && d < 9 && !hit(p.x - dx / d * dt * 2, p.z - dz / d * dt * 2)) { p.x -= dx / d * dt * 2 * guard; p.z -= dz / d * dt * 2 * guard; }
    if (f.type === 2 && f.cd < -7.5) { m.x = p.x + rnd(-8, 8); m.z = p.z + rnd(-8, 8); f.cd = 0; burst(m.x, 1.4, m.z, 0xc9b6ff, 10, 5); }
    m.y = 1.35 + Math.sin(now * 4 + f.p) * 0.3;
    f.m.rotation.y = Math.atan2(dx, dz);
    if (f.m.userData.orbits) { f.m.userData.orbits[0].rotation.z += dt * 2; f.m.userData.orbits[1].rotation.x += dt * 1.6; }
    if (d < 4.2) f.near = true;
    else if (f.near && d > 7.2) {
      f.near = false;
      if (f.cd < 0) {
        G.dodged++; combo = Math.min(5, combo + 1); comboT = 6;
        const gain = 10 * combo; G.xp += gain;
        callout(`DODGE! +${gain} XP`, 'cy');
        beep(640 + combo * 60, 0.08, 'sine', 0.05);
      }
    }
    if (d < 1.5 && p.y < 1.55 && f.cd < 0) {
      G.f -= 12 * guard; G.hits++; f.cd = 3; f.near = false; combo = 1;
      shake = 0.45; hitFlash = 0.35;
      burst(p.x, 1.4, p.z, 0xff4d6d, 16, 7);
      callout(focus ? 'SHIELDED!' : 'DISTRACTED!', focus ? 'cy' : 'rd');
      beep(110, 0.28, 'sawtooth', 0.1);
      notify();
    }
  }

  // Crystals
  gems = gems.filter(g => {
    g.rotation.y += dt * 3;
    g.position.y = 1.25 + Math.sin(now * 3.5 + g.position.x) * 0.22;
    if (!near(g.position, 1.7)) return true;
    burst(g.position.x, g.position.y, g.position.z, 0x6effff, 14, 6);
    sc.remove(g);
    G.gems++; combo = Math.min(5, combo + 1); comboT = 6;
    const gain = 25 * combo; G.xp += gain; G.f += 6;
    callout(`+${gain} XP ${combo > 1 ? '×' + combo : ''}`, 'am');
    beep(980 + combo * 90, 0.12, 'triangle', 0.07);
    return false;
  });

  // Periodic alerts
  G.note -= dt;
  if (G.note < 0) { notify(); G.note = rnd(9.5, 14) - L * 2; }
  for (const d of [...$('toasts').children]) {
    d.ttl -= dt;
    const bar = d.querySelector('.toast-bar i');
    if (bar) bar.style.width = Math.max(0, d.ttl / d.max * 100) + '%';
    if (d.ttl < 0) { G.skip++; d.remove(); }
  }

  // Study Terminals
  const task = G.tasks.find((t, n) => t.m.visible && (L !== 2 || n === G.done));
  let msg = L ? `Finish task ${G.done + 1} of 3` : 'Reach the gold beacon';
  G.cool -= dt;
  let holdPct = 0;
  if (task && near(task, 3.2)) {
    const wait = L === 2 && G.cool > 0;
    const need = L === 2 ? 7 : 3;
    msg = wait ? `Break time: recover ${Math.ceil(G.cool)}s on green pad` : `Hold E to study (${Math.floor(G.hold / need * 100)}%)`;
    if (keys.KeyE && !wait && !moving) {
      G.hold += dt;
      holdPct = Math.min(100, G.hold / need * 100);
      if (G.hold > need) {
        G.hold = 0; task.m.visible = false; G.done++; G.xp += 220; G.f += 16;
        burst(task.x, 2, task.z, 0x4fffb0, 22, 8);
        callout('TASK COMPLETE! +220 XP', 'gr');
        [523, 784, 1046].forEach((fr, idx) => beep(fr, 0.2, 'triangle', 0.08, idx * 0.06));
        if (L === 2) { G.cool = 7; const nx = G.tasks[G.done]; if (nx) nx.m.visible = true; }
      }
    } else if (moving) G.hold = 0;
  } else G.hold = 0;

  const ready = G.done >= G.tasks.length;
  goal.visible = ready;
  if (ready && L) msg = L === 2 ? 'Enter the Gold Focus Core!' : 'Sprint to the Gold Exit!';

  // HUD
  G.f = Math.max(0, Math.min(100, G.f));
  G.e = Math.max(0, Math.min(100, G.e));
  $('f').style.width = G.f + '%'; $('fv').textContent = Math.round(G.f) + '%';
  $('e').style.width = G.e + '%'; $('ev').textContent = Math.round(G.e) + '%';
  $('clock').textContent = Math.max(0, Math.ceil(G.t));
  $('clock').classList.toggle('urgent', G.t <= 15);
  $('lvl-tag').textContent = `LEVEL ${L + 1}/3 · ${LV[L].name.toUpperCase()}`;
  $('goal').textContent = msg;
  $('stats').textContent = `XP ${G.xp} · Crystals ${G.gems} · Done ${G.done}/${G.tasks.length}`;
  $('hold-bar').style.display = holdPct > 0 ? 'block' : 'none';
  $('hold-fill').style.width = holdPct + '%';
  $('shield-pill').className = 'mini-pill ' + (focus ? 'on' : '');
  $('shield-pill').textContent = focus ? '🛡 SHIELD ON' : 'F Shield';
  $('combo-pill').className = 'mini-pill ' + (combo > 1 ? 'combo' : '');
  $('combo-pill').textContent = `Combo ×${combo}`;

  // Screen vignette states
  const v = $('vignette');
  v.classList.toggle('shield', focus);
  v.classList.toggle('hit', hitFlash > 0);
  v.classList.toggle('scroll', inScroll);
  v.classList.toggle('low', G.f < 25);
  hitFlash = Math.max(0, hitFlash - dt);
  shake = Math.max(0, shake - dt * 1.8);

  drawRadar();
  if (G.f <= 0) end(false, 'Your focus ran out');
  else if (G.t <= 0) end(false, 'The deadline passed');
  else if (ready && near(goal.position, 2.8)) end(true);
}

/* ========== RENDER LOOP ========== */
let last = 0;
function loop(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000);
  const now = ms / 1000;
  last = ms;

  if (state === 'play') update(dt, now);

  // Ambient city animations
  if (rain) rain.position.y = -(now * (3.5 + (G ? (100 - G.f) / 12 : 2))) % 10;
  if (goal && goal.userData.core) {
    goal.userData.core.rotation.y += dt * 1.8;
    goal.userData.core.position.y = 2.2 + Math.sin(now * 3) * 0.25;
    goal.userData.halo.scale.setScalar(0.95 + Math.sin(now * 4) * 0.12);
  }
  if (homeDoor && homeDoor.portal) {
    const pulse = 0.94 + Math.sin(now * 3.2) * 0.08;
    homeDoor.portal.t.scale.setScalar(pulse);
    homeDoor.portal.inner.scale.setScalar(1.05 - (pulse - 0.94));
    homeDoor.outer.rotation.z = now * 0.42;
    homeDoor.inner.rotation.z = -now * 0.72;
    homeDoor.surface.material.opacity = 0.32 + (Math.sin(now * 2.5) + 1) * 0.09;
    homeDoor.orbiters.forEach((orb, n) => {
      const angle = now * (0.8 + n * 0.18) + n * Math.PI * 2 / 3;
      orb.position.set(homeDoor.x + Math.cos(angle) * 0.82, 1.5 + Math.sin(angle) * 0.88, homeDoor.z + 0.2);
      orb.rotation.x += dt * (1.5 + n * 0.4);
      orb.rotation.y += dt * (1.8 + n * 0.3);
    });
  }
  if (stars) stars.material.opacity = 0.58 + (Math.sin(now * 1.7) + 1) * 0.16;
  streetLights.forEach(light => {
    light.bulb.material.emissiveIntensity = 1.45 + Math.sin(now * 2.8 + light.phase) * 0.45;
  });
  laneMarks.forEach(mark => {
    mark.position.z += dt * 5;
    if (mark.position.z > 36) mark.position.z = -36;
  });
  G?.tasks?.forEach(t => { if (t.m.userData.core) t.m.userData.core.rotation.y += dt * 2.2; });
  cars.forEach(c => {
    c.m.position.x += c.vx * dt;
    c.m.position.y = c.baseY + Math.sin(now * 2.2 + c.phase) * 0.5;
    c.m.rotation.z = Math.sin(now * 1.6 + c.phase) * 0.025;
    if (c.m.position.x > 46) c.m.position.x = -46;
    if (c.m.position.x < -46) c.m.position.x = 46;
  });
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.vy -= 12 * dt;
    pt.m.position.x += pt.vx * dt; pt.m.position.y += pt.vy * dt; pt.m.position.z += pt.vz * dt;
    pt.m.rotation.x += dt * 4;
    pt.m.material.opacity = Math.max(0, pt.life / pt.max);
    if (pt.life <= 0) { sc.remove(pt.m); pt.m.geometry.dispose(); pt.m.material.dispose(); particles.splice(i, 1); }
  }

  // Camera
  if (state === 'menu') {
    cam.position.set(Math.sin(now * 0.12) * 36, 17 + Math.sin(now * 0.25) * 2, Math.cos(now * 0.12) * 36);
    cam.lookAt(0, 4, 0);
  } else if (P) {
    const p = P.position;
    let d = 10.5, cx, cz, cy;
    do {
      cx = p.x + Math.sin(yaw) * Math.cos(pitch) * d;
      cz = p.z + Math.cos(yaw) * Math.cos(pitch) * d;
      cy = p.y + 2.2 + Math.sin(pitch) * d;
      d -= 0.5;
    } while (d > 2.4 && hit(cx, cz, cy));
    const sx = shake > 0 ? (Math.random() - 0.5) * shake * 1.4 : 0;
    const sy = shake > 0 ? (Math.random() - 0.5) * shake * 1.4 : 0;
    cam.position.set(cx + sx, cy + sy, cz);
    cam.lookAt(p.x, p.y + 1.9, p.z);
  }

  if (fx) fx.render(); else R.render(sc, cam);
  requestAnimationFrame(loop);
}

load(0);
menu();
requestAnimationFrame(loop);
})();
