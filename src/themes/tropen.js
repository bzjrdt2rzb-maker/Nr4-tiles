// Land "Tropische Inseln": weiße Strände mit Kokospalmen, dichter Dschungel, Pfahldörfer mit Strohdächern,
// türkise Lagunen mit Korallen und Auslegerkanus, grüne Basaltgipfel mit Wasserfällen und Bananenplantagen.
import { pick, inHex, loc } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { rod, gh, footing, drape, steam, boulders, adaptiveRim, nearType, shade } from './kit.js';
import { makeAmbient } from './ambient.js';

const SAND = ['#eee0b8', '#e8d6a6', '#f2e6c4'];
const THATCH = ['#c9a65a', '#b8944a', '#d4b46a'], THATCH_D = '#9a7a3a';
const WOOD = '#7a5636', WOOD_D = '#5a3d26', BAMBOO = '#b8a05a';
const PALM_TRUNK = '#8a7258', FROND = ['#4f8a34', '#5c9a3a', '#468030', '#6aa844'];
const JUNGLE = ['#2f6a2a', '#3a7a30', '#285e26', '#447f34', '#336f2c'];
const FERN = ['#4f8a34', '#5c9a3a', '#3f7a2e'];
const FLOWERS = ['#e8443a', '#f2a23a', '#e85a9a', '#f6d24a', '#ffffff'];
const BASALT = ['#4a4c4a', '#5a5c58', '#3e403e'];
const CORAL = ['#f07a6a', '#f2a6c0', '#f6c84a', '#a86ad0', '#f08a3a'];
const LAGOON = '#3cc0c4';
const SKIN = '#b8805a';
const CLOTHES = ['#e8443a', '#f2a23a', '#2f8fa8', '#f6d24a', '#ffffff', '#3f9a55', '#e85a9a'];
const LIT = '#ffcf6a';
const ROAD = '#d9c8a0';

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

// Inselbewohner: Wickelrock, bunte Blumenkette
function person(b, x, y, z, rng, s = 1, color) {
  const c = color || pick(rng, CLOTHES), ry = rng() * 6;
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.02 * s, 0); b.add('cyl6', SKIN, l.x, y, l.z, 0.03 * s, 0.1 * s, 0.03 * s); }
  b.add('cone8', c, x, y + 0.04 * s, z, 0.11 * s, 0.09 * s, 0.09 * s);
  b.add('cyl16', SKIN, x, y + 0.11 * s, z, 0.085 * s, 0.1 * s, 0.065 * s);
  b.add('torus', pick(rng, FLOWERS), x, y + 0.19 * s, z, 0.11 * s, 0.5 * s, 0.1 * s);
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.055 * s, 0); b.add('cyl6', SKIN, l.x, y + 0.11 * s, l.z, 0.024 * s, 0.09 * s, 0.024 * s, 0, 0, k * 0.15); }
  b.add('sphere', SKIN, x, y + 0.24 * s, z, 0.058 * s);
  b.add('sphere', '#1f1b1a', x, y + 0.265 * s, z, 0.062 * s, 0.04 * s, 0.062 * s);
}

// Kokospalme: schlanker, stark geneigter Stamm mit Ringen, lange überhängende Wedel, Kokosnüsse
function coconut(b, x, y, z, s, rng, ry = rng() * 6) {
  const lean = (0.2 + rng() * 0.25), h = (0.85 + rng() * 0.35) * s;
  let px = x, pz = z, py = y;
  for (let i = 1; i <= 7; i++) {
    const t = i / 7, q = loc(x, z, ry, lean * s * (t * 0.6 + t * t * 0.4), 0), ny = y + h * t;
    rod(b, i % 2 ? PALM_TRUNK : shade(PALM_TRUNK, 0.85), px, py, pz, q.x, ny, q.z, (0.045 - t * 0.012) * s, 'cyl8');
    px = q.x; pz = q.z; py = ny;
  }
  const fr = 8;
  for (let k = 0; k < fr; k++) {
    const a = (k / fr) * Math.PI * 2 + rng() * 0.3, L = (0.3 + rng() * 0.08) * s;
    const m = { x: px + Math.cos(a) * L * 0.45, z: pz + Math.sin(a) * L * 0.45 };
    b.add('box', pick(rng, FROND), m.x, py - 0.03 * s, m.z, L, 0.008, 0.07 * s, -a, 0, -0.55 - rng() * 0.25);
  }
  for (let k = 0; k < 3; k++) { const a = rng() * 6; b.add('sphere', pick(rng, ['#6a4a2a', '#7a8a3a', '#5a3d26']), px + Math.cos(a) * 0.04 * s, py - 0.05 * s, pz + Math.sin(a) * 0.04 * s, 0.05 * s); }
}

// Dschungelbaum: hoher Stamm mit Brettwurzeln, mehrere dunkelgrüne Kronenwolken, Lianen
function jungleTree(b, x, y, z, s, rng) {
  const h = (0.7 + rng() * 0.4) * s, ry = rng() * 6;
  rod(b, '#5a4a36', x, y, z, x, y + h, z, 0.06 * s, 'cyl16');
  for (let k = 0; k < 4; k++) { const p = loc(x, z, ry + k * 1.57, 0.09 * s, 0); rod(b, '#5a4a36', p.x, y, p.z, x, y + 0.14 * s, z, 0.02 * s); }
  for (let k = 0; k < 3; k++) {
    const p = loc(x, z, ry + k * 2.1, (0.1 + rng() * 0.06) * s, 0);
    b.add('puff', pick(rng, JUNGLE), p.x, y + h * (0.86 + rng() * 0.12), p.z, (0.28 + rng() * 0.1) * s, (0.17 + rng() * 0.05) * s, (0.26 + rng() * 0.08) * s, rng() * 6);
  }
  b.add('puff', pick(rng, JUNGLE), x, y + h * 1.06, z, 0.24 * s, 0.15 * s, 0.22 * s, ry);
  if (rng() < 0.5) { const p = loc(x, z, ry, 0.16 * s, 0); rod(b, '#4f7a2e', p.x, y + h * 0.9, p.z, p.x + 0.02, y + h * 0.35, p.z, 0.006); }
}

// Farn / Monstera-Busch aus großen Blättern
function fern(b, x, y, z, s, rng) {
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + rng() * 0.4, p = { x: x + Math.cos(a) * 0.06 * s, z: z + Math.sin(a) * 0.06 * s }; b.add('box', pick(rng, FERN), p.x, y + 0.04 * s, p.z, 0.16 * s, 0.006, 0.06 * s, -a, 0, 0.5); }
  if (rng() < 0.35) b.add('sphere', pick(rng, FLOWERS), x, y + 0.07 * s, z, 0.04 * s);
}

// Pfahlhütte: Holzpfähle, Plattform, Bambuswände, hohes Strohdach (Walm), Leiter
function hut(b, x, y, z, w, d, ry, rng, o = {}) {
  const st = o.stilt ?? 0.14;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * w * 0.42, sz * d * 0.42); b.add('cyl6', WOOD_D, p.x, y - (o.sink || 0), p.z, 0.025, st + (o.sink || 0) + 0.02, 0.025); }
  b.add('box', WOOD, x, y + st, z, w + 0.08, 0.025, d + 0.08, ry);
  const wh = o.wh || 0.14;
  b.add('box', BAMBOO, x, y + st + 0.025, z, w, wh, d, ry);
  for (let i = 0; i < 5; i++) { const p = loc(x, z, ry, -w / 2 + (i + 0.5) * w / 5, d / 2 + 0.003); b.add('box', shade(BAMBOO, 0.85), p.x, y + st + 0.025, p.z, 0.008, wh, 0.006, ry); }
  { const p = loc(x, z, ry, 0, d / 2 + 0.004); b.add('box', '#2a2018', p.x, y + st + 0.025, p.z, w * 0.25, wh * 0.8, 0.006, ry); }
  const rh = (o.rh || 0.26) * Math.max(1, w / 0.3);
  b.add('cone4', pick(rng, THATCH), x, y + st + 0.025 + wh - 0.02, z, (w + 0.16) * 1.45, rh, (d + 0.16) * 1.45, ry + Math.PI / 4);
  b.add('roof', THATCH_D, x, y + st + 0.025 + wh + rh * 0.55, z, 0.05, rh * 0.5, d * 0.5, ry);
  if (st > 0.06) { const p = loc(x, z, ry, 0, d / 2 + 0.1); rod(b, WOOD_D, p.x, y, p.z, p.x, y + st, loc(x, z, ry, 0, d / 2 + 0.04).z, 0.012); }
}

// Auslegerkanu
function outrigger(b, rng, x, y, z, ry, s = 1, crew = true) {
  b.add('box', pick(rng, ['#8a5a36', '#6a4a2a', '#b8443a']), x, y - 0.02, z, 0.08 * s, 0.05 * s, 0.46 * s, ry);
  for (const k of [-1, 1]) { const p = loc(x, z, ry, 0, k * 0.24 * s); b.add('box', '#5a3d26', p.x, y - 0.01, p.z, 0.06 * s, 0.04 * s, 0.06 * s, ry, k * 0.5); }
  const o = loc(x, z, ry, 0.2 * s, 0);
  b.add('box', '#c9b28a', o.x, y - 0.02, o.z, 0.03 * s, 0.03 * s, 0.34 * s, ry);
  for (const k of [-1, 1]) { const p = loc(x, z, ry, 0.1 * s, k * 0.1 * s); b.add('box', WOOD_D, p.x, y + 0.02, p.z, 0.2 * s, 0.012, 0.015, ry); }
  if (crew) for (const k of [-0.1, 0.1]) { const p = loc(x, z, ry, 0, k * s); person(b, p.x, y - 0.02, p.z, rng, 0.55 * s); }
}

function coral(b, x, y, z, rng, n = 5) {
  for (let i = 0; i < n; i++) {
    const [px, pz] = inHex(rng, 0.2), c = pick(rng, CORAL), k = rng();
    if (k < 0.4) b.add('puff', c, x + px, y - 0.08, z + pz, 0.12, 0.08, 0.1, rng() * 6);
    else if (k < 0.7) for (let j = 0; j < 3; j++) rod(b, c, x + px, y - 0.1, z + pz, x + px + (rng() - 0.5) * 0.08, y - 0.02, z + pz + (rng() - 0.5) * 0.08, 0.012);
    else b.add('dome', c, x + px, y - 0.1, z + pz, 0.12, 0.08, 0.12);
  }
}
function fish(b, x, y, z, rng) { b.add('sphere', pick(rng, ['#f6d24a', '#2f8fa8', '#f08a3a', '#ffffff']), x, y - 0.03, z, 0.02, 0.012, 0.045, rng() * 6); }

function turtle(b, x, y, z, ry, s = 1) {
  b.add('dome', '#5a6a3a', x, y, z, 0.16 * s, 0.07 * s, 0.2 * s, ry);
  const h = loc(x, z, ry, 0, 0.12 * s);
  b.add('sphere', '#8a8a5a', h.x, y + 0.02 * s, h.z, 0.05 * s);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * 0.08 * s, sz * 0.06 * s); b.add('box', '#8a8a5a', p.x, y + 0.01, p.z, 0.08 * s, 0.01, 0.04 * s, ry + sx * sz * 0.6); }
}

function tiki(b, x, y, z, h, ry, rng) {
  const C = pick(rng, ['#7a5636', '#6a4a2a', '#8a6440']);
  b.add('cyl8', C, x, y, z, 0.12 * h, h, 0.12 * h);
  for (let k = 0; k < 2; k++) {
    const f = loc(x, z, ry, 0, 0.06 * h), yy = y + h * (0.35 + k * 0.38);
    for (const s of [-1, 1]) { const e = loc(f.x, f.z, ry, s * 0.025 * h, 0); b.add('box', '#f2e6c4', e.x, yy + 0.06 * h, e.z, 0.025 * h, 0.025 * h, 0.01, ry); }
    b.add('box', '#2a2018', f.x, yy, f.z, 0.06 * h, 0.02 * h, 0.01, ry);
    b.add('box', shade(C, 0.8), f.x, yy + 0.03 * h, f.z, 0.015 * h, 0.04 * h, 0.012, ry);
  }
  b.add('cone8', THATCH_D, x, y + h, z, 0.16 * h, 0.05 * h, 0.16 * h);
}

// Fackel mit Flamme
function torch(b, x, y, z, s = 1) {
  b.add('cyl6', BAMBOO, x, y, z, 0.02 * s, 0.32 * s, 0.02 * s);
  b.add('cone6', '#ff9a3a', x, y + 0.32 * s, z, 0.05 * s, 0.08 * s, 0.05 * s);
  b.add('cone6', '#ffd45e', x, y + 0.32 * s, z, 0.03 * s, 0.05 * s, 0.03 * s);
}

// Bananenstaude: Scheinstamm, breite eingerissene Blätter, Fruchtstand
function banana(b, x, y, z, s, rng) {
  const h = (0.32 + rng() * 0.1) * s;
  b.add('cyl8', '#7a8a4a', x, y, z, 0.06 * s, h, 0.06 * s);
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + rng() * 0.4, p = { x: x + Math.cos(a) * 0.12 * s, z: z + Math.sin(a) * 0.12 * s }; b.add('box', pick(rng, ['#5c9a3a', '#6aa844', '#4f8a34']), p.x, y + h + 0.02 * s, p.z, 0.3 * s, 0.006, 0.09 * s, -a, 0, -0.3 - rng() * 0.3); }
  if (rng() < 0.7) { const p = loc(x, z, rng() * 6, 0.05 * s, 0); b.add('cyl8', '#c9c84a', p.x, y + h * 0.6, p.z, 0.05 * s, 0.1 * s, 0.05 * s); }
}

// ---------- Deko pro Feldart ----------
function decoBeach(b, c) {
  const { rng, top } = c;
  // Palmen neigen sich zum Wasser (Richtung der Nachbar-Wasserkanten)
  let wx = 0, wz = 0;
  for (let i = 0; i < 6; i++) if (c.nbSides[i] === 'lagoon') { const a = edgeAngle(i); wx += Math.cos(a); wz += Math.sin(a); }
  const lean = wx || wz ? -Math.atan2(wz, wx) : null;
  const n = c.level === 6 ? 3 : count(c, c.level >= 3 ? 2.4 : 1.8);
  for (const [x, z] of spreadIn(c, n, 0.4)) coconut(b, x, top, z, (0.8 + rng() * 0.3) * (1 + 0.3 * c.grow), rng, lean != null ? lean + (rng() - 0.5) * 0.8 : rng() * 6);
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); b.add('sphere', pick(rng, ['#f6efe0', '#f2c0b0', '#e8d0a0']), x, top + 0.006, z, 0.025, 0.012, 0.03, rng() * 6); }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); b.add('boulder', pick(rng, BASALT), x, top, z, 0.14, 0.08, 0.12, rng() * 6); }
  if (c.level === 6 || (c.frac >= 0.5 && rng() < 0.3)) {
    const [x, z] = c.pt(), r2 = rng() * 6;
    if (rng() < 0.5) { turtle(b, x, top, z, r2, 0.9); }
    else { b.add('box', pick(rng, ['#e8443a', '#2f8fa8', '#f6d24a']), x, top + 0.004, z, 0.2, 0.006, 0.12, r2); person(b, loc(x, z, r2, 0.16, 0).x, top, loc(x, z, r2, 0.16, 0).z, rng, 0.6); }
  }
}

function decoJungle(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.5 * c.grow;
  const n = c.level === 6 ? 8 : count(c, c.level >= 3 ? 7 : 5);
  for (const [x, z] of spreadIn(c, n, 0.26 * (0.9 + 0.2 * c.grow))) {
    if (rng() < 0.2) coconut(b, x, top, z, 0.9, rng);
    else jungleTree(b, x, top, z, (0.8 + rng() * 0.35) * g, rng);
  }
  for (let i = 0; i < count(c, 7); i++) { const [x, z] = c.pt(); fern(b, x, top, z, 0.8 + rng() * 0.5, rng); }
  if (rng() < 0.35) {
    // Papagei auf einem Ast
    const [x, z] = c.pt(); const y = top + 0.35 + rng() * 0.2;
    b.add('sphere', pick(rng, ['#e8443a', '#2f8fa8', '#f6d24a']), x, y, z, 0.04, 0.06, 0.04);
    b.add('box', '#3f9a55', x, y - 0.04, z, 0.02, 0.06, 0.02);
  }
}

// Pfahldorf: Stege zu Nachbardörfern, Hütten auf Pfählen, Kanus, Feuerstelle
function decoHuts(b, c) {
  const { rng, top } = c;
  const own = c.idxs;
  let hx = 0, hz = 0;
  if (c.frac < 1) {
    for (const i of own) { const a = edgeAngle(i); hx += Math.cos(a); hz += Math.sin(a); }
    const l = Math.hypot(hx, hz) || 1;
    hx = (hx / l) * 0.42; hz = (hz / l) * 0.42;
  }
  const need = c.frac >= 1 ? 2 : 1;
  let exits = own.filter((i) => c.nbSides[i] === 'huts');
  if (exits.length < need) exits = exits.concat(own.filter((i) => !exits.includes(i)).slice(0, need - exits.length));
  const roads = [];
  const rw = 0.1 + 0.03 * c.grow;
  for (const i of exits) {
    const a = edgeAngle(i), ex = Math.cos(a) * 0.866, ez = Math.sin(a) * 0.866;
    const len = Math.hypot(ex - hx, ez - hz), ang = -Math.atan2(ez - hz, ex - hx);
    b.add('box', ROAD, (hx + ex) / 2, top, (hz + ez) / 2, len, 0.012, rw, ang);
    roads.push([hx, hz, ex, ez]);
  }
  b.add('cyl16', ROAD, hx, top, hz, rw + 0.14, 0.012, rw + 0.14);
  campfire(b, hx, top + 0.01, hz, rng);
  const nearRoad = (x, z) => roads.reduce((m, r) => Math.min(m, segDist(x, z, ...r)), Math.hypot(x - hx, z - hz));
  const g = c.grow;
  const n = c.level === 6 ? 4 : count(c, 3 + rng() + g);
  const pts = spreadIn(c, n, 0.32 + 0.14 * g, (x, z) => { const d = nearRoad(x, z); return d > rw / 2 + 0.16 + 0.1 * g && d < 0.52 + 0.1 * g; });
  for (const [x, z] of pts) {
    const w = (0.24 + rng() * 0.06) * (1 + 0.5 * g);
    hut(b, x, top, z, w, w * (0.85 + rng() * 0.2), -Math.atan2(hz - z, hx - x) + Math.PI / 2, rng, { stilt: 0.1 + 0.06 * g, wh: 0.13 + 0.08 * g * g, rh: 0.24 + 0.1 * g });
  }
  if (c.frac >= 0.5 && rng() < 0.6) { const [x, z] = c.pt(); if (nearRoad(x, z) > 0.18) coconut(b, x, top, z, 0.75, rng); }
  if (c.level === 6) { const [x, z] = c.pt(); if (nearRoad(x, z) > 0.15) tiki(b, x, top, z, 0.42, rng() * 6, rng); }
  for (let i = 0; i < (c.frac >= 0.5 ? 2 : 1); i++) { const [x, z] = c.pt(); if (nearRoad(x, z) < 0.15) person(b, x, top, z, rng, 0.65); }
}
function campfire(b, x, y, z, rng) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; b.add('boulder', pick(rng, BASALT), x + Math.cos(a) * 0.07, y, z + Math.sin(a) * 0.07, 0.04, 0.03, 0.04, rng() * 6); }
  b.add('cone6', '#ff9a3a', x, y, z, 0.07, 0.1, 0.07);
  b.add('cone6', '#ffd45e', x, y, z, 0.04, 0.07, 0.04);
}

function decoLagoon(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    const [x, z] = c.pt();
    if (rng() < 0.5) outrigger(b, rng, x, top, z, rng() * 6);
    else { b.add('boulder', '#d9c8a0', x, top - 0.08, z, 0.6, 0.16, 0.5, rng() * 6); coconut(b, x, top + 0.04, z, 0.7, rng); }
    return;
  }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.pt(); coral(b, x, top, z, rng, 4); }
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); fish(b, x, top, z, rng); }
  if (c.frac >= 0.5 && rng() < 0.3) { const [x, z] = c.pt(); outrigger(b, rng, x, top, z, rng() * 6); }
  if (rng() < 0.15) { const [x, z] = c.pt(); turtle(b, x, top - 0.04, z, rng() * 6, 0.8); }
}

// Basaltgipfel: das Relief ist das Gebirge. Hier Dschungel, der die Hänge hinaufklettert, Farne, Felsen, Dunst.
function decoPeak(b, c) {
  const { rng } = c;
  for (let i = 0; i < count(c, 9); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.s > 0.05) continue;
    const gr = nearType(c, x, z, ['jungle', 'plantation', 'huts']);
    if (g.e < 1.0 + 0.6 * gr && rng() < 0.45 + 0.4 * gr) jungleTree(b, x, g.h - 0.02, z, 0.6 + rng() * 0.25, rng);
    else if (g.e < 1.6 && rng() < 0.5) fern(b, x, g.h - 0.01, z, 0.9, rng);
    else { const s = 0.07 + rng() * 0.1; b.add('boulder', pick(rng, BASALT), x, g.h - 0.02, z, s, s * 0.7, s, rng() * 6); }
  }
  if (c.frac === 1 && rng() < 0.4) {
    let best = null;
    for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.5); const g = c.ground(x, z); if (!best || g.h > best[2]) best = [x, z, g.h]; }
    if (best) steam(b, best[0], best[2] + 0.05, best[1], rng, 3, 0.6, '#f2f6f8');   // Wolkenhaube am Gipfel
  }
}

function decoPlantation(b, c) {
  const { rng, top } = c;
  const ry = (c.idxs[0] || 0) * 0.4 + 0.3;
  // Reihen aus Bananenstauden oder Ananasfeldern
  // Ananas-Raster nur auf ganzen Feldern (das Raster würde sonst in fremde Teilstücke ragen)
  const kind = c.frac < 1 ? 0 : (c.level + Math.floor(rng() * 2)) % 2;
  if (kind === 0) {
    const n = c.level === 6 ? 9 : count(c, 8);
    for (const [x, z] of spreadIn(c, n, 0.22)) banana(b, x, top, z, 0.85 + rng() * 0.2 + 0.3 * c.grow, rng);
  } else {
    for (let r = -3; r <= 3; r++) for (let i = -4; i <= 4; i++) {
      const p = loc(0, 0, ry, i * 0.13, r * 0.13);
      if (Math.hypot(p.x, p.z) > 0.72 || rng() < 0.15) continue;
      if (!c.flatAt(p.x, p.z)) continue;
      b.add('cone4', pick(rng, ['#4f7a3a', '#5a8a44', '#46703a']), p.x, top, p.z, 0.08, 0.08, 0.08, rng() * 6);
      if (rng() < 0.6) b.add('sphere', pick(rng, ['#d9a33a', '#e0b84a', '#c88a2a']), p.x, top + 0.07, p.z, 0.035, 0.05, 0.035);
    }
  }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); person(b, x, top, z, rng, 0.65); b.add('cyl16', THATCH[0], x + 0.08, top, z, 0.08, 0.06, 0.08); }
  if (c.level === 6) { const [x, z] = c.pt(); hut(b, x, top, z, 0.26, 0.22, rng() * 6, rng, { stilt: 0.05 }); }
}

const edgeDeco = {
  jungle(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.6) return;
    const g = ctx.ground(x, z);
    if (g.s > 0.05 || g.e > 0.05) return;
    jungleTree(b, x, g.h, z, ((big ? 0.85 : 0.7) + rng() * 0.15) * (1 + 0.3 * ctx.grow), rng);
  },
  beach(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.85) return;
    const g = ctx.ground(x, z);
    if (g.s > 0.05 || g.e > 0.05) return;
    coconut(b, x, g.h, z, 0.8, rng);
  },
};

// ---------- Speziallandschaften ----------
const TRAIL = { color: '#8a6a4a', det: [0, 0.4, 0.2, 0] };
const pathPads = (path, r, paint) => path.slice(1).map(([x, z], i) => ({ ax: path[i][0], az: path[i][1], bx: x, bz: z, r, fall: 0.05, flat: false, paint: paint.color, det: paint.det }));

// --- Strand ---
function buildTurtleBeach(b, pts, rng, ctx) {
  // Schildkrötenstrand: Muttertiere am Nest, Babys laufen zum Meer, Spuren, Wächterhütte
  for (const p of pts) {
    for (let i = 0; i < 3; i++) {
      const [x, z] = inHex(rng, 0.5), X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z), r2 = rng() * 6;
      turtle(b, X, y, Z, r2, 1.4);
      for (let k = 1; k < 6; k++) { const q = loc(X, Z, r2, 0, -k * 0.08); b.add('box', '#d9c69a', q.x, gh(ctx, q.x, q.z) + 0.002, q.z, 0.18, 0.004, 0.03, r2); }
    }
    for (let i = 0; i < 8; i++) { const [x, z] = inHex(rng, 0.6); turtle(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 0.35); }
  }
  // Nest-Markierungen mit Stäben
  const m = pts[0];
  for (let i = 0; i < 4; i++) { const q = loc(m.x, m.z, i * 1.57, 0.35, 0), y = gh(ctx, q.x, q.z); b.add('cyl6', WOOD, q.x, y, q.z, 0.012, 0.14, 0.012); }
  const h = pts[2];
  hut(b, h.x, gh(ctx, h.x, h.z), h.z, 0.28, 0.24, 0.4, rng, { stilt: 0.18 });
  for (const p of pts) coconut(b, p.x * 1.2, gh(ctx, p.x * 1.2, p.z * 1.2), p.z * 1.2, 1.0, rng);
  for (let i = 0; i < 2; i++) { const q = loc(h.x, h.z, 0.4, -0.3 + i * 0.6, 0.35); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
}

function buildShipwreck(b, pts, rng, ctx) {
  // Schiffswrack: halb im Sand liegender Rumpf mit gebrochenem Mast, Schatzkiste, Schatzsucher
  const m = mid(pts), ry = axis(pts[0], pts[pts.length - 1]), y = gh(ctx, m.x, m.z);
  const tilt = 0.3;
  // Rumpf aus Spanten und Planken
  for (let i = 0; i < 9; i++) {
    const t = -0.8 + i * 0.2, q = loc(m.x, m.z, ry, t, 0), w = 0.42 * Math.sqrt(1 - (t / 0.9) ** 2);
    for (const s of [-1, 1]) { const r = loc(q.x, q.z, ry, 0, s * w * 0.5); b.add('box', i % 2 ? '#5a3d26' : '#6a4a2e', r.x, y + 0.05, r.z, 0.17, 0.3 - Math.abs(t) * 0.12, 0.035, ry, s * tilt, 0); }
    if (i % 2 === 0) b.add('box', '#4a3020', q.x, y + 0.02, q.z, 0.04, 0.035, w + 0.04, ry, tilt);
  }
  { const q = loc(m.x, m.z, ry, 0.15, 0); rod(b, '#5a3d26', q.x, y, q.z, loc(q.x, q.z, ry, 0.3, 0.5).x, y + 0.7, loc(q.x, q.z, ry, 0.3, 0.5).z, 0.035); }
  { const q = loc(m.x, m.z, ry, -0.4, 0.5); rod(b, '#5a3d26', q.x, gh(ctx, q.x, q.z) + 0.02, q.z, loc(q.x, q.z, ry, 0.6, 0.2).x, gh(ctx, q.x, q.z) + 0.04, loc(q.x, q.z, ry, 0.6, 0.2).z, 0.03); b.add('box', '#e8dcc0', loc(q.x, q.z, ry, 0.2, 0.3).x, gh(ctx, q.x, q.z) + 0.01, loc(q.x, q.z, ry, 0.2, 0.3).z, 0.4, 0.006, 0.3, ry + 0.4); }
  // Schatzkiste, Gold, Schatzsucher
  const t = pts[pts.length - 1], ty = gh(ctx, t.x, t.z);
  b.add('box', '#6a4a2a', t.x, ty, t.z, 0.18, 0.1, 0.12, 0.3); b.add('box', '#d8b25a', t.x, ty + 0.1, t.z, 0.19, 0.02, 0.13, 0.3);
  for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.14); b.add('cyl16', '#e8c25a', t.x + x, ty + 0.006, t.z + z, 0.04, 0.008, 0.04); }
  person(b, t.x + 0.2, ty, t.z + 0.1, rng, 0.7); rod(b, '#5a5a5a', t.x + 0.3, ty, t.z + 0.1, t.x + 0.32, ty + 0.25, t.z + 0.12, 0.01);
  for (const p of [pts[0], pts[pts.length - 1]]) coconut(b, p.x + 0.3, gh(ctx, p.x + 0.3, p.z - 0.3), p.z - 0.3, 1.0, rng);
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.6); b.add('boulder', pick(rng, BASALT), pts[0].x + x, gh(ctx, pts[0].x + x, pts[0].z + z), pts[0].z + z, 0.14, 0.09, 0.12, rng() * 6); }
}

// --- Dschungel ---
function buildJungleTemple(b, pts, rng, ctx) {
  // überwachsene Stufenpyramide mit Treppe, Schrein oben, Wurzeln und Lianen, umgestürzte Steinköpfe
  const ry = 0.3, y = footing(b, ctx, 0, 0, 1.4, 1.4, ry, '#6a6a5a');
  const STONE = ['#8a8a74', '#7a7a66', '#96967e'];
  for (let k = 0; k < 6; k++) { const w = 1.4 - k * 0.2; b.add('box', pick(rng, STONE), 0, y + k * 0.14, 0, w, 0.14, w, ry); b.add('box', '#5a7a3a', 0, y + k * 0.14 + 0.135, 0, w + 0.01, 0.01, w + 0.01, ry); }
  for (let k = 0; k < 12; k++) { const q = loc(0, 0, ry, 0, 0.7 - k * 0.05); b.add('box', '#9a9a84', q.x, y + k * 0.07, q.z, 0.26, 0.07, 0.06, ry); }
  const ty = y + 6 * 0.14;
  b.add('box', '#8a8a74', 0, ty, 0, 0.36, 0.22, 0.36, ry);
  { const q = loc(0, 0, ry, 0, 0.181); b.add('box', '#2a2a22', q.x, ty, q.z, 0.14, 0.16, 0.01, ry); }
  b.add('cone4', '#7a7a66', 0, ty + 0.22, 0, 0.5, 0.18, 0.5, ry + Math.PI / 4);
  // Wurzeln und Lianen über die Stufen
  for (let i = 0; i < 8; i++) { const a = ry + (i / 8) * Math.PI * 2, r1 = loc(0, 0, a, 0.3, 0), r2 = loc(0, 0, a, 0.75, 0); rod(b, '#5a4a36', r1.x, ty, r1.z, r2.x, y + 0.02, r2.z, 0.025); }
  for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.55); b.add('puff', pick(rng, ['#4f7a2e', '#3f6a2a', '#5a8a3a']), x, y + 0.1 + rng() * 0.6, z, 0.16, 0.08, 0.14, rng() * 6); }
  jungleTree(b, loc(0, 0, ry, 0.35, -0.3).x, ty - 0.1, loc(0, 0, ry, 0.35, -0.3).z, 0.8, rng);
  // Dschungel ringsum, Steinkopf, Entdecker
  for (const p of pts) for (const [x, z] of placeSpread(rng, 3, 0.35, 0.6, (x, z) => Math.hypot(p.x + x, p.z + z) > 1.15)) jungleTree(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.0 + rng() * 0.3, rng);
  { const q = loc(0, 0, ry, 0.4, 1.0), qy = gh(ctx, q.x, q.z); b.add('box', '#8a8a74', q.x, qy, q.z, 0.2, 0.24, 0.2, ry + 0.4, 0, 0.3); b.add('box', '#2a2a22', q.x, qy + 0.14, q.z + 0.1, 0.12, 0.02, 0.01, ry + 0.4); }
  for (let i = 0; i < 3; i++) { const q = loc(0, 0, ry, -0.2 + i * 0.2, 0.95); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7, '#c9b28a'); }
}

function buildTreehouses(b, pts, rng, ctx) {
  // Baumhausdorf: Riesenbäume mit Plattformen und Hütten, Hängebrücken dazwischen, Strickleitern
  const tops = [];
  for (const p of pts) {
    const y = gh(ctx, p.x, p.z), h = 0.95 + rng() * 0.2;
    rod(b, '#5a4a36', p.x, y, p.z, p.x, y + h + 0.4, p.z, 0.14, 'cyl16');
    for (let k = 0; k < 5; k++) { const q = loc(p.x, p.z, k * 1.26, 0.18, 0); rod(b, '#5a4a36', q.x, y, q.z, p.x, y + 0.25, p.z, 0.04); }
    b.add('cyl16', WOOD, p.x, y + h, p.z, 0.62, 0.03, 0.62);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; b.add('cyl6', WOOD_D, p.x + Math.cos(a) * 0.3, y + h, p.z + Math.sin(a) * 0.3, 0.012, 0.08, 0.012); }
    hut(b, p.x + 0.05, y + h + 0.03, p.z, 0.26, 0.22, rng() * 6, rng, { stilt: 0.0 });
    for (let k = 0; k < 4; k++) b.add('puff', pick(rng, JUNGLE), p.x + (rng() - 0.5) * 0.4, y + h + 0.45 + rng() * 0.2, p.z + (rng() - 0.5) * 0.4, 0.5, 0.24, 0.46, rng() * 6);
    { const q = loc(p.x, p.z, rng() * 6, 0.3, 0); for (let k = 0; k < 2; k++) { const r = loc(q.x, q.z, 0, 0, (k - 0.5) * 0.05); rod(b, '#c9b28a', r.x, y, r.z, r.x, y + h, r.z, 0.006); } }
    tops.push({ x: p.x, y: y + h + 0.02, z: p.z });
  }
  // Hängebrücken mit Durchhang
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i], e = tops[i + 1], n = 10, ang = axis(a, e);
    for (let k = 1; k < n; k++) {
      const t = k / n, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t, yy = a.y + (e.y - a.y) * t - Math.sin(t * Math.PI) * 0.12;
      b.add('box', '#8a6a4a', x, yy, z, 0.05, 0.012, 0.14, ang);
      for (const s of [-1, 1]) { const q = loc(x, z, ang, 0, s * 0.07); b.add('cyl6', '#c9b28a', q.x, yy, q.z, 0.004, 0.1, 0.004); }
    }
  }
  for (let i = 0; i < 4; i++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6); fern(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.0, rng); }
  for (let i = 0; i < 3; i++) { const t = tops[i % tops.length]; person(b, t.x - 0.18, t.y, t.z + 0.1, rng, 0.6); }
}

// --- Pfahldorf ---
function buildStiltVillage(b, pts, rng, ctx) {
  // Hütten im Halbkreis um einen Versammlungsplatz mit Langhaus, Tikis und Fackeln, Kanus am Strand
  const m = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, z: (pts[0].z + pts[1].z + pts[2].z) / 3 }, my = gh(ctx, m.x, m.z);
  b.add('cyl16', ROAD, m.x, my, m.z, 0.9, 0.012, 0.8);
  const ry = 0.3;
  hut(b, m.x, my, m.z, 0.55, 0.32, ry, rng, { stilt: 0.06, wh: 0.12, rh: 0.3 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2, x = m.x + Math.cos(a) * 0.85, z = m.z + Math.sin(a) * 0.75;
    hut(b, x, gh(ctx, x, z), z, 0.28, 0.24, -a + Math.PI / 2, rng, { stilt: 0.16 });
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = m.x + Math.cos(a) * 0.52, z = m.z + Math.sin(a) * 0.46; if (i % 2) tiki(b, x, gh(ctx, x, z), z, 0.36, -a + Math.PI / 2, rng); else torch(b, x, gh(ctx, x, z), z); }
  for (let i = 0; i < 5; i++) { const a = rng() * 6, x = m.x + Math.cos(a) * 0.38, z = m.z + Math.sin(a) * 0.34; person(b, x, my, z, rng, 0.65); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 1, 0.3, 0.55, (x, z) => Math.hypot(p.x + x - m.x, p.z + z - m.z) > 1.05)) coconut(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.0, rng);
}

function buildFeast(b, pts, rng, ctx) {
  // Fest am Langhaus: lange Tafel mit Früchten, Tänzer mit Fackeln, Trommler, Erdofen mit Rauch
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e), m = mid(pts), my = gh(ctx, m.x, m.z);
  const lh = loc(m.x, m.z, ry, 0, -0.42), ly = footing(b, ctx, lh.x, lh.z, 1.4, 0.36, ry, WOOD_D);
  // Langhaus
  for (let i = 0; i < 8; i++) { const q = loc(lh.x, lh.z, ry, -0.66 + i * 0.19, 0.16); b.add('cyl6', WOOD_D, q.x, ly, q.z, 0.03, 0.2, 0.03); }
  b.add('box', BAMBOO, lh.x, ly, lh.z, 1.36, 0.16, 0.28, ry);
  b.add('roof', pick(rng, THATCH), lh.x, ly + 0.16, lh.z, 0.6, 0.34, 1.6, ry + Math.PI / 2);
  // Tafel
  const tq = loc(m.x, m.z, ry, 0, 0.05);
  b.add('box', '#5a7a3a', tq.x, my, tq.z, 1.6, 0.006, 0.24, ry);
  for (let i = 0; i < 24; i++) { const q = loc(tq.x, tq.z, ry, -0.75 + i * 0.065, (rng() - 0.5) * 0.12); b.add('sphere', pick(rng, ['#f6d24a', '#e8443a', '#f2a23a', '#7a8a3a', '#c9c84a']), q.x, my + 0.02, q.z, 0.04); }
  for (let i = 0; i < 10; i++) { const q = loc(tq.x, tq.z, ry, -0.7 + i * 0.155, i % 2 ? 0.2 : -0.2); person(b, q.x, my, q.z, rng, 0.6); }
  // Tänzer mit Fackeln, Trommeln
  for (let i = 0; i < 4; i++) { const q = loc(m.x, m.z, ry, -0.4 + i * 0.27, 0.42); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); torch(b, q.x + 0.05, gh(ctx, q.x, q.z) + 0.1, q.z, 0.6); }
  for (let i = 0; i < 3; i++) { const q = loc(m.x, m.z, ry, 0.75, 0.3 + i * 0.12); b.add('cyl16', '#6a4a2a', q.x, gh(ctx, q.x, q.z), q.z, 0.08, 0.14 + i * 0.03, 0.08); b.add('cyl16', '#e8dcc0', q.x, gh(ctx, q.x, q.z) + 0.14 + i * 0.03, q.z, 0.081, 0.006, 0.081); }
  // Erdofen
  const o = loc(e.x, e.z, ry, 0, 0.2), oy = gh(ctx, o.x, o.z);
  b.add('dome', '#5a7a3a', o.x, oy, o.z, 0.34, 0.1, 0.3); steam(b, o.x, oy + 0.08, o.z, rng, 3, 0.4, '#d8dade');
  for (const p of [a, e]) coconut(b, loc(p.x, p.z, ry, 0, 0.5).x, gh(ctx, loc(p.x, p.z, ry, 0, 0.5).x, loc(p.x, p.z, ry, 0, 0.5).z), loc(p.x, p.z, ry, 0, 0.5).z, 1.0, rng);
}

// --- Lagune ---
function buildReef(b, pts, rng) {
  // Korallenriff: dichte bunte Korallen, Fischschwärme, Schnorchler, Rochen, kleine Sandbank
  const top = pts[0].top;
  for (const p of pts) {
    for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.55); coral(b, p.x + x, top, p.z + z, rng, 6); }
    for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.5); for (let k = 0; k < 8; k++) fish(b, p.x + x + (rng() - 0.5) * 0.12, top, p.z + z + (rng() - 0.5) * 0.12, rng); }
  }
  // Schnorchler: Kopf, Maske, Schnorchel, Flossen
  for (let i = 0; i < 3; i++) {
    const p = pick(rng, pts), [x, z] = inHex(rng, 0.4), X = p.x + x, Z = p.z + z, r2 = rng() * 6;
    b.add('box', SKIN, X, top - 0.02, Z, 0.08, 0.03, 0.22, r2);
    const h = loc(X, Z, r2, 0, 0.13); b.add('sphere', '#1f1b1a', h.x, top, h.z, 0.05); b.add('box', '#2f8fa8', h.x, top + 0.01, h.z, 0.06, 0.025, 0.02, r2);
    rod(b, '#f6d24a', h.x + 0.03, top, h.z, h.x + 0.03, top + 0.08, h.z, 0.008);
  }
  // Rochen
  { const p = pts[1], r2 = rng() * 6; b.add('box', '#3a4a5a', p.x, top - 0.08, p.z, 0.3, 0.012, 0.22, r2 + 0.785); rod(b, '#3a4a5a', p.x, top - 0.08, p.z, loc(p.x, p.z, r2, -0.3, 0).x, top - 0.08, loc(p.x, p.z, r2, -0.3, 0).z, 0.006); }
  // Sandbank mit Palme
  const s = pts[2];
  b.add('dome', SAND[0], s.x, top - 0.1, s.z, 0.8, 0.16, 0.6, 0.4);
  coconut(b, s.x, top + 0.04, s.z, 0.85, rng);
  outrigger(b, rng, s.x + 0.45, top, s.z + 0.1, 1.2, 1, false);
}

function buildBungalows(b, pts, rng) {
  // Wasserbungalows auf Pfählen an einem langen Steg, Leitern ins Wasser, Liegen auf den Terrassen
  const top = pts[0].top, a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 1.2, mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2;
  const P = (t, o) => loc(mx, mz, ry, t, o);
  for (let i = 0; i < 16; i++) { const q = P(-L / 2 + (i + 0.5) * L / 16, 0); b.add('box', '#8a6a4a', q.x, top + 0.07, q.z, L / 16 + 0.01, 0.025, 0.12, ry); b.add('cyl6', WOOD_D, q.x, top - 0.1, q.z, 0.02, 0.18, 0.02); }
  for (let i = 0; i < 6; i++) {
    const t = -L / 2 + 0.35 + i * (L - 0.7) / 5, s = i % 2 ? 1 : -1;
    const q = P(t, s * 0.42), bry = ry + (s > 0 ? 0 : Math.PI);
    for (let k = 0; k < 4; k++) { const r = P(t, s * (0.1 + k * 0.07)); b.add('box', '#8a6a4a', r.x, top + 0.07, r.z, 0.08, 0.02, 0.07, ry); }
    hut(b, q.x, top - 0.12, q.z, 0.3, 0.26, bry, rng, { stilt: 0.2, sink: 0.05 });
    const d = loc(q.x, q.z, bry, 0, 0.22); b.add('box', '#9a7a5a', d.x, top + 0.08, d.z, 0.3, 0.02, 0.14, bry);
    b.add('box', '#f2e6c4', d.x, top + 0.1, d.z, 0.06, 0.02, 0.12, bry + 0.3);
    if (i % 2 === 0) person(b, d.x + 0.05, top + 0.1, d.z, rng, 0.55);
  }
  { const q = P(-L / 2 + 0.2, 0); outrigger(b, rng, q.x, top, loc(q.x, q.z, ry, 0, 0.3).z, ry, 1); }
  for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 1.2); fish(b, mx + x, top, mz + z, rng); }
}

// --- Basaltgipfel ---
function falls(pts) { return { top: { x: pts[0].x, z: pts[0].z }, pool: { x: pts[2].x * 0.8 + pts[1].x * 0.2, z: pts[2].z * 0.8 + pts[1].z * 0.2 } }; }
function buildWaterfall(b, pts, rng, ctx) {
  // Wasserfall stürzt vom Plateau in ein türkises Becken, Gischt, Regenbogen, Badende, üppiger Dschungel
  const { top: t, pool: p } = falls(pts);
  const py = gh(ctx, p.x, p.z);
  b.add('cyl16', '#2f8a8a', p.x, py - 0.01, p.z, 0.9, 0.03, 0.75);
  b.add('cyl16', LAGOON, p.x, py + 0.02, p.z, 0.82, 0.006, 0.68);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.add('boulder', pick(rng, BASALT), p.x + Math.cos(a) * 0.42, py + 0.02, p.z + Math.sin(a) * 0.35, 0.1 + rng() * 0.05, 0.07, 0.09, rng() * 6); }
  // Wasserlauf vom Plateau über die Kante ins Becken (folgt dem Boden), Gischt unten
  drape(b, ctx, t.x, t.z, p.x, p.z, 0.16, '#cfeef0', 0.02, 14, 0.02);
  drape(b, ctx, t.x, t.z, p.x, p.z, 0.08, '#ffffff', 0.025, 14, 0.025);
  steam(b, p.x + (t.x - p.x) * 0.15, py + 0.05, p.z + (t.z - p.z) * 0.15, rng, 4, 0.5, '#ffffff');
  // Regenbogen über der Gischt
  const rb = ['#e8443a', '#f2a23a', '#f6d24a', '#5cb04a', '#3f78c8', '#8a5ac8'], ang = axis(p, t) + Math.PI / 2;
  rb.forEach((c, i) => b.add('torus', c, p.x + (t.x - p.x) * 0.25, py + 0.05, p.z + (t.z - p.z) * 0.25, 0.95 - i * 0.035, 0.2, 0.95 - i * 0.035, ang + Math.PI / 2, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.2); b.add('sphere', SKIN, p.x + x, py + 0.04, p.z + z, 0.05); b.add('sphere', '#1f1b1a', p.x + x, py + 0.065, p.z + z, 0.045, 0.03, 0.045); }
  for (const q of pts) for (const [x, z] of placeSpread(rng, 3, 0.3, 0.6)) { const X = q.x + x, Z = q.z + z; if (segDist(X, Z, t.x, t.z, p.x, p.z) < 0.25 || Math.hypot(X - p.x, Z - p.z) < 0.55) continue; const g = ctx.ground(X, Z); jungleTree(b, X, g.h - 0.02, Z, 0.85, rng); }
}

function buildStoneGuardians(b, pts, rng, ctx) {
  // Reihe aus großen Steinköpfen auf einer Plattform am Hang, Blick aufs Meer, Pfad hinauf
  const o = pts[0], ry = axis(pts[0], pts[1]) + Math.PI / 2;
  const y = footing(b, ctx, o.x, o.z, 1.1, 0.4, ry, '#5a5c58');
  b.add('box', '#6a6c68', o.x, y, o.z, 1.16, 0.08, 0.42, ry);
  for (let i = 0; i < 5; i++) {
    const q = loc(o.x, o.z, ry, -0.44 + i * 0.22, 0), h = 0.5 + (i % 2) * 0.08;
    b.add('box', '#5a5c58', q.x, y + 0.08, q.z, 0.15, h * 0.35, 0.12, ry);
    b.add('box', '#626460', q.x, y + 0.08 + h * 0.35, q.z, 0.16, h * 0.6, 0.14, ry);
    const f = loc(q.x, q.z, ry, 0, 0.07);
    b.add('box', '#4a4c4a', f.x, y + 0.08 + h * 0.62, f.z, 0.13, 0.035, 0.03, ry);   // Brauen
    b.add('box', '#5a5c58', f.x, y + 0.08 + h * 0.5, f.z, 0.04, 0.14, 0.04, ry);    // Nase
    b.add('box', '#4a4c4a', f.x, y + 0.08 + h * 0.4, f.z, 0.08, 0.02, 0.02, ry);
    if (i % 2 === 0) b.add('cyl16', '#a8503a', q.x, y + 0.08 + h * 0.95, q.z, 0.13, 0.08, 0.13);   // roter Haarknoten
  }
  // Pfad und Wanderer
  const s = pts[1], path = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; path.push([s.x + (o.x - s.x) * t * 0.8 + Math.sin(t * 7) * 0.1, s.z + (o.z - s.z) * t * 0.8]); }
  for (let i = 2; i < path.length - 1; i += 3) person(b, path[i][0], gh(ctx, path[i][0], path[i][1]), path[i][1], rng, 0.6);
  for (const p of pts.slice(1)) boulders(b, ctx, rng, p.x, p.z, 0.6, 5, BASALT, 0.16, path.map(([x, z]) => [x, z, 0.1]));
  for (const p of pts.slice(1)) for (let i = 0; i < 5; i++) { const [x, z] = inHex(rng, 0.6); const g = ctx.ground(p.x + x, p.z + z); fern(b, p.x + x, g.h, p.z + z, 1.0, rng); }
}

// --- Plantage ---
function buildBananaHarvest(b, pts, rng, ctx) {
  // Bananenplantage: Reihen von Stauden, Pflücker mit Stauden auf der Schulter, Ochsenkarren, Packhaus
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  for (const p of pts) {
    for (let r = -2; r <= 2; r++) for (let i = -2; i <= 2; i++) {
      if (p === mid(pts) && Math.abs(r) < 2 && Math.abs(i) < 2) continue;
      const q = loc(p.x, p.z, ry, i * 0.24, r * 0.24);
      banana(b, q.x, gh(ctx, q.x, q.z), q.z, 1.1 + rng() * 0.2, rng);
    }
  }
  const m = mid(pts), y = footing(b, ctx, m.x, m.z, 0.5, 0.34, ry, WOOD_D);
  hut(b, m.x, y, m.z, 0.5, 0.34, ry, rng, { stilt: 0.04, wh: 0.16 });
  for (let i = 0; i < 6; i++) { const q = loc(m.x, m.z, ry, -0.25 + i * 0.1, 0.3); b.add('cyl8', '#c9c84a', q.x, y, q.z, 0.06, 0.1, 0.06); }
  // Ochsenkarren
  { const q = loc(m.x, m.z, ry, 0.45, 0.35), qy = gh(ctx, q.x, q.z);
    b.add('box', '#7a5636', q.x, qy + 0.08, q.z, 0.3, 0.06, 0.18, ry);
    for (let i = 0; i < 5; i++) b.add('cyl8', '#c9c84a', q.x + (rng() - 0.5) * 0.2, qy + 0.15, q.z + (rng() - 0.5) * 0.1, 0.05, 0.09, 0.05);
    for (const k of [-1, 1]) { const w = loc(q.x, q.z, ry, 0, k * 0.1); b.add('torus', '#5a3d26', w.x, qy + 0.08, w.z, 0.18, 1, 0.18, ry, 0, Math.PI / 2); }
    const o = loc(q.x, q.z, ry, 0.32, 0); b.add('box', '#8a6a4a', o.x, qy + 0.1, o.z, 0.22, 0.1, 0.1, ry); b.add('box', '#8a6a4a', loc(o.x, o.z, ry, 0.13, 0).x, qy + 0.13, loc(o.x, o.z, ry, 0.13, 0).z, 0.07, 0.07, 0.07, ry);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const l = loc(o.x, o.z, ry, sx * 0.08, sz * 0.03); b.add('cyl6', '#8a6a4a', l.x, qy, l.z, 0.02, 0.07, 0.02); } }
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.5), p = pick(rng, pts); person(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng, 0.7); }
}

function buildPineappleFarm(b, pts, rng, ctx) {
  // Ananasfarm: Felder in Streifen, Farmhaus auf Pfählen, Wassertank, Erntekörbe, Arbeiter mit Hüten
  const ry = 0.4;
  for (const p of pts) {
    for (let r = -4; r <= 4; r++) for (let i = -4; i <= 4; i++) {
      const q = loc(p.x, p.z, ry, i * 0.13, r * 0.14);
      if (Math.hypot(q.x - p.x, q.z - p.z) > 0.68) continue;
      if (p === pts[0] && Math.hypot(q.x - p.x, q.z - p.z) < 0.4) continue;
      const y = gh(ctx, q.x, q.z);
      b.add('cone4', pick(rng, ['#4f7a3a', '#5a8a44', '#46703a']), q.x, y, q.z, 0.09, 0.09, 0.09, rng() * 6);
      if (rng() < 0.7) { b.add('sphere', pick(rng, ['#d9a33a', '#e0b84a', '#c88a2a']), q.x, y + 0.08, q.z, 0.04, 0.055, 0.04); b.add('cone4', '#4f7a3a', q.x, y + 0.12, q.z, 0.04, 0.05, 0.04); }
    }
  }
  const h = pts[0], hy = footing(b, ctx, h.x, h.z, 0.46, 0.4, ry, WOOD_D);
  hut(b, h.x, hy, h.z, 0.46, 0.4, ry, rng, { stilt: 0.12, wh: 0.18, rh: 0.3 });
  { const q = loc(h.x, h.z, ry, 0.36, -0.1), qy = gh(ctx, q.x, q.z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('cyl6', WOOD_D, q.x + sx * 0.05, qy, q.z + sz * 0.05, 0.015, 0.22, 0.015); b.add('cyl16', '#8a9aa6', q.x, qy + 0.22, q.z, 0.16, 0.16, 0.16); }
  for (let i = 0; i < 4; i++) { const p = pick(rng, pts.slice(1)), [x, z] = inHex(rng, 0.45), X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z); person(b, X, y, Z, rng, 0.7); b.add('cone8', '#d4b46a', X, y + 0.26 * 0.7, Z, 0.16, 0.05, 0.16); b.add('cyl16', THATCH[0], X + 0.08, y, Z, 0.08, 0.06, 0.08); }
}

// ---------- Speziallandschaften: Bauplan ----------
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });
const LANDMARKS = [
  L('turtlebeach', 'Schildkrötenstrand', TRI, 'beach', buildTurtleBeach),
  L('shipwreck', 'Schiffswrack', LINE3, 'beach', buildShipwreck),
  L('jungletemple', 'Dschungeltempel', RHOMB, 'jungle', buildJungleTemple),
  L('treehouses', 'Baumhausdorf', LINE3, 'jungle', buildTreehouses),
  L('stiltvillage', 'Pfahldorf', TRI, 'huts', buildStiltVillage),
  L('feast', 'Inselfest', LINE3, 'huts', buildFeast),
  L('reef', 'Korallenriff', TRI, 'lagoon', buildReef),
  L('bungalows', 'Wasserbungalows', LINE3, 'lagoon', buildBungalows),
  L('waterfall', 'Wasserfall', BENT, 'peak', buildWaterfall),
  L('guardians', 'Steinwächter', TRI, 'peak', buildStoneGuardians),
  L('bananas', 'Bananenernte', LINE3, 'plantation', buildBananaHarvest),
  L('pineapples', 'Ananasfarm', TRI, 'plantation', buildPineappleFarm),
];
const PADS = {
  waterfall: (pts) => { const { top, pool } = falls(pts); return [{ x: top.x, z: top.z, r: 0.42, e: 1.1, rel: 1.0, fall: 0.12 }, { x: pool.x, z: pool.z, r: 0.5, e: 0, fall: 0.35 }]; },
  guardians: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.62, e: 0.6, rel: 0.85, fall: 0.3 }, ...pathPads([[pts[1].x, pts[1].z], [pts[0].x * 0.6 + pts[1].x * 0.4, pts[0].z * 0.6 + pts[1].z * 0.4], [pts[0].x, pts[0].z]], 0.035, TRAIL)],
};
for (const d of LANDMARKS) if (PADS[d.id]) d.pads = PADS[d.id];

// ---------- einzigartige Felder ----------
function uniqueHammock(b, rng, top, ctx) {
  // zwei Palmen mit Hängematte, Liegender, Kokosnüsse, Surfbrett
  const A = { x: -0.32, z: -0.1 }, B = { x: 0.32, z: 0.1 };
  coconut(b, A.x, gh(ctx, A.x, A.z), A.z, 1.1, rng, Math.PI);
  coconut(b, B.x, gh(ctx, B.x, B.z), B.z, 1.1, rng, 0);
  const y = gh(ctx, 0, 0), ry = axis(A, B);
  for (let i = 0; i <= 8; i++) { const t = i / 8, x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t; b.add('box', '#e8443a', x, y + 0.32 - Math.sin(t * Math.PI) * 0.14, z, 0.09, 0.012, 0.16, ry); }
  b.add('box', SKIN, 0, y + 0.2, 0, 0.3, 0.05, 0.08, ry);
  b.add('sphere', SKIN, loc(0, 0, ry, 0.18, 0).x, y + 0.23, loc(0, 0, ry, 0.18, 0).z, 0.05);
  b.add('box', '#f6d24a', 0.15, gh(ctx, 0.15, 0.4) + 0.05, 0.4, 0.5, 0.025, 0.12, 0.3, 0, 0.3);
}
function uniqueGiantTree(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  rod(b, '#5a4a36', 0, y, 0, 0, y + 1.1, 0, 0.26, 'cyl16');
  for (let k = 0; k < 7; k++) { const q = loc(0, 0, k * 0.9, 0.36, 0); rod(b, '#5a4a36', q.x, y, q.z, 0, y + 0.4, 0, 0.06); b.add('box', '#5a4a36', loc(0, 0, k * 0.9, 0.2, 0).x, y, loc(0, 0, k * 0.9, 0.2, 0).z, 0.32, 0.18, 0.03, k * 0.9); }
  for (let k = 0; k < 7; k++) { const a = k * 0.9, q = loc(0, 0, a, 0.32, 0); b.add('puff', pick(rng, JUNGLE), q.x, y + 1.05 + rng() * 0.2, q.z, 0.6, 0.3, 0.55, rng() * 6); }
  b.add('puff', pick(rng, JUNGLE), 0, y + 1.35, 0, 0.6, 0.3, 0.55, 1);
  for (let k = 0; k < 6; k++) { const q = loc(0, 0, k, 0.3 + rng() * 0.1, 0); rod(b, '#4f7a2e', q.x, y + 1.0, q.z, q.x + 0.03, y + 0.3, q.z, 0.008); }
  for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.4) fern(b, x, gh(ctx, x, z), z, 1.1, rng); }
  person(b, 0.4, gh(ctx, 0.4, 0.3), 0.3, rng, 0.7, '#c9b28a');
}
function uniqueTotem(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', ROAD, 0, y, 0, 0.8, 0.01, 0.8);
  tiki(b, 0, y, 0, 1.0, 0.3, rng);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.3; torch(b, Math.cos(a) * 0.34, y, Math.sin(a) * 0.34); }
  for (let i = 0; i < 3; i++) { const a = rng() * 6; person(b, Math.cos(a) * 0.45, gh(ctx, Math.cos(a) * 0.45, Math.sin(a) * 0.45), Math.sin(a) * 0.45, rng, 0.65); }
}
function uniqueLighthouse(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('boulder', pick(rng, BASALT), 0, y - 0.05, 0, 0.6, 0.2, 0.55, 0.3);
  for (let k = 0; k < 5; k++) b.add('cyl16', k % 2 ? '#e8443a' : '#f6f2ea', 0, y + 0.1 + k * 0.16, 0, 0.26 - k * 0.02, 0.16, 0.26 - k * 0.02);
  b.add('cyl16', '#3a3a3a', 0, y + 0.9, 0, 0.24, 0.03, 0.24);
  b.add('cyl16', LIT, 0, y + 0.93, 0, 0.14, 0.12, 0.14);
  b.add('cone8', '#e8443a', 0, y + 1.05, 0, 0.2, 0.12, 0.2);
  coconut(b, 0.4, gh(ctx, 0.4, 0.3), 0.3, 0.8, rng);
}
function uniqueSmallFalls(b, rng, top, ctx) {
  // Felsstufe mit kleinem Wasserfall und Becken
  const y = gh(ctx, 0, 0);
  for (let i = 0; i < 5; i++) b.add('boulder', pick(rng, BASALT), -0.3 + (i % 3) * 0.2, y + Math.floor(i / 3) * 0.2, -0.3 + (i % 2) * 0.1, 0.32, 0.3, 0.26, rng() * 6);
  b.add('box', '#cfeef0', -0.1, y + 0.05, -0.12, 0.12, 0.42, 0.03, 0.2);
  b.add('cyl16', LAGOON, 0.05, y + 0.01, 0.2, 0.6, 0.008, 0.45);
  b.add('cyl16', BASALT[1], 0.05, y - 0.005, 0.2, 0.68, 0.012, 0.52);
  steam(b, -0.08, y + 0.02, 0.0, rng, 2, 0.3, '#ffffff');
  for (const [x, z] of [[0.4, -0.2], [-0.4, 0.3], [0.38, 0.4]]) jungleTree(b, x, gh(ctx, x, z), z, 0.7, rng);
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.6); fern(b, x, gh(ctx, x, z), z, 0.9, rng); }
}
function uniqueFruitStand(b, rng, top, ctx) {
  const ry = 0.4, y = gh(ctx, 0, 0);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(0, 0, ry, sx * 0.22, sz * 0.12); b.add('cyl6', BAMBOO, p.x, y, p.z, 0.02, 0.36, 0.02); }
  b.add('box', WOOD, 0, y + 0.14, 0, 0.5, 0.03, 0.28, ry);
  b.add('cone4', pick(rng, THATCH), 0, y + 0.36, 0, 0.8, 0.16, 0.5, ry + Math.PI / 4);
  for (let i = 0; i < 18; i++) { const q = loc(0, 0, ry, -0.2 + (i % 6) * 0.08, -0.08 + Math.floor(i / 6) * 0.08); b.add('sphere', pick(rng, ['#f6d24a', '#e8443a', '#f2a23a', '#7a8a3a', '#c9c84a', '#d9a33a']), q.x, y + 0.18, q.z, 0.04); }
  person(b, loc(0, 0, ry, 0, -0.26).x, y, loc(0, 0, ry, 0, -0.26).z, rng, 0.7);
  person(b, loc(0, 0, ry, 0.1, 0.32).x, y, loc(0, 0, ry, 0.1, 0.32).z, rng, 0.7);
  banana(b, -0.42, gh(ctx, -0.42, 0.3), 0.3, 1.1, rng);
  banana(b, 0.42, gh(ctx, 0.42, -0.3), -0.3, 1.1, rng);
}

// Rand einzigartiger Felder: passt sich der Landschaft der Nachbarn an
const RIM = (b) => ({
  peak: (x, y, z, rng, s) => b.add('boulder', pick(rng, BASALT), x, y + 0.03 * s, z, 0.2 * s, 0.12 * s, 0.17 * s, rng() * 6),
  jungle: (x, y, z, rng, s) => fern(b, x, y, z, 0.9 * s, rng),
  beach: (x, y, z, rng, s) => b.add('sphere', pick(rng, ['#f6efe0', '#f2c0b0']), x, y + 0.006, z, 0.03 * s, 0.014, 0.035 * s, rng() * 6),
  huts: (x, y, z, rng, s) => { if (rng() < 0.4) torch(b, x, y, z, 0.8 * s); },
  plantation: (x, y, z, rng, s) => b.add('cone4', '#4f7a3a', x, y, z, 0.08 * s, 0.08 * s, 0.08 * s, rng() * 6),
  lagoon: (x, y, z, rng, s, g) => { if (g.s < 0.5) b.add('sphere', pick(rng, ['#f6efe0', '#e8d6a6']), x, y, z, 0.05 * s, 0.02, 0.05 * s); },
});
const withRim = (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });

// Luft: Glühwürmchen und Blüten-Pollen im warmen Dunst
const tropicAir = makeAmbient([
  { n: 70, W: 36, H: 1.2, size: 0.035, speed: [-0.01, 0.02], sway: 0.8, opacity: 0.85, color: '#fff3a0', flutter: 1.2, glow: true, y0: 0.2 },
  { n: 60, W: 40, H: 1.6, size: 0.016, speed: [0.0, 0.03], sway: 0.4, opacity: 0.45, color: '#ffffff' },
]);

export default {
  id: 'tropen',
  name: 'Französisch-Polynesien',
  blurb: 'Lagunen, Palmen, Dschungel',
  badge: ['#a7f3d0', '#0d9488', '#134e4a'],
  glyph: 'coconut',
  ink: '#FFFFFF',
  background: '#9ad8e6',
  frontierColor: '#ffffff',
  slotColor: '#e6fbff',
  frameColor: '#b8a078',
  defaultType: 'beach',
  start: ['beach', 'jungle', 'huts', 'plantation', 'lagoon', 'peak', 'beach'],
  waterType: 'lagoon',
  mountainType: 'peak',
  relief: { low: '#4f7a34', rock: '#4a4c4a', dark: '#2f312f', snow: '#3f7a30', wet: '#2a3a34', flower: '#6a8a3a', lush: '#2f6a2a' },
  // Basaltgipfel ergrünen: neben Dschungel und Plantagen fast ganz bewachsen ("Schnee" ist hier dichter Bewuchs)
  affinity: { jungle: 'snow', plantation: 'green', huts: 'green', lagoon: 'wet', beach: 'flower' },
  shore: '#efe2bc',
  terrains: {
    beach: { surface: 'sand', name: 'Strand', glyph: 'coconut', ink: '#FFF8E6', rough: 0.92, color: '#e6d4a2', side: '#c2a878', ui: '#e0b84a', weight: 20, deco: decoBeach },
    jungle: { surface: 'moss', name: 'Dschungel', glyph: 'monstera', ink: '#E8FFE0', rough: 0.9, color: '#3f6f2e', side: '#5a4a36', ui: '#2f8a3a', weight: 19, deco: decoJungle },
    huts: { surface: 'dirt', name: 'Pfahldorf', glyph: 'hut', ink: '#FFF4E0', rough: 0.9, color: '#a89a6a', side: '#7a6a4a', ui: '#b8843a', weight: 16, deco: decoHuts },
    plantation: { surface: 'grass', name: 'Plantage', glyph: 'banana', ink: '#FFFBE0', rough: 0.9, color: '#6a8f3a', side: '#6a5a3a', ui: '#9ab83a', weight: 16, deco: decoPlantation },
    lagoon: { surface: 'sand', name: 'Lagune', glyph: 'wave', ink: '#D9FBFF', rough: 0.1, color: LAGOON, side: '#2f9aa0', ui: '#1fb8c0', height: 0.14, weight: 17, deco: decoLagoon },
    peak: { surface: 'rock', name: 'Basaltgipfel', glyph: 'mountain', ink: '#F0FFF4', rough: 0.85, color: '#4f5a4a', side: '#3a3c3a', ui: '#4f6a4a', weight: 12, deco: decoPeak },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { beach: 'Traumstrand', jungle: 'Regenwald', huts: 'Inseldorf', plantation: 'Große Plantage', lagoon: 'Blaue Lagune', peak: 'Vulkangrat' },
  uniqueBase: { color: '#c9b88a', side: '#8a7a5a' },
  uniques: [
    { id: 'hammock', name: 'Hängematte', likes: 'beach', mult: 2, build: uniqueHammock },
    { id: 'gianttree', name: 'Urwaldriese', likes: 'jungle', mult: 3, build: uniqueGiantTree },
    { id: 'totem', name: 'Tiki-Platz', likes: 'huts', mult: 2, build: uniqueTotem },
    { id: 'lighthouse', name: 'Leuchtturm', likes: 'lagoon', mult: 2, build: uniqueLighthouse },
    { id: 'smallfalls', name: 'Kaskade', likes: 'peak', mult: 2, build: uniqueSmallFalls },
    { id: 'fruitstand', name: 'Obststand', likes: 'plantation', mult: 2, build: uniqueFruitStand },
  ].map(withRim),
  ambient: tropicAir,
  // glasklares, sehr helles Lagunenwasser
  water: { absorb: [7, 1.6, 2.2], deep: '#0f7f96', mix: 0.28, gain: 0.45 },
  sky: { top: '#2f8ad8', mid: '#8fd0ee', horizon: '#e8f6f2', fog: '#d8eef0', sun: '#fff6e0', fill: '#bfe2e8', rim: '#fff0d0', clouds: '#ffffff' },
  surfaces: {
    '#ffcf6a': [0.5, 0, 1], '#ff9a3a': [0.5, 0, 1], '#ffd45e': [0.5, 0, 1], '#fff3a0': [0.5, 0, 1],
    '#3cc0c4': [0.1, 0, 0], '#2f8a8a': [0.1, 0, 0], '#cfeef0': [0.15, 0, 0.15], '#e8c25a': [0.3, 1, 0], '#d8b25a': [0.3, 1, 0],
  },
  en: {
    name: 'French Polynesia',
    blurb: 'Lagoons, palms, jungle',
    terrains: { beach: 'Beach', jungle: 'Jungle', huts: 'Stilt village', plantation: 'Plantation', lagoon: 'Lagoon', peak: 'Basalt peak' },
    clusters: { beach: 'Dream beach', jungle: 'Rainforest', huts: 'Island village', plantation: 'Great plantation', lagoon: 'Blue lagoon', peak: 'Volcanic ridge' },
    supers: {
      turtlebeach: 'Turtle Beach', shipwreck: 'Shipwreck', jungletemple: 'Jungle Temple', treehouses: 'Treehouse Village',
      stiltvillage: 'Stilt Village', feast: 'Island Feast', reef: 'Coral Reef', bungalows: 'Overwater Bungalows',
      waterfall: 'Waterfall', guardians: 'Stone Guardians', bananas: 'Banana Harvest', pineapples: 'Pineapple Farm',
    },
    uniques: { hammock: 'Hammock', gianttree: 'Jungle Giant', totem: 'Tiki Circle', lighthouse: 'Lighthouse', smallfalls: 'Cascade', fruitstand: 'Fruit Stand' },
  },
};
