// Land Kenia: goldene Savanne mit Zebras und Gnus, Akazienbusch mit Elefanten und Giraffen, leuchtend grüne
// Teeplantagen, Massai-Dörfer mit Rundhütten und Dornenzaun, Sodaseen voller Flamingos und der Mount Kenya.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, steam, shade, lying } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, lerpP, TRI, LINE3, BENT, L, withRimOf, flatPad,
  person, quad, flatHouse, broadTree, bush, boat, townDeco, mountainDeco,
} from './common.js';

const GRASS = ['#c8a85a', '#d8b868', '#b8984e'], ACACIA = ['#5a7a3a', '#6a8a40', '#4a6a34'];
const TEA = ['#3a8a34', '#4a9a3a', '#2e7a2e'], MUD = ['#8a5a3a', '#9a6a44', '#7a4e32'];
const RED = '#c8202a', LAKE = '#6a9aa0', PINK = ['#f08aa0', '#e87890', '#f4a8b8'];
const ZEBRA = { body: '#f2f0ea', head: '#f2f0ea', leg: '#2a2624', len: 0.24, w: 0.1, h: 0.1, tall: 0.11, neck: 0.04, tail: '#2a2624', ears: '#2a2624' };
const GNU = { body: '#5a5450', head: '#3a3634', leg: '#3a3634', len: 0.24, w: 0.1, h: 0.11, tall: 0.11, neck: 0.03, horns: '#d8d0c0', tail: '#2a2624' };
const masai = (b, x, y, z, rng, s = 0.75, spear = true) => {
  person(b, x, y, z, rng, s, { bodies: [RED, '#a01a2a', '#2a4a9a', '#c8402a'], hat: '#1a1410', skin: '#5a3a2a' });
  b.add('cyl16', pick(rng, ['#f0f0f0', '#2a6ab0', '#e0b030']), x, y + 0.19 * s, z, 0.1 * s, 0.02 * s, 0.1 * s);
  if (spear) { const p = loc(x, z, rng() * 6, 0.07 * s, 0); rod(b, '#5a3d2b', p.x, y, p.z, p.x, y + 0.42 * s, p.z, 0.008 * s); b.add('cone4', '#c8c8c8', p.x, y + 0.42 * s, p.z, 0.016 * s, 0.06 * s, 0.006 * s); }
};

function acacia(b, x, y, z, s, rng) {
  // Schirmakazie: schlanker, oben gegabelter Stamm und flache, breite Krone
  const ry = rng() * 6, h = (0.42 + rng() * 0.12) * s, C = pick(rng, ACACIA);
  rod(b, '#5a4a3a', x, y, z, x, y + h * 0.55, z, 0.04 * s, 'cyl8');
  const tops = [];
  for (const k of [-1, 1]) { const e = loc(x, z, ry, k * 0.14 * s, 0); rod(b, '#5a4a3a', x, y + h * 0.55, z, e.x, y + h, e.z, 0.03 * s, 'cyl8'); tops.push(e); }
  for (const e of tops) b.add('puff', C, e.x, y + h + 0.02 * s, e.z, 0.42 * s, 0.1 * s, 0.38 * s, rng() * 6);
  b.add('puff', shade(C, 1.1), x, y + h + 0.06 * s, z, 0.52 * s, 0.09 * s, 0.46 * s, ry);
}
function zebra(b, x, y, z, ry, s) {
  quad(b, x, y, z, ry, s, ZEBRA);
  const by = y + (0.11 + 0.04) * s;
  for (let k = 0; k < 4; k++) { const p = loc(x, z, ry, 0, (-0.075 + k * 0.05) * s); b.add('box', '#2a2624', p.x, by - 0.045 * s, p.z, 0.104 * s, 0.09 * s, 0.012 * s, ry); }
}
function giraffe(b, x, y, z, ry, s) {
  quad(b, x, y, z, ry, s, { body: '#d8a850', head: '#d8a850', leg: '#c8984a', len: 0.26, w: 0.1, h: 0.12, tall: 0.32, neck: 0.42, neckColor: '#d8a850', tail: '#3a2a20', ears: '#8a5a3a', horns: '#6a4a2a' });
  for (let k = 0; k < 6; k++) { const p = loc(x, z, ry, (k % 2 ? 1 : -1) * 0.045 * s, (-0.08 + Math.floor(k / 2) * 0.07) * s); b.add('sphere', '#8a5a2e', p.x, y + 0.38 * s, p.z, 0.03 * s, 0.03 * s, 0.03 * s); }
}
function elephant(b, x, y, z, ry, s) {
  quad(b, x, y, z, ry, s, { body: '#8a8680', head: '#8a8680', leg: '#7a7670', len: 0.36, w: 0.22, h: 0.22, tall: 0.12, tail: '#5a5650' });
  const hp = loc(x, z, ry, 0, 0.22 * s), hy = y + (0.12 + 0.088 + 0.033) * s;
  for (const k of [-1, 1]) { const e = loc(hp.x, hp.z, ry, k * 0.07 * s, -0.02 * s); b.add('box', '#7a7670', e.x, hy - 0.06 * s, e.z, 0.012 * s, 0.14 * s, 0.12 * s, ry + k * 0.5); }
  const t = loc(hp.x, hp.z, ry, 0, 0.07 * s); rod(b, '#8a8680', t.x, hy, t.z, loc(t.x, t.z, ry, 0, 0.04 * s).x, y + 0.03 * s, loc(t.x, t.z, ry, 0, 0.04 * s).z, 0.03 * s, 'cyl8');
  for (const k of [-1, 1]) { const tu = loc(hp.x, hp.z, ry, k * 0.03 * s, 0.07 * s); rod(b, '#f0ece0', tu.x, hy - 0.03 * s, tu.z, loc(tu.x, tu.z, ry, 0, 0.06 * s).x, hy - 0.02 * s, loc(tu.x, tu.z, ry, 0, 0.06 * s).z, 0.012 * s); }
}
function lion(b, x, y, z, ry, s, male = true) {
  quad(b, x, y, z, ry, s, { body: '#c89a5a', head: '#c89a5a', leg: '#b88a4a', len: 0.24, w: 0.1, h: 0.09, tall: 0.08, tail: '#8a5a2a', ears: '#b88a4a' });
  if (male) { const hp = loc(x, z, ry, 0, 0.14 * s); b.add('puff', '#7a4a24', hp.x, y + 0.165 * s, hp.z, 0.13 * s, 0.13 * s, 0.09 * s, ry); }
}
function flamingo(b, x, y, z, ry, s, rng) {
  const C = pick(rng, PINK);
  rod(b, '#e87890', x, y - 0.04, z, x, y + 0.14 * s, z, 0.008 * s);
  b.add('sphere', C, x, y + 0.17 * s, z, 0.06 * s, 0.05 * s, 0.09 * s, ry);
  const n0 = loc(x, z, ry, 0, 0.035 * s), n1 = loc(x, z, ry, 0, 0.06 * s);
  rod(b, C, n0.x, y + 0.18 * s, n0.z, n1.x, y + 0.3 * s, n1.z, 0.012 * s);
  b.add('sphere', C, n1.x, y + 0.3 * s, n1.z, 0.025 * s);
  b.add('cone4', '#2a2624', loc(n1.x, n1.z, ry, 0, 0.012 * s).x, y + 0.29 * s, loc(n1.x, n1.z, ry, 0, 0.012 * s).z, 0.012 * s, 0.03 * s, 0.012 * s, ry, Math.PI * 0.6);
}
function teaRows(b, c) {
  const { rng, top } = c;
  if (c.frac === 1) {
    const ry = rng() * Math.PI;
    for (let r = -5; r <= 5; r++) {
      const a = loc(0, 0, ry, -0.85, r * 0.14), e = loc(0, 0, ry, 0.85, r * 0.14);
      for (let i = 0; i <= 12; i++) { const t = i / 12, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t; if (Math.abs(x) > 0.8 || Math.abs(x) * 0.5 + Math.abs(z) * 0.866 > 0.76) continue; b.add('puff', pick(rng, TEA), x, top + 0.035, z, 0.15, 0.07, 0.1, ry); }
    }
  } else for (let i = 0; i < count(c, 14); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, TEA), x, top + 0.035, z, 0.14, 0.07, 0.12, rng() * 6); }
}
function hut(b, x, y, z, ry, rng, s = 1) {
  const C = pick(rng, MUD);
  b.add('cyl16', C, x, y, z, 0.24 * s, 0.1 * s, 0.2 * s, ry);
  b.add('dome', shade(C, 0.9), x, y + 0.09 * s, z, 0.25 * s, 0.1 * s, 0.21 * s, ry);
  const d = loc(x, z, ry, 0, 0.1 * s); b.add('box', '#2a1e18', d.x, y, d.z, 0.05 * s, 0.07 * s, 0.01, ry);
}
function thornFence(b, ctx, cx, cz, r, rng, gap = -1) {
  for (let k = 0; k < 22; k++) { if (k === gap) continue; const a = (k / 22) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 0.9; b.add('puff', pick(rng, ['#6a5a3a', '#7a6a44']), x, gh(ctx, x, z) + 0.03, z, 0.14, 0.08, 0.12, rng() * 6); }
}

// ---------- Deko pro Feldart ----------
function decoSavanna(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 14); i++) { const [x, z] = c.pt(); b.add('cone4', pick(rng, GRASS), x, top, z, 0.08, 0.08 + rng() * 0.05, 0.08, rng() * 6); }
  if (rng() < 0.6) { const [x, z] = c.pt(); acacia(b, x, top, z, 0.9 + rng() * 0.3, rng); }
  const n = rng() < 0.5 ? count(c, 1 + c.grow) : 0;
  for (let i = 0; i < n; i++) { const [x, z] = c.pt(), ry = rng() * 6; if (rng() < 0.5) zebra(b, x, top, z, ry, 0.85); else quad(b, x, top, z, ry, 0.85, GNU); }
  if (c.level === 6) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) b.add('boulder', '#a89070', x + k * 0.1, top - 0.03, z + (k % 2) * 0.08, 0.2 - k * 0.04, 0.14, 0.18, k); lion(b, x, top + 0.1, z, rng() * 6, 0.8); }
}
function decoBush(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 5 : count(c, c.level >= 3 ? 4 : 3);
  for (const [x, z] of spreadIn(c, n, 0.34)) acacia(b, x, top, z, (0.9 + rng() * 0.3) * (1 + 0.3 * c.grow), rng);
  for (let i = 0; i < count(c, 5); i++) { const [x, z] = c.pt(); bush(b, x, top, z, 0.9, rng, ['#6a7a3a', '#7a8a44']); }
  if (rng() < 0.5) { const [x, z] = c.pt(); giraffe(b, x, top, z, rng() * 6, 0.9); }
  if (c.level === 6) { const [x, z] = c.pt(); elephant(b, x, top, z, rng() * 6, 1); }
}
function decoTea(b, c) {
  const { rng, top } = c;
  teaRows(b, c);
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); broadTree(b, x, top, z, 0.8, rng, { crowns: ['#3a6a30', '#4a7a34'], h: 0.5, w: 0.35 }); }
  if (c.level === 6) { for (let k = 0; k < 3; k++) { const [x, z] = c.pt(); person(b, x, top, z, rng, 0.7, { bodies: ['#e0b030', '#2a8a6a', '#c8402a'], hat: '#f0f0f0', hatShape: 'scarf', skin: '#5a3a2a' }); b.add('cone8', '#b8905a', x - 0.05, top + 0.12, z, 0.07, 0.08, 0.07, 0, Math.PI); } }
}
function decoManyatta(b, c) {
  townDeco(b, c, 'manyatta', {
    road: '#b8885a', edge: '#9a6e48',
    house: (b2, x, y, z, ry, g, rng) => { hut(b2, x, y, z, ry, rng, 1.2 + 0.4 * g); if (rng() < 0.5) hut(b2, loc(x, z, ry, 0.26, -0.05).x, y, loc(x, z, ry, 0.26, -0.05).z, ry, rng, 1 + 0.3 * g); },
    plaza: (b2, x, y, z, rng) => { for (let k = 0; k < 5; k++) quad(b2, x + Math.cos(k * 1.26) * 0.12, y, z + Math.sin(k * 1.26) * 0.12, k * 1.26, 0.7, { body: pick(rng, ['#8a5a3a', '#f0ece0', '#3a2a24']), leg: '#3a2a24', horns: '#e8e0c8', len: 0.24, w: 0.11, h: 0.1, tall: 0.08 }); },
    street: (b2, x, y, z, rng) => masai(b2, x, y, z, rng, 0.7),
  });
}
function decoLake(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 14 : count(c, 6 + 4 * c.grow);
  for (let i = 0; i < n; i++) { const [x, z] = c.pt(); flamingo(b, x, top, z, rng() * 6, 0.9, rng); }
  if (rng() < 0.4) { const [x, z] = c.pt(); b.add('cyl16', '#e8e4d8', x, top - 0.008, z, 0.4, 0.01, 0.3); }
}
function decoMountain(b, c) {
  mountainDeco(b, c, {
    near: ['bush', 'tea', 'savanna'],
    foot: (b2, x, y, z, rng, fo) => { if (rng() < 0.5 * fo + 0.2) broadTree(b2, x, y, z, 0.7, rng, { crowns: ['#3a6a30', '#4a6a34'], h: 0.4, w: 0.36 }); else bush(b2, x, y, z, 0.9, rng, ACACIA); },
    rock: (b2, x, y, z, rng, e) => { if (e < 0.6 && rng() < 0.4) lobelia(b2, x, y, z, rng, 1); else { const s = 0.07 + rng() * 0.1; b2.add('boulder', pick(rng, ['#5a5450', '#6a6460', '#4a4440']), x, y - 0.02, z, s, s * 0.7, s, rng() * 6); } },
  });
}
function lobelia(b, x, y, z, rng, s = 1) { rod(b, '#5a5a3a', x, y, z, x, y + 0.18 * s, z, 0.04 * s, 'cyl8'); b.add('puff', '#6a8a4a', x, y + 0.18 * s, z, 0.14 * s, 0.06 * s, 0.14 * s); b.add('cyl8', '#7a8a5a', x, y + 0.2 * s, z, 0.06 * s, 0.22 * s, 0.06 * s); b.add('cone8', '#8a9a6a', x, y + 0.42 * s, z, 0.06 * s, 0.06 * s, 0.06 * s); }
const edgeDeco = {
  bush(b, rng, x, z, ang, top, big, ctx) { if (rng() < 0.6) return; const g = ctx.ground(x, z); if (g.s > 0.05 || g.e > 0.05) return; acacia(b, x, g.h, z, big ? 0.9 : 0.75, rng); },
};

// ---------- Speziallandschaften ----------
function buildMigration(b, pts, rng, ctx) {
  // Große Wanderung: lange Kolonne aus Gnus und Zebras, Staub, ein Löwe lauert im Gras
  const a = loc(pts[0].x, pts[0].z, axis(pts[0], pts[2]), -0.5, 0), e = loc(pts[2].x, pts[2].z, axis(pts[0], pts[2]), 0.5, 0), ry = axis(a, e) + Math.PI / 2;
  for (let k = 0; k < 40; k++) { const t = rng(), q = loc(...Object.values(lerpP(a, e, t)), ry - Math.PI / 2, 0, (rng() - 0.5) * 0.5 + Math.sin(t * 9) * 0.12), y = gh(ctx, q.x, q.z); if (rng() < 0.3) zebra(b, q.x, y, q.z, ry + (rng() - 0.5) * 0.4, 0.85); else quad(b, q.x, y, q.z, ry + (rng() - 0.5) * 0.4, 0.85, GNU); }
  for (let k = 0; k < 8; k++) { const q = lerpP(a, e, rng()); steam(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 1, 0.5, '#d8c0a0'); }
  { const q = loc(pts[1].x, pts[1].z, ry, 0.6, 0.5); lion(b, q.x, gh(ctx, q.x, q.z), q.z, ry + 1.5, 1, false); }
}
function buildLionPride(b, pts, rng, ctx) {
  // Löwenrudel auf einem Felshügel (Kopje), Jungtiere, Safari-Jeep
  const m = centroid(pts), my = gh(ctx, m.x, m.z);
  for (let k = 0; k < 5; k++) { const p = loc(m.x, m.z, k * 1.25, 0.2 * (k % 3), 0); b.add('boulder', pick(rng, ['#a89070', '#9a8468', '#b8a080']), p.x, my - 0.05, p.z, 0.5 - k * 0.04, 0.32 - k * 0.03, 0.44, k); }
  lion(b, m.x, my + 0.26, m.z, 1, 1.4, true);
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, k * 1.6 + 0.4, 0.45, 0); lion(b, p.x, gh(ctx, p.x, p.z), p.z, k * 1.6, k < 2 ? 1.1 : 0.6, false); }
  { const j = loc(m.x, m.z, 2.5, 0.95, 0), y = gh(ctx, j.x, j.z); b.add('box', '#c8b080', j.x, y + 0.05, j.z, 0.36, 0.12, 0.18, 2.5); b.add('box', '#c8b080', j.x, y + 0.17, j.z, 0.24, 0.08, 0.17, 2.5); b.add('box', '#3a3a3a', j.x, y + 0.25, j.z, 0.25, 0.012, 0.18, 2.5); for (const [lx, lz] of [[-0.12, -0.08], [0.12, -0.08], [-0.12, 0.08], [0.12, 0.08]]) { const w = loc(j.x, j.z, 2.5, lx, lz); lying(b, 'cyl16', '#2a2a2a', w.x, y + 0.05, w.z, 0.09, 0.04, 2.5 + Math.PI / 2); } person(b, j.x, y + 0.17, j.z, rng, 0.5, { body: '#8a8a5a', hat: '#c8b080', hatShape: 'wide' }); }
  for (const p of pts) for (let i = 0; i < 8; i++) { const [x, z] = inHex(rng, 0.6); b.add('cone4', pick(rng, GRASS), p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.08, 0.1, 0.08, rng() * 6); }
}
function buildElephants(b, pts, rng, ctx) {
  const m = centroid(pts);
  for (let k = 0; k < 6; k++) { const [x, z] = inHex(rng, 0.55), X = m.x + x, Z = m.z + z; elephant(b, X, gh(ctx, X, Z), Z, 0.6 + (rng() - 0.5) * 0.6, k < 4 ? 1.1 + rng() * 0.3 : 0.6); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.6, (x, z) => Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.7)) acacia(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.1, rng);
  { const w = loc(m.x, m.z, 2, 0.8, 0); b.add('cyl16', LAKE, w.x, gh(ctx, w.x, w.z) - 0.005, w.z, 0.5, 0.01, 0.36); }
}
function buildSafariLodge(b, pts, rng, ctx) {
  // Safari-Lodge: Zelte auf Holzplattformen, Hauptgebäude mit Strohdach, Aussichtsdeck, Wasserloch
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  { const y = footing(b, ctx, m.x, m.z, 0.5, 0.36, ry, '#6a4a32'); b.add('box', '#8a6a4a', m.x, y, m.z, 0.5, 0.18, 0.36, ry); b.add('cone8', '#c8a868', m.x, y + 0.18, m.z, 0.7, 0.3, 0.56); }
  for (const p of [pts[0], pts[2]]) for (let k = 0; k < 2; k++) { const q = loc(p.x, p.z, ry, -0.2 + k * 0.4, 0.1), y = gh(ctx, q.x, q.z) + 0.08; b.add('box', '#6a4a32', q.x, y - 0.08, q.z, 0.3, 0.08, 0.26, ry); b.add('box', '#d8ccb0', q.x, y, q.z, 0.22, 0.1, 0.18, ry); b.add('roof', '#c8bca0', q.x, y + 0.1, q.z, 0.24, 0.1, 0.2, ry); }
  { const w = loc(m.x, m.z, ry, 0, 0.6); b.add('cyl16', '#7a8a7a', w.x, gh(ctx, w.x, w.z) - 0.005, w.z, 0.6, 0.01, 0.4); zebra(b, w.x + 0.2, gh(ctx, w.x + 0.2, w.z), w.z, 1, 0.8); giraffe(b, w.x - 0.25, gh(ctx, w.x - 0.25, w.z + 0.1), w.z + 0.1, 2, 0.8); }
  for (let k = 0; k < 3; k++) { const q = loc(m.x, m.z, ry, -0.2 + k * 0.2, 0.25); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.65, { bodies: ['#8a8a5a', '#c8b080'], hat: '#c8b080', hatShape: 'wide' }); }
  acacia(b, m.x - 0.5, gh(ctx, m.x - 0.5, m.z - 0.4), m.z - 0.4, 1.2, rng);
}
function buildTeaFactory(b, pts, rng, ctx) {
  // Teefabrik: lange weiße Halle mit Wellblechdach, Trockentürme, Lastwagen mit Teesäcken
  const ry = axis(pts[0], pts[1]);
  { const p = pts[0], y = footing(b, ctx, p.x, p.z, 0.8, 0.36, ry); b.add('box', '#f0ece4', p.x, y, p.z, 0.8, 0.26, 0.36, ry); b.add('roof', '#8a3a2a', p.x, y + 0.26, p.z, 0.86, 0.14, 0.42, ry + Math.PI / 2); for (let k = 0; k < 6; k++) { const w = loc(p.x, p.z, ry, -0.32 + k * 0.13, 0.182); b.add('box', '#3a4a5a', w.x, y + 0.1, w.z, 0.07, 0.08, 0.006, ry); } const ch = loc(p.x, p.z, ry, 0.3, -0.1); b.add('cyl16', '#8a8680', ch.x, y + 0.26, ch.z, 0.08, 0.3, 0.08); steam(b, ch.x, y + 0.56, ch.z, rng, 3, 0.5, '#e8e8e8'); }
  { const p = pts[1]; for (let k = 0; k < 2; k++) { const q = loc(p.x, p.z, ry, -0.15 + k * 0.3, 0), y = gh(ctx, q.x, q.z); b.add('cyl16', '#c8c8c0', q.x, y, q.z, 0.2, 0.4, 0.2); b.add('cone8', '#8a3a2a', q.x, y + 0.4, q.z, 0.22, 0.1, 0.22); } }
  { const p = pts[2], y = gh(ctx, p.x, p.z); b.add('box', '#2a5a8a', p.x, y + 0.04, p.z, 0.14, 0.14, 0.14, ry); b.add('box', '#5a6a3a', loc(p.x, p.z, ry, -0.2, 0).x, y + 0.04, loc(p.x, p.z, ry, -0.2, 0).z, 0.26, 0.1, 0.16, ry); for (let k = 0; k < 4; k++) b.add('sphere', '#e8dcc0', loc(p.x, p.z, ry, -0.28 + k * 0.06, 0).x, y + 0.17, loc(p.x, p.z, ry, -0.28 + k * 0.06, 0).z, 0.06, 0.05, 0.08); for (const lx of [-0.28, -0.1, 0.04]) for (const s of [-1, 1]) { const w = loc(p.x, p.z, ry, lx, s * 0.08); lying(b, 'cyl16', '#2a2a2a', w.x, y + 0.04, w.z, 0.08, 0.03, ry + Math.PI / 2); } }
  for (const p of pts) for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.6), X = p.x + x, Z = p.z + z; if (Math.hypot(X - p.x, Z - p.z) > 0.45) b.add('puff', pick(rng, TEA), X, gh(ctx, X, Z) + 0.035, Z, 0.14, 0.07, 0.12); }
}
function buildTeaPickers(b, pts, rng, ctx) {
  const a = pts[0], e = pts[2], ry = axis(a, e);
  for (let r = -4; r <= 4; r++) for (let k = 0; k < 20; k++) { const q = loc(...Object.values(lerpP(a, e, k / 19)), ry, -0.4 + (k / 19) * 0.8 - (k / 19) * 0.8, r * 0.14); b.add('puff', pick(rng, TEA), q.x, gh(ctx, q.x, q.z) + 0.035, q.z, 0.16, 0.08, 0.11, ry); }
  for (let k = 0; k < 8; k++) { const q = loc(...Object.values(lerpP(a, e, 0.08 + k * 0.12)), ry, 0, (k % 2 ? 0.07 : -0.07) + (k % 3 - 1) * 0.28), y = gh(ctx, q.x, q.z); person(b, q.x, y + 0.03, q.z, rng, 0.75, { bodies: ['#e0b030', '#2a8a6a', '#c8402a', '#7a3a8a'], hat: pick(rng, ['#f0f0f0', '#e0b030']), hatShape: 'scarf', skin: '#5a3a2a' }); const bk = loc(q.x, q.z, ry, 0, -0.05); b.add('cone8', '#b8905a', bk.x, y + 0.2, bk.z, 0.08, 0.09, 0.08, 0, Math.PI); }
  for (const p of [a, e]) { const t = loc(p.x, p.z, ry, 0, 0.6); broadTree(b, t.x, gh(ctx, t.x, t.z), t.z, 0.9, rng, { crowns: ['#3a6a30'], h: 0.5, w: 0.36 }); }
}
function buildMasaiDance(b, pts, rng, ctx) {
  // Springtanz: Krieger im Kreis, einer springt hoch, Frauen mit Perlenkragen, Rinderherde, Hütten im Dornenring
  const m = centroid(pts), my = gh(ctx, m.x, m.z);
  thornFence(b, ctx, m.x, m.z, 0.95, rng, 5);
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, p = loc(m.x, m.z, a, 0.7, 0); hut(b, p.x, gh(ctx, p.x, p.z), p.z, a + Math.PI / 2, rng, 1.4); }
  for (let k = 0; k < 9; k++) { const a = k * 0.698, p = loc(m.x, m.z, a, 0.3, 0); masai(b, p.x, my, p.z, rng, 0.8, k % 3 === 0); }
  masai(b, m.x, my + 0.18, m.z, rng, 0.85, false);
  for (let k = 0; k < 5; k++) { const [x, z] = inHex(rng, 0.25), p = loc(m.x, m.z, 2.6, 0.45, 0); quad(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 0.75, { body: pick(rng, ['#8a5a3a', '#f0ece0', '#3a2a24']), leg: '#3a2a24', horns: '#e8e0c8', len: 0.24, w: 0.11, h: 0.1, tall: 0.08 }); }
}
function buildMarket(b, pts, rng, ctx) {
  // Dorfmarkt: Stände unter Planen, Körbe mit Obst, bunte Stoffe, Boda-Boda-Motorräder
  const a = pts[0], e = pts[2], ry = axis(a, e);
  for (let k = 0; k < 6; k++) { const q = loc(...Object.values(lerpP(a, e, 0.08 + k * 0.17)), ry, 0, (k % 2 ? 0.22 : -0.22)), y = gh(ctx, q.x, q.z); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const pp = loc(q.x, q.z, ry, lx * 0.13, lz * 0.1); rod(b, '#6a4a32', pp.x, y, pp.z, pp.x, y + 0.22, pp.z, 0.012); } b.add('box', pick(rng, ['#2a6ab0', '#e0b030', '#c8402a', '#2a8a6a']), q.x, y + 0.22, q.z, 0.3, 0.01, 0.24, ry); b.add('box', '#8a6a4a', q.x, y, q.z, 0.24, 0.07, 0.14, ry); for (let j = 0; j < 4; j++) b.add('sphere', pick(rng, ['#e0b030', '#e07020', '#5a9a3a', '#c8202a']), loc(q.x, q.z, ry, -0.08 + j * 0.055, 0).x, y + 0.08, loc(q.x, q.z, ry, -0.08 + j * 0.055, 0).z, 0.04); masai(b, loc(q.x, q.z, ry, 0, 0.16).x, y, loc(q.x, q.z, ry, 0, 0.16).z, rng, 0.65, false); }
  for (let k = 0; k < 2; k++) { const q = loc(pts[1].x, pts[1].z, ry, -0.1 + k * 0.25, 0.5), y = gh(ctx, q.x, q.z); for (const s of [-1, 1]) { const w = loc(q.x, q.z, ry, s * 0.06, 0); lying(b, 'torus', '#2a2a2a', w.x, y + 0.04, w.z, 0.08, 0.04, ry + Math.PI / 2); } b.add('box', '#c8202a', q.x, y + 0.04, q.z, 0.12, 0.04, 0.03, ry); }
  for (let k = 0; k < 3; k++) { const q = loc(pts[1].x, pts[1].z, ry, -0.3 + k * 0.3, -0.5); flatHouse(b, ctx, q.x, q.z, 0.24, 0.2, 0.16, ry, { wall: pick(rng, ['#e8d8a0', '#a8d0e0', '#f0c0a0']), door: '#2a5a8a' }); }
}
function buildFlamingos(b, pts, rng) {
  const top = pts[0].top;
  for (let k = 0; k < 90; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.62); flamingo(b, p.x + x, top, p.z + z, rng() * 6, 0.9 + rng() * 0.2, rng); }
  for (const p of pts) b.add('cyl16', '#e8e4d8', p.x + 0.3, top - 0.008, p.z - 0.3, 0.5, 0.01, 0.4);
  for (let k = 0; k < 8; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); const yy = top + 0.5 + rng() * 0.4; b.add('sphere', PINK[0], p.x + x, yy, p.z + z, 0.04, 0.03, 0.08); for (const s of [-1, 1]) b.add('box', PINK[1], p.x + x + s * 0.06, yy, p.z + z, 0.1, 0.006, 0.05, 0, 0, s * 0.2); }
}
function buildHippos(b, pts, rng) {
  const top = pts[0].top;
  for (let k = 0; k < 9; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5), X = p.x + x, Z = p.z + z, ry = rng() * 6; b.add('dome', '#6a5a5a', X, top - 0.03, Z, 0.22, 0.12, 0.34, ry); const h = loc(X, Z, ry, 0, 0.17); b.add('sphere', '#7a6a68', h.x, top + 0.02, h.z, 0.14, 0.08, 0.12, ry); for (const s of [-1, 1]) b.add('sphere', '#5a4a4a', loc(h.x, h.z, ry, s * 0.04, -0.03).x, top + 0.06, loc(h.x, h.z, ry, s * 0.04, -0.03).z, 0.025); }
  for (let k = 0; k < 6; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.55); b.add('sphere', '#f0f0f0', p.x + x, top + 0.04, p.z + z, 0.04, 0.035, 0.06); }
  boat(b, pts[2].x, top, pts[2].z, 1, 1, { hull: '#8a5a3a', person: '#c8202a', rng });
}
function buildLobelias(b, pts, rng, ctx) {
  const m = mid(pts);
  for (let k = 0; k < 18; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6), X = p.x + x, Z = p.z + z; lobelia(b, X, gh(ctx, X, Z), Z, rng, 1.6 + rng() * 1.2); }
  { const y = gh(ctx, m.x, m.z); b.add('box', '#8a6a4a', m.x, y, m.z, 0.3, 0.16, 0.22, 0.4); b.add('roof', '#5a5a5a', m.x, y + 0.16, m.z, 0.34, 0.1, 0.26, 0.4 + Math.PI / 2); }
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, 0.4, -0.25 + k * 0.25, 0.3); person(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.7, { bodies: ['#e07020', '#2a6ab0', '#c8202a'], hat: '#3a3a3a', hatShape: 'cone' }); }
}
function buildSummitCamp(b, pts, rng, ctx) {
  // Gipfellager: bunte Zelte vor dem Gletscher, Bergsteiger mit Rucksäcken, Fahne
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, -0.45 + (k % 3) * 0.45, -0.15 + Math.floor(k / 3) * 0.3), y = gh(ctx, q.x, q.z); b.add('roof', pick(rng, ['#e07020', '#e0b030', '#2a6ab0', '#c8202a']), q.x, y, q.z, 0.2, 0.14, 0.26, ry + k); }
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.3 + k * 0.2, 0.45), y = gh(ctx, q.x, q.z); person(b, q.x, y, q.z, rng, 0.7, { bodies: ['#e07020', '#2a6ab0', '#c8202a'], hat: '#3a3a3a', hatShape: 'cone' }); b.add('box', '#5a6a3a', loc(q.x, q.z, ry, 0, -0.04).x, y + 0.08, loc(q.x, q.z, ry, 0, -0.04).z, 0.08, 0.1, 0.05, ry); }
  { const f = pts[2], y = gh(ctx, f.x, f.z); rod(b, '#c8c8c8', f.x, y, f.z, f.x, y + 0.5, f.z, 0.012); const cols = ['#1a1a1a', RED, '#2a8a3a']; cols.forEach((c0, i) => b.add('box', c0, f.x + 0.09, y + 0.46 - i * 0.04, f.z, 0.18, 0.04, 0.006)); }
}

const LANDMARKS = [
  L('migration', 'Große Wanderung', LINE3, 'savanna', buildMigration),
  L('lionpride', 'Löwenrudel', TRI, 'savanna', buildLionPride),
  L('elephants', 'Elefantenherde', TRI, 'bush', buildElephants),
  L('safarilodge', 'Safari-Lodge', BENT, 'bush', buildSafariLodge),
  L('teafactory', 'Teefabrik', TRI, 'tea', buildTeaFactory),
  L('teapickers', 'Teepflückerinnen', LINE3, 'tea', buildTeaPickers),
  L('masaidance', 'Springtanz', TRI, 'manyatta', buildMasaiDance),
  L('market', 'Dorfmarkt', LINE3, 'manyatta', buildMarket),
  L('flamingos', 'Flamingoschwarm', LINE3, 'lake', buildFlamingos),
  L('hippos', 'Flusspferde', TRI, 'lake', buildHippos),
  L('lobelias', 'Riesenlobelien', TRI, 'mountain', buildLobelias),
  L('summitcamp', 'Gipfellager', BENT, 'mountain', buildSummitCamp),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'mountain') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniqueBaobab(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', '#9a8a7a', 0, y, 0, 0.5, 0.6, 0.5);
  b.add('cone8', '#9a8a7a', 0, y + 0.55, 0, 0.42, 0.14, 0.42);
  for (let k = 0; k < 7; k++) { const a = k * 0.9, e = loc(0, 0, a, 0.4, 0); rod(b, '#8a7a6a', 0, y + 0.6, 0, e.x, y + 0.85, e.z, 0.05); b.add('puff', ACACIA[k % 3], e.x, y + 0.88, e.z, 0.24, 0.1, 0.22); }
  zebra(b, 0.45, gh(ctx, 0.45, 0.25), 0.25, 2, 0.8);
}
function uniqueGiraffes(b, rng, top, ctx) {
  giraffe(b, 0, gh(ctx, 0, 0), 0, 0.6, 1.5);
  giraffe(b, 0.3, gh(ctx, 0.3, 0.25), 0.25, 1.2, 0.9);
  acacia(b, -0.35, gh(ctx, -0.35, -0.2), -0.2, 1.3, rng);
}
function uniqueBalloon(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0) + 0.7;
  b.add('sphere', '#e07020', 0, y + 0.42, 0, 0.6, 0.66, 0.6);
  // Farbstreifen als dünne Meridianscheiben, die genau mit der Hülle abschließen
  for (let k = 0; k < 3; k++) b.add('sphere', ['#e0b030', '#c8202a', '#2a6ab0'][k], 0, y + 0.42, 0, 0.1, 0.664, 0.604, (k * Math.PI) / 3);
  b.add('cone8', '#e07020', 0, y + 0.18, 0, 0.36, 0.1, 0.36, 0, Math.PI);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(b, '#5a3d2b', lx * 0.07, y, lz * 0.07, lx * 0.15, y + 0.12, lz * 0.15, 0.006);
  b.add('box', '#8a6a4a', 0, y - 0.1, 0, 0.18, 0.1, 0.18);
  for (let k = 0; k < 2; k++) person(b, (k - 0.5) * 0.08, y - 0.1, 0, rng, 0.45, { bodies: ['#2a6ab0', '#c8b080'], hat: '#c8b080', hatShape: 'wide' });
  steam(b, 0, y + 0.05, 0, rng, 1, 0.2, '#ffd080');
}
function uniqueWarriors(b, rng, top, ctx) {
  for (let k = 0; k < 5; k++) { const p = loc(0, 0, 0.3, -0.36 + k * 0.18, 0); masai(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 1.1, true); const sh = loc(p.x, p.z, 0.3, 0, 0.09); b.add('sphere', k % 2 ? RED : '#f0ece0', sh.x, gh(ctx, sh.x, sh.z) + 0.16, sh.z, 0.12, 0.2, 0.02, 0.3); }
  hut(b, 0, gh(ctx, 0, -0.45), -0.45, 0.3, rng, 1.5);
}
function uniqueDhow(b, rng, top) {
  const ry = 0.4;
  b.add('box', '#8a5a3a', 0, top - 0.05, 0, 0.24, 0.1, 0.7, ry);
  const bow = loc(0, 0, ry, 0, 0.35); b.add('cone4', '#8a5a3a', bow.x, top, bow.z, 0.24, 0.24, 0.1, ry + Math.PI / 4, Math.PI / 2);
  rod(b, '#5a3d2b', 0, top, 0, 0, top + 0.6, 0, 0.025);
  rod(b, '#5a3d2b', loc(0, 0, ry, 0, -0.28).x, top + 0.12, loc(0, 0, ry, 0, -0.28).z, loc(0, 0, ry, 0, 0.3).x, top + 0.7, loc(0, 0, ry, 0, 0.3).z, 0.015);
  b.add('cone4', '#f0ece0', loc(0, 0, ry, 0.012, 0.02).x, top + 0.14, loc(0, 0, ry, 0.012, 0.02).z, 0.02, 0.54, 0.5, ry, 0, 0) ;
  person(b, loc(0, 0, ry, 0, -0.22).x, top, loc(0, 0, ry, 0, -0.22).z, rng, 0.6, { body: '#f0ece0', hat: '#f0ece0', skin: '#5a3a2a' });
}
function uniqueEquator(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.5, 0.1, 0.3, '#6a6460');
  for (const k of [-1, 1]) { const p = loc(0, 0, 0.3, k * 0.22, 0); rod(b, '#e0b030', p.x, y, p.z, p.x, y + 0.5, p.z, 0.03, 'box'); }
  b.add('box', '#e0b030', 0, y + 0.32, 0, 0.56, 0.18, 0.02, 0.3);
  b.add('box', '#1a1a1a', 0, y + 0.37, 0, 0.44, 0.03, 0.024, 0.3);
  b.add('box', '#1a1a1a', 0, y + 0.43, 0, 0.3, 0.03, 0.024, 0.3);
  b.add('box', '#f0f0f0', loc(0, 0, 0.3, 0, 0.3).x, y - 0.005, loc(0, 0, 0.3, 0, 0.3).z, 1.2, 0.012, 0.03, 0.3);
  person(b, 0.25, gh(ctx, 0.25, 0.35), 0.35, rng, 0.7, { bodies: ['#2a6ab0'], hat: '#c8b080', hatShape: 'wide' });
}

const RIM = (b) => ({
  savanna: (x, y, z, rng, s) => b.add('cone4', pick(rng, GRASS), x, y, z, 0.08 * s, 0.1 * s, 0.08 * s, rng() * 6),
  bush: (x, y, z, rng, s) => bush(b, x, y, z, 0.8 * s, rng, ACACIA),
  tea: (x, y, z, rng, s) => b.add('puff', pick(rng, TEA), x, y + 0.03, z, 0.14 * s, 0.07 * s, 0.12 * s),
  manyatta: (x, y, z, rng, s) => b.add('puff', '#6a5a3a', x, y + 0.03, z, 0.12 * s, 0.07 * s, 0.1 * s, rng() * 6),
  lake: (x, y, z, rng, s, g) => { if (g.s > 0.4) flamingo(b, x, y, z, rng() * 6, 0.8 * s, rng); },
  mountain: (x, y, z, rng, s) => b.add('boulder', '#5a5450', x, y - 0.02, z, 0.1 * s, 0.07 * s, 0.1 * s, rng() * 6),
});
const withRim = withRimOf(RIM);

const kenyaAir = makeAmbient([
  { n: 70, W: 36, H: 1.2, size: 0.03, speed: [0.004, 0.015], sway: 1.0, opacity: 0.45, color: '#e8c890', flutter: 0.4, y0: 0.05 },
  { n: 30, W: 36, H: 1.4, size: 0.035, speed: [0.01, 0.03], sway: 0.8, opacity: 0.9, color: '#fff0a0', glow: true, flutter: 1.0, y0: 0.1 },
]);

export default {
  id: 'kenia',
  name: 'Kenia',
  blurb: 'Savanne, Safari, Flamingos',
  badge: ['#fde68a', '#d97706', '#78350f'],
  glyph: 'shield',
  ink: '#FFFFFF',
  background: '#d8c8a8',
  frontierColor: '#ffffff',
  slotColor: '#fff6e0',
  frameColor: '#a8804a',
  defaultType: 'savanna',
  start: ['savanna', 'bush', 'tea', 'manyatta', 'lake', 'mountain', 'savanna'],
  waterType: 'lake',
  mountainType: 'mountain',
  relief: { low: '#8a7a4a', rock: '#5a5450', dark: '#3a3634', snow: '#f4f6f8', wet: '#4a4a3a', flower: '#8a8a4a', lush: '#4a7a34' },
  affinity: { tea: 'green', bush: 'green', savanna: 'flower', lake: 'wet' },
  shore: '#d8ccb0',
  terrains: {
    savanna: { surface: 'grass', name: 'Savanne', glyph: 'wheat', ink: '#FFF8E0', rough: 0.92, color: '#c0a058', side: '#8a6a3a', ui: '#c89a3a', weight: 20, deco: decoSavanna },
    bush: { surface: 'grass', name: 'Akazienbusch', glyph: 'acacia', ink: '#F4FFE8', rough: 0.92, color: '#9a9450', side: '#6a5a3a', ui: '#6a8a3a', weight: 18, deco: decoBush },
    tea: { surface: 'grass', name: 'Teeplantage', glyph: 'tealeaf', ink: '#EEFFE8', rough: 0.9, color: '#5a8a3a', side: '#6a4a32', ui: '#2e8a3a', weight: 16, deco: decoTea },
    manyatta: { surface: 'dirt', name: 'Massai-Dorf', glyph: 'shield', ink: '#FFF0E8', rough: 0.88, color: '#b8885a', side: '#7a5a3a', ui: '#c8202a', weight: 16, deco: decoManyatta },
    lake: { surface: 'sand', name: 'Sodasee', glyph: 'wave', ink: '#E8FAFF', rough: 0.1, color: LAKE, side: '#4a6a6a', ui: '#e87890', height: 0.14, weight: 16, deco: decoLake },
    mountain: { surface: 'rock', name: 'Mount Kenya', glyph: 'mountain', ink: '#F4F8FF', rough: 0.85, color: '#5a5450', side: '#3a3634', ui: '#5a6270', weight: 12, deco: decoMountain },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { savanna: 'Masai Mara', bush: 'Buschland', tea: 'Teehügel', manyatta: 'Massai-Land', lake: 'Rift-Seen', mountain: 'Kenia-Massiv' },
  uniqueBase: { color: '#b8985a', side: '#7a5a3a' },
  uniques: [
    { id: 'baobab', name: 'Affenbrotbaum', likes: 'savanna', mult: 3, build: uniqueBaobab },
    { id: 'giraffes', name: 'Giraffen', likes: 'bush', mult: 2, build: uniqueGiraffes },
    { id: 'balloon', name: 'Ballonsafari', likes: 'tea', mult: 2, build: uniqueBalloon },
    { id: 'warriors', name: 'Massai-Krieger', likes: 'manyatta', mult: 2, build: uniqueWarriors },
    { id: 'dhow', name: 'Dau', likes: 'lake', mult: 2, build: uniqueDhow },
    { id: 'equator', name: 'Äquator', likes: 'mountain', mult: 2, build: uniqueEquator, pad: 0.55 },
  ].map(withRim),
  ambient: kenyaAir,
  water: { absorb: [5, 2.4, 2.4], deep: '#3a5a5a', mix: 0.3, gain: 0.4 },
  // Himmel/Licht: weite, warme Savannenluft, goldene Sonne
  sky: { top: '#3a80c8', mid: '#a8cce4', horizon: '#f4e0c0', fog: '#ecdcc0', sun: '#ffe0a8', fill: '#d8ccb8', rim: '#ffcc88', clouds: '#ffffff' },
  surfaces: {
    '#ffd45e': [0.5, 0, 1], '#fff0a0': [0.4, 0, 1], '#ffd080': [0.4, 0, 1], '#c8c8c8': [0.2, 1, 0],
    '#6a9aa0': [0.1, 0, 0], '#7a8a7a': [0.1, 0, 0], '#e0b030': [0.4, 0.2, 0],
  },
  en: {
    name: 'Kenya',
    blurb: 'Savanna, safari, flamingos',
    terrains: { savanna: 'Savanna', bush: 'Acacia bush', tea: 'Tea plantation', manyatta: 'Maasai village', lake: 'Soda lake', mountain: 'Mount Kenya' },
    clusters: { savanna: 'Maasai Mara', bush: 'Bushland', tea: 'Tea hills', manyatta: 'Maasai land', lake: 'Rift lakes', mountain: 'Kenya massif' },
    supers: {
      migration: 'Great Migration', lionpride: 'Lion Pride', elephants: 'Elephant Herd', safarilodge: 'Safari Lodge',
      teafactory: 'Tea Factory', teapickers: 'Tea Pickers', masaidance: 'Jumping Dance', market: 'Village Market',
      flamingos: 'Flamingo Flock', hippos: 'Hippos', lobelias: 'Giant Lobelias', summitcamp: 'Summit Camp',
    },
    uniques: { baobab: 'Baobab', giraffes: 'Giraffes', balloon: 'Balloon Safari', warriors: 'Maasai Warriors', dhow: 'Dhow', equator: 'Equator' },
  },
};
