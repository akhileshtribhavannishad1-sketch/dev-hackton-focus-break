(() => {
const $ = id => document.getElementById(id);
const V = THREE;
const keys = {};

/* ========== SAFE LOCAL STORAGE ========== */
let save = { endings: [], bestScore: 0 };
try { save = Object.assign(save, JSON.parse(localStorage.fb_oneday || '{}')); } catch (e) {}
function persist() { try { localStorage.fb_oneday = JSON.stringify(save); } catch (e) {} }
$('endings-pill').textContent = `🏆 ${save.endings.length}/5 Endings`;

/* ========== RENDERER & POST-PROCESSING ========== */
const R = new V.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
R.setSize(innerWidth, innerHeight);
R.shadowMap.enabled = true;
R.shadowMap.type = V.PCFSoftShadowMap;
R.toneMapping = V.ACESFilmicToneMapping;
R.toneMappingExposure = 1.0;
R.outputEncoding = V.sRGBEncoding;
document.body.prepend(R.domElement);

const sc = new V.Scene();
sc.background = new V.Color(0x0d0b1e);
sc.fog = new V.FogExp2(0x0d0b1e, 0.032);
const cam = new V.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 120);

let fx = null;
try {
  if (V.EffectComposer && V.RenderPass && V.UnrealBloomPass && V.GammaCorrectionShader) {
    fx = new V.EffectComposer(R);
    fx.addPass(new V.RenderPass(sc, cam));
    const bloom = new V.UnrealBloomPass(new V.Vector2(innerWidth, innerHeight), 0.46, 0.4, 0.76);
    fx.addPass(bloom);
    fx.addPass(new V.ShaderPass(V.GammaCorrectionShader));
  }
} catch (e) { fx = null; }

addEventListener('resize', () => {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  R.setSize(innerWidth, innerHeight);
  if (fx) fx.setSize(innerWidth, innerHeight);
});

/* ========== HELPERS ========== */
function mesh(g, c, x = 0, y = 0, z = 0, par = sc, o = {}) {
  const mat = c && c.isMaterial ? c : new V.MeshStandardMaterial(Object.assign({
    color: new V.Color(c).convertSRGBToLinear(),
    roughness: 0.65,
    metalness: 0.08
  }, o));
  const m = new V.Mesh(g, mat);
  m.position.set(x, y, z);
  m.castShadow = o.cast !== false;
  m.receiveShadow = o.recv !== false;
  par.add(m);
  return m;
}
const B = (w, h, d, c, x, y, z, p = sc, o = {}) => mesh(new V.BoxGeometry(w, h, d), c, x, y, z, p, o);
const C = (r, h, c, x, y, z, p = sc, o = {}) => mesh(new V.CylinderGeometry(r, r, h, o.seg || 24), c, x, y, z, p, o);
const S = (r, c, x, y, z, p = sc, o = {}) => mesh(new V.SphereGeometry(r, 24, 18), c, x, y, z, p, o);
function tex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new V.CanvasTexture(c);
  t.encoding = V.sRGBEncoding;
  return t;
}

/* ========== PROCEDURAL TEXTURES ========== */
const woodTex = tex(512, 512, (g, w, h) => {
  for (let i = 0; i < 8; i++) {
    const hue = 25 + (Math.random() * 5 - 2.5);
    const lit = 24 + Math.random() * 9;
    g.fillStyle = `hsl(${hue},44%,${lit}%)`;
    g.fillRect(i * 64, 0, 63, h);
    g.strokeStyle = 'rgba(0,0,0,0.18)';
    for (let n = 0; n < 22; n++) {
      g.beginPath();
      const x = i * 64 + Math.random() * 63;
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 10, 170, x - 10, 340, x, h);
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(i * 64, (i * 173 + 90) % h, 64, 2.5);
    g.fillRect(i * 64 + 63, 0, 1, h);
  }
});
woodTex.wrapS = woodTex.wrapT = V.RepeatWrapping;
woodTex.repeat.set(2, 2);

const rugTex = tex(512, 512, (g, w, h) => {
  const gr = g.createRadialGradient(256, 256, 20, 256, 256, 256);
  gr.addColorStop(0, '#3a2260');
  gr.addColorStop(0.55, '#592964');
  gr.addColorStop(0.75, '#1d2d5c');
  gr.addColorStop(0.9, '#8c2d5e');
  gr.addColorStop(1, '#261742');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(54,241,255,0.45)';
  g.lineWidth = 6;
  g.beginPath(); g.arc(256, 256, 195, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,203,92,0.5)';
  g.lineWidth = 3;
  g.setLineDash([12, 10]);
  g.beginPath(); g.arc(256, 256, 150, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.strokeStyle = 'rgba(255,72,176,0.42)';
  g.lineWidth = 5;
  g.beginPath(); g.arc(256, 256, 95, 0, Math.PI * 2); g.stroke();
});

const duvetTex = tex(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, '#2a3d7a');
  gr.addColorStop(1, '#4b2a78');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,255,255,0.09)';
  g.lineWidth = 4;
  for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.fillStyle = 'rgba(54,241,255,0.16)';
  g.fillRect(0, 0, w, 46);
  g.fillStyle = 'rgba(255,72,176,0.18)';
  g.fillRect(0, 46, w, 10);
});

const laptopTex = tex(512, 320, () => {});
const lg = laptopTex.image.getContext('2d');
const clockTex = tex(256, 128, () => {});
const cg = clockTex.image.getContext('2d');
const skyTex = tex(512, 384, () => {});
const sg = skyTex.image.getContext('2d');
const pinTex = tex(512, 256, () => {});
const pg = pinTex.image.getContext('2d');

/* Pre-generate city buildings for window */
const cityBuildings = [];
for (let x = 0; x < 512; x += 38) {
  const h = 95 + Math.random() * 205;
  const wins = [];
  for (let wy = 394 - h; wy < 372; wy += 14) {
    for (let wx = 4; wx < 30; wx += 9) {
      if (Math.random() < 0.44) {
        wins.push([x + wx, wy, Math.random() < 0.5 ? '#36f1ff' : (Math.random() < 0.65 ? '#ffcb5c' : '#ff48b0')]);
      }
    }
  }
  cityBuildings.push({ x, w: 34, h, wins });
}

/* ========== BUILD COZY-NEON ROOM ========== */
// Floor & rug
mesh(new V.BoxGeometry(12.2, 0.2, 10.2), new V.MeshStandardMaterial({ map: woodTex, roughness: 0.34, metalness: 0.08 }), 0, -0.1, 0, sc, { cast: false });
const rug = C(2.15, 0.035, new V.MeshStandardMaterial({ map: rugTex, roughness: 0.92 }), 0.6, 0.018, 0.9, sc, { cast: false, seg: 48 });

// Walls + ceiling
const backWall = B(12.2, 4.7, 0.2, 0x26294a, 0, 2.35, -5.1, sc, { cast: false, roughness: 0.85 });
const leftWall = B(0.2, 4.7, 10.2, 0x2e284c, -6.1, 2.35, 0, sc, { cast: false, roughness: 0.85 });
const rightWall = B(0.2, 4.7, 10.2, 0x1e2b4a, 6.1, 2.35, 0, sc, { cast: false, roughness: 0.85 });
B(5.15, 4.7, 0.2, 0x1f1c38, -3.525, 2.35, 5.1, sc, { cast: false, roughness: 0.85 });
B(5.15, 4.7, 0.2, 0x1f1c38, 3.525, 2.35, 5.1, sc, { cast: false, roughness: 0.85 });
B(1.9, 1.8, 0.2, 0x1f1c38, 0, 3.8, 5.1, sc, { cast: false, roughness: 0.85 });
B(12.2, 0.2, 10.2, 0x141226, 0, 4.75, 0, sc, { cast: false });

// Baseboards
B(12, 0.2, 0.08, 0x151428, 0, 0.1, -4.96, sc, { cast: false });
B(0.08, 0.2, 10, 0x151428, -5.96, 0.1, 0, sc, { cast: false });
B(0.08, 0.2, 10, 0x151428, 5.96, 0.1, 0, sc, { cast: false });

// Acoustic hex wall panels on back-left wall
for (let i = 0; i < 4; i++) {
  for (let j = 0; j < 2; j++) {
    const px = -5.95, py = 2.0 + j * 0.56 + (i % 2) * 0.28, pz = -3.7 + i * 0.55;
    const h = mesh(new V.CylinderGeometry(0.24, 0.24, 0.06, 6), (i + j) % 2 ? 0x283558 : 0x3b2754, px, py, pz, sc, { cast: false });
    h.rotation.z = Math.PI / 2;
  }
}

// Neon crown & accent strips
const neonMats = [];
function neon(w, h, d, c, x, y, z, intensity = 1.6) {
  const m = new V.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: intensity, roughness: 0.2 });
  neonMats.push(m);
  return B(w, h, d, m, x, y, z, sc, { cast: false });
}
const nBack = neon(11.8, 0.06, 0.06, 0xff48b0, 0, 4.55, -4.95);
const nLeft = neon(0.06, 0.06, 9.8, 0x36f1ff, -5.95, 4.55, 0);
const nRight = neon(0.06, 0.06, 9.8, 0xff48b0, 5.95, 4.55, 0);
const nFront = neon(11.8, 0.06, 0.06, 0x36f1ff, 0, 4.55, 4.95);
neon(3.0, 0.04, 0.04, 0x36f1ff, -2.5, 1.28, -3.55, 1.5);
neon(0.04, 0.04, 4.0, 0xff48b0, 3.07, 0.14, -2.7, 1.4);

// City exit portal in the front wall
const doorTex = tex(256, 384, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#111936');
  grad.addColorStop(0.62, '#30204f');
  grad.addColorStop(1, '#080d20');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = '#090b1a';
  [[0, 190, 52, 194], [60, 130, 48, 254], [118, 166, 56, 218], [184, 112, 52, 272]].forEach(([x, y, bw, bh]) => g.fillRect(x, y, bw, bh));
  g.fillStyle = '#36f1ff'; g.font = '700 32px sans-serif'; g.textAlign = 'center';
  g.fillText('CITY', w / 2, 54);
});
mesh(new V.PlaneGeometry(1.78, 2.86), new V.MeshBasicMaterial({
  map: doorTex, transparent: true, opacity: 0.9, side: V.DoubleSide
}), 0, 1.46, 4.96, sc, { cast: false });
neon(0.12, 3.0, 0.16, 0x36f1ff, -0.98, 1.5, 4.93, 2.2);
neon(0.12, 3.0, 0.16, 0xff48b0, 0.98, 1.5, 4.93, 2.2);
neon(2.08, 0.12, 0.16, 0xffcb5c, 0, 3.0, 4.93, 2.0);
neon(2.0, 0.045, 0.65, 0x36f1ff, 0, 0.06, 4.52, 1.7);

// Study Desk setup
B(3.2, 0.14, 1.38, 0x5d3924, -2.5, 1.35, -4.2, sc, { roughness: 0.32 });
B(3.24, 0.03, 1.42, 0x201c34, -2.5, 1.28, -4.2);
for (const x of [-3.95, -1.05]) {
  B(0.14, 1.28, 1.24, 0x241d2e, x, 0.64, -4.2, sc, { metalness: 0.4, roughness: 0.4 });
  B(0.06, 0.06, 1.24, 0x36f1ff, x, 0.06, -4.2, sc, { emissive: 0x36f1ff, emissiveIntensity: 0.8 });
}
// Desk mat + keyboard + mouse
B(1.5, 0.015, 0.72, 0x191b33, -2.5, 1.428, -4.02, sc, { roughness: 0.9 });
B(0.66, 0.03, 0.24, 0x252842, -2.58, 1.445, -3.86);
B(0.62, 0.01, 0.2, 0x36f1ff, -2.58, 1.462, -3.86, sc, { emissive: 0x36f1ff, emissiveIntensity: 0.65 });
B(0.11, 0.03, 0.16, 0x2b2e4a, -2.05, 1.445, -3.86);

// Laptop with live animated canvas screen
B(0.96, 0.045, 0.64, 0x9aa4be, -2.5, 1.45, -4.18, sc, { metalness: 0.85, roughness: 0.25 });
B(0.96, 0.64, 0.045, 0x121426, -2.5, 1.77, -4.52);
mesh(new V.PlaneGeometry(0.88, 0.54), new V.MeshBasicMaterial({ map: laptopTex }), -2.5, 1.77, -4.49, sc, { cast: false });

// Desk lamp
C(0.2, 0.06, 0x1d1d2e, -3.65, 1.45, -4.45, sc, { metalness: 0.5 });
C(0.03, 0.85, 0x2b2d42, -3.65, 1.87, -4.45);
mesh(new V.ConeGeometry(0.32, 0.36, 24, 1, true), new V.MeshStandardMaterial({ color: 0xffcb5c, emissive: 0xff8c2b, emissiveIntensity: 1.2, side: V.DoubleSide }), -3.52, 2.32, -4.32, sc, { cast: false });
const lampLight = new V.PointLight(0xffb45c, 1.35, 7.5, 1.8);
lampLight.position.set(-3.4, 2.15, -3.95);
lampLight.castShadow = true;
sc.add(lampLight);

// Books on desk (straighten when tidy done)
const books = [0xe04f5f, 0x36a2eb, 0x4bc07a].map((c, i) => {
  const b = B(0.56, 0.095, 0.4, c, -1.38, 1.47 + i * 0.095, -4.28);
  b.rotation.y = i * 0.55 - 0.5;
  b.userData.baseRot = b.rotation.y;
  return b;
});

// Glowing Phone on desk (matches interaction coordinates)
const phoneMat = new V.MeshStandardMaterial({ color: 0x0b0b18, emissive: 0x112244, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.2 });
const phoneMesh = B(0.23, 0.04, 0.42, phoneMat, -1.78, 1.445, -3.72);
const phonePos = phoneMesh.position.clone();

// Water bottle & coffee mug
C(0.11, 0.46, 0x4fe3ff, -3.25, 1.65, -3.78, sc, { transparent: true, opacity: 0.68, roughness: 0.12 });
C(0.08, 0.06, 0xffffff, -3.25, 1.9, -3.78);
C(0.095, 0.18, 0xf2e8ff, -1.38, 1.51, -3.75, sc, { roughness: 0.35 });
const coffeeSurface = C(0.075, 0.02, 0x4a2a18, -1.38, 1.59, -3.75);

// Ergonomic Chair
const chairGrp = new V.Group();
chairGrp.position.set(-2.5, 0, -2.92);
sc.add(chairGrp);
B(0.92, 0.13, 0.88, 0x262642, 0, 0.78, 0, chairGrp, { roughness: 0.5 });
B(0.88, 0.98, 0.13, 0x2c2b4d, 0, 1.32, 0.42, chairGrp, { roughness: 0.5 });
B(0.62, 0.08, 0.06, 0x36f1ff, 0, 1.72, 0.49, chairGrp, { emissive: 0x36f1ff, emissiveIntensity: 0.9 });
for (const ax of [-0.5, 0.5]) B(0.09, 0.08, 0.52, 0x1e1f36, ax, 1.06, 0.08, chairGrp);
C(0.07, 0.7, 0x7a829e, 0, 0.4, 0, chairGrp, { metalness: 0.75 });
for (let k = 0; k < 5; k++) {
  const ang = k * Math.PI * 2 / 5;
  const leg = B(0.08, 0.06, 0.45, 0x363a58, Math.sin(ang) * 0.22, 0.08, Math.cos(ang) * 0.22, chairGrp);
  leg.rotation.y = ang;
}

// Cozy Bed + Nightstand
B(2.68, 0.56, 4.1, 0x3d2418, 4.42, 0.28, -2.7);
B(2.58, 0.28, 3.98, 0xf2effa, 4.42, 0.68, -2.7, sc, { roughness: 0.9 });
B(2.64, 0.34, 2.55, new V.MeshStandardMaterial({ map: duvetTex, roughness: 0.88 }), 4.42, 0.72, -1.96);
B(1.05, 0.24, 0.72, 0xfaf7ff, 3.85, 0.94, -4.18, sc, { roughness: 0.9 });
B(1.05, 0.24, 0.72, 0xffeef8, 4.98, 0.94, -4.18, sc, { roughness: 0.9 });
B(2.68, 1.15, 0.16, 0x2d1b15, 4.42, 1.1, -4.74);
// Nightstand
B(0.85, 0.72, 0.75, 0x452b20, 2.6, 0.36, -4.45);
B(0.28, 0.18, 0.14, 0x16162a, 2.6, 0.81, -4.42);
B(0.2, 0.1, 0.02, 0x4fffb0, 2.6, 0.81, -4.34, sc, { emissive: 0x4fffb0, emissiveIntensity: 1.2 });

// Wardrobe
B(1.05, 3.55, 2.25, 0x5c3c2a, -5.38, 1.77, 2.2);
B(0.05, 3.3, 0.04, 0x261712, -4.84, 1.75, 2.2);
for (const z of [2.02, 2.38]) B(0.06, 0.48, 0.06, 0xffcb5c, -4.81, 1.75, z, sc, { metalness: 0.9, roughness: 0.2 });
neon(0.04, 3.4, 0.04, 0xff48b0, -4.84, 1.75, 3.31, 0.9);

// Bookshelf + Academic Trophy Orb
B(0.62, 3.1, 1.96, 0x40271a, -5.7, 1.55, -1.3);
for (let s = 0; s < 3; s++) {
  B(0.68, 0.07, 1.96, 0x734a31, -5.54, 0.6 + s * 0.92, -1.3);
  for (let i = 0; i < 10; i++) {
    const col = new V.Color().setHSL((i * 0.09 + s * 0.27) % 1, 0.62, 0.52).getHex();
    B(0.3, 0.42 + (i % 3) * 0.1, 0.13, col, -5.35, 0.86 + s * 0.92, -2.06 + i * 0.17);
  }
}
const trophyOrb = mesh(new V.OctahedronGeometry(0.18), new V.MeshStandardMaterial({ color: 0xffcb5c, emissive: 0xffa600, emissiveIntensity: 0.2 }), -5.45, 3.32, -1.3);

// Potted Monstera/Snake Plant (interactable!)
const plantGrp = new V.Group();
plantGrp.position.set(4.8, 0, 2.7);
sc.add(plantGrp);
C(0.38, 0.62, 0xe8e4f5, 0, 0.31, 0, plantGrp, { roughness: 0.4 });
C(0.34, 0.06, 0x3b2416, 0, 0.6, 0, plantGrp);
for (let i = 0; i < 7; i++) {
  const ang = i * (Math.PI * 2 / 7);
  const leaf = mesh(new V.ConeGeometry(0.14, 0.88 + (i % 2) * 0.25, 6), i % 2 ? 0x2ec47c : 0x1ea065, Math.cos(ang) * 0.12, 0.96, Math.sin(ang) * 0.12, plantGrp);
  leaf.rotation.z = -Math.cos(ang) * 0.35;
  leaf.rotation.x = Math.sin(ang) * 0.35;
}

// Cozy Beanbag near right wall
const bean = mesh(new V.SphereGeometry(0.75, 22, 16), 0x62378a, 4.4, 0.42, 1.0, sc, { roughness: 0.95 });
bean.scale.set(1.05, 0.68, 1.05);

// Panoramic Window + Curtains + Animated Cyber Sky
const skyMat = new V.MeshBasicMaterial({ map: skyTex, toneMapped: false });
mesh(new V.PlaneGeometry(2.85, 2.0), skyMat, 0.95, 2.7, -4.97, sc, { cast: false });
for (const x of [-0.47, 0.95, 2.38]) B(0.08, 2.08, 0.08, 0xeef3ff, x, 2.7, -4.94, sc, { cast: false });
B(2.96, 0.1, 0.14, 0xeef3ff, 0.95, 1.68, -4.92, sc, { cast: false });
B(2.96, 0.1, 0.14, 0xeef3ff, 0.95, 3.72, -4.92, sc, { cast: false });
for (const x of [-0.82, 2.72]) B(0.62, 2.65, 0.22, 0x7c2952, x, 2.55, -4.84, sc, { roughness: 0.95 });

// Wall Clock, Pinboard & Poster
mesh(new V.PlaneGeometry(1.18, 0.58), new V.MeshBasicMaterial({ map: clockTex }), -2.5, 3.52, -4.96, sc, { cast: false });
mesh(new V.PlaneGeometry(1.22, 1.62), new V.MeshBasicMaterial({
  map: tex(256, 340, g => {
    const gr = g.createLinearGradient(0, 0, 256, 340);
    gr.addColorStop(0, '#141736'); gr.addColorStop(1, '#311a4f');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 340);
    g.strokeStyle = '#36f1ff'; g.lineWidth = 8; g.strokeRect(10, 10, 236, 320);
    g.fillStyle = '#ffcb5c'; g.font = '700 44px sans-serif';
    ['ONE', 'THING', 'AT A', 'TIME'].forEach((t, i) => g.fillText(t, 28, 92 + i * 64));
    g.fillStyle = '#ff48b0'; g.fillRect(28, 304, 100, 6);
  })
}), 4.15, 2.8, -4.96, sc, { cast: false });
// Pinboard on left wall
mesh(new V.PlaneGeometry(1.5, 0.8), new V.MeshBasicMaterial({ map: pinTex }), -5.96, 2.85, 0.35, sc, { cast: false }).rotation.y = Math.PI / 2;

// Ceiling Fan
const fanGrp = new V.Group();
fanGrp.position.set(0.3, 4.48, -0.3);
sc.add(fanGrp);
C(0.05, 0.25, 0x2b2d42, 0, 0.1, 0, fanGrp);
C(0.18, 0.12, 0x36f1ff, 0, -0.02, 0, fanGrp, { emissive: 0x36f1ff, emissiveIntensity: 0.7 });
for (let i = 0; i < 4; i++) {
  const b = B(1.55, 0.03, 0.22, 0x262944, 0, -0.02, 0, fanGrp);
  b.rotation.y = i * Math.PI / 2;
  b.translateX(0.85);
}

/* ========== LIGHTING & ATMOSPHERE ========== */
const hemi = new V.HemisphereLight(0xbcd6ff, 0x3c2142, 0.75);
sc.add(hemi);
const sun = new V.DirectionalLight(0xffeacc, 0.85);
sun.position.set(3.5, 7, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 4;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 22;
sun.shadow.camera.left = -7; sun.shadow.camera.right = 7; sun.shadow.camera.top = 7; sun.shadow.camera.bottom = -7;
sc.add(sun);
const pinkLight = new V.PointLight(0xff48b0, 0.9, 10, 1.8);
pinkLight.position.set(4.5, 3.5, 1.2); sc.add(pinkLight);
const cyanLight = new V.PointLight(0x36f1ff, 0.85, 10, 1.8);
cyanLight.position.set(-4.5, 3.5, -2.0); sc.add(cyanLight);

// Floating dust motes
const dustN = 200;
const dustArr = new Float32Array(dustN * 3);
for (let i = 0; i < dustN; i++) {
  dustArr[i * 3] = Math.random() * 11 - 5.5;
  dustArr[i * 3 + 1] = Math.random() * 4.2 + 0.2;
  dustArr[i * 3 + 2] = Math.random() * 9 - 4.5;
}
const dg = new V.BufferGeometry();
dg.setAttribute('position', new V.BufferAttribute(dustArr, 3));
const dust = new V.Points(dg, new V.PointsMaterial({ color: 0xffe4b8, size: 0.04, transparent: true, opacity: 0.65 }));
sc.add(dust);

// Steam / focus spark particles
const sparks = [];
function spawnSpark(x, y, z, color, vy = 0.7, life = 1.1) {
  const m = new V.Mesh(new V.OctahedronGeometry(0.055), new V.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }));
  m.position.set(x, y, z);
  sc.add(m);
  sparks.push({ m, vx: (Math.random() - 0.5) * 0.45, vy, vz: (Math.random() - 0.5) * 0.45, life, max: life });
}

/* ========== DIEGETIC INTERACTION RING & PROGRESS ========== */
const markerGrp = new V.Group();
const markerRing = mesh(new V.TorusGeometry(0.62, 0.032, 10, 36), new V.MeshBasicMaterial({ color: 0x36f1ff, transparent: true, opacity: 0.85 }), 0, 0.05, 0, markerGrp, { cast: false });
markerRing.rotation.x = Math.PI / 2;
const markerDia = mesh(new V.OctahedronGeometry(0.14), new V.MeshBasicMaterial({ color: 0x36f1ff }), 0, 2.35, 0, markerGrp, { cast: false });
markerGrp.visible = false;
sc.add(markerGrp);

/* ========== UPGRADED STUDENT CHARACTER ========== */
const P = new V.Group(), body = new V.Group();
P.add(body); sc.add(P); P.position.set(0.8, 0, 1.4);
const outfits = [
  { name: 'Cyber Coral', torso: 0xe65c4f, accent: 0x36f1ff },
  { name: 'Teal Pulse', torso: 0x269d8e, accent: 0xffcb5c },
  { name: 'Violet Wave', torso: 0x7650c7, accent: 0xff48b0 },
  { name: 'Midnight Gold', torso: 0x272c48, accent: 0xffcb5c }
];
const torsoMat = new V.MeshStandardMaterial({ color: new V.Color(outfits[0].torso).convertSRGBToLinear(), roughness: 0.65 });
const accentMat = new V.MeshStandardMaterial({ color: new V.Color(outfits[0].accent).convertSRGBToLinear(), emissive: new V.Color(outfits[0].accent).convertSRGBToLinear(), emissiveIntensity: 1.2 });
const torso = C(0.3, 0.82, torsoMat, 0, 1.36, 0, body);
// Head & Hair & Headphones
S(0.275, 0xdca07b, 0, 2.06, 0, body);
const hair = S(0.295, 0x211510, 0, 2.16, 0.04, body);
hair.scale.set(1.02, 0.82, 1.04);
for (const ex of [-0.095, 0.095]) S(0.036, 0x101018, ex, 2.07, -0.255, body);
// Headphones
const hpBand = mesh(new V.TorusGeometry(0.29, 0.028, 8, 22, Math.PI), 0x1a1e33, 0, 2.09, 0, body);
for (const sx of [-0.29, 0.29]) {
  const cup = C(0.085, 0.07, 0x222640, sx, 2.06, 0, body);
  cup.rotation.z = Math.PI / 2;
  const glow = C(0.055, 0.08, accentMat, sx * 1.03, 2.06, 0, body);
  glow.rotation.z = Math.PI / 2;
}
// Front glowing zip & cyber backpack
B(0.045, 0.62, 0.04, accentMat, 0, 1.38, -0.305, body);
B(0.42, 0.54, 0.2, 0x1d2038, 0, 1.42, 0.34, body);
B(0.32, 0.055, 0.025, 0xff48b0, 0, 1.56, 0.445, body, { emissive: 0xff48b0, emissiveIntensity: 1.4 });
// Articulated limbs
const limbs = [[-0.15, 0.95, 0x253252], [0.15, 0.95, 0x253252], [-0.42, 1.68, 0xdca07b], [0.42, 1.68, 0xdca07b]].map(([x, y, c]) => {
  const j = new V.Group(); j.position.set(x, y, 0); body.add(j);
  C(0.098, 0.84, c, 0, -0.42, 0, j);
  if (y < 1) {
    B(0.21, 0.12, 0.35, 0xf2f4ff, 0, -0.86, -0.07, j);
    B(0.22, 0.04, 0.36, accentMat, 0, -0.92, -0.07, j);
  } else {
    S(0.14, torsoMat, 0, -0.02, 0, j);
  }
  return j;
});

/* ========== AUDIO ENGINE (SFX + LO-FI RAIN) ========== */
let AC = null, sound = true, lofiOn = false, lofiNodes = null;
function initAudio() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); }
function tone(f, dur = 0.2, type = 'triangle', vol = 0.07, delay = 0) {
  if (!sound) return;
  initAudio();
  const t = AC.currentTime + delay;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(AC.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
const sfx = {
  click: () => tone(620, 0.08, 'sine', 0.05),
  good: () => { tone(587, 0.12, 'triangle', 0.07, 0); tone(880, 0.18, 'triangle', 0.07, 0.08); },
  bad: () => { tone(200, 0.18, 'sawtooth', 0.06, 0); tone(145, 0.24, 'sawtooth', 0.06, 0.1); },
  done: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.07, i * 0.075)); },
  phone: () => { tone(784, 0.14, 'sine', 0.07, 0); tone(1046, 0.18, 'sine', 0.07, 0.12); tone(784, 0.14, 'sine', 0.06, 0.34); },
  water: () => { tone(440, 0.09, 'sine', 0.05, 0); tone(580, 0.11, 'sine', 0.05, 0.07); tone(740, 0.14, 'sine', 0.05, 0.14); }
};
function toggleLofi() {
  initAudio();
  if (lofiOn && lofiNodes) {
    lofiNodes.gain.gain.linearRampToValueAtTime(0.0001, AC.currentTime + 0.4);
    const old = lofiNodes;
    setTimeout(() => { try { old.noise.stop(); clearInterval(old.iv); } catch (e) {} }, 450);
    lofiNodes = null; lofiOn = false;
    $('btn-lofi').textContent = '🎵 Lo-Fi';
    return;
  }
  const master = AC.createGain();
  master.gain.value = 0.04;
  master.connect(AC.destination);
  // Soft filtered rain noise
  const buf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99 * b0 + w * 0.08;
    b1 = 0.92 * b1 + w * 0.05;
    d[i] = b0 + b1;
  }
  const noise = AC.createBufferSource();
  noise.buffer = buf; noise.loop = true;
  const filt = AC.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 900;
  noise.connect(filt).connect(master); noise.start();
  // Warm lo-fi Rhodes chord progression
  const chords = [[261.6, 329.6, 392, 493.8], [220, 261.6, 329.6, 392], [174.6, 220, 261.6, 329.6], [196, 246.9, 293.7, 349.2]];
  let ci = 0;
  const playChord = () => {
    const ch = chords[ci++ % chords.length];
    ch.forEach((f, idx) => {
      const o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = f;
      const t = AC.currentTime + idx * 0.04;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.8);
      o.connect(g).connect(master); o.start(t); o.stop(t + 4);
    });
  };
  playChord();
  const iv = setInterval(playChord, 4200);
  lofiNodes = { gain: master, noise, iv };
  lofiOn = true;
  $('btn-lofi').textContent = '🎵 Lo-Fi ON';
}

/* ========== GAME STATE ========== */
let mode = 'title'; // title | play | pause | end
const st = { focus: 62, happy: 62, stress: 22, energy: 78, acad: 0 };
let time = 420, act = null, ask = null, silent = 0, outfit = 0, social = 0, streak = 0, plantWatered = false;
let yaw = 0, pitch = 0.34, camDist = 4.3, drag = null, msg = '', msgT = 0, phoneTimer = 0;
const log = [];

const T = [
  ['water', '💧', 'Drink water', 1],
  ['tidy', '🗂️', 'Organize desk', 3],
  ['math', '📐', 'Maths assignment', 20],
  ['phys', '⚛️', 'Study physics', 15],
  ['read', '📖', 'Read 5 pages', 5],
  ['quiz', '🧠', 'Focus Blitz (10 Qs)', 10],
  ['notes', '📝', 'Prepare notes', 10],
  ['submit', '🚀', 'Submit assignment', 3],
  ['break', '🌿', 'Take a break', 5],
  ['sleep', '🌙', 'Sleep before midnight', 1]
].map(([id, icon, name, need]) => ({ id, icon, name, need, p: 0 }));

const get = id => T.find(t => t.id === id);
const done = id => get(id).p >= get(id).need;
const clockText = () => String(Math.floor(time / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(time % 60)).padStart(2, '0');
const dayPhase = () => time < 720 ? ['MORNING', ''] : time < 1020 ? ['AFTERNOON', ''] : time < 1200 ? ['SUNSET', 'sunset'] : ['NIGHT', 'night'];

function floatText(txt, cls = 'info') {
  const d = document.createElement('div');
  d.className = 'flt ' + cls;
  d.textContent = txt;
  $('floats').append(d);
  setTimeout(() => d.remove(), 1550);
}
function say(s) { msg = s; msgT = 3.6; }

function apply(d, min = 0, label = '') {
  for (const k in d) st[k] = Math.max(0, Math.min(100, st[k] + d[k]));
  time += min;
  if (label) { log.push(clockText() + ' · ' + label); say(label); }
  // Show crisp delta chips for non-continuous actions
  if (min > 0 || label) {
    Object.entries(d).forEach(([k, v]) => {
      if (Math.abs(v) >= 2) {
        const names = { focus: 'Focus', happy: 'Happy', stress: 'Stress', energy: 'Energy', acad: 'Academic' };
        const good = k === 'stress' ? v < 0 : v > 0;
        floatText(`${v > 0 ? '+' : ''}${Math.round(v)} ${names[k]}`, good ? 'good' : 'bad');
      }
    });
  }
}

function prog(id, n = 1) {
  const t = get(id);
  if (!t || done(id)) return;
  t.p = Math.min(t.need, t.p + n);
  if (done(id)) {
    const bonus = ['math', 'phys', 'quiz', 'notes', 'submit', 'read'].includes(id) ? 15 : 3;
    apply({ acad: bonus, happy: 5 }, 0, 'Completed: ' + t.name);
    floatText(`✅ ${t.name}!`, 'gold');
    sfx.done();
    drawPinboard();
  }
}

/* ========== MENU & QUIZ ========== */
let currentOpts = [];
function openMenu(kicker, title, sub, opts) {
  currentOpts = opts;
  const p = $('panel');
  p.style.display = 'block';
  p.innerHTML = `<div class="panel-kicker">${kicker}</div><h3 class="panel-title">${title}</h3>${sub ? `<p class="panel-sub">${sub}</p>` : ''}<div class="opts"></div>`;
  const list = p.querySelector('.opts');
  opts.forEach(([label, meta, fn, cls = ''], i) => {
    const b = document.createElement('button');
    b.className = 'opt-btn ' + cls;
    b.innerHTML = `<span class="opt-left"><span class="opt-key">${i + 1}</span><span>${label}</span></span>${meta ? `<span class="opt-meta">${meta}</span>` : ''}`;
    b.onclick = () => { sfx.click(); closeMenu(); fn(); };
    list.append(b);
  });
}
function closeMenu() { $('panel').style.display = 'none'; currentOpts = []; }

function makeQuestion() {
  const r = Math.random();
  if (r < 0.45) {
    const a = 4 + Math.floor(Math.random() * 9), b = 3 + Math.floor(Math.random() * 9);
    const ans = a * b;
    const opts = [...new Set([ans, ans + a, Math.max(1, ans - b), ans + 2])].slice(0, 3).sort(() => Math.random() - 0.5);
    return { cat: 'Quick Math', q: `What is ${a} × ${b}?`, ans: String(ans), opts: opts.map(String) };
  }
  const pool = [
    { cat: 'Study Science', q: 'Pomodoro focus blocks are usually:', ans: '25 min', opts: ['25 min', '2 min', '180 min'] },
    { cat: 'CS Basics', q: 'Binary 1010 equals decimal:', ans: '10', opts: ['10', '8', '12'] },
    { cat: 'Attention', q: 'Refocusing after a phone ping takes ~', ans: '23 min', opts: ['23 min', '5 sec', '1 min'] },
    { cat: 'Logic', q: 'Next number: 3, 6, 12, 24, ?', ans: '48', opts: ['48', '36', '30'] },
    { cat: 'Physics', q: 'SI unit of electric current:', ans: 'Ampere', opts: ['Ampere', 'Joule', 'Tesla'] },
    { cat: 'Memory', q: 'Which boosts recall best?', ans: 'Active recall', opts: ['Active recall', 'Re-reading', 'Doomscrolling'] },
    { cat: 'Wellness', q: '20-20-20 eye rule: look 20 ft away for', ans: '20 sec', opts: ['20 sec', '20 min', '2 sec'] }
  ];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return { cat: pick.cat, q: pick.q, ans: pick.ans, opts: [...pick.opts].sort(() => Math.random() - 0.5) };
}

function quiz() {
  if (done('quiz')) return say('Focus Blitz already completed!');
  const q = makeQuestion();
  const n = get('quiz').p + 1;
  openMenu(
    `Focus Blitz · ${q.cat}${streak >= 2 ? ` · 🔥 Streak ×${streak}` : ''}`,
    `Q${n}/10: ${q.q}`,
    'Pick the right answer fast to build a focus streak.',
    q.opts.map(opt => [opt, '', () => {
      apply({ energy: -1.5 }, 2);
      if (opt === q.ans) {
        streak++;
        prog('quiz');
        if (streak >= 2) { apply({ focus: 3, happy: 2 }); floatText(`🔥 Streak ×${streak}!`, 'gold'); }
        sfx.good();
      } else {
        streak = 0;
        apply({ stress: 4, focus: -3 });
        say('Not quite! Answer was ' + q.ans);
        sfx.bad();
      }
      if (!done('quiz')) setTimeout(quiz, 160);
    }, '']).concat([['Stop for now', 'Save', () => { say('Quiz progress saved.'); }]])
  );
}

/* ========== INTERACTABLE OBJECTS ========== */
function startAct(id, label) {
  if (done(id)) return say('Already completed!');
  if (st.energy < 8) return say('Too tired — grab water or take a nap!');
  act = { id, label };
  P.position.set(-2.5, 0, -2.95);
  say(label + '… (E to pause)');
}

const OBJ = [
  ['Study Desk', -1.5, -3.05, 0x36f1ff, () => openMenu('Study Desk', 'Pick a study session', 'Progress saves automatically if you step away.', [
    ['🗂️ Tidy desk', 'Focus boost', () => startAct('tidy', 'Organizing desk'), 'good'],
    ['📐 Maths assignment', 'Academic ++', () => startAct('math', 'Solving maths')],
    ['📝 Prepare notes', 'Academic +', () => startAct('notes', 'Writing notes')],
    ['Close', '', () => {}]
  ])],
  ['Laptop', -2.5, -3.05, 0x36f1ff, () => openMenu('Laptop', 'Digital Study Hub', 'Watch lectures, drill the quiz, or submit work.', [
    ['⚛️ Physics lesson', '15 min', () => startAct('phys', 'Studying physics')],
    ['🧠 Focus Blitz quiz', `${get('quiz').p}/10`, quiz, 'good'],
    ['🚀 Submit assignment', done('math') ? 'Ready!' : 'Needs Maths', () => done('math') ? startAct('submit', 'Uploading assignment') : say('Finish the Maths assignment first!'), done('math') ? 'good' : ''],
    ['Close', '', () => {}]
  ])],
  ['Phone', -1.78, -3.2, 0xff48b0, () => openMenu('Smartphone', 'Digital Temptation', 'Your phone is glowing with unread feeds.', [
    ['📱 Put on Do Not Disturb', '2h shield', () => { silent = time + 120; apply({ focus: 10, stress: -4 }, 1, 'Phone silenced for 2 hours'); sfx.good(); }, 'good'],
    ['⏳ Scroll social media', '-18 Focus · 30m', () => { social++; apply({ happy: 4, focus: -18, stress: 4 }, 30, '30 min vanished into the feed'); sfx.bad(); }, 'danger'],
    ['Close', '', () => {}]
  ])],
  ['Bed', 3.05, -2.5, 0x9d7bff, () => openMenu('Bed', 'Rest & Recharge', 'Sleep becomes available after 21:00.', [
    ['😴 Power nap', '+22 Energy · 30m', () => { apply({ energy: 22, stress: -9 }, 30, 'Took a refreshing nap'); prog('break', 5); sfx.good(); }, 'good'],
    ['🌙 Sleep for the night', time >= 1260 ? 'End Day' : 'After 21:00', () => {
      if (time < 1260) return say('Too early! Finish up and sleep after 21:00.');
      if (time < 1440) prog('sleep');
      finish();
    }],
    ['Close', '', () => {}]
  ])],
  ['Wardrobe', -4.45, 2.2, 0xffcb5c, () => {
    outfit = (outfit + 1) % outfits.length;
    const o = outfits[outfit];
    torsoMat.color.set(o.torso).convertSRGBToLinear();
    accentMat.color.set(o.accent).convertSRGBToLinear();
    accentMat.emissive.set(o.accent).convertSRGBToLinear();
    apply({ happy: 3 }, 3, 'Changed into ' + o.name);
    sfx.click();
  }],
  ['Bookshelf', -4.65, -1.3, 0x4fffb0, () => startAct('read', 'Reading chapter')],
  ['Window', 0.95, -3.5, 0x36f1ff, () => { apply({ stress: -7, focus: 5 }, 5, 'Rested eyes by the window'); prog('break', 5); sfx.good(); }],
  ['Water Bottle', -3.35, -3.25, 0x4fe3ff, () => { apply({ energy: 8, focus: 6, stress: -2 }, 2, 'Drank cold water'); prog('water'); sfx.water(); }],
  ['Monstera Plant', 4.15, 2.6, 0x4fffb0, () => {
    if (plantWatered) return say('Your plant looks fresh and happy!');
    plantWatered = true;
    apply({ happy: 8, stress: -6 }, 3, 'Watered the room plant');
    floatText('🌱 Cozy Bonus!', 'gold');
    sfx.water();
  }]
];

/* ========== PHONE INCOMING EVENTS ========== */
const EVENTS = [
  { at: 540, avatar: '💬', sender: 'Partner · Messages', title: '"Are you awake? I miss you — can we talk?"', opts: [
    ['Reply right now', '+10 Happy · -15 Focus · 25m', { happy: 10, focus: -15 }, 25, 'danger'],
    ['Schedule a break later', '+6 Happy · +2 Focus · 2m', { happy: 6, focus: 2 }, 2, 'good'],
    ['Ignore', '-8 Happy · +6 Stress', { happy: -8, stress: 6 }, 0, '']
  ]},
  { at: 720, avatar: '🎮', sender: 'Best Friend · Discord', title: '"Bro hop on, just one quick match!"', opts: [
    ['Play now', '+12 Happy · -20 Focus · 45m', { happy: 12, focus: -20, energy: -8 }, 45, 'danger'],
    ['Schedule after study', '+5 Happy · 2m', { happy: 5 }, 2, 'good'],
    ['Decline politely', '+6 Focus · -2 Happy', { happy: -2, focus: 6 }, 0, '']
  ]},
  { at: 900, avatar: '🔔', sender: '12 New Notifications', title: 'Trending reels & group chat blowing up!', opts: [
    ['Open social media', '-20 Focus · +5 Stress · 40m', { focus: -20, stress: 5 }, 40, 'danger'],
    ['Peek for 2 minutes', '-7 Focus · 8m', { focus: -7 }, 8, ''],
    ['Swipe away', '+7 Focus · -2 Stress', { focus: 7, stress: -2 }, 0, 'good']
  ]},
  { at: 1080, avatar: '📞', sender: 'Mom · Incoming Call', title: '"Hey beta, how is studying going?"', opts: [
    ['Answer & chat', '+12 Happy · -10 Stress · 15m', { happy: 12, stress: -10 }, 15, 'good'],
    ['Call back at break', '+4 Happy · 1m', { happy: 4 }, 1, ''],
    ['Decline call', '-10 Happy · +8 Stress', { happy: -10, stress: 8 }, 0, 'danger']
  ]},
  { at: 1230, avatar: '⚡', sender: 'Body Check-In', title: 'Your eyes feel heavy and focus is dipping.', opts: [
    ['Push through anyway', '+15 Stress · -10 Energy', { stress: 15, energy: -10 }, 0, 'danger'],
    ['Stretch & breathe', '+15 Energy · -8 Stress · 10m', { energy: 15, stress: -8 }, 10, 'good'],
    ['Rest eyes on bed', '+25 Energy · +5 Focus · 30m', { energy: 25, focus: 5 }, 30, 'good']
  ]}
];

function showPhoneAlert(ev) {
  ask = ev; phoneTimer = 24;
  sfx.phone();
  const el = $('phone-alert');
  el.style.display = 'block';
  el.innerHTML = `
    <div class="phone-top">
      <div class="avatar">${ev.avatar}</div>
      <div><div class="phone-sender">${ev.sender}</div><div class="phone-msg">${ev.title}</div></div>
    </div>
    <div class="phone-timer"><i id="pt-fill"></i></div>
    <div class="opts"></div>`;
  const box = el.querySelector('.opts');
  ev.opts.forEach(([label, meta, delta, mins, cls], idx) => {
    const b = document.createElement('button');
    b.className = 'opt-btn ' + cls;
    b.innerHTML = `<span class="opt-left"><span class="opt-key">${idx + 1}</span><span>${label}</span></span><span class="opt-meta">${meta}</span>`;
    b.onclick = () => {
      sfx.click();
      apply(delta, mins, label);
      el.style.display = 'none';
      ask = null;
    };
    box.append(b);
  });
}

/* ========== ENDING ========== */
function finish() {
  mode = 'end'; act = null; ask = null;
  $('phone-alert').style.display = 'none';
  closeMenu();
  $('hud').style.display = 'none';
  $('tasks').style.display = 'none';
  $('toolbar').style.display = 'none';
  $('tip-wrap').style.display = 'none';
  $('pad').className = '';

  const n = T.filter(t => done(t.id)).length;
  const avg = (st.happy + (100 - st.stress) + st.energy) / 3;
  const endName = st.stress > 75 || st.energy < 10 ? 'Burnout'
    : st.acad >= 75 && avg >= 55 ? 'Balanced Student'
    : st.acad >= 75 ? 'Academic Success'
    : st.happy >= 75 ? 'Social Life'
    : 'Personal Growth';

  const grade = endName === 'Burnout' ? 'D' : endName === 'Balanced Student' ? 'S' : endName === 'Academic Success' ? 'A' : endName === 'Social Life' ? 'B' : 'C';
  const score = Math.round(n * 120 + st.acad * 6 + st.happy * 3 + (100 - st.stress) * 3 - social * 60);
  if (!save.endings.includes(endName)) save.endings.push(endName);
  save.bestScore = Math.max(save.bestScore, score);
  persist();

  const insights = {
    'Burnout': 'Pushing past exhaustion destroys focus. Next run, take water breaks and power naps before energy drops under 20%.',
    'Balanced Student': 'Mastery! You crushed your study goals while keeping happiness, energy, and stress in harmony.',
    'Academic Success': 'Stellar grades! Add a quick window break or mom check-in next time for even better balance.',
    'Social Life': 'Your relationships thrived today! Try silencing your phone for 2 hours to finish more deep study tasks.',
    'Personal Growth': 'Steady progress! Knock out the Maths assignment + Focus Blitz early to push toward the Balanced Student ending.'
  };

  sfx.done();
  $('end-card').innerHTML = `
    <div class="ending-head">
      <div>
        <p class="eyebrow">Day Complete · ${save.endings.length}/5 Endings Unlocked</p>
        <h2 style="margin:0;font:700 32px/1.05 var(--disp);color:#fff">${endName}</h2>
      </div>
      <div class="grade-orb ${grade === 'D' ? 'g-bad' : ''}">${grade}</div>
    </div>
    <div class="end-tip"><b>Insight:</b> ${insights[endName]}</div>
    <div class="end-stats">
      <div class="end-stat"><span>Tasks</span><b>${n}/10</b></div>
      <div class="end-stat"><span>Academic</span><b>${Math.round(st.acad)}%</b></div>
      <div class="end-stat"><span>Score</span><b>${score}</b></div>
      <div class="end-stat"><span>Focus</span><b>${Math.round(st.focus)}%</b></div>
      <div class="end-stat"><span>Happiness</span><b>${Math.round(st.happy)}%</b></div>
      <div class="end-stat"><span>Feed Loops</span><b>${social}</b></div>
    </div>
    <div class="end-log">${log.length ? log.join('<br>') : 'Quiet day — no major events logged.'}</div>
    <div class="btn-row">
      <button class="btn btn-primary" onclick="location.reload()">↻ Play Again</button>
      <a class="btn btn-secondary" href="city.html?from=bedroom">⚡ Try Distraction City →</a>
    </div>`;
  $('screen-end').classList.remove('hidden');
}

/* ========== CANVAS TEXTURE UPDATERS ========== */
function drawPinboard() {
  pg.fillStyle = '#6f4b32'; pg.fillRect(0, 0, 512, 256);
  pg.strokeStyle = '#3b2416'; pg.lineWidth = 14; pg.strokeRect(0, 0, 512, 256);
  const cols = ['#ffcb5c', '#ff9ad0', '#7df9ff', '#8cffc1', '#ffd6a5'];
  T.forEach((t, i) => {
    const x = 28 + (i % 5) * 94, y = 26 + Math.floor(i / 5) * 108;
    pg.save(); pg.translate(x + 36, y + 36); pg.rotate(((i % 3) - 1) * 0.08);
    pg.fillStyle = done(t.id) ? '#4fffb0' : cols[i % cols.length];
    pg.fillRect(-34, -34, 68, 74);
    pg.fillStyle = '#1b142d'; pg.font = '700 13px sans-serif'; pg.textAlign = 'center';
    pg.fillText(done(t.id) ? 'DONE' : t.id.toUpperCase(), 0, 8);
    pg.fillStyle = '#e63946'; pg.beginPath(); pg.arc(0, -26, 5, 0, Math.PI * 2); pg.fill();
    pg.restore();
  });
  pinTex.needsUpdate = true;
}
drawPinboard();

function drawLaptop(now) {
  lg.fillStyle = '#0d1124'; lg.fillRect(0, 0, 512, 320);
  lg.fillStyle = '#1a2040'; lg.fillRect(0, 0, 512, 34);
  lg.fillStyle = '#36f1ff'; lg.font = '700 18px monospace';
  lg.fillText(act ? '▶ ' + act.label.toUpperCase() : 'FOCUS//OS  v2.0', 18, 24);
  // Live focus graph
  lg.strokeStyle = '#36f1ff'; lg.lineWidth = 3; lg.beginPath();
  for (let x = 24; x < 488; x += 12) {
    const y = 170 - Math.sin(x * 0.03 + now * 2.2) * (act ? 38 : 16) - st.focus * 0.5;
    x === 24 ? lg.moveTo(x, y) : lg.lineTo(x, y);
  }
  lg.stroke();
  lg.fillStyle = '#ffcb5c'; lg.fillRect(24, 248, (st.acad / 100) * 464, 18);
  lg.strokeStyle = 'rgba(255,255,255,.35)'; lg.lineWidth = 2; lg.strokeRect(24, 248, 464, 18);
  lg.fillStyle = '#e8f4ff'; lg.font = '600 16px monospace';
  lg.fillText(`FOCUS ${Math.round(st.focus)}%   ACAD ${Math.round(st.acad)}%`, 24, 294);
  laptopTex.needsUpdate = true;
}

function drawSky(now) {
  const day = Math.max(0, Math.min(1, (1180 - time) / 280));
  const sunset = Math.max(0, 1 - Math.abs(time - 1080) / 140);
  const gr = sg.createLinearGradient(0, 0, 0, 384);
  if (sunset > 0.25) {
    gr.addColorStop(0, '#2a1258'); gr.addColorStop(0.55, '#a83c82'); gr.addColorStop(1, '#ff9a62');
  } else if (day > 0.5) {
    gr.addColorStop(0, '#2856a8'); gr.addColorStop(0.7, '#64b8ff'); gr.addColorStop(1, '#ffd9c2');
  } else {
    gr.addColorStop(0, '#0f092c'); gr.addColorStop(0.65, '#3b1566'); gr.addColorStop(1, '#d14394');
  }
  sg.fillStyle = gr; sg.fillRect(0, 0, 512, 384);
  // Moon/sun orb
  sg.fillStyle = day > 0.45 ? '#fff3b8' : '#e6f6ff';
  sg.beginPath(); sg.arc(day > 0.45 ? 120 + (1 - day) * 240 : 390, 92, day > 0.45 ? 36 : 26, 0, Math.PI * 2); sg.fill();
  // Stars at night
  if (day < 0.6) {
    sg.fillStyle = `rgba(255,255,255,${(0.6 - day) * 1.4})`;
    for (let i = 0; i < 36; i++) sg.fillRect((i * 73) % 512, (i * 41) % 150, 2, 2);
  }
  // City silhouette
  cityBuildings.forEach(b => {
    sg.fillStyle = '#0c0820'; sg.fillRect(b.x, 384 - b.h, b.w, b.h);
    b.wins.forEach(([wx, wy, col], idx) => {
      if (day < 0.7 || idx % 3 === 0) {
        sg.fillStyle = col;
        sg.globalAlpha = 0.55 + Math.sin(now * 2 + idx) * 0.3;
        sg.fillRect(wx, wy, 4.5, 6.5);
      }
    });
  });
  sg.globalAlpha = 1;
  sg.fillStyle = '#ff48b0'; sg.font = '700 28px sans-serif';
  sg.fillText('STAY FOCUSED', 142, 62);
  skyTex.needsUpdate = true;
}

/* ========== INPUTS ========== */
function nearObj() {
  return OBJ.map(o => [o, Math.hypot(P.position.x - o[1], P.position.z - o[2])])
    .filter(a => a[1] < 1.38).sort((a, b) => a[1] - b[1])[0]?.[0];
}
function interact() {
  if (mode !== 'play' || ask) return;
  if ($('panel').style.display === 'block') return closeMenu();
  if (act) { act = null; say('Stopped. Progress saved.'); return; }
  const o = nearObj();
  if (o) { sfx.click(); o[4](); }
}

function beginPlay() {
  initAudio();
  mode = 'play';
  $('screen-title').classList.add('hidden');
  $('screen-controls').classList.add('hidden');
  $('screen-pause').classList.add('hidden');
  $('hud').style.display = 'flex';
  $('tasks').style.display = 'flex';
  $('toolbar').style.display = 'flex';
  $('tip-wrap').style.display = 'flex';
  $('pad').className = 'on';
  say('Good morning! Drink water or head to the Study Desk.');
}
function togglePause() {
  if (mode === 'play') { mode = 'pause'; $('screen-pause').classList.remove('hidden'); }
  else if (mode === 'pause') { mode = 'play'; $('screen-pause').classList.add('hidden'); }
}

$('btn-start').onclick = beginPlay;
$('btn-controls').onclick = () => { $('screen-title').classList.add('hidden'); $('screen-controls').classList.remove('hidden'); };
$('btn-ctrl-play').onclick = beginPlay;
$('btn-ctrl-back').onclick = () => { $('screen-controls').classList.add('hidden'); $('screen-title').classList.remove('hidden'); };
$('btn-pause').onclick = togglePause;
$('btn-resume').onclick = togglePause;
$('btn-restart').onclick = () => location.reload();
$('btn-snd').onclick = () => { sound = !sound; $('btn-snd').textContent = sound ? '🔊 SFX' : '🔇 Muted'; };
$('btn-lofi').onclick = toggleLofi;

addEventListener('keydown', e => {
  keys[e.code] = 1;
  if (mode === 'play') {
    if (e.code === 'KeyE' && !e.repeat) interact();
    if (e.code === 'KeyP' && !e.repeat) togglePause();
    if (e.code === 'KeyM' && !e.repeat) $('btn-snd').click();
    if (e.code === 'Escape') {
      if ($('panel').style.display === 'block') closeMenu();
      else togglePause();
    }
    const idx = parseInt(e.key, 10) - 1;
    if (idx >= 0 && idx < 4 && !e.repeat) {
      if (ask) {
        const btns = $('phone-alert').querySelectorAll('button');
        if (btns[idx]) btns[idx].click();
      } else if ($('panel').style.display === 'block') {
        const btns = $('panel').querySelectorAll('button');
        if (btns[idx]) btns[idx].click();
      }
    }
  } else if (mode === 'pause' && (e.code === 'Escape' || e.code === 'KeyP')) togglePause();
});
addEventListener('keyup', e => keys[e.code] = 0);
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

R.domElement.onpointerdown = e => drag = [e.clientX, e.clientY];
addEventListener('pointerup', () => drag = null);
addEventListener('pointermove', e => {
  if (!drag || mode !== 'play') return;
  yaw -= (e.clientX - drag[0]) * 0.0065;
  pitch = Math.max(0.18, Math.min(0.95, pitch + (e.clientY - drag[1]) * 0.004));
  drag = [e.clientX, e.clientY];
});
addEventListener('wheel', e => {
  if (mode !== 'play') return;
  camDist = Math.max(2.6, Math.min(6.4, camDist + e.deltaY * 0.003));
}, { passive: true });

for (const b of $('pad').querySelectorAll('[data-k]')) {
  b.onpointerdown = () => { keys[b.dataset.k] = 1; if (b.dataset.k === 'KeyE') interact(); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys[b.dataset.k] = 0;
}

/* ========== RENDER HUD ========== */
function updateHUD() {
  $('h-clock').textContent = clockText();
  const [phase, cls] = dayPhase();
  $('h-phase').textContent = phase;
  $('h-phase').className = 'phase-pill ' + cls;

  const meta = [
    ['focus', 'Focus', 'c-focus'],
    ['happy', 'Happiness', 'c-happy'],
    ['stress', 'Stress', 'c-stress'],
    ['energy', 'Energy', 'c-energy'],
    ['acad', 'Academic', 'c-acad']
  ];
  $('h-bars').innerHTML = meta.map(([k, lbl, c]) =>
    `<div class="stat-row ${c}"><div class="stat-label"><span>${lbl}</span><b>${Math.round(st[k])}</b></div><div class="bar"><i style="width:${st[k]}%"></i></div></div>`
  ).join('');

  const badges = [];
  if (time < silent) badges.push(`<span class="badge on">🔇 DND ${Math.ceil(silent - time)}m</span>`);
  if (streak >= 2) badges.push(`<span class="badge on">🔥 Streak ×${streak}</span>`);
  if (social > 0) badges.push(`<span class="badge warn">📱 Feed ×${social}</span>`);
  $('h-badges').innerHTML = badges.join('');

  const finishedCount = T.filter(t => done(t.id)).length;
  $('t-count').textContent = `${finishedCount}/10`;
  $('task-list').innerHTML = T.map(t => {
    const isDone = done(t.id), pct = Math.floor(t.p / t.need * 100);
    const isAct = act && act.id === t.id;
    return `<div class="task-item ${isDone ? 'done' : ''} ${isAct ? 'active' : ''}">
      <span>${isDone ? '✅' : t.icon}</span>
      <span class="t-name">${t.name}</span>
      <span class="t-pct">${pct}%</span>
      ${!isDone && pct > 0 ? `<div class="t-mini"><i style="width:${pct}%"></i></div>` : ''}
    </div>`;
  }).join('');

  cg.fillStyle = '#090918'; cg.fillRect(0, 0, 256, 128);
  cg.strokeStyle = '#36f1ff'; cg.lineWidth = 4; cg.strokeRect(4, 4, 248, 120);
  cg.fillStyle = '#5effff'; cg.font = '700 70px monospace'; cg.textAlign = 'center';
  cg.fillText(clockText(), 128, 88);
  clockTex.needsUpdate = true;

  // Screen vignette state
  const v = $('vignette');
  v.classList.toggle('stress', st.stress > 68);
  v.classList.toggle('focus-on', !!act && st.focus > 55);
  v.classList.toggle('sleepy', st.energy < 20);
}

/* ========== MAIN LOOP ========== */
let last = 0, hudT = 0, texT = 0, sparkT = 0;
function loop(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000);
  const now = ms / 1000;
  last = ms;

  const p = P.position;
  let moving = false, sprinting = false;

  if (mode === 'play') {
    if (!ask) time += dt * 1.45;
    apply({ energy: -dt * 0.14 });
    msgT -= dt;

    // Movement
    let ix = ((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0);
    let iz = ((keys.KeyS || keys.ArrowDown) ? 1 : 0) - ((keys.KeyW || keys.ArrowUp) ? 1 : 0);
    if ((ix || iz) && !ask) {
      closeMenu();
      act = null;
      moving = true;
      sprinting = !!(keys.ShiftLeft || keys.ShiftRight) && st.energy > 12;
      const spd = (sprinting ? 5.2 : 3.5) * dt / Math.hypot(ix, iz);
      const nx = p.x + (ix * Math.cos(yaw) + iz * Math.sin(yaw)) * spd;
      const nz = p.z + (iz * Math.cos(yaw) - ix * Math.sin(yaw)) * spd;
      P.rotation.y = Math.atan2(p.x - nx, p.z - nz);
      p.x = Math.max(-4.6, Math.min(2.95, nx));
      p.z = Math.max(-3.05, Math.min(4.45, nz));
      if (sprinting) apply({ energy: -dt * 1.6 });
    }

    // The glowing doorway leads from the bedroom into Distraction City.
    if (!ask && Math.hypot(p.x, p.z - 4.15) < 1.25) {
      location.href = 'city.html?from=bedroom';
      return;
    }

    // Active study task progression
    if (act && !ask) {
      P.rotation.y = 0;
      const spd = 0.48 + st.focus / 75;
      prog(act.id, dt * spd * (act.id === 'read' ? 0.42 : 1));
      time += dt * 2.1;
      apply({ energy: -dt * 0.85, stress: dt * 0.45, focus: dt * 0.55 });
      if ((sparkT -= dt) < 0) {
        sparkT = 0.18;
        spawnSpark(p.x + (Math.random() - 0.5) * 0.7, 1.85, p.z - 0.45, 0x36f1ff, 0.8, 1.0);
      }
      if (done(act.id) || st.energy <= 0) act = null;
    }

    // Phone alert countdown
    if (ask) {
      phoneTimer -= dt;
      const fill = $('pt-fill');
      if (fill) fill.style.width = Math.max(0, phoneTimer / 24 * 100) + '%';
      if (phoneTimer <= 0) {
        const lastOpt = ask.opts[ask.opts.length - 1];
        apply(lastOpt[2], lastOpt[3], 'Missed alert: ' + lastOpt[0]);
        $('phone-alert').style.display = 'none';
        ask = null;
      }
    }

    // Trigger scheduled phone events
    const nextEv = EVENTS[0];
    if (nextEv && time >= nextEv.at && !ask && $('panel').style.display !== 'block') {
      EVENTS.shift();
      if (time < silent && nextEv.sender !== 'Body Check-In') {
        log.push(clockText() + ' · 🔇 Silenced: ' + nextEv.sender);
        floatText('🔇 Alert blocked by DND', 'info');
      } else {
        showPhoneAlert(nextEv);
      }
    }

    if (time >= 1500) {
      apply({ stress: 22, energy: -22 });
      finish();
    }
  }

  // Ambient animations
  fanGrp.rotation.y += dt * 2.4;
  dust.rotation.y = Math.sin(now * 0.08) * 0.14;
  books.forEach(b => b.rotation.y = THREE.MathUtils.lerp(b.rotation.y, done('tidy') ? 0 : b.userData.baseRot, dt * 4));
  trophyOrb.rotation.y += dt * 1.4;
  trophyOrb.position.y = 3.34 + Math.sin(now * 2.5) * 0.05;
  trophyOrb.material.emissiveIntensity = 0.25 + (st.acad / 100) * 1.8;

  // Coffee steam
  if (Math.random() < dt * 1.4) spawnSpark(-1.38, 1.62, -3.75, 0xffffff, 0.35, 1.1);

  // Update particles
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.life -= dt;
    s.m.position.x += s.vx * dt;
    s.m.position.y += s.vy * dt;
    s.m.position.z += s.vz * dt;
    s.m.rotation.y += dt * 3;
    s.m.material.opacity = Math.max(0, s.life / s.max);
    if (s.life <= 0) { sc.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); sparks.splice(i, 1); }
  }

  // Phone pulse/vibrate when incoming alert
  if (ask) {
    phoneMat.emissive.setHex(0xff48b0);
    phoneMat.emissiveIntensity = 1.6 + Math.sin(now * 26) * 0.8;
    phoneMesh.position.x = phonePos.x + Math.sin(now * 60) * 0.02;
  } else if (time < silent) {
    phoneMat.emissive.setHex(0x36f1ff);
    phoneMat.emissiveIntensity = 0.35;
    phoneMesh.position.x = phonePos.x;
  } else {
    phoneMat.emissive.setHex(0x1b3a66);
    phoneMat.emissiveIntensity = 0.45 + Math.sin(now * 2) * 0.2;
    phoneMesh.position.x = phonePos.x;
  }

  // Character animation
  const sitting = !!act;
  body.position.y = sitting ? -0.26 : Math.abs(Math.sin(now * (sprinting ? 13 : 9))) * (moving ? 0.05 : 0) + Math.sin(now * 2.2) * 0.015;
  limbs.forEach((j, i) => {
    if (sitting) {
      j.rotation.x = i < 2 ? 1.45 : 1.12 + Math.sin(now * 14 + i) * 0.14;
    } else if (moving) {
      j.rotation.x = Math.sin(now * (sprinting ? 13 : 9) + (i === 1 || i === 2 ? Math.PI : 0)) * (sprinting ? 0.92 : 0.65);
    } else {
      j.rotation.x = THREE.MathUtils.lerp(j.rotation.x, 0, dt * 8);
    }
  });
  chairGrp.rotation.y = THREE.MathUtils.lerp(chairGrp.rotation.y, sitting ? 0 : Math.sin(now * 0.4) * 0.04, dt * 3);

  // Day/Night lighting progression
  const day = Math.max(0, Math.min(1, (1180 - time) / 280));
  sun.intensity = 0.18 + day * 0.72;
  hemi.intensity = 0.42 + day * 0.35;
  lampLight.intensity = 1.65 - day * 0.65;
  pinkLight.intensity = 1.15 - day * 0.35;
  cyanLight.intensity = 1.05 - day * 0.25;

  // Interactive beacon marker
  const o = mode === 'play' && !act && !ask ? nearObj() : null;
  if (o) {
    markerGrp.visible = true;
    markerGrp.position.set(o[1], 0, o[2]);
    markerRing.material.color.setHex(o[3]);
    markerDia.material.color.setHex(o[3]);
    markerDia.position.y = 2.25 + Math.sin(now * 4) * 0.12;
    markerDia.rotation.y += dt * 2.5;
    const scs = 0.92 + Math.sin(now * 4.5) * 0.08;
    markerRing.scale.set(scs, scs, 1);
  } else {
    markerGrp.visible = false;
  }

  // Tip bar
  if (mode === 'play') {
    if (act) {
      const pct = Math.round(get(act.id).p / get(act.id).need * 100);
      $('tip').innerHTML = `<kbd>E</kbd>Stop · <b>${act.label}</b> ${pct}%<div class="act-bar"><i style="width:${pct}%"></i></div>`;
    } else if (msgT > 0) {
      $('tip').innerHTML = msg;
    } else if (o) {
      $('tip').innerHTML = `<kbd>E</kbd>${o[0]}`;
    } else {
      $('tip').innerHTML = 'Explore your room · Head to the glowing marker';
    }
  }

  // Throttled UI & canvas updates
  if ((hudT -= dt) < 0) { hudT = 0.2; if (mode === 'play') updateHUD(); }
  if ((texT -= dt) < 0) { texT = 0.16; drawLaptop(now); drawSky(now); }

  // Camera
  if (mode === 'title') {
    const a = Math.sin(now * 0.18) * 0.72;
    cam.position.set(Math.sin(a) * 4.6, 3.15 + Math.sin(now * 0.3) * 0.18, 2.2 + Math.cos(a) * 2.2);
    cam.lookAt(-0.4, 1.55, -2.6);
  } else {
    const dist = act ? 3.2 : (innerWidth < innerHeight ? camDist + 1.0 : camDist);
    const cl = (v, m) => Math.max(-m, Math.min(m, v));
    const want = new V.Vector3(
      cl(p.x + Math.sin(yaw) * Math.cos(pitch) * dist, 5.5),
      cl(1.8 + Math.sin(pitch) * dist, 4.35),
      cl(p.z + Math.cos(yaw) * Math.cos(pitch) * dist, 4.65)
    );
    cam.position.lerp(want, Math.min(1, dt * 7.5));
    cam.lookAt(p.x - Math.sin(yaw) * 0.8, 1.45, p.z - Math.cos(yaw) * 0.8);
  }

  if (fx) fx.render(); else R.render(sc, cam);
  requestAnimationFrame(loop);
}

updateHUD();
drawLaptop(0);
drawSky(0);
requestAnimationFrame(loop);
})();
