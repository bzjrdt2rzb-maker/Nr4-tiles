// Land Schottland: violette Heide mit Ginster und Disteln, Glens mit Waldkiefern und Rothirschen, grüne Weiden mit
// Schafen, Hochlandrindern und Trockenmauern, graue Steindörfer, dunkle Lochs und die Highlands.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, steam, shade, lying } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, lerpP, TRI, LINE3, BENT, RHOMB, L, withRimOf, flatPad,
  person, quad, gable, conifer, bush, boat, reeds, wall, townDeco, mountainDeco,
} from './common.js';

const HEATHER = ['#8a4a8a', '#9a5aa0', '#7a4a7a', '#a868a8'];
const GORSE = '#e0c030', GREEN = ['#4a6a34', '#5a7a3a'];
const PINE = { greens: ['#2e4e34', '#3a5a3a', '#2a4430'], trunk: '#9a5a3a' };
const STONE = ['#8a8680', '#7a766e', '#9a968e'], SLATE = '#3a3e46', WHITE = '#ece8e0';
const TARTAN = ['#a03a3a', '#2a5a3a', '#2a3a6a', '#6a3a5a'];
const LOCH = '#3a6a80';
const SHEEP = { body: '#ecebe4', head: '#2a2624', leg: '#2a2624', wool: true, ears: '#2a2624' };
const COO = { body: '#b0603a', head: '#a05a34', leg: '#6a3a24', wool: true, horns: '#e8e0c8', len: 0.28, w: 0.15, h: 0.13, tall: 0.06 };
const DEER = { body: '#8a5a3a', head: '#7a4a2e', leg: '#5a3a24', horns: '#d8c8a8', tall: 0.12, len: 0.2, w: 0.08, h: 0.08, neck: 0.04 };
const scot = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: TARTAN, hatShape: 'cap', hat: '#2a2a3a' });

function heather(b, x, y, z, rng, s = 1) { b.add('puff', pick(rng, HEATHER), x, y + 0.015 * s, z, 0.13 * s, 0.07 * s, 0.12 * s, rng() * 6); }
function thistle(b, x, y, z, rng, s = 1) { rod(b, '#5a7a4a', x, y, z, x, y + 0.12 * s, z, 0.01 * s); b.add('sphere', '#8a4aa0', x, y + 0.13 * s, z, 0.04 * s); }
function cairn(b, x, y, z, rng, s = 1) { for (let k = 0; k < 4; k++) b.add('boulder', pick(rng, STONE), x, y + k * 0.05 * s, z, (0.14 - k * 0.03) * s, 0.07 * s, (0.13 - k * 0.03) * s, rng() * 6); }
function cottage(b, ctx, x, z, ry, rng, s = 1, y) {
  const w = (0.28 + rng() * 0.08) * s, d = 0.18 * s, h = 0.14 * s;
  return gable(b, ctx, x, z, w, d, h, ry, { wall: rng() < 0.4 ? WHITE : pick(rng, STONE), roof: rng() < 0.2 ? '#b0985a' : SLATE, chimney: '#7a766e', door: pick(rng, ['#2a4a6a', '#8a2a2a', '#2a5a3a']), y });
}
function castleTower(b, x, y, z, r, h, rng, roof = SLATE) {
  b.add('cyl16', pick(rng, STONE), x, y, z, r * 2, h, r * 2);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b.add('box', STONE[0], x + Math.cos(a) * r * 0.9, y + h, z + Math.sin(a) * r * 0.9, 0.05, 0.05, 0.05, -a); }
  if (roof) b.add('cone8', roof, x, y + h, z, r * 1.7, r * 2.4, r * 1.7);
  for (let k = 0; k < 3; k++) { const a = k * 2.1; b.add('box', '#2a2a30', x + Math.cos(a) * r * 1.01, y + h * 0.6, z + Math.sin(a) * r * 1.01, 0.03, 0.06, 0.012, -a + Math.PI / 2); }
}

// ---------- Deko pro Feldart ----------
function decoHeather(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 18 + 10 * c.grow); i++) { const [x, z] = c.pt(); heather(b, x, top, z, rng, 0.8 + rng() * 0.6); }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.pt(); if (rng() < 0.6) bush(b, x, top, z, 1.1, rng, [GORSE, '#d0b028']); else thistle(b, x, top, z, rng); }
  if (rng() < 0.5) { const [x, z] = c.pt(); const s = 0.08 + rng() * 0.08; b.add('boulder', pick(rng, STONE), x, top - 0.02, z, s, s * 0.7, s, rng() * 6); }
  if (c.level === 6) { const [x, z] = c.pt(); cairn(b, x, top, z, rng, 1.2); }
}
function decoGlen(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.5 * c.grow, n = c.level === 6 ? 7 : count(c, c.level >= 3 ? 6 : 4);
  for (const [x, z] of spreadIn(c, n, 0.24)) conifer(b, x, top, z, (0.75 + rng() * 0.35) * g, rng, PINE);
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); if (rng() < 0.5) b.add('cone4', pick(rng, ['#5a7a3a', '#6a8a44']), x, top, z, 0.12, 0.08, 0.12, rng() * 6); else heather(b, x, top, z, rng, 0.7); }
  if (c.level === 6 && rng() < 0.7) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 1.1, DEER); }
}
function decoPasture(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 5 + 3 * c.grow); i++) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.8, SHEEP); }
  if (rng() < 0.5) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.9, COO); }
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); if (rng() < 0.5) thistle(b, x, top, z, rng, 0.8); else b.add('puff', pick(rng, GREEN), x, top, z, 0.1, 0.05, 0.1); }
  if (c.frac === 1) {
    // Trockenmauern teilen die Weide in Koppeln
    const a = rng() * Math.PI, p = loc(0, 0, a, -0.7, 0), q = loc(0, 0, a, 0.7, 0);
    wall(b, c, p.x, p.z, q.x, q.z, STONE[1], 0.06, 0.05);
  }
  if (c.level === 6) { const [x, z] = c.pt(); cottage(b, c, x, z, rng() * 6, rng, 0.8, top); }
}
function decoVillage(b, c) {
  townDeco(b, c, 'village', {
    road: '#8a8478', edge: '#6a665e',
    house: (b2, x, y, z, ry, g, rng) => { cottage(b2, null, x, z, ry, rng, 1 + 0.4 * g, y); if (g > 0.5 && rng() < 0.5) cottage(b2, null, loc(x, z, ry, 0.34 * (1 + 0.4 * g), 0).x, loc(x, z, ry, 0.34 * (1 + 0.4 * g), 0).z, ry, rng, 1 + 0.4 * g, y); },
    plaza: (b2, x, y, z, rng) => { b2.add('cyl16', STONE[0], x, y, z, 0.16, 0.06, 0.16); rod(b2, STONE[2], x, y + 0.06, z, x, y + 0.3, z, 0.04, 'box'); b2.add('box', STONE[2], x, y + 0.24, z, 0.12, 0.03, 0.03); b2.add('sphere', '#d8b25a', x, y + 0.32, z, 0.04); scot(b2, x + 0.12, y, z + 0.05, rng, 0.7); },
    street: (b2, x, y, z, rng) => scot(b2, x, y, z, rng, 0.65),
  });
}
function decoLoch(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    const [x, z] = c.pt();
    b.add('dome', STONE[1], x, top - 0.08, z, 0.56, 0.2, 0.48);
    b.add('dome', '#5a6a3a', x, top - 0.05, z, 0.46, 0.18, 0.38);
    conifer(b, x, top + 0.02, z, 0.55, rng, PINE);
    heather(b, x + 0.1, top + 0.01, z + 0.05, rng, 0.8);
    return;
  }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.pt(); reeds(b, x, top, z, rng, 1, '#6a7a4a'); }
  if (c.frac >= 0.5 && rng() < 0.4) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 0.8, { hull: '#6a4a3a', person: TARTAN[0], rng }); }
}
function decoHighland(b, c) {
  mountainDeco(b, c, {
    near: ['glen', 'heather', 'pasture'],
    foot: (b2, x, y, z, rng, fo) => { if (rng() < 0.5 * fo && c.ground(x, z).e < 0.6) conifer(b2, x, y, z, 0.6, rng, PINE); else heather(b2, x, y + 0.02, z, rng, 1); },
    rock: (b2, x, y, z, rng, e) => { if (e < 1 && rng() < 0.4) heather(b2, x, y, z, rng, 0.8); else { const s = 0.07 + rng() * 0.1; b2.add('boulder', pick(rng, STONE), x, y - 0.02, z, s, s * 0.7, s, rng() * 6); } },
    top: (b2, c2) => { if (c2.frac === 1 && c2.rng() < 0.3) { const [x, z] = c2.raw(), g = c2.ground(x, z); if (g.s < 0.05) quad(b2, x, g.h, z, c2.rng() * 6, 1, DEER); } },
  });
}

const edgeDeco = {
  glen(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.5) return;
    const g = ctx.ground(x, z);
    if (g.s > 0.05 || g.e > 0.05) return;
    conifer(b, x, g.h, z, (big ? 0.85 : 0.7) * (1 + 0.3 * ctx.grow), rng, PINE);
  },
};

// ---------- Speziallandschaften ----------
function buildStandingStones(b, pts, rng, ctx) {
  const m = centroid(pts), my = gh(ctx, m.x, m.z);
  for (let k = 0; k < 13; k++) { const a = (k / 13) * Math.PI * 2, x = m.x + Math.cos(a) * 0.8, z = m.z + Math.sin(a) * 0.7, y = gh(ctx, x, z); b.add('box', pick(rng, STONE), x, y - 0.03, z, 0.1, 0.32 + rng() * 0.18, 0.07, -a, (rng() - 0.5) * 0.08); }
  b.add('box', STONE[1], m.x, my - 0.02, m.z, 0.36, 0.08, 0.18, 0.4);
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, k * 2.1, 0.4, 0); scot(b, p.x, gh(ctx, p.x, p.z), p.z, rng); }
  for (const p of pts) for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.95) heather(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng, 1); }
}
function buildHighlandGames(b, pts, rng, ctx) {
  const a = pts[0], e = pts[2], ry = axis(a, e), m = pts[1], my = gh(ctx, m.x, m.z);
  // Festzelte, Baumstamm-Werfen, Tauziehen, Dudelsack-Kapelle
  for (const p of [a, e]) {
    const y = gh(ctx, p.x, p.z);
    b.add('box', '#efe8e0', p.x, y, p.z, 0.4, 0.16, 0.3, ry);
    b.add('roof', pick(rng, ['#a03a3a', '#2a5a3a']), p.x, y + 0.16, p.z, 0.46, 0.16, 0.36, ry + Math.PI / 2);
    rod(b, '#8a6a4a', p.x, y + 0.32, p.z, p.x, y + 0.46, p.z, 0.008); b.add('box', '#2a3a8a', p.x + 0.04, y + 0.41, p.z, 0.08, 0.05, 0.004, ry);
  }
  { const p = loc(m.x, m.z, ry, 0, 0.3); rod(b, '#8a6a4a', p.x, my, p.z, p.x + 0.06, my + 0.7, p.z, 0.05, 'cyl8'); scot(b, p.x - 0.08, my, p.z, rng, 0.8); const q = loc(m.x, m.z, ry, 0.25, 0.45); lying(b, 'cyl8', '#8a6a4a', q.x, gh(ctx, q.x, q.z) + 0.025, q.z, 0.05, 0.7, ry + 0.4); }
  { const r0 = loc(m.x, m.z, ry, -0.35, -0.3), r1 = loc(m.x, m.z, ry, 0.35, -0.3); rod(b, '#c8b88a', r0.x, my + 0.12, r0.z, r1.x, my + 0.12, r1.z, 0.01); for (let k = 0; k < 6; k++) { const t = k < 3 ? 0.05 + k * 0.1 : 0.65 + (k - 3) * 0.1, q = lerpP(r0, r1, t); scot(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.75); } }
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.2 + k * 0.13, 0); person(b, q.x, my, q.z, rng, 0.7, { body: '#2a5a3a', hat: '#1a1a1a', hatShape: 'wide' }); }
  for (const p of pts) for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.6); heather(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng, 0.8); }
}
function buildDeerHerd(b, pts, rng, ctx) {
  const m = centroid(pts);
  for (const p of pts) for (const [x, z] of placeSpread(rng, 3, 0.35, 0.6)) conifer(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.1, rng, PINE);
  for (let k = 0; k < 7; k++) { const [x, z] = inHex(rng, 0.5), X = m.x + x, Z = m.z + z; quad(b, X, gh(ctx, X, Z), Z, rng() * 6, k === 0 ? 1.5 : 1.1, k < 2 ? DEER : { ...DEER, horns: null }); }
  { const p = pts[0], y = gh(ctx, p.x, p.z); b.add('box', '#6a4a2e', p.x, y, p.z, 0.2, 0.4, 0.2); b.add('box', '#5a3d2b', p.x, y + 0.4, p.z, 0.28, 0.04, 0.28); rod(b, '#5a3d2b', p.x - 0.1, y + 0.44, p.z, p.x - 0.1, y + 0.6, p.z, 0.015); scot(b, p.x, y + 0.44, p.z, rng, 0.6); }
}
function buildViaduct(b, pts, rng, ctx) {
  // gemauertes Bogenviadukt über das Tal, darauf ein Dampfzug
  const a = loc(pts[0].x, pts[0].z, axis(pts[0], pts[2]), -0.6, 0), e = loc(pts[2].x, pts[2].z, axis(pts[0], pts[2]), 0.6, 0), ry = axis(a, e);
  let deck = 0;
  for (let i = 0; i <= 10; i++) { const q = lerpP(a, e, i / 10); deck = Math.max(deck, gh(ctx, q.x, q.z)); }
  deck += 0.5;
  const N = 9;
  for (let i = 0; i <= N; i++) { const q = lerpP(a, e, i / N), y = gh(ctx, q.x, q.z) - 0.04; b.add('box', '#a09888', q.x, y, q.z, 0.08, deck - y, 0.16, ry); }
  for (let i = 0; i < N; i++) { const q = lerpP(a, e, (i + 0.5) / N); b.add('box', '#968e80', q.x, deck - 0.1, q.z, 0.3, 0.1, 0.16, ry); }
  { const q = lerpP(a, e, 0.5), L2 = Math.hypot(e.x - a.x, e.z - a.z); b.add('box', '#8a8274', q.x, deck, q.z, L2, 0.03, 0.2, ry); for (const s of [-1, 1]) { const r = loc(q.x, q.z, ry, 0, s * 0.04); b.add('box', '#4a4a50', r.x, deck + 0.03, r.z, L2, 0.012, 0.012, ry); } }
  // Zug: Lok mit Kessel und Schornstein, zwei Wagen
  const t0 = lerpP(a, e, 0.38), ty = deck + 0.03;
  b.add('box', '#1a2a1e', t0.x, ty + 0.03, t0.z, 0.3, 0.06, 0.13, ry);
  { const k0 = loc(t0.x, t0.z, ry, 0.03, 0); lying(b, 'cyl16', '#2a4a34', k0.x, ty + 0.14, k0.z, 0.11, 0.22, ry); }
  { const cab = loc(t0.x, t0.z, ry, -0.1, 0); b.add('box', '#2a4a34', cab.x, ty + 0.09, cab.z, 0.1, 0.14, 0.13, ry); b.add('box', '#1a1a1a', cab.x, ty + 0.23, cab.z, 0.12, 0.015, 0.15, ry); }
  { const ch = loc(t0.x, t0.z, ry, 0.1, 0); b.add('cyl8', '#1a1a1a', ch.x, ty + 0.18, ch.z, 0.04, 0.08, 0.04); steam(b, ch.x, ty + 0.27, ch.z, rng, 4, 0.5, '#f0f0f0'); }
  for (const k of [1, 2]) { const w = loc(t0.x, t0.z, ry, -0.12 - k * 0.27, 0); b.add('box', '#7a2a2a', w.x, ty + 0.03, w.z, 0.24, 0.14, 0.12, ry); b.add('box', '#5a1e1e', w.x, ty + 0.17, w.z, 0.25, 0.015, 0.13, ry); for (let j = -1; j <= 1; j++) { const f = loc(w.x, w.z, ry, j * 0.07, 0.061); b.add('box', '#ffd45e', f.x, ty + 0.09, f.z, 0.04, 0.04, 0.006, ry); } }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.6, (x, z) => Math.abs(loc(0, 0, -ry, x, z).z) > 0.25)) conifer(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1, rng, PINE);
}
function buildSheepfold(b, pts, rng, ctx) {
  const m = centroid(pts), R = 0.7;
  for (let k = 0; k < 12; k++) { const a0 = (k / 12) * Math.PI * 2, a1 = ((k + 1) / 12) * Math.PI * 2; if (k === 3) continue; wall(b, ctx, m.x + Math.cos(a0) * R, m.z + Math.sin(a0) * R * 0.85, m.x + Math.cos(a1) * R, m.z + Math.sin(a1) * R * 0.85, STONE[1], 0.08, 0.06); }
  for (let k = 0; k < 14; k++) { const [x, z] = inHex(rng, 0.5), X = m.x + x, Z = m.z + z; quad(b, X, gh(ctx, X, Z), Z, rng() * 6, 0.85, SHEEP); }
  { const p = loc(m.x, m.z, 1.6, 0.95, 0); scot(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.8); quad(b, p.x + 0.12, gh(ctx, p.x + 0.12, p.z), p.z, 0.5, 0.7, { body: '#2a2624', head: '#ece8e0', len: 0.2, w: 0.08, tall: 0.07, ears: '#2a2624', tail: '#2a2624' }); }
  for (const p of pts) { const q = loc(p.x, p.z, rng() * 6, 0.5, 0); thistle(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 1.2); }
}
function buildCattle(b, pts, rng, ctx) {
  const a = pts[0], e = pts[2];
  wall(b, ctx, a.x - 0.5, a.z - 0.5, e.x + 0.5, e.z - 0.5, STONE[1]);
  for (let k = 0; k < 8; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5), X = p.x + x, Z = p.z + z; quad(b, X, gh(ctx, X, Z), Z, rng() * 6, k % 4 === 0 ? 0.8 : 1.1, k % 3 === 2 ? { ...COO, body: '#2a2220', head: '#2a2220' } : COO); }
  { const p = pts[1], y = footing(b, ctx, p.x, p.z, 0.3, 0.22, 0.3); b.add('box', '#8a6a4a', p.x, y, p.z, 0.3, 0.18, 0.22, 0.3); b.add('roof', '#b0985a', p.x, y + 0.18, p.z, 0.36, 0.14, 0.3, 0.3 + Math.PI / 2); }
  { const p = loc(pts[1].x, pts[1].z, 0.3, 0, 0.3); b.add('box', '#6a6a70', p.x, gh(ctx, p.x, p.z), p.z, 0.24, 0.06, 0.08, 0.3); b.add('box', '#4a7a90', p.x, gh(ctx, p.x, p.z) + 0.061, p.z, 0.22, 0.004, 0.06, 0.3); }
}
function buildDistillery(b, pts, rng, ctx) {
  // weiße Brennerei mit zwei Pagodendächern (Darre), Lagerhäuser, Fässer, kupferne Brennblasen
  const m = centroid(pts), ry = axis(pts[0], pts[1]);
  for (const p of [pts[0], pts[1]]) { const y = gable(b, ctx, p.x, p.z, 0.5, 0.3, 0.28, ry, { wall: WHITE, roof: SLATE }); const k = loc(p.x, p.z, ry, 0.12, 0); b.add('box', WHITE, k.x, y + 0.28, k.z, 0.16, 0.16, 0.16, ry); b.add('cone4', SLATE, k.x, y + 0.44, k.z, 0.3, 0.18, 0.3, ry + Math.PI / 4); b.add('cone4', SLATE, k.x, y + 0.6, k.z, 0.12, 0.08, 0.12, ry + Math.PI / 4); }
  { const p = pts[2]; gable(b, ctx, p.x, p.z, 0.6, 0.26, 0.22, ry, { wall: '#3a3a40', roof: '#2a2a30', chimney: false }); }
  { const p = pts[3], y = gh(ctx, p.x, p.z); for (let k = 0; k < 3; k++) { const q = loc(p.x, p.z, ry, -0.2 + k * 0.2, 0); b.add('cyl16', '#c87a3a', q.x, y, q.z, 0.14, 0.12, 0.14); b.add('cone8', '#c87a3a', q.x, y + 0.12, q.z, 0.14, 0.1, 0.14); rod(b, '#b06a2a', q.x, y + 0.2, q.z, q.x + 0.08, y + 0.28, q.z, 0.02); } }
  for (let k = 0; k < 8; k++) { const q = loc(m.x, m.z, ry, -0.3 + (k % 4) * 0.12, 0.42 + Math.floor(k / 4) * 0.1); lying(b, 'cyl8', '#7a5a3a', q.x, gh(ctx, q.x, q.z) + 0.045, q.z, 0.09, 0.11, ry + Math.PI / 2); }
  for (let k = 0; k < 3; k++) { const q = loc(m.x, m.z, ry, 0.1 + k * 0.15, 0.3); scot(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
}
function buildAbbey(b, pts, rng, ctx) {
  // Klosterruine: Kirchenschiff ohne Dach, Spitzbogenfenster, Turmstumpf, Friedhof mit Keltenkreuzen
  const m = centroid(pts), ry = axis(pts[0], pts[1]) + 0.3, y = footing(b, ctx, m.x, m.z, 1.0, 0.44, ry, STONE[1]);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, -0.45 + k * 0.18, s * 0.2); const h = 0.3 + (k % 3) * 0.12 - (k === 5 ? 0.15 : 0); b.add('box', pick(rng, STONE), q.x, y, q.z, 0.1, h, 0.06, ry); }
  { const g = loc(m.x, m.z, ry, 0.5, 0); b.add('box', STONE[0], g.x, y, g.z, 0.06, 0.6, 0.46, ry); b.add('box', '#2a2a30', loc(g.x, g.z, ry, 0.031, 0).x, y + 0.25, loc(g.x, g.z, ry, 0.031, 0).z, 0.004, 0.24, 0.1, ry); b.add('cone4', '#2a2a30', loc(g.x, g.z, ry, 0.031, 0).x, y + 0.49, loc(g.x, g.z, ry, 0.031, 0).z, 0.004, 0.06, 0.1, ry + Math.PI / 4); }
  { const t = loc(m.x, m.z, ry, -0.5, 0); b.add('box', STONE[2], t.x, y, t.z, 0.24, 0.55, 0.24, ry); }
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, -0.4 + k * 0.16, 0.5 + (k % 2) * 0.1), qy = gh(ctx, q.x, q.z); b.add('box', STONE[1], q.x, qy, q.z, 0.03, 0.16, 0.03, ry); b.add('box', STONE[1], q.x, qy + 0.1, q.z, 0.09, 0.03, 0.03, ry); b.add('torus', STONE[1], q.x, qy + 0.115, q.z, 0.06, 0.4, 0.06, ry + Math.PI / 2, 0, Math.PI / 2); }
  for (let i = 0; i < 2; i++) { const q = loc(m.x, m.z, ry, rng() - 0.5, -0.55); scot(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
}
function buildLochCastle(b, pts, rng) {
  // Burg auf einer Felseninsel im See, Steinbogenbrücke zum Ufer
  const top = pts[0].top, s = pts[0], ry = axis(pts[0], pts[1]);
  b.add('dome', STONE[1], s.x, top - 0.12, s.z, 1.1, 0.34, 0.95, 0.3);
  const y = top + 0.04;
  b.add('box', STONE[0], s.x, y, s.z, 0.6, 0.16, 0.5, ry);
  b.add('box', pick(rng, STONE), s.x, y + 0.16, s.z, 0.34, 0.36, 0.3, ry);
  for (const [lx, lz] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) { const p = loc(s.x, s.z, ry, lx, lz); castleTower(b, p.x, y, p.z, 0.07, 0.42, rng, null); }
  { const t = loc(s.x, s.z, ry, 0.05, 0); b.add('roof', SLATE, t.x, y + 0.52, t.z, 0.38, 0.18, 0.34, ry); rod(b, '#5a3d2b', t.x, y + 0.7, t.z, t.x, y + 0.9, t.z, 0.008); b.add('box', '#2a3a8a', t.x + 0.05, y + 0.84, t.z, 0.1, 0.06, 0.004, ry); }
  const u = pts[2], ang = axis(s, u);
  for (let i = 0; i < 10; i++) { const f = (i + 0.5) / 10, q = lerpP(s, u, 0.25 + f * 0.75), yy = top + 0.08 + Math.sin(f * Math.PI) * 0.1; b.add('box', STONE[2], q.x, yy - 0.04, q.z, 0.12, 0.04, 0.12, ang); if (i % 3 === 1) b.add('box', STONE[1], q.x, top - 0.05, q.z, 0.06, yy - top + 0.01, 0.1, ang); }
  boat(b, pts[1].x, top, pts[1].z, 1, 1, { hull: '#6a4a3a', person: TARTAN[1], rng });
}
function buildLochMonster(b, pts, rng) {
  // Seeungeheuer: Kopf auf langem Hals und drei Höcker im Wasser, ein Ruderboot mit staunenden Fischern
  const top = pts[0].top, a = pts[0], e = pts[2], ry = axis(a, e), C = '#3a5a44';
  const hd = loc(a.x, a.z, ry, 0.3, 0);
  rod(b, C, hd.x, top - 0.05, hd.z, hd.x + Math.cos(ry) * 0.08, top + 0.45, hd.z - Math.sin(ry) * 0.08, 0.09, 'cyl16');
  { const h = loc(hd.x, hd.z, ry, 0.12, 0); b.add('sphere', C, h.x, top + 0.47, h.z, 0.2, 0.11, 0.11, ry); for (const k of [-1, 1]) { const ey = loc(h.x, h.z, ry, 0.04, k * 0.04); b.add('sphere', '#ffffff', ey.x, top + 0.49, ey.z, 0.03); } }
  for (let k = 0; k < 3; k++) { const p = loc(a.x, a.z, ry, 0.7 + k * 0.32, 0); b.add('dome', C, p.x, top - 0.02, p.z, 0.26 - k * 0.04, 0.24 - k * 0.04, 0.16, ry); }
  { const p = loc(a.x, a.z, ry, 1.8, 0); b.add('cone4', C, p.x, top - 0.01, p.z, 0.1, 0.14, 0.04, ry + Math.PI / 4, 0, 0.6); }
  for (let k = 0; k < 6; k++) { const p = loc(a.x, a.z, ry, 0.2 + k * 0.3, (rng() - 0.5) * 0.2); b.add('torus', '#9ac0cc', p.x, top - 0.012, p.z, 0.3 + rng() * 0.2, 0.15, 0.3 + rng() * 0.2); }
  boat(b, e.x, top, e.z + 0.3, ry + 2, 1.1, { hull: '#7a4a2e', person: '#d0a03a', rng });
  person(b, loc(e.x, e.z + 0.3, ry + 2, 0, 0.05).x, top + 0.02, loc(e.x, e.z + 0.3, ry + 2, 0, 0.05).z, rng, 0.55, { body: TARTAN[2] });
}
function buildBothy(b, pts, rng, ctx) {
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  cottage(b, ctx, m.x, m.z, ry, rng, 1.1);
  for (const p of [pts[0], pts[2]]) { const q = loc(p.x, p.z, ry, 0, 0.2); cairn(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 1); }
  for (let i = 0; i < 3; i++) { const q = loc(m.x, m.z, ry, -0.4 + i * 0.25, 0.35); scot(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
  { const q = loc(m.x, m.z, ry, 0.35, 0.3); b.add('cyl16', '#5a4a3a', q.x, gh(ctx, q.x, q.z), q.z, 0.14, 0.03, 0.14); steam(b, q.x, gh(ctx, q.x, q.z) + 0.04, q.z, rng, 2, 0.4, '#f0d8a0'); }
  for (let k = 0; k < 8; k++) { const [x, z] = inHex(rng, 0.6), X = m.x + x, Z = m.z + z; heather(b, X, gh(ctx, X, Z), Z, rng, 1); }
}
function buildRuinedCastle(b, pts, rng, ctx) {
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = footing(b, ctx, m.x, m.z, 0.7, 0.6, ry, STONE[1]);
  b.add('box', STONE[0], m.x, y, m.z, 0.42, 0.7, 0.36, ry);
  b.add('box', STONE[2], loc(m.x, m.z, ry, 0.1, 0).x, y + 0.7, loc(m.x, m.z, ry, 0.1, 0).z, 0.22, 0.14, 0.36, ry);
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.14 + k * 0.1, 0.181); b.add('box', '#2a2a30', q.x, y + 0.2 + (k % 2) * 0.22, q.z, 0.04, 0.08, 0.006, ry); }
  for (const [lx, lz, h] of [[-0.42, -0.34, 0.25], [0.42, -0.34, 0.4], [0.42, 0.34, 0.18]]) { const p = loc(m.x, m.z, ry, lx, lz); castleTower(b, p.x, gh(ctx, p.x, p.z), p.z, 0.08, h, rng, null); }
  wall(b, ctx, loc(m.x, m.z, ry, -0.42, -0.34).x, loc(m.x, m.z, ry, -0.42, -0.34).z, loc(m.x, m.z, ry, 0.42, -0.34).x, loc(m.x, m.z, ry, 0.42, -0.34).z, STONE[1], 0.16, 0.07);
  { const p = loc(m.x, m.z, ry, -0.3, 0.4); scot(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.8); }
}

const LANDMARKS = [
  L('standingstones', 'Steinkreis', TRI, 'heather', buildStandingStones),
  L('highlandgames', 'Hochlandspiele', LINE3, 'heather', buildHighlandGames),
  L('deerherd', 'Hirschrudel', TRI, 'glen', buildDeerHerd),
  L('viaduct', 'Viadukt', LINE3, 'glen', buildViaduct),
  L('sheepfold', 'Schafpferch', TRI, 'pasture', buildSheepfold),
  L('cattle', 'Hochlandrinder', LINE3, 'pasture', buildCattle),
  L('distillery', 'Whiskybrennerei', RHOMB, 'village', buildDistillery),
  L('abbey', 'Klosterruine', BENT, 'village', buildAbbey),
  L('lochcastle', 'Burg im See', TRI, 'loch', buildLochCastle),
  L('lochmonster', 'Seeungeheuer', LINE3, 'loch', buildLochMonster),
  L('bothy', 'Berghütte', BENT, 'highland', buildBothy),
  L('ruinedcastle', 'Burgruine', TRI, 'highland', buildRuinedCastle),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'highland') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniquePiper(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  person(b, 0, y, 0, rng, 1.4, { body: '#a03a3a', hat: '#1a1a1a', hatShape: 'wide' });
  b.add('sphere', '#2a5a3a', 0.08, y + 0.22, 0.06, 0.12, 0.09, 0.1);
  for (let k = 0; k < 3; k++) rod(b, '#1a1a1a', 0.08, y + 0.25, 0.06, 0.08 + (k - 1) * 0.05, y + 0.48, 0.02, 0.012);
  cairn(b, -0.35, gh(ctx, -0.35, 0.2), 0.2, rng, 1);
  for (let i = 0; i < 16; i++) { const [x, z] = inHex(rng, 0.62); if (Math.hypot(x, z) > 0.22) heather(b, x, gh(ctx, x, z), z, rng, 1); }
}
function uniqueBroch(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.6, 0.6, 0, STONE[1]);
  b.add('cyl16', STONE[0], 0, y, 0, 0.62, 0.62, 0.62);
  b.add('cyl16', STONE[1], 0, y + 0.62, 0, 0.56, 0.08, 0.56);
  b.add('box', '#2a2a30', 0, y, 0.31, 0.08, 0.12, 0.01);
  for (let k = 0; k < 3; k++) b.add('cyl16', shade(STONE[0], 0.92), 0, y + 0.12 + k * 0.16, 0, 0.625, 0.01, 0.625);
  scot(b, 0.3, gh(ctx, 0.3, 0.35), 0.35, rng, 0.8);
}
function uniqueHighlandCow(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  quad(b, 0, y, 0, 0.6, 2.6, COO);
  quad(b, 0.35, gh(ctx, 0.35, 0.3), 0.3, 1.8, 1.2, COO);
  for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.4) thistle(b, x, gh(ctx, x, z), z, rng, 1); }
}
function uniquePhoneBox(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', '#c8202a', 0, y, 0, 0.16, 0.42, 0.16);
  b.add('dome', '#c8202a', 0, y + 0.42, 0, 0.17, 0.06, 0.17);
  for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const p = loc(0, 0, r, 0, 0.081); b.add('box', '#ffe8a0', p.x, y + 0.08, p.z, 0.11, 0.26, 0.004, r); b.add('box', '#1a1a1a', p.x, y + 0.36, p.z, 0.12, 0.03, 0.006, r); }
  cottage(b, ctx, -0.4, -0.25, 0.4, rng, 1);
  scot(b, 0.25, gh(ctx, 0.25, 0.2), 0.2, rng, 0.8);
}
function uniqueLighthouse(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.4, 0.4, 0, STONE[1]);
  b.add('cyl16', WHITE, 0, y, 0, 0.3, 0.8, 0.3);
  b.add('cyl16', '#c8202a', 0, y + 0.3, 0, 0.305, 0.12, 0.305);
  b.add('cyl16', '#2a2a30', 0, y + 0.8, 0, 0.38, 0.03, 0.38);
  b.add('cyl16', '#ffe8a0', 0, y + 0.83, 0, 0.22, 0.12, 0.22);
  b.add('cone8', '#2a2a30', 0, y + 0.95, 0, 0.26, 0.12, 0.26);
  gable(b, ctx, 0.35, 0.2, 0.3, 0.18, 0.14, 0.5, { wall: WHITE, roof: SLATE });
}
function uniqueOldPine(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  rod(b, '#9a5a3a', 0, y, 0, 0.05, y + 0.9, 0.02, 0.16, 'cyl8');
  for (let k = 0; k < 5; k++) { const a = k * 1.25, e = loc(0.05, 0.02, a, 0.35, 0), yy = y + 0.6 + k * 0.08; rod(b, '#8a4e32', 0.05, yy, 0.02, e.x, yy + 0.15, e.z, 0.04); b.add('puff', pick(rng, PINE.greens), e.x, yy + 0.18, e.z, 0.42, 0.14, 0.38, a); }
  for (let k = 0; k < 5; k++) { const a = k * 1.25 + 0.3, r = loc(0, 0, a, 0.3, 0); rod(b, '#8a4e32', 0, y + 0.08, 0, r.x, gh(ctx, r.x, r.z), r.z, 0.05); }
  quad(b, 0.4, gh(ctx, 0.4, 0.3), 0.3, 2, 1, DEER);
}

const RIM = (b) => ({
  heather: (x, y, z, rng, s) => heather(b, x, y, z, rng, s),
  glen: (x, y, z, rng, s) => b.add('cone4', '#5a7a3a', x, y, z, 0.12 * s, 0.08 * s, 0.12 * s, rng() * 6),
  pasture: (x, y, z, rng, s) => thistle(b, x, y, z, rng, s),
  village: (x, y, z, rng, s) => { if (rng() < 0.5) b.add('boulder', STONE[1], x, y - 0.02, z, 0.08 * s, 0.05 * s, 0.08 * s); },
  highland: (x, y, z, rng, s) => b.add('boulder', pick(rng, STONE), x, y - 0.02, z, 0.1 * s, 0.07 * s, 0.1 * s, rng() * 6),
  loch: (x, y, z, rng, s, g) => { if (g.s < 0.5) reeds(b, x, y, z, rng, s); },
});
const withRim = withRimOf(RIM);

const scotAir = makeAmbient([
  { n: 70, W: 36, H: 1.6, size: 0.05, speed: [-0.02, 0.01], sway: 0.8, opacity: 0.35, color: '#e8eef2', flutter: 0.3, y0: 0.1 },
  { n: 40, W: 36, H: 1.2, size: 0.03, speed: [0.01, 0.03], sway: 0.4, opacity: 0.6, color: '#d8a8e0', flutter: 0.8, y0: 0.05 },
]);

export default {
  id: 'schottland',
  name: 'Schottland',
  blurb: 'Heide, Lochs, Highlands',
  badge: ['#d8b4fe', '#6b21a8', '#3b0764'],
  glyph: 'thistle',
  ink: '#FFFFFF',
  background: '#a8b8c4',
  frontierColor: '#ffffff',
  slotColor: '#eef0f4',
  frameColor: '#7a7a8a',
  defaultType: 'heather',
  start: ['heather', 'glen', 'pasture', 'village', 'loch', 'highland', 'heather'],
  waterType: 'loch',
  mountainType: 'highland',
  relief: { low: '#5a6a3a', rock: '#7a766e', dark: '#4a4842', snow: '#eef0f2', wet: '#3a3e3a', flower: '#7a4a7a', lush: '#4a6a34' },
  affinity: { heather: 'flower', glen: 'green', pasture: 'green', loch: 'wet' },
  shore: '#9a9480',
  terrains: {
    heather: { surface: 'moss', name: 'Heide', glyph: 'thistle', ink: '#FFF0FF', rough: 0.92, color: '#6a5a5a', side: '#4a3e3a', ui: '#8a3a9a', weight: 20, deco: decoHeather },
    glen: { surface: 'moss', name: 'Kiefernwald', glyph: 'pine', ink: '#EAFFEA', rough: 0.92, color: '#4a5a34', side: '#3a3a2a', ui: '#2e5e3a', weight: 18, deco: decoGlen },
    pasture: { surface: 'grass', name: 'Weide', glyph: 'sheep', ink: '#F4FFE8', rough: 0.9, color: '#5a8a3a', side: '#4a4a32', ui: '#5a9a3a', weight: 17, deco: decoPasture },
    village: { surface: 'dirt', name: 'Steindorf', glyph: 'house', ink: '#F4F4F8', rough: 0.88, color: '#8a8a7a', side: '#5a5a52', ui: '#4a5a6a', weight: 16, deco: decoVillage },
    loch: { surface: 'sand', name: 'Loch', glyph: 'wave', ink: '#DDF4FF', rough: 0.1, color: LOCH, side: '#2a4a5a', ui: '#2f6a8a', height: 0.14, weight: 16, deco: decoLoch },
    highland: { surface: 'rock', name: 'Highlands', glyph: 'mountain', ink: '#F4F8FF', rough: 0.85, color: '#6a6a5e', side: '#4a4a44', ui: '#5a6270', weight: 12, deco: decoHighland },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { heather: 'Moorland', glen: 'Kaledonischer Wald', pasture: 'Weideland', village: 'Kleinstadt', loch: 'Seenkette', highland: 'Grampians' },
  uniqueBase: { color: '#7a7a62', side: '#4a4a3a' },
  uniques: [
    { id: 'piper', name: 'Dudelsackspieler', likes: 'heather', mult: 2, build: uniquePiper },
    { id: 'broch', name: 'Broch', likes: 'highland', mult: 2, build: uniqueBroch, pad: 0.55 },
    { id: 'highlandcow', name: 'Hochlandrind', likes: 'pasture', mult: 2, build: uniqueHighlandCow },
    { id: 'phonebox', name: 'Telefonzelle', likes: 'village', mult: 2, build: uniquePhoneBox },
    { id: 'lighthouse', name: 'Leuchtturm', likes: 'loch', mult: 2, build: uniqueLighthouse },
    { id: 'oldpine', name: 'Alte Kiefer', likes: 'glen', mult: 3, build: uniqueOldPine },
  ].map(withRim),
  ambient: scotAir,
  water: { absorb: [14, 6, 5.4], deep: '#18303a', mix: 0.4, gain: 0.3 },
  // Himmel/Licht: kühles, weiches Licht unter hohen Wolken
  sky: { top: '#5a7aa8', mid: '#a8bccc', horizon: '#e4e6e2', fog: '#d4dadc', sun: '#fff0d8', fill: '#b8c4d0', rim: '#ffe4c8', clouds: '#ffffff' },
  surfaces: {
    '#ffd45e': [0.5, 0, 1], '#ffe8a0': [0.4, 0, 0.8], '#c87a3a': [0.3, 1, 0], '#b06a2a': [0.3, 1, 0], '#d8b25a': [0.3, 1, 0],
    '#3a6a80': [0.1, 0, 0], '#4a7a90': [0.1, 0, 0], '#d8e8ee': [0.3, 0, 0],
  },
  en: {
    name: 'Scotland',
    blurb: 'Heather, lochs, Highlands',
    terrains: { heather: 'Heather moor', glen: 'Pine forest', pasture: 'Pasture', village: 'Stone village', loch: 'Loch', highland: 'Highlands' },
    clusters: { heather: 'Moorland', glen: 'Caledonian forest', pasture: 'Grazing land', village: 'Small town', loch: 'Chain of lochs', highland: 'Grampians' },
    supers: {
      standingstones: 'Standing Stones', highlandgames: 'Highland Games', deerherd: 'Red Deer', viaduct: 'Viaduct',
      sheepfold: 'Sheepfold', cattle: 'Highland Cattle', distillery: 'Whisky Distillery', abbey: 'Abbey Ruins',
      lochcastle: 'Loch Castle', lochmonster: 'Loch Monster', bothy: 'Bothy', ruinedcastle: 'Castle Ruins',
    },
    uniques: { piper: 'Bagpiper', broch: 'Broch', highlandcow: 'Highland Cow', phonebox: 'Phone Box', lighthouse: 'Lighthouse', oldpine: 'Ancient Pine' },
  },
};
