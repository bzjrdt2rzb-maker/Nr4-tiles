// Low-Poly-Geometrie-Baukasten: viele kleine Teile werden zu EINEM Mesh mit Vertexfarben verschmolzen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { edgeAngle } from './hex.js';

function prep(g) {
  const ng = g.index ? g.toNonIndexed() : g;
  ng.deleteAttribute('uv');
  ng.computeVertexNormals();
  return ng;
}

// Grundformen, alle mit Boden bei y = 0 (außer Kugeln/Steine: zentriert)
const P = {};
function initPrims() {
  if (P.box) return;
  P.box = prep(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  P.cyl6 = prep(new THREE.CylinderGeometry(0.5, 0.5, 1, 6).translate(0, 0.5, 0));
  P.cyl8 = prep(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0));
  P.cone4 = prep(new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0));
  P.cone5 = prep(new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0));
  P.cone6 = prep(new THREE.ConeGeometry(0.5, 1, 6).translate(0, 0.5, 0));
  P.cone8 = prep(new THREE.ConeGeometry(0.5, 1, 10).translate(0, 0.5, 0));
  P.sphere = prep(new THREE.IcosahedronGeometry(0.5, 1));
  P.rock = prep(new THREE.DodecahedronGeometry(0.5, 0));
  const roof = new THREE.CylinderGeometry(1, 1, 1, 3);
  roof.rotateX(-Math.PI / 2);
  roof.translate(0, 0.5, 0);
  roof.scale(1 / 1.732, 1 / 1.5, 1);
  P.roof = prep(roof); // Satteldach: Breite x=1, Höhe y=1 (Boden 0), Länge z=1
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export class Builder {
  constructor() { initPrims(); this.parts = []; }

  // add(form, farbe, x, y, z, sx, sy, sz, ry, rx, rz)
  add(name, color, x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) {
    const g = P[name].clone();
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);
    _c.set(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = _c.r; arr[i * 3 + 1] = _c.g; arr[i * 3 + 2] = _c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.parts.push(g);
    return this;
  }

  build() {
    if (!this.parts.length) return null;
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return merged;
  }
}

// Deterministischer Zufall (damit Deko nach Undo/Laden gleich aussieht)
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

// Zufälliger Punkt innerhalb eines Kreises mit Radius rad
export function inHex(rng, rad = 0.6) {
  const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * rad;
  return [Math.cos(a) * d, Math.sin(a) * d];
}

// Lokaler Versatz (lx, lz) gedreht um ry
export function loc(x, z, ry, lx, lz) {
  return { x: x + lx * Math.cos(ry) + lz * Math.sin(ry), z: z - lx * Math.sin(ry) + lz * Math.cos(ry) };
}

// Quader zwischen zwei Punkten (Mauern, Stege, Brücken)
export function segment(b, ax, az, bx, bz, y, thick, h, color) {
  const dx = bx - ax, dz = bz - az;
  const L = Math.hypot(dx, dz);
  b.add('box', color, (ax + bx) / 2, y, (az + bz) / 2, L, h, thick, -Math.atan2(dz, dx));
}

// ---------- wiederverwendbare Objekte für Themes ----------

export function pine(b, x, y, z, s, rng, greens = ['#2e7d4f', '#3a9460', '#276b45', '#348a57'], snow = '#f5faff') {
  const g1 = pick(rng, greens), g2 = pick(rng, greens);
  b.add('cyl6', '#6b4a33', x, y, z, 0.1 * s, 0.2 * s, 0.1 * s);
  b.add('cone6', g1, x, y + 0.12 * s, z, 0.75 * s, 0.6 * s, 0.75 * s, rng() * 3);
  b.add('cone6', g2, x, y + 0.42 * s, z, 0.55 * s, 0.5 * s, 0.55 * s, rng() * 3);
  if (snow) b.add('cone6', snow, x, y + 0.7 * s, z, 0.27 * s, 0.25 * s, 0.27 * s);
}

export function roundTree(b, x, y, z, s, color = '#3f9a55') {
  b.add('cyl6', '#6b4a33', x, y, z, 0.08 * s, 0.25 * s, 0.08 * s);
  b.add('sphere', color, x, y + 0.42 * s, z, 0.45 * s);
}

export function house(b, x, y, z, w, d, h, ry, body, roof = '#f5f9ff', win = '#ffd45e') {
  b.add('box', body, x, y, z, w, h, d, ry);
  b.add('roof', roof, x, y + h, z, w * 1.2, h * 0.8, d * 1.14, ry);
  for (const sx of [-0.22, 0.22]) {
    const p = loc(x, z, ry, sx * w, d / 2 + 0.004);
    b.add('box', win, p.x, y + h * 0.32, p.z, 0.07, 0.085, 0.015, ry);
  }
  const s = loc(x, z, ry, w / 2 + 0.004, 0);
  b.add('box', win, s.x, y + h * 0.32, s.z, 0.015, 0.085, 0.07, ry);
  const c = loc(x, z, ry, w * 0.24, -d * 0.15);
  b.add('box', '#5b4a4a', c.x, y + h + h * 0.25, c.z, 0.05, 0.2, 0.05, ry);
}

export function mountain(b, x, y, z, w, h, ry, rockC = '#8e9bb0', capC = '#f6faff') {
  b.add('cone5', rockC, x, y, z, w, h, w, ry);
  if (capC) b.add('cone5', capC, x, y + h * 0.56, z, w * 0.46, h * 0.46, w * 0.46, ry);
}

// ---------- Feld-Grundkörper aus 6 Keilen (für halbe Felder) ----------
// info(type) -> { h, top, side }
export function wedgeCorners(i, R = 1) {
  const a = edgeAngle(i);
  return [[Math.cos(a - Math.PI / 6) * R, Math.sin(a - Math.PI / 6) * R], [Math.cos(a + Math.PI / 6) * R, Math.sin(a + Math.PI / 6) * R]];
}

export function hexBaseGeometry(sides, info, R = 1) {
  const pos = [], col = [];
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  const tri = (a, b, c, col3) => { for (const p of [a, b, c]) { pos.push(p[0], p[1], p[2]); col.push(col3.r, col3.g, col3.b); } };
  const hs = sides.map((sd) => info(sd).h);
  for (let i = 0; i < 6; i++) {
    const t = info(sides[i]);
    c1.set(t.top); c2.set(t.side);
    const [[x1, z1], [x2, z2]] = wedgeCorners(i, R);
    const h = t.h;
    tri([0, h, 0], [x2, h, z2], [x1, h, z1], c1);
    tri([x1, h, z1], [x2, h, z2], [x2, 0, z2], c2);
    tri([x1, h, z1], [x2, 0, z2], [x1, 0, z1], c2);
    // Innenwände nur bei Höhenunterschied (sonst sieht man feine Nähte)
    if (hs[(i + 1) % 6] < h) {
      tri([0, h, 0], [x1, h, z1], [x1, 0, z1], c2);
      tri([0, h, 0], [x1, 0, z1], [0, 0, 0], c2);
    }
    if (hs[(i + 5) % 6] < h) {
      tri([0, h, 0], [x2, 0, z2], [x2, h, z2], c2);
      tri([0, h, 0], [0, 0, 0], [x2, 0, z2], c2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

// Zufallspunkt in den Keilen idxs (Feld-lokal), etwas nach innen gezogen
export function wedgeSampler(rng, idxs, shrink = 0.86) {
  return () => {
    const i = idxs[Math.floor(rng() * idxs.length)];
    const [[x1, z1], [x2, z2]] = wedgeCorners(i, shrink);
    let u = rng(), v = rng();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    return [x1 * u + x2 * v, z1 * u + z2 * v];
  };
}
