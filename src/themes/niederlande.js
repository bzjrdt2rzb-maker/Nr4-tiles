// Land Niederlande: bunte Tulpenfelder in Streifen, Polderwiesen mit Kühen und Gräben, Windmühlen, Grachtenstädte
// mit schmalen Giebelhäusern, Kanäle mit Booten und Dünen mit Strandhafer an der Küste.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, steam, shade, lying } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, mid, centroid, axis, lerpP, TRI, LINE3, BENT, RHOMB, L, withRimOf,
  person, quad, gable, broadTree, boat, reeds, townDeco,
} from './common.js';

const TULIPS = ['#e0302a', '#f0c020', '#e060a0', '#f07820', '#ffffff', '#8a3aa0'];
const BRICK = ['#8a3a2a', '#7a3424', '#9a4a32', '#6a2e22'], BRICK_L = '#b8664a';
const ROOF = '#3a3a3e', TILE = '#a84a2e', WHITE = '#f4f0e8', GREEN = '#2e5a3a';
const COW = { body: '#f2f0ea', head: '#2a2624', leg: '#3a3430', len: 0.26, w: 0.13, h: 0.12, tall: 0.07, horns: '#e8e0c8', tail: '#2a2624' };
const CANAL = '#3a6a78', SAND = '#e0d2a8';
const dutch = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: ['#2a4a8a', '#e07020', '#3a3a3a', '#a03a3a', '#f0f0f0'], hat: '#e8d8a0', skin: '#f0d0b8' });

// Tulpe: Stiel, zwei Blätter, Blütenkelch
function tulip(b, x, y, z, color, s = 1) {
  rod(b, '#4a8a3a', x, y, z, x, y + 0.08 * s, z, 0.008 * s);
  b.add('cone4', '#4a8a3a', x, y, z, 0.03 * s, 0.05 * s, 0.01 * s, 0.6);
  b.add('cyl8', color, x, y + 0.07 * s, z, 0.03 * s, 0.035 * s, 0.03 * s);
}
// Tulpenfeld in farbigen Streifen: auf vollen Feldern ein Raster, sonst Büschel
function tulipRows(b, c, colors, dens = 1) {
  const { rng, top } = c;
  const ry = c.frac === 1 ? Math.floor(rng() * 3) * Math.PI / 3 : 0;
  if (c.frac === 1) {
    for (let r = -6; r <= 6; r++) {
      const col = colors[(r + 12) % colors.length];
      const a = loc(0, 0, ry, -0.8, r * 0.12), e = loc(0, 0, ry, 0.8, r * 0.12);
      for (let i = 0; i <= 15; i++) {
        const t = i / 15, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t;
        if (Math.hypot(x, z) > 0.8 || Math.abs(x) * 0.5 + Math.abs(z) * 0.866 > 0.78 || Math.abs(x) > 0.82) continue;
        if (rng() < 0.15 * (2 - dens)) continue;
        b.add('box', shade(col, 0.9), x, top, z, 0.1, 0.03, 0.06, ry);
        tulip(b, x, top + 0.02, z, col, 0.9);
      }
    }
  } else {
    for (let i = 0; i < count(c, 14); i++) { const [x, z] = c.pt(); tulip(b, x, top, z, pick(rng, colors), 1); }
  }
}
// Windmühle: achteckiger Turm, Galerie, Kappe, vier Flügel mit Gitter
function windmill(b, ctx, x, z, ry, s = 1, rng, y0) {
  const y = y0 ?? (ctx ? footing(b, ctx, x, z, 0.3 * s, 0.3 * s, ry, BRICK[1]) : 0);
  b.add('cyl8', BRICK[1], x, y, z, 0.3 * s, 0.12 * s, 0.3 * s);
  b.add('cone8', '#3a3a34', x, y + 0.12 * s, z, 0.28 * s, 0.6 * s, 0.28 * s);
  b.add('cyl8', '#4a4a40', x, y + 0.12 * s, z, 0.24 * s, 0.4 * s, 0.24 * s);
  b.add('cyl8', '#5a3d2b', x, y + 0.26 * s, z, 0.42 * s, 0.02 * s, 0.42 * s);
  b.add('dome', '#3a3a34', x, y + 0.5 * s, z, 0.18 * s, 0.12 * s, 0.24 * s, ry);
  b.add('box', '#5a3d2b', loc(x, z, ry, 0, 0.081 * s).x, y + 0.12 * s, loc(x, z, ry, 0, 0.081 * s).z, 0.05 * s, 0.1 * s, 0.02 * s, ry);
  const hub = loc(x, z, ry, 0, 0.13 * s), hy = y + 0.52 * s, turn = rng ? rng() * 1.5 : 0.4;
  b.add('sphere', '#2a2a2a', hub.x, hy, hub.z, 0.04 * s);
  for (let k = 0; k < 4; k++) {
    const a = turn + k * Math.PI / 2, dx = Math.cos(a), dy = Math.sin(a);
    const tip = loc(hub.x, hub.z, ry, dx * 0.4 * s, 0);
    rod(b, '#5a3d2b', hub.x, hy, hub.z, tip.x, hy + dy * 0.4 * s, tip.z, 0.016 * s, 'box');
    const lx = dx * 0.1 * s - dy * 0.04 * s, ly = dy * 0.1 * s + dx * 0.04 * s, sm = loc(hub.x, hub.z, ry, lx, 0.006 * s);
    b.add('box', '#efe6d4', sm.x, hy + ly, sm.z, 0.06 * s, 0.28 * s, 0.006, ry, 0, a - Math.PI / 2);
  }
  return y;
}
// Giebelhaus an der Gracht: schmal und hoch, Treppengiebel/Glockengiebel, große Fenster, weiße Fensterrahmen
function canalHouse(b, x, y, z, ry, rng, h = 0.4, w = 0.18) {
  const C = pick(rng, BRICK), d = 0.24;
  b.add('box', C, x, y, z, w, h, d, ry);
  const fr = loc(x, z, ry, 0, d / 2 + 0.004);
  for (let f = 0; f < Math.max(2, Math.round(h / 0.13)); f++) for (const k of [-1, 1]) { const p = loc(fr.x, fr.z, ry, k * w * 0.24, 0); b.add('box', WHITE, p.x, y + 0.04 + f * 0.12, p.z, 0.052, 0.08, 0.008, ry); b.add('box', '#3a4a5a', p.x, y + 0.048 + f * 0.12, p.z, 0.04, 0.064, 0.01, ry); }
  b.add('box', '#1a2a24', fr.x, y, fr.z, 0.05, 0.09, 0.01, ry);
  // Giebel auf der Vorderseite: Treppe oder Glocke
  const kind = Math.floor(rng() * 3);
  b.add('roof', ROOF, x, y + h, z, w * 1.02, 0.16, d * 1.02, ry);
  const gp = loc(x, z, ry, 0, d / 2 - 0.01);
  if (kind === 0) for (let k = 0; k < 3; k++) b.add('box', C, gp.x, y + h + k * 0.05, gp.z, w * (1 - k * 0.3), 0.05, 0.03, ry);
  else if (kind === 1) { b.add('box', C, gp.x, y + h, gp.z, w * 0.7, 0.1, 0.03, ry); b.add('dome', C, gp.x, y + h + 0.1, gp.z, w * 0.7, 0.08, 0.03, ry); b.add('box', WHITE, gp.x, y + h - 0.004, gp.z, w * 1.04, 0.012, 0.035, ry); }
  else { b.add('box', C, gp.x, y + h, gp.z, w, 0.04, 0.03, ry); b.add('cone4', C, gp.x, y + h + 0.04, gp.z, w * 1.25, 0.14, 0.03 * 1.4, ry + Math.PI / 4); }
  { const hk = loc(gp.x, gp.z, ry, 0, 0.03); b.add('box', '#2a2a2a', hk.x, y + h + 0.06, hk.z, 0.01, 0.01, 0.04, ry); }
}
function bike(b, x, y, z, ry, rng) {
  const C = pick(rng, ['#1a1a1a', '#3a5a8a', '#a03a3a']);
  for (const k of [-1, 1]) { const w = loc(x, z, ry, k * 0.045, 0); lying(b, 'torus', '#2a2a2a', w.x, y + 0.035, w.z, 0.07, 0.04, ry + Math.PI / 2); }
  rod(b, C, loc(x, z, ry, -0.045, 0).x, y + 0.035, loc(x, z, ry, -0.045, 0).z, loc(x, z, ry, 0.03, 0).x, y + 0.08, loc(x, z, ry, 0.03, 0).z, 0.008);
  rod(b, C, loc(x, z, ry, 0.045, 0).x, y + 0.035, loc(x, z, ry, 0.045, 0).z, loc(x, z, ry, 0.03, 0).x, y + 0.08, loc(x, z, ry, 0.03, 0).z, 0.008);
}

// ---------- Deko pro Feldart ----------
function decoTulips(b, c) {
  const { rng } = c;
  const set = [pick(rng, TULIPS), pick(rng, TULIPS), pick(rng, TULIPS)];
  tulipRows(b, c, set, 1 + 0.5 * c.grow);
  if (c.level === 6 && rng() < 0.6) { const [x, z] = c.pt(); windmill(b, c, x, z, rng() * 6, 0.8, rng); }
}
function decoPolder(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 2 + c.grow); i++) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.85, rng() < 0.3 ? { ...COW, body: '#3a2a24' } : COW); }
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, ['#5a8a3a', '#6a9a44']), x, top, z, 0.08, 0.04, 0.08); }
  if (c.frac === 1) {
    // Entwässerungsgraben und Weidenbäume
    // alle Gräben laufen weltweit parallel, wie im echten Polder
    const a = 0, p = loc(0, 0, a, -0.55, 0.18), q = loc(0, 0, a, 0.55, 0.18);
    for (const dz of [-0.36, 0]) { const o = loc(0, 0, a, 0, 0.18 + dz); b.add('box', CANAL, o.x, top - 0.008, o.z, 1.0, 0.012, 0.05, a); }
    for (const t of [0.25, 0.75]) { const w = lerpP(p, q, t), o = loc(w.x, w.z, a, 0, 0.1); broadTree(b, o.x, top, o.z, 0.55, rng, { crowns: ['#6a9a5a', '#7aa864'], trunk: '#5a4a3a', h: 0.35, w: 0.4 }); }
  }
  if (c.level === 6) { const [x, z] = c.pt(); windmill(b, c, x, z, rng() * 6, 1, rng); }
}
function decoMills(b, c) {
  // Mühlenreihe am Deich: mehrere Windmühlen, Schilf, Wassergräben
  const { rng, top } = c;
  const n = c.level === 6 ? 3 : count(c, 2);
  for (const [x, z] of spreadIn(c, n, 0.5)) windmill(b, c, x, z, 0.4 + (rng() - 0.5) * 0.4, 0.95 + 0.3 * c.grow, rng);
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); reeds(b, x, top, z, rng, 1); }
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); b.add('puff', '#6a9a44', x, top, z, 0.08, 0.04, 0.08); }
}
function decoCity(b, c) {
  townDeco(b, c, 'city', {
    road: '#8a6a5a', edge: '#6a4e42',
    house: (b2, x, y, z, ry, g, rng) => { const h = 0.32 + rng() * 0.12 + 0.25 * g; canalHouse(b2, x, y, z, ry, rng, h); const n = loc(x, z, ry, 0.19, 0); canalHouse(b2, n.x, y, n.z, ry, rng, h + (rng() - 0.5) * 0.1); },
    plaza: (b2, x, y, z, rng) => { b2.add('cyl16', '#7a6a5a', x, y, z, 0.3, 0.012, 0.3); for (let k = 0; k < 3; k++) { const p = loc(x, z, k * 2.1, 0.1, 0); b2.add('box', pick(rng, ['#e0302a', '#f0c020', '#e060a0']), p.x, y, p.z, 0.08, 0.05, 0.08, k); } },
    street: (b2, x, y, z, rng) => (rng() < 0.6 ? bike(b2, x, y, z, rng() * 6, rng) : dutch(b2, x, y, z, rng, 0.65)),
  });
}
function decoCanal(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 1.2, { hull: '#2a4a3a', inner: '#c8a060', sail: '#c86a2a' }); return; }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.pt(); reeds(b, x, top, z, rng, 1, '#5a7a3a'); }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 0.9, { hull: pick(rng, ['#2a4a6a', '#6a2a2a', '#2a4a3a']) }); }
  if (rng() < 0.4) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) b.add('sphere', '#ffffff', x + k * 0.05, top + 0.02, z, 0.035, 0.025, 0.05); }
}
function decoDunes(b, c) {
  // Dünen an der Küste: weiche Sandhügel mit Strandhafer, Holzpfähle, Strandkörbe
  const { rng, top } = c;
  for (let i = 0; i < count(c, 4 + 2 * c.grow); i++) { const [x, z] = c.pt(); const s = 0.4 + rng() * 0.4 + 0.3 * c.grow; b.add('dome', SAND, x, top - 0.02, z, s, s * 0.35, s * 0.8, rng() * 6); }
  for (let i = 0; i < count(c, 14); i++) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) b.add('cone4', pick(rng, ['#a8a868', '#b8b074', '#8a9a5a']), x + (rng() - 0.5) * 0.04, top + (c.ground ? 0 : 0), z + (rng() - 0.5) * 0.04, 0.012, 0.1 + rng() * 0.05, 0.012, rng() * 6, (rng() - 0.5) * 0.4); }
  if (c.level === 6) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) { const p = loc(x, z, 0.3, k * 0.15, 0); b.add('box', '#f0ece0', p.x, top, p.z, 0.1, 0.14, 0.08, 0.3); b.add('dome', pick(rng, ['#3a6aa0', '#e07020']), p.x, top + 0.13, p.z, 0.1, 0.06, 0.08, 0.3); } }
}

const edgeDeco = {};

// ---------- Speziallandschaften ----------
function buildKeukenhof(b, pts, rng, ctx) {
  // Blumenpark: geschwungene Beete in Wellenform, Teich mit Springbrunnen, Windmühle am Rand, Spaziergänger
  const m = centroid(pts);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2, rad = 0.38 + r * 0.17 + Math.sin(a * 3) * 0.05, x = m.x + Math.cos(a) * rad, z = m.z + Math.sin(a) * rad * 0.9;
    tulip(b, x, gh(ctx, x, z), z, TULIPS[(r + (k > 20 ? 2 : 0)) % TULIPS.length], 1.2);
  }
  b.add('cyl16', '#8a8a80', m.x, gh(ctx, m.x, m.z), m.z, 0.5, 0.04, 0.5);
  b.add('cyl16', CANAL, m.x, gh(ctx, m.x, m.z) + 0.041, m.z, 0.44, 0.004, 0.44);
  steam(b, m.x, gh(ctx, m.x, m.z) + 0.05, m.z, rng, 3, 0.4, '#e8f4f8');
  windmill(b, ctx, pts[1].x + 0.25, pts[1].z, 0.6, 0.9, rng);
  for (let k = 0; k < 5; k++) { const a = k * 1.3, x = m.x + Math.cos(a) * 0.95, z = m.z + Math.sin(a) * 0.85; dutch(b, x, gh(ctx, x, z), z, rng); }
}
function buildFlowerAuction(b, pts, rng, ctx) {
  // Blumenzucht: Gewächshäuser aus Glas, Karren voller Tulpen, Lastenrad
  const a = pts[0], e = pts[2], ry = axis(a, e);
  for (const p of [a, pts[1]]) {
    const y = footing(b, ctx, p.x, p.z, 0.7, 0.4, ry);
    for (let k = 0; k < 3; k++) { const q = loc(p.x, p.z, ry, 0, -0.13 + k * 0.13); b.add('box', '#d8e8ec', q.x, y, q.z, 0.66, 0.16, 0.13, ry); b.add('roof', '#c8e0e8', q.x, y + 0.16, q.z, 0.13, 0.08, 0.66, ry); }
    for (let k = 0; k < 8; k++) { const q = loc(p.x, p.z, ry, -0.28 + k * 0.08, 0.02); tulip(b, q.x, y, q.z, TULIPS[k % 6], 1.1); }
  }
  for (let k = 0; k < 3; k++) { const q = loc(e.x, e.z, ry, -0.2 + k * 0.2, 0), y = gh(ctx, q.x, q.z); b.add('box', '#8a6a4a', q.x, y + 0.04, q.z, 0.16, 0.05, 0.1, ry); for (const s of [-1, 1]) { const w = loc(q.x, q.z, ry, 0, s * 0.055); lying(b, 'cyl16', '#3a3a3a', w.x, y + 0.035, w.z, 0.07, 0.015, ry + Math.PI / 2); } for (let j = 0; j < 5; j++) { const f = loc(q.x, q.z, ry, -0.06 + j * 0.03, 0); tulip(b, f.x, y + 0.09, f.z, TULIPS[(k + j) % 6], 0.9); } dutch(b, loc(q.x, q.z, ry, 0, 0.12).x, y, loc(q.x, q.z, ry, 0, 0.12).z, rng); }
}
function buildCheeseMarket(b, pts, rng, ctx) {
  // Käsemarkt: Waaghaus mit Glockentürmchen, gelbe Käselaibe in Reihen, Käseträger mit Bahren
  const m = centroid(pts), ry = 0.3;
  const y = footing(b, ctx, pts[0].x, pts[0].z, 0.46, 0.36, ry, BRICK[1]);
  b.add('box', BRICK[0], pts[0].x, y, pts[0].z, 0.46, 0.32, 0.36, ry);
  b.add('roof', ROOF, pts[0].x, y + 0.32, pts[0].z, 0.52, 0.2, 0.42, ry + Math.PI / 2);
  b.add('box', WHITE, pts[0].x, y + 0.5, pts[0].z, 0.1, 0.12, 0.1, ry); b.add('cone8', ROOF, pts[0].x, y + 0.62, pts[0].z, 0.13, 0.18, 0.13);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const q = loc(m.x, m.z, ry, -0.4 + k * 0.13, 0.1 + r * 0.16), qy = gh(ctx, q.x, q.z); b.add('cyl16', '#f2c230', q.x, qy, q.z, 0.1, 0.045, 0.1); b.add('cyl16', '#f2c230', q.x, qy + 0.045, q.z, 0.1, 0.04, 0.1); }
  for (let k = 0; k < 2; k++) { const q = loc(m.x, m.z, ry, -0.2 + k * 0.45, 0.65), qy = gh(ctx, q.x, q.z); b.add('box', '#d8a83a', q.x, qy + 0.08, q.z, 0.22, 0.02, 0.1, ry); for (let j = 0; j < 3; j++) { const c0 = loc(q.x, q.z, ry, -0.06 + j * 0.06, 0); b.add('cyl16', '#f2c230', c0.x, qy + 0.1, c0.z, 0.06, 0.04, 0.06); } for (const s of [-1, 1]) { const pp = loc(q.x, q.z, ry, s * 0.14, 0); person(b, pp.x, qy, pp.z, rng, 0.7, { body: WHITE, hat: s > 0 ? '#e02a2a' : '#2a6ab0', hatShape: 'wide' }); } }
}
function buildHayFarm(b, pts, rng, ctx) {
  // Bauernhof mit Spitzdach (Stelpboerderij), Heuberg mit verschiebbarem Dach, Kühe, Gänse
  const p = mid(pts), ry = axis(pts[0], pts[2]);
  const y = footing(b, ctx, p.x, p.z, 0.5, 0.5, ry);
  b.add('box', BRICK[2], p.x, y, p.z, 0.5, 0.18, 0.5, ry);
  b.add('cone4', '#b8a060', p.x, y + 0.18, p.z, 0.84, 0.5, 0.84, ry + Math.PI / 4);
  b.add('box', GREEN, loc(p.x, p.z, ry, 0, 0.252).x, y, loc(p.x, p.z, ry, 0, 0.252).z, 0.12, 0.14, 0.01, ry);
  { const h = loc(p.x, p.z, ry, 0.55, 0.2), hy = gh(ctx, h.x, h.z); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = loc(h.x, h.z, ry, lx * 0.1, lz * 0.1); rod(b, '#5a3d2b', q.x, hy, q.z, q.x, hy + 0.4, q.z, 0.02, 'box'); } b.add('dome', '#d8c070', h.x, hy, h.z, 0.24, 0.24, 0.24); b.add('cone4', '#b8a060', h.x, hy + 0.3, h.z, 0.3, 0.14, 0.3, ry + Math.PI / 4); }
  for (let k = 0; k < 5; k++) { const q = pick(rng, [pts[0], pts[2]]), [x, z] = inHex(rng, 0.5); quad(b, q.x + x, gh(ctx, q.x + x, q.z + z), q.z + z, rng() * 6, 0.9, COW); }
  for (let k = 0; k < 4; k++) { const [x, z] = inHex(rng, 0.3), X = p.x + x + 0.4, Z = p.z + z - 0.3; quad(b, X, gh(ctx, X, Z), Z, rng() * 6, 0.45, { body: '#f8f8f4', head: '#f8f8f4', leg: '#e8a030', neck: 0.06, len: 0.16, w: 0.09, h: 0.09, tall: 0.05 }); }
}
function buildMillRow(b, pts, rng, ctx) {
  // Mühlenreihe entlang eines Kanals: sechs Poldermühlen, Schilf, Wassergraben
  const a = loc(pts[0].x, pts[0].z, axis(pts[0], pts[2]), -0.4, 0), e = loc(pts[2].x, pts[2].z, axis(pts[0], pts[2]), 0.4, 0), ry = axis(a, e);
  const cm = lerpP(a, e, 0.5), L2 = Math.hypot(e.x - a.x, e.z - a.z), cy = gh(ctx, cm.x, cm.z);
  b.add('box', CANAL, cm.x, cy - 0.006, cm.z, L2 + 0.4, 0.012, 0.18, ry);
  for (let k = 0; k < 5; k++) { const q = loc(...Object.values(lerpP(a, e, k / 4)), ry, 0, 0.24); windmill(b, ctx, q.x, q.z, ry + Math.PI / 2 + 0.3, 1.1, rng); }
  for (let k = 0; k < 10; k++) { const q = loc(...Object.values(lerpP(a, e, rng())), ry, 0, -0.14 + (rng() - 0.5) * 0.04); reeds(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
  boat(b, cm.x, cy, cm.z, ry + Math.PI / 2, 0.9, { hull: '#2a4a3a', person: '#e07020', rng });
}
function buildSawMill(b, pts, rng, ctx) {
  // große Kornmühle auf einem Ziegelsockel (Stellingmolen) mit Rundgang, daneben Säcke und Karren
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  const y = footing(b, ctx, m.x, m.z, 0.6, 0.6, ry, BRICK[1]);
  b.add('cyl8', BRICK[0], m.x, y, m.z, 0.6, 0.4, 0.6);
  b.add('cyl8', '#5a3d2b', m.x, y + 0.4, m.z, 0.86, 0.03, 0.86);
  for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; b.add('box', '#5a3d2b', m.x + Math.cos(a) * 0.42, y + 0.43, m.z + Math.sin(a) * 0.42, 0.012, 0.08, 0.012); }
  windmill(b, null, m.x, m.z, ry, 1.9, rng, y + 0.15);
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, 0.5 + (k % 3) * 0.1, 0.3 + Math.floor(k / 3) * 0.1); b.add('sphere', '#e8dcc0', q.x, gh(ctx, q.x, q.z) + 0.04, q.z, 0.09, 0.08, 0.07); }
  dutch(b, loc(m.x, m.z, ry, 0.4, 0.5).x, gh(ctx, loc(m.x, m.z, ry, 0.4, 0.5).x, loc(m.x, m.z, ry, 0.4, 0.5).z), loc(m.x, m.z, ry, 0.4, 0.5).z, rng);
}
function buildCanalRing(b, pts, rng, ctx) {
  // Grachtengürtel: zwei Häuserzeilen beidseits einer Gracht, Bogenbrücke mit Fahrrädern, Hausboote
  const m = centroid(pts), ry = axis(pts[0], pts[1]), my = gh(ctx, m.x, m.z);
  b.add('box', '#6a6a60', m.x, my - 0.04, m.z, 1.9, 0.04, 0.4, ry);
  b.add('box', CANAL, m.x, my - 0.002, m.z, 1.9, 0.004, 0.36, ry);
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const q = loc(m.x, m.z, ry, -0.8 + k * 0.2, s * 0.42), qy = gh(ctx, q.x, q.z); canalHouse(b, q.x, qy, q.z, ry + (s > 0 ? Math.PI : 0), rng, 0.36 + rng() * 0.18); }
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, -0.8 + k * 0.32, (k % 2 ? 1 : -1) * 0.26); broadTree(b, q.x, gh(ctx, q.x, q.z), q.z, 0.4, rng, { crowns: ['#5a8a44'], h: 0.3, w: 0.3 }); }
  { const br = loc(m.x, m.z, ry, 0.1, 0); b.add('box', BRICK[2], br.x, my + 0.03, br.z, 0.16, 0.03, 0.5, ry); b.add('box', BRICK[2], br.x, my - 0.04, br.z, 0.16, 0.07, 0.08, ry); for (const s of [-1, 1]) { const r = loc(br.x, br.z, ry, s * 0.075, 0); b.add('box', '#2a2a2a', r.x, my + 0.06, r.z, 0.008, 0.05, 0.5, ry); } bike(b, br.x, my + 0.06, br.z, ry + Math.PI / 2, rng); }
  for (const t of [-0.6, 0.55]) { const q = loc(m.x, m.z, ry, t, 0.06); b.add('box', pick(rng, ['#2a5a3a', '#3a4a6a']), q.x, my - 0.01, q.z, 0.4, 0.06, 0.12, ry); b.add('box', WHITE, q.x, my + 0.05, q.z, 0.3, 0.08, 0.1, ry); b.add('box', '#3a3a3a', q.x, my + 0.13, q.z, 0.32, 0.012, 0.11, ry); }
}
function buildMarketSquare(b, pts, rng, ctx) {
  // Marktplatz mit Rathaus, Kirchturm, Marktständen und Drehorgel
  const m = centroid(pts), ry = axis(pts[0], pts[1]), my = gh(ctx, m.x, m.z);
  b.add('cyl16', '#8a6a5a', m.x, my, m.z, 1.1, 0.012, 1.0);
  { const p = pts[2], y = footing(b, ctx, p.x, p.z, 0.5, 0.3, ry, BRICK[1]); b.add('box', WHITE, p.x, y, p.z, 0.5, 0.36, 0.3, ry); b.add('roof', ROOF, p.x, y + 0.36, p.z, 0.56, 0.2, 0.36, ry + Math.PI / 2); b.add('box', WHITE, p.x, y + 0.52, p.z, 0.1, 0.16, 0.1, ry); b.add('dome', '#3a6a5a', p.x, y + 0.68, p.z, 0.12, 0.12, 0.12); for (let k = 0; k < 4; k++) { const w = loc(p.x, p.z, ry, -0.18 + k * 0.12, 0.152); b.add('box', '#3a4a5a', w.x, y + 0.14, w.z, 0.06, 0.12, 0.006, ry); } }
  { const p = pts[0], y = footing(b, ctx, p.x, p.z, 0.24, 0.24, ry, BRICK[1]); b.add('box', BRICK[0], p.x, y, p.z, 0.24, 0.7, 0.24, ry); b.add('box', BRICK_L, p.x, y + 0.7, p.z, 0.18, 0.18, 0.18, ry); b.add('cone8', '#3a6a5a', p.x, y + 0.88, p.z, 0.18, 0.3, 0.18); }
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.3 + k * 0.2, -0.2), qy = gh(ctx, q.x, q.z); b.add('box', '#8a6a4a', q.x, qy, q.z, 0.16, 0.08, 0.1, ry); b.add('roof', pick(rng, ['#e0302a', '#f0f0f0', '#2a6ab0']), q.x, qy + 0.18, q.z, 0.2, 0.06, 0.14, ry + Math.PI / 2); for (const s of [-1, 1]) { const pp = loc(q.x, q.z, ry, s * 0.07, 0); rod(b, '#8a6a4a', pp.x, qy + 0.08, pp.z, pp.x, qy + 0.18, pp.z, 0.01); } dutch(b, loc(q.x, q.z, ry, 0, 0.12).x, qy, loc(q.x, q.z, ry, 0, 0.12).z, rng, 0.65); }
  { const q = loc(m.x, m.z, ry, 0.35, 0.15), qy = gh(ctx, q.x, q.z); b.add('box', '#6a2a2a', q.x, qy + 0.04, q.z, 0.12, 0.14, 0.08, ry); for (const s of [-1, 1]) { const w = loc(q.x, q.z, ry, s * 0.06, 0); lying(b, 'cyl16', '#3a3a3a', w.x, qy + 0.04, w.z, 0.08, 0.015, ry); } b.add('box', '#d8b25a', q.x, qy + 0.18, q.z, 0.12, 0.03, 0.08, ry); }
}
function buildLocks(b, pts, rng) {
  // Schleuse: zwei Holztore, Schleusenkammer aus Ziegeln, Wärterhaus, Boote warten
  const top = pts[0].top, a = pts[0], e = pts[2], ry = axis(a, e), m = pts[1];
  for (const s of [-1, 1]) { const w = loc(m.x, m.z, ry, 0, s * 0.22); b.add('box', BRICK[1], w.x, top - 0.08, w.z, 0.9, 0.14, 0.08, ry); }
  for (const t of [-0.45, 0.45]) { const g = loc(m.x, m.z, ry, t, 0); b.add('box', '#5a3d2b', g.x, top - 0.08, g.z, 0.04, 0.18, 0.38, ry); for (const s of [-1, 1]) { const arm = loc(g.x, g.z, ry, 0, s * 0.22); rod(b, '#f0f0f0', arm.x, top + 0.07, arm.z, loc(arm.x, arm.z, ry, t > 0 ? 0.22 : -0.22, s * 0.06).x, top + 0.07, loc(arm.x, arm.z, ry, t > 0 ? 0.22 : -0.22, s * 0.06).z, 0.016, 'box'); } }
  { const h = loc(m.x, m.z, ry, 0, 0.45); gable(b, null, h.x, h.z, 0.24, 0.18, 0.16, ry, { wall: WHITE, roof: TILE, y: top + 0.06, shutter: GREEN }); b.add('box', BRICK[1], h.x, top - 0.1, h.z, 0.28, 0.16, 0.22, ry); }
  boat(b, m.x, top, m.z, ry + Math.PI / 2, 1, { hull: '#2a4a6a', person: '#e07020', rng });
  for (const p of [a, e]) boat(b, p.x, top, p.z, ry + Math.PI / 2, 1.1, { hull: pick(rng, ['#6a2a2a', '#2a4a3a']), sail: '#e8dcc0' });
}
function buildIceSkating(b, pts, rng) {
  // zugefrorene Gracht im Winter: Eisfläche, Schlittschuhläufer, Koek-en-zopie-Stand
  const top = pts[0].top;
  for (const p of pts) b.add('cyl16', '#dfeef4', p.x, top - 0.004, p.z, 1.7, 0.012, 1.5);
  for (let k = 0; k < 12; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.55); person(b, p.x + x, top + 0.008, p.z + z, rng, 0.7, { bodies: ['#e07020', '#a03a3a', '#2a4a8a', '#f0f0f0'], hat: pick(rng, ['#e02a2a', '#2a6ab0', '#f0c020']), hatShape: 'cone' }); }
  { const p = pts[1], y = top + 0.008; b.add('box', '#8a6a4a', p.x, y, p.z, 0.3, 0.14, 0.18, 0.4); b.add('roof', '#e07020', p.x, y + 0.14, p.z, 0.34, 0.12, 0.22, 0.4 + Math.PI / 2); b.add('box', '#e07020', p.x, y + 0.27, p.z, 0.06, 0.05, 0.006, 0.4); }
  for (let k = 0; k < 4; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); b.add('cone8', '#e8f0f4', p.x + x, top, p.z + z, 0.14, 0.12, 0.14); }
}
function buildDelta(b, pts, rng, ctx) {
  // Sturmflutwehr in den Dünen: Betonpfeiler mit Hubtoren, Leuchtturm, Strandkörbe
  const a = pts[0], e = pts[2], ry = axis(a, e);
  // gemeinsame Deckhöhe, damit Pfeiler, Tore und Fahrbahn zusammenhängen
  const Q = Array.from({ length: 5 }, (_, k) => lerpP(a, e, 0.05 + k * 0.225)), top = Math.max(...Q.map((q) => gh(ctx, q.x, q.z))) + 0.55;
  for (const q of Q) { const y = gh(ctx, q.x, q.z) - 0.05; b.add('box', '#b8b8b0', q.x, y, q.z, 0.12, top - y, 0.22, ry); b.add('box', '#8a8a84', q.x, top, q.z, 0.16, 0.06, 0.26, ry); }
  for (let k = 0; k < 4; k++) { const q = lerpP(a, e, 0.1625 + k * 0.225); b.add('box', '#3a5a7a', q.x, top - 0.3, q.z, 0.38, 0.3, 0.04, ry); }
  { const q = lerpP(Q[0], Q[4], 0.5); b.add('box', '#9a9a92', q.x, top + 0.06, q.z, Math.hypot(Q[4].x - Q[0].x, Q[4].z - Q[0].z) + 0.16, 0.03, 0.12, ry); }
  { const p = loc(pts[1].x, pts[1].z, ry, 0, 0.5), y = footing(b, ctx, p.x, p.z, 0.2, 0.2, 0); for (let k = 0; k < 5; k++) b.add('cyl16', k % 2 ? '#c8202a' : WHITE, p.x, y + k * 0.14, p.z, 0.2 - k * 0.012, 0.14, 0.2 - k * 0.012); b.add('cyl16', '#ffe8a0', p.x, y + 0.7, p.z, 0.12, 0.08, 0.12); b.add('cone8', '#c8202a', p.x, y + 0.78, p.z, 0.16, 0.1, 0.16); }
}
function buildBeachPier(b, pts, rng, ctx) {
  // Seebrücke mit rundem Pavillon am Ende, Strandkörbe, Drachen in der Luft
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  const a = loc(m.x, m.z, ry, 0, -0.6), e = loc(m.x, m.z, ry, 0, 0.6), y0 = Math.max(gh(ctx, a.x, a.z), gh(ctx, e.x, e.z)) + 0.2;
  for (let k = 0; k <= 8; k++) { const q = lerpP(a, e, k / 8); for (const s of [-1, 1]) { const pp = loc(q.x, q.z, ry, s * 0.08, 0); rod(b, '#6a5a4a', pp.x, gh(ctx, pp.x, pp.z) - 0.05, pp.z, pp.x, y0, pp.z, 0.025, 'box'); } }
  b.add('box', '#c8b898', m.x, y0, m.z, 0.2, 0.03, 1.2, ry);
  b.add('cyl16', WHITE, e.x, y0, e.z, 0.4, 0.2, 0.4); b.add('dome', '#3a6a5a', e.x, y0 + 0.2, e.z, 0.44, 0.24, 0.44);
  for (let k = 0; k < 6; k++) { const p = pick(rng, [pts[0], pts[2]]), [x, z] = inHex(rng, 0.5), X = p.x + x, Z = p.z + z, yy = gh(ctx, X, Z); b.add('box', '#f0ece0', X, yy, Z, 0.1, 0.14, 0.08, ry); b.add('dome', pick(rng, ['#3a6aa0', '#e07020', '#2a8a6a']), X, yy + 0.13, Z, 0.1, 0.06, 0.08, ry); }
  for (let k = 0; k < 2; k++) { const p = pts[k * 2], ky = gh(ctx, p.x, p.z); rod(b, '#ffffff', p.x, ky + 0.2, p.z, p.x + 0.3, ky + 0.9, p.z, 0.003); dutch(b, p.x, ky, p.z, rng, 0.7); b.add('box', pick(rng, ['#e0302a', '#f0c020']), p.x + 0.3, ky + 0.85, p.z, 0.12, 0.12, 0.006, 0.5, 0, 0.785); }
}

const LANDMARKS = [
  L('keukenhof', 'Blumenpark', TRI, 'tulips', buildKeukenhof),
  L('flowerfarm', 'Blumenzucht', LINE3, 'tulips', buildFlowerAuction),
  L('cheesemarket', 'Käsemarkt', TRI, 'polder', buildCheeseMarket),
  L('hayfarm', 'Bauernhof', BENT, 'polder', buildHayFarm),
  L('millrow', 'Mühlenreihe', LINE3, 'mills', buildMillRow),
  L('grandmill', 'Galeriemühle', BENT, 'mills', buildSawMill),
  L('canalring', 'Grachtengürtel', RHOMB, 'city', buildCanalRing),
  L('marketsquare', 'Marktplatz', TRI, 'city', buildMarketSquare),
  L('locks', 'Schleuse', LINE3, 'canal', buildLocks),
  L('iceskating', 'Eislaufen', TRI, 'canal', buildIceSkating),
  L('deltaworks', 'Sturmflutwehr', LINE3, 'dunes', buildDelta),
  L('beachpier', 'Seebrücke', BENT, 'dunes', buildBeachPier),
];

// ---------- einzigartige Felder ----------
function uniqueClogs(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  for (const k of [-1, 1]) { const p = loc(0, 0, 0.4, k * 0.14, 0); b.add('box', '#f0c020', p.x, y, p.z, 0.22, 0.14, 0.5, 0.4); b.add('dome', '#f0c020', loc(p.x, p.z, 0.4, 0, 0.25).x, y, loc(p.x, p.z, 0.4, 0, 0.25).z, 0.22, 0.14, 0.22); b.add('box', '#c89a10', loc(p.x, p.z, 0.4, 0, -0.08).x, y + 0.141, loc(p.x, p.z, 0.4, 0, -0.08).z, 0.16, 0.004, 0.22, 0.4); }
  for (let i = 0; i < 12; i++) { const [x, z] = inHex(rng, 0.62); if (Math.hypot(x, z) > 0.42) tulip(b, x, gh(ctx, x, z), z, pick(rng, TULIPS), 1.3); }
}
function uniqueHerring(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', '#f0f0f0', 0, y, 0, 0.44, 0.22, 0.26, 0.3);
  b.add('box', '#2a6ab0', 0, y + 0.22, 0, 0.5, 0.02, 0.32, 0.3);
  for (let k = 0; k < 6; k++) b.add('box', k % 2 ? '#2a6ab0' : '#f0f0f0', loc(0, 0, 0.3, -0.21 + k * 0.084, 0.17).x, y + 0.18, loc(0, 0, 0.3, -0.21 + k * 0.084, 0.17).z, 0.084, 0.04, 0.1, 0.3, 0.5);
  for (const k of [-1, 1]) rod(b, '#d8d8d8', loc(0, 0, 0.3, k * 0.23, 0.15).x, y, loc(0, 0, 0.3, k * 0.23, 0.15).z, loc(0, 0, 0.3, k * 0.23, 0.15).x, y + 0.22, loc(0, 0, 0.3, k * 0.23, 0.15).z, 0.015);
  dutch(b, 0.2, gh(ctx, 0.2, 0.35), 0.35, rng); dutch(b, -0.15, gh(ctx, -0.15, 0.4), 0.4, rng);
}
function uniqueBigMill(b, rng, top, ctx) { windmill(b, ctx, 0, 0, 0.5, 2.0, rng); dutch(b, 0.3, gh(ctx, 0.3, 0.35), 0.35, rng); }
function uniqueHouseboat(b, rng, top) {
  b.add('box', '#2a4a3a', 0, top - 0.03, 0, 0.8, 0.08, 0.3, 0.4);
  b.add('box', '#d8a83a', 0, top + 0.05, 0, 0.6, 0.18, 0.24, 0.4);
  b.add('roof', '#3a3a3a', 0, top + 0.23, 0, 0.64, 0.1, 0.28, 0.4);
  for (let k = 0; k < 4; k++) { const w = loc(0, 0, 0.4, -0.22 + k * 0.15, 0.121); b.add('box', '#3a4a5a', w.x, top + 0.1, w.z, 0.07, 0.07, 0.006, 0.4); }
  for (let k = 0; k < 4; k++) { const q = loc(0, 0, 0.4, -0.28 + k * 0.08, 0.16); tulip(b, q.x, top + 0.05, q.z, TULIPS[k], 1); }
  bike(b, loc(0, 0, 0.4, 0.33, 0).x, top + 0.05, loc(0, 0, 0.4, 0.33, 0).z, 0.4, rng);
}
function uniqueStroopwafel(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', '#c8202a', 0, y, 0, 0.36, 0.24, 0.24, 0.2);
  b.add('roof', '#f0f0f0', 0, y + 0.24, 0, 0.42, 0.12, 0.3, 0.2 + Math.PI / 2);
  b.add('cyl16', '#c8903a', loc(0, 0, 0.2, 0, 0.13).x, y + 0.2, loc(0, 0, 0.2, 0, 0.13).z, 0.16, 0.02, 0.16, 0.2, Math.PI / 2);
  dutch(b, 0.15, gh(ctx, 0.15, 0.35), 0.35, rng); bike(b, -0.3, gh(ctx, -0.3, 0.3), 0.3, 1, rng);
}
function uniqueDike(b, rng, top, ctx) {
  // Deichschaf auf dem Deich, Bunker-Leuchtfeuer, Strandhafer
  const y = gh(ctx, 0, 0);
  b.add('roof', '#5a8a3a', 0, y - 0.04, 0, 0.62, 0.24, 1.3, 0.3 + Math.PI / 2);
  b.add('box', '#6a9a44', 0, y + 0.14, 0, 1.24, 0.03, 0.14, 0.3);
  for (let k = 0; k < 5; k++) { const q = loc(0, 0, 0.3, -0.45 + k * 0.22, 0); quad(b, q.x, y + 0.17, q.z, rng() * 6, 0.8, { body: '#ecebe4', head: '#ecebe4', wool: true }); }
  for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.6); if (Math.abs(loc(0, 0, -0.3, x, z).z) > 0.2) b.add('cone4', '#a8a868', x, gh(ctx, x, z), z, 0.012, 0.12, 0.012, rng() * 6, 0.2); }
}

const RIM = (b) => ({
  tulips: (x, y, z, rng, s) => tulip(b, x, y, z, pick(rng, TULIPS), s),
  polder: (x, y, z, rng, s) => b.add('puff', '#6a9a44', x, y, z, 0.08 * s, 0.04 * s, 0.08 * s),
  mills: (x, y, z, rng, s) => reeds(b, x, y, z, rng, s),
  city: (x, y, z, rng) => { if (rng() < 0.5) bike(b, x, y, z, rng() * 6, rng); },
  canal: (x, y, z, rng, s, g) => { if (g.s < 0.5) reeds(b, x, y, z, rng, s); },
  dunes: (x, y, z, rng, s) => b.add('cone4', '#a8a868', x, y, z, 0.012, 0.1 * s, 0.012, rng() * 6, 0.2),
});
const withRim = withRimOf(RIM);

const dutchAir = makeAmbient([
  { n: 70, W: 36, H: 1.4, size: 0.04, speed: [-0.01, 0.02], sway: 1.2, opacity: 0.8, color: '#f05a8a', flutter: 1.2, y0: 0.1 },
  { n: 50, W: 36, H: 1.4, size: 0.04, speed: [-0.01, 0.02], sway: 1.2, opacity: 0.8, color: '#f0c830', flutter: 1.2, y0: 0.1 },
]);

export default {
  id: 'niederlande',
  name: 'Niederlande',
  blurb: 'Tulpen, Windmühlen, Grachten',
  badge: ['#fdba74', '#ea580c', '#7c2d12'],
  glyph: 'tulip',
  ink: '#FFFFFF',
  background: '#b0c8dc',
  frontierColor: '#ffffff',
  slotColor: '#fff4ea',
  frameColor: '#a0785a',
  defaultType: 'polder',
  start: ['tulips', 'polder', 'mills', 'city', 'canal', 'dunes', 'polder'],
  waterType: 'canal',
  mountainType: 'dunes',
  rockScale: 0.32,
  relief: { low: '#a89a6a', rock: '#d8c89a', dark: '#b8a87a', snow: '#f0e6c8', wet: '#8a8a6a', flower: '#c8b880', lush: '#8a9a5a' },
  affinity: { polder: 'green', tulips: 'green', canal: 'wet' },
  shore: '#c8b890',
  terrains: {
    tulips: { surface: 'grass', name: 'Tulpenfeld', glyph: 'tulip', ink: '#FFF0F0', rough: 0.9, color: '#5a8a3a', side: '#5a4a32', ui: '#e0302a', weight: 19, deco: decoTulips },
    polder: { surface: 'grass', name: 'Polder', glyph: 'drop', ink: '#F0FFE8', rough: 0.9, color: '#5a9a3a', side: '#4a4a32', ui: '#4a9a3a', weight: 20, deco: decoPolder },
    mills: { surface: 'grass', name: 'Mühlenland', glyph: 'windmill', ink: '#FFF4E8', rough: 0.9, color: '#6a9444', side: '#4a4a32', ui: '#8a5a3a', weight: 15, deco: decoMills },
    city: { surface: 'dirt', name: 'Grachtenstadt', glyph: 'house', ink: '#FFF0E8', rough: 0.88, color: '#9a7a6a', side: '#6a4a3a', ui: '#9a3a2a', weight: 16, deco: decoCity },
    canal: { surface: 'sand', name: 'Kanal', glyph: 'wave', ink: '#DDF4FF', rough: 0.1, color: CANAL, side: '#2a4a5a', ui: '#2f6a8a', height: 0.14, weight: 16, deco: decoCanal },
    dunes: { surface: 'sand', name: 'Dünen', glyph: 'dune', ink: '#FFF8E0', rough: 0.9, color: '#d8c89a', side: '#a8986a', ui: '#c8a050', weight: 12, deco: decoDunes },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { tulips: 'Bollenstreek', polder: 'Polderland', mills: 'Mühlenkette', city: 'Grachtenstadt', canal: 'Wasserland', dunes: 'Dünenküste' },
  uniqueBase: { color: '#8a9a5a', side: '#5a5a3a' },
  uniques: [
    { id: 'clogs', name: 'Riesenholzschuhe', likes: 'tulips', mult: 2, build: uniqueClogs },
    { id: 'herring', name: 'Heringsstand', likes: 'city', mult: 2, build: uniqueHerring },
    { id: 'bigmill', name: 'Alte Mühle', likes: 'mills', mult: 3, build: uniqueBigMill },
    { id: 'houseboat', name: 'Hausboot', likes: 'canal', mult: 2, build: uniqueHouseboat },
    { id: 'stroopwafel', name: 'Waffelbude', likes: 'polder', mult: 2, build: uniqueStroopwafel },
    { id: 'dike', name: 'Deich', likes: 'dunes', mult: 2, build: uniqueDike, pad: 0.55 },
  ].map(withRim),
  ambient: dutchAir,
  water: { absorb: [10, 3.6, 3.4], deep: '#1e3e48', mix: 0.38, gain: 0.32 },
  // Himmel/Licht: hohe, weite Wolkenhimmel wie in alten Gemälden
  sky: { top: '#4a7ab8', mid: '#a8c4dc', horizon: '#eaeae0', fog: '#dce0dc', sun: '#fff2d8', fill: '#c0ccd8', rim: '#ffe8c8', clouds: '#ffffff' },
  surfaces: {
    '#ffd45e': [0.5, 0, 1], '#ffe8a0': [0.4, 0, 0.8], '#d8b25a': [0.3, 1, 0], '#f2c230': [0.35, 0, 0],
    '#3a6a78': [0.1, 0, 0], '#dfeef4': [0.15, 0, 0], '#d8e8ec': [0.1, 0.2, 0], '#c8e0e8': [0.1, 0.2, 0],
  },
  en: {
    name: 'Netherlands',
    blurb: 'Tulips, windmills, canals',
    terrains: { tulips: 'Tulip field', polder: 'Polder', mills: 'Mill country', city: 'Canal town', canal: 'Canal', dunes: 'Dunes' },
    clusters: { tulips: 'Bulb fields', polder: 'Polderland', mills: 'Mill row', city: 'Canal city', canal: 'Waterland', dunes: 'Dune coast' },
    supers: {
      keukenhof: 'Flower Park', flowerfarm: 'Flower Farm', cheesemarket: 'Cheese Market', hayfarm: 'Farmstead',
      millrow: 'Row of Mills', grandmill: 'Gallery Mill', canalring: 'Canal Ring', marketsquare: 'Market Square',
      locks: 'Canal Lock', iceskating: 'Ice Skating', deltaworks: 'Storm Barrier', beachpier: 'Beach Pier',
    },
    uniques: { clogs: 'Giant Clogs', herring: 'Herring Stand', bigmill: 'Old Mill', houseboat: 'Houseboat', stroopwafel: 'Waffle Stall', dike: 'Dike' },
  },
};
