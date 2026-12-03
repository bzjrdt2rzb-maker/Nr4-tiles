// Land "Winterland": Feldarten, Dekoration, Speziallandschaften und einzigartige Felder
import * as THREE from 'three';
import { pick, inHex, loc, segment, pine, roundTree, house, mountain } from '../geo.js';

const WHITE = '#f5faff';
const HOUSE_COLORS = ['#d65a5a', '#e0954a', '#3e4a6b', '#eef0f6', '#b5525a', '#7d5aa6', '#e7c15a'];

// ---------- Deko pro Terrain ----------
// c = { rng, top, pt(), frac, level }
//   pt():  Zufallspunkt im Bereich dieser Feldart (bei halben Feldern nur in der eigenen Hälfte)
//   frac:  Anteil des Feldes (1 = ganzes Feld, 0.5 = halbes Feld)
//   level: wie viele Nachbarn mit passender Kante anliegen (0–6, nur bei reinen Feldern)

function snowLumps(b, rng, top, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = inHex(rng, 0.62);
    const s = 0.1 + rng() * 0.14;
    b.add('rock', rng() < 0.5 ? '#f4f9ff' : '#dbe7f4', x, top + s * 0.2, z, s, s * 0.7, s, rng() * 6);
  }
}

function snowman(b, x, top, z, ry, s = 1) {
  b.add('sphere', '#fbfdff', x, top + 0.1 * s, z, 0.22 * s);
  b.add('sphere', '#fbfdff', x, top + 0.26 * s, z, 0.16 * s);
  b.add('sphere', '#fbfdff', x, top + 0.38 * s, z, 0.11 * s);
  b.add('cyl8', '#2b2f3a', x, top + 0.43 * s, z, 0.13 * s, 0.015 * s, 0.13 * s);
  b.add('cyl8', '#2b2f3a', x, top + 0.44 * s, z, 0.08 * s, 0.08 * s, 0.08 * s);
  const n = loc(x, z, ry, 0, 0.05 * s);
  b.add('cone6', '#f08a2b', n.x, top + 0.38 * s, n.z, 0.03 * s, 0.1 * s, 0.03 * s, ry, Math.PI / 2);
  b.add('box', '#d94a4a', x, top + 0.32 * s, z, 0.13 * s, 0.03 * s, 0.13 * s, ry);
}

// Punkte mit Mindestabstand im eigenen Bereich
function spreadIn(c, n, minD) {
  const pts = [];
  let tries = 0;
  while (pts.length < n && tries++ < 120) {
    const [x, z] = c.pt();
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > minD)) pts.push([x, z]);
  }
  return pts;
}
// alte Variante (für Speziallandschaften)
function placeSpread(rng, n, minD, rad) {
  const pts = [];
  let tries = 0;
  while (pts.length < n && tries++ < 80) {
    const [x, z] = inHex(rng, rad);
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > minD)) pts.push([x, z]);
  }
  return pts;
}
const count = (c, base) => Math.max(1, Math.round(base * c.frac));

function decoSnow(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 2 + rng() * 3); i++) {
    const [x, z] = c.pt();
    const s = 0.1 + rng() * 0.14;
    b.add('rock', rng() < 0.5 ? '#f4f9ff' : '#dbe7f4', x, top + s * 0.2, z, s, s * 0.7, s, rng() * 6);
  }
  if (c.level === 6) {
    // Schneefeld: große Schneewehen und Schneemann-Familie
    for (let i = 0; i < 3; i++) { const [x, z] = c.pt(); b.add('sphere', '#f7fbff', x, top, z, 0.5, 0.25, 0.35, rng() * 6); }
    const v = rng();
    if (v < 0.25) {
      snowman(b, 0.1, top, 0.05, rng() * 6, 1.4);
      snowman(b, -0.25, top, -0.2, rng() * 6, 0.8);
    } else if (v < 0.5) {
      // zugefrorener Teich
      b.add('cyl8', '#bfe6f7', 0, top, 0, 0.95, 0.02, 0.7, rng() * 6);
      b.add('cyl8', '#e3f5fd', 0.12, top + 0.01, -0.05, 0.4, 0.015, 0.25, rng() * 6);
    } else if (v < 0.75) {
      // Eiskristalle
      for (let i = 0; i < 4; i++) { const [x, z] = c.pt(); const h = 0.25 + rng() * 0.35; b.add('cone4', rng() < 0.5 ? '#cdeeff' : '#a9dcf5', x, top, z, 0.12, h, 0.12, rng() * 6, (rng() - 0.5) * 0.4, (rng() - 0.5) * 0.4); }
    } else {
      // große Schneewehe mit Fußspuren
      b.add('sphere', '#f3f8ff', 0, top, 0, 0.9, 0.4, 0.6, rng() * 6);
      for (let i = 0; i < 5; i++) b.add('box', '#d3e2f2', -0.4 + i * 0.16, top + 0.005, 0.35 + (i % 2) * 0.06, 0.05, 0.01, 0.08);
    }
    return;
  }
  if (c.frac < 0.5) return;
  const r = rng();
  const [x, z] = c.pt();
  if (r < 0.1) snowman(b, x, top, z, rng() * 6);
  else if (r < 0.4) pine(b, x, top, z, 0.45 + rng() * 0.2, rng);
  else if (r < 0.52) {
    const ry = rng() * 6;
    b.add('box', '#c94a3a', x, top + 0.04, z, 0.12, 0.05, 0.26, ry);
    b.add('box', '#e8c25a', x, top + 0.01, z, 0.14, 0.02, 0.3, ry);
  }
}

function decoForest(b, c) {
  const { rng, top } = c;
  const big = c.level === 6, dense = c.level >= 3;
  const n = big ? 7 : count(c, dense ? 9 : 7 + rng() * 2);
  const greens = big ? ['#1f5f45', '#276b45', '#2e7d6a', '#245c3d'] : undefined;
  for (const [x, z] of spreadIn(c, n, big ? 0.36 : 0.25)) {
    const s = big ? 0.85 + rng() * 0.45 : dense ? 0.6 + rng() * 0.3 : 0.5 + rng() * 0.3;
    pine(b, x, top, z, s, rng, greens);
  }
}

function decoVillage(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    // Stadtkern: Kirche + größere Häuser rundherum
    b.add('box', '#eef0f6', 0, top, 0, 0.32, 0.4, 0.5, 0.5);
    b.add('roof', '#c9493f', 0, top + 0.4, 0, 0.38, 0.25, 0.56, 0.5);
    const t = loc(0, 0, 0.5, 0, 0.3);
    b.add('box', '#eef0f6', t.x, top, t.z, 0.2, 0.85, 0.2, 0.5);
    b.add('cone4', '#c9493f', t.x, top + 0.85, t.z, 0.28, 0.4, 0.28, 0.5 + Math.PI / 4);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.6;
      house(b, Math.cos(a) * 0.6, top, Math.sin(a) * 0.6, 0.28, 0.26, 0.36, -a + Math.PI / 2, pick(rng, HOUSE_COLORS));
    }
    return;
  }
  const n = count(c, 3 + rng() * 1.5);
  for (const [x, z] of spreadIn(c, n, 0.34)) {
    const ry = Math.floor(rng() * 6) * (Math.PI / 3) + (rng() - 0.5) * 0.3;
    const h = (0.2 + rng() * 0.1) * (c.level >= 4 && rng() < 0.6 ? 1.6 : 1);
    house(b, x, top, z, 0.26 + rng() * 0.1, 0.24 + rng() * 0.08, h, ry, pick(rng, HOUSE_COLORS));
  }
  if (c.frac >= 0.5 && rng() < 0.4) { const [x, z] = c.pt(); pine(b, x, top, z, 0.4, rng); }
}

function decoWater(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    // offenes Meer: Eisberg oder Walflosse
    if (rng() < 0.5) {
      const [x, z] = c.pt();
      b.add('cone5', '#e6f6ff', x, top - 0.05, z, 0.6, 0.7, 0.5, rng() * 6);
      b.add('cone5', '#bfe6ff', x + 0.15, top - 0.05, z + 0.1, 0.4, 0.45, 0.35, rng() * 6);
    } else {
      const [x, z] = c.pt();
      const ry = rng() * 6;
      b.add('box', '#1b2130', x, top - 0.02, z, 0.06, 0.25, 0.08, ry, 0, 0.3);
      const t = loc(x, z, ry, 0.1, 0);
      b.add('box', '#1b2130', t.x, top + 0.2, t.z, 0.3, 0.04, 0.1, ry, 0, 0.3);
    }
    return;
  }
  if (c.level < 3 && rng() < 0.45 * c.frac + 0.1) {
    const [x, z] = c.pt();
    const w = 0.2 + rng() * 0.25;
    b.add('cyl8', '#eef6ff', x, top - 0.02, z, w, 0.05, w * (0.7 + rng() * 0.3), rng() * 6);
  }
  if (c.frac >= 0.5 && rng() < 0.15) {
    const [x, z] = c.pt();
    const ry = rng() * 6;
    b.add('box', '#c94a3a', x, top - 0.02, z, 0.14, 0.07, 0.34, ry);
    const k = loc(x, z, ry, 0, -0.04);
    b.add('box', '#f5f5f5', k.x, top + 0.05, k.z, 0.1, 0.07, 0.12, ry);
  }
}

function decoRock(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    // Gebirgskern: großer Gipfel mit Nebengipfeln
    mountain(b, 0, top, 0, 1.6, 2.3, rng() * 6);
    mountain(b, 0.45, top, 0.3, 0.9, 1.2, rng() * 6);
    mountain(b, -0.4, top, 0.35, 0.8, 1.0, rng() * 6);
    return;
  }
  const big = c.level >= 3;
  const n = c.frac >= 0.8 ? (big ? 1 : 1 + Math.floor(rng() * 2)) : 1;
  const pts = n === 1 ? [c.frac >= 0.8 ? [0, 0] : c.pt()] : spreadIn(c, n, 0.45);
  for (const [x, z] of pts) {
    const w = (big ? 1.25 : n === 1 ? 0.95 : 0.7) * (c.frac < 0.8 ? 0.75 : 1) + rng() * 0.2;
    mountain(b, x, top, z, w, w * (big ? 1.3 : 0.9 + rng() * 0.4), rng() * 6);
  }
  for (let i = 0; i < count(c, 2); i++) {
    const [x, z] = c.pt();
    const s = 0.12 + rng() * 0.1;
    b.add('rock', '#9aa6b8', x, top + s * 0.25, z, s, s * 0.8, s, rng() * 6);
  }
}

// Deko auf einer gemeinsamen Kante zweier Felder gleicher Art (verbindet Gruppen)
// x, z: Kantenmitte, ang: Richtung zum Nachbarfeld (quer zur Kante)
const edgeDeco = {
  rock(b, rng, x, z, ang, top, big) {
    mountain(b, x, top, z, big ? 1.0 : 0.75, (big ? 1.4 : 0.9) + rng() * 0.3, rng() * 6);
  },
  forest(b, rng, x, z, ang, top, big) {
    for (const t of [-0.3, 0.3]) pine(b, x + Math.cos(ang + Math.PI / 2) * t, top, z + Math.sin(ang + Math.PI / 2) * t, (big ? 0.75 : 0.55) + rng() * 0.25, rng);
  },
  village(b, rng, x, z, ang, top) {
    b.add('box', '#b9a98a', x, top, z, 0.6, 0.012, 0.14, -ang);
    if (rng() < 0.6) house(b, x + Math.cos(ang + Math.PI / 2) * 0.3, top, z + Math.sin(ang + Math.PI / 2) * 0.3, 0.22, 0.2, 0.2, -ang, pick(rng, HOUSE_COLORS));
  },
  snow(b, rng, x, z, ang, top) {
    if (rng() < 0.5) b.add('rock', '#f4f9ff', x, top, z, 0.2, 0.12, 0.2, rng() * 6);
  },
};

// ---------- Super-Landschaften (Bauplan aus einer Feldart) ----------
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
  // Eisschollen mit Robben
  for (const p of pts) {
    if (rng() < 0.7) {
      const [x, z] = inHex(rng, 0.45);
      const w = 0.35 + rng() * 0.2;
      b.add('cyl8', '#eef6ff', p.x + x, p.top - 0.02, p.z + z, w, 0.06, w * 0.8, rng() * 6);
      b.add('sphere', '#8c96a6', p.x + x, p.top + 0.06, p.z + z, 0.16, 0.1, 0.1, rng() * 6);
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
  for (const p of pts) tower(b, p.x, p.top, p.z, '#d9a54a', rng);
  // Bergfried im Innenhof
  const top = pts[0].top;
  b.add('box', stone, 0, top, 0, 0.7, 1.5, 0.7, 0.3);
  b.add('cone4', '#4f6fd0', 0, top + 1.5, 0, 1.0, 0.8, 1.0, 0.3 + Math.PI / 4);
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
    house(b, h.x, p.top, h.z, 0.26, 0.24, 0.22, ry, pick(rng, HOUSE_COLORS));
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
  house(b, lo.x - 0.35, lo.top, lo.z + 0.35, 0.32, 0.28, 0.26, 0.4, '#b5525a');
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
  // gefrorener Teich in der Mitte, Elche, große alte Tannen
  b.add('cyl8', '#bfe6ff', 0, pts[0].top, 0, 0.9, 0.02, 0.7);
  moose(b, -0.35, pts[0].top, 0.1, 0.8, 1.3);
  moose(b, 0.4, pts[0].top, -0.15, -2.2, 1.0);
  for (const p of pts) {
    const spots = placeSpread(rng, 6, 0.3, 0.62);
    for (const [x, z] of spots) {
      if (Math.hypot(p.x + x, p.z + z) < 0.7) continue;
      pine(b, p.x + x, p.top, p.z + z, 0.75 + rng() * 0.55, rng, ['#2e7d6a', '#276b45', '#3a8f6e', '#1f5f45']);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2;
    b.add('sphere', '#fff3a0', Math.cos(a) * 0.55, pts[0].top + 0.4 + rng() * 0.5, Math.sin(a) * 0.55, 0.05);
  }
}


// ---------- weitere Speziallandschaften ----------
const mid = (pts) => pts[Math.floor(pts.length / 2)];

function boat(b, rng, x, y, z, ry) {
  b.add('box', pick(rng, ['#c94a3a', '#3f6bd9', '#e0954a']), x, y - 0.02, z, 0.2, 0.09, 0.45, ry);
  const c = loc(x, z, ry, 0, -0.06);
  b.add('box', '#f5f5f5', c.x, y + 0.07, c.z, 0.14, 0.1, 0.16, ry);
}

function buildLighthouseIsle(b, pts, rng) {
  const v = mid(pts);
  b.add('rock', '#9aa6b8', v.x, v.top - 0.1, v.z, 1.3, 0.55, 1.2);
  b.add('cyl8', '#eef6ff', v.x, v.top + 0.05, v.z, 0.9, 0.12, 0.85);
  for (let i = 0; i < 5; i++) {
    const w = 0.5 - i * 0.04;
    b.add('cyl8', i % 2 ? '#ffffff' : '#e04848', v.x, v.top + 0.15 + i * 0.3, v.z, w, 0.3, w);
  }
  const top = v.top + 0.15 + 5 * 0.3;
  b.add('cyl8', '#33363d', v.x, top, v.z, 0.48, 0.05, 0.48);
  b.add('cyl8', '#fff3a0', v.x, top + 0.05, v.z, 0.28, 0.24, 0.28);
  b.add('cone8', '#e04848', v.x, top + 0.29, v.z, 0.38, 0.28, 0.38);
  house(b, v.x - 0.32, v.top + 0.15, v.z + 0.22, 0.3, 0.26, 0.22, 0.5, '#eef0f6');
  for (const p of pts) {
    if (p === v) continue;
    segment(b, v.x + (p.x - v.x) * 0.3, v.z + (p.z - v.z) * 0.3, v.x + (p.x - v.x) * 0.65, v.z + (p.z - v.z) * 0.65, p.top + 0.06, 0.24, 0.05, '#8a6244');
    boat(b, rng, p.x + 0.15, p.top, p.z + 0.2, rng() * 6);
  }
}

function buildIcebergs(b, pts, rng) {
  const ice = ['#e6f6ff', '#cdeeff', '#bfe6ff', '#f5fbff'];
  for (const p of pts) {
    const ry = rng() * 6;
    b.add('cone5', pick(rng, ice), p.x, p.top - 0.1, p.z, 1.0, 1.1 + rng() * 0.8, 0.8, ry);
    b.add('cone5', pick(rng, ice), p.x + 0.35, p.top - 0.1, p.z - 0.2, 0.55, 0.7, 0.5, ry + 1);
    b.add('rock', '#dff3ff', p.x - 0.3, p.top, p.z + 0.3, 0.45, 0.25, 0.4, ry);
  }
  // Eisbär auf einer Scholle
  const p = pts[pts.length - 1];
  b.add('cyl8', '#f5fbff', p.x - 0.2, p.top - 0.02, p.z + 0.35, 0.6, 0.06, 0.45);
  b.add('sphere', '#fbf6ea', p.x - 0.2, p.top + 0.13, p.z + 0.35, 0.34, 0.2, 0.2);
  b.add('sphere', '#fbf6ea', p.x - 0.02, p.top + 0.18, p.z + 0.35, 0.14);
  b.add('sphere', '#1b2130', p.x + 0.06, p.top + 0.18, p.z + 0.35, 0.03);
  for (const [dx, dz] of [[-0.3, -0.05], [-0.1, -0.05], [-0.3, 0.05], [-0.1, 0.05]]) b.add('cyl6', '#fbf6ea', p.x + dx, p.top + 0.02, p.z + 0.35 + dz, 0.05, 0.08, 0.05);
}

function buildSkatingLake(b, pts, rng) {
  for (const p of pts) b.add('cyl6', '#cfeeff', p.x, p.top, p.z, 1.9, 0.04, 1.9, Math.PI / 6);
  const cols = ['#d94a4a', '#3f6bd9', '#7d5aa6', '#f2c14e', '#3a9460'];
  for (let i = 0; i < 9; i++) {
    const p = pick(rng, pts);
    const [x, z] = inHex(rng, 0.55);
    b.add('cyl6', pick(rng, cols), p.x + x, p.top + 0.04, p.z + z, 0.08, 0.17, 0.08);
    b.add('sphere', '#f1c9a5', p.x + x, p.top + 0.26, p.z + z, 0.08);
    b.add('cyl8', pick(rng, cols), p.x + x, p.top + 0.29, p.z + z, 0.08, 0.05, 0.08);
  }
  // Laternen + Hütte
  for (const p of pts) {
    b.add('cyl6', '#33363d', p.x + 0.55, p.top, p.z, 0.03, 0.6, 0.03);
    b.add('sphere', '#fff3a0', p.x + 0.55, p.top + 0.62, p.z, 0.1);
  }
  const m = mid(pts);
  b.add('box', '#8b5a3c', m.x - 0.45, m.top, m.z - 0.3, 0.35, 0.28, 0.28);
  b.add('roof', '#f5faff', m.x - 0.45, m.top + 0.28, m.z - 0.3, 0.42, 0.18, 0.34);
}

function buildCity(b, pts, rng) {
  const cols = ['#f08a4b', '#3b4370', '#d9544f', '#f2c14e', '#5a6fb0', '#8a5aa6'];
  for (const p of pts) {
    for (const [sx, sz] of [[-0.28, -0.2], [0.28, -0.18], [0, 0.3]]) {
      const w = 0.34 + rng() * 0.14, h = 0.9 + rng() * 1.6;
      const x = p.x + sx, z = p.z + sz, c = pick(rng, cols);
      b.add('box', c, x, p.top, z, w, h, w);
      for (let y = 0.2; y < h - 0.12; y += 0.24) b.add('box', '#ffd86b', x, p.top + y, z, w + 0.02, 0.06, w + 0.02);
      b.add('box', '#f5faff', x, p.top + h, z, w * 0.9, 0.05, w * 0.9);
      if (rng() < 0.5) b.add('box', '#666', x, p.top + h, z, 0.08, 0.2, 0.08);
    }
  }
}

function buildMarket(b, pts, rng) {
  const t = mid(pts);
  b.add('cyl6', '#6b4a33', t.x, t.top, t.z, 0.18, 0.3, 0.18);
  let y = t.top + 0.2;
  for (const [w, h] of [[1.2, 0.8], [0.95, 0.7], [0.7, 0.6], [0.45, 0.5]]) {
    b.add('cone8', '#2e7d4f', t.x, y, t.z, w, h, w, rng() * 3);
    for (let i = 0; i < 5; i++) {
      const a = rng() * Math.PI * 2, rr = w * 0.42;
      b.add('sphere', pick(rng, ['#e04848', '#f2c14e', '#3f6bd9', '#ffffff']), t.x + Math.cos(a) * rr, y + h * 0.18, t.z + Math.sin(a) * rr, 0.08);
    }
    y += h * 0.55;
  }
  b.add('rock', '#ffd84a', t.x, y + 0.35, t.z, 0.24);
  for (const v of pts) {
    if (v === t) continue;
    for (const [sx, sz] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.3], [0.3, 0.3]]) {
      const x = v.x + sx, z = v.z + sz, ry = Math.atan2(-sx, -sz);
      b.add('box', '#8b5a3c', x, v.top, z, 0.32, 0.24, 0.26, ry);
      b.add('roof', pick(rng, ['#d94a4a', '#3f8a55', '#f5faff']), x, v.top + 0.24, z, 0.4, 0.16, 0.32, ry + Math.PI / 2);
      const f = loc(x, z, ry, 0, 0.135);
      b.add('box', '#ffd45e', f.x, v.top + 0.12, f.z, 0.22, 0.04, 0.02, ry);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      b.add('sphere', '#fff3a0', v.x + Math.cos(a) * 0.62, v.top + 0.05, v.z + Math.sin(a) * 0.62, 0.06);
    }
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
  for (const pp of pts) house(b, pp.x - nx * 0.6, pp.top, pp.z - nz * 0.6, 0.26, 0.24, 0.24, ry, pick(rng, HOUSE_COLORS));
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

function buildMine(b, pts, rng) {
  for (const p of pts) mountain(b, p.x, p.top, p.z, 1.3, 1.3 + rng() * 0.6, rng() * 6);
  const m = pts[0];
  // Stolleneingang, Schienen, Lore, Kristalle
  b.add('box', '#6b4a33', m.x + 0.1, m.top, m.z + 0.5, 0.42, 0.42, 0.1);
  b.add('box', '#1b2130', m.x + 0.1, m.top, m.z + 0.56, 0.3, 0.32, 0.02);
  segment(b, m.x + 0.02, m.z + 0.55, m.x + 0.02, m.z + 1.3, m.top + 0.01, 0.03, 0.03, '#5a5f6a');
  segment(b, m.x + 0.18, m.z + 0.55, m.x + 0.18, m.z + 1.3, m.top + 0.01, 0.03, 0.03, '#5a5f6a');
  b.add('box', '#7a7f8a', m.x + 0.1, m.top + 0.04, m.z + 0.95, 0.24, 0.16, 0.3);
  b.add('rock', '#b98a3c', m.x + 0.1, m.top + 0.2, m.z + 0.95, 0.2, 0.1, 0.24);
  for (let i = 0; i < 10; i++) {
    const p = pick(rng, pts);
    const [x, z] = inHex(rng, 0.7);
    const h = 0.15 + rng() * 0.25;
    b.add('cone6', pick(rng, ['#9b7bff', '#7fd6ff', '#ff8fd0']), p.x + x, p.top, p.z + z, h * 0.4, h, h * 0.4, rng() * 6, (rng() - 0.5) * 0.6);
  }
}

function buildSawmill(b, pts, rng) {
  const m = mid(pts);
  for (const p of pts) {
    if (p === m) continue;
    for (const [x, z] of [[-0.35, -0.25], [0.3, -0.3], [-0.25, 0.35], [0.38, 0.25], [0, 0]]) pine(b, p.x + x, p.top, p.z + z, 0.55 + rng() * 0.35, rng);
  }
  b.add('box', '#8b5a3c', m.x - 0.1, m.top, m.z, 0.9, 0.5, 0.55, 0.2);
  b.add('roof', WHITE, m.x - 0.1, m.top + 0.5, m.z, 1.0, 0.35, 0.62, 0.2 + Math.PI / 2);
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
    b.add('cone6', WHITE, p.x, p.top + 1.95, p.z, 0.3, 0.3, 0.3);
    const ry = rng() * 6;
    b.add('cyl8', '#8b5a3c', p.x, p.top + 0.62, p.z, 0.8, 0.05, 0.8);
    const h = loc(p.x, p.z, ry, 0.15, 0.1);
    b.add('box', pick(rng, ['#b5525a', '#e0954a', '#7d5aa6']), h.x, p.top + 0.67, h.z, 0.3, 0.24, 0.26, ry);
    b.add('roof', WHITE, h.x, p.top + 0.91, h.z, 0.36, 0.16, 0.3, ry);
    tops.push(p);
    for (let i = 0; i < 4; i++) {
      const [x, z] = inHex(rng, 0.65);
      if (Math.hypot(x, z) > 0.45) pine(b, p.x + x, p.top, p.z + z, 0.5 + rng() * 0.2, rng);
    }
  }
  for (let i = 0; i + 1 < tops.length; i++) segment(b, tops[i].x, tops[i].z, tops[i + 1].x, tops[i + 1].z, tops[i].top + 0.62, 0.1, 0.03, '#a8744a');
}

function buildReindeerFarm(b, pts, rng) {
  // Zaun um die Weide, Stall, Rentiere
  const ring = 1.15;
  for (let i = 0; i < 12; i++) {
    const a1 = (i / 12) * Math.PI * 2, a2 = ((i + 1) / 12) * Math.PI * 2;
    segment(b, Math.cos(a1) * ring, Math.sin(a1) * ring, Math.cos(a2) * ring, Math.sin(a2) * ring, pts[0].top + 0.12, 0.03, 0.04, '#8b5a3c');
    b.add('cyl6', '#6b4a33', Math.cos(a1) * ring, pts[0].top, Math.sin(a1) * ring, 0.05, 0.22, 0.05);
  }
  for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2, r = rng() * 0.8;
    moose(b, Math.cos(a) * r, pts[0].top, Math.sin(a) * r, rng() * 6, 0.85);
  }
  const s = pts[pts.length - 1];
  b.add('box', '#a33b32', s.x + 0.15, s.top, s.z + 0.2, 0.6, 0.4, 0.45, 0.4);
  b.add('roof', WHITE, s.x + 0.15, s.top + 0.4, s.z + 0.2, 0.68, 0.3, 0.52, 0.4);
  for (const p of pts) {
    for (let i = 0; i < 3; i++) {
      const a = rng() * Math.PI * 2;
      pine(b, p.x * 1.35 + Math.cos(a) * 0.2, p.top, p.z * 1.35 + Math.sin(a) * 0.2, 0.5 + rng() * 0.3, rng);
    }
  }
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

function buildSnowmanPark(b, pts, rng) {
  const m = mid(pts);
  snowman(b, m.x, m.top, m.z, rng() * 6, 3.2);
  for (const p of pts) {
    for (let i = 0; i < 4; i++) {
      const [x, z] = inHex(rng, 0.65);
      if (p === m && Math.hypot(x, z) < 0.45) continue;
      snowman(b, p.x + x, p.top, p.z + z, rng() * 6, 0.7 + rng() * 0.6);
    }
    b.add('rock', '#f4f9ff', p.x + 0.3, p.top, p.z - 0.3, 0.35, 0.2, 0.35);
  }
}

function buildSnowFort(b, pts, rng) {
  for (const [a, c] of adjacentPairs(pts)) {
    segment(b, a.x * 0.8, a.z * 0.8, c.x * 0.8, c.z * 0.8, a.top, 0.3, 0.45, '#f4f9ff');
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5;
      b.add('box', '#eaf3fc', (a.x + (c.x - a.x) * t) * 0.8, a.top + 0.45, (a.z + (c.z - a.z) * t) * 0.8, 0.14, 0.12, 0.32, -Math.atan2(c.z - a.z, c.x - a.x));
    }
  }
  for (const p of pts) {
    b.add('cyl8', '#f4f9ff', p.x * 0.8, p.top, p.z * 0.8, 0.5, 0.75, 0.5);
    b.add('cone8', '#d94a4a', p.x * 0.8, p.top + 0.75, p.z * 0.8, 0.55, 0.35, 0.55);
    for (let i = 0; i < 4; i++) b.add('sphere', '#ffffff', p.x * 1.2 + (rng() - 0.5) * 0.3, p.top + 0.05, p.z * 1.2 + (rng() - 0.5) * 0.3, 0.12);
    const [x, z] = inHex(rng, 0.3);
    b.add('cyl6', pick(rng, ['#d94a4a', '#3f6bd9', '#f2c14e']), p.x * 1.3 + x, p.top, p.z * 1.3 + z, 0.08, 0.16, 0.08);
    b.add('sphere', '#f1c9a5', p.x * 1.3 + x, p.top + 0.22, p.z * 1.3 + z, 0.08);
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
  L('orcabay', 'Orca-Bucht', TRI, 'water', buildOrcaBay),
  L('lighthouse', 'Leuchtturm-Insel', LINE3, 'water', buildLighthouseIsle),
  L('icebergs', 'Eisberge', RHOMB, 'water', buildIcebergs),
  L('skating', 'Eislaufsee', BENT, 'water', buildSkatingLake),
  L('castle', 'Schloss', TRI, 'village', buildCastle),
  L('city', 'Hochhausviertel', RHOMB, 'village', buildCity),
  L('market', 'Weihnachtsmarkt', LINE3, 'village', buildMarket),
  L('station', 'Bahnhof', LINE4, 'village', buildStation),
  L('skistation', 'Skistation', LINE3, 'rock', buildSkiStation),
  L('skijump', 'Skisprungschanze', BENT, 'rock', buildSkiJump),
  L('observatory', 'Sternwarte', TRI, 'rock', buildObservatory),
  L('mine', 'Kristallmine', RHOMB, 'rock', buildMine),
  L('elkforest', 'Elchwald', TRI, 'forest', buildElkForest),
  L('sawmill', 'Sägewerk', LINE3, 'forest', buildSawmill),
  L('treehouses', 'Baumhausdorf', BENT, 'forest', buildTreehouses),
  L('reindeer', 'Rentierfarm', RHOMB, 'forest', buildReindeerFarm),
  L('palace', 'Eispalast', TRI, 'snow', buildIcePalace),
  L('sledrace', 'Hundeschlitten-Rennen', LINE3, 'snow', buildSledRace),
  L('snowmen', 'Schneemann-Park', BENT, 'snow', buildSnowmanPark),
  L('snowfort', 'Schneeburg', RHOMB, 'snow', buildSnowFort),
];

// ---------- Umgebung: Schneefall ----------

function flakeTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const ctx = cv.getContext('2d');
  const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.35, 'rgba(255,255,255,.85)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Schneefall in zwei Ebenen: feine Flocken weit verteilt + wenige große, nahe Flocken (Tiefe)
function snowfall(scene, opts = {}) {
  const amount = opts.amount ?? 1;
  const tex = flakeTexture();
  const layers = [
    { n: Math.round(650 * amount), W: 46, H: 18, size: 0.13, speed: [0.5, 1.1], sway: 0.15, opacity: 0.85 },
    { n: Math.round(90 * amount), W: 30, H: 14, size: 0.3, speed: [0.9, 1.6], sway: 0.35, opacity: 0.55 },
  ].filter((l) => l.n > 0);
  const objs = layers.map((L) => {
    const pos = new Float32Array(L.n * 3), speed = new Float32Array(L.n);
    for (let i = 0; i < L.n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * L.W;
      pos[i * 3 + 1] = Math.random() * L.H;
      pos[i * 3 + 2] = (Math.random() - 0.5) * L.W;
      speed[i] = L.speed[0] + Math.random() * (L.speed[1] - L.speed[0]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size: L.size, map: tex, transparent: true, depthWrite: false, opacity: L.opacity, color: '#ffffff' });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return { L, pos, speed, geo, mat, pts };
  });
  let t = 0;
  return {
    update(dt, center) {
      t += dt;
      for (const o of objs) {
        const { L, pos, speed } = o;
        for (let i = 0; i < L.n; i++) {
          pos[i * 3 + 1] -= dt * speed[i];
          pos[i * 3] += Math.sin(t * 0.8 + i) * dt * L.sway;
          if (pos[i * 3 + 1] < -1) pos[i * 3 + 1] = L.H;
        }
        o.geo.attributes.position.needsUpdate = true;
        o.pts.position.set(center.x, 0, center.z);
      }
    },
    dispose() { for (const o of objs) { scene.remove(o.pts); o.geo.dispose(); o.mat.dispose(); } tex.dispose(); },
  };
}


// ---------- Einzigartige Felder (Belohnungen) ----------

function forestRing(b, rng, top, n = 7, rad = 0.66) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.4;
    pine(b, Math.cos(a) * rad, top, Math.sin(a) * rad, 0.5 + rng() * 0.35, rng, ['#2e7d6a', '#3a8f6e', '#276b5a', '#2f7d4f'], '#eef6fb');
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
  snowman(b, -0.32, top, -0.3, 0.6);
}

function uniqueIceFishing(b, rng, top) {
  snowLumps(b, rng, top, 3);
  b.add('cyl8', '#1f3a78', 0.25, top, 0.15, 0.32, 0.015, 0.32);
  b.add('cyl8', '#eef6ff', 0.25, top, 0.15, 0.4, 0.008, 0.4);
  b.add('box', '#c94a3a', -0.25, top, -0.15, 0.4, 0.32, 0.34, 0.4);
  b.add('roof', '#f5faff', -0.25, top + 0.32, -0.15, 0.46, 0.2, 0.4, 0.4);
  { const p = loc(-0.25, -0.15, 0.4, 0, 0.175); b.add('box', '#5a4636', p.x, top, p.z, 0.1, 0.2, 0.015, 0.4); }
  // Angler
  b.add('cyl6', '#3f6bd9', 0.05, top, 0.25, 0.1, 0.18, 0.1);
  b.add('sphere', '#f1c9a5', 0.05, top + 0.24, 0.25, 0.09);
  b.add('cyl8', '#d94a4a', 0.05, top + 0.27, 0.25, 0.1, 0.05, 0.1);
  b.add('cyl6', '#6b4a33', 0.16, top + 0.15, 0.2, 0.012, 0.35, 0.012, 0, 0, -0.9);
  b.add('cyl8', '#8b5a3c', -0.05, top, 0.42, 0.1, 0.09, 0.1);
  b.add('cone4', '#f08a2b', 0.35, top, -0.35, 0.36, 0.34, 0.36, 0.3);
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
  pine(b, 0.5, top, -0.15, 0.5, rng);
}

function uniqueTownHall(b, rng, top) {
  b.add('box', '#e8d9b0', 0, top, 0, 0.85, 0.42, 0.48);
  b.add('roof', '#5a6fb0', 0, top + 0.42, 0, 0.9, 0.28, 0.54, Math.PI / 2);
  for (let i = 0; i < 4; i++) b.add('box', '#ffd45e', -0.3 + i * 0.2, top + 0.15, 0.245, 0.08, 0.12, 0.015);
  b.add('box', '#e8d9b0', 0, top + 0.42, 0, 0.26, 0.55, 0.26);
  b.add('cyl8', '#ffffff', 0, top + 0.68, 0.135, 0.18, 0.02, 0.18, 0, Math.PI / 2);
  b.add('box', '#2b2f3a', 0, top + 0.68, 0.15, 0.01, 0.06, 0.01);
  b.add('cone4', '#5a6fb0', 0, top + 0.97, 0, 0.36, 0.38, 0.36, Math.PI / 4);
  b.add('cyl6', '#555', 0, top + 1.3, 0, 0.02, 0.25, 0.02);
  b.add('box', '#d94a4a', 0.06, top + 1.46, 0, 0.12, 0.08, 0.012);
  // Brunnen + Bäume
  b.add('cyl8', '#b8c4d2', 0, top, 0.52, 0.3, 0.07, 0.22);
  b.add('cyl8', '#8fd3ff', 0, top + 0.07, 0.52, 0.22, 0.01, 0.15);
  for (const x of [-0.55, 0.55]) pine(b, x, top, 0.3, 0.45, rng);
}

function uniqueIgloos(b, rng, top) {
  const spots = [[-0.25, -0.22, 0.6], [0.35, -0.12, 0.46], [-0.12, 0.38, 0.42]];
  for (const [x, z, s] of spots) {
    b.add('sphere', '#f7fbff', x, top, z, s, s * 0.85, s);
    const ry = Math.atan2(-x, -z) + Math.PI;
    const e = loc(x, z, ry, 0, -s * 0.45);
    b.add('cyl8', '#e3eef9', e.x, top, e.z, s * 0.35, s * 0.28, s * 0.35);
    const d = loc(x, z, ry, 0, -s * 0.62);
    b.add('box', '#3a4a6a', d.x, top, d.z, s * 0.18, s * 0.2, 0.01, ry);
  }
  // Lagerfeuer
  for (let i = 0; i < 3; i++) b.add('cyl6', '#8b5a3c', 0.3, top, 0.35, 0.04, 0.25, 0.04, i, Math.PI / 2);
  b.add('cone6', '#ff9a2b', 0.3, top + 0.02, 0.35, 0.12, 0.2, 0.12);
  b.add('cone6', '#ffe066', 0.3, top + 0.02, 0.35, 0.06, 0.12, 0.06);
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
  b.add('roof', '#f5faff', -0.45, top + 0.22, 0.4, 0.32, 0.14, 0.26, 0.6);
}

export default {
  id: 'winter',
  name: 'Winterland',
  glyph: 'snowflake',
  ink: '#FFFFFF',
  background: '#8fb0e8',
  frontierColor: '#ffffff',
  slotColor: '#e9f7ff',
  frameColor: '#d3e0f0',
  defaultType: 'snow',
  start: ['snow', 'forest', 'snow', 'village', 'water', 'snow', 'forest'],
  terrains: {
    snow: { name: 'Schnee', glyph: 'snowflake', ink: '#3E6FC0', rough: 0.92, color: '#eaf4fc', side: '#b4c9e2', ui: '#e3effa', weight: 28, deco: decoSnow },
    forest: { name: 'Wald', glyph: 'pine', ink: '#ECFFF1', rough: 0.9, color: '#d5e6f1', side: '#93adc4', ui: '#3c8a55', weight: 26, deco: decoForest },
    village: { name: 'Dorf', glyph: 'house', ink: '#FFF6FF', rough: 0.85, color: '#cbbde3', side: '#9585bb', ui: '#b27fd4', weight: 20, deco: decoVillage },
    water: { name: 'See', glyph: 'drop', ink: '#A8DCFF', rough: 0.12, color: '#2e4a8c', side: '#22396d', ui: '#2e4a8c', height: 0.14, weight: 14, deco: decoWater },
    rock: { name: 'Berg', glyph: 'mountain', ink: '#F4F7FC', rough: 0.8, color: '#c3cdd9', side: '#8f9db0', ui: '#7d8aa0', weight: 12, deco: decoRock },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { rock: 'Gebirge', forest: 'Urwald', village: 'Stadt', water: 'Meer', snow: 'Schneefeld' },
  uniqueBase: { color: '#dde9f2', side: '#7a5a4c' },
  uniques: [
    { id: 'cabin', name: 'Waldhütte', likes: 'forest', mult: 2, build: uniqueCabin },
    { id: 'icefishing', name: 'Eisangler-Camp', likes: 'water', mult: 2, build: uniqueIceFishing },
    { id: 'chapel', name: 'Bergkapelle', likes: 'rock', mult: 2, build: uniqueChapel },
    { id: 'townhall', name: 'Rathaus', likes: 'village', mult: 2, build: uniqueTownHall },
    { id: 'igloos', name: 'Iglu-Siedlung', likes: 'snow', mult: 2, build: uniqueIgloos },
    { id: 'hotspring', name: 'Heiße Quelle', likes: 'rock', mult: 3, build: uniqueHotSpring },
  ],
  ambient: snowfall,
  // Himmel/Licht
  sky: { top: '#4a64c0', mid: '#7f9de2', horizon: '#b9ccf3', fog: '#9fb6e8', sun: '#ffe7c7', fill: '#9fb8ff', rim: '#e6efff', clouds: '#dfe8ff' },
  // Oberfläche je Farbe: [Rauheit, Metall, Leuchten]
  surfaces: {
    // Fenster, Lichter, Feuer: leuchten (Bloom)
    '#ffd45e': [0.5, 0, 1], '#fff3a0': [0.4, 0, 1.2], '#ffd86b': [0.5, 0, 0.9], '#ffd84a': [0.4, 0, 0.8],
    '#ff9a2b': [0.5, 0, 1.1], '#ffe066': [0.4, 0, 1.3], '#9b7bff': [0.2, 0, 0.6], '#7fd6ff': [0.2, 0, 0.6], '#ff8fd0': [0.2, 0, 0.6],
    // Eis und Wasser: glatt
    '#cdeeff': [0.18, 0, 0], '#bfe6ff': [0.2, 0, 0], '#e6f6ff': [0.25, 0, 0], '#8fd3ff': [0.1, 0, 0], '#6fd1c9': [0.12, 0, 0],
    '#dff3ff': [0.22, 0, 0], '#e3f5fd': [0.25, 0, 0], '#e6f7ff': [0.25, 0, 0], '#e8f6ff': [0.25, 0, 0], '#2e4a8c': [0.15, 0, 0], '#1f3a78': [0.12, 0, 0],
    // Metall
    '#e8c25a': [0.3, 1, 0], '#5a5f6a': [0.4, 0.7, 0], '#33363d': [0.45, 0.6, 0], '#555': [0.4, 0.7, 0], '#2b2f3a': [0.5, 0.3, 0],
    // Glatte Farben (Schlitten, Boote, Lack)
    '#d94a4a': [0.45, 0, 0], '#3f6bd9': [0.45, 0, 0], '#c94a3a': [0.5, 0, 0],
  },
  // Englische Namen (Sprache in den Einstellungen)
  en: {
    name: 'Winterland',
    terrains: { snow: 'Snow', forest: 'Forest', village: 'Village', water: 'Lake', rock: 'Mountain' },
    clusters: { rock: 'Mountain range', forest: 'Wildwood', village: 'Town', water: 'Sea', snow: 'Snowfield' },
    supers: {
      orcabay: 'Orca Bay', lighthouse: 'Lighthouse Isle', icebergs: 'Icebergs', skating: 'Skating Lake', castle: 'Castle',
      city: 'High-Rise Quarter', market: 'Christmas Market', station: 'Railway Station', skistation: 'Ski Station', skijump: 'Ski Jump',
      observatory: 'Observatory', mine: 'Crystal Mine', elkforest: 'Elk Forest', sawmill: 'Sawmill', treehouses: 'Treehouse Village',
      reindeer: 'Reindeer Farm', palace: 'Ice Palace', sledrace: 'Dog Sled Race', snowmen: 'Snowman Park', snowfort: 'Snow Fort',
    },
    uniques: { cabin: 'Forest Cabin', icefishing: 'Ice Fishing Camp', chapel: 'Mountain Chapel', townhall: 'Town Hall', igloos: 'Igloo Village', hotspring: 'Hot Spring' },
  },
};
