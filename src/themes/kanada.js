// Land "Herbst in Kanada": flammend rote Ahornwälder, Mischwald mit goldenen Espen und dunklen Fichten,
// Kürbisfarmen mit roten Scheunen, bunte Holzstädtchen mit Kirchturm, klare Seen mit Kanus und Biberburgen
// und die schneebedeckten Rocky Mountains. In der Luft wirbelt Herbstlaub.
import { pick, inHex, loc } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { rod, gh, footing, boulders, steam, adaptiveRim, nearType, shade, lying, windowAt } from './kit.js';
import { makeAmbient } from './ambient.js';

const MAPLE = ['#c8402a', '#d9572a', '#b8301f', '#e0702e', '#a82a1e'];
const GOLD = ['#e0a82a', '#d9b23a', '#c8901f', '#ecc04a'];
const SPRUCE = ['#2a4a34', '#2f5238', '#24402e'];
const BARK = '#5a4232', BIRCH = '#e9e4d8';
const HAY = '#d9b860', PUMPKIN = ['#e0701e', '#d9641a', '#ec8a2a'];
const BARN = '#9a2f24', BARN_D = '#7a241c';
const CLAP = ['#c8402a', '#2f5f8a', '#e0b84a', '#efe9dc', '#3f7a55', '#8a5a9a', '#e8a07a'];
const TRIM = '#f4f0e6', ROOF = ['#3a3e44', '#4a3f38', '#5a3a30', '#2f3a40'];
const STONE = ['#8a8a86', '#7a7a76', '#9a9690'];
const SKIN = '#f0c8a8';
const CLOTHES = ['#b8302a', '#2f4f8f', '#3f6a3a', '#d9a33a', '#5a3d2b', '#2a2a2e'];
const LAKE = '#2f6f88';
const ROAD = '#b8a888', ROAD_EDGE = '#9a8a6c';
const LIT = '#ffcf6a';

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

// Mensch mit Holzfällerhemd, Mütze und Hose
function person(b, x, y, z, rng, s = 1, color) {
  const c = color || pick(rng, CLOTHES), ry = rng() * 6;
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.022 * s, 0); b.add('cyl6', '#2f3a4a', l.x, y, l.z, 0.034 * s, 0.11 * s, 0.034 * s); }
  b.add('cyl16', c, x, y + 0.1 * s, z, 0.1 * s, 0.11 * s, 0.075 * s);
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.06 * s, 0); b.add('cyl6', c, l.x, y + 0.11 * s, l.z, 0.028 * s, 0.09 * s, 0.028 * s, 0, 0, k * 0.15); }
  b.add('sphere', SKIN, x, y + 0.25 * s, z, 0.058 * s);
  b.add('dome', pick(rng, ['#b8302a', '#2a2a2e', '#d9a33a', '#2f4f8f']), x, y + 0.265 * s, z, 0.068 * s, 0.06 * s, 0.068 * s);
}

// Zuckerahorn: kräftiger Stamm, runde flammende Krone aus mehreren Wolken
function maple(b, x, y, z, s, rng, cols = MAPLE) {
  const ry = rng() * 6, h = (0.34 + rng() * 0.1) * s;
  rod(b, BARK, x, y, z, x, y + h, z, 0.055 * s, 'cyl16');
  for (let k = 0; k < 3; k++) { const e = loc(x, z, ry + k * 2.1, 0.14 * s, 0); rod(b, BARK, x, y + h * 0.8, z, e.x, y + h * 1.25, e.z, 0.025 * s); }
  for (let k = 0; k < 4; k++) {
    const e = loc(x, z, ry + k * 1.6, (0.1 + rng() * 0.05) * s, 0);
    b.add('puff', pick(rng, cols), e.x, y + h * (1.15 + rng() * 0.3), e.z, (0.26 + rng() * 0.08) * s, (0.22 + rng() * 0.06) * s, (0.25 + rng() * 0.08) * s, rng() * 6);
  }
  b.add('puff', pick(rng, cols), x, y + h * 1.65, z, 0.24 * s, 0.2 * s, 0.22 * s, ry);
}
// Laub am Boden
function leaves(b, x, y, z, rng, r = 0.3, n = 6, cols = MAPLE.concat(GOLD)) {
  for (let i = 0; i < n; i++) { const [px, pz] = inHex(rng, r); b.add('cyl6', pick(rng, cols), x + px, y + 0.002, z + pz, 0.06, 0.004, 0.05, rng() * 6); }
}
// Fichte: schlanker dunkler Kegel aus Etagen, optional Schnee
function spruce(b, x, y, z, s, rng, snow = 0) {
  rod(b, BARK, x, y, z, x, y + 0.12 * s, z, 0.03 * s);
  const n = 4;
  for (let i = 0; i < n; i++) {
    const t = i / n, w = (0.3 - t * 0.2) * s, yy = y + (0.08 + t * 0.5) * s;
    b.add('cone8', pick(rng, SPRUCE), x, yy, z, w, 0.22 * s, w, rng() * 6);
    if (snow > 0 && rng() < snow) b.add('cone8', '#eef2f6', x, yy + 0.09 * s, z, w * 0.7, 0.12 * s, w * 0.7, rng() * 6);
  }
}
// Espe / Birke: weißer Stamm, goldene schmale Krone
function aspen(b, x, y, z, s, rng) {
  rod(b, BIRCH, x, y, z, x, y + 0.5 * s, z, 0.025 * s, 'cyl8');
  for (let k = 0; k < 3; k++) b.add('box', '#3a3a36', x, y + (0.1 + k * 0.12) * s, z, 0.027 * s, 0.01, 0.027 * s, rng() * 6);
  b.add('puff', pick(rng, GOLD), x, y + 0.45 * s, z, 0.2 * s, 0.32 * s, 0.2 * s, rng() * 6);
  b.add('puff', pick(rng, GOLD), x + 0.03 * s, y + 0.62 * s, z, 0.14 * s, 0.18 * s, 0.14 * s, rng() * 6);
}

// Holzhaus mit Stülpschalung (Clapboard), weißen Ecken, Fenstern, Veranda, Satteldach mit Kamin
function clapHouse(b, x, y, z, w, d, h, ry, rng, o = {}) {
  const C = o.color || pick(rng, CLAP);
  b.add('box', STONE[1], x, y - 0.02, z, w + 0.02, 0.05, d + 0.02, ry);
  b.add('box', C, x, y + 0.03, z, w, h - 0.03, d, ry);
  for (let k = 1; k < Math.round(h / 0.03); k++) b.add('box', shade(C, 0.82), x, y + 0.03 + k * 0.03, z, w + 0.005, 0.004, d + 0.005, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * w / 2, sz * d / 2); b.add('box', TRIM, p.x, y + 0.03, p.z, 0.02, h - 0.03, 0.02, ry); }
  const floors = Math.max(1, Math.round(h / 0.17));
  const nw = Math.max(1, Math.round(w / 0.14));
  for (let f = 0; f < floors; f++) for (let i = 0; i < nw; i++) {
    if (f === 0 && i === 0 && nw > 1) continue;
    const p = loc(x, z, ry, -w / 2 + ((i + 0.5) * w) / nw, d / 2 + 0.006);
    windowAt(b, p.x, y + (h * (f + 0.55)) / floors, p.z, ry, 0.06, 0.08, TRIM, rng() < 0.4 ? LIT : '#5a6a78', o.shutter ? '#2a3a2a' : null);
  }
  { const p = loc(x, z, ry, nw > 1 ? -w / 2 + w / nw / 2 : 0, d / 2 + 0.008); b.add('box', o.door || '#3a2a22', p.x, y + 0.03, p.z, 0.07, 0.14, 0.01, ry); }
  if (o.porch ?? rng() < 0.5) {
    const p = loc(x, z, ry, 0, d / 2 + 0.07);
    b.add('box', '#8a6a4a', p.x, y, p.z, w * 0.9, 0.03, 0.14, ry);
    for (const k of [-1, 1]) { const q = loc(p.x, p.z, ry, k * w * 0.42, 0.06); b.add('box', TRIM, q.x, y + 0.03, q.z, 0.015, 0.14, 0.015, ry); }
    b.add('box', pick(rng, ROOF), p.x, y + 0.17, p.z, w * 0.94, 0.015, 0.16, ry, -0.2);
  }
  const rh = h * 0.6, r = o.roof || pick(rng, ROOF);
  b.add('roof', shade(r, 0.8), x, y + h - 0.01, z, w * 1.12, rh * 1.01, d * 1.18 * 1.01, ry + Math.PI / 2);
  b.add('roof', r, x, y + h, z, w * 1.1, rh, d * 1.16, ry + Math.PI / 2);
  { const p = loc(x, z, ry, w * 0.3, -d * 0.15); b.add('box', '#8a4a3a', p.x, y + h + rh * 0.3, p.z, 0.05, rh * 0.8, 0.05, ry); }
}

// rote Scheune mit Gambreldach, weißen Kanten, großem Tor
function barn(b, x, y, z, w, d, h, ry) {
  b.add('box', BARN, x, y, z, w, h, d, ry);
  for (let k = 1; k < 8; k++) { const p = loc(x, z, ry, -w / 2 + k * w / 8, d / 2 + 0.004); b.add('box', BARN_D, p.x, y, p.z, 0.006, h, 0.004, ry); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * w / 2, sz * d / 2); b.add('box', TRIM, p.x, y, p.z, 0.02, h, 0.02, ry); }
  const door = loc(x, z, ry, 0, d / 2 + 0.006);
  b.add('box', BARN_D, door.x, y, door.z, w * 0.4, h * 0.7, 0.006, ry);
  b.add('box', TRIM, door.x, y + h * 0.35, door.z, w * 0.42, 0.015, 0.008, ry);
  for (const k of [-1, 1]) b.add('box', TRIM, door.x, y + h * 0.35, door.z, w * 0.42 * 1.08, 0.012, 0.008, ry, 0, k * 0.85);
  // Gambreldach: steiles Unterteil, flaches Oberteil
  b.add('roof', '#3a3e44', x, y + h - 0.005, z, w * 1.08, h * 0.35, d * 1.06, ry + Math.PI / 2);
  b.add('roof', '#3a3e44', x, y + h + h * 0.3, z, w * 0.62, h * 0.24, d * 1.06, ry + Math.PI / 2);
  { const p = loc(x, z, ry, 0, d / 2 + 0.01); b.add('box', TRIM, p.x, y + h + 0.05, p.z, 0.12, 0.1, 0.01, ry); }
}
function silo(b, x, y, z, s = 1) {
  b.add('cyl16', '#b8b4aa', x, y, z, 0.22 * s, 0.6 * s, 0.22 * s);
  for (let k = 1; k < 6; k++) b.add('cyl16', '#9a968e', x, y + k * 0.1 * s, z, 0.225 * s, 0.008, 0.225 * s);
  b.add('dome', '#8a8e94', x, y + 0.6 * s, z, 0.22 * s, 0.12 * s, 0.22 * s);
}
function hayBale(b, x, y, z, ry, s = 1) { lying(b, 'cyl16', HAY, x, y + 0.05 * s, z, 0.1 * s, 0.1 * s, ry); }
function pumpkin(b, x, y, z, s, rng) {
  const C = pick(rng, PUMPKIN);
  for (let k = 0; k < 4; k++) b.add('sphere', C, x + Math.cos(k * 1.57) * 0.012 * s, y + 0.035 * s, z + Math.sin(k * 1.57) * 0.012 * s, 0.07 * s, 0.06 * s, 0.07 * s);
  b.add('cyl6', '#5a6a2a', x, y + 0.06 * s, z, 0.012 * s, 0.025 * s, 0.012 * s);
}
function canoe(b, rng, x, y, z, ry, s = 1, crew = true) {
  const C = pick(rng, ['#c8402a', '#2f6a3a', '#d9a33a', '#8a5a3a']);
  b.add('sphere', C, x, y - 0.005, z, 0.09 * s, 0.05 * s, 0.5 * s, ry);
  b.add('sphere', '#4a3a2a', x, y + 0.012, z, 0.07 * s, 0.02 * s, 0.42 * s, ry);
  if (crew) for (const k of [-0.13, 0.13]) { const p = loc(x, z, ry, 0, k * s); person(b, p.x, y - 0.02, p.z, rng, 0.55 * s); rod(b, '#8a6a4a', p.x - 0.07, y + 0.1, p.z, p.x + 0.1, y - 0.03, p.z + 0.04, 0.008); }
}
function moose(b, rng, x, y, z, ry, s = 1) {
  const C = '#4a3226';
  for (const [lx, lz] of [[-0.1, -0.04], [-0.1, 0.04], [0.1, -0.04], [0.1, 0.04]]) { const p = loc(x, z, ry, lx * s, lz * s); b.add('cyl6', '#3a2a20', p.x, y, p.z, 0.025 * s, 0.22 * s, 0.025 * s); }
  b.add('sphere', C, x, y + 0.28 * s, z, 0.32 * s, 0.15 * s, 0.14 * s, ry);
  const h = loc(x, z, ry, 0.2 * s, 0);
  b.add('box', C, h.x, y + 0.32 * s, h.z, 0.14 * s, 0.07 * s, 0.07 * s, ry, 0, -0.4);
  for (const k of [-1, 1]) { const a = loc(h.x, h.z, ry, -0.03 * s, k * 0.07 * s); b.add('box', '#c9b28a', a.x, y + 0.39 * s, a.z, 0.12 * s, 0.01, 0.09 * s, ry, k * 0.3); }
}
function cabin(b, ctx, x, z, w, d, ry, rng, y = null) {
  // Blockhütte aus Rundhölzern mit Steinkamin
  const yy = y ?? footing(b, ctx, x, z, w, d, ry, STONE[1]);
  const h = 0.2;
  for (let k = 0; k < 6; k++) {
    for (const s of [-1, 1]) { const p = loc(x, z, ry, 0, s * d / 2); lying(b, 'cyl16', k % 2 ? '#7a5636' : '#8a6440', p.x, yy + 0.02 + k * 0.032, p.z, 0.034, w + 0.06, ry); }
    for (const s of [-1, 1]) { const p = loc(x, z, ry, s * w / 2, 0); lying(b, 'cyl16', k % 2 ? '#8a6440' : '#7a5636', p.x, yy + 0.036 + k * 0.032, p.z, 0.034, d + 0.06, ry + Math.PI / 2); }
  }
  b.add('box', '#7a5636', x, yy, z, w, h, d, ry);
  { const p = loc(x, z, ry, 0, d / 2 + 0.018); b.add('box', '#3a2a22', p.x, yy, p.z, 0.07, 0.14, 0.01, ry); windowAt(b, loc(p.x, p.z, ry, w * 0.28, 0).x, yy + 0.11, loc(p.x, p.z, ry, w * 0.28, 0).z, ry, 0.06, 0.06, '#efe6d6', LIT); }
  b.add('roof', '#3a3e44', x, yy + h, z, w * 1.25, 0.16, d * 1.3, ry + Math.PI / 2);
  const c = loc(x, z, ry, -w / 2 - 0.02, 0);
  b.add('box', pick(rng, STONE), c.x, yy, c.z, 0.08, h + 0.22, 0.1, ry);
  steam(b, c.x, yy + h + 0.24, c.z, rng, 2, 0.25, '#c8ccd2');
  return yy;
}

// ---------- Deko pro Feldart ----------
function decoMaple(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.45 * c.grow;
  const n = c.level === 6 ? 6 : count(c, c.level >= 3 ? 5 : 4);
  for (const [x, z] of spreadIn(c, n, 0.3 * (0.9 + 0.2 * c.grow))) {
    const sp = nearType(c, x, z, ['taiga', 'rockies']);
    if (rng() < sp * 0.5) spruce(b, x, top, z, 0.8, rng);
    else maple(b, x, top, z, (0.75 + rng() * 0.3) * g, rng, rng() < 0.25 ? GOLD : MAPLE);
    leaves(b, x, top, z, rng, 0.3, 5);
  }
  if (c.grow > 0.3 && c.frac >= 0.5) { for (let i = 0; i < 4 + 6 * c.grow; i++) { const [x, z] = c.pt(); leaves(b, x, top, z, rng, 0.2, 6); } }
  if (c.level === 6) {
    // Ahornsirup: Eimer an den Stämmen
    for (let i = 0; i < 3; i++) { const [x, z] = c.pt(); b.add('cyl16', '#9aa0a6', x, top + 0.1, z, 0.05, 0.06, 0.05); b.add('cyl6', BARK, x - 0.03, top, z, 0.04, 0.22, 0.04); }
  }
}

function decoTaiga(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.45 * c.grow;
  const n = c.level === 6 ? 8 : count(c, c.level >= 3 ? 7 : 5);
  for (const [x, z] of spreadIn(c, n, 0.22 * (0.9 + 0.2 * c.grow))) {
    const mp = nearType(c, x, z, ['maple']);
    const r = rng();
    if (r < 0.3 + mp * 0.3) aspen(b, x, top, z, (0.8 + rng() * 0.3) * g, rng);
    else if (r < 0.38 + mp * 0.4) maple(b, x, top, z, 0.7 * g, rng);
    else spruce(b, x, top, z, (0.85 + rng() * 0.35) * g, rng, nearType(c, x, z, ['rockies']) * 0.8);
  }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); if (rng() < 0.5) b.add('boulder', pick(rng, STONE), x, top, z, 0.12, 0.07, 0.1, rng() * 6); else lying(b, 'cyl16', BARK, x, top + 0.02, z, 0.04, 0.3, rng() * 6); }
  if (c.level === 6 && rng() < 0.7) { const [x, z] = c.pt(); moose(b, rng, x, top, z, rng() * 6, 0.85); }
}

function decoFarm(b, c) {
  const { rng, top } = c;
  const ry = (c.idxs[0] || 0) * 0.35 + 0.2;
  const kind = c.frac < 1 ? 1 : Math.floor(rng() * 2);
  if (kind === 0) {
    // abgeerntetes Feld mit Strohrundballen
    for (let r = -3; r <= 3; r++) { const p = loc(0, 0, ry, 0, r * 0.18); b.add('box', shade(HAY, 0.88), p.x, top + 0.002, p.z, 1.3, 0.004, 0.05, ry); }
    for (const [x, z] of spreadIn(c, 5 + Math.round(4 * c.grow), 0.22)) hayBale(b, x, top, z, ry + (rng() - 0.5) * 0.4);
  } else {
    // Kürbisfeld: Ranken und Kürbisse
    for (let i = 0; i < count(c, 14 + 10 * c.grow); i++) {
      const [x, z] = c.pt();
      b.add('cyl16', '#5a6a2a', x, top + 0.002, z, 0.12, 0.006, 0.1);
      if (rng() < 0.75) pumpkin(b, x, top, z, 0.8 + rng() * 0.6, rng);
    }
  }
  if (c.frac >= 0.5 && rng() < 0.4) {
    // Vogelscheuche
    const [x, z] = c.pt();
    rod(b, '#6a4a2e', x, top, z, x, top + 0.34, z, 0.015);
    b.add('box', '#6a4a2e', x, top + 0.26, z, 0.26, 0.015, 0.015, rng() * 6);
    b.add('box', '#b8302a', x, top + 0.18, z, 0.1, 0.12, 0.06);
    b.add('sphere', HAY, x, top + 0.32, z, 0.06);
    b.add('cone8', '#6a5a3a', x, top + 0.35, z, 0.14, 0.06, 0.14);
  }
  if (c.level === 6 && rng() < 0.3) { const [x, z] = c.pt(); barn(b, x, top, z, 0.34, 0.26, 0.2, ry); }
}

// Holzstadt: Straßen zu Nachbarstädten, bunte Häuser an den Straßen, Ahorn dazwischen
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
  const rw = 0.11 + 0.04 * c.grow;
  for (const i of exits) {
    const a = edgeAngle(i), ex = Math.cos(a) * 0.866, ez = Math.sin(a) * 0.866;
    const len = Math.hypot(ex - hx, ez - hz), ang = -Math.atan2(ez - hz, ex - hx);
    b.add('box', ROAD_EDGE, (hx + ex) / 2, top - 0.004, (hz + ez) / 2, len, 0.014, rw + 0.05, ang);
    b.add('box', ROAD, (hx + ex) / 2, top, (hz + ez) / 2, len, 0.014, rw, ang);
    roads.push([hx, hz, ex, ez]);
  }
  b.add('cyl16', ROAD, hx, top, hz, rw + 0.08, 0.014, rw + 0.08);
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
    // weiße Holzkirche mit Turm
    const ry = facing(0.28, 0.22);
    clapHouse(b, 0.28, top, 0.22, 0.24, 0.36, 0.22, ry, rng, { color: TRIM, roof: '#3a3e44', porch: false });
    const t = loc(0.28, 0.22, ry, 0, 0.2);
    b.add('box', TRIM, t.x, top, t.z, 0.12, 0.42, 0.12, ry);
    b.add('box', '#3a3e44', t.x, top + 0.42, t.z, 0.13, 0.02, 0.13, ry);
    b.add('box', TRIM, t.x, top + 0.44, t.z, 0.09, 0.1, 0.09, ry);
    b.add('cone4', '#3a3e44', t.x, top + 0.54, t.z, 0.13, 0.28, 0.13, ry + Math.PI / 4);
  }
  const g = c.grow;
  const n = c.level === 6 ? 4 : count(c, 3 + rng() * 1.5 + g);
  const pts = spreadIn(c, n, 0.3 + 0.16 * g, (x, z) => {
    const d = nearRoad(x, z);
    return d > rw / 2 + 0.16 + 0.12 * g && d < 0.52 + 0.1 * g && (c.level !== 6 || Math.hypot(x - 0.28, z - 0.22) > 0.38);
  });
  for (const [x, z] of pts) {
    const w = (0.24 + rng() * 0.06) * (1 + 0.7 * g);
    const h = (0.17 + rng() * 0.06) * (1 + 3 * g * g * (0.55 + rng() * 0.45));
    clapHouse(b, x, top, z, w, (0.2 + rng() * 0.05) * (1 + 0.5 * g), h, facing(x, z), rng);
  }
  if (c.frac >= 0.5) for (let i = 0; i < 2; i++) { const [x, z] = c.pt(); if (nearRoad(x, z) > 0.18) maple(b, x, top, z, 0.55, rng); }
  if (rng() < 0.5) { const [x, z] = c.pt(); if (nearRoad(x, z) < 0.15) person(b, x, top, z, rng, 0.7); }
}

function decoLake(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    const [x, z] = c.pt();
    if (rng() < 0.75) {
      // Felsinsel mit Fichten
      b.add('boulder', '#6a6a66', x, top - 0.08, z, 0.5, 0.2, 0.42, rng() * 6);
      for (let k = 0; k < 3; k++) spruce(b, x + (rng() - 0.5) * 0.2, top + 0.04, z + (rng() - 0.5) * 0.16, 0.6, rng);
    } else {
      // Wasserflugzeug
      const ry = rng() * 6;
      for (const k of [-1, 1]) { const p = loc(x, z, ry, k * 0.08, 0); b.add('sphere', '#e9e4d8', p.x, top, p.z, 0.04, 0.03, 0.3, ry); }
      b.add('box', '#d9a33a', x, top + 0.1, z, 0.08, 0.08, 0.32, ry);
      b.add('box', '#d9a33a', x, top + 0.15, z, 0.6, 0.012, 0.1, ry);
      { const t = loc(x, z, ry, 0, -0.18); b.add('box', '#d9a33a', t.x, top + 0.14, t.z, 0.012, 0.1, 0.06, ry); }
    }
    return;
  }
  const r = rng();
  if (r < 0.3) { const [x, z] = c.pt(); canoe(b, rng, x, top, z, rng() * 6); }
  else if (r < 0.5) {
    // Seetaucher
    const [x, z] = c.pt();
    b.add('sphere', '#2a2a2e', x, top, z, 0.05, 0.03, 0.09, rng() * 6);
    b.add('sphere', '#1f2a24', x, top + 0.04, z + 0.05, 0.025);
  }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.pt(); if (rng() < 0.5) b.add('cyl16', '#4f6a3a', x, top + 0.004, z, 0.08, 0.004, 0.08); }
}

// Rocky Mountains: das Relief ist das Gebirge. Hier Fichtenwald unten, Espen neben dem Mischwald, Geröll, Bergziegen.
function decoRockies(b, c) {
  const { rng } = c;
  for (let i = 0; i < count(c, 8); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.s > 0.05) continue;
    const fo = nearType(c, x, z, ['taiga', 'maple']);
    if (g.e < 0.9 + 0.6 * fo && rng() < 0.5 + 0.4 * fo) {
      if (rng() < nearType(c, x, z, ['maple']) * 0.7) maple(b, x, g.h - 0.02, z, 0.55, rng, rng() < 0.5 ? GOLD : MAPLE);
      else spruce(b, x, g.h - 0.02, z, 0.65 + rng() * 0.25, rng, g.e > 1 ? 0.7 : 0.1);
    } else if (g.e < 2.2) { const s = 0.07 + rng() * 0.1; b.add('boulder', pick(rng, STONE), x, g.h - 0.02, z, s, s * 0.7, s, rng() * 6); }
  }
  if (c.frac === 1 && rng() < 0.3) {
    // Schneeziege auf einem Felsvorsprung
    const [x, z] = c.raw(), g = c.ground(x, z);
    if (g.s < 0.05 && g.e > 0.8) { const ry = rng() * 6; b.add('box', '#f2f0ea', x, g.h + 0.05, z, 0.12, 0.07, 0.06, ry); const h = loc(x, z, ry, 0.08, 0); b.add('box', '#f2f0ea', h.x, g.h + 0.1, h.z, 0.04, 0.05, 0.035, ry); for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.04, 0); b.add('cyl6', '#e8e4da', l.x, g.h, l.z, 0.012, 0.05, 0.012); } }
  }
}

const edgeDeco = {
  maple(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.45) return;
    const t = (rng() - 0.5) * 0.5;
    const px = x + Math.cos(ang + Math.PI / 2) * t, pz = z + Math.sin(ang + Math.PI / 2) * t;
    const g = ctx.ground(px, pz);
    if (g.s > 0.05 || g.e > 0.05) return;
    maple(b, px, g.h, pz, ((big ? 0.8 : 0.65) + rng() * 0.2) * (1 + 0.3 * ctx.grow), rng);
  },
  taiga(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.5) return;
    const g = ctx.ground(x, z);
    if (g.s > 0.05 || g.e > 0.05) return;
    spruce(b, x, g.h, z, (big ? 0.9 : 0.75) * (1 + 0.3 * ctx.grow), rng);
  },
};

// ---------- Speziallandschaften ----------
const TRAIL = { color: '#8a7a5a', det: [0, 0.4, 0.2, 0] };
const pathPads = (path, r, paint) => path.slice(1).map(([x, z], i) => ({ ax: path[i][0], az: path[i][1], bx: x, bz: z, r, fall: 0.05, flat: false, paint: paint.color, det: paint.det }));
function serpentine(from, to, n = 10, amp = 0.24) {
  const dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz), path = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * 0.85, w = Math.sin(t * Math.PI * 3) * amp * (1 - t); path.push([from.x + dx * t - (dz / L) * w, from.z + dz * t + (dx / L) * w]); }
  return path;
}

// --- Ahornwald ---
function buildSugarShack(b, pts, rng, ctx) {
  // Zuckerhütte: Blockhütte mit Dampf aus dem Siedehaus, Schläuche zwischen den Ahornbäumen, Pferdeschlitten mit Fass
  const o = pts[0], ry = axis(pts[0], pts[1]);
  const y = cabin(b, ctx, o.x, o.z, 0.5, 0.36, ry, rng);
  { const q = loc(o.x, o.z, ry, 0, 0); b.add('box', '#3a3e44', q.x, y + 0.36, q.z, 0.18, 0.08, 0.14, ry); steam(b, q.x, y + 0.44, q.z, rng, 4, 0.5, '#eef0f2'); }
  for (let i = 0; i < 4; i++) { const q = loc(o.x, o.z, ry, -0.2 + i * 0.13, 0.32); b.add('cyl16', '#8a5a2a', q.x, gh(ctx, q.x, q.z), q.z, 0.06, 0.08, 0.06); }
  const trees = [];
  for (const p of pts.slice(1)) for (const [x, z] of placeSpread(rng, 4, 0.32, 0.6)) { const X = p.x + x, Z = p.z + z, Y = gh(ctx, X, Z); maple(b, X, Y, Z, 1.0 + rng() * 0.25, rng); leaves(b, X, Y, Z, rng, 0.35, 8); trees.push({ x: X, y: Y + 0.12, z: Z }); b.add('cyl16', '#9aa0a6', X + 0.05, Y + 0.1, Z, 0.05, 0.06, 0.05); }
  // blaue Saftschläuche von Baum zu Baum
  for (let i = 0; i < trees.length - 1; i++) { const a = trees[i], e = trees[i + 1]; if (Math.hypot(a.x - e.x, a.z - e.z) < 0.8) rod(b, '#3f78c8', a.x, a.y, a.z, e.x, e.y, e.z, 0.006); }
  // Pferd mit Schlitten und Fass
  { const q = loc(o.x, o.z, ry, 0.55, 0.15), qy = gh(ctx, q.x, q.z);
    b.add('box', '#8a6a4a', q.x, qy + 0.04, q.z, 0.3, 0.03, 0.14, ry); lying(b, 'cyl16', '#7a5636', q.x, qy + 0.11, q.z, 0.1, 0.16, ry + Math.PI / 2);
    const h = loc(q.x, q.z, ry, 0.3, 0); for (const [lx, lz] of [[-0.08, -0.03], [-0.08, 0.03], [0.08, -0.03], [0.08, 0.03]]) { const l = loc(h.x, h.z, ry, lx, lz); b.add('cyl6', '#3a2a20', l.x, qy, l.z, 0.02, 0.16, 0.02); }
    b.add('box', '#5a3a28', h.x, qy + 0.2, h.z, 0.24, 0.1, 0.1, ry); const hd = loc(h.x, h.z, ry, 0.15, 0); b.add('box', '#5a3a28', hd.x, qy + 0.28, hd.z, 0.1, 0.06, 0.06, ry, 0, -0.5); }
  for (let i = 0; i < 3; i++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.4); person(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng, 0.7); }
}

function buildMapleRoad(b, pts, rng, ctx) {
  // Herbststraße: Landstraße mit Mittelstreifen durch einen Tunnel aus rotem und goldenem Laub, Oldtimer, Wanderer
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 1.5, mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2;
  const P = (t, o) => loc(mx, mz, ry, t, o);
  for (let i = 0; i < 18; i++) { const t = -L / 2 + (i + 0.5) * L / 18, q = P(t, 0), y = gh(ctx, q.x, q.z); b.add('box', '#4a4a4c', q.x, y, q.z, L / 18 + 0.01, 0.014, 0.26, ry); if (i % 2) b.add('box', '#e8c04a', q.x, y + 0.008, q.z, L / 36, 0.006, 0.016, ry); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const t = -L / 2 + 0.15 + i * (L - 0.3) / 8, q = P(t, s * (0.3 + rng() * 0.08)), y = gh(ctx, q.x, q.z);
    maple(b, q.x, y, q.z, 1.05 + rng() * 0.3, rng, i % 3 === 1 ? GOLD : MAPLE);
    leaves(b, q.x, y, q.z, rng, 0.3, 8);
  }
  // Oldtimer-Pickup
  { const q = P(-0.3, -0.06), y = gh(ctx, q.x, q.z); b.add('box', '#2f6a8a', q.x, y + 0.05, q.z, 0.34, 0.08, 0.15, ry); const c = loc(q.x, q.z, ry, 0.06, 0); b.add('box', '#2f6a8a', c.x, y + 0.13, c.z, 0.12, 0.08, 0.14, ry); b.add('box', '#9ac4d8', loc(c.x, c.z, ry, 0.061, 0).x, y + 0.15, loc(c.x, c.z, ry, 0.061, 0).z, 0.005, 0.05, 0.12, ry); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = loc(q.x, q.z, ry, sx * 0.11, sz * 0.075); lying(b, 'cyl16', '#1f1f22', w.x, y + 0.04, w.z, 0.07, 0.03, ry + Math.PI / 2); } for (let i = 0; i < 3; i++) pumpkin(b, loc(q.x, q.z, ry, -0.1 + (i - 1) * 0.04, 0).x, y + 0.09, loc(q.x, q.z, ry, -0.1, (i - 1) * 0.04).z, 0.7, rng); }
  for (let i = 0; i < 3; i++) { const q = P(0.4 + i * 0.15, 0.17); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.65); }
}

// --- Mischwald ---
function buildLoggingCamp(b, pts, rng, ctx) {
  // Holzfällerlager: Baumstämme gestapelt, Sägewerk mit Wasserrad, Blockhütten, Holzfäller mit Axt, Lagerfeuer
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e), m = mid(pts);
  cabin(b, ctx, a.x, a.z, 0.46, 0.34, ry + Math.PI / 2, rng);
  // Stammstapel
  for (let k = 0; k < 4; k++) for (let i = 0; i < 5 - k; i++) { const q = loc(m.x, m.z, ry, 0, -0.2 + (i + k * 0.5) * 0.09), qy = gh(ctx, q.x, q.z); lying(b, 'cyl16', k % 2 ? '#8a6440' : '#7a5636', q.x, qy + 0.045 + k * 0.08, q.z, 0.09, 0.6, ry); }
  // Sägebock mit Stamm und Arbeitern
  { const q = loc(m.x, m.z, ry, 0, 0.35), qy = gh(ctx, q.x, q.z); for (const k of [-1, 1]) { const s = loc(q.x, q.z, ry, k * 0.18, 0); b.add('box', '#6a4a2e', s.x, qy, s.z, 0.03, 0.12, 0.12, ry, 0.4); b.add('box', '#6a4a2e', s.x, qy, s.z, 0.03, 0.12, 0.12, ry, -0.4); } lying(b, 'cyl16', '#8a6440', q.x, qy + 0.13, q.z, 0.08, 0.5, ry); for (const k of [-1, 1]) person(b, loc(q.x, q.z, ry, k * 0.3, 0.1).x, qy, loc(q.x, q.z, ry, k * 0.3, 0.1).z, rng, 0.75, '#b8302a'); }
  // Sägewerk
  { const s = e, sy = footing(b, ctx, s.x, s.z, 0.5, 0.34, ry, STONE[1]); b.add('box', '#7a5636', s.x, sy, s.z, 0.5, 0.24, 0.34, ry); b.add('roof', '#3a3e44', s.x, sy + 0.24, s.z, 0.4, 0.14, 0.6, ry); const w = loc(s.x, s.z, ry, 0, 0.22); lying(b, 'torus', '#5a3d26', w.x, sy + 0.16, w.z, 0.3, 0.04, ry + Math.PI / 2); for (let k = 0; k < 6; k++) { const a2 = k * Math.PI / 3; b.add('box', '#5a3d26', w.x, sy + 0.16 + Math.sin(a2) * 0.06, w.z, 0.014, 0.012, 0.012, ry); } }
  // Kahlschlag-Stümpfe und Wald drumherum
  for (const p of pts) for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.55), X = p.x + x, Z = p.z + z; b.add('cyl16', '#a8845a', X, gh(ctx, X, Z), Z, 0.07, 0.05, 0.07); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.65, (x, z) => segDist(p.x + x, p.z + z, a.x, a.z, e.x, e.z) > 0.55)) { const X = p.x + x, Z = p.z + z; (rng() < 0.4 ? aspen : spruce)(b, X, gh(ctx, X, Z), Z, 1.0, rng); }
  { const q = loc(m.x, m.z, ry, -0.4, 0.3); campfire(b, q.x, gh(ctx, q.x, q.z), q.z, rng); }
}
function campfire(b, x, y, z, rng) {
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; b.add('boulder', pick(rng, STONE), x + Math.cos(a) * 0.07, y, z + Math.sin(a) * 0.07, 0.04, 0.03, 0.04, rng() * 6); }
  b.add('cone6', '#ff9a3a', x, y, z, 0.07, 0.1, 0.07);
  b.add('cone6', '#ffd45e', x, y, z, 0.04, 0.07, 0.04);
}

function buildMooseMeadow(b, pts, rng, ctx) {
  // Elchwiese: Lichtung mit Teich und Schilf, Elchkuh mit Kalb, Bulle mit Schaufeln, Hochsitz für Beobachter
  const m = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, z: (pts[0].z + pts[1].z + pts[2].z) / 3 }, my = gh(ctx, m.x, m.z);
  b.add('cyl16', '#2a4a4a', m.x, my - 0.01, m.z, 0.9, 0.02, 0.7);
  b.add('cyl16', LAKE, m.x, my + 0.008, m.z, 0.82, 0.006, 0.62);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = m.x + Math.cos(a) * 0.44, z = m.z + Math.sin(a) * 0.34; for (let k = 0; k < 3; k++) rod(b, '#8a7a3a', x + (rng() - 0.5) * 0.06, my, z + (rng() - 0.5) * 0.06, x + (rng() - 0.5) * 0.08, my + 0.14 + rng() * 0.06, z + (rng() - 0.5) * 0.08, 0.006); }
  moose(b, rng, m.x + 0.1, my - 0.05, m.z, 0.5, 1.2);
  moose(b, rng, m.x + 0.6, gh(ctx, m.x + 0.6, m.z + 0.3), m.z + 0.3, 2.4, 1.0);
  moose(b, rng, m.x + 0.75, gh(ctx, m.x + 0.75, m.z + 0.45), m.z + 0.45, 2.2, 0.6);
  // Hochsitz
  { const q = pts[2], qy = gh(ctx, q.x, q.z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(b, '#6a4a2e', q.x + sx * 0.1, qy, q.z + sz * 0.1, q.x + sx * 0.07, qy + 0.42, q.z + sz * 0.07, 0.014); b.add('box', '#7a5636', q.x, qy + 0.42, q.z, 0.2, 0.12, 0.2); b.add('roof', '#3a3e44', q.x, qy + 0.54, q.z, 0.26, 0.08, 0.26); person(b, q.x, qy + 0.43, q.z, rng, 0.5, '#3f6a3a'); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 3, 0.35, 0.65, (x, z) => Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.75)) { const X = p.x + x, Z = p.z + z; (rng() < 0.45 ? aspen : spruce)(b, X, gh(ctx, X, Z), Z, 1.0 + rng() * 0.2, rng); }
}

// --- Farm ---
function buildPumpkinFest(b, pts, rng, ctx) {
  // Kürbisfest: Riesenkürbis-Wettbewerb, Strohballen-Labyrinth, Heuwagen, Stände, Familien
  const m = { x: (pts[0].x + pts[1].x + pts[2].x) / 3, z: (pts[0].z + pts[1].z + pts[2].z) / 3 }, my = gh(ctx, m.x, m.z);
  // Strohballen im Kreis
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; if (i === 3) continue; const x = m.x + Math.cos(a) * 0.55, z = m.z + Math.sin(a) * 0.48; b.add('box', HAY, x, gh(ctx, x, z), z, 0.18, 0.1, 0.1, -a + Math.PI / 2); }
  // Riesenkürbisse auf Paletten
  for (let i = 0; i < 3; i++) { const q = loc(m.x, m.z, 0.3, -0.25 + i * 0.25, 0); b.add('box', '#8a6a4a', q.x, my, q.z, 0.2, 0.03, 0.2, 0.3); pumpkin(b, q.x, my + 0.03, q.z, 2.4 - i * 0.4, rng); }
  for (let i = 0; i < 6; i++) { const a = rng() * 6; person(b, m.x + Math.cos(a) * 0.32, my, m.z + Math.sin(a) * 0.28, rng, 0.65); }
  // Kürbisfelder rundum
  for (const p of pts) for (let i = 0; i < 14; i++) { const [x, z] = inHex(rng, 0.6), X = p.x + x, Z = p.z + z; if (Math.hypot(X - m.x, Z - m.z) < 0.7) continue; b.add('cyl16', '#5a6a2a', X, gh(ctx, X, Z) + 0.002, Z, 0.12, 0.006, 0.1); pumpkin(b, X, gh(ctx, X, Z), Z, 0.9 + rng() * 0.5, rng); }
  // Heuwagen mit Traktor
  { const q = loc(pts[1].x, pts[1].z, 0.6, 0.1, 0.2), qy = gh(ctx, q.x, q.z), ry = 0.6; b.add('box', '#8a6a4a', q.x, qy + 0.08, q.z, 0.36, 0.03, 0.2, ry); for (let i = 0; i < 3; i++) b.add('box', HAY, loc(q.x, q.z, ry, -0.12 + i * 0.12, 0).x, qy + 0.11, loc(q.x, q.z, ry, -0.12 + i * 0.12, 0).z, 0.1, 0.08, 0.18, ry); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = loc(q.x, q.z, ry, sx * 0.13, sz * 0.11); lying(b, 'cyl16', '#2a2a2e', w.x, qy + 0.04, w.z, 0.08, 0.025, ry + Math.PI / 2); } const t = loc(q.x, q.z, ry, 0.32, 0); b.add('box', '#c8402a', t.x, qy + 0.07, t.z, 0.18, 0.1, 0.13, ry); b.add('box', '#c8402a', loc(t.x, t.z, ry, -0.04, 0).x, qy + 0.17, loc(t.x, t.z, ry, -0.04, 0).z, 0.08, 0.1, 0.11, ry); for (const sz of [-1, 1]) { const w = loc(t.x, t.z, ry, -0.05, sz * 0.08); lying(b, 'cyl16', '#2a2a2e', w.x, qy + 0.07, w.z, 0.14, 0.04, ry + Math.PI / 2); } }
  // Stand mit Apfelcider
  { const q = loc(pts[2].x, pts[2].z, 0, 0.1, 0.1), qy = gh(ctx, q.x, q.z); b.add('box', '#7a5636', q.x, qy, q.z, 0.3, 0.12, 0.14); b.add('box', '#b8302a', q.x, qy + 0.26, q.z, 0.34, 0.02, 0.2, 0, -0.15); for (const k of [-1, 1]) b.add('cyl6', '#7a5636', q.x + k * 0.14, qy, q.z - 0.06, 0.012, 0.26, 0.012); for (let i = 0; i < 5; i++) b.add('sphere', '#c8302a', q.x - 0.1 + i * 0.05, qy + 0.14, q.z, 0.022); }
}

function buildRedBarnFarm(b, pts, rng, ctx) {
  // Farm: rote Scheune mit Silo, Farmhaus, Holzzaun, Kühe auf der Weide, Rundballen
  const m = mid(pts), ry = axis(pts[0], pts[pts.length - 1]);
  const y = footing(b, ctx, m.x, m.z, 0.7, 0.46, ry, STONE[1]);
  barn(b, m.x, y, m.z, 0.66, 0.44, 0.36, ry);
  { const q = loc(m.x, m.z, ry, 0.48, -0.1); silo(b, q.x, gh(ctx, q.x, q.z), q.z, 1.1); }
  { const q = loc(m.x, m.z, ry, 0.62, -0.1); silo(b, q.x, gh(ctx, q.x, q.z), q.z, 0.9); }
  const h = pts[0], hy = footing(b, ctx, h.x, h.z, 0.4, 0.3, ry, STONE[1]);
  clapHouse(b, h.x, hy, h.z, 0.4, 0.3, 0.3, ry, rng, { color: '#efe9dc', porch: true, roof: '#3a3e44' });
  // Weide mit Zaun und Kühen
  const w = pts[pts.length - 1];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, x = w.x + Math.cos(a) * 0.55, z = w.z + Math.sin(a) * 0.48, y2 = gh(ctx, x, z); b.add('cyl6', '#7a5636', x, y2, z, 0.015, 0.12, 0.015); const a2 = ((i + 1) / 20) * Math.PI * 2; rod(b, '#8a6440', x, y2 + 0.09, z, w.x + Math.cos(a2) * 0.55, gh(ctx, w.x + Math.cos(a2) * 0.55, w.z + Math.sin(a2) * 0.48) + 0.09, w.z + Math.sin(a2) * 0.48, 0.008); }
  for (let i = 0; i < 4; i++) {
    const [x, z] = inHex(rng, 0.3), X = w.x + x, Z = w.z + z, Y = gh(ctx, X, Z), r2 = rng() * 6;
    for (const [lx, lz] of [[-0.06, -0.03], [-0.06, 0.03], [0.06, -0.03], [0.06, 0.03]]) { const l = loc(X, Z, r2, lx, lz); b.add('cyl6', '#efe9dc', l.x, Y, l.z, 0.018, 0.07, 0.018); }
    b.add('box', pick(rng, ['#4a3226', '#efe9dc', '#2a2a2e']), X, Y + 0.1, Z, 0.2, 0.08, 0.09, r2);
    const hd = loc(X, Z, r2, 0.12, 0); b.add('box', '#efe9dc', hd.x, Y + 0.12, hd.z, 0.06, 0.05, 0.05, r2);
  }
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.4); hayBale(b, pts[1].x + x * 0.5 + 0.2, gh(ctx, pts[1].x + x * 0.5 + 0.2, pts[1].z + z * 0.5 + 0.3), pts[1].z + z * 0.5 + 0.3, rng() * 6); }
  for (const p of [pts[0]]) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.6, (x, z) => Math.hypot(x, z) > 0.35)) maple(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.9, rng);
}

// --- Holzstadt ---
function buildMainStreet(b, pts, rng, ctx) {
  // Hauptstraße: zweistöckige Läden mit Scheinfassaden, Markisen, Gehwege aus Holz, Laternen, Ahorn
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 1.3, mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2;
  const P = (t, o) => loc(mx, mz, ry, t, o);
  for (let i = 0; i < 14; i++) { const q = P(-L / 2 + (i + 0.5) * L / 14, 0); b.add('box', ROAD, q.x, gh(ctx, q.x, q.z), q.z, L / 14 + 0.01, 0.014, 0.3, ry); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const t = -L / 2 + 0.3 + i * (L - 0.6) / 6, q = P(t, s * 0.48), y = gh(ctx, q.x, q.z), fr = ry + (s > 0 ? Math.PI : 0);
      const w = 0.28, h = 0.3 + rng() * 0.12, C = pick(rng, CLAP);
      clapHouse(b, q.x, y, q.z, w, 0.3, h, fr, rng, { color: C, porch: false });
      const f = loc(q.x, q.z, fr, 0, 0.152); b.add('box', C, f.x, y + h, f.z, w, 0.12, 0.02, fr);   // Scheinfassade
      b.add('box', TRIM, f.x, y + h + 0.12, f.z, w + 0.02, 0.02, 0.03, fr);
      const aw = loc(q.x, q.z, fr, 0, 0.2); b.add('box', pick(rng, ['#b8302a', '#2f5f8a', '#3f7a55', '#e0b84a']), aw.x, y + 0.17, aw.z, w * 0.9, 0.01, 0.1, fr, -0.3);
      const bw = P(t, s * 0.22); b.add('box', '#8a6a4a', bw.x, gh(ctx, bw.x, bw.z) + 0.01, bw.z, (L - 0.6) / 6 + 0.02, 0.015, 0.1, ry);
      if (i % 2 === 0) { const l = P(t + 0.1, s * 0.17), ly = gh(ctx, l.x, l.z); b.add('cyl6', '#2a2a2e', l.x, ly, l.z, 0.012, 0.3, 0.012); b.add('sphere', LIT, l.x, ly + 0.3, l.z, 0.03); }
    }
  }
  for (let i = 0; i < 6; i++) { const q = P(-L / 2 + 0.4 + rng() * (L - 0.8), (rng() - 0.5) * 0.4); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
  for (const t of [-L / 2 + 0.1, L / 2 - 0.1]) for (const s of [-1, 1]) { const q = P(t, s * 0.25); maple(b, q.x, gh(ctx, q.x, q.z), q.z, 0.75, rng); }
}

function buildChurchSquare(b, pts, rng, ctx) {
  // weiße Holzkirche mit hohem Turm, Gemeindehaus, Pavillon für Musik, Markt mit Kürbissen und Äpfeln
  const ry = 0.3, c = pts[0], y = footing(b, ctx, c.x, c.z, 0.5, 0.8, ry, STONE[1]);
  clapHouse(b, c.x, y, c.z, 0.5, 0.76, 0.36, ry, rng, { color: TRIM, roof: '#3a3e44', porch: false, door: '#8a2a22' });
  const t = loc(c.x, c.z, ry, 0, 0.42);
  b.add('box', TRIM, t.x, y, t.z, 0.2, 0.66, 0.2, ry);
  windowAt(b, loc(t.x, t.z, ry, 0, 0.102).x, y + 0.48, loc(t.x, t.z, ry, 0, 0.102).z, ry, 0.08, 0.14, TRIM, '#3a3e44');
  b.add('box', '#3a3e44', t.x, y + 0.66, t.z, 0.22, 0.02, 0.22, ry);
  b.add('box', TRIM, t.x, y + 0.68, t.z, 0.15, 0.16, 0.15, ry);
  b.add('cone4', '#3a3e44', t.x, y + 0.84, t.z, 0.21, 0.5, 0.21, ry + Math.PI / 4);
  rod(b, '#d8b25a', t.x, y + 1.32, t.z, t.x, y + 1.42, t.z, 0.008);
  // Pavillon
  const p = pts[3], py = gh(ctx, p.x, p.z);
  b.add('cyl8', TRIM, p.x, py, p.z, 0.5, 0.06, 0.5);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; b.add('cyl6', TRIM, p.x + Math.cos(a) * 0.2, py + 0.06, p.z + Math.sin(a) * 0.2, 0.015, 0.22, 0.015); }
  b.add('cone8', '#3a3e44', p.x, py + 0.28, p.z, 0.56, 0.2, 0.56);
  for (let k = 0; k < 3; k++) person(b, p.x + Math.cos(k * 2.1) * 0.1, py + 0.06, p.z + Math.sin(k * 2.1) * 0.1, rng, 0.6, '#b8302a');
  // Gemeindehaus
  { const h = pts[1], hy = footing(b, ctx, h.x, h.z, 0.46, 0.32, ry, STONE[1]); clapHouse(b, h.x, hy, h.z, 0.46, 0.32, 0.3, ry, rng, { color: '#b8302a', porch: true }); }
  // Markt
  const mk = pts[2];
  for (let i = 0; i < 3; i++) { const q = loc(mk.x, mk.z, ry, -0.3 + i * 0.3, 0), qy = gh(ctx, q.x, q.z); b.add('box', '#7a5636', q.x, qy, q.z, 0.22, 0.1, 0.12, ry); b.add('box', pick(rng, ['#efe9dc', '#b8302a', '#2f5f8a']), q.x, qy + 0.24, q.z, 0.26, 0.015, 0.18, ry, -0.15); for (let k = 0; k < 4; k++) (i === 1 ? (bb, x, yy, z) => b.add('sphere', '#c8302a', x, yy + 0.02, z, 0.025) : pumpkin)(b, loc(q.x, q.z, ry, -0.07 + k * 0.05, 0).x, qy + 0.1, loc(q.x, q.z, ry, -0.07 + k * 0.05, 0).z, 0.6, rng); }
  for (let i = 0; i < 5; i++) { const [x, z] = inHex(rng, 0.4); person(b, mk.x + x, gh(ctx, mk.x + x, mk.z + z + 0.2), mk.z + z + 0.2, rng, 0.65); }
  for (const q of pts) for (const [x, z] of placeSpread(rng, 1, 0.3, 0.6, (x, z) => Math.hypot(q.x + x, q.z + z) > 1.05)) maple(b, q.x + x, gh(ctx, q.x + x, q.z + z), q.z + z, 0.85, rng);
}

// --- See ---
function buildCanoeTrip(b, pts, rng) {
  // Kanutour: Kanus in einer Reihe, Holzsteg mit Bootshaus, Inseln mit Fichten, Seetaucher
  const top = pts[0].top, a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  for (let i = 0; i < 6; i++) { const t = 0.1 + i * 0.16, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t, q = loc(x, z, ry, 0, Math.sin(i * 1.3) * 0.15); canoe(b, rng, q.x, top, q.z, ry + Math.PI / 2 + (rng() - 0.5) * 0.3, 1.1); }
  // Bootshaus am Steg
  const s = a;
  for (let i = 0; i < 5; i++) { const q = loc(s.x, s.z, ry, -0.4 + i * 0.1, 0.4); b.add('box', '#8a6a4a', q.x, top + 0.05, q.z, 0.11, 0.025, 0.2, ry); b.add('cyl6', '#5a3d26', q.x, top - 0.12, q.z, 0.02, 0.18, 0.02); }
  { const q = loc(s.x, s.z, ry, -0.55, 0.4); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(q.x, q.z, ry, sx * 0.14, sz * 0.12); b.add('cyl6', '#5a3d26', p.x, top - 0.12, p.z, 0.025, 0.2, 0.025); } b.add('box', '#b8302a', q.x, top + 0.06, q.z, 0.3, 0.2, 0.26, ry); b.add('roof', '#3a3e44', q.x, top + 0.26, q.z, 0.34, 0.14, 0.32, ry + Math.PI / 2); }
  // Inseln mit Fichten
  for (const p of [mid(pts), e]) { const q = loc(p.x, p.z, ry, 0, -0.45); b.add('boulder', '#6a6a66', q.x, top - 0.1, q.z, 0.6, 0.2, 0.5, rng() * 6); for (let k = 0; k < 4; k++) spruce(b, q.x + (rng() - 0.5) * 0.3, top + 0.06, q.z + (rng() - 0.5) * 0.24, 0.7 + rng() * 0.2, rng); if (rng() < 0.6) maple(b, q.x + 0.15, top + 0.06, q.z, 0.55, rng); }
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.5), p = pick(rng, pts); b.add('sphere', '#2a2a2e', p.x + x, top, p.z + z, 0.05, 0.03, 0.09, rng() * 6); }
}

function buildBeaverDam(b, pts, rng) {
  // Biberdamm quer über den See, Biberburg aus Ästen, Biber, angenagte Stämme am Ufer
  const top = pts[0].top, a = pts[0], e = pts[1], ry = axis(a, e) + Math.PI / 2;
  const m = { x: (a.x + e.x) / 2, z: (a.z + e.z) / 2 };
  for (let i = 0; i < 40; i++) { const q = loc(m.x, m.z, ry, (rng() - 0.5) * 1.6, (rng() - 0.5) * 0.12); rod(b, pick(rng, ['#6a4a2e', '#7a5636', '#5a3d26']), q.x - 0.1, top + rng() * 0.06, q.z, q.x + 0.1, top + 0.02 + rng() * 0.06, q.z + (rng() - 0.5) * 0.15, 0.015); }
  b.add('box', '#4a3a2a', m.x, top - 0.04, m.z, 1.6, 0.08, 0.14, ry);
  // Biberburg
  const l = pts[2];
  b.add('dome', '#5a4632', l.x, top - 0.04, l.z, 0.7, 0.32, 0.6);
  for (let i = 0; i < 30; i++) { const a2 = rng() * 6, r = rng() * 0.3; rod(b, pick(rng, ['#6a4a2e', '#7a5636']), l.x + Math.cos(a2) * r, top + 0.2 - r * 0.6, l.z + Math.sin(a2) * r, l.x + Math.cos(a2 + 0.6) * (r + 0.1), top + 0.12 - r * 0.4, l.z + Math.sin(a2 + 0.6) * (r + 0.1), 0.012); }
  // Biber
  for (let i = 0; i < 3; i++) {
    const [x, z] = inHex(rng, 0.4), X = l.x + x * 1.2, Z = l.z + z * 1.2, r2 = rng() * 6;
    b.add('sphere', '#5a3a26', X, top, Z, 0.06, 0.04, 0.1, r2);
    const t = loc(X, Z, r2, 0, -0.1); b.add('box', '#3a2a20', t.x, top, t.z, 0.06, 0.01, 0.08, r2);
  }
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.5); b.add('sphere', '#4f6a3a', a.x + x, top, a.z + z, 0.06, 0.008, 0.06); }
}

// --- Rocky Mountains ---
function lodgeLake(pts) { return { x: pts[2].x * 0.8 + pts[1].x * 0.2, z: pts[2].z * 0.8 + pts[1].z * 0.2, r: 0.5 }; }
function buildMountainLodge(b, pts, rng, ctx) {
  // Berglodge: großes Holzhaus mit Steinsockel und Glasfront, Terrasse mit Blick auf einen Gletschersee
  const o = pts[0], lk = lodgeLake(pts), ry = axis(o, lk);
  const y = footing(b, ctx, o.x, o.z, 0.7, 0.44, ry, STONE[0]);
  b.add('box', STONE[1], o.x, y, o.z, 0.7, 0.12, 0.44, ry);
  b.add('box', '#7a5636', o.x, y + 0.12, o.z, 0.66, 0.24, 0.4, ry);
  for (let i = 0; i < 5; i++) { const q = loc(o.x, o.z, ry, -0.26 + i * 0.13, 0.202); b.add('box', LIT, q.x, y + 0.16, q.z, 0.1, 0.16, 0.006, ry); }
  b.add('roof', '#3a3e44', o.x, y + 0.36, o.z, 0.76, 0.26, 0.52, ry);
  { const q = loc(o.x, o.z, ry, -0.3, -0.1); b.add('box', pick(rng, STONE), q.x, y + 0.12, q.z, 0.08, 0.5, 0.1, ry); }
  { const q = loc(o.x, o.z, ry, 0, 0.36); b.add('box', '#8a6a4a', q.x, y + 0.12, q.z, 0.6, 0.025, 0.26, ry); for (let i = 0; i < 3; i++) person(b, loc(q.x, q.z, ry, -0.2 + i * 0.2, 0.04).x, y + 0.14, loc(q.x, q.z, ry, -0.2 + i * 0.2, 0.04).z, rng, 0.6); }
  // Gletschersee
  const ly = gh(ctx, lk.x, lk.z);
  b.add('cyl16', '#4a8a96', lk.x, ly - 0.01, lk.z, lk.r * 2, 0.02, lk.r * 1.7);
  b.add('cyl16', '#3fa0b0', lk.x, ly + 0.008, lk.z, lk.r * 1.9, 0.006, lk.r * 1.6);
  canoe(b, rng, lk.x + 0.1, ly + 0.01, lk.z, 0.8, 0.9);
  const path = serpentine(pts[1], o);
  for (let i = 2; i < path.length - 1; i += 3) person(b, path[i][0], gh(ctx, path[i][0], path[i][1]), path[i][1], rng, 0.6, '#b8302a');
  for (const p of pts.slice(1)) for (const [x, z] of placeSpread(rng, 3, 0.35, 0.6)) { const X = p.x + x, Z = p.z + z; if (Math.hypot(X - lk.x, Z - lk.z) < lk.r + 0.12) continue; const g = ctx.ground(X, Z); spruce(b, X, g.h - 0.02, Z, 0.8, rng, g.e > 0.8 ? 0.6 : 0); }
}

function buildGlacier(b, pts, rng, ctx) {
  // Gletscher: Eiszunge mit Spalten zwischen den Gipfeln, Schmelzwasserbach, Bergsteiger am Seil, Steinmännchen
  const a = pts[0], m = pts[1], e = pts[2];
  for (let i = 0; i < 14; i++) {
    const t = i / 13, x = a.x + (e.x - a.x) * t, z = a.z + (e.z - a.z) * t, g = ctx.ground(x, z), w = 0.7 - t * 0.35;
    b.add('dome', i % 2 ? '#dfeef4' : '#cfe4ee', x, g.h - 0.06, z, w, 0.16, w * 0.8, axis(a, e));
    if (i % 3 === 1) b.add('box', '#7aaac0', x, g.h + 0.02, z, w * 0.5, 0.02, 0.02, axis(a, e) + Math.PI / 2 + (rng() - 0.5) * 0.4);
  }
  const ex = e.x + (e.x - m.x) * 0.3, ez = e.z + (e.z - m.z) * 0.3;
  for (let i = 0; i < 6; i++) { const t = i / 6, x = e.x + (ex - e.x) * t, z = e.z + (ez - e.z) * t; b.add('box', '#5ab0c8', x, gh(ctx, x, z) + 0.004, z, 0.14, 0.008, 0.06, axis(e, { x: ex, z: ez })); }
  // Seilschaft
  const rope = [];
  for (let i = 0; i < 3; i++) { const t = 0.3 + i * 0.12, x = a.x + (e.x - a.x) * t + 0.15, z = a.z + (e.z - a.z) * t, g = ctx.ground(x, z); person(b, x, g.h + 0.04, z, rng, 0.6, pick(rng, ['#b8302a', '#e0a82a', '#2f4f8f'])); rope.push([x, g.h + 0.14, z]); }
  for (let i = 0; i < rope.length - 1; i++) rod(b, '#e0702e', ...rope[i], ...rope[i + 1], 0.005);
  // Inukshuk am Rand
  { const q = { x: m.x + 0.35, z: m.z - 0.3 }, y = gh(ctx, q.x, q.z); inukshuk(b, q.x, y, q.z, 0.8, rng); }
  boulders(b, ctx, rng, m.x, m.z, 0.6, 6, STONE, 0.18);
}
function inukshuk(b, x, y, z, s, rng) {
  const C = () => pick(rng, STONE);
  for (const k of [-1, 1]) b.add('box', C(), x + k * 0.07 * s, y, z, 0.07 * s, 0.16 * s, 0.07 * s);
  b.add('box', C(), x, y + 0.16 * s, z, 0.24 * s, 0.05 * s, 0.08 * s);
  b.add('box', C(), x, y + 0.21 * s, z, 0.1 * s, 0.1 * s, 0.08 * s);
  b.add('box', C(), x, y + 0.31 * s, z, 0.34 * s, 0.05 * s, 0.07 * s);
  b.add('box', C(), x, y + 0.36 * s, z, 0.09 * s, 0.09 * s, 0.08 * s);
}

// ---------- Speziallandschaften: Bauplan ----------
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });
const LANDMARKS = [
  L('sugarshack', 'Zuckerhütte', TRI, 'maple', buildSugarShack),
  L('mapleroad', 'Herbststraße', LINE3, 'maple', buildMapleRoad),
  L('loggingcamp', 'Holzfällerlager', LINE3, 'taiga', buildLoggingCamp),
  L('moosemeadow', 'Elchwiese', TRI, 'taiga', buildMooseMeadow),
  L('pumpkinfest', 'Kürbisfest', TRI, 'farm', buildPumpkinFest),
  L('redbarn', 'Rote Scheune', BENT, 'farm', buildRedBarnFarm),
  L('mainstreet', 'Hauptstraße', LINE3, 'town', buildMainStreet),
  L('churchsquare', 'Kirchplatz', RHOMB, 'town', buildChurchSquare),
  L('canoetrip', 'Kanutour', LINE3, 'lake', buildCanoeTrip),
  L('beaverdam', 'Biberdamm', TRI, 'lake', buildBeaverDam),
  L('lodge', 'Berglodge', TRI, 'rockies', buildMountainLodge),
  L('glacier', 'Gletscher', BENT, 'rockies', buildGlacier),
];
const PADS = {
  lodge: (pts) => { const lk = lodgeLake(pts); return [{ x: pts[0].x, z: pts[0].z, r: 0.48, e: 0.7, rel: 0.9, fall: 0.3 }, { x: lk.x, z: lk.z, r: lk.r + 0.12, e: 0.3, rel: 0.5, fall: 0.3 }, ...pathPads(serpentine(pts[1], pts[0]), 0.035, TRAIL)]; },
};
for (const d of LANDMARKS) if (PADS[d.id]) d.pads = PADS[d.id];

// ---------- einzigartige Felder ----------
function uniqueInukshuk(b, rng, top, ctx) {
  inukshuk(b, 0, gh(ctx, 0, 0), 0, 1.6, rng);
  boulders(b, ctx, rng, 0, 0, 0.55, 5, STONE, 0.14, [[0, 0, 0.3]]);
}
function uniqueTotemPole(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0), ry = 0.3;
  const segs = [['#b8302a', '#2a2a2e'], ['#2f6a6a', '#efe6d6'], ['#2a2a2e', '#d9a33a'], ['#b8302a', '#2f6a6a']];
  segs.forEach(([c1, c2], i) => {
    const yy = y + i * 0.24;
    b.add('cyl16', '#8a6440', 0, yy, 0, 0.2, 0.24, 0.2);
    const f = loc(0, 0, ry, 0, 0.1);
    for (const s of [-1, 1]) { const e = loc(f.x, f.z, ry, s * 0.05, 0); b.add('sphere', c2, e.x, yy + 0.15, e.z, 0.04, 0.03, 0.02); b.add('sphere', c1, e.x, yy + 0.15, e.z + 0.004, 0.02, 0.015, 0.02); }
    b.add('box', c1, f.x, yy + 0.07, f.z, 0.1, 0.03, 0.02, ry);
    if (i === 1) for (const s of [-1, 1]) { const w = loc(0, 0, ry, s * 0.2, 0); b.add('box', c1, w.x, yy + 0.14, w.z, 0.2, 0.06, 0.03, ry, 0, s * 0.3); }
  });
  { const f = loc(0, 0, ry, 0, 0.12); b.add('cone4', '#d9a33a', f.x, y + 0.88, f.z, 0.06, 0.12, 0.06, ry, Math.PI / 2); }
  for (const [x, z] of [[-0.4, 0.2], [0.35, -0.35], [0.4, 0.3]]) spruce(b, x, gh(ctx, x, z), z, 1.0, rng);
}
function uniqueFloatplane(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0), ry = 0.4;
  b.add('cyl16', LAKE, 0.1, y + 0.01, 0.15, 0.9, 0.006, 0.7);
  for (let i = 0; i < 5; i++) { const q = loc(-0.35, -0.2, ry, i * 0.1, 0); b.add('box', '#8a6a4a', q.x, y + 0.04, q.z, 0.11, 0.02, 0.16, ry); }
  const p = { x: 0.15, z: 0.15 };
  for (const k of [-1, 1]) { const f = loc(p.x, p.z, ry, k * 0.09, 0); b.add('sphere', '#e9e4d8', f.x, y + 0.03, f.z, 0.05, 0.04, 0.38, ry); }
  b.add('box', '#c8402a', p.x, y + 0.14, p.z, 0.1, 0.1, 0.38, ry);
  b.add('box', '#9ac4d8', loc(p.x, p.z, ry, 0, 0.12).x, y + 0.2, loc(p.x, p.z, ry, 0, 0.12).z, 0.102, 0.04, 0.08, ry);
  b.add('box', '#efe9dc', p.x, y + 0.24, p.z, 0.72, 0.014, 0.12, ry);
  { const t = loc(p.x, p.z, ry, 0, -0.22); b.add('box', '#c8402a', t.x, y + 0.2, t.z, 0.012, 0.12, 0.08, ry); b.add('box', '#c8402a', t.x, y + 0.2, t.z, 0.22, 0.012, 0.06, ry); }
  { const n = loc(p.x, p.z, ry, 0, 0.2); b.add('box', '#2a2a2e', n.x, y + 0.14, n.z, 0.16, 0.012, 0.012, ry + Math.PI / 2, 0, 0.5); }
  person(b, -0.2, y + 0.05, -0.12, rng, 0.65, '#b8302a');
  for (const [x, z] of [[-0.45, 0.3], [0.45, -0.35]]) spruce(b, x, gh(ctx, x, z), z, 0.9, rng);
}
function uniqueCoveredBridge(b, rng, top, ctx) {
  const ry = 0.5, y = gh(ctx, 0, 0);
  b.add('box', LAKE, 0, y + 0.006, 0, 1.2, 0.006, 0.26, ry + Math.PI / 2);
  for (const k of [-1, 1]) { const q = loc(0, 0, ry, k * 0.34, 0); b.add('box', pick(rng, STONE), q.x, y, q.z, 0.1, 0.1, 0.32, ry); }
  b.add('box', '#9a2f24', 0, y + 0.1, 0, 0.78, 0.22, 0.3, ry);
  for (let k = 1; k < 10; k++) { const q = loc(0, 0, ry, -0.39 + k * 0.078, 0.152); b.add('box', BARN_D, q.x, y + 0.1, q.z, 0.006, 0.22, 0.006, ry); }
  for (const k of [-1, 1]) { const q = loc(0, 0, ry, k * 0.391, 0); b.add('box', '#2a2018', q.x, y + 0.1, q.z, 0.006, 0.16, 0.18, ry); }
  b.add('roof', '#3a3e44', 0, y + 0.32, 0, 0.86, 0.12, 0.38, ry);
  maple(b, 0.4, gh(ctx, 0.4, 0.4), 0.4, 0.8, rng);
  maple(b, -0.45, gh(ctx, -0.45, -0.3), -0.3, 0.8, rng, GOLD);
  person(b, 0.15, y + 0.11, 0.05, rng, 0.6);
}
function uniqueGiantPumpkin(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', '#8a6a4a', 0, y, 0, 0.44, 0.04, 0.44, 0.3);
  pumpkin(b, 0, y + 0.04, 0, 5, rng);
  b.add('box', '#d9b23a', 0.32, y + 0.2, 0.0, 0.12, 0.16, 0.012, 0.3);
  for (let i = 0; i < 3; i++) { const a = 1.6 + i * 0.7; person(b, Math.cos(a) * 0.42, gh(ctx, Math.cos(a) * 0.42, Math.sin(a) * 0.42), Math.sin(a) * 0.42, rng, 0.65); }
  for (let i = 0; i < 4; i++) { const a = -1 + i * 0.5; hayBale(b, Math.cos(a) * 0.45, gh(ctx, Math.cos(a) * 0.45, Math.sin(a) * 0.45), Math.sin(a) * 0.45, a); }
}
function uniqueOldMaple(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  maple(b, 0, y, 0, 2.2, rng);
  leaves(b, 0, y, 0, rng, 0.65, 26);
  b.add('box', '#7a5636', -0.35, y + 0.07, 0.3, 0.32, 0.025, 0.09, 0.4);
  for (const k of [-1, 1]) b.add('box', '#5a3d26', -0.35 + k * 0.12, y, 0.3 + k * 0.05, 0.03, 0.07, 0.08, 0.4);
  rod(b, '#c9b28a', 0.25, y + 0.5, 0.05, 0.25, y + 0.15, 0.05, 0.005);
  b.add('box', '#7a5636', 0.25, y + 0.14, 0.05, 0.16, 0.015, 0.06);
}

// Rand einzigartiger Felder: passt sich der Landschaft der Nachbarn an
const RIM = (b) => ({
  rockies: (x, y, z, rng, s) => b.add('boulder', pick(rng, STONE), x, y + 0.03 * s, z, 0.2 * s, 0.12 * s, 0.17 * s, rng() * 6),
  maple: (x, y, z, rng) => leaves(b, x, y, z, rng, 0.12, 5),
  taiga: (x, y, z, rng, s) => { if (rng() < 0.4) spruce(b, x, y, z, 0.5 * s, rng); else b.add('puff', '#4a5a34', x, y, z, 0.12 * s, 0.06 * s, 0.1 * s, rng() * 6); },
  farm: (x, y, z, rng, s) => { if (rng() < 0.5) pumpkin(b, x, y, z, 0.7 * s, rng); },
  town: (x, y, z, rng, s) => b.add('box', '#8a6440', x, y, z, 0.16 * s, 0.08 * s, 0.03 * s, rng() * 6),
  lake: (x, y, z, rng, s, g) => { if (g.s < 0.5) for (let k = 0; k < 4; k++) b.add('cyl6', '#8a7a3a', x + (rng() - 0.5) * 0.08, y, z + (rng() - 0.5) * 0.08, 0.012, 0.15 * s, 0.012); },
});
const withRim = (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });

// Luft: Ahornblätter wirbeln durch die Luft, dazu feiner Herbstdunst
const autumnAir = makeAmbient([
  { n: 80, W: 36, H: 1.8, size: 0.055, speed: [-0.08, -0.025], sway: 0.9, opacity: 0.95, color: '#d9572a', flutter: 0.9, drift: 0.8 },
  { n: 50, W: 36, H: 1.8, size: 0.05, speed: [-0.07, -0.02], sway: 0.9, opacity: 0.95, color: '#e0a82a', flutter: 0.9, drift: 0.8 },
]);

export default {
  id: 'kanada',
  name: 'Kanada',
  blurb: 'Ahorn, Seen, Rocky Mountains',
  badge: ['#fdba74', '#c2410c', '#7c2d12'],
  glyph: 'mapleleaf',
  ink: '#FFFFFF',
  background: '#b9cce0',
  frontierColor: '#ffffff',
  slotColor: '#fff1e6',
  frameColor: '#9a7a5a',
  defaultType: 'maple',
  start: ['maple', 'taiga', 'farm', 'town', 'lake', 'rockies', 'maple'],
  waterType: 'lake',
  mountainType: 'rockies',
  relief: { low: '#6a6a3a', rock: '#7a7a76', dark: '#4a4a48', snow: '#f2f5f8', wet: '#3a3e3a', flower: '#b8542a', lush: '#7a7a32' },
  // Hänge färben sich wie die Nachbarn: rot-orange neben Ahorn, golden-grün neben Mischwald und Farmen
  affinity: { maple: 'flower', taiga: 'green', farm: 'green', lake: 'wet' },
  shore: '#a8a088',
  terrains: {
    maple: { surface: 'moss', name: 'Ahornwald', glyph: 'mapleleaf', ink: '#FFF0E6', rough: 0.92, color: '#8a6a34', side: '#5a4232', ui: '#c8402a', weight: 20, deco: decoMaple },
    taiga: { surface: 'moss', name: 'Mischwald', glyph: 'pine', ink: '#F0FFE8', rough: 0.92, color: '#5a6a36', side: '#4a3a2a', ui: '#3f6a3a', weight: 18, deco: decoTaiga },
    farm: { surface: 'grass', name: 'Farm', glyph: 'pumpkin', ink: '#FFF6E0', rough: 0.9, color: '#9a9248', side: '#6a5a3a', ui: '#e0701e', weight: 17, deco: decoFarm },
    town: { surface: 'dirt', name: 'Holzstadt', glyph: 'house', ink: '#FFF1E6', rough: 0.88, color: '#a89a7a', side: '#7a6a52', ui: '#2f5f8a', weight: 16, deco: decoTown },
    lake: { surface: 'sand', name: 'See', glyph: 'wave', ink: '#D9FBFF', rough: 0.1, color: LAKE, side: '#2a5a70', ui: '#2f7f9a', height: 0.14, weight: 16, deco: decoLake },
    rockies: { surface: 'rock', name: 'Rocky Mountains', glyph: 'mountain', ink: '#F4F8FF', rough: 0.85, color: '#7a7a76', side: '#5a5a58', ui: '#6a7280', weight: 12, deco: decoRockies },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { maple: 'Flammenwald', taiga: 'Große Wälder', farm: 'Farmland', town: 'Kleinstadt', lake: 'Seenplatte', rockies: 'Rockies' },
  uniqueBase: { color: '#9a8a62', side: '#6a5a3a' },
  uniques: [
    { id: 'inukshuk', name: 'Inukshuk', likes: 'rockies', mult: 2, build: uniqueInukshuk, pad: 0.6 },
    { id: 'totempole', name: 'Totempfahl', likes: 'taiga', mult: 2, build: uniqueTotemPole },
    { id: 'floatplane', name: 'Wasserflugzeug', likes: 'lake', mult: 2, build: uniqueFloatplane },
    { id: 'coveredbridge', name: 'Überdachte Brücke', likes: 'town', mult: 2, build: uniqueCoveredBridge },
    { id: 'giantpumpkin', name: 'Riesenkürbis', likes: 'farm', mult: 2, build: uniqueGiantPumpkin },
    { id: 'oldmaple', name: 'Uralter Ahorn', likes: 'maple', mult: 3, build: uniqueOldMaple },
  ].map(withRim),
  ambient: autumnAir,
  // klares, dunkles Seewasser
  water: { absorb: [12, 4.2, 4.6], deep: '#163f52', mix: 0.36, gain: 0.32 },
  // Himmel/Licht: klares Herbstblau, goldenes tiefes Licht
  sky: { top: '#3f78c0', mid: '#a8c4e0', horizon: '#f0dcc4', fog: '#e0d8cc', sun: '#ffe2b8', fill: '#c8ccd8', rim: '#ffcf9a', clouds: '#ffffff' },
  surfaces: {
    '#ffcf6a': [0.5, 0, 1], '#ff9a3a': [0.5, 0, 1], '#ffd45e': [0.5, 0, 1],
    '#2f6f88': [0.1, 0, 0], '#3fa0b0': [0.1, 0, 0], '#5ab0c8': [0.1, 0, 0], '#dfeef4': [0.3, 0, 0], '#cfe4ee': [0.3, 0, 0],
    '#9aa0a6': [0.3, 0.8, 0], '#b8b4aa': [0.4, 0.6, 0], '#d8b25a': [0.3, 1, 0],
  },
  en: {
    name: 'Canada',
    blurb: 'Maples, lakes, Rocky Mountains',
    terrains: { maple: 'Maple forest', taiga: 'Mixed forest', farm: 'Farm', town: 'Wooden town', lake: 'Lake', rockies: 'Rocky Mountains' },
    clusters: { maple: 'Forest aflame', taiga: 'Great woods', farm: 'Farmland', town: 'Small town', lake: 'Lake district', rockies: 'Rockies' },
    supers: {
      sugarshack: 'Sugar Shack', mapleroad: 'Autumn Road', loggingcamp: 'Logging Camp', moosemeadow: 'Moose Meadow',
      pumpkinfest: 'Pumpkin Festival', redbarn: 'Red Barn', mainstreet: 'Main Street', churchsquare: 'Church Square',
      canoetrip: 'Canoe Trip', beaverdam: 'Beaver Dam', lodge: 'Mountain Lodge', glacier: 'Glacier',
    },
    uniques: { inukshuk: 'Inukshuk', totempole: 'Totem Pole', floatplane: 'Floatplane', coveredbridge: 'Covered Bridge', giantpumpkin: 'Giant Pumpkin', oldmaple: 'Ancient Maple' },
  },
};
