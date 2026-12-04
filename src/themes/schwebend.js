// Land "Schwebende Inseln" (Fantasy): Zauberwiesen mit leuchtenden Blumen, Elfenwald mit türkisen und violetten
// Kronen, Riesenpilze, Turmdörfer mit spitzen Dächern und Wimpeln, Himmelsseen und leuchtende Kristallgipfel.
// Überall schweben kleine Felsinseln in der Luft, Lichtfunken tanzen.
import { pick, inHex, loc } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { rod, gh, footing, boulders, steam, adaptiveRim, nearType, shade, flowerPatches, lying } from './kit.js';
import { makeAmbient } from './ambient.js';

const GLOW = ['#7ff0e0', '#f0a0f0', '#ffe28a', '#a0c8ff'];
const CROWN = ['#3fb8a8', '#5a8ae0', '#8a6ad0', '#3fa0c8', '#6ac090'];
const BARK = '#5a4a6a', BARK_L = '#7a6a8a';
const CRYSTAL = ['#9a7aff', '#7ad8ff', '#ff8ae0', '#b89aff'];
const STONE = ['#8a86a0', '#7a7690', '#9a96b0'], STONE_D = '#5a5670';
const CAP = ['#e0503a', '#d06ac8', '#4ab0c0', '#e8a03a'];
const ROOFS = ['#5a4ab0', '#3f7ab8', '#a04ab0', '#3f9a8a'];
const WALL = ['#efe6f6', '#e6eef6', '#f2ecdc'];
const FLOWERS = ['#ff8ae0', '#7ff0e0', '#ffe28a', '#a0c8ff', '#ffffff'];
const LIT = '#ffe28a';
const ROAD = '#c8bce0', ROAD_EDGE = '#a89cc8';
const SKIN = '#f0d2c0';
const ROBES = ['#5a4ab0', '#3f9a8a', '#a04ab0', '#e0a03a', '#efe6f6'];
const LAKE = '#5ab8d8';

// ---------- kleine Bausteine ----------
const count = (c, base) => Math.max(1, Math.round(base * c.frac));
function spreadIn(c, n, minD, ok = () => true) {
  const pts = [];
  let tries = 0;
  while (pts.length < n && tries++ < 140) {
    const [x, z] = c.pt();
    if (!ok(x, z)) continue;
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > minD)) pts.push([x, z]);
  }
  return pts;
}
function placeSpread(rng, n, minD, rad, ok = () => true) {
  const pts = [];
  let tries = 0;
  while (pts.length < n && tries++ < 90) {
    const [x, z] = inHex(rng, rad);
    if (!ok(x, z)) continue;
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > minD)) pts.push([x, z]);
  }
  return pts;
}
const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};
const mid = (pts) => pts[Math.floor(pts.length / 2)];
const axis = (a, e) => -Math.atan2(e.z - a.z, e.x - a.x);

// Wesen in Kapuzenmantel; mage = Spitzhut und Stab
function person(b, x, y, z, rng, s = 1, color, mage = false) {
  const c = color || pick(rng, ROBES), ry = rng() * 6;
  b.add('cone8', c, x, y, z, 0.15 * s, 0.22 * s, 0.13 * s);
  b.add('sphere', SKIN, x, y + 0.24 * s, z, 0.058 * s);
  if (mage) {
    b.add('cone8', shade(c, 0.8), x, y + 0.27 * s, z, 0.14 * s, 0.2 * s, 0.14 * s);
    const st = loc(x, z, ry, 0.07 * s, 0);
    rod(b, '#6a4a2e', st.x, y, st.z, st.x, y + 0.34 * s, st.z, 0.01 * s);
    b.add('sphere', pick(rng, GLOW), st.x, y + 0.36 * s, st.z, 0.03 * s);
  } else b.add('dome', shade(c, 0.85), x, y + 0.24 * s, z, 0.075 * s, 0.07 * s, 0.075 * s);
}

// kleine schwebende Felsinsel: Grasdeckel, spitz zulaufender Felskegel nach unten, ab und zu ein Baum
function islet(b, x, y, z, s, rng, top = 'grass') {
  b.add('cone6', pick(rng, STONE), x, y - 0.01 * s, z, 0.34 * s, 0.32 * s, 0.3 * s, rng() * 6, Math.PI);
  b.add('cone6', STONE_D, x, y - 0.26 * s, z, 0.16 * s, 0.14 * s, 0.14 * s, rng() * 6, Math.PI);
  b.add('cyl16', top === 'grass' ? '#5aa070' : '#8a86a0', x, y - 0.02 * s, z, 0.34 * s, 0.03 * s, 0.3 * s);
  if (top === 'grass') { elfTree(b, x, y, z, 0.45 * s, rng); for (let k = 0; k < 4; k++) { const q = loc(x, z, k * 1.6, 0.1 * s, 0); glowFlower(b, q.x, y, q.z, 0.6 * s, rng); } }
  else crystal(b, x, y, z, 0.35 * s, rng);
}

// Elfenbaum: gewundener heller Stamm, mehrere leuchtend-farbige Kronenkugeln, hängende Lichter
function elfTree(b, x, y, z, s, rng) {
  const ry = rng() * 6, h = (0.5 + rng() * 0.2) * s;
  let px = x, pz = z, py = y;
  for (let i = 1; i <= 4; i++) {
    const t = i / 4, q = loc(x, z, ry + t * 2, 0.05 * s * Math.sin(t * 3), 0), ny = y + h * t;
    rod(b, i % 2 ? BARK : BARK_L, px, py, pz, q.x, ny, q.z, (0.05 - t * 0.015) * s, 'cyl8');
    px = q.x; pz = q.z; py = ny;
  }
  const C = pick(rng, CROWN);
  for (let k = 0; k < 4; k++) {
    const e = loc(px, pz, ry + k * 1.6, (0.1 + rng() * 0.05) * s, 0);
    b.add('puff', k % 2 ? C : shade(C, 1.12), e.x, py + (rng() - 0.3) * 0.12 * s, e.z, 0.26 * s, 0.2 * s, 0.24 * s, rng() * 6);
  }
  b.add('puff', shade(C, 1.2), px, py + 0.14 * s, pz, 0.22 * s, 0.18 * s, 0.2 * s, ry);
  for (let k = 0; k < 3; k++) { const e = loc(px, pz, ry + k * 2.1 + 0.5, 0.2 * s, 0); b.add('sphere', pick(rng, GLOW), e.x, py - 0.12 * s, e.z, 0.025 * s); }
}

// Riesenpilz: gebogener Stiel, gefleckter Hut, Lamellen
function mushroom(b, x, y, z, s, rng, cap = pick(rng, CAP)) {
  const lean = (rng() - 0.5) * 0.15, t = { x: x + lean * s, z: z };
  rod(b, '#efe6dc', x, y, z, t.x, y + 0.3 * s, t.z, 0.05 * s, 'cyl16');
  b.add('cyl16', '#e0d0c0', t.x, y + 0.28 * s, t.z, 0.26 * s, 0.02 * s, 0.26 * s);
  b.add('dome', cap, t.x, y + 0.29 * s, t.z, 0.3 * s, 0.17 * s, 0.3 * s);
  for (let k = 0; k < 5; k++) { const a = rng() * 6, r = 0.06 + rng() * 0.07; b.add('sphere', '#fff6ec', t.x + Math.cos(a) * r * s, y + (0.285 + 0.085 * Math.sqrt(1 - (r / 0.15) ** 2)) * s, t.z + Math.sin(a) * r * s, 0.025 * s, 0.012 * s, 0.025 * s); }
}

// Kristall: Bündel aus schlanken sechseckigen Spitzen
function crystal(b, x, y, z, s, rng, col = pick(rng, CRYSTAL)) {
  const n = 3 + Math.floor(rng() * 3);
  for (let k = 0; k < n; k++) {
    const a = rng() * 6, tilt = 0.1 + rng() * 0.35, h = (0.3 + rng() * 0.3) * s, w = (0.06 + rng() * 0.04) * s;
    const p = loc(x, z, a, 0.04 * s, 0);
    b.add('cyl6', col, p.x, y - 0.02, p.z, w, h, w, a, 0, tilt);
    const tip = loc(p.x, p.z, a, -Math.sin(tilt) * h, 0);
    b.add('cone6', shade(col, 1.2), tip.x, y - 0.02 + Math.cos(tilt) * h, tip.z, w, w * 1.6, w, a, 0, tilt);
  }
}

// Turmhaus: runder Turm mit spitzem Kegeldach, Wimpel, leuchtende Fenster
function tower(b, x, y, z, r, h, rng, o = {}) {
  const W = o.wall || pick(rng, WALL), R = o.roof || pick(rng, ROOFS);
  b.add('cyl16', STONE_D, x, y - 0.02, z, r * 2.1, 0.05, r * 2.1);
  b.add('cyl16', W, x, y, z, r * 2, h, r * 2);
  b.add('cyl16', shade(W, 0.85), x, y + h - 0.03, z, r * 2.15, 0.03, r * 2.15);
  const floors = Math.max(1, Math.round(h / 0.16));
  for (let f = 0; f < floors; f++) for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + f * 0.9, p = { x: x + Math.cos(a) * r * 1.01, z: z + Math.sin(a) * r * 1.01 };
    b.add('box', rng() < 0.6 ? LIT : '#4a4060', p.x, y + h * (f + 0.45) / floors, p.z, 0.035, 0.06, 0.012, -a + Math.PI / 2);
  }
  { const a = rng() * 6, p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; b.add('box', '#5a3d2b', p.x, y, p.z, 0.06, 0.11, 0.012, -a + Math.PI / 2); }
  const rh = o.rh || r * 3.2;
  b.add('cone8', R, x, y + h - 0.01, z, r * 2.6, rh, r * 2.6);
  rod(b, '#d8b25a', x, y + h + rh - 0.02, z, x, y + h + rh + 0.12, z, 0.006);
  b.add('box', pick(rng, ['#e0503a', '#ffe28a', '#7ff0e0', '#f0a0f0']), x + 0.04, y + h + rh + 0.09, z, 0.08, 0.04, 0.004, rng() * 6);
}

// leuchtende Zauberblume
function glowFlower(b, x, y, z, s, rng) {
  rod(b, '#4a8a5a', x, y, z, x, y + 0.1 * s, z, 0.006);
  b.add('sphere', pick(rng, FLOWERS), x, y + 0.11 * s, z, 0.03 * s, 0.025 * s, 0.03 * s);
}
function lantern(b, x, y, z, s = 1) {
  rod(b, '#4a4060', x, y, z, x, y + 0.3 * s, z, 0.012 * s);
  b.add('box', '#4a4060', x + 0.04 * s, y + 0.3 * s, z, 0.08 * s, 0.01, 0.01);
  rod(b, '#4a4060', x + 0.075 * s, y + 0.3 * s, z, x + 0.075 * s, y + 0.27 * s, z, 0.006 * s); b.add('sphere', LIT, x + 0.075 * s, y + 0.255 * s, z, 0.035 * s);
}
// Luftschiff: Ballon, Gondel, Propeller, Segel
function airship(b, x, y, z, ry, s = 1, rng) {
  b.add('sphere', pick(rng, ['#e0a03a', '#a04ab0', '#3f9a8a', '#e0503a']), x, y + 0.22 * s, z, 0.24 * s, 0.2 * s, 0.6 * s, ry);
  for (const k of [-1, 1]) { const p = loc(x, z, ry, 0, k * 0.18 * s); rod(b, '#5a3d2b', p.x, y + 0.04 * s, p.z, p.x, y + 0.15 * s, p.z, 0.006); }
  b.add('box', '#6a4a2e', x, y - 0.02 * s, z, 0.12 * s, 0.07 * s, 0.34 * s, ry);
  const t = loc(x, z, ry, 0, -0.27 * s);
  b.add('box', '#efe6dc', t.x, y + 0.13 * s, t.z, 0.01, 0.18 * s, 0.1 * s, ry);
  b.add('box', '#efe6dc', t.x, y + 0.22 * s, t.z, 0.2 * s, 0.01, 0.1 * s, ry);
  const pr = loc(x, z, ry, 0, -0.175 * s);
  b.add('box', '#8a8a86', pr.x, y, pr.z, 0.14 * s, 0.02 * s, 0.01, ry);
}

// ---------- Deko pro Feldart ----------
function decoGlade(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 10 + 8 * c.grow); i++) { const [x, z] = c.pt(); glowFlower(b, x, top, z, 0.8 + rng() * 0.6, rng); }
  if (c.grow > 0.3 && c.frac >= 0.5) flowerPatches(b, c, Math.round(2 + 4 * c.grow), FLOWERS, { stem: '#4a8a5a', size: 0.9 });
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); elfTree(b, x, top, z, 0.7 + rng() * 0.2, rng); }
  if (rng() < 0.4) { const [x, z] = c.pt(); mushroom(b, x, top, z, 0.35, rng); }
  if (c.level === 6) {
    // Feenring aus kleinen Pilzen mit Lichtern
    const [x, z] = c.pt();
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; mushroom(b, x + Math.cos(a) * 0.16, top, z + Math.sin(a) * 0.16, 0.18, rng, '#e0503a'); }
    b.add('sphere', pick(rng, GLOW), x, top + 0.2, z, 0.04);
  }
  if (c.frac === 1 && rng() < 0.15) islet(b, (rng() - 0.5) * 0.5, top + 0.9 + rng() * 0.4, (rng() - 0.5) * 0.5, 1.1 + rng() * 0.3, rng);
}

function decoElder(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.5 * c.grow;
  const n = c.level === 6 ? 6 : count(c, c.level >= 3 ? 5 : 4);
  for (const [x, z] of spreadIn(c, n, 0.28 * (0.9 + 0.2 * c.grow))) {
    if (rng() < nearType(c, x, z, ['mushroom']) * 0.6) mushroom(b, x, top, z, 0.6, rng);
    else elfTree(b, x, top, z, (0.85 + rng() * 0.35) * g, rng);
  }
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); if (rng() < 0.6) glowFlower(b, x, top, z, 0.7, rng); else b.add('puff', pick(rng, ['#3f8a7a', '#4a7a9a', '#5a6aa0']), x, top, z, 0.12, 0.06, 0.1, rng() * 6); }
  if (c.level === 6 && rng() < 0.7) { const [x, z] = c.pt(); lantern(b, x, top, z, 1); }
}

function decoMushroom(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.6 * c.grow;
  const n = c.level === 6 ? 5 : count(c, c.level >= 3 ? 4 : 3);
  const cap = pick(rng, CAP);
  for (const [x, z] of spreadIn(c, n, 0.34 * (0.9 + 0.2 * c.grow))) mushroom(b, x, top, z, (0.6 + rng() * 0.6) * g, rng, rng() < 0.6 ? cap : pick(rng, CAP));
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); mushroom(b, x, top, z, 0.12 + rng() * 0.1, rng); }
  if (c.level === 6) {
    // Pilzhaus mit Tür und Fenster
    const [x, z] = c.pt(), ry = rng() * 6;
    b.add('cyl16', '#efe6dc', x, top, z, 0.22, 0.2, 0.22);
    b.add('dome', pick(rng, CAP), x, top + 0.19, z, 0.42, 0.24, 0.42);
    const d = loc(x, z, ry, 0, 0.112); b.add('box', '#5a3d2b', d.x, top, d.z, 0.06, 0.1, 0.01, ry);
    const w = loc(x, z, ry + 1, 0, 0.112); b.add('sphere', LIT, w.x, top + 0.12, w.z, 0.025, 0.025, 0.01);
  }
}

// Turmdorf: Wege zu Nachbardörfern, Türme an den Wegen, Lichterketten
function decoTowers(b, c) {
  const { rng, top } = c;
  const own = c.idxs;
  let hx = 0, hz = 0;
  if (c.frac < 1) {
    for (const i of own) { const a = edgeAngle(i); hx += Math.cos(a); hz += Math.sin(a); }
    const l = Math.hypot(hx, hz) || 1;
    hx = (hx / l) * 0.42; hz = (hz / l) * 0.42;
  }
  const need = c.frac >= 1 ? 2 : 1;
  let exits = own.filter((i) => c.nbSides[i] === 'towers');
  if (exits.length < need) exits = exits.concat(own.filter((i) => !exits.includes(i)).slice(0, need - exits.length));
  const roads = [];
  const rw = 0.1 + 0.04 * c.grow;
  for (const i of exits) {
    const a = edgeAngle(i), ex = Math.cos(a) * 0.866, ez = Math.sin(a) * 0.866;
    const len = Math.hypot(ex - hx, ez - hz), ang = -Math.atan2(ez - hz, ex - hx);
    b.add('box', ROAD_EDGE, (hx + ex) / 2, top - 0.004, (hz + ez) / 2, len, 0.014, rw + 0.05, ang);
    b.add('box', ROAD, (hx + ex) / 2, top, (hz + ez) / 2, len, 0.014, rw, ang);
    roads.push([hx, hz, ex, ez]);
  }
  b.add('cyl16', ROAD, hx, top, hz, rw + 0.1, 0.014, rw + 0.1);
  const nearRoad = (x, z) => roads.reduce((m, r) => Math.min(m, segDist(x, z, ...r)), Math.hypot(x - hx, z - hz));
  if (c.level === 6) { b.add('cyl16', '#9a96b0', hx, top, hz, 0.12, 0.1, 0.12); b.add('sphere', pick(rng, GLOW), hx, top + 0.12, hz, 0.05); }
  const g = c.grow;
  const n = c.level === 6 ? 4 : count(c, 3 + rng() + g);
  const pts = spreadIn(c, n, 0.26 + 0.14 * g, (x, z) => { const d = nearRoad(x, z); return d > rw / 2 + 0.12 + 0.1 * g && d < 0.5 + 0.1 * g; });
  for (const [x, z] of pts) {
    const r = (0.08 + rng() * 0.03) * (1 + 0.5 * g);
    const h = (0.2 + rng() * 0.12) * (1 + 3 * g * g * (0.55 + rng() * 0.45));
    tower(b, x, top, z, r, h, rng);
    if (rng() < 0.4) { const p = loc(x, z, rng() * 6, r * 1.6, 0); tower(b, p.x, top, p.z, r * 0.6, h * 0.6, rng); }
  }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); if (nearRoad(x, z) > 0.15) elfTree(b, x, top, z, 0.55, rng); }
  for (let i = 0; i < 2; i++) { const [x, z] = c.pt(); if (nearRoad(x, z) < 0.12) (rng() < 0.5 ? lantern(b, x, top, z, 0.8) : person(b, x, top, z, rng, 0.7, null, rng() < 0.4)); }
}

function decoSkylake(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    const [x, z] = c.pt();
    if (rng() < 0.5) { for (let k = 0; k < 3; k++) b.add('sphere', pick(rng, GLOW), x + (rng() - 0.5) * 0.3, top + 0.2 + rng() * 0.4, z + (rng() - 0.5) * 0.3, 0.05 + rng() * 0.04); }
    else islet(b, x, top + 0.6 + rng() * 0.3, z, 1.1, rng);
    return;
  }
  for (let i = 0; i < count(c, 3); i++) {
    const [x, z] = c.pt();
    b.add('cyl16', pick(rng, ['#3f8a7a', '#4a9a8a']), x, top + 0.004, z, 0.1, 0.004, 0.1);
    if (rng() < 0.5) b.add('sphere', pick(rng, GLOW), x, top + 0.02, z, 0.035, 0.03, 0.035);
  }
  if (c.frac >= 0.5 && rng() < 0.25) { const [x, z] = c.pt(); crystal(b, x, top - 0.06, z, 0.4, rng); }
}

// Kristallgipfel: das Relief ist das Gebirge. Hier Kristallbündel, Elfenbäume am Fuß neben Wald, Funken.
function decoCrystal(b, c) {
  const { rng } = c;
  for (let i = 0; i < count(c, 8); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.s > 0.05) continue;
    const fo = nearType(c, x, z, ['elder', 'glade', 'mushroom']);
    if (g.e < 0.8 + 0.5 * fo && rng() < 0.3 + 0.4 * fo) { if (rng() < nearType(c, x, z, ['mushroom'])) mushroom(b, x, g.h - 0.02, z, 0.5, rng); else elfTree(b, x, g.h - 0.02, z, 0.6, rng); }
    else if (rng() < 0.6) crystal(b, x, g.h, z, 0.5 + rng() * 0.6 + g.e * 0.15, rng);
    else { const s = 0.07 + rng() * 0.1; b.add('boulder', pick(rng, STONE), x, g.h - 0.02, z, s, s * 0.7, s, rng() * 6); }
  }
  if (c.frac === 1 && rng() < 0.15) { const [x, z] = inHex(rng, 0.4), g = c.ground(x, z); islet(b, x, g.h + 0.8 + rng() * 0.3, z, 1.1, rng, 'rock'); }
}

const edgeDeco = {
  elder(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.5) return;
    const g = ctx.ground(x, z);
    if (g.s > 0.05 || g.e > 0.05) return;
    elfTree(b, x, g.h, z, ((big ? 0.85 : 0.7) + rng() * 0.2) * (1 + 0.3 * ctx.grow), rng);
  },
};

// ---------- Speziallandschaften ----------
const PATH = { color: '#b8acd8', det: [0, 0.4, 0.2, 0] };
const pathPads = (path, r, paint) => path.slice(1).map(([x, z], i) => ({ ax: path[i][0], az: path[i][1], bx: x, bz: z, r, fall: 0.05, flat: false, paint: paint.color, det: paint.det }));
// schwebende Steinstufen zwischen zwei Punkten
function floatingSteps(b, a, e, n, rng) {
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t, y = a.y + (e.y - a.y) * t;
    b.add('box', pick(rng, STONE), x, y, z, 0.14, 0.035, 0.12, axis(a, e));
    b.add('cone4', STONE_D, x, y + 0.005, z, 0.13, 0.08, 0.12, axis(a, e) + Math.PI / 4, Math.PI);
  }
}

// --- Zauberwiese ---
function buildFairyRing(b, pts, rng, ctx) {
  // großer Feenring: Kreis aus Pilzen und Steinen, in der Mitte ein Lichtbrunnen, tanzende Feen (Lichter mit Flügeln)
  const m = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, z: (pts[0].z + pts[1].z + pts[2].z) / 3 }, my = gh(ctx, m.x, m.z);
  for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2, x = m.x + Math.cos(a) * 0.7, z = m.z + Math.sin(a) * 0.62; mushroom(b, x, gh(ctx, x, z), z, 0.3 + (k % 3) * 0.06, rng, '#e0503a'); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.25, x = m.x + Math.cos(a) * 0.95, z = m.z + Math.sin(a) * 0.85, y = gh(ctx, x, z); b.add('box', pick(rng, STONE), x, y, z, 0.1, 0.36, 0.08, -a); b.add('sphere', pick(rng, GLOW), x, y + 0.4, z, 0.03); }
  b.add('cyl16', '#9a96b0', m.x, my, m.z, 0.36, 0.08, 0.36);
  b.add('cyl16', '#7ff0e0', m.x, my + 0.081, m.z, 0.3, 0.004, 0.3);
  steam(b, m.x, my + 0.08, m.z, rng, 3, 0.4, '#bff8f0');
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, x = m.x + Math.cos(a) * 0.4, z = m.z + Math.sin(a) * 0.35, y = my + 0.3 + Math.sin(k * 1.7) * 0.12;
    b.add('sphere', pick(rng, GLOW), x, y, z, 0.03);
    for (const s of [-1, 1]) b.add('box', '#ffffff', x + s * 0.03, y + 0.01, z, 0.04, 0.004, 0.025, -a, 0, s * 0.4);
  }
  for (const p of pts) for (let i = 0; i < 16; i++) { const [x, z] = inHex(rng, 0.62); glowFlower(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.0, rng); }
}

function buildFloatingGardens(b, pts, rng, ctx) {
  // schwebende Gärten: drei Felsinseln mit Beeten und Bäumen übereinander, Stufen aus schwebenden Steinen
  const isl = pts.map((p, i) => ({ x: p.x, z: p.z, y: gh(ctx, p.x, p.z) + 0.45 + i * 0.35 }));
  isl.forEach((p, i) => {
    const s = 1.4 - i * 0.15;
    b.add('cone6', pick(rng, STONE), p.x, p.y - 0.02, p.z, 0.8 * s, 0.5 * s, 0.7 * s, rng() * 6, Math.PI);
    b.add('cone6', STONE_D, p.x, p.y - 0.4 * s, p.z, 0.36 * s, 0.3 * s, 0.32 * s, rng() * 6, Math.PI);
    b.add('cyl16', '#5aa070', p.x, p.y - 0.03, p.z, 0.8 * s, 0.04, 0.7 * s);
    for (let k = 0; k < 10; k++) { const [x, z] = inHex(rng, 0.28 * s); glowFlower(b, p.x + x, p.y, p.z + z, 1, rng); }
    elfTree(b, p.x + 0.12, p.y, p.z - 0.08, 0.7, rng);
    // Wasser rinnt von der Kante
    const ed = loc(p.x, p.z, i * 2, 0.36 * s, 0);
    b.add('box', '#bfe8f8', ed.x, p.y - 0.62, ed.z, 0.04, 0.6, 0.02, i * 2);
  });
  for (let i = 0; i < isl.length - 1; i++) floatingSteps(b, isl[i], isl[i + 1], 6, rng);
  { const a = { x: pts[0].x - 0.6, z: pts[0].z, y: gh(ctx, pts[0].x - 0.6, pts[0].z) + 0.05 }; floatingSteps(b, a, isl[0], 4, rng); }
  for (let i = 0; i < 3; i++) person(b, isl[i].x - 0.1, isl[i].y, isl[i].z + 0.1, rng, 0.6, null, i === 2);
}

// --- Elfenwald ---
function buildWorldTree(b, pts, rng, ctx) {
  // Weltenbaum: gewaltiger Stamm mit Wurzeln über das ganze Gebiet, Krone mit Lichtern, Treppe hinauf, Baumhaus
  const y = gh(ctx, 0, 0), H = 1.9;
  rod(b, BARK, 0, y, 0, 0, y + H, 0, 0.42, 'cyl16');
  for (let k = 0; k < 8; k++) {
    const a = k * 0.785 + 0.2, r1 = loc(0, 0, a, 0.14, 0), r2 = loc(0, 0, a, 0.9 + rng() * 0.3, 0);
    rod(b, BARK, r1.x, y + 0.4, r1.z, r2.x, gh(ctx, r2.x, r2.z) + 0.02, r2.z, 0.08);
  }
  for (let k = 0; k < 6; k++) { const a = k * 1.05, e = loc(0, 0, a, 0.7, 0); rod(b, BARK_L, 0, y + H * 0.85, 0, e.x, y + H + 0.3, e.z, 0.07); }
  for (let k = 0; k < 10; k++) { const a = k * 0.63 + rng() * 0.3, e = loc(0, 0, a, 0.35 + rng() * 0.5, 0); b.add('puff', pick(rng, CROWN), e.x, y + H + 0.25 + rng() * 0.4, e.z, 0.7, 0.42, 0.66, rng() * 6); }
  for (let k = 0; k < 18; k++) { const a = rng() * 6, e = loc(0, 0, a, 0.5 + rng() * 0.5, 0); b.add('sphere', pick(rng, GLOW), e.x, y + H + rng() * 0.2 - 0.05, e.z, 0.035); }
  // Wendeltreppe um den Stamm
  for (let k = 0; k < 22; k++) { const a = k * 0.5, r = 0.27, yy = y + 0.05 + k * 0.075; b.add('box', '#8a6a4a', Math.cos(a) * r, yy, Math.sin(a) * r, 0.16, 0.02, 0.07, -a); }
  // Baumhaus auf halber Höhe
  { const a = 1.2, p = loc(0, 0, a, 0.42, 0); b.add('cyl16', '#8a6a4a', p.x, y + 1.15, p.z, 0.4, 0.03, 0.4); tower(b, p.x, y + 1.18, p.z, 0.12, 0.18, rng, { roof: '#3f9a8a' }); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.6, (x, z) => Math.hypot(p.x + x, p.z + z) > 1.2)) elfTree(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.85, rng);
  for (let i = 0; i < 4; i++) { const a = rng() * 6; person(b, Math.cos(a) * 0.75, gh(ctx, Math.cos(a) * 0.75, Math.sin(a) * 0.75), Math.sin(a) * 0.75, rng, 0.65, null, i === 0); }
}

function buildCanopyBridges(b, pts, rng, ctx) {
  // Elfenbrücken: Baumriesen mit runden Plattformen, geschwungene Hängebrücken mit Laternen dazwischen
  const tops = [];
  for (const p of pts) {
    const y = gh(ctx, p.x, p.z), h = 0.75 + rng() * 0.15, H = h + 0.75, C = pick(rng, CROWN);
    rod(b, BARK, p.x, y, p.z, p.x, y + H, p.z, 0.16, 'cyl16');
    for (let k = 0; k < 4; k++) { const r2 = loc(p.x, p.z, k * 1.57 + 0.4, 0.3, 0); rod(b, BARK, p.x, y + 0.2, p.z, r2.x, gh(ctx, r2.x, r2.z), r2.z, 0.05); }
    for (let k = 0; k < 5; k++) { const e2 = loc(p.x, p.z, k * 1.26, 0.18, 0); b.add('puff', k % 2 ? C : shade(C, 1.12), e2.x, y + H - 0.05 + rng() * 0.12, e2.z, 0.5, 0.36, 0.48, rng() * 6); }
    b.add('puff', shade(C, 1.2), p.x, y + H + 0.18, p.z, 0.44, 0.32, 0.42);
    b.add('cyl16', '#8a6a4a', p.x, y + h, p.z, 0.56, 0.03, 0.56);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.add('sphere', pick(rng, GLOW), p.x + Math.cos(a) * 0.28, y + h + 0.08, p.z + Math.sin(a) * 0.28, 0.02); }
    tops.push({ x: p.x, y: y + h + 0.02, z: p.z });
    person(b, p.x + 0.12, y + h + 0.03, p.z, rng, 0.55, null, rng() < 0.3);
  }
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i], e = tops[i + 1], n = 16, ang = axis(a, e);
    const BP = (t) => ({ x: a.x + (e.x - a.x) * t, z: a.z + (e.z - a.z) * t, y: a.y + (e.y - a.y) * t - Math.sin(t * Math.PI) * 0.1 });
    for (let k = 0; k < n; k++) for (const sd of [-1, 1]) for (const hh of [0.01, 0.12]) {
      const p0 = BP(k / n), p1 = BP((k + 1) / n), q0 = loc(p0.x, p0.z, ang, 0, sd * 0.08), q1 = loc(p1.x, p1.z, ang, 0, sd * 0.08);
      rod(b, '#8a6a4a', q0.x, p0.y + hh, q0.z, q1.x, p1.y + hh, q1.z, 0.008);
    }
    for (let k = 1; k < n; k++) {
      const t = k / n, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t, yy = a.y + (e.y - a.y) * t - Math.sin(t * Math.PI) * 0.1;
      b.add('box', '#b89a6a', x, yy, z, 0.06, 0.012, 0.16, ang);
      if (k % 4 === 0) for (const s of [-1, 1]) { const q = loc(x, z, ang, 0, s * 0.08); rod(b, '#8a6a4a', q.x, yy, q.z, q.x, yy + 0.12, q.z, 0.006); b.add('sphere', LIT, q.x, yy + 0.13, q.z, 0.018); }
    }
  }
  for (const p of pts) for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.6); glowFlower(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1, rng); }
}

// --- Pilzhain ---
function buildMushroomVillage(b, pts, rng, ctx) {
  // Pilzdorf: Häuser in großen Pilzen mit Türen und Fenstern, Wäscheleinen, Wichtel
  const m = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, z: (pts[0].z + pts[1].z + pts[2].z) / 3 };
  const homes = [];
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.42, 0.5)) homes.push({ x: p.x + x, z: p.z + z });
  for (const h of homes) {
    const y = gh(ctx, h.x, h.z), s = 1 + rng() * 0.5, ry = axis(h, m) - Math.PI / 2;
    b.add('cyl16', '#efe6dc', h.x, y, h.z, 0.26 * s, 0.24 * s, 0.26 * s);
    b.add('dome', pick(rng, CAP), h.x, y + 0.23 * s, h.z, 0.56 * s, 0.32 * s, 0.56 * s);
    for (let k = 0; k < 6; k++) { const a = rng() * 6, r = rng() * 0.2 * s; b.add('sphere', '#fff6ec', h.x + Math.cos(a) * r, y + 0.225 * s + 0.16 * s * Math.sqrt(1 - (r / (0.28 * s)) ** 2), h.z + Math.sin(a) * r, 0.03 * s, 0.015, 0.03 * s); }
    const d = loc(h.x, h.z, ry, 0, 0.13 * s); b.add('box', '#5a3d2b', d.x, y, d.z, 0.07 * s, 0.13 * s, 0.01, ry);
    const w = loc(h.x, h.z, ry + 0.9, 0, 0.13 * s); b.add('sphere', LIT, w.x, y + 0.15 * s, w.z, 0.03 * s, 0.03 * s, 0.01);
    const ch = loc(h.x, h.z, ry + 2, 0.15 * s, 0); b.add('cyl8', '#8a7a6a', ch.x, y + 0.3 * s, ch.z, 0.04, 0.2 * s, 0.04); steam(b, ch.x, y + 0.5 * s, ch.z, rng, 1, 0.2, '#e0dcf0');
  }
  for (let i = 0; i < homes.length - 1; i += 2) { const a = homes[i], e = homes[i + 1], ya = gh(ctx, a.x, a.z) + 0.25, ye = gh(ctx, e.x, e.z) + 0.25; rod(b, '#efe6dc', a.x, ya, a.z, e.x, ye, e.z, 0.003); for (let k = 1; k < 4; k++) { const t = k / 4; b.add('box', pick(rng, ROBES), a.x + (e.x - a.x) * t, ya + (ye - ya) * t - 0.04, a.z + (e.z - a.z) * t, 0.05, 0.07, 0.004, axis(a, e)); } }
  for (let i = 0; i < 5; i++) { const [x, z] = inHex(rng, 0.35); person(b, m.x + x, gh(ctx, m.x + x, m.z + z), m.z + z, rng, 0.45, pick(rng, ['#e0503a', '#3f7ab8', '#3f9a8a'])); }
  lantern(b, m.x, gh(ctx, m.x, m.z), m.z, 1.2);
}

function buildGlowGrove(b, pts, rng, ctx) {
  // Leuchtpilz-Hain: Gasse aus riesigen leuchtenden Pilzen, Glühwürmchen, Steinpfad, Teich mit Seerosen
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 1.2, mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2;
  const P = (t, o) => loc(mx, mz, ry, t, o);
  for (let i = 0; i < 16; i++) { const q = P(-L / 2 + (i + 0.5) * L / 16, Math.sin(i) * 0.04); b.add('cyl16', pick(rng, STONE), q.x, gh(ctx, q.x, q.z), q.z, 0.12, 0.02, 0.1); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const t = -L / 2 + 0.25 + i * (L - 0.5) / 5, q = P(t, s * (0.38 + rng() * 0.1)), y = gh(ctx, q.x, q.z);
    mushroom(b, q.x, y, q.z, 1.2 + rng() * 0.7, rng, pick(rng, ['#4ab0c0', '#7ff0e0', '#a0c8ff', '#d06ac8']));
    b.add('sphere', pick(rng, GLOW), q.x, y + 0.15, q.z, 0.05);
  }
  for (let i = 0; i < 30; i++) { const q = P((rng() - 0.5) * L, (rng() - 0.5) * 1.2); b.add('sphere', '#fff3a0', q.x, gh(ctx, q.x, q.z) + 0.2 + rng() * 0.6, q.z, 0.015); }
  const pd = mid(pts), py = gh(ctx, pd.x, pd.z), pq = loc(pd.x, pd.z, ry, 0, 0.55);
  b.add('cyl16', LAKE, pq.x, py + 0.008, pq.z, 0.5, 0.006, 0.36);
  for (let k = 0; k < 3; k++) b.add('cyl16', '#3f8a7a', pq.x + (k - 1) * 0.12, py + 0.012, pq.z, 0.08, 0.004, 0.08);
  for (let i = 0; i < 3; i++) { const q = P(-0.4 + i * 0.4, 0); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.6, null, i === 1); }
}

// --- Turmdorf ---
function buildAcademy(b, pts, rng, ctx) {
  // Magierakademie: hoher Hauptturm mit Sternwarte, vier Ecktürme, Mauer, Hof mit Zauberkreis, schwebende Bücher
  const ry = 0.3, y = footing(b, ctx, 0, 0, 0.6, 0.6, ry, STONE_D);
  tower(b, 0, y, 0, 0.26, 1.2, rng, { wall: '#efe6f6', roof: '#5a4ab0', rh: 0.7 });
  b.add('cyl16', '#d8b25a', 0, y + 1.0, 0, 0.6, 0.03, 0.6);
  { const t = loc(0, 0, ry, 0.2, 0); rod(b, '#d8b25a', t.x, y + 1.05, t.z, t.x + 0.2, y + 1.25, t.z, 0.03); }
  for (const p of pts) { const ty = footing(b, ctx, p.x * 0.9, p.z * 0.9, 0.3, 0.3, ry, STONE_D); tower(b, p.x * 0.9, ty, p.z * 0.9, 0.14, 0.55 + rng() * 0.2, rng); }
  for (let i = 0; i < 4; i++) {
    const p = pts[i], q = pts[(i + 1) % 4];
    if (Math.hypot(p.x - q.x, p.z - q.z) > 1.9) continue;
    const n = 6;
    for (let k = 1; k < n; k++) { const t = k / n, x = (p.x + (q.x - p.x) * t) * 0.9, z = (p.z + (q.z - p.z) * t) * 0.9, yy = gh(ctx, x, z); b.add('box', '#c8c0dc', x, yy, z, 0.2, 0.22, 0.08, axis(p, q)); }
  }
  // Zauberkreis im Hof
  const c = loc(0, 0, ry, 0, 0.55), cy = gh(ctx, c.x, c.z);
  b.add('torus', '#7ff0e0', c.x, cy, c.z, 0.7, 0.3, 0.7);
  b.add('torus', '#f0a0f0', c.x, cy, c.z, 0.45, 0.3, 0.45);
  for (let k = 0; k < 4; k++) person(b, c.x + Math.cos(k * 1.57) * 0.28, cy, c.z + Math.sin(k * 1.57) * 0.28, rng, 0.6, null, true);
  for (let k = 0; k < 6; k++) { const a = k * 1.05; b.add('box', pick(rng, ['#a04ab0', '#3f7ab8', '#e0503a']), c.x + Math.cos(a) * 0.15, cy + 0.4 + Math.sin(k * 2) * 0.08, c.z + Math.sin(a) * 0.15, 0.08, 0.02, 0.06, a, 0.3); }
}

function buildAirshipDock(b, pts, rng, ctx) {
  // Luftschiffhafen: hoher Ankerturm mit Stegen, festgemachte Luftschiffe, Lagerhaus, Kisten
  const m = mid(pts), ry = axis(pts[0], pts[pts.length - 1]), y = footing(b, ctx, m.x, m.z, 0.4, 0.4, ry, STONE_D);
  tower(b, m.x, y, m.z, 0.16, 0.9, rng, { roof: '#3f7ab8' });
  for (let k = 0; k < 3; k++) {
    const a = ry + k * 2.1, e = loc(m.x, m.z, a, 0.65, 0), s = loc(m.x, m.z, a, 0.17, 0);
    b.add('box', '#8a6a4a', (s.x + e.x) / 2, y + 0.72, (s.z + e.z) / 2, 0.5, 0.025, 0.1, a);
    const sh = loc(m.x, m.z, a, 0.65, 0.25);
    airship(b, sh.x, y + 0.6, sh.z, a + Math.PI / 2, 1.1, rng);
    rod(b, '#efe6dc', e.x, y + 0.73, e.z, sh.x, y + 0.82, sh.z, 0.004);
  }
  { const w = pts[0], wy = footing(b, ctx, w.x, w.z, 0.5, 0.34, ry, STONE_D); b.add('box', '#c8c0dc', w.x, wy, w.z, 0.5, 0.26, 0.34, ry); b.add('roof', '#5a4ab0', w.x, wy + 0.26, w.z, 0.4, 0.16, 0.6, ry); for (let i = 0; i < 4; i++) { const q = loc(w.x, w.z, ry, -0.2 + i * 0.13, 0.3); b.add('box', '#8a6a4a', q.x, gh(ctx, q.x, q.z), q.z, 0.08, 0.08, 0.08, rng()); } }
  { const f = pts[pts.length - 1]; airship(b, f.x, gh(ctx, f.x, f.z) + 1.3, f.z, ry + 0.8, 1.3, rng); }
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.4); person(b, m.x + x, gh(ctx, m.x + x, m.z + z), m.z + z, rng, 0.65); }
}

// --- Himmelssee ---
function buildMoonTemple(b, pts, rng) {
  // Mondtempel auf einer Insel im See: Säulenrund mit Kuppel, Mondsichel, Wasserlilien, schwebende Lichtkugeln
  const top = pts[0].top, s = pts[0];
  b.add('cone6', pick(rng, STONE), s.x, top - 0.02, s.z, 1.0, 0.62, 0.9, 0.3, Math.PI);
  b.add('cyl16', '#c8c0dc', s.x, top - 0.02, s.z, 0.9, 0.08, 0.9);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b.add('cyl8', '#efe6f6', s.x + Math.cos(a) * 0.32, top + 0.06, s.z + Math.sin(a) * 0.32, 0.06, 0.4, 0.06); }
  b.add('cyl16', '#efe6f6', s.x, top + 0.46, s.z, 0.78, 0.06, 0.78);
  b.add('dome', '#a0c8ff', s.x, top + 0.52, s.z, 0.7, 0.4, 0.7);
  rod(b, '#d8b25a', s.x, top + 0.7, s.z, s.x, top + 0.77, s.z, 0.02); b.add('torus', '#ffe28a', s.x, top + 0.87, s.z, 0.25, 1.2, 0.25, 0, Math.PI / 2);
  b.add('sphere', '#ffe28a', s.x, top + 0.2, s.z, 0.12);
  // Steg zum dritten Feld
  const u = pts[2], ang = axis(s, u);
  for (let i = 1; i < 9; i++) { const f = i / 9, x = s.x + (u.x - s.x) * f, z = s.z + (u.z - s.z) * f; b.add('box', '#c8c0dc', x, top + 0.04, z, 0.14, 0.025, 0.18, ang); if (i % 2) b.add('sphere', LIT, loc(x, z, ang, 0, 0.1).x, top + 0.12, loc(x, z, ang, 0, 0.1).z, 0.02); }
  for (const p of pts.slice(1)) for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.5); b.add('cyl16', '#3f8a7a', p.x + x, top + 0.004, p.z + z, 0.12, 0.004, 0.12); b.add('sphere', pick(rng, GLOW), p.x + x, top + 0.03, p.z + z, 0.04, 0.035, 0.04); }
  for (let i = 0; i < 6; i++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); b.add('sphere', pick(rng, GLOW), p.x + x, top + 0.4 + rng() * 0.6, p.z + z, 0.04 + rng() * 0.03); }
  person(b, s.x, top + 0.06, s.z + 0.15, rng, 0.6, '#efe6f6', true);
}

function buildSkyFalls(b, pts, rng) {
  // Himmelsfälle: Wasser stürzt von schwebenden Inseln in den See, Regenbogenbrücke aus Licht, Gischt
  const top = pts[0].top;
  const isl = [];
  for (const p of pts) {
    const y = top + 0.9 + rng() * 0.4;
    b.add('cone6', pick(rng, STONE), p.x, y - 0.02, p.z, 0.8, 0.5, 0.7, rng() * 6, Math.PI); b.add('cone6', STONE_D, p.x, y - 0.42, p.z, 0.36, 0.3, 0.32, rng() * 6, Math.PI);
    b.add('cyl16', '#5aa070', p.x, y - 0.03, p.z, 0.8, 0.04, 0.7);
    elfTree(b, p.x - 0.1, y, p.z + 0.05, 0.6, rng);
    // Wasserfall von der Kante
    const ed = loc(p.x, p.z, rng() * 6, 0.32, 0);
    b.add('box', '#d8f2fa', ed.x, top, ed.z, 0.1, y - top - 0.04, 0.05, rng() * 6);
    steam(b, ed.x, top, ed.z, rng, 2, 0.4, '#ffffff');
    isl.push({ x: p.x, y: y + 0.01, z: p.z });
  }
  // Regenbogenbrücke zwischen erster und letzter Insel
  const a = isl[0], e = isl[isl.length - 1], rb = ['#ff6a6a', '#ffb84a', '#ffe28a', '#7ae07a', '#7ab8ff', '#b88aff'];
  const N = 16, ang = axis(a, e), P = (t) => ({ x: a.x + (e.x - a.x) * t, z: a.z + (e.z - a.z) * t, y: a.y + (e.y - a.y) * t + Math.sin(t * Math.PI) * 0.3 });
  for (let k = 0; k < N; k++) {
    const p0 = P(k / N), p1 = P((k + 1) / N), h = Math.hypot(p1.x - p0.x, p1.z - p0.z), tilt = Math.atan2(p1.y - p0.y, h);
    const L = Math.hypot(h, p1.y - p0.y) + 0.01, mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2, my = (p0.y + p1.y) / 2;
    rb.forEach((c, i) => { const q = loc(mx, mz, ang, 0, -0.1 + i * 0.04); b.add('box', c, q.x, my - 0.006, q.z, L, 0.012, 0.041, ang, 0, tilt); });
  }
  for (let i = 0; i < 2; i++) { const t = 0.35 + i * 0.3; person(b, a.x + (e.x - a.x) * t, a.y + (e.y - a.y) * t + Math.sin(t * Math.PI) * 0.3, a.z + (e.z - a.z) * t, rng, 0.55); }
}

// --- Kristallgipfel ---
function buildCrystalCave(b, pts, rng, ctx) {
  // Kristallhöhle: Felsentor mit leuchtendem Eingang, riesige Kristalle, Zwerge mit Laternen und Lore auf Schienen
  const o = pts[0], ry = axis(pts[0], pts[1]);
  const y = gh(ctx, o.x, o.z);
  b.add('boulder', pick(rng, STONE), o.x, y - 0.1, o.z, 0.9, 0.7, 0.7, ry);
  b.add('arch', '#2a2440', loc(o.x, o.z, ry, 0, 0.3).x, y, loc(o.x, o.z, ry, 0, 0.3).z, 0.32, 0.36, 0.12, ry);
  b.add('arch', '#b89aff', loc(o.x, o.z, ry, 0, 0.27).x, y, loc(o.x, o.z, ry, 0, 0.27).z, 0.26, 0.3, 0.1, ry);
  for (let k = 0; k < 6; k++) { const a = ry + (k - 2.5) * 0.4, p = loc(o.x, o.z, a, 0.5, 0); crystal(b, p.x, gh(ctx, p.x, p.z), p.z, 1.4 + rng() * 0.8, rng); }
  // Schienen und Lore zum zweiten Feld
  const e = pts[1];
  for (let k = 0; k < 10; k++) { const t = k / 10, x = o.x + (e.x - o.x) * (0.25 + t * 0.7), z = o.z + (e.z - o.z) * (0.25 + t * 0.7); b.add('box', '#6a4a2e', x, gh(ctx, x, z), z, 0.04, 0.015, 0.16, axis(o, e)); }
  { const t = 0.6, x = o.x + (e.x - o.x) * t, z = o.z + (e.z - o.z) * t, yy = gh(ctx, x, z); b.add('box', '#5a5670', x, yy + 0.03, z, 0.2, 0.1, 0.14, axis(o, e)); crystal(b, x, yy + 0.12, z, 0.3, rng); }
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.4), p = pick(rng, pts.slice(1)); const X = p.x + x, Z = p.z + z; person(b, X, gh(ctx, X, Z), Z, rng, 0.5, '#e0503a'); lantern(b, X + 0.06, gh(ctx, X, Z), Z, 0.5); }
  for (const p of pts.slice(1)) boulders(b, ctx, rng, p.x, p.z, 0.6, 5, STONE, 0.16);
}

function buildDragonHoard(b, pts, rng, ctx) {
  // Drachenhort: schlafender Drache eingerollt auf einem Goldberg zwischen Kristallen, Ritter späht hinter einem Felsen
  const m = mid(pts), y = gh(ctx, m.x, m.z), ry = axis(pts[0], pts[2]);
  b.add('dome', '#e8c25a', m.x, y - 0.02, m.z, 1.0, 0.22, 0.9);
  for (let i = 0; i < 30; i++) { const [x, z] = inHex(rng, 0.45); b.add('cyl16', '#f2d26a', m.x + x, y - 0.03 + 0.11 * Math.sqrt(Math.max(0, 1 - (Math.hypot(x, z) / 0.5) ** 2)), m.z + z, 0.05, 0.01, 0.05, 0, rng() * 0.4, rng() * 0.4); }
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.35); b.add('box', '#6a4a2e', m.x + x, y - 0.04 + 0.11 * Math.sqrt(Math.max(0, 1 - (Math.hypot(x, z) / 0.5) ** 2)), m.z + z, 0.12, 0.08, 0.08, rng() * 6); }
  // Drache: eingerollter Körper aus Kugeln, Kopf auf den Pfoten, gefaltete Flügel, Rückenstacheln
  const D = '#3f8a6a', D2 = '#2f6a52';
  const body = [];
  for (let k = 0; k < 14; k++) { const a = ry + k * 0.42, r = 0.32 - k * 0.012; body.push({ x: m.x + Math.cos(a) * r, z: m.z + Math.sin(a) * r * 0.85, s: 0.22 - k * 0.011 }); }
  body.forEach((p, k) => { b.add('sphere', k % 2 ? D : D2, p.x, y + 0.1 + p.s * 0.4, p.z, p.s, p.s * 0.85, p.s); if (k % 2 === 0) b.add('cone4', '#e0c060', p.x, y + 0.1 + p.s * 0.78, p.z, 0.04, 0.07, 0.04); });
  const hd = body[0], hp = loc(hd.x, hd.z, ry - 1.2, 0.18, 0);
  b.add('box', D, hp.x, y + 0.13, hp.z, 0.2, 0.09, 0.12, ry - 1.2 + Math.PI / 2);
  for (const k of [-1, 1]) { const h = loc(hp.x, hp.z, ry - 1.2 + Math.PI / 2, -0.06, k * 0.04); b.add('cone4', '#e0d8c0', h.x, y + 0.2, h.z, 0.02, 0.08, 0.02, 0, 0.5 * k); }
  steam(b, loc(hp.x, hp.z, ry - 1.2 + Math.PI / 2, 0.14, 0).x, y + 0.16, loc(hp.x, hp.z, ry - 1.2 + Math.PI / 2, 0.14, 0).z, rng, 1, 0.2, '#d8dade');
  for (const k of [-1, 1]) { const w = loc(m.x, m.z, ry + k * 0.6, 0.12, 0); b.add('box', D2, w.x, y + 0.3, w.z, 0.4, 0.02, 0.26, ry + k * 0.6, 0, k * 0.5); }
  for (const p of [pts[0], pts[2]]) for (let k = 0; k < 3; k++) { const [x, z] = inHex(rng, 0.45), X = p.x + x, Z = p.z + z; crystal(b, X, gh(ctx, X, Z), Z, 1.2 + rng() * 0.6, rng); }
  { const k = pts[2], q = { x: k.x + 0.2, z: k.z - 0.2 }, qy = gh(ctx, q.x, q.z); b.add('boulder', pick(rng, STONE), q.x, qy, q.z, 0.3, 0.26, 0.24, 0.4); person(b, q.x + 0.18, qy, q.z + 0.05, rng, 0.65, '#9a9ab0'); }
}

// ---------- Speziallandschaften: Bauplan ----------
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });
const LANDMARKS = [
  L('fairyring', 'Feenring', TRI, 'glade', buildFairyRing),
  L('floatinggardens', 'Schwebende Gärten', LINE3, 'glade', buildFloatingGardens),
  L('worldtree', 'Weltenbaum', RHOMB, 'elder', buildWorldTree),
  L('canopybridges', 'Elfenbrücken', LINE3, 'elder', buildCanopyBridges),
  L('mushroomvillage', 'Pilzdorf', TRI, 'mushroom', buildMushroomVillage),
  L('glowgrove', 'Leuchtpilz-Hain', LINE3, 'mushroom', buildGlowGrove),
  L('academy', 'Magierakademie', RHOMB, 'towers', buildAcademy),
  L('airshipdock', 'Luftschiffhafen', BENT, 'towers', buildAirshipDock),
  L('moontemple', 'Mondtempel', TRI, 'skylake', buildMoonTemple),
  L('skyfalls', 'Himmelsfälle', LINE3, 'skylake', buildSkyFalls),
  L('crystalcave', 'Kristallhöhle', TRI, 'crystal', buildCrystalCave),
  L('dragonhoard', 'Drachenhort', BENT, 'crystal', buildDragonHoard),
];
const PADS = {
  crystalcave: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.5, e: 0.5, rel: 0.8, fall: 0.3 }, ...pathPads([[pts[0].x, pts[0].z], [pts[1].x, pts[1].z]], 0.05, PATH)],
  dragonhoard: (pts) => [{ x: mid(pts).x, z: mid(pts).z, r: 0.6, e: 0.3, rel: 0.5, fall: 0.35 }],
};
for (const d of LANDMARKS) if (PADS[d.id]) d.pads = PADS[d.id];

// ---------- einzigartige Felder ----------
function uniquePortal(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.5, 0.3, 0.3, STONE_D);
  b.add('box', '#9a96b0', 0, y, 0, 0.56, 0.06, 0.3, 0.3);
  const R = 0.3 + Math.PI / 2;
  lying(b, 'torus', '#c8c0dc', 0, y + 0.46, 0, 0.9, 0.16, R);
  lying(b, 'torus', '#b89aff', 0, y + 0.46, 0, 0.78, 0.1, R);
  lying(b, 'cyl16', '#7ff0e0', 0, y + 0.46, 0, 0.66, 0.02, R);
  for (let k = 0; k < 6; k++) { const a = k * 1.05, p = loc(0, 0, 0.3, Math.cos(a) * 0.48, 0); b.add('sphere', pick(rng, GLOW), p.x, y + 0.46 + Math.sin(a) * 0.48, p.z, 0.035); }
  for (const k of [-1, 1]) { const p = loc(0, 0, 0.3, k * 0.4, 0); crystal(b, p.x, gh(ctx, p.x, p.z), p.z, 0.8, rng); }
  person(b, 0.1, gh(ctx, 0.1, 0.38), 0.38, rng, 0.65, null, true);
}
function uniqueWishingWell(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', '#9a96b0', 0, y, 0, 0.34, 0.16, 0.34);
  b.add('cyl16', '#7ff0e0', 0, y + 0.161, 0, 0.26, 0.004, 0.26);
  for (const k of [-1, 1]) b.add('cyl6', '#6a4a2e', k * 0.15, y + 0.16, 0, 0.02, 0.26, 0.02);
  b.add('cone4', '#5a4ab0', 0, y + 0.42, 0, 0.5, 0.16, 0.3, Math.PI / 4);
  steam(b, 0, y + 0.17, 0, rng, 2, 0.3, '#bff8f0');
  for (let i = 0; i < 12; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.25) glowFlower(b, x, gh(ctx, x, z), z, 1.1, rng); }
  elfTree(b, -0.4, gh(ctx, -0.4, 0.3), 0.3, 0.8, rng);
}
function uniqueSkyCastle(b, rng, top, ctx) {
  // kleine Burg auf einer hoch schwebenden Felsinsel, Kette zum Boden
  const y = gh(ctx, 0, 0), fy = y + 1.1;
  b.add('cone6', pick(rng, STONE), 0, fy - 0.02, 0, 0.8, 0.6, 0.7, 0.4, Math.PI);
  b.add('cone6', STONE_D, 0, fy - 0.5, 0, 0.36, 0.3, 0.32, 0.8, Math.PI);
  b.add('cyl16', '#5aa070', 0, fy - 0.03, 0, 0.8, 0.04, 0.7);
  tower(b, 0, fy, 0, 0.13, 0.45, rng, { roof: '#5a4ab0' });
  for (const k of [-1, 1]) tower(b, k * 0.22, fy, 0.08, 0.07, 0.28, rng);
  for (let k = 0; k < 10; k++) { const t = k / 10; b.add('torus', '#6a6680', 0.12, y + t * (fy - y - 0.42), 0.05, 0.06, 0.6, 0.06, 0, (k % 2) * Math.PI / 2); }
  b.add('box', '#5a5670', 0.12, y, 0.05, 0.12, 0.08, 0.12);
  person(b, -0.3, gh(ctx, -0.3, 0.3), 0.3, rng, 0.65);
}
function uniqueOwlTree(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  elfTree(b, 0, y, 0, 2.0, rng);
  // Eule auf einem Ast
  const o = { x: 0.15, z: 0.12, y: y + 0.8 };
  b.add('sphere', '#8a7a6a', o.x, o.y, o.z, 0.07, 0.09, 0.07);
  for (const k of [-1, 1]) { b.add('sphere', '#ffe28a', o.x + k * 0.025, o.y + 0.035, o.z + 0.06, 0.02); b.add('cone4', '#8a7a6a', o.x + k * 0.03, o.y + 0.09, o.z, 0.02, 0.04, 0.02); }
  for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.3) glowFlower(b, x, gh(ctx, x, z), z, 1, rng); }
}
function uniqueGlowLotus(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', '#9a96b0', 0, y - 0.01, 0, 1.0, 0.03, 0.85);
  b.add('cyl16', LAKE, 0, y + 0.01, 0, 0.92, 0.006, 0.78);
  b.add('cyl16', '#3f8a7a', 0, y + 0.014, 0, 0.36, 0.006, 0.36);
  for (let k = 0; k < 10; k++) { const a = k * 0.628; b.add('box', '#f0a0f0', Math.cos(a) * 0.08, y + 0.06, Math.sin(a) * 0.08, 0.16, 0.012, 0.07, -a, 0, 0.6); }
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3; b.add('box', '#ffd0f8', Math.cos(a) * 0.05, y + 0.08, Math.sin(a) * 0.05, 0.1, 0.012, 0.05, -a, 0, 0.9); }
  b.add('sphere', '#ffe28a', 0, y + 0.08, 0, 0.05);
  for (let k = 0; k < 5; k++) b.add('sphere', pick(rng, GLOW), (rng() - 0.5) * 0.5, y + 0.3 + rng() * 0.5, (rng() - 0.5) * 0.5, 0.03);
}
function uniqueMushroomHouse(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  mushroom(b, 0, y, 0, 2.6, rng, '#e0503a');
  b.add('box', '#5a3d2b', 0, y, 0.13, 0.1, 0.18, 0.012);
  b.add('sphere', LIT, 0.1, y + 0.3, 0.12, 0.03, 0.03, 0.01);
  b.add('sphere', LIT, -0.1, y + 0.45, 0.12, 0.03, 0.03, 0.01);
  for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.4) mushroom(b, x, gh(ctx, x, z), z, 0.25, rng); }
  person(b, 0.3, gh(ctx, 0.3, 0.35), 0.35, rng, 0.5, '#3f7ab8');
}

// Rand einzigartiger Felder: passt sich der Landschaft der Nachbarn an
const RIM = (b) => ({
  crystal: (x, y, z, rng, s) => crystal(b, x, y, z, 0.35 * s, rng),
  elder: (x, y, z, rng, s) => glowFlower(b, x, y, z, s, rng),
  glade: (x, y, z, rng, s) => glowFlower(b, x, y, z, s, rng),
  mushroom: (x, y, z, rng, s) => mushroom(b, x, y, z, 0.18 * s, rng),
  towers: (x, y, z, rng, s) => { if (rng() < 0.5) lantern(b, x, y, z, 0.6 * s); },
  skylake: (x, y, z, rng, s, g) => { if (g.s < 0.5) b.add('sphere', pick(rng, GLOW), x, y + 0.03, z, 0.03 * s); },
});
const withRim = (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });

// Luft: leuchtende Funken in Türkis, Rosa und Gold steigen langsam auf
const magicAir = makeAmbient([
  { n: 90, W: 36, H: 2.0, size: 0.04, speed: [0.01, 0.05], sway: 0.6, opacity: 0.9, color: '#7ff0e0', glow: true, flutter: 1.0, y0: 0.1 },
  { n: 60, W: 36, H: 2.0, size: 0.035, speed: [0.01, 0.04], sway: 0.6, opacity: 0.85, color: '#f0a0f0', glow: true, flutter: 1.0, y0: 0.1 },
]);

export default {
  id: 'schwebend',
  name: 'Schwebende Inseln',
  blurb: 'Kristalle, Elfenwald, Luftschiffe',
  badge: ['#ddd6fe', '#7c3aed', '#3b0764'],
  glyph: 'crystal',
  ink: '#FFFFFF',
  background: '#b8b4ea',
  frontierColor: '#ffffff',
  slotColor: '#f2eaff',
  frameColor: '#9a8ac8',
  defaultType: 'glade',
  start: ['glade', 'elder', 'mushroom', 'towers', 'skylake', 'crystal', 'glade'],
  waterType: 'skylake',
  mountainType: 'crystal',
  relief: { low: '#5a8a7a', rock: '#7a76a0', dark: '#4a4670', snow: '#d8d0ff', wet: '#3a4a6a', flower: '#c88ad8', lush: '#3f9a8a' },
  // Kristallgipfel passen sich an: türkisgrün neben Elfenwald, rosa blühend neben Zauberwiesen und Pilzen
  affinity: { elder: 'green', glade: 'flower', mushroom: 'flower', skylake: 'wet' },
  shore: '#c8c0dc',
  terrains: {
    glade: { surface: 'grass', name: 'Zauberwiese', glyph: 'blossom', ink: '#FFF0FB', rough: 0.9, color: '#5aa070', side: '#5a5670', ui: '#d06ac8', weight: 20, deco: decoGlade },
    elder: { surface: 'moss', name: 'Elfenwald', glyph: 'pine', ink: '#E8FFFA', rough: 0.9, color: '#3f7a6a', side: '#4a4670', ui: '#3fa0a0', weight: 18, deco: decoElder },
    mushroom: { surface: 'moss', name: 'Pilzhain', glyph: 'shroom', ink: '#FFF0EC', rough: 0.9, color: '#5a7a5a', side: '#4a4670', ui: '#e0503a', weight: 16, deco: decoMushroom },
    towers: { surface: 'dirt', name: 'Turmdorf', glyph: 'house', ink: '#F4F0FF', rough: 0.88, color: '#a8a0c0', side: '#7a7690', ui: '#5a4ab0', weight: 16, deco: decoTowers },
    skylake: { surface: 'sand', name: 'Himmelssee', glyph: 'wave', ink: '#E0FAFF', rough: 0.1, color: LAKE, side: '#3a7aa0', ui: '#3fb0d8', height: 0.14, weight: 16, deco: decoSkylake },
    crystal: { surface: 'rock', name: 'Kristallgipfel', glyph: 'crystal', ink: '#F4F0FF', rough: 0.8, color: '#7a76a0', side: '#5a5670', ui: '#8a6ad0', weight: 12, deco: decoCrystal },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { glade: 'Feenland', elder: 'Ewiger Wald', mushroom: 'Pilzreich', towers: 'Turmstadt', skylake: 'Himmelsmeer', crystal: 'Kristallkamm' },
  uniqueBase: { color: '#a8a0c0', side: '#5a5670' },
  uniques: [
    { id: 'portal', name: 'Portal', likes: 'crystal', mult: 3, build: uniquePortal, pad: 0.55 },
    { id: 'wishingwell', name: 'Wunschbrunnen', likes: 'glade', mult: 2, build: uniqueWishingWell },
    { id: 'skycastle', name: 'Himmelsburg', likes: 'towers', mult: 2, build: uniqueSkyCastle },
    { id: 'owltree', name: 'Eulenbaum', likes: 'elder', mult: 2, build: uniqueOwlTree },
    { id: 'glowlotus', name: 'Leuchtlotus', likes: 'skylake', mult: 2, build: uniqueGlowLotus },
    { id: 'mushroomhouse', name: 'Pilzhaus', likes: 'mushroom', mult: 2, build: uniqueMushroomHouse },
  ].map(withRim),
  ambient: magicAir,
  water: { absorb: [6, 2.2, 1.8], deep: '#3a5ab0', mix: 0.3, gain: 0.45 },
  // Himmel/Licht: Dämmerung in Lavendel und Rosa, warmes Gold
  sky: { top: '#5a5ac8', mid: '#b8b4ea', horizon: '#f6d0e8', fog: '#e0d8f2', sun: '#fff0dc', fill: '#c8c0f0', rim: '#ffd0f0', clouds: '#fff6ff' },
  surfaces: {
    '#ffe28a': [0.4, 0, 1], '#7ff0e0': [0.3, 0, 1], '#f0a0f0': [0.3, 0, 1], '#a0c8ff': [0.3, 0, 0.8], '#fff3a0': [0.4, 0, 1], '#ffd45e': [0.5, 0, 1],
    '#9a7aff': [0.15, 0, 0.5], '#7ad8ff': [0.15, 0, 0.5], '#ff8ae0': [0.15, 0, 0.5], '#b89aff': [0.15, 0, 0.5],
    '#5ab8d8': [0.1, 0, 0], '#e8c25a': [0.3, 1, 0], '#f2d26a': [0.3, 1, 0], '#d8b25a': [0.3, 1, 0],
  },
  en: {
    name: 'Floating Islands',
    blurb: 'Crystals, elven woods, airships',
    terrains: { glade: 'Enchanted meadow', elder: 'Elven wood', mushroom: 'Mushroom grove', towers: 'Tower village', skylake: 'Sky lake', crystal: 'Crystal peak' },
    clusters: { glade: 'Fairyland', elder: 'Everwood', mushroom: 'Mushroom realm', towers: 'Tower town', skylake: 'Sky sea', crystal: 'Crystal ridge' },
    supers: {
      fairyring: 'Fairy Ring', floatinggardens: 'Floating Gardens', worldtree: 'World Tree', canopybridges: 'Elven Bridges',
      mushroomvillage: 'Mushroom Village', glowgrove: 'Glowcap Grove', academy: 'Mage Academy', airshipdock: 'Airship Dock',
      moontemple: 'Moon Temple', skyfalls: 'Sky Falls', crystalcave: 'Crystal Cave', dragonhoard: 'Dragon Hoard',
    },
    uniques: { portal: 'Portal', wishingwell: 'Wishing Well', skycastle: 'Sky Castle', owltree: 'Owl Tree', glowlotus: 'Glow Lotus', mushroomhouse: 'Mushroom House' },
  },
};
