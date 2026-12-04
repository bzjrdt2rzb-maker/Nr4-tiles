// Land "Skandinavien": Feldarten, Dekoration, Speziallandschaften und einzigartige Felder.
// Sommer im Flachland, Schnee auf den Gipfeln und auf Schneefeldern. Kultur statt Klischees:
// Falunrote Häuser mit weißen Ecken, Grasdächer, Stabkirche, Sauna, Langschiffe, Mittsommer, Windräder.
import * as THREE from 'three';
import { pick, inHex, loc, segment, pine } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { rod, gh, footing, drape, cable, cableAt, pylon, steam, boulders, windowAt, chalet, adaptiveRim, shade, lying, flowerPatches, nearType } from './kit.js';

const WHITE = '#f5faff';
const TRIM = '#f4f1ea';
// Falunrot (häufig), Ocker, Weiß, Hellgelb, Taubenblau, Tannengrün, Schwarzbraun
const HOUSE_COLORS = ['#9b2f24', '#9b2f24', '#a8392b', '#d9a441', '#eeeae0', '#f0d98a', '#7f98ad', '#3f5f4a', '#3b3330'];
// Schiefer, Ziegel, Grasdach (häufig), Schwarz
const ROOFS = ['#3f444c', '#8c3b2e', '#6f8f45', '#6f8f45', '#2f3136'];
const GREENS = ['#2e6b45', '#357a4c', '#285e3d', '#3d8452'];
const ROAD = '#b3a385', ROAD_EDGE = '#978869';
const SKIN = '#f1c9a5';
const CLOTHES = ['#c0392b', '#2e5fa8', '#f2c14e', '#3f8a55', '#7d5aa6', '#e07b39'];

// ---------- kleine Bausteine ----------
const count = (c, base) => Math.max(1, Math.round(base * c.frac));

function birch(b, x, y, z, s, rng) {
  const ry = rng() * 6, t = loc(x, z, ry, 0.04 * s, 0);
  rod(b, '#ebe7de', x, y, z, t.x, y + 0.62 * s, t.z, 0.055 * s, 'cyl16');
  for (let i = 0; i < 4; i++) b.add('box', '#2f2c29', x + (t.x - x) * i / 6, y + (0.08 + i * 0.12) * s, z + (t.z - z) * i / 6, 0.06 * s, 0.014 * s, 0.025 * s, rng() * 6);
  const br = loc(x, z, ry, -0.12 * s, 0.05 * s);
  rod(b, '#d9d4ca', t.x, y + 0.36 * s, t.z, br.x, y + 0.56 * s, br.z, 0.025 * s);
  const g = pick(rng, ['#7fae47', '#8bb850', '#73a23f']);
  b.add('puff', g, t.x, y + 0.5 * s, t.z, 0.4 * s, 0.46 * s, 0.38 * s, ry);
  b.add('puff', pick(rng, ['#8fbf4f', '#9cc65c']), t.x + 0.08 * s, y + 0.74 * s, t.z - 0.04 * s, 0.26 * s, 0.3 * s, 0.26 * s, ry + 1);
  b.add('puff', g, br.x, y + 0.56 * s, br.z, 0.22 * s, 0.22 * s, 0.22 * s, ry + 2);
}

function sheep(b, x, y, z, ry, s = 1) {
  const p = loc(x, z, ry, 0, 0.14 * s), e = loc(x, z, ry, 0, 0.16 * s);
  b.add('puff', '#eeeae0', x, y + 0.09 * s, z, 0.18 * s, 0.14 * s, 0.25 * s, ry);
  b.add('sphere', '#33302d', p.x, y + 0.12 * s, p.z, 0.065 * s, 0.075 * s, 0.09 * s, ry);
  for (const k of [-1, 1]) { const q = loc(e.x, e.z, ry, k * 0.04 * s, -0.03 * s); b.add('sphere', '#33302d', q.x, y + 0.16 * s, q.z, 0.05 * s, 0.018 * s, 0.025 * s, ry); }
  for (const [lx, lz] of [[-0.05, -0.07], [0.05, -0.07], [-0.05, 0.06], [0.05, 0.06]]) {
    const l = loc(x, z, ry, lx * s, lz * s);
    b.add('cyl6', '#33302d', l.x, y, l.z, 0.022 * s, 0.07 * s, 0.022 * s);
  }
}

function person(b, x, y, z, rng, s = 1, color) {
  const c = color || pick(rng, CLOTHES), ry = rng() * 6;
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.02 * s, 0); b.add('cyl6', '#2f3440', l.x, y, l.z, 0.032 * s, 0.09 * s, 0.032 * s); }
  b.add('cyl16', c, x, y + 0.085 * s, z, 0.085 * s, 0.11 * s, 0.065 * s);
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.05 * s, 0); b.add('cyl6', c, l.x, y + 0.1 * s, l.z, 0.024 * s, 0.09 * s, 0.024 * s, 0, 0, k * 0.12); }
  b.add('sphere', SKIN, x, y + 0.235 * s, z, 0.065 * s);
  b.add('sphere', pick(rng, ['#3a2a20', '#8a6a3a', '#d8b878', '#2a2520']), x, y + 0.255 * s, z, 0.068 * s, 0.04 * s, 0.068 * s);
}

// Heureuter (Hesje): Pfosten mit Heu dazwischen
function hayRack(b, x, y, z, ry, len = 0.5) {
  for (const t of [-0.5, 0, 0.5]) { const p = loc(x, z, ry, t * len, 0); b.add('cyl6', '#6b4a33', p.x, y, p.z, 0.025, 0.2, 0.025); }
  b.add('box', '#cdb46a', x, y + 0.05, z, len, 0.12, 0.06, ry);
}

// Steinmännchen (Varde) auf Gipfeln und Wegen
function cairn(b, x, y, z, s = 1) {
  b.add('rock', '#8a9099', x, y + 0.04 * s, z, 0.16 * s, 0.09 * s, 0.16 * s, 0.3);
  b.add('rock', '#9aa1a9', x, y + 0.11 * s, z, 0.12 * s, 0.08 * s, 0.12 * s, 1.1);
  b.add('rock', '#8a9099', x, y + 0.17 * s, z, 0.08 * s, 0.07 * s, 0.08 * s, 2);
}

// Tretschlitten (Spark)
function kicksled(b, x, y, z, ry) {
  b.add('box', '#6c737b', x, y, z, 0.04, 0.012, 0.3, ry);
  const s = loc(x, z, ry, 0, 0.04);
  b.add('box', '#9b2f24', s.x, y + 0.06, s.z, 0.12, 0.04, 0.1, ry);
  const h = loc(x, z, ry, 0, -0.08);
  b.add('box', '#6b4a33', h.x, y, h.z, 0.1, 0.22, 0.02, ry);
}

// Kote / Lávvu-Zelt der Samen: Zeltkegel mit herausragenden Stangen
function lavvu(b, x, y, z, s, rng) {
  b.add('cone8', pick(rng, ['#d8cdb5', '#cbbd9f', '#e2d8c2']), x, y, z, 0.42 * s, 0.5 * s, 0.42 * s);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.add('cyl6', '#6b4a33', x + Math.cos(a) * 0.02 * s, y + 0.42 * s, z + Math.sin(a) * 0.02 * s, 0.015 * s, 0.16 * s, 0.015 * s, 0, Math.sin(a) * 0.35, Math.cos(a) * 0.35);
  }
  b.add('box', '#3b3330', x, y, z + 0.17 * s, 0.1 * s, 0.16 * s, 0.03 * s);
}

function campfire(b, x, y, z) {
  for (let i = 0; i < 3; i++) b.add('cyl6', '#6b4a33', x, y, z, 0.035, 0.22, 0.035, i, Math.PI / 2);
  b.add('cone6', '#ff9a2b', x, y + 0.02, z, 0.1, 0.18, 0.1);
  b.add('cone6', '#ffe066', x, y + 0.02, z, 0.05, 0.11, 0.05);
}

function rowboat(b, rng, x, y, z, ry, s = 1) {
  b.add('box', pick(rng, ['#9b2f24', '#f4f1ea', '#2e5fa8', '#3f5f4a']), x, y - 0.02, z, 0.16 * s, 0.07 * s, 0.4 * s, ry);
  const p = loc(x, z, ry, 0, 0.06 * s);
  b.add('box', '#6b4a33', p.x, y + 0.035 * s, p.z, 0.15 * s, 0.015 * s, 0.05 * s, ry);
}

function sailboat(b, rng, x, y, z, ry, s = 1) {
  b.add('box', '#f4f1ea', x, y - 0.03, z, 0.2 * s, 0.1 * s, 0.55 * s, ry);
  b.add('box', '#3b4a5c', x, y + 0.05 * s, z, 0.21 * s, 0.03 * s, 0.56 * s, ry);
  b.add('cyl6', '#e8e2d4', x, y, z, 0.025 * s, 0.75 * s, 0.025 * s);
  const p = loc(x, z, ry, 0, -0.1 * s);
  b.add('roof', '#ffffff', p.x, y + 0.12 * s, p.z, 0.02 * s, 0.6 * s, 0.3 * s, ry);
}

// Skandinavisches Holzhaus: Natursteinsockel, Stülpschalung, weiße Ecken und Windbretter,
// weiß gerahmte Sprossenfenster, Tür mit Vordach, Schornstein. floors > 1: Stadthaus
function nordHouse(b, x, y, z, w, d, h, ry, body, roof, rng) {
  b.add('box', '#6e6a64', x, y - 0.02, z, w + 0.02, 0.05, d + 0.02, ry);
  b.add('box', body, x, y + 0.03, z, w, h - 0.03, d, ry);
  // Schalungsfugen auf der Front
  const nb = Math.max(3, Math.round(w / 0.06));
  for (let i = 1; i < nb; i++) { const p = loc(x, z, ry, -w / 2 + (i * w) / nb, d / 2 + 0.002); b.add('box', shade(body, 0.8), p.x, y + 0.03, p.z, 0.006, h - 0.03, 0.004, ry); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = loc(x, z, ry, sx * w / 2, sz * d / 2);
    b.add('box', TRIM, p.x, y + 0.03, p.z, 0.028, h - 0.03, 0.028, ry);
  }
  const rh = Math.min(0.3, w * 0.8);
  b.add('roof', roof, x, y + h, z, w * 1.16, rh, d * 1.12, ry);
  // Windbretter an den Giebeln
  for (const sz of [-1, 1]) { const p = loc(x, z, ry, 0, sz * d * 0.565); b.add('roof', TRIM, p.x, y + h + 0.005, p.z, w * 1.18, rh + 0.012, 0.012, ry); b.add('roof', roof, p.x, y + h + 0.01, p.z, w * 1.16, rh, 0.014, ry); }
  const floors = Math.max(1, Math.round(h / 0.19));
  for (let f = 0; f < floors; f++) {
    const yy = y + (h * (f + 0.55)) / floors - 0.04;
    for (const sx of [-0.26, 0.26]) {
      if (f === 0 && sx < 0) continue;
      const p = loc(x, z, ry, sx * w, d / 2 + 0.005);
      b.add('box', TRIM, p.x, yy - 0.012, p.z, 0.085, 0.1, 0.012, ry);
      const g = loc(x, z, ry, sx * w, d / 2 + 0.011), lit = rng() < 0.35;
      b.add('box', lit ? '#ffd45e' : '#4d5a66', g.x, yy, g.z, 0.058, 0.074, 0.008, ry);
      const m = loc(x, z, ry, sx * w, d / 2 + 0.016);
      b.add('box', TRIM, m.x, yy, m.z, 0.006, 0.074, 0.006, ry);
      b.add('box', TRIM, m.x, yy + 0.034, m.z, 0.058, 0.006, 0.006, ry);
      b.add('box', TRIM, m.x, yy - 0.016, m.z, 0.1, 0.01, 0.022, ry);
    }
    const s = loc(x, z, ry, w / 2 + 0.008, 0);
    b.add('box', TRIM, s.x, yy - 0.01, s.z, 0.008, 0.09, 0.075, ry);
    const sg = loc(x, z, ry, w / 2 + 0.013, 0);
    b.add('box', rng() < 0.3 ? '#ffd45e' : '#4d5a66', sg.x, yy, sg.z, 0.006, 0.066, 0.052, ry);
  }
  const door = loc(x, z, ry, -0.26 * w, d / 2 + 0.008), dh = Math.min(0.13, h * 0.6);
  b.add('box', TRIM, door.x, y + 0.03, door.z, 0.095, dh + 0.012, 0.008, ry);
  const dd = loc(x, z, ry, -0.26 * w, d / 2 + 0.013);
  b.add('box', '#3b3330', dd.x, y + 0.03, dd.z, 0.07, dh, 0.008, ry);
  const vd = loc(x, z, ry, -0.26 * w, d / 2 + 0.04);
  b.add('box', '#6e6a64', vd.x, y - 0.02, vd.z, 0.13, 0.05, 0.07, ry);
  b.add('roof', roof, vd.x, y + 0.04 + dh, vd.z, 0.14, 0.04, 0.08, ry);
  const c = loc(x, z, ry, w * 0.24, -d * 0.15);
  b.add('box', '#5b4a4a', c.x, y + h + 0.06, c.z, 0.06, 0.2, 0.06, ry);
  b.add('box', '#3f3535', c.x, y + h + 0.26, c.z, 0.075, 0.02, 0.075, ry);
}

// Punkte mit Mindestabstand im eigenen Bereich (ok: zusätzliche Bedingung)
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
function placeSpread(rng, n, minD, rad) {
  const pts = [];
  let tries = 0;
  while (pts.length < n && tries++ < 80) {
    const [x, z] = inHex(rng, rad);
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > minD)) pts.push([x, z]);
  }
  return pts;
}
const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};

// ---------- Deko pro Feldart ----------
// c = { rng, top, pt(), raw(), ground(x,z) -> {h,s,e}, flatAt(x,z), frac, level, idxs, sides, nbSides, group, grow }
//   pt():     Zufallspunkt im eigenen Bereich, bevorzugt eben (nicht am Ufer, nicht am Hang)
//   frac:     Anteil des Feldes (1 = ganzes Feld)
//   level:    wie viele Nachbarn mit passender Kante anliegen (0–6, nur bei ganzen Feldern)
//   grow:     0..1 – wie groß die zusammenhängende Gruppe dieser Feldart ist

function decoMeadow(b, c) {
  const { rng, top } = c;
  // Gras und Blumen (Lupinen, Margeriten, Butterblumen)
  for (let i = 0; i < count(c, 9 + rng() * 5); i++) {
    const [x, z] = c.pt();
    const r = rng();
    if (r < 0.45) {
      const g = pick(rng, ['#6f9a45', '#7fae52', '#5f8c3c']);
      for (let k = 0; k < 3; k++) b.add('cone4', g, x + (rng() - 0.5) * 0.06, top, z + (rng() - 0.5) * 0.06, 0.045, 0.09 + rng() * 0.06, 0.045, rng() * 6, (rng() - 0.5) * 0.4);
    } else if (r < 0.75) {
      const col = pick(rng, ['#8a5cc7', '#b06ad0', '#d46aa8', '#7b6fd6']);
      b.add('cyl6', '#4f7a34', x, top, z, 0.015, 0.06, 0.015);
      b.add('cone6', col, x, top + 0.05, z, 0.05, 0.17 + rng() * 0.06, 0.05);
    } else {
      b.add('sphere', pick(rng, ['#ffffff', '#f2d04a', '#fff3a8']), x, top + 0.02, z, 0.05, 0.03, 0.05);
    }
  }
  // große Wiesen werden zur Blumenwiese: Lupinen-Flecken, Margeriten und Butterblumen
  if (c.grow > 0.3 && c.frac >= 0.5) {
    const k = c.grow * c.frac;
    flowerPatches(b, c, Math.round(2 + 5 * k), ['#7b5cc7', '#9a6ad0', '#d46aa8', '#c25a9a', '#f4f1ea'], { tall: true, size: 1 + 0.4 * c.grow });
    flowerPatches(b, c, Math.round(2 + 4 * k), ['#ffffff', '#f2d04a', '#fff3a8', '#d23c3c'], { size: 1 + 0.3 * c.grow });
  }
  if (c.level === 6) {
    // Blumenwiese: rote Scheune, Schafe, Lupinenfeld
    const ry = rng() * 6;
    b.add('box', '#9b2f24', -0.15, top, -0.1, 0.5, 0.32, 0.36, ry);
    b.add('roof', '#3f444c', -0.15, top + 0.32, -0.1, 0.56, 0.22, 0.4, ry);
    { const p = loc(-0.15, -0.1, ry, 0, 0.185); b.add('box', TRIM, p.x, top, p.z, 0.18, 0.2, 0.01, ry); }
    for (let i = 0; i < 4; i++) { const [x, z] = c.pt(); if (Math.hypot(x + 0.15, z + 0.1) > 0.42) sheep(b, x, top, z, rng() * 6, 0.9 + rng() * 0.2); }
    return;
  }
  if (c.frac < 0.5) return;
  const r = rng();
  if (r < 0.3) {
    const [x, z] = c.pt();
    const ry = rng() * 6;
    for (let i = 0; i < 1 + Math.floor(rng() * 3); i++) { const p = loc(x, z, ry, i * 0.18, (i % 2) * 0.14); sheep(b, p.x, top, p.z, ry + (rng() - 0.5), 0.85 + rng() * 0.2); }
  } else if (r < 0.52) {
    for (const [x, z] of spreadIn(c, 1 + Math.floor(rng() * 2), 0.3)) birch(b, x, top, z, 0.6 + rng() * 0.25, rng);
  } else if (r < 0.66) {
    const [x, z] = c.pt();
    hayRack(b, x, top, z, rng() * 6, 0.45);
  } else if (r < 0.8) {
    // Steinmauer
    const [x, z] = c.pt();
    const ry = rng() * 6;
    for (let i = 0; i < 6; i++) { const p = loc(x, z, ry, (i - 2.5) * 0.08, 0); b.add('rock', pick(rng, ['#9aa1a9', '#8a9099', '#a9aeb3']), p.x, top + 0.03, p.z, 0.09, 0.07, 0.08, rng() * 6); }
  }
}

function decoForest(b, c) {
  const { rng, top } = c;
  const big = c.level === 6, dense = c.level >= 3;
  const g = 1 + 0.6 * c.grow;   // große Wälder: höhere, breitere Bäume
  const n = big ? 7 : count(c, dense ? 9 : 7 + rng() * 2);
  const greens = big ? ['#1f5f45', '#276b45', '#2e7d6a', '#245c3d'] : GREENS;
  for (const [x, z] of spreadIn(c, n, (big ? 0.36 : 0.25) * (0.9 + 0.25 * c.grow))) {
    // Waldrand passt sich an: neben Schnee verschneite Tannen, neben Wiese und Wasser mehr helle Birken
    const sn = nearType(c, x, z, ['snow']), open = nearType(c, x, z, ['meadow', 'water']);
    if (rng() < 0.22 * (1 - sn) + 0.45 * open) { birch(b, x, top, z, (0.55 + rng() * 0.25) * g, rng); continue; }
    const s = (big ? 0.85 + rng() * 0.45 : dense ? 0.6 + rng() * 0.3 : 0.5 + rng() * 0.3) * g;
    pine(b, x, top, z, s, rng, sn > 0.3 ? ['#2a5a48', '#2f6250', '#25503f'] : greens, rng() < sn * 1.3 ? '#f2f6fa' : null);
  }
  // Übergänge am Waldrand: Schneewehen zum Schnee, Schilf zum Wasser, Blumen zur Wiese
  for (let i = 0; i < count(c, 6); i++) {
    const [x, z] = c.raw();
    const sn = nearType(c, x, z, ['snow']), wa = nearType(c, x, z, ['water']), me = nearType(c, x, z, ['meadow']);
    const gr = c.ground(x, z);
    if (gr.s > 0.3) continue;
    if (rng() < sn) b.add('puff', '#eef2f6', x, gr.h - 0.02, z, 0.22, 0.06, 0.18, rng() * 6);
    else if (rng() < wa) for (let k = 0; k < 4; k++) b.add('cyl6', pick(rng, ['#6d8a3e', '#5d7a3e', '#8a8a4a']), x + (rng() - 0.5) * 0.08, gr.h, z + (rng() - 0.5) * 0.08, 0.01, 0.13 + rng() * 0.06, 0.01, 0, (rng() - 0.5) * 0.3);
    else if (rng() < me) { b.add('cyl6', '#4f7a34', x, gr.h, z, 0.012, 0.1, 0.012); b.add('cone6', pick(rng, ['#8a5cc7', '#d46aa8', '#f4f1ea']), x, gr.h + 0.08, z, 0.04, 0.14, 0.04); }
  }
  // Waldboden: Steine, Pilze, Farn
  for (let i = 0; i < count(c, 2); i++) {
    const [x, z] = c.pt();
    const r = rng();
    if (r < 0.4) b.add('rock', '#8a9099', x, top + 0.03, z, 0.1, 0.07, 0.09, rng() * 6);
    else if (r < 0.7) { b.add('cyl6', '#f4f1ea', x, top, z, 0.025, 0.05, 0.025); b.add('sphere', '#c0392b', x, top + 0.05, z, 0.07, 0.04, 0.07); }
    else for (let k = 0; k < 3; k++) b.add('cone4', '#3f7d3a', x, top, z, 0.03, 0.12, 0.09, k * 2.1, 0.5, 0);
  }
}

// Dorf: Wege zu benachbarten Dörfern (sonst Ausfallstraßen), Häuser stehen an den Wegen
function decoVillage(b, c) {
  const { rng, top } = c;
  const own = c.idxs;
  // Mittelpunkt des Dorfteils
  let hx = 0, hz = 0;
  if (c.frac < 1) {
    for (const i of own) { const a = edgeAngle(i); hx += Math.cos(a); hz += Math.sin(a); }
    const l = Math.hypot(hx, hz) || 1;
    hx = (hx / l) * 0.42; hz = (hz / l) * 0.42;
  }
  let exits = own.filter((i) => c.nbSides[i] === 'village');
  if (exits.length < (c.frac >= 1 ? 2 : 1)) {
    const extra = own.filter((i) => !exits.includes(i)).sort((a, b) => (c.nbSides[a] == null ? 0 : 1) - (c.nbSides[b] == null ? 0 : 1) || a - b);
    exits = exits.concat(extra.slice(0, (c.frac >= 1 ? 2 : 1) - exits.length));
  }
  const roads = [];
  const rw = 0.12 + 0.04 * c.grow;
  for (const i of exits) {
    const a = edgeAngle(i);
    const ex = Math.cos(a) * 0.866, ez = Math.sin(a) * 0.866;
    const len = Math.hypot(ex - hx, ez - hz), ang = -Math.atan2(ez - hz, ex - hx);
    b.add('box', ROAD_EDGE, (hx + ex) / 2, top - 0.004, (hz + ez) / 2, len, 0.014, rw + 0.05, ang);
    b.add('box', ROAD, (hx + ex) / 2, top, (hz + ez) / 2, len, 0.014, rw, ang);
    roads.push([hx, hz, ex, ez]);
  }
  b.add('cyl8', ROAD_EDGE, hx, top - 0.004, hz, rw + 0.12, 0.014, rw + 0.12);
  b.add('cyl8', ROAD, hx, top, hz, rw + 0.07, 0.014, rw + 0.07);
  const nearRoad = (x, z) => roads.reduce((m, r) => Math.min(m, segDist(x, z, ...r)), Math.hypot(x - hx, z - hz));
  const facing = (x, z) => {
    // Haus schaut zum nächsten Weg
    let best = null, bd = 9;
    for (const r of roads) { const d = segDist(x, z, ...r); if (d < bd) { bd = d; best = r; } }
    if (!best) return rng() * 6;
    const along = Math.atan2(best[3] - best[1], best[2] - best[0]);
    const cross = (best[2] - best[0]) * (z - best[1]) - (best[3] - best[1]) * (x - best[0]);
    return -along + (cross > 0 ? Math.PI : 0);
  };

  if (c.level === 6) {
    // Stadtkern: weiße Holzkirche mit spitzem Turm am Platz
    const ry = facing(0.35, 0.2);
    b.add('box', '#f4f1ea', 0.32, top, 0.22, 0.3, 0.32, 0.5, ry);
    b.add('roof', '#3f444c', 0.32, top + 0.32, 0.22, 0.36, 0.24, 0.56, ry);
    const t = loc(0.32, 0.22, ry, 0, 0.3);
    b.add('box', '#f4f1ea', t.x, top, t.z, 0.18, 0.72, 0.18, ry);
    b.add('cone4', '#3f444c', t.x, top + 0.72, t.z, 0.26, 0.5, 0.26, ry + Math.PI / 4);
  }
  const g = c.grow;
  const n = c.level === 6 ? 4 : count(c, 3 + rng() * 1.5 + g);
  const pts = spreadIn(c, n, 0.3 + 0.16 * g, (x, z) => {
    const d = nearRoad(x, z);
    return d > rw / 2 + 0.15 + 0.12 * g && d < 0.5 + 0.1 * g && (c.level !== 6 || Math.hypot(x - 0.32, z - 0.22) > 0.42);
  });
  for (const [x, z] of pts) {
    // große Dörfer werden zur Stadt: breite, hohe Stadthäuser mit vielen Stockwerken
    const w = (0.24 + rng() * 0.08) * (1 + 0.75 * g);
    const h = (0.18 + rng() * 0.06) * (1 + 3.2 * g * g * (0.55 + rng() * 0.45));
    nordHouse(b, x, top, z, w, (0.22 + rng() * 0.06) * (1 + 0.6 * g), h, facing(x, z), pick(rng, HOUSE_COLORS), pick(rng, ROOFS), rng);
  }
  if (c.frac >= 0.5 && rng() < 0.5) {
    const [x, z] = c.pt();
    if (nearRoad(x, z) > 0.2) birch(b, x, top, z, 0.5 + rng() * 0.2, rng);
  }
}

function decoWater(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    // offener Fjord: Segelboot, Fähre oder Schäre mit Bootshaus
    const v = rng();
    const [x, z] = c.pt();
    if (v < 0.4) sailboat(b, rng, x, top, z, rng() * 6, 1.1);
    else if (v < 0.7) {
      const ry = rng() * 6;
      b.add('box', '#f4f1ea', x, top - 0.03, z, 0.3, 0.12, 0.9, ry);
      b.add('box', '#c0392b', x, top - 0.03, z, 0.31, 0.05, 0.91, ry);
      const p = loc(x, z, ry, 0, -0.1);
      b.add('box', '#f4f1ea', p.x, top + 0.09, p.z, 0.24, 0.14, 0.4, ry);
      b.add('box', '#2f3136', p.x, top + 0.23, p.z, 0.08, 0.12, 0.08, ry);
    } else {
      b.add('rock', '#8a9099', x, top - 0.06, z, 0.6, 0.22, 0.5, rng() * 6);
      b.add('box', '#9b2f24', x, top + 0.08, z, 0.2, 0.14, 0.16, 0.4);
      b.add('roof', '#6f8f45', x, top + 0.22, z, 0.24, 0.1, 0.18, 0.4);
    }
    return;
  }
  const r = rng();
  if (c.frac >= 0.5 && r < 0.22) { const [x, z] = c.pt(); rowboat(b, rng, x, top, z, rng() * 6); }
  else if (r < 0.4) {
    // Schären
    const [x, z] = c.pt();
    b.add('rock', pick(rng, ['#8a9099', '#9aa1a9']), x, top - 0.04, z, 0.22 + rng() * 0.15, 0.1, 0.18 + rng() * 0.1, rng() * 6);
  } else if (r < 0.55) {
    // Seerosen
    for (let i = 0; i < 3; i++) { const [x, z] = c.pt(); b.add('cyl8', '#4f8f3a', x, top - 0.005, z, 0.09, 0.01, 0.09); if (i === 0) b.add('sphere', '#ffffff', x, top + 0.01, z, 0.04); }
  }
}

// Berge: das Relief selbst ist das Gebirge (siehe terrain.js). Hier nur Felsblöcke, Krüppelkiefern und Steinmännchen.
function decoRock(b, c) {
  const { rng } = c;
  for (let i = 0; i < count(c, 4); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.e > 0.9 || g.s > 0.05) continue;
    // Berg passt sich an: neben Schnee verschneite Latschen und Schneewehen, neben Wald mehr Bäume, am Wasser bemooste Steine
    const sn = nearType(c, x, z, ['snow']), fo = nearType(c, x, z, ['forest', 'meadow']), wa = nearType(c, x, z, ['water']);
    if (g.e < 0.45 + 0.35 * fo && rng() < 0.45 + 0.4 * fo) pine(b, x, g.h - 0.02, z, 0.32 + rng() * 0.15 + 0.15 * fo, rng, GREENS, rng() < sn * 1.4 ? '#f2f6fa' : null);
    else if (rng() < sn) b.add('puff', '#eef2f6', x, g.h - 0.02, z, 0.24, 0.07, 0.2, rng() * 6);
    else { const s = 0.1 + rng() * 0.1; b.add('rock', rng() < wa ? pick(rng, ['#5f6a5c', '#566152']) : pick(rng, ['#8a9099', '#7d848c', '#9aa1a9']), x, g.h - 0.02, z, s, s * 0.8, s, rng() * 6); }
  }
  // am Waldrand wächst der Wald den Hang hinauf, neben Wiese einzelne Birken
  for (let i = 0; i < count(c, 16); i++) {
    const [x, z] = c.raw();
    const fo = nearType(c, x, z, ['forest']), me = nearType(c, x, z, ['meadow']), sn = nearType(c, x, z, ['snow']);
    const g = c.ground(x, z);
    if (g.s > 0.05) continue;
    // Schneewehen und Schneefelder auch weit unten
    if (rng() < sn * 0.8 && g.e < 1.6) { b.add('puff', '#eef2f6', x, g.h - 0.03, z, 0.3, 0.08, 0.24, rng() * 6); continue; }
    if (rng() > Math.max(fo, 0.75 * me)) continue;
    if (g.e > 1.6) continue;
    if (fo >= me) pine(b, x, g.h - 0.03, z, 0.36 + rng() * 0.25, rng, GREENS, g.e > 1.1 || rng() < sn ? '#f2f6fa' : null);
    else birch(b, x, g.h - 0.03, z, 0.4 + rng() * 0.15, rng);
  }
  if (c.frac === 1) {
    // Steinmännchen auf dem höchsten Punkt
    let best = null;
    for (let i = 0; i < 12; i++) { const [x, z] = inHex(rng, 0.5); const g = c.ground(x, z); if (!best || g.h > best[2]) best = [x, z, g.h, g.e]; }
    if (best && best[3] > 1.5) cairn(b, best[0], best[2] - 0.03, best[1], 1.2);
  }
}

function decoSnow(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 2 + rng() * 3); i++) {
    const [x, z] = c.pt();
    const s = 0.1 + rng() * 0.14;
    b.add('rock', rng() < 0.5 ? '#f4f9ff' : '#dbe7f4', x, top + s * 0.2, z, s, s * 0.7, s, rng() * 6);
  }
  if (c.level === 6) {
    const v = rng();
    if (v < 0.35) {
      // zugefrorener Teich mit Eisloch
      b.add('cyl8', '#bfe6f7', 0, top, 0, 0.95, 0.02, 0.7, rng() * 6);
      b.add('cyl8', '#2b5a85', 0.15, top + 0.01, 0.05, 0.14, 0.012, 0.14);
    } else if (v < 0.7) {
      // Langlaufspur quer über das Feld
      const a = rng() * Math.PI;
      for (const o of [-0.05, 0.05]) b.add('box', '#d3e2f2', -Math.sin(a) * o, top + 0.003, Math.cos(a) * o, 1.6, 0.006, 0.025, -a);
      person(b, 0.15, top, 0.05, rng, 0.9);
    } else {
      // Fjellhütte im Schnee
      b.add('box', '#9b2f24', 0, top, 0, 0.42, 0.28, 0.34, 0.5);
      b.add('roof', WHITE, 0, top + 0.28, 0, 0.48, 0.2, 0.38, 0.5);
    }
    return;
  }
  if (c.frac < 0.5) return;
  const r = rng();
  const [x, z] = c.pt();
  if (r < 0.12) kicksled(b, x, top, z, rng() * 6);
  else if (r < 0.22) cairn(b, x, top, z);
  else if (r < 0.48) pine(b, x, top, z, 0.45 + rng() * 0.2, rng);
  else if (r < 0.58) {
    // Ski im Schnee
    const ry = rng() * 6;
    for (const o of [-0.04, 0.04]) { const p = loc(x, z, ry, o, 0); b.add('box', pick(rng, ['#c0392b', '#2e5fa8']), p.x, top, p.z, 0.025, 0.42, 0.012, ry, 0, o * 3); }
  }
}

// Deko auf einer gemeinsamen Kante zweier Felder gleicher Art (verbindet Gruppen)
// x, z: Kantenmitte, ang: Richtung zum Nachbarfeld (quer zur Kante), ctx: { ground, grow }
const edgeDeco = {
  forest(b, rng, x, z, ang, top, big, ctx) {
    for (const t of [-0.3, 0.3]) {
      const px = x + Math.cos(ang + Math.PI / 2) * t, pz = z + Math.sin(ang + Math.PI / 2) * t;
      const g = ctx.ground(px, pz);
      if (g.s > 0.05 || g.e > 0.05) continue;
      pine(b, px, g.h, pz, ((big ? 0.75 : 0.55) + rng() * 0.25) * (1 + 0.6 * ctx.grow), rng, GREENS, null);
    }
  },
  meadow(b, rng, x, z, ang, top, big, ctx) {
    if (rng() < 0.55) return;
    const g = ctx.ground(x, z);
    if (g.s > 0.05 || g.e > 0.05) return;
    // Holzzaun entlang der Kante
    const ry = -(ang + Math.PI / 2);
    for (let i = 0; i < 4; i++) { const p = loc(x, z, ry, (i - 1.5) * 0.14, 0); b.add('cyl6', '#7a5a3c', p.x, top, p.z, 0.025, 0.14, 0.025); }
    for (const yy of [0.05, 0.1]) b.add('box', '#8b6a48', x, top + yy, z, 0.46, 0.018, 0.018, ry);
  },
  snow(b, rng, x, z, ang, top) {
    if (rng() < 0.5) b.add('rock', '#f4f9ff', x, top, z, 0.2, 0.12, 0.2, rng() * 6);
  },
};

// ---------- Speziallandschaften (Bauplan aus einer Feldart) ----------
// pts: [{x, z, type, top}] relativ zum Schwerpunkt des Bauplans

const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 1.9;
function adjacentPairs(pts) {
  const res = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (near(pts[i], pts[j])) res.push([pts[i], pts[j]]);
  return res;
}

function tower(b, x, y, z, roofC, rng) {
  const stone = '#bdb7ab';
  b.add('cyl8', stone, x, y, z, 0.62, 1.0, 0.62);
  b.add('cyl8', '#a49e92', x, y + 1.0, z, 0.76, 0.12, 0.76);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.add('box', '#a49e92', x + Math.cos(a) * 0.33, y + 1.12, z + Math.sin(a) * 0.33, 0.12, 0.1, 0.12, -a);
  }
  b.add('cone8', roofC, x, y + 1.12, z, 0.7, 0.55, 0.7);
  b.add('cyl6', '#555', x, y + 1.6, z, 0.025, 0.35, 0.025);
  b.add('box', '#d94a4a', x + 0.09, y + 1.82, z, 0.17, 0.1, 0.015);
  // Fenster
  for (let i = 0; i < 3; i++) {
    const a = rng() * Math.PI * 2;
    b.add('box', '#3a3530', x + Math.cos(a) * 0.31, y + 0.45 + i * 0.15, z + Math.sin(a) * 0.31, 0.06, 0.1, 0.06, -a);
  }
}

function buildIcePalace(b, pts, rng) {
  const ice = ['#a8dcff', '#cdeeff', '#8fcfff', '#e6f7ff', '#b9e3ff'];
  for (const p of pts) {
    if (p.type === 'water') {
      b.add('cyl6', '#e8f6ff', p.x, p.top, p.z, 1.6, 0.06, 1.6, Math.PI / 6);
      for (let i = 0; i < 5; i++) {
        const [x, z] = inHex(rng, 0.55);
        const h = 0.2 + rng() * 0.35;
        b.add('cone6', pick(rng, ice), p.x + x, p.top, p.z + z, h * 0.4, h, h * 0.4, rng() * 6);
      }
      continue;
    }
    b.add('cyl6', '#dff1ff', p.x, p.top, p.z, 1.45, 0.16, 1.45, Math.PI / 6);
    b.add('cone6', '#bfe6ff', p.x, p.top + 0.16, p.z, 0.55, 2.1, 0.55);
    b.add('cyl6', '#d4efff', p.x, p.top + 0.16, p.z, 0.75, 0.7, 0.75);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
      const r = 0.42 + rng() * 0.12;
      const h = 0.7 + rng() * 0.7;
      b.add('cone6', pick(rng, ice), p.x + Math.cos(a) * r, p.top + 0.16, p.z + Math.sin(a) * r, h * 0.32, h, h * 0.32, rng() * 6);
    }
  }
  const snow = pts.filter((p) => p.type !== 'water');
  for (let i = 0; i + 1 < snow.length; i++) {
    segment(b, snow[i].x, snow[i].z, snow[i + 1].x, snow[i + 1].z, snow[i].top + 0.55, 0.3, 0.14, '#cdeeff');
  }
}


// Punkt im lokalen Objektraum: erst um z kippen (tilt), dann um y drehen (ry)
function tf(x, y, z, ry, tilt, lx, ly, lz) {
  const X = lx * Math.cos(tilt) - ly * Math.sin(tilt);
  const Y = lx * Math.sin(tilt) + ly * Math.cos(tilt);
  return { x: x + X * Math.cos(ry) + lz * Math.sin(ry), y: y + Y, z: z - X * Math.sin(ry) + lz * Math.cos(ry) };
}

function orca(b, x, y, z, ry, tilt, s) {
  const black = '#1b2130', white = '#f4f7fb';
  const part = (name, col, lx, ly, lz, sx, sy, sz) => {
    const p = tf(x, y, z, ry, tilt, lx * s, ly * s, lz * s);
    b.add(name, col, p.x, p.y, p.z, sx * s, sy * s, sz * s, ry, 0, tilt);
  };
  part('sphere', black, 0, 0, 0, 0.85, 0.3, 0.32);
  part('sphere', white, 0.05, -0.07, 0, 0.62, 0.17, 0.25);
  part('sphere', white, 0.27, 0.05, 0.11, 0.13, 0.06, 0.05);
  part('sphere', white, 0.27, 0.05, -0.11, 0.13, 0.06, 0.05);
  part('cone4', black, -0.02, 0.1, 0, 0.12, 0.32, 0.05);
  part('box', black, -0.46, -0.015, 0, 0.12, 0.03, 0.3);
}

function buildOrcaBay(b, pts, rng) {
  // Schären mit Robben
  for (const p of pts) {
    if (rng() < 0.7) {
      const [x, z] = inHex(rng, 0.45);
      const w = 0.35 + rng() * 0.2;
      b.add('rock', pick(rng, ['#8a9099', '#9aa1a9']), p.x + x, p.top - 0.06, p.z + z, w, 0.16, w * 0.8, rng() * 6);
      b.add('sphere', '#6f6a62', p.x + x, p.top + 0.09, p.z + z, 0.16, 0.1, 0.1, rng() * 6);
    }
  }
  // springender Orca in der Mitte mit Platscher
  const ry = rng() * Math.PI * 2;
  orca(b, 0, pts[0].top + 0.55, 0, ry, 0.55, 0.9);
  const sp = tf(0, pts[0].top, 0, ry, 0, -0.35, 0, 0);
  b.add('cyl8', '#ffffff', sp.x, pts[0].top - 0.01, sp.z, 0.45, 0.03, 0.45);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    b.add('sphere', '#ffffff', sp.x + Math.cos(a) * 0.2, pts[0].top + 0.04 + rng() * 0.12, sp.z + Math.sin(a) * 0.2, 0.07);
  }
  // schwimmende Orcas (nur Rücken und Finne über Wasser)
  for (const p of pts.slice(1)) orca(b, p.x * 0.85, p.top - 0.05, p.z * 0.85, rng() * Math.PI * 2, 0, 0.7);
}

function buildCastle(b, pts, rng) {
  const stone = '#c2bcb0';
  for (const [a, c] of adjacentPairs(pts)) {
    segment(b, a.x, a.z, c.x, c.z, a.top, 0.26, 0.6, stone);
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      b.add('box', '#aaa498', a.x + (c.x - a.x) * t, a.top + 0.6, a.z + (c.z - a.z) * t, 0.13, 0.12, 0.28, -Math.atan2(c.z - a.z, c.x - a.x));
    }
  }
  for (const p of pts) tower(b, p.x, p.top, p.z, '#5f9e8a', rng);
  // Bergfried im Innenhof
  const top = pts[0].top;
  b.add('box', stone, 0, top, 0, 0.7, 1.5, 0.7, 0.3);
  b.add('cone4', '#5f9e8a', 0, top + 1.5, 0, 1.0, 0.8, 1.0, 0.3 + Math.PI / 4);
  for (let i = 0; i < 4; i++) {
    const w = loc(0, 0, 0.3, -0.16 + (i % 2) * 0.32, 0.355);
    b.add('box', '#ffd45e', w.x, top + 0.6 + Math.floor(i / 2) * 0.4, w.z, 0.1, 0.15, 0.02, 0.3);
  }
  b.add('cyl6', '#555', 0, top + 2.2, 0, 0.03, 0.45, 0.03);
  b.add('box', '#d94a4a', 0.12, top + 2.48, 0, 0.22, 0.13, 0.015);
  // Häuser vor den Mauern
  for (const p of pts) {
    const ry = Math.atan2(p.x, p.z);
    const h = loc(p.x, p.z, 0, p.x * 0.35, p.z * 0.35);
    nordHouse(b, h.x, p.top, h.z, 0.26, 0.24, 0.22, ry, pick(rng, HOUSE_COLORS), pick(rng, ROOFS), rng);
  }
}

// Skigebiet: echte Berghänge, Talstation mit Sesselbahn über Gitterstützen zur Bergstation, zwei Pisten, Wald unten
function buildSkiStation(b, pts, rng, ctx) {
  const [lo, , hi] = pts;
  const ang = Math.atan2(hi.z - lo.z, hi.x - lo.x), ry = -ang;
  const ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
  const P = (t, o) => ({ x: lo.x + (hi.x - lo.x) * t + nx * o, z: lo.z + (hi.z - lo.z) * t + nz * o });
  // Pisten (ins Gelände gemalt, siehe PADS): geschwungen vom Gipfel ins Tal, links und rechts der Bahn
  const pistes = skiPistes(pts);
  // Skifahrer auf den Pisten
  for (const path of pistes) for (let k = 0; k < 3; k++) {
    const [x, z] = path[2 + Math.floor(rng() * 7)];
    person(b, x + (rng() - 0.5) * 0.06, gh(ctx, x, z), z + (rng() - 0.5) * 0.06, rng, 0.55, pick(rng, CLOTHES));
  }
  // Talstation und Hütte
  const vs = P(0.02, -0.02);
  chalet(b, ctx, vs.x, vs.z, 0.4, 0.28, 0.22, ry, { wall: '#7a3328', roof: '#3c4148', snow: true, balcony: true });
  const hut = P(-0.02, 0.36);
  chalet(b, ctx, hut.x, hut.z, 0.3, 0.24, 0.18, ry + 0.3, { wall: '#6b4a33', roof: '#3c4148', snow: true });
  // Antriebsrad unten und oben, Sesselbahn
  const st = P(0.17, 0), en = P(0.9, 0);
  const sy = footing(b, ctx, st.x, st.z, 0.16, 0.42, ry) + 0.3, ey = footing(b, ctx, en.x, en.z, 0.16, 0.42, ry) + 0.3;
  for (const [p, y] of [[st, sy], [en, ey]]) {
    b.add('box', '#5c6168', p.x, y - 0.3, p.z, 0.08, 0.3, 0.08, ry);
    b.add('box', '#5c6168', p.x, y - 0.02, p.z, 0.1, 0.04, 0.44, ry);
    b.add('torus', '#3a3d42', p.x, y - 0.01, p.z, 0.4, 0.5, 0.4, ry);
    b.add('cyl16', '#5c6168', p.x, y - 0.03, p.z, 0.06, 0.04, 0.06);
  }
  const posts = [0.34, 0.52, 0.7].map((t) => {
    const p = P(t, 0), gy = gh(ctx, p.x, p.z), line = sy + (ey - sy) * ((t - 0.17) / 0.73);
    return { ...p, y: pylon(b, ctx, p.x, p.z, Math.max(0.28, line - gy + 0.08), ry) };
  });
  for (const s of [-1, 1]) {
    const chain = [{ x: st.x + nx * s * 0.19, y: sy, z: st.z + nz * s * 0.19 }, ...posts.map((p) => ({ x: p.x + nx * s * 0.19, y: p.y, z: p.z + nz * s * 0.19 })), { x: en.x + nx * s * 0.19, y: ey, z: en.z + nz * s * 0.19 }];
    for (let i = 1; i < chain.length; i++) {
      cable(b, chain[i - 1], chain[i], 0.03, 6);
      for (const t of [0.35, 0.75]) {
        const c = cableAt(chain[i - 1], chain[i], t, 0.03);
        rod(b, '#3a3d42', c.x, c.y - 0.11, c.z, c.x, c.y, c.z, 0.01);
        b.add('box', pick(rng, ['#b3392f', '#2f5a9a', '#d2a23a']), c.x, c.y - 0.15, c.z, 0.09, 0.025, 0.07, ry);
        b.add('box', '#3a3d42', c.x - ux * 0.035, c.y - 0.15, c.z - uz * 0.035, 0.015, 0.07, 0.07, ry);
        if (rng() < 0.6) person(b, c.x, c.y - 0.14, c.z, rng, 0.45);
      }
    }
  }
  // Nadelwald an den unteren Hängen, nicht auf Pisten und Trasse
  const onPiste = (x, z) => pistes.some((path) => path.some(([px, pz]) => Math.hypot(x - px, z - pz) < 0.16));
  for (let i = 0, k = 0; i < 26 && k < 80; k++) {
    const p = pts[Math.floor(rng() * 3)], [dx, dz] = inHex(rng, 0.8), x = p.x + dx, z = p.z + dz;
    const lat = Math.abs((x - lo.x) * nx + (z - lo.z) * nz);
    if (lat < 0.14 || onPiste(x, z) || Math.hypot(x - vs.x, z - vs.z) < 0.35 || Math.hypot(x - hut.x, z - hut.z) < 0.25) continue;
    const g = ctx.ground(x, z);
    if (g.e > 0.95 || g.s > 0.2) continue;
    pine(b, x, g.h, z, 0.42 + rng() * 0.3, rng, GREENS, g.e > 0.6 ? WHITE : null);
    i++;
  }
  // geparkte Autos und Leute an der Talstation
  for (let i = 0; i < 3; i++) { const p = P(-0.12, -0.3 + i * 0.13); const y = gh(ctx, p.x, p.z); b.add('box', pick(rng, ['#3b4a5c', '#8c2f2a', '#d8d6cf', '#2f3136']), p.x, y, p.z, 0.15, 0.06, 0.08, ry); b.add('box', '#2a2c30', p.x, y + 0.06, p.z, 0.09, 0.04, 0.075, ry); }
  for (let i = 0; i < 4; i++) { const p = P(0.1 + rng() * 0.08, -0.2 + rng() * 0.3); person(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.55); }
}

function moose(b, x, y, z, ry, s) {
  const brown = '#5e3b26', dark = '#3b2416', antler = '#d8c39a';
  const P = (lx, lz) => loc(x, z, ry, lx * s, lz * s);
  let p = P(0, 0); b.add('box', brown, p.x, y + 0.22 * s, p.z, 0.16 * s, 0.18 * s, 0.4 * s, ry);
  for (const [lx, lz] of [[-0.05, -0.14], [0.05, -0.14], [-0.05, 0.14], [0.05, 0.14]]) { p = P(lx, lz); b.add('box', dark, p.x, y, p.z, 0.04 * s, 0.24 * s, 0.04 * s, ry); }
  p = P(0, 0.25); b.add('box', brown, p.x, y + 0.3 * s, p.z, 0.1 * s, 0.1 * s, 0.18 * s, ry);
  p = P(0, 0.2); b.add('box', brown, p.x, y + 0.26 * s, p.z, 0.08 * s, 0.14 * s, 0.08 * s, ry);
  for (const lx of [-0.12, 0.12]) { p = P(lx, 0.2); b.add('box', antler, p.x, y + 0.42 * s, p.z, 0.16 * s, 0.03 * s, 0.1 * s, ry); }
}

function buildElkForest(b, pts, rng, ctx) {
  // Waldweiher mit Uferkranz, Schilf und Seerosen; Elche am Ufer, alte Fichten, Unterholz
  const y0 = gh(ctx, 0, 0);
  b.add('cyl16', '#4a5a3a', 0, y0 - 0.012, 0, 0.98, 0.012, 0.78, 0.2);
  b.add('cyl16', '#2c5566', 0, y0, 0, 0.9, 0.008, 0.7, 0.2);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rng() * 0.2, x = Math.cos(a) * 0.46, z = Math.sin(a) * 0.36;
    if (rng() < 0.55) b.add('boulder', pick(rng, ['#6f767d', '#5f6a5c', '#7e858c']), x, y0 + 0.01, z, 0.08 + rng() * 0.05, 0.05, 0.07, rng() * 6);
    else for (let k = 0; k < 4; k++) b.add('cyl6', pick(rng, ['#6d8a3e', '#5d7a3e', '#8a8a4a']), x + (rng() - 0.5) * 0.06, y0, z + (rng() - 0.5) * 0.06, 0.01, 0.12 + rng() * 0.06, 0.01, 0, (rng() - 0.5) * 0.3);
  }
  for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.28); b.add('cyl16', '#4f7a35', x, y0 + 0.009, z * 0.8, 0.07, 0.004, 0.07); if (i % 2) b.add('sphere', '#f2f0ea', x, y0 + 0.02, z * 0.8, 0.025, 0.015, 0.025); }
  moose(b, -0.4, gh(ctx, -0.4, 0.1), 0.1, 0.8, 1.3);
  moose(b, 0.42, gh(ctx, 0.42, -0.15), -0.15, -2.2, 1.0);
  const G = ['#2b5a45', '#244f3c', '#31634c', '#1f4a36'];
  for (const p of pts) {
    for (const [x, z] of placeSpread(rng, 8, 0.24, 0.66)) {
      const X = p.x + x, Z = p.z + z;
      if (Math.hypot(X, Z) < 0.68) continue;
      pine(b, X, gh(ctx, X, Z), Z, 0.7 + rng() * 0.7, rng, G, null);
    }
    // Unterholz: Farn, Blaubeeren, bemooste Steine, umgestürzter Stamm
    for (let i = 0; i < 6; i++) {
      const [x, z] = inHex(rng, 0.7), X = p.x + x, Z = p.z + z;
      if (Math.hypot(X, Z) < 0.6) continue;
      const g = gh(ctx, X, Z);
      if (i % 3 === 0) b.add('boulder', '#6b7a5a', X, g + 0.02, Z, 0.14, 0.08, 0.12, rng() * 6);
      else b.add('puff', pick(rng, ['#3f6b3a', '#4a7a3c', '#355e32']), X, g, Z, 0.16, 0.08, 0.14, rng() * 6);
    }
    { const [x, z] = inHex(rng, 0.5), X = p.x + x, Z = p.z + z; if (Math.hypot(X, Z) > 0.7) lying(b, 'cyl16', '#5e4a38', X, gh(ctx, X, Z) + 0.04, Z, 0.07, 0.5, rng() * 6); }
  }
  for (let i = 0; i < 6; i++) { const a = rng() * Math.PI * 2; b.add('sphere', '#fff3a0', Math.cos(a) * 0.55, y0 + 0.4 + rng() * 0.5, Math.sin(a) * 0.55, 0.04); }
}


const mid = (pts) => pts[Math.floor(pts.length / 2)];

function boat(b, rng, x, y, z, ry) {
  b.add('box', pick(rng, ['#c94a3a', '#3f6bd9', '#e0954a']), x, y - 0.02, z, 0.2, 0.09, 0.45, ry);
  const c = loc(x, z, ry, 0, -0.06);
  b.add('box', '#f5f5f5', c.x, y + 0.07, c.z, 0.14, 0.1, 0.16, ry);
}

function buildLighthouseIsle(b, pts, rng) {
  const v = mid(pts);
  b.add('rock', '#9aa6b8', v.x, v.top - 0.1, v.z, 1.3, 0.55, 1.2);
  b.add('cyl8', '#7fae52', v.x, v.top + 0.05, v.z, 0.9, 0.12, 0.85);
  for (let i = 0; i < 5; i++) {
    const w = 0.5 - i * 0.04;
    b.add('cyl8', i % 2 ? '#ffffff' : '#e04848', v.x, v.top + 0.15 + i * 0.3, v.z, w, 0.3, w);
  }
  const top = v.top + 0.15 + 5 * 0.3;
  b.add('cyl8', '#33363d', v.x, top, v.z, 0.48, 0.05, 0.48);
  b.add('cyl8', '#fff3a0', v.x, top + 0.05, v.z, 0.28, 0.24, 0.28);
  b.add('cone8', '#e04848', v.x, top + 0.29, v.z, 0.38, 0.28, 0.38);
  nordHouse(b, v.x - 0.32, v.top + 0.15, v.z + 0.22, 0.3, 0.26, 0.22, 0.5, '#eeeae0', '#8c3b2e', rng);
  for (const p of pts) {
    if (p === v) continue;
    segment(b, v.x + (p.x - v.x) * 0.3, v.z + (p.z - v.z) * 0.3, v.x + (p.x - v.x) * 0.65, v.z + (p.z - v.z) * 0.65, p.top + 0.06, 0.24, 0.05, '#8a6244');
    boat(b, rng, p.x + 0.15, p.top, p.z + 0.2, rng() * 6);
  }
}


function buildStation(b, pts, rng) {
  const a = pts[0], e = pts[pts.length - 1];
  const ang = Math.atan2(e.z - a.z, e.x - a.x);
  const nx = -Math.sin(ang), nz = Math.cos(ang);
  for (const o of [-0.08, 0.08]) segment(b, a.x - Math.cos(ang) * 0.8 + nx * o, a.z - Math.sin(ang) * 0.8 + nz * o, e.x + Math.cos(ang) * 0.8 + nx * o, e.z + Math.sin(ang) * 0.8 + nz * o, a.top + 0.02, 0.025, 0.03, '#5a5f6a');
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 1.6;
  for (let i = 0; i < 22; i++) {
    const t = i / 21 - 0.5;
    b.add('box', '#7a5a42', Math.cos(ang) * t * L, a.top, Math.sin(ang) * t * L, 0.05, 0.02, 0.28, -ang);
  }
  // Zug
  const ry = -ang;
  const trainAt = (t) => ({ x: Math.cos(ang) * t, z: Math.sin(ang) * t });
  let p = trainAt(-0.7);
  b.add('box', '#c9493f', p.x, a.top + 0.05, p.z, 0.55, 0.28, 0.24, ry);
  b.add('cyl8', '#2b2f3a', p.x + Math.cos(ang) * 0.15, a.top + 0.33, p.z + Math.sin(ang) * 0.15, 0.08, 0.16, 0.08);
  b.add('box', '#2b2f3a', p.x - Math.cos(ang) * 0.18, a.top + 0.33, p.z - Math.sin(ang) * 0.18, 0.2, 0.14, 0.26, ry);
  for (const [t, c] of [[-0.1, '#3f6bd9'], [0.5, '#2e7d4f'], [1.1, '#e0954a']]) {
    p = trainAt(t);
    b.add('box', c, p.x, a.top + 0.05, p.z, 0.52, 0.26, 0.24, ry);
    b.add('box', '#f5faff', p.x, a.top + 0.31, p.z, 0.54, 0.04, 0.26, ry);
    b.add('box', '#ffd86b', p.x, a.top + 0.17, p.z, 0.4, 0.06, 0.25, ry);
  }
  // Bahnhofsgebäude
  const s = { x: nx * 0.55, z: nz * 0.55 };
  b.add('box', '#e8d9b0', s.x, a.top, s.z, 1.1, 0.4, 0.4, ry);
  b.add('roof', '#3b4370', s.x, a.top + 0.4, s.z, 1.2, 0.26, 0.46, ry + Math.PI / 2);
  b.add('box', '#e8d9b0', s.x, a.top + 0.4, s.z, 0.22, 0.4, 0.22, ry);
  b.add('cyl8', '#ffffff', s.x - nx * 0.115, a.top + 0.62, s.z - nz * 0.115, 0.14, 0.02, 0.14, ry, Math.PI / 2);
  b.add('cone4', '#3b4370', s.x, a.top + 0.8, s.z, 0.3, 0.26, 0.3, ry + Math.PI / 4);
  for (const pp of pts) nordHouse(b, pp.x - nx * 0.6, pp.top, pp.z - nz * 0.6, 0.26, 0.24, 0.24, ry, pick(rng, HOUSE_COLORS), pick(rng, ROOFS), rng);
}

// Skisprungschanze: Anlaufturm am Berghang, Anlaufspur auf Stützen, Aufsprunghang im Gelände, Auslauf mit Tribüne
function buildSkiJump(b, pts, rng, ctx) {
  const rock = pts[0], far = pts[pts.length - 1];
  const ang = Math.atan2(far.z - rock.z, far.x - rock.x), ry = -ang, ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
  const A = (t) => ({ x: rock.x + (far.x - rock.x) * t, z: rock.z + (far.z - rock.z) * t });
  // Anlauf: vom Turm oben (t 0.08) bis zum Schanzentisch (t 0.42), leicht durchgebogen
  const t0 = 0.08, tk = 0.42, top = gh(ctx, A(t0).x, A(t0).z) + 0.55, kt = gh(ctx, A(tk).x, A(tk).z) + 0.12;
  const ramp = [];
  for (let i = 0; i <= 8; i++) { const f = i / 8, p = A(t0 + (tk - t0) * f); ramp.push({ ...p, y: top + (kt - top) * f - Math.sin(f * Math.PI) * 0.08 * (1 - f) }); }
  for (let i = 1; i < ramp.length; i++) {
    const a = ramp[i - 1], c = ramp[i], L = Math.hypot(c.x - a.x, c.z - a.z), dy = c.y - a.y;
    const pitch = Math.atan2(dy, L);
    b.add('box', '#d9dde2', (a.x + c.x) / 2, (a.y + c.y) / 2 - 0.03, (a.z + c.z) / 2, Math.hypot(L, dy) + 0.01, 0.04, 0.2, ry, 0, pitch);
    b.add('box', '#f3f6f9', (a.x + c.x) / 2, (a.y + c.y) / 2 + 0.005, (a.z + c.z) / 2, Math.hypot(L, dy) + 0.01, 0.01, 0.12, ry, 0, pitch);
    for (const s of [-1, 1]) b.add('box', '#b3392f', (a.x + c.x) / 2 + nx * s * 0.1, (a.y + c.y) / 2 + 0.02, (a.z + c.z) / 2 + nz * s * 0.1, Math.hypot(L, dy) + 0.01, 0.05, 0.012, ry, 0, pitch);
    if (i % 2 === 0) for (const s of [-1, 1]) { const g = gh(ctx, c.x + nx * s * 0.07, c.z + nz * s * 0.07); if (c.y - g > 0.06) b.add('box', '#9a9fa6', c.x + nx * s * 0.07, g, c.z + nz * s * 0.07, 0.03, c.y - g - 0.04, 0.03, ry); }
  }
  // Turm mit Startkabine
  { const p = A(t0 - 0.02), g = footing(b, ctx, p.x, p.z, 0.22, 0.26, ry); b.add('box', '#c9ccd1', p.x, g, p.z, 0.2, top - g + 0.02, 0.24, ry); b.add('box', '#b9d3e6', p.x, top + 0.02, p.z, 0.22, 0.12, 0.26, ry); b.add('box', '#3c4148', p.x, top + 0.14, p.z, 0.26, 0.03, 0.3, ry); }
  // Aufsprunghang und Auslauf: weißes Band im Gelände, Weitenmarken
  const land = [];
  for (let i = 0; i <= 8; i++) { const p = A(tk + 0.03 + i * 0.07); land.push([p.x, p.z]); }
  for (let i = 2; i < 7; i++) for (const s of [-1, 1]) { const [x, z] = land[i]; b.add('box', i === 5 ? '#b3392f' : '#2f5a9a', x + nx * s * 0.18, gh(ctx, x + nx * s * 0.18, z + nz * s * 0.18), z + nz * s * 0.18, 0.03, 0.03, 0.02, ry); }
  // Kampfrichterturm, Tribüne, Zuschauer, Fahnen
  { const p = A(0.68), q = { x: p.x + nx * 0.36, z: p.z + nz * 0.36 }; const g = footing(b, ctx, q.x, q.z, 0.16, 0.2, ry); b.add('box', '#d6d2c8', q.x, g, q.z, 0.14, 0.34, 0.18, ry); b.add('box', '#b9d3e6', q.x, g + 0.34, q.z, 0.16, 0.08, 0.2, ry); b.add('box', '#3c4148', q.x, g + 0.42, q.z, 0.2, 0.025, 0.24, ry); }
  { const p = A(0.95), g = footing(b, ctx, p.x - nx * 0.38, p.z - nz * 0.38, 0.4, 0.18, ry + Math.PI / 2);
    for (let k = 0; k < 3; k++) b.add('box', '#8f949b', p.x - nx * (0.38 + k * 0.05), g + k * 0.05, p.z - nz * (0.38 + k * 0.05), 0.4, 0.05, 0.05, ry + Math.PI / 2);
    for (let i = 0; i < 9; i++) { const k = i % 3, o = (Math.floor(i / 3) - 1) * 0.12; const x = p.x - nx * (0.38 + k * 0.05) + ux * o, z = p.z - nz * (0.38 + k * 0.05) + uz * o; person(b, x, g + k * 0.05 + 0.05, z, rng, 0.5); } }
  for (const [i, c] of [[0, '#b3392f'], [1, '#2f5a9a'], [2, '#d2a23a']]) { const p = A(0.86 + i * 0.04), q = { x: p.x + nx * 0.3, z: p.z + nz * 0.3 }, g = gh(ctx, q.x, q.z); b.add('cyl6', '#9a9fa6', q.x, g, q.z, 0.018, 0.4, 0.018); b.add('box', c, q.x + ux * 0.05, g + 0.32, q.z + uz * 0.05, 0.1, 0.07, 0.01, ry); }
  // Bäume entlang der Schanze
  for (let i = 0, k = 0; i < 14 && k < 50; k++) {
    const t = rng() * 0.8, s = rng() < 0.5 ? -1 : 1, o = s * (0.3 + rng() * 0.45), p = A(t), x = p.x + nx * o, z = p.z + nz * o;
    const g = ctx.ground(x, z); if (g.e > 1 || g.s > 0.2) continue;
    pine(b, x, g.h, z, 0.4 + rng() * 0.3, rng, GREENS, g.e > 0.55 ? WHITE : null); i++;
  }
}

// Sternwarte auf einem eingeebneten Gipfel: Kuppelbau mit offenem Spalt und Teleskop, Nebenkuppel, Antenne, Serpentinenstraße
function buildObservatory(b, pts, rng, ctx) {
  const o = pts[0], other = pts[1];
  // Serpentine von unten zum Gipfel (ins Gelände gemalt, siehe PADS)
  const path = serpentine(other, o);
  const ry = -Math.atan2(o.z - other.z, o.x - other.x);
  const y = footing(b, ctx, o.x, o.z, 0.62, 0.62, ry);
  b.add('box', '#b7b2a8', o.x, y, o.z, 0.66, 0.04, 0.66, ry);
  // Hauptbau: Trommel, Kuppel mit Spalt, Teleskop
  b.add('cyl16', '#e6e3dc', o.x, y + 0.04, o.z, 0.5, 0.3, 0.5);
  b.add('cyl16', '#a9a59c', o.x, y + 0.33, o.z, 0.53, 0.03, 0.53);
  b.add('dome', '#c8d3dc', o.x, y + 0.35, o.z, 0.5, 0.5, 0.5);
  b.add('box', '#22252b', o.x, y + 0.36, o.z, 0.08, 0.27, 0.5, ry, 0, 0.35);
  rod(b, '#f1efe9', o.x, y + 0.38, o.z, o.x + Math.cos(-ry) * 0.18, y + 0.58, o.z + Math.sin(-ry) * 0.18, 0.07, 'cyl16');
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; windowAt(b, o.x + Math.cos(a) * 0.252, y + 0.18, o.z + Math.sin(a) * 0.252, -a + Math.PI / 2, 0.05, 0.07); }
  // Nebenbau mit kleiner Kuppel und Antenne
  const n = loc(o.x, o.z, ry, -0.12, 0.42), ny = footing(b, ctx, n.x, n.z, 0.34, 0.22, ry);
  b.add('box', '#d9d5cc', n.x, ny, n.z, 0.34, 0.18, 0.22, ry);
  for (const lx of [-0.1, 0.02, 0.12]) { const p = loc(n.x, n.z, ry, lx, 0.112); windowAt(b, p.x, ny + 0.1, p.z, ry, 0.05, 0.06); }
  { const p = loc(n.x, n.z, ry, 0.08, 0); b.add('cyl16', '#e6e3dc', p.x, ny + 0.18, p.z, 0.18, 0.06, 0.18); b.add('dome', '#c8d3dc', p.x, ny + 0.24, p.z, 0.18, 0.18, 0.18); }
  { const p = loc(n.x, n.z, ry, -0.12, -0.04); rod(b, '#9a9fa6', p.x, ny + 0.18, p.z, p.x, ny + 0.62, p.z, 0.014); b.add('cyl16', '#e6e3dc', p.x, ny + 0.48, p.z, 0.12, 0.012, 0.12, 0, 0.5); }
  // Auto, Felsen, Schnee und Steinmännchen
  { const p = loc(o.x, o.z, ry, -0.42, -0.2), g = gh(ctx, p.x, p.z); b.add('box', '#2f3136', p.x, g, p.z, 0.15, 0.06, 0.08, ry); b.add('box', '#b9d3e6', p.x, g + 0.06, p.z, 0.08, 0.04, 0.075, ry); }
  for (const p of pts.slice(1)) boulders(b, ctx, rng, p.x, p.z, 0.65, 6, undefined, 0.2, path.map(([x, z]) => [x, z, 0.1]));
  cairn(b, loc(o.x, o.z, ry, 0.38, -0.3).x, gh(ctx, loc(o.x, o.z, ry, 0.38, -0.3).x, loc(o.x, o.z, ry, 0.38, -0.3).z), loc(o.x, o.z, ry, 0.38, -0.3).z, 0.8);
}


function buildSawmill(b, pts, rng) {
  const m = mid(pts);
  for (const p of pts) {
    if (p === m) continue;
    for (const [x, z] of [[-0.35, -0.25], [0.3, -0.3], [-0.25, 0.35], [0.38, 0.25], [0, 0]]) pine(b, p.x + x, p.top, p.z + z, 0.55 + rng() * 0.35, rng, GREENS, null);
  }
  b.add('box', '#8b5a3c', m.x - 0.1, m.top, m.z, 0.9, 0.5, 0.55, 0.2);
  b.add('roof', '#6f8f45', m.x - 0.1, m.top + 0.5, m.z, 1.0, 0.35, 0.62, 0.2 + Math.PI / 2);
  const w = loc(m.x - 0.1, m.z, 0.2, 0, 0.28);
  b.add('box', '#ffd45e', w.x, m.top + 0.2, w.z, 0.12, 0.12, 0.02, 0.2);
  b.add('cyl8', '#c7ccd4', m.x + 0.42, m.top + 0.05, m.z + 0.2, 0.42, 0.03, 0.42, 0.2, Math.PI / 2);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) {
    b.add('cyl8', '#b07a4a', m.x + (i - (2 - row) / 2) * 0.13, m.top + 0.06 + row * 0.11, m.z + 0.48, 0.12, 0.45, 0.12, 0, 0, Math.PI / 2);
  }
}

function buildTreehouses(b, pts, rng) {
  const tops = [];
  for (const p of pts) {
    b.add('cyl8', '#6b4a33', p.x, p.top, p.z, 0.22, 1.2, 0.22);
    b.add('cone8', '#276b45', p.x, p.top + 0.9, p.z, 1.1, 1.0, 1.1);
    b.add('cone8', '#2e7d4f', p.x, p.top + 1.4, p.z, 0.8, 0.8, 0.8);
    const ry = rng() * 6;
    b.add('cyl8', '#8b5a3c', p.x, p.top + 0.62, p.z, 0.8, 0.05, 0.8);
    const h = loc(p.x, p.z, ry, 0.15, 0.1);
    b.add('box', pick(rng, ['#b5525a', '#e0954a', '#7d5aa6']), h.x, p.top + 0.67, h.z, 0.3, 0.24, 0.26, ry);
    b.add('roof', '#3f444c', h.x, p.top + 0.91, h.z, 0.36, 0.16, 0.3, ry);
    tops.push(p);
    for (let i = 0; i < 4; i++) {
      const [x, z] = inHex(rng, 0.65);
      if (Math.hypot(x, z) > 0.45) pine(b, p.x + x, p.top, p.z + z, 0.5 + rng() * 0.2, rng, GREENS, null);
    }
  }
  for (let i = 0; i + 1 < tops.length; i++) segment(b, tops[i].x, tops[i].z, tops[i + 1].x, tops[i + 1].z, tops[i].top + 0.62, 0.1, 0.03, '#a8744a');
  // Spiegelwürfel zwischen den Bäumen
  const mc = mid(pts);
  b.add('box', '#c8d3dc', mc.x * 0.4, mc.top + 0.75, mc.z * 0.4, 0.34, 0.34, 0.34, 0.5);
  b.add('cyl6', '#6b4a33', mc.x * 0.4, mc.top, mc.z * 0.4, 0.06, 0.75, 0.06);
}


function buildSledRace(b, pts, rng) {
  const a = pts[0], e = pts[pts.length - 1];
  const ang = Math.atan2(e.z - a.z, e.x - a.x);
  const L = Math.hypot(e.x - a.x, e.z - a.z) / 2 + 0.3;
  const N = 28;
  for (let i = 0; i < N; i++) {
    const t1 = (i / N) * Math.PI * 2, t2 = ((i + 1) / N) * Math.PI * 2;
    const P = (t) => { const lx = Math.cos(t) * L, lz = Math.sin(t) * 0.55; return { x: lx * Math.cos(ang) - lz * Math.sin(ang), z: lx * Math.sin(ang) + lz * Math.cos(ang) }; };
    const p1 = P(t1), p2 = P(t2);
    segment(b, p1.x, p1.z, p2.x, p2.z, a.top, 0.22, 0.015, '#dbe7f4');
    if (i % 3 === 0) b.add('cyl6', i % 6 ? '#d94a4a' : '#3f6bd9', p1.x * 1.18, a.top, p1.z * 1.18, 0.03, 0.2, 0.03);
  }
  // Schlitten mit Hunden
  for (const [t, col] of [[0.4, '#c94a3a'], [3.6, '#3f6bd9']]) {
    const lx = Math.cos(t) * L, lz = Math.sin(t) * 0.55;
    const x = lx * Math.cos(ang) - lz * Math.sin(ang), z = lx * Math.sin(ang) + lz * Math.cos(ang);
    const dir = -ang - t + Math.PI / 2;
    b.add('box', col, x, a.top + 0.03, z, 0.16, 0.06, 0.3, dir);
    b.add('cyl6', '#2b2f3a', x, a.top + 0.08, z, 0.08, 0.16, 0.08);
    for (let k = 1; k <= 3; k++) {
      const d = loc(x, z, dir, 0, 0.22 * k + 0.05);
      b.add('box', '#8a96a6', d.x, a.top + 0.05, d.z, 0.07, 0.07, 0.16, dir);
      b.add('sphere', '#f4f7fb', d.x, a.top + 0.1, d.z, 0.06);
    }
  }
  // Zieltor + Zuschauer
  const m = { x: -Math.sin(ang) * 0.65, z: Math.cos(ang) * 0.65 };
  b.add('cyl6', '#555', m.x - Math.cos(ang) * 0.2, a.top, m.z - Math.sin(ang) * 0.2, 0.04, 0.6, 0.04);
  b.add('cyl6', '#555', m.x + Math.cos(ang) * 0.2, a.top, m.z + Math.sin(ang) * 0.2, 0.04, 0.6, 0.04);
  b.add('box', '#f2c14e', m.x, a.top + 0.55, m.z, 0.5, 0.1, 0.03, -ang);
}


// ---------- neue Speziallandschaften: Kultur aus dem Norden ----------

// Wikinger-Langschiff (Länge entlang der lokalen x-Achse)
function longship(b, x, y, z, ry, s, rng) {
  const wood = '#7a4b2a', dark = '#4f2f1c';
  const P = (lx, lz) => loc(x, z, ry, lx * s, lz * s);
  b.add('box', wood, x, y - 0.05 * s, z, 0.9 * s, 0.1 * s, 0.22 * s, ry);
  b.add('box', dark, x, y + 0.04 * s, z, 0.86 * s, 0.025 * s, 0.24 * s, ry);
  for (const sx of [-1, 1]) {
    const p = P(sx * 0.47, 0);
    b.add('box', wood, p.x, y - 0.04 * s, p.z, 0.05 * s, 0.3 * s, 0.05 * s, ry, 0, -sx * 0.45);
    const h = P(sx * 0.56, 0);
    b.add('cone4', dark, h.x, y + 0.2 * s, h.z, 0.06 * s, 0.1 * s, 0.06 * s, ry, 0, -sx * 1.1);
  }
  // Schilde entlang der Bordwand
  for (let i = 0; i < 6; i++) for (const sz of [-1, 1]) {
    const p = P(-0.3 + i * 0.12, sz * 0.125);
    b.add('cyl8', pick(rng, ['#c0392b', '#f2c14e', '#f4f1ea', '#2e5fa8']), p.x, y + 0.03 * s, p.z, 0.08 * s, 0.015 * s, 0.08 * s, ry, Math.PI / 2);
  }
  // Mast und gestreiftes Segel (quer zum Schiff)
  b.add('cyl6', dark, x, y, z, 0.03 * s, 0.7 * s, 0.03 * s);
  for (let i = 0; i < 3; i++) {
    const p = P(0.02, (i - 1) * 0.14);
    b.add('box', i % 2 ? '#f4f1ea' : '#b03a2e', p.x, y + 0.3 * s, p.z, 0.02 * s, 0.34 * s, 0.14 * s, ry);
  }
}

function buildLongships(b, pts, rng) {
  // Steg mit Bootshaus, zwei Langschiffe
  const [a, c] = [pts[0], pts[pts.length - 1]];
  segment(b, a.x * 0.2, a.z * 0.2, a.x * 1.1, a.z * 1.1, a.top + 0.02, 0.22, 0.05, '#8a6244');
  for (let i = 0; i < 4; i++) { const t = i / 3; b.add('cyl6', '#5a3d28', a.x * (0.2 + 0.9 * t), a.top - 0.1, a.z * (0.2 + 0.9 * t), 0.05, 0.16, 0.05); }
  const ang = Math.atan2(c.z - a.z, c.x - a.x);
  longship(b, pts[1].x, pts[1].top, pts[1].z, -ang + 0.3, 1.3, rng);
  longship(b, pts[2].x, pts[2].top, pts[2].z, -ang - 0.2, 1.15, rng);
  const h = { x: c.x * 0.8, z: c.z * 0.8 };
  b.add('rock', '#8a9099', h.x, c.top - 0.08, h.z, 0.9, 0.28, 0.8, 0.4);
  b.add('box', '#5a3d28', h.x, c.top + 0.12, h.z, 0.5, 0.26, 0.32, -ang);
  b.add('roof', '#6f8f45', h.x, c.top + 0.38, h.z, 0.56, 0.22, 0.38, -ang);
}

// Finnische Sauna am Steg mit Badenden
function buildSauna(b, pts, rng) {
  const m = mid(pts);
  b.add('rock', '#8a9099', m.x, m.top - 0.1, m.z, 1.2, 0.3, 1.0, 0.3);
  b.add('cyl8', '#7fae52', m.x, m.top + 0.06, m.z, 0.85, 0.06, 0.7);
  const ry = 0.4;
  b.add('box', '#5a3d28', m.x, m.top + 0.12, m.z, 0.46, 0.3, 0.36, ry);
  b.add('roof', '#3f444c', m.x, m.top + 0.42, m.z, 0.52, 0.18, 0.42, ry);
  const ch = loc(m.x, m.z, ry, 0.12, -0.05);
  b.add('box', '#5b4a4a', ch.x, m.top + 0.5, ch.z, 0.06, 0.2, 0.06, ry);
  for (let i = 0; i < 3; i++) b.add('sphere', '#e6e9ee', ch.x + i * 0.05, m.top + 0.78 + i * 0.13, ch.z - i * 0.02, 0.08 + i * 0.03);
  const w = loc(m.x, m.z, ry, 0.1, 0.185);
  b.add('box', '#ffd45e', w.x, m.top + 0.28, w.z, 0.08, 0.06, 0.01, ry);
  // Steg ins Wasser, Badende
  const far = pts[0];
  segment(b, m.x + (far.x - m.x) * 0.25, m.z + (far.z - m.z) * 0.25, m.x + (far.x - m.x) * 0.75, m.z + (far.z - m.z) * 0.75, far.top + 0.03, 0.2, 0.04, '#8a6244');
  for (let i = 0; i < 4; i++) {
    const p = pick(rng, pts.filter((q) => q !== m));
    const [x, z] = inHex(rng, 0.45);
    b.add('sphere', SKIN, p.x + x, p.top + 0.02, p.z + z, 0.07);
    b.add('cyl8', pick(rng, CLOTHES), p.x + x, p.top + 0.05, p.z + z, 0.07, 0.03, 0.07);
  }
  birch(b, m.x - 0.3, m.top + 0.08, m.z + 0.2, 0.7, rng);
  birch(b, m.x + 0.32, m.top + 0.08, m.z - 0.22, 0.55, rng);
}

// Bunter Hafen (wie Nyhavn oder Bryggen): Kanal mit Giebelhäusern und Booten
function buildHarbor(b, pts, rng) {
  const a = pts[0], e = pts[pts.length - 1];
  const ang = Math.atan2(e.z - a.z, e.x - a.x), top = a.top;
  const ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
  const L = Math.hypot(e.x - a.x, e.z - a.z) + 0.5;
  const inside = (x, z) => pts.some((p) => Math.hypot(x - p.x, z - p.z) < 0.74);
  b.add('box', '#9a9488', 0, top - 0.004, 0, L, 0.012, 0.62, -ang);
  b.add('box', '#3d79b0', 0, top + 0.002, 0, L, 0.012, 0.46, -ang);
  const cols = ['#e8b33c', '#d9572b', '#2f6fb0', '#e07b39', '#4f8f5a', '#c43c39', '#f2d16b', '#8fb4d9', '#f4f1ea'];
  for (const side of [-1, 1]) {
    for (let t = -L / 2 + 0.2; t < L / 2 - 0.15; t += 0.3) {
      const x = ux * t + nx * side * 0.5, z = uz * t + nz * side * 0.5;
      if (!inside(x, z)) continue;
      const h = 0.32 + rng() * 0.2;
      const ry = -ang + Math.PI / 2 + (side < 0 ? Math.PI : 0);
      b.add('box', pick(rng, cols), x, top, z, 0.27, h, 0.3, ry);
      b.add('roof', pick(rng, ['#3f444c', '#8c3b2e', '#2f3136']), x, top + h, z, 0.3, 0.2, 0.32, ry + Math.PI / 2);
      for (let f = 0; f < 3; f++) {
        const yy = top + 0.1 + f * (h / 3.2);
        if (yy > top + h - 0.08) break;
        const w = { x: x - nx * side * 0.152, z: z - nz * side * 0.152 };
        b.add('box', rng() < 0.3 ? '#ffd45e' : TRIM, w.x, yy, w.z, 0.012, 0.07, 0.16, -ang);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const t = -L / 2 + 0.4 + i * ((L - 0.8) / 3);
    const x = ux * t + nx * (rng() - 0.5) * 0.12, z = uz * t + nz * (rng() - 0.5) * 0.12;
    if (i % 2) sailboat(b, rng, x, top + 0.02, z, -ang + Math.PI / 2, 0.55); else rowboat(b, rng, x, top + 0.02, z, -ang + Math.PI / 2, 0.8);
  }
}

// Stabkirche: gestaffelte Dächer, Drachenköpfe, dunkles Holz
function staveChurch(b, x, y, z, ry, s = 1) {
  const wood = '#4a2e22', roofC = '#2e211b', tar = '#3a261c';
  b.add('box', wood, x, y, z, 0.62 * s, 0.26 * s, 0.62 * s, ry);
  b.add('roof', roofC, x, y + 0.26 * s, z, 0.72 * s, 0.18 * s, 0.72 * s, ry);
  b.add('roof', roofC, x, y + 0.26 * s, z, 0.72 * s, 0.18 * s, 0.72 * s, ry + Math.PI / 2);
  b.add('box', tar, x, y + 0.26 * s, z, 0.42 * s, 0.34 * s, 0.42 * s, ry);
  b.add('roof', roofC, x, y + 0.6 * s, z, 0.5 * s, 0.16 * s, 0.5 * s, ry);
  b.add('roof', roofC, x, y + 0.6 * s, z, 0.5 * s, 0.16 * s, 0.5 * s, ry + Math.PI / 2);
  b.add('box', wood, x, y + 0.6 * s, z, 0.24 * s, 0.3 * s, 0.24 * s, ry);
  b.add('cone4', roofC, x, y + 0.9 * s, z, 0.3 * s, 0.5 * s, 0.3 * s, ry + Math.PI / 4);
  // Drachenköpfe an den Giebeln
  for (let i = 0; i < 4; i++) {
    const a = ry + (i * Math.PI) / 2;
    const p = loc(x, z, a, 0, 0.26 * s);
    b.add('cone4', '#6b4a33', p.x, y + 0.74 * s, p.z, 0.04 * s, 0.14 * s, 0.04 * s, a, 0.9, 0);
  }
  const d = loc(x, z, ry, 0, 0.315 * s);
  b.add('box', '#2a1a12', d.x, y, d.z, 0.1 * s, 0.17 * s, 0.01 * s, ry);
}

function buildStaveChurch(b, pts, rng) {
  const m = mid(pts);
  staveChurch(b, m.x, m.top, m.z, 0.3, 1.35);
  // Friedhofsmauer aus Stein
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    b.add('rock', '#9aa1a9', m.x + Math.cos(a) * 0.72, m.top + 0.03, m.z + Math.sin(a) * 0.72, 0.13, 0.08, 0.1, a);
  }
  for (const p of pts) {
    if (p === m) continue;
    nordHouse(b, p.x + 0.1, p.top, p.z - 0.15, 0.3, 0.24, 0.22, Math.atan2(p.x, p.z), pick(rng, HOUSE_COLORS), pick(rng, ROOFS), rng);
    birch(b, p.x - 0.3, p.top, p.z + 0.25, 0.6 + rng() * 0.2, rng);
    birch(b, p.x + 0.35, p.top, p.z + 0.3, 0.5 + rng() * 0.2, rng);
  }
}

// Kupferbergwerk am Bergfuß: Stollenmundloch im Hang, Grubenbahn mit Lore, Förderturm, rote Gebäude, Erzhalden
function buildCopperMine(b, pts, rng, ctx) {
  const m = pts[0];
  const ang = Math.atan2(-m.z, -m.x), ry = -ang, ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;   // bergauf zur Mitte
  // Mundloch: Bogen aus Holz und Stein am Rand des Platzes, dahinter dunkler Stollen
  const pt = { x: m.x + ux * 0.5, z: m.z + uz * 0.5 }, py = gh(ctx, m.x + ux * 0.4, m.z + uz * 0.4);
  b.add('box', '#15120f', pt.x + ux * 0.04, py, pt.z + uz * 0.04, 0.16, 0.22, 0.2, ry);
  b.add('arch', '#6f6a62', pt.x, py, pt.z, 0.34, 0.3, 0.1, ry + Math.PI / 2);
  for (const s of [-1, 1]) b.add('box', '#5b3a2a', pt.x + nx * s * 0.075 - ux * 0.05, py, pt.z + nz * s * 0.075 - uz * 0.05, 0.03, 0.2, 0.03, ry);
  b.add('box', '#5b3a2a', pt.x - ux * 0.05, py + 0.2, pt.z - uz * 0.05, 0.03, 0.03, 0.2, ry);
  boulders(b, ctx, rng, pt.x, pt.z, 0.25, 5, ['#6f6a62', '#7e7870', '#5d5852'], 0.16, [[pt.x - ux * 0.1, pt.z - uz * 0.1, 0.14]]);
  // Gleis aus dem Stollen über den Platz, Lore mit Kupfererz
  const g0 = { x: pt.x - ux * 0.05, z: pt.z - uz * 0.05 }, g1 = { x: m.x - ux * 0.45, z: m.z - uz * 0.45 };
  drape(b, ctx, g0.x, g0.z, g1.x, g1.z, 0.1, '#6b655d', 0.012, 4);
  for (let i = 0; i <= 8; i++) { const t = i / 8, x = g0.x + (g1.x - g0.x) * t, z = g0.z + (g1.z - g0.z) * t; b.add('box', '#5b3a2a', x, gh(ctx, x, z) + 0.004, z, 0.02, 0.01, 0.09, ry); }
  for (const s of [-1, 1]) drape(b, ctx, g0.x + nx * s * 0.03, g0.z + nz * s * 0.03, g1.x + nx * s * 0.03, g1.z + nz * s * 0.03, 0.008, '#5a5f6a', 0.012, 4, 0.016);
  { const x = m.x - ux * 0.1, z = m.z - uz * 0.1, y = gh(ctx, x, z) + 0.02; b.add('box', '#4c4f55', x, y + 0.015, z, 0.14, 0.08, 0.09, ry); b.add('boulder', '#b87333', x, y + 0.1, z, 0.12, 0.06, 0.08, 1); for (const s of [-1, 1]) for (const f of [-1, 1]) b.add('cyl16', '#2a2c30', x + ux * f * 0.045 + nx * s * 0.045, y + 0.015, z + uz * f * 0.045 + nz * s * 0.045, 0.035, 0.012, 0.035, ry, Math.PI / 2); }
  // Förderturm aus rot gestrichenem Holz mit Seilscheibe
  const ft = { x: m.x + nx * 0.3, z: m.z + nz * 0.3 }, fy = footing(b, ctx, ft.x, ft.z, 0.26, 0.26, ry);
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lo = loc(ft.x, ft.z, ry, sx * 0.12, sz * 0.12), up = loc(ft.x, ft.z, ry, sx * 0.05, sz * 0.05); rod(b, '#7d2e22', lo.x, fy, lo.z, up.x, fy + 0.85, up.z, 0.035, 'box'); }
  for (const f of [0.3, 0.6]) b.add('box', '#7d2e22', ft.x, fy + 0.85 * f, ft.z, 0.24 * (1 - f * 0.6), 0.03, 0.24 * (1 - f * 0.6), ry);
  b.add('box', '#5e2219', ft.x, fy + 0.85, ft.z, 0.16, 0.04, 0.16, ry);
  b.add('torus', '#33363d', ft.x, fy + 0.9, ft.z, 0.26, 0.6, 0.26, ry, Math.PI / 2);
  // Grubengebäude (Falunrot) und Schmelzhütte mit Schornstein
  { const p = { x: m.x - nx * 0.32 + ux * 0.05, z: m.z - nz * 0.32 + uz * 0.05 }; chalet(b, ctx, p.x, p.z, 0.42, 0.26, 0.22, ry, { wall: '#7d2e22', roof: '#2f3136', trim: '#efe9dc' }); }
  { const p = { x: m.x - ux * 0.35 + nx * 0.22, z: m.z - uz * 0.35 + nz * 0.22 }, y = footing(b, ctx, p.x, p.z, 0.3, 0.22, ry); b.add('box', '#8a837a', p.x, y, p.z, 0.3, 0.2, 0.22, ry); b.add('roof', '#3c4148', p.x, y + 0.2, p.z, 0.36, 0.12, 0.26, ry + Math.PI / 2); const c = loc(p.x, p.z, ry, 0.1, -0.06); b.add('cyl16', '#7a5a48', c.x, y, c.z, 0.07, 0.6, 0.07); steam(b, c.x, y + 0.58, c.z, rng, 4, 0.6, '#c9c6c0'); }
  // Halden: Kupfererz, taubes Gestein
  for (const [lx, lz, c, s] of [[-0.4, -0.25, '#a0612c', 0.32], [-0.1, -0.42, '#6c665e', 0.4], [0.32, -0.38, '#8e5428', 0.26]]) { const x = m.x + ux * lx + nx * lz, z = m.z + uz * lx + nz * lz; b.add('cone8', c, x, gh(ctx, x, z) - 0.01, z, s, s * 0.45, s * 0.9, rng() * 6); }
  // Hänge: Fels, ein paar Kiefern
  for (const p of pts.slice(1)) {
    boulders(b, ctx, rng, p.x, p.z, 0.7, 5, undefined, 0.22);
    for (let i = 0; i < 3; i++) { const [dx, dz] = inHex(rng, 0.7), g = ctx.ground(p.x + dx, p.z + dz); if (g.e < 0.7) pine(b, p.x + dx, g.h, p.z + dz, 0.4 + rng() * 0.25, rng, GREENS, null); }
  }
  person(b, m.x - ux * 0.25 + nx * 0.1, gh(ctx, m.x - ux * 0.25 + nx * 0.1, m.z - uz * 0.25 + nz * 0.1), m.z - uz * 0.25 + nz * 0.1, rng, 0.6, '#d2a23a');
}

function buildMidsummer(b, pts, rng, ctx) {
  const top = gh(ctx, 0, 0);
  // Mittsommerbaum: Stamm mit Laub umwickelt, Querbalken mit zwei Kränzen, Bänder
  b.add('cyl16', '#6b4a33', 0, top, 0, 0.07, 1.5, 0.07);
  for (let i = 0; i < 14; i++) b.add('puff', pick(rng, ['#3f7d3a', '#4a8a40', '#356b32']), 0, top + 0.25 + i * 0.075, 0, 0.13, 0.09, 0.13, i);
  b.add('box', '#3f7d3a', 0, top + 1.2, 0, 0.8, 0.07, 0.07);
  for (const sx of [-0.36, 0.36]) {
    b.add('torus', '#3f7d3a', sx, top + 1.02, 0, 0.3, 0.3, 0.06, 0, Math.PI / 2);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.add('sphere', pick(rng, ['#f2d04a', '#ffffff', '#d46aa8', '#8a5cc7']), sx + Math.cos(a) * 0.13, top + 1.02 + Math.sin(a) * 0.13, 0.02, 0.035); }
    for (const c of ['#2e5fa8', '#f2d04a']) rod(b, c, sx, top + 0.9, 0, sx * 1.1, top + 0.55, (c === '#f2d04a' ? 0.04 : -0.04), 0.012, 'box');
  }
  for (let i = 0; i < 14; i++) b.add('sphere', pick(rng, ['#f2d04a', '#ffffff', '#d46aa8', '#8a5cc7']), Math.cos(i * 1.3) * 0.11, top + 0.35 + i * 0.065, Math.sin(i * 1.3) * 0.11, 0.035);
  // Reigen: Tänzer mit Blumenkränzen, Hände gefasst
  const R = 0.62, N = 12;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R, g = gh(ctx, x, z);
    person(b, x, g, z, rng, 1, pick(rng, ['#f4f1ea', '#2e5fa8', '#f2c14e', '#c0392b', '#f4f1ea']));
    b.add('torus', '#5f9e4a', x, g + 0.27, z, 0.12, 0.12, 0.05);
    for (let k = 0; k < 3; k++) b.add('sphere', pick(rng, ['#f2d04a', '#ffffff', '#d46aa8']), x + Math.cos(k * 2) * 0.05, g + 0.28, z + Math.sin(k * 2) * 0.05, 0.02);
    const a2 = ((i + 0.5) / N) * Math.PI * 2;
    b.add('sphere', SKIN, Math.cos(a2) * R * 0.99, g + 0.12, Math.sin(a2) * R * 0.99, 0.025);
  }
  // Festtafel mit Tischtuch, Bänken, Erdbeerkuchen, Hering und Krügen
  const far = pts[pts.length - 1];
  const t = { x: far.x * 0.9, z: far.z * 0.9 }, ty = gh(ctx, t.x, t.z);
  const ry = -(Math.atan2(far.x, far.z) + Math.PI / 2);
  b.add('box', '#f4f1ea', t.x, ty + 0.13, t.z, 0.95, 0.03, 0.3, ry);
  b.add('box', '#e9e4d8', t.x, ty + 0.1, t.z, 0.97, 0.035, 0.32, ry);
  for (const sx of [-0.38, 0.38]) { const p = loc(t.x, t.z, ry, sx, 0); b.add('box', '#6b4a33', p.x, ty, p.z, 0.04, 0.12, 0.24, ry); }
  for (const sz of [-0.27, 0.27]) { const p = loc(t.x, t.z, ry, 0, sz); b.add('box', '#7a5a3c', p.x, ty + 0.07, p.z, 0.9, 0.025, 0.08, ry); }
  for (let i = 0; i < 3; i++) {
    const p = loc(t.x, t.z, ry, -0.3 + i * 0.3, 0);
    b.add('cyl16', '#f2e6cf', p.x, ty + 0.16, p.z, 0.13, 0.05, 0.13);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; b.add('sphere', '#c8263a', p.x + Math.cos(a) * 0.045, ty + 0.215, p.z + Math.sin(a) * 0.045, 0.022); }
  }
  for (let i = 0; i < 6; i++) { const p = loc(t.x, t.z, ry, -0.4 + i * 0.16, (i % 2 ? 0.1 : -0.1)); b.add('cyl16', i % 3 ? '#d9e4ea' : '#c79a3a', p.x, ty + 0.16, p.z, 0.03, 0.05, 0.03); }
  for (const sz of [-0.27, 0.27]) for (let i = 0; i < 3; i++) { const p = loc(t.x, t.z, ry, -0.3 + i * 0.3, sz); person(b, p.x, ty + 0.02, p.z, rng, 0.8); }
  // Blumenwiese ringsum
  for (const p of pts) for (let i = 0; i < 9; i++) {
    const [x, z] = inHex(rng, 0.7), X = p.x + x, Z = p.z + z;
    if (Math.hypot(X, Z) < 0.8 || Math.hypot(X - t.x, Z - t.z) < 0.55) continue;
    const g = gh(ctx, X, Z);
    b.add('cyl6', '#4f7a35', X, g, Z, 0.012, 0.14, 0.012);
    b.add('sphere', pick(rng, ['#8a5cc7', '#b06ad0', '#d46aa8', '#f2d04a', '#ffffff']), X, g + 0.15, Z, 0.035, 0.03, 0.035);
  }
}

// Schiffssetzung: Steinkreis in Schiffsform (wie Ales stenar) und Runenstein
function buildStoneShip(b, pts, rng) {
  const a = pts[0], e = pts[pts.length - 1], top = a.top;
  const ang = Math.atan2(e.z - a.z, e.x - a.x);
  const Lh = Math.hypot(e.x - a.x, e.z - a.z) / 2 + 0.45, W = 0.55;
  const n = 22;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const lx = Math.cos(t) * Lh, lz = Math.sin(t) * W * Math.pow(Math.abs(Math.sin(t)), 0.35);
    const x = lx * Math.cos(ang) - lz * Math.sin(ang), z = lx * Math.sin(ang) + lz * Math.cos(ang);
    const tip = Math.abs(Math.cos(t)) > 0.97;
    const h = tip ? 0.5 : 0.2 + rng() * 0.1;
    b.add('box', pick(rng, ['#8d939a', '#9aa1a9', '#7d848c']), x, top, z, 0.13, h, 0.1, -t - ang, (rng() - 0.5) * 0.15, (rng() - 0.5) * 0.15);
    b.add('rock', '#8d939a', x, top + h - 0.02, z, 0.12, 0.06, 0.09, rng() * 6);
  }
  // Runenstein
  const r = { x: -Math.sin(ang) * 0.85, z: Math.cos(ang) * 0.85 };
  b.add('box', '#8d939a', r.x, top, r.z, 0.26, 0.5, 0.08, -ang);
  for (let i = 0; i < 3; i++) { const p = loc(r.x, r.z, -ang, 0, 0.045); b.add('box', '#b03a2e', p.x, top + 0.12 + i * 0.12, p.z, 0.18 - i * 0.03, 0.02, 0.01, -ang); }
  for (let i = 0; i < 3; i++) { const p = pick(rng, pts); const [x, z] = inHex(rng, 0.4); sheep(b, p.x + x * 0.5 - Math.sin(ang) * 0.6, top, p.z + z * 0.5 + Math.cos(ang) * 0.6 * -1, rng() * 6); }
}

function buildTurfFarm(b, pts, rng, ctx) {
  const logs = '#5e4330', turf = '#5f7f3c';
  const m = mid(pts);
  // Blockhaus: liegende Stämme mit Fugen, Grassodendach auf Birkenrinde, Sprossenfenster
  const house = (x, z, w, d, h, ry) => {
    const y = footing(b, ctx, x, z, w, d, ry, '#6e6a64');
    b.add('box', '#6e6a64', x, y - 0.02, z, w + 0.03, 0.05, d + 0.03, ry);
    const n = Math.round(h / 0.035);
    for (let i = 0; i < n; i++) b.add('box', i % 2 ? logs : shade(logs, 0.85), x, y + 0.03 + i * (h - 0.03) / n, z, w, (h - 0.03) / n, d, ry);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * (w / 2 + 0.01), sz * (d / 2 + 0.01)); b.add('box', shade(logs, 0.75), p.x, y + 0.03, p.z, 0.03, h - 0.03, 0.03, ry); }
    b.add('roof', '#3b3026', x, y + h, z, w * 1.2, h * 0.75, d * 1.16, ry);
    b.add('roof', turf, x, y + h + 0.02, z, w * 1.18, h * 0.76, d * 1.14, ry);
    for (let i = 0; i < 10; i++) { const p = loc(x, z, ry, (rng() - 0.5) * w, (rng() - 0.5) * d * 0.5); b.add(i % 2 ? 'puff' : 'sphere', i % 2 ? '#6f8f45' : pick(rng, ['#f2d04a', '#ffffff', '#d46aa8']), p.x, y + h + h * 0.62, p.z, i % 2 ? 0.1 : 0.025, i % 2 ? 0.05 : 0.025, i % 2 ? 0.1 : 0.025); }
    const dp = loc(x, z, ry, -w * 0.2, d / 2 + 0.008);
    b.add('box', '#2f2620', dp.x, y + 0.03, dp.z, 0.08, 0.14, 0.01, ry);
    for (const lx of [w * 0.22, w * 0.05]) { const wp = loc(x, z, ry, lx, d / 2 + 0.004); windowAt(b, wp.x, y + 0.1, wp.z, ry, 0.06, 0.06, '#e9e2d4', rng() < 0.5 ? '#ffd45e' : '#4d5a66'); }
    const c = loc(x, z, ry, w * 0.3, 0); b.add('box', '#77716a', c.x, y + h + 0.05, c.z, 0.06, 0.18, 0.06, ry);
  };
  house(m.x, m.z, 0.6, 0.36, 0.26, 0.2);
  house(m.x + 0.1, m.z + 0.55, 0.4, 0.3, 0.22, 1.7);
  // Stabbur auf Stelzen mit Steinkappen
  const s = pts[0], sy = gh(ctx, s.x, s.z);
  for (const [lx, lz] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]]) { const p = loc(s.x, s.z, 0.5, lx, lz); b.add('box', logs, p.x, sy, p.z, 0.05, 0.13, 0.05, 0.5); b.add('cyl16', '#8a8f95', p.x, sy + 0.12, p.z, 0.08, 0.025, 0.08); }
  b.add('box', '#7a4b2a', s.x, sy + 0.145, s.z, 0.34, 0.22, 0.28, 0.5);
  b.add('box', '#8a5a34', s.x, sy + 0.3, s.z, 0.4, 0.06, 0.34, 0.5);
  b.add('roof', turf, s.x, sy + 0.36, s.z, 0.46, 0.18, 0.38, 0.5);
  // Zaun aus schrägen Latten (Skigard), Heureuter, Schafe, Brennholz
  const e = pts[pts.length - 1];
  for (let i = 0; i < 12; i++) { const t = i / 11, x = e.x - 0.5 + t * 0.9, z = e.z - 0.45 + t * 0.2, g = gh(ctx, x, z); b.add('box', '#8a7a62', x, g, z, 0.012, 0.16, 0.012); b.add('box', '#9a8a70', x, g + 0.05, z, 0.012, 0.2, 0.01, 0.2, 0, 0.7); }
  hayRack(b, e.x - 0.2, gh(ctx, e.x - 0.2, e.z), e.z, 0.8, 0.6);
  hayRack(b, e.x + 0.15, gh(ctx, e.x + 0.15, e.z + 0.3), e.z + 0.3, 0.8, 0.5);
  { const p = loc(m.x, m.z, 0.2, -0.42, 0.05), g = gh(ctx, p.x, p.z); for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const q = loc(p.x, p.z, 0.2, 0, -0.1 + i * 0.065 + r * 0.03); lying(b, 'cyl16', '#b08a5a', q.x, g + 0.03 + r * 0.05, q.z, 0.055, 0.2, 0.2 + Math.PI / 2); } }
  for (let i = 0; i < 7; i++) { const p = pick(rng, pts); const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.3) sheep(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6); }
}

// Windpark (Dänemark ist Pionier der Windkraft)
function windTurbine(b, x, y, z, ry, s, spin) {
  b.add('cyl8', '#f2f4f6', x, y, z, 0.1 * s, 1.6 * s, 0.1 * s);
  const n = loc(x, z, ry, 0, 0.04 * s);
  b.add('box', '#e6e9ee', n.x, y + 1.6 * s, n.z, 0.1 * s, 0.1 * s, 0.26 * s, ry);
  const h = loc(x, z, ry, 0, 0.16 * s);
  b.add('sphere', '#f2f4f6', h.x, y + 1.65 * s, h.z, 0.07 * s);
  // Rotorblätter in der Ebene quer zur Gondel (Drehung um z, dann um y)
  for (let i = 0; i < 3; i++) b.add('box', '#f7f8fa', h.x, y + 1.65 * s, h.z, 0.05 * s, 0.75 * s, 0.015 * s, ry, 0, spin + (i * Math.PI * 2) / 3);
}

function buildWindfarm(b, pts, rng) {
  const ry = 0.6;
  pts.forEach((p, i) => windTurbine(b, p.x * 1.05, p.top, p.z * 1.05, ry, 0.85 + (i % 2) * 0.15, rng() * 6));
  // Umspannhäuschen und Feldweg
  b.add('box', '#d9d4c7', 0, pts[0].top, 0, 0.3, 0.2, 0.22, ry);
  b.add('roof', '#3f444c', 0, pts[0].top + 0.2, 0, 0.34, 0.12, 0.26, ry);
  for (const p of pts) for (let i = 0; i < 4; i++) {
    const [x, z] = inHex(rng, 0.6);
    b.add('cone4', '#6f9a45', p.x + x, p.top, p.z + z, 0.06, 0.12, 0.06, rng() * 6);
  }
  for (let i = 0; i < 3; i++) { const p = pick(rng, pts); const [x, z] = inHex(rng, 0.5); sheep(b, p.x + x, p.top, p.z + z, rng() * 6); }
}

// Langlauf-Loipe mit Skiläufern
function buildLanglauf(b, pts, rng) {
  const top = pts[0].top;
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], c = pts[k + 1];
    for (const o of [-0.045, 0.045]) {
      const ang = Math.atan2(c.z - a.z, c.x - a.x), nx = -Math.sin(ang) * o, nz = Math.cos(ang) * o;
      segment(b, a.x + nx, a.z + nz, c.x + nx, c.z + nz, top + 0.003, 0.025, 0.006, '#cad9ea');
    }
  }
  for (let i = 0; i < 4; i++) {
    const k = Math.min(pts.length - 2, Math.floor(rng() * (pts.length - 1)));
    const a = pts[k], c = pts[k + 1], t = rng();
    const x = a.x + (c.x - a.x) * t, z = a.z + (c.z - a.z) * t;
    const ang = -Math.atan2(c.z - a.z, c.x - a.x);
    person(b, x, top, z, rng);
    b.add('box', '#2f3136', x, top, z, 0.4, 0.01, 0.03, ang);
    for (const o of [-0.07, 0.07]) { const p = loc(x, z, ang, -0.05, o); b.add('cyl6', '#2f3136', p.x, top, p.z, 0.012, 0.24, 0.012, ang, 0, 0.3); }
  }
  const e = pts[pts.length - 1];
  b.add('box', '#9b2f24', e.x + 0.3, top, e.z - 0.3, 0.36, 0.24, 0.28, 0.4);
  b.add('roof', WHITE, e.x + 0.3, top + 0.24, e.z - 0.3, 0.42, 0.16, 0.32, 0.4);
  for (const p of pts) for (let i = 0; i < 3; i++) {
    const [x, z] = inHex(rng, 0.7);
    if (Math.hypot(x, z) > 0.35) pine(b, p.x + x, top, p.z + z, 0.5 + rng() * 0.3, rng);
  }
}

// Nordlicht-Camp: Lávvu-Zelte, Lagerfeuer, leuchtende Bänder am Himmel
function buildAuroraCamp(b, pts, rng) {
  const top = pts[0].top;
  pts.forEach((p, i) => { if (i % 2 === 0) lavvu(b, p.x * 0.9, top, p.z * 0.9, 1.2, rng); });
  campfire(b, 0, top, 0);
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.3; person(b, Math.cos(a) * 0.32, top, Math.sin(a) * 0.32, rng); }
  for (const [ry, y0, cols, amp] of [[0.3, 2.3, ['#1aa86b', '#13955f'], 0.5], [0.8, 2.75, ['#1f8fa0', '#7048c8'], 0.35]]) {
    for (let i = 0; i < 18; i++) {
      const t = (i / 17 - 0.5) * 2.6;
      const off = Math.sin(t * 1.9 + ry * 3) * amp;
      const x = Math.cos(ry) * t - Math.sin(ry) * off, z = Math.sin(ry) * t + Math.cos(ry) * off;
      const ang = -ry - Math.cos(t * 1.9 + ry * 3) * 0.7;
      const h = 0.55 + Math.sin(i * 0.9) * 0.2;
      b.add('box', cols[i % 2], x, top + y0 - h * 0.3 + Math.sin(i * 0.5) * 0.12, z, 0.19, h, 0.015, ang);
    }
  }
  for (const p of pts) for (let i = 0; i < 2; i++) {
    const [x, z] = inHex(rng, 0.6);
    b.add('rock', '#f4f9ff', p.x + x, top, p.z + z, 0.22, 0.12, 0.2, rng() * 6);
  }
}

// Rentierweide der Samen: Zaun, Lávvu, Rentiere
function reindeer(b, x, y, z, ry, s) {
  const body = '#8a7a68', dark = '#4b3f34', antler = '#e3d6b8';
  const P = (lx, lz) => loc(x, z, ry, lx * s, lz * s);
  let p = P(0, 0); b.add('box', body, p.x, y + 0.2 * s, p.z, 0.15 * s, 0.15 * s, 0.34 * s, ry);
  b.add('box', '#ece6da', p.x, y + 0.24 * s, p.z, 0.16 * s, 0.06 * s, 0.12 * s, ry);
  for (const [lx, lz] of [[-0.05, -0.12], [0.05, -0.12], [-0.05, 0.12], [0.05, 0.12]]) { p = P(lx, lz); b.add('box', dark, p.x, y, p.z, 0.035 * s, 0.22 * s, 0.035 * s, ry); }
  p = P(0, 0.21); b.add('box', body, p.x, y + 0.3 * s, p.z, 0.08 * s, 0.09 * s, 0.14 * s, ry);
  for (const lx of [-0.06, 0.06]) { p = P(lx, 0.17); b.add('cone4', antler, p.x, y + 0.36 * s, p.z, 0.05 * s, 0.2 * s, 0.05 * s, ry, 0, lx * 4); }
}

function buildReindeerCamp(b, pts, rng) {
  const ring = 1.15, top = pts[0].top;
  for (let i = 0; i < 12; i++) {
    const a1 = (i / 12) * Math.PI * 2, a2 = ((i + 1) / 12) * Math.PI * 2;
    segment(b, Math.cos(a1) * ring, Math.sin(a1) * ring, Math.cos(a2) * ring, Math.sin(a2) * ring, top + 0.12, 0.03, 0.04, '#8b5a3c');
    b.add('cyl6', '#6b4a33', Math.cos(a1) * ring, top, Math.sin(a1) * ring, 0.05, 0.22, 0.05);
  }
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2, r = 0.2 + rng() * 0.7;
    reindeer(b, Math.cos(a) * r, top, Math.sin(a) * r, rng() * 6, 0.9);
  }
  const s = pts[pts.length - 1];
  lavvu(b, s.x * 1.25, top, s.z * 1.25, 1.3, rng);
  campfire(b, s.x * 1.25 + 0.35, top, s.z * 1.25 + 0.1);
  for (const p of pts) for (let i = 0; i < 2; i++) {
    const a = rng() * Math.PI * 2;
    pine(b, p.x * 1.35 + Math.cos(a) * 0.2, top, p.z * 1.35 + Math.sin(a) * 0.2, 0.5 + rng() * 0.3, rng, GREENS, null);
  }
}

// ---------- weitere Speziallandschaften: je Feldart zwei ----------

// Stange zwischen zwei Punkten (Seile, Streben, Masten); form 'cyl6' rund, 'box' kantig
// rod: siehe kit.js
// Achse einer Reihe von Feldern: Richtung, Normale, Punkt bei (t entlang, o quer)
function lineAxis(pts) {
  const a = pts[0], e = pts[pts.length - 1];
  const ang = Math.atan2(e.z - a.z, e.x - a.x);
  const ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
  const P = (t, o = 0) => ({ x: ux * t + nx * o, z: uz * t + nz * o });
  const along = (p) => p.x * ux + p.z * uz;
  return { ang, ry: -ang, P, along, t0: along(a), t1: along(e) };
}
function gull(b, x, y, z, ry) {
  for (const s of [-1, 1]) { const p = loc(x, z, ry, s * 0.045, 0); b.add('box', '#ffffff', p.x, y, p.z, 0.1, 0.01, 0.035, ry, 0, s * 0.35); }
}

// Lachsfarm im Fjord: runde Netzgehege mit Laufring, Futterkahn mit Silo, Arbeitsboot, springende Lachse
function buildSalmonFarm(b, pts, rng) {
  const top = pts[0].top;
  for (const p of pts) {
    const cx = p.x * 0.92, cz = p.z * 0.92, R = 0.44, n = 18;
    b.add('cyl8', '#1f3f5a', cx, top - 0.006, cz, R * 2 - 0.06, 0.012, R * 2 - 0.06);
    for (let k = 0; k < n; k++) {
      const a1 = (k / n) * Math.PI * 2, a2 = ((k + 1) / n) * Math.PI * 2;
      const x1 = cx + Math.cos(a1) * R, z1 = cz + Math.sin(a1) * R, x2 = cx + Math.cos(a2) * R, z2 = cz + Math.sin(a2) * R;
      segment(b, x1, z1, x2, z2, top - 0.015, 0.07, 0.05, '#2f3136');
      segment(b, x1, z1, x2, z2, top + 0.15, 0.018, 0.018, '#5a5f6a');
      if (k % 2 === 0) b.add('cyl6', '#5a5f6a', x1, top, z1, 0.022, 0.16, 0.022);
    }
    for (let j = 0; j < 2; j++) {
      const [x, z] = inHex(rng, R * 0.55);
      b.add('sphere', '#c8d3dc', cx + x, top + 0.06 + rng() * 0.1, cz + z, 0.05, 0.04, 0.13, rng() * 6, 0.5);
    }
  }
  // Futterkahn in der Mitte
  const ry = 0.5;
  b.add('box', '#2f3136', 0, top - 0.05, 0, 0.52, 0.11, 0.34, ry);
  b.add('box', '#f2f4f6', 0, top + 0.06, 0, 0.52, 0.05, 0.34, ry);
  { const p = loc(0, 0, ry, -0.12, 0); b.add('box', '#3f6bd9', p.x, top + 0.11, p.z, 0.2, 0.17, 0.24, ry); b.add('box', '#b9d3e6', p.x, top + 0.2, p.z, 0.205, 0.05, 0.2, ry); }
  { const p = loc(0, 0, ry, 0.13, 0); b.add('cyl8', '#e6e9ee', p.x, top + 0.11, p.z, 0.17, 0.28, 0.17); b.add('cone8', '#e6e9ee', p.x, top + 0.39, p.z, 0.17, 0.06, 0.17); }
  // Arbeitsboot und Möwen
  const m = { x: (pts[0].x + pts[1].x) * 0.65, z: (pts[0].z + pts[1].z) * 0.65 };
  boat(b, rng, m.x, top, m.z, rng() * 6);
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 1.1); gull(b, x, top + 0.75 + rng() * 0.35, z, rng() * 6); }
}

// Schrägseilbrücke über den Fjord: zwei Pylone, Seilfächer, Fahrbahn mit Autos, Fähre darunter
function buildFjordBridge(b, pts, rng) {
  const top = pts[0].top;
  const { ry, P, along, t0: a0, t1: a1 } = lineAxis(pts);
  const t0 = a0 - 0.8, t1 = a1 + 0.8, dy = top + 0.74, W = 0.21;
  const deck = P((t0 + t1) / 2);
  b.add('box', '#d9d4c7', deck.x, dy, deck.z, t1 - t0, 0.08, W * 2 + 0.08, ry);
  b.add('box', '#4a4d55', deck.x, dy + 0.08, deck.z, t1 - t0, 0.012, W * 2 - 0.04, ry);
  for (let t = t0 + 0.2; t < t1 - 0.1; t += 0.32) { const p = P(t); b.add('box', '#f4f1ea', p.x, dy + 0.093, p.z, 0.14, 0.004, 0.022, ry); }
  for (const o of [-W, W]) { const s = P(t0, o), f = P(t1, o); segment(b, s.x, s.z, f.x, f.z, dy + 0.08, 0.022, 0.05, '#f2f4f6'); }
  // Endpfeiler auf Felsen
  for (const t of [t0 + 0.25, t1 - 0.25]) {
    const p = P(t);
    b.add('box', '#bdb7ab', p.x, top - 0.05, p.z, 0.22, dy - top + 0.05, W * 2 + 0.02, ry);
    for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.3); b.add('rock', pick(rng, ['#8a9099', '#7d848c']), p.x + x, top, p.z + z, 0.35, 0.22, 0.3, rng() * 6); }
  }
  // Pylone mit Seilfächern
  const H = dy + 1.45;
  for (const pp of [pts[1], pts[pts.length - 2]]) {
    const t = along(pp);
    for (const s of [-1, 1]) {
      const base = P(t, s * (W + 0.2)), tp = P(t, s * (W + 0.03));
      rod(b, '#d9d4c7', base.x, top - 0.05, base.z, tp.x, H, tp.z, 0.1, 'box');
    }
    const c = P(t);
    b.add('box', '#d9d4c7', c.x, dy - 0.12, c.z, 0.12, 0.12, (W + 0.17) * 2, ry);
    b.add('box', '#d9d4c7', c.x, H - 0.3, c.z, 0.1, 0.09, (W + 0.06) * 2, ry);
    b.add('cyl8', '#bdb7ab', c.x, top - 0.06, c.z, 0.34, 0.1, (W + 0.3) * 2, ry);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (const dir of [-1, 1]) {
      const td = t + dir * (0.3 + k * 0.3);
      if (td < t0 + 0.1 || td > t1 - 0.1) continue;
      const hp = P(t, s * (W + 0.04)), dp = P(td, s * W);
      rod(b, '#e6e9ee', hp.x, H - 0.06 - k * 0.07, hp.z, dp.x, dy + 0.1, dp.z, 0.014);
    }
    b.add('sphere', '#d94a4a', P(t, W + 0.04).x, H + 0.03, P(t, W + 0.04).z, 0.05);
  }
  // Autos
  for (let i = 0; i < 4; i++) {
    const t = t0 + 0.5 + rng() * (t1 - t0 - 1), o = (i % 2 ? 1 : -1) * 0.09, p = P(t, o);
    b.add('box', pick(rng, ['#d94a4a', '#3f6bd9', '#f2f4f6', '#2f3136', '#f2c14e']), p.x, dy + 0.09, p.z, 0.17, 0.05, 0.08, ry);
    b.add('box', '#b9d3e6', p.x, dy + 0.14, p.z, 0.09, 0.035, 0.07, ry);
  }
  // Küstenfähre unter der Brücke (quer zur Fahrbahn)
  const f = P((a0 + a1) / 2, 0.15), fr = ry;
  b.add('box', '#2f3136', f.x, top - 0.05, f.z, 0.24, 0.12, 0.9, fr);
  b.add('box', '#f2f4f6', f.x, top + 0.07, f.z, 0.22, 0.12, 0.6, fr);
  b.add('box', '#b9d3e6', f.x, top + 0.13, f.z, 0.225, 0.035, 0.5, fr);
  { const c = loc(f.x, f.z, fr, 0, -0.12); b.add('cyl8', '#c94a3a', c.x, top + 0.19, c.z, 0.08, 0.14, 0.08); }
  for (let i = 1; i < 4; i++) { const w = loc(f.x, f.z, fr, 0, -0.45 - i * 0.18); b.add('box', '#e8f6ff', w.x, top - 0.005, w.z, 0.1 + i * 0.07, 0.012, 0.1, fr); }
  gull(b, deck.x + 0.4, dy + 0.9, deck.z - 0.5, 1.2);
}

// Hanseviertel am Kai (wie Bryggen): schmale Holzhäuser mit Giebel zum Hafen, Kai mit Fässern, Boote
function buildWharf(b, pts, rng) {
  const top = pts[0].top;
  const { ry, P, t0: a0, t1: a1 } = lineAxis(pts);
  const t0 = a0 - 0.62, t1 = a1 + 0.62, tm = (t0 + t1) / 2;
  { const p = P(tm, 0.64); b.add('box', '#3d79b0', p.x, top - 0.03, p.z, t1 - t0 - 0.1, 0.04, 0.4, ry); }
  { const p = P(tm, 0.3); b.add('box', '#8a6244', p.x, top, p.z, t1 - t0 - 0.1, 0.03, 0.26, ry); }
  for (let t = t0 + 0.1; t < t1 - 0.1; t += 0.36) { const p = P(t, 0.44); b.add('cyl6', '#5a3d28', p.x, top - 0.08, p.z, 0.04, 0.14, 0.04); }
  const cols = ['#9b2f24', '#d9a441', '#eeeae0', '#a8392b', '#f0d98a', '#c8642c', '#9b2f24', '#eeeae0', '#d9a441'];
  let t = t0 + 0.06, i = 0;
  while (t < t1 - 0.32) {
    const w = 0.34 + rng() * 0.07, h = 0.42 + rng() * 0.22, d = 0.6;
    const c = P(t + w / 2, -0.16);
    b.add('box', cols[i % cols.length], c.x, top, c.z, w - 0.02, h, d, ry);
    b.add('roof', pick(rng, ['#3f444c', '#8c3b2e', '#2f3136', '#8c3b2e']), c.x, top + h, c.z, w * 1.02, Math.min(0.34, w * 0.9), d * 1.04, ry);
    // Fenster im Giebel und den Geschossen, Ladeluke mit Kranbalken
    const floors = h > 0.52 ? 3 : 2;
    for (let f = 0; f < floors; f++) for (const lx of [-0.09, 0.09]) {
      const g = loc(c.x, c.z, ry, lx * w * 2.4, d / 2 + 0.006);
      const y = top + 0.08 + f * (h - 0.12) / floors;
      b.add('box', TRIM, g.x, y - 0.01, g.z, 0.07, 0.09, 0.01, ry);
      b.add('box', rng() < 0.3 ? '#ffd45e' : '#b9d3e6', g.x, y, g.z, 0.05, 0.065, 0.014, ry);
    }
    const hb = loc(c.x, c.z, ry, 0, d / 2 + 0.05);
    b.add('box', '#5a3d28', hb.x, top + h + 0.08, hb.z, 0.03, 0.03, 0.12, ry);
    const dr = loc(c.x, c.z, ry, 0, d / 2 + 0.006);
    b.add('box', '#3b3330', dr.x, top, dr.z, 0.08, 0.14, 0.012, ry);
    t += w; i++;
  }
  // Fässer, Kisten, Leute auf dem Kai
  for (let k = 0; k < 6; k++) {
    const p = P(t0 + 0.3 + rng() * (t1 - t0 - 0.6), 0.25 + rng() * 0.1);
    if (k < 3) b.add('cyl8', '#8a6244', p.x, top + 0.03, p.z, 0.08, 0.1, 0.08);
    else person(b, p.x, top + 0.03, p.z, rng, 0.8);
  }
  rowboat(b, rng, P(t0 + 0.6, 0.66).x, top - 0.01, P(t0 + 0.6, 0.66).z, ry + Math.PI / 2 - 0.2);
  sailboat(b, rng, P(t1 - 0.8, 0.66).x, top - 0.01, P(t1 - 0.8, 0.66).z, ry + Math.PI / 2 + 0.1, 0.8);
  // Hang mit Bäumen dahinter
  for (let k = 0; k < 5; k++) { const p = P(t0 + 0.3 + k * (t1 - t0 - 0.6) / 4, -0.68); birch(b, p.x, top, p.z, 0.55 + rng() * 0.2, rng); }
}

// Opernhaus am Wasser: weißes, begehbares Schrägdach bis zum Becken, Glasfoyer unter der hohen Kante, Bühnenturm
function buildOpera(b, pts, rng) {
  const top = pts[0].top, w = pts[0];
  const ry = -Math.atan2(w.z, w.x); // lokal +x zeigt zum Becken
  const L = (lx, lz) => loc(0, 0, ry, lx, lz);
  let p = L(-0.2, 0);
  b.add('box', '#eeeae0', p.x, top, p.z, 1.7, 0.16, 1.5, ry);
  // Schrägdach: steigt vom Becken weg an
  const tilt = 0.3, sc = -0.15;
  p = L(sc, 0);
  b.add('box', '#f7f8fa', p.x, top + 0.4, p.z, 1.5, 0.05, 1.32, ry, 0, -tilt);
  const roofY = (lx) => top + 0.45 - (lx - sc) * Math.tan(tilt);
  // Glasfoyer unter der hohen Kante, Lamellen davor
  p = L(-0.7, 0);
  b.add('box', '#b9d3e6', p.x, top + 0.16, p.z, 0.5, 0.36, 1.2, ry);
  for (let k = -5; k <= 5; k++) { const q = L(-0.955, k * 0.11); b.add('box', '#e6e9ee', q.x, top + 0.16, q.z, 0.02, 0.36, 0.02, ry); }
  p = L(-0.28, 0);
  b.add('box', '#e6e9ee', p.x, top + 0.16, p.z, 0.35, 0.22, 1.2, ry);
  // Bühnenturm mit Lamellen
  p = L(-0.5, -0.32);
  b.add('box', '#cfd5da', p.x, top + 0.16, p.z, 0.42, 0.72, 0.44, ry);
  for (let k = -3; k <= 3; k++) { const q = loc(p.x, p.z, ry, -0.215, k * 0.055); b.add('box', '#b8bec4', q.x, top + 0.2, q.z, 0.012, 0.66, 0.025, ry); }
  // Leute auf dem Dach
  for (let k = 0; k < 7; k++) {
    const lx = -0.75 + rng() * 1.25, lz = (rng() - 0.5) * 1.1;
    if (lx < -0.25 && lx > -0.75 && lz < -0.05 && lz > -0.6) continue; // nicht im Bühnenturm
    const q = L(lx, lz);
    person(b, q.x, roofY(lx) - 0.01, q.z, rng, 0.65);
  }
  // Becken mit schwimmender Glasskulptur
  const pc = { x: w.x * 0.92, z: w.z * 0.92 };
  b.add('cyl8', '#3d79b0', pc.x, top + 0.006, pc.z, 1.1, 0.02, 1.0, ry);
  for (let k = 0; k < 3; k++) {
    const q = loc(pc.x, pc.z, ry, 0.15 + (rng() - 0.5) * 0.2, (k - 1) * 0.16);
    b.add('box', pick(rng, ['#cdeeff', '#e6f7ff', '#bfe6ff']), q.x, top + 0.01, q.z, 0.18, 0.14, 0.012, ry + (rng() - 0.5) * 1.2, (rng() - 0.5) * 0.5, (rng() - 0.5) * 0.6);
  }
  for (const q of pts.slice(1)) { birch(b, q.x * 1.15, top, q.z * 1.15, 0.6, rng); birch(b, q.x * 1.1 + 0.25, top, q.z * 1.1 - 0.2, 0.5, rng); }
}

// Seilbahn: Talstation im Tal, eine hohe Stütze am Hang, Bergstation auf dem Gipfel, zwei Gondeln am Tragseil
function buildCableCar(b, pts, rng, ctx) {
  const a = pts[0], m = pts[1], e = pts[pts.length - 1];
  const ang = Math.atan2(e.z - a.z, e.x - a.x), ry = -ang, ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
  // Talstation: Betonsockel, Glasfront, flaches Dach
  const ay = footing(b, ctx, a.x, a.z, 0.5, 0.4, ry);
  b.add('box', '#b9b5ad', a.x, ay, a.z, 0.5, 0.16, 0.4, ry);
  b.add('box', '#b9d3e6', a.x, ay + 0.16, a.z, 0.46, 0.14, 0.36, ry);
  b.add('box', '#3c4148', a.x, ay + 0.3, a.z, 0.56, 0.035, 0.46, ry);
  for (let i = -2; i <= 2; i++) { const p = loc(a.x, a.z, ry, i * 0.09, 0.181); b.add('box', '#3c4148', p.x, ay + 0.16, p.z, 0.012, 0.14, 0.012, ry); }
  b.add('box', '#7a3328', loc(a.x, a.z, ry, -0.33, 0).x, ay, loc(a.x, a.z, ry, -0.33, 0).z, 0.16, 0.22, 0.3, ry);
  // Bergstation
  const ey = footing(b, ctx, e.x, e.z, 0.42, 0.36, ry);
  b.add('box', '#9b968d', e.x, ey, e.z, 0.42, 0.12, 0.36, ry);
  b.add('box', '#b9d3e6', e.x, ey + 0.12, e.z, 0.38, 0.13, 0.32, ry);
  b.add('box', '#3c4148', e.x, ey + 0.25, e.z, 0.48, 0.035, 0.42, ry);
  { const p = loc(e.x, e.z, ry, 0.12, -0.3); b.add('box', '#8a837a', p.x, gh(ctx, p.x, p.z), p.z, 0.24, 0.08, 0.16, ry); for (let i = 0; i < 3; i++) person(b, p.x + nx * (i - 1) * 0.06, gh(ctx, p.x, p.z) + 0.08, p.z + nz * (i - 1) * 0.06, rng, 0.5); }
  // Stütze am Hang, hoch genug über dem Gelände
  const s0 = { x: a.x + ux * 0.22, y: ay + 0.26, z: a.z + uz * 0.22 }, s1 = { x: e.x - ux * 0.2, y: ey + 0.22, z: e.z - uz * 0.2 };
  const gm = gh(ctx, m.x, m.z), line = (s0.y + s1.y) / 2;
  const py = pylon(b, ctx, m.x, m.z, Math.max(0.45, line - gm + 0.12), ry, '#7a7f86', 0.13);
  for (const s of [-1, 1]) {
    const o = (p) => ({ x: p.x + nx * s * 0.17, y: p.y, z: p.z + nz * s * 0.17 });
    const A0 = o(s0), M = o({ x: m.x, y: py, z: m.z }), E = o(s1);
    cable(b, A0, M, 0.04, 8, '#2a2c30', 0.014);
    cable(b, M, E, 0.04, 8, '#2a2c30', 0.014);
    // Gondel: Gehänge, Kabine mit Fensterband
    const [P1, P2, t] = s > 0 ? [A0, M, 0.55] : [M, E, 0.4];
    const c = cableAt(P1, P2, t, 0.04);
    rod(b, '#3a3d42', c.x, c.y - 0.18, c.z, c.x, c.y, c.z, 0.012);
    b.add('box', '#a8322a', c.x, c.y - 0.34, c.z, 0.17, 0.16, 0.14, ry);
    b.add('box', '#b9d3e6', c.x, c.y - 0.26, c.z, 0.175, 0.06, 0.145, ry);
    b.add('box', '#3c4148', c.x, c.y - 0.185, c.z, 0.14, 0.015, 0.11, ry);
  }
  // Wald im Tal und am unteren Hang
  for (let i = 0, k = 0; i < 20 && k < 70; k++) {
    const p = pts[Math.floor(rng() * pts.length)], [dx, dz] = inHex(rng, 0.8), x = p.x + dx, z = p.z + dz;
    if (Math.abs((x - a.x) * nx + (z - a.z) * nz) < 0.3 || Math.hypot(x - a.x, z - a.z) < 0.35 || Math.hypot(x - e.x, z - e.z) < 0.35) continue;
    const g = ctx.ground(x, z); if (g.e > 0.8 || g.s > 0.2) continue;
    pine(b, x, g.h, z, 0.42 + rng() * 0.3, rng, GREENS, g.e > 0.5 ? WHITE : null); i++;
  }
  boulders(b, ctx, rng, e.x, e.z, 0.7, 6, undefined, 0.2, [[e.x, e.z, 0.32]]);
  for (let i = 0; i < 3; i++) { const p = loc(a.x, a.z, ry, -0.1 + i * 0.1, 0.34); person(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.55); }
}

// Felszunge: schroffer Bergrücken, eine Felsplatte ragt waagrecht über einen tiefen Bergsee hinaus; Wanderer
function buildRockTongue(b, pts, rng, ctx) {
  const s = pts[0], m = mid(pts), lake = pts[pts.length - 1];
  // Bergsee im eingeebneten Kessel
  const ly = gh(ctx, lake.x, lake.z) + 0.012;
  b.add('cyl16', '#2b5a85', lake.x, ly - 0.03, lake.z, 0.98, 0.035, 0.86, rng() * 6);
  boulders(b, ctx, rng, lake.x, lake.z, 0.72, 9, undefined, 0.2, [[lake.x, lake.z, 0.5]]);
  // Zunge: vom Hang (am Kesselrand) waagrecht hinaus
  const dir = Math.atan2(lake.z - m.z, lake.x - m.x), ry = -dir, ux = Math.cos(dir), uz = Math.sin(dir);
  let best = { t: 0.35, h: -1 };
  for (const t of [0.2, 0.3, 0.4, 0.5]) { const h = gh(ctx, m.x + (lake.x - m.x) * t, m.z + (lake.z - m.z) * t); if (h > best.h) best = { t, h }; }
  const r0 = { x: m.x + (lake.x - m.x) * best.t, z: m.z + (lake.z - m.z) * best.t }, ty = best.h - 0.02;
  const len = 0.75;
  const c = { x: r0.x + ux * len / 2, z: r0.z + uz * len / 2 };
  b.add('boulder', '#7e858c', c.x, ty - 0.03, c.z, len, 0.09, 0.22, ry, 0, 0.03);
  b.add('box', '#868d94', c.x, ty - 0.02, c.z, len * 0.95, 0.06, 0.18, ry, 0, 0.04);
  for (let i = 0; i < 3; i++) { const p = { x: r0.x + ux * (0.1 + i * 0.12), z: r0.z + uz * (0.1 + i * 0.12) }; b.add('boulder', '#6f767d', p.x, ty - 0.1 - i * 0.04, p.z, 0.22 - i * 0.04, 0.16, 0.2, rng() * 6); }
  const tip = { x: r0.x + ux * (len - 0.08), z: r0.z + uz * (len - 0.08) };
  person(b, tip.x, ty + 0.025, tip.z, rng, 0.65, '#e07b39');
  // Wanderweg über den Rücken, Wanderer, Steinmännchen auf der höchsten Stelle
  const trail = tongueTrail(pts);
  let top = { x: s.x, z: s.z, h: -1 };
  for (let i = 0; i < 24; i++) { const p = pts[i % 2], [dx, dz] = inHex(rng, 0.6), h = gh(ctx, p.x + dx, p.z + dz); if (h > top.h) top = { x: p.x + dx, z: p.z + dz, h }; }
  cairn(b, top.x, top.h, top.z, 0.9);
  for (const f of [0.3, 0.65]) { const i = Math.floor(f * (trail.length - 1)), [x0, z0] = trail[i], [x1, z1] = trail[i + 1], x = (x0 + x1) / 2, z = (z0 + z1) / 2; person(b, x, gh(ctx, x, z), z, rng, 0.6); }
  boulders(b, ctx, rng, s.x, s.z, 0.7, 6, undefined, 0.24);
  boulders(b, ctx, rng, m.x, m.z, 0.6, 4, undefined, 0.22, [[r0.x, r0.z, 0.2]]);
}

// Feuerwachturm im Wald: hoher Holzturm mit Kanzel, Försterhütte, Brennholz, dichter Tannenwald
function buildFireTower(b, pts, rng) {
  const top = pts[0].top, H = 1.55, wb = 0.44, wt = 0.2;
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of legs) rod(b, '#6b4a33', sx * wb / 2, top, sz * wb / 2, sx * wt / 2, top + H, sz * wt / 2, 0.045, 'box');
  for (let k = 0; k < 5; k++) {
    const f1 = k / 5, f2 = (k + 1) / 5, y1 = top + H * f1, y2 = top + H * f2;
    const w1 = wb + (wt - wb) * f1, w2 = wb + (wt - wb) * f2;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = legs[i], [bx, bz] = legs[(i + 1) % 4];
      rod(b, '#7a5a3c', ax * w2 / 2, y2, az * w2 / 2, bx * w2 / 2, y2, bz * w2 / 2, 0.022, 'box');
      if (k < 4) rod(b, '#7a5a3c', ax * w1 / 2, y1, az * w1 / 2, bx * w2 / 2, y2, bz * w2 / 2, 0.016, 'box');
    }
  }
  // Leiter
  rod(b, '#8a6244', 0.0, top, wb / 2 + 0.1, 0.0, top + H, wt / 2 + 0.02, 0.05, 'box');
  // Kanzel
  const y = top + H;
  b.add('box', '#6b4a33', 0, y, 0, 0.38, 0.04, 0.38);
  b.add('box', '#9b2f24', 0, y + 0.04, 0, 0.32, 0.1, 0.32);
  b.add('box', '#b9d3e6', 0, y + 0.14, 0, 0.3, 0.1, 0.3);
  for (const [sx, sz] of legs) b.add('box', TRIM, sx * 0.155, y + 0.04, sz * 0.155, 0.025, 0.21, 0.025);
  b.add('cone4', '#3f444c', 0, y + 0.25, 0, 0.5, 0.2, 0.5, Math.PI / 4);
  b.add('cyl6', '#5a5f6a', 0, y + 0.43, 0, 0.012, 0.2, 0.012);
  b.add('box', '#d94a4a', 0.04, y + 0.57, 0, 0.08, 0.05, 0.01);
  // Försterhütte und Brennholz
  const h = pts[0], hp = { x: h.x * 0.85, z: h.z * 0.85 }, hry = -Math.atan2(h.z, h.x) + Math.PI / 2;
  nordHouse(b, hp.x, top, hp.z, 0.4, 0.3, 0.22, hry, '#9b2f24', '#6f8f45', rng);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) {
    const lx = 0.25 + (j + i * 0.5) * 0.05, y = top + 0.025 + i * 0.045;
    const q1 = loc(hp.x, hp.z, hry, lx, -0.12), q2 = loc(hp.x, hp.z, hry, lx, 0.12);
    rod(b, '#a07850', q1.x, y, q1.z, q2.x, y, q2.z, 0.05);
  }
  segment(b, hp.x * 0.5, hp.z * 0.5, hp.x * 0.85, hp.z * 0.85, top + 0.002, 0.1, 0.006, '#b3a385');
  // Wald
  for (const p of pts) for (const [x, z] of placeSpread(rng, 9, 0.24, 0.7)) {
    const X = p.x + x, Z = p.z + z;
    if (Math.hypot(X, Z) < 0.45 || Math.hypot(X - hp.x, Z - hp.z) < 0.38) continue;
    pine(b, X, top, Z, 0.55 + rng() * 0.45, rng, ['#2e7d6a', '#276b45', '#3a8f6e', '#1f5f45'], null);
  }
}

// Biberdamm am Waldbach: aufgestauter Teich mit Biberburg, Damm aus Ästen, angenagte Stümpfe, Biber
function buildBeaverDam(b, pts, rng) {
  const top = pts[0].top, a = pts[0], e = pts[pts.length - 1];
  const { ry, P, along } = lineAxis(pts);
  const ta = along(a), te = along(e);
  // Teich auf dem ersten Feld
  const pc = P(ta + 0.05);
  b.add('cyl8', '#3d79b0', pc.x, top + 0.006, pc.z, 1.5, 0.02, 1.25, ry);
  // Bach mäandert vom Damm bis zum Ende
  const td = ta + 0.75;
  let prev = null;
  for (let k = 0; k <= 12; k++) {
    const f = k / 12, t = td + (te + 0.9 - td) * f, q = P(t, Math.sin(f * Math.PI * 2.2) * 0.2);
    if (prev) segment(b, prev.x, prev.z, q.x, q.z, top + 0.004, 0.18 - f * 0.04, 0.015, '#3d79b0');
    prev = q;
  }
  // Damm quer zum Bach
  for (let i = 0; i < 12; i++) {
    const o1 = -0.38 + rng() * 0.15, o2 = 0.23 + rng() * 0.15, tt = td + (rng() - 0.5) * 0.1, y = top + 0.02 + (i % 4) * 0.035;
    const p1 = P(tt + (rng() - 0.5) * 0.06, o1), p2 = P(tt + (rng() - 0.5) * 0.06, o2);
    rod(b, pick(rng, ['#6b4a33', '#7a5a3c', '#5a3d28']), p1.x, y, p1.z, p2.x, y + (rng() - 0.5) * 0.04, p2.z, 0.035);
  }
  { const q = P(td); b.add('sphere', '#5b4a3a', q.x, top + 0.04, q.z, 0.2, 0.08, 0.7, ry); }
  // Biberburg im Teich
  const lp = P(ta - 0.25, -0.2);
  b.add('cone8', '#5b4a3a', lp.x, top, lp.z, 0.62, 0.3, 0.55);
  for (let i = 0; i < 12; i++) {
    const a1 = rng() * Math.PI * 2, r1 = 0.1 + rng() * 0.15;
    const x1 = lp.x + Math.cos(a1) * r1, z1 = lp.z + Math.sin(a1) * r1, y1 = top + 0.27 - r1 * 0.8;
    rod(b, pick(rng, ['#6b4a33', '#7a5a3c']), x1, y1, z1, x1 + Math.cos(a1) * 0.22, top + 0.02, z1 + Math.sin(a1) * 0.22, 0.025);
  }
  // Biber: einer am Ufer, einer schwimmt mit Bugwelle
  const beaver = (x, z, r) => {
    b.add('sphere', '#6e4a2f', x, top + 0.07, z, 0.13, 0.1, 0.18, r);
    const hd = loc(x, z, r, 0, 0.1);
    b.add('sphere', '#5e3b26', hd.x, top + 0.09, hd.z, 0.08, 0.07, 0.08, r);
    const tl = loc(x, z, r, 0, -0.14);
    b.add('box', '#3b2a1e', tl.x, top + 0.02, tl.z, 0.07, 0.015, 0.12, r);
  };
  beaver(P(td + 0.15, 0.4).x, P(td + 0.15, 0.4).z, ry + 1.2);
  const sw = P(ta + 0.2, 0.3);
  b.add('sphere', '#5e3b26', sw.x, top + 0.02, sw.z, 0.08, 0.05, 0.1, ry);
  for (let i = 1; i < 4; i++) { const w = P(ta + 0.2 + i * 0.07, 0.3 + i * 0.05 * (i % 2 ? 1 : -1)); b.add('box', '#e8f6ff', w.x, top + 0.012, w.z, 0.06 + i * 0.04, 0.004, 0.02, ry + (i % 2 ? 0.5 : -0.5)); }
  // angenagte Stümpfe und ein gefällter Stamm
  for (let i = 0; i < 4; i++) {
    const q = P(td + 0.2 + rng() * 0.9, (rng() < 0.5 ? -1 : 1) * (0.35 + rng() * 0.2));
    b.add('cyl6', '#efece4', q.x, top, q.z, 0.07, 0.08, 0.07);
    b.add('cone6', '#c9a77a', q.x, top + 0.08, q.z, 0.065, 0.06, 0.065);
  }
  { const q = P(td + 0.5, -0.45); rod(b, '#efece4', q.x, top + 0.035, q.z, q.x + 0.55, top + 0.035, q.z + 0.2, 0.06); }
  // Wald drumherum
  for (const p of pts.slice(1)) for (const [x, z] of placeSpread(rng, 7, 0.26, 0.72)) {
    const X = p.x + x, Z = p.z + z;
    const s = (along({ x: X, z: Z }));
    const o = X * -Math.sin(-ry) + Z * Math.cos(-ry);
    const oc = Math.sin(((s - td) / (te + 0.9 - td)) * Math.PI * 2.2) * 0.2;
    if (Math.abs(o - oc) < 0.3) continue;
    if (rng() < 0.3) birch(b, X, top, Z, 0.55 + rng() * 0.2, rng);
    else pine(b, X, top, Z, 0.55 + rng() * 0.4, rng, GREENS, null);
  }
  birch(b, P(ta - 0.2, 0.62).x, top, P(ta - 0.2, 0.62).z, 0.6, rng);
}

// Eisangeln auf dem zugefrorenen See: Eislöcher, bunte Fischerhütten, Angler auf Hockern, Tretschlitten
function buildIceFishing(b, pts, rng) {
  const top = pts[0].top;
  b.add('cyl8', '#dff1ff', 0, top + 0.004, 0, 2.7, 0.025, 2.5, rng() * 6);
  for (let i = 0; i < 6; i++) { const a = rng() * Math.PI * 2; b.add('cyl8', '#e8f6ff', Math.cos(a) * 0.6, top + 0.03, Math.sin(a) * 0.55, 0.5, 0.004, 0.05, rng() * 6); }
  const hcols = ['#d94a4a', '#3f6bd9', '#f2c14e', '#3f8a55'];
  pts.forEach((p, i) => {
    const x = p.x * 0.62, z = p.z * 0.62, r = -Math.atan2(p.z, p.x) + Math.PI / 2;
    b.add('box', hcols[i % hcols.length], x, top + 0.03, z, 0.28, 0.22, 0.24, r);
    b.add('roof', WHITE, x, top + 0.25, z, 0.32, 0.12, 0.28, r);
    const d = loc(x, z, r, 0, -0.125); b.add('box', '#3b3330', d.x, top + 0.03, d.z, 0.08, 0.14, 0.01, r);
    const c = loc(x, z, r, 0.08, 0.05); b.add('cyl6', '#5a5f6a', c.x, top + 0.3, c.z, 0.03, 0.09, 0.03);
    for (let k = 0; k < 2; k++) b.add('sphere', '#e6e9ee', c.x + k * 0.04, top + 0.44 + k * 0.09, c.z, 0.05 + k * 0.025);
  });
  // Angler zwischen den Hütten
  const angs = pts.map((p) => Math.atan2(p.z, p.x)).sort((u, v) => u - v);
  const spots = angs.map((u, i) => { const v = angs[(i + 1) % angs.length] + (i === angs.length - 1 ? Math.PI * 2 : 0); return (u + v) / 2; });
  spots.push(null);
  for (const a of spots) {
    const r = a == null ? 0 : 0.62, hx = a == null ? 0.05 : Math.cos(a) * r, hz = a == null ? -0.05 : Math.sin(a) * r;
    b.add('cyl8', '#f5faff', hx, top + 0.028, hz, 0.2, 0.012, 0.2);
    b.add('cyl8', '#1f3f5a', hx, top + 0.034, hz, 0.11, 0.006, 0.11);
    const fa = rng() * Math.PI * 2, px = hx + Math.cos(fa) * 0.17, pz = hz + Math.sin(fa) * 0.17;
    b.add('box', '#6b4a33', px, top + 0.03, pz, 0.08, 0.06, 0.08);
    person(b, px, top + 0.09, pz, rng, 0.75);
    rod(b, '#2f3136', px + (hx - px) * 0.25, top + 0.2, pz + (hz - pz) * 0.25, hx, top + 0.26, hz, 0.012);
    rod(b, '#c8d3dc', hx, top + 0.04, hz, hx, top + 0.26, hz, 0.004);
  }
  kicksled(b, 0.35, top + 0.03, 0.3, 0.7);
  for (const p of pts) for (let i = 0; i < 2; i++) { const [x, z] = inHex(rng, 0.25); pine(b, p.x * 1.3 + x, top, p.z * 1.3 + z, 0.45 + rng() * 0.2, rng); }
}

// Polar-Forschungsstation: Radarkuppeln, Stelzenbau, Funkmast mit Abspannseilen, Pistenraupe, Fahnen
function buildPolarStation(b, pts, rng) {
  const top = pts[0].top, s = pts[0], m = mid(pts), e = pts[pts.length - 1];
  const ry = -Math.atan2(e.z - s.z, e.x - s.x);
  // Stelzenbau
  for (const lx of [-0.36, 0, 0.36]) for (const lz of [-0.13, 0.13]) { const p = loc(m.x, m.z, ry, lx, lz); b.add('cyl6', '#5a5f6a', p.x, top, p.z, 0.04, 0.2, 0.04); }
  b.add('box', '#d94a4a', m.x, top + 0.2, m.z, 0.92, 0.28, 0.36, ry);
  b.add('box', '#f2f4f6', m.x, top + 0.32, m.z, 0.925, 0.04, 0.365, ry);
  b.add('box', '#5a5f6a', m.x, top + 0.48, m.z, 0.94, 0.03, 0.38, ry);
  for (let k = -3; k <= 3; k++) { const p = loc(m.x, m.z, ry, k * 0.12, 0.185); b.add('box', '#ffd45e', p.x, top + 0.36, p.z, 0.06, 0.06, 0.01, ry); }
  { const p1 = loc(m.x, m.z, ry, 0.78, 0), p2 = loc(m.x, m.z, ry, 0.47, 0); rod(b, '#5a5f6a', p1.x, top, p1.z, p2.x, top + 0.2, p2.z, 0.08, 'box'); }
  // Radarkuppeln
  b.add('cyl8', '#e6e9ee', s.x, top, s.z, 0.5, 0.28, 0.5);
  b.add('sphere', '#f7f8fa', s.x, top + 0.3, s.z, 0.58);
  { const q = loc(s.x, s.z, ry, -0.1, 0.55); b.add('cyl8', '#e6e9ee', q.x, top, q.z, 0.3, 0.16, 0.3); b.add('sphere', '#f7f8fa', q.x, top + 0.17, q.z, 0.34); }
  // Funkmast mit Abspannseilen
  const mx = e.x, mz = e.z, MH = 1.45;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; rod(b, '#d94a4a', mx + Math.cos(a) * 0.1, top, mz + Math.sin(a) * 0.1, mx + Math.cos(a) * 0.03, top + MH, mz + Math.sin(a) * 0.03, 0.025, 'box'); }
  for (let k = 1; k < 7; k++) { const y = top + (MH * k) / 7, w = 0.1 - (0.07 * k) / 7; b.add('cyl6', k % 2 ? '#f2f4f6' : '#d94a4a', mx, y, mz, w * 2, 0.05, w * 2); }
  b.add('sphere', '#ff9a2b', mx, top + MH + 0.03, mz, 0.06);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; rod(b, '#5a5f6a', mx, top + MH * 0.8, mz, mx + Math.cos(a) * 0.65, top, mz + Math.sin(a) * 0.65, 0.008); }
  // Pistenraupe und Fahnen
  const v = loc(m.x, m.z, ry, 0.1, -0.55), vr = ry + 0.4;
  for (const lz of [-0.09, 0.09]) { const q = loc(v.x, v.z, vr, 0, lz); b.add('box', '#2f3136', q.x, top, q.z, 0.34, 0.07, 0.06, vr); }
  b.add('box', '#e0954a', v.x, top + 0.06, v.z, 0.3, 0.1, 0.22, vr);
  { const q = loc(v.x, v.z, vr, -0.04, 0); b.add('box', '#e0954a', q.x, top + 0.16, q.z, 0.16, 0.1, 0.2, vr); b.add('box', '#b9d3e6', q.x, top + 0.18, q.z, 0.165, 0.05, 0.205, vr); }
  for (let i = 0; i < 3; i++) {
    const q = loc(s.x, s.z, ry, 0.45 + i * 0.13, -0.45);
    b.add('cyl6', '#c8d3dc', q.x, top, q.z, 0.015, 0.42, 0.015);
    b.add('box', pick(rng, ['#3f6bd9', '#d94a4a', '#f2c14e', '#3f8a55']), q.x + 0.05, top + 0.34, q.z, 0.1, 0.07, 0.008, ry);
  }
  // Spuren im Schnee
  segment(b, s.x, s.z, m.x, m.z, top + 0.003, 0.1, 0.004, '#cad9ea');
  segment(b, m.x, m.z, e.x, e.z, top + 0.003, 0.1, 0.004, '#cad9ea');
  person(b, e.x - 0.35, top, e.z + 0.25, rng, 0.8, '#e0954a');
}

// Bockwindmühle (wie auf Öland): Holzkasten auf Bock, Flügelkreuz, Steert
function postMill(b, x, y, z, ry, s, spin) {
  for (const [lx, lz] of [[-0.16, -0.16], [0.16, -0.16], [0.16, 0.16], [-0.16, 0.16]]) { const p = loc(x, z, ry, lx * s, lz * s); rod(b, '#6b4a33', p.x, y, p.z, x, y + 0.3 * s, z, 0.035 * s, 'box'); }
  b.add('box', '#5a3d28', x, y, z, 0.07 * s, 0.34 * s, 0.07 * s, ry);
  b.add('box', '#7a4b2a', x, y + 0.3 * s, z, 0.3 * s, 0.42 * s, 0.4 * s, ry);
  b.add('roof', '#5a3d28', x, y + 0.72 * s, z, 0.34 * s, 0.17 * s, 0.44 * s, ry);
  const d = loc(x, z, ry, 0, -0.205 * s); b.add('box', '#3b3330', d.x, y + 0.32 * s, d.z, 0.08 * s, 0.14 * s, 0.01 * s, ry);
  const h = loc(x, z, ry, 0, 0.23 * s), hy = y + 0.6 * s;
  b.add('sphere', '#3b3330', h.x, hy, h.z, 0.06 * s);
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    b.add('box', '#5a3d28', h.x, hy, h.z, 0.025 * s, 0.56 * s, 0.025 * s, ry, 0, a);
    const o = loc(h.x, h.z, ry, 0, 0.012 * s);
    b.add('box', '#e8e2d4', o.x, hy, o.z, 0.11 * s, 0.44 * s, 0.008 * s, ry, 0, a);
  }
  const tl = loc(x, z, ry, 0, -0.2 * s), tg = loc(x, z, ry, 0, -0.62 * s);
  rod(b, '#6b4a33', tg.x, y, tg.z, tl.x, y + 0.34 * s, tl.z, 0.03 * s, 'box');
  rod(b, '#6b4a33', tg.x, y + 0.02, tg.z, d.x, y + 0.32 * s, d.z, 0.06 * s, 'box');
}
function buildPostMills(b, pts, rng) {
  const top = pts[0].top;
  const { ry, P, along } = lineAxis(pts);
  pts.forEach((p, i) => { const q = P(along(p), 0.05); postMill(b, q.x, top, q.z, ry, 1.15 - (i % 2) * 0.12, 0.3 + i * 0.5); });
  // Steinmauer (Trockenmauer) entlang der Reihe
  const t0 = along(pts[0]) - 0.7, t1 = along(pts[pts.length - 1]) + 0.7;
  for (let t = t0; t < t1; t += 0.13) { const q = P(t, -0.8 + (rng() - 0.5) * 0.03); b.add('rock', pick(rng, ['#9aa1a9', '#8a9099', '#a7adb3']), q.x, top + 0.04, q.z, 0.16, 0.1, 0.13, rng() * 6); }
  // Feldweg, Schafe, Blumen
  { const s = P(t0, 0.55), f = P(t1, 0.55); segment(b, s.x, s.z, f.x, f.z, top + 0.002, 0.14, 0.006, ROAD); }
  for (let i = 0; i < 5; i++) { const q = P(t0 + 0.3 + rng() * (t1 - t0 - 0.6), i % 2 ? 0.72 : -0.5); sheep(b, q.x, top, q.z, rng() * 6, 0.9); }
  for (let i = 0; i < 24; i++) { const p = pick(rng, pts); const [x, z] = inHex(rng, 0.7); b.add('sphere', pick(rng, ['#f2d04a', '#ffffff', '#d46aa8', '#7d5aa6']), p.x + x, top + 0.03, p.z + z, 0.035); }
}

// Fjordpferde-Koppel: falbfarbene Pferde mit zweifarbiger Mähne, Zaun, Stall, Siloballen, Reiterin
function fjordHorse(b, x, y, z, ry, s) {
  const body = '#c9a26b', dark = '#3b3330', light = '#efe3c6';
  const P = (lx, lz) => loc(x, z, ry, lx * s, lz * s);
  let p = P(0, 0); b.add('box', body, p.x, y + 0.2 * s, p.z, 0.16 * s, 0.16 * s, 0.4 * s, ry);
  for (const [lx, lz] of [[-0.05, -0.15], [0.05, -0.15], [-0.05, 0.15], [0.05, 0.15]]) { p = P(lx, lz); b.add('box', body, p.x, y + 0.05 * s, p.z, 0.045 * s, 0.17 * s, 0.045 * s, ry); b.add('box', dark, p.x, y, p.z, 0.05 * s, 0.06 * s, 0.05 * s, ry); }
  const n1 = P(0, 0.15), n2 = P(0, 0.27);
  rod(b, body, n1.x, y + 0.3 * s, n1.z, n2.x, y + 0.48 * s, n2.z, 0.09 * s, 'box');
  const h2 = P(0, 0.38);
  rod(b, body, n2.x, y + 0.47 * s, n2.z, h2.x, y + 0.36 * s, h2.z, 0.075 * s, 'box');
  const m1 = P(0, 0.13), m2 = P(0, 0.26);
  rod(b, light, m1.x, y + 0.37 * s, m1.z, m2.x, y + 0.54 * s, m2.z, 0.04 * s, 'box');
  rod(b, dark, m1.x, y + 0.385 * s, m1.z, m2.x, y + 0.555 * s, m2.z, 0.015 * s, 'box');
  const t1 = P(0, -0.2), t2 = P(0, -0.25);
  rod(b, dark, t1.x, y + 0.34 * s, t1.z, t2.x, y + 0.12 * s, t2.z, 0.045 * s, 'box');
}
function buildHorsePaddock(b, pts, rng) {
  const top = pts[0].top;
  // Zaun entlang der Hülle aller Felder (mit Tor)
  const R = (a) => Math.max(...pts.map((p) => p.x * Math.cos(a) + p.z * Math.sin(a))) + 0.5;
  const n = 26, posts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = R(a); posts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  posts.forEach(([x, z], i) => {
    b.add('cyl6', '#6b4a33', x, top, z, 0.04, 0.22, 0.04);
    if (i === 3) return; // Tor
    const [x2, z2] = posts[(i + 1) % n];
    for (const y of [0.1, 0.19]) segment(b, x, z, x2, z2, top + y, 0.02, 0.025, '#e8e2d4');
  });
  // Stall
  const st = pts[0], sp = { x: st.x * 0.95, z: st.z * 0.95 }, sry = -Math.atan2(st.z, st.x) + Math.PI / 2;
  nordHouse(b, sp.x, top, sp.z, 0.62, 0.36, 0.26, sry, '#9b2f24', '#3f444c', rng);
  // Siloballen und Heuraufe
  for (let i = 0; i < 3; i++) {
    const q1 = loc(sp.x, sp.z, sry, -0.42 + i * 0.16, -0.32), q2 = loc(sp.x, sp.z, sry, -0.42 + i * 0.16, -0.46);
    rod(b, '#f2f4f6', q1.x, top + 0.075, q1.z, q2.x, top + 0.075, q2.z, 0.15, 'cyl8');
  }
  b.add('cyl8', '#cdb46a', 0, top, 0, 0.32, 0.14, 0.32);
  b.add('cyl8', '#6b4a33', 0, top + 0.12, 0, 0.36, 0.03, 0.36);
  // Pferde, Fohlen, Reiterin
  const spots = placeSpread(rng, 6, 0.55, 1.2).filter(([x, z]) => Math.hypot(x, z) > 0.35 && Math.hypot(x - sp.x, z - sp.z) > 0.55);
  spots.slice(0, 5).forEach(([x, z], i) => fjordHorse(b, x, top, z, rng() * 6, i === 4 ? 0.65 : 1.05));
  const rp = spots[5] || [0.5, -0.5];
  const rr = rng() * 6;
  fjordHorse(b, rp[0], top, rp[1], rr, 1.05);
  person(b, rp[0], top + 0.34, rp[1], rng, 0.75, '#2e5fa8');
  for (let i = 0; i < 20; i++) { const p = pick(rng, pts); const [x, z] = inHex(rng, 0.7); b.add('sphere', pick(rng, ['#f2d04a', '#ffffff', '#d46aa8']), p.x + x, top + 0.03, p.z + z, 0.03); }
}

// Formen der Baupläne
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const LINE4 = [[-1, 0], [0, 0], [1, 0], [2, 0]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });

// Linien, die Bauplatz (Gelände) und Modell gemeinsam brauchen
const SNOW_PAINT = { color: '#eef2f6', det: [0, 0, 0, 1] }, GRAVEL = { color: '#8a857c', det: [0, 0.35, 0, 0] };
function skiPistes([lo, , hi]) {
  const ang = Math.atan2(hi.z - lo.z, hi.x - lo.x), nx = -Math.sin(ang), nz = Math.cos(ang);
  return [-1, 1].map((s) => {
    const path = [];
    for (let i = 0; i <= 10; i++) {
      const t = 0.92 - i * 0.085, o = s * (0.36 + 0.16 * Math.sin(t * 9 + s));
      path.push([lo.x + (hi.x - lo.x) * t + nx * o, lo.z + (hi.z - lo.z) * t + nz * o]);
    }
    return path;
  });
}
function serpentine(from, to, n = 12, amp = 0.28) {
  const dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz), path = [];
  for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI * 3) * amp * (1 - t); path.push([from.x + dx * t - dz / L * w, from.z + dz * t + dx / L * w]); }
  return path;
}
const tongueTrail = (pts) => { const s = pts[0], m = mid(pts), l = pts[pts.length - 1]; return [[s.x, s.z], [(s.x + m.x) / 2 + 0.1, (s.z + m.z) / 2], [m.x, m.z], [m.x + (l.x - m.x) * 0.3, m.z + (l.z - m.z) * 0.3]]; };
const pathPads = (path, r, paint) => path.slice(1).map(([x, z], i) => ({ ax: path[i][0], az: path[i][1], bx: x, bz: z, r, fall: 0.05, flat: false, paint: paint.color, det: paint.det }));
const jumpLine = (pts) => { const a = pts[0], f = pts[pts.length - 1]; return [0.45, 1.0].map((t) => [a.x + (f.x - a.x) * t, a.z + (f.z - a.z) * t]); };

// Bauplätze im Gelände (lokal zum Mittelpunkt der Speziallandschaft): dort wird eingeebnet
const PADS = {
  skistation: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.42, rel: 0.7, fall: 0.4 }, ...skiPistes(pts).flatMap((p) => pathPads(p, 0.1, SNOW_PAINT))],
  skijump: (pts) => { const f = pts[pts.length - 1]; return [{ x: f.x, z: f.z, r: 0.36, rel: 0.65, fall: 0.4 }, ...pathPads(jumpLine(pts), 0.15, SNOW_PAINT)]; },
  observatory: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.34, e: 0.9, rel: 1.0, fall: 0.4 }, ...pathPads(serpentine(pts[1], pts[0]).slice(0, -1), 0.04, GRAVEL)],
  mine: ([m]) => [{ x: m.x, z: m.z, r: 0.46, rel: 0.75, fall: 0.35 }],
  cablecar: ([a]) => [{ x: a.x, z: a.z, r: 0.4, rel: 0.65, fall: 0.4 }],
  rocktongue: (pts) => { const l = pts[pts.length - 1]; return [{ x: l.x, z: l.z, r: 0.46, rel: 0.6, fall: 0.3 }, ...pathPads(tongueTrail(pts), 0.03, GRAVEL)]; },
};
const LANDMARKS = [
  L('orcabay', 'Orca-Fjord', TRI, 'water', buildOrcaBay),
  L('lighthouse', 'Leuchtturm-Insel', LINE3, 'water', buildLighthouseIsle),
  L('longships', 'Langschiff-Hafen', RHOMB, 'water', buildLongships),
  L('sauna', 'Sauna am See', BENT, 'water', buildSauna),
  L('castle', 'Renaissanceschloss', TRI, 'village', buildCastle),
  L('harbor', 'Bunter Hafen', RHOMB, 'village', buildHarbor),
  L('stavechurch', 'Stabkirche', LINE3, 'village', buildStaveChurch),
  L('station', 'Bahnhof', LINE4, 'village', buildStation),
  L('skistation', 'Skigebiet', LINE3, 'rock', buildSkiStation),
  L('skijump', 'Skisprungschanze', BENT, 'rock', buildSkiJump),
  L('observatory', 'Sternwarte', TRI, 'rock', buildObservatory),
  L('mine', 'Kupferbergwerk', RHOMB, 'rock', buildCopperMine),
  L('elkforest', 'Elchwald', TRI, 'forest', buildElkForest),
  L('sawmill', 'Sägewerk', LINE3, 'forest', buildSawmill),
  L('treehouses', 'Baumhotel', BENT, 'forest', buildTreehouses),
  L('reindeer', 'Rentierweide', RHOMB, 'forest', buildReindeerCamp),
  L('palace', 'Eishotel', TRI, 'snow', buildIcePalace),
  L('sledrace', 'Hundeschlitten-Rennen', LINE3, 'snow', buildSledRace),
  L('langlauf', 'Langlauf-Loipe', BENT, 'snow', buildLanglauf),
  L('aurora', 'Nordlicht-Camp', RHOMB, 'snow', buildAuroraCamp),
  L('midsummer', 'Mittsommerfest', TRI, 'meadow', buildMidsummer),
  L('stoneship', 'Schiffssetzung', LINE3, 'meadow', buildStoneShip),
  L('turffarm', 'Grasdach-Hof', BENT, 'meadow', buildTurfFarm),
  L('windfarm', 'Windpark', RHOMB, 'meadow', buildWindfarm),
  // zweite Reihe: je Feldart zwei weitere
  L('salmonfarm', 'Lachsfarm', TRI, 'water', buildSalmonFarm),
  L('fjordbridge', 'Fjordbrücke', LINE4, 'water', buildFjordBridge),
  L('wharf', 'Hanseviertel', LINE3, 'village', buildWharf),
  L('opera', 'Opernhaus am Wasser', TRI, 'village', buildOpera),
  L('cablecar', 'Seilbahn', LINE3, 'rock', buildCableCar),
  L('rocktongue', 'Felszunge', BENT, 'rock', buildRockTongue),
  L('firetower', 'Feuerwachturm', TRI, 'forest', buildFireTower),
  L('beaverdam', 'Biberdamm', LINE3, 'forest', buildBeaverDam),
  L('icefish', 'Eisangeln', TRI, 'snow', buildIceFishing),
  L('polarstation', 'Polarstation', BENT, 'snow', buildPolarStation),
  L('postmills', 'Bockwindmühlen', LINE3, 'meadow', buildPostMills),
  L('horses', 'Fjordpferde-Koppel', RHOMB, 'meadow', buildHorsePaddock),
];
for (const d of LANDMARKS) if (PADS[d.id]) d.pads = PADS[d.id];

// Rand einzigartiger Felder: passt sich der Landschaft der Nachbarn an
const RIM = (b) => ({
  rock: (x, y, z, rng, s) => b.add('boulder', pick(rng, ['#7e858c', '#8d939a', '#6f767d']), x, y + 0.03 * s, z, 0.2 * s, 0.13 * s, 0.17 * s, rng() * 6),
  forest: (x, y, z, rng, s) => pine(b, x, y, z, 0.5 * s, rng, GREENS, null),
  snow: (x, y, z, rng, s) => b.add('puff', '#eef2f6', x, y - 0.02, z, 0.26 * s, 0.07 * s, 0.22 * s, rng() * 6),
  meadow: (x, y, z, rng, s) => { b.add('sphere', pick(rng, ['#4f7a35', '#5c8a3c']), x, y + 0.05 * s, z, 0.14 * s, 0.1 * s, 0.14 * s); b.add('cone6', pick(rng, ['#8a5cc7', '#d46aa8', '#f2d04a']), x + 0.08, y, z + 0.05, 0.04, 0.14 * s, 0.04); },
  village: (x, y, z, rng, s) => { b.add('box', '#7a5a3c', x, y, z, 0.03, 0.1, 0.03); b.add('box', '#7a5a3c', x, y + 0.07, z, 0.2 * s, 0.02, 0.015, rng() * 3); },
  water: (x, y, z, rng, s, g) => { if (g.s < 0.5) for (let k = 0; k < 4; k++) b.add('cyl6', '#5d7a3e', x + (rng() - 0.5) * 0.08, y, z + (rng() - 0.5) * 0.08, 0.012, 0.14 * s, 0.012); },
});
const withRim = (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });

// ---------- Umgebung: schwebende Pollen und Samen im Sommerwind ----------
function moteTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const ctx = cv.getContext('2d');
  const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,250,235,.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function summerAir(scene, opts = {}) {
  const amount = opts.amount ?? 1;
  const tex = moteTexture();
  const layers = [
    { n: Math.round(140 * amount), W: 40, H: 1.6, size: 0.022, speed: [-0.03, 0.08], sway: 0.35, opacity: 0.6, color: '#fff4c8' },
    { n: Math.round(24 * amount), W: 26, H: 1.2, size: 0.032, speed: [-0.03, 0.06], sway: 0.5, opacity: 0.35, color: '#ffffff' },
  ].filter((l) => l.n > 0);
  const objs = layers.map((L) => {
    const pos = new Float32Array(L.n * 3), speed = new Float32Array(L.n);
    for (let i = 0; i < L.n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * L.W;
      pos[i * 3 + 1] = 0.3 + Math.random() * L.H;
      pos[i * 3 + 2] = (Math.random() - 0.5) * L.W;
      speed[i] = L.speed[0] + Math.random() * (L.speed[1] - L.speed[0]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size: L.size, map: tex, transparent: true, depthWrite: false, opacity: L.opacity, color: L.color });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { L, pos, speed, geo, mat, pts };
  });
  let t = 0;
  return {
    // spread: wie weit die Kamera weg ist (beim Rauszoomen wächst der Bereich mit)
    update(dt, center, spread = 1) {
      t += dt;
      for (const o of objs) {
        const { L, pos, speed } = o;
        for (let i = 0; i < L.n; i++) {
          pos[i * 3 + 1] += dt * speed[i];
          pos[i * 3] += (Math.sin(t * 0.5 + i) * 0.5 + 0.35) * dt * L.sway;
          pos[i * 3 + 2] += Math.cos(t * 0.4 + i * 1.3) * dt * L.sway * 0.6;
          if (pos[i * 3 + 1] > L.H + 0.5) pos[i * 3 + 1] = 0.3;
          if (pos[i * 3 + 1] < 0.3) pos[i * 3 + 1] = L.H;
          if (pos[i * 3] > L.W / 2) pos[i * 3] -= L.W;
          if (pos[i * 3 + 2] > L.W / 2) pos[i * 3 + 2] -= L.W; else if (pos[i * 3 + 2] < -L.W / 2) pos[i * 3 + 2] += L.W;
        }
        o.geo.attributes.position.needsUpdate = true;
        o.pts.position.set(center.x, 0, center.z);
        o.pts.scale.set(spread, 1, spread);
      }
    },
    dispose() { for (const o of objs) { scene.remove(o.pts); o.geo.dispose(); o.mat.dispose(); } tex.dispose(); },
  };
}

// ---------- weitere einzigartige Felder ----------

// Bootshaus (Naust) mit Steg
function uniqueBoathouse(b, rng, top) {
  b.add('cyl8', '#3d79b0', 0.2, top, 0.15, 0.8, 0.012, 0.7);
  b.add('box', '#9b2f24', -0.25, top, -0.2, 0.42, 0.34, 0.5, 0.5);
  b.add('roof', '#6f8f45', -0.25, top + 0.34, -0.2, 0.5, 0.26, 0.56, 0.5);
  { const p = loc(-0.25, -0.2, 0.5, 0, 0.255); b.add('box', '#3b3330', p.x, top, p.z, 0.26, 0.26, 0.01, 0.5); }
  segment(b, -0.05, 0.0, 0.35, 0.3, top + 0.03, 0.14, 0.03, '#8a6244');
  rowboat(b, rng, 0.25, top + 0.02, 0.05, 2.2, 0.9);
  birch(b, 0.45, top, -0.4, 0.6, rng);
}

// Fjellhütte im Schnee: Blockhaus mit Schneedach und Balkon, Rauch aus dem Kamin, Skier, Schlitten, Holzstapel
function uniqueSkiHut(b, rng, top, ctx) {
  const ry = -0.4;
  const y = chalet(b, ctx, 0, 0, 0.56, 0.4, 0.3, ry, { wall: '#7a3328', roof: '#3c4148', snow: true, balcony: true, y: top });
  { const p = loc(0, 0, ry, 0.56 * 0.28, -0.4 * 0.18); steam(b, p.x, y + 0.3 + 0.22 * 1.2, p.z, rng, 5, 0.7, '#dfe3e6'); }
  for (let i = 0; i < 3; i++) { const p = loc(0, 0, ry, -0.12 + i * 0.07, 0.29); b.add('box', pick(rng, ['#b3392f', '#2f5a9a', '#d2a23a']), p.x, top, p.z, 0.022, 0.34, 0.01, ry, 0, -0.18); }
  { const p = loc(0, 0, ry, 0.42, 0.2); kicksled(b, p.x, top, p.z, ry + 0.6); }
  for (let row = 0; row < 2; row++) for (let i = 0; i < 4 - row; i++) { const p = loc(0, 0, ry, -0.32 + (i + row * 0.5) * 0.07, -0.27); b.add('cyl16', '#8a5a3a', p.x, top + 0.035 + row * 0.06, p.z, 0.065, 0.22, 0.065, ry, 0, Math.PI / 2); }
  for (let i = 0; i < 5; i++) { const [x, z] = inHex(rng, 0.55); if (Math.hypot(x, z) > 0.4) b.add('puff', '#eef2f6', x, top - 0.02, z, 0.24, 0.07, 0.2, rng() * 6); }
  cairn(b, -0.42, top, 0.3, 0.8);
}

// Dalapferd: großes rotes Holzpferd mit Blumenmalerei
function uniqueDalaHorse(b, rng, top) {
  const red = '#c23b22', ry = 0.5;
  const P = (lx, lz) => loc(0, 0, ry, lx, lz);
  b.add('box', '#6b4a33', 0, top, 0, 0.66, 0.07, 0.3, ry);
  // Beine als zwei Blöcke (vorne/hinten), Körper, Hals, Kopf mit Maul, Schweif
  for (const lx of [-0.17, 0.17]) { const p = P(lx, 0); b.add('box', red, p.x, top + 0.07, p.z, 0.12, 0.2, 0.15, ry); }
  b.add('box', red, 0, top + 0.26, 0, 0.5, 0.2, 0.17, ry);
  { const p = P(0.2, 0); b.add('box', red, p.x, top + 0.36, p.z, 0.13, 0.26, 0.15, ry, 0, -0.3); }
  { const p = P(0.28, 0); b.add('box', red, p.x, top + 0.58, p.z, 0.2, 0.12, 0.13, ry, 0, 0.25); }
  { const p = P(0.21, 0); b.add('box', red, p.x, top + 0.66, p.z, 0.05, 0.07, 0.1, ry); }
  { const p = P(-0.27, 0); b.add('box', red, p.x, top + 0.26, p.z, 0.06, 0.18, 0.06, ry, 0, 0.45); }
  // Sattel und Blumenmuster
  b.add('box', '#2e5fa8', 0, top + 0.46, 0, 0.18, 0.02, 0.19, ry);
  for (const sz of [-1, 1]) { const p = P(0.3, sz * 0.068); b.add('box', '#f4f1ea', p.x, top + 0.6, p.z, 0.03, 0.03, 0.01, ry); }
  for (const sz of [-1, 1]) for (let i = 0; i < 3; i++) {
    const p = P(-0.14 + i * 0.12, sz * 0.088);
    b.add('box', i === 1 ? '#f2c14e' : '#f4f1ea', p.x, top + 0.31, p.z, 0.05, 0.05, 0.012, ry);
  }
  for (let i = 0; i < 10; i++) {
    const [x, z] = inHex(rng, 0.65);
    if (Math.hypot(x, z) < 0.38) continue;
    b.add('cone6', pick(rng, ['#8a5cc7', '#b06ad0', '#d46aa8']), x, top, z, 0.06, 0.2, 0.06);
  }
}

// ---------- Einzigartige Felder (Belohnungen) ----------

function forestRing(b, rng, top, n = 7, rad = 0.66) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.4;
    pine(b, Math.cos(a) * rad, top, Math.sin(a) * rad, 0.5 + rng() * 0.35, rng, ['#2e7d6a', '#3a8f6e', '#276b5a', '#2f7d4f'], null);
  }
}

function uniqueCabin(b, rng, top) {
  forestRing(b, rng, top, 8);
  const ry = -0.5;
  const wood = '#8b3a2e', beam = '#4a2a22', roof = '#93a8ad';
  b.add('box', wood, 0, top, 0, 0.62, 0.45, 0.5, ry);
  // Fachwerk vorne
  for (const lx of [-0.29, 0, 0.29]) { const p = loc(0, 0, ry, lx, 0.255); b.add('box', beam, p.x, top, p.z, 0.04, 0.45, 0.02, ry); }
  { const p = loc(0, 0, ry, 0, 0.255); b.add('box', beam, p.x, top + 0.2, p.z, 0.62, 0.04, 0.02, ry); }
  b.add('roof', roof, 0, top + 0.45, 0, 0.78, 0.62, 0.62, ry);
  { const p = loc(0, 0, ry, 0, 0.3); b.add('roof', '#a9bcc0', p.x, top + 0.45, p.z, 0.5, 0.42, 0.12, ry); }
  for (const lx of [-0.15, 0.15]) { const p = loc(0, 0, ry, lx, 0.256); b.add('box', '#ffd45e', p.x, top + 0.07, p.z, 0.1, 0.12, 0.015, ry); }
  { const p = loc(0, 0, ry, 0, 0.36); b.add('box', '#ffd45e', p.x, top + 0.58, p.z, 0.09, 0.11, 0.015, ry); }
  { const p = loc(0, 0, ry, 0.18, -0.1); b.add('box', '#5b4a4a', p.x, top + 0.7, p.z, 0.07, 0.3, 0.07, ry); }
  // Holzstapel
  for (let row = 0; row < 2; row++) for (let i = 0; i < 3 - row; i++) b.add('cyl8', '#b07a4a', -0.38 + (i + row * 0.5) * 0.1, top + 0.05 + row * 0.09, -0.32, 0.1, 0.32, 0.1, 0.5, 0, Math.PI / 2);
}

// Bergkapelle: weiß verputzte Kapelle auf Steinsockel, Glockenturm mit Schallöffnungen, Kreuze, Trockenmauer
function uniqueChapel(b, rng, top, ctx) {
  const ry = 0.6, W = '#e7e2d6', R = '#3d4249';
  b.add('box', '#77716a', 0.05, top - 0.01, 0.1, 0.4, 0.05, 0.6, ry);
  b.add('box', W, 0.05, top + 0.04, 0.1, 0.32, 0.28, 0.5, ry);
  for (const lz of [-0.12, 0.06]) for (const s of [-1, 1]) { const p = loc(0.05, 0.1, ry, s * 0.163, lz); b.add('arch', '#6e5a48', p.x, top + 0.12, p.z, 0.1, 0.14, 0.012, ry + Math.PI / 2); b.add('box', '#b9d3e6', p.x, top + 0.12, p.z, 0.05, 0.1, 0.008, ry + Math.PI / 2); }
  b.add('roof', '#4f4a45', 0.05, top + 0.305, 0.1, 0.42, 0.25, 0.58, ry);
  b.add('roof', R, 0.05, top + 0.32, 0.1, 0.4, 0.23, 0.56, ry);
  // Turm über dem Eingang
  const t = loc(0.05, 0.1, ry, 0, 0.3);
  b.add('box', W, t.x, top, t.z, 0.2, 0.6, 0.2, ry);
  for (const k of [0, 1, 2, 3]) { const p = loc(t.x, t.z, ry + k * Math.PI / 2, 0, 0.101); b.add('arch', '#55504a', p.x, top + 0.44, p.z, 0.1, 0.12, 0.01, ry + k * Math.PI / 2); b.add('box', '#1d1f23', p.x, top + 0.44, p.z, 0.05, 0.09, 0.008, ry + k * Math.PI / 2); }
  b.add('box', '#c9c3b6', t.x, top + 0.6, t.z, 0.23, 0.03, 0.23, ry);
  b.add('cone4', R, t.x, top + 0.63, t.z, 0.28, 0.36, 0.28, ry + Math.PI / 4);
  b.add('box', '#e8c25a', t.x, top + 0.99, t.z, 0.015, 0.13, 0.015, ry);
  b.add('box', '#e8c25a', t.x, top + 1.07, t.z, 0.07, 0.015, 0.015, ry);
  { const d = loc(0.05, 0.1, ry, 0, 0.401); b.add('arch', '#6e5a48', d.x, top, d.z, 0.12, 0.18, 0.02, ry); b.add('box', '#4c3326', d.x, top, d.z, 0.07, 0.15, 0.012, ry); }
  // kleiner Friedhof mit Holzkreuzen, Trockenmauer im Bogen
  for (let i = 0; i < 4; i++) { const p = loc(0.05, 0.1, ry, 0.3, -0.18 + i * 0.12); b.add('box', '#6b4a33', p.x, top, p.z, 0.012, 0.1, 0.012, ry); b.add('box', '#6b4a33', p.x, top + 0.065, p.z, 0.012, 0.012, 0.05, ry); }
  for (let i = 0; i < 12; i++) { const a = 1.2 + i * 0.32, x = Math.cos(a) * 0.52, z = Math.sin(a) * 0.48; b.add('boulder', pick(rng, ['#8a8580', '#7a756f', '#96918a']), x, gh(ctx, x, z) + 0.02, z, 0.1, 0.07, 0.08, i); }
  pine(b, 0.48, gh(ctx, 0.48, -0.28), -0.28, 0.5, rng, GREENS, null);
}

function uniqueTownHall(b, rng, top) {
  b.add('box', '#e8d9b0', 0, top, 0, 0.85, 0.42, 0.48);
  b.add('roof', '#5f9e8a', 0, top + 0.42, 0, 0.9, 0.28, 0.54, Math.PI / 2);
  for (let i = 0; i < 4; i++) b.add('box', '#ffd45e', -0.3 + i * 0.2, top + 0.15, 0.245, 0.08, 0.12, 0.015);
  b.add('box', '#e8d9b0', 0, top + 0.42, 0, 0.26, 0.55, 0.26);
  b.add('cyl8', '#ffffff', 0, top + 0.68, 0.135, 0.18, 0.02, 0.18, 0, Math.PI / 2);
  b.add('box', '#2b2f3a', 0, top + 0.68, 0.15, 0.01, 0.06, 0.01);
  b.add('cone4', '#5f9e8a', 0, top + 0.97, 0, 0.36, 0.38, 0.36, Math.PI / 4);
  b.add('cyl6', '#555', 0, top + 1.3, 0, 0.02, 0.25, 0.02);
  b.add('box', '#d94a4a', 0.06, top + 1.46, 0, 0.12, 0.08, 0.012);
  // Brunnen + Bäume
  b.add('cyl8', '#b8c4d2', 0, top, 0.52, 0.3, 0.07, 0.22);
  b.add('cyl8', '#8fd3ff', 0, top + 0.07, 0.52, 0.22, 0.01, 0.15);
  for (const x of [-0.55, 0.55]) birch(b, x, top, 0.3, 0.6, rng);
}

// Heiße Quelle: natürliches Becken im Fels mit milchig-türkisem Wasser, Sinterterrassen, Dampf, Holzsteg, Badende
function uniqueHotSpring(b, rng, top, ctx) {
  const POOL = '#6fd1c9';
  // Sinterterrassen (hell, gestuft) unterhalb des Beckens
  for (let k = 0; k < 3; k++) { const x = 0.22 + k * 0.07, z = 0.18 + k * 0.05; b.add('cyl16', '#d8cfbc', x, top - 0.01 - k * 0.012, z, 0.34 - k * 0.07, 0.03, 0.26 - k * 0.05, 0.4); b.add('cyl16', POOL, x, top + 0.012 - k * 0.012, z, 0.28 - k * 0.07, 0.008, 0.2 - k * 0.05, 0.4); }
  // Becken: Wasserfläche mit Rand aus Steinen
  b.add('cyl16', '#4d6a68', -0.04, top - 0.03, -0.02, 0.6, 0.03, 0.48, 0.3);
  b.add('cyl16', POOL, -0.04, top + 0.004, -0.02, 0.56, 0.012, 0.44, 0.3);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rng() * 0.15;
    const x = -0.04 + Math.cos(a) * 0.3, z = -0.02 + Math.sin(a) * 0.24;
    b.add('boulder', pick(rng, ['#7a7f86', '#8a8f95', '#6b7077', '#9a8f80']), x, top + 0.02, z, 0.1 + rng() * 0.06, 0.07 + rng() * 0.04, 0.09 + rng() * 0.05, rng() * 6);
  }
  // Badende (Köpfe und Schultern im Wasser)
  for (const [x, z] of [[-0.12, -0.06], [0.05, 0.06], [-0.02, -0.14]]) { b.add('sphere', '#e8bfa0', x, top + 0.04, z, 0.055); b.add('sphere', pick(rng, ['#3a2a20', '#8a6a3a', '#2a2520']), x, top + 0.065, z - 0.005, 0.045, 0.03, 0.05); }
  steam(b, -0.08, top, -0.02, rng, 4, 0.5);
  steam(b, 0.1, top, 0.05, rng, 3, 0.4);
  // Holzsteg mit Bank und Handtüchern, kleine Umkleide
  const ry = 0.3, dk = loc(0, 0, ry, -0.32, 0.3);
  b.add('box', '#7a5a3c', dk.x, top, dk.z, 0.3, 0.025, 0.16, ry);
  for (let i = 0; i < 5; i++) { const p = loc(dk.x, dk.z, ry, -0.12 + i * 0.06, 0); b.add('box', '#5e4330', p.x, top + 0.025, p.z, 0.008, 0.004, 0.16, ry); }
  { const p = loc(dk.x, dk.z, ry, 0, 0.05); b.add('box', '#6b4a33', p.x, top + 0.025, p.z, 0.2, 0.05, 0.04, ry); b.add('box', '#d9d4c8', p.x - 0.04, top + 0.078, p.z, 0.06, 0.012, 0.04, ry); b.add('box', '#b3392f', p.x + 0.05, top + 0.078, p.z, 0.06, 0.012, 0.04, ry); }
  chalet(b, ctx, 0.36, -0.32, 0.22, 0.18, 0.18, ry + 0.9, { wall: '#6b4a33', roof: '#3c4148', y: top });
}


export default {
  id: 'skandinavien',
  name: 'Skandinavien',
  blurb: 'Fjorde, Wälder, rote Holzhäuser',
  badge: ['#a5b4fc', '#4f46e5', '#312e81'],
  glyph: 'sun',
  ink: '#FFFFFF',
  background: '#86b6ea',
  frontierColor: '#ffffff',
  slotColor: '#fff6d8',
  frameColor: '#d8c7a6',
  defaultType: 'meadow',
  start: ['meadow', 'forest', 'village', 'meadow', 'water', 'rock', 'forest'],
  // Gelände: Wasser liegt tiefer, Berge wachsen als zusammenhängendes Relief (terrain.js)
  waterType: 'water',
  mountainType: 'rock',
  relief: { low: '#77895a', rock: '#868d94', dark: '#61676e', snow: '#eef3f8', wet: '#3b4642', flower: '#7f6aa6', lush: '#4f7f34' },
  // Gebirge passt sich den Nachbarn an: Schnee neben Eis und Schnee, Bergwiesen neben Wiese und Wald, nasser Fels am Wasser
  affinity: { snow: 'snow', meadow: 'green', forest: 'green', water: 'wet' },
  shore: '#bba985',
  // Alter Spielstand aus "Winterland": Speziallandschaften und Felder, die es nicht mehr gibt, werden ersetzt
  legacy: {
    id: 'winter',
    supers: { icebergs: 'longships', skating: 'sauna', city: 'harbor', market: 'stavechurch', snowmen: 'langlauf', snowfort: 'aurora' },
    uniques: { icefishing: 'boathouse', igloos: 'skihut' },
  },
  terrains: {
    meadow: { surface: 'grass', name: 'Wiese', glyph: 'flower', ink: '#FFFFFF', rough: 0.95, color: '#72984a', side: '#6e5a40', ui: '#6fa83a', weight: 22, deco: decoMeadow },
    forest: { surface: 'moss', name: 'Wald', glyph: 'pine', ink: '#ECFFF1', rough: 0.92, color: '#5d7d45', side: '#5a4a36', ui: '#2f7a48', weight: 22, deco: decoForest },
    village: { surface: 'dirt', name: 'Dorf', glyph: 'house', ink: '#FFF4EC', rough: 0.88, color: '#b5a886', side: '#8f7d5c', ui: '#b8452f', weight: 18, deco: decoVillage },
    water: { surface: 'sand', name: 'See', glyph: 'drop', ink: '#CDE8FF', rough: 0.1, color: '#3d79b0', side: '#2b5a85', ui: '#2e6aa0', height: 0.14, weight: 15, deco: decoWater },
    rock: { surface: 'rock', name: 'Berg', glyph: 'mountain', ink: '#F4F7FC', rough: 0.82, color: '#959ba0', side: '#71777d', ui: '#7d8794', weight: 12, deco: decoRock },
    snow: { surface: 'snow', name: 'Schnee', glyph: 'snowflake', ink: '#3E6FC0', rough: 0.92, color: '#e6edf4', side: '#b4c9e2', ui: '#e3effa', weight: 8, deco: decoSnow },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { meadow: 'Blumenwiese', rock: 'Gebirge', forest: 'Urwald', village: 'Stadt', water: 'Fjord', snow: 'Schneefeld' },
  uniqueBase: { color: '#86a65c', side: '#6e5a40' },
  uniques: [
    { id: 'cabin', name: 'Waldhütte', likes: 'forest', mult: 2, build: uniqueCabin },
    { id: 'boathouse', name: 'Bootshaus', likes: 'water', mult: 2, build: uniqueBoathouse },
    { id: 'chapel', name: 'Bergkapelle', likes: 'rock', mult: 2, build: uniqueChapel, pad: 0.52 },
    { id: 'townhall', name: 'Rathaus', likes: 'village', mult: 2, build: uniqueTownHall },
    { id: 'skihut', name: 'Fjellhütte', likes: 'snow', mult: 2, build: uniqueSkiHut, pad: 0.5 },
    { id: 'hotspring', name: 'Heiße Quelle', likes: 'rock', mult: 3, build: uniqueHotSpring, pad: 0.42, padFall: 0.36, rel: 0.75, paint: { r: 0.5, color: '#5f5b55', det: [0, 1, 0, 0] } },
    { id: 'dalahorse', name: 'Dalapferd', likes: 'meadow', mult: 2, build: uniqueDalaHorse },
  ].map(withRim),
  ambient: summerAir,
  // Himmel/Licht: heller Sommertag
  sky: { top: '#3f7fd0', mid: '#86b6ea', horizon: '#d9ebf7', fog: '#bcd6ee', sun: '#fff0d0', fill: '#a9c6f0', rim: '#fff4e0', clouds: '#ffffff' },
  // Oberfläche je Farbe: [Rauheit, Metall, Leuchten]
  surfaces: {
    // Fenster, Lichter, Feuer, Nordlicht: leuchten (Bloom)
    '#ffd45e': [0.5, 0, 1], '#fff3a0': [0.4, 0, 1.2], '#ffd86b': [0.5, 0, 0.9],
    '#ff9a2b': [0.5, 0, 1.1], '#ffe066': [0.4, 0, 1.3],
    '#1aa86b': [0.3, 0, 0.6], '#13955f': [0.3, 0, 0.6], '#1f8fa0': [0.3, 0, 0.6], '#7048c8': [0.3, 0, 0.6],
    // Wasser, Eis, Glas: glatt
    '#3d79b0': [0.1, 0, 0], '#2b5a85': [0.12, 0, 0], '#bfe6f7': [0.2, 0, 0], '#6fd1c9': [0.12, 0, 0], '#8fd3ff': [0.1, 0, 0],
    '#cdeeff': [0.18, 0, 0], '#bfe6ff': [0.2, 0, 0], '#e6f7ff': [0.25, 0, 0], '#e8f6ff': [0.25, 0, 0], '#dff1ff': [0.22, 0, 0],
    '#d4efff': [0.22, 0, 0], '#a8dcff': [0.2, 0, 0], '#8fcfff': [0.2, 0, 0], '#b9e3ff': [0.2, 0, 0], '#b9d3e6': [0.15, 0.2, 0],
    // Spiegel und Metall
    '#c8d3dc': [0.05, 1, 0], '#e8c25a': [0.3, 1, 0], '#5a5f6a': [0.4, 0.7, 0], '#33363d': [0.45, 0.6, 0], '#555': [0.4, 0.7, 0],
    '#2b2f3a': [0.5, 0.3, 0], '#b87333': [0.4, 0.6, 0], '#5f9e8a': [0.6, 0.2, 0],
    // Lack und Kunststoff (Boote, Schlitten, Windräder)
    '#d94a4a': [0.45, 0, 0], '#3f6bd9': [0.45, 0, 0], '#c94a3a': [0.5, 0, 0], '#f2f4f6': [0.35, 0, 0], '#f7f8fa': [0.35, 0, 0],
  },
  // Englische Namen (Sprache in den Einstellungen)
  en: {
    name: 'Scandinavia',
    blurb: 'Fjords, forests, red wooden houses',
    terrains: { meadow: 'Meadow', forest: 'Forest', village: 'Village', water: 'Lake', rock: 'Mountain', snow: 'Snow' },
    clusters: { meadow: 'Flower meadow', rock: 'Mountain range', forest: 'Wildwood', village: 'Town', water: 'Fjord', snow: 'Snowfield' },
    supers: {
      orcabay: 'Orca Fjord', lighthouse: 'Lighthouse Isle', longships: 'Longship Harbour', sauna: 'Lakeside Sauna',
      castle: 'Renaissance Castle', harbor: 'Colourful Harbour', stavechurch: 'Stave Church', station: 'Railway Station',
      skistation: 'Ski Resort', skijump: 'Ski Jump', observatory: 'Observatory', mine: 'Copper Mine',
      elkforest: 'Elk Forest', sawmill: 'Sawmill', treehouses: 'Tree Hotel', reindeer: 'Reindeer Pasture',
      palace: 'Ice Hotel', sledrace: 'Dog Sled Race', langlauf: 'Cross-Country Trail', aurora: 'Northern Lights Camp',
      midsummer: 'Midsummer Festival', stoneship: 'Stone Ship', turffarm: 'Turf-Roof Farm', windfarm: 'Wind Farm',
      salmonfarm: 'Salmon Farm', fjordbridge: 'Fjord Bridge', wharf: 'Hanseatic Wharf', opera: 'Waterfront Opera',
      cablecar: 'Cable Car', rocktongue: 'Rock Tongue', firetower: 'Fire Lookout', beaverdam: 'Beaver Dam',
      icefish: 'Ice Fishing', polarstation: 'Polar Station', postmills: 'Post Mills', horses: 'Fjord Horse Paddock',
    },
    uniques: { cabin: 'Forest Cabin', boathouse: 'Boathouse', chapel: 'Mountain Chapel', townhall: 'Town Hall', skihut: 'Mountain Hut', hotspring: 'Hot Spring', dalahorse: 'Dala Horse' },
  },
};
