// Grashalme für die Grafikstufen Hoch und Ultra: kleine Büschel auf den Wiesen-Dreiecken eines Feldes.
// Ein Halm = 5 Punkte (Fuß links/rechts, Mitte links/rechts, Spitze), Farbe vom Boden darunter.
import * as THREE from 'three';
import { mulberry32 } from './geo.js';

// tris: [ax, ay, az, bx, by, bz, cx, cy, cz, dichte, r, g, b] je Dreieck (Feld-lokal), siehe terrain.js
// density: Büschel je Flächeneinheit bei voller Dichte
export function grassGeometry(tris, density, seed) {
  const rng = mulberry32(seed);
  const pos = [], col = [], tip = [], idx = [];
  const base = new THREE.Color(), mid = new THREE.Color(), top = new THREE.Color();
  const DRY = new THREE.Color('#d8c67a');
  let v = 0;
  const vert = (x, y, z, c, t) => { pos.push(x, y, z); col.push(c.r * 255, c.g * 255, c.b * 255); tip.push(t * 255); return v++; };
  for (let t = 0; t < tris.length; t += 13) {
    const ax = tris[t], ay = tris[t + 1], az = tris[t + 2];
    const bx = tris[t + 3], by = tris[t + 4], bz = tris[t + 5];
    const cx = tris[t + 6], cy = tris[t + 7], cz = tris[t + 8];
    const area = 0.5 * Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az));
    const want = area * density * tris[t + 9];
    const n = Math.floor(want) + (rng() < want % 1 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      let u = rng(), w = rng();
      if (u + w > 1) { u = 1 - u; w = 1 - w; }
      const px = ax + (bx - ax) * u + (cx - ax) * w;
      const py = ay + (by - ay) * u + (cy - ay) * w;
      const pz = az + (bz - az) * u + (cz - az) * w;
      const shade = 0.82 + rng() * 0.3;
      const dry = rng() < 0.18 ? 0.35 + rng() * 0.4 : 0;
      base.setRGB(tris[t + 10], tris[t + 11], tris[t + 12]).multiplyScalar(0.55);
      mid.setRGB(tris[t + 10], tris[t + 11], tris[t + 12]).multiplyScalar(0.92 * shade).lerp(DRY, dry * 0.5);
      top.setRGB(tris[t + 10], tris[t + 11], tris[t + 12]).multiplyScalar(1.18 * shade).lerp(DRY, dry);
      // Büschel aus drei Halmen
      for (let k = 0; k < 3; k++) {
        const oa = rng() * Math.PI * 2, od = rng() * 0.012;
        const x0 = px + Math.cos(oa) * od, z0 = pz + Math.sin(oa) * od, y0 = py - 0.004;
        const h = 0.028 + rng() * 0.042, wd = 0.005 + rng() * 0.004;
        const face = rng() * Math.PI, lean = rng() * Math.PI * 2, lk = 0.2 + rng() * 0.4;
        const wx = Math.cos(face) * wd, wz = Math.sin(face) * wd;
        const lx = Math.cos(lean) * h * lk, lz = Math.sin(lean) * h * lk;
        const b1 = vert(x0 - wx, y0, z0 - wz, base, 0), b2 = vert(x0 + wx, y0, z0 + wz, base, 0);
        const m1 = vert(x0 - wx * 0.6 + lx * 0.3, y0 + h * 0.5, z0 - wz * 0.6 + lz * 0.3, mid, 0.5);
        const m2 = vert(x0 + wx * 0.6 + lx * 0.3, y0 + h * 0.5, z0 + wz * 0.6 + lz * 0.3, mid, 0.5);
        const tp = vert(x0 + lx, y0 + h, z0 + lz, top, 1);
        idx.push(b1, b2, m2, b1, m2, m1, m1, m2, tp);
      }
    }
  }
  if (!v) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Uint8BufferAttribute(col, 3, true));
  g.setAttribute('aTip', new THREE.Uint8BufferAttribute(tip, 1, true));
  g.setIndex(v > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
