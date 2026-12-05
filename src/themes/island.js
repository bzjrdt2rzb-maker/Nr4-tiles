// Land Island: moosbedeckte Lavafelder, Höfe mit Grassodenhäusern und Islandpferden, dampfende Thermalfelder mit
// Geysiren, bunte Fischerdörfer, Gletscherseen mit Eisbergen und vergletscherte Vulkane.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, steam, lying } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, mid, centroid, axis, lerpP, TRI, LINE3, BENT, L, withRimOf, flatPad,
  person, quad, gable, boat, wall, fence, townDeco, mountainDeco,
} from './common.js';

const MOSS = ['#6a8a4a', '#7a9a54', '#5a7a44'], LAVA = ['#3a3634', '#4a4440', '#2e2a28'];
const SINTER = ['#e0c890', '#d8a860', '#c8d8c0', '#e8e0d0'], HOT = '#5ab8c8';
const ROOFS = ['#c8302a', '#2a5a8a', '#3a7a5a', '#e0a030', '#3a3a40'], WALLS = ['#f0ece4', '#e8d8a0', '#c84a3a', '#5a8ab0', '#f0f0f0'];
const ICE = ['#e8f6fa', '#cfeaf2', '#b8e0ec'], LAKE = '#3a7a90';
const HORSES = ['#8a5a3a', '#e8e0d0', '#3a2e28', '#b8a080', '#6a4a3a'];
const SHEEP = { body: '#ecebe4', head: '#ecebe4', leg: '#4a4440', wool: true, horns: '#c8b898' };
const viking = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: ['#3a4a6a', '#8a3a2a', '#e0d8c8', '#4a5a3a'], hat: pick(rng, ['#c8302a', '#2a5a8a', '#e0d8c8']), hatShape: 'cone', skin: '#f0d8c8' });
const horse = (b, x, y, z, ry, s, rng) => quad(b, x, y, z, ry, s, { body: pick(rng, HORSES), head: undefined, tall: 0.12, len: 0.24, w: 0.09, h: 0.1, neck: 0.05, tail: '#2a2420', ears: '#2a2420' });

function mossBump(b, x, y, z, rng, s = 1) { b.add('puff', pick(rng, MOSS), x, y - 0.01, z, 0.2 * s, 0.08 * s, 0.18 * s, rng() * 6); }
function lavaRock(b, x, y, z, rng, s = 1) { b.add('boulder', pick(rng, LAVA), x, y - 0.02, z, 0.12 * s, 0.09 * s, 0.11 * s, rng() * 6); mossBump(b, x, y + 0.04 * s, z, rng, 0.55 * s); }
// Grassodenhaus: niedrige Wand aus Torf und Stein, Grasdach, weiße Holzgiebel mit Tür und Fenster
function turfHouse(b, ctx, x, z, ry, s = 1, y0) {
  const w = 0.22 * s, d = 0.34 * s, h = 0.1 * s;
  const y = y0 ?? footing(b, ctx, x, z, w, d, ry, LAVA[1]);
  b.add('box', '#6a5a44', x, y, z, w, h, d, ry);
  b.add('roof', MOSS[0], x, y + h - 0.01, z, w * 1.3, 0.16 * s, d * 1.02, ry);
  const g = loc(x, z, ry, 0, d / 2 + 0.002);
  b.add('box', '#f4f0e8', g.x, y, g.z, w * 0.9, h, 0.012, ry);
  b.add('cone4', '#f4f0e8', g.x, y + h, g.z, w * 1.27, 0.155 * s, 0.017, ry + Math.PI / 4);
  b.add('box', '#c8302a', loc(g.x, g.z, ry, 0, 0.006).x, y, loc(g.x, g.z, ry, 0, 0.006).z, 0.05 * s, 0.08 * s, 0.006, ry);
  b.add('box', '#3a4a5a', loc(g.x, g.z, ry, 0, 0.006).x, y + h + 0.03 * s, loc(g.x, g.z, ry, 0, 0.006).z, 0.04 * s, 0.04 * s, 0.006, ry);
  return y;
}
function tinHouse(b, ctx, x, z, ry, rng, s = 1, y) {
  return gable(b, ctx, x, z, (0.24 + rng() * 0.06) * s, 0.18 * s, (0.15 + rng() * 0.05) * s, ry, { wall: pick(rng, WALLS), roof: pick(rng, ROOFS), trim: '#ffffff', chimney: false, y, roofH: 0.11 * s });
}
function church(b, ctx, x, z, ry, s = 1, y0) {
  const y = gable(b, ctx, x, z, 0.36 * s, 0.2 * s, 0.18 * s, ry, { wall: '#f4f4f0', roof: '#c8302a', chimney: false, y: y0 });
  const t = loc(x, z, ry, -0.2 * s, 0);
  b.add('box', '#f4f4f0', t.x, y, t.z, 0.1 * s, 0.3 * s, 0.1 * s, ry);
  b.add('cone4', '#c8302a', t.x, y + 0.3 * s, t.z, 0.15 * s, 0.2 * s, 0.15 * s, ry + Math.PI / 4);
  rod(b, '#d8b25a', t.x, y + 0.5 * s, t.z, t.x, y + 0.56 * s, t.z, 0.006);
  return y;
}
function geyserVent(b, x, y, z, rng, s = 1, erupt = false) {
  b.add('cyl16', pick(rng, SINTER), x, y - 0.01, z, 0.3 * s, 0.025, 0.28 * s);
  b.add('cyl16', HOT, x, y + 0.016, z, 0.14 * s, 0.004, 0.13 * s);
  if (erupt) { b.add('cone8', '#f4fafc', x, y + 0.02, z, 0.08 * s, 0.7 * s, 0.08 * s); b.add('sphere', '#f4fafc', x, y + 0.7 * s, z, 0.2 * s, 0.24 * s, 0.2 * s); steam(b, x, y + 0.75 * s, z, rng, 4, 0.8 * s, '#f4f8fa'); }
  else steam(b, x, y + 0.02, z, rng, 2, 0.35 * s, '#eef4f6');
}
function iceberg(b, x, y, z, rng, s = 1) {
  b.add('cone5', pick(rng, ICE), x, y - 0.06 * s, z, 0.3 * s, 0.24 * s, 0.24 * s, rng() * 6);
  b.add('boulder', ICE[0], x + 0.04 * s, y - 0.04 * s, z, 0.24 * s, 0.1 * s, 0.2 * s, rng() * 6);
}

// ---------- Deko pro Feldart ----------
function decoMoss(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 12 + 8 * c.grow); i++) { const [x, z] = c.pt(); if (rng() < 0.65) mossBump(b, x, top, z, rng, 0.7 + rng() * 0.7); else lavaRock(b, x, top, z, rng, 0.7 + rng() * 0.8); }
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); b.add('sphere', pick(rng, ['#e8e0f0', '#d070b0', '#f0f0f0']), x, top + 0.02, z, 0.025, 0.02, 0.025); }
  if (c.level === 6) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) b.add('boulder', LAVA[k % 3], x + k * 0.06, top - 0.02 + k * 0.06, z, 0.18 - k * 0.04, 0.12, 0.16 - k * 0.04, k); }
}
function decoFarm(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); horse(b, x, top, z, rng() * 6, 0.9, rng); }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.75, SHEEP); }
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, ['#7aa044', '#8ab04a']), x, top, z, 0.08, 0.04, 0.08); }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) lying(b, 'cyl16', '#f0f0ec', x + k * 0.1, top + 0.045, z + (k % 2) * 0.06, 0.09, 0.08, 0.3); }
  if (c.level === 6 || (c.frac === 1 && rng() < 0.5)) { const [x, z] = c.pt(); turfHouse(b, c, x, z, rng() * 6, 1.1); }
  if (c.frac === 1) { const a = rng() * Math.PI, p = loc(0, 0, a, -0.6, -0.3), q = loc(0, 0, a, 0.6, -0.3); fence(b, c, p.x, p.z, q.x, q.z, '#8a7a6a'); }
}
function decoThermal(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 3 + c.grow * 2); i++) { const [x, z] = c.pt(); geyserVent(b, x, top, z, rng, 0.8 + rng() * 0.5, false); }
  for (let i = 0; i < count(c, 8); i++) { const [x, z] = c.pt(); b.add('cyl16', pick(rng, SINTER), x, top - 0.012, z, 0.16 + rng() * 0.2, 0.02, 0.14 + rng() * 0.2); }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); lavaRock(b, x, top, z, rng, 0.6); }
  if (c.level === 6) { const [x, z] = c.pt(); geyserVent(b, x, top, z, rng, 1.2, true); }
}
function decoVillage(b, c) {
  townDeco(b, c, 'village', {
    road: '#7a7672', edge: '#5a5652',
    house: (b2, x, y, z, ry, g, rng) => tinHouse(b2, null, x, z, ry, rng, 1 + 0.4 * g, y),
    plaza: (b2, x, y, z, rng) => church(b2, null, x, z, rng() * 6, 0.8, y),
    street: (b2, x, y, z, rng) => viking(b2, x, y, z, rng, 0.65),
  });
}
function decoLake(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); iceberg(b, x, top, z, rng, 1.6); return; }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); if (rng() < 0.6) iceberg(b, x, top, z, rng, 0.4 + rng() * 0.6); }
  if (c.frac >= 0.5 && rng() < 0.3) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 0.8, { hull: '#c8302a', inner: '#f0f0f0' }); }
}
function decoVolcano(b, c) {
  mountainDeco(b, c, {
    near: ['moss', 'farm', 'thermal'],
    foot: (b2, x, y, z, rng) => mossBump(b2, x, y, z, rng, 1),
    rock: (b2, x, y, z, rng, e) => { if (e < 0.6 && rng() < 0.5) mossBump(b2, x, y, z, rng, 0.8); else lavaRock(b2, x, y, z, rng, 0.8 + rng() * 0.6); },
    top: (b2, c2) => { if (c2.frac === 1 && c2.rng() < 0.4) { const [x, z] = c2.raw(), g = c2.ground(x, z); if (g.e > 0.6) steam(b2, x, g.h, z, c2.rng, 3, 0.6, '#e8eaec'); } },
  });
}
const edgeDeco = {};

// ---------- Speziallandschaften ----------
function buildBasalt(b, pts, rng, ctx) {
  // Basaltsäulen: sechseckige Säulen in Stufen, schwarzer Strand, Brandung
  const m = centroid(pts);
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = m.x + (i + (j % 2) * 0.5) * 0.11, z = m.z + j * 0.095, d = Math.hypot(x - m.x, z - m.z);
    if (d > 0.8) continue;
    const h = 0.6 - d * 0.6 + Math.sin(i * 1.7 + j) * 0.06 + 0.04;
    b.add('cyl6', pick(rng, LAVA), x, gh(ctx, x, z) - 0.04, z, 0.11, h, 0.11, Math.PI / 6);
  }
  for (const p of pts) for (let i = 0; i < 5; i++) { const [x, z] = inHex(rng, 0.6), X = p.x + x, Z = p.z + z; if (Math.hypot(X - m.x, Z - m.z) > 0.85) mossBump(b, X, gh(ctx, X, Z), Z, rng, 1); }
  for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.5, x = m.x + Math.cos(a) * 0.95, z = m.z + Math.sin(a) * 0.85; viking(b, x, gh(ctx, x, z), z, rng); }
}
function buildPuffins(b, pts, rng, ctx) {
  // Vogelklippe: grasbewachsene Felskante, Hunderte Papageitaucher, Fotografen
  const a = pts[0], e = pts[2], ry = axis(a, e);
  // durchgehende Klippe: Felswand mit grüner Grasnarbe obendrauf, Vögel sitzen auf der Kante
  const A = loc(a.x, a.z, ry, -0.4, 0), E = loc(e.x, e.z, ry, 0.4, 0), n = 12, L2 = Math.hypot(E.x - A.x, E.z - A.z);
  for (let k = 0; k < n; k++) { const q = lerpP(A, E, (k + 0.5) / n), y = gh(ctx, q.x, q.z); b.add('box', LAVA[k % 2], q.x, y - 0.05, q.z, L2 / n + 0.02, 0.35, 0.36, ry); b.add('box', MOSS[1], q.x, y + 0.3, q.z, L2 / n + 0.02, 0.03, 0.38, ry); for (const sd of [-1, 1]) b.add('boulder', LAVA[2], loc(q.x, q.z, ry, 0, sd * 0.2).x, y - 0.04, loc(q.x, q.z, ry, 0, sd * 0.2).z, 0.14, 0.16 + rng() * 0.1, 0.1, rng() * 6); }
  for (let k = 0; k < 40; k++) {
    const q = lerpP(A, E, rng()), o = loc(q.x, q.z, ry, 0, (rng() - 0.5) * 0.3), y = gh(ctx, q.x, q.z) + 0.33;
    b.add('sphere', '#1a1a1e', o.x, y + 0.03, o.z, 0.04, 0.06, 0.04);
    b.add('sphere', '#f4f4f0', loc(o.x, o.z, ry, 0, 0.012).x, y + 0.03, loc(o.x, o.z, ry, 0, 0.012).z, 0.03, 0.045, 0.02);
    b.add('cone4', '#f07020', loc(o.x, o.z, ry, 0, 0.025).x, y + 0.055, loc(o.x, o.z, ry, 0, 0.025).z, 0.015, 0.03, 0.015, ry, Math.PI / 2);
  }
  for (let k = 0; k < 2; k++) { const q = loc(pts[1].x, pts[1].z, ry, -0.2 + k * 0.4, 0.5); viking(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
}
function buildTurfFarm(b, pts, rng, ctx) {
  // Torfhof: Reihe von Grassodenhäusern mit weißen Giebeln, Steinmauer, Kirche aus Torf
  const m = centroid(pts), ry = axis(pts[0], pts[1]);
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.36 + k * 0.24, -0.1); turfHouse(b, ctx, q.x, q.z, ry, 1.2); }
  { const q = loc(m.x, m.z, ry, 0.5, 0.5); turfHouse(b, ctx, q.x, q.z, ry + Math.PI / 2, 1.1); const t = loc(q.x, q.z, ry + Math.PI / 2, 0, -0.2); b.add('box', '#f4f0e8', t.x, gh(ctx, t.x, t.z), t.z, 0.06, 0.1, 0.06); b.add('cone4', MOSS[0], t.x, gh(ctx, t.x, t.z) + 0.1, t.z, 0.09, 0.08, 0.09); }
  { const r = 0.85; for (let k = 0; k < 10; k++) { const a0 = k * 0.628, a1 = (k + 1) * 0.628; if (k === 2) continue; wall(b, ctx, m.x + Math.cos(a0) * r, m.z + Math.sin(a0) * r * 0.85, m.x + Math.cos(a1) * r, m.z + Math.sin(a1) * r * 0.85, LAVA[1], 0.08, 0.06); } }
  for (let k = 0; k < 3; k++) { const [x, z] = inHex(rng, 0.4), X = m.x + x, Z = m.z + z + 0.3; quad(b, X, gh(ctx, X, Z), Z, rng() * 6, 0.75, SHEEP); }
  viking(b, m.x, gh(ctx, m.x, m.z + 0.2), m.z + 0.2, rng);
}
function buildHorses(b, pts, rng, ctx) {
  // Pferdetrekking: Herde Islandpferde, Reiter in bunten Pullovern, Rundkoppel
  const m = pts[1];
  for (let k = 0; k < 14; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.55); horse(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 0.9 + rng() * 0.2, rng); }
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, k * 2.1, 0.3, 0), y = gh(ctx, p.x, p.z), ry = k * 2.1 + 1.5; horse(b, p.x, y, p.z, ry, 1.1, rng); person(b, p.x, y + 0.2, p.z, rng, 0.6, { bodies: ['#e8d8c0', '#3a4a6a', '#a03a3a'], hat: '#2a2a2a' }); }
  { const r = 0.45; for (let k = 0; k < 12; k++) { const a0 = k * 0.5236, a1 = (k + 1) * 0.5236; fence(b, ctx, pts[0].x + Math.cos(a0) * r, pts[0].z + Math.sin(a0) * r, pts[0].x + Math.cos(a1) * r, pts[0].z + Math.sin(a1) * r, '#8a7a6a', 2); } }
}
function buildGreatGeyser(b, pts, rng, ctx) {
  const m = centroid(pts), my = gh(ctx, m.x, m.z);
  b.add('cyl16', SINTER[0], m.x, my - 0.02, m.z, 1.2, 0.04, 1.1);
  b.add('cyl16', SINTER[2], m.x, my, m.z, 0.5, 0.03, 0.5);
  b.add('cyl16', HOT, m.x, my + 0.031, m.z, 0.32, 0.004, 0.32);
  b.add('cone8', '#f4fafc', m.x, my + 0.03, m.z, 0.22, 1.5, 0.22);
  b.add('sphere', '#f4fafc', m.x, my + 1.45, m.z, 0.5, 0.5, 0.5);
  b.add('sphere', '#eef6f8', m.x + 0.12, my + 1.25, m.z, 0.36, 0.36, 0.36);
  steam(b, m.x, my + 1.5, m.z, rng, 6, 1.2, '#f4f8fa');
  for (const p of pts) geyserVent(b, p.x + 0.3, gh(ctx, p.x + 0.3, p.z), p.z, rng, 0.9);
  for (let k = 0; k < 8; k++) { const a = k * 0.785, x = m.x + Math.cos(a) * 0.9, z = m.z + Math.sin(a) * 0.8; viking(b, x, gh(ctx, x, z), z, rng, 0.7); }
  for (let k = 0; k < 10; k++) { const a = k * 0.628, p0 = loc(m.x, m.z, a, 0.8, 0), p1 = loc(m.x, m.z, a + 0.628, 0.8, 0); rod(b, '#d8d0c0', p0.x, gh(ctx, p0.x, p0.z) + 0.06, p0.z, p1.x, gh(ctx, p1.x, p1.z) + 0.06, p1.z, 0.006); b.add('box', '#d8d0c0', p0.x, gh(ctx, p0.x, p0.z), p0.z, 0.012, 0.07, 0.012); }
}
function buildBlueLagoon(b, pts, rng, ctx) {
  // milchig-blaues Thermalbad zwischen Lavafelsen, Badende, Steg, Badehaus
  const m = mid(pts), my = gh(ctx, m.x, m.z);
  for (const p of pts) { b.add('cyl16', '#9ad8e0', p.x, gh(ctx, p.x, p.z) - 0.005, p.z, 1.2, 0.01, 1.0); steam(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 3, 0.5, '#f0f6f8'); }
  for (let k = 0; k < 16; k++) { const p = pick(rng, pts), a = rng() * 6, x = p.x + Math.cos(a) * 0.6, z = p.z + Math.sin(a) * 0.5; lavaRock(b, x, gh(ctx, x, z), z, rng, 1.4); }
  for (let k = 0; k < 10; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.4), X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z); b.add('sphere', '#f0d0b8', X, y + 0.03, Z, 0.06); b.add('sphere', '#f0f0f0', X, y + 0.01, Z, 0.06, 0.03, 0.06); }
  { const h = loc(m.x, m.z, 0.4, 0, -0.75), y = footing(b, ctx, h.x, h.z, 0.5, 0.24, 0.4, LAVA[0]); b.add('box', '#3a3a40', h.x, y, h.z, 0.5, 0.16, 0.24, 0.4); b.add('box', '#9ad8e0', loc(h.x, h.z, 0.4, 0, 0.121).x, y + 0.03, loc(h.x, h.z, 0.4, 0, 0.121).z, 0.4, 0.1, 0.006, 0.4); b.add('box', '#2a2a30', h.x, y + 0.16, h.z, 0.54, 0.02, 0.28, 0.4); }
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, 0.4, -0.25 + k * 0.1, -0.5); b.add('box', '#8a6a4a', q.x, my + 0.01, q.z, 0.1, 0.02, 0.12, 0.4); }
}
function buildChurch(b, pts, rng, ctx) {
  // Dorfkirche auf dem Hügel mit Friedhof, Pfarrhaus und Weg mit Lavasteinen
  const m = centroid(pts), ry = axis(pts[0], pts[1]);
  church(b, ctx, pts[0].x, pts[0].z, ry, 1.6);
  tinHouse(b, ctx, pts[1].x, pts[1].z, ry + Math.PI, rng, 1.3);
  for (let k = 0; k < 8; k++) { const q = loc(pts[2].x, pts[2].z, ry, -0.3 + (k % 4) * 0.2, -0.15 + Math.floor(k / 4) * 0.3), y = gh(ctx, q.x, q.z); b.add('box', '#f0f0f0', q.x, y, q.z, 0.015, 0.12, 0.015); b.add('box', '#f0f0f0', q.x, y + 0.08, q.z, 0.06, 0.015, 0.015, ry); }
  { const r = 0.42; const p = pts[2]; for (let k = 0; k < 8; k++) { const a0 = k * 0.785, a1 = (k + 1) * 0.785; wall(b, ctx, p.x + Math.cos(a0) * r, p.z + Math.sin(a0) * r, p.x + Math.cos(a1) * r, p.z + Math.sin(a1) * r, LAVA[1], 0.06, 0.05); } }
  for (let k = 0; k < 3; k++) viking(b, m.x + (k - 1) * 0.15, gh(ctx, m.x + (k - 1) * 0.15, m.z), m.z, rng);
}
function buildHarbour(b, pts, rng, ctx) {
  // Fischerhafen: Kai mit Holzpfählen, rote Fischerboote, Fischtrockengestelle, Lagerhaus
  const a = pts[0], e = pts[2], ry = axis(a, e);
  for (let k = 0; k < 3; k++) { const q = lerpP(a, e, 0.1 + k * 0.4), y = gh(ctx, q.x, q.z); for (let j = 0; j < 4; j++) { const f = loc(q.x, q.z, ry, -0.15 + j * 0.1, 0.3); rod(b, '#6a5a4a', f.x, y, f.z, f.x, y + 0.18, f.z, 0.015, 'box'); } rod(b, '#6a5a4a', loc(q.x, q.z, ry, -0.15, 0.3).x, y + 0.18, loc(q.x, q.z, ry, -0.15, 0.3).z, loc(q.x, q.z, ry, 0.15, 0.3).x, y + 0.18, loc(q.x, q.z, ry, 0.15, 0.3).z, 0.012, 'box'); for (let j = 0; j < 6; j++) { const f = loc(q.x, q.z, ry, -0.13 + j * 0.05, 0.3); b.add('box', '#d8c8a8', f.x, y + 0.08, f.z, 0.02, 0.1, 0.04, ry); } }
  { const w = pts[1]; gable(b, ctx, w.x, w.z, 0.5, 0.3, 0.22, ry, { wall: '#c84a3a', roof: '#3a3a40', chimney: false }); }
  for (let k = 0; k < 3; k++) { const q = loc(e.x, e.z, ry, -0.3 + k * 0.3, -0.45); boat(b, q.x, gh(ctx, q.x, q.z), q.z, ry + Math.PI / 2, 1.1, { hull: pick(rng, ['#c8302a', '#2a5a8a', '#f0f0f0']), inner: '#e8e0d0' }); }
  for (let k = 0; k < 3; k++) { const q = lerpP(a, e, 0.2 + k * 0.3); viking(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
}
function buildIceLagoon(b, pts, rng) {
  // Gletscherlagune: Gletscherzunge mit blauen Spalten, viele treibende Eisberge, Robben auf Schollen
  const top = pts[0].top, s = pts[0], ry = axis(pts[0], pts[1]);
  b.add('dome', ICE[0], s.x, top - 0.1, s.z, 1.5, 0.5, 1.2, ry);
  for (let k = 0; k < 6; k++) { const q = loc(s.x, s.z, ry, -0.4 + k * 0.16, 0.3); b.add('box', '#7ac0d8', q.x, top + 0.02, q.z, 0.02, 0.1, 0.3, ry + 0.3); }
  for (let k = 0; k < 12; k++) { const p = pick(rng, pts.slice(1)), [x, z] = inHex(rng, 0.55); iceberg(b, p.x + x, top, p.z + z, rng, 0.5 + rng() * 0.9); }
  for (let k = 0; k < 3; k++) { const p = pts[1 + (k % 2)], [x, z] = inHex(rng, 0.4); b.add('cyl16', ICE[1], p.x + x, top - 0.01, p.z + z, 0.24, 0.03, 0.2); b.add('sphere', '#6a6a70', p.x + x, top + 0.05, p.z + z, 0.08, 0.06, 0.16, rng() * 6); }
  boat(b, pts[2].x, top, pts[2].z, 1, 1.4, { hull: '#f0a020', inner: '#3a3a3a' });
}
function buildWhales(b, pts, rng) {
  // Walbeobachtung: Buckelwal springt, Fluke taucht ab, Beobachtungsschiff
  const top = pts[0].top, a = pts[0], e = pts[2], ry = axis(a, e), W = '#3a4050';
  { const p = loc(a.x, a.z, ry, 0.3, 0); rod(b, W, p.x, top - 0.1, p.z, loc(p.x, p.z, ry, 0.25, 0).x, top + 0.55, loc(p.x, p.z, ry, 0.25, 0).z, 0.26, 'cyl16'); const h = loc(p.x, p.z, ry, 0.27, 0); b.add('sphere', W, h.x, top + 0.58, h.z, 0.26, 0.22, 0.26); for (const s of [-1, 1]) { const f = loc(p.x, p.z, ry, 0.15, s * 0.15); b.add('box', '#e8e8f0', f.x, top + 0.3, f.z, 0.06, 0.3, 0.02, ry, 0, s * 0.6); } b.add('torus', '#e8f4f8', p.x, top, p.z, 0.8, 0.5, 0.8); steam(b, p.x, top, p.z, rng, 4, 0.5, '#ffffff'); }
  { const p = pts[1]; b.add('cyl16', W, p.x, top - 0.1, p.z, 0.08, 0.2, 0.06); for (const s of [-1, 1]) { const f = loc(p.x, p.z, ry, 0, s * 0.1); b.add('box', W, f.x, top + 0.08, f.z, 0.06, 0.03, 0.2, ry, s * 0.3); } }
  { const p = e; b.add('box', '#f0f0f0', p.x, top - 0.04, p.z, 0.2, 0.12, 0.6, ry + 1); b.add('box', '#2a5a8a', p.x, top + 0.08, p.z, 0.16, 0.12, 0.24, ry + 1); for (let k = 0; k < 4; k++) { const q = loc(p.x, p.z, ry + 1, (k % 2 ? 1 : -1) * 0.06, -0.18 + k * 0.05); person(b, q.x, top + 0.08, q.z, rng, 0.5, { bodies: ['#e0302a', '#f0a020', '#2a5a8a'] }); } }
}
function buildEruption(b, pts, rng, ctx) {
  // Vulkanausbruch: Krater mit glühender Lava, Fontänen, Lavastrom den Hang hinab, Aschewolke
  const m = mid(pts), y = gh(ctx, m.x, m.z);
  b.add('cone8', LAVA[0], m.x, y - 0.1, m.z, 0.9, 0.4, 0.9);
  b.add('cyl16', '#ff6a1a', m.x, y + 0.28, m.z, 0.3, 0.02, 0.3);
  for (let k = 0; k < 6; k++) { const a = k * 1.05, p = loc(m.x, m.z, a, 0.06, 0); b.add('sphere', pick(rng, ['#ff8a2a', '#ffc04a', '#ff5a1a']), p.x, y + 0.4 + rng() * 0.4, p.z, 0.08 + rng() * 0.06); }
  steam(b, m.x, y + 0.6, m.z, rng, 6, 1.4, '#6a6a6e');
  const e = pts[2]; for (let k = 0; k < 12; k++) { const q = lerpP(m, e, 0.15 + k * 0.07), qy = gh(ctx, q.x, q.z); b.add('box', k % 2 ? '#ff6a1a' : '#e04a10', q.x, qy - 0.01, q.z, 0.12, 0.03, 0.14, axis(m, e) + Math.sin(k) * 0.3); }
  for (let k = 0; k < 2; k++) { const p = loc(pts[0].x, pts[0].z, k, 0.3, 0); viking(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.75); }
}
function buildWaterfall(b, pts, rng, ctx) {
  // Wasserfall über eine Basaltkante in eine Schlucht, Regenbogen, Aussichtspfad
  const a = pts[0], e = pts[2], ry = axis(a, e), m = mid(pts), y = gh(ctx, m.x, m.z);
  b.add('box', LAVA[1], m.x, y - 0.05, m.z, 0.8, 0.7, 0.24, ry);
  for (let k = 0; k < 7; k++) { const q = loc(m.x, m.z, ry, -0.36 + k * 0.12, 0.13); b.add('cyl6', LAVA[k % 3], q.x, y - 0.05, q.z, 0.12, 0.66 + (k % 2) * 0.04, 0.12, Math.PI / 6); }
  b.add('box', '#5ab0d0', m.x, y + 0.65, m.z, 0.5, 0.02, 0.4, ry);
  { const f = loc(m.x, m.z, ry, 0, 0.2); b.add('box', '#e8f4f8', f.x, y - 0.05, f.z, 0.42, 0.72, 0.05, ry); b.add('cyl16', '#9ad0e0', loc(f.x, f.z, ry, 0, 0.25).x, y - 0.03, loc(f.x, f.z, ry, 0, 0.25).z, 0.8, 0.02, 0.5); steam(b, loc(f.x, f.z, ry, 0, 0.15).x, y, loc(f.x, f.z, ry, 0, 0.15).z, rng, 5, 0.7, '#ffffff'); }
  { const c = loc(m.x, m.z, ry, 0, 0.5), rb = ['#ff6a6a', '#ffb84a', '#ffe28a', '#7ae07a', '#7ab8ff']; rb.forEach((col, i) => b.add('torus', col, c.x, y + 0.02, c.z, 0.7 - i * 0.04, 0.2, 0.7 - i * 0.04, ry, Math.PI / 2)); }
  for (let k = 0; k < 3; k++) { const q = lerpP(a, e, 0.15 + k * 0.35); viking(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
}

const LANDMARKS = [
  L('basalt', 'Basaltsäulen', TRI, 'moss', buildBasalt),
  L('puffins', 'Vogelklippe', LINE3, 'moss', buildPuffins),
  L('turffarm', 'Torfhof', TRI, 'farm', buildTurfFarm),
  L('horses', 'Islandpferde', LINE3, 'farm', buildHorses),
  L('greatgeyser', 'Großer Geysir', TRI, 'thermal', buildGreatGeyser),
  L('bluelagoon', 'Blaue Lagune', BENT, 'thermal', buildBlueLagoon),
  L('church', 'Dorfkirche', TRI, 'village', buildChurch),
  L('harbour', 'Fischerhafen', LINE3, 'village', buildHarbour),
  L('icelagoon', 'Gletscherlagune', TRI, 'lake', buildIceLagoon),
  L('whales', 'Walbeobachtung', LINE3, 'lake', buildWhales),
  L('eruption', 'Vulkanausbruch', BENT, 'volcano', buildEruption),
  L('waterfall', 'Wasserfall', LINE3, 'volcano', buildWaterfall),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'volcano') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniquePlaneWreck(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0), ry = 0.5;
  lying(b, 'cyl16', '#b8bcc0', 0, y + 0.1, 0, 0.22, 0.9, ry);
  for (const s of [-1, 1]) { const w = loc(0, 0, ry, 0.05, s * 0.3); b.add('box', '#a8acb0', w.x, y + 0.01, w.z, 0.2, 0.02, 0.4, ry, 0.1 * s); }
  b.add('box', '#a8acb0', loc(0, 0, ry, -0.42, 0).x, y + 0.12, loc(0, 0, ry, -0.42, 0).z, 0.12, 0.18, 0.015, ry);
  for (let i = 0; i < 8; i++) { const [x, z] = inHex(rng, 0.6); lavaRock(b, x, gh(ctx, x, z), z, rng, 0.8); }
  viking(b, 0.3, gh(ctx, 0.3, 0.35), 0.35, rng);
}
function uniqueElfHouse(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('boulder', LAVA[1], 0, y - 0.05, 0, 0.7, 0.4, 0.6, 0.3);
  mossBump(b, 0, y + 0.3, 0, rng, 2.2);
  for (let k = 0; k < 3; k++) { const q = loc(0, 0, k * 0.9 - 0.9, 0.36, 0); const qy = gh(ctx, q.x, q.z); b.add('box', pick(rng, ['#f4f0e8', '#c8302a', '#5a8ab0']), q.x, qy, q.z, 0.08, 0.07, 0.07, k * 0.9 - 0.9 + Math.PI / 2); b.add('roof', '#c8302a', q.x, qy + 0.07, q.z, 0.1, 0.05, 0.08, k * 0.9 - 0.9); }
}
function uniqueHotPot(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', LAVA[1], 0, y, 0, 0.6, 0.1, 0.6);
  b.add('cyl16', HOT, 0, y + 0.101, 0, 0.5, 0.004, 0.5);
  steam(b, 0, y + 0.1, 0, rng, 4, 0.5, '#f0f4f6');
  for (let k = 0; k < 3; k++) { const a = k * 2.1; b.add('sphere', '#f0d0b8', Math.cos(a) * 0.15, y + 0.13, Math.sin(a) * 0.15, 0.06); b.add('dome', pick(rng, ['#c8302a', '#2a5a8a']), Math.cos(a) * 0.15, y + 0.15, Math.sin(a) * 0.15, 0.06, 0.04, 0.06); }
  for (let k = 0; k < 6; k++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.4) lavaRock(b, x, gh(ctx, x, z), z, rng, 0.8); }
}
function uniqueVikingShip(b, rng, top) {
  const ry = 0.4, C = '#6a4a2e';
  b.add('box', C, 0, top - 0.05, 0, 0.2, 0.1, 0.9, ry);
  for (const s of [-1, 1]) { const e = loc(0, 0, ry, 0, s * 0.45); rod(b, C, e.x, top, e.z, loc(e.x, e.z, ry, 0, s * 0.1).x, top + 0.25, loc(e.x, e.z, ry, 0, s * 0.1).z, 0.05, 'cyl8'); }
  for (let k = 0; k < 6; k++) { const q = loc(0, 0, ry, (k % 2 ? 1 : -1) * 0.105, -0.3 + Math.floor(k / 2) * 0.3); b.add('cyl16', pick(rng, ['#c8302a', '#e0c040', '#2a5a8a']), q.x, top + 0.02, q.z, 0.1, 0.1, 0.012, ry + Math.PI / 2, 0, Math.PI / 2); }
  rod(b, C, 0, top, 0, 0, top + 0.7, 0, 0.025);
  b.add('box', '#c8302a', loc(0, 0, ry, 0.01, 0).x, top + 0.25, loc(0, 0, ry, 0.01, 0).z, 0.38, 0.4, 0.01, ry + Math.PI / 2);
  for (let k = 0; k < 3; k++) b.add('box', '#f0ece0', loc(0, 0, ry, 0.012, 0).x, top + 0.3 + k * 0.12, loc(0, 0, ry, 0.012, 0).z, 0.38, 0.05, 0.004, ry + Math.PI / 2);
}
function uniqueTrollRock(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('boulder', LAVA[1], 0, y - 0.05, 0, 0.6, 0.5, 0.5, 0.2);
  b.add('boulder', LAVA[0], 0.05, y + 0.38, 0, 0.36, 0.32, 0.32, 1.1);
  b.add('cone4', LAVA[2], 0.2, y + 0.5, 0.1, 0.12, 0.14, 0.1, 0.6, Math.PI / 2);
  mossBump(b, 0, y + 0.66, 0, rng, 1.4);
  for (const k of [-1, 1]) b.add('sphere', '#f0e8c0', 0.12, y + 0.56, 0.05 + k * 0.06, 0.035);
  for (let i = 0; i < 8; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.4) mossBump(b, x, gh(ctx, x, z), z, rng, 1); }
}
function uniqueOrangeLighthouse(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.3, 0.3, 0, LAVA[1]);
  b.add('box', '#f07a20', 0, y, 0, 0.24, 0.6, 0.24);
  b.add('box', '#3a3a3a', 0, y + 0.6, 0, 0.3, 0.02, 0.3);
  b.add('box', '#ffe8a0', 0, y + 0.62, 0, 0.16, 0.1, 0.16);
  b.add('cone4', '#c8302a', 0, y + 0.72, 0, 0.24, 0.1, 0.24, Math.PI / 4);
  viking(b, 0.3, gh(ctx, 0.3, 0.3), 0.3, rng);
}

const RIM = (b) => ({
  moss: (x, y, z, rng, s) => mossBump(b, x, y, z, rng, s),
  farm: (x, y, z, rng, s) => b.add('puff', '#7aa044', x, y, z, 0.08 * s, 0.04 * s, 0.08 * s),
  thermal: (x, y, z, rng, s) => b.add('cyl16', pick(rng, SINTER), x, y - 0.012, z, 0.16 * s, 0.02, 0.14 * s),
  village: (x, y, z, rng, s) => { if (rng() < 0.5) lavaRock(b, x, y, z, rng, 0.5 * s); },
  lake: (x, y, z, rng, s, g) => { if (g.s > 0.5) iceberg(b, x, y, z, rng, 0.3 * s); },
  volcano: (x, y, z, rng, s) => lavaRock(b, x, y, z, rng, 0.7 * s),
});
const withRim = withRimOf(RIM);

const icelandAir = makeAmbient([
  { n: 110, W: 36, H: 2.2, size: 0.035, speed: [-0.06, -0.02], sway: 0.6, opacity: 0.85, color: '#ffffff', flutter: 0.6, y0: 0.1 },
  { n: 30, W: 36, H: 2.4, size: 0.06, speed: [0.005, 0.02], sway: 0.3, opacity: 0.35, color: '#9af0c8', glow: true, flutter: 0.2, y0: 1.2 },
]);

export default {
  id: 'island',
  name: 'Island',
  blurb: 'Geysire, Gletscher, Vulkane',
  badge: ['#a5f3fc', '#0e7490', '#164e63'],
  glyph: 'geyser',
  ink: '#FFFFFF',
  background: '#b4c8d4',
  frontierColor: '#ffffff',
  slotColor: '#eef6fa',
  frameColor: '#6a7a88',
  defaultType: 'moss',
  start: ['moss', 'farm', 'thermal', 'village', 'lake', 'volcano', 'moss'],
  waterType: 'lake',
  mountainType: 'volcano',
  relief: { low: '#4a4a3a', rock: '#4a4642', dark: '#2e2a28', snow: '#f4f8fa', wet: '#2e3236', flower: '#6a7a44', lush: '#5a7a44' },
  affinity: { moss: 'green', farm: 'green', thermal: 'snow', lake: 'wet' },
  shore: '#3a3634',
  terrains: {
    moss: { surface: 'moss', name: 'Moosfeld', glyph: 'volcano', ink: '#EEFFE0', rough: 0.95, color: '#5a7244', side: '#3a3634', ui: '#5a8a3a', weight: 20, deco: decoMoss },
    farm: { surface: 'grass', name: 'Hof', glyph: 'sheep', ink: '#F4FFE8', rough: 0.9, color: '#6a9a44', side: '#4a4432', ui: '#7a9a3a', weight: 17, deco: decoFarm },
    thermal: { surface: 'dirt', name: 'Thermalfeld', glyph: 'geyser', ink: '#F0FCFF', rough: 0.8, color: '#b8a888', side: '#6a5a4a', ui: '#3ab0c8', weight: 15, deco: decoThermal },
    village: { surface: 'dirt', name: 'Fischerdorf', glyph: 'house', ink: '#FFF4F0', rough: 0.88, color: '#8a8a80', side: '#5a5a52', ui: '#c8302a', weight: 16, deco: decoVillage },
    lake: { surface: 'sand', name: 'Gletschersee', glyph: 'wave', ink: '#E0F8FF', rough: 0.1, color: LAKE, side: '#2a4a5a', ui: '#3a8ab0', height: 0.14, weight: 16, deco: decoLake },
    volcano: { surface: 'rock', name: 'Gletschervulkan', glyph: 'mountain', ink: '#F4F8FF', rough: 0.85, color: '#4a4642', side: '#2e2a28', ui: '#5a6270', weight: 12, deco: decoVolcano },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { moss: 'Lavawüste', farm: 'Weideland', thermal: 'Dampftal', village: 'Hafenstadt', lake: 'Gletscherbucht', volcano: 'Eiskappe' },
  uniqueBase: { color: '#6a7a54', side: '#3a3634' },
  uniques: [
    { id: 'planewreck', name: 'Flugzeugwrack', likes: 'moss', mult: 2, build: uniquePlaneWreck },
    { id: 'elfhouse', name: 'Elfenfelsen', likes: 'farm', mult: 2, build: uniqueElfHouse },
    { id: 'hotpot', name: 'Heiße Quelle', likes: 'thermal', mult: 2, build: uniqueHotPot },
    { id: 'lighthouse', name: 'Leuchtturm', likes: 'village', mult: 2, build: uniqueOrangeLighthouse },
    { id: 'vikingship', name: 'Wikingerschiff', likes: 'lake', mult: 3, build: uniqueVikingShip },
    { id: 'trollrock', name: 'Trollfelsen', likes: 'volcano', mult: 2, build: uniqueTrollRock, pad: 0.55 },
  ].map(withRim),
  ambient: icelandAir,
  water: { absorb: [9, 3, 2.6], deep: '#1a3a48', mix: 0.36, gain: 0.34 },
  // Himmel/Licht: blasses Nordlicht, tiefe Sonne, klare kalte Luft
  sky: { top: '#3a6a9a', mid: '#a0c0d4', horizon: '#e8ece0', fog: '#d8e0e2', sun: '#ffe8c8', fill: '#b8d0e0', rim: '#c8f0e0', clouds: '#f8fafc' },
  surfaces: {
    '#ffd45e': [0.5, 0, 1], '#ffe8a0': [0.4, 0, 0.8], '#ff6a1a': [0.4, 0, 1], '#ff8a2a': [0.4, 0, 1], '#ffc04a': [0.4, 0, 1], '#ff5a1a': [0.4, 0, 1], '#e04a10': [0.5, 0, 0.6],
    '#5ab8c8': [0.1, 0, 0], '#9ad8e0': [0.15, 0, 0], '#3a7a90': [0.1, 0, 0], '#e8f6fa': [0.2, 0, 0], '#cfeaf2': [0.2, 0, 0], '#b8e0ec': [0.2, 0, 0], '#d8b25a': [0.3, 1, 0],
  },
  en: {
    name: 'Iceland',
    blurb: 'Geysers, glaciers, volcanoes',
    terrains: { moss: 'Moss field', farm: 'Farm', thermal: 'Geothermal field', village: 'Fishing village', lake: 'Glacier lake', volcano: 'Glacier volcano' },
    clusters: { moss: 'Lava desert', farm: 'Grazing land', thermal: 'Steam valley', village: 'Harbour town', lake: 'Glacier bay', volcano: 'Ice cap' },
    supers: {
      basalt: 'Basalt Columns', puffins: 'Bird Cliff', turffarm: 'Turf Farm', horses: 'Icelandic Horses',
      greatgeyser: 'Great Geyser', bluelagoon: 'Blue Lagoon', church: 'Village Church', harbour: 'Fishing Harbour',
      icelagoon: 'Glacier Lagoon', whales: 'Whale Watching', eruption: 'Eruption', waterfall: 'Waterfall',
    },
    uniques: { planewreck: 'Plane Wreck', elfhouse: 'Elf Rock', hotpot: 'Hot Spring', lighthouse: 'Lighthouse', vikingship: 'Viking Ship', trollrock: 'Troll Rock' },
  },
};
