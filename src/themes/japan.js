// Land "Japan": Frühling – überflutete Reisfelder, raschelnde Bambushaine, Kirschblüte, Dörfer mit
// dunklen Holzhäusern und Ziegeldächern, Seen mit Lotus und Koi, ein Vulkan mit Schneekrone.
// Kultur: Torii, Pagoden, Teehaus, Burg, Onsen, Zen-Garten, Hanami, Jizo-Statuen.
import { pick, inHex, loc } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { rod, gh, footing, boulders, steam, adaptiveRim, flowerPatches, nearType, lying, shade } from './kit.js';
import { makeAmbient } from './ambient.js';

const VERMILION = '#c8402c', VERM_D = '#9c2f22', BLACK = '#2a2624';
const WOOD = '#5a4230', WOOD_D = '#3f2e22', PLASTER = '#efe9dc', TILE = '#4a4f58', TILE_D = '#363a42';
const SHOJI = '#f3ead2', LIT = '#ffd45e';
const BLOSSOM = ['#f2b6c6', '#f6c8d4', '#eaa3b8', '#f9d9e2', '#e892ab'];
const BAMBOO = ['#7fa03a', '#8aab42', '#6f9134'], BAMBOO_LEAF = ['#8fb34a', '#7ea23e', '#9cc055'];
const PINE = ['#2f4f33', '#34573a', '#2a472e'];
const RICE = ['#7fb04a', '#8cbd52', '#72a442'], PADDY = '#7aa6b2';
const STONE = '#9a968e', STONE_D = '#7d7a74';
const ROAD = '#c4b596', ROAD_EDGE = '#a39477';
const SKIN = '#f1cfae';
const CLOTHES = ['#2f4f8f', '#b8403a', '#f2c14e', '#3f7a55', '#efe9dc', '#7d5aa6', '#d9778f'];
const LAKE = '#3b8aa0';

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

// Mensch: Beine, Kimono/Kleidung, Arme, Kopf; hat = Strohhut (Kasa)
function person(b, x, y, z, rng, s = 1, color, hat = false) {
  const c = color || pick(rng, CLOTHES), ry = rng() * 6;
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.02 * s, 0); b.add('cyl6', '#2f3440', l.x, y, l.z, 0.032 * s, 0.09 * s, 0.032 * s); }
  b.add('cyl16', c, x, y + 0.06 * s, z, 0.095 * s, 0.13 * s, 0.075 * s);
  b.add('box', shade(c, 0.7), x, y + 0.12 * s, z, 0.1 * s, 0.018 * s, 0.08 * s, ry);   // Obi
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.055 * s, 0); b.add('cyl6', c, l.x, y + 0.1 * s, l.z, 0.026 * s, 0.09 * s, 0.026 * s, 0, 0, k * 0.15); }
  b.add('sphere', SKIN, x, y + 0.235 * s, z, 0.062 * s);
  if (hat) b.add('cone8', '#cdb27a', x, y + 0.26 * s, z, 0.2 * s, 0.07 * s, 0.2 * s);
  else b.add('sphere', '#1f1b1a', x, y + 0.255 * s, z, 0.066 * s, 0.042 * s, 0.066 * s);
}

// Kirschbaum: dunkler, knorriger Stamm mit Ästen, wolkige rosa Krone
function sakura(b, x, y, z, s, rng) {
  const ry = rng() * 6;
  const t = loc(x, z, ry, 0.06 * s, 0);
  rod(b, '#4a3530', x, y, z, t.x, y + 0.34 * s, t.z, 0.075 * s, 'cyl16');
  const tips = [];
  for (let k = 0; k < 3; k++) {
    const a = ry + k * 2.1 + rng() * 0.6, L = (0.17 + rng() * 0.08) * s;
    const e = { x: t.x + Math.cos(a) * L, z: t.z + Math.sin(a) * L, y: y + (0.46 + rng() * 0.12) * s };
    rod(b, '#4a3530', t.x, y + 0.3 * s, t.z, e.x, e.y, e.z, 0.04 * s);
    tips.push(e);
  }
  for (const e of tips) {
    b.add('puff', pick(rng, BLOSSOM), e.x, e.y - 0.05 * s, e.z, 0.3 * s, 0.22 * s, 0.28 * s, rng() * 6);
    b.add('puff', pick(rng, BLOSSOM), e.x + 0.03 * s, e.y + 0.06 * s, e.z - 0.02 * s, 0.2 * s, 0.15 * s, 0.19 * s, rng() * 6);
  }
  b.add('puff', pick(rng, BLOSSOM), t.x, y + 0.62 * s, t.z, 0.28 * s, 0.2 * s, 0.26 * s, ry);
}
// abgefallene Blütenblätter auf dem Boden
function petals(b, x, y, z, rng, r = 0.3) {
  for (let i = 0; i < 6; i++) { const [px, pz] = inHex(rng, r); b.add('cyl6', pick(rng, BLOSSOM), x + px, y + 0.002, z + pz, 0.07, 0.004, 0.05, rng() * 6); }
}

// Bambus: Gruppe aus schlanken Halmen mit Knoten, Blattbüschel oben
function bamboo(b, x, y, z, s, rng, n = 6) {
  for (let i = 0; i < n; i++) {
    const [ox, oz] = inHex(rng, 0.1 * s), h = (0.9 + rng() * 0.6) * s, lean = (rng() - 0.5) * 0.12;
    const bx = x + ox, bz = z + oz, tx = bx + lean, tz = bz + (rng() - 0.5) * 0.12;
    const col = pick(rng, BAMBOO);
    rod(b, col, bx, y, bz, tx, y + h, tz, 0.026 * s);
    for (let k = 1; k < 5; k++) { const f = k / 5; b.add('cyl6', shade(col, 0.78), bx + (tx - bx) * f, y + h * f, bz + (tz - bz) * f, 0.032 * s, 0.008, 0.032 * s); }
    for (let k = 0; k < 4; k++) { const a = rng() * 6, f = 0.6 + k * 0.12, px = bx + (tx - bx) * f, pz = bz + (tz - bz) * f; b.add('box', pick(rng, BAMBOO_LEAF), px + Math.cos(a) * 0.05 * s, y + h * f, pz + Math.sin(a) * 0.05 * s, 0.13 * s, 0.006, 0.035 * s, -a, 0, -0.35); }
  }
}

// Japanische Schwarzkiefer (Matsu): schräger Stamm, flache Nadelwolken in Etagen
function matsu(b, x, y, z, s, rng) {
  const ry = rng() * 6, lean = 0.12 + rng() * 0.14;
  const t = loc(x, z, ry, lean * s, 0);
  rod(b, '#4a3a2e', x, y, z, t.x, y + 0.6 * s, t.z, 0.06 * s, 'cyl16');
  const pads = [[0.32, 0.36, -0.12], [0.48, 0.3, 0.1], [0.62, 0.24, -0.02]];
  for (const [h, w, o] of pads) {
    const p = loc(t.x, t.z, ry + 1.5, o * s, 0);
    rod(b, '#4a3a2e', x + (t.x - x) * h, y + h * s, z + (t.z - z) * h, p.x, y + (h + 0.06) * s, p.z, 0.025 * s);
    b.add('puff', pick(rng, PINE), p.x, y + (h + 0.04) * s, p.z, w * s, 0.1 * s, w * 0.85 * s, rng() * 6);
  }
}

// Steinlaterne (Tōrō)
function lantern(b, x, y, z, s = 1, lit = true) {
  b.add('cyl16', STONE, x, y, z, 0.12 * s, 0.03 * s, 0.12 * s);
  b.add('cyl6', STONE, x, y + 0.03 * s, z, 0.05 * s, 0.13 * s, 0.05 * s);
  b.add('box', STONE_D, x, y + 0.16 * s, z, 0.11 * s, 0.025 * s, 0.11 * s);
  b.add('box', STONE, x, y + 0.185 * s, z, 0.085 * s, 0.07 * s, 0.085 * s);
  if (lit) b.add('box', LIT, x, y + 0.2 * s, z, 0.087 * s, 0.035 * s, 0.05 * s);
  b.add('cone4', STONE_D, x, y + 0.255 * s, z, 0.2 * s, 0.07 * s, 0.2 * s, Math.PI / 4);
  b.add('sphere', STONE, x, y + 0.33 * s, z, 0.035 * s);
}

// Torii: zwei Pfosten, unterer Balken (Nuki), geschwungener oberer Balken (Kasagi) mit schwarzer Kappe
function torii(b, x, y, z, w, h, ry, color = VERMILION) {
  for (const k of [-1, 1]) {
    const p = loc(x, z, ry, k * w / 2, 0);
    b.add('cyl16', BLACK, p.x, y, p.z, w * 0.13, h * 0.08, w * 0.13);
    b.add('cyl16', color, p.x, y + h * 0.08, p.z, w * 0.1, h * 0.84, w * 0.1);
  }
  b.add('box', color, x, y + h * 0.7, z, w * 1.22, h * 0.07, w * 0.08, ry);
  b.add('box', color, x, y + h * 0.88, z, w * 1.38, h * 0.08, w * 0.11, ry);
  b.add('box', BLACK, x, y + h * 0.955, z, w * 1.5, h * 0.06, w * 0.13, ry);
  for (const k of [-1, 1]) { const p = loc(x, z, ry, k * w * 0.73, 0); b.add('box', BLACK, p.x, y + h * 0.97, p.z, w * 0.09, h * 0.06, w * 0.13, ry, 0, k * 0.25); }
  b.add('box', BLACK, x, y + h * 0.74, z, w * 0.14, h * 0.15, w * 0.1, ry);
}

// Japanisches Dach: weit auskragende Traufe, darüber Walmdach (Irimoya-ähnlich)
function jroof(b, x, y, z, w, d, ry, color = TILE, h = null) {
  const rh = h ?? Math.min(w, d) * 0.55;
  b.add('box', shade(color, 0.85), x, y, z, w * 1.3, 0.025, d * 1.3, ry);
  b.add('cone4', color, x, y + 0.02, z, w * 1.32 * 1.414, rh * 0.45, d * 1.32 * 1.414, ry + Math.PI / 4);
  b.add('roof', color, x, y + rh * 0.3, z, w * 0.75, rh * 0.75, d * 0.95, ry);
  b.add('box', TILE_D, x, y + rh * 1.02, z, 0.03, 0.03, d * 0.95, ry);
}

// Minka / Machiya: Steinsockel, dunkles Holzfachwerk, weiße Putzfelder, Shoji-Fenster, Ziegel- oder Strohdach
function minka(b, x, y, z, w, d, h, ry, rng, o = {}) {
  b.add('box', STONE_D, x, y - 0.02, z, w + 0.03, 0.05, d + 0.03, ry);
  b.add('box', o.wall || PLASTER, x, y + 0.03, z, w, h - 0.03, d, ry);
  // Holzrahmen: Ecken, Schwelle, Rähm, Pfosten in der Front
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * w / 2, sz * d / 2); b.add('box', WOOD_D, p.x, y + 0.03, p.z, 0.03, h - 0.03, 0.03, ry); }
  for (const sz of [-1, 1]) { const p = loc(x, z, ry, 0, sz * (d / 2 + 0.003)); b.add('box', WOOD, p.x, y + h - 0.035, p.z, w, 0.03, 0.012, ry); b.add('box', WOOD, p.x, y + 0.03, p.z, w, 0.025, 0.012, ry); }
  const floors = Math.max(1, Math.round(h / 0.2));
  const nb = Math.max(2, Math.round(w / 0.1));
  for (let i = 1; i < nb; i++) { const p = loc(x, z, ry, -w / 2 + (i * w) / nb, d / 2 + 0.004); b.add('box', WOOD, p.x, y + 0.03, p.z, 0.014, h - 0.03, 0.008, ry); }
  for (let f = 0; f < floors; f++) {
    const yy = y + (h * (f + 0.5)) / floors - 0.03;
    for (let i = 0; i < nb; i++) {
      if (f === 0 && i === 0) continue;
      if ((i + f) % 2) continue;
      const p = loc(x, z, ry, -w / 2 + ((i + 0.5) * w) / nb, d / 2 + 0.008);
      b.add('box', rng() < 0.35 ? LIT : SHOJI, p.x, yy, p.z, (w / nb) * 0.7, 0.08, 0.006, ry);
      const g = loc(x, z, ry, -w / 2 + ((i + 0.5) * w) / nb, d / 2 + 0.012);
      b.add('box', WOOD_D, g.x, yy + 0.038, g.z, (w / nb) * 0.7, 0.006, 0.004, ry);
      b.add('box', WOOD_D, g.x, yy, g.z, 0.005, 0.08, 0.004, ry);
    }
    if (f > 0) { const p = loc(x, z, ry, 0, d / 2 + 0.03); b.add('box', TILE, p.x, y + (h * f) / floors, p.z, w * 1.05, 0.015, 0.07, ry); }
  }
  const door = loc(x, z, ry, -w / 2 + w / nb / 2, d / 2 + 0.008);
  b.add('box', WOOD_D, door.x, y + 0.03, door.z, (w / nb) * 0.8, Math.min(0.15, h * 0.7), 0.008, ry);
  { const p = loc(x, z, ry, -w / 2 + w / nb / 2, d / 2 + 0.02); b.add('box', pick(rng, ['#2f4f8f', '#3a3a3a', '#7a2f2a']), p.x, y + Math.min(0.15, h * 0.7) - 0.05, p.z, (w / nb) * 0.75, 0.05, 0.004, ry); }  // Noren
  jroof(b, x, y + h, z, w, d, ry, o.roof || pick(rng, [TILE, TILE, '#5a5f66', '#8a7550']));
}

// Pagode: Etagen mit weit auskragenden Dächern, Spitze (Sōrin) mit Ringen
function pagoda(b, x, y, z, s, ry, tiers = 5) {
  b.add('box', STONE, x, y - 0.03, z, 0.5 * s, 0.06 * s, 0.5 * s, ry);
  let yy = y + 0.03 * s;
  for (let i = 0; i < tiers; i++) {
    const w = (0.34 - i * 0.035) * s, h = (i ? 0.13 : 0.18) * s;
    b.add('box', i ? PLASTER : VERMILION, x, yy, z, w, h, w, ry);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * w / 2, sz * w / 2); b.add('box', VERM_D, p.x, yy, p.z, 0.02 * s, h, 0.02 * s, ry); }
    for (const k of [0, 1, 2, 3]) { const p = loc(x, z, ry + k * Math.PI / 2, 0, w / 2 + 0.002); b.add('box', VERMILION, p.x, yy + h * 0.15, p.z, w * 0.3, h * 0.6, 0.006, ry + k * Math.PI / 2); }
    yy += h;
    b.add('box', VERM_D, x, yy, z, w * 1.2, 0.02 * s, w * 1.2, ry);
    b.add('cone4', TILE, x, yy + 0.015 * s, z, w * 2.3, 0.1 * s, w * 2.3, ry + Math.PI / 4);
    yy += 0.07 * s;
  }
  b.add('cyl6', '#b88a3a', x, yy, z, 0.02 * s, 0.32 * s, 0.02 * s);
  for (let k = 0; k < 6; k++) b.add('cyl16', '#b88a3a', x, yy + 0.06 * s + k * 0.035 * s, z, 0.06 * s, 0.01 * s, 0.06 * s);
  b.add('sphere', '#e8c25a', x, yy + 0.33 * s, z, 0.035 * s);
}

// Reisfeld: Wasserfläche mit Setzlingen in Reihen, Damm drumherum
function paddy(b, x, y, z, w, d, ry, rng, green = 0.6) {
  b.add('box', '#6c7a44', x, y - 0.012, z, w + 0.035, 0.032, d + 0.035, ry);
  b.add('box', PADDY, x, y + 0.012, z, w, 0.008, d, ry);
  const nx = Math.max(2, Math.round(w / 0.05)), nz = Math.max(2, Math.round(d / 0.05));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (rng() > green) continue;
    const p = loc(x, z, ry, -w / 2 + (i + 0.5) * w / nx, -d / 2 + (j + 0.5) * d / nz);
    b.add('cone4', pick(rng, RICE), p.x, y + 0.012, p.z, 0.03, 0.07 + rng() * 0.04, 0.03, rng() * 6);
  }
}

// kleines Holzboot (Sampan)
function sampan(b, rng, x, y, z, ry, s = 1) {
  b.add('box', '#6b4a33', x, y - 0.025, z, 0.13 * s, 0.05 * s, 0.42 * s, ry);
  for (const k of [-1, 1]) { const p = loc(x, z, ry, 0, k * 0.2 * s); b.add('box', '#5a3d2b', p.x, y - 0.01, p.z, 0.09 * s, 0.05 * s, 0.08 * s, ry, k * 0.4); }
  const r = loc(x, z, ry, 0, -0.06 * s);
  b.add('roof', '#8a7550', r.x, y + 0.025, r.z, 0.14 * s, 0.08 * s, 0.16 * s, ry);
  if (rng() < 0.7) person(b, loc(x, z, ry, 0, 0.12 * s).x, y + 0.01, loc(x, z, ry, 0, 0.12 * s).z, rng, 0.6 * s, '#3a3a3a', true);
}
function lotus(b, x, y, z, rng, n = 5) {
  for (let i = 0; i < n; i++) {
    const [px, pz] = inHex(rng, 0.18);
    b.add('cyl16', pick(rng, ['#4f7a35', '#5c8a3c', '#467030']), x + px, y + 0.004, z + pz, 0.09, 0.004, 0.09);
    if (rng() < 0.35) { b.add('sphere', pick(rng, ['#f2b6c6', '#f6e6ea']), x + px, y + 0.02, z + pz, 0.035, 0.03, 0.035); }
  }
}
function koi(b, x, y, z, rng) { b.add('sphere', pick(rng, ['#f08a2b', '#f6f3ec', '#e0452f']), x, y - 0.004, z, 0.025, 0.012, 0.06, rng() * 6); }

// rote Brücke als Bogen aus Stücken, mit Geländer
function archBridge(b, ax, az, bx, bz, y, rise, w = 0.18) {
  const n = 10, ry = -Math.atan2(bz - az, bx - ax);
  const P = (t) => ({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, y: y + Math.sin(t * Math.PI) * rise });
  for (let i = 0; i < n; i++) {
    const p = P(i / n), q = P((i + 1) / n);
    const L = Math.hypot(q.x - p.x, q.z - p.z), tilt = Math.atan2(q.y - p.y, L);
    b.add('box', '#8a6a4a', (p.x + q.x) / 2, (p.y + q.y) / 2 - 0.012, (p.z + q.z) / 2, Math.hypot(L, q.y - p.y) + 0.01, 0.025, w, ry, 0, tilt);
    for (const k of [-1, 1]) {
      const r = loc((p.x + q.x) / 2, (p.z + q.z) / 2, ry, 0, k * w / 2);
      b.add('box', VERMILION, r.x, (p.y + q.y) / 2 + 0.07, r.z, Math.hypot(L, q.y - p.y) + 0.01, 0.015, 0.015, ry, 0, tilt);
      if (i % 2 === 0) { b.add('box', VERMILION, loc(p.x, p.z, ry, 0, k * w / 2).x, p.y, loc(p.x, p.z, ry, 0, k * w / 2).z, 0.02, 0.085, 0.02, ry); b.add('sphere', '#e8c25a', loc(p.x, p.z, ry, 0, k * w / 2).x, p.y + 0.09, loc(p.x, p.z, ry, 0, k * w / 2).z, 0.016); }
    }
  }
  for (const t of [0.2, 0.5, 0.8]) { const p = P(t); b.add('cyl16', VERM_D, p.x, y - 0.2, p.z, 0.03, p.y - y + 0.18, 0.03); }
}

// ---------- Deko pro Feldart ----------
function decoRice(b, c) {
  const { rng, top } = c;
  // Reisfelder: Parzellen mit Wasserspiegel und Setzlingen; große Gebiete mit Erntegestellen
  const ry = (c.idxs[0] || 0) * 0.3 + 0.2;
  // Raster aus Parzellen, alle gleich ausgerichtet, damit das Feld geschlossen wirkt
  const n = c.level === 6 ? 6 : count(c, 8);
  for (const [x, z] of spreadIn(c, n, 0.29)) paddy(b, x, top, z, 0.27 + rng() * 0.03, 0.22 + rng() * 0.03, ry + (rng() - 0.5) * 0.08, rng, 0.75 + 0.2 * c.grow);
  if (c.frac >= 0.5 && rng() < 0.45) { const [x, z] = c.pt(); person(b, x, top, z, rng, 0.75, pick(rng, ['#3a4a6a', '#efe9dc']), true); }
  if (c.grow > 0.4 && c.frac >= 0.5) {
    // Hasa-kake: Reis zum Trocknen auf Holzgestellen
    const [x, z] = c.pt(), r2 = rng() * 6;
    for (const t of [-0.15, 0, 0.15]) { const p = loc(x, z, r2, t, 0); b.add('cyl6', WOOD, p.x, top, p.z, 0.02, 0.18, 0.02); }
    b.add('box', '#c9a65a', x, top + 0.1, z, 0.34, 0.08, 0.05, r2);
  }
  if (c.level === 6) { const [x, z] = c.pt(); lantern(b, x, top, z, 0.8); }
}

function decoBamboo(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.5 * c.grow;
  const n = c.level === 6 ? 9 : count(c, c.level >= 3 ? 8 : 6);
  for (const [x, z] of spreadIn(c, n, 0.22 * (0.9 + 0.2 * c.grow))) {
    const sk = nearType(c, x, z, ['sakura']);
    if (rng() < sk * 0.7) { sakura(b, x, top, z, 0.55 + rng() * 0.15, rng); continue; }
    bamboo(b, x, top, z, (0.75 + rng() * 0.3) * g, rng, 4 + Math.floor(rng() * 4));
  }
  // Boden: Laub, Moos, Steine
  for (let i = 0; i < count(c, 3); i++) {
    const [x, z] = c.pt();
    if (rng() < 0.5) b.add('cyl16', pick(rng, ['#8a8a4a', '#9a8a52', '#6f7a3a']), x, top + 0.003, z, 0.2, 0.006, 0.16, rng() * 6);
    else b.add('boulder', pick(rng, ['#6b7a5a', '#7d7a74']), x, top + 0.02, z, 0.12, 0.07, 0.1, rng() * 6);
  }
  if (c.level === 6 && rng() < 0.6) { const [x, z] = c.pt(); lantern(b, x, top, z, 0.9); }
}

function decoSakura(b, c) {
  const { rng, top } = c;
  const g = 1 + 0.3 * c.grow;
  const n = c.level === 6 ? 4 : count(c, c.level >= 3 ? 4 : 3);
  for (const [x, z] of spreadIn(c, n, 0.36 * (0.9 + 0.2 * c.grow))) {
    sakura(b, x, top, z, (c.level === 6 ? 0.95 + rng() * 0.25 : 0.7 + rng() * 0.2) * g, rng);
    petals(b, x, top, z, rng, 0.28);
  }
  // große Haine: Blütenteppich
  if (c.grow > 0.3 && c.frac >= 0.5) flowerPatches(b, c, Math.round(2 + 4 * c.grow), BLOSSOM, { stem: '#6f8a46', size: 0.8 });
  if (c.level === 6) {
    // Hanami-Decke unter den Bäumen
    const [x, z] = c.pt(), r2 = rng() * 6;
    b.add('box', '#3f78c8', x, top + 0.003, z, 0.34, 0.006, 0.26, r2);
    for (let i = 0; i < 3; i++) { const p = loc(x, z, r2, -0.1 + i * 0.1, (i % 2 ? 0.08 : -0.08)); person(b, p.x, top, p.z, rng, 0.6); }
    { const p = loc(x, z, r2, 0, 0); b.add('box', '#c94040', p.x, top + 0.01, p.z, 0.08, 0.04, 0.06, r2); }
  } else if (c.frac >= 0.5 && rng() < 0.4) { const [x, z] = c.pt(); lantern(b, x, top, z, 0.8); }
}

// Dorf: Gassen zu benachbarten Dörfern, Häuser stehen an den Gassen
function decoVillage(b, c) {
  const { rng, top } = c;
  const own = c.idxs;
  let hx = 0, hz = 0;
  if (c.frac < 1) {
    for (const i of own) { const a = edgeAngle(i); hx += Math.cos(a); hz += Math.sin(a); }
    const l = Math.hypot(hx, hz) || 1;
    hx = (hx / l) * 0.42; hz = (hz / l) * 0.42;
  }
  const need = c.frac >= 1 ? 2 : 1;
  let exits = own.filter((i) => c.nbSides[i] === 'village');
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
    // Dorfschrein mit Torii am Platz
    const ry = facing(0.3, 0.22);
    const s = loc(0.3, 0.22, ry, 0, -0.06);
    b.add('box', STONE, s.x, top, s.z, 0.3, 0.05, 0.26, ry);
    b.add('box', WOOD, s.x, top + 0.05, s.z, 0.22, 0.16, 0.18, ry);
    jroof(b, s.x, top + 0.21, s.z, 0.22, 0.18, ry, '#5a5f66');
    const t = loc(0.3, 0.22, ry, 0, 0.2);
    torii(b, t.x, top, t.z, 0.2, 0.3, ry);
  }
  const g = c.grow;
  const n = c.level === 6 ? 4 : count(c, 3 + rng() * 1.5 + g);
  const pts = spreadIn(c, n, 0.3 + 0.16 * g, (x, z) => {
    const d = nearRoad(x, z);
    return d > rw / 2 + 0.15 + 0.12 * g && d < 0.5 + 0.1 * g && (c.level !== 6 || Math.hypot(x - 0.3, z - 0.22) > 0.36);
  });
  for (const [x, z] of pts) {
    const w = (0.26 + rng() * 0.08) * (1 + 0.75 * g);
    const h = (0.17 + rng() * 0.05) * (1 + 3 * g * g * (0.55 + rng() * 0.45));
    minka(b, x, top, z, w, (0.22 + rng() * 0.05) * (1 + 0.6 * g), h, facing(x, z), rng);
  }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); if (nearRoad(x, z) > 0.2) (rng() < 0.5 ? sakura : matsu)(b, x, top, z, 0.5, rng); }
  if (rng() < 0.4) { const [x, z] = c.pt(); if (nearRoad(x, z) < 0.2) lantern(b, x, top, z, 0.7); }
}

function decoLake(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    const v = rng();
    const [x, z] = c.pt();
    if (v < 0.45) {
      // Inselchen mit Kiefer und Laterne
      b.add('boulder', '#6f6a62', x, top - 0.08, z, 0.5, 0.2, 0.42, rng() * 6);
      b.add('cyl16', '#6f8a46', x, top + 0.02, z, 0.36, 0.03, 0.3);
      matsu(b, x - 0.05, top + 0.04, z, 0.55, rng);
      lantern(b, x + 0.1, top + 0.04, z + 0.06, 0.6);
    } else { for (let i = 0; i < 2; i++) { const [px, pz] = c.pt(); sampan(b, rng, px, top, pz, rng() * 6); } }
    return;
  }
  const r = rng();
  if (r < 0.35) { const [x, z] = c.pt(); lotus(b, x, top, z, rng, 5 + Math.floor(rng() * 4)); }
  else if (c.frac >= 0.5 && r < 0.55) { const [x, z] = c.pt(); sampan(b, rng, x, top, z, rng() * 6); }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); koi(b, x, top, z, rng); }
}

// Vulkan: das Relief ist das Gebirge (terrain.js). Hier Lavabrocken, Kiefern, Dampf und ein Krater auf dem Gipfel.
function decoVolcano(b, c) {
  const { rng } = c;
  for (let i = 0; i < count(c, 6); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.s > 0.05) continue;
    const fo = nearType(c, x, z, ['bamboo', 'sakura', 'rice']);
    if (g.e < 0.6 + 0.4 * fo && rng() < 0.35 + 0.4 * fo) { if (rng() < nearType(c, x, z, ['sakura'])) sakura(b, x, g.h - 0.02, z, 0.5, rng); else matsu(b, x, g.h - 0.02, z, 0.45 + rng() * 0.2, rng); }
    else if (g.e < 1.6) { const s = 0.08 + rng() * 0.1; b.add('boulder', pick(rng, ['#3e3a37', '#4a4541', '#57514b']), x, g.h - 0.02, z, s, s * 0.7, s, rng() * 6); }
  }
  if (c.frac === 1) {
    let best = null;
    for (let i = 0; i < 12; i++) { const [x, z] = inHex(rng, 0.5); const g = c.ground(x, z); if (!best || g.h > best[2]) best = [x, z, g.h, g.e]; }
    if (best && best[3] > 1.6 && rng() < 0.2) {
      // Krater mit Dampf
      const [x, z, h] = best;
      b.add('cone8', '#2a2624', x, h - 0.12, z, 0.34, 0.1, 0.34);
      steam(b, x, h - 0.04, z, rng, 2, 0.35, '#e9edf0');
    } else if (best && best[3] > 0.6 && best[3] < 1.4 && rng() < 0.25) {
      const [x, z, h] = best;
      torii(b, x, h - 0.02, z, 0.16, 0.24, rng() * 6);
    }
  }
}

// Kanten-Deko: Kirschbaum-Allee, Bambuszaun
const edgeDeco = {
  sakura(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.4) return;
    const t = (rng() - 0.5) * 0.5;
    const px = x + Math.cos(ang + Math.PI / 2) * t, pz = z + Math.sin(ang + Math.PI / 2) * t;
    const g = ctx.ground(px, pz);
    if (g.s > 0.05 || g.e > 0.05) return;
    sakura(b, px, g.h, pz, ((big ? 0.85 : 0.65) + rng() * 0.2) * (1 + 0.4 * ctx.grow), rng);
  },
  bamboo(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.5) return;
    const g = ctx.ground(x, z);
    if (g.s > 0.05 || g.e > 0.05) return;
    bamboo(b, x, g.h, z, 0.8 + 0.3 * ctx.grow, rng, 5);
  },
};

// ---------- Speziallandschaften ----------
const GRAVEL = { color: '#a8a296', det: [0, 0.4, 0.2, 0] };
const pathPads = (path, r, paint) => path.slice(1).map(([x, z], i) => ({ ax: path[i][0], az: path[i][1], bx: x, bz: z, r, fall: 0.05, flat: false, paint: paint.color, det: paint.det }));
function serpentine(from, to, n = 10, amp = 0.24) {
  const dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz), path = [];
  for (let i = 0; i <= n; i++) { const t = (i / n) * 0.85, w = Math.sin(t * Math.PI * 3) * amp * (1 - t); path.push([from.x + dx * t - (dz / L) * w, from.z + dz * t + (dx / L) * w]); }
  return path;
}

// --- Reis ---
function buildTerraces(b, pts, rng, ctx) {
  // Reisterrassen: geschwungene Stufen, jede mit Wasserspiegel, Bauern mit Strohhüten
  const m = pts[1], top = gh(ctx, m.x, m.z);
  for (let k = 0; k < 5; k++) {
    const r = 1.05 - k * 0.19, y = top + k * 0.07;
    b.add('cyl16', '#7a6a4a', m.x, y - 0.02, m.z, r * 2, 0.09, r * 1.7);
    b.add('cyl16', '#6f8a46', m.x, y + 0.064, m.z, r * 2 - 0.02, 0.006, r * 1.7 - 0.02);
    b.add('cyl16', PADDY, m.x, y + 0.071, m.z, r * 2 - 0.08, 0.004, r * 1.7 - 0.08);
    const n = Math.round(r * 30);
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const rr = r - 0.06 - rng() * 0.05; b.add('cone4', pick(rng, RICE), m.x + Math.cos(a) * rr, y + 0.07, m.z + Math.sin(a) * rr * 0.85, 0.035, 0.07, 0.035, rng() * 6); }
  }
  { const y = top + 5 * 0.07; b.add('box', WOOD, m.x, y, m.z, 0.16, 0.1, 0.12, 0.3); jroof(b, m.x, y + 0.1, m.z, 0.16, 0.12, 0.3, '#8a7550'); }
  for (const p of [pts[0], pts[2]]) {
    const ry = rng() * 6;
    for (const [x, z] of placeSpread(rng, 3, 0.36, 0.55)) paddy(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.34, 0.26, ry + (rng() - 0.5) * 0.3, rng, 0.75);
    person(b, p.x * 0.8, gh(ctx, p.x * 0.8, p.z * 0.8) + 0.01, p.z * 0.8, rng, 0.75, '#3a4a6a', true);
  }
  for (let i = 0; i < 3; i++) { const a = rng() * 6; const x = m.x + Math.cos(a) * 0.5, z = m.z + Math.sin(a) * 0.42; person(b, x, top + 0.12, z, rng, 0.65, '#efe9dc', true); }
}

function buildHarvest(b, pts, rng, ctx) {
  // Reisernte: abgeerntete Felder, lange Trockengestelle, Scheune, Erntefest-Laternen
  const m = mid(pts), ry = axis(pts[0], pts[pts.length - 1]);
  for (const p of pts) {
    if (p === m) continue;
    for (let row = -2; row <= 2; row++) {
      const q = loc(p.x, p.z, ry, 0, row * 0.22), y = gh(ctx, q.x, q.z);
      b.add('box', '#b89a52', q.x, y, q.z, 1.1, 0.012, 0.16, ry);
      for (let i = 0; i < 12; i++) { const r = loc(q.x, q.z, ry, -0.5 + i * 0.09, 0); b.add('cone4', '#c9a65a', r.x, y, r.z, 0.03, 0.04, 0.03, rng() * 6); }
    }
    // Hasa-kake: Gestell mit trocknenden Garben
    const r = loc(p.x, p.z, ry + Math.PI / 2, 0.35, 0), y = gh(ctx, r.x, r.z);
    for (let i = 0; i < 6; i++) { const q = loc(r.x, r.z, ry, -0.4 + i * 0.16, 0); rod(b, WOOD, q.x, y, q.z, q.x, y + 0.26, q.z, 0.025); }
    for (const yy of [0.12, 0.22]) b.add('box', '#d4b060', r.x, y + yy, r.z, 0.82, 0.08, 0.06, ry);
    for (let i = 0; i < 2; i++) { const q = loc(p.x, p.z, ry, -0.3 + i * 0.5, -0.3); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.75, pick(rng, ['#3a4a6a', '#efe9dc']), true); }
  }
  const y = footing(b, ctx, m.x, m.z, 0.5, 0.36, ry, STONE_D);
  minka(b, m.x, y, m.z, 0.5, 0.36, 0.26, ry, rng, { roof: '#8a7550', wall: '#d9cdb4' });
  for (let i = 0; i < 6; i++) { const q = loc(m.x, m.z, ry, -0.35 + i * 0.14, 0.32); b.add('sphere', i % 2 ? '#e0452f' : '#f2c14e', q.x, y + 0.3, q.z, 0.05, 0.065, 0.05); }
  rod(b, '#3a3430', loc(m.x, m.z, ry, -0.4, 0.32).x, y + 0.34, loc(m.x, m.z, ry, -0.4, 0.32).z, loc(m.x, m.z, ry, 0.4, 0.32).x, y + 0.34, loc(m.x, m.z, ry, 0.4, 0.32).z, 0.005);
}

// --- Bambus ---
function buildBambooForest(b, pts, rng, ctx) {
  // Bambushain mit Weg: hohe Wände aus Bambus, Bambuszaun, Rikscha und Spaziergänger
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e);
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 1.4;
  const mx = (a.x + e.x) / 2, mz = (a.z + e.z) / 2;
  const P = (t, o) => loc(mx, mz, ry, t, o);
  for (let i = 0; i < 18; i++) { const t = -L / 2 + (i + 0.5) * L / 18, q = P(t, 0); b.add('box', ROAD, q.x, gh(ctx, q.x, q.z), q.z, L / 18 + 0.01, 0.012, 0.2, ry); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 26; i++) {
      const t = -L / 2 + (i + 0.5) * L / 26;
      const q = P(t, s * (0.18 + rng() * 0.05));
      b.add('box', '#b9a46a', q.x, gh(ctx, q.x, q.z), q.z, L / 26 * 0.4, 0.09, 0.012, ry + 0.5, 0, 0.6);   // Zaun
      for (let k = 0; k < 2; k++) { const r = P(t + (rng() - 0.5) * 0.06, s * (0.3 + k * 0.22 + rng() * 0.15)); bamboo(b, r.x, gh(ctx, r.x, r.z), r.z, 1.15 + rng() * 0.4, rng, 3); }
    }
  }
  // Rikscha mit Fahrer
  { const q = P(-0.2, 0.02), y = gh(ctx, q.x, q.z); b.add('box', '#2a2624', q.x, y + 0.08, q.z, 0.16, 0.12, 0.12, ry); lying(b, 'torus', '#2a2624', q.x, y + 0.08, q.z, 0.16, 0.02, ry + Math.PI / 2); rod(b, '#2a2624', q.x, y + 0.1, q.z, P(0.1, 0.02).x, y + 0.07, P(0.1, 0.02).z, 0.012); person(b, P(0.15, 0.02).x, y, P(0.15, 0.02).z, rng, 0.75, '#2a2624', true); person(b, q.x, y + 0.08, q.z, rng, 0.6); }
  for (let i = 0; i < 3; i++) { const q = P(-L / 2 + 0.4 + i * 0.7, (rng() - 0.5) * 0.1); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
}

function buildTeahouse(b, pts, rng, ctx) {
  // Teehaus im Garten: Trittsteine, Teich mit Koi, Steinlaterne, Wasserbecken, Ahorn und Bambus
  const o = pts[0], ry = axis(pts[0], pts[1]) + 0.5;
  const y = footing(b, ctx, o.x, o.z, 0.56, 0.48, ry, STONE_D);
  b.add('box', '#8a6a4a', o.x, y, o.z, 0.62, 0.04, 0.54, ry);   // Veranda
  minka(b, o.x, y + 0.04, o.z, 0.46, 0.38, 0.22, ry, rng, { roof: '#8a7550', wall: '#e3d6b8' });
  for (let i = 0; i < 6; i++) { const p = loc(o.x, o.z, ry, -0.28 + i * 0.112, 0.27); b.add('box', WOOD_D, p.x, y - 0.02, p.z, 0.018, 0.06, 0.018, ry); }
  // Gäste beim Tee auf der Veranda
  for (const lx of [-0.12, 0.08]) { const p = loc(o.x, o.z, ry, lx, 0.23); person(b, p.x, y + 0.04, p.z, rng, 0.55, pick(rng, ['#d9778f', '#2f4f8f', '#7d5aa6'])); }
  // Teich mit Koi und Brücke aus einem Stein
  const pnd = pts[1], py = gh(ctx, pnd.x, pnd.z);
  b.add('cyl16', '#6f6a62', pnd.x, py - 0.02, pnd.z, 0.95, 0.03, 0.72, 0.4);
  b.add('cyl16', '#3e7f86', pnd.x, py + 0.006, pnd.z, 0.86, 0.006, 0.64, 0.4);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; b.add('boulder', pick(rng, [STONE, STONE_D, '#6b7a5a']), pnd.x + Math.cos(a) * 0.45, py + 0.01, pnd.z + Math.sin(a) * 0.34, 0.09 + rng() * 0.05, 0.05, 0.08, rng() * 6); }
  for (let i = 0; i < 6; i++) koi(b, pnd.x + (rng() - 0.5) * 0.5, py + 0.012, pnd.z + (rng() - 0.5) * 0.35, rng);
  lotus(b, pnd.x + 0.15, py + 0.006, pnd.z - 0.1, rng, 4);
  b.add('box', STONE, pnd.x, py + 0.03, pnd.z, 0.08, 0.03, 0.5, 0.4 + Math.PI / 2);
  // Trittsteine vom Teehaus zum Teich
  for (let i = 1; i < 6; i++) { const t = i / 6, x = o.x + (pnd.x - o.x) * t + Math.sin(i * 1.7) * 0.06, z = o.z + (pnd.z - o.z) * t; b.add('cyl16', STONE, x, gh(ctx, x, z), z, 0.1, 0.02, 0.08); }
  // Laterne, Wasserbecken (Tsukubai) mit Bambusrohr, Ahorn, Bambus
  const l = pts[2], ly = gh(ctx, l.x, l.z);
  lantern(b, l.x, ly, l.z, 1.3);
  { const q = { x: l.x + 0.3, z: l.z - 0.1 }, qy = gh(ctx, q.x, q.z); b.add('cyl16', STONE, q.x, qy, q.z, 0.18, 0.08, 0.18); b.add('cyl16', '#3e7f86', q.x, qy + 0.081, q.z, 0.12, 0.004, 0.12); rod(b, BAMBOO[0], q.x - 0.15, qy + 0.14, q.z, q.x - 0.04, qy + 0.11, q.z, 0.02); }
  for (const p of [pts[1], pts[2]]) {
    for (const [x, z] of placeSpread(rng, 2, 0.4, 0.62, (x, z) => Math.hypot(x, z) > 0.5)) {
      const X = p.x + x, Z = p.z + z, Y = gh(ctx, X, Z);
      if (rng() < 0.5) { rod(b, '#5a3d2b', X, Y, Z, X + 0.03, Y + 0.3, Z, 0.04); b.add('puff', pick(rng, ['#c8402c', '#d9602f', '#b8302a']), X + 0.03, Y + 0.38, Z, 0.4, 0.22, 0.36, rng() * 6); }
      else bamboo(b, X, Y, Z, 0.9, rng, 5);
    }
  }
}

// --- Kirschblüte ---
function buildHanami(b, pts, rng, ctx) {
  // Hanami-Fest: alte Kirschbäume, Picknickdecken, Laternenketten, Stände
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.45, 0.62, (x, z) => Math.hypot(p.x + x, p.z + z) > 0.75)) { const X = p.x + x, Z = p.z + z, Y = gh(ctx, X, Z); sakura(b, X, Y, Z, 1.0 + rng() * 0.3, rng); petals(b, X, Y, Z, rng, 0.35); }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5, y = gh(ctx, x, z), r2 = a + 0.4;
    b.add('box', pick(rng, ['#3f78c8', '#d94a4a', '#f2c14e', '#3f8a55']), x, y + 0.003, z, 0.3, 0.006, 0.24, r2);
    for (let k = 0; k < 2; k++) { const p = loc(x, z, r2, -0.06 + k * 0.12, (k ? 0.06 : -0.06)); person(b, p.x, y, p.z, rng, 0.6); }
    b.add('box', '#2a2624', x, y + 0.01, z, 0.06, 0.03, 0.06, r2);
  }
  // Laternenkette zwischen Pfosten im Kreis
  const posts = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95, y = gh(ctx, x, z); b.add('cyl6', WOOD, x, y, z, 0.025, 0.45, 0.025); posts.push({ x, y: y + 0.44, z }); }
  for (let i = 0; i < 6; i++) {
    const p1 = posts[i], p2 = posts[(i + 1) % 6];
    for (let k = 1; k < 5; k++) { const t = k / 5; b.add('sphere', k % 2 ? '#e0452f' : '#f6e6c8', p1.x + (p2.x - p1.x) * t, p1.y + (p2.y - p1.y) * t - Math.sin(t * Math.PI) * 0.06 - 0.04, p1.z + (p2.z - p1.z) * t, 0.045, 0.06, 0.045); }
  }
  // Essensstand
  { const s = pts[pts.length - 1], q = { x: s.x * 1.25, z: s.z * 1.25 }, y = gh(ctx, q.x, q.z), r2 = Math.atan2(q.x, q.z);
    b.add('box', WOOD, q.x, y, q.z, 0.34, 0.14, 0.18, r2); b.add('box', '#e0452f', q.x, y + 0.24, q.z, 0.38, 0.03, 0.24, r2);
    for (const k of [-1, 1]) { const p = loc(q.x, q.z, r2, k * 0.16, -0.09); b.add('cyl6', WOOD, p.x, y, p.z, 0.015, 0.25, 0.015); } }
}

function buildPagoda(b, pts, rng, ctx) {
  // fünfstöckige Pagode mit Tempelhalle, Mauer, Kirschbäumen und Weihrauchbecken
  const p = pts[0], ry = 0.3;
  const y = footing(b, ctx, p.x, p.z, 0.6, 0.6, ry, STONE_D);
  pagoda(b, p.x, y + 0.03, p.z, 1.55, ry, 5);
  const h = pts[3], hy = footing(b, ctx, h.x, h.z, 0.8, 0.56, ry, STONE_D);
  b.add('box', STONE, h.x, hy, h.z, 0.84, 0.07, 0.6, ry);
  b.add('box', VERMILION, h.x, hy + 0.07, h.z, 0.66, 0.3, 0.44, ry);
  for (let i = 0; i < 6; i++) { const q = loc(h.x, h.z, ry, -0.3 + i * 0.12, 0.23); b.add('cyl16', VERM_D, q.x, hy + 0.07, q.z, 0.03, 0.3, 0.03); }
  { const q = loc(h.x, h.z, ry, 0, 0.222); b.add('box', '#3a2a22', q.x, hy + 0.07, q.z, 0.4, 0.2, 0.01, ry); }
  jroof(b, h.x, hy + 0.37, h.z, 0.66, 0.44, ry, TILE, 0.3);
  // Weihrauchbecken
  { const q = loc(h.x, h.z, ry, 0, 0.55), qy = gh(ctx, q.x, q.z); b.add('cyl16', '#5a5f6a', q.x, qy, q.z, 0.16, 0.12, 0.16); b.add('cone4', '#5a5f6a', q.x, qy + 0.12, q.z, 0.2, 0.08, 0.2, Math.PI / 4); steam(b, q.x, qy + 0.2, q.z, rng, 2, 0.3, '#d8dade'); }
  // Mauer mit Ziegelkappe um den Tempelbezirk
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, a2 = ((i + 1) / 24) * Math.PI * 2, R = 1.55;
    if (i === 5 || i === 6) continue;
    const x1 = Math.cos(a) * R, z1 = Math.sin(a) * R, x2 = Math.cos(a2) * R, z2 = Math.sin(a2) * R, y1 = gh(ctx, (x1 + x2) / 2, (z1 + z2) / 2);
    const len = Math.hypot(x2 - x1, z2 - z1) + 0.01, r2 = -Math.atan2(z2 - z1, x2 - x1);
    b.add('box', PLASTER, (x1 + x2) / 2, y1, (z1 + z2) / 2, len, 0.16, 0.05, r2);
    b.add('roof', TILE, (x1 + x2) / 2, y1 + 0.16, (z1 + z2) / 2, 0.1, 0.05, len, r2 + Math.PI / 2);
  }
  for (const q of [pts[1], pts[2]]) for (const [x, z] of placeSpread(rng, 2, 0.45, 0.55)) { const X = q.x + x, Z = q.z + z; sakura(b, X, gh(ctx, X, Z), Z, 0.95 + rng() * 0.25, rng); petals(b, X, gh(ctx, X, Z), Z, rng); }
  for (let i = 0; i < 4; i++) { const q = loc(p.x, p.z, ry, -0.5 + i * 0.3, 0.55); lantern(b, q.x, gh(ctx, q.x, q.z), q.z, 0.9); }
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.4); person(b, x, gh(ctx, x, z), z, rng, 0.7); }
}

// --- Dorf ---
function buildCastle(b, pts, rng, ctx) {
  // Burg: geböschte Steinsockel, weißer Hauptturm mit vielen Dachgeschossen, Wassergraben, Kirschbäume
  const m = { x: 0, z: 0 }, ry = 0.3, gy = gh(ctx, m.x, m.z);
  b.add('cyl16', '#6f8a46', 0, gy - 0.01, 0, 2.5, 0.01, 2.1);
  // Wassergraben
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; b.add('box', '#3e7f86', Math.cos(a) * 1.05, gy + 0.004, Math.sin(a) * 0.9, 0.26, 0.006, 0.2, -a); }
  // Sockel aus Steinlagen, nach oben schmaler
  for (let k = 0; k < 5; k++) b.add('box', k % 2 ? '#8a857c' : '#7d7870', 0, gy + k * 0.08, 0, 0.98 - k * 0.06, 0.08, 0.82 - k * 0.06, ry);
  let y = gy + 0.4;
  const tiers = [[0.62, 0.5, 0.26], [0.5, 0.4, 0.22], [0.38, 0.3, 0.2], [0.26, 0.22, 0.18]];
  tiers.forEach(([w, d, h], i) => {
    b.add('box', PLASTER, 0, y, 0, w, h, d, ry);
    for (let k = 0; k < 3; k++) { const q = loc(0, 0, ry, -w / 3 + k * w / 3, d / 2 + 0.004); b.add('box', BLACK, q.x, y + h * 0.5, q.z, 0.04, 0.05, 0.006, ry); }
    jroof(b, 0, y + h, 0, w, d, ry, '#4f5a5e', i === tiers.length - 1 ? 0.22 : 0.1);
    // Ziergiebel (Chidori-hafu) an der Front
    if (i < 3) { const q = loc(0, 0, ry, 0, d / 2 + 0.06); b.add('roof', '#4f5a5e', q.x, y + h - 0.02, q.z, w * 0.5, 0.1, 0.1, ry); }
    y += h + 0.11;
  });
  for (const k of [-1, 1]) { const q = loc(0, 0, ry, k * 0.1, 0); b.add('cone4', '#e8c25a', q.x, y + 0.08, q.z, 0.04, 0.08, 0.06, ry, 0, k * 0.6); }   // goldene Shachihoko
  // Ecktürme auf den Außenfeldern, Mauern, Kirschbäume
  for (const p of pts) {
    const ty = footing(b, ctx, p.x * 0.95, p.z * 0.95, 0.3, 0.3, ry, '#7d7870');
    b.add('box', '#8a857c', p.x * 0.95, ty, p.z * 0.95, 0.32, 0.12, 0.32, ry);
    b.add('box', PLASTER, p.x * 0.95, ty + 0.12, p.z * 0.95, 0.26, 0.16, 0.26, ry);
    jroof(b, p.x * 0.95, ty + 0.28, p.z * 0.95, 0.26, 0.26, ry, '#4f5a5e');
    for (const [x, z] of placeSpread(rng, 2, 0.35, 0.5, (x, z) => Math.hypot(p.x + x, p.z + z) > 1.25)) { const X = p.x + x, Z = p.z + z; sakura(b, X, gh(ctx, X, Z), Z, 0.8 + rng() * 0.2, rng); }
  }
  // Brücke über den Graben
  { const q = loc(0, 0, ry, 0, 0.95); b.add('box', '#8a6a4a', q.x, gy + 0.03, q.z, 0.16, 0.03, 0.4, ry); }
}

function buildToriiPath(b, pts, rng, ctx) {
  // Tausend Torii: ein Tunnel aus roten Toren den Hang hinauf zum Schrein, Fuchsstatuen
  const a = pts[0], e = pts[pts.length - 1], ry = axis(a, e) + Math.PI / 2;
  const n = 22;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = a.x + (e.x - a.x) * (0.05 + t * 0.75), z = a.z + (e.z - a.z) * (0.05 + t * 0.75), y = gh(ctx, x, z);
    b.add('box', ROAD, x, y, z, 0.24, 0.012, 0.18, ry + Math.PI / 2);
    torii(b, x, y, z, 0.24, 0.42, ry);
  }
  // Schrein am Ende
  const s = { x: a.x + (e.x - a.x) * 0.92, z: a.z + (e.z - a.z) * 0.92 };
  const sy = footing(b, ctx, s.x, s.z, 0.5, 0.4, ry, STONE_D);
  b.add('box', STONE, s.x, sy, s.z, 0.54, 0.06, 0.44, ry);
  b.add('box', VERMILION, s.x, sy + 0.06, s.z, 0.4, 0.24, 0.32, ry);
  { const q = loc(s.x, s.z, ry, 0, -0.165); b.add('box', '#3a2a22', q.x, sy + 0.06, q.z, 0.26, 0.18, 0.01, ry); }
  jroof(b, s.x, sy + 0.3, s.z, 0.4, 0.32, ry, '#3f6b5a');
  // Fuchsstatuen (Kitsune) mit rotem Lätzchen
  for (const k of [-1, 1]) { const q = loc(s.x, s.z, ry, k * 0.28, -0.32), y = gh(ctx, q.x, q.z); b.add('box', STONE, q.x, y, q.z, 0.08, 0.06, 0.08, ry); b.add('sphere', '#e9e4d8', q.x, y + 0.1, q.z, 0.05, 0.08, 0.05); b.add('cone4', '#e9e4d8', q.x, y + 0.16, q.z, 0.05, 0.06, 0.05, ry); b.add('box', VERMILION, q.x, y + 0.09, q.z, 0.055, 0.03, 0.055, ry); }
  // Wald drumherum
  for (const p of pts) for (const [x, z] of placeSpread(rng, 3, 0.3, 0.65)) {
    const X = p.x + x, Z = p.z + z;
    const d = segDist(X, Z, a.x, a.z, e.x, e.z);
    if (d < 0.32) continue;
    if (rng() < 0.6) matsu(b, X, gh(ctx, X, Z), Z, 0.7, rng); else bamboo(b, X, gh(ctx, X, Z), Z, 1, rng, 5);
  }
  for (let i = 0; i < 3; i++) { const t = 0.15 + i * 0.25; person(b, a.x + (e.x - a.x) * t, gh(ctx, a.x + (e.x - a.x) * t, a.z + (e.z - a.z) * t), a.z + (e.z - a.z) * t, rng, 0.65); }
}

// --- See ---
function buildFloatingTorii(b, pts, rng) {
  // großes Torii im Wasser, Schrein auf Pfählen mit roten Stegen, Boote
  const top = pts[0].top, t = pts[0], s = pts[1];
  const ry = axis(t, s) + Math.PI / 2;
  torii(b, t.x, top - 0.05, t.z, 0.6, 1.15, ry);
  for (const k of [-1, 1]) for (const j of [-1, 1]) { const q = loc(t.x, t.z, ry, k * 0.42, j * 0.12); b.add('cyl16', VERMILION, q.x, top - 0.05, q.z, 0.05, 0.62, 0.05); }   // Stützpfosten
  // Schrein auf Pfählen
  const sy = top + 0.08;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const q = loc(s.x, s.z, ry, -0.36 + i * 0.24, -0.25 + j * 0.25); b.add('cyl6', VERM_D, q.x, top - 0.1, q.z, 0.03, 0.18, 0.03); }
  b.add('box', '#8a6a4a', s.x, sy, s.z, 0.9, 0.03, 0.66, ry);
  b.add('box', VERMILION, s.x, sy + 0.03, s.z, 0.56, 0.24, 0.38, ry);
  { const q = loc(s.x, s.z, ry, 0, 0.192); b.add('box', PLASTER, q.x, sy + 0.08, q.z, 0.4, 0.12, 0.006, ry); }
  jroof(b, s.x, sy + 0.27, s.z, 0.56, 0.38, ry, '#5f6a6e');
  for (const k of [-1, 1]) { const q = loc(s.x, s.z, ry, 0, k * 0.33); b.add('box', VERMILION, q.x, sy + 0.06, q.z, 0.9, 0.02, 0.015, ry); }
  // Steg zum Ufer (dritte Fläche)
  const u = pts[2];
  for (let i = 0; i < 8; i++) { const f = i / 7, x = s.x + (u.x - s.x) * f, z = s.z + (u.z - s.z) * f; b.add('box', '#8a6a4a', x, sy, z, 0.18, 0.025, 0.18, axis(s, u)); for (const k of [-1, 1]) { const q = loc(x, z, axis(s, u), 0, k * 0.09); b.add('box', VERMILION, q.x, sy + 0.06, q.z, 0.18, 0.015, 0.015, axis(s, u)); b.add('cyl6', VERM_D, q.x, top - 0.08, q.z, 0.02, 0.2, 0.02); } }
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.5); sampan(b, rng, u.x + x, top, u.z + z, rng() * 6); }
  lotus(b, t.x + 0.4, top, t.z - 0.3, rng, 6);
  for (let i = 0; i < 4; i++) { const q = loc(s.x, s.z, ry, -0.3 + i * 0.2, 0.28); lantern(b, q.x, sy + 0.03, q.z, 0.45); }
}

function buildRedBridge(b, pts, rng) {
  // geschwungene rote Brücke zwischen zwei Inseln mit Kiefern, Lotus und Koi
  const top = pts[0].top, a = pts[0], e = pts[pts.length - 1];
  for (const p of [a, e]) {
    b.add('boulder', '#6f6a62', p.x, top - 0.1, p.z, 0.9, 0.24, 0.8, rng() * 6);
    b.add('cyl16', '#6f8a46', p.x, top + 0.04, p.z, 0.66, 0.03, 0.56);
    matsu(b, p.x - 0.12, top + 0.06, p.z + 0.1, 0.75, rng);
    lantern(b, p.x + 0.15, top + 0.06, p.z - 0.12, 0.8);
    for (let i = 0; i < 6; i++) { const ang = rng() * 6; b.add('boulder', pick(rng, [STONE, STONE_D]), p.x + Math.cos(ang) * 0.38, top + 0.01, p.z + Math.sin(ang) * 0.32, 0.12, 0.07, 0.1, rng() * 6); }
  }
  const da = Math.hypot(e.x - a.x, e.z - a.z), ux = (e.x - a.x) / da, uz = (e.z - a.z) / da;
  archBridge(b, a.x + ux * 0.3, a.z + uz * 0.3, e.x - ux * 0.3, e.z - uz * 0.3, top + 0.06, 0.32, 0.2);
  for (let i = 0; i < 2; i++) person(b, a.x + (e.x - a.x) * (0.4 + i * 0.15), top + 0.06 + Math.sin((0.4 + i * 0.15) * Math.PI) * 0.32 - 0.02, a.z + (e.z - a.z) * (0.4 + i * 0.15), rng, 0.65, pick(rng, ['#d9778f', '#efe9dc']));
  const m = mid(pts);
  for (const s of [-1, 1]) lotus(b, m.x - uz * 0.45 * s, top, m.z + ux * 0.45 * s, rng, 8);
  for (let i = 0; i < 10; i++) koi(b, m.x + (rng() - 0.5) * 1.2, top, m.z + (rng() - 0.5) * 1.2, rng);
}

// --- Vulkan ---
function onsenPools(pts) { const m = mid(pts); return [[m.x - 0.2, m.z - 0.15, 0.3], [m.x + 0.22, m.z + 0.05, 0.26], [m.x - 0.05, m.z + 0.3, 0.22]]; }
function buildOnsen(b, pts, rng, ctx) {
  // Onsen-Ryokan am Vulkanhang: dampfende Felsbecken, Gasthaus, Laternen, Badende
  const m = mid(pts), inn = pts[0];
  for (const [x, z, r] of onsenPools(pts)) {
    const y = gh(ctx, x, z);
    b.add('cyl16', '#4a4541', x, y - 0.02, z, r * 2 + 0.1, 0.04, r * 1.7 + 0.1);
    b.add('cyl16', '#7ec9c0', x, y + 0.016, z, r * 2, 0.006, r * 1.7);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add('boulder', pick(rng, ['#4a4541', '#57514b', '#6b655e']), x + Math.cos(a) * r, y + 0.02, z + Math.sin(a) * r * 0.85, 0.08 + rng() * 0.04, 0.05, 0.07, rng() * 6); }
    steam(b, x, y + 0.02, z, rng, 3, 0.45);
    for (let i = 0; i < 2; i++) { const a = rng() * 6, q = { x: x + Math.cos(a) * r * 0.5, z: z + Math.sin(a) * r * 0.4 }; b.add('sphere', SKIN, q.x, y + 0.04, q.z, 0.05); b.add('sphere', '#1f1b1a', q.x, y + 0.062, q.z, 0.045, 0.03, 0.045); }
  }
  const ry = axis(inn, m);
  const y = footing(b, ctx, inn.x, inn.z, 0.66, 0.44, ry, STONE_D);
  minka(b, inn.x, y, inn.z, 0.66, 0.44, 0.36, ry, rng, { roof: TILE });
  { const q = loc(inn.x, inn.z, ry, 0, 0.34); b.add('box', '#2f4f8f', q.x, y + 0.08, q.z, 0.2, 0.12, 0.01, ry); }   // Noren mit Onsen-Zeichen
  for (let i = 0; i < 5; i++) { const q = loc(inn.x, inn.z, ry, -0.3 + i * 0.15, 0.36); b.add('sphere', '#f6e6c8', q.x, y + 0.3, q.z, 0.045, 0.06, 0.045); }
  // Bambuszaun als Sichtschutz, Kiefern, Laternen
  for (let i = 0; i < 10; i++) { const a = -0.6 + i * 0.25, q = { x: m.x + Math.cos(a) * 0.62, z: m.z + Math.sin(a) * 0.62 }; b.add('box', '#b9a46a', q.x, gh(ctx, q.x, q.z), q.z, 0.14, 0.22, 0.02, -a + Math.PI / 2); }
  const l = pts[2];
  for (const [x, z] of placeSpread(rng, 3, 0.35, 0.6)) { const X = l.x + x, Z = l.z + z; matsu(b, X, gh(ctx, X, Z), Z, 0.7, rng); }
  for (let i = 0; i < 3; i++) { const q = { x: (inn.x + m.x) / 2 + (i - 1) * 0.15, z: (inn.z + m.z) / 2 + 0.1 }; lantern(b, q.x, gh(ctx, q.x, q.z), q.z, 0.75); }
}

function buildSummitShrine(b, pts, rng, ctx) {
  // Gipfelschrein: Torii am Kraterrand, kleiner Schrein, Pilgerpfad, Steinmännchen, Dampf aus Spalten
  const o = pts[0], other = pts[1];
  const ry = axis(o, other);
  const y = footing(b, ctx, o.x, o.z, 0.5, 0.4, ry, '#4a4541');
  b.add('box', '#57514b', o.x, y, o.z, 0.54, 0.05, 0.44, ry);
  b.add('box', WOOD, o.x, y + 0.05, o.z, 0.34, 0.2, 0.26, ry);
  { const q = loc(o.x, o.z, ry, 0, 0.132); b.add('box', PLASTER, q.x, y + 0.12, q.z, 0.14, 0.06, 0.006, ry); }
  jroof(b, o.x, y + 0.25, o.z, 0.34, 0.26, ry, '#3f6b5a');
  { const q = loc(o.x, o.z, ry, 0, 0.42), qy = gh(ctx, q.x, q.z); torii(b, q.x, qy, q.z, 0.3, 0.46, ry); }
  // Schreinglocke mit Seil
  { const q = loc(o.x, o.z, ry, 0.12, 0.16); rod(b, '#d9c89a', q.x, y + 0.24, q.z, q.x, y + 0.08, q.z, 0.012); b.add('sphere', '#b88a3a', q.x, y + 0.24, q.z, 0.04); }
  // Pilger auf dem Pfad, Steinmännchen, Dampf
  const path = serpentine(other, o);
  for (let i = 2; i < path.length - 1; i += 3) person(b, path[i][0], gh(ctx, path[i][0], path[i][1]), path[i][1], rng, 0.6, '#efe9dc', true);
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.5); const X = o.x + x, Z = o.z + z; if (Math.hypot(x, z) > 0.32) steam(b, X, gh(ctx, X, Z), Z, rng, 2, 0.35); }
  for (const p of pts.slice(1)) boulders(b, ctx, rng, p.x, p.z, 0.6, 6, ['#3e3a37', '#4a4541', '#57514b'], 0.18, path.map(([x, z]) => [x, z, 0.1]));
  for (const p of pts.slice(1)) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.6)) { const X = p.x + x, Z = p.z + z, g = ctx.ground(X, Z); if (g.e < 1.0) matsu(b, X, g.h, Z, 0.55, rng); }
}

// ---------- Speziallandschaften: Bauplan ----------
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });
const LANDMARKS = [
  L('terraces', 'Reisterrassen', BENT, 'rice', buildTerraces),
  L('harvest', 'Reisernte', LINE3, 'rice', buildHarvest),
  L('bambooforest', 'Bambushain', LINE3, 'bamboo', buildBambooForest),
  L('teahouse', 'Teehaus-Garten', TRI, 'bamboo', buildTeahouse),
  L('hanami', 'Hanami-Fest', TRI, 'sakura', buildHanami),
  L('pagoda', 'Pagode', RHOMB, 'sakura', buildPagoda),
  L('castle', 'Burg', RHOMB, 'village', buildCastle),
  L('toriipath', 'Tausend Torii', LINE3, 'village', buildToriiPath),
  L('floatingtorii', 'Torii im See', TRI, 'lake', buildFloatingTorii),
  L('redbridge', 'Rote Brücke', LINE3, 'lake', buildRedBridge),
  L('onsen', 'Onsen-Ryokan', BENT, 'volcano', buildOnsen),
  L('summitshrine', 'Gipfelschrein', TRI, 'volcano', buildSummitShrine),
];
// Bauplätze im Gelände (lokal zum Mittelpunkt der Speziallandschaft)
const PADS = {
  onsen: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.42, e: 0.5, rel: 0.85, fall: 0.35 }, ...onsenPools(pts).map(([x, z, r]) => ({ x, z, r: r + 0.1, e: 0.5, rel: 0.85, fall: 0.3 }))],
  summitshrine: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.36, e: 0.9, rel: 1.0, fall: 0.35 }, ...pathPads(serpentine(pts[1], pts[0]), 0.035, GRAVEL)],
};
for (const d of LANDMARKS) if (PADS[d.id]) d.pads = PADS[d.id];

// ---------- einzigartige Felder ----------
function uniqueScarecrow(b, rng, top, ctx) {
  // Vogelscheuche (Kakashi) im Reisfeld
  paddy(b, -0.15, top, 0.05, 0.6, 0.5, 0.3, rng, 0.8);
  const x = 0.3, z = -0.2, y = gh(ctx, x, z);
  rod(b, WOOD, x, y, z, x, y + 0.5, z, 0.03);
  b.add('box', WOOD, x, y + 0.36, z, 0.4, 0.025, 0.025, 0.3);
  b.add('box', '#3f78c8', x, y + 0.2, z, 0.16, 0.18, 0.08, 0.3);
  for (const k of [-1, 1]) { const q = loc(x, z, 0.3, k * 0.13, 0); b.add('box', '#3f78c8', q.x, y + 0.32, q.z, 0.12, 0.06, 0.07, 0.3); }
  b.add('sphere', '#e9e2d0', x, y + 0.45, z, 0.1);
  b.add('cone8', '#cdb27a', x, y + 0.5, z, 0.28, 0.08, 0.28);
  b.add('sphere', '#2a2624', x + 0.15, y + 0.52, z + 0.1, 0.04, 0.03, 0.06);
}
function uniqueKoiPond(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', '#6f6a62', 0, y - 0.02, 0, 1.0, 0.03, 0.8);
  b.add('cyl16', '#2f6f78', 0, y + 0.008, 0, 0.92, 0.006, 0.72);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; b.add('boulder', pick(rng, [STONE, STONE_D, '#6b7a5a']), Math.cos(a) * 0.48, y + 0.01, Math.sin(a) * 0.38, 0.1, 0.06, 0.09, rng() * 6); }
  for (let i = 0; i < 9; i++) koi(b, (rng() - 0.5) * 0.6, y + 0.014, (rng() - 0.5) * 0.45, rng);
  lotus(b, -0.15, y + 0.008, 0.1, rng, 5);
  archBridge(b, -0.4, -0.05, 0.4, 0.05, y + 0.02, 0.12, 0.12);
  lantern(b, 0.5, gh(ctx, 0.5, 0.35), 0.35, 0.8);
  matsu(b, -0.5, gh(ctx, -0.5, -0.38), -0.38, 0.55, rng);
}
function uniqueZenGarden(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('cyl16', '#e7e2d4', 0, y - 0.005, 0, 1.0, 0.012, 0.86);
  // geharkte Linien und Kreise um drei Steine
  for (let i = 0; i < 9; i++) b.add('box', '#d6d0c0', 0, y + 0.008, -0.36 + i * 0.09, 0.9, 0.004, 0.012);
  for (const [x, z, s] of [[-0.18, 0.05, 1], [0.22, -0.12, 0.7], [0.1, 0.22, 0.5]]) {
    b.add('cyl16', '#e7e2d4', x, y + 0.009, z, 0.3 * s + 0.1, 0.004, 0.3 * s + 0.1);
    for (let k = 1; k <= 2; k++) b.add('torus', '#d6d0c0', x, y + 0.006, z, (0.14 * s + k * 0.06) * 2.2, 0.08, (0.14 * s + k * 0.06) * 2.2);
    b.add('boulder', pick(rng, ['#5f5b55', '#6f6a62', '#4f4b47']), x, y + 0.04 * s, z, 0.2 * s, 0.16 * s, 0.17 * s, rng() * 6);
    b.add('cyl16', '#5d7a3e', x, y + 0.008, z, 0.24 * s, 0.006, 0.22 * s);
  }
  // Holzveranda und Bambus am Rand
  b.add('box', '#8a6a4a', 0, y, -0.48, 0.6, 0.05, 0.12, 0);
  for (const x of [-0.45, 0.45]) bamboo(b, x, gh(ctx, x, -0.42), -0.42, 0.8, rng, 4);
}
function uniqueTempleBell(b, rng, top, ctx) {
  // Glockenturm mit großer Bronzeglocke und Stoßbalken
  const ry = 0.4, y = footing(b, ctx, 0, 0, 0.5, 0.5, ry, STONE_D);
  b.add('box', STONE, 0, y, 0, 0.54, 0.08, 0.54, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(0, 0, ry, sx * 0.2, sz * 0.2); b.add('cyl16', VERMILION, p.x, y + 0.08, p.z, 0.04, 0.46, 0.04); }
  jroof(b, 0, y + 0.54, 0, 0.44, 0.44, ry, TILE, 0.22);
  b.add('cyl16', '#6b5a3a', 0, y + 0.24, 0, 0.18, 0.26, 0.18);
  b.add('dome', '#6b5a3a', 0, y + 0.5, 0, 0.18, 0.08, 0.18);
  b.add('torus', '#5a4a2e', 0, y + 0.26, 0, 0.4, 0.4, 0.4);
  { const p = loc(0, 0, ry, -0.2, 0); rod(b, '#d9c89a', p.x, y + 0.5, p.z, p.x, y + 0.36, p.z, 0.008); lying(b, 'cyl16', '#8a6a4a', loc(0, 0, ry, -0.32, 0).x, y + 0.34, loc(0, 0, ry, -0.32, 0).z, 0.05, 0.22, ry); }
  sakura(b, 0.42, gh(ctx, 0.42, 0.3), 0.3, 0.6, rng);
  lantern(b, -0.4, gh(ctx, -0.4, 0.35), 0.35, 0.8);
}
function uniqueOldCherry(b, rng, top, ctx) {
  // uralter Kirschbaum mit Stützen, Strohseil (Shimenawa) und Bank
  const y = gh(ctx, 0, 0);
  rod(b, '#3f2d28', 0, y, 0, 0.08, y + 0.5, 0.02, 0.16, 'cyl16');
  const tips = [];
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + 0.3, e = { x: 0.08 + Math.cos(a) * 0.48, z: 0.02 + Math.sin(a) * 0.42, y: y + 0.62 + (k % 2) * 0.12 };
    rod(b, '#3f2d28', 0.08, y + 0.45, 0.02, e.x, e.y, e.z, 0.06);
    tips.push(e);
    rod(b, WOOD, e.x * 0.85, y, e.z * 0.85, e.x * 0.85, e.y - 0.04, e.z * 0.85, 0.025);   // Stütze
  }
  for (const e of tips) { b.add('puff', pick(rng, BLOSSOM), e.x, e.y - 0.04, e.z, 0.5, 0.34, 0.46, rng() * 6); b.add('puff', pick(rng, BLOSSOM), e.x * 0.8, e.y + 0.12, e.z * 0.8, 0.36, 0.24, 0.34, rng() * 6); }
  b.add('puff', pick(rng, BLOSSOM), 0.08, y + 0.92, 0.02, 0.5, 0.3, 0.46, 1);
  b.add('torus', '#d9c89a', 0.02, y + 0.26, 0.005, 0.38, 0.6, 0.38);
  for (let i = 0; i < 3; i++) b.add('box', PLASTER, 0.02 + Math.cos(i * 2) * 0.19, y + 0.2, 0.005 + Math.sin(i * 2) * 0.19, 0.03, 0.07, 0.006, -i * 2);
  petals(b, 0, y, 0, rng, 0.6);
  petals(b, 0, y, 0, rng, 0.45);
  b.add('box', '#8a6a4a', -0.4, gh(ctx, -0.4, 0.35) + 0.07, 0.35, 0.3, 0.025, 0.08, 0.6);
}
function uniqueJizo(b, rng, top, ctx) {
  // Reihe von Jizo-Statuen mit roten Mützen und Lätzchen am Bergpfad, Windrädchen
  const ry = 0.3;
  for (let i = 0; i < 6; i++) {
    const q = loc(0, 0, ry, -0.4 + i * 0.16, (i % 2) * 0.04), y = gh(ctx, q.x, q.z);
    b.add('box', STONE_D, q.x, y, q.z, 0.1, 0.04, 0.1, ry);
    b.add('cyl16', '#9a968e', q.x, y + 0.04, q.z, 0.08, 0.12, 0.07);
    b.add('sphere', '#a39f97', q.x, y + 0.19, q.z, 0.065);
    b.add('dome', VERMILION, q.x, y + 0.2, q.z, 0.075, 0.06, 0.075);
    b.add('cone8', VERMILION, q.x, y + 0.1, q.z, 0.095, 0.08, 0.085);
    if (i % 2) { const w = loc(q.x, q.z, ry, 0.05, 0.08); rod(b, '#3a3430', w.x, y, w.z, w.x, y + 0.22, w.z, 0.006); b.add('cyl16', pick(rng, ['#f2c14e', '#d94a4a', '#3f78c8']), w.x, y + 0.22, w.z, 0.06, 0.008, 0.06, ry, Math.PI / 2); }
  }
  matsu(b, 0.2, gh(ctx, 0.2, -0.4), -0.4, 0.6, rng);
  lantern(b, -0.5, gh(ctx, -0.5, 0.3), 0.3, 0.8);
}

// Rand einzigartiger Felder: passt sich der Landschaft der Nachbarn an
const RIM = (b) => ({
  volcano: (x, y, z, rng, s) => b.add('boulder', pick(rng, ['#3e3a37', '#4a4541', '#57514b']), x, y + 0.03 * s, z, 0.2 * s, 0.12 * s, 0.17 * s, rng() * 6),
  bamboo: (x, y, z, rng, s) => bamboo(b, x, y, z, 0.6 * s, rng, 3),
  sakura: (x, y, z, rng, s) => { petals(b, x, y, z, rng, 0.12); if (rng() < 0.4) sakura(b, x, y, z, 0.45 * s, rng); },
  rice: (x, y, z, rng, s) => { for (let k = 0; k < 4; k++) b.add('cone4', pick(rng, RICE), x + (rng() - 0.5) * 0.1, y, z + (rng() - 0.5) * 0.1, 0.035, 0.08 * s, 0.035); },
  village: (x, y, z, rng, s) => lantern(b, x, y, z, 0.55 * s, false),
  lake: (x, y, z, rng, s, g) => { if (g.s < 0.5) for (let k = 0; k < 4; k++) b.add('cyl6', '#6d8a3e', x + (rng() - 0.5) * 0.08, y, z + (rng() - 0.5) * 0.08, 0.012, 0.14 * s, 0.012); },
});
const withRim = (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });

// Luft: Kirschblütenblätter segeln herab, feiner Frühlingsdunst, abends Glühwürmchen
const springAir = makeAmbient([
  { n: 90, W: 36, H: 1.8, size: 0.05, speed: [-0.09, -0.03], sway: 0.6, opacity: 0.95, color: '#f6c3d2', flutter: 0.7, drift: 0.5 },
  { n: 70, W: 40, H: 1.4, size: 0.02, speed: [-0.01, 0.04], sway: 0.25, opacity: 0.45, color: '#fff2f4' },
]);

export default {
  id: 'japan',
  name: 'Japan',
  blurb: 'Kirschblüte, Reisfelder, Vulkan',
  badge: ['#fbcfe8', '#db2777', '#831843'],
  glyph: 'torii',
  ink: '#FFFFFF',
  background: '#a9c8ec',
  frontierColor: '#ffffff',
  slotColor: '#ffe8ef',
  frameColor: '#c9a98a',
  defaultType: 'rice',
  start: ['rice', 'sakura', 'village', 'bamboo', 'lake', 'volcano', 'rice'],
  waterType: 'lake',
  mountainType: 'volcano',
  relief: { low: '#6f8a46', rock: '#5f5852', dark: '#3e3a37', snow: '#eef2f6', wet: '#33302d', flower: '#d99aae', lush: '#4d7a33' },
  // Vulkan passt sich den Nachbarn an: grün neben Reis und Bambus, rosa Hänge neben der Kirschblüte, nasser Fels am See
  affinity: { rice: 'green', bamboo: 'green', sakura: 'flower', lake: 'wet' },
  shore: '#b9aa86',
  terrains: {
    rice: { surface: 'grass', name: 'Reisfeld', glyph: 'rice', ink: '#F2FFE4', rough: 0.9, color: '#86a84a', side: '#6e5a40', ui: '#7aa63a', weight: 21, deco: decoRice },
    bamboo: { surface: 'moss', name: 'Bambushain', glyph: 'bamboo', ink: '#EFFAE0', rough: 0.92, color: '#6a8b3e', side: '#5a4a36', ui: '#4f8a3a', weight: 18, deco: decoBamboo },
    sakura: { surface: 'grass', name: 'Kirschhain', glyph: 'blossom', ink: '#FFF0F5', rough: 0.92, color: '#94ad62', side: '#6e5a40', ui: '#e07a9c', weight: 18, deco: decoSakura },
    village: { surface: 'dirt', name: 'Dorf', glyph: 'house', ink: '#FFF1E6', rough: 0.88, color: '#b8a586', side: '#8a7458', ui: '#a8644a', weight: 17, deco: decoVillage },
    lake: { surface: 'sand', name: 'See', glyph: 'wave', ink: '#D9FBFF', rough: 0.1, color: LAKE, side: '#2a6a80', ui: '#2f8aa8', height: 0.14, weight: 15, deco: decoLake },
    volcano: { surface: 'rock', name: 'Vulkan', glyph: 'volcano', ink: '#FBF8F1', rough: 0.85, color: '#6b6560', side: '#4f4a45', ui: '#6b5a55', weight: 11, deco: decoVolcano },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { rice: 'Reisebene', bamboo: 'Bambusmeer', sakura: 'Blütenmeer', village: 'Altstadt', lake: 'Großer See', volcano: 'Vulkankette' },
  uniqueBase: { color: '#a89a78', side: '#6e5a40' },
  uniques: [
    { id: 'scarecrow', name: 'Vogelscheuche', likes: 'rice', mult: 2, build: uniqueScarecrow },
    { id: 'koipond', name: 'Koi-Teich', likes: 'lake', mult: 2, build: uniqueKoiPond },
    { id: 'zengarden', name: 'Zen-Garten', likes: 'bamboo', mult: 2, build: uniqueZenGarden },
    { id: 'templebell', name: 'Tempelglocke', likes: 'village', mult: 2, build: uniqueTempleBell, pad: 0.56 },
    { id: 'oldcherry', name: 'Uralter Kirschbaum', likes: 'sakura', mult: 3, build: uniqueOldCherry },
    { id: 'jizo', name: 'Jizo-Statuen', likes: 'volcano', mult: 2, build: uniqueJizo, pad: 0.6 },
  ].map(withRim),
  ambient: springAir,
  // klares, kühles Seewasser
  water: { absorb: [10, 3.4, 3.8], deep: '#1d6f86', mix: 0.34, gain: 0.36 },
  // Himmel/Licht: Frühlingsblau mit rosa Dunst am Horizont
  sky: { top: '#4f86d0', mid: '#a9c8ec', horizon: '#f4dfe6', fog: '#e2e2ec', sun: '#fff2e0', fill: '#c4d2ee', rim: '#ffe2ea', clouds: '#ffffff' },
  surfaces: {
    '#ffd45e': [0.5, 0, 1], '#e0452f': [0.5, 0, 0.6], '#f6e6c8': [0.5, 0, 0.7],
    '#3b8aa0': [0.1, 0, 0], '#7aa6b2': [0.12, 0, 0], '#7ec9c0': [0.1, 0, 0], '#3e7f86': [0.1, 0, 0], '#2f6f78': [0.1, 0, 0],
    '#c8402c': [0.45, 0, 0], '#b88a3a': [0.35, 0.9, 0], '#e8c25a': [0.3, 1, 0], '#6b5a3a': [0.4, 0.8, 0], '#5a5f6a': [0.4, 0.7, 0],
  },
  en: {
    name: 'Japan',
    blurb: 'Cherry blossom, rice fields, volcano',
    terrains: { rice: 'Rice field', bamboo: 'Bamboo grove', sakura: 'Cherry grove', village: 'Village', lake: 'Lake', volcano: 'Volcano' },
    clusters: { rice: 'Rice plain', bamboo: 'Sea of bamboo', sakura: 'Sea of blossom', village: 'Old town', lake: 'Great lake', volcano: 'Volcanic range' },
    supers: {
      terraces: 'Rice Terraces', harvest: 'Rice Harvest', bambooforest: 'Bamboo Grove', teahouse: 'Tea House Garden',
      hanami: 'Hanami Festival', pagoda: 'Pagoda', castle: 'Castle', toriipath: 'Thousand Torii',
      floatingtorii: 'Floating Torii', redbridge: 'Red Bridge', onsen: 'Onsen Ryokan', summitshrine: 'Summit Shrine',
    },
    uniques: { scarecrow: 'Scarecrow', koipond: 'Koi Pond', zengarden: 'Zen Garden', templebell: 'Temple Bell', oldcherry: 'Ancient Cherry Tree', jizo: 'Jizo Statues' },
  },
};
