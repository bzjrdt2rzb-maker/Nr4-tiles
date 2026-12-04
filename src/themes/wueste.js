// Land "Wüste & Oase": goldene Dünen, Palmenhaine, Lehmstädte mit Kuppeln und Minarett, türkise Quellseen,
// rote Tafelberge und karge Steppe mit Akazien. Kultur: Karawanen, Pyramiden, Basar, Palast, Wasserrad, Nomadenzelte.
import { pick, inHex, loc } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { rod, gh, footing, boulders, adaptiveRim, nearType, shade } from './kit.js';
import { makeAmbient } from './ambient.js';

const SAND = ['#dcb877', '#e3c287', '#d2ab68'], SAND_D = '#c29a5c';
const MUD = ['#c99a68', '#d0a576', '#bd8c5c', '#d6b088'], MUD_D = '#a87a4e';
const WHITE = '#efe6d6', DOME = ['#e9e0cf', '#3f8f9a', '#d8b25a'];
const TRUNK = '#8a6a48', TRUNK_D = '#6f5238';
const FROND = ['#5f8a3a', '#6d9a40', '#557d34', '#78a44a'];
const DATES = ['#9a4a2a', '#b8612f', '#7f3a22'];
const ROCK = ['#a5603e', '#b06c46', '#8f5236'], ROCK_D = '#7a4430';
const ACACIA = ['#6f7f3a', '#7d8a44', '#63733a'];
const SKIN = '#c99a72';
const ROBES = ['#efe6d6', '#2f4f8f', '#b8403a', '#3a3a3a', '#d9b25a', '#4f7a8a'];
const RUG = ['#a8322a', '#2f4f8f', '#d9a33a', '#6a2f5a', '#3f7a55'];
const LIT = '#ffcf6a';
const SPRING = '#3fa3a8';
const ROAD = '#d8c49a', ROAD_EDGE = '#bfa77a';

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

// Mensch in langem Gewand mit Turban oder Tuch
function person(b, x, y, z, rng, s = 1, color) {
  const c = color || pick(rng, ROBES), ry = rng() * 6;
  b.add('cone8', c, x, y, z, 0.15 * s, 0.2 * s, 0.13 * s);
  b.add('cyl16', c, x, y + 0.1 * s, z, 0.085 * s, 0.07 * s, 0.07 * s);
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.055 * s, 0); b.add('cyl6', c, l.x, y + 0.09 * s, l.z, 0.026 * s, 0.09 * s, 0.026 * s, 0, 0, k * 0.15); }
  b.add('sphere', SKIN, x, y + 0.225 * s, z, 0.058 * s);
  b.add('sphere', pick(rng, ['#efe6d6', '#2f4f8f', '#3a3a3a', '#b8403a']), x, y + 0.265 * s, z, 0.068 * s, 0.045 * s, 0.068 * s);
}

// Dattelpalme: gebogener, geschuppter Stamm, überhängende Wedel, Dattelbüschel
function palm(b, x, y, z, s, rng) {
  const ry = rng() * 6, bend = 0.12 + rng() * 0.15, h = (0.75 + rng() * 0.35) * s;
  let px = x, pz = z, py = y;
  const n = 6;
  for (let i = 1; i <= n; i++) {
    const t = i / n, off = bend * t * t * s;
    const q = loc(x, z, ry, off, 0), ny = y + h * t;
    rod(b, i % 2 ? TRUNK : TRUNK_D, px, py, pz, q.x, ny, q.z, (0.055 - t * 0.015) * s, 'cyl8');
    px = q.x; pz = q.z; py = ny;
  }
  const fr = 7 + Math.floor(rng() * 3);
  for (let k = 0; k < fr; k++) {
    const a = (k / fr) * Math.PI * 2 + rng() * 0.3, L = (0.34 + rng() * 0.1) * s;
    const m = { x: px + Math.cos(a) * L * 0.5, z: pz + Math.sin(a) * L * 0.5 };
    b.add('box', pick(rng, FROND), m.x, py + 0.02 * s, m.z, L, 0.008, 0.08 * s, -a, 0, -0.45 - rng() * 0.25);
    b.add('box', shade(pick(rng, FROND), 0.85), m.x, py + 0.015 * s, m.z, L * 0.95, 0.012, 0.012, -a, 0, -0.45);
  }
  b.add('sphere', TRUNK_D, px, py - 0.01, pz, 0.06 * s);
  if (rng() < 0.7) for (let k = 0; k < 3; k++) { const a = rng() * 6; b.add('sphere', pick(rng, DATES), px + Math.cos(a) * 0.05 * s, py - 0.06 * s, pz + Math.sin(a) * 0.05 * s, 0.05 * s, 0.07 * s, 0.05 * s); }
}

// Schirmakazie: dünner Stamm, Gabelung, flache weite Krone
function acacia(b, x, y, z, s, rng) {
  const ry = rng() * 6, t = loc(x, z, ry, 0.05 * s, 0);
  rod(b, '#5a4632', x, y, z, t.x, y + 0.3 * s, t.z, 0.035 * s);
  for (const k of [-1, 1]) {
    const e = loc(t.x, t.z, ry + k * 0.9, 0.16 * s, 0);
    rod(b, '#5a4632', t.x, y + 0.28 * s, t.z, e.x, y + 0.44 * s, e.z, 0.02 * s);
    b.add('puff', pick(rng, ACACIA), e.x, y + 0.44 * s, e.z, 0.34 * s, 0.07 * s, 0.3 * s, rng() * 6);
  }
  b.add('puff', pick(rng, ACACIA), t.x, y + 0.47 * s, t.z, 0.4 * s, 0.07 * s, 0.36 * s, ry);
}

function camel(b, rng, x, y, z, ry, s = 1, load = false) {
  const C = pick(rng, ['#c49a62', '#b88a52', '#d2ad78']);
  for (const [lx, lz] of [[-0.1, -0.04], [-0.1, 0.04], [0.1, -0.04], [0.1, 0.04]]) { const p = loc(x, z, ry, lx * s, lz * s); b.add('cyl6', shade(C, 0.85), p.x, y, p.z, 0.025 * s, 0.2 * s, 0.025 * s); }
  b.add('sphere', C, x, y + 0.24 * s, z, 0.32 * s, 0.13 * s, 0.13 * s, ry);
  { const p = loc(x, z, ry, -0.02 * s, 0); b.add('sphere', C, p.x, y + 0.31 * s, p.z, 0.13 * s, 0.11 * s, 0.1 * s, ry); }
  const n = loc(x, z, ry, 0.16 * s, 0), h = loc(x, z, ry, 0.24 * s, 0);
  rod(b, C, n.x, y + 0.26 * s, n.z, h.x, y + 0.4 * s, h.z, 0.04 * s);
  { const p = loc(x, z, ry, 0.27 * s, 0); b.add('box', C, p.x, y + 0.4 * s, p.z, 0.09 * s, 0.045 * s, 0.045 * s, ry); }
  if (load) { for (const k of [-1, 1]) { const p = loc(x, z, ry, -0.02 * s, k * 0.08 * s); b.add('box', pick(rng, RUG), p.x, y + 0.2 * s, p.z, 0.12 * s, 0.1 * s, 0.05 * s, ry); } b.add('box', pick(rng, RUG), x, y + 0.36 * s, z, 0.14 * s, 0.02 * s, 0.18 * s, ry); }
}

// Lehmhaus: abgerundeter Würfel, Brüstung auf dem Flachdach, kleine dunkle Fenster, Holzbalken-Enden, ab und zu Kuppel
function mudHouse(b, x, y, z, w, d, h, ry, rng, o = {}) {
  const C = o.color || pick(rng, MUD);
  b.add('box', shade(C, 0.85), x, y - 0.02, z, w + 0.02, 0.04, d + 0.02, ry);
  b.add('box', C, x, y, z, w, h, d, ry);
  b.add('box', shade(C, 1.05), x, y + h, z, w + 0.012, 0.035, d + 0.012, ry);
  b.add('box', shade(C, 0.9), x, y + h + 0.004, z, w - 0.05, 0.03, d - 0.05, ry);
  const floors = Math.max(1, Math.round(h / 0.18));
  for (let f = 0; f < floors; f++) {
    const yy = y + (h * (f + 0.55)) / floors;
    const nw = Math.max(1, Math.round(w / 0.14));
    for (let i = 0; i < nw; i++) {
      if (rng() < 0.3) continue;
      const p = loc(x, z, ry, -w / 2 + ((i + 0.5) * w) / nw, d / 2 + 0.003);
      b.add('box', rng() < 0.3 ? LIT : '#3a2a20', p.x, yy, p.z, 0.04, 0.06, 0.006, ry);
    }
  }
  // Holzbalken-Enden unter dem Dach
  for (let i = 0; i < 4; i++) { const p = loc(x, z, ry, -w / 2 + 0.05 + i * (w - 0.1) / 3, d / 2 + 0.01); b.add('box', TRUNK_D, p.x, y + h - 0.04, p.z, 0.015, 0.015, 0.03, ry); }
  const door = loc(x, z, ry, w * 0.2, d / 2 + 0.004);
  b.add('box', o.door || pick(rng, ['#3f6f8a', '#7a4a2a', '#2f5f6a']), door.x, y, door.z, 0.06, 0.11, 0.008, ry);
  b.add('dome', o.door || '#5a3d2b', door.x, y + 0.11, door.z, 0.06, 0.03, 0.01, ry);
  if (o.dome ?? rng() < 0.25) b.add('dome', pick(rng, DOME), x, y + h + 0.03, z, Math.min(w, d) * 0.7, Math.min(w, d) * 0.4, Math.min(w, d) * 0.7);
  else if (rng() < 0.4) {
    // Dachterrasse: Teppich und Sonnensegel
    const p = loc(x, z, ry, -w * 0.15, 0);
    b.add('box', pick(rng, RUG), p.x, y + h + 0.02, p.z, w * 0.4, 0.006, d * 0.4, ry);
    if (rng() < 0.5) { for (const k of [-1, 1]) { const q = loc(p.x, p.z, ry, k * w * 0.18, 0); b.add('cyl6', TRUNK_D, q.x, y + h, q.z, 0.01, 0.12, 0.01); } b.add('box', pick(rng, ['#efe6d6', '#c8402c', '#2f4f8f']), p.x, y + h + 0.12, p.z, w * 0.45, 0.006, d * 0.4, ry, 0, 0.1); }
  }
}

// Minarett: schlanker Turm mit Galerie, Laterne, Kuppel und Halbmond
function minaret(b, x, y, z, s = 1) {
  b.add('box', MUD_D, x, y, z, 0.16 * s, 0.08 * s, 0.16 * s, Math.PI / 4);
  b.add('cyl8', WHITE, x, y + 0.08 * s, z, 0.12 * s, 0.6 * s, 0.12 * s);
  for (let k = 0; k < 3; k++) b.add('cyl8', '#d9cdb8', x, y + (0.25 + k * 0.15) * s, z, 0.125 * s, 0.015 * s, 0.125 * s);
  b.add('cyl8', '#d9cdb8', x, y + 0.68 * s, z, 0.18 * s, 0.03 * s, 0.18 * s);
  b.add('cyl8', WHITE, x, y + 0.71 * s, z, 0.09 * s, 0.14 * s, 0.09 * s);
  b.add('box', '#3a2a20', x, y + 0.76 * s, z, 0.095 * s, 0.05 * s, 0.03 * s);
  b.add('dome', '#3f8f9a', x, y + 0.85 * s, z, 0.1 * s, 0.09 * s, 0.1 * s);
  rod(b, '#d8b25a', x, y + 0.93 * s, z, x, y + 1.0 * s, z, 0.008 * s);
  b.add('torus', '#d8b25a', x, y + 1.0 * s, z, 0.06 * s, 0.6 * s, 0.06 * s, 0, Math.PI / 2);
}

// Nomadenzelt: dunkler Wollstoff über Stangen, offene Front mit Teppich
function tent(b, x, y, z, w, d, ry, rng) {
  const C = pick(rng, ['#3a2e26', '#4a3a2e', '#5a4636', '#e3d8c2']);
  b.add('roof', C, x, y, z, w, 0.22, d, ry);
  for (const k of [-1, 1]) { const p = loc(x, z, ry, 0, k * d / 2); b.add('cyl6', TRUNK_D, p.x, y, p.z, 0.012, 0.26, 0.012); }
  const f = loc(x, z, ry, w * 0.55, 0);
  b.add('box', pick(rng, RUG), f.x, y + 0.003, f.z, 0.2, 0.006, d * 0.7, ry);
  b.add('box', shade(C, 1.2), loc(x, z, ry, w * 0.45, 0).x, y + 0.17, loc(x, z, ry, w * 0.45, 0).z, 0.2, 0.01, d * 0.9, ry, 0, -0.4);
}

// Lagerfeuer mit Steinring
function campfire(b, x, y, z, rng) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; b.add('boulder', '#7d6a58', x + Math.cos(a) * 0.07, y, z + Math.sin(a) * 0.07, 0.04, 0.03, 0.04, rng() * 6); }
  b.add('cone6', '#ff9a3a', x, y, z, 0.07, 0.1, 0.07);
  b.add('cone6', '#ffd45e', x, y, z, 0.04, 0.07, 0.04);
}

// Düne: lang gezogener Sandrücken mit scharfem Kamm und Rippeln
function dune(b, x, y, z, L, H, ry, rng) {
  b.add('dome', pick(rng, SAND), x, y - 0.02, z, L, H, L * 0.5, ry);
  const k = loc(x, z, ry + Math.PI / 2, L * 0.08, 0);
  b.add('dome', SAND_D, k.x, y - 0.02, k.z, L * 0.75, H * 0.96, L * 0.34, ry);
  for (const sx of [-1, 1]) { const h = loc(x, z, ry, sx * L * 0.42, L * 0.12); b.add('dome', pick(rng, SAND), h.x, y - 0.02, h.z, L * 0.36, H * 0.55, L * 0.22, ry - sx * 0.5); }
  for (let i = 0; i < 4; i++) { const p = loc(x, z, ry + Math.PI / 2, -L * 0.24 - i * 0.05, 0); b.add('box', shade(SAND[0], 0.92), p.x, y + 0.004, p.z, L * (0.6 - i * 0.1), 0.004, 0.012, ry); }
}

// ---------- Deko pro Feldart ----------
function decoDune(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.8 * c.grow;
  const wind = 0.6;   // alle Dünen in einer Windrichtung
  const n = c.level === 6 ? 3 : count(c, 2.4);
  for (const [x, z] of spreadIn(c, n, 0.42)) dune(b, x, top, z, (0.55 + rng() * 0.25) * g, (0.2 + rng() * 0.12) * g, wind + (rng() - 0.5) * 0.3, rng);
  if (c.frac >= 0.5 && rng() < 0.35) { const [x, z] = c.pt(); b.add('boulder', pick(rng, ROCK), x, top, z, 0.12, 0.07, 0.1, rng() * 6); }
  if (rng() < 0.12) { const [x, z] = c.pt(); b.add('box', '#efe6d6', x, top + 0.01, z, 0.08, 0.02, 0.03, rng() * 6); }   // Gebeine im Sand
  if (c.level === 6 || (c.frac >= 0.5 && rng() < 0.3)) {
    // kleine Karawane auf dem Kamm
    const [x, z] = c.pt(), ry = rng() * 6;
    for (let i = 0; i < 3; i++) { const p = loc(x, z, ry, i * 0.22 - 0.22, 0); camel(b, rng, p.x, top, p.z, ry, 0.6, i > 0); }
    { const p = loc(x, z, ry, 0.38, 0); person(b, p.x, top, p.z, rng, 0.6, '#2f4f8f'); }
  }
}

function decoOasis(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.4 * c.grow;
  const n = c.level === 6 ? 7 : count(c, c.level >= 3 ? 6 : 5);
  for (const [x, z] of spreadIn(c, n, 0.26)) palm(b, x, top, z, (0.75 + rng() * 0.3) * g, rng);
  // Unterwuchs: Gräser, Gartenbeete mit Bewässerungsgräben
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, ['#6f8a3e', '#7f9a46', '#5f7a36']), x, top, z, 0.16, 0.06, 0.14, rng() * 6); }
  if (c.frac >= 0.5 && rng() < 0.6) {
    const [x, z] = c.pt(), ry = rng() * 6;
    b.add('box', '#7a5a3a', x, top - 0.003, z, 0.36, 0.012, 0.24, ry);
    for (let r = -1; r <= 1; r++) { const p = loc(x, z, ry, 0, r * 0.08); for (let i = 0; i < 5; i++) { const q = loc(p.x, p.z, ry, -0.14 + i * 0.07, 0); b.add('puff', pick(rng, ['#5f8a3a', '#7aa04a']), q.x, top + 0.008, q.z, 0.05, 0.04, 0.05); } }
    const ch = loc(x, z, ry, 0, 0.15);
    b.add('box', SPRING, ch.x, top + 0.004, ch.z, 0.36, 0.006, 0.03, ry);
  }
  if (c.level === 6) { const [x, z] = c.pt(); camel(b, rng, x, top, z, rng() * 6, 0.65); }
}

// Lehmstadt: Gassen zu benachbarten Städten, Häuser dicht an den Gassen
function decoTown(b, c) {
  const { rng, top } = c;
  const own = c.idxs;
  let hx = 0, hz = 0;
  if (c.frac < 1) {
    for (const i of own) { const a = edgeAngle(i); hx += Math.cos(a); hz += Math.sin(a); }
    const l = Math.hypot(hx, hz) || 1;
    hx = (hx / l) * 0.42; hz = (hz / l) * 0.42;
  }
  const need = c.frac >= 1 ? 2 : 1;
  let exits = own.filter((i) => c.nbSides[i] === 'town');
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
  const facing = (x, z) => {
    let best = null, bd = 9;
    for (const r of roads) { const d = segDist(x, z, ...r); if (d < bd) { bd = d; best = r; } }
    if (!best) return rng() * 6;
    const along = Math.atan2(best[3] - best[1], best[2] - best[0]);
    const cross = (best[2] - best[0]) * (z - best[1]) - (best[3] - best[1]) * (x - best[0]);
    return -along + (cross > 0 ? Math.PI : 0);
  };
  if (c.level === 6) {
    // Moschee mit Minarett am Platz
    const ry = facing(0.28, 0.22);
    mudHouse(b, 0.28, top, 0.22, 0.32, 0.28, 0.2, ry, rng, { color: WHITE, dome: true });
    const m = loc(0.28, 0.22, ry, 0.2, -0.1);
    minaret(b, m.x, top, m.z, 0.85);
  }
  const g = c.grow;
  const n = c.level === 6 ? 4 : count(c, 3.5 + rng() * 1.5 + g);
  const pts = spreadIn(c, n, 0.27 + 0.14 * g, (x, z) => {
    const d = nearRoad(x, z);
    return d > rw / 2 + 0.13 + 0.1 * g && d < 0.48 + 0.1 * g && (c.level !== 6 || Math.hypot(x - 0.28, z - 0.22) > 0.4);
  });
  for (const [x, z] of pts) {
    const w = (0.22 + rng() * 0.08) * (1 + 0.6 * g);
    const h = (0.16 + rng() * 0.08) * (1 + 3 * g * g * (0.55 + rng() * 0.45));
    mudHouse(b, x, top, z, w, (0.2 + rng() * 0.06) * (1 + 0.5 * g), h, facing(x, z), rng);
  }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); if (nearRoad(x, z) > 0.18) palm(b, x, top, z, 0.6, rng); }
  if (rng() < 0.5) { const [x, z] = c.pt(); if (nearRoad(x, z) < 0.15) { camel(b, rng, x, top, z, rng() * 6, 0.55, true); } }
}

function decoSpring(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    // Felukke mit Dreieckssegel
    const [x, z] = c.pt(), ry = rng() * 6;
    b.add('box', '#7a5a3a', x, top - 0.02, z, 0.12, 0.05, 0.44, ry);
    const m = loc(x, z, ry, 0, 0.04);
    rod(b, TRUNK_D, m.x, top, m.z, m.x, top + 0.5, m.z, 0.012);
    b.add('box', '#efe6d6', m.x, top + 0.25, m.z, 0.006, 0.45, 0.28, ry, 0.35);
    return;
  }
  // Schilf und Papyrus am Rand, Seerosen
  for (let i = 0; i < count(c, 3); i++) {
    const [x, z] = c.pt();
    if (rng() < 0.5) { for (let k = 0; k < 5; k++) { const ox = (rng() - 0.5) * 0.12, oz = (rng() - 0.5) * 0.12; rod(b, '#6f8a3e', x + ox, top - 0.02, z + oz, x + ox * 1.6, top + 0.2 + rng() * 0.08, z + oz * 1.6, 0.008); b.add('puff', '#7f9a46', x + ox * 1.6, top + 0.22 + rng() * 0.06, z + oz * 1.6, 0.06, 0.04, 0.06); } }
    else b.add('cyl16', '#4f7a35', x, top + 0.004, z, 0.08, 0.004, 0.08);
  }
}

// Tafelberge: das Relief ist das Gebirge (terrain.js). Hier Geröll, Schichtbänder, Kakteen, Palmen am grünen Fuß.
function decoMesa(b, c) {
  const { rng } = c;
  for (let i = 0; i < count(c, 7); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.s > 0.05) continue;
    const gr = nearType(c, x, z, ['oasis', 'spring']);
    if (g.e < 0.5 + 0.4 * gr && rng() < 0.2 + 0.6 * gr) palm(b, x, g.h - 0.02, z, 0.55 + rng() * 0.2, rng);
    else if (g.e < 0.7 && rng() < 0.3) acacia(b, x, g.h - 0.02, z, 0.6, rng);
    else { const s = 0.07 + rng() * 0.1; b.add('boulder', pick(rng, ROCK), x, g.h - 0.02, z, s, s * 0.65, s, rng() * 6); }
  }
  for (let i = 0; i < count(c, 3); i++) {
    const [x, z] = c.raw(), g = c.ground(x, z);
    if (g.e < 0.3 || g.s > 0.05) continue;
    // Kandelaber-Kaktus
    b.add('cyl8', '#5f7a3a', x, g.h - 0.02, z, 0.04, 0.24, 0.04);
    for (const k of [-1, 1]) { b.add('cyl8', '#5f7a3a', x + k * 0.04, g.h + 0.06, z, 0.025, 0.025, 0.025, 0, 0, Math.PI / 2); b.add('cyl8', '#5f7a3a', x + k * 0.055, g.h + 0.07, z, 0.025, 0.1, 0.025); }
  }
}

function decoSteppe(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.4 * c.grow;
  const n = c.level === 6 ? 3 : count(c, 2.2);
  for (const [x, z] of spreadIn(c, n, 0.45)) acacia(b, x, top, z, (0.75 + rng() * 0.25) * g, rng);
  for (let i = 0; i < count(c, 7); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, ['#a89a5a', '#9a8a4a', '#b5a668', '#8a8a4a']), x, top, z, 0.09, 0.05, 0.08, rng() * 6); }
  if (c.frac >= 0.5 && rng() < 0.5) {
    // Ziegenherde mit Hirte
    const [x, z] = c.pt();
    for (let i = 0; i < 4; i++) {
      const [ox, oz] = inHex(rng, 0.15), ry = rng() * 6, C = pick(rng, ['#3a3430', '#efe6d6', '#8a6a48']);
      b.add('box', C, x + ox, top + 0.05, z + oz, 0.11, 0.06, 0.05, ry);
      const h = loc(x + ox, z + oz, ry, 0.07, 0); b.add('box', C, h.x, top + 0.09, h.z, 0.04, 0.04, 0.03, ry);
      for (const k of [-1, 1]) { const l = loc(x + ox, z + oz, ry, k * 0.04, 0); b.add('cyl6', C, l.x, top, l.z, 0.012, 0.05, 0.012); }
    }
    person(b, x + 0.2, top, z, rng, 0.6);
  }
  if (c.level === 6) { const [x, z] = c.pt(), ry = rng() * 6; tent(b, x, top, z, 0.34, 0.3, ry, rng); campfire(b, loc(x, z, ry, 0.35, 0).x, top, loc(x, z, ry, 0.35, 0).z, rng); }
}

// Kanten-Deko: Palmen am Oasenrand, Akazien in der Steppe
const edgeDeco = {
  oasis(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.4) return;
    const t = (rng() - 0.5) * 0.5;
    const px = x + Math.cos(ang + Math.PI / 2) * t, pz = z + Math.sin(ang + Math.PI / 2) * t;
    const g = ctx.ground(px, pz);
    if (g.s > 0.05 || g.e > 0.05) return;
    palm(b, px, g.h, pz, ((big ? 0.95 : 0.75) + rng() * 0.2) * (1 + 0.3 * ctx.grow), rng);
  },
};

// ---------- Speziallandschaften ----------
const PATH = { color: '#cdb58a', det: [0, 0.4, 0.2, 0] };
const pathPads = (path, r, paint) => path.slice(1).map(([x, z], i) => ({ ax: path[i][0], az: path[i][1], bx: x, bz: z, r, fall: 0.05, flat: false, paint: paint.color, det: paint.det }));
function serpentine(from, to, n = 10, amp = 0.24) {
  const dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz), path = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * 0.85, w = Math.sin(t * Math.PI * 3) * amp * (1 - t); path.push([from.x + dx * t - (dz / L) * w, from.z + dz * t + (dx / L) * w]); }
  return path;
}

// --- Dünen ---
function buildCaravan(b, pts, rng, ctx) {
  // lange Karawane über die Dünen, Führer zu Fuß, Spuren im Sand
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.5, 0.6, (x, z) => Math.abs(loc(0, 0, -ry, x, z).z) > 0.3)) dune(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.8 + rng() * 0.3, 0.3 + rng() * 0.12, 0.6 + (rng() - 0.5) * 0.3, rng);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = a.x + (e.x - a.x) * (0.05 + t * 0.9), z = a.z + (e.z - a.z) * (0.05 + t * 0.9);
    const w = Math.sin(t * Math.PI * 2) * 0.12, q = loc(x, z, ry, 0, w), y = gh(ctx, q.x, q.z);
    camel(b, rng, q.x, y, q.z, ry + Math.cos(t * Math.PI * 2) * 0.3, 0.85, i % 3 !== 0);
    if (i % 3 === 0) person(b, q.x, y + 0.36, q.z, rng, 0.55, pick(rng, ['#2f4f8f', '#3a3a3a']));
    for (let k = 0; k < 3; k++) { const s = loc(q.x, q.z, ry, -0.18 - k * 0.06, (k % 2 ? 0.03 : -0.03)); b.add('cyl6', SAND_D, s.x, gh(ctx, s.x, s.z) + 0.002, s.z, 0.03, 0.004, 0.03); }
  }
  { const q = loc(a.x, a.z, ry, 0.0, 0.1); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.8, '#2f4f8f'); }
}

function buildPyramids(b, pts, rng, ctx) {
  // drei Pyramiden mit Sandsteinlagen, kleiner Tempel, Sphinx-artige Löwenfigur, Obelisk
  const ry = 0.35;
  const P = [[pts[0], 1.15], [pts[3], 0.85], [pts[1], 0.6]];
  for (const [p, s] of P) {
    const y = footing(b, ctx, p.x, p.z, s * 1.05, s * 1.05, ry, SAND_D);
    const L = 8;
    for (let k = 0; k < L; k++) { const f = 1 - k / L, w = s * 1.1 * f; b.add('box', k % 2 ? '#d9b97e' : '#cfae72', p.x, y + k * s * 0.09, p.z, w, s * 0.09, w, ry); }
    b.add('cone4', '#e8d3a0', p.x, y + L * s * 0.09, p.z, s * 0.2, s * 0.12, s * 0.2, ry + Math.PI / 4);
  }
  const t = pts[2], ty = footing(b, ctx, t.x, t.z, 0.6, 0.4, ry, SAND_D);
  b.add('box', '#d9b97e', t.x, ty, t.z, 0.6, 0.06, 0.4, ry);
  for (let i = 0; i < 5; i++) { const q = loc(t.x, t.z, ry, -0.24 + i * 0.12, 0.15); b.add('cyl8', '#e3c891', q.x, ty + 0.06, q.z, 0.05, 0.24, 0.05); }
  b.add('box', '#cfae72', t.x, ty + 0.3, t.z, 0.62, 0.05, 0.4, ry);
  // Löwenfigur
  { const q = loc(t.x, t.z, ry, 0, 0.55), qy = gh(ctx, q.x, q.z); b.add('box', '#d2b077', q.x, qy, q.z, 0.18, 0.1, 0.36, ry); b.add('box', '#d2b077', loc(q.x, q.z, ry, 0, 0.18).x, qy + 0.1, loc(q.x, q.z, ry, 0, 0.18).z, 0.12, 0.14, 0.12, ry); b.add('box', '#2f4f8f', loc(q.x, q.z, ry, 0, 0.18).x, qy + 0.2, loc(q.x, q.z, ry, 0, 0.18).z, 0.15, 0.05, 0.1, ry); }
  // Obelisk
  { const q = loc(t.x, t.z, ry, 0.4, 0.4), qy = gh(ctx, q.x, q.z); b.add('box', '#c99a68', q.x, qy, q.z, 0.08, 0.6, 0.08, ry); b.add('cone4', '#d8b25a', q.x, qy + 0.6, q.z, 0.11, 0.07, 0.11, ry + Math.PI / 4); }
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.4); camel(b, rng, t.x + x, gh(ctx, t.x + x, t.z + z), t.z + z, rng() * 6, 0.6, rng() < 0.5); }
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.4); person(b, t.x + x, gh(ctx, t.x + x, t.z + z), t.z + z, rng, 0.6); }
}

// --- Oase ---
function oasisPool(pts) { const m = pts[0], n = pts[1]; return { x: (m.x * 2 + n.x) / 3, z: (m.z * 2 + n.z) / 3, r: 0.62 }; }
function buildOasisSpring(b, pts, rng, ctx) {
  // klare Quelle mit Palmen ringsum, Ziehbrunnen, Händlerzelte, trinkende Kamele
  const o = oasisPool(pts), y = gh(ctx, o.x, o.z);
  b.add('cyl16', '#b89a6a', o.x, y - 0.02, o.z, o.r * 2 + 0.16, 0.03, o.r * 1.7 + 0.16);
  b.add('cyl16', '#6f8a3e', o.x, y - 0.01, o.z, o.r * 2 + 0.06, 0.02, o.r * 1.7 + 0.06);
  b.add('cyl16', SPRING, o.x, y + 0.012, o.z, o.r * 2, 0.006, o.r * 1.7);
  b.add('cyl16', '#2f8a90', o.x, y + 0.014, o.z, o.r * 1.1, 0.004, o.r * 0.9);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.2, x = o.x + Math.cos(a) * (o.r + 0.15 + rng() * 0.1), z = o.z + Math.sin(a) * (o.r * 0.85 + 0.15 + rng() * 0.1);
    if (i % 2) palm(b, x, gh(ctx, x, z), z, 1.0 + rng() * 0.3, rng);
    else for (let k = 0; k < 4; k++) rod(b, '#6f8a3e', x + (rng() - 0.5) * 0.1, y, z + (rng() - 0.5) * 0.1, x + (rng() - 0.5) * 0.14, y + 0.2, z + (rng() - 0.5) * 0.14, 0.008);
  }
  for (let i = 0; i < 3; i++) { const a = 2.2 + i * 0.35, x = o.x + Math.cos(a) * (o.r + 0.02), z = o.z + Math.sin(a) * (o.r * 0.85 + 0.02); camel(b, rng, x, gh(ctx, x, z), z, -a + Math.PI, 0.7); }
  const t = pts[2], ty = gh(ctx, t.x, t.z);
  for (let i = 0; i < 3; i++) { const q = loc(t.x, t.z, i * 2.1, 0.28, 0); tent(b, q.x, gh(ctx, q.x, q.z), q.z, 0.3, 0.26, i * 2.1 + Math.PI, rng); }
  campfire(b, t.x, ty, t.z, rng);
  for (let i = 0; i < 3; i++) { const q = loc(t.x, t.z, i * 2.1 + 1, 0.16, 0); person(b, q.x, ty, q.z, rng, 0.6); }
}

function buildDateHarvest(b, pts, rng, ctx) {
  // Dattelgarten: Palmen in Reihen, Kletterer mit Seil, Körbe, Trockenplatz mit Datteln, Bewässerungskanäle
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  for (const p of pts) {
    for (let r = -1; r <= 1; r++) {
      for (let i = -1; i <= 1; i++) {
        const q = loc(p.x, p.z, ry, i * 0.32, r * 0.32), y = gh(ctx, q.x, q.z);
        palm(b, q.x, y, q.z, 1.05 + rng() * 0.2, rng);
        b.add('cyl16', '#7a5a3a', q.x, y - 0.003, q.z, 0.14, 0.01, 0.14);
      }
      const ch = loc(p.x, p.z, ry, 0, r * 0.32 + 0.16), cy = gh(ctx, ch.x, ch.z);
      b.add('box', SPRING, ch.x, cy + 0.004, ch.z, 1.0, 0.006, 0.03, ry);
    }
  }
  // Kletterer am Stamm
  { const q = loc(a.x, a.z, ry, 0, 0), y = gh(ctx, q.x, q.z); person(b, q.x + 0.05, y + 0.45, q.z, rng, 0.5, '#efe6d6'); }
  // Trockenplatz mit Datteln und Körben
  const m = mid(pts), my = gh(ctx, m.x, m.z);
  b.add('box', '#a8322a', m.x, my + 0.004, m.z, 0.5, 0.008, 0.3, ry);
  for (let i = 0; i < 30; i++) { const q = loc(m.x, m.z, ry, (rng() - 0.5) * 0.44, (rng() - 0.5) * 0.24); b.add('sphere', pick(rng, DATES), q.x, my + 0.015, q.z, 0.022, 0.015, 0.03, rng() * 6); }
  for (let i = 0; i < 4; i++) { const q = loc(m.x, m.z, ry, -0.3 + i * 0.2, 0.25); b.add('cyl16', '#b8945a', q.x, my, q.z, 0.09, 0.08, 0.09); b.add('cyl16', pick(rng, DATES), q.x, my + 0.07, q.z, 0.075, 0.015, 0.075); }
  for (let i = 0; i < 3; i++) { const q = loc(m.x, m.z, ry, -0.2 + i * 0.2, -0.24); person(b, q.x, my, q.z, rng, 0.65); }
}

// --- Lehmstadt ---
function buildBazaar(b, pts, rng, ctx) {
  // Basar: überdachte Gasse mit Stoffbahnen, Ständen voller Gewürze, Teppichen und Töpfen, Händler und Käufer
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 1.3, mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2;
  const P = (t, o) => loc(mx, mz, ry, t, o);
  for (let i = 0; i < 14; i++) { const q = P(-L / 2 + (i + 0.5) * L / 14, 0); b.add('box', ROAD, q.x, gh(ctx, q.x, q.z), q.z, L / 14 + 0.01, 0.012, 0.3, ry); }
  const SPICE = ['#c8402c', '#d9a33a', '#8a4a2a', '#e0c04a', '#5a7a3a', '#a85a2a'];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const t = -L / 2 + 0.25 + i * (L - 0.5) / 8, q = P(t, s * 0.38), y = gh(ctx, q.x, q.z);
      mudHouse(b, P(t, s * 0.62).x, gh(ctx, P(t, s * 0.62).x, P(t, s * 0.62).z), P(t, s * 0.62).z, 0.3, 0.24, 0.24 + rng() * 0.14, ry + (s > 0 ? Math.PI : 0), rng, { dome: false });
      b.add('box', '#7a5a3a', q.x, y, q.z, 0.24, 0.08, 0.14, ry);
      const kind = i % 3;
      if (kind === 0) for (let k = 0; k < 4; k++) { const r = loc(q.x, q.z, ry, -0.08 + k * 0.055, 0); b.add('cone8', pick(rng, SPICE), r.x, y + 0.08, r.z, 0.05, 0.05, 0.05); }
      else if (kind === 1) for (let k = 0; k < 3; k++) { const r = loc(q.x, q.z, ry, -0.07 + k * 0.07, s * 0.05); b.add('box', pick(rng, RUG), r.x, y + 0.02, r.z, 0.06, 0.16, 0.012, ry, 0.15 * s); }
      else for (let k = 0; k < 3; k++) { const r = loc(q.x, q.z, ry, -0.07 + k * 0.07, 0); b.add('sphere', pick(rng, ['#b8612f', '#3f8f9a', '#d8b25a']), r.x, y + 0.11, r.z, 0.05, 0.06, 0.05); }
      // Sonnensegel quer über die Gasse
      if (s > 0 && i % 2 === 0) { const r = P(t, 0); b.add('box', pick(rng, ['#efe6d6', '#c8402c', '#d9a33a', '#2f4f8f']), r.x, gh(ctx, r.x, r.z) + 0.34, r.z, 0.18, 0.006, 0.9, ry, 0.06); }
    }
  }
  for (let i = 0; i < 7; i++) { const q = P(-L / 2 + 0.3 + rng() * (L - 0.6), (rng() - 0.5) * 0.16); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
  { const q = P(L / 2 - 0.3, 0); camel(b, rng, q.x, gh(ctx, q.x, q.z), q.z, ry + Math.PI, 0.7, true); }
}

function buildPalace(b, pts, rng, ctx) {
  // Palast: weiße Mauern mit Zinnen, Ecktürme, große türkise Kuppel, Innenhof mit Wasserbecken und Palmen
  const ry = 0.3, gy = gh(ctx, 0, 0), R = 1.05;
  const wallPts = [];
  for (let k = 0; k < 4; k++) wallPts.push(loc(0, 0, ry + k * Math.PI / 2 + Math.PI / 4, R * 1.2, 0));
  for (let k = 0; k < 4; k++) {
    const p = wallPts[k], q = wallPts[(k + 1) % 4];
    const len = Math.hypot(q.x - p.x, q.z - p.z), ang = -Math.atan2(q.z - p.z, q.x - p.x);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, y = gh(ctx, x, z);
      if (k === 0 && (i === 2 || i === 3)) continue;
      b.add('box', '#e3d8c2', x, y - 0.05, z, len / n + 0.01, 0.34, 0.08, ang);
      for (const o of [-0.25, 0.25]) { const r = loc(x, z, ang, o * len / n, 0); b.add('box', '#e3d8c2', r.x, y + 0.29, r.z, 0.05, 0.05, 0.08, ang); }
    }
    // Eckturm
    const ty = gh(ctx, p.x, p.z);
    b.add('cyl8', '#e3d8c2', p.x, ty - 0.05, p.z, 0.22, 0.5, 0.22);
    b.add('dome', '#3f8f9a', p.x, ty + 0.45, p.z, 0.22, 0.14, 0.22);
  }
  // Tor
  { const p = wallPts[0], q = wallPts[1], x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, y = gh(ctx, x, z), ang = -Math.atan2(q.z - p.z, q.x - p.x);
    for (const k of [-1, 1]) { const r = loc(x, z, ang, k * 0.2, 0); b.add('box', '#e3d8c2', r.x, y - 0.05, r.z, 0.1, 0.5, 0.14, ang); }
    b.add('box', '#e3d8c2', x, y + 0.35, z, 0.5, 0.12, 0.14, ang); b.add('arch', '#3a2a20', x, y, z, 0.28, 0.34, 0.15, ang); }
  // Hauptbau mit Kuppel
  const hy = footing(b, ctx, 0, -0.2, 0.8, 0.5, ry, '#d9cdb8');
  b.add('box', WHITE, 0, hy, -0.2, 0.8, 0.36, 0.5, ry);
  for (let i = 0; i < 5; i++) { const q = loc(0, -0.2, ry, -0.32 + i * 0.16, 0.252); b.add('arch', '#3a5a6a', q.x, hy + 0.04, q.z, 0.09, 0.2, 0.01, ry); }
  b.add('cyl16', WHITE, 0, hy + 0.36, -0.2, 0.36, 0.1, 0.36);
  b.add('dome', '#3f8f9a', 0, hy + 0.46, -0.2, 0.36, 0.3, 0.36);
  rod(b, '#d8b25a', 0, hy + 0.76, -0.2, 0, hy + 0.86, -0.2, 0.01);
  for (const k of [-1, 1]) { const q = loc(0, -0.2, ry, k * 0.46, -0.2); minaret(b, q.x, gh(ctx, q.x, q.z), q.z, 1.05); }
  // Innenhof: Becken mit Springbrunnen, Palmen
  const cx = loc(0, 0, ry, 0, 0.45);
  b.add('box', '#3f8f9a', cx.x, gy + 0.01, cx.z, 0.7, 0.012, 0.22, ry);
  b.add('box', '#e3d8c2', cx.x, gy, cx.z, 0.78, 0.01, 0.3, ry);
  b.add('cyl8', '#e3d8c2', cx.x, gy, cx.z, 0.08, 0.1, 0.08);
  for (const k of [-1, 1]) for (const j of [-1, 1]) { const q = loc(cx.x, cx.z, ry, k * 0.5, j * 0.24); palm(b, q.x, gh(ctx, q.x, q.z), q.z, 0.85, rng); }
  for (let i = 0; i < 3; i++) { const q = loc(cx.x, cx.z, ry, -0.3 + i * 0.3, 0.2); person(b, q.x, gy, q.z, rng, 0.6); }
}

// --- Quellsee ---
function buildNoria(b, pts, rng) {
  // Wasserräder (Noria) heben Wasser in ein Aquädukt, das in die Gärten am Ufer führt
  const top = pts[0].top, a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  const W = [a, mid(pts)];
  for (const p of W) {
    const r = 0.36;
    lyingWheel(b, p.x, top + r - 0.12, p.z, r, ry + Math.PI / 2);
  }
  // Aquädukt aus Lehmbögen entlang der Achse
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t, q = loc(x, z, ry, 0, -0.32);
    b.add('box', MUD_D, q.x, top - 0.1, q.z, 0.08, 0.6, 0.1, ry);
    if (i < n - 1) { const q2 = loc(a.x + (e.x - a.x) * (t + 0.5 / (n - 1)), a.z + (e.z - a.z) * (t + 0.5 / (n - 1)), ry, 0, -0.32); b.add('box', pick(rng, MUD), q2.x, top + 0.42, q2.z, Math.hypot(e.x - a.x, e.z - a.z) / (n - 1) + 0.02, 0.08, 0.12, ry); b.add('box', SPRING, q2.x, top + 0.5, q2.z, Math.hypot(e.x - a.x, e.z - a.z) / (n - 1) + 0.02, 0.006, 0.06, ry); }
  }
  // Ufergarten auf dem letzten Feld
  b.add('cyl16', '#8a7a4a', e.x, top - 0.06, e.z, 1.1, 0.1, 0.95);
  b.add('cyl16', '#6f8a3e', e.x, top + 0.035, e.z, 1.0, 0.02, 0.86);
  for (const [x, z] of placeSpread(rng, 4, 0.3, 0.38)) palm(b, e.x + x, top + 0.05, e.z + z, 0.85, rng);
  for (let i = 0; i < 2; i++) person(b, e.x + (rng() - 0.5) * 0.3, top + 0.05, e.z + (rng() - 0.5) * 0.3, rng, 0.6);
}
function lyingWheel(b, x, y, z, r, ry) {
  // stehendes Rad: Felge, Speichen, Schöpfgefäße; Achse auf zwei Pfeilern
  b.add('torus', TRUNK, x, y, z, r * 2.2, 1.4, r * 2.2, ry + Math.PI / 2, 0, Math.PI / 2);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2, dx = Math.cos(a) * r, dy = Math.sin(a) * r;
    const p = loc(x, z, ry, dx, 0);
    rod(b, TRUNK_D, x, y, z, p.x, y + dy, p.z, 0.012);
    b.add('box', '#b8612f', p.x, y + dy, p.z, 0.05, 0.04, 0.06, ry);
  }
  for (const k of [-1, 1]) { const p = loc(x, z, ry + Math.PI / 2, k * 0.08, 0); b.add('box', MUD_D, p.x, y - r - 0.1, p.z, 0.06, r + 0.12, 0.08, ry); }
  b.add('cyl8', TRUNK_D, x, y - 0.1, z, 0.03, 0.2, 0.03, ry + Math.PI / 2, 0, Math.PI / 2);
}

function buildBathhouse(b, pts, rng) {
  // Badehaus auf Pfählen im See mit Kuppeldach, Stegen und Booten mit Dreieckssegel
  const top = pts[0].top, s = pts[0], ry = axis(pts[0], pts[1]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = loc(s.x, s.z, ry, -0.36 + i * 0.24, -0.36 + j * 0.24); b.add('cyl6', MUD_D, q.x, top - 0.12, q.z, 0.05, 0.2, 0.05); }
  b.add('box', '#d9cdb8', s.x, top + 0.08, s.z, 0.95, 0.04, 0.95, ry);
  b.add('box', WHITE, s.x, top + 0.12, s.z, 0.6, 0.28, 0.6, ry);
  for (let k = 0; k < 4; k++) { const q = loc(s.x, s.z, ry + k * Math.PI / 2, 0, 0.302); b.add('arch', '#3a5a6a', q.x, top + 0.14, q.z, 0.16, 0.2, 0.01, ry + k * Math.PI / 2); }
  b.add('cyl16', WHITE, s.x, top + 0.4, s.z, 0.4, 0.06, 0.4);
  b.add('dome', '#3f8f9a', s.x, top + 0.46, s.z, 0.4, 0.3, 0.4);
  for (const k of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const q = loc(s.x, s.z, ry, k[0] * 0.3, k[1] * 0.3); b.add('cyl8', WHITE, q.x, top + 0.12, q.z, 0.06, 0.36, 0.06); b.add('dome', '#d8b25a', q.x, top + 0.48, q.z, 0.06, 0.05, 0.06); }
  // Steg zum dritten Feld
  const u = pts[2], ang = axis(s, u);
  for (let i = 1; i < 8; i++) { const f = i / 7, x = s.x + (u.x - s.x) * f, z = s.z + (u.z - s.z) * f; b.add('box', '#8a6a48', x, top + 0.06, z, 0.16, 0.025, 0.16, ang); b.add('cyl6', TRUNK_D, x, top - 0.1, z, 0.02, 0.16, 0.02); }
  for (let i = 0; i < 3; i++) {
    const p = pts[1], [x, z] = inHex(rng, 0.45), r2 = rng() * 6;
    b.add('box', '#7a5a3a', p.x + x, top - 0.02, p.z + z, 0.11, 0.05, 0.4, r2);
    const m = loc(p.x + x, p.z + z, r2, 0, 0.04);
    rod(b, TRUNK_D, m.x, top, m.z, m.x, top + 0.45, m.z, 0.01);
    b.add('box', '#efe6d6', m.x, top + 0.23, m.z, 0.006, 0.4, 0.25, r2, 0.35);
  }
  for (let i = 0; i < 2; i++) { const q = loc(s.x, s.z, ry, -0.35 + i * 0.7, 0.4); person(b, q.x, top + 0.1, q.z, rng, 0.6); }
}

// --- Tafelberge ---
function buildCliffCity(b, pts, rng, ctx) {
  // Felsenstadt: in den Sandstein gehauene Fassaden mit Säulen, Treppen, Höhlenwohnungen
  const o = pts[0], other = pts[1], ry = axis(o, other);
  const y = footing(b, ctx, o.x, o.z, 0.7, 0.3, ry, ROCK_D);
  // Felswand hinter der Fassade
  { const q = loc(o.x, o.z, ry, -0.25, 0); b.add('boulder', ROCK[0], q.x, y - 0.1, q.z, 0.5, 1.1, 1.1, ry); }
  const fx = loc(o.x, o.z, ry, 0.02, 0);
  b.add('box', '#c47a52', fx.x, y, fx.z, 0.08, 0.86, 0.8, ry);
  for (let i = 0; i < 6; i++) { const q = loc(fx.x, fx.z, ry, 0.05, -0.3 + i * 0.12); b.add('cyl8', '#d38a5e', q.x, y, q.z, 0.06, 0.4, 0.06); }
  { const q = loc(fx.x, fx.z, ry, 0.06, 0); b.add('box', '#d38a5e', q.x, y + 0.4, q.z, 0.06, 0.06, 0.8, ry); b.add('roof', '#d38a5e', q.x, y + 0.46, q.z, 0.06, 0.12, 0.78, ry + Math.PI / 2); b.add('cyl8', '#d38a5e', q.x, y + 0.6, q.z, 0.14, 0.18, 0.14); b.add('cone8', '#d38a5e', q.x, y + 0.78, q.z, 0.18, 0.08, 0.18); b.add('box', '#3a2a20', q.x, y, q.z, 0.02, 0.26, 0.16, ry); }
  // Höhlenwohnungen in den anderen Feldern
  for (const p of pts.slice(1)) {
    for (let i = 0; i < 4; i++) {
      const [x, z] = inHex(rng, 0.5), X = p.x + x, Z = p.z + z, g = ctx.ground(X, Z);
      b.add('arch', '#3a2a20', X, g.h - 0.02, Z, 0.12, 0.14, 0.04, rng() * 6);
      b.add('box', '#c47a52', X, g.h - 0.04, Z, 0.16, 0.03, 0.12, rng() * 6);
    }
    boulders(b, ctx, rng, p.x, p.z, 0.6, 5, ROCK, 0.18);
  }
  const path = serpentine(other, o);
  for (let i = 2; i < path.length - 1; i += 3) { person(b, path[i][0], gh(ctx, path[i][0], path[i][1]), path[i][1], rng, 0.6); }
  { const q = path[1]; camel(b, rng, q[0], gh(ctx, q[0], q[1]), q[1], ry, 0.7, true); }
}

function buildRockArch(b, pts, rng, ctx) {
  // Felsenbogen und Hoodoos: geschichtete Sandsteinsäulen, ein großer Naturbogen, Aussichtspunkt mit Wanderern
  const m = mid(pts), ry = axis(pts[0], pts[pts.length - 1]);
  const y = gh(ctx, m.x, m.z);
  // Bogen aus zwei Pfeilern und einem gebogenen Rücken aus Stücken
  const span = 0.9, H = 0.95;
  for (const k of [-1, 1]) { const p = loc(m.x, m.z, ry, k * span / 2, 0), py = gh(ctx, p.x, p.z); for (let j = 0; j < 5; j++) b.add('boulder', j % 2 ? ROCK[0] : ROCK[1], p.x, py - 0.05 + j * H / 5, p.z, 0.32 - j * 0.02, H / 5 + 0.06, 0.3, rng() * 0.4 + ry); }
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, a = Math.PI * t, p = loc(m.x, m.z, ry, -Math.cos(a) * span / 2, 0);
    b.add('boulder', i % 2 ? ROCK[0] : ROCK[2], p.x, y + H - 0.1 + Math.sin(a) * 0.22, p.z, 0.2, 0.16, 0.26, ry + rng() * 0.3);
  }
  // Hoodoos auf den Nachbarfeldern
  for (const p of [pts[0], pts[pts.length - 1]]) {
    for (const [x, z] of placeSpread(rng, 4, 0.3, 0.55)) {
      const X = p.x + x, Z = p.z + z, g = ctx.ground(X, Z), h = 0.3 + rng() * 0.4;
      for (let j = 0; j < 4; j++) b.add('cyl8', j % 2 ? ROCK[1] : '#c88a5e', X, g.h - 0.02 + j * h / 4, Z, 0.12 - j * 0.015, h / 4 + 0.01, 0.12 - j * 0.015);
      b.add('boulder', ROCK_D, X, g.h + h, Z, 0.14, 0.07, 0.13, rng() * 6);
    }
  }
  for (let i = 0; i < 3; i++) { const q = loc(m.x, m.z, ry, (i - 1) * 0.15, 0.45); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.6, pick(rng, ['#c8402c', '#2f4f8f', '#d9a33a'])); }
}

// --- Steppe ---
function buildNomadCamp(b, pts, rng, ctx) {
  // Nomadenlager: Zelte im Kreis, großes Feuer, Teppiche, Kamele angebunden, Brunnen
  const m = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, z: (pts[0].z + pts[1].z + pts[2].z) / 3 }, my = gh(ctx, m.x, m.z);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, x = m.x + Math.cos(a) * 0.75, z = m.z + Math.sin(a) * 0.65; tent(b, x, gh(ctx, x, z), z, 0.36, 0.32, -a + Math.PI, rng); }
  campfire(b, m.x, my, m.z, rng);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; const x = m.x + Math.cos(a) * 0.3, z = m.z + Math.sin(a) * 0.26; b.add('box', pick(rng, RUG), x, my + 0.003, z, 0.18, 0.006, 0.12, -a); person(b, x, my, z, rng, 0.6); }
  // Kamele am Pflock
  for (const p of pts) { const [x, z] = inHex(rng, 0.3), X = p.x * 1.35 + x, Z = p.z * 1.35 + z; camel(b, rng, X, gh(ctx, X, Z), Z, rng() * 6, 0.75, rng() < 0.4); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 1, 0.3, 0.5, (x, z) => Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.95)) acacia(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.9, rng);
}

function buildCaravanserai(b, pts, rng, ctx) {
  // Karawanserei: viereckiger Hof mit Arkaden, Tor, Brunnen in der Mitte, Kamele und Händler
  const m = mid(pts), ry = axis(pts[0], pts[pts.length - 1]), y = footing(b, ctx, m.x, m.z, 1.0, 1.0, ry, MUD_D);
  const S = 0.5;
  for (let k = 0; k < 4; k++) {
    const r2 = ry + k * Math.PI / 2, c = loc(m.x, m.z, r2, 0, S);
    b.add('box', pick(rng, MUD), c.x, y, c.z, 1.0, 0.32, 0.14, r2);
    for (let i = 0; i < 5; i++) { const q = loc(m.x, m.z, r2, -0.4 + i * 0.2, S - 0.072); if (k === 0 && i === 2) continue; b.add('arch', '#5a3d2b', q.x, y, q.z, 0.12, 0.2, 0.01, r2); }
    const cr = loc(m.x, m.z, r2, S, S); b.add('cyl8', MUD_D, cr.x, y, cr.z, 0.2, 0.42, 0.2); b.add('box', MUD[0], cr.x, y + 0.42, cr.z, 0.22, 0.04, 0.22, r2);
  }
  { const g = loc(m.x, m.z, ry, 0, S + 0.02); b.add('box', MUD[2], g.x, y, g.z, 0.36, 0.48, 0.2, ry); b.add('arch', '#3a2a20', loc(g.x, g.z, ry, 0, 0.101).x, y, loc(g.x, g.z, ry, 0, 0.101).z, 0.18, 0.3, 0.01, ry); }
  b.add('box', ROAD, m.x, y, m.z, 0.86, 0.01, 0.86, ry);
  b.add('cyl16', '#b89a6a', m.x, y, m.z, 0.22, 0.12, 0.22); b.add('cyl16', SPRING, m.x, y + 0.121, m.z, 0.16, 0.004, 0.16);
  for (const k of [-1, 1]) { const q = loc(m.x, m.z, ry, k * 0.1, 0); b.add('cyl6', TRUNK_D, q.x, y + 0.12, q.z, 0.012, 0.18, 0.012); } rod(b, TRUNK_D, loc(m.x, m.z, ry, -0.1, 0).x, y + 0.3, loc(m.x, m.z, ry, -0.1, 0).z, loc(m.x, m.z, ry, 0.1, 0).x, y + 0.3, loc(m.x, m.z, ry, 0.1, 0).z, 0.012);
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.25); camel(b, rng, m.x + x + 0.1, y, m.z + z, rng() * 6, 0.55, rng() < 0.5); }
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.3); person(b, m.x + x, y, m.z + z, rng, 0.55); }
  // Karawane draußen auf den Außenfeldern
  for (const p of [pts[0], pts[pts.length - 1]]) { for (let i = 0; i < 2; i++) { const q = loc(p.x, p.z, ry, (i - 0.5) * 0.3, 0.2); camel(b, rng, q.x, gh(ctx, q.x, q.z), q.z, ry, 0.75, true); } acacia(b, p.x, gh(ctx, p.x, p.z - 0.3), p.z - 0.3, 0.85, rng); }
}

// ---------- Speziallandschaften: Bauplan ----------
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });
const LANDMARKS = [
  L('caravan', 'Karawane', LINE3, 'dune', buildCaravan),
  L('pyramids', 'Pyramiden', RHOMB, 'dune', buildPyramids),
  L('oasisspring', 'Oasenquelle', TRI, 'oasis', buildOasisSpring),
  L('dateharvest', 'Dattelernte', LINE3, 'oasis', buildDateHarvest),
  L('bazaar', 'Basar', LINE3, 'town', buildBazaar),
  L('palace', 'Palast', RHOMB, 'town', buildPalace),
  L('noria', 'Wasserräder', LINE3, 'spring', buildNoria),
  L('bathhouse', 'Badehaus im See', TRI, 'spring', buildBathhouse),
  L('cliffcity', 'Felsenstadt', TRI, 'mesa', buildCliffCity),
  L('rockarch', 'Felsenbogen', LINE3, 'mesa', buildRockArch),
  L('nomadcamp', 'Nomadenlager', TRI, 'steppe', buildNomadCamp),
  L('caravanserai', 'Karawanserei', BENT, 'steppe', buildCaravanserai),
];
const PADS = {
  cliffcity: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.48, e: 0.6, rel: 0.9, fall: 0.3 }, ...pathPads(serpentine(pts[1], pts[0]), 0.035, PATH)],
  rockarch: (pts) => [{ x: mid(pts).x, z: mid(pts).z, r: 0.5, e: 0.2, rel: 0.3, fall: 0.3 }],
  oasisspring: (pts) => { const o = oasisPool(pts); return [{ x: o.x, z: o.z, r: o.r + 0.2, e: 0, fall: 0.3 }]; },
};
for (const d of LANDMARKS) if (PADS[d.id]) d.pads = PADS[d.id];

// ---------- einzigartige Felder ----------
function uniqueWell(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', '#b89a6a', 0, y, 0, 0.32, 0.16, 0.32);
  b.add('cyl16', '#1f4f58', 0, y + 0.161, 0, 0.24, 0.004, 0.24);
  for (const k of [-1, 1]) b.add('cyl6', TRUNK_D, k * 0.15, y + 0.16, 0, 0.02, 0.26, 0.02);
  rod(b, TRUNK_D, -0.17, y + 0.4, 0, 0.17, y + 0.4, 0, 0.018);
  rod(b, '#d9c89a', 0, y + 0.4, 0, 0, y + 0.24, 0, 0.005);
  b.add('cyl16', '#7a5a3a', 0, y + 0.2, 0, 0.06, 0.05, 0.06);
  // Tränke, Kamel, Wasserträgerin, Palme
  b.add('box', '#b89a6a', 0.35, y, 0.15, 0.3, 0.06, 0.1, 0.4); b.add('box', SPRING, 0.35, y + 0.061, 0.15, 0.26, 0.004, 0.07, 0.4);
  camel(b, rng, 0.42, gh(ctx, 0.42, 0.35), 0.35, 0.4 + Math.PI / 2, 0.7);
  person(b, -0.3, gh(ctx, -0.3, 0.2), 0.2, rng, 0.75, '#2f4f8f'); b.add('sphere', '#b8612f', -0.3, gh(ctx, -0.3, 0.2) + 0.33, 0.2, 0.05, 0.06, 0.05);
  palm(b, -0.35, gh(ctx, -0.35, -0.35), -0.35, 0.9, rng);
}
function uniqueWaterwheel(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', '#8a7a4a', 0.25, y - 0.06, 0.1, 0.6, 0.1, 0.5);
  lyingWheel(b, -0.15, y + 0.24, 0, 0.32, 0.3);
  b.add('box', MUD_D, 0.2, y + 0.04, -0.05, 0.08, 0.5, 0.08, 0.3);
  b.add('box', pick(rng, MUD), 0.32, y + 0.52, 0.0, 0.5, 0.06, 0.1, 0.3);
  palm(b, 0.35, y + 0.04, 0.2, 0.8, rng);
}
function uniqueSphinx(b, rng, top, ctx) {
  const ry = 0.3, y = footing(b, ctx, 0, 0, 0.5, 0.8, ry, SAND_D);
  b.add('box', '#d2b077', 0, y, 0, 0.36, 0.18, 0.74, ry);
  for (const k of [-1, 1]) { const q = loc(0, 0, ry, k * 0.1, 0.42); b.add('box', '#d2b077', q.x, y, q.z, 0.09, 0.07, 0.24, ry); }
  const h = loc(0, 0, ry, 0, 0.26);
  b.add('box', '#d2b077', h.x, y + 0.18, h.z, 0.24, 0.24, 0.2, ry);
  b.add('roof', '#2f4f8f', h.x, y + 0.34, h.z, 0.34, 0.12, 0.22, ry + Math.PI / 2);
  for (const k of [-1, 1]) { const q = loc(h.x, h.z, ry, k * 0.13, -0.02); b.add('box', '#d9a33a', q.x, y + 0.14, q.z, 0.05, 0.2, 0.12, ry); }
  { const q = loc(h.x, h.z, ry, 0, 0.11); b.add('box', '#c49a62', q.x, y + 0.24, q.z, 0.04, 0.06, 0.03, ry); }
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.6); dune(b, x, gh(ctx, x, z), z, 0.3, 0.06, 0.6, rng); }
}
function uniqueMinaret(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.36, 0.36, 0.3, MUD_D);
  minaret(b, 0, y, 0, 1.45);
  mudHouse(b, 0.32, gh(ctx, 0.32, 0.25), 0.25, 0.3, 0.26, 0.18, 0.3, rng, { color: WHITE, dome: true });
  person(b, -0.3, gh(ctx, -0.3, 0.3), 0.3, rng, 0.7);
}
function uniqueAncientPalm(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  palm(b, 0, y, 0, 1.9, rng);
  for (const [x, z] of [[-0.35, 0.2], [0.3, 0.3], [0.2, -0.38]]) palm(b, x, gh(ctx, x, z), z, 0.85, rng);
  b.add('cyl16', '#7a5a3a', 0, y - 0.003, 0, 0.3, 0.01, 0.3);
  b.add('box', pick(rng, RUG), -0.25, y + 0.003, -0.2, 0.26, 0.006, 0.18, 0.5);
  person(b, -0.25, y, -0.2, rng, 0.6);
}
function uniqueBigArch(b, rng, top, ctx) {
  const ry = 0.4, y = gh(ctx, 0, 0);
  for (const k of [-1, 1]) { const p = loc(0, 0, ry, k * 0.32, 0), py = gh(ctx, p.x, p.z); for (let j = 0; j < 4; j++) b.add('boulder', j % 2 ? ROCK[0] : ROCK[1], p.x, py - 0.05 + j * 0.16, p.z, 0.22, 0.22, 0.22, ry + rng() * 0.4); }
  for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, p = loc(0, 0, ry, -Math.cos(a) * 0.32, 0); b.add('boulder', i % 2 ? ROCK[0] : ROCK[2], p.x, y + 0.55 + Math.sin(a) * 0.16, p.z, 0.16, 0.13, 0.2, ry + rng() * 0.3); }
  person(b, 0.05, y, 0.25, rng, 0.6, '#c8402c');
}

// Rand einzigartiger Felder: passt sich der Landschaft der Nachbarn an
const RIM = (b) => ({
  mesa: (x, y, z, rng, s) => b.add('boulder', pick(rng, ROCK), x, y + 0.03 * s, z, 0.2 * s, 0.12 * s, 0.17 * s, rng() * 6),
  oasis: (x, y, z, rng, s) => { if (rng() < 0.35) palm(b, x, y, z, 0.5 * s, rng); else b.add('puff', pick(rng, ['#6f8a3e', '#7f9a46']), x, y, z, 0.14 * s, 0.06 * s, 0.12 * s, rng() * 6); },
  dune: (x, y, z, rng, s) => b.add('dome', pick(rng, SAND), x, y - 0.01, z, 0.3 * s, 0.06 * s, 0.14 * s, 0.6),
  steppe: (x, y, z, rng, s) => b.add('puff', pick(rng, ['#a89a5a', '#9a8a4a', '#b5a668']), x, y, z, 0.1 * s, 0.05 * s, 0.09 * s, rng() * 6),
  town: (x, y, z, rng, s) => b.add('box', pick(rng, MUD), x, y, z, 0.16 * s, 0.1 * s, 0.05 * s, rng() * 6),
  spring: (x, y, z, rng, s, g) => { if (g.s < 0.5) for (let k = 0; k < 4; k++) b.add('cyl6', '#6f8a3e', x + (rng() - 0.5) * 0.08, y, z + (rng() - 0.5) * 0.08, 0.012, 0.16 * s, 0.012); },
});
const withRim = (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });

// Luft: feiner Sandstaub, der mit dem Wind treibt, und hoch oben flirrende Hitze
const desertAir = makeAmbient([
  { n: 110, W: 40, H: 0.9, size: 0.03, speed: [-0.01, 0.02], sway: 1.4, opacity: 0.55, color: '#f1d9a8', drift: 1.4 },
  { n: 50, W: 40, H: 2.2, size: 0.012, speed: [0.005, 0.03], sway: 0.3, opacity: 0.35, color: '#fff6e0', y0: 0.8 },
]);

export default {
  id: 'wueste',
  name: 'Wüste & Oase',
  blurb: 'Dünen, Palmen, Lehmstädte',
  badge: ['#fde68a', '#d97706', '#7c2d12'],
  glyph: 'palm',
  ink: '#FFFFFF',
  background: '#e8c9a0',
  frontierColor: '#fff7ea',
  slotColor: '#fff2dc',
  frameColor: '#b88a5a',
  defaultType: 'dune',
  start: ['dune', 'oasis', 'town', 'steppe', 'spring', 'mesa', 'dune'],
  waterType: 'spring',
  mountainType: 'mesa',
  // "Schnee" ist hier Sand: neben Dünen weht der Sand weit die Hänge hinauf
  relief: { low: '#b48d5c', rock: '#a5603e', dark: '#7a4430', snow: '#dcb877', wet: '#6a4a36', flower: '#c48a5a', lush: '#6f8a3a' },
  affinity: { dune: 'snow', oasis: 'green', spring: 'wet', steppe: 'flower' },
  shore: '#d9c08a',
  terrains: {
    dune: { surface: 'sand', name: 'Dünen', glyph: 'dune', ink: '#FFF6E0', rough: 0.95, color: '#d9b574', side: '#b08a56', ui: '#d9a33a', weight: 21, deco: decoDune },
    oasis: { surface: 'grass', name: 'Palmenhain', glyph: 'palm', ink: '#F0FBE0', rough: 0.9, color: '#7f8f44', side: '#8a6a48', ui: '#5f9a3a', weight: 17, deco: decoOasis },
    town: { surface: 'dirt', name: 'Lehmstadt', glyph: 'house', ink: '#FFF1E6', rough: 0.9, color: '#c9a77a', side: '#9a7a52', ui: '#b8703a', weight: 17, deco: decoTown },
    steppe: { surface: 'dirt', name: 'Steppe', glyph: 'acacia', ink: '#FAF5E0', rough: 0.95, color: '#b59e68', side: '#8a7450', ui: '#a8964a', weight: 16, deco: decoSteppe },
    spring: { surface: 'sand', name: 'Quellsee', glyph: 'wave', ink: '#D9FBFF', rough: 0.1, color: SPRING, side: '#2f7f88', ui: '#2fa3a8', height: 0.14, weight: 14, deco: decoSpring },
    mesa: { surface: 'rock', name: 'Tafelberg', glyph: 'mesa', ink: '#FFF1E6', rough: 0.9, color: '#a8643f', side: '#7a4430', ui: '#b0532e', weight: 12, deco: decoMesa },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { dune: 'Sandmeer', oasis: 'Große Oase', town: 'Medina', steppe: 'Weite Steppe', spring: 'Oasensee', mesa: 'Canyonland' },
  uniqueBase: { color: '#c9a77a', side: '#9a7a52' },
  uniques: [
    { id: 'well', name: 'Brunnen', likes: 'steppe', mult: 2, build: uniqueWell },
    { id: 'waterwheel', name: 'Wasserrad', likes: 'spring', mult: 2, build: uniqueWaterwheel },
    { id: 'sphinx', name: 'Sphinx', likes: 'dune', mult: 3, build: uniqueSphinx, pad: 0.6 },
    { id: 'minaret', name: 'Minarett', likes: 'town', mult: 2, build: uniqueMinaret, pad: 0.5 },
    { id: 'ancientpalm', name: 'Uralte Palme', likes: 'oasis', mult: 2, build: uniqueAncientPalm },
    { id: 'bigarch', name: 'Steinbogen', likes: 'mesa', mult: 2, build: uniqueBigArch, pad: 0.6 },
  ].map(withRim),
  ambient: desertAir,
  // klares türkises Quellwasser
  water: { absorb: [9, 2.6, 3.0], deep: '#1f7f86', mix: 0.3, gain: 0.4 },
  // Himmel/Licht: blasses, heißes Blau, sandiger Dunst am Horizont, warmes hartes Sonnenlicht
  sky: { top: '#3f7fc8', mid: '#9cc2e4', horizon: '#f1dcb4', fog: '#ecd9b8', sun: '#fff0d0', fill: '#e2c9a2', rim: '#ffd9a0', clouds: '#fffaf0' },
  surfaces: {
    '#ffcf6a': [0.5, 0, 1], '#ff9a3a': [0.5, 0, 1], '#ffd45e': [0.5, 0, 1],
    '#3fa3a8': [0.1, 0, 0], '#2f8a90': [0.1, 0, 0], '#3f8f9a': [0.3, 0.2, 0], '#1f4f58': [0.1, 0, 0],
    '#d8b25a': [0.3, 1, 0],
  },
  en: {
    name: 'Desert & Oasis',
    blurb: 'Dunes, palms, mud-brick towns',
    terrains: { dune: 'Dunes', oasis: 'Palm grove', town: 'Mud-brick town', steppe: 'Steppe', spring: 'Spring lake', mesa: 'Mesa' },
    clusters: { dune: 'Sea of sand', oasis: 'Great oasis', town: 'Medina', steppe: 'Wide steppe', spring: 'Oasis lake', mesa: 'Canyon land' },
    supers: {
      caravan: 'Caravan', pyramids: 'Pyramids', oasisspring: 'Oasis Spring', dateharvest: 'Date Harvest',
      bazaar: 'Bazaar', palace: 'Palace', noria: 'Water Wheels', bathhouse: 'Lake Bathhouse',
      cliffcity: 'Cliff City', rockarch: 'Rock Arch', nomadcamp: 'Nomad Camp', caravanserai: 'Caravanserai',
    },
    uniques: { well: 'Well', waterwheel: 'Water Wheel', sphinx: 'Sphinx', minaret: 'Minaret', ancientpalm: 'Ancient Palm', bigarch: 'Stone Arch' },
  },
};
