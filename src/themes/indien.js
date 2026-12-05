// Land Indien: leuchtend gelbe Senffelder, Dschungel mit Banyanbäumen, Pfauen und Affen, Lehmdörfer mit Kühen,
// rosa Palaststädte mit Kuppeln und Pavillons, der heilige Fluss mit Ghats und der Himalaya mit Gebetsfahnen.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, shade, lying } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, lerpP, TRI, LINE3, BENT, RHOMB, L, withRimOf, flatPad,
  person, quad, flatHouse, broadTree, palm, bush, boat, townDeco, mountainDeco,
} from './common.js';

const MUSTARD = ['#e8c820', '#f0d030', '#d8b818'], JUNGLE = ['#2e6a2e', '#3a7a34', '#2a5a2a', '#4a8a3a'];
const PINK = ['#e0889a', '#d87888', '#e89aa8'], SAND = '#c8684a', MARBLE = '#f4f2ee', SAFFRON = '#f08a20';
const MUD = ['#c8946a', '#b8845a', '#d8a47a'], RIVER = '#5a8a8a', FLAGS = ['#2a6ab0', '#f0f0f0', '#c8202a', '#2a9a4a', '#f0c020'];
const SARI = ['#e0306a', '#f08a20', '#2a9a6a', '#7a3aa0', '#e0b020', '#2a6ab0'];
const COW = { body: '#f0ece4', head: '#f0ece4', leg: '#c8c0b0', horns: '#a88a5a', len: 0.24, w: 0.1, h: 0.1, tall: 0.09, tail: '#8a7a6a', ears: '#d8d0c0' };
const indian = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: SARI, hat: rng() < 0.4 ? pick(rng, ['#f08a20', '#f0f0f0', '#c8202a']) : '#1a1410', hatShape: rng() < 0.4 ? 'cap' : 'scarf', skin: '#a8785a' });

// Kuppel mit Spitze (Zwiebel), auf einer Trommel
function onionDome(b, x, y, z, r, color = MARBLE) {
  b.add('cyl16', color, x, y, z, r * 1.7, r * 0.5, r * 1.7);
  b.add('sphere', color, x, y + r * 0.9, z, r * 2, r * 1.9, r * 2);
  b.add('cone8', color, x, y + r * 1.75, z, r * 0.7, r * 0.9, r * 0.7);
  rod(b, '#d8b25a', x, y + r * 2.5, z, x, y + r * 2.9, z, r * 0.12);
}
// Chhatri: Pavillon aus vier Säulen mit kleiner Kuppel
function chhatri(b, x, y, z, s, color = PINK[0]) {
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add('cyl8', color, x + lx * 0.04 * s, y, z + lz * 0.04 * s, 0.02 * s, 0.1 * s, 0.02 * s);
  b.add('box', shade(color, 1.05), x, y + 0.1 * s, z, 0.12 * s, 0.015 * s, 0.12 * s);
  b.add('dome', color, x, y + 0.115 * s, z, 0.1 * s, 0.08 * s, 0.1 * s);
  b.add('cone8', '#d8b25a', x, y + 0.15 * s, z, 0.02 * s, 0.04 * s, 0.02 * s);
}
function haveli(b, ctx, x, z, ry, rng, s = 1, y0) {
  const C = pick(rng, [...PINK, SAND, '#e8c878']);
  const w = (0.24 + rng() * 0.06) * s, h = (0.24 + rng() * 0.14) * s;
  const y = flatHouse(b, ctx, x, z, w, 0.22 * s, h, ry, { wall: C, door: '#5a3a2a', glass: '#3a2a3a', y: y0 });
  const f = loc(x, z, ry, 0, 0.11 * s + 0.02);
  b.add('box', shade(C, 1.1), f.x, y + h * 0.55, f.z, w * 0.5, 0.06 * s, 0.04, ry);
  b.add('dome', shade(C, 1.05), f.x, y + h * 0.55 + 0.06 * s, f.z, w * 0.5, 0.03 * s, 0.04, ry);
  if (rng() < 0.5) chhatri(b, loc(x, z, ry, w * 0.25, 0).x, y + h + 0.03, loc(x, z, ry, w * 0.25, 0).z, s, C);
  return y;
}
function banyan(b, x, y, z, s, rng) {
  // Banyan: dicker Stamm, Luftwurzeln, sehr breite Krone
  rod(b, '#7a6a5a', x, y, z, x, y + 0.35 * s, z, 0.14 * s, 'cyl8');
  for (let k = 0; k < 6; k++) { const a = k * 1.05 + rng() * 0.3, e = loc(x, z, a, 0.28 * s, 0); rod(b, '#8a7a6a', e.x, y, e.z, e.x, y + 0.34 * s, e.z, 0.025 * s); b.add('puff', pick(rng, JUNGLE), e.x, y + 0.4 * s, e.z, 0.42 * s, 0.22 * s, 0.4 * s, rng() * 6); }
  b.add('puff', pick(rng, JUNGLE), x, y + 0.48 * s, z, 0.56 * s, 0.26 * s, 0.52 * s);
}
function peacock(b, x, y, z, ry, s, display = false) {
  rod(b, '#8a7a5a', x, y, z, x, y + 0.06 * s, z, 0.01 * s);
  b.add('sphere', '#1a5aa8', x, y + 0.08 * s, z, 0.06 * s, 0.06 * s, 0.09 * s, ry);
  const n = loc(x, z, ry, 0, 0.035 * s); rod(b, '#1a5aa8', n.x, y + 0.09 * s, n.z, n.x, y + 0.15 * s, n.z, 0.02 * s); b.add('sphere', '#1a5aa8', n.x, y + 0.155 * s, n.z, 0.03 * s);
  const t = loc(x, z, ry, 0, -0.05 * s);
  if (display) { for (let k = 0; k < 9; k++) { const a = (k / 8 - 0.5) * 2.4; const e = loc(t.x, t.z, ry, Math.sin(a) * 0.1 * s, 0); b.add('box', '#2a8a5a', e.x, y + 0.08 * s + Math.cos(a) * 0.1 * s, e.z, 0.04 * s, 0.22 * s, 0.006, ry, 0, -a); b.add('sphere', '#1a4a8a', loc(t.x, t.z, ry, Math.sin(a) * 0.2 * s, 0).x, y + 0.08 * s + Math.cos(a) * 0.2 * s, loc(t.x, t.z, ry, Math.sin(a) * 0.2 * s, 0).z, 0.025 * s, 0.025 * s, 0.01); } }
  else b.add('box', '#2a8a5a', loc(t.x, t.z, ry, 0, -0.08 * s).x, y + 0.05 * s, loc(t.x, t.z, ry, 0, -0.08 * s).z, 0.04 * s, 0.02 * s, 0.2 * s, ry);
}
function tiger(b, x, y, z, ry, s) {
  quad(b, x, y, z, ry, s, { body: '#e08a2a', head: '#e08a2a', leg: '#d07a20', len: 0.26, w: 0.1, h: 0.09, tall: 0.08, tail: '#1a1a1a', ears: '#1a1a1a' });
  const by = y + 0.08 * s + 0.036 * s;
  for (let k = 0; k < 4; k++) { const p = loc(x, z, ry, 0, (-0.08 + k * 0.05) * s); b.add('box', '#1a1a1a', p.x, by - 0.02 * s, p.z, 0.104 * s, 0.08 * s, 0.01 * s, ry); }
}
function prayerFlags(b, ax, ay, az, bx, by, bz) {
  rod(b, '#d8d0c0', ax, ay, az, bx, by, bz, 0.004);
  for (let k = 1; k < 10; k++) { const t = k / 10, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t - Math.sin(t * Math.PI) * 0.04; b.add('box', FLAGS[k % 5], x, y - 0.05, z, 0.04, 0.045, 0.004, -Math.atan2(bz - az, bx - ax)); }
}
function stupa(b, x, y, z, s) {
  b.add('box', '#f0ece4', x, y, z, 0.3 * s, 0.08 * s, 0.3 * s);
  b.add('dome', '#f4f2ee', x, y + 0.08 * s, z, 0.26 * s, 0.2 * s, 0.26 * s);
  b.add('box', '#d8b25a', x, y + 0.17 * s, z, 0.08 * s, 0.05 * s, 0.08 * s);
  b.add('cone8', '#d8b25a', x, y + 0.22 * s, z, 0.07 * s, 0.18 * s, 0.07 * s);
}

// ---------- Deko pro Feldart ----------
function decoMustard(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 22 + 10 * c.grow); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, MUSTARD), x, top + 0.04, z, 0.13, 0.07, 0.12, rng() * 6); }
  if (rng() < 0.4) { const [x, z] = c.pt(); broadTree(b, x, top, z, 0.7, rng, { crowns: ['#4a7a34'], trunk: '#6a5a44' }); }
  if (c.level === 6) { const [x, z] = c.pt(); indian(b, x, top, z, rng); }
}
function decoJungle(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 4 : count(c, c.level >= 3 ? 4 : 3);
  for (const [x, z] of spreadIn(c, n, 0.36)) if (rng() < 0.4) banyan(b, x, top, z, 0.8 + 0.3 * c.grow, rng); else broadTree(b, x, top, z, 1.1 + 0.3 * c.grow, rng, { crowns: JUNGLE, h: 0.45, w: 0.5 });
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); bush(b, x, top, z, 1, rng, JUNGLE); }
  if (rng() < 0.4) { const [x, z] = c.pt(); peacock(b, x, top, z, rng() * 6, 1); }
  if (c.level === 6) { const [x, z] = c.pt(); tiger(b, x, top, z, rng() * 6, 1); }
}
function decoVillage(b, c) {
  townDeco(b, c, 'village', {
    road: '#b8946a', edge: '#987450',
    house: (b2, x, y, z, ry, g, rng) => { flatHouse(b2, null, x, z, (0.24 + rng() * 0.06) * (1 + 0.3 * g), 0.2, 0.16 + 0.05 * g, ry, { wall: pick(rng, MUD), door: pick(rng, ['#2a6ab0', '#2a8a6a', '#c8302a']), y }); if (rng() < 0.4) b2.add('dome', '#c8a060', loc(x, z, ry, 0.2, 0).x, y, loc(x, z, ry, 0.2, 0).z, 0.1, 0.12, 0.1); },
    plaza: (b2, x, y, z, rng) => banyan(b2, x, y, z, 0.8, rng),
    street: (b2, x, y, z, rng) => (rng() < 0.5 ? quad(b2, x, y, z, rng() * 6, 0.75, COW) : indian(b2, x, y, z, rng, 0.65)),
  });
}
function decoCity(b, c) {
  townDeco(b, c, 'city', {
    road: '#c8a080', edge: '#a8805a',
    house: (b2, x, y, z, ry, g, rng) => { haveli(b2, null, x, z, ry, rng, 1 + 0.4 * g, y); if (g > 0.3) haveli(b2, null, loc(x, z, ry, 0.3 * (1 + 0.4 * g), 0).x, loc(x, z, ry, 0.3 * (1 + 0.4 * g), 0).z, ry, rng, 1 + 0.4 * g, y); },
    plaza: (b2, x, y, z) => { b2.add('box', MARBLE, x, y, z, 0.2, 0.04, 0.2); chhatri(b2, x, y + 0.04, z, 1.6, MARBLE); },
    street: (b2, x, y, z, rng) => (rng() < 0.3 ? rickshaw(b2, x, y, z, rng() * 6, 0.8, rng) : indian(b2, x, y, z, rng, 0.65)),
  });
}
function rickshaw(b, x, y, z, ry, s, rng) {
  const C = pick(rng, ['#2a8a3a', '#e0b020', '#1a1a1a']);
  b.add('box', C, x, y + 0.03 * s, z, 0.12 * s, 0.1 * s, 0.2 * s, ry);
  b.add('dome', C, x, y + 0.13 * s, z, 0.13 * s, 0.06 * s, 0.21 * s, ry);
  for (const [lx, lz] of [[-1, -0.6], [1, -0.6], [0, 0.8]]) { const w = loc(x, z, ry, lx * 0.06 * s, lz * 0.1 * s); lying(b, 'cyl16', '#1a1a1a', w.x, y + 0.03 * s, w.z, 0.06 * s, 0.02 * s, ry); }
}
function decoRiver(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 1.2, { hull: '#8a5a3a', sail: SAFFRON }); return; }
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); b.add('cyl16', '#3a7a4a', x, top + 0.002, z, 0.1, 0.004, 0.1); if (rng() < 0.6) b.add('cone8', '#f0a0c0', x, top + 0.006, z, 0.06, 0.04, 0.06); }
  if (c.frac >= 0.5 && rng() < 0.4) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 0.9, { hull: '#6a4a3a', person: SARI[1], rng }); }
}
function decoHimalaya(b, c) {
  mountainDeco(b, c, {
    near: ['jungle', 'mustard', 'village'],
    foot: (b2, x, y, z, rng) => { if (rng() < 0.5) broadTree(b2, x, y, z, 0.7, rng, { crowns: ['#2e5e3a', '#3a6a40'] }); else bush(b2, x, y, z, 0.9, rng, JUNGLE); },
    rock: (b2, x, y, z, rng) => { const s = 0.07 + rng() * 0.1; b2.add('boulder', pick(rng, ['#8a847a', '#7a746a', '#9a948a']), x, y - 0.02, z, s, s * 0.7, s, rng() * 6); },
    top: (b2, c2) => { if (c2.frac === 1 && c2.rng() < 0.35) { const [x, z] = c2.raw(), g = c2.ground(x, z), [x2, z2] = c2.raw(), g2 = c2.ground(x2, z2); if (g.s < 0.05 && g2.s < 0.05 && Math.hypot(x - x2, z - z2) > 0.3) { rod(b2, '#6a5a4a', x, g.h, z, x, g.h + 0.2, z, 0.01); rod(b2, '#6a5a4a', x2, g2.h, z2, x2, g2.h + 0.2, z2, 0.01); prayerFlags(b2, x, g.h + 0.2, z, x2, g2.h + 0.2, z2); } } },
  });
}
const edgeDeco = {
  jungle(b, rng, x, z, ang, top, big, ctx) { if (rng() < 0.5) return; const g = ctx.ground(x, z); if (g.s > 0.05 || g.e > 0.05) return; broadTree(b, x, g.h, z, big ? 1 : 0.85, rng, { crowns: JUNGLE, h: 0.4, w: 0.45 }); },
};

// ---------- Speziallandschaften ----------
function buildStepwell(b, pts, rng, ctx) {
  // Stufenbrunnen: tiefes quadratisches Becken mit unzähligen Treppen, Pavillons an den Ecken
  const m = centroid(pts), my = gh(ctx, m.x, m.z) - 0.02, ry = 0.3, H = 0.34;
  // über dem Boden gebaut: Ringe aus Stufen, die nach innen zum Wasser hin abfallen
  for (let k = 0; k < 7; k++) {
    const w = 1.2 - k * 0.14, t = 0.075, h = H - k * 0.045, C = k % 2 ? '#c8a47a' : '#b8946a';
    for (let sd = 0; sd < 4; sd++) { const a = ry + (sd * Math.PI) / 2, p = loc(m.x, m.z, a, 0, w / 2 - t / 2); b.add('box', C, p.x, my, p.z, w, h, t, a); }
  }
  b.add('box', '#b8946a', m.x, my, m.z, 0.24, 0.04, 0.24, ry);
  b.add('box', '#4a8a7a', m.x, my + 0.04, m.z, 0.22, 0.004, 0.22, ry);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(m.x, m.z, ry, lx * 0.56, lz * 0.56); chhatri(b, p.x, my + H, p.z, 2, '#c8a47a'); }
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, ry, -0.3 + k * 0.3, 0.49 - k * 0.07); indian(b, p.x, my + H - (k + 1) * 0.045, p.z, rng); }
}
function buildHoli(b, pts, rng, ctx) {
  // Holi-Fest: Menschen werfen Farbpulver, bunte Wolken in Pink, Gelb, Grün, Blau
  const COL = ['#e0306a', '#f0d020', '#2ab04a', '#2a7ad0', '#a03ad0', '#f08a20'];
  for (const p of pts) for (let k = 0; k < 7; k++) { const [x, z] = inHex(rng, 0.55), X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z); person(b, X, y, Z, rng, 0.75, { body: '#f4f0ea', hat: pick(rng, COL), hatShape: 'cap', skin: '#a8785a' }); b.add('sphere', pick(rng, COL), X, y + 0.12, Z, 0.08, 0.03, 0.08); }
  for (let k = 0; k < 16; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6); b.add('puff', pick(rng, COL), p.x + x, gh(ctx, p.x + x, p.z + z) + 0.3 + rng() * 0.4, p.z + z, 0.3, 0.22, 0.28, rng() * 6); }
  for (const p of pts) for (let i = 0; i < 8; i++) { const [x, z] = inHex(rng, 0.62), X = p.x + x, Z = p.z + z; b.add('cyl16', pick(rng, COL), X, gh(ctx, X, Z) + 0.002, Z, 0.16, 0.004, 0.16); }
}
function buildTigers(b, pts, rng, ctx) {
  const m = centroid(pts);
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.45, 0.6)) broadTree(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.3, rng, { crowns: JUNGLE, h: 0.5, w: 0.55 });
  { const w = loc(m.x, m.z, 1, 0.1, 0); b.add('cyl16', RIVER, w.x, gh(ctx, w.x, w.z) - 0.005, w.z, 0.7, 0.01, 0.5); for (let k = 0; k < 3; k++) { const p = loc(w.x, w.z, k * 2, 0.25, 0); tiger(b, p.x, gh(ctx, p.x, p.z), p.z, k * 2 + Math.PI, k ? 0.7 : 1.3); } }
  { const j = loc(m.x, m.z, 3.5, 0.85, 0), y = gh(ctx, j.x, j.z); b.add('box', '#5a6a3a', j.x, y + 0.04, j.z, 0.34, 0.12, 0.18, 3.5); b.add('box', '#5a6a3a', j.x, y + 0.16, j.z, 0.2, 0.08, 0.17, 3.5); for (let k = 0; k < 2; k++) person(b, loc(j.x, j.z, 3.5, -0.05 + k * 0.1, 0).x, y + 0.16, loc(j.x, j.z, 3.5, -0.05 + k * 0.1, 0).z, rng, 0.5, { bodies: ['#c8b080'], hat: '#c8b080', hatShape: 'wide' }); }
  for (let k = 0; k < 3; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); peacock(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 1, k === 0); }
}
function buildJungleTemple(b, pts, rng, ctx) {
  // überwucherter Steintempel mit Turm (Shikhara), Affen auf den Mauern, Wurzeln
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = footing(b, ctx, m.x, m.z, 0.7, 0.5, ry, '#7a7468');
  b.add('box', '#8a8478', m.x, y, m.z, 0.7, 0.12, 0.5, ry);
  b.add('box', '#9a9488', m.x, y + 0.12, m.z, 0.4, 0.26, 0.36, ry);
  for (let k = 0; k < 6; k++) b.add('box', k % 2 ? '#8a8478' : '#9a9488', m.x, y + 0.38 + k * 0.08, m.z, 0.36 - k * 0.05, 0.08, 0.32 - k * 0.045, ry);
  b.add('sphere', '#8a8478', m.x, y + 0.88, m.z, 0.1, 0.06, 0.1);
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, ry, -0.3 + k * 0.2, 0.26); rod(b, '#5a6a3a', p.x, y + 0.12, p.z, p.x + 0.04, y + 0.5, p.z, 0.02); }
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, ry, -0.25 + k * 0.25, -0.2); quad(b, p.x, y + 0.12, p.z, rng() * 6, 0.5, { body: '#a8946a', head: '#e0c8a8', leg: '#8a7a5a', len: 0.16, w: 0.07, h: 0.08, tall: 0.06, tail: '#8a7a5a' }); }
  for (const p of [pts[0], pts[2]]) banyan(b, p.x, gh(ctx, p.x, p.z), p.z, 1, rng);
  peacock(b, loc(m.x, m.z, ry, 0, 0.5).x, gh(ctx, loc(m.x, m.z, ry, 0, 0.5).x, loc(m.x, m.z, ry, 0, 0.5).z), loc(m.x, m.z, ry, 0, 0.5).z, ry, 1.2, true);
}
function buildWedding(b, pts, rng, ctx) {
  // Hochzeit: geschmückter Elefant, Bräutigam mit Turban, Musikkapelle, Blumengirlanden, Zelt
  const a = pts[0], e = pts[2], ry = axis(a, e) + Math.PI / 2, m = pts[1], my = gh(ctx, m.x, m.z);
  quad(b, m.x, my, m.z, ry, 1.5, { body: '#8a8680', head: '#8a8680', leg: '#7a7670', len: 0.36, w: 0.22, h: 0.22, tall: 0.12 });
  b.add('box', '#c8202a', m.x, my + 0.38, m.z, 0.26, 0.015, 0.4, ry);
  b.add('box', '#e0b030', m.x, my + 0.39, m.z, 0.16, 0.08, 0.16, ry);
  person(b, m.x, my + 0.47, m.z, rng, 0.7, { body: '#f0e0c0', hat: '#c8202a', skin: '#a8785a' });
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, (k % 2 ? 1 : -1) * 0.25, -0.2 - Math.floor(k / 2) * 0.18); indian(b, q.x, gh(ctx, q.x, q.z), q.z, rng); if (k < 2) b.add('cyl16', '#d8b25a', q.x, gh(ctx, q.x, q.z) + 0.12, q.z + 0.04, 0.06, 0.04, 0.06, 0, Math.PI / 2); }
  { const t = a, y = gh(ctx, t.x, t.z); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(t.x, t.z, ry, lx * 0.25, lz * 0.2); rod(b, '#d8b25a', p.x, y, p.z, p.x, y + 0.34, p.z, 0.015); } b.add('box', '#c8202a', t.x, y + 0.34, t.z, 0.56, 0.015, 0.46, ry); b.add('box', SAFFRON, t.x, y + 0.36, t.z, 0.4, 0.06, 0.3, ry); for (let k = 0; k < 10; k++) b.add('sphere', SAFFRON, loc(t.x, t.z, ry, -0.25 + k * 0.055, 0.2).x, y + 0.3, loc(t.x, t.z, ry, -0.25 + k * 0.055, 0.2).z, 0.02); }
}
function buildBanyanCouncil(b, pts, rng, ctx) {
  // Dorfplatz unter einem riesigen Banyanbaum: Plattform, Dorfrat im Kreis, Kühe, Brunnen
  const m = centroid(pts), my = gh(ctx, m.x, m.z);
  b.add('cyl16', '#c8a47a', m.x, my - 0.02, m.z, 0.8, 0.08, 0.8);
  banyan(b, m.x, my + 0.06, m.z, 2.2, rng);
  for (let k = 0; k < 7; k++) { const p = loc(m.x, m.z, k * 0.9, 0.3, 0); indian(b, p.x, my + 0.06, p.z, rng, 0.7); }
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, k * 1.6 + 0.5, 0.75, 0); quad(b, p.x, gh(ctx, p.x, p.z), p.z, rng() * 6, 0.8, COW); }
  { const w = pts[0]; const y = gh(ctx, w.x, w.z); b.add('cyl16', '#9a8a7a', w.x, y, w.z, 0.2, 0.1, 0.2); b.add('cyl16', '#3a5a6a', w.x, y + 0.101, w.z, 0.16, 0.004, 0.16); }
}
function buildMausoleum(b, pts, rng, ctx) {
  // Marmormausoleum: Sockel, Hauptbau mit Bogennischen, große Zwiebelkuppel, vier Minarette, langes Wasserbecken
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 1.0, 1.0, ry, '#d8d4cc');
  b.add('box', MARBLE, m.x, y, m.z, 0.98, 0.08, 0.98, ry);
  b.add('box', MARBLE, m.x, y + 0.08, m.z, 0.5, 0.32, 0.5, ry);
  for (let s = 0; s < 4; s++) { const a = ry + s * Math.PI / 2, p = loc(m.x, m.z, a, 0, 0.252); b.add('box', '#e8e4dc', p.x, y + 0.1, p.z, 0.16, 0.22, 0.006, a); b.add('dome', '#e8e4dc', p.x, y + 0.32, p.z, 0.16, 0.06, 0.006, a); }
  onionDome(b, m.x, y + 0.4, m.z, 0.16);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(m.x, m.z, ry, lx * 0.17, lz * 0.17); chhatri(b, p.x, y + 0.4, p.z, 1.3, MARBLE); }
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(m.x, m.z, ry, lx * 0.44, lz * 0.44); b.add('cyl16', MARBLE, p.x, y + 0.08, p.z, 0.08, 0.55, 0.08); b.add('cyl16', '#e8e4dc', p.x, y + 0.3, p.z, 0.1, 0.02, 0.1); chhatri(b, p.x, y + 0.63, p.z, 0.8, MARBLE); }
  { const w = loc(m.x, m.z, ry, 0, 0.85); b.add('box', '#c8c4bc', w.x, gh(ctx, w.x, w.z) - 0.01, w.z, 0.18, 0.03, 0.7, ry); b.add('box', '#5a9ab0', w.x, gh(ctx, w.x, w.z) + 0.021, w.z, 0.12, 0.004, 0.66, ry); }
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, (k % 2 ? 1 : -1) * 0.2, 0.7 + Math.floor(k / 2) * 0.2); indian(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
}
function buildBazaar(b, pts, rng, ctx) {
  const a = loc(pts[0].x, pts[0].z, axis(pts[0], pts[2]), -0.4, 0), e = loc(pts[2].x, pts[2].z, axis(pts[0], pts[2]), 0.4, 0), ry = axis(a, e);
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
    const q = loc(...Object.values(lerpP(a, e, (k + 0.5) / 8)), ry, 0, s * 0.3), y = gh(ctx, q.x, q.z);
    haveli(b, null, q.x, q.z, ry + (s > 0 ? Math.PI : 0), rng, 1, y);
    const st = loc(q.x, q.z, ry, 0, -s * 0.17);
    b.add('box', '#8a6a4a', st.x, y, st.z, 0.18, 0.05, 0.08, ry);
    for (let j = 0; j < 3; j++) b.add(k % 2 ? 'cone8' : 'box', pick(rng, ['#e0306a', '#f0d020', '#f08a20', '#2a9a6a', '#a03ad0']), loc(st.x, st.z, ry, -0.06 + j * 0.06, 0).x, y + 0.05, loc(st.x, st.z, ry, -0.06 + j * 0.06, 0).z, 0.05, 0.05, 0.05, ry);
    b.add('box', pick(rng, ['#c8202a', '#f08a20', '#2a6ab0']), loc(st.x, st.z, ry, 0, -s * 0.02).x, y + 0.2, loc(st.x, st.z, ry, 0, -s * 0.02).z, 0.2, 0.01, 0.12, ry, s * 0.3);
  }
  for (let k = 0; k < 5; k++) { const q = loc(...Object.values(lerpP(a, e, 0.1 + k * 0.2)), ry, 0, (rng() - 0.5) * 0.1); if (k % 2) rickshaw(b, q.x, gh(ctx, q.x, q.z), q.z, ry + Math.PI / 2, 0.9, rng); else indian(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
  { const q = loc(...Object.values(lerpP(a, e, 0.5)), ry, 0.1, 0); quad(b, q.x, gh(ctx, q.x, q.z), q.z, ry, 0.8, COW); }
}
function buildGhats(b, pts, rng) {
  // Ghats: breite Steintreppen ins Wasser, Tempel am Ufer, Pilger, Ölschälchen mit Flammen, Boote
  const top = pts[0].top, a = pts[0], e = pts[2], ry = axis(a, e), cm = pts[1], L2 = Math.hypot(e.x - a.x, e.z - a.z) + 0.8;
  for (let k = 0; k < 6; k++) { const q = loc(cm.x, cm.z, ry, 0, 0.6 - k * 0.08); b.add('box', k % 2 ? '#c8a47a' : '#b8946a', q.x, top - 0.12 + (5 - k) * 0.05, q.z, L2, 0.05, 0.1, ry); }
  for (let k = 0; k < 4; k++) { const q = loc(cm.x, cm.z, ry, -0.75 + k * 0.5, 0.78), y = top + 0.18; b.add('box', pick(rng, [SAND, '#e8c878', ...PINK]), q.x, y - 0.06, q.z, 0.3, 0.34, 0.2, ry); if (k % 2) { b.add('cone8', '#e8c878', q.x, y + 0.28, q.z, 0.18, 0.3, 0.18); rod(b, SAFFRON, q.x, y + 0.58, q.z, q.x, y + 0.7, q.z, 0.006); b.add('box', SAFFRON, q.x + 0.04, y + 0.66, q.z, 0.07, 0.04, 0.004); } else chhatri(b, q.x, y + 0.28, q.z, 1.4, '#e8c878'); }
  for (let k = 0; k < 10; k++) { const q = loc(cm.x, cm.z, ry, -0.8 + rng() * 1.6, 0.42 + (rng() * 3 | 0) * 0.08); indian(b, q.x, top - 0.12 + (5 - Math.round((0.6 - (q.x * 0 + 0.5)) / 0.08)) * 0.05 + 0.05, q.z, rng, 0.6); }
  for (let k = 0; k < 14; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); b.add('cyl8', '#c8a060', p.x + x, top, p.z + z, 0.04, 0.012, 0.04); b.add('cone8', '#ffb040', p.x + x, top + 0.012, p.z + z, 0.02, 0.04, 0.02); }
  for (let k = 0; k < 3; k++) { const q = loc(cm.x, cm.z, ry, -0.6 + k * 0.6, -0.2); boat(b, q.x, top, q.z, ry + Math.PI / 2, 1, { hull: '#6a4a3a', person: SARI[k], rng }); }
}
function buildHouseboat(b, pts, rng) {
  // Hausboot der Backwaters: gewölbtes Dach aus Bambusmatten, Kokospalmen am Ufer
  const top = pts[0].top, s = pts[1], ry = axis(pts[0], pts[2]);
  b.add('box', '#5a3a2a', s.x, top - 0.04, s.z, 0.26, 0.08, 0.9, ry);
  for (const k of [-1, 1]) { const e = loc(s.x, s.z, ry, 0, k * 0.45); b.add('cone4', '#5a3a2a', e.x, top - 0.04, e.z, 0.26, 0.14, 0.12, ry + Math.PI / 4, k * Math.PI / 2); }
  for (let k = 0; k < 4; k++) { const q = loc(s.x, s.z, ry, 0, -0.27 + k * 0.18); b.add('dome', '#c8a868', q.x, top + 0.04, q.z, 0.26, 0.24, 0.19, ry); }
  for (let k = 0; k < 4; k++) { const q = loc(s.x, s.z, ry, 0.131, -0.27 + k * 0.18); b.add('box', '#3a2a22', q.x, top + 0.06, q.z, 0.006, 0.06, 0.08, ry); }
  person(b, loc(s.x, s.z, ry, 0, 0.42).x, top + 0.0, loc(s.x, s.z, ry, 0, 0.42).z, rng, 0.6, { body: '#f0f0f0', hat: '#f0f0f0', skin: '#8a5a3a' });
  for (const p of [pts[0], pts[2]]) for (let k = 0; k < 3; k++) { const [x, z] = inHex(rng, 0.5); palm(b, p.x + x, top - 0.02, p.z + z, 1, rng, { frond: '#3a7a34', fruit: '#8a7a3a' }); b.add('cone8', '#4a6a3a', p.x + x, top - 0.06, p.z + z, 0.2, 0.06, 0.2, 0, 0, 0); }
}
function buildMonastery(b, pts, rng, ctx) {
  // Bergkloster: weiße Gebäude mit roten Rändern am Hang gestaffelt, goldene Dächer, Gebetsfahnen, Mönche
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  for (let k = 0; k < 5; k++) { const q = loc(m.x, m.z, ry, -0.4 + k * 0.2, (k % 2) * 0.2 - 0.1); const y = flatHouse(b, ctx, q.x, q.z, 0.22, 0.22, 0.2 + (k === 2 ? 0.2 : 0), ry, { wall: '#f4f0ea', door: '#8a2a2a', glass: '#2a2a2a' }); b.add('box', '#8a2a2a', q.x, y + 0.2 + (k === 2 ? 0.2 : 0) - 0.03, q.z, 0.225, 0.03, 0.225, ry); if (k === 2) b.add('cone4', '#d8b25a', q.x, y + 0.43, q.z, 0.2, 0.14, 0.2, ry + Math.PI / 4); }
  for (let k = 0; k < 2; k++) { const p = pts[k * 2], y = gh(ctx, p.x, p.z); rod(b, '#6a5a4a', p.x, y, p.z, p.x, y + 0.4, p.z, 0.012); prayerFlags(b, p.x, y + 0.4, p.z, m.x, gh(ctx, m.x, m.z) + 0.5, m.z); }
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.3 + k * 0.2, 0.4); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7, { body: '#8a2a2a', hat: '#c8a060', hatShape: 'cap', skin: '#b8885a' }); }
  stupa(b, loc(m.x, m.z, ry, 0.55, 0.35).x, gh(ctx, loc(m.x, m.z, ry, 0.55, 0.35).x, loc(m.x, m.z, ry, 0.55, 0.35).z), loc(m.x, m.z, ry, 0.55, 0.35).z, 1.2);
}
function buildPrayerPass(b, pts, rng, ctx) {
  // Pass mit Gebetsfahnen: Dutzende Fahnenschnüre vom Steinhaufen aus, Yaks, Wanderer
  const m = centroid(pts), my = gh(ctx, m.x, m.z);
  for (let k = 0; k < 4; k++) b.add('boulder', '#8a847a', m.x + (k % 2) * 0.06, my - 0.02 + k * 0.06, m.z, 0.3 - k * 0.06, 0.12, 0.28 - k * 0.06, k);
  rod(b, '#6a5a4a', m.x, my, m.z, m.x, my + 0.6, m.z, 0.02);
  for (let k = 0; k < 8; k++) { const a = k * 0.785, e = loc(m.x, m.z, a, 0.85, 0), ey = gh(ctx, e.x, e.z); rod(b, '#6a5a4a', e.x, ey, e.z, e.x, ey + 0.12, e.z, 0.01); prayerFlags(b, m.x, my + 0.6, m.z, e.x, ey + 0.12, e.z); }
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, k * 2.1 + 0.4, 0.5, 0); quad(b, p.x, gh(ctx, p.x, p.z), p.z, rng() * 6, 0.9, { body: '#3a2e28', head: '#3a2e28', leg: '#2a2420', horns: '#e8e0d0', wool: true, len: 0.26, w: 0.13, h: 0.12, tall: 0.07 }); }
  for (let k = 0; k < 2; k++) { const p = loc(m.x, m.z, k * 3 + 1, 0.35, 0); person(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.7, { bodies: ['#c8202a', '#2a6ab0'], hat: '#3a3a3a', hatShape: 'cone' }); }
}

const LANDMARKS = [
  L('stepwell', 'Stufenbrunnen', TRI, 'mustard', buildStepwell),
  L('holi', 'Holi-Fest', LINE3, 'mustard', buildHoli),
  L('tigers', 'Tigerrevier', TRI, 'jungle', buildTigers),
  L('jungletemple', 'Dschungeltempel', BENT, 'jungle', buildJungleTemple),
  L('wedding', 'Hochzeitszug', LINE3, 'village', buildWedding),
  L('banyancouncil', 'Dorfbaum', TRI, 'village', buildBanyanCouncil),
  L('mausoleum', 'Marmormausoleum', RHOMB, 'city', buildMausoleum),
  L('bazaar', 'Basar', LINE3, 'city', buildBazaar),
  L('ghats', 'Ghats', LINE3, 'river', buildGhats),
  L('houseboat', 'Hausboot', LINE3, 'river', buildHouseboat),
  L('monastery', 'Bergkloster', BENT, 'himalaya', buildMonastery),
  L('prayerpass', 'Gebetsfahnen-Pass', TRI, 'himalaya', buildPrayerPass),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'himalaya') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniqueTractor(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0), ry = 0.5;
  b.add('box', '#c8202a', 0, y + 0.08, 0, 0.18, 0.12, 0.32, ry);
  b.add('box', '#c8202a', loc(0, 0, ry, 0, -0.08).x, y + 0.2, loc(0, 0, ry, 0, -0.08).z, 0.16, 0.12, 0.14, ry);
  b.add('box', '#f0d020', loc(0, 0, ry, 0, -0.08).x, y + 0.32, loc(0, 0, ry, 0, -0.08).z, 0.2, 0.012, 0.18, ry);
  for (const s of [-1, 1]) { lying(b, 'cyl16', '#1a1a1a', loc(0, 0, ry, s * 0.11, -0.1).x, y + 0.1, loc(0, 0, ry, s * 0.11, -0.1).z, 0.2, 0.05, ry); lying(b, 'cyl16', '#1a1a1a', loc(0, 0, ry, s * 0.1, 0.12).x, y + 0.06, loc(0, 0, ry, s * 0.1, 0.12).z, 0.12, 0.04, ry); }
  person(b, loc(0, 0, ry, 0, -0.08).x, y + 0.14, loc(0, 0, ry, 0, -0.08).z, rng, 0.55, { body: '#f0f0f0', hat: SAFFRON, skin: '#a8785a' });
  for (let i = 0; i < 14; i++) { const [x, z] = inHex(rng, 0.62); if (Math.hypot(x, z) > 0.3) b.add('puff', pick(rng, MUSTARD), x, gh(ctx, x, z) + 0.04, z, 0.13, 0.07, 0.12); }
}
function uniquePeacock(b, rng, top, ctx) { peacock(b, 0, gh(ctx, 0, 0), 0, 0.4, 3, true); banyan(b, -0.4, gh(ctx, -0.4, -0.35), -0.35, 0.8, rng); }
function uniqueSacredCow(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  quad(b, 0, y, 0, 0.6, 2.2, COW);
  for (let k = 0; k < 10; k++) b.add('sphere', SAFFRON, loc(0, 0, 0.6, Math.cos(k / 9 * Math.PI) * 0.1, 0.24).x, y + 0.3 + Math.sin(k / 9 * Math.PI) * -0.05, loc(0, 0, 0.6, Math.cos(k / 9 * Math.PI) * 0.1, 0.24).z, 0.03);
  indian(b, 0.35, gh(ctx, 0.35, 0.3), 0.3, rng);
}
function uniqueRickshaw(b, rng, top, ctx) { rickshaw(b, 0, gh(ctx, 0, 0), 0, 0.6, 2.4, rng); indian(b, 0.35, gh(ctx, 0.35, 0.35), 0.35, rng); }
function uniqueFloatingLamps(b, rng, top) {
  for (let k = 0; k < 40; k++) { const [x, z] = inHex(rng, 0.6); b.add('cyl8', '#c8a060', x, top, z, 0.05, 0.014, 0.05); b.add('cone8', '#ffb040', x, top + 0.014, z, 0.025, 0.05, 0.025); }
  for (let k = 0; k < 8; k++) { const [x, z] = inHex(rng, 0.5); b.add('cone8', '#f0a0c0', x, top, z, 0.08, 0.04, 0.08); }
}
function uniqueStupa(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.6, 0.6, 0, '#8a847a');
  stupa(b, 0, y, 0, 2.2);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.785, e = loc(0, 0, a, 0.6, 0), ey = gh(ctx, e.x, e.z); rod(b, '#6a5a4a', e.x, ey, e.z, e.x, ey + 0.15, e.z, 0.01); prayerFlags(b, 0, y + 0.85, 0, e.x, ey + 0.15, e.z); }
}

const RIM = (b) => ({
  mustard: (x, y, z, rng, s) => b.add('puff', pick(rng, MUSTARD), x, y + 0.04, z, 0.12 * s, 0.07 * s, 0.11 * s),
  jungle: (x, y, z, rng, s) => bush(b, x, y, z, 0.9 * s, rng, JUNGLE),
  village: (x, y, z, rng, s) => { if (rng() < 0.3) quad(b, x, y, z, rng() * 6, 0.6 * s, COW); },
  city: (x, y, z, rng, s) => { if (rng() < 0.5) b.add('cone8', pick(rng, ['#f08a20', '#e0306a']), x, y, z, 0.05 * s, 0.06 * s, 0.05 * s); },
  river: (x, y, z, rng, s, g) => { if (g.s > 0.4) b.add('cone8', '#f0a0c0', x, y, z, 0.06 * s, 0.04 * s, 0.06 * s); },
  himalaya: (x, y, z, rng, s) => b.add('boulder', '#8a847a', x, y - 0.02, z, 0.1 * s, 0.07 * s, 0.1 * s, rng() * 6),
});
const withRim = withRimOf(RIM);

const indiaAir = makeAmbient([
  { n: 70, W: 36, H: 1.4, size: 0.035, speed: [-0.01, 0.01], sway: 1.2, opacity: 0.85, color: '#f08a20', flutter: 1.2, y0: 0.1 },
  { n: 50, W: 36, H: 1.4, size: 0.035, speed: [-0.01, 0.01], sway: 1.2, opacity: 0.85, color: '#e0306a', flutter: 1.2, y0: 0.1 },
]);

export default {
  id: 'indien',
  name: 'Indien',
  blurb: 'Paläste, Ghats, Himalaya',
  badge: ['#fdba74', '#f97316', '#9a3412'],
  glyph: 'lotus',
  ink: '#FFFFFF',
  background: '#d8c4b0',
  frontierColor: '#ffffff',
  slotColor: '#fff4e6',
  frameColor: '#b07a4a',
  defaultType: 'mustard',
  start: ['mustard', 'jungle', 'village', 'city', 'river', 'himalaya', 'mustard'],
  waterType: 'river',
  mountainType: 'himalaya',
  relief: { low: '#6a6a3a', rock: '#8a847a', dark: '#5a5650', snow: '#f8f8fa', wet: '#4a4a3a', flower: '#7a8a40', lush: '#3a6a30' },
  affinity: { jungle: 'green', mustard: 'flower', village: 'green', river: 'wet' },
  shore: '#c8b490',
  terrains: {
    mustard: { surface: 'grass', name: 'Senffeld', glyph: 'flower', ink: '#FFFBE0', rough: 0.9, color: '#9a9a3a', side: '#6a5a32', ui: '#e0b818', weight: 19, deco: decoMustard },
    jungle: { surface: 'moss', name: 'Dschungel', glyph: 'monstera', ink: '#E8FFE8', rough: 0.92, color: '#3a5a2e', side: '#4a3a2a', ui: '#2e7a3a', weight: 18, deco: decoJungle },
    village: { surface: 'dirt', name: 'Lehmdorf', glyph: 'hut', ink: '#FFF4E8', rough: 0.88, color: '#b89a6a', side: '#7a5a3a', ui: '#b8845a', weight: 16, deco: decoVillage },
    city: { surface: 'dirt', name: 'Palaststadt', glyph: 'dome', ink: '#FFF0F4', rough: 0.88, color: '#c8a080', side: '#8a6040', ui: '#d0607a', weight: 16, deco: decoCity },
    river: { surface: 'sand', name: 'Heiliger Fluss', glyph: 'wave', ink: '#E8FAFF', rough: 0.1, color: RIVER, side: '#4a5a4a', ui: '#3a8a8a', height: 0.14, weight: 16, deco: decoRiver },
    himalaya: { surface: 'rock', name: 'Himalaya', glyph: 'mountain', ink: '#F4F8FF', rough: 0.85, color: '#8a847a', side: '#5a5650', ui: '#5a6270', weight: 12, deco: decoHimalaya },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { mustard: 'Goldene Felder', jungle: 'Wildnis', village: 'Dörferland', city: 'Maharadscha-Stadt', river: 'Strom', himalaya: 'Dach der Welt' },
  uniqueBase: { color: '#b89a6a', side: '#7a5a3a' },
  uniques: [
    { id: 'tractor', name: 'Bunter Traktor', likes: 'mustard', mult: 2, build: uniqueTractor },
    { id: 'peacock', name: 'Pfau', likes: 'jungle', mult: 2, build: uniquePeacock },
    { id: 'sacredcow', name: 'Heilige Kuh', likes: 'village', mult: 2, build: uniqueSacredCow },
    { id: 'rickshaw', name: 'Autorikscha', likes: 'city', mult: 2, build: uniqueRickshaw },
    { id: 'floatinglamps', name: 'Schwimmende Lichter', likes: 'river', mult: 3, build: uniqueFloatingLamps },
    { id: 'stupa', name: 'Stupa', likes: 'himalaya', mult: 2, build: uniqueStupa, pad: 0.55 },
  ].map(withRim),
  ambient: indiaAir,
  water: { absorb: [6, 2.6, 3.0], deep: '#2a4a40', mix: 0.34, gain: 0.36 },
  // Himmel/Licht: dunstige Wärme, goldener Abend
  sky: { top: '#4a80c0', mid: '#b8cce0', horizon: '#f4d8b8', fog: '#ecd8bc', sun: '#ffd8a0', fill: '#d8c8b8', rim: '#ffb880', clouds: '#fff8f0' },
  surfaces: {
    '#ffd45e': [0.5, 0, 1], '#ffb040': [0.4, 0, 1], '#d8b25a': [0.3, 1, 0], '#f4f2ee': [0.3, 0, 0], '#e8e4dc': [0.35, 0, 0],
    '#5a8a8a': [0.1, 0, 0], '#5a9ab0': [0.1, 0, 0], '#4a8a7a': [0.1, 0, 0], '#3a5a6a': [0.1, 0, 0], '#1a5aa8': [0.3, 0.3, 0], '#2a8a5a': [0.3, 0.3, 0],
  },
  en: {
    name: 'India',
    blurb: 'Palaces, ghats, Himalaya',
    terrains: { mustard: 'Mustard field', jungle: 'Jungle', village: 'Mud village', city: 'Palace city', river: 'Sacred river', himalaya: 'Himalaya' },
    clusters: { mustard: 'Golden fields', jungle: 'Wilderness', village: 'Village land', city: 'Maharaja city', river: 'Great river', himalaya: 'Roof of the world' },
    supers: {
      stepwell: 'Stepwell', holi: 'Holi Festival', tigers: 'Tiger Reserve', jungletemple: 'Jungle Temple',
      wedding: 'Wedding Procession', banyancouncil: 'Village Tree', mausoleum: 'Marble Mausoleum', bazaar: 'Bazaar',
      ghats: 'Ghats', houseboat: 'Houseboat', monastery: 'Mountain Monastery', prayerpass: 'Prayer Flag Pass',
    },
    uniques: { tractor: 'Painted Tractor', peacock: 'Peacock', sacredcow: 'Sacred Cow', rickshaw: 'Auto Rickshaw', floatinglamps: 'Floating Lamps', stupa: 'Stupa' },
  },
};
