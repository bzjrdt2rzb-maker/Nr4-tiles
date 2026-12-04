// Gelände: Die Oberfläche jedes Feldes ist ein feines Dreiecksnetz über EINER gemeinsamen Höhenfunktion.
// Weil benachbarte Felder dieselbe Funktion an exakt denselben Randpunkten auswerten, schließen
// Ufer (runde Ecken, schräge Böschung) und Gebirge (zusammenhängendes Relief) nahtlos aneinander an.
import * as THREE from 'three';
import { DIRS, SQRT3, worldToHex, hexToWorld, key } from './hex.js';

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
const ridge = (x, z) => { const n = 1 - Math.abs(vnoise(x, z) * 2 - 1); return n * n; };
// Gipfelfeld 0..1: auf einem verzerrten Gitter sitzt je ein Gipfel mit eigener Höhe; dazwischen liegen Sättel.
// Der höchste Beitrag zählt, so entstehen einzelne Spitzen statt eines einzigen Kegels.
const PEAK_S = 1.35;
function peaks(x, z) {
  const gx = x / PEAK_S, gz = z / PEAK_S, i0 = Math.floor(gx), j0 = Math.floor(gz);
  let best = 0;
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
    const px = i + 0.15 + 0.7 * hash2(i, j), pz = j + 0.15 + 0.7 * hash2(i + 71, j - 29);
    const hv = 0.5 + 0.5 * hash2(i - 13, j + 47), rr = 0.75 + 0.3 * hash2(i + 5, j + 91);
    const d = Math.hypot(gx - px, gz - pz) / rr;
    if (d >= 1) continue;
    const f = 1 - d * d;
    best = Math.max(best, hv * f * f * (1.45 - 0.45 * f));   // schroffe Flanken, spitzer Gipfel
  }
  return Math.min(1, best);
}

// Abtastpunkte für die geglättete Wasser-Maske (Scheibe mit Radius R)
const R = 0.42;
const KERNEL = [[0, 0]];
for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.26; KERNEL.push([Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5]); }
for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.11; KERNEL.push([Math.cos(a) * R, Math.sin(a) * R]); }

// Abtastpunkte für weiche Übergänge der Grundfarbe (Scheibe mit Radius BR, zur Mitte hin stärker gewichtet)
const BR = 0.3;
const BLEND = [[0, 0, 1]];
for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.52; BLEND.push([Math.cos(a) * BR * 0.5, Math.sin(a) * BR * 0.5, 0.75]); }
for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; BLEND.push([Math.cos(a) * BR, Math.sin(a) * BR, 0.4]); }

// Normalen der sechs Kanten (Kanten-Mitten bei 0°, 60°, …; Abstand zur Mitte √3/2)
const EDGE_N = [0, 1, 2, 3, 4, 5].map((d) => [Math.cos((d * Math.PI) / 3), Math.sin((d * Math.PI) / 3)]);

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
//   sideType(cell, i)       -> Feldart der Seite i (einzigartige Felder: Gelände der Nachbarn)
//   shapeAt(cell, x, z)     -> null oder { w, e }: Bauplatz an einem Weltpunkt (Speziallandschaften, einzigartige Felder).
//                              w = 0..1 wie stark eingeebnet wird, e = Zielhöhe über dem Land; an Bauplätzen gibt es
//                              kein Wasser und kein Gras
//   grassOn(cell)           -> darf auf dem Feld Gras wachsen (optional, sonst ja)
//   info(type)              -> { h, top, side, rough }
//   land, water: Höhen; waterType, rockType: Feldarten; relief, shore: Farben
// }
//   detOf(type)             -> Oberflächen-Anteile [Gras, Fels, Sand, Schnee] für den Detail-Shader
export function createTerrain(env) {
  const { land, water: waterLevel, waterType, rockType } = env;
  // Stufe: N = Unterteilung je Keil (Ringe von der Mitte zum Rand); realWater = Seegrund + eigene Wasserfläche
  let N = 8, realWater = false;
  const BED = 0.1;          // so tief liegt der Seegrund unter der Wasserfläche (nur mit realWater)
  // Weltpunkt eines Randpunkts aus ganzen Gitterzahlen: auf beiden Seiten einer Kante bitgenau gleich
  const latticeWorld = (U, V) => [((U + V) * (SQRT3 / 2)) / N, ((V - U) * 0.5) / N];
  const detOf = env.detOf || (() => [0, 0, 0, 0]);
  const relief = { low: '#8f9d78', rock: '#8e969f', dark: '#6f7780', snow: '#f3f7fb', ...(env.relief || {}) };
  const C = {};
  const col = (hex) => (hex.isColor ? hex : C[hex] || (C[hex] = new THREE.Color(hex)));

  function kindAt(x, z) {
    const [q, r] = worldToHex(x, z);
    const c = env.cellAt(q, r);
    if (!c || c.type == null) return null;
    const o = hexToWorld(q, r);
    return env.sideType(c, wedgeIndex(x - o.x, z - o.z));
  }
  // Einfluss der Umgebung auf das Gebirge: welche Feldarten liegen in der Nähe (Radius ~0,8)?
  // env.affinity: { Feldart: 'snow' | 'green' | 'wet' | 'flower' } -> Anteile 0..1 je Wirkung
  const AFF_K = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; AFF_K.push([Math.cos(a) * 0.5, Math.sin(a) * 0.5]); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.1; AFF_K.push([Math.cos(a) * 0.95, Math.sin(a) * 0.95]); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.33; AFF_K.push([Math.cos(a) * 1.35, Math.sin(a) * 1.35]); }
  const affCache = new Map();
  const NO_AFF = { snow: 0, green: 0, wet: 0, flower: 0 };
  function affinityAt(x, z) {
    if (!env.affinity) return NO_AFF;
    const k = Math.round(x * 40) + ',' + Math.round(z * 40);
    let v = affCache.get(k);
    if (v) return v;
    v = { snow: 0, green: 0, wet: 0, flower: 0 };
    let n = 0;
    for (const [ox, oz] of AFF_K) {
      const t = kindAt(x + ox, z + oz);
      if (t == null) continue;
      n++;
      const f = env.affinity[t];
      if (f) v[f]++;
    }
    if (n) for (const f in v) v[f] = Math.min(1, (v[f] / n) * 3.2);
    affCache.set(k, v);
    return v;
  }
  // Gebirgsfarbe aus Höhe, Steilheit und Umgebung: steil = dunkler Fels, flach und tief = Bergwiese, hoch = Schnee.
  // Neben Schnee reicht der Schnee weit herab, neben Wiese/Wald wächst die Bergwiese höher, neben Wasser ist der Fels
  // unten nass und dunkel mit Moos, neben Blumenfeldern (Lavendel) blühen die unteren Hänge.
  function reliefMix(e, up, snowLine, A, jit, out) {
    const steep = smooth(0.82, 0.5, up);
    const green = smooth(0.62 + 1.2 * A.green + 0.25 * A.wet, 0.3, e) * smooth(0.7 - 0.32 * A.green, 0.88 - 0.26 * A.green, up);
    const sn = smooth(snowLine - 0.16, snowLine + 0.1, e) * smooth(0.34 - 0.26 * A.snow, 0.58 - 0.32 * A.snow, up);
    const wet = A.wet * smooth(1.0, 0.1, e);
    // auch steile Hänge: bemoost und bewachsen neben Wald/Wiese, nass und moosig am Wasser, blühend neben Lavendel
    const low = smooth(1.9, 0.3, e);
    const moss = Math.min(1, green + A.green * low * 1.1 + 0.5 * wet);
    out.copy(col(relief.rock)).lerp(col(relief.dark), steep);
    if (wet && relief.wet) out.lerp(col(relief.wet), Math.min(1, 1.1 * wet));
    out.lerp(col(relief.low), moss);
    // neben Wald/Wiese kräftiges Grün statt blasser Bergwiese
    if (A.green && relief.lush) out.lerp(col(relief.lush), Math.min(0.9, A.green * low * 1.1));
    if (A.flower && relief.flower) out.lerp(col(relief.flower), Math.min(0.92, A.flower * Math.max(green, low) * 1.15));
    out.lerp(col(relief.snow), sn).multiplyScalar(jit * (1 - 0.22 * wet));
    return { sn, det: [moss * 0.7, (1 - moss * 0.7) * (1 - sn), 0.25 * wet * (1 - sn), sn] };
  }
  // Grundfarbe, Wandfarbe, Rauheit und Oberflächen-Anteile je Feldart (Wasser: Ufersand darunter)
  const typeCache = new Map();
  function typeData(t) {
    let d = typeCache.get(t);
    if (!d) {
      const inf = env.info(t);
      d = t === waterType
        ? { c: col(env.shore), side: col(inf.side), det: [0, 0, 0.8, 0], rough: 0.9 }
        : { c: col(inf.top), side: col(inf.side), det: detOf(t), rough: inf.rough ?? 0.85 };
      typeCache.set(t, d);
    }
    return d;
  }
  // Weiche Übergänge: gewichtetes Mittel der Feldarten in einer kleinen Scheibe um den Weltpunkt.
  // Hängt nur vom Weltpunkt ab -> zwei Felder rechnen an ihrer gemeinsamen Kante genau dasselbe (keine Naht).
  // kind: Feldart an einem Weltpunkt (wie kindAt, darf aber Felder zwischenspeichern)
  function blendAt(x, z, own, kind) {
    let w = 0, r = 0, g = 0, b = 0, sr = 0, sg = 0, sb = 0, d0 = 0, d1 = 0, d2 = 0, d3 = 0, ro = 0, first = null, mixed = false;
    for (const [ox, oz, wt] of BLEND) {
      const t = kind(x + ox, z + oz);
      if (t == null) continue;
      if (first === null) first = t; else if (t !== first) mixed = true;
      const D = typeData(t);
      w += wt;
      r += D.c.r * wt; g += D.c.g * wt; b += D.c.b * wt;
      sr += D.side.r * wt; sg += D.side.g * wt; sb += D.side.b * wt;
      d0 += D.det[0] * wt; d1 += D.det[1] * wt; d2 += D.det[2] * wt; d3 += D.det[3] * wt;
      ro += D.rough * wt;
    }
    if (!mixed) return typeData(first ?? own);
    return {
      c: new THREE.Color(r / w, g / w, b / w), side: new THREE.Color(sr / w, sg / w, sb / w),
      det: [d0 / w, d1 / w, d2 / w, d3 / w], rough: ro / w,
    };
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

  // Gibt es Wasser in der Nähe (bis zwei Felder weit)? Sonst ist der Wasseranteil überall genau 0 – spart viel Rechnen.
  const nearCache = new Map();
  function waterNear(q, r) {
    const k = key(q, r);
    let v = nearCache.get(k);
    if (v !== undefined) return v;
    v = false;
    for (let dq = -2; dq <= 2 && !v; dq++) for (let dr = Math.max(-2, -dq - 2); dr <= Math.min(2, -dq + 2); dr++) {
      const c = env.cellAt(q + dq, r + dr);
      if (!c || c.type == null) continue;
      for (let i = 0; i < 6 && !v; i++) if (env.sideType(c, i) === waterType) v = true;
      if (v) break;
    }
    nearCache.set(k, v);
    return v;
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
      if (!c || c.type == null) { out.push({ x: o.x, z: o.z, hex: true }); continue; }
      for (let i = 0; i < 6; i++) {
        if (env.sideType(c, i) === rockType) continue;
        const A = CORNER[wedgeA(i)], B = CORNER[wedgeB(i)];
        out.push({ x: o.x, z: o.z, tri: [o.x, o.z, o.x + A[0], o.z + A[1], o.x + B[0], o.z + B[1]] });
      }
    }
    shapeCache.set(k, out);
    return out;
  }
  function rockDistance(x, z, shapes, dmax = DMAX) {
    let best = dmax;
    for (const s of shapes) {
      if (Math.hypot(x - s.x, z - s.z) - 1.0001 >= best) continue;
      const d = s.hex ? hexDist(x - s.x, z - s.z) : triDist(x, z, s.tri);
      if (d < best) { best = d; if (best <= 0) return 0; }
    }
    return best;
  }
  // Wachstum des Gebirges (0..1, aus der Größe der zusammenhängenden Berggruppe): große Gebirge werden viel höher und breiter
  const growOf = (c) => (env.growOf ? env.growOf(c) : 0);
  const dmaxOf = (g) => DMAX + 0.9 * g;
  function elevation(d, x, z, g = 0) {
    if (d <= 0) return 0;
    const hm = HM * (1 + 1.1 * g), lam = LAMBDA * (1 + 0.35 * g);
    let e = hm * (1 - Math.exp(-d / lam)) * smooth(0, 0.22, d);
    // Zwischengipfel: im Inneren des Gebirges hebt das Gipfelfeld einzelne Spitzen heraus und senkt Sättel ab
    const k = (0.36 + 0.46 * g) * smooth(0.2, 1.0, d);
    e *= (1 - k) + k * (0.32 + 1.02 * peaks(x + 17.3, z - 4.1));
    e *= 0.84 + 0.32 * fbm(x * 0.55 + 3.1, z * 0.55 - 1.3);
    e += 0.22 * (vnoise(x * 2.3, z * 2.3) - 0.5) * smooth(0.12, 0.6, d);
    // feinere Stufen: Grate und Rinnen (das feinere Netz kann sie darstellen)
    if (realWater) e += ((ridge(x * 1.6 + 1.3, z * 1.6 - 0.7) - 0.42) * 0.42 + (ridge(x * 3.1 - 2.1, z * 3.1 + 0.4) - 0.42) * (N > 12 ? 0.1 : 0.05)) * smooth(0.12, 0.7, d) * (0.45 + 0.55 * Math.min(1, e / hm)) * (1 + 0.6 * g);
    return Math.max(0, e);
  }

  // Höhe an einem Weltpunkt. home = [q, r] des Feldes, aus dessen Sicht gerechnet wird (nur für den Zwischenspeicher).
  function sample(x, z, home) {
    let s = 0;
    if (waterNear(home[0], home[1])) {
      const w = waterAmount(x, z) + 0.12 * (vnoise(x * 2.4 + 9.1, z * 2.4 - 4.2) - 0.5);
      s = smooth(0.3, 0.62, w);
    }
    let e = 0, pw = 0, pc = null, pk = 0, pd = null;
    const [q, r] = worldToHex(x, z);
    const c = env.cellAt(q, r);
    if (c && c.type != null) {
      const o = hexToWorld(q, r);
      if (env.sideType(c, wedgeIndex(x - o.x, z - o.z)) === rockType) { const g = growOf(c); e = elevation(rockDistance(x, z, shapesAround(home[0], home[1]), dmaxOf(g)), x, z, g); }
      // Bauplatz: eben (oder auf vorgegebener Höhe), trocken
      const P = env.shapeAt ? env.shapeAt(c, x, z) : null;
      // aufgemalter Boden (Piste, Weg, nasser Fels): Farbe und Oberfläche
      if (P && P.pk > 0) { pc = col(P.paint); pk = P.pk; pd = P.pdet || null; }
      if (P && P.w > 0) {
        pw = P.w;
        // Zielhöhe fest (e) oder relativ zum Berg an der Platzmitte (rel): im Gebirge eine Terrasse statt eines Schachts
        let te = P.e || 0;
        if (P.rel != null) te = Math.max(te, P.rel * naturalE(P.cx, P.cz));
        e += (te - e) * pw; s *= 1 - pw;
      }
    }
    let h = land + (waterLevel - land) * s + e;
    // Seegrund unter der Wasserfläche (die Fläche selbst liegt auf waterLevel)
    if (realWater && s > 0.45) h = Math.max(0.03, h - BED * smooth(0.45, 1, s));
    return { h, s, e, w: pw, pc, pk, pd };
  }
  // natürliche Gebirgshöhe an einem Punkt (ohne Bauplätze), zwischengespeichert
  const natCache = new Map();
  function naturalE(x, z) {
    const k = Math.round(x * 1000) + ',' + Math.round(z * 1000);
    let v = natCache.get(k);
    if (v === undefined) {
      const [q, r] = worldToHex(x, z);
      if (kindAt(x, z) === rockType) { const g = growOf(env.cellAt(q, r)); v = elevation(rockDistance(x, z, shapesAround(q, r), dmaxOf(g)), x, z, g); } else v = 0;
      natCache.set(k, v);
    }
    return v;
  }
  // Höhe an einem beliebigen Weltpunkt (für Speziallandschaften über mehrere Felder)
  function groundAt(x, z) { return sample(x, z, worldToHex(x, z)); }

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
    const verts = [];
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
        const v = { x: wx - o.x, z: wz - o.z, h: Math.max(0.02, p.h - (low ? BEVEL : 0)), s: p.s, e: p.e, w: p.w, pc: p.pc, pk: p.pk, pd: p.pd, rim: true, low, wx, wz, id: verts.length };
        verts.push(v);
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
      const v = { x, z, h: p.h, s: p.s, e: p.e, w: p.w, pc: p.pc, pk: p.pk, pd: p.pd, id: verts.length };
      verts.push(v);
      cache.set(ck, v);
      return v;
    }

    const pos = [], colArr = [], srf = [], detArr = [], wetArr = [];
    const wPos = [], wDep = [];          // Wasserfläche (nur mit realWater)
    const grass = [];                    // Dreiecke für Gras: 9 Koordinaten, Dichte, Farbe
    const topIds = [];                   // je Dreieck der Oberfläche: erster Eckpunkt im Puffer, drei Gitterpunkte, Gebirge?
    const tmp = new THREE.Color(), vc = new THREE.Color();
    const shoreC = col(env.shore);
    const bedC = col(env.shore).clone().lerp(col('#4f5a3e'), 0.55);
    const grassOK = env.grassOn ? env.grassOn(cell) : true;
    // Weiche Übergänge der Grundfarbe: Feld und alle Nachbarn aus einer einzigen Feldart? Dann gibt es nichts
    // zu mischen (spart viel Rechnen). Sonst je Eckpunkt das Mittel der Feldarten ringsum (blendAt).
    const allSame = sides.every((t) => t === sides[0]);
    let uni = allSame ? sides[0] : null;
    for (let d = 0; d < 6 && uni != null; d++) {
      const c = env.cellAt(q + DIRS[d][0], r + DIRS[d][1]);
      if (!c || c.type == null) continue;
      for (let i = 0; i < 6; i++) if (env.sideType(c, i) !== uni) { uni = null; break; }
    }
    // Feldart an einem Weltpunkt wie kindAt, nur mit Zwischenspeicher für die (wenigen) Felder ringsum
    const nearCells = new Map();
    const kindNear = (x, z) => {
      const [hq, hr] = worldToHex(x, z);
      const nk = (hq - q) * 64 + (hr - r);
      let c = nearCells.get(nk);
      if (c === undefined) { c = env.cellAt(hq, hr) || null; nearCells.set(nk, c); }
      if (!c || c.type == null) return null;
      return env.sideType(c, wedgeIndex(x - SQRT3 * (hq + hr / 2), z - 1.5 * hr));
    };
    // Liegt die ganze Abtastscheibe um (x, z) im Feld und in Keil i (bzw. nur in Keilen gleicher Art)?
    function insideWedge(i, x, z) {
      let m = 0;
      for (const [nx, nz] of EDGE_N) m = Math.max(m, x * nx + z * nz);
      if (SQRT3 / 2 - m <= BR) return false;
      if (allSame) return true;
      if (Math.hypot(x, z) * (SQRT3 / 2) <= BR) return false;      // so nah an der Mitte reicht sie in weitere Keile
      const A = CORNER[wedgeA(i)], B = CORNER[wedgeB(i)];
      if (sides[(i + 1) % 6] !== sides[i] && segDist(x, z, 0, 0, A[0], A[1]) <= BR) return false;
      if (sides[(i + 5) % 6] !== sides[i] && segDist(x, z, 0, 0, B[0], B[1]) <= BR) return false;
      return true;
    }
    const baseOf = (p) => {
      if (p.base) return p.base;
      const i = wedgeIndex(p.x, p.z);
      if (uni != null) p.base = typeData(uni);
      else if (p.rim) p.base = blendAt(p.wx, p.wz, sides[i], kindNear);
      else if (insideWedge(i, p.x, p.z)) p.base = typeData(sides[i]);
      else p.base = blendAt(o.x + p.x, o.z + p.z, sides[i], kindNear);
      return p.base;
    };
    const dd = [0, 0, 0, 0];
    // Farbe, Rauheit und Oberfläche pro Eckpunkt; Ufer nach Wasseranteil -> weiche, runde Uferlinie statt Treppen.
    // F: Helligkeit des Dreiecks (feines Facettenmuster, Naht am Rand) und im Gebirge dessen Relief-Farbe
    function face(a, b, c, F) {
      // Dreieck so drehen, dass die Normale nach oben zeigt
      const ux = b.x - a.x, uz = b.z - a.z, vx = c.x - a.x, vz = c.z - a.z;
      const ny = uz * vx - ux * vz;
      if (ny < 0) { const t = b; b = c; c = t; }
      let under = false, gSum = 0;
      topIds.push(pos.length / 3, a.id, b.id, c.id, F.mt);
      for (const p of [a, b, c]) {
        pos.push(p.x, p.h, p.z);
        // Gebirge: Relief-Farbe des ganzen Dreiecks (die Hänge sind steil – ein Verlauf sähe dort wie Nebel aus)
        let rr;
        if (F.rc) {
          vc.copy(F.rc); rr = F.rough;
          for (let j = 0; j < 4; j++) dd[j] = F.det[j];
        } else {
          const B = baseOf(p);
          vc.copy(B.c).multiplyScalar(F.mul); rr = B.rough;
          for (let j = 0; j < 4; j++) dd[j] = B.det[j];
        }
        if (p.pk > 0) {
          vc.lerp(p.pc, p.pk);
          if (p.pd) for (let j = 0; j < 4; j++) dd[j] += (p.pd[j] - dd[j]) * p.pk;
        }
        const sh = smooth(0.06, 0.3, p.s);
        if (p.s > 0.06) vc.lerp(shoreC, sh);
        if (realWater) {
          // Seegrund: Sand am Ufer, darunter dunkler Schlamm (das Wasser darüber färbt ihn)
          if (p.s > 0.5) vc.lerp(bedC, smooth(0.55, 1, p.s));
          if (p.h < waterLevel) under = true;
        }
        // Niedrig/Mittel: Wasserfarbe mischt der Shader pro Pixel nach aWet dazu (runde Uferlinie)
        colArr.push(vc.r, vc.g, vc.b); srf.push(rr, 0, 0); wetArr.push(realWater ? 0 : p.s);
        const k = 1 - sh;
        detArr.push(dd[0] * k, dd[1] * k, dd[2] * k + sh * 0.9, dd[3] * k);
        gSum += dd[0];
      }
      if (under) {
        for (const p of [a, b, c]) { wPos.push(p.x, waterLevel, p.z); wDep.push(Math.max(0, waterLevel - p.h)); }
      }
      const gr = gSum / 3;
      if (realWater && grassOK && gr > 0.2) {
        const sm = (a.s + b.s + c.s) / 3, em = (a.e + b.e + c.e) / 3;
        if (sm < 0.22 && em < 0.35 && Math.max(a.w, b.w, c.w) < 0.3) {
          const cr = colArr.length - 9;
          grass.push(a.x, a.h, a.z, b.x, b.h, b.z, c.x, c.h, c.z, gr * (1 - smooth(0.04, 0.22, sm)) * (1 - smooth(0.15, 0.35, em)),
            (colArr[cr] + colArr[cr + 3] + colArr[cr + 6]) / 3, (colArr[cr + 1] + colArr[cr + 4] + colArr[cr + 7]) / 3, (colArr[cr + 2] + colArr[cr + 5] + colArr[cr + 8]) / 3);
        }
      }
    }
    function faceColor(i, a, b, c, outer) {
      const type = sides[i];
      const s = (a.s + b.s + c.s) / 3, e = (a.e + b.e + c.e) / 3;
      const cx = o.x + (a.x + b.x + c.x) / 3, cz = o.z + (a.z + b.z + c.z) / 3;
      const jit = 0.96 + hash2(Math.round(cx * 97), Math.round(cz * 89)) * 0.07;
      const mul = jit * (outer && s < 0.05 && e < 0.04 ? (realWater ? 0.94 : SEAM) : 1);
      if (type === waterType || e <= 0.04) return { mul, rc: null, mt: 0 };
      // Gebirge: Farbe nach Höhe und Steilheit
      const rough0 = env.info(type).rough ?? 0.85;
      const ux = b.x - a.x, uy = b.h - a.h, uz = b.z - a.z, vx = c.x - a.x, vy = c.h - a.h, vz = c.z - a.z;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const up = Math.abs(ny) / Math.hypot(nx, ny, nz);
      const A = affinityAt(cx, cz);
      const snowLine = 1.35 + 0.45 * (vnoise(cx * 1.7, cz * 1.7) - 0.5) - 1.7 * A.snow + 0.7 * A.green;
      if (realWater) {
        const R = reliefMix(e, up, snowLine, A, jit, tmp);
        return { mul, rc: tmp.clone(), rough: rough0 + (0.9 - rough0) * R.sn, det: R.det, mt: 1 };
      }
      let base, rough = rough0, det;
      if (e > snowLine && up > 0.42 - 0.15 * A.snow) { base = relief.snow; rough = 0.9; det = [0, 0, 0, 1]; }
      else if (up < 0.5) { base = A.wet > 0.4 && e < 0.8 ? relief.wet || relief.dark : relief.dark; det = [0, 1, 0, 0]; }
      else if (e < 0.55 + 0.7 * A.green && up > 0.72 - 0.12 * A.green) { base = A.flower > 0.4 && relief.flower ? relief.flower : relief.low; det = [0.65, 0.35, 0, 0]; }
      else { base = relief.rock; det = [0, 1, 0, 0]; }
      return { mul, rc: col(base).clone().multiplyScalar(jit), rough, det, mt: 0 };
      // (Wasser und Ufer mischt face() pro Eckpunkt dazu)
    }

    for (let i = 0; i < 6; i++) {
      for (let k = 1; k <= N; k++) {
        for (let b = 0; b < k; b++) {
          const a1 = vert(i, k, b), a2 = vert(i, k, b + 1), in1 = vert(i, k - 1, b);
          face(a2, a1, in1, faceColor(i, a1, a2, in1, k === N));
          if (b < k - 1) {
            const in2 = vert(i, k - 1, b + 1);
            face(in1, a2, in2, faceColor(i, in1, a2, in2, k === N));
          }
        }
      }
    }
    // Wände am offenen Rand – nach allen Oberflächen-Dreiecken, damit die ersten 6·N²·3 Eckpunkte
    // bei jedem Neubau dieselbe Reihenfolge haben (main.js verwandelt so alte in neue Höhen)
    const topCount = pos.length / 3;
    for (let i = 0; i < 6; i++) {
      if (open[i]) {
        const info = env.info(sides[i]);
        const A = CORNER[wedgeA(i)], B = CORNER[wedgeB(i)];
        const nx = (A[0] + B[0]) / 2, nz = (A[1] + B[1]) / 2;
        for (let b = 0; b < N; b++) {
          const p1 = vert(i, N, b), p2 = vert(i, N, b + 1);
          // Wandfarbe ebenfalls weich gemischt (halbe Felder), unten dunkler
          const s1 = baseOf(p1).side, s2 = baseOf(p2).side;
          const quad = [[p1.x, p1.h, p1.z, s1, 1], [p2.x, p2.h, p2.z, s2, 1], [p2.x, 0, p2.z, s2, 0.62], [p1.x, 0, p1.z, s1, 0.62]];
          // nach außen zeigend
          const ux = quad[1][0] - quad[0][0], uz = quad[1][2] - quad[0][2];
          const outward = (uz * nx - ux * nz) > 0;
          const tris = outward ? [[0, 1, 2], [0, 2, 3]] : [[0, 2, 1], [0, 3, 2]];
          for (const t of tris) for (const j of t) {
            const p = quad[j];
            pos.push(p[0], p[1], p[2]); colArr.push(p[3].r * p[4], p[3].g * p[4], p[3].b * p[4]); srf.push(info.rough ?? 0.85, 0, 0); detArr.push(0, 0, 0, 0); wetArr.push(0);
          }
          // Wasser am offenen Rand: senkrechte Wand von der Wasserfläche bis zum Grund
          if (realWater && (p1.h < waterLevel || p2.h < waterLevel)) {
            const w = [[p1.x, waterLevel, p1.z], [p2.x, waterLevel, p2.z], [p2.x, Math.min(waterLevel, p2.h), p2.z], [p1.x, Math.min(waterLevel, p1.h), p1.z]];
            for (const t of tris) for (const j of t) { wPos.push(w[j][0], w[j][1], w[j][2]); wDep.push(9); }
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
    g.setAttribute('aSurf', new THREE.Float32BufferAttribute(srf, 3));
    g.setAttribute('aDet', new THREE.Float32BufferAttribute(detArr, 4));
    g.setAttribute('aWet', new THREE.Float32BufferAttribute(wetArr, 1));
    g.userData.topCount = topCount;
    g.computeVertexNormals();
    if (realWater) smoothNormals(g, verts, topIds, home, o);
    if (wPos.length) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
      wg.setAttribute('aDepth', new THREE.Float32BufferAttribute(wDep, 1));
      wg.computeVertexNormals();
      g.userData.water = wg;
    }
    if (grass.length) g.userData.grass = grass;
    return g;
  }

  // Weiche Normalen für die Oberfläche (Stufen Hoch/Ultra): Mittel der anliegenden Dreiecke;
  // am Rand zum Nachbarn aus der Höhenfunktion selbst – so passen beide Seiten ohne sichtbare Kante zusammen
  function smoothNormals(g, verts, topIds, home, o) {
    const acc = new Float32Array(verts.length * 3);
    const P = g.attributes.position.array, Nn = g.attributes.normal.array;
    const Cc = g.attributes.color.array, Dd = g.attributes.aDet.array, Ss = g.attributes.aSurf.array;
    const mc = new THREE.Color();
    for (let t = 0; t < topIds.length; t += 5) {
      const i0 = topIds[t] * 3;
      const ax = P[i0], ay = P[i0 + 1], az = P[i0 + 2];
      const ux = P[i0 + 3] - ax, uy = P[i0 + 4] - ay, uz = P[i0 + 5] - az;
      const vx = P[i0 + 6] - ax, vy = P[i0 + 7] - ay, vz = P[i0 + 8] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      // Reihenfolge im Puffer kann gegenüber a,b,c getauscht sein: Normale immer nach oben
      const sg = ny < 0 ? -1 : 1;
      for (let j = 1; j <= 3; j++) { const id = topIds[t + j] * 3; acc[id] += nx * sg; acc[id + 1] += ny * sg; acc[id + 2] += nz * sg; }
    }
    const E = 0.02;
    for (const v of verts) {
      if (!v.rim || v.low) continue;
      const hx0 = sample(v.wx - E, v.wz, home).h, hx1 = sample(v.wx + E, v.wz, home).h;
      const hz0 = sample(v.wx, v.wz - E, home).h, hz1 = sample(v.wx, v.wz + E, home).h;
      acc[v.id * 3] = -(hx1 - hx0) / (2 * E); acc[v.id * 3 + 1] = 1; acc[v.id * 3 + 2] = -(hz1 - hz0) / (2 * E);
    }
    for (let t = 0; t < topIds.length; t += 5) {
      for (let j = 1; j <= 3; j++) {
        const id = topIds[t + j] * 3, m = (topIds[t] + j - 1) * 3;
        const v = verts[topIds[t + j]];
        const l = Math.hypot(acc[id], acc[id + 1], acc[id + 2]) || 1;
        const up = acc[id + 1] / l;
        Nn[m] = acc[id] / l; Nn[m + 1] = up; Nn[m + 2] = acc[id + 2] / l;
        // Gebirge: Farbe je Eckpunkt aus Höhe und (weicher) Steilheit -> keine Treppen an Schneegrenze und Felsbändern
        if (topIds[t + 4] && v.s < 0.05) {
          const wx = o.x + v.x, wz = o.z + v.z, e = v.e;
          const A = affinityAt(wx, wz);
          const snowLine = 1.35 + 0.45 * (vnoise(wx * 1.7, wz * 1.7) - 0.5) - 1.7 * A.snow + 0.7 * A.green;
          const jit = 0.95 + vnoise(wx * 9.1, wz * 9.1) * 0.1;
          const R = reliefMix(e, up, snowLine, A, jit, mc);
          const sn = R.sn, D4 = R.det;
          if (v.pk > 0) { mc.lerp(v.pc, v.pk); if (v.pd) for (let j = 0; j < 4; j++) D4[j] += (v.pd[j] - D4[j]) * v.pk; }
          Cc[m] = mc.r; Cc[m + 1] = mc.g; Cc[m + 2] = mc.b;
          Dd[m / 3 * 4] = D4[0]; Dd[m / 3 * 4 + 1] = D4[1]; Dd[m / 3 * 4 + 2] = D4[2]; Dd[m / 3 * 4 + 3] = D4[3];
          Ss[m] = 0.82 + 0.08 * sn;
        }
      }
    }
    g.attributes.color.needsUpdate = true;
    g.attributes.aDet.needsUpdate = true;
    g.attributes.normal.needsUpdate = true;
  }

  return {
    cellGeometry, heightAt, sample, groundAt, sideType: env.sideType,
    // Wasser bis zwei Felder weit? (fürs Spiegelbild)
    nearWater: waterNear,
    // nach jeder Änderung am Spielfeld aufrufen
    invalidate() { shapeCache.clear(); nearCache.clear(); natCache.clear(); affCache.clear(); },
    // Grafikstufe: n = Unterteilung, water = echter Seegrund mit Wasserfläche
    setDetail({ n = 8, water = false } = {}) {
      const changed = n !== N || water !== realWater;
      N = n; realWater = water;
      return changed;
    },
    get realWater() { return realWater; },
  };
}
