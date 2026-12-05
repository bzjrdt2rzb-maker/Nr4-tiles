// Land China: Reisfelder mit Wasserbüffeln, Bambuswälder mit Pandas, Hutong-Dörfer mit grauen Höfen,
// die Kaiserstadt mit roten Mauern und goldenen Dächern, der Li-Fluss mit Bambusflößen und grüne Karstkegel mit der Großen Mauer.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, shade, lying } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, lerpP, TRI, LINE3, BENT, RHOMB, L, withRimOf, flatPad,
  person, quad, broadTree, bush, townDeco, mountainDeco,
} from './common.js';

const RED = '#b8302a', RED_D = '#8a2420', GOLD = '#e0a830', TILE = '#5a5e64', JADE = '#2a7a6a', MARBLE = '#ecebe6';
const PADDY = '#6a9aa0', SPROUT = ['#7ab04a', '#8abd52', '#6aa442'], BAMBOO = ['#7a9a3a', '#8aa842', '#6a8a34'], LEAF = ['#7aa040', '#8ab04a', '#6a9038'];
const KARST = ['#4a7a44', '#3e6e3c', '#568a4a'], RIVER = '#4a8a80', STRAW = '#d8c080';
const CLOTHES = ['#2a4a8a', '#3a3a3a', '#6a8aa0', '#b8302a', '#d8c8a0'];
const BUFFALO = { body: '#4a4a4c', head: '#4a4a4c', leg: '#3a3a3c', horns: '#c8c0b0', len: 0.26, w: 0.13, h: 0.11, tall: 0.07, tail: '#3a3a3c' };
const farmer = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: CLOTHES, hat: STRAW, hatShape: 'cone', skin: '#e0b890' });
const citizen = (b, x, y, z, rng, s = 0.7) => person(b, x, y, z, rng, s, { bodies: CLOTHES, skin: '#e0b890', hair: '#1a1614' });

// geschwungenes Dach: Traufe, Satteldach, First und hochgezogene Ecken
function cRoof(b, x, y, z, w, d, ry, color = TILE, rh = Math.min(w, d) * 0.5) {
  b.add('box', shade(color, 0.78), x, y, z, w * 1.28, 0.02, d * 1.34, ry);
  b.add('roof', color, x, y + 0.015, z, d * 1.24, rh, w * 1.2, ry + Math.PI / 2);
  b.add('box', shade(color, 0.7), x, y + 0.015 + rh * 0.98, z, w * 1.16, 0.03, 0.035, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * w * 0.62, sz * d * 0.65); b.add('cone4', color, p.x, y, p.z, 0.04, 0.07, 0.04, ry, sz * 0.5, -sx * 0.5); }
  for (const sx of [-1, 1]) { const p = loc(x, z, ry, sx * w * 0.56, 0); b.add('cone4', shade(color, 0.7), p.x, y + 0.015 + rh * 0.95, p.z, 0.04, 0.07, 0.04, ry); }
}
// Halle: Steinsockel, Wände, rote Säulen vorn, geschwungenes Dach. o: wall, roof, plinth, y, cols
function hall(b, ctx, x, z, w, d, h, ry, o = {}) {
  const y = o.y ?? footing(b, ctx, x, z, w + 0.06, d + 0.06, ry, o.plinth || '#8a867e');
  b.add('box', o.plinth || '#9a968e', x, y, z, w + 0.05, 0.03, d + 0.05, ry);
  b.add('box', o.wall || RED, x, y + 0.03, z, w, h, d, ry);
  const n = o.cols ?? Math.max(2, Math.round(w / 0.1));
  if (n > 0) for (let k = 0; k <= n; k++) { const p = loc(x, z, ry, -w / 2 + (w * k) / n, d / 2 + 0.018); b.add('cyl8', RED_D, p.x, y + 0.03, p.z, 0.022, h, 0.022); }
  { const p = loc(x, z, ry, 0, d / 2 + 0.004); b.add('box', o.door || '#6a2a20', p.x, y + 0.03, p.z, Math.min(0.1, w * 0.3), h * 0.7, 0.012, ry); }
  cRoof(b, x, y + 0.03 + h, z, w, d, ry, o.roof || TILE, o.rh);
  return y;
}
function lantern(b, x, y, z, s = 1) {
  b.add('sphere', '#d8282a', x, y, z, 0.07 * s, 0.06 * s, 0.07 * s);
  b.add('cyl8', GOLD, x, y + 0.028 * s, z, 0.03 * s, 0.012 * s, 0.03 * s);
  b.add('cone8', GOLD, x, y - 0.045 * s, z, 0.012 * s, 0.03 * s, 0.012 * s, 0, Math.PI);
}
function lanternLine(b, ax, ay, az, bx, by, bz, n = 6) {
  rod(b, '#3a2a22', ax, ay, az, bx, by, bz, 0.004);
  for (let k = 1; k < n; k++) { const t = k / n; lantern(b, ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(t * Math.PI) * 0.03 - 0.04, az + (bz - az) * t, 0.8); }
}
// achteckige Pagode mit gestuften Dächern
function cPagoda(b, x, y, z, s, tiers = 7, wall = '#d8c8a8', roof = TILE) {
  b.add('cyl8', '#8a867e', x, y, z, 0.34 * s, 0.05 * s, 0.34 * s);
  let yy = y + 0.05 * s;
  for (let i = 0; i < tiers; i++) {
    const r = (0.24 - i * 0.018) * s, h = (i ? 0.1 : 0.14) * s;
    b.add('cyl8', wall, x, yy, z, r, h, r);
    yy += h;
    b.add('cone8', roof, x, yy, z, r * 1.75, 0.05 * s, r * 1.75);
    b.add('cyl8', shade(roof, 0.8), x, yy - 0.006 * s, z, r * 1.7, 0.01 * s, r * 1.7);
    yy += 0.025 * s;
  }
  b.add('cone8', roof, x, yy, z, 0.12 * s, 0.1 * s, 0.12 * s);
  rod(b, GOLD, x, yy + 0.08 * s, z, x, yy + 0.24 * s, z, 0.015 * s);
  b.add('sphere', GOLD, x, yy + 0.25 * s, z, 0.035 * s);
}
function bambooClump(b, x, y, z, s, rng, n = 6) {
  for (let k = 0; k < n; k++) {
    const [dx, dz] = inHex(rng, 0.07 * s), h = (0.5 + rng() * 0.35) * s, tx = x + dx + (rng() - 0.5) * 0.06 * s, tz = z + dz + (rng() - 0.5) * 0.06 * s;
    rod(b, pick(rng, BAMBOO), x + dx, y, z + dz, tx, y + h, tz, 0.016 * s);
    b.add('puff', pick(rng, LEAF), tx, y + h - 0.04 * s, tz, 0.14 * s, 0.1 * s, 0.14 * s, rng() * 6);
  }
}
function panda(b, x, y, z, ry, s, sitting = false) {
  if (sitting) {
    b.add('sphere', '#f2f0ea', x, y + 0.08 * s, z, 0.16 * s, 0.17 * s, 0.15 * s);
    for (const k of [-1, 1]) { const p = loc(x, z, ry, k * 0.06 * s, 0.05 * s); b.add('sphere', '#1a1a1a', p.x, y + 0.03 * s, p.z, 0.06 * s, 0.05 * s, 0.08 * s, ry); const a = loc(x, z, ry, k * 0.075 * s, 0.03 * s); b.add('sphere', '#1a1a1a', a.x, y + 0.11 * s, a.z, 0.05 * s, 0.09 * s, 0.05 * s, ry); }
    b.add('box', '#1a1a1a', x, y + 0.13 * s, z, 0.165 * s, 0.04 * s, 0.155 * s);
    const h = loc(x, z, ry, 0, 0.02 * s), hy = y + 0.22 * s;
    b.add('sphere', '#f2f0ea', h.x, hy, h.z, 0.12 * s, 0.1 * s, 0.11 * s, ry);
    for (const k of [-1, 1]) { const e = loc(h.x, h.z, ry, k * 0.045 * s, 0.0); b.add('sphere', '#1a1a1a', e.x, hy + 0.05 * s, e.z, 0.04 * s); const p = loc(h.x, h.z, ry, k * 0.025 * s, 0.05 * s); b.add('sphere', '#1a1a1a', p.x, hy + 0.01 * s, p.z, 0.03 * s, 0.035 * s, 0.02 * s, ry); }
    const st = loc(x, z, ry, 0.06 * s, 0.08 * s); rod(b, BAMBOO[0], st.x, y + 0.05 * s, st.z, st.x + 0.02 * s, y + 0.25 * s, st.z, 0.012 * s);
    return;
  }
  quad(b, x, y, z, ry, s, { body: '#f2f0ea', head: '#f2f0ea', leg: '#1a1a1a', len: 0.22, w: 0.14, h: 0.12, tall: 0.05, ears: '#1a1a1a' });
  const sh = loc(x, z, ry, 0, 0.06 * s); b.add('box', '#1a1a1a', sh.x, y + 0.05 * s + 0.12 * s * 0.4, sh.z, 0.145 * s, 0.06 * s, 0.05 * s, ry);
}
function raft(b, x, y, z, ry, s, rng, lamp = false) {
  for (let k = 0; k < 6; k++) { const p = loc(x, z, ry, (k - 2.5) * 0.025 * s, 0); lying(b, 'cyl8', '#c8b878', p.x, y + 0.008, p.z, 0.024 * s, 0.5 * s, ry); }
  const f = loc(x, z, ry, 0, -0.12 * s); farmer(b, f.x, y + 0.02, f.z, rng, 0.6 * s);
  rod(b, '#8a7a5a', f.x, y + 0.02, f.z, loc(f.x, f.z, ry, 0.12 * s, 0.25 * s).x, y + 0.3 * s, loc(f.x, f.z, ry, 0.12 * s, 0.25 * s).z, 0.006);
  if (lamp) { const l = loc(x, z, ry, 0, 0.2 * s); rod(b, '#5a4a3a', l.x, y, l.z, l.x, y + 0.2 * s, l.z, 0.006); lantern(b, l.x, y + 0.16 * s, l.z, 0.7 * s); for (const k of [-1, 1]) { const c = loc(x, z, ry, k * 0.06 * s, 0.1 * s); b.add('sphere', '#1a1a1e', c.x, y + 0.05, c.z, 0.04 * s, 0.05 * s, 0.07 * s, ry); } }
}
function karstSpire(b, x, y, z, s, rng) {
  b.add('cone8', '#7a7a6a', x, y - 0.04, z, 0.3 * s, 0.9 * s, 0.28 * s, rng() * 6);
  for (let k = 0; k < 4; k++) { const t = 0.2 + k * 0.2; b.add('puff', pick(rng, KARST), x + (rng() - 0.5) * 0.04 * s, y + t * 0.86 * s - 0.04, z + (rng() - 0.5) * 0.04 * s, 0.3 * s * (1 - t * 0.75), 0.14 * s, 0.28 * s * (1 - t * 0.75), rng() * 6); }
}
function paddyPatch(b, x, y, z, w, rng, ry = 0) {
  b.add('box', '#6a7444', x, y - 0.012, z, w + 0.04, 0.032, w + 0.04, ry);
  b.add('box', PADDY, x, y + 0.012, z, w, 0.012, w, ry);
  const n = Math.round(w / 0.06);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (rng() < 0.85) { const p = loc(x, z, ry, (i - (n - 1) / 2) * 0.06, (j - (n - 1) / 2) * 0.06); b.add('cone4', pick(rng, SPROUT), p.x, y + 0.014, p.z, 0.025, 0.06, 0.025); }
}

// ---------- Deko pro Feldart ----------
function decoPaddy(b, c) {
  const { rng, top } = c;
  for (const [x, z] of spreadIn(c, count(c, 5 + 2 * c.grow), 0.36)) paddyPatch(b, x, top, z, 0.3, rng);
  if (rng() < 0.5) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.85, BUFFALO); }
  if (c.level === 6) { const [x, z] = c.pt(); farmer(b, x, top, z, rng); }
}
function decoBamboo(b, c) {
  const { rng, top } = c;
  for (const [x, z] of spreadIn(c, count(c, 4 + 2 * c.grow), 0.3)) bambooClump(b, x, top, z, 1 + 0.25 * c.grow, rng, 5 + Math.round(3 * c.grow));
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); bush(b, x, top, z, 0.8, rng, LEAF); }
  if (c.level === 6 || rng() < 0.15) { const [x, z] = c.pt(); panda(b, x, top, z, rng() * 6, 1, rng() < 0.5); }
}
function siheyuan(b, x, y, z, ry, g, rng) {
  // kleines Hofhaus: graue Ziegelwände, rotes Tor, Dach mit hochgezogenen Ecken
  const w = 0.26 + 0.06 * g, h = 0.14 + 0.03 * g;
  hall(b, null, x, z, w, 0.18, h, ry, { wall: pick(rng, ['#8a8a88', '#9a9894', '#7a7a78']), door: RED, y, cols: 0 });
  if (rng() < 0.6) lantern(b, loc(x, z, ry, w * 0.3, 0.12).x, y + h - 0.02, loc(x, z, ry, w * 0.3, 0.12).z, 0.8);
}
function decoHutong(b, c) {
  townDeco(b, c, 'hutong', {
    road: '#a8a49a', edge: '#888479',
    house: siheyuan,
    plaza: (b2, x, y, z, rng) => broadTree(b2, x, y, z, 0.9, rng, { crowns: ['#5a8a3a', '#6a9a44'] }),
    street: (b2, x, y, z, rng) => (rng() < 0.3 ? lanternPost(b2, x, y, z) : citizen(b2, x, y, z, rng, 0.6)),
  });
}
function lanternPost(b, x, y, z) { rod(b, RED_D, x, y, z, x, y + 0.24, z, 0.012); rod(b, RED_D, x, y + 0.24, z, x + 0.06, y + 0.24, z, 0.008); lantern(b, x + 0.06, y + 0.18, z, 0.8); }
function decoCity(b, c) {
  townDeco(b, c, 'city', {
    road: '#c8c0b0', edge: '#a8a090',
    house: (b2, x, y, z, ry, g, rng) => { const w = 0.3 + 0.1 * g; hall(b2, null, x, z, w, 0.22, 0.16 + 0.04 * g, ry, { roof: pick(rng, [GOLD, JADE, TILE]), y }); },
    plaza: (b2, x, y, z) => cPagoda(b2, x, y, z, 0.9, 5),
    street: (b2, x, y, z, rng) => (rng() < 0.4 ? lanternPost(b2, x, y, z) : citizen(b2, x, y, z, rng, 0.6)),
  });
}
function decoRiver(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); raft(b, x, top, z, rng() * 6, 1.2, rng, true); return; }
  if (c.frac >= 0.5 && rng() < 0.35) { const [x, z] = c.pt(); raft(b, x, top, z, rng() * 6, 1, rng); }
  if (c.frac === 1 && rng() < 0.3) { const [x, z] = c.pt(); karstSpire(b, x, top, z, 0.6, rng); }
}
function decoKarst(b, c) {
  mountainDeco(b, c, {
    near: ['bamboo', 'paddy'],
    foot: (b2, x, y, z, rng) => (rng() < 0.5 ? bambooClump(b2, x, y, z, 0.8, rng, 4) : bush(b2, x, y, z, 1, rng, KARST)),
    rock: (b2, x, y, z, rng, e) => { if (e < 1.2) karstSpire(b2, x, y, z, 0.5 + rng() * 0.3, rng); else b2.add('puff', pick(rng, KARST), x, y - 0.02, z, 0.2, 0.1, 0.18, rng() * 6); },
  });
}
const edgeDeco = {
  bamboo(b, rng, x, z, ang, top, big, ctx) { if (rng() < 0.5) return; const g = ctx.ground(x, z); if (g.s > 0.05 || g.e > 0.05) return; bambooClump(b, x, g.h, z, big ? 1 : 0.85, rng, 4); },
};

// ---------- Speziallandschaften ----------
function buildTerraces(b, pts, rng, ctx) {
  // Reisterrassen: übereinander gestufte Wasserbänder rund um einen Hügel, Bauern, Holzhäuser oben
  const m = centroid(pts), y0 = gh(ctx, m.x, m.z) - 0.04;
  for (let k = 0; k < 7; k++) {
    const r = 1.1 - k * 0.14, y = y0 + k * 0.07;
    b.add('cyl16', '#7a6a4a', m.x, y, m.z, r * 2, 0.07, r * 1.8);
    b.add('cyl16', k % 2 ? PADDY : '#7a9a5a', m.x, y + 0.071, m.z, r * 2 - 0.06, 0.004, r * 1.8 - 0.06);
    for (let i = 0; i < 10; i++) { const a = rng() * 6.28, p = loc(m.x, m.z, a, (r - 0.08) * (0.95 + 0.05 * Math.cos(2 * a)), 0); b.add('cone4', pick(rng, SPROUT), p.x, y + 0.07, p.z, 0.03, 0.06, 0.03); }
  }
  const top = y0 + 7 * 0.07;
  for (let k = 0; k < 2; k++) { const p = loc(m.x, m.z, k * 3, 0.12, 0); hall(b, null, p.x, p.z, 0.2, 0.16, 0.12, k * 3, { wall: '#8a6a4a', roof: '#6a5a4a', y: top, cols: 0 }); }
  for (let k = 0; k < 4; k++) { const a = k * 1.6 + 0.4, r = 1.0 - k * 0.14, p = loc(m.x, m.z, a, r - 0.1, 0); farmer(b, p.x, y0 + (k + 1) * 0.07, p.z, rng, 0.6); }
}
function buildBuffalo(b, pts, rng, ctx) {
  // Pflügen mit dem Wasserbüffel: Büffel mit Pflug, Bauern beim Pflanzen, Strohhütte
  for (const p of pts) for (const [x, z] of placeSpread(rng, 3, 0.36, 0.55)) paddyPatch(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.3, rng);
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = gh(ctx, m.x, m.z);
  quad(b, m.x, y, m.z, ry + Math.PI / 2, 1.4, BUFFALO);
  const pl = loc(m.x, m.z, ry + Math.PI / 2, 0, -0.32); rod(b, '#6a4a2a', pl.x, y + 0.02, pl.z, loc(m.x, m.z, ry + Math.PI / 2, 0, -0.12).x, y + 0.14, loc(m.x, m.z, ry + Math.PI / 2, 0, -0.12).z, 0.012);
  farmer(b, loc(pl.x, pl.z, ry + Math.PI / 2, 0, -0.08).x, y, loc(pl.x, pl.z, ry + Math.PI / 2, 0, -0.08).z, rng, 0.8);
  for (let k = 0; k < 5; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); farmer(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng, 0.7); }
  { const p = pts[2], yy = footing(b, ctx, p.x, p.z, 0.3, 0.26, ry); b.add('box', '#a8885a', p.x, yy, p.z, 0.3, 0.14, 0.24, ry); b.add('roof', STRAW, p.x, yy + 0.14, p.z, 0.32, 0.16, 0.38, ry + Math.PI / 2); }
}
function buildPandas(b, pts, rng, ctx) {
  // Pandastation: dichter Bambus, Pandas beim Fressen und Klettern, Holzplattform, Pfleger
  for (const p of pts) for (const [x, z] of placeSpread(rng, 4, 0.3, 0.6)) bambooClump(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.3, rng, 7);
  const m = centroid(pts), y = gh(ctx, m.x, m.z);
  b.add('cyl16', '#7a9a4a', m.x, y - 0.01, m.z, 0.9, 0.02, 0.9);
  panda(b, m.x, y, m.z, 0.4, 1.8, true);
  panda(b, m.x + 0.3, gh(ctx, m.x + 0.3, m.z - 0.2), m.z - 0.2, 2.2, 1.2);
  panda(b, m.x - 0.25, gh(ctx, m.x - 0.25, m.z + 0.25), m.z + 0.25, 4, 0.8, true);
  { const p = loc(m.x, m.z, 2.6, 0.6, 0), py = gh(ctx, p.x, p.z); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = loc(p.x, p.z, 0.5, lx * 0.12, lz * 0.12); rod(b, '#6a4a2a', q.x, py, q.z, q.x, py + 0.22, q.z, 0.02, 'box'); } b.add('box', '#8a6a44', p.x, py + 0.22, p.z, 0.3, 0.03, 0.3, 0.5); panda(b, p.x, py + 0.25, p.z, 1, 0.8, true); }
  person(b, loc(m.x, m.z, 5, 0.55, 0).x, gh(ctx, loc(m.x, m.z, 5, 0.55, 0).x, loc(m.x, m.z, 5, 0.55, 0).z), loc(m.x, m.z, 5, 0.55, 0).z, rng, 0.75, { body: '#3a6a4a', hat: '#3a6a4a', skin: '#e0b890' });
}
function buildTeaGarden(b, pts, rng, ctx) {
  // Teegarten am Bambushang: Pavillon über einem Teich, Zickzackbrücke, Teetrinker
  const m = centroid(pts), ry = axis(pts[0], pts[1]), my = gh(ctx, m.x, m.z);
  b.add('cyl16', RIVER, m.x, my - 0.005, m.z, 1.1, 0.012, 0.9);
  for (let k = 0; k < 6; k++) { const [x, z] = inHex(rng, 0.35); b.add('cyl16', '#3a7a4a', m.x + x, my + 0.008, m.z + z, 0.1, 0.004, 0.1); if (k % 2) b.add('cone8', '#f0a0c0', m.x + x, my + 0.01, m.z + z, 0.06, 0.04, 0.06); }
  { const p = loc(m.x, m.z, ry, 0.15, 0.05), py = my + 0.08; b.add('box', '#8a6a44', p.x, py, p.z, 0.4, 0.03, 0.4, ry + 0.785); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = loc(p.x, p.z, ry + 0.785, lx * 0.15, lz * 0.15); rod(b, RED_D, q.x, my - 0.02, q.z, q.x, py + 0.28, q.z, 0.022); } b.add('cone8', JADE, p.x, py + 0.28, p.z, 0.6, 0.18, 0.6, ry); rod(b, GOLD, p.x, py + 0.44, p.z, p.x, py + 0.54, p.z, 0.015); b.add('cyl16', '#6a4a2a', p.x, py + 0.03, p.z, 0.14, 0.08, 0.14); for (let k = 0; k < 3; k++) citizen(b, loc(p.x, p.z, k * 2.1, 0.12, 0).x, py + 0.03, loc(p.x, p.z, k * 2.1, 0.12, 0).z, rng, 0.55); }
  { const path = [loc(m.x, m.z, ry, -0.55, -0.3), loc(m.x, m.z, ry, -0.3, -0.05), loc(m.x, m.z, ry, -0.2, -0.25), loc(m.x, m.z, ry, 0.0, 0.0)]; for (let k = 1; k < path.length; k++) { const a = path[k - 1], e = path[k]; b.add('box', '#a8885a', (a.x + e.x) / 2, my + 0.03, (a.z + e.z) / 2, Math.hypot(e.x - a.x, e.z - a.z) + 0.06, 0.02, 0.08, axis(a, e)); } }
  for (const p of [pts[0], pts[1], pts[2]]) for (const [x, z] of placeSpread(rng, 2, 0.3, 0.6, (x2, z2) => Math.hypot(p.x + x2 - m.x, p.z + z2 - m.z) > 0.6)) bambooClump(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.1, rng, 6);
}
function buildNewYear(b, pts, rng, ctx) {
  // Neujahrsfest: Löwentanz, Laternenschnüre zwischen Masten, Feuerwerk, Menschenmenge
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = gh(ctx, m.x, m.z);
  const masts = [pts[0], pts[1], pts[2]].map((p) => ({ x: p.x, z: p.z, y: gh(ctx, p.x, p.z) + 0.5 }));
  for (const p of masts) rod(b, RED_D, p.x, p.y - 0.5, p.z, p.x, p.y, p.z, 0.02);
  for (let k = 1; k < masts.length; k++) lanternLine(b, masts[k - 1].x, masts[k - 1].y, masts[k - 1].z, masts[k].x, masts[k].y, masts[k].z, 8);
  { const h = loc(m.x, m.z, ry, 0.12, 0.25); b.add('sphere', '#d8282a', h.x, y + 0.2, h.z, 0.2, 0.18, 0.2); b.add('sphere', GOLD, h.x, y + 0.3, h.z, 0.12, 0.06, 0.12); for (const k of [-1, 1]) b.add('sphere', '#f4f0e8', loc(h.x, h.z, ry, k * 0.05, 0.08).x, y + 0.24, loc(h.x, h.z, ry, k * 0.05, 0.08).z, 0.05); for (let k = 0; k < 4; k++) { const q = loc(h.x, h.z, ry, -0.1 - k * 0.09, -0.03 * k); b.add('puff', k % 2 ? GOLD : '#d8282a', q.x, y + 0.12, q.z, 0.16, 0.12, 0.14); } for (let k = 0; k < 2; k++) { const q = loc(h.x, h.z, ry, -0.05 - k * 0.24, 0); rod(b, '#2a2a2a', q.x, y, q.z, q.x, y + 0.1, q.z, 0.02); } }
  for (let k = 0; k < 14; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.55); if (Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.4) citizen(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng, 0.65); }
  for (let k = 0; k < 3; k++) { const p = pick(rng, pts), fy = gh(ctx, p.x, p.z) + 1.1 + rng() * 0.3, C = pick(rng, ['#ffd040', '#ff6040', '#60d0ff']); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; rod(b, C, p.x, fy, p.z, p.x + Math.cos(a) * 0.2, fy + Math.sin(a) * 0.2, p.z, 0.01); } }
}
function buildCourtyard(b, pts, rng, ctx) {
  // großer Siheyuan: vier Hallen um einen Innenhof, Mauer, Tor, Granatapfelbaum, Goldfischkübel
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 1.1, 1.1, ry, '#7a7670');
  b.add('box', '#b8b4aa', m.x, y, m.z, 1.1, 0.02, 1.1, ry);
  for (let s = 0; s < 4; s++) { const a = ry + (s * Math.PI) / 2, p = loc(m.x, m.z, a, 0, -0.38); hall(b, null, p.x, p.z, s % 2 ? 0.5 : 0.72, 0.24, s === 0 ? 0.2 : 0.16, a, { wall: s === 0 ? RED : '#8a8a88', y: y + 0.02 }); }
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(m.x, m.z, ry, lx * 0.5, lz * 0.5); b.add('box', '#8a8a88', p.x, y + 0.02, p.z, 0.12, 0.14, 0.12, ry); }
  broadTree(b, m.x + 0.08, y + 0.02, m.z, 0.7, rng, { crowns: ['#4a7a34', '#5a8a3a'] });
  for (let k = 0; k < 6; k++) b.add('sphere', '#d8402a', m.x + 0.08 + (rng() - 0.5) * 0.25, y + 0.36 + rng() * 0.1, m.z + (rng() - 0.5) * 0.25, 0.03);
  b.add('cyl16', '#5a6a7a', m.x - 0.15, y + 0.02, m.z + 0.12, 0.14, 0.1, 0.14);
  for (let k = 0; k < 3; k++) citizen(b, loc(m.x, m.z, ry, -0.15 + k * 0.15, 0.1).x, y + 0.02, loc(m.x, m.z, ry, -0.15 + k * 0.15, 0.1).z, rng, 0.6);
}
function buildPalace(b, pts, rng, ctx) {
  // Kaiserpalast: rote Umfassungsmauer, dreistufige Marmorterrasse, Halle mit goldenem Doppeldach, Löwen, Plattenhof
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 1.3, 1.3, ry, '#8a6a5a');
  b.add('box', '#c8c0b0', m.x, y, m.z, 1.28, 0.02, 1.28, ry);
  for (let s = 0; s < 4; s++) { const a = ry + (s * Math.PI) / 2, p = loc(m.x, m.z, a, 0, 0.62); if (s === 0) { for (const k of [-1, 1]) { const q = loc(p.x, p.z, a, k * 0.42, 0); b.add('box', RED, q.x, y + 0.02, q.z, 0.42, 0.16, 0.06, a); b.add('box', GOLD, q.x, y + 0.18, q.z, 0.44, 0.03, 0.09, a); } hall(b, null, p.x, p.z, 0.3, 0.12, 0.18, a, { roof: GOLD, y: y + 0.02, cols: 3 }); } else { b.add('box', RED, p.x, y + 0.02, p.z, 1.26, 0.16, 0.06, a); b.add('box', GOLD, p.x, y + 0.18, p.z, 1.28, 0.03, 0.09, a); } }
  for (let k = 0; k < 3; k++) b.add('box', MARBLE, m.x, y + 0.02 + k * 0.05, m.z - 0.05, 0.86 - k * 0.1, 0.05, 0.62 - k * 0.08, ry);
  { const yy = y + 0.17, c = loc(m.x, m.z, ry, 0, -0.08); hall(b, null, c.x, c.z, 0.58, 0.3, 0.2, ry, { roof: GOLD, y: yy, cols: 6, rh: 0.12 }); cRoof(b, c.x, yy + 0.38, c.z, 0.46, 0.22, ry, GOLD, 0.12); }
  for (const k of [-1, 1]) { const p = loc(m.x, m.z, ry, k * 0.18, 0.4), yy = y + 0.02; b.add('box', '#9a968e', p.x, yy, p.z, 0.08, 0.06, 0.08, ry); b.add('sphere', '#a8946a', p.x, yy + 0.1, p.z, 0.07, 0.09, 0.08, ry); b.add('sphere', '#a8946a', loc(p.x, p.z, ry, 0, 0.02).x, yy + 0.17, loc(p.x, p.z, ry, 0, 0.02).z, 0.06); }
  for (let k = 0; k < 4; k++) citizen(b, loc(m.x, m.z, ry, -0.3 + k * 0.2, 0.3).x, y + 0.02, loc(m.x, m.z, ry, -0.3 + k * 0.2, 0.3).z, rng, 0.55);
}
function buildHeavenTemple(b, pts, rng, ctx) {
  // Himmelstempel: runde Halle auf drei weißen Rundterrassen, drei blaue Kegeldächer, Goldspitze
  const m = mid(pts), y0 = footing(b, ctx, m.x, m.z, 0.9, 0.9, 0, '#c8c4bc');
  for (let k = 0; k < 3; k++) { b.add('cyl16', MARBLE, m.x, y0 + k * 0.05, m.z, 0.9 - k * 0.14, 0.05, 0.9 - k * 0.14); b.add('cyl16', '#d8d6d0', m.x, y0 + k * 0.05 + 0.05, m.z, 0.92 - k * 0.14, 0.012, 0.92 - k * 0.14); }
  let y = y0 + 0.15;
  for (let k = 0; k < 3; k++) { const r = 0.4 - k * 0.07; b.add('cyl16', RED, m.x, y, m.z, r, 0.1, r); y += 0.1; b.add('cone8', '#2a4a8a', m.x, y, m.z, r * 1.5, 0.1, r * 1.5); b.add('cyl16', GOLD, m.x, y - 0.004, m.z, r * 1.45, 0.012, r * 1.45); y += 0.04; }
  b.add('cone8', '#2a4a8a', m.x, y, m.z, 0.22, 0.12, 0.22); b.add('sphere', GOLD, m.x, y + 0.14, m.z, 0.07);
  const ry = axis(pts[0], pts[2]);
  for (const p of [pts[0], pts[2]]) { const yy = gh(ctx, p.x, p.z); for (const k of [-1, 1]) { const q = loc(p.x, p.z, ry + Math.PI / 2, k * 0.14, 0); rod(b, MARBLE, q.x, yy, q.z, q.x, yy + 0.3, q.z, 0.04, 'box'); } b.add('box', '#2a4a8a', p.x, yy + 0.3, p.z, 0.36, 0.04, 0.06, ry + Math.PI / 2); for (let k = 0; k < 3; k++) citizen(b, loc(p.x, p.z, ry, 0.2, -0.15 + k * 0.15).x, yy, loc(p.x, p.z, ry, 0.2, -0.15 + k * 0.15).z, rng, 0.6); }
}
function buildDragonBoats(b, pts, rng) {
  // Drachenbootrennen: lange schmale Boote mit Drachenkopf, Ruderer im Takt, Trommler, Zuschauer am Ufer
  const top = pts[0].top, ry = axis(pts[0], pts[2]), m = pts[1];
  const COL = ['#c8302a', '#2a6ab0', '#e0a830'];
  for (let k = 0; k < 3; k++) {
    const c = loc(m.x, m.z, ry, (k - 1) * 0.12 - 0.1 * (k % 2), (k - 1) * 0.3), C = COL[k];
    b.add('box', C, c.x, top - 0.01, c.z, 1.1, 0.05, 0.11, ry);
    const h = loc(c.x, c.z, ry, 0.58, 0); b.add('sphere', C, h.x, top + 0.08, h.z, 0.1, 0.08, 0.06, ry); b.add('cone4', GOLD, loc(h.x, h.z, ry, 0.05, 0).x, top + 0.12, loc(h.x, h.z, ry, 0.05, 0).z, 0.03, 0.06, 0.03, ry); rod(b, C, loc(c.x, c.z, ry, 0.5, 0).x, top + 0.02, loc(c.x, c.z, ry, 0.5, 0).z, h.x, top + 0.07, h.z, 0.04);
    const t = loc(c.x, c.z, ry, -0.56, 0); b.add('cone4', C, t.x, top + 0.01, t.z, 0.05, 0.12, 0.05, ry, 0, -0.6);
    for (let i = 0; i < 8; i++) { const p = loc(c.x, c.z, ry, -0.4 + i * 0.1, 0); person(b, p.x, top + 0.01, p.z, rng, 0.45, { body: C === COL[2] ? '#c8302a' : '#f0f0f0', skin: '#e0b890', hair: '#1a1614' }); for (const sd of [-1, 1]) if ((i + (sd > 0 ? 0 : 1)) % 2) { const o = loc(p.x, p.z, ry, 0.03, sd * 0.12); rod(b, '#8a6a44', p.x, top + 0.08, p.z, o.x, top - 0.02, o.z, 0.008); } }
    const d = loc(c.x, c.z, ry, 0.44, 0); lying(b, 'cyl16', '#c8302a', d.x, top + 0.07, d.z, 0.08, 0.06, ry + Math.PI / 2);
  }
  for (const p of [pts[0], pts[2]]) for (let k = 0; k < 5; k++) { const [x, z] = inHex(rng, 0.5); lantern(b, p.x + x, top + 0.04, p.z + z, 0.7); }
}
function buildCormorant(b, pts, rng) {
  // Kormoranfischer am Abend zwischen Karstkegeln: Flöße mit Laternen, Vögel auf den Stangen
  const top = pts[0].top;
  for (const p of pts) { const [x, z] = inHex(rng, 0.3); raft(b, p.x + x, top, p.z + z, rng() * 6, 1.2, rng, true); }
  for (let k = 0; k < 4; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.55); karstSpire(b, p.x + x, top, p.z + z, 0.8 + rng() * 0.6, rng); }
  for (let k = 0; k < 6; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); b.add('sphere', '#1a1a1e', p.x + x, top + 0.02, p.z + z, 0.05, 0.04, 0.08, rng() * 6); }
}
function buildGreatWall(b, pts, rng, ctx) {
  // Große Mauer: zinnenbewehrter Wehrgang folgt dem Kamm, Wachtürme an den Knicken
  const path = [loc(pts[0].x, pts[0].z, axis(pts[0], pts[1]), -0.5, 0), pts[0], pts[1], pts[2], loc(pts[2].x, pts[2].z, axis(pts[1], pts[2]), 0.5, 0)];
  const STONE = '#a8a090', STONE_D = '#8a8274';
  for (let s = 1; s < path.length; s++) {
    const a = path[s - 1], e = path[s], ry = axis(a, e), len = Math.hypot(e.x - a.x, e.z - a.z), n = Math.max(2, Math.round(len / 0.1));
    for (let k = 0; k < n; k++) {
      const q = lerpP(a, e, (k + 0.5) / n), y = gh(ctx, q.x, q.z) - 0.06, seg = len / n + 0.02;
      b.add('box', STONE, q.x, y, q.z, seg, 0.24, 0.16, ry);
      b.add('box', '#b8b0a0', q.x, y + 0.24, q.z, seg, 0.01, 0.12, ry);
      for (const sd of [-1, 1]) { const o = loc(q.x, q.z, ry, 0, sd * 0.07); if (k % 2) b.add('box', STONE_D, o.x, y + 0.24, o.z, seg * 0.6, 0.05, 0.025, ry); else b.add('box', STONE, o.x, y + 0.24, o.z, seg, 0.02, 0.025, ry); }
    }
  }
  for (const p of [pts[0], pts[2]]) { const y = gh(ctx, p.x, p.z) - 0.06; b.add('box', STONE, p.x, y, p.z, 0.3, 0.42, 0.3, axis(pts[0], pts[2])); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const q = loc(p.x, p.z, axis(pts[0], pts[2]), lx * 0.12, lz * 0.12); b.add('box', STONE_D, q.x, y + 0.42, q.z, 0.06, 0.06, 0.06, axis(pts[0], pts[2])); } }
  { const p = pts[1], y = gh(ctx, p.x, p.z) - 0.06; b.add('box', STONE, p.x, y, p.z, 0.32, 0.4, 0.32, axis(pts[0], pts[2])); hall(b, null, p.x, p.z, 0.26, 0.26, 0.12, axis(pts[0], pts[2]), { y: y + 0.4, cols: 2 }); }
  for (let k = 0; k < 3; k++) { const q = lerpP(pts[0], pts[1], 0.3 + k * 0.2); citizen(b, q.x, gh(ctx, q.x, q.z) + 0.18, q.z, rng, 0.5); }
}
function buildCliffTemple(b, pts, rng, ctx) {
  // Hängendes Kloster: Hallen auf Holzstelzen an einer Felswand, Stege dazwischen, Kiefern
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = gh(ctx, m.x, m.z);
  const back = loc(m.x, m.z, ry, 0, -0.32); b.add('box', '#7a7468', back.x, y - 0.1, back.z, 1.2, 1.2, 0.3, ry);
  for (let k = 0; k < 3; k++) b.add('puff', pick(rng, KARST), loc(back.x, back.z, ry, -0.4 + k * 0.4, 0).x, y + 1.08, loc(back.x, back.z, ry, -0.4 + k * 0.4, 0).z, 0.4, 0.16, 0.36);
  const halls = [[-0.35, 0.45], [0.05, 0.62], [0.38, 0.38]];
  for (const [lx, hy] of halls) {
    const p = loc(m.x, m.z, ry, lx, -0.08);
    for (const k of [-1, 1]) { const q = loc(p.x, p.z, ry, k * 0.08, 0.06); rod(b, '#6a4a2a', q.x, y, q.z, q.x, y + hy, q.z, 0.014); }
    b.add('box', '#8a6a44', p.x, y + hy, p.z, 0.26, 0.02, 0.2, ry);
    hall(b, null, p.x, p.z, 0.22, 0.14, 0.12, ry, { y: y + hy + 0.02, cols: 2 });
  }
  for (let k = 1; k < halls.length; k++) { const a = loc(m.x, m.z, ry, halls[k - 1][0], -0.04), e = loc(m.x, m.z, ry, halls[k][0], -0.04); rod(b, '#8a6a44', a.x, y + halls[k - 1][1] + 0.02, a.z, e.x, y + halls[k][1] + 0.02, e.z, 0.04, 'box'); }
  for (const p of [pts[0], pts[2]]) broadTree(b, p.x, gh(ctx, p.x, p.z), p.z, 0.7, rng, { crowns: ['#2e5a3a', '#3a6a40'], trunk: '#5a4a3a' });
}

const LANDMARKS = [
  L('terraces', 'Reisterrassen', TRI, 'paddy', buildTerraces),
  L('buffalo', 'Büffelpflug', LINE3, 'paddy', buildBuffalo),
  L('pandas', 'Pandastation', TRI, 'bamboo', buildPandas),
  L('teagarden', 'Teegarten', TRI, 'bamboo', buildTeaGarden),
  L('newyear', 'Neujahrsfest', LINE3, 'hutong', buildNewYear),
  L('courtyard', 'Hofhaus', TRI, 'hutong', buildCourtyard),
  L('palace', 'Kaiserpalast', RHOMB, 'city', buildPalace),
  L('heaventemple', 'Himmelstempel', LINE3, 'city', buildHeavenTemple),
  L('dragonboats', 'Drachenbootrennen', LINE3, 'river', buildDragonBoats),
  L('cormorant', 'Kormoranfischer', TRI, 'river', buildCormorant),
  L('greatwall', 'Große Mauer', BENT, 'karst', buildGreatWall),
  L('clifftemple', 'Hängendes Kloster', LINE3, 'karst', buildCliffTemple),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'karst') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniqueBuffalo(b, rng, top, ctx) { quad(b, 0, gh(ctx, 0, 0), 0, 0.6, 2.4, BUFFALO); farmer(b, 0.1, gh(ctx, 0.1, 0) + 0.38, 0, rng, 0.6); paddyPatch(b, 0.4, gh(ctx, 0.4, -0.3), -0.3, 0.3, rng); }
function uniquePanda(b, rng, top, ctx) { panda(b, 0, gh(ctx, 0, 0), 0, 0.5, 2.6, true); bambooClump(b, -0.35, gh(ctx, -0.35, -0.3), -0.3, 1.2, rng, 7); bambooClump(b, 0.4, gh(ctx, 0.4, -0.2), -0.2, 1, rng, 5); }
function uniqueLions(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  for (const k of [-1, 1]) { const x = k * 0.26; b.add('box', '#8a867e', x, y, 0, 0.2, 0.14, 0.2); b.add('sphere', '#b8a46a', x, y + 0.24, 0, 0.16, 0.2, 0.18); b.add('puff', '#a8946a', x, y + 0.38, 0.03, 0.18, 0.14, 0.16); b.add('sphere', '#b8a46a', x, y + 0.36, 0.08, 0.12); b.add('sphere', GOLD, x + k * 0.06, y + 0.16, 0.1, 0.08); }
  hall(b, null, 0, -0.35, 0.4, 0.2, 0.18, 0, { y, cols: 4 });
}
function uniqueTerracotta(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.9, 0.8, 0, '#8a6a4a') - 0.06;
  b.add('box', '#9a7a5a', 0, y, 0, 0.9, 0.06, 0.8);
  for (let r = 0; r < 4; r++) { b.add('box', '#7a5a3a', 0, y + 0.06, -0.3 + r * 0.2 + 0.1, 0.84, 0.1, 0.03); for (let k = 0; k < 6; k++) person(b, -0.33 + k * 0.13, y + 0.06, -0.3 + r * 0.2, rng, 0.6, { body: '#a8846a', skin: '#a8846a', hat: '#8a6a4a', hatShape: 'cap' }); }
}
function uniqueJunk(b, rng, top) {
  const ry = 0.5;
  b.add('box', '#6a3a22', 0, top - 0.04, 0, 0.3, 0.12, 0.8, ry);
  for (const k of [-1, 1]) { const e = loc(0, 0, ry, 0, k * 0.42); b.add('box', '#6a3a22', e.x, top + 0.02, e.z, 0.28, 0.14, 0.1, ry); }
  for (const [lz, h] of [[-0.18, 0.7], [0.15, 0.55]]) {
    const p = loc(0, 0, ry, 0, lz); rod(b, '#4a3222', p.x, top + 0.06, p.z, p.x, top + 0.06 + h, p.z, 0.02);
    for (let k = 0; k < 5; k++) b.add('box', k % 2 ? '#c84a2a' : '#b8402a', p.x, top + 0.18 + k * (h - 0.16) / 5, p.z, 0.025, (h - 0.16) / 5 - 0.008, 0.4 - k * 0.03, ry);
  }
  person(b, loc(0, 0, ry, 0, -0.36).x, top + 0.09, loc(0, 0, ry, 0, -0.36).z, rng, 0.6, { body: '#3a3a3a', hat: STRAW, hatShape: 'cone', skin: '#e0b890' });
}
function uniquePavilion(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.5, 0.5, 0, '#8a867e');
  b.add('cyl8', '#9a968e', 0, y, 0, 0.5, 0.04, 0.5);
  for (let k = 0; k < 6; k++) { const p = loc(0, 0, (k * Math.PI) / 3, 0.18, 0); rod(b, RED, p.x, y + 0.04, p.z, p.x, y + 0.34, p.z, 0.025); }
  b.add('cone8', JADE, 0, y + 0.34, 0, 0.62, 0.22, 0.62);
  b.add('cyl8', shade(JADE, 0.7), 0, y + 0.33, 0, 0.58, 0.015, 0.58);
  rod(b, GOLD, 0, y + 0.52, 0, 0, y + 0.64, 0, 0.018);
  citizen(b, 0.05, y + 0.04, 0.05, rng, 0.6);
  for (let k = 0; k < 3; k++) { const p = loc(0, 0, k * 2.1 + 0.6, 0.5, 0); broadTree(b, p.x, gh(ctx, p.x, p.z), p.z, 0.6, rng, { crowns: ['#2e5a3a', '#3a6a40'], trunk: '#5a4a3a', h: 0.25, w: 0.4 }); }
}

const RIM = (b) => ({
  paddy: (x, y, z, rng, s) => b.add('cone4', pick(rng, SPROUT), x, y, z, 0.03 * s, 0.07 * s, 0.03 * s),
  bamboo: (x, y, z, rng, s) => (rng() < 0.4 ? bambooClump(b, x, y, z, 0.6 * s, rng, 3) : bush(b, x, y, z, 0.7 * s, rng, LEAF)),
  hutong: (x, y, z, rng, s) => { if (rng() < 0.3) lantern(b, x, y + 0.05, z, 0.7 * s); },
  city: (x, y, z, rng, s) => { if (rng() < 0.3) lantern(b, x, y + 0.05, z, 0.7 * s); },
  river: (x, y, z, rng, s, g) => { if (g.s > 0.4) b.add('cyl16', '#3a7a4a', x, y, z, 0.08 * s, 0.004, 0.08 * s); },
  karst: (x, y, z, rng, s) => b.add('puff', pick(rng, KARST), x, y - 0.02, z, 0.12 * s, 0.07 * s, 0.11 * s),
});
const withRim = withRimOf(RIM);

const chinaAir = makeAmbient([
  { n: 40, W: 36, H: 1.8, size: 0.05, speed: [0.01, 0.03], sway: 0.6, opacity: 0.8, color: '#e8402a', flutter: 0.3, y0: 0.6 },
  { n: 60, W: 36, H: 1.4, size: 0.03, speed: [-0.01, 0.01], sway: 1.0, opacity: 0.7, color: '#a8c860', flutter: 1.0, y0: 0.1 },
]);

export default {
  id: 'china',
  name: 'China',
  blurb: 'Pandas, Paläste, Karstberge',
  badge: ['#fca5a5', '#dc2626', '#7f1d1d'],
  glyph: 'pagoda',
  ink: '#FFFFFF',
  background: '#c8d0c4',
  frontierColor: '#ffffff',
  slotColor: '#f2f6ee',
  frameColor: '#8a4a3a',
  defaultType: 'paddy',
  start: ['paddy', 'bamboo', 'hutong', 'city', 'river', 'karst', 'paddy'],
  waterType: 'river',
  mountainType: 'karst',
  relief: { low: '#4a6a3a', rock: '#7a7a6a', dark: '#4a4a40', snow: '#a8b890', wet: '#3a4a3a', flower: '#8aa050', lush: '#3a6a34' },
  affinity: { bamboo: 'green', paddy: 'wet', hutong: 'green', river: 'wet' },
  shore: '#a8a488',
  terrains: {
    paddy: { surface: 'grass', name: 'Reisfeld', glyph: 'rice', ink: '#F0FFE8', rough: 0.85, color: '#6a9a4a', side: '#5a4a32', ui: '#6aa04a', weight: 19, deco: decoPaddy },
    bamboo: { surface: 'moss', name: 'Bambuswald', glyph: 'bamboo', ink: '#EEFFE8', rough: 0.92, color: '#4a6a34', side: '#4a3a2a', ui: '#4a8a3a', weight: 18, deco: decoBamboo },
    hutong: { surface: 'dirt', name: 'Hutong', glyph: 'lantern', ink: '#FFF0EC', rough: 0.88, color: '#9a968a', side: '#6a665c', ui: '#8a8680', weight: 16, deco: decoHutong },
    city: { surface: 'dirt', name: 'Kaiserstadt', glyph: 'pagoda', ink: '#FFF4E0', rough: 0.88, color: '#b8a890', side: '#7a6a5a', ui: '#c83a2a', weight: 15, deco: decoCity },
    river: { surface: 'sand', name: 'Li-Fluss', glyph: 'wave', ink: '#E8FAFF', rough: 0.1, color: RIVER, side: '#3a5a50', ui: '#3a8a80', height: 0.14, weight: 16, deco: decoRiver },
    karst: { surface: 'rock', name: 'Karstberge', glyph: 'mountain', ink: '#F0FFF0', rough: 0.85, color: '#5a7a4a', side: '#4a4a40', ui: '#4a6a4a', weight: 12, deco: decoKarst },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { paddy: 'Reiskammer', bamboo: 'Bambusmeer', hutong: 'Gassenviertel', city: 'Verbotene Stadt', river: 'Jadestrom', karst: 'Kegelkarst' },
  uniqueBase: { color: '#9a968a', side: '#6a665c' },
  uniques: [
    { id: 'buffalo', name: 'Wasserbüffel', likes: 'paddy', mult: 2, build: uniqueBuffalo },
    { id: 'panda', name: 'Riesenpanda', likes: 'bamboo', mult: 3, build: uniquePanda },
    { id: 'lions', name: 'Wächterlöwen', likes: 'hutong', mult: 2, build: uniqueLions },
    { id: 'terracotta', name: 'Tonkrieger', likes: 'city', mult: 2, build: uniqueTerracotta },
    { id: 'junk', name: 'Dschunke', likes: 'river', mult: 2, build: uniqueJunk },
    { id: 'pavilion', name: 'Bergpavillon', likes: 'karst', mult: 2, build: uniquePavilion, pad: 0.55 },
  ].map(withRim),
  ambient: chinaAir,
  water: { absorb: [5, 2.2, 2.6], deep: '#1e4a44', mix: 0.36, gain: 0.36 },
  // Himmel/Licht: feuchter Dunst, sanftes Licht wie auf einem Tuschebild
  sky: { top: '#5a88b0', mid: '#b8ccd0', horizon: '#e4ecdc', fog: '#d8e0d4', sun: '#fff0d8', fill: '#c8d4cc', rim: '#ffd8b0', clouds: '#f8fbf6' },
  surfaces: {
    '#e0a830': [0.3, 1, 0], '#d8282a': [0.3, 0.2, 0.4], '#ecebe6': [0.3, 0, 0],
    '#4a8a80': [0.1, 0, 0], '#6a9aa0': [0.1, 0, 0], '#5a6a7a': [0.1, 0, 0],
  },
  en: {
    name: 'China',
    blurb: 'Pandas, palaces, karst peaks',
    terrains: { paddy: 'Rice paddy', bamboo: 'Bamboo forest', hutong: 'Hutong', city: 'Imperial city', river: 'Li River', karst: 'Karst peaks' },
    clusters: { paddy: 'Rice bowl', bamboo: 'Sea of bamboo', hutong: 'Alley quarter', city: 'Forbidden City', river: 'Jade river', karst: 'Cone karst' },
    supers: {
      terraces: 'Rice Terraces', buffalo: 'Buffalo Plough', pandas: 'Panda Station', teagarden: 'Tea Garden',
      newyear: 'New Year Festival', courtyard: 'Courtyard House', palace: 'Imperial Palace', heaventemple: 'Temple of Heaven',
      dragonboats: 'Dragon Boat Race', cormorant: 'Cormorant Fishers', greatwall: 'Great Wall', clifftemple: 'Hanging Temple',
    },
    uniques: { buffalo: 'Water Buffalo', panda: 'Giant Panda', lions: 'Guardian Lions', terracotta: 'Terracotta Warriors', junk: 'Junk Ship', pavilion: 'Mountain Pavilion' },
  },
};
