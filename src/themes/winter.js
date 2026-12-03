// Land "Winterland": Terrain-Arten, Dekoration und Super-Gebäude
import * as THREE from 'three';
import { pick, inHex, loc, segment, pine, roundTree, house, mountain } from '../geo.js';

const WHITE = '#f5faff';
const HOUSE_COLORS = ['#d65a5a', '#e0954a', '#3e4a6b', '#eef0f6', '#b5525a', '#7d5aa6', '#e7c15a'];

// ---------- Deko pro Terrain ----------

function snowLumps(b, rng, top, n) {
  for (let i = 0; i < n; i++) {
    const [x, z] = inHex(rng, 0.62);
    const s = 0.1 + rng() * 0.14;
    b.add('rock', rng() < 0.5 ? '#f4f9ff' : '#dbe7f4', x, top + s * 0.2, z, s, s * 0.7, s, rng() * 6);
  }
}

function snowman(b, x, top, z, ry) {
  b.add('sphere', '#fbfdff', x, top + 0.1, z, 0.22);
  b.add('sphere', '#fbfdff', x, top + 0.26, z, 0.16);
  b.add('sphere', '#fbfdff', x, top + 0.38, z, 0.11);
  b.add('cyl8', '#2b2f3a', x, top + 0.43, z, 0.13, 0.015, 0.13);
  b.add('cyl8', '#2b2f3a', x, top + 0.44, z, 0.08, 0.08, 0.08);
  const n = loc(x, z, ry, 0, 0.05);
  b.add('cone6', '#f08a2b', n.x, top + 0.38, n.z, 0.03, 0.1, 0.03, ry, Math.PI / 2);
  const s = loc(x, z, ry, 0, 0.0);
  b.add('box', '#d94a4a', s.x, top + 0.32, s.z, 0.13, 0.03, 0.13, ry);
}

function decoSnow(b, rng, top) {
  snowLumps(b, rng, top, 2 + Math.floor(rng() * 3));
  const r = rng();
  const [x, z] = inHex(rng, 0.4);
  if (r < 0.2) snowman(b, x, top, z, rng() * 6);
  else if (r < 0.42) pine(b, x, top, z, 0.45 + rng() * 0.2, rng);
  else if (r < 0.52) {
    // Schlitten
    const ry = rng() * 6;
    b.add('box', '#c94a3a', x, top + 0.04, z, 0.12, 0.05, 0.26, ry);
    b.add('box', '#e8c25a', x, top + 0.01, z, 0.14, 0.02, 0.3, ry);
  }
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

function decoForest(b, rng, top) {
  const pts = placeSpread(rng, 6 + Math.floor(rng() * 4), 0.27, 0.64);
  for (const [x, z] of pts) pine(b, x, top, z, 0.5 + rng() * 0.3, rng);
  snowLumps(b, rng, top, 1);
}

const HOUSE_SPOTS = [[-0.32, -0.22], [0.32, -0.22], [0, 0.32], [-0.36, 0.28], [0.36, 0.26], [0, -0.42], [0, 0]];
function decoVillage(b, rng, top) {
  const spots = HOUSE_SPOTS.slice(0, 6).sort(() => rng() - 0.5);
  const n = 3 + Math.floor(rng() * 2);
  for (let i = 0; i < n; i++) {
    const [sx, sz] = spots[i];
    const x = sx + (rng() - 0.5) * 0.08, z = sz + (rng() - 0.5) * 0.08;
    const ry = Math.floor(rng() * 6) * (Math.PI / 3) + (rng() - 0.5) * 0.3;
    house(b, x, top, z, 0.26 + rng() * 0.1, 0.24 + rng() * 0.08, 0.2 + rng() * 0.1, ry, pick(rng, HOUSE_COLORS));
  }
  if (rng() < 0.5) pine(b, 0.05, top, 0.05, 0.4, rng);
}

function decoWater(b, rng, top) {
  if (rng() < 0.45) {
    const [x, z] = inHex(rng, 0.4);
    const w = 0.25 + rng() * 0.25;
    b.add('cyl8', '#eef6ff', x, top - 0.02, z, w, 0.05, w * (0.7 + rng() * 0.3), rng() * 6);
  }
  if (rng() < 0.15) {
    const [x, z] = inHex(rng, 0.35);
    const ry = rng() * 6;
    b.add('box', '#c94a3a', x, top - 0.02, z, 0.14, 0.07, 0.34, ry);
    const c = loc(x, z, ry, 0, -0.04);
    b.add('box', '#f5f5f5', c.x, top + 0.05, c.z, 0.1, 0.07, 0.12, ry);
  }
}

function decoRock(b, rng, top) {
  const n = 1 + Math.floor(rng() * 2);
  const spots = n === 1 ? [[0, 0]] : [[-0.22, -0.1], [0.25, 0.15]];
  for (const [sx, sz] of spots) {
    const w = (n === 1 ? 0.95 : 0.7) + rng() * 0.2;
    mountain(b, sx, top, sz, w, w * (0.85 + rng() * 0.4), rng() * 6);
  }
  for (let i = 0; i < 2; i++) {
    const [x, z] = inHex(rng, 0.65);
    const s = 0.12 + rng() * 0.1;
    b.add('rock', '#9aa6b8', x, top + s * 0.25, z, s, s * 0.8, s, rng() * 6);
  }
}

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

// ---------- Umgebung: Schneefall ----------

function snowfall(scene) {
  const N = 700, W = 44, H = 18;
  const pos = new Float32Array(N * 3);
  const speed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * W;
    pos[i * 3 + 1] = Math.random() * H;
    pos[i * 3 + 2] = (Math.random() - 0.5) * W;
    speed[i] = 0.6 + Math.random() * 0.8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const ctx = cv.getContext('2d');
  const grd = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 32, 32);
  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.PointsMaterial({ size: 0.16, map: tex, transparent: true, depthWrite: false, opacity: 0.9 });
  const pts = new THREE.Points(geo, mat);
  scene.add(pts);
  let t = 0;
  return {
    update(dt, center) {
      t += dt;
      for (let i = 0; i < N; i++) {
        pos[i * 3 + 1] -= dt * speed[i];
        pos[i * 3] += Math.sin(t * 0.8 + i) * dt * 0.15;
        if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = H;
      }
      geo.attributes.position.needsUpdate = true;
      pts.position.set(center.x, 0, center.z);
    },
    dispose() { scene.remove(pts); geo.dispose(); mat.dispose(); tex.dispose(); },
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
  icon: '❄️',
  background: '#8fb0e8',
  frontierColor: '#ffffff',
  slotColor: '#e9f7ff',
  frameColor: '#d3e0f0',
  defaultType: 'snow',
  start: ['snow', 'forest', 'snow', 'village', 'water', 'snow', 'forest'],
  terrains: {
    snow: { name: 'Schnee', icon: '❄️', color: '#eaf4fc', side: '#b4c9e2', ui: '#e3effa', weight: 28, deco: decoSnow },
    forest: { name: 'Wald', icon: '🌲', color: '#d5e6f1', side: '#93adc4', ui: '#3c8a55', weight: 26, deco: decoForest },
    village: { name: 'Dorf', icon: '🏠', color: '#cbbde3', side: '#9585bb', ui: '#c79ae0', weight: 20, deco: decoVillage },
    water: { name: 'See', icon: '💧', color: '#2e4a8c', side: '#22396d', ui: '#2e4a8c', height: 0.14, weight: 14, deco: decoWater },
    rock: { name: 'Berg', icon: '⛰️', color: '#c3cdd9', side: '#8f9db0', ui: '#8e9bb0', weight: 12, deco: decoRock },
  },
  supers: [
    { id: 'orcabay', name: 'Orca-Bucht', icon: '🐋', bonus: 20, cells: [[0, 0, 'water'], [1, 0, 'water'], [0, 1, 'water']], build: buildOrcaBay },
    { id: 'castle', name: 'Schloss', icon: '🏰', bonus: 20, cells: [[0, 0, 'village'], [1, 0, 'village'], [0, 1, 'village']], build: buildCastle },
    { id: 'skistation', name: 'Skistation', icon: '🎿', bonus: 20, cells: [[-1, 0, 'rock'], [0, 0, 'rock'], [1, 0, 'rock']], build: buildSkiStation },
    { id: 'elkforest', name: 'Elchwald', icon: '🫎', bonus: 20, cells: [[0, 0, 'forest'], [1, 0, 'forest'], [0, 1, 'forest']], build: buildElkForest },
    { id: 'palace', name: 'Eispalast', icon: '💎', bonus: 20, cells: [[0, 0, 'snow'], [1, 0, 'snow'], [0, 1, 'snow']], build: buildIcePalace },
  ],
  uniqueBase: { color: '#dde9f2', side: '#7a5a4c' },
  uniques: [
    { id: 'cabin', name: 'Waldhütte', icon: '🛖', likes: 'forest', mult: 2, build: uniqueCabin },
    { id: 'icefishing', name: 'Eisangler-Camp', icon: '🎣', likes: 'water', mult: 2, build: uniqueIceFishing },
    { id: 'chapel', name: 'Bergkapelle', icon: '⛪', likes: 'rock', mult: 2, build: uniqueChapel },
    { id: 'townhall', name: 'Rathaus', icon: '🏛️', likes: 'village', mult: 2, build: uniqueTownHall },
    { id: 'igloos', name: 'Iglu-Siedlung', icon: '🧊', likes: 'snow', mult: 2, build: uniqueIgloos },
    { id: 'hotspring', name: 'Heiße Quelle', icon: '♨️', likes: 'rock', mult: 3, build: uniqueHotSpring },
  ],
  ambient: snowfall,
};
