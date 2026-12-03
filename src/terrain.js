// Gelände: Die Oberfläche jedes Feldes ist ein feines Dreiecksnetz über EINER gemeinsamen Höhenfunktion.
// Weil benachbarte Felder dieselbe Funktion an exakt denselben Randpunkten auswerten, schließen
// Ufer (runde Ecken, schräge Böschung) und Gebirge (zusammenhängendes Relief) nahtlos aneinander an.
import * as THREE from 'three';
import { DIRS, SQRT3, worldToHex, hexToWorld, key } from './hex.js';

const N = 8;              // Unterteilung je Keil (Ringe von der Mitte zum Rand)
const INNER = 0.92;       // Lage des vorletzten Rings: schmaler Randstreifen für Fase und Naht
const BEVEL = 0.06;       // Fase am offenen Rand (dort, wo noch kein Feld liegt)
const SEAM = 0.88;        // Randstreifen etwas dunkler: Felder bleiben als Sechsecke lesbar
const DMAX = 1.9;         // Gebirge: ab diesem Abstand zum Nicht-Berg wächst es nicht mehr
const HM = 2.7, LAMBDA = 1.1;

// Ecke k eines Feldes (Winkel 60k-30°), lokal und als Gitterkoordinate (Basis: Ecke 0 und Ecke 1)
const CORNER = [], CORNER_UV = [];
for (let k = 0; k < 6; k++) {
  const a = (Math.PI / 180) * (60 * k - 30);
  const x = Math.cos(a), z = Math.sin(a);
  CORNER.push([x, z]);
  const s = x / (SQRT3 / 2);
  CORNER_UV.push([Math.round((s - 2 * z) / 2), Math.round((s + 2 * z) / 2)]);
}
// Keil i liegt zwischen den Ecken A = -i und B = 1-i (siehe edgeAngle in hex.js)
const wedgeA = (i) => (6 - i) % 6;
const wedgeB = (i) => (7 - i) % 6;
// Weltpunkt eines Randpunkts aus ganzen Gitterzahlen: auf beiden Seiten einer Kante bitgenau gleich
const latticeWorld = (U, V) => [((U + V) * (SQRT3 / 2)) / N, ((V - U) * 0.5) / N];

export function wedgeIndex(dx, dz) {
  const i = Math.round(-Math.atan2(dz, dx) / (Math.PI / 3));
  return ((i % 6) + 6) % 6;
}

// ---------- Rauschen (fest, ortsabhängig) ----------
function hash2(i, j) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function vnoise(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  const fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => vnoise(x, z) * 0.6 + vnoise(x * 2.1 + 5.3, z * 2.1 - 1.7) * 0.3 + vnoise(x * 4.3 - 2.2, z * 4.3 + 7.1) * 0.1;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Abtastpunkte für die geglättete Wasser-Maske (Scheibe mit Radius R)
const R = 0.42;
const KERNEL = [[0, 0]];
for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; KERNEL.push([Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5]); }
for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.11; KERNEL.push([Math.cos(a) * R, Math.sin(a) * R]); }

// ---------- Abstände ----------
// Abstand zum Sechseck (Mitte 0,0, Umkreis 1); Kanten-Mitten liegen auf der x-Achse
function hexDist(px, pz) {
  const kx = -0.866025404, ky = 0.5, kz = 0.577350269, r = SQRT3 / 2;
  let x = Math.abs(pz), y = Math.abs(px);
  const d = 2 * Math.min(kx * x + ky * y, 0);
  x -= d * kx; y -= d * ky;
  x -= Math.min(Math.max(x, -kz * r), kz * r); y -= r;
  return y > 0 ? Math.hypot(x, y) : 0;
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
function triDist(px, pz, t) {
  const [ax, az, bx, bz, cx, cz] = t;
  const s1 = (bx - ax) * (pz - az) - (bz - az) * (px - ax);
  const s2 = (cx - bx) * (pz - bz) - (cz - bz) * (px - bx);
  const s3 = (ax - cx) * (pz - cz) - (az - cz) * (px - cx);
  if ((s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)) return 0;
  return Math.min(segDist(px, pz, ax, az, bx, bz), segDist(px, pz, bx, bz, cx, cz), segDist(px, pz, cx, cz, ax, az));
}

// env: {
//   cellAt(q, r)            -> Feld oder undefined
//   sideType(cell, i)       -> Feldart der Seite i ('unique' bei einzigartigen Feldern)
//   flatSpecial(cell)       -> true für Felder, die flach bleiben (Speziallandschaften, einzigartige Felder)
//   info(type)              -> { h, top, side, rough }
//   land, water: Höhen; waterType, rockType: Feldarten; relief, shore: Farben
// }
export function createTerrain(env) {
  const { land, water: waterLevel, waterType, rockType } = env;
  const relief = { low: '#8f9d78', rock: '#8e969f', dark: '#6f7780', snow: '#f3f7fb', ...(env.relief || {}) };
  const C = {};
  const col = (hex) => C[hex] || (C[hex] = new THREE.Color(hex));

  function kindAt(x, z) {
    const [q, r] = worldToHex(x, z);
    const c = env.cellAt(q, r);
    if (!c || c.type == null) return null;
    const o = hexToWorld(q, r);
    return env.sideType(c, wedgeIndex(x - o.x, z - o.z));
  }
  // Anteil Wasser in der Umgebung (leere Plätze zählen nicht mit)
  function waterAmount(x, z) {
    let sum = 0, n = 0;
    for (const [ox, oz] of KERNEL) {
      const t = kindAt(x + ox, z + oz);
      if (t == null) continue;
      n++;
      if (t === waterType) sum++;
    }
    return n ? sum / n : 0;
  }

  // Nicht-Berg-Flächen um ein Feld (für den Abstand im Gebirge), zwischengespeichert je Feld
  const shapeCache = new Map();
  function shapesAround(q, r) {
    const k = key(q, r);
    if (shapeCache.has(k)) return shapeCache.get(k);
    const out = [];
    for (let dq = -3; dq <= 3; dq++) for (let dr = Math.max(-3, -dq - 3); dr <= Math.min(3, -dq + 3); dr++) {
      const cq = q + dq, cr = r + dr;
      const c = env.cellAt(cq, cr);
      const o = hexToWorld(cq, cr);
      if (!c || c.type == null || env.flatSpecial(c)) { out.push({ x: o.x, z: o.z, hex: true }); continue; }
      for (let i = 0; i < 6; i++) {
        if (env.sideType(c, i) === rockType) continue;
        const A = CORNER[wedgeA(i)], B = CORNER[wedgeB(i)];
        out.push({ x: o.x, z: o.z, tri: [o.x, o.z, o.x + A[0], o.z + A[1], o.x + B[0], o.z + B[1]] });
      }
    }
    shapeCache.set(k, out);
    return out;
  }
  function rockDistance(x, z, shapes) {
    let best = DMAX;
    for (const s of shapes) {
      if (Math.hypot(x - s.x, z - s.z) - 1.0001 >= best) continue;
      const d = s.hex ? hexDist(x - s.x, z - s.z) : triDist(x, z, s.tri);
      if (d < best) { best = d; if (best <= 0) return 0; }
    }
    return best;
  }
  function elevation(d, x, z) {
    if (d <= 0) return 0;
    let e = HM * (1 - Math.exp(-d / LAMBDA)) * smooth(0, 0.22, d);
    e *= 0.78 + 0.44 * fbm(x * 0.55 + 3.1, z * 0.55 - 1.3);
    e += 0.22 * (vnoise(x * 2.3, z * 2.3) - 0.5) * smooth(0.12, 0.6, d);
    return Math.max(0, e);
  }

  // Höhe an einem Weltpunkt. home = [q, r] des Feldes, aus dessen Sicht gerechnet wird (nur für den Zwischenspeicher).
  function sample(x, z, home) {
    const w = waterAmount(x, z) + 0.12 * (vnoise(x * 2.4 + 9.1, z * 2.4 - 4.2) - 0.5);
    const s = smooth(0.3, 0.62, w);
    let e = 0;
    const t = kindAt(x, z);
    if (t === rockType) {
      const [q, r] = worldToHex(x, z);
      const c = env.cellAt(q, r);
      if (c && !env.flatSpecial(c)) e = elevation(rockDistance(x, z, shapesAround(home[0], home[1])), x, z);
    }
    return { h: land + (waterLevel - land) * s + e, s, e };
  }

  // Höhe für Deko (lokale Koordinaten eines Feldes)
  function heightAt(q, r, lx, lz) {
    const o = hexToWorld(q, r);
    return sample(o.x + lx, o.z + lz, [q, r]);
  }

  function isEmpty(q, r) { const c = env.cellAt(q, r); return !c || c.type == null; }

  function cellGeometry(cell) {
    const { q, r } = cell;
    const o = hexToWorld(q, r);
    const home = [q, r];
    const sides = [0, 1, 2, 3, 4, 5].map((i) => env.sideType(cell, i));
    const open = DIRS.map(([dq, dr]) => isEmpty(q + dq, r + dr));
    const cache = new Map();
    const U0 = N * (q - r), V0 = N * (q + 2 * r);

    // Gitterpunkt (Keil i, Ring k, Schritt b) -> { x, z (lokal), h, s, e }
    function vert(i, k, b) {
      let x, z, ck;
      if (k === N) {
        const [ua, va] = CORNER_UV[wedgeA(i)], [ub, vb] = CORNER_UV[wedgeB(i)];
        const U = U0 + N * ua + b * (ub - ua), V = V0 + N * va + b * (vb - va);
        ck = 'L' + U + ',' + V;
        if (cache.has(ck)) return cache.get(ck);
        const [wx, wz] = latticeWorld(U, V);
        const p = sample(wx, wz, home);
        // Fase am offenen Rand: Ecken teilen sich zwei Nachbarn
        const low = open[i] || (b === 0 && open[(i + 1) % 6]) || (b === N && open[(i + 5) % 6]);
        const v = { x: wx - o.x, z: wz - o.z, h: p.h - (low ? BEVEL : 0), s: p.s, e: p.e, rim: true };
        cache.set(ck, v);
        return v;
      }
      if (k === 0) { x = 0; z = 0; } else {
        const f = (k * INNER) / (N - 1), t = b / k;
        const A = CORNER[wedgeA(i)], B = CORNER[wedgeB(i)];
        x = f * (A[0] + (B[0] - A[0]) * t); z = f * (A[1] + (B[1] - A[1]) * t);
      }
      ck = Math.round(x * 1e5) + ',' + Math.round(z * 1e5);
      if (cache.has(ck)) return cache.get(ck);
      const p = sample(o.x + x, o.z + z, home);
      const v = { x, z, h: p.h, s: p.s, e: p.e };
      cache.set(ck, v);
      return v;
    }

    const pos = [], colArr = [], srf = [];
    const tmp = new THREE.Color(), vc = new THREE.Color();
    const waterC = col(env.info(waterType).top), shoreC = col(env.shore), waterRough = env.info(waterType).rough ?? 0.12;
    // Ufer: Farbe pro Eckpunkt nach Wasseranteil -> weiche, runde Uferlinie statt Treppen
    function face(a, b, c, land, rough) {
      // Dreieck so drehen, dass die Normale nach oben zeigt
      const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - a.x, vz = c.z - a.z;
      const ny = uz * vx - ux * vz;
      if (ny < 0) { const t = b; b = c; c = t; }
      for (const p of [a, b, c]) {
        pos.push(p.x, p.h, p.z);
        let rr = rough;
        vc.copy(land);
        if (p.s > 0.06) vc.lerp(shoreC, smooth(0.06, 0.3, p.s));
        if (p.s > 0.5) { vc.lerp(waterC, smooth(0.5, 0.78, p.s)); rr = rough + (waterRough - rough) * smooth(0.5, 0.78, p.s); }
        colArr.push(vc.r, vc.g, vc.b); srf.push(rr, 0, 0);
      }
    }
    function faceColor(i, a, b, c, outer) {
      const type = sides[i];
      const s = (a.s + b.s + c.s) / 3, e = (a.e + b.e + c.e) / 3;
      const info = env.info(type);
      const cx = o.x + (a.x + b.x + c.x) / 3, cz = o.z + (a.z + b.z + c.z) / 3;
      const jit = 0.96 + hash2(Math.round(cx * 97), Math.round(cz * 89)) * 0.07;
      let rough = info.rough ?? 0.85, base;
      if (type === waterType) { base = env.shore; rough = 0.9; }
      else if (e > 0.04) {
        // Gebirge: Farbe nach Höhe und Steilheit
        const ux = b.x - a.x, uy = b.h - a.h, uz = b.z - a.z, vx = c.x - a.x, vy = c.h - a.h, vz = c.z - a.z;
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const up = Math.abs(ny) / Math.hypot(nx, ny, nz);
        const snowLine = 1.35 + 0.45 * (vnoise(cx * 1.7, cz * 1.7) - 0.5);
        if (e > snowLine && up > 0.42) { base = relief.snow; rough = 0.9; }
        else if (up < 0.5) base = relief.dark;
        else if (e < 0.55 && up > 0.72) base = relief.low;
        else base = relief.rock;
      } else base = info.top;
      tmp.copy(col(base)).multiplyScalar(jit);
      if (outer && s < 0.05 && e < 0.04) tmp.multiplyScalar(SEAM);
      return [tmp.clone(), rough];
      // (Wasser und Ufer mischt face() pro Eckpunkt dazu)
    }

    for (let i = 0; i < 6; i++) {
      for (let k = 1; k <= N; k++) {
        for (let b = 0; b < k; b++) {
          const a1 = vert(i, k, b), a2 = vert(i, k, b + 1), in1 = vert(i, k - 1, b);
          const [c1, r1] = faceColor(i, a1, a2, in1, k === N);
          face(a2, a1, in1, c1, r1);
          if (b < k - 1) {
            const in2 = vert(i, k - 1, b + 1);
            const [c2, r2] = faceColor(i, in1, a2, in2, k === N);
            face(in1, a2, in2, c2, r2);
          }
        }
      }
      // Wand am offenen Rand
      if (open[i]) {
        const info = env.info(sides[i]);
        const side = col(info.side), lowC = col(info.side).clone().multiplyScalar(0.62);
        const A = CORNER[wedgeA(i)], B = CORNER[wedgeB(i)];
        const nx = (A[0] + B[0]) / 2, nz = (A[1] + B[1]) / 2;
        for (let b = 0; b < N; b++) {
          const p1 = vert(i, N, b), p2 = vert(i, N, b + 1);
          const quad = [[p1.x, p1.h, p1.z, side], [p2.x, p2.h, p2.z, side], [p2.x, 0, p2.z, lowC], [p1.x, 0, p1.z, lowC]];
          // nach außen zeigend
          const ux = quad[1][0] - quad[0][0], uz = quad[1][2] - quad[0][2];
          const outward = (uz * nx - ux * nz) > 0;
          const tris = outward ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]];
          for (const t of tris) for (const j of t) {
            const p = quad[j];
            pos.push(p[0], p[1], p[2]); colArr.push(p[3].r, p[3].g, p[3].b); srf.push(info.rough ?? 0.85, 0, 0);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
    g.setAttribute('aSurf', new THREE.Float32BufferAttribute(srf, 3));
    g.computeVertexNormals();
    return g;
  }

  return {
    cellGeometry, heightAt, sample,
    // nach jeder Änderung am Spielfeld aufrufen
    invalidate() { shapeCache.clear(); },
  };
}
