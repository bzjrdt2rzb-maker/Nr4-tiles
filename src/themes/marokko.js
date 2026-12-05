// Land Marokko: Arganhaine mit kletternden Ziegen, Palmenhaine mit Lehmburgen, rosa Rosentäler, Medinas mit
// Souks und Laternen, die Atlantikküste mit blauen Fischerbooten und der rote, verschneite Hohe Atlas.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, steam, shade, lying } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, lerpP, TRI, LINE3, BENT, RHOMB, L, withRimOf, flatPad,
  person, quad, flatHouse, broadTree, palm, bush, boat, wall, townDeco, mountainDeco,
} from './common.js';

const EARTH = ['#c0704a', '#b8643e', '#c87a52', '#a85a38'], OCHRE = '#d89a5a', PINK = '#d88a6a';
const WHITE = '#f4f0ea', BLUE = '#2a6ab0', ZELLIGE = ['#2a8a6a', '#2a6ab0', '#e0b040', '#f4f0ea'];
const ARGAN = ['#4a6a34', '#5a7a3a', '#3e5e2e'], ROSE = ['#e06a8a', '#f08aa8', '#d04a70', '#f4b0c4'];
const ROBES = ['#f4f0ea', '#8a5a3a', '#2a4a8a', '#c8a060', '#6a3a5a'], SEA = '#2a6a8a';
const GOAT = { body: '#e8e0d0', head: '#8a6a4a', leg: '#5a4a3a', horns: '#6a5a4a', len: 0.18, w: 0.08, h: 0.08, tall: 0.07, ears: '#6a5a4a' };
const CAMEL = { body: '#c8a070', head: '#c8a070', leg: '#a8805a', tall: 0.18, len: 0.28, w: 0.12, h: 0.12, neck: 0.1, tail: '#8a6a4a' };
const local = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: ROBES, hat: pick(rng, ['#c8302a', '#f4f0ea', '#2a4a8a']), hatShape: rng() < 0.5 ? 'scarf' : 'cap', skin: '#c89a78' });

function argan(b, x, y, z, s, rng) {
  // gedrungener, breiter Baum mit knorrigem, gegabeltem Stamm
  const ry = rng() * 6, C = pick(rng, ARGAN);
  for (const k of [-1, 1]) { const e = loc(x, z, ry, k * 0.07 * s, 0); rod(b, '#6a4e3a', x, y, z, e.x, y + 0.2 * s, e.z, 0.05 * s, 'cyl8'); }
  for (let k = 0; k < 4; k++) { const e = loc(x, z, ry + k * 1.6, 0.16 * s, 0); b.add('puff', k % 2 ? C : shade(C, 1.1), e.x, y + 0.24 * s, e.z, 0.36 * s, 0.18 * s, 0.32 * s, rng() * 6); }
  b.add('puff', shade(C, 1.15), x, y + 0.3 * s, z, 0.4 * s, 0.18 * s, 0.38 * s);
}
function rose(b, x, y, z, rng, s = 1) { b.add('puff', '#3e6a34', x, y + 0.02 * s, z, 0.12 * s, 0.08 * s, 0.11 * s, rng() * 6); for (let k = 0; k < 3; k++) { const e = loc(x, z, k * 2.1 + rng(), 0.04 * s, 0); b.add('sphere', pick(rng, ROSE), e.x, y + 0.07 * s, e.z, 0.03 * s); } }
function lantern(b, x, y, z, s = 1) { b.add('cone8', '#c89a3a', x, y, z, 0.06 * s, 0.05 * s, 0.06 * s, 0, Math.PI); b.add('cyl8', '#ffcf6a', x, y - 0.1 * s, z, 0.07 * s, 0.1 * s, 0.07 * s); b.add('cone8', '#c89a3a', x, y - 0.1 * s, z, 0.06 * s, 0.05 * s, 0.06 * s, 0, Math.PI); }
// Lehmburg-Turm: nach oben schmaler, Zinnen als Zacken, Rautenmuster
function kasbahTower(b, x, y, z, w, h, ry, C) {
  b.add('box', C, x, y, z, w, h, w, ry);
  b.add('box', shade(C, 1.08), x, y + h, z, w * 1.08, 0.03, w * 1.08, ry);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(x, z, ry, lx * w * 0.42, lz * w * 0.42); b.add('cone4', C, p.x, y + h + 0.03, p.z, 0.05, 0.08, 0.05, ry + Math.PI / 4); }
  for (const k of [-1, 1]) { const p = loc(x, z, ry, 0, k * (w / 2 + 0.004)); b.add('box', '#3a2a22', p.x, y + h * 0.7, p.z, 0.03, 0.05, 0.008, ry); b.add('box', shade(C, 0.8), p.x, y + h * 0.82, p.z, w * 0.7, 0.012, 0.01, ry); }
}
function riad(b, ctx, x, z, ry, rng, s = 1, y0) {
  const C = pick(rng, [PINK, OCHRE, EARTH[2], WHITE]);
  const y = flatHouse(b, ctx, x, z, (0.24 + rng() * 0.08) * s, 0.24 * s, (0.18 + rng() * 0.12) * s, ry, { wall: C, door: pick(rng, ['#2a6ab0', '#2a8a6a', '#8a3a2a']), y: y0 });
  if (rng() < 0.3) { const p = loc(x, z, ry, 0.06 * s, -0.05 * s); b.add('box', '#3a3a40', p.x, y + 0.21 * s, p.z, 0.008, 0.06, 0.008); b.add('cyl16', '#e8e8e8', p.x, y + 0.27 * s, p.z, 0.06, 0.012, 0.06, ry, 0.5); }
  return y;
}

// ---------- Deko pro Feldart ----------
function decoArgan(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 5 : count(c, 3 + c.grow * 2);
  const trees = spreadIn(c, n, 0.36);
  for (const [x, z] of trees) argan(b, x, top, z, 0.9 + rng() * 0.4 + 0.3 * c.grow, rng);
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.8, GOAT); }
  if (trees.length && rng() < 0.5) { const [x, z] = trees[0]; quad(b, x + 0.08, top + 0.28, z, rng() * 6, 0.6, GOAT); }
  for (let i = 0; i < count(c, 8); i++) { const [x, z] = c.pt(); b.add('boulder', pick(rng, EARTH), x, top - 0.02, z, 0.05, 0.03, 0.05, rng() * 6); }
}
function decoPalms(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 7 : count(c, c.level >= 3 ? 6 : 4);
  for (const [x, z] of spreadIn(c, n, 0.24)) palm(b, x, top, z, 0.9 + rng() * 0.4 + 0.3 * c.grow, rng, { frond: '#4a7a34', trunk: '#8a6a4a', fruit: rng() < 0.4 ? '#c87a2a' : null });
  for (let i = 0; i < count(c, 5); i++) { const [x, z] = c.pt(); bush(b, x, top, z, 0.8, rng, ['#5a8a3a', '#6a9a44']); }
  if (c.level === 6) { const [x, z] = c.pt(); kasbahTower(b, x, top, z, 0.2, 0.42, rng() * 6, pick(rng, EARTH)); }
  if (c.frac === 1) { const a = rng() * Math.PI, p = loc(0, 0, a, -0.7, 0.1), q = loc(0, 0, a, 0.7, 0.1); b.add('box', '#4a8ab0', (p.x + q.x) / 2, top - 0.006, (p.z + q.z) / 2, 1.4, 0.012, 0.04, a); }
}
function decoRoses(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 18 + 8 * c.grow); i++) { const [x, z] = c.pt(); rose(b, x, top, z, rng, 0.8 + rng() * 0.5); }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.pt(); broadTree(b, x, top, z, 0.5, rng, { crowns: ['#6a8a4a', '#5a7a44'], trunk: '#6a4e3a' }); }
  if (c.level === 6) { const [x, z] = c.pt(); local(b, x, top, z, rng); b.add('cone8', '#c89a6a', x + 0.08, top, z, 0.1, 0.12, 0.1, 0, Math.PI); for (let k = 0; k < 4; k++) b.add('sphere', pick(rng, ROSE), x + 0.08 + (k - 1.5) * 0.02, top + 0.005, z, 0.025); }
}
function decoMedina(b, c) {
  townDeco(b, c, 'medina', {
    road: '#c8a078', edge: '#a8805a',
    house: (b2, x, y, z, ry, g, rng) => { riad(b2, null, x, z, ry, rng, 1 + 0.4 * g, y); if (g > 0.3) riad(b2, null, loc(x, z, ry, 0.3 * (1 + 0.4 * g), 0).x, loc(x, z, ry, 0.3 * (1 + 0.4 * g), 0).z, ry, rng, 1 + 0.4 * g, y); },
    plaza: (b2, x, y, z, rng) => { b2.add('cyl8', ZELLIGE[0], x, y, z, 0.2, 0.08, 0.2); b2.add('cyl8', '#5ab8d8', x, y + 0.081, z, 0.16, 0.004, 0.16); for (let k = 0; k < 2; k++) local(b2, x + (k ? 0.14 : -0.14), y, z + 0.05, rng); },
    street: (b2, x, y, z, rng) => { if (rng() < 0.5) { b2.add('box', '#8a6a4a', x, y, z, 0.12, 0.06, 0.08, rng()); for (let k = 0; k < 3; k++) b2.add('sphere', pick(rng, ['#e0b040', '#c8302a', '#e07020']), x - 0.035 + k * 0.035, y + 0.07, z, 0.03); } else local(b2, x, y, z, rng, 0.65); },
  });
}
function decoCoast(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) boat(b, x + k * 0.15, top, z + (k % 2) * 0.1, 0.5, 0.9, { hull: BLUE, inner: WHITE }); return; }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 0.9, { hull: BLUE, inner: WHITE }); }
  if (rng() < 0.5) { const [x, z] = c.pt(); for (let k = 0; k < 3; k++) b.add('sphere', '#ffffff', x + k * 0.05, top + 0.02, z, 0.03, 0.025, 0.05); }
}
function decoAtlas(b, c) {
  mountainDeco(b, c, {
    near: ['argan', 'palms', 'roses'],
    foot: (b2, x, y, z, rng) => { if (rng() < 0.5) argan(b2, x, y, z, 0.6, rng); else bush(b2, x, y, z, 0.8, rng, ARGAN); },
    rock: (b2, x, y, z, rng) => { const s = 0.07 + rng() * 0.1; b2.add('boulder', pick(rng, EARTH), x, y - 0.02, z, s, s * 0.7, s, rng() * 6); },
    top: (b2, c2) => { if (c2.frac === 1 && c2.rng() < 0.25) { const [x, z] = c2.raw(), g = c2.ground(x, z); if (g.s < 0.05 && g.e < 0.7) quad(b2, x, g.h, z, c2.rng() * 6, 0.8, GOAT); } },
  });
}
const edgeDeco = {
  palms(b, rng, x, z, ang, top, big, ctx) { if (rng() < 0.6) return; const g = ctx.ground(x, z); if (g.s > 0.05 || g.e > 0.05) return; palm(b, x, g.h, z, big ? 0.85 : 0.7, rng, { frond: '#4a7a34' }); },
};

// ---------- Speziallandschaften ----------
function buildGoatTree(b, pts, rng, ctx) {
  const m = centroid(pts), y = gh(ctx, m.x, m.z);
  argan(b, m.x, y, m.z, 2.6, rng);
  for (let k = 0; k < 9; k++) { const a = k * 0.7, r = 0.15 + (k % 3) * 0.13, p = loc(m.x, m.z, a, r, 0); quad(b, p.x, y + 0.48 + (k % 3) * 0.08 + (r < 0.2 ? 0.2 : 0), p.z, a + 1.5, 0.75, GOAT); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 1, 0.4, 0.5, (x, z) => Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.9)) argan(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1, rng);
  for (let k = 0; k < 2; k++) { const p = loc(m.x, m.z, k * 3, 0.85, 0); local(b, p.x, gh(ctx, p.x, p.z), p.z, rng); }
}
function buildArganOil(b, pts, rng, ctx) {
  // Kooperative: Frauen mahlen Argannüsse an Steinmühlen unter Zeltdach, Flaschen, Säcke
  const a = pts[0], e = pts[2], ry = axis(a, e), m = pts[1], my = gh(ctx, m.x, m.z);
  riad(b, ctx, a.x, a.z, ry, rng, 1.4);
  for (const [lx, lz] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) { const p = loc(m.x, m.z, ry, lx, lz); rod(b, '#6a4e3a', p.x, gh(ctx, p.x, p.z), p.z, p.x, my + 0.3, p.z, 0.02); }
  b.add('box', '#e8dcc0', m.x, my + 0.3, m.z, 0.66, 0.012, 0.56, ry);
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.2 + (k % 2) * 0.4, -0.1 + Math.floor(k / 2) * 0.2); b.add('cyl16', '#9a8a7a', q.x, my, q.z, 0.1, 0.05, 0.1); b.add('cyl16', '#8a7a6a', q.x, my + 0.05, q.z, 0.08, 0.03, 0.08); person(b, loc(q.x, q.z, ry, 0, 0.08).x, my, loc(q.x, q.z, ry, 0, 0.08).z, rng, 0.6, { bodies: ['#c8302a', '#2a4a8a', '#e0b040', '#2a8a6a'], hat: pick(rng, ['#f4f0ea', '#e0b040']), hatShape: 'scarf', skin: '#c89a78' }); }
  for (let k = 0; k < 6; k++) { const q = loc(e.x, e.z, ry, -0.2 + k * 0.08, 0), qy = gh(ctx, q.x, q.z); b.add('cyl8', '#e0b040', q.x, qy, q.z, 0.03, 0.08, 0.03); b.add('cyl8', '#6a4e3a', q.x, qy + 0.08, q.z, 0.015, 0.02, 0.015); }
  for (const p of [a, e]) argan(b, p.x + 0.3, gh(ctx, p.x + 0.3, p.z + 0.3), p.z + 0.3, 1, rng);
}
function buildKasbah(b, pts, rng, ctx) {
  // Lehmburg: vier hohe Ecktürme, Mauern mit Zinnen, Innenhof, Palmen davor
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 1.0, 1.0, ry, EARTH[3]);
  const C = pick(rng, EARTH);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(m.x, m.z, ry, lx * 0.42, lz * 0.42); kasbahTower(b, p.x, y, p.z, 0.22, 0.7, ry, C); }
  for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const p = loc(m.x, m.z, ry, (ax + bx) * 0.21, (az + bz) * 0.21), len = 0.84, ang = ax === bx ? ry + Math.PI / 2 : ry; b.add('box', shade(C, 0.95), p.x, y, p.z, len, 0.42, 0.1, ang); for (let k = 0; k < 6; k++) { const q = loc(p.x, p.z, ang, -0.3 + k * 0.12, 0); b.add('cone4', C, q.x, y + 0.42, q.z, 0.05, 0.07, 0.05, ang + Math.PI / 4); } }
  { const g = loc(m.x, m.z, ry, 0, 0.472); b.add('box', '#3a2a22', g.x, y, g.z, 0.14, 0.2, 0.012, ry); b.add('dome', shade(C, 0.8), g.x, y + 0.2, g.z, 0.14, 0.06, 0.014, ry); }
  { const k = loc(m.x, m.z, ry, 0.05, -0.05); kasbahTower(b, k.x, y, k.z, 0.3, 0.95, ry, shade(C, 1.05)); }
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.7 + k * 0.45, 0.85); palm(b, q.x, gh(ctx, q.x, q.z), q.z, 1.1, rng, { frond: '#4a7a34' }); }
  { const q = loc(m.x, m.z, ry, 0.2, 0.65); quad(b, q.x, gh(ctx, q.x, q.z), q.z, ry, 1, CAMEL); local(b, q.x + 0.15, gh(ctx, q.x + 0.15, q.z), q.z, rng); }
}
function buildGardenPool(b, pts, rng, ctx) {
  // Oasengarten: rechteckiges Wasserbecken mit Brunnen, Kanäle in Kreuzform, Orangenbäume, Pavillon
  const m = centroid(pts), ry = 0.3, my = gh(ctx, m.x, m.z);
  b.add('box', ZELLIGE[3], m.x, my - 0.02, m.z, 0.8, 0.06, 0.5, ry);
  b.add('box', '#4ab0c8', m.x, my + 0.041, m.z, 0.72, 0.004, 0.42, ry);
  b.add('cyl8', ZELLIGE[0], m.x, my, m.z, 0.12, 0.14, 0.12); steam(b, m.x, my + 0.14, m.z, rng, 2, 0.3, '#e8f4f8');
  for (const s of [-1, 1]) { const q = loc(m.x, m.z, ry, s * 0.75, 0); b.add('box', ZELLIGE[1], q.x, my - 0.01, q.z, 0.7, 0.02, 0.06, ry); }
  for (let k = 0; k < 8; k++) { const a = k * 0.785, q = loc(m.x, m.z, a, 0.75, 0); broadTree(b, q.x, gh(ctx, q.x, q.z), q.z, 0.6, rng, { crowns: ['#3e6a34', '#4a7a3a'], trunk: '#6a4e3a' }); for (let j = 0; j < 3; j++) { const o = loc(q.x, q.z, j * 2.1, 0.1, 0); b.add('sphere', '#f08a2a', o.x, gh(ctx, q.x, q.z) + 0.3, o.z, 0.035); } }
  { const p = loc(m.x, m.z, ry, 0, -0.5), y = gh(ctx, p.x, p.z); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const c0 = loc(p.x, p.z, ry, lx * 0.12, lz * 0.1); rod(b, WHITE, c0.x, y, c0.z, c0.x, y + 0.26, c0.z, 0.03); } b.add('box', ZELLIGE[0], p.x, y + 0.26, p.z, 0.3, 0.04, 0.26, ry); b.add('cone4', ZELLIGE[0], p.x, y + 0.3, p.z, 0.34, 0.14, 0.3, ry + Math.PI / 4); }
}
function buildRoseFest(b, pts, rng, ctx) {
  // Rosenfest: Festwagen voller Rosen, Musiker mit Trommeln, Rosenblätterregen
  const m = centroid(pts), my = gh(ctx, m.x, m.z), ry = axis(pts[0], pts[1]);
  b.add('box', '#8a6a4a', m.x, my + 0.06, m.z, 0.5, 0.06, 0.3, ry);
  for (const s of [-1, 1]) for (const t of [-1, 1]) { const w = loc(m.x, m.z, ry, t * 0.18, s * 0.15); lying(b, 'cyl16', '#5a3d2b', w.x, my + 0.06, w.z, 0.12, 0.02, ry + Math.PI / 2); }
  b.add('dome', ROSE[0], m.x, my + 0.12, m.z, 0.46, 0.26, 0.28, ry);
  for (let k = 0; k < 20; k++) { const [x, z] = inHex(rng, 0.2); b.add('sphere', pick(rng, ROSE), m.x + x, my + 0.18 + rng() * 0.08, m.z + z * 0.6, 0.035); }
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, -0.5 + k * 0.2, 0.45), qy = gh(ctx, q.x, q.z); local(b, q.x, qy, q.z, rng); if (k % 2) b.add('cyl16', '#c8a070', q.x + 0.05, qy + 0.1, q.z, 0.06, 0.04, 0.06); }
  for (let k = 0; k < 30; k++) { const [x, z] = inHex(rng, 0.9); b.add('box', pick(rng, ROSE), m.x + x, my + 0.3 + rng() * 0.6, m.z + z, 0.02, 0.004, 0.02, rng() * 6, rng()); }
  for (const p of pts) for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.6); rose(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng, 1); }
}
function buildRoseHarvest(b, pts, rng, ctx) {
  // Rosenernte: lange Hecken in Reihen, Pflückerinnen mit Körben, Destillerie mit Kupferkesseln
  const a = pts[0], e = pts[2], ry = axis(a, e);
  for (let r = -3; r <= 3; r++) for (let k = 0; k < 18; k++) { const q = loc(...Object.values(lerpP(a, e, k / 17)), ry, 0, r * 0.18); rose(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 1.1); }
  for (let k = 0; k < 4; k++) { const q = loc(...Object.values(lerpP(a, e, 0.15 + k * 0.23)), ry, 0, (k % 2 ? 1 : -1) * 0.09), qy = gh(ctx, q.x, q.z); person(b, q.x, qy, q.z, rng, 0.7, { bodies: ['#c8302a', '#2a4a8a', '#e0b040'], hat: '#f4f0ea', hatShape: 'scarf', skin: '#c89a78' }); b.add('cyl8', '#b8905a', q.x + 0.06, qy, q.z, 0.08, 0.06, 0.08); b.add('sphere', ROSE[1], q.x + 0.06, qy + 0.06, q.z, 0.06, 0.03, 0.06); }
  { const d = loc(e.x, e.z, ry, 0.25, 0.5), y = riad(b, ctx, d.x, d.z, ry + Math.PI, rng, 1.3); const k0 = loc(d.x, d.z, ry, 0.3, 0); b.add('cyl16', '#c87a3a', k0.x, gh(ctx, k0.x, k0.z), k0.z, 0.14, 0.14, 0.14); b.add('dome', '#c87a3a', k0.x, gh(ctx, k0.x, k0.z) + 0.14, k0.z, 0.14, 0.08, 0.14); rod(b, '#b06a2a', k0.x, gh(ctx, k0.x, k0.z) + 0.2, k0.z, d.x, y + 0.2, d.z, 0.015); }
}
function buildTannery(b, pts, rng, ctx) {
  // Gerberei: Waben aus runden Färbebecken in Rot, Gelb, Blau, Weiß; Arbeiter, trocknende Häute auf den Dächern
  const m = centroid(pts), my = gh(ctx, m.x, m.z), DYE = ['#c8302a', '#e0b030', '#2a5a9a', '#f0ece0', '#8a4a2a', '#2a8a6a'];
  b.add('box', '#c8a078', m.x, my - 0.04, m.z, 1.3, 0.1, 1.1, 0.3);
  for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) {
    const lx = (i + (j % 2) * 0.5) * 0.13, lz = j * 0.13, p = loc(m.x, m.z, 0.3, lx, lz);
    if (Math.abs(lx) > 0.58 || Math.abs(lz) > 0.46) continue;
    b.add('cyl16', '#e8d0b0', p.x, my + 0.06, p.z, 0.12, 0.03, 0.12); b.add('cyl16', pick(rng, DYE), p.x, my + 0.091, p.z, 0.09, 0.004, 0.09);
  }
  for (let k = 0; k < 5; k++) { const [x, z] = inHex(rng, 0.45); person(b, m.x + x, my + 0.06, m.z + z, rng, 0.6, { body: '#8a6a4a', hat: '#3a3a40', skin: '#b88a68' }); }
  for (const p of pts) { const q = loc(p.x, p.z, 0.3, 0, 0.0); if (Math.hypot(q.x - m.x, q.z - m.z) < 0.5) continue; const y = riad(b, ctx, q.x, q.z, 0.3, rng, 1.2); for (let k = 0; k < 3; k++) b.add('box', pick(rng, DYE), q.x - 0.08 + k * 0.08, y + 0.3, q.z, 0.06, 0.004, 0.08, 0.3); }
}
function buildSouk(b, pts, rng, ctx) {
  // Souk-Gasse: Stände mit Teppichen, Gewürzkegeln, Laternen und Lederwaren unter Schilfdächern
  const a = loc(pts[0].x, pts[0].z, axis(pts[0], pts[2]), -0.5, 0), e = loc(pts[2].x, pts[2].z, axis(pts[0], pts[2]), 0.5, 0), ry = axis(a, e);
  const cm = lerpP(a, e, 0.5), L2 = Math.hypot(e.x - a.x, e.z - a.z);
  b.add('box', '#c8a078', cm.x, gh(ctx, cm.x, cm.z), cm.z, L2, 0.012, 0.3, ry);
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
    const q = loc(...Object.values(lerpP(a, e, (k + 0.5) / 8)), ry, 0, s * 0.3), y = gh(ctx, q.x, q.z);
    riad(b, null, q.x, q.z, ry + (s > 0 ? Math.PI : 0), rng, 1, y);
    const st = loc(q.x, q.z, ry, 0, -s * 0.18), kind = (k + (s > 0 ? 1 : 0)) % 3;
    if (kind === 0) for (let j = 0; j < 3; j++) b.add('cone8', pick(rng, ['#c8302a', '#e0b030', '#8a4a2a', '#2a8a4a']), loc(st.x, st.z, ry, -0.06 + j * 0.06, 0).x, y + 0.04, loc(st.x, st.z, ry, -0.06 + j * 0.06, 0).z, 0.05, 0.06, 0.05);
    else if (kind === 1) b.add('box', pick(rng, ['#a03a3a', '#2a4a8a', '#c8802a']), loc(st.x, st.z, ry, 0, s * 0.06).x, y, loc(st.x, st.z, ry, 0, s * 0.06).z, 0.16, 0.2, 0.008, ry);
    else lantern(b, st.x, y + 0.24, st.z, 1);
    b.add('box', '#8a6a4a', st.x, y, st.z, 0.18, 0.04, 0.08, ry);
  }
  for (let k = 0; k < 4; k++) { const q = lerpP(a, e, 0.15 + k * 0.22); b.add('box', '#c8b080', q.x, gh(ctx, q.x, q.z) + 0.34, q.z, 0.2, 0.01, 0.62, ry); local(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
}
function buildBlueFleet(b, pts, rng) {
  // Hafen der blauen Boote: Dutzende blaue Holzboote, Möwen, Netze, Hafenmauer aus Stein
  const top = pts[0].top, a = pts[0], e = pts[2], ry = axis(a, e);
  for (let k = 0; k < 16; k++) { const q = loc(...Object.values(lerpP(a, e, (k % 8) / 7)), ry, 0, (k < 8 ? -0.25 : 0.2) + (rng() - 0.5) * 0.08); boat(b, q.x, top, q.z, ry + Math.PI / 2 + (rng() - 0.5) * 0.3, 0.9, { hull: BLUE, inner: pick(rng, [WHITE, '#e0b040']) }); }
  { const w = loc(...Object.values(lerpP(a, e, 0.5)), ry, 0, 0.6); b.add('box', '#c8b898', w.x, top - 0.1, w.z, Math.hypot(e.x - a.x, e.z - a.z) + 0.6, 0.2, 0.16, ry); }
  for (let k = 0; k < 10; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); const yy = top + 0.4 + rng() * 0.5; b.add('sphere', '#ffffff', p.x + x, yy, p.z + z, 0.03, 0.025, 0.05); for (const s of [-1, 1]) b.add('box', '#e8e8e8', p.x + x + s * 0.04, yy + 0.01, p.z + z, 0.06, 0.004, 0.025, 0, 0, s * 0.3); }
}
function buildSeaFort(b, pts, rng) {
  // Hafenfestung: Bastion mit Kanonen auf Felsen im Meer, weiß-blaue Stadtmauer, Wachturm
  const top = pts[0].top, s = pts[0], ry = axis(pts[0], pts[1]);
  b.add('boulder', '#8a8270', s.x, top - 0.3, s.z, 1.3, 0.5, 1.1, ry);
  b.add('box', '#c8b898', s.x, top + 0.06, s.z, 0.9, 0.2, 0.7, ry);
  for (let k = 0; k < 8; k++) { const q = loc(s.x, s.z, ry, -0.4 + k * 0.115, 0.36); b.add('box', '#c8b898', q.x, top + 0.26, q.z, 0.06, 0.06, 0.04, ry); }
  for (let k = 0; k < 4; k++) { const q = loc(s.x, s.z, ry, -0.3 + k * 0.2, 0.28); lying(b, 'cyl8', '#2a2a2e', q.x, top + 0.3, q.z, 0.05, 0.2, ry + Math.PI / 2); }
  { const t = loc(s.x, s.z, ry, -0.3, -0.2); b.add('cyl16', '#c8b898', t.x, top + 0.26, t.z, 0.22, 0.3, 0.22); for (let k = 0; k < 6; k++) b.add('box', '#c8b898', t.x + Math.cos(k) * 0.1, top + 0.56, t.z + Math.sin(k) * 0.1, 0.04, 0.04, 0.04); }
  for (const p of pts.slice(1)) for (let k = 0; k < 3; k++) { const [x, z] = inHex(rng, 0.4); boat(b, p.x + x, top, p.z + z, rng() * 6, 0.9, { hull: BLUE, inner: WHITE }); }
  local(b, s.x + 0.1, top + 0.26, s.z, rng);
}
function buildBerberVillage(b, pts, rng, ctx) {
  // Bergdorf am Hang: gestufte Lehmhäuser, Terrassenfelder, Moschee mit quadratischem Minarett
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  for (let k = 0; k < 7; k++) { const q = loc(m.x, m.z, ry, -0.45 + (k % 4) * 0.3, -0.15 + Math.floor(k / 4) * 0.3); riad(b, ctx, q.x, q.z, ry, rng, 1.1); }
  { const q = loc(m.x, m.z, ry, 0.5, 0.3), y = footing(b, ctx, q.x, q.z, 0.16, 0.16, ry, EARTH[3]); b.add('box', EARTH[1], q.x, y, q.z, 0.14, 0.6, 0.14, ry); b.add('box', ZELLIGE[0], q.x, y + 0.5, q.z, 0.145, 0.04, 0.145, ry); b.add('box', EARTH[2], q.x, y + 0.6, q.z, 0.08, 0.1, 0.08, ry); b.add('sphere', '#d8b25a', q.x, y + 0.72, q.z, 0.04); }
  for (const p of [pts[0], pts[2]]) for (let r = 0; r < 3; r++) { const q = loc(p.x, p.z, ry, 0, -0.3 + r * 0.2); b.add('box', '#7a9a44', q.x, gh(ctx, q.x, q.z) - 0.01, q.z, 0.5, 0.03, 0.14, ry); }
  for (let k = 0; k < 3; k++) { const q = loc(m.x, m.z, ry, -0.3 + k * 0.3, 0.5); local(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
  { const q = loc(m.x, m.z, ry, -0.5, 0.45); quad(b, q.x, gh(ctx, q.x, q.z), q.z, ry, 0.9, { body: '#7a6a5a', head: '#7a6a5a', leg: '#5a4a3a', tall: 0.12, len: 0.22, w: 0.09, h: 0.09, neck: 0.04, ears: '#5a4a3a' }); }
}
function buildPassRoad(b, pts, rng, ctx) {
  // Passstraße: Serpentinen den Hang hinauf, Kehre mit Mauer, alter Bus, Teestand am Pass
  const a = pts[0], e = pts[2], ry = axis(a, e), path = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, w = Math.sin(t * Math.PI * 4) * 0.35; path.push(loc(...Object.values(lerpP(a, e, t)), ry, 0, w)); }
  for (let i = 0; i < path.length - 1; i++) { const p = path[i], q = path[i + 1], len = Math.hypot(q.x - p.x, q.z - p.z), yy = (gh(ctx, p.x, p.z) + gh(ctx, q.x, q.z)) / 2; b.add('box', '#7a7068', (p.x + q.x) / 2, yy - 0.01, (p.z + q.z) / 2, len + 0.06, 0.03, 0.1, axis(p, q)); }
  for (let i = 1; i < path.length - 1; i += 3) wall(b, ctx, path[i].x - 0.05, path[i].z, path[i].x + 0.05, path[i].z + 0.05, EARTH[1], 0.05, 0.03);
  { const p = path[5], q = path[6], yy = gh(ctx, p.x, p.z); b.add('box', '#e0b040', p.x, yy + 0.02, p.z, 0.24, 0.1, 0.1, axis(p, q)); b.add('box', '#3a4a5a', p.x, yy + 0.08, p.z, 0.22, 0.03, 0.102, axis(p, q)); }
  { const p = path[path.length - 1], y = gh(ctx, p.x, p.z); b.add('box', '#8a6a4a', p.x + 0.15, y, p.z, 0.2, 0.08, 0.12); for (let k = 0; k < 3; k++) b.add('cyl8', '#c8c8c8', p.x + 0.1 + k * 0.05, y + 0.08, p.z, 0.03, 0.04, 0.03); local(b, p.x + 0.15, y, p.z + 0.12, rng); }
}

const LANDMARKS = [
  L('goattree', 'Ziegenbaum', TRI, 'argan', buildGoatTree),
  L('arganoil', 'Arganöl-Kooperative', LINE3, 'argan', buildArganOil),
  L('kasbah', 'Kasbah', RHOMB, 'palms', buildKasbah),
  L('gardenpool', 'Oasengarten', TRI, 'palms', buildGardenPool),
  L('rosefest', 'Rosenfest', TRI, 'roses', buildRoseFest),
  L('roseharvest', 'Rosenernte', LINE3, 'roses', buildRoseHarvest),
  L('tannery', 'Gerberei', TRI, 'medina', buildTannery),
  L('souk', 'Souk', LINE3, 'medina', buildSouk),
  L('bluefleet', 'Blaue Boote', LINE3, 'coast', buildBlueFleet),
  L('seafort', 'Hafenfestung', TRI, 'coast', buildSeaFort),
  L('berbervillage', 'Berberdorf', BENT, 'atlas', buildBerberVillage),
  L('passroad', 'Passstraße', LINE3, 'atlas', buildPassRoad),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'atlas') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniqueTeaTent(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', '#3a2a24', 0, y, 0, 0.7, 0.02, 0.5, 0.3);
  for (const [lx, lz] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2], [0, 0]]) { const p = loc(0, 0, 0.3, lx, lz); rod(b, '#6a4e3a', p.x, y, p.z, p.x, y + (lx === 0 ? 0.36 : 0.22), p.z, 0.02); }
  b.add('roof', '#4a3a34', 0, y + 0.22, 0, 0.72, 0.14, 0.54, 0.3 + Math.PI / 2);
  b.add('box', '#a03a3a', 0, y + 0.02, 0, 0.5, 0.01, 0.34, 0.3);
  b.add('cyl8', '#c8c8c8', 0, y + 0.03, 0, 0.06, 0.08, 0.06); b.add('cone8', '#c8c8c8', 0, y + 0.11, 0, 0.05, 0.04, 0.05);
  for (let k = 0; k < 3; k++) { const p = loc(0, 0, k * 2.1, 0.18, 0); local(b, p.x, y + 0.03, p.z, rng, 0.6); }
  argan(b, 0.45, gh(ctx, 0.45, -0.35), -0.35, 1, rng);
}
function uniqueCamel(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  quad(b, 0, y, 0, 0.5, 2.0, CAMEL);
  b.add('dome', '#b89060', 0, y + 0.54, 0, 0.22, 0.12, 0.22);
  b.add('box', '#a03a3a', 0, y + 0.5, 0, 0.3, 0.02, 0.24, 0.5);
  person(b, 0, y + 0.55, 0, rng, 0.8, { body: '#2a4a8a', hat: '#2a4a8a', hatShape: 'scarf', skin: '#a87a58' });
  palm(b, -0.4, gh(ctx, -0.4, 0.3), 0.3, 1, rng, { frond: '#4a7a34' });
}
function uniqueRoseArch(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  for (const k of [-1, 1]) { const p = loc(0, 0, 0.3, k * 0.25, 0); b.add('box', WHITE, p.x, y, p.z, 0.08, 0.4, 0.08, 0.3); }
  lying(b, 'torus', '#3e6a34', 0, y + 0.4, 0, 0.5, 0.08, 0.3 + Math.PI / 2);
  for (let k = 0; k < 12; k++) { const a = k / 11 * Math.PI, p = loc(0, 0, 0.3, Math.cos(a) * 0.25, 0); b.add('sphere', pick(rng, ROSE), p.x, y + 0.4 + Math.sin(a) * 0.25, p.z, 0.05); }
  for (let i = 0; i < 14; i++) { const [x, z] = inHex(rng, 0.62); if (Math.hypot(x, z) > 0.3) rose(b, x, gh(ctx, x, z), z, rng, 1.1); }
}
function uniqueZellige(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', OCHRE, 0, y, -0.1, 0.6, 0.5, 0.12, 0);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) b.add('box', ZELLIGE[(i + j) % 4], -0.2 + i * 0.08, y + 0.04 + j * 0.07, -0.039, 0.07, 0.06, 0.004);
  b.add('dome', OCHRE, 0, y + 0.42, -0.04, 0.3, 0.12, 0.04);
  b.add('box', ZELLIGE[0], 0, y, 0.08, 0.36, 0.1, 0.18);
  b.add('box', '#4ab0c8', 0, y + 0.101, 0.08, 0.3, 0.004, 0.14);
  rod(b, '#d8b25a', 0, y + 0.3, -0.03, 0, y + 0.26, 0.04, 0.012);
  lantern(b, 0.38, y + 0.5, 0.1, 1.2); rod(b, '#3a3a40', 0.38, y + 0.5, 0.1, 0.38, y + 0.56, 0.1, 0.006);
  local(b, 0.3, gh(ctx, 0.3, 0.35), 0.35, rng);
}
function uniqueFishGrill(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', '#8a8a86', 0, y, 0, 0.4, 0.14, 0.22, 0.2);
  b.add('box', '#2a2a2e', 0, y + 0.14, 0, 0.38, 0.01, 0.2, 0.2);
  for (let k = 0; k < 5; k++) { const p = loc(0, 0, 0.2, -0.14 + k * 0.07, 0); b.add('sphere', '#c8c8d0', p.x, y + 0.16, p.z, 0.04, 0.02, 0.14, 0.2); }
  steam(b, 0, y + 0.16, 0, rng, 3, 0.4, '#d8d8dc');
  local(b, 0, y, 0.25, rng);
  boat(b, -0.4, gh(ctx, -0.4, -0.3), -0.3, 1, 0.9, { hull: BLUE, inner: WHITE });
}
function uniqueGranary(b, rng, top, ctx) {
  // Agadir: befestigter Speicher mit vielen kleinen Kammertüren übereinander
  const y = footing(b, ctx, 0, 0, 0.6, 0.5, 0.3, EARTH[3]);
  b.add('box', EARTH[0], 0, y, 0, 0.6, 0.5, 0.5, 0.3);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) { const p = loc(0, 0, 0.3, -0.21 + k * 0.14, 0.252); b.add('box', '#5a3d2b', p.x, y + 0.06 + r * 0.14, p.z, 0.06, 0.08, 0.006, 0.3); }
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(0, 0, 0.3, lx * 0.28, lz * 0.23); b.add('cone4', EARTH[1], p.x, y + 0.5, p.z, 0.06, 0.09, 0.06, 0.3 + Math.PI / 4); }
  local(b, 0.3, gh(ctx, 0.3, 0.38), 0.38, rng);
}

const RIM = (b) => ({
  argan: (x, y, z, rng, s) => b.add('boulder', pick(rng, EARTH), x, y - 0.02, z, 0.05 * s, 0.03 * s, 0.05 * s),
  palms: (x, y, z, rng, s) => bush(b, x, y, z, 0.7 * s, rng, ['#5a8a3a']),
  roses: (x, y, z, rng, s) => rose(b, x, y, z, rng, s),
  medina: (x, y, z, rng, s) => { if (rng() < 0.5) b.add('cone8', pick(rng, ['#c8302a', '#e0b030']), x, y, z, 0.05 * s, 0.06 * s, 0.05 * s); },
  coast: (x, y, z, rng, s, g) => { if (g.s < 0.5) b.add('boulder', '#c8b898', x, y - 0.02, z, 0.08 * s, 0.05 * s, 0.08 * s); },
  atlas: (x, y, z, rng, s) => b.add('boulder', pick(rng, EARTH), x, y - 0.02, z, 0.1 * s, 0.07 * s, 0.1 * s, rng() * 6),
});
const withRim = withRimOf(RIM);

const moroccoAir = makeAmbient([
  { n: 80, W: 36, H: 1.4, size: 0.03, speed: [0.005, 0.02], sway: 1.0, opacity: 0.5, color: '#e8c090', flutter: 0.4, y0: 0.05 },
  { n: 30, W: 36, H: 1.4, size: 0.04, speed: [-0.01, 0.01], sway: 1.2, opacity: 0.8, color: '#f08aa8', flutter: 1.2, y0: 0.1 },
]);

export default {
  id: 'marokko',
  name: 'Marokko',
  blurb: 'Kasbahs, Souks, Hoher Atlas',
  badge: ['#fca5a5', '#b91c1c', '#7f1d1d'],
  glyph: 'lantern',
  ink: '#FFFFFF',
  background: '#d8c4b0',
  frontierColor: '#ffffff',
  slotColor: '#fff2e8',
  frameColor: '#a8705a',
  defaultType: 'argan',
  start: ['argan', 'palms', 'roses', 'medina', 'coast', 'atlas', 'argan'],
  waterType: 'coast',
  mountainType: 'atlas',
  relief: { low: '#a86a44', rock: '#b06a48', dark: '#7a4a34', snow: '#f8f4f0', wet: '#6a4a3a', flower: '#c87a7a', lush: '#7a8a44' },
  affinity: { argan: 'green', palms: 'green', roses: 'flower', coast: 'wet' },
  shore: '#d8c098',
  terrains: {
    argan: { surface: 'dirt', name: 'Arganhain', glyph: 'acacia', ink: '#F4FFE8', rough: 0.92, color: '#b8885a', side: '#8a5a3a', ui: '#6a8a3a', weight: 18, deco: decoArgan },
    palms: { surface: 'moss', name: 'Palmenhain', glyph: 'palm', ink: '#EEFFE8', rough: 0.9, color: '#7a8a44', side: '#6a4a32', ui: '#4a8a3a', weight: 18, deco: decoPalms },
    roses: { surface: 'grass', name: 'Rosental', glyph: 'flower', ink: '#FFF0F4', rough: 0.9, color: '#7a9044', side: '#6a4a32', ui: '#d04a70', weight: 16, deco: decoRoses },
    medina: { surface: 'dirt', name: 'Medina', glyph: 'lantern', ink: '#FFF4E8', rough: 0.88, color: '#c8a078', side: '#8a6040', ui: '#c8702a', weight: 17, deco: decoMedina },
    coast: { surface: 'sand', name: 'Atlantik', glyph: 'wave', ink: '#E0F6FF', rough: 0.1, color: SEA, side: '#2a4a5a', ui: '#2a6ab0', height: 0.14, weight: 16, deco: decoCoast },
    atlas: { surface: 'rock', name: 'Hoher Atlas', glyph: 'mountain', ink: '#FFF4F0', rough: 0.85, color: '#a86a48', side: '#6a4030', ui: '#a04a3a', weight: 12, deco: decoAtlas },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { argan: 'Arganwald', palms: 'Palmeraie', roses: 'Rosental', medina: 'Königsstadt', coast: 'Atlantikküste', atlas: 'Atlaskette' },
  uniqueBase: { color: '#b8885a', side: '#8a5a3a' },
  uniques: [
    { id: 'teatent', name: 'Berberzelt', likes: 'argan', mult: 2, build: uniqueTeaTent },
    { id: 'camel', name: 'Dromedar', likes: 'palms', mult: 2, build: uniqueCamel },
    { id: 'rosearch', name: 'Rosenbogen', likes: 'roses', mult: 2, build: uniqueRoseArch },
    { id: 'zellige', name: 'Zellige-Brunnen', likes: 'medina', mult: 3, build: uniqueZellige },
    { id: 'fishgrill', name: 'Fischgrill', likes: 'coast', mult: 2, build: uniqueFishGrill },
    { id: 'granary', name: 'Speicherburg', likes: 'atlas', mult: 2, build: uniqueGranary, pad: 0.55 },
  ].map(withRim),
  ambient: moroccoAir,
  water: { absorb: [7, 2.4, 2.0], deep: '#1a4a6a', mix: 0.32, gain: 0.4 },
  // Himmel/Licht: trockene, warme Luft, rosa Abendlicht
  sky: { top: '#3a7ac8', mid: '#a8c8e4', horizon: '#f4dcc4', fog: '#ecd8c4', sun: '#ffe0b8', fill: '#d8c8c0', rim: '#ffc8a0', clouds: '#ffffff' },
  surfaces: {
    '#ffcf6a': [0.5, 0, 1], '#ffd45e': [0.5, 0, 1], '#d8b25a': [0.3, 1, 0], '#c89a3a': [0.3, 1, 0], '#c87a3a': [0.3, 1, 0], '#b06a2a': [0.3, 1, 0], '#c8c8c8': [0.2, 1, 0],
    '#2a6a8a': [0.1, 0, 0], '#4ab0c8': [0.1, 0, 0], '#5ab8d8': [0.1, 0, 0], '#2a8a6a': [0.2, 0, 0], '#2a6ab0': [0.3, 0, 0],
  },
  en: {
    name: 'Morocco',
    blurb: 'Kasbahs, souks, High Atlas',
    terrains: { argan: 'Argan grove', palms: 'Palm grove', roses: 'Rose valley', medina: 'Medina', coast: 'Atlantic', atlas: 'High Atlas' },
    clusters: { argan: 'Argan forest', palms: 'Palmeraie', roses: 'Valley of roses', medina: 'Imperial city', coast: 'Atlantic coast', atlas: 'Atlas range' },
    supers: {
      goattree: 'Goat Tree', arganoil: 'Argan Cooperative', kasbah: 'Kasbah', gardenpool: 'Oasis Garden',
      rosefest: 'Rose Festival', roseharvest: 'Rose Harvest', tannery: 'Tannery', souk: 'Souk',
      bluefleet: 'Blue Boats', seafort: 'Sea Fortress', berbervillage: 'Berber Village', passroad: 'Mountain Pass',
    },
    uniques: { teatent: 'Berber Tent', camel: 'Dromedary', rosearch: 'Rose Arch', zellige: 'Zellige Fountain', fishgrill: 'Fish Grill', granary: 'Fortified Granary' },
  },
};
