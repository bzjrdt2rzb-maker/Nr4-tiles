// Land "Skandinavien": Feldarten, Dekoration, Speziallandschaften und einzigartige Felder.
// Sommer im Flachland, Schnee auf den Gipfeln und auf Schneefeldern. Kultur statt Klischees:
// Falunrote Häuser mit weißen Ecken, Grasdächer, Stabkirche, Sauna, Langschiffe, Mittsommer, Windräder.
import * as THREE from 'three';
import { pick, inHex, loc, segment, pine, mountain } from '../geo.js';
import { edgeAngle } from '../hex.js';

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
  b.add('cyl6', '#efece4', x, y, z, 0.06 * s, 0.55 * s, 0.06 * s);
  for (let i = 0; i < 3; i++) b.add('box', '#2f2c29', x, y + (0.1 + i * 0.14) * s, z, 0.065 * s, 0.02 * s, 0.03 * s, rng() * 6);
  const g = pick(rng, ['#8fbf4f', '#9ccc5a', '#7fb048']);
  b.add('sphere', g, x, y + 0.6 * s, z, 0.36 * s, 0.42 * s, 0.36 * s, rng() * 6);
  b.add('sphere', pick(rng, ['#8fbf4f', '#a7d36a']), x + 0.07 * s, y + 0.78 * s, z - 0.04 * s, 0.24 * s, 0.28 * s, 0.24 * s, rng() * 6);
}

function sheep(b, x, y, z, ry, s = 1) {
  const p = loc(x, z, ry, 0, 0.11 * s);
  b.add('sphere', '#f3f0e6', x, y + 0.11 * s, z, 0.17 * s, 0.13 * s, 0.24 * s, ry);
  b.add('box', '#3b3330', p.x, y + 0.1 * s, p.z, 0.07 * s, 0.08 * s, 0.08 * s, ry);
  for (const [lx, lz] of [[-0.05, -0.07], [0.05, -0.07], [-0.05, 0.06], [0.05, 0.06]]) {
    const l = loc(x, z, ry, lx * s, lz * s);
    b.add('cyl6', '#3b3330', l.x, y, l.z, 0.025 * s, 0.07 * s, 0.025 * s);
  }
}

function person(b, x, y, z, rng, s = 1, color) {
  b.add('cyl6', color || pick(rng, CLOTHES), x, y, z, 0.08 * s, 0.17 * s, 0.08 * s);
  b.add('sphere', SKIN, x, y + 0.22 * s, z, 0.075 * s);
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

// Skandinavisches Holzhaus: weiße Ecken, weiß gerahmte Fenster, Tür, Schornstein.
// floors > 1: mehrstöckiges Stadthaus (wächst mit der Größe des Dorfs)
function nordHouse(b, x, y, z, w, d, h, ry, body, roof, rng) {
  b.add('box', body, x, y, z, w, h, d, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const p = loc(x, z, ry, sx * w / 2, sz * d / 2);
    b.add('box', TRIM, p.x, y, p.z, 0.028, h, 0.028, ry);
  }
  b.add('roof', roof, x, y + h, z, w * 1.16, Math.min(0.3, w * 0.8), d * 1.12, ry);
  const floors = Math.max(1, Math.round(h / 0.19));
  for (let f = 0; f < floors; f++) {
    const yy = y + (h * (f + 0.55)) / floors - 0.04;
    for (const sx of [-0.26, 0.26]) {
      if (f === 0 && sx < 0 && floors > 0) continue;
      const p = loc(x, z, ry, sx * w, d / 2 + 0.005);
      b.add('box', TRIM, p.x, yy - 0.012, p.z, 0.085, 0.1, 0.012, ry);
      const g = loc(x, z, ry, sx * w, d / 2 + 0.011);
      b.add('box', rng() < 0.35 ? '#ffd45e' : '#b9d3e6', g.x, yy, g.z, 0.058, 0.074, 0.008, ry);
    }
    const s = loc(x, z, ry, w / 2 + 0.008, 0);
    b.add('box', rng() < 0.3 ? '#ffd45e' : '#b9d3e6', s.x, yy, s.z, 0.01, 0.07, 0.06, ry);
  }
  const door = loc(x, z, ry, -0.26 * w, d / 2 + 0.008);
  b.add('box', '#3b3330', door.x, y, door.z, 0.075, Math.min(0.13, h * 0.6), 0.012, ry);
  const c = loc(x, z, ry, w * 0.24, -d * 0.15);
  b.add('box', '#5b4a4a', c.x, y + h + 0.08, c.z, 0.05, 0.16, 0.05, ry);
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
    if (rng() < 0.22) { birch(b, x, top, z, (0.55 + rng() * 0.25) * g, rng); continue; }
    const s = (big ? 0.85 + rng() * 0.45 : dense ? 0.6 + rng() * 0.3 : 0.5 + rng() * 0.3) * g;
    pine(b, x, top, z, s, rng, greens, null);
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
  const pts = spreadIn(c, n, 0.3 + 0.06 * g, (x, z) => {
    const d = nearRoad(x, z);
    return d > rw / 2 + 0.15 && d < 0.5 && (c.level !== 6 || Math.hypot(x - 0.32, z - 0.22) > 0.42);
  });
  for (const [x, z] of pts) {
    const w = (0.24 + rng() * 0.08) * (1 + 0.3 * g);
    const h = (0.18 + rng() * 0.06) * (1 + 1.4 * g * (0.6 + rng() * 0.4));
    nordHouse(b, x, top, z, w, (0.22 + rng() * 0.06) * (1 + 0.2 * g), h, facing(x, z), pick(rng, HOUSE_COLORS), pick(rng, ROOFS), rng);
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
    if (g.e < 0.45 && rng() < 0.45) pine(b, x, g.h - 0.02, z, 0.32 + rng() * 0.15, rng, GREENS, null);
    else { const s = 0.1 + rng() * 0.1; b.add('rock', pick(rng, ['#8a9099', '#7d848c', '#9aa1a9']), x, g.h - 0.02, z, s, s * 0.8, s, rng() * 6); }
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

function buildSkiStation(b, pts, rng) {
  // pts: Linie aus drei Berg-Feldern – zwei große Gipfel, unten die Talstation
  const [lo, mid, hi] = pts;
  mountain(b, hi.x, hi.top, hi.z, 1.7, 2.0, rng() * 6, '#8e9bb0', '#f6faff');
  mountain(b, mid.x, mid.top, mid.z, 1.45, 1.4, rng() * 6, '#8e9bb0', '#f6faff');
  // Lift von der Talstation zum Gipfel
  const sx = lo.x, sz = lo.z, sy = lo.top + 0.45;
  const ex = hi.x - (hi.x - lo.x) * 0.12, ez = hi.z - (hi.z - lo.z) * 0.12, ey = hi.top + 1.75;
  const n = 5;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = sx + (ex - sx) * t, z = sz + (ez - sz) * t, y = sy + (ey - sy) * t;
    b.add('cyl6', '#5a5f6a', x + 0.08, lo.top, z - 0.08, 0.04, y - lo.top, 0.04);
  }
  const h = Math.hypot(ex - sx, ez - sz);
  const ry = -Math.atan2(ez - sz, ex - sx), rz = Math.atan2(ey - sy, h), L = Math.hypot(h, ey - sy);
  b.add('box', '#2b2f3a', (sx + ex) / 2 + 0.08, (sy + ey) / 2, (sz + ez) / 2 - 0.08, L, 0.015, 0.015, ry, 0, rz);
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    b.add('box', pick(rng, ['#d94a4a', '#3f6bd9', '#f2c14e']), sx + (ex - sx) * t + 0.08, sy + (ey - sy) * t - 0.12, sz + (ez - sz) * t - 0.08, 0.1, 0.08, 0.1, ry);
  }
  // Tal- und Bergstation
  b.add('box', '#8b5a3c', lo.x, lo.top, lo.z, 0.5, 0.4, 0.4, ry);
  b.add('roof', '#f5faff', lo.x, lo.top + 0.4, lo.z, 0.56, 0.25, 0.46, ry + Math.PI / 2);
  b.add('box', '#8b5a3c', ex, ey - 0.05, ez, 0.25, 0.18, 0.2, ry);
  // Skihütte und Skifahrer
  nordHouse(b, lo.x - 0.35, lo.top, lo.z + 0.35, 0.32, 0.28, 0.26, 0.4, '#9b2f24', '#6f8f45', rng);
  for (let i = 0; i < 5; i++) {
    const [x, z] = inHex(rng, 0.5);
    const p = lo;
    b.add('cyl6', pick(rng, ['#d94a4a', '#3f6bd9', '#f2c14e', '#7d5aa6']), p.x + x + 0.15, p.top, p.z + z, 0.06, 0.13, 0.06);
    b.add('sphere', '#f1c9a5', p.x + x + 0.15, p.top + 0.18, p.z + z, 0.06);
  }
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

function buildElkForest(b, pts, rng) {
  // Waldsee in der Mitte, Elche, große alte Tannen, Glühwürmchen
  b.add('cyl8', '#3d79b0', 0, pts[0].top, 0, 0.9, 0.02, 0.7);
  moose(b, -0.35, pts[0].top, 0.1, 0.8, 1.3);
  moose(b, 0.4, pts[0].top, -0.15, -2.2, 1.0);
  for (const p of pts) {
    const spots = placeSpread(rng, 6, 0.3, 0.62);
    for (const [x, z] of spots) {
      if (Math.hypot(p.x + x, p.z + z) < 0.7) continue;
      pine(b, p.x + x, p.top, p.z + z, 0.75 + rng() * 0.55, rng, ['#2e7d6a', '#276b45', '#3a8f6e', '#1f5f45'], null);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2;
    b.add('sphere', '#fff3a0', Math.cos(a) * 0.55, pts[0].top + 0.4 + rng() * 0.5, Math.sin(a) * 0.55, 0.05);
  }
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

function buildSkiJump(b, pts, rng) {
  const rock = pts[0], far = pts[pts.length - 1];
  mountain(b, rock.x, rock.top, rock.z, 1.6, 1.8, rng() * 6);
  for (const p of pts.slice(1, -1)) mountain(b, p.x * 1.0, p.top, p.z, 1.0, 0.9, rng() * 6);
  const dx = far.x - rock.x, dz = far.z - rock.z, L = Math.hypot(dx, dz);
  const ux = dx / L, uz = dz / L;
  const sx = rock.x + ux * 0.15, sz = rock.z + uz * 0.15, sy = rock.top + 1.6;
  const ex = far.x - ux * 0.1, ez = far.z - uz * 0.1, ey = far.top + 0.3;
  const h = Math.hypot(ex - sx, ez - sz);
  const ry = -Math.atan2(ez - sz, ex - sx), rz = Math.atan2(ey - sy, h), len = Math.hypot(h, ey - sy);
  b.add('box', '#e8eef8', (sx + ex) / 2, (sy + ey) / 2 - 0.03, (sz + ez) / 2, len, 0.06, 0.36, ry, 0, rz);
  b.add('box', '#d94a4a', (sx + ex) / 2, (sy + ey) / 2 + 0.03, (sz + ez) / 2, len, 0.04, 0.03, ry, 0, rz);
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    const x = sx + (ex - sx) * t, z = sz + (ez - sz) * t, y = sy + (ey - sy) * t;
    b.add('cyl6', '#8a6244', x, far.top, z, 0.06, Math.max(0.05, y - far.top - 0.02), 0.06);
  }
  const tw = { x: far.x - uz * 0.55, z: far.z + ux * 0.55 };
  b.add('box', '#8b5a3c', tw.x, far.top, tw.z, 0.3, 0.6, 0.3);
  b.add('box', '#eef0f6', tw.x, far.top + 0.6, tw.z, 0.38, 0.2, 0.38);
  for (const [i, c] of [[0, '#d94a4a'], [1, '#3f6bd9'], [2, '#f2c14e']]) {
    const fx = far.x + uz * 0.5 + ux * (0.1 + i * 0.2), fz = far.z - ux * 0.5 + uz * (0.1 + i * 0.2);
    b.add('cyl6', '#555', fx, far.top, fz, 0.025, 0.5, 0.025);
    b.add('box', c, fx + 0.07, far.top + 0.4, fz, 0.14, 0.09, 0.015);
  }
}

function buildObservatory(b, pts, rng) {
  const o = pts[0];
  for (const p of pts.slice(1)) mountain(b, p.x, p.top, p.z, 1.4, 1.5 + rng() * 0.5, rng() * 6);
  b.add('cone6', '#a6b2c4', o.x, o.top, o.z, 1.5, 0.6, 1.5);
  const t = o.top + 0.45;
  b.add('cyl8', '#eef0f6', o.x, t, o.z, 0.75, 0.45, 0.75);
  b.add('sphere', '#c9d3e0', o.x, t + 0.45, o.z, 0.75);
  b.add('box', '#2b2f3a', o.x, t + 0.65, o.z + 0.1, 0.12, 0.2, 0.33, 0, -0.6);
  b.add('cyl8', '#3b4370', o.x, t + 0.7, o.z + 0.2, 0.09, 0.45, 0.09, 0, 0.9);
  for (let i = 0; i < 4; i++) b.add('box', '#ffd45e', o.x + Math.cos(i * 1.6) * 0.38, t + 0.2, o.z + Math.sin(i * 1.6) * 0.38, 0.06, 0.1, 0.06, -i * 1.6);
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

// Kupferbergwerk (wie in Falun – daher kommt die Falunrote Farbe)
function buildCopperMine(b, pts, rng) {
  for (const p of pts.slice(1)) mountain(b, p.x, p.top, p.z, 1.3, 1.2 + rng() * 0.5, rng() * 6, '#8e969f', null);
  const m = pts[0];
  // Förderturm
  for (const [lx, lz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) b.add('box', '#7a2a20', m.x + lx * 0.7, m.top, m.z + lz * 0.7, 0.05, 1.0, 0.05, 0, lz * 0.5, -lx * 0.5);
  b.add('box', '#7a2a20', m.x, m.top + 0.95, m.z, 0.26, 0.08, 0.26);
  b.add('cyl8', '#3b3330', m.x, m.top + 1.12, m.z - 0.02, 0.32, 0.03, 0.32, 0, Math.PI / 2);
  b.add('box', '#9b2f24', m.x + 0.45, m.top, m.z + 0.2, 0.42, 0.3, 0.32, 0.3);
  b.add('roof', '#3f444c', m.x + 0.45, m.top + 0.3, m.z + 0.2, 0.48, 0.18, 0.36, 0.3);
  // Erzhalden in Kupferfarbe, Lore auf Schienen
  for (let i = 0; i < 3; i++) { const [x, z] = inHex(rng, 0.6); b.add('cone6', pick(rng, ['#b87333', '#9a5b2a', '#c9874a']), m.x + x, m.top, m.z + z, 0.3, 0.18, 0.3, rng() * 6); }
  segment(b, m.x - 0.05, m.z + 0.3, m.x - 0.05, m.z + 0.9, m.top + 0.01, 0.03, 0.03, '#5a5f6a');
  segment(b, m.x + 0.1, m.z + 0.3, m.x + 0.1, m.z + 0.9, m.top + 0.01, 0.03, 0.03, '#5a5f6a');
  b.add('box', '#5a5f6a', m.x + 0.025, m.top + 0.04, m.z + 0.65, 0.22, 0.14, 0.28);
  b.add('rock', '#b87333', m.x + 0.025, m.top + 0.18, m.z + 0.65, 0.18, 0.08, 0.22);
}

// Mittsommerfest: Mittsommerstange, Reigentanz, lange Tafel
function buildMidsummer(b, pts, rng) {
  const top = pts[0].top;
  b.add('cyl8', '#6b4a33', 0, top, 0, 0.07, 1.5, 0.07);
  b.add('cyl8', '#3f7d3a', 0, top + 0.3, 0, 0.11, 1.15, 0.11);
  b.add('box', '#3f7d3a', 0, top + 1.2, 0, 0.8, 0.07, 0.07);
  for (const sx of [-0.36, 0.36]) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.add('sphere', i % 2 ? '#3f7d3a' : pick(rng, ['#f2d04a', '#ffffff', '#d46aa8']), sx + Math.cos(a) * 0.13, top + 1.02 + Math.sin(a) * 0.13, 0, 0.05);
    }
  }
  for (let i = 0; i < 10; i++) b.add('sphere', pick(rng, ['#f2d04a', '#ffffff', '#d46aa8', '#8a5cc7']), Math.cos(i) * 0.1, top + 0.4 + i * 0.09, Math.sin(i) * 0.1, 0.045);
  // Reigen
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const x = Math.cos(a) * 0.62, z = Math.sin(a) * 0.62;
    person(b, x, top, z, rng, 1, pick(rng, ['#f4f1ea', '#2e5fa8', '#f2c14e', '#c0392b']));
    b.add('cyl8', '#5f9e4a', x, top + 0.27, z, 0.1, 0.025, 0.1);
  }
  // Tafel mit Erdbeeren
  const far = pts[pts.length - 1];
  const t = { x: far.x * 0.95, z: far.z * 0.95 };
  const ry = Math.atan2(far.x, far.z) + Math.PI / 2;
  b.add('box', '#f4f1ea', t.x, top + 0.14, t.z, 0.9, 0.04, 0.28, -ry);
  for (const sx of [-0.35, 0.35]) { const p = loc(t.x, t.z, -ry, sx, 0); b.add('box', '#6b4a33', p.x, top, p.z, 0.04, 0.14, 0.24, -ry); }
  for (let i = 0; i < 8; i++) { const p = loc(t.x, t.z, -ry, -0.38 + i * 0.11, (rng() - 0.5) * 0.12); b.add('sphere', i % 3 ? '#d23c3c' : '#f2d04a', p.x, top + 0.2, p.z, 0.045); }
  for (const p of pts) for (let i = 0; i < 6; i++) {
    const [x, z] = inHex(rng, 0.7);
    if (Math.hypot(p.x + x, p.z + z) < 0.8) continue;
    b.add('cone6', pick(rng, ['#8a5cc7', '#b06ad0', '#d46aa8']), p.x + x, top, p.z + z, 0.06, 0.2, 0.06);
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

// Hof mit Grasdächern, Stabbur (Speicher auf Stelzen), Heureutern und Schafen
function buildTurfFarm(b, pts, rng) {
  const logs = '#6b4a33', turf = '#6f8f45';
  const m = mid(pts), top = m.top;
  const house = (x, z, w, d, h, ry) => {
    b.add('box', logs, x, top, z, w, h, d, ry);
    b.add('roof', turf, x, top + h, z, w * 1.18, h * 0.8, d * 1.14, ry);
    for (let i = 0; i < 4; i++) { const p = loc(x, z, ry, (rng() - 0.5) * w * 0.8, (rng() - 0.5) * d * 0.4); b.add('sphere', pick(rng, ['#f2d04a', '#ffffff', '#d46aa8']), p.x, top + h + h * 0.55, p.z, 0.03); }
    const dp = loc(x, z, ry, 0, d / 2 + 0.006);
    b.add('box', '#3b3330', dp.x, top, dp.z, 0.08, 0.14, 0.01, ry);
    const wp = loc(x, z, ry, w * 0.25, d / 2 + 0.006);
    b.add('box', '#ffd45e', wp.x, top + 0.1, wp.z, 0.07, 0.06, 0.01, ry);
  };
  house(m.x, m.z, 0.6, 0.36, 0.26, 0.2);
  house(m.x + 0.1, m.z + 0.55, 0.4, 0.3, 0.22, 1.7);
  // Stabbur
  const s = pts[0];
  for (const [lx, lz] of [[-0.12, -0.1], [0.12, -0.1], [-0.12, 0.1], [0.12, 0.1]]) b.add('box', logs, s.x + lx, top, s.z + lz, 0.05, 0.14, 0.05);
  b.add('box', '#7a4b2a', s.x, top + 0.14, s.z, 0.34, 0.24, 0.28, 0.5);
  b.add('roof', turf, s.x, top + 0.38, s.z, 0.42, 0.18, 0.34, 0.5);
  const e = pts[pts.length - 1];
  hayRack(b, e.x - 0.2, top, e.z, 0.8, 0.6);
  hayRack(b, e.x + 0.15, top, e.z + 0.3, 0.8, 0.5);
  for (let i = 0; i < 5; i++) { const p = pick(rng, pts); const [x, z] = inHex(rng, 0.55); if (Math.hypot(x, z) > 0.3) sheep(b, p.x + x, top, p.z + z, rng() * 6); }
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

// Formen der Baupläne
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const LINE4 = [[-1, 0], [0, 0], [1, 0], [2, 0]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });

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
];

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

// Fjellhütte des Wandervereins: rot, Grasdach unter Schnee, Ski an der Wand
function uniqueSkiHut(b, rng, top) {
  for (let i = 0; i < 4; i++) { const [x, z] = inHex(rng, 0.62); b.add('rock', '#f4f9ff', x, top, z, 0.22, 0.12, 0.2, rng() * 6); }
  const ry = -0.4;
  b.add('box', '#9b2f24', 0, top, 0, 0.6, 0.36, 0.44, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(0, 0, ry, sx * 0.3, sz * 0.22); b.add('box', TRIM, p.x, top, p.z, 0.03, 0.36, 0.03, ry); }
  b.add('roof', WHITE, 0, top + 0.36, 0, 0.7, 0.3, 0.52, ry);
  for (const lx of [-0.15, 0.15]) { const p = loc(0, 0, ry, lx, 0.226); b.add('box', '#ffd45e', p.x, top + 0.12, p.z, 0.09, 0.09, 0.01, ry); }
  for (let i = 0; i < 3; i++) { const p = loc(0, 0, ry, 0.36 + i * 0.05, 0.1); b.add('box', pick(rng, ['#c0392b', '#2e5fa8', '#f2c14e']), p.x, top, p.z, 0.025, 0.4, 0.012, ry, 0, -0.2); }
  cairn(b, -0.45, top, 0.35);
  pine(b, 0.45, top, -0.4, 0.5, rng);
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

function uniqueChapel(b, rng, top) {
  mountain(b, -0.3, top, -0.35, 0.7, 0.8, 0.4);
  const ry = 0.6;
  b.add('box', '#f2efe8', 0.1, top, 0.15, 0.34, 0.3, 0.52, ry);
  b.add('roof', '#c9493f', 0.1, top + 0.3, 0.15, 0.42, 0.22, 0.58, ry);
  const t = loc(0.1, 0.15, ry, 0, 0.3);
  b.add('box', '#f2efe8', t.x, top, t.z, 0.2, 0.62, 0.2, ry);
  b.add('cone4', '#c9493f', t.x, top + 0.62, t.z, 0.3, 0.34, 0.3, ry + Math.PI / 4);
  b.add('box', '#e8c25a', t.x, top + 0.98, t.z, 0.02, 0.12, 0.02, ry);
  b.add('box', '#e8c25a', t.x, top + 1.03, t.z, 0.08, 0.02, 0.02, ry);
  const d = loc(0.1, 0.15, ry, 0, 0.41);
  b.add('box', '#5a4636', d.x, top, d.z, 0.08, 0.14, 0.015, ry);
  for (let i = 0; i < 4; i++) b.add('rock', '#aab4c4', 0.35 + i * 0.05, top, 0.45 - i * 0.12, 0.1, 0.04, 0.1, i);
  pine(b, 0.5, top, -0.15, 0.5, rng, GREENS, null);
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

function uniqueHotSpring(b, rng, top) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    b.add('rock', pick(rng, ['#8e9bb0', '#9aa6b8', '#7d8aa0']), Math.cos(a) * 0.42, top, Math.sin(a) * 0.36, 0.2, 0.16, 0.2, i);
  }
  b.add('cyl8', '#6fd1c9', 0, top, 0, 0.78, 0.03, 0.66);
  for (let i = 0; i < 4; i++) b.add('sphere', '#ffffff', -0.1 + i * 0.08, top + 0.2 + i * 0.13, 0.03 * i, 0.12 - i * 0.015);
  mountain(b, 0.4, top, -0.45, 0.5, 0.55, 0.2);
  b.add('box', '#8b5a3c', -0.45, top, 0.4, 0.26, 0.22, 0.22, 0.6);
  b.add('roof', '#6f8f45', -0.45, top + 0.22, 0.4, 0.32, 0.14, 0.26, 0.6);
}


export default {
  id: 'skandinavien',
  name: 'Skandinavien',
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
  relief: { low: '#8a9b6c', rock: '#8f979f', dark: '#6c737b', snow: '#f4f8fb' },
  shore: '#c9b991',
  // Alter Spielstand aus "Winterland": Speziallandschaften und Felder, die es nicht mehr gibt, werden ersetzt
  legacy: {
    id: 'winter',
    supers: { icebergs: 'longships', skating: 'sauna', city: 'harbor', market: 'stavechurch', snowmen: 'langlauf', snowfort: 'aurora' },
    uniques: { icefishing: 'boathouse', igloos: 'skihut' },
  },
  terrains: {
    meadow: { surface: 'grass', name: 'Wiese', glyph: 'flower', ink: '#FFFFFF', rough: 0.95, color: '#9cc46a', side: '#6e5a40', ui: '#6fa83a', weight: 22, deco: decoMeadow },
    forest: { surface: 'moss', name: 'Wald', glyph: 'pine', ink: '#ECFFF1', rough: 0.92, color: '#6d9a57', side: '#5a4a36', ui: '#2f7a48', weight: 22, deco: decoForest },
    village: { surface: 'dirt', name: 'Dorf', glyph: 'house', ink: '#FFF4EC', rough: 0.88, color: '#d6cba8', side: '#8f7d5c', ui: '#b8452f', weight: 18, deco: decoVillage },
    water: { surface: 'sand', name: 'See', glyph: 'drop', ink: '#CDE8FF', rough: 0.1, color: '#3d79b0', side: '#2b5a85', ui: '#2e6aa0', height: 0.14, weight: 15, deco: decoWater },
    rock: { surface: 'rock', name: 'Berg', glyph: 'mountain', ink: '#F4F7FC', rough: 0.82, color: '#a3a9ae', side: '#71777d', ui: '#7d8794', weight: 12, deco: decoRock },
    snow: { surface: 'snow', name: 'Schnee', glyph: 'snowflake', ink: '#3E6FC0', rough: 0.92, color: '#eef4fb', side: '#b4c9e2', ui: '#e3effa', weight: 8, deco: decoSnow },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { meadow: 'Blumenwiese', rock: 'Gebirge', forest: 'Urwald', village: 'Stadt', water: 'Fjord', snow: 'Schneefeld' },
  uniqueBase: { color: '#b9d48f', side: '#6e5a40' },
  uniques: [
    { id: 'cabin', name: 'Waldhütte', likes: 'forest', mult: 2, build: uniqueCabin },
    { id: 'boathouse', name: 'Bootshaus', likes: 'water', mult: 2, build: uniqueBoathouse },
    { id: 'chapel', name: 'Bergkapelle', likes: 'rock', mult: 2, build: uniqueChapel },
    { id: 'townhall', name: 'Rathaus', likes: 'village', mult: 2, build: uniqueTownHall },
    { id: 'skihut', name: 'Fjellhütte', likes: 'snow', mult: 2, build: uniqueSkiHut },
    { id: 'hotspring', name: 'Heiße Quelle', likes: 'rock', mult: 3, build: uniqueHotSpring },
    { id: 'dalahorse', name: 'Dalapferd', likes: 'meadow', mult: 2, build: uniqueDalaHorse },
  ],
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
    terrains: { meadow: 'Meadow', forest: 'Forest', village: 'Village', water: 'Lake', rock: 'Mountain', snow: 'Snow' },
    clusters: { meadow: 'Flower meadow', rock: 'Mountain range', forest: 'Wildwood', village: 'Town', water: 'Fjord', snow: 'Snowfield' },
    supers: {
      orcabay: 'Orca Fjord', lighthouse: 'Lighthouse Isle', longships: 'Longship Harbour', sauna: 'Lakeside Sauna',
      castle: 'Renaissance Castle', harbor: 'Colourful Harbour', stavechurch: 'Stave Church', station: 'Railway Station',
      skistation: 'Ski Resort', skijump: 'Ski Jump', observatory: 'Observatory', mine: 'Copper Mine',
      elkforest: 'Elk Forest', sawmill: 'Sawmill', treehouses: 'Tree Hotel', reindeer: 'Reindeer Pasture',
      palace: 'Ice Hotel', sledrace: 'Dog Sled Race', langlauf: 'Cross-Country Trail', aurora: 'Northern Lights Camp',
      midsummer: 'Midsummer Festival', stoneship: 'Stone Ship', turffarm: 'Turf-Roof Farm', windfarm: 'Wind Farm',
    },
    uniques: { cabin: 'Forest Cabin', boathouse: 'Boathouse', chapel: 'Mountain Chapel', townhall: 'Town Hall', skihut: 'Mountain Hut', hotspring: 'Hot Spring', dalahorse: 'Dala Horse' },
  },
};
