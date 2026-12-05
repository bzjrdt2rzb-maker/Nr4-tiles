// Land Peru: Hochlandweiden mit Lamas und Alpakas, Nebelwald, bunte Terrassenfelder, Andendörfer mit roten Ziegeldächern,
// der Titicacasee mit Schilfinseln und die Anden mit Inka-Ruinen und Kondoren.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, shade, lying, steam } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, lerpP, TRI, LINE3, BENT, RHOMB, L, withRimOf, flatPad,
  person, quad, gable, broadTree, bush, reeds, townDeco, mountainDeco,
} from './common.js';

const ADOBE = ['#c8a07a', '#b8906a', '#d8b08a', '#e8e0d0'], TILE = '#b05a3a', STONE = '#9a9284', STONE_D = '#7a7468';
const PONCHO = ['#c8202a', '#e07020', '#2a6ab0', '#e0b020', '#8a2a8a', '#2a8a5a'];
const LLAMA = ['#f0ebe0', '#8a6a4a', '#5a4030', '#e0d0b8', '#2a2420'];
const FOREST = ['#2a5a3a', '#346a42', '#2a5034', '#3e7a48'], QUINOA = ['#c8402a', '#e08a30', '#d8b030', '#a83a6a', '#7a9a3a'];
const LAKE = '#3a6a9a', TOTORA = '#c8b070', TOTORA_D = '#a89050';
const andino = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: PONCHO, hat: pick(rng, ['#3a2a22', '#e8e0d0', '#c8202a']), hatShape: rng() < 0.5 ? 'wide' : 'cap', skin: '#b8885a' });

function llama(b, x, y, z, ry, s, rng, alpaca = false) {
  const C = pick(rng, LLAMA);
  quad(b, x, y, z, ry, s, { body: C, head: C, leg: shade(C, 0.8), len: alpaca ? 0.2 : 0.22, w: 0.1, h: 0.1, tall: alpaca ? 0.08 : 0.12, neck: alpaca ? 0.1 : 0.18, ears: shade(C, 0.8), wool: alpaca });
  if (!alpaca && rng() < 0.5) { const p = loc(x, z, ry, 0, 0.04 * s); for (let k = 0; k < 3; k++) b.add('sphere', pick(rng, PONCHO), p.x, y + 0.31 * s + k * 0.016 * s, p.z, 0.016 * s); }
}
function adobe(b, ctx, x, z, ry, rng, s = 1, y0) {
  const w = (0.24 + rng() * 0.06) * s;
  return gable(b, ctx, x, z, w, 0.2 * s, 0.16 * s, ry, { wall: pick(rng, ADOBE), roof: TILE, door: pick(rng, ['#2a6ab0', '#2a8a6a', '#5a3a2a']), glass: '#3a2a22', trim: '#f0ece4', chimney: false, roofH: 0.1 * s, y: y0 });
}
function incaWall(b, ax, ay, az, bx, by, bz, h = 0.12, th = 0.08) {
  const len = Math.hypot(bx - ax, bz - az), ry = -Math.atan2(bz - az, bx - ax), n = Math.max(1, Math.round(len / 0.09));
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t; b.add('box', k % 2 ? STONE : STONE_D, x, y, z, len / n + 0.005, h, th, ry); }
}
function terraceRing(b, x, y, z, r, h, color, ry = 0, sx = 1) {
  b.add('cyl16', STONE_D, x, y, z, r * 2 * sx, h, r * 2, ry);
  b.add('cyl16', color, x, y + h, z, r * 2 * sx - 0.03, 0.006, r * 2 - 0.03, ry);
}
function condor(b, x, y, z, ry, s) {
  b.add('sphere', '#1a1a1e', x, y, z, 0.06 * s, 0.05 * s, 0.16 * s, ry);
  for (const k of [-1, 1]) { const w = loc(x, z, ry, k * 0.18 * s, 0); b.add('box', '#1a1a1e', w.x, y + 0.01 * s, w.z, 0.34 * s, 0.01 * s, 0.1 * s, ry, 0, k * 0.12); const t = loc(x, z, ry, k * 0.32 * s, -0.02 * s); b.add('box', '#f0f0f0', t.x, y + 0.03 * s, t.z, 0.06 * s, 0.008 * s, 0.08 * s, ry, 0, k * 0.12); }
  const h = loc(x, z, ry, 0, 0.1 * s); b.add('sphere', '#c8907a', h.x, y + 0.01 * s, h.z, 0.035 * s); b.add('cyl8', '#f4f4f0', loc(x, z, ry, 0, 0.07 * s).x, y - 0.005 * s, loc(x, z, ry, 0, 0.07 * s).z, 0.05 * s, 0.025 * s, 0.05 * s);
}
function reedBoat(b, x, y, z, ry, s, rng, puma = false) {
  lying(b, 'cyl8', TOTORA, x, y + 0.02 * s, z, 0.1 * s, 0.4 * s, ry + Math.PI / 2);
  for (const k of [-1, 1]) { const e = loc(x, z, ry, 0, k * 0.2 * s); b.add('cone8', TOTORA_D, e.x, y + 0.02 * s, e.z, 0.1 * s, 0.14 * s, 0.1 * s, ry, k * 1.15); }
  if (puma) { const e = loc(x, z, ry, 0, 0.3 * s); b.add('sphere', TOTORA_D, e.x, y + 0.13 * s, e.z, 0.08 * s, 0.07 * s, 0.09 * s, ry); for (const k of [-1, 1]) { const q = loc(e.x, e.z, ry, k * 0.03 * s, -0.01 * s); b.add('cone4', TOTORA_D, q.x, y + 0.16 * s, q.z, 0.025 * s, 0.04 * s, 0.025 * s, ry); } }
  if (rng) andino(b, x, y + 0.05 * s, z, rng, 0.55 * s);
}

// ---------- Deko pro Feldart ----------
function decoAltiplano(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 10 + 4 * c.grow); i++) { const [x, z] = c.pt(); b.add('cone8', pick(rng, ['#c8b070', '#b8a060', '#d8c080']), x, top - 0.005, z, 0.08, 0.08, 0.08, rng() * 6); }
  if (rng() < 0.35) for (let i = 0; i < count(c, 1 + 0.5 * c.grow); i++) { const [x, z] = c.pt(); llama(b, x, top, z, rng() * 6, 0.9, rng, rng() < 0.5); }
  if (c.level === 6) { const [x, z] = c.pt(); andino(b, x, top, z, rng); }
}
function decoForest(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 5 : count(c, c.level >= 3 ? 5 : 4);
  for (const [x, z] of spreadIn(c, n, 0.3)) { broadTree(b, x, top, z, 1 + 0.3 * c.grow, rng, { crowns: FOREST, h: 0.42, w: 0.44, trunk: '#5a4a3a' }); if (rng() < 0.5) b.add('puff', '#8aa868', x, top + 0.2, z, 0.06, 0.12, 0.06); }
  for (let i = 0; i < count(c, 5); i++) { const [x, z] = c.pt(); bush(b, x, top, z, 0.9, rng, FOREST); if (rng() < 0.3) b.add('sphere', pick(rng, ['#e0408a', '#f0a020', '#c040c0']), x, top + 0.08, z, 0.03); }
}
function decoQuinoa(b, c) {
  const { rng, top } = c;
  // schmale Terrassenstufen in Reihen, jede Reihe eine Kultur (auf Teilfeldern nur einzelne Beete)
  if (c.frac === 1) {
    for (let r = 0; r < 6; r++) {
      const C = pick(rng, QUINOA), z0 = -0.6 + r * 0.24;
      for (let i = 0; i < 11; i++) { const x = -0.7 + i * 0.14; if (Math.hypot(x, z0) < 0.74) { b.add('box', STONE_D, x, top - 0.01, z0 + 0.09, 0.15, 0.03, 0.02); b.add('puff', C, x, top + 0.02, z0, 0.12, 0.06, 0.14, rng() * 6); } }
    }
  } else for (let i = 0; i < count(c, 12); i++) { const [x, z] = c.pt(); b.add('box', STONE_D, x, top - 0.01, z + 0.09, 0.15, 0.03, 0.02); b.add('puff', pick(rng, QUINOA), x, top + 0.02, z, 0.12, 0.06, 0.14, rng() * 6); }
  if (c.level === 6 || rng() < 0.3) { const [x, z] = c.pt(); andino(b, x, top, z, rng); }
}
function decoVillage(b, c) {
  townDeco(b, c, 'village', {
    road: '#b8a488', edge: '#988468',
    house: (b2, x, y, z, ry, g, rng) => adobe(b2, null, x, z, ry, rng, 1 + 0.3 * g, y),
    plaza: (b2, x, y, z) => { b2.add('cyl16', STONE, x, y, z, 0.2, 0.06, 0.2); b2.add('cyl8', STONE_D, x, y + 0.06, z, 0.06, 0.12, 0.06); b2.add('cyl16', '#5a8ab0', x, y + 0.061, z, 0.16, 0.004, 0.16); },
    street: (b2, x, y, z, rng) => (rng() < 0.4 ? llama(b2, x, y, z, rng() * 6, 0.7, rng) : andino(b2, x, y, z, rng, 0.65)),
  });
}
function decoLake(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); reedBoat(b, x, top, z, rng() * 6, 1.4, rng, true); return; }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); if (c.ground && c.ground(x, z).s > 0.3) reeds(b, x, top, z, rng, 1, TOTORA); }
  if (c.frac >= 0.5 && rng() < 0.4) { const [x, z] = c.pt(); reedBoat(b, x, top, z, rng() * 6, 1, rng); }
}
function decoAndes(b, c) {
  mountainDeco(b, c, {
    near: ['forest', 'altiplano'],
    foot: (b2, x, y, z, rng) => (rng() < 0.5 ? b2.add('cone8', '#c8b070', x, y, z, 0.1, 0.1, 0.1) : bush(b2, x, y, z, 0.8, rng, ['#5a7a4a', '#6a8a54'])),
    rock: (b2, x, y, z, rng) => { const s = 0.07 + rng() * 0.1; b2.add('boulder', pick(rng, ['#8a7a6a', '#7a6a5a', '#9a8a7a']), x, y - 0.02, z, s, s * 0.7, s, rng() * 6); },
    top: (b2, c2) => { if (c2.frac === 1 && c2.rng() < 0.3) { const [x, z] = c2.raw(); condor(b2, x, c2.ground(x, z).h + 0.6, z, c2.rng() * 6, 1); } },
  });
}
const edgeDeco = {
  forest(b, rng, x, z, ang, top, big, ctx) { if (rng() < 0.5) return; const g = ctx.ground(x, z); if (g.s > 0.05 || g.e > 0.05) return; broadTree(b, x, g.h, z, big ? 0.95 : 0.8, rng, { crowns: FOREST, h: 0.38, w: 0.4 }); },
};

// ---------- Speziallandschaften ----------
function buildAlpacas(b, pts, rng, ctx) {
  // Alpakaherde im Steinpferch, Hirtin mit Spindel, Ichu-Gras
  const m = centroid(pts);
  const ring = Array.from({ length: 12 }, (_, k) => loc(m.x, m.z, (k / 12) * 6.283, 0.55, 0));
  for (let k = 0; k < 12; k++) { if (k === 3) continue; const a = ring[k], e = ring[(k + 1) % 12]; incaWall(b, a.x, gh(ctx, a.x, a.z) - 0.02, a.z, e.x, gh(ctx, e.x, e.z) - 0.02, e.z, 0.08, 0.05); }
  for (const [x, z] of placeSpread(rng, 8, 0.15, 0.42)) llama(b, m.x + x, gh(ctx, m.x + x, m.z + z), m.z + z, rng() * 6, 0.9, rng, true);
  for (const p of pts) for (let k = 0; k < 2; k++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.7) llama(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 0.9, rng, true); }
  andino(b, ring[3].x, gh(ctx, ring[3].x, ring[3].z), ring[3].z, rng, 0.8);
  for (let i = 0; i < 14; i++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6); b.add('cone8', '#c8b070', p.x + x, gh(ctx, p.x + x, p.z + z) - 0.005, p.z + z, 0.08, 0.08, 0.08); }
}
function buildCaravan(b, pts, rng, ctx) {
  // Lamakarawane mit Lasten über das Hochland, Treiber, Rastplatz mit Feuer
  const path = [pts[0], pts[1], pts[2]];
  for (let s = 1; s < path.length; s++) { const a = path[s - 1], e = path[s], ry = axis(a, e); for (let k = 0; k < 4; k++) { const q = lerpP(a, e, (k + 0.5) / 4); b.add('box', '#b8a07a', q.x, gh(ctx, q.x, q.z) + 0.003, q.z, Math.hypot(e.x - a.x, e.z - a.z) / 4 + 0.02, 0.006, 0.1, ry); } }
  for (let k = 0; k < 7; k++) {
    const t = 0.1 + k * 0.12, seg = t < 0.5 ? [path[0], path[1], t * 2] : [path[1], path[2], (t - 0.5) * 2], q = lerpP(seg[0], seg[1], seg[2]), ry = axis(seg[0], seg[1]) + Math.PI / 2, y = gh(ctx, q.x, q.z);
    llama(b, q.x, y, q.z, ry, 1, rng);
    b.add('box', pick(rng, PONCHO), q.x, y + 0.24, q.z, 0.14, 0.06, 0.12, ry);
  }
  andino(b, path[0].x, gh(ctx, path[0].x, path[0].z), path[0].z, rng); andino(b, path[2].x + 0.1, gh(ctx, path[2].x + 0.1, path[2].z), path[2].z, rng);
  { const f = loc(path[2].x, path[2].z, 1, 0.35, 0), y = gh(ctx, f.x, f.z); for (let k = 0; k < 6; k++) { const p = loc(f.x, f.z, k, 0.06, 0); b.add('boulder', STONE_D, p.x, y, p.z, 0.04, 0.03, 0.04); } b.add('cone8', '#ff9a30', f.x, y, f.z, 0.06, 0.1, 0.06); steam(b, f.x, y + 0.15, f.z, rng, 3, 0.6, '#c8c8c8'); }
}
function buildCanopy(b, pts, rng, ctx) {
  // Nebelwald-Hängebrücken zwischen Baumriesen, Wasserfall, Nebelschwaden
  const tops = pts.map((p) => { const y = gh(ctx, p.x, p.z); broadTree(b, p.x, y, p.z, 1.8, rng, { crowns: FOREST, h: 0.75, w: 0.7, trunk: '#5a4a3a' }); b.add('box', '#7a5a3a', p.x, y + 0.48, p.z, 0.3, 0.025, 0.3); return { x: p.x, y: y + 0.5, z: p.z }; });
  for (let k = 1; k < tops.length; k++) { const a = tops[k - 1], e = tops[k], n = 10; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t, y = a.y + (e.y - a.y) * t - Math.sin(t * Math.PI) * 0.08; b.add('box', '#8a6a44', x, y, z, Math.hypot(e.x - a.x, e.z - a.z) / n + 0.01, 0.012, 0.08, axis(a, e)); } for (const sd of [-1, 1]) rod(b, '#6a5a3a', loc(a.x, a.z, axis(a, e), 0, sd * 0.05).x, a.y + 0.1, loc(a.x, a.z, axis(a, e), 0, sd * 0.05).z, loc(e.x, e.z, axis(a, e), 0, sd * 0.05).x, e.y + 0.1, loc(e.x, e.z, axis(a, e), 0, sd * 0.05).z, 0.006); }
  for (let k = 0; k < 2; k++) { const t = tops[k + 1]; person(b, lerpP(tops[k], t, 0.4).x, (tops[k].y + t.y) / 2 - 0.06, lerpP(tops[k], t, 0.4).z, rng, 0.55, { bodies: ['#e07020', '#2a8a5a'], hat: '#3a3a3a' }); }
  for (let k = 0; k < 6; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.55); bush(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1, rng, FOREST); }
}
function buildCockOfTheRock(b, pts, rng, ctx) {
  // Balzplatz der Felsenhähne: knallorange Vögel auf Ästen, Orchideen, Moosfelsen, Bach
  const m = centroid(pts), ry = axis(pts[0], pts[1]);
  { const a = loc(m.x, m.z, ry, -1.0, -0.2), e = loc(m.x, m.z, ry, 1.0, 0.2); for (let k = 0; k < 8; k++) { const q = lerpP(a, e, (k + 0.5) / 8); b.add('box', '#4a8aa0', q.x, gh(ctx, q.x, q.z) - 0.004, q.z, 0.27, 0.012, 0.16 + 0.04 * Math.sin(k), axis(a, e)); } }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.55)) {
    const X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z);
    broadTree(b, X, y, Z, 1.3, rng, { crowns: FOREST, h: 0.5, w: 0.5 });
    for (let k = 0; k < 2; k++) { const a = rng() * 6.28, e = loc(X, Z, a, 0.2, 0); rod(b, '#5a4a3a', X, y + 0.3, Z, e.x, y + 0.36, e.z, 0.014); b.add('sphere', '#ff5a10', e.x, y + 0.39, e.z, 0.05, 0.05, 0.06); b.add('cone4', '#ff5a10', e.x, y + 0.41, e.z, 0.012, 0.05, 0.04, a); b.add('cone4', '#1a1a1a', loc(e.x, e.z, a, 0, -0.04).x, y + 0.37, loc(e.x, e.z, a, 0, -0.04).z, 0.03, 0.06, 0.03, a, -1.2); }
  }
  for (let k = 0; k < 10; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6), X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z); if (k < 4) b.add('boulder', '#4a6a3a', X, y - 0.02, Z, 0.14, 0.1, 0.12, rng() * 6); else b.add('sphere', pick(rng, ['#e040a0', '#f0f0ff', '#c050e0']), X, y + 0.06, Z, 0.04, 0.03, 0.04); }
}
function buildMoray(b, pts, rng, ctx) {
  // kreisrunde Versuchsterrassen der Inka: konzentrische Ringe abwärts, jeder Ring andere Pflanzen
  const m = centroid(pts), y0 = gh(ctx, m.x, m.z) + 0.02;
  // als Ringe übereinander gebaut, jede Stufe mit anderer Kultur
  for (let k = 0; k < 7; k++) terraceRing(b, m.x, y0 - 0.04 + k * 0.06, m.z, 1.0 - k * 0.12, 0.06, k % 2 ? '#7a9a4a' : pick(rng, QUINOA));
  for (let k = 0; k < 5; k++) { const p = loc(m.x, m.z, k * 1.25, 0.95 - k * 0.12 - 0.05, 0); andino(b, p.x, y0 + 0.026 + k * 0.06, p.z, rng, 0.55); }
}
function buildHarvest(b, pts, rng, ctx) {
  // Kartoffelernte: Bauern mit Hacken, bunte Kartoffelhaufen auf Tüchern, Säcke, Ochsen
  for (const p of pts) for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = p.x - 0.35 + i * 0.14, z = p.z - 0.3 + r * 0.2, y = gh(ctx, x, z); b.add('box', '#6a4a32', x, y - 0.01, z, 0.13, 0.03, 0.06); if (rng() < 0.6) b.add('puff', '#5a8a3a', x, y + 0.02, z, 0.08, 0.05, 0.06); }
  const m = mid(pts);
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, k * 2.1, 0.25, 0), py = gh(ctx, p.x, p.z); b.add('box', pick(rng, PONCHO), p.x, py, p.z, 0.24, 0.006, 0.24, k); for (let i = 0; i < 9; i++) b.add('sphere', pick(rng, ['#8a5a3a', '#c8a060', '#6a2a4a', '#e8c890', '#a83a3a']), p.x + (rng() - 0.5) * 0.14, py + 0.02 + rng() * 0.04, p.z + (rng() - 0.5) * 0.14, 0.035); }
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, k * 1.6 + 0.4, 0.5, 0), py = gh(ctx, p.x, p.z); andino(b, p.x, py, p.z, rng, 0.75); rod(b, '#6a4a2a', p.x + 0.05, py + 0.1, p.z, p.x + 0.12, py, p.z + 0.04, 0.008); }
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, 0.5, -0.2 + k * 0.1, 0.5); b.add('sphere', '#c8b090', p.x, gh(ctx, p.x, p.z) + 0.06, p.z, 0.08, 0.12, 0.08); }
}
function buildMarket(b, pts, rng, ctx) {
  // Andenmarkt: Stände mit bunten Webdecken, Frauen mit Hüten, Lamas, Kirchturm im Hintergrund
  const a = pts[0], e = pts[2], ry = axis(a, e);
  for (let k = 0; k < 7; k++) for (const sd of [-1, 1]) {
    const q = loc(...Object.values(lerpP(a, e, (k + 0.5) / 7)), ry, 0, sd * 0.25), y = gh(ctx, q.x, q.z);
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(q.x, q.z, ry, lx * 0.1, lz * 0.08); rod(b, '#6a5a4a', p.x, y, p.z, p.x, y + 0.2, p.z, 0.008); }
    b.add('box', pick(rng, ['#2a6ab0', '#e8e0d0', '#2a8a5a']), q.x, y + 0.2, q.z, 0.24, 0.01, 0.2, ry, sd * 0.15);
    b.add('box', '#8a6a4a', q.x, y, q.z, 0.2, 0.06, 0.12, ry);
    for (let j = 0; j < 3; j++) b.add('box', pick(rng, PONCHO), loc(q.x, q.z, ry, -0.06 + j * 0.06, 0).x, y + 0.06, loc(q.x, q.z, ry, -0.06 + j * 0.06, 0).z, 0.055, 0.02, 0.1, ry);
    if (rng() < 0.6) andino(b, loc(q.x, q.z, ry, 0, -sd * 0.13).x, y, loc(q.x, q.z, ry, 0, -sd * 0.13).z, rng, 0.7);
  }
  for (let k = 0; k < 3; k++) { const q = lerpP(a, e, 0.2 + k * 0.3); llama(b, q.x, gh(ctx, q.x, q.z), q.z, ry + Math.PI / 2, 0.9, rng); }
}
function buildChurch(b, pts, rng, ctx) {
  // Kolonialkirche aus Stein mit zwei Glockentürmen an der Plaza, Brunnen, Arkaden, Prozession
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 1.1, 1.1, ry, '#8a8274');
  b.add('box', '#b8ab94', m.x, y, m.z, 1.1, 0.02, 1.1, ry);
  const c = loc(m.x, m.z, ry, 0, -0.25);
  b.add('box', '#c8b8a0', c.x, y + 0.02, c.z, 0.36, 0.34, 0.5, ry); b.add('roof', TILE, c.x, y + 0.36, c.z, 0.4, 0.14, 0.52, ry);
  for (const k of [-1, 1]) { const t = loc(c.x, c.z, ry, k * 0.24, 0.24); b.add('box', '#c8b8a0', t.x, y + 0.02, t.z, 0.14, 0.62, 0.14, ry); b.add('box', '#b8a890', t.x, y + 0.64, t.z, 0.12, 0.12, 0.12, ry); b.add('box', '#3a2a22', loc(t.x, t.z, ry, 0, 0.061).x, y + 0.67, loc(t.x, t.z, ry, 0, 0.061).z, 0.05, 0.07, 0.006, ry); b.add('dome', '#c8b8a0', t.x, y + 0.76, t.z, 0.12, 0.1, 0.12); rod(b, '#3a3a3a', t.x, y + 0.85, t.z, t.x, y + 0.95, t.z, 0.008); }
  { const d = loc(c.x, c.z, ry, 0, 0.252); b.add('box', '#5a3a2a', d.x, y + 0.02, d.z, 0.1, 0.16, 0.01, ry); b.add('dome', '#5a3a2a', d.x, y + 0.18, d.z, 0.1, 0.05, 0.01, ry); }
  { const f = loc(m.x, m.z, ry, 0, 0.25); b.add('cyl8', STONE, f.x, y + 0.02, f.z, 0.24, 0.06, 0.24); b.add('cyl8', STONE_D, f.x, y + 0.08, f.z, 0.05, 0.14, 0.05); b.add('cyl8', '#5a8ab0', f.x, y + 0.081, f.z, 0.2, 0.004, 0.2); }
  for (const k of [-1, 1]) { const p = loc(m.x, m.z, ry, k * 0.45, 0.15); for (let i = 0; i < 4; i++) { const q = loc(p.x, p.z, ry, 0, -0.18 + i * 0.12); b.add('box', '#e8e0d0', q.x, y + 0.02, q.z, 0.12, 0.14, 0.11, ry); } b.add('box', TILE, p.x, y + 0.16, p.z, 0.16, 0.02, 0.5, ry); }
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, -0.1 + (k % 2) * 0.2, 0.5 - Math.floor(k / 2) * 0.1); andino(b, q.x, y + 0.02, q.z, rng, 0.6); }
}
function buildReedIslands(b, pts, rng) {
  // schwimmende Schilfinseln: Plattformen aus Totora, Schilfhütten, Aussichtsturm, Pumaboote
  const top = pts[0].top;
  for (const p of pts) {
    b.add('cyl16', TOTORA, p.x, top - 0.02, p.z, 0.9, 0.05, 0.85); b.add('cyl16', '#d8c080', p.x, top + 0.03, p.z, 0.86, 0.006, 0.8);
    for (let k = 0; k < 2; k++) { const q = loc(p.x, p.z, k * 3 + rng(), 0.22, 0), ry = rng() * 6; b.add('box', TOTORA_D, q.x, top + 0.03, q.z, 0.18, 0.12, 0.14, ry); b.add('roof', TOTORA, q.x, top + 0.15, q.z, 0.2, 0.1, 0.2, ry + Math.PI / 2); }
    andino(b, p.x + 0.05, top + 0.03, p.z - 0.1, rng, 0.6);
  }
  { const p = pts[1]; for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(b, TOTORA_D, p.x + lx * 0.06 - 0.2, top + 0.03, p.z + lz * 0.06 + 0.25, p.x - 0.2, top + 0.4, p.z + 0.25, 0.03); b.add('cone8', TOTORA, p.x - 0.2, top + 0.4, p.z + 0.25, 0.16, 0.12, 0.16); }
  const ry = axis(pts[0], pts[2]);
  for (let k = 0; k < 2; k++) { const q = loc(pts[1].x, pts[1].z, ry, -0.4 + k * 0.8, 0.6); reedBoat(b, q.x, top, q.z, ry + Math.PI / 2, 1.3, rng, true); }
}
function buildFishers(b, pts, rng) {
  // Fischer im Totoraboot mit Netzen, Schilfgürtel, Möwen, Bergkulisse
  const top = pts[0].top;
  for (const p of pts) { const [x, z] = inHex(rng, 0.25); reedBoat(b, p.x + x, top, p.z + z, rng() * 6, 1.1, rng); const n = loc(p.x + x, p.z + z, rng() * 6, 0.25, 0); for (let k = 0; k < 6; k++) b.add('sphere', '#e8e0d0', n.x + Math.cos(k) * 0.12, top + 0.01, n.z + Math.sin(k) * 0.12, 0.025); }
  for (let k = 0; k < 10; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.4) reeds(b, p.x + x, top, p.z + z, rng, 1.1, TOTORA); }
  for (let k = 0; k < 4; k++) { const p = pick(rng, pts); b.add('box', '#f4f4f0', p.x + (rng() - 0.5) * 0.6, top + 0.5 + rng() * 0.3, p.z + (rng() - 0.5) * 0.6, 0.12, 0.01, 0.03, rng() * 6, 0, 0.2); }
}
function buildCitadel(b, pts, rng, ctx) {
  // Inka-Bergzitadelle: Terrassen am Hang, Steinhäuser mit Strohdach, Sonnentempel, Treppen, Lamas
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = gh(ctx, m.x, m.z);
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, 0, 0.45 - k * 0.04); b.add('box', STONE_D, q.x, y - 0.25 + k * 0.07, q.z, 1.4 - k * 0.05, 0.08, 0.2, ry); b.add('box', '#6a8a44', q.x, y - 0.17 + k * 0.07, q.z, 1.38 - k * 0.05, 0.006, 0.18, ry); }
  const houses = [[-0.45, -0.05], [-0.2, -0.15], [0.1, -0.05], [0.35, -0.2], [-0.1, 0.12], [0.4, 0.08]];
  for (const [lx, lz] of houses) { const q = loc(m.x, m.z, ry, lx, lz), hy = footing(b, ctx, q.x, q.z, 0.18, 0.14, ry, STONE_D); b.add('box', STONE, q.x, hy, q.z, 0.18, 0.12, 0.14, ry); b.add('roof', '#c8a860', q.x, hy + 0.12, q.z, 0.2, 0.12, 0.2, ry + Math.PI / 2); }
  { const t = loc(m.x, m.z, ry, -0.05, -0.4), ty = footing(b, ctx, t.x, t.z, 0.3, 0.3, 0, STONE_D); b.add('cyl16', STONE, t.x, ty, t.z, 0.3, 0.14, 0.3); b.add('box', '#8a8274', t.x, ty + 0.14, t.z, 0.06, 0.08, 0.03, 0.4); }
  for (let k = 0; k < 2; k++) { const q = loc(m.x, m.z, ry, 0.6 + k * 0.1, 0.2), qy = gh(ctx, q.x, q.z); llama(b, q.x, qy, q.z, rng() * 6, 0.9, rng); }
  { const p = pts[2]; const py = gh(ctx, p.x, p.z); b.add('cone8', '#3a6a3a', p.x, py - 0.04, p.z, 0.5, 1.0, 0.45); b.add('puff', '#4a7a44', p.x, py + 0.5, p.z, 0.32, 0.3, 0.3); }
  for (let k = 0; k < 2; k++) { const q = loc(m.x, m.z, ry, -0.6 + k * 0.3, 0.3); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.6, { bodies: ['#e07020', '#2a6ab0'], hat: '#e8e0d0', hatShape: 'wide' }); }
}
function buildCondors(b, pts, rng, ctx) {
  // Kondorschlucht: tiefe Spalte, Kondore segeln in der Thermik, Aussichtsplattform mit Mauer
  const a = pts[0], e = pts[2], ry = axis(a, e), m = pts[1];
  { const n = 10; for (let k = 0; k < n; k++) { const q = loc(...Object.values(lerpP(a, e, (k + 0.5) / n)), ry, 0, 0.32); b.add('box', '#4a7a8a', q.x, gh(ctx, q.x, q.z) + 0.002, q.z, Math.hypot(e.x - a.x, e.z - a.z) / n + 0.04, 0.008, 0.12, ry); } }
  for (let k = 0; k < 7; k++) { const t = rng(), q = loc(...Object.values(lerpP(a, e, t)), ry, 0, 0.3 + (rng() - 0.5) * 0.4); condor(b, q.x, gh(ctx, q.x, q.z) + 0.4 + rng() * 0.7, q.z, rng() * 6, 1 + rng() * 0.5); }
  { const p = loc(m.x, m.z, ry, 0, -0.15), y = footing(b, ctx, p.x, p.z, 0.5, 0.3, ry, STONE_D); b.add('box', '#b8ab94', p.x, y, p.z, 0.5, 0.02, 0.3, ry); incaWall(b, loc(p.x, p.z, ry, -0.25, 0.15).x, y + 0.02, loc(p.x, p.z, ry, -0.25, 0.15).z, loc(p.x, p.z, ry, 0.25, 0.15).x, y + 0.02, loc(p.x, p.z, ry, 0.25, 0.15).z, 0.08, 0.04); for (let k = 0; k < 4; k++) andino(b, loc(p.x, p.z, ry, -0.18 + k * 0.12, 0.05).x, y + 0.02, loc(p.x, p.z, ry, -0.18 + k * 0.12, 0.05).z, rng, 0.6); }
}

const LANDMARKS = [
  L('alpacas', 'Alpakapferch', TRI, 'altiplano', buildAlpacas),
  L('caravan', 'Lamakarawane', BENT, 'altiplano', buildCaravan),
  L('canopy', 'Baumwipfelpfad', LINE3, 'forest', buildCanopy),
  L('cockrock', 'Felsenhahn-Balz', TRI, 'forest', buildCockOfTheRock),
  L('moray', 'Ringterrassen', TRI, 'quinoa', buildMoray),
  L('harvest', 'Kartoffelernte', LINE3, 'quinoa', buildHarvest),
  L('market', 'Andenmarkt', LINE3, 'village', buildMarket),
  L('church', 'Kolonialkirche', RHOMB, 'village', buildChurch),
  L('reedislands', 'Schilfinseln', TRI, 'titicaca', buildReedIslands),
  L('fishers', 'Totorafischer', LINE3, 'titicaca', buildFishers),
  L('citadel', 'Inka-Zitadelle', BENT, 'andes', buildCitadel),
  L('condors', 'Kondorschlucht', LINE3, 'andes', buildCondors),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'andes') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniqueAlpaca(b, rng, top, ctx) { llama(b, 0, gh(ctx, 0, 0), 0, 0.6, 2.4, rng, true); llama(b, 0.35, gh(ctx, 0.35, 0.25), 0.25, 1.4, 1.2, rng, true); andino(b, -0.3, gh(ctx, -0.3, 0.3), 0.3, rng); }
function uniqueBear(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  quad(b, 0, y, 0, 0.6, 2, { body: '#2a2420', head: '#2a2420', leg: '#1a1614', len: 0.22, w: 0.15, h: 0.13, tall: 0.05, ears: '#2a2420' });
  const h = loc(0, 0, 0.6, 0, 0.26); b.add('sphere', '#e8d8b0', h.x, y + 0.27, h.z, 0.07, 0.04, 0.07, 0.6);
  broadTree(b, -0.4, gh(ctx, -0.4, -0.3), -0.3, 1.2, rng, { crowns: FOREST, h: 0.45, w: 0.45 });
}
function uniqueOxPlough(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0), ry = 0.4;
  for (const k of [-1, 1]) { const p = loc(0, 0, ry, k * 0.12, 0.1); quad(b, p.x, y, p.z, ry, 1.3, { body: pick(rng, ['#8a5a3a', '#4a3a2a']), head: '#6a4a32', horns: '#e8e0d0', len: 0.26, w: 0.12, h: 0.12, tall: 0.08, tail: '#3a2a22' }); }
  const yk = loc(0, 0, ry, 0, 0.3); b.add('box', '#6a4a2a', yk.x, y + 0.28, yk.z, 0.4, 0.03, 0.03, ry);
  const pl = loc(0, 0, ry, 0, -0.3); rod(b, '#6a4a2a', yk.x, y + 0.27, yk.z, pl.x, y + 0.04, pl.z, 0.02);
  andino(b, loc(0, 0, ry, 0, -0.42).x, y, loc(0, 0, ry, 0, -0.42).z, rng, 0.8);
  for (let r = 0; r < 4; r++) { const p = loc(0, 0, ry, -0.4 + r * 0.25, -0.1); b.add('box', '#6a4a32', p.x, y - 0.01, p.z, 0.08, 0.02, 1.0, ry); }
}
function uniqueWeaver(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  rod(b, '#6a4a2a', -0.3, y, -0.1, -0.3, y + 0.3, -0.1, 0.02); rod(b, '#6a4a2a', 0.3, y, -0.1, 0.3, y + 0.3, -0.1, 0.02);
  for (let k = 0; k < 8; k++) b.add('box', PONCHO[k % PONCHO.length], 0, y + 0.06 + k * 0.03, -0.1, 0.56, 0.028, 0.008);
  person(b, 0, y, 0.12, rng, 1.3, { body: '#c8202a', hat: '#3a2a22', hatShape: 'wide', skin: '#b8885a' });
  for (let k = 0; k < 3; k++) b.add('sphere', pick(rng, PONCHO), 0.3 + k * 0.07, y + 0.04, 0.25, 0.06);
}
function uniquePumaBoat(b, rng, top) { reedBoat(b, 0, top, 0, 0.6, 3, rng, true); for (let k = 0; k < 4; k++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.45) reeds(b, x, top, z, rng, 1.2, TOTORA); } }
function uniqueSunGate(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.6, 0.3, 0, STONE_D);
  for (const k of [-1, 1]) b.add('box', STONE, k * 0.17, y, 0, 0.14, 0.42, 0.2);
  b.add('box', STONE, 0, y + 0.42, 0, 0.5, 0.12, 0.22);
  b.add('cyl16', '#e0b030', 0, y + 0.48, 0.112, 0.1, 0.01, 0.1, 0, Math.PI / 2);
  for (let k = 0; k < 4; k++) { const p = loc(0, 0, 0, -0.25 + k * 0.16, 0.35); b.add('box', STONE_D, p.x, gh(ctx, p.x, p.z) - 0.02, p.z, 0.14, 0.04 + k * 0.01, 0.12); }
  llama(b, 0.4, gh(ctx, 0.4, 0.2), 0.2, 2, 0.9, rng);
}

const RIM = (b) => ({
  altiplano: (x, y, z, rng, s) => b.add('cone8', '#c8b070', x, y - 0.005, z, 0.07 * s, 0.07 * s, 0.07 * s),
  forest: (x, y, z, rng, s) => bush(b, x, y, z, 0.8 * s, rng, FOREST),
  quinoa: (x, y, z, rng, s) => b.add('puff', pick(rng, QUINOA), x, y + 0.02, z, 0.1 * s, 0.06 * s, 0.1 * s),
  village: (x, y, z, rng, s) => { if (rng() < 0.3) b.add('boulder', STONE, x, y - 0.01, z, 0.06 * s, 0.04 * s, 0.06 * s); },
  titicaca: (x, y, z, rng, s, g) => { if (g.s > 0.4) reeds(b, x, y, z, rng, 0.7 * s, TOTORA); },
  andes: (x, y, z, rng, s) => b.add('boulder', '#8a7a6a', x, y - 0.02, z, 0.1 * s, 0.07 * s, 0.1 * s, rng() * 6),
});
const withRim = withRimOf(RIM);

const andesAir = makeAmbient([
  { n: 50, W: 36, H: 1.2, size: 0.03, speed: [-0.01, 0.01], sway: 0.8, opacity: 0.6, color: '#f4f0e8', flutter: 0.6, y0: 0.2 },
]);

export default {
  id: 'peru',
  name: 'Peru',
  blurb: 'Lamas, Inka, Titicacasee',
  badge: ['#fdba74', '#ea580c', '#7c2d12'],
  glyph: 'llama',
  ink: '#FFFFFF',
  background: '#c8c0b0',
  frontierColor: '#ffffff',
  slotColor: '#f6f2ea',
  frameColor: '#8a5a3a',
  defaultType: 'altiplano',
  start: ['altiplano', 'forest', 'quinoa', 'village', 'titicaca', 'andes', 'altiplano'],
  waterType: 'titicaca',
  mountainType: 'andes',
  relief: { low: '#7a7a50', rock: '#8a7a6a', dark: '#5a4e44', snow: '#f8f8fa', wet: '#4a4a3a', flower: '#8a8048', lush: '#4a6a3a' },
  affinity: { forest: 'green', altiplano: 'flower', quinoa: 'flower', titicaca: 'wet' },
  shore: '#b8a888',
  terrains: {
    altiplano: { surface: 'grass', name: 'Hochland', glyph: 'llama', ink: '#FFFBE8', rough: 0.92, color: '#9a9458', side: '#6a5a3a', ui: '#b8a050', weight: 19, deco: decoAltiplano },
    forest: { surface: 'moss', name: 'Nebelwald', glyph: 'monstera', ink: '#EEFFE8', rough: 0.92, color: '#3a5a34', side: '#4a3a2a', ui: '#2e7a4a', weight: 17, deco: decoForest },
    quinoa: { surface: 'grass', name: 'Terrassenfeld', glyph: 'wheat', ink: '#FFF4EC', rough: 0.88, color: '#7a8a44', side: '#6a4a32', ui: '#c8502a', weight: 17, deco: decoQuinoa },
    village: { surface: 'dirt', name: 'Andendorf', glyph: 'house', ink: '#FFF4E8', rough: 0.88, color: '#a89070', side: '#7a5a3a', ui: '#b05a3a', weight: 15, deco: decoVillage },
    titicaca: { surface: 'sand', name: 'Titicacasee', glyph: 'wave', ink: '#E8F4FF', rough: 0.1, color: LAKE, side: '#3a4a5a', ui: '#2a5a9a', height: 0.14, weight: 16, deco: decoLake },
    andes: { surface: 'rock', name: 'Anden', glyph: 'mountain', ink: '#F4F8FF', rough: 0.85, color: '#7a6a5a', side: '#4a4038', ui: '#6a5a50', weight: 13, deco: decoAndes },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { altiplano: 'Altiplano', forest: 'Nebelwälder', quinoa: 'Heiliges Tal', village: 'Andenstadt', titicaca: 'Titicaca', andes: 'Kordilleren' },
  uniqueBase: { color: '#a89070', side: '#7a5a3a' },
  uniques: [
    { id: 'alpaca', name: 'Alpaka', likes: 'altiplano', mult: 2, build: uniqueAlpaca },
    { id: 'bear', name: 'Brillenbär', likes: 'forest', mult: 3, build: uniqueBear },
    { id: 'oxplough', name: 'Ochsengespann', likes: 'quinoa', mult: 2, build: uniqueOxPlough },
    { id: 'weaver', name: 'Weberin', likes: 'village', mult: 2, build: uniqueWeaver },
    { id: 'pumaboat', name: 'Pumaboot', likes: 'titicaca', mult: 2, build: uniquePumaBoat },
    { id: 'sungate', name: 'Sonnentor', likes: 'andes', mult: 2, build: uniqueSunGate, pad: 0.55 },
  ].map(withRim),
  ambient: andesAir,
  water: { absorb: [6, 2.0, 1.4], deep: '#1a3a5a', mix: 0.3, gain: 0.4 },
  // Himmel/Licht: dünne Höhenluft, tiefblau, scharfes Licht
  sky: { top: '#2a5ab0', mid: '#88b0e0', horizon: '#dce8f4', fog: '#d4dce4', sun: '#fff4e0', fill: '#c0ccd8', rim: '#ffe0c0', clouds: '#ffffff' },
  surfaces: {
    '#e0b030': [0.3, 1, 0], '#3a6a9a': [0.1, 0, 0], '#5a8ab0': [0.1, 0, 0], '#4a8aa0': [0.1, 0, 0], '#ff5a10': [0.4, 0.2, 0],
  },
  en: {
    name: 'Peru',
    blurb: 'Llamas, Inca, Lake Titicaca',
    terrains: { altiplano: 'Highland', forest: 'Cloud forest', quinoa: 'Terrace field', village: 'Andean village', titicaca: 'Lake Titicaca', andes: 'Andes' },
    clusters: { altiplano: 'Altiplano', forest: 'Cloud forests', quinoa: 'Sacred Valley', village: 'Andean town', titicaca: 'Titicaca', andes: 'Cordilleras' },
    supers: {
      alpacas: 'Alpaca Corral', caravan: 'Llama Caravan', canopy: 'Canopy Walk', cockrock: 'Cock-of-the-Rock Lek',
      moray: 'Ring Terraces', harvest: 'Potato Harvest', market: 'Andean Market', church: 'Colonial Church',
      reedislands: 'Reed Islands', fishers: 'Totora Fishers', citadel: 'Inca Citadel', condors: 'Condor Canyon',
    },
    uniques: { alpaca: 'Alpaca', bear: 'Spectacled Bear', oxplough: 'Ox Team', weaver: 'Weaver', pumaboat: 'Puma Boat', sungate: 'Sun Gate' },
  },
};
