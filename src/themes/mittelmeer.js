// Land "Mittelmeer": Sommer an der Küste – goldene Kornfelder mit Zypressen, silbrige Olivenhaine,
// Dörfer mit Terrakotta-Dächern und Fensterläden, türkises Meer, helle Kalkfelsen und Lavendelfelder.
// Kultur aus dem ganzen Mittelmeerraum: Trulli, Windmühlen, weiße Kapellen mit blauen Kuppeln,
// Tempelruinen, Aquädukt, Amphitheater, Ölmühle, Fischerhafen.
import * as THREE from 'three';
import { pick, inHex, loc, segment, geoDetail } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { gh, footing, boulders, windowAt, adaptiveRim, flowerPatches, nearType } from './kit.js';

const WHITE = '#f6f3ec';
const TERRA = ['#b5562f', '#c0643a', '#a84f2c', '#b8603e'];
const WALLS = ['#f1e3c6', '#e8c88f', '#f4efe6', '#e7b9a0', '#d99a6c', '#f0d7a8', '#f4efe6', '#e9d3b0'];
const SHUTTERS = ['#3f7a5a', '#3d6fa8', '#4f8a6a', '#2f5f8f', '#7a8f9a'];
const STONE = '#cdbf9f', STONE_D = '#ad9f80';
const CYPRESS = ['#2f5a3a', '#335f3c', '#2a5236'];
const OLIVE_LEAF = ['#8a9a6a', '#9aaa78', '#7f9160'];
const LAV = ['#7b5cb8', '#8565c2', '#7354ad'];
const LAV_TOP = ['#9c80d8', '#a68ae0'];
const ROAD = '#d3c6a8', ROAD_EDGE = '#b0a183';
const SKIN = '#e9b98f';
const CLOTHES = ['#c0392b', '#2f62b0', '#f2c14e', '#3f8a55', '#f6f3ec', '#e07b39', '#7d5aa6'];
const BLUE = '#2f62b0';
const SEA = '#2a9bb5', FOUNTAIN = '#5fb8cf';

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
// Stab zwischen zwei Punkten im Raum
function rod(b, color, x1, y1, z1, x2, y2, z2, th, form = 'cyl6') {
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, len = Math.hypot(dx, dy, dz);
  if (len < 1e-5) return;
  b.add(form, color, x1, y1, z1, th, len, th, Math.atan2(dz, -dx), 0, Math.acos(Math.max(-1, Math.min(1, dy / len))));
}
// liegender Zylinder, zentriert bei (x, z), Achse entlang der lokalen x-Richtung von ry; y = Höhe der Achse
function lying(b, form, color, x, y, z, diam, len, ry) {
  const p = loc(x, z, ry, len / 2, 0);
  b.add(form, color, p.x, y, p.z, diam, len, diam, ry, 0, Math.PI / 2);
}
// runde Scheibe, die nach lokal +z (Richtung ry) schaut; (x, y, z) = Mitte der Rückseite
function disc(b, color, x, y, z, d, th, ry) {
  b.add('cyl8', color, x, y, z, d, th, d, ry + Math.PI / 2, 0, Math.PI / 2);
}
// Punkt im lokalen Objektraum: erst um z kippen (tilt), dann um y drehen (ry)
function tf(x, y, z, ry, tilt, lx, ly, lz) {
  const X = lx * Math.cos(tilt) - ly * Math.sin(tilt);
  const Y = lx * Math.sin(tilt) + ly * Math.cos(tilt);
  return { x: x + X * Math.cos(ry) + lz * Math.sin(ry), y: y + Y, z: z - X * Math.sin(ry) + lz * Math.cos(ry) };
}
// Achse einer Reihe von Feldern: Richtung, Normale, Punkt bei (t entlang, o quer)
function lineAxis(pts) {
  const a = pts[0], e = pts[pts.length - 1];
  const ang = Math.atan2(e.z - a.z, e.x - a.x);
  const ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
  const P = (t, o = 0) => ({ x: ux * t + nx * o, z: uz * t + nz * o });
  const along = (p) => p.x * ux + p.z * uz;
  return { ang, ry: -ang, P, along, t0: along(a), t1: along(e) };
}
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 1.9;
function adjacentPairs(pts) {
  const res = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (near(pts[i], pts[j])) res.push([pts[i], pts[j]]);
  return res;
}

// Sechseck-Keile: in welchem Keil liegt ein Punkt, wie weit ist es bis zu dessen Außenkante
const EDGE_A = [0, 1, 2, 3, 4, 5].map(edgeAngle);
function wedgeOf(x, z) {
  const a = Math.atan2(z, x);
  let best = 0, bd = 9;
  for (let i = 0; i < 6; i++) {
    let d = Math.abs(a - EDGE_A[i]);
    if (d > Math.PI) d = 2 * Math.PI - d;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
const edgeDist = (x, z, i) => 0.866 - (x * Math.cos(EDGE_A[i]) + z * Math.sin(EDGE_A[i]));
// halbe Breite eines Sechsecks (Spitze oben) mit Umkreis R in der Höhe z
const hexHalf = (z, R) => (Math.abs(z) <= R / 2 ? 0.866 * R : Math.max(0, 1.732 * (R - Math.abs(z))));

function person(b, x, y, z, rng, s = 1, color) {
  const c = color || pick(rng, CLOTHES), ry = rng() * 6;
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.02 * s, 0); b.add('cyl6', '#2f3440', l.x, y, l.z, 0.032 * s, 0.09 * s, 0.032 * s); }
  b.add('cyl16', c, x, y + 0.085 * s, z, 0.085 * s, 0.11 * s, 0.065 * s);
  for (const k of [-1, 1]) { const l = loc(x, z, ry, k * 0.05 * s, 0); b.add('cyl6', c, l.x, y + 0.1 * s, l.z, 0.024 * s, 0.09 * s, 0.024 * s, 0, 0, k * 0.12); }
  b.add('sphere', SKIN, x, y + 0.235 * s, z, 0.065 * s);
  b.add('sphere', pick(rng, ['#3a2a20', '#8a6a3a', '#d8b878', '#2a2520']), x, y + 0.255 * s, z, 0.068 * s, 0.04 * s, 0.068 * s);
}

// Zypresse: schmal und spitz, dunkelgrün
function cypress(b, x, y, z, s, rng) {
  const g = pick(rng, CYPRESS);
  b.add('cyl6', '#5a4330', x, y, z, 0.05 * s, 0.14 * s, 0.05 * s);
  b.add('sphere', g, x, y + 0.48 * s, z, 0.24 * s, 0.8 * s, 0.24 * s, rng() * 6);
  b.add('cone6', g, x, y + 0.7 * s, z, 0.16 * s, 0.42 * s, 0.16 * s);
}

// Pinie: schräger, kahler Stamm, flacher Schirm
function stonePine(b, x, y, z, s, rng) {
  const ry = rng() * 6, lean = 0.12 + rng() * 0.12;
  const t = loc(x, z, ry, lean * s, 0);
  rod(b, '#6b5240', x, y, z, t.x, y + 0.82 * s, t.z, 0.06 * s);
  const g = pick(rng, ['#3f6b3a', '#476f3c', '#3a6236']);
  b.add('sphere', g, t.x, y + 0.9 * s, t.z, 0.78 * s, 0.22 * s, 0.7 * s, ry);
  const u = loc(t.x, t.z, ry, -0.1 * s, 0.06 * s);
  b.add('sphere', g, u.x, y + 0.99 * s, u.z, 0.52 * s, 0.16 * s, 0.48 * s, ry + 0.7);
}

// Olivenbaum: knorriger, geteilter Stamm, lockere silbrig-grüne Krone
function oliveTree(b, x, y, z, s, rng) {
  const ry = rng() * 6;
  const bark = pick(rng, ['#6b5a48', '#74624e', '#5f5040']);
  const a = loc(x, z, ry, 0.05 * s, 0), t = loc(x, z, ry, -0.05 * s, 0.04 * s), br = loc(x, z, ry, 0.17 * s, -0.06 * s);
  rod(b, bark, x, y, z, a.x, y + 0.2 * s, a.z, 0.1 * s);
  rod(b, bark, a.x, y + 0.18 * s, a.z, t.x, y + 0.38 * s, t.z, 0.075 * s);
  rod(b, bark, a.x, y + 0.18 * s, a.z, br.x, y + 0.34 * s, br.z, 0.06 * s);
  const c1 = pick(rng, OLIVE_LEAF), c2 = pick(rng, OLIVE_LEAF);
  b.add('sphere', c1, t.x, y + 0.47 * s, t.z, 0.5 * s, 0.3 * s, 0.46 * s, ry);
  b.add('sphere', c2, br.x, y + 0.42 * s, br.z, 0.38 * s, 0.24 * s, 0.34 * s, ry + 1);
  b.add('sphere', c1, (t.x + br.x) / 2, y + 0.57 * s, (t.z + br.z) / 2, 0.3 * s, 0.2 * s, 0.3 * s, ry + 2);
}

// Zitronenbaum: runde dunkle Krone mit gelben Früchten
function lemonTree(b, x, y, z, s, rng) {
  b.add('cyl6', '#6b5240', x, y, z, 0.05 * s, 0.24 * s, 0.05 * s);
  b.add('sphere', pick(rng, ['#3f7a3a', '#467f3c', '#3a7036']), x, y + 0.36 * s, z, 0.4 * s, 0.34 * s, 0.4 * s, rng() * 6);
  for (let i = 0; i < 5; i++) {
    const a = rng() * Math.PI * 2, h = 0.26 + rng() * 0.18;
    b.add('sphere', '#f4d03f', x + Math.cos(a) * 0.19 * s, y + h * s, z + Math.sin(a) * 0.19 * s, 0.06 * s, 0.07 * s, 0.06 * s);
  }
}

// Feigenkaktus: flache, grüne Ohren übereinander
function opuntia(b, x, y, z, s, rng) {
  const ry = rng() * 6;
  b.add('sphere', '#6f9a4a', x, y + 0.1 * s, z, 0.18 * s, 0.22 * s, 0.06 * s, ry);
  for (const [lx, h, r] of [[-0.08, 0.26, 0.5], [0.08, 0.27, -0.5], [0, 0.38, 0]]) {
    const p = loc(x, z, ry, lx * s, 0);
    b.add('sphere', '#7aa552', p.x, y + h * s, p.z, 0.14 * s, 0.17 * s, 0.05 * s, ry, 0, r);
  }
  b.add('sphere', '#d9534f', x, y + 0.47 * s, z, 0.04 * s);
}

// Agave: Rosette aus spitzen, blaugrünen Blättern
function agave(b, x, y, z, s, rng) {
  const t = rng() * 6;
  for (let i = 0; i < 7; i++) {
    const a = t + (i / 7) * Math.PI * 2;
    b.add('cone4', pick(rng, ['#7fa08f', '#8aab98', '#729485']), x + Math.cos(a) * 0.03 * s, y, z + Math.sin(a) * 0.03 * s, 0.05 * s, 0.24 * s, 0.03 * s, -a, 0, 0.75);
  }
  b.add('cone4', '#729485', x, y, z, 0.05 * s, 0.22 * s, 0.05 * s);
}

// Strohballen (gerollt)
function bale(b, x, y, z, ry, s = 1) {
  lying(b, 'cyl8', '#d8b25a', x, y + 0.09 * s, z, 0.18 * s, 0.15 * s, ry);
}

// Amphore: bauchig, mit Hals und Henkeln
function amphora(b, x, y, z, s = 1, col = '#c27a4a') {
  b.add('sphere', col, x, y + 0.11 * s, z, 0.14 * s, 0.2 * s, 0.14 * s);
  b.add('cyl6', col, x, y + 0.18 * s, z, 0.06 * s, 0.1 * s, 0.06 * s);
  b.add('cyl6', col, x, y + 0.27 * s, z, 0.08 * s, 0.02 * s, 0.08 * s);
  for (const s2 of [-1, 1]) b.add('box', col, x + s2 * 0.045 * s, y + 0.2 * s, z, 0.015 * s, 0.07 * s, 0.015 * s, 0, 0, -s2 * 0.4);
}

// Fenster mit Läden an der Vorderseite (lokal +z bei lz)
function frontWindow(b, x, z, ry, lx, lz, y, sh, lit, s = 1) {
  const g = loc(x, z, ry, lx, lz + 0.006);
  b.add('box', lit ? '#ffd45e' : '#3a3430', g.x, y, g.z, 0.05 * s, 0.07 * s, 0.012, ry);
  for (const k of [-1, 1]) { const p = loc(x, z, ry, lx + k * 0.042 * s, lz + 0.008); b.add('box', sh, p.x, y - 0.002, p.z, 0.026 * s, 0.075 * s, 0.01, ry); }
}

// Haus am Mittelmeer: verputzt, Fensterläden, flaches Ziegeldach oder Dachterrasse, Blumen am Fenster.
// Vorderseite zeigt nach lokal +z. opt: { body, roof, shutter, flat }
function medHouse(b, x, y, z, w, d, h, ry, rng, opt = {}) {
  const body = opt.body || pick(rng, WALLS);
  const sh = opt.shutter || pick(rng, SHUTTERS);
  const flat = opt.flat ?? rng() < 0.25;
  b.add('box', body, x, y, z, w, h, d, ry);
  if (flat) {
    // Dachterrasse mit Brüstung, manchmal Pergola mit Wein
    b.add('box', '#e9e2d4', x, y + h, z, w + 0.02, 0.035, d + 0.02, ry);
    if (rng() < 0.4) {
      const p = loc(x, z, ry, w * 0.2, 0);
      b.add('sphere', '#5f8a3a', p.x, y + h + 0.1, p.z, w * 0.45, 0.06, d * 0.6, ry);
      for (const k of [-1, 1]) { const q = loc(x, z, ry, w * 0.2 + k * w * 0.2, d * 0.25); b.add('cyl6', '#6b4a33', q.x, y + h, q.z, 0.018, 0.1, 0.018); }
    }
  } else {
    b.add('roof', opt.roof || pick(rng, TERRA), x, y + h, z, w * 1.1, Math.min(0.15, w * 0.42), d * 1.1, ry);
  }
  const floors = Math.max(1, Math.round(h / 0.18));
  for (let f = 0; f < floors; f++) {
    const yy = y + (h * (f + 0.55)) / floors - 0.035;
    for (const sx of [-0.24, 0.24]) {
      if (f === 0 && sx < 0) continue;
      frontWindow(b, x, z, ry, sx * w, d / 2, yy, sh, rng() < 0.3);
      if (f > 0 && rng() < 0.35) { const p = loc(x, z, ry, sx * w, d / 2 + 0.03); b.add('sphere', pick(rng, ['#d2453a', '#e0609a', '#f2f2f2']), p.x, yy - 0.05, p.z, 0.07, 0.04, 0.035, ry); }
    }
    // Seitenfenster
    const s = loc(x, z, ry, w / 2 + 0.006, 0);
    b.add('box', rng() < 0.3 ? '#ffd45e' : '#3a3430', s.x, yy, s.z, 0.012, 0.065, 0.045, ry);
  }
  const door = loc(x, z, ry, -0.24 * w, d / 2 + 0.006);
  b.add('box', opt.door || pick(rng, ['#5a3d2b', '#3d6fa8', '#3f7a5a']), door.x, y, door.z, 0.075, Math.min(0.14, h * 0.6), 0.012, ry);
  if (!flat && rng() < 0.6) { const c = loc(x, z, ry, w * 0.26, -d * 0.18); b.add('box', '#d8c6a4', c.x, y + h + 0.03, c.z, 0.05, 0.1, 0.05, ry); }
}

// Bauernhaus aus Naturstein mit Taubenturm
function farmhouse(b, x, y, z, ry, rng, s = 1) {
  const wall = pick(rng, ['#d9c3a0', '#e0c9a0', '#cdb38c']);
  const roof = pick(rng, TERRA);
  b.add('box', wall, x, y, z, 0.5 * s, 0.28 * s, 0.32 * s, ry);
  b.add('roof', roof, x, y + 0.28 * s, z, 0.36 * s, 0.12 * s, 0.56 * s, ry + Math.PI / 2);
  const t = loc(x, z, ry, 0.3 * s, -0.04 * s);
  b.add('box', wall, t.x, y, t.z, 0.18 * s, 0.44 * s, 0.18 * s, ry);
  b.add('cone4', roof, t.x, y + 0.44 * s, t.z, 0.27 * s, 0.12 * s, 0.27 * s, ry + Math.PI / 4);
  const sh = pick(rng, SHUTTERS);
  for (const lx of [-0.14, 0.06]) frontWindow(b, x, z, ry, lx * s, 0.16 * s, y + 0.17 * s, sh, rng() < 0.3, s);
  const d = loc(x, z, ry, -0.02 * s, 0.166 * s);
  b.add('box', '#5a3d2b', d.x, y, d.z, 0.07 * s, 0.13 * s, 0.012, ry);
}

// Trullo: weißer Rundbau mit Kegeldach aus grauen Steinplatten
function trullo(b, x, y, z, s, rng, ry = 0) {
  b.add('cyl8', '#efe9dc', x, y, z, 0.36 * s, 0.22 * s, 0.36 * s);
  b.add('cone8', pick(rng, ['#8f8a80', '#9a948a', '#857f75']), x, y + 0.21 * s, z, 0.4 * s, 0.36 * s, 0.4 * s);
  b.add('sphere', '#efe9dc', x, y + 0.58 * s, z, 0.07 * s);
  const d = loc(x, z, ry, 0, 0.17 * s);
  b.add('box', '#5a3d2b', d.x, y, d.z, 0.08 * s, 0.13 * s, 0.02, ry);
}

// Glockenturm (Campanile) mit Uhr
function campanile(b, x, y, z, ry, s = 1, wall = '#e3c79a') {
  b.add('box', wall, x, y, z, 0.2 * s, 0.86 * s, 0.2 * s, ry);
  for (const [lx, lz, r2] of [[0, 0.101, 0], [0, -0.101, 0], [0.101, 0, Math.PI / 2], [-0.101, 0, Math.PI / 2]]) {
    const p = loc(x, z, ry, lx * s, lz * s);
    b.add('box', '#3a3430', p.x, y + 0.64 * s, p.z, 0.09 * s, 0.14 * s, 0.01, ry + r2);
  }
  b.add('sphere', '#b88a3a', x, y + 0.7 * s, z, 0.07 * s);
  b.add('box', '#d8b98a', x, y + 0.86 * s, z, 0.24 * s, 0.04 * s, 0.24 * s, ry);
  b.add('cone4', '#b5562f', x, y + 0.9 * s, z, 0.27 * s, 0.22 * s, 0.27 * s, ry + Math.PI / 4);
  const cl = loc(x, z, ry, 0, 0.1 * s);
  disc(b, WHITE, cl.x, y + 0.46 * s, cl.z, 0.1 * s, 0.01, ry);
}

// Brunnen mit zwei Schalen
function fountain(b, x, y, z, s = 1) {
  b.add('cyl8', STONE, x, y, z, 0.6 * s, 0.1 * s, 0.6 * s);
  b.add('cyl8', FOUNTAIN, x, y + 0.095 * s, z, 0.52 * s, 0.012, 0.52 * s);
  b.add('cyl8', STONE, x, y, z, 0.09 * s, 0.32 * s, 0.09 * s);
  b.add('cyl8', STONE, x, y + 0.3 * s, z, 0.26 * s, 0.05 * s, 0.26 * s);
  b.add('cyl8', FOUNTAIN, x, y + 0.345 * s, z, 0.2 * s, 0.01, 0.2 * s);
  b.add('sphere', '#cfeef7', x, y + 0.43 * s, z, 0.05 * s, 0.14 * s, 0.05 * s);
}

// Windmühle wie auf den Inseln: weißer Rundturm, Holzdach, acht Speichen mit Segeltuch
function windmill(b, x, y, z, ry, s, rng) {
  b.add('cyl8', WHITE, x, y, z, 0.42 * s, 0.62 * s, 0.42 * s);
  b.add('cone8', '#8a6a44', x, y + 0.61 * s, z, 0.46 * s, 0.24 * s, 0.46 * s);
  const d = loc(x, z, ry, 0, 0.2 * s);
  b.add('box', BLUE, d.x, y, d.z, 0.1 * s, 0.17 * s, 0.02, ry);
  const w = loc(x, z, ry, 0.08 * s, 0.19 * s);
  b.add('box', BLUE, w.x, y + 0.36 * s, w.z, 0.06 * s, 0.07 * s, 0.02, ry + 0.4);
  const hub = loc(x, z, ry, 0, 0.27 * s), hy = y + 0.6 * s;
  rod(b, '#6b4a33', x, hy, z, hub.x, hy, hub.z, 0.04 * s);
  b.add('sphere', '#6b4a33', hub.x, hy, hub.z, 0.07 * s);
  const tx = Math.cos(ry), tz = -Math.sin(ry);
  const spin = rng() * 6, R = 0.5 * s;
  for (let i = 0; i < 8; i++) {
    const a = spin + (i * Math.PI) / 4;
    rod(b, '#6b4a33', hub.x, hy, hub.z, hub.x + tx * Math.cos(a) * R, hy + Math.sin(a) * R, hub.z + tz * Math.cos(a) * R, 0.016 * s);
    const a2 = a + 0.2, r0 = 0.1 * s, r1 = 0.42 * s;
    rod(b, '#f4f1ea', hub.x + tx * Math.cos(a2) * r0, hy + Math.sin(a2) * r0, hub.z + tz * Math.cos(a2) * r0,
      hub.x + tx * Math.cos(a + 0.12) * r1, hy + Math.sin(a + 0.12) * r1, hub.z + tz * Math.cos(a + 0.12) * r1, 0.055 * s, 'box');
  }
}

function fishingBoat(b, rng, x, y, z, ry, s = 1) {
  b.add('box', pick(rng, ['#2f62b0', '#c0392b', WHITE, '#3f8a6a', '#e0a030']), x, y - 0.03, z, 0.17 * s, 0.08 * s, 0.42 * s, ry);
  b.add('box', pick(rng, ['#f2c14e', '#ffffff', '#c0392b', '#2f62b0']), x, y + 0.04 * s, z, 0.175 * s, 0.018 * s, 0.425 * s, ry);
  const c = loc(x, z, ry, 0, -0.07 * s);
  b.add('box', WHITE, c.x, y + 0.05 * s, c.z, 0.11 * s, 0.08 * s, 0.11 * s, ry);
  const m = loc(x, z, ry, 0, 0.1 * s);
  b.add('cyl6', '#6b4a33', m.x, y + 0.05 * s, m.z, 0.015 * s, 0.22 * s, 0.015 * s);
}

function sailboat(b, rng, x, y, z, ry, s = 1, sail = '#ffffff') {
  b.add('box', WHITE, x, y - 0.03, z, 0.2 * s, 0.1 * s, 0.55 * s, ry);
  b.add('box', '#3b4a5c', x, y + 0.05 * s, z, 0.21 * s, 0.03 * s, 0.56 * s, ry);
  b.add('cyl6', '#e8e2d4', x, y, z, 0.025 * s, 0.78 * s, 0.025 * s);
  const p = loc(x, z, ry, 0, -0.1 * s);
  b.add('roof', sail, p.x, y + 0.12 * s, p.z, 0.02 * s, 0.62 * s, 0.3 * s, ry);
  const f = loc(x, z, ry, 0, 0.12 * s);
  b.add('roof', pick(rng, ['#ffffff', '#f6f3ec']), f.x, y + 0.12 * s, f.z, 0.02 * s, 0.5 * s, 0.18 * s, ry);
}

function gull(b, x, y, z, ry) {
  for (const s of [-1, 1]) { const p = loc(x, z, ry, s * 0.045, 0); b.add('box', '#ffffff', p.x, y, p.z, 0.1, 0.01, 0.035, ry, 0, s * 0.35); }
}

function goat(b, x, y, z, ry, s = 1, col = '#f1ece2') {
  const P = (lx, lz) => loc(x, z, ry, lx * s, lz * s);
  b.add('box', col, x, y + 0.08 * s, z, 0.08 * s, 0.08 * s, 0.17 * s, ry);
  for (const [lx, lz] of [[-0.025, -0.06], [0.025, -0.06], [-0.025, 0.06], [0.025, 0.06]]) { const p = P(lx, lz); b.add('box', '#5a4a3a', p.x, y, p.z, 0.02 * s, 0.09 * s, 0.02 * s, ry); }
  const h = P(0, 0.1);
  b.add('box', col, h.x, y + 0.14 * s, h.z, 0.06 * s, 0.07 * s, 0.07 * s, ry);
  b.add('cone4', '#6b5a48', h.x, y + 0.2 * s, h.z, 0.05 * s, 0.07 * s, 0.03 * s, ry);
}

function donkey(b, x, y, z, ry, s = 1) {
  const col = '#8a7f74', P = (lx, lz) => loc(x, z, ry, lx * s, lz * s);
  b.add('box', col, x, y + 0.12 * s, z, 0.11 * s, 0.11 * s, 0.24 * s, ry);
  for (const [lx, lz] of [[-0.035, -0.08], [0.035, -0.08], [-0.035, 0.08], [0.035, 0.08]]) { const p = P(lx, lz); b.add('box', '#5a524a', p.x, y, p.z, 0.025 * s, 0.13 * s, 0.025 * s, ry); }
  const n = P(0, 0.14);
  b.add('box', col, n.x, y + 0.2 * s, n.z, 0.07 * s, 0.1 * s, 0.09 * s, ry);
  for (const k of [-1, 1]) { const e = P(k * 0.02, 0.13); b.add('box', col, e.x, y + 0.29 * s, e.z, 0.015 * s, 0.07 * s, 0.02 * s, ry, 0, k * 0.2); }
}

// Café-Schirm mit Tisch und Stühlen
function parasol(b, x, y, z, rng, col) {
  b.add('cyl6', '#e9e2d4', x, y, z, 0.02, 0.3, 0.02);
  b.add('cone8', col || pick(rng, ['#d94a4a', '#f6f3ec', '#3f7a5a', '#e8a33a']), x, y + 0.26, z, 0.4, 0.1, 0.4);
  b.add('cyl8', WHITE, x, y, z, 0.14, 0.1, 0.14);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + rng(); b.add('box', '#6b4a33', x + Math.cos(a) * 0.12, y, z + Math.sin(a) * 0.12, 0.05, 0.07, 0.05, -a); }
}

// Lavendel-Busch-Reihe von x0 bis x1 in der Höhe lz (lokale Koordinaten eines Feldes)
function lavenderRun(b, rng, x0, x1, z, y, ox = 0, oz = 0) {
  const n = Math.max(1, Math.round((x1 - x0) / 0.36));
  const L = (x1 - x0) / n;
  const form = geoDetail() ? 'leaves' : 'sphere';
  for (let j = 0; j < n; j++) {
    const cx = x0 + L * (j + 0.5);
    b.add(form, pick(rng, LAV), ox + cx, y + 0.045, oz + z, L * 1.2, 0.13, 0.15, (rng() - 0.5) * 0.2);
    if (rng() < 0.5) b.add(form, pick(rng, LAV_TOP), ox + cx + (rng() - 0.5) * L * 0.4, y + 0.095, oz + z, L * 0.55, 0.06, 0.09, rng());
  }
}
// Reihen über ein ganzes Feld (Speziallandschaften), skip(x, z) lässt Platz frei
const ROW = 0.25;
function lavenderField(b, rng, cx, cz, y, skip = () => false, R = 0.94) {
  for (let k = -3; k <= 3; k++) {
    const z = k * ROW, hw = hexHalf(z, R) - 0.04;
    if (hw < 0.15) continue;
    let s0 = null;
    for (let x = -hw; x <= hw + 1e-6; x += 0.06) {
      const ok = !skip(cx + x, cz + z);
      if (ok && s0 == null) s0 = x;
      if ((!ok || x + 0.06 > hw + 1e-6) && s0 != null) { const e = ok ? x : x - 0.06; if (e - s0 > 0.12) lavenderRun(b, rng, s0, e, z, y, cx, cz); s0 = null; }
    }
  }
}

// ---------- Deko pro Feldart ----------
// c = { rng, top, pt(), raw(), ground(x,z) -> {h,s,e}, flatAt(x,z), frac, level, idxs, sides, nbSides, group, grow }

function decoWheat(b, c) {
  const { rng, top } = c;
  // Ähren-Büschel und Mohn
  for (let i = 0; i < count(c, 7 + rng() * 4); i++) {
    const [x, z] = c.pt();
    if (rng() < 0.72) {
      const g = pick(rng, ['#e2c36a', '#d4b050', '#ead07c']);
      for (let k = 0; k < 3; k++) b.add('cone4', g, x + (rng() - 0.5) * 0.07, top, z + (rng() - 0.5) * 0.07, 0.05, 0.12 + rng() * 0.06, 0.05, rng() * 6, (rng() - 0.5) * 0.3);
    } else {
      b.add('cyl6', '#5f7a34', x, top, z, 0.012, 0.07, 0.012);
      b.add('sphere', '#d63a2a', x, top + 0.075, z, 0.06, 0.035, 0.06);
    }
  }
  // große Kornfelder: leuchtende Mohnflecken, Kornblumen und Kamille
  if (c.grow > 0.3 && c.frac >= 0.5) {
    const k = c.grow * c.frac;
    flowerPatches(b, c, Math.round(2 + 6 * k), ['#d63a2a', '#d63a2a', '#c8301f', '#3f6bd9', '#f4f1ea'], { stem: '#6a7a3a', size: 1 + 0.4 * c.grow });
  }
  if (c.level === 6) {
    // Weizenmeer: Gutshof mit Zypressen und Strohballen
    const ry = rng() * 6;
    farmhouse(b, 0.1, top, -0.12, ry, rng, 1.1);
    for (const [lx, lz] of [[-0.42, 0.3], [-0.42, 0.06], [0.52, 0.32]]) { const p = loc(0.1, -0.12, ry, lx, lz); cypress(b, p.x, top, p.z, 0.55 + rng() * 0.12, rng); }
    for (let i = 0; i < 3; i++) { const [x, z] = c.pt(); if (Math.hypot(x - 0.1, z + 0.12) > 0.45) bale(b, x, top, z, rng() * 6); }
    return;
  }
  if (c.frac < 0.5) return;
  const r = rng();
  if (r < 0.3) {
    for (let i = 0; i < 2 + Math.floor(rng() * 3); i++) { const [x, z] = c.pt(); bale(b, x, top, z, rng() * 6, 0.9 + rng() * 0.2); }
  } else if (r < 0.55) {
    for (const [x, z] of spreadIn(c, 1 + Math.floor(rng() * 3), 0.2)) cypress(b, x, top, z, 0.5 + rng() * 0.2, rng);
  } else if (r < 0.68) {
    const [x, z] = c.pt();
    stonePine(b, x, top, z, 0.6 + rng() * 0.15, rng);
  } else if (r < 0.8) {
    // Trockenmauer
    const [x, z] = c.pt();
    const ry = rng() * 6;
    for (let i = 0; i < 6; i++) { const p = loc(x, z, ry, (i - 2.5) * 0.08, 0); b.add('rock', pick(rng, ['#c9bda5', '#b9ad94', '#d4c9b2']), p.x, top + 0.03, p.z, 0.09, 0.07, 0.08, rng() * 6); }
  }
}

function decoOlive(b, c) {
  const { rng, top } = c;
  const big = c.level === 6;
  const g = 1 + 0.5 * c.grow;
  const n = big ? 6 : count(c, c.level >= 3 ? 6 : 5 + rng() * 2);
  for (const [x, z] of spreadIn(c, n, (big ? 0.4 : 0.3) * (0.9 + 0.25 * c.grow))) {
    if (rng() < 0.12) { cypress(b, x, top, z, (0.55 + rng() * 0.15) * g, rng); continue; }
    oliveTree(b, x, top, z, (big ? 1.05 + rng() * 0.3 : 0.75 + rng() * 0.25) * g, rng);
    // Hain passt sich an: Lavendel unter den Bäumen neben Lavendelfeldern, Mohn neben Kornfeldern
    const lv = nearType(c, x, z, ['lavender']), wh = nearType(c, x, z, ['wheat']);
    if (rng() < lv) for (let k = 0; k < 3; k++) { const a = rng() * 6; b.add('sphere', pick(rng, LAV), x + Math.cos(a) * 0.2, top + 0.03, z + Math.sin(a) * 0.2, 0.12, 0.08, 0.12); }
    else if (rng() < wh) for (let k = 0; k < 4; k++) { const a = rng() * 6; b.add('sphere', '#d63a2a', x + Math.cos(a) * 0.22, top + 0.06, z + Math.sin(a) * 0.22, 0.045, 0.025, 0.045); }
  }
  // Boden: Steine, Feigenkaktus, Netze unter den Bäumen
  for (let i = 0; i < count(c, 2); i++) {
    const [x, z] = c.pt();
    const r = rng();
    if (r < 0.45) b.add('rock', pick(rng, ['#c9bda5', '#b9ad94']), x, top + 0.03, z, 0.1, 0.07, 0.09, rng() * 6);
    else if (r < 0.65 && c.frac >= 0.5) opuntia(b, x, top, z, 0.8, rng);
    else b.add('box', '#4a6b4e', x, top, z, 0.3, 0.008, 0.26, rng() * 6);
  }
  if (big && rng() < 0.6) { const [x, z] = c.pt(); trullo(b, x, top, z, 0.9, rng, rng() * 6); }
}

// Dorf: Gassen zu benachbarten Dörfern (sonst Ausfallstraßen), Häuser stehen an den Gassen
function decoVillage(b, c) {
  const { rng, top } = c;
  const own = c.idxs;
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
  b.add('cyl8', ROAD_EDGE, hx, top - 0.004, hz, rw + 0.14, 0.014, rw + 0.14);
  b.add('cyl8', ROAD, hx, top, hz, rw + 0.09, 0.014, rw + 0.09);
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
    // Altstadt: Glockenturm und Brunnen an der Piazza
    campanile(b, 0.34, top, 0.24, facing(0.34, 0.24), 1.05);
    fountain(b, hx, top, hz, 0.55);
  }
  const g = c.grow;
  const n = c.level === 6 ? 4 : count(c, 3 + rng() * 1.5 + g);
  const pts = spreadIn(c, n, 0.3 + 0.16 * g, (x, z) => {
    const d = nearRoad(x, z);
    return d > rw / 2 + 0.15 + 0.12 * g && d < 0.5 + 0.1 * g && (c.level !== 6 || Math.hypot(x - 0.34, z - 0.24) > 0.28);
  });
  for (const [x, z] of pts) {
    // große Dörfer werden zur Altstadt: breite, hohe Häuser mit vielen Stockwerken
    const w = (0.24 + rng() * 0.08) * (1 + 0.75 * g);
    const h = (0.18 + rng() * 0.06) * (1 + 3.2 * g * g * (0.55 + rng() * 0.45));
    medHouse(b, x, top, z, w, (0.22 + rng() * 0.06) * (1 + 0.6 * g), h, facing(x, z), rng);
  }
  if (c.frac >= 0.5 && rng() < 0.5) {
    const [x, z] = c.pt();
    if (nearRoad(x, z) > 0.2) { if (rng() < 0.5) cypress(b, x, top, z, 0.5, rng); else lemonTree(b, x, top, z, 0.7, rng); }
  }
}

function decoSea(b, c) {
  const { rng, top } = c;
  if (c.level === 6) {
    // Blaue Bucht: Yacht, Fischerboote oder Felsinsel mit Kapelle
    const v = rng();
    const [x, z] = c.pt();
    if (v < 0.4) sailboat(b, rng, x, top, z, rng() * 6, 1.1);
    else if (v < 0.7) { for (let i = 0; i < 3; i++) { const [px, pz] = c.pt(); fishingBoat(b, rng, px, top, pz, rng() * 6, 1); } }
    else {
      b.add('rock', '#d8cdb5', x, top - 0.06, z, 0.62, 0.24, 0.52, rng() * 6);
      b.add('box', WHITE, x, top + 0.08, z, 0.16, 0.14, 0.2, 0.4);
      b.add('sphere', BLUE, x, top + 0.22, z, 0.12, 0.1, 0.12);
    }
    return;
  }
  const r = rng();
  if (c.frac >= 0.5 && r < 0.25) { const [x, z] = c.pt(); fishingBoat(b, rng, x, top, z, rng() * 6); }
  else if (r < 0.42) {
    // Klippe mit Möwe
    const [x, z] = c.pt();
    b.add('rock', pick(rng, ['#d8cdb5', '#c9bda5']), x, top - 0.04, z, 0.22 + rng() * 0.15, 0.12, 0.18 + rng() * 0.1, rng() * 6);
    if (rng() < 0.5) gull(b, x, top + 0.12, z, rng() * 6);
  } else if (r < 0.55) {
    // Bojen
    for (let i = 0; i < 2; i++) { const [x, z] = c.pt(); b.add('sphere', pick(rng, ['#e8552f', '#f6f3ec']), x, top + 0.01, z, 0.07); }
  }
}

// Kalkfelsen: das Relief ist das Gebirge (terrain.js). Hier Macchia, Agaven, Pinien, Ziegen und Turmruinen.
function decoRock(b, c) {
  const { rng } = c;
  for (let i = 0; i < count(c, 4); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.e > 0.9 || g.s > 0.05) continue;
    const r = rng();
    // Berg passt sich an: Lavendelpolster neben Lavendel, mehr Pinien und Oliven neben Hain und Feld
    const lv = nearType(c, x, z, ['lavender']), gr = nearType(c, x, z, ['olive', 'wheat']);
    if (g.e < 0.4 + 0.3 * gr && r < 0.3 + 0.3 * gr) { if (rng() < 0.5 * gr) oliveTree(b, x, g.h - 0.02, z, 0.55 + rng() * 0.15, rng); else stonePine(b, x, g.h - 0.02, z, 0.45 + rng() * 0.12, rng); }
    else if (r < 0.6 && rng() < lv) { b.add('sphere', pick(rng, LAV), x, g.h + 0.02, z, 0.16 + rng() * 0.08, 0.1, 0.14, rng() * 6); b.add('sphere', pick(rng, LAV_TOP), x, g.h + 0.07, z, 0.11, 0.05, 0.1); }
    else if (r < 0.6) b.add('sphere', pick(rng, ['#4f6b3a', '#5a7440', '#566f3c']), x, g.h + 0.02, z, 0.18 + rng() * 0.1, 0.1, 0.16, rng() * 6);
    else if (r < 0.8) agave(b, x, g.h - 0.01, z, 0.8 + rng() * 0.3, rng);
    else { const s = 0.1 + rng() * 0.1; b.add('rock', pick(rng, ['#cbbfa8', '#bcb09a', '#d8cdb5']), x, g.h - 0.02, z, s, s * 0.8, s, rng() * 6); }
  }
  // Hänge neben Lavendel blühen, neben dem Hain wachsen Oliven und Pinien hinauf
  for (let i = 0; i < count(c, 16); i++) {
    const [x, z] = c.raw();
    const lv = nearType(c, x, z, ['lavender']), ol = nearType(c, x, z, ['olive', 'wheat']);
    if (rng() > Math.max(lv, ol)) continue;
    const g = c.ground(x, z);
    if (g.e > 1.6 || g.s > 0.05) continue;
    if (lv >= ol) { b.add('sphere', pick(rng, LAV), x, g.h + 0.01, z, 0.15, 0.09, 0.13, rng() * 6); b.add('sphere', pick(rng, LAV_TOP), x, g.h + 0.06, z, 0.1, 0.05, 0.09); }
    else if (rng() < 0.6) oliveTree(b, x, g.h - 0.02, z, 0.5 + rng() * 0.15, rng);
    else stonePine(b, x, g.h - 0.02, z, 0.42 + rng() * 0.1, rng);
  }
  if (c.frac === 1) {
    let best = null;
    for (let i = 0; i < 12; i++) { const [x, z] = inHex(rng, 0.5); const g = c.ground(x, z); if (!best || g.h > best[2]) best = [x, z, g.h, g.e]; }
    if (best && best[3] > 1.5) {
      // Turmruine auf dem Gipfel
      const [x, z, h] = best;
      b.add('cyl8', '#cbbfa8', x, h - 0.06, z, 0.24, 0.3, 0.24);
      b.add('box', '#bcb09a', x + 0.06, h + 0.22, z, 0.08, 0.1, 0.06, 0.3);
      b.add('box', '#3a3430', x, h + 0.08, z + 0.115, 0.05, 0.08, 0.012);
    } else if (best && best[3] > 0.5 && rng() < 0.5) goat(b, best[0], best[2] - 0.01, best[1], rng() * 6, 1, rng() < 0.5 ? '#f1ece2' : '#8a6a4c');
  }
}

// Lavendel: Reihen laufen in fester Richtung und gleichem Abstand über benachbarte Lavendelfelder hinweg
function decoLavender(b, c) {
  const { rng, top } = c;
  const house = c.level === 6 ? [0.28, -0.1] : null;
  const free = (x, z) => !house || Math.hypot(x - house[0], (z - house[1]) * 1.3) > 0.4;
  for (let k = -3; k <= 3; k++) {
    const z = k * ROW;
    let s0 = null, last = null;
    for (let x = -0.9; x <= 0.9 + 1e-6; x += 0.06) {
      const i = wedgeOf(x, z);
      const ok = c.idxs.includes(i) && edgeDist(x, z, i) > (c.nbSides[i] === 'lavender' ? 0.015 : 0.1) && c.flatAt(x, z) && free(x, z);
      if (ok) { if (s0 == null) s0 = x; last = x; }
      if ((!ok || x + 0.06 > 0.9 + 1e-6) && s0 != null) { if (last - s0 > 0.1) lavenderRun(b, rng, s0 - 0.03, last + 0.03, z, top); s0 = null; }
    }
  }
  if (house) {
    // Lavendelmeer: Steinhof mit blauen Läden, Bienenstöcke
    medHouse(b, house[0], top, house[1], 0.42, 0.28, 0.26, 0.3, rng, { body: '#e0c9a0', shutter: '#4a78b8', flat: false });
    for (let i = 0; i < 3; i++) { const p = loc(house[0], house[1], 0.3, -0.12 + i * 0.12, 0.3); beehive(b, p.x, top, p.z, 0.3, rng); }
    return;
  }
  if (c.frac < 0.5) return;
  const r = rng();
  if (r < 0.25) {
    // Bienenstöcke zwischen den Reihen
    const k = Math.floor(rng() * 5) - 2, z = (k + 0.5) * ROW;
    const x0 = (rng() - 0.5) * 0.6;
    for (let i = 0; i < 3; i++) { const x = x0 + i * 0.13; const w = wedgeOf(x, z); if (c.idxs.includes(w) && edgeDist(x, z, w) > 0.12) beehive(b, x, top, z, 0, rng); }
  } else if (r < 0.4) {
    const [x, z] = c.pt();
    const k = Math.round(z / ROW), zz = (k + 0.5) * ROW;
    if (Math.abs(zz) < 0.8) cypress(b, x, top, zz, 0.5, rng);
  }
}

function beehive(b, x, y, z, ry, rng) {
  b.add('box', '#6b4a33', x, y, z, 0.12, 0.04, 0.1, ry);
  b.add('box', pick(rng, [WHITE, '#7fb0d8', '#f2c14e', '#9fc48a', '#e7a0a0']), x, y + 0.04, z, 0.11, 0.1, 0.09, ry);
  b.add('box', '#8a8f96', x, y + 0.14, z, 0.13, 0.025, 0.11, ry);
}

// Deko auf einer gemeinsamen Kante zweier Felder gleicher Art (verbindet Gruppen)
const edgeDeco = {
  olive(b, rng, x, z, ang, top, big, ctx) {
    const t = (rng() - 0.5) * 0.5;
    const px = x + Math.cos(ang + Math.PI / 2) * t, pz = z + Math.sin(ang + Math.PI / 2) * t;
    const g = ctx.ground(px, pz);
    if (g.s > 0.05 || g.e > 0.05) return;
    oliveTree(b, px, g.h, pz, ((big ? 0.95 : 0.75) + rng() * 0.2) * (1 + 0.5 * ctx.grow), rng);
  },
  wheat(b, rng, x, z, ang, top, big, ctx) {
    // Zypressen-Allee entlang der Feldgrenze
    if (rng() < 0.55) return;
    for (const t of [-0.32, 0, 0.32]) {
      const px = x + Math.cos(ang + Math.PI / 2) * t, pz = z + Math.sin(ang + Math.PI / 2) * t;
      const g = ctx.ground(px, pz);
      if (g.s > 0.05 || g.e > 0.05) continue;
      cypress(b, px, g.h, pz, 0.55 + rng() * 0.1, rng);
    }
  },
};

// ---------- Speziallandschaften (Bauplan aus einer Feldart) ----------
// pts: [{x, z, type, top}] relativ zum Schwerpunkt des Bauplans

// --- Kornfeld ---
function buildVineyard(b, pts, rng) {
  const top = pts[0].top, ry = 0.35;
  for (const p of pts) {
    for (let k = -3; k <= 3; k++) {
      const lz = k * 0.22, half = Math.sqrt(Math.max(0, 0.72 * 0.72 - lz * lz));
      if (half < 0.15) continue;
      const n = Math.max(1, Math.round((2 * half) / 0.3)), L = (2 * half) / n;
      for (let j = 0; j < n; j++) {
        const c = loc(p.x, p.z, ry, -half + L * (j + 0.5), lz);
        if (Math.hypot(c.x, c.z) < 0.62) continue;
        b.add('sphere', pick(rng, ['#5f8a3a', '#6a9642', '#557f34']), c.x, top + 0.13, c.z, L * 1.02, 0.17, 0.1, ry);
        if (rng() < 0.6) { const g = loc(p.x, p.z, ry, -half + L * (j + 0.3 + rng() * 0.4), lz + 0.05); b.add('sphere', '#5b2a6e', g.x, top + 0.07, g.z, 0.05, 0.07, 0.05); }
        const e = loc(p.x, p.z, ry, -half + L * j, lz);
        b.add('cyl6', '#6b4a33', e.x, top, e.z, 0.02, 0.22, 0.02);
      }
    }
  }
  // Weingut in der Mitte mit Turm, Fässern und Zypressen
  const vry = rng() * 6;
  medHouse(b, 0, top, 0, 0.6, 0.36, 0.34, vry, rng, { body: '#e8cfa0', roof: '#b5562f', shutter: '#3f7a5a', flat: false });
  const t = loc(0, 0, vry, -0.36, -0.04);
  b.add('box', '#e8cfa0', t.x, top, t.z, 0.2, 0.6, 0.2, vry);
  b.add('cone4', '#b5562f', t.x, top + 0.6, t.z, 0.28, 0.16, 0.28, vry + Math.PI / 4);
  for (let i = 0; i < 3; i++) { const p = loc(0, 0, vry, 0.1 + i * 0.13, 0.32); lying(b, 'cyl8', '#8a5a36', p.x, top + 0.06, p.z, 0.12, 0.16, vry + Math.PI / 2); }
  for (const lx of [-0.46, 0.46]) { const p = loc(0, 0, vry, lx, 0.36); cypress(b, p.x, top, p.z, 0.55, rng); }
}

function buildCypressRoad(b, pts, rng) {
  const top = pts[0].top;
  const { ry, P, t0, t1 } = lineAxis(pts);
  const off = (t) => 0.26 * Math.sin((t - t0) * 2.1);
  const start = t0 - 0.72, end = t1 - 0.05;
  let prev = null;
  for (let t = start; t <= end + 1e-6; t += 0.12) {
    const p = P(t, off(t));
    if (prev) segment(b, prev.x, prev.z, p.x, p.z, top, 0.17, 0.014, '#e6dcc4');
    b.add('cyl8', '#e6dcc4', p.x, top, p.z, 0.17, 0.014, 0.17);
    prev = p;
  }
  for (let t = start + 0.15; t < end - 0.25; t += 0.3) {
    for (const s of [-1, 1]) { const p = P(t, off(t) + s * 0.23); cypress(b, p.x, top, p.z, 0.6 + rng() * 0.08, rng); }
  }
  // Villa am Ende des Weges
  const v = P(t1 + 0.28, off(t1 + 0.28));
  const vry = ry + Math.PI / 2;
  medHouse(b, v.x, top, v.z, 0.58, 0.36, 0.36, vry, rng, { body: '#ecd3a6', roof: '#b5562f', shutter: '#3f7a5a', flat: false });
  const tw = loc(v.x, v.z, vry, 0.34, -0.04);
  b.add('box', '#ecd3a6', tw.x, top, tw.z, 0.18, 0.56, 0.18, vry);
  b.add('cone4', '#b5562f', tw.x, top + 0.56, tw.z, 0.26, 0.14, 0.26, vry + Math.PI / 4);
  const pn = P(t1 + 0.1, off(t1) - 0.62);
  stonePine(b, pn.x, top, pn.z, 0.75, rng);
  for (let i = 0; i < 4; i++) { const p = P(t0 + rng() * (t1 - t0), (rng() < 0.5 ? -1 : 1) * (0.5 + rng() * 0.2)); bale(b, p.x, top, p.z, rng() * 6); }
}

function buildWindmills(b, pts, rng) {
  const top = pts[0].top, wind = rng() * 6;
  // Feldweg von Mühle zu Mühle
  for (let i = 0; i + 1 < pts.length; i++) segment(b, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, top, 0.14, 0.012, '#e6dcc4');
  pts.forEach((p, i) => windmill(b, p.x, top, p.z, wind + (rng() - 0.5) * 0.3, i === 1 ? 1.25 : 1.05, rng));
  // Getreidesäcke, Esel, Müller
  const m = pts[1];
  for (let i = 0; i < 4; i++) { const p = loc(m.x, m.z, wind, -0.32 + (i % 2) * 0.09, -0.22 - Math.floor(i / 2) * 0.08); b.add('sphere', '#e2d4b0', p.x, top + 0.06, p.z, 0.1, 0.13, 0.09); }
  const d = loc(m.x, m.z, wind, 0.42, -0.25);
  donkey(b, d.x, top, d.z, wind + 1.2, 1.1);
  person(b, d.x - 0.12, top, d.z + 0.05, rng, 0.8, WHITE);
  for (const p of [pts[0], pts[2]]) bale(b, p.x + 0.35, top, p.z - 0.3, rng() * 6);
}

function sunflower(b, x, y, z, s, face) {
  b.add('cyl6', '#5f8a3a', x, y, z, 0.025 * s, 0.5 * s, 0.025 * s);
  b.add('sphere', '#5f8a3a', x + 0.04 * s, y + 0.25 * s, z, 0.12 * s, 0.03 * s, 0.07 * s, face);
  const h = loc(x, z, face, 0, 0.01 * s);
  b.add('cyl8', '#f2c230', h.x, y + 0.5 * s, h.z, 0.22 * s, 0.025 * s, 0.22 * s, face + Math.PI / 2, 0, Math.PI / 2 - 0.5);
  const cc = loc(x, z, face, 0, 0.03 * s);
  b.add('cyl8', '#5a3d1e', cc.x, y + 0.51 * s, cc.z, 0.11 * s, 0.02 * s, 0.11 * s, face + Math.PI / 2, 0, Math.PI / 2 - 0.5);
}
function buildSunflowers(b, pts, rng) {
  const top = pts[0].top, face = rng() * 6;
  for (const p of pts) {
    for (const [x, z] of placeSpread(rng, 13, 0.17, 0.7, (x, z) => Math.hypot(p.x + x, p.z + z) > 0.38)) sunflower(b, p.x + x, top, p.z + z, 0.85 + rng() * 0.35, face + (rng() - 0.5) * 0.3);
  }
  // Lichtung: Vogelscheuche und Strohballen
  b.add('cyl6', '#6b4a33', 0, top, 0, 0.03, 0.5, 0.03);
  b.add('box', '#6b4a33', 0, top + 0.36, 0, 0.32, 0.025, 0.025, face);
  b.add('box', '#3f7a5a', 0, top + 0.24, 0, 0.14, 0.16, 0.08, face);
  b.add('sphere', '#e2d4b0', 0, top + 0.46, 0, 0.09);
  b.add('cone8', '#c9a24a', 0, top + 0.49, 0, 0.17, 0.08, 0.17);
  bale(b, 0.25, top, 0.12, 0.4);
}

// --- Olivenhain ---
function buildOilMill(b, pts, rng) {
  const top = pts[0].top;
  const ry = -Math.atan2(pts[0].z, pts[0].x) + Math.PI / 2;
  b.add('box', STONE, 0, top, 0, 0.7, 0.34, 0.46, ry);
  b.add('roof', '#b5562f', 0, top + 0.34, 0, 0.5, 0.14, 0.76, ry + Math.PI / 2);
  for (const lx of [-0.2, 0.2]) frontWindow(b, 0, 0, ry, lx, 0.23, top + 0.2, '#3f7a5a', rng() < 0.4);
  { const d = loc(0, 0, ry, 0, 0.236); b.add('box', '#5a3d2b', d.x, top, d.z, 0.12, 0.18, 0.012, ry); }
  // Mühlstein im Steintrog vor dem Haus
  const m = loc(0, 0, ry, 0.05, 0.62);
  b.add('cyl8', STONE_D, m.x, top, m.z, 0.44, 0.1, 0.44);
  lying(b, 'cyl8', '#9a948a', m.x, top + 0.24, m.z, 0.28, 0.08, ry);
  rod(b, '#6b4a33', m.x, top + 0.24, m.z, m.x, top + 0.5, m.z, 0.04);
  // Amphoren, Kisten mit Oliven
  for (let i = 0; i < 4; i++) { const p = loc(0, 0, ry, -0.42 + (i % 2) * 0.12, 0.38 + Math.floor(i / 2) * 0.12); amphora(b, p.x, top, p.z, 1, pick(rng, ['#c27a4a', '#b5693e', '#cf8a58'])); }
  for (let i = 0; i < 2; i++) { const p = loc(0, 0, ry, 0.46, 0.3 + i * 0.16); b.add('box', '#8a6244', p.x, top, p.z, 0.14, 0.07, 0.1, ry); b.add('box', '#3d3a2a', p.x, top + 0.07, p.z, 0.12, 0.012, 0.08, ry); }
  for (const p of pts) {
    for (const [x, z] of placeSpread(rng, 4, 0.36, 0.62, (x, z) => Math.hypot(p.x + x, p.z + z) > 0.72)) {
      oliveTree(b, p.x + x, top, p.z + z, 0.85 + rng() * 0.25, rng);
      if (rng() < 0.35) b.add('box', '#4a6b4e', p.x + x, top, p.z + z, 0.38, 0.008, 0.32, rng() * 6);
    }
  }
}

function buildTrulli(b, pts, rng) {
  const top = pts[0].top, ry = rng() * 6;
  for (const [lx, lz, s] of [[0, 0, 1.3], [0.44, 0.1, 1], [-0.42, -0.1, 1.05], [0.12, -0.44, 0.85], [-0.2, 0.42, 0.9]]) {
    const p = loc(0, 0, ry, lx, lz);
    trullo(b, p.x, top, p.z, s, rng, Math.atan2(p.x, p.z));
  }
  // Trockenmauer rund um den Hof (mit Tor)
  const R = 0.95;
  for (let i = 0; i < 12; i++) {
    if (i === 2) continue;
    const a0 = ry + (i / 12) * Math.PI * 2, a1 = ry + ((i + 1) / 12) * Math.PI * 2;
    segment(b, Math.cos(a0) * R, Math.sin(a0) * R, Math.cos(a1) * R, Math.sin(a1) * R, top, 0.07, 0.09, '#c9bda5');
  }
  for (const p of pts) {
    for (const [x, z] of placeSpread(rng, 4, 0.36, 0.65, (x, z) => Math.hypot(p.x + x, p.z + z) > 1.12)) oliveTree(b, p.x + x, top, p.z + z, 0.8 + rng() * 0.25, rng);
  }
  for (let i = 0; i < 2; i++) { const a = ry + 1 + i * 2.6; opuntia(b, Math.cos(a) * 0.72, top, Math.sin(a) * 0.72, 0.9, rng); }
  const dk = loc(0, 0, ry, 0.62, 0.5);
  donkey(b, dk.x, top, dk.z, ry + 2, 1);
}

function buildCitrus(b, pts, rng) {
  const top = pts[0].top;
  const { ry } = lineAxis([pts[0], pts[2]]);
  // Terrassen: Mauern quer zur Reihe, Zitronenbäume dazwischen
  for (const p of pts) {
    for (const lz of [-0.42, 0, 0.42]) {
      const a = loc(p.x, p.z, ry, -0.62, lz), e = loc(p.x, p.z, ry, 0.62, lz);
      segment(b, a.x, a.z, e.x, e.z, top, 0.06, 0.08, '#c9bda5');
    }
    for (const lz of [-0.22, 0.22]) for (const lx of [-0.42, -0.14, 0.14, 0.42]) {
      if (Math.abs(lz) > 0.3 && Math.abs(lx) > 0.4) continue;
      const q = loc(p.x, p.z, ry, lx + (rng() - 0.5) * 0.06, lz);
      if (p === pts[1] && Math.hypot(q.x - p.x, q.z - p.z) < 0.32) continue;
      lemonTree(b, q.x, top, q.z, 0.8 + rng() * 0.2, rng);
    }
  }
  // Pergola mit Wein auf dem mittleren Feld, Körbe mit Zitronen
  const m = pts[1];
  for (const [lx, lz] of [[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.14], [0.2, 0.14]]) { const q = loc(m.x, m.z, ry, lx, lz); b.add('cyl6', WHITE, q.x, top, q.z, 0.04, 0.34, 0.04); }
  b.add('box', '#6b4a33', m.x, top + 0.34, m.z, 0.48, 0.02, 0.36, ry);
  b.add('sphere', '#5f8a3a', m.x, top + 0.38, m.z, 0.5, 0.07, 0.38, ry);
  for (let i = 0; i < 3; i++) { const q = loc(m.x, m.z, ry, -0.1 + i * 0.1, 0); b.add('cyl8', '#a8794a', q.x, top, q.z, 0.09, 0.06, 0.09); b.add('sphere', '#f4d03f', q.x, top + 0.07, q.z, 0.07, 0.04, 0.07); }
  person(b, m.x + 0.05, top, m.z + 0.25, rng, 0.8);
}

function buildMonastery(b, pts, rng) {
  const top = pts[0].top;
  const { ry } = lineAxis(pts);
  const m = pts[1];
  const wall = '#e6d6b8', roof = '#b5562f';
  // Kreuzgang: vier Flügel um einen Hof, Säulengang innen
  const Wd = 0.9, wing = 0.22;
  for (const [lx, lz, w, d] of [[0, -(Wd - wing) / 2, Wd, wing], [0, (Wd - wing) / 2, Wd, wing], [-(Wd - wing) / 2, 0, wing, Wd - 2 * wing], [(Wd - wing) / 2, 0, wing, Wd - 2 * wing]]) {
    const q = loc(m.x, m.z, ry, lx, lz);
    b.add('box', wall, q.x, top, q.z, w, 0.26, d, ry);
    b.add('roof', roof, q.x, top + 0.26, q.z, w < d ? w * 1.1 : d * 1.1, 0.1, w < d ? d * 1.02 : w * 1.02, w < d ? ry : ry + Math.PI / 2);
  }
  for (let i = 0; i < 4; i++) for (let k = -1; k <= 1; k++) {
    const r = (Wd / 2 - wing) - 0.04, a = (i * Math.PI) / 2;
    const lx = Math.cos(a) * r - Math.sin(a) * k * 0.13, lz = Math.sin(a) * r + Math.cos(a) * k * 0.13;
    const q = loc(m.x, m.z, ry, lx, lz);
    b.add('cyl6', WHITE, q.x, top, q.z, 0.035, 0.2, 0.035);
  }
  b.add('cyl8', STONE, m.x, top, m.z, 0.14, 0.12, 0.14);
  b.add('box', '#6b4a33', m.x, top + 0.2, m.z, 0.16, 0.02, 0.02, ry);
  // Kirche mit Glockenturm am Ende
  const c = pts[2];
  b.add('box', wall, c.x, top, c.z, 0.62, 0.42, 0.34, ry);
  b.add('roof', roof, c.x, top + 0.42, c.z, 0.38, 0.16, 0.66, ry + Math.PI / 2);
  const ap = loc(c.x, c.z, ry, 0.31, 0);
  b.add('cyl8', wall, ap.x, top, ap.z, 0.3, 0.34, 0.3);
  b.add('cone8', roof, ap.x, top + 0.34, ap.z, 0.34, 0.12, 0.34);
  const tw = loc(c.x, c.z, ry, -0.22, -0.3);
  campanile(b, tw.x, top, tw.z, ry, 1.0, wall);
  for (const lz of [-0.24, 0.24]) { const q = loc(c.x, c.z, ry, -0.4, lz); cypress(b, q.x, top, q.z, 0.6, rng); }
  // Klostergarten und Olivenhain
  const a = pts[0];
  for (let k = -2; k <= 2; k++) { const q = loc(a.x, a.z, ry, 0.15, k * 0.14); b.add('box', pick(rng, ['#5f8a3a', '#6a9642']), q.x, top, q.z, 0.46, 0.06, 0.08, ry); }
  for (const [x, z] of placeSpread(rng, 3, 0.34, 0.62, (x, z) => Math.abs(z) > 0.38 || x < -0.2)) oliveTree(b, a.x + x, top, a.z + z, 0.8 + rng() * 0.2, rng);
  person(b, m.x + 0.08, top, m.z + 0.05, rng, 0.75, '#6b4a33');
  person(b, a.x + 0.1, top, a.z + 0.3, rng, 0.75, '#6b4a33');
}

// --- Dorf ---
function buildPiazza(b, pts, rng) {
  const top = pts[0].top;
  b.add('cyl8', '#b8a684', 0, top - 0.004, 0, 1.62, 0.016, 1.62);
  b.add('cyl8', '#e3d3b0', 0, top, 0, 1.5, 0.016, 1.5);
  fountain(b, 0, top, 0, 1);
  // Glockenturm und Kirche am Platz, Häuser rundum, Cafés
  const c0 = pts[0];
  const r0 = Math.atan2(-c0.x, -c0.z);
  const ch = { x: c0.x * 0.72, z: c0.z * 0.72 };
  b.add('box', '#efe3c8', ch.x, top, ch.z, 0.5, 0.42, 0.34, r0);
  b.add('roof', '#b5562f', ch.x, top + 0.42, ch.z, 0.54, 0.14, 0.36, r0);
  disc(b, '#c9a24a', loc(ch.x, ch.z, r0, 0, 0.17).x, top + 0.32, loc(ch.x, ch.z, r0, 0, 0.17).z, 0.12, 0.01, r0);
  const tw = loc(ch.x, ch.z, r0, 0.36, -0.05);
  campanile(b, tw.x, top, tw.z, r0, 1.2);
  for (const p of pts.slice(1)) {
    const base = Math.atan2(-p.x, -p.z);
    for (const s of [-1, 1]) {
      const q = loc(p.x * 0.95, p.z * 0.95, base, s * 0.3, -0.08);
      medHouse(b, q.x, top, q.z, 0.3, 0.26, 0.3 + rng() * 0.18, base, rng);
    }
    const u = loc(p.x * 0.5, p.z * 0.5, base, 0, 0);
    parasol(b, u.x, top, u.z, rng);
  }
  for (let i = 0; i < 7; i++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.38) person(b, x, top, z, rng, 0.75); }
}

function buildDomeChurch(b, pts, rng) {
  const top = pts[0].top;
  const { ry } = lineAxis(pts);
  const m = pts[1];
  // weiße Kirche mit blauen Kuppeln und Glockengiebel
  b.add('box', WHITE, m.x, top, m.z, 0.6, 0.36, 0.42, ry);
  b.add('box', '#e9e2d4', m.x, top + 0.36, m.z, 0.62, 0.03, 0.44, ry);
  b.add('cyl8', WHITE, m.x, top + 0.38, m.z, 0.3, 0.12, 0.3);
  b.add('sphere', BLUE, m.x, top + 0.5, m.z, 0.32, 0.3, 0.32);
  b.add('box', '#e8c25a', m.x, top + 0.64, m.z, 0.015, 0.12, 0.015);
  b.add('box', '#e8c25a', m.x, top + 0.69, m.z, 0.06, 0.015, 0.015, ry);
  const s2 = loc(m.x, m.z, ry, 0.24, 0.1);
  b.add('sphere', BLUE, s2.x, top + 0.38, s2.z, 0.16, 0.14, 0.16);
  const gb = loc(m.x, m.z, ry, -0.26, 0);
  b.add('box', WHITE, gb.x, top + 0.36, gb.z, 0.06, 0.26, 0.3, ry);
  for (const lz of [-0.07, 0.07]) { const q = loc(gb.x, gb.z, ry, 0, lz); b.add('box', '#3a3430', q.x, top + 0.47, q.z, 0.065, 0.08, 0.06, ry); b.add('sphere', '#b88a3a', q.x, top + 0.48, q.z, 0.045); }
  { const d = loc(m.x, m.z, ry, 0, 0.215); b.add('box', BLUE, d.x, top, d.z, 0.1, 0.18, 0.012, ry); }
  // weiße Würfelhäuser mit blauen Türen und Bougainvillea, Treppen
  for (const p of [pts[0], pts[2]]) {
    for (const [x, z] of placeSpread(rng, 4, 0.36, 0.55)) {
      const hr = ry + Math.round(rng() * 3) * (Math.PI / 2);
      medHouse(b, p.x + x, top, p.z + z, 0.28 + rng() * 0.06, 0.26, 0.2 + rng() * 0.16, hr, rng, { body: WHITE, flat: true, shutter: BLUE, door: BLUE });
      if (rng() < 0.6) b.add('sphere', '#c2308a', p.x + x + 0.12, top + 0.18, p.z + z + 0.1, 0.14, 0.12, 0.08, rng() * 6);
    }
    for (let k = 0; k < 4; k++) { const q = loc(p.x, p.z, ry, 0.6, -0.1 + k * 0.07); b.add('box', '#e9e2d4', q.x, top, q.z, 0.18, 0.03 + k * 0.03, 0.07, ry); }
  }
  for (let i = 0; i < 3; i++) { const q = loc(m.x, m.z, ry, -0.3 + i * 0.3, 0.42); person(b, q.x, top, q.z, rng, 0.75); }
}

function buildAmphitheater(b, pts, rng) {
  const top = pts[0].top;
  const ux = pts[3].x - pts[0].x, uz = pts[3].z - pts[0].z, ul = Math.hypot(ux, uz);
  const base = Math.atan2(uz / ul, ux / ul);
  // Ränge im Halbkreis, nach außen höher; einzelne Stücke fehlen
  for (let i = 0; i < 5; i++) {
    const R = 0.5 + i * 0.16, h = 0.06 + i * 0.07;
    const nSeg = Math.round(R * 6);
    for (let j = 0; j < nSeg; j++) {
      if (i >= 3 && rng() < 0.18) continue;
      const a0 = base - 1.75 + (3.5 * j) / nSeg, a1 = base - 1.75 + (3.5 * (j + 1)) / nSeg;
      segment(b, Math.cos(a0) * R, Math.sin(a0) * R, Math.cos(a1) * R, Math.sin(a1) * R, top, 0.17, h, i % 2 ? '#d8c7a2' : '#cdbb94');
    }
  }
  // Bühne mit Säulenwand gegenüber
  const sx = -Math.cos(base) * 0.32, sz = -Math.sin(base) * 0.32, sry = -base + Math.PI / 2;
  b.add('box', '#c9b48f', sx, top, sz, 1.1, 0.06, 0.26, sry);
  const wx = -Math.cos(base) * 0.5, wz = -Math.sin(base) * 0.5;
  b.add('box', '#d8c7a2', wx, top, wz, 1.2, 0.46, 0.1, sry);
  for (let k = -3; k <= 3; k++) {
    const q = loc(wx, wz, sry, k * 0.16, 0.09);
    if (k === 2) { lying(b, 'cyl8', '#eeeae2', q.x + 0.25, top + 0.035, q.z - 0.3, 0.07, 0.34, sry + 0.4); continue; }
    b.add('cyl8', '#eeeae2', q.x, top, q.z, 0.06, 0.46, 0.06);
  }
  b.add('box', '#e3d3b0', wx, top + 0.46, wz, 1.24, 0.05, 0.18, sry);
  // Zypressen und Besucher
  for (const p of [pts[0], pts[3]]) cypress(b, p.x * 1.05 + 0.3, top, p.z * 1.05, 0.6, rng);
  for (let i = 0; i < 6; i++) {
    const R = 0.5 + Math.floor(rng() * 4) * 0.16, a = base - 1.4 + rng() * 2.8;
    person(b, Math.cos(a) * R, top + 0.08 + ((R - 0.5) / 0.16) * 0.07, Math.sin(a) * R, rng, 0.6);
  }
  for (let i = 0; i < 3; i++) { const q = loc(sx, sz, sry, (rng() - 0.5) * 0.6, 0); person(b, q.x, top + 0.06, q.z, rng, 0.7); }
}

function buildAqueduct(b, pts, rng) {
  const top = pts[0].top;
  const { ry, P, t0, t1, along } = lineAxis(pts);
  const stone = '#c9b48f', dark = '#b09a74';
  const s0 = t0 - 0.75, s1 = t1 + 0.75, span = 0.34;
  const n = Math.round((s1 - s0) / span);
  // zwei Bogenreihen übereinander, oben die Wasserrinne
  for (const [y0, ph, w] of [[top, 0.42, 0.16], [top + 0.56, 0.24, 0.12]]) {
    const st = (s1 - s0) / n;
    for (let i = 0; i <= n; i++) { const p = P(s0 + i * st); b.add('box', stone, p.x, y0, p.z, 0.1, ph, w, ry); }
    for (let i = 0; i < n; i++) {
      const c = s0 + (i + 0.5) * st, r = st / 2 - 0.05;
      for (let k = 0; k < 5; k++) {
        const a0 = Math.PI - (k * Math.PI) / 5, a1 = Math.PI - ((k + 1) * Math.PI) / 5;
        const ax = c + Math.cos(a0) * r, ay = y0 + ph - 0.08 + Math.sin(a0) * r * 0.8;
        const bx = c + Math.cos(a1) * r, by = y0 + ph - 0.08 + Math.sin(a1) * r * 0.8;
        const pa = P(ax), pb = P(bx);
        rod(b, dark, pa.x, ay, pa.z, pb.x, by, pb.z, 0.05, 'box');
      }
    }
    const mm = P((s0 + s1) / 2);
    b.add('box', stone, mm.x, y0 + ph, mm.z, s1 - s0 + 0.1, 0.08, w + 0.02, ry);
  }
  const mm = P((s0 + s1) / 2);
  b.add('box', FOUNTAIN, mm.x, top + 0.89, mm.z, s1 - s0, 0.012, 0.06, ry);
  // Häuser und Zypressen entlang
  for (const p of pts) {
    for (const o of [-0.52, 0.52]) {
      if (rng() < 0.35) { const q = P(along(p) + (rng() - 0.5) * 0.4, o); cypress(b, q.x, top, q.z, 0.6, rng); continue; }
      const q = P(along(p) + (rng() - 0.5) * 0.3, o);
      medHouse(b, q.x, top, q.z, 0.3, 0.26, 0.24 + rng() * 0.1, ry + (o > 0 ? Math.PI : 0), rng);
    }
  }
  for (let i = 0; i < 3; i++) { const q = P(t0 + rng() * (t1 - t0), (rng() - 0.5) * 0.3); person(b, q.x, top, q.z, rng, 0.7); }
}

// --- Meer ---
function buildFishingPort(b, pts, rng) {
  const top = pts[0].top;
  const a = pts[0], e = pts[3];
  const ang = Math.atan2(e.z - a.z, e.x - a.x), ry = -ang;
  const ux = Math.cos(ang), uz = Math.sin(ang), nx = -uz, nz = ux;
  const P = (t, o) => ({ x: ux * t + nx * o, z: uz * t + nz * o });
  // Kai mit bunten Häusern auf der einen Seite, Mole mit Leuchtfeuer auf der anderen
  { const q = P(-0.2, 0.72); b.add('box', STONE, q.x, top - 0.1, q.z, 2.6, 0.24, 0.5, ry); }
  const cols = ['#e8a33a', '#d9663a', '#f1d38a', '#c94a3a', '#e8c9a0', '#f2b880', '#c9703f'];
  for (let i = 0; i < 6; i++) {
    const q = P(-1.35 + i * 0.36, 0.84);
    medHouse(b, q.x, top + 0.14, q.z, 0.33, 0.26, 0.42 + rng() * 0.2, ry + Math.PI, rng, { body: cols[i % cols.length], shutter: '#3f7a5a', flat: rng() < 0.3 });
  }
  for (let t = -1.4; t < 1.0; t += 0.42) { const q = P(t, 0.52); b.add('cyl6', '#5a3d28', q.x, top + 0.14, q.z, 0.04, 0.06, 0.04); }
  // Mole im Bogen
  let prev = null;
  for (let i = 0; i <= 8; i++) {
    const a2 = -0.3 + (i / 8) * 1.7;
    const q = P(1.3 - Math.cos(a2) * 0.9 - 0.1, -0.2 - Math.sin(a2) * 0.6);
    if (prev) segment(b, prev.x, prev.z, q.x, q.z, top - 0.08, 0.22, 0.2, '#c9bda5');
    prev = q;
  }
  b.add('cyl8', WHITE, prev.x, top + 0.12, prev.z, 0.16, 0.36, 0.16);
  b.add('cyl8', '#3f8a55', prev.x, top + 0.48, prev.z, 0.18, 0.06, 0.18);
  b.add('cyl8', '#fff3a0', prev.x, top + 0.54, prev.z, 0.1, 0.08, 0.1);
  b.add('cone8', '#3f8a55', prev.x, top + 0.62, prev.z, 0.16, 0.08, 0.16);
  // Fischerboote im Hafenbecken, Netze und Kisten auf dem Kai
  for (let i = 0; i < 5; i++) { const q = P(-1.1 + i * 0.42, 0.32 + (rng() - 0.5) * 0.06); fishingBoat(b, rng, q.x, top, q.z, ry + Math.PI / 2 + (rng() - 0.5) * 0.3, 1.1); }
  for (let i = 0; i < 3; i++) { const q = P(-0.9 + i * 0.6, 0.62); b.add('box', pick(rng, ['#3f6b5a', '#8a5a3a']), q.x, top + 0.14, q.z, 0.22, 0.03, 0.12, ry + rng()); b.add('sphere', '#e8552f', q.x + 0.06, top + 0.18, q.z, 0.05); }
  for (let i = 0; i < 4; i++) { const q = P(-1.2 + rng() * 2.2, 0.62); person(b, q.x, top + 0.14, q.z, rng, 0.75); }
  sailboat(b, rng, P(0.9, -0.85).x, top, P(0.9, -0.85).z, ry + 0.5, 0.9);
  gull(b, P(0, 0).x, top + 0.8, P(0, 0).z, 1.2);
  gull(b, P(0.5, 0.3).x, top + 0.95, P(0.5, 0.3).z, 2.4);
}

function dolphin(b, x, y, z, ry, tilt, s) {
  const grey = '#7f93a3', belly = '#dfe6ea';
  const part = (name, col, lx, ly, lz, sx, sy, sz, extra = 0) => {
    const p = tf(x, y, z, ry, tilt, lx * s, ly * s, lz * s);
    b.add(name, col, p.x, p.y, p.z, sx * s, sy * s, sz * s, ry, 0, tilt + extra);
  };
  part('sphere', grey, 0, 0, 0, 0.72, 0.2, 0.2);
  part('sphere', belly, 0.05, -0.05, 0, 0.5, 0.1, 0.15);
  part('sphere', grey, 0.4, -0.03, 0, 0.16, 0.06, 0.07);
  part('cone4', grey, -0.03, 0.06, 0, 0.12, 0.16, 0.04, 0.5);
  part('box', grey, -0.38, -0.01, 0, 0.1, 0.02, 0.24);
}
function buildDolphins(b, pts, rng) {
  const top = pts[0].top, turn = rng() * 6;
  for (let i = 0; i < 3; i++) {
    const a = turn + (i * Math.PI * 2) / 3;
    const x = Math.cos(a) * 0.55, z = Math.sin(a) * 0.55;
    const ry = -a - Math.PI / 2;
    dolphin(b, x, top + 0.38 + i * 0.06, z, ry, 0.5 - i * 0.25, 0.85);
    const sp = tf(x, top, z, ry, 0, -0.32, 0, 0);
    b.add('cyl8', '#ffffff', sp.x, top - 0.01, sp.z, 0.36, 0.025, 0.36);
    for (let k = 0; k < 5; k++) { const ka = (k / 5) * Math.PI * 2; b.add('sphere', '#ffffff', sp.x + Math.cos(ka) * 0.15, top + 0.03 + rng() * 0.1, sp.z + Math.sin(ka) * 0.15, 0.06); }
  }
  // Ausflugsboot mit Zuschauern, Felsen
  const p = pts[0];
  const bry = rng() * 6;
  b.add('box', WHITE, p.x * 1.1, top - 0.03, p.z * 1.1, 0.3, 0.12, 0.8, bry);
  b.add('box', BLUE, p.x * 1.1, top + 0.05, p.z * 1.1, 0.31, 0.03, 0.81, bry);
  const cb = loc(p.x * 1.1, p.z * 1.1, bry, 0, -0.12);
  b.add('box', WHITE, cb.x, top + 0.09, cb.z, 0.22, 0.12, 0.32, bry);
  b.add('box', '#3f8a55', cb.x, top + 0.21, cb.z, 0.26, 0.02, 0.36, bry);
  for (let k = 0; k < 4; k++) { const q = loc(p.x * 1.1, p.z * 1.1, bry, (k % 2 ? 0.07 : -0.07), 0.16 + Math.floor(k / 2) * 0.12); person(b, q.x, top + 0.08, q.z, rng, 0.6); }
  for (const q of pts.slice(1)) b.add('rock', pick(rng, ['#d8cdb5', '#c9bda5']), q.x * 1.2, top - 0.05, q.z * 1.2, 0.36, 0.16, 0.28, rng() * 6);
}

function buildRegatta(b, pts, rng) {
  const top = pts[0].top;
  const { ry, P, t0, t1 } = lineAxis(pts);
  const sails = ['#d94a4a', '#f2c14e', '#3f6bd9', '#2f9e6e', '#f29a3a', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    const t = t0 - 0.3 + (i / 5) * (t1 - t0 + 0.6);
    const q = P(t, (i % 2 ? 0.3 : -0.25) + (rng() - 0.5) * 0.15);
    sailboat(b, rng, q.x, top, q.z, ry + Math.PI / 2 + (rng() - 0.5) * 0.3, 0.9 + rng() * 0.2, sails[i]);
    const sp = loc(q.x, q.z, ry + Math.PI / 2, 0, 0.3);
    b.add('sphere', sails[(i + 2) % sails.length], sp.x, top + 0.32, sp.z, 0.22, 0.28, 0.1, ry + Math.PI / 2);
  }
  // Wendebojen und Startschiff mit Flaggenleine
  for (const t of [t0 - 0.75, t1 + 0.75]) { const q = P(t, 0); b.add('cone8', '#f29a3a', q.x, top - 0.02, q.z, 0.14, 0.22, 0.14); }
  const s = P((t0 + t1) / 2, -0.72);
  b.add('box', WHITE, s.x, top - 0.03, s.z, 0.22, 0.12, 0.6, ry + Math.PI / 2);
  b.add('cyl6', '#e8e2d4', s.x, top + 0.09, s.z, 0.025, 0.5, 0.025);
  for (let k = 0; k < 6; k++) {
    const q = loc(s.x, s.z, ry + Math.PI / 2, 0, -0.25 + k * 0.1);
    b.add('box', sails[k], q.x, top + 0.5 - Math.abs(k - 2.5) * 0.06, q.z, 0.01, 0.05, 0.05, ry + Math.PI / 2);
  }
}

function buildSeaArch(b, pts, rng) {
  const top = pts[0].top, m = pts[1];
  const ry = -Math.atan2(pts[2].z - pts[0].z, pts[2].x - pts[0].x);
  const L = (lx, lz) => loc(m.x, m.z, ry, lx, lz);
  // Felsentor: zwei Pfeiler und ein Bogen aus Kalkstein
  for (const s of [-1, 1]) {
    const q = L(s * 0.38, 0);
    b.add('rock', '#d8cdb5', q.x, top + 0.2, q.z, 0.42, 0.7, 0.46, ry + s);
    b.add('rock', '#cbbfa8', q.x, top + 0.6, q.z, 0.34, 0.5, 0.4, ry - s);
  }
  b.add('rock', '#d8cdb5', m.x, top + 0.86, m.z, 1.1, 0.34, 0.46, ry);
  b.add('sphere', '#5a7440', m.x, top + 1.02, m.z, 0.6, 0.12, 0.3, ry);
  for (let i = 0; i < 5; i++) { const [x, z] = inHex(rng, 0.7); if (Math.hypot(x, z) > 0.5) b.add('rock', pick(rng, ['#d8cdb5', '#c9bda5']), m.x + x, top - 0.05, m.z + z, 0.18 + rng() * 0.14, 0.12, 0.16, rng() * 6); }
  // Boot fährt durch das Tor
  { const q = L(0, 0.05); fishingBoat(b, rng, q.x, top, q.z, ry, 1.1); }
  // kleiner Strand mit Schirmen
  const a = pts[0];
  b.add('cyl8', '#ecd9a8', a.x, top - 0.02, a.z, 1.2, 0.05, 1.0);
  for (let i = 0; i < 3; i++) {
    const q = { x: a.x + (i - 1) * 0.3, z: a.z + (rng() - 0.5) * 0.3 };
    b.add('cyl6', '#e9e2d4', q.x, top, q.z, 0.02, 0.28, 0.02);
    b.add('cone8', pick(rng, ['#d94a4a', '#f2c14e', '#3f6bd9']), q.x, top + 0.24, q.z, 0.34, 0.09, 0.34);
    b.add('box', pick(rng, ['#f6f3ec', '#7fb0d8', '#f29a3a']), q.x + 0.1, top + 0.03, q.z + 0.1, 0.12, 0.01, 0.24, rng());
  }
  gull(b, m.x + 0.2, top + 1.3, m.z, 0.4);
  gull(b, m.x - 0.4, top + 1.2, m.z + 0.3, 2.2);
}

// --- Kalkfels ---
const xyz = (p, y) => [p.x, y, p.z];
const GRAVEL = { color: '#b8a888', det: [0, 0.4, 0.3, 0] };
// Treppenweg vom Fuß zum Kloster: in Kehren den Hang hinauf
function monkPath(pts) {
  const from = pts[1], to = pts[0], dx = to.x - from.x, dz = to.z - from.z, L = Math.hypot(dx, dz), path = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10 * 0.8, w = Math.sin(t * Math.PI * 2.5) * 0.22; path.push([from.x + dx * t - dz / L * w, from.z + dz * t + dx / L * w]); }
  return path;
}
const pathPads = (path, r, paint) => path.slice(1).map(([x, z], i) => ({ ax: path[i][0], az: path[i][1], bx: x, bz: z, r, fall: 0.05, flat: false, paint: paint.color, det: paint.det }));
function buildCliffMonastery(b, pts, rng, ctx) {
  const o = pts[0], other = pts[1];
  // Kloster auf dem Gipfelplateau (siehe PADS), Treppenweg vom Tal herauf
  const ry = -Math.atan2(o.z - other.z, o.x - other.x) + 0.4;
  const y = footing(b, ctx, o.x, o.z, 0.7, 0.56, ry, '#a99c84');
  // Umfassungsmauer bis an die Kante
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, a2 = ((i + 1) / 14) * Math.PI * 2;
    const p1 = { x: o.x + Math.cos(a) * 0.42, z: o.z + Math.sin(a) * 0.36 }, p2 = { x: o.x + Math.cos(a2) * 0.42, z: o.z + Math.sin(a2) * 0.36 };
    const g = Math.min(gh(ctx, p1.x, p1.z), gh(ctx, p2.x, p2.z));
    if (i === 3) continue;
    b.add('box', '#d6c6a6', (p1.x + p2.x) / 2, g - 0.04, (p1.z + p2.z) / 2, Math.hypot(p2.x - p1.x, p2.z - p1.z) + 0.02, y - g + 0.12, 0.04, -Math.atan2(p2.z - p1.z, p2.x - p1.x));
  }
  // Hauptbau, Kirche mit Kuppel, Glockenturm
  medHouse(b, ...xyz(loc(o.x, o.z, ry, -0.1, 0.06), y), 0.36, 0.22, 0.24, ry, rng, { body: '#dcc9a6', roof: '#a84f2c', shutter: '#6b4a33', flat: false });
  medHouse(b, ...xyz(loc(o.x, o.z, ry, 0.2, 0.14), y), 0.2, 0.18, 0.16, ry + Math.PI / 2, rng, { body: '#e3d2b0', roof: '#b5562f', shutter: '#6b4a33', flat: false });
  const k = loc(o.x, o.z, ry, 0.12, -0.16);
  b.add('box', '#e8dcc2', k.x, y, k.z, 0.24, 0.2, 0.2, ry);
  b.add('cyl16', '#e8dcc2', k.x, y + 0.2, k.z, 0.15, 0.06, 0.15);
  b.add('dome', '#a84f2c', k.x, y + 0.26, k.z, 0.15, 0.13, 0.15);
  b.add('box', '#c9b48a', k.x, y + 0.38, k.z, 0.012, 0.07, 0.012);
  b.add('box', '#c9b48a', k.x, y + 0.42, k.z, 0.04, 0.012, 0.012, ry);
  for (const lx of [-0.06, 0.06]) { const p = loc(k.x, k.z, ry, lx, -0.101); windowAt(b, p.x, y + 0.08, p.z, ry, 0.035, 0.07, '#e8dcc2', '#3a3430'); }
  const tw = loc(o.x, o.z, ry, -0.3, -0.12);
  b.add('box', '#dcc9a6', tw.x, y, tw.z, 0.11, 0.42, 0.11, ry);
  b.add('box', '#3a3430', tw.x, y + 0.31, tw.z, 0.06, 0.07, 0.115, ry);
  b.add('sphere', '#b88a3a', tw.x, y + 0.33, tw.z, 0.035);
  b.add('cone4', '#a84f2c', tw.x, y + 0.42, tw.z, 0.15, 0.1, 0.15, ry + Math.PI / 4);
  // Klostergarten mit Zypressen
  for (const [lx, lz] of [[-0.3, 0.2], [0.3, -0.05]]) { const p = loc(o.x, o.z, ry, lx, lz); cypress(b, p.x, y, p.z, 0.45, rng); }
  // Seilwinde: Ausleger über der Kante, Korb auf halber Höhe
  const dir = Math.atan2(other.z - o.z, other.x - o.x) + 0.9;
  const e1 = { x: o.x + Math.cos(dir) * 0.42, z: o.z + Math.sin(dir) * 0.42 }, e2 = { x: o.x + Math.cos(dir) * 0.6, z: o.z + Math.sin(dir) * 0.6 };
  b.add('box', '#6b4a33', e1.x, y, e1.z, 0.14, 0.14, 0.12, -dir);
  b.add('roof', '#a84f2c', e1.x, y + 0.14, e1.z, 0.16, 0.06, 0.14, -dir);
  rod(b, '#5a4330', e1.x, y + 0.12, e1.z, e2.x, y + 0.16, e2.z, 0.02);
  const g2 = gh(ctx, e2.x, e2.z);
  rod(b, '#3b3330', e2.x, y + 0.16, e2.z, e2.x, g2 + 0.02, e2.z, 0.006);
  b.add('box', '#8a6244', e2.x, (y + g2) / 2, e2.z, 0.07, 0.06, 0.07, -dir);
  // Treppenweg (ins Gelände gemalt), Pinien und Felsen am Fuß
  const path = monkPath(pts);
  for (const p of pts.slice(1)) {
    boulders(b, ctx, rng, p.x, p.z, 0.6, 5, ['#b3a68e', '#a3977f', '#c0b49e'], 0.2, path.map(([x, z]) => [x, z, 0.1]));
    for (const [x, z] of placeSpread(rng, 3, 0.4, 0.62, (x, z) => path.every(([px, pz]) => Math.hypot(p.x + x - px, p.z + z - pz) > 0.14))) stonePine(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 0.5 + rng() * 0.15, rng);
  }
  { const p = path[1]; const g = gh(ctx, p[0], p[1]); person(b, p[0], g, p[1], rng, 0.6, '#3a3430'); }
}

function buildTemple(b, pts, rng, ctx) {
  const { ry } = lineAxis(pts);
  const m = pts[1];
  // Stufenunterbau (Krepis) auf der Akropolis, am Hang mit Mauerwerk unterfangen
  const top = footing(b, ctx, m.x, m.z, 1.26, 0.82, ry, '#b3a68e');
  for (let i = 0; i < 3; i++) b.add('box', i ? '#e3dccb' : '#d8cdb5', m.x, top + i * 0.05, m.z, 1.22 - i * 0.07, 0.05, 0.78 - i * 0.07, ry);
  const y = top + 0.15, H = 0.5, W = 0.96, D = 0.52;
  const col = (lx, lz, h = H) => {
    const q = loc(m.x, m.z, ry, lx, lz);
    b.add('cyl16', '#ece7dc', q.x, y, q.z, 0.08, h, 0.08);
    for (let f = 0; f < 4; f++) b.add('cyl16', '#d9d2c2', q.x, y + h * (f + 0.5) / 4.3, q.z, 0.084, 0.008, 0.084);   // Trommelfugen
    if (h === H) { b.add('cyl16', '#e3dccb', q.x, y + h - 0.035, q.z, 0.1, 0.02, 0.1); b.add('box', '#e3dccb', q.x, y + h - 0.015, q.z, 0.11, 0.025, 0.11, ry); }
  };
  const fallen = [];
  for (let i = 0; i < 6; i++) for (const lz of [-D / 2, D / 2]) {
    const lx = -W / 2 + (i * W) / 5;
    if (lz > 0 && (i === 1 || i === 4)) { fallen.push(lx); continue; }
    col(lx, lz, lz > 0 && i === 2 ? 0.26 : H);
  }
  for (const lx of [-W / 2, W / 2]) col(lx, 0);
  // Cella-Mauerreste
  for (const [lx, w] of [[-0.18, 0.3], [0.2, 0.2]]) { const q = loc(m.x, m.z, ry, lx, -0.02); b.add('box', '#d8cdb5', q.x, y, q.z, w, 0.14 + rng() * 0.1, 0.06, ry); }
  // Gebälk nur noch über der Rückseite, Giebel teilweise erhalten
  { const q = loc(m.x, m.z, ry, 0, -D / 2); b.add('box', '#e3dccb', q.x, y + H, q.z, W + 0.1, 0.07, 0.12, ry); b.add('box', '#d0c6b2', q.x, y + H + 0.07, q.z, W + 0.1, 0.04, 0.12, ry);
    for (let i = 0; i < 10; i++) { const t = loc(q.x, q.z, ry, -W / 2 + i * W / 9, -0.061); b.add('box', '#cfc5b0', t.x, y + H + 0.015, t.z, 0.03, 0.04, 0.006, ry); } }
  { const q = loc(m.x, m.z, ry, -W / 2, 0); b.add('box', '#e3dccb', q.x, y + H, q.z, 0.12, 0.07, D + 0.1, ry); b.add('roof', '#e3dccb', q.x, y + H + 0.07, q.z, 0.12, 0.14, D + 0.12, ry); }
  // gestürzte Trommeln und Kapitelle vor dem Tempel
  for (const lx of fallen) for (let k = 0; k < 3; k++) { const q = loc(m.x, m.z, ry, lx + k * 0.13 - 0.12, D / 2 + 0.3 + k * 0.02); lying(b, 'cyl16', '#e6e0d3', q.x, gh(ctx, q.x, q.z) + 0.04, q.z, 0.08, 0.11, ry + 0.25 * k); }
  // Treppenweg, Olivenbäume, Steinblöcke, Ziegen auf den Nachbarfeldern
  for (const p of [pts[0], pts[2]]) {
    for (const [x, z] of placeSpread(rng, 4, 0.3, 0.6, (x, z) => Math.abs((p.x + x - m.x) * Math.sin(ry) + (p.z + z - m.z) * Math.cos(ry)) > 0.12)) {
      const g = gh(ctx, p.x + x, p.z + z);
      if (rng() < 0.65) oliveTree(b, p.x + x, g, p.z + z, 0.7, rng);
      else b.add('boulder', pick(rng, ['#d8cdb5', '#c9bda5']), p.x + x, g + 0.03, p.z + z, 0.18, 0.1, 0.13, rng() * 6);
    }
    const gp = { x: p.x * 0.75 + 0.15, z: p.z * 0.75 + 0.2 };
    goat(b, gp.x, gh(ctx, gp.x, gp.z), gp.z, rng() * 6, 1);
  }
  for (let i = 0; i < 2; i++) { const q = loc(m.x, m.z, ry, -0.3 + i * 0.5, -0.56); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7); }
}

function buildFortress(b, pts, rng, ctx) {
  const stone = '#c2ab83', dark = '#a8916b';
  // Kurtinen: Mauerstücke folgen dem Gelände, Zinnen obenauf
  for (const [a, c] of adjacentPairs(pts)) {
    const L = Math.hypot(c.x - a.x, c.z - a.z), n = Math.round(L / 0.16), ang = -Math.atan2(c.z - a.z, c.x - a.x);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = a.x + (c.x - a.x) * t, z = a.z + (c.z - a.z) * t;
      const g = Math.min(gh(ctx, x, z), gh(ctx, a.x + (c.x - a.x) * (i / n), a.z + (c.z - a.z) * (i / n)));
      b.add('box', i % 3 ? stone : '#bba37a', x, g - 0.05, z, L / n + 0.01, 0.5, 0.16, ang);
      b.add('box', dark, x, g + 0.45, z, L / n * 0.5, 0.07, 0.17, ang);
      b.add('box', '#9e8862', x, g + 0.42, z, L / n + 0.01, 0.03, 0.2, ang);
    }
  }
  // runde Ecktürme mit Wehrgang
  for (const p of pts) {
    const g = footing(b, ctx, p.x, p.z, 0.42, 0.42, 0, '#a8916b');
    b.add('cyl16', stone, p.x, g - 0.02, p.z, 0.4, 0.14, 0.4);
    b.add('cyl16', stone, p.x, g + 0.12, p.z, 0.34, 0.62, 0.34);
    b.add('cyl16', dark, p.x, g + 0.72, p.z, 0.4, 0.05, 0.4);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; b.add('box', stone, p.x + Math.cos(a) * 0.18, g + 0.77, p.z + Math.sin(a) * 0.18, 0.06, 0.07, 0.05, -a); }
    for (let i = 0; i < 3; i++) { const a = rng() * 6; b.add('box', '#2f2a26', p.x + Math.cos(a) * 0.172, g + 0.3 + i * 0.13, p.z + Math.sin(a) * 0.172, 0.02, 0.07, 0.03, -a); }
  }
  // Bergfried mit Fenstern und Fahne, kleiner Hof mit Brunnen
  const kg = footing(b, ctx, 0, 0, 0.56, 0.56, 0.3, '#a8916b');
  b.add('box', stone, 0, kg, 0, 0.54, 1.1, 0.54, 0.3);
  b.add('box', dark, 0, kg + 1.1, 0, 0.62, 0.06, 0.62, 0.3);
  for (let i = 0; i < 12; i++) { const s = (i % 3) - 1, side = Math.floor(i / 3); const q = loc(0, 0, 0.3 + side * Math.PI / 2, s * 0.2, 0.29); b.add('box', stone, q.x, kg + 1.16, q.z, 0.08, 0.08, 0.04, 0.3 + side * Math.PI / 2); }
  b.add('cyl6', '#5a5f6a', 0, kg + 1.16, 0, 0.022, 0.42, 0.022);
  b.add('box', '#c94040', 0.11, kg + 1.45, 0, 0.2, 0.12, 0.01);
  for (let i = 0; i < 4; i++) { const w = loc(0, 0, 0.3, -0.12 + (i % 2) * 0.24, 0.272); windowAt(b, w.x, kg + 0.45 + Math.floor(i / 2) * 0.3, w.z, 0.3, 0.05, 0.09, stone, i % 3 ? '#3a3430' : '#ffd45e'); }
  { const d = loc(0, 0, 0.3, 0, 0.272); b.add('box', '#4a3628', d.x, kg, d.z, 0.1, 0.16, 0.015, 0.3); }
  // Hang: Agaven, Opuntien, Schuttsteine außen
  for (const p of pts) {
    const q = { x: p.x * 1.4, z: p.z * 1.4 };
    agave(b, q.x, gh(ctx, q.x, q.z), q.z, 1, rng);
    boulders(b, ctx, rng, p.x * 1.25, p.z * 1.25, 0.25, 2, ['#b3a68e', '#a3977f'], 0.15);
  }
}

function buildQuarry(b, pts, rng, ctx) {
  const m = pts[1];
  const ry = -Math.atan2(m.z - (pts[0].z + pts[2].z) / 2, m.x - (pts[0].x + pts[2].x) / 2);
  const L = (lx, lz) => loc(m.x, m.z, ry, lx, lz);
  const base = gh(ctx, m.x, m.z);
  // Abbauwand: weiße Marmorstufen ins Gelände geschnitten (Sohle eingeebnet, siehe PADS)
  for (let i = 0; i < 5; i++) {
    const q = L(0.08 + i * 0.12, 0), w = 0.9 - i * 0.08;
    b.add('box', i % 2 ? '#efebe3' : '#e2ddd3', q.x, base - 0.02, q.z, 0.13, 0.1 + i * 0.16, w, ry);
    // Sägespuren auf den Stufen
    for (let s = 0; s < 3; s++) { const r = L(0.02 + i * 0.12, -w / 2 + (s + 1) * w / 4); b.add('box', '#cfc9bd', r.x, base + 0.08 + i * 0.16, r.z, 0.006, 0.006, 0.12, ry); }
  }
  // Blöcke beim Abbau: angeschnitten und abgekeilt
  for (let i = 0; i < 3; i++) { const q = L(0.02 + i * 0.12, -0.25 + i * 0.22); b.add('box', '#f4f1ea', q.x, base + 0.08 + i * 0.16, q.z, 0.1, 0.1, 0.16, ry); }
  // Sohle: Blöcke, Bruchstücke, Kran, Lastwagen, Arbeiter
  for (const p of [pts[0], pts[2]]) {
    for (let i = 0; i < 5; i++) {
      const [x, z] = inHex(rng, 0.5), g = gh(ctx, p.x + x, p.z + z);
      const w = 0.16 + rng() * 0.1, h = 0.12 + rng() * 0.08, r = rng() * 6;
      b.add('box', pick(rng, ['#eeeae2', '#e6e2da', '#f4f1ea']), p.x + x, g, p.z + z, w, h, 0.15, r);
      if (rng() < 0.4) b.add('box', '#e8e4dc', p.x + x, g + h, p.z + z, w * 0.8, h * 0.8, 0.13, r + 0.1);
    }
    boulders(b, ctx, rng, p.x, p.z, 0.6, 5, ['#e2ddd3', '#d4cfc4', '#c8c2b6'], 0.1);
  }
  const cr = L(-0.42, 0.45), cg = gh(ctx, cr.x, cr.z);
  b.add('box', '#5a5f6a', cr.x, cg, cr.z, 0.12, 0.05, 0.12, ry);
  rod(b, '#d9a441', cr.x, cg + 0.05, cr.z, cr.x, cg + 0.95, cr.z, 0.045, 'box');
  const tip = L(0.05, 0.1);
  rod(b, '#d9a441', cr.x, cg + 0.88, cr.z, tip.x, cg + 0.95, tip.z, 0.035, 'box');
  rod(b, '#d9a441', cr.x, cg + 0.95, cr.z, cr.x * 2 - tip.x * 0.6, cg + 0.9, cr.z * 2 - tip.z * 0.6, 0.03, 'box');
  rod(b, '#3b3330', cr.x, cg + 1.02, cr.z, tip.x, cg + 0.96, tip.z, 0.006);
  rod(b, '#3b3330', tip.x, cg + 0.95, tip.z, tip.x, base + 0.42, tip.z, 0.006);
  b.add('box', '#eeeae2', tip.x, base + 0.3, tip.z, 0.16, 0.12, 0.14, ry);
  const tr = pts[0], tg = gh(ctx, tr.x, tr.z);
  { const c = loc(tr.x, tr.z, ry, 0.13, 0); b.add('box', '#d9a441', c.x, tg + 0.05, c.z, 0.12, 0.17, 0.17, ry); b.add('box', '#9ec3d8', loc(tr.x, tr.z, ry, 0.19, 0).x, tg + 0.14, loc(tr.x, tr.z, ry, 0.19, 0).z, 0.005, 0.06, 0.13, ry); }
  b.add('box', '#c9922f', tr.x - 0.03, tg + 0.05, tr.z, 0.26, 0.03, 0.18, ry);
  b.add('box', '#eeeae2', tr.x - 0.05, tg + 0.08, tr.z, 0.16, 0.1, 0.12, ry);
  for (const s of [-1, 1]) for (const t of [-0.1, 0.13]) { const q = loc(tr.x, tr.z, ry, t, s * 0.09); lying(b, 'cyl16', '#2b2f3a', q.x, tg + 0.04, q.z, 0.08, 0.03, ry + Math.PI / 2); }
  for (let i = 0; i < 3; i++) { const q = L(-0.3 + rng() * 0.2, -0.4 + rng() * 0.3); person(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.7, '#f29a3a'); }
}

// --- Lavendel ---
function buildDistillery(b, pts, rng) {
  const top = pts[0].top;
  for (const p of pts) lavenderField(b, rng, p.x, p.z, top, (x, z) => Math.hypot(x, z) < 0.72);
  const ry = rng() * 6;
  medHouse(b, -0.1, top, -0.05, 0.6, 0.36, 0.32, ry, rng, { body: '#d9c3a0', shutter: '#4a78b8', flat: false });
  // kupferne Destille mit Rohr und Kühlfass, Feuer darunter
  const s = loc(-0.1, -0.05, ry, 0.3, 0.38);
  b.add('box', '#8a7f74', s.x, top, s.z, 0.26, 0.08, 0.26, ry);
  b.add('cone6', '#ff9a2b', s.x, top + 0.03, s.z, 0.1, 0.08, 0.1);
  b.add('cyl8', '#b87333', s.x, top + 0.08, s.z, 0.22, 0.18, 0.22);
  b.add('sphere', '#b87333', s.x, top + 0.27, s.z, 0.22, 0.14, 0.22);
  const k = loc(-0.1, -0.05, ry, -0.05, 0.46);
  rod(b, '#b87333', s.x, top + 0.32, s.z, k.x, top + 0.24, k.z, 0.03);
  b.add('cyl8', '#8a5a36', k.x, top, k.z, 0.16, 0.24, 0.16);
  // Wagen mit Lavendelbündeln
  const w = loc(-0.1, -0.05, ry, -0.42, 0.3);
  b.add('box', '#8a6244', w.x, top + 0.06, w.z, 0.26, 0.04, 0.16, ry);
  for (const t of [-0.08, 0.08]) { const q = loc(w.x, w.z, ry, t, 0.09); lying(b, 'cyl8', '#6b4a33', q.x, top + 0.06, q.z, 0.1, 0.015, ry + Math.PI / 2); }
  for (let i = 0; i < 4; i++) { const q = loc(w.x, w.z, ry, -0.06 + (i % 2) * 0.12, (Math.floor(i / 2) - 0.5) * 0.08); lying(b, 'cyl8', pick(rng, LAV), q.x, top + 0.13, q.z, 0.07, 0.2, ry + Math.PI / 2); }
  person(b, s.x + 0.2, top, s.z, rng, 0.8);
}

function buildApiary(b, pts, rng) {
  const top = pts[0].top;
  const { ang, ry, P, t0, t1 } = lineAxis(pts);
  // Reihen frei lassen, wo Weg und Bienenstöcke stehen (Abstand quer zur Achse)
  for (const p of pts) lavenderField(b, rng, p.x, p.z, top, (x, z) => Math.abs(-x * Math.sin(ang) + z * Math.cos(ang)) < 0.42);
  // Weg in der Mitte, Bienenstöcke beidseits, Bienen in der Luft
  { const a = P(t0 - 0.7), e = P(t1 + 0.7); segment(b, a.x, a.z, e.x, e.z, top, 0.18, 0.012, '#e6dcc4'); }
  for (let t = t0 - 0.6; t <= t1 + 0.6; t += 0.24) for (const o of [-0.26, 0.26]) { const q = P(t, o); beehive(b, q.x, top, q.z, ry + (o > 0 ? Math.PI : 0), rng); }
  for (let i = 0; i < 26; i++) { const q = P(t0 - 0.6 + rng() * (t1 - t0 + 1.2), (rng() - 0.5) * 1.1); b.add('sphere', '#ffd23a', q.x, top + 0.18 + rng() * 0.4, q.z, 0.03); }
  // Imker im weißen Anzug, Honigstand
  const k = P((t0 + t1) / 2 + 0.2, 0);
  person(b, k.x, top, k.z, rng, 0.85, '#f4f4f0');
  b.add('sphere', '#f4f4f0', k.x, top + 0.2, k.z, 0.11, 0.09, 0.11);
  const st = P(t1 + 0.35, 0.6);
  b.add('box', '#8a6244', st.x, top, st.z, 0.36, 0.16, 0.16, ry);
  for (let i = 0; i < 4; i++) { const q = loc(st.x, st.z, ry, -0.12 + i * 0.08, 0); b.add('cyl8', '#e0952a', q.x, top + 0.16, q.z, 0.05, 0.07, 0.05); }
  b.add('cone4', '#f2c14e', st.x, top + 0.34, st.z, 0.5, 0.12, 0.3, ry + Math.PI / 4);
  for (const q of [0, 1, 2]) { const s = q === 1 ? 0.5 : 0.7; const c = P(t0 + q * (t1 - t0) / 2, -0.75); cypress(b, c.x, top, c.z, s + 0.1, rng); }
}

function buildAbbey(b, pts, rng) {
  const top = pts[0].top;
  const ux = pts[3].x - pts[0].x, uz = pts[3].z - pts[0].z, ang = Math.atan2(uz, ux), ry = -ang;
  const inAbbey = (x, z) => { const lx = x * Math.cos(ang) + z * Math.sin(ang), lz = -x * Math.sin(ang) + z * Math.cos(ang); return Math.abs(lx + 0.3) < 0.9 && Math.abs(lz) < 0.5; };
  for (const p of pts) lavenderField(b, rng, p.x, p.z, top, inAbbey);
  // Kirchenschiff mit Steinplattendach, Apsis, Vierungsturm, Kreuzgang
  const stone = '#d2c4a4', roofC = '#9a948a';
  const L = (lx, lz) => loc(0, 0, ry, lx, lz);
  b.add('box', stone, L(-0.25, 0).x, top, L(-0.25, 0).z, 1.0, 0.44, 0.38, ry);
  b.add('roof', roofC, L(-0.25, 0).x, top + 0.44, L(-0.25, 0).z, 0.42, 0.18, 1.02, ry + Math.PI / 2);
  b.add('cyl8', stone, L(0.25, 0).x, top, L(0.25, 0).z, 0.34, 0.38, 0.34);
  b.add('cone8', roofC, L(0.25, 0).x, top + 0.38, L(0.25, 0).z, 0.38, 0.14, 0.38);
  b.add('box', stone, L(0.02, 0).x, top + 0.44, L(0.02, 0).z, 0.22, 0.3, 0.22, ry);
  b.add('cone4', roofC, L(0.02, 0).x, top + 0.74, L(0.02, 0).z, 0.32, 0.22, 0.32, ry + Math.PI / 4);
  for (let i = 0; i < 4; i++) { const q = L(-0.6 + i * 0.22, 0.195); b.add('box', '#3a3430', q.x, top + 0.24, q.z, 0.05, 0.11, 0.012, ry); }
  b.add('box', stone, L(-0.4, -0.36).x, top, L(-0.4, -0.36).z, 0.66, 0.26, 0.26, ry);
  b.add('roof', roofC, L(-0.4, -0.36).x, top + 0.26, L(-0.4, -0.36).z, 0.28, 0.1, 0.68, ry + Math.PI / 2);
  for (let i = 0; i < 5; i++) { const q = L(-0.68 + i * 0.14, -0.22); b.add('cyl6', '#e3d8c0', q.x, top, q.z, 0.035, 0.16, 0.035); }
  const d = L(-0.76, 0);
  b.add('box', '#5a3d2b', d.x, top, d.z, 0.012, 0.2, 0.12, ry);
  for (const lz of [-0.36, 0.36]) { const q = L(-0.98, lz); cypress(b, q.x, top, q.z, 0.6, rng); }
  person(b, L(-0.9, 0.1).x, top, L(-0.9, 0.1).z, rng, 0.75, '#6b4a33');
}

function balloon(b, x, y, z, c1, c2) {
  b.add('sphere', c1, x, y, z, 0.62, 0.7, 0.62);
  b.add('sphere', c2, x, y + 0.02, z, 0.635, 0.2, 0.635);
  b.add('cone8', c1, x, y - 0.14, z, 0.44, 0.3, 0.44, 0, Math.PI);
  b.add('cone6', '#ff9a2b', x, y - 0.52, z, 0.06, 0.08, 0.06);
  b.add('box', '#8a6244', x, y - 0.66, z, 0.14, 0.1, 0.14);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(b, '#3b3330', x + dx * 0.06, y - 0.56, z + dz * 0.06, x + dx * 0.14, y - 0.38, z + dz * 0.14, 0.008);
}
function buildBalloons(b, pts, rng) {
  const top = pts[0].top;
  for (const p of pts) lavenderField(b, rng, p.x, p.z, top, (x, z) => Math.hypot(x - pts[1].x, z - pts[1].z) < 0.45);
  balloon(b, pts[0].x * 0.8, top + 1.5, pts[0].z * 0.8, '#d94a4a', '#f2c14e');
  balloon(b, pts[2].x * 0.9, top + 2.1, pts[2].z * 0.9, '#3f6bd9', '#f6f3ec');
  balloon(b, pts[1].x + 0.4, top + 2.6, pts[1].z - 0.2, '#2f9e6e', '#f29a3a');
  // am Boden: halb gefüllter Ballon, Gebläse, Helfer
  const m = pts[1], ry = rng() * 6;
  const L = (lx, lz) => loc(m.x, m.z, ry, lx, lz);
  b.add('sphere', '#7d5aa6', L(0.05, 0).x, top + 0.14, L(0.05, 0).z, 0.6, 0.3, 0.4, ry);
  b.add('sphere', '#f2c14e', L(0.05, 0).x, top + 0.15, L(0.05, 0).z, 0.2, 0.31, 0.41, ry);
  b.add('box', '#8a6244', L(-0.32, 0).x, top, L(-0.32, 0).z, 0.12, 0.1, 0.12, ry);
  disc(b, '#5a5f6a', L(-0.42, 0.18).x, top + 0.08, L(-0.42, 0.18).z, 0.14, 0.04, ry - Math.PI / 2);
  for (let i = 0; i < 3; i++) { const q = L(-0.2 + i * 0.18, 0.28); person(b, q.x, top, q.z, rng, 0.75); }
}

// Form-Vorlagen der Baupläne (axiale Koordinaten)
const TRI = [[0, 0], [1, 0], [0, 1]];
const LINE3 = [[-1, 0], [0, 0], [1, 0]];
const BENT = [[-1, 0], [0, 0], [1, -1]];
const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
const LINE4 = [[-1, 0], [0, 0], [1, 0], [2, 0]];
const shape = (s, t) => s.map(([q, r]) => [q, r, t]);
const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: shape(s, t), build });

const LANDMARKS = [
  L('vineyard', 'Weingut', RHOMB, 'wheat', buildVineyard),
  L('cypressroad', 'Zypressenallee', LINE3, 'wheat', buildCypressRoad),
  L('windmills', 'Windmühlen', BENT, 'wheat', buildWindmills),
  L('sunflowers', 'Sonnenblumenfeld', TRI, 'wheat', buildSunflowers),
  L('oilmill', 'Ölmühle', TRI, 'olive', buildOilMill),
  L('trulli', 'Trulli-Hof', RHOMB, 'olive', buildTrulli),
  L('citrus', 'Zitronengarten', BENT, 'olive', buildCitrus),
  L('monastery', 'Kloster im Hain', LINE3, 'olive', buildMonastery),
  L('piazza', 'Piazza', TRI, 'village', buildPiazza),
  L('domechurch', 'Blaue Kuppeln', LINE3, 'village', buildDomeChurch),
  L('amphitheater', 'Amphitheater', RHOMB, 'village', buildAmphitheater),
  L('aqueduct', 'Aquädukt', LINE4, 'village', buildAqueduct),
  L('fishingport', 'Fischerhafen', RHOMB, 'sea', buildFishingPort),
  L('dolphins', 'Delfine', TRI, 'sea', buildDolphins),
  L('regatta', 'Segelregatta', LINE3, 'sea', buildRegatta),
  L('seaarch', 'Felsentor', BENT, 'sea', buildSeaArch),
  L('cliffmonastery', 'Felsenkloster', TRI, 'rock', buildCliffMonastery),
  L('temple', 'Tempelruine', LINE3, 'rock', buildTemple),
  L('fortress', 'Bergfestung', RHOMB, 'rock', buildFortress),
  L('quarry', 'Marmorbruch', BENT, 'rock', buildQuarry),
  L('distillery', 'Lavendel-Destille', TRI, 'lavender', buildDistillery),
  L('apiary', 'Imkerei', LINE3, 'lavender', buildApiary),
  L('abbey', 'Abtei im Lavendel', RHOMB, 'lavender', buildAbbey),
  L('balloons', 'Heißluftballons', BENT, 'lavender', buildBalloons),
];

// Bauplätze im Gelände (lokal zum Mittelpunkt der Speziallandschaft): dort wird eingeebnet
const PADS = {
  cliffmonastery: (pts) => [{ x: pts[0].x, z: pts[0].z, r: 0.44, e: 0.95, rel: 1.0, fall: 0.25 }, ...pathPads(monkPath(pts), 0.04, GRAVEL)],
  temple: (pts) => [{ x: pts[1].x, z: pts[1].z, r: 0.62, e: 0.7, rel: 1.0, fall: 0.35 }],
  fortress: (pts) => [...pts.map((p) => ({ x: p.x, z: p.z, r: 0.3, rel: 0.85, fall: 0.3 })), { x: 0, z: 0, r: 0.4, rel: 0.9, fall: 0.3 }],
  quarry: (pts) => [{ x: pts[1].x, z: pts[1].z, r: 0.5, rel: 0.55, fall: 0.25 }, ...[pts[0], pts[2]].map((p) => ({ x: p.x, z: p.z, r: 0.45, rel: 0.5, fall: 0.3, paint: '#d9d3c4', det: [0, 0.3, 0.5, 0] }))],
};
for (const d of LANDMARKS) if (PADS[d.id]) d.pads = PADS[d.id];

// Rand einzigartiger Felder: passt sich der Landschaft der Nachbarn an
const RIM = (b) => ({
  rock: (x, y, z, rng, s) => b.add('boulder', pick(rng, ['#b3a68e', '#a3977f', '#c0b49e']), x, y + 0.03 * s, z, 0.2 * s, 0.12 * s, 0.17 * s, rng() * 6),
  olive: (x, y, z, rng, s) => oliveTree(b, x, y, z, 0.5 * s, rng),
  wheat: (x, y, z, rng, s) => { for (let k = 0; k < 5; k++) b.add('cyl6', pick(rng, ['#c9a548', '#d6b257', '#b8953e']), x + (rng() - 0.5) * 0.12, y, z + (rng() - 0.5) * 0.12, 0.012, 0.16 * s, 0.012); },
  village: (x, y, z, rng, s) => { b.add('cyl8', '#b5562f', x, y, z, 0.07 * s, 0.1 * s, 0.07 * s); b.add('sphere', pick(rng, ['#c2308a', '#d2453a', '#4f7a35']), x, y + 0.12 * s, z, 0.08 * s, 0.07 * s, 0.08 * s); },
  sea: (x, y, z, rng, s, g) => { if (g.s < 0.5) b.add('boulder', '#a89c84', x, y + 0.02, z, 0.16 * s, 0.07 * s, 0.13 * s, rng() * 6); },
  lavender: (x, y, z, rng, s) => { b.add('sphere', pick(rng, LAV), x, y + 0.04 * s, z, 0.13 * s, 0.09 * s, 0.13 * s); b.add('sphere', pick(rng, LAV_TOP), x, y + 0.09 * s, z, 0.09 * s, 0.05 * s, 0.09 * s); },
});
const withRim = (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });

// ---------- Einzigartige Felder (Belohnungen) ----------
function uniqueTrullo(b, rng, top) {
  trullo(b, -0.1, top, -0.05, 1.35, rng, 0.4);
  trullo(b, 0.32, top, 0.12, 0.95, rng, 1.2);
  for (let i = 0; i < 9; i++) {
    const a0 = 2.2 + (i / 9) * 2.6, a1 = 2.2 + ((i + 1) / 9) * 2.6;
    segment(b, Math.cos(a0) * 0.62, Math.sin(a0) * 0.62, Math.cos(a1) * 0.62, Math.sin(a1) * 0.62, top, 0.06, 0.08, '#c9bda5');
  }
  oliveTree(b, 0.4, top, -0.42, 0.85, rng);
  oliveTree(b, -0.45, top, 0.38, 0.75, rng);
  opuntia(b, 0.5, top, 0.45, 0.9, rng);
}

function uniqueWindmill(b, rng, top) {
  windmill(b, -0.05, top, -0.05, 0.6, 1.3, rng);
  for (let i = 0; i < 3; i++) b.add('sphere', '#e2d4b0', 0.38 + (i % 2) * 0.1, top + 0.06, 0.3 + i * 0.07, 0.1, 0.13, 0.09);
  bale(b, -0.45, top, 0.4, 0.3);
  for (let i = 0; i < 6; i++) { const [x, z] = inHex(rng, 0.62); if (Math.hypot(x + 0.05, z + 0.05) > 0.4) b.add('cone4', '#e2c36a', x, top, z, 0.06, 0.16, 0.06, rng() * 6); }
}

function uniqueFountain(b, rng, top) {
  b.add('cyl8', '#e3d3b0', 0, top, 0, 1.3, 0.016, 1.3);
  fountain(b, 0, top, 0, 1.25);
  for (const a of [0.5, 3.6]) { const x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5; b.add('box', '#8a6244', x, top + 0.05, z, 0.26, 0.03, 0.08, -a + Math.PI / 2); for (const s of [-1, 1]) { const p = loc(x, z, -a + Math.PI / 2, s * 0.1, 0); b.add('box', STONE_D, p.x, top, p.z, 0.04, 0.05, 0.08, -a + Math.PI / 2); } }
  cypress(b, -0.55, top, -0.3, 0.6, rng);
  cypress(b, 0.55, top, 0.32, 0.6, rng);
  lemonTree(b, 0.1, top, -0.58, 0.75, rng);
  person(b, -0.3, top, 0.45, rng, 0.75);
}

function uniqueLighthouse(b, rng, top) {
  b.add('cyl8', SEA, 0.25, top - 0.01, 0.25, 0.9, 0.02, 0.8);
  b.add('rock', '#d8cdb5', -0.15, top + 0.05, -0.1, 0.8, 0.24, 0.7, 0.5);
  b.add('cyl8', WHITE, -0.15, top + 0.12, -0.1, 0.24, 0.7, 0.24);
  b.add('cyl8', '#3f8a55', -0.15, top + 0.82, -0.1, 0.28, 0.04, 0.28);
  b.add('cyl8', '#fff3a0', -0.15, top + 0.86, -0.1, 0.16, 0.12, 0.16);
  b.add('cone8', '#3f8a55', -0.15, top + 0.98, -0.1, 0.24, 0.12, 0.24);
  medHouse(b, 0.2, top, -0.42, 0.3, 0.22, 0.2, 0.3, rng, { body: WHITE, flat: true, shutter: '#3f8a55' });
  fishingBoat(b, rng, 0.35, top + 0.02, 0.35, 2.4);
  gull(b, 0.1, top + 1.0, 0.2, 0.7);
}

function uniqueChapel(b, rng, top, ctx) {
  const ry = 0.5;
  const y = footing(b, ctx, 0, 0, 0.5, 0.6, ry, '#c9bda5');
  // geweißelter Hof mit Natursteinmauer und Treppe
  b.add('cyl16', '#e9e2d4', 0, y - 0.02, 0, 0.98, 0.03, 0.9);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    if (Math.abs(((a - 1.1 + Math.PI) % (2 * Math.PI)) - Math.PI) < 0.25) continue;
    b.add('box', i % 2 ? '#d8cdb5' : '#cdbf9f', Math.cos(a) * 0.48, y - 0.02, Math.sin(a) * 0.44, 0.17, 0.07, 0.05, -a + Math.PI / 2);
  }
  b.add('box', WHITE, 0, y, 0, 0.4, 0.3, 0.5, ry);
  b.add('box', '#e9e2d4', 0, y + 0.3, 0, 0.42, 0.02, 0.52, ry);
  b.add('cyl16', WHITE, 0, y + 0.32, 0, 0.24, 0.08, 0.24);
  b.add('dome', BLUE, 0, y + 0.4, 0, 0.25, 0.22, 0.25);
  b.add('cyl16', WHITE, 0, y + 0.6, 0, 0.04, 0.04, 0.04);
  b.add('box', '#e8c25a', 0, y + 0.64, 0, 0.012, 0.09, 0.012);
  b.add('box', '#e8c25a', 0, y + 0.69, 0, 0.045, 0.012, 0.012, ry);
  // Glockengiebel mit zwei Glocken
  const g = loc(0, 0, ry, 0, -0.24);
  b.add('box', WHITE, g.x, y + 0.3, g.z, 0.26, 0.2, 0.05, ry);
  b.add('roof', WHITE, g.x, y + 0.5, g.z, 0.26, 0.05, 0.05, ry);
  for (const lx of [-0.06, 0.06]) { const p = loc(g.x, g.z, ry, lx, 0); b.add('box', '#3a3430', p.x, y + 0.38, p.z, 0.06, 0.08, 0.055, ry); b.add('sphere', '#b88a3a', p.x, y + 0.4, p.z, 0.035); }
  // Tür, Fenster, Stufen
  const d = loc(0, 0, ry, 0, 0.251);
  b.add('box', BLUE, d.x, y, d.z, 0.09, 0.16, 0.012, ry);
  for (const lz of [-0.1, 0.1]) { const p = loc(0, 0, ry, 0.201, lz); windowAt(b, p.x, y + 0.13, p.z, ry + Math.PI / 2, 0.04, 0.07, WHITE, BLUE); }
  for (let k = 0; k < 3; k++) { const p = loc(0, 0, ry, 0, 0.3 + k * 0.07); b.add('box', '#e9e2d4', p.x, gh(ctx, p.x, p.z) - 0.02, p.z, 0.2, y - gh(ctx, p.x, p.z) + 0.04 - k * 0.015, 0.07, ry); }
  // Bougainvillea, Zypresse, Agave, Bank
  b.add('sphere', '#b8307a', 0.28, y + 0.1, 0.2, 0.18, 0.2, 0.13, 0.4);
  b.add('sphere', '#d24a90', 0.3, y + 0.2, 0.16, 0.1, 0.1, 0.08);
  cypress(b, -0.32, y - 0.02, -0.18, 0.5, rng);
  agave(b, -0.36, y - 0.02, 0.22, 0.8, rng);
  { const p = loc(0, 0, ry, 0.3, 0.12); b.add('box', '#6b4a33', p.x, y, p.z, 0.04, 0.05, 0.16, ry); }
}

function uniqueBeehouse(b, rng, top) {
  lavenderField(b, rng, 0, 0, top, (x, z) => z < 0.05 && x > -0.5, 0.9);
  medHouse(b, 0.1, top, -0.35, 0.36, 0.26, 0.24, 0, rng, { body: '#d9c3a0', shutter: '#4a78b8', flat: false });
  for (let i = 0; i < 4; i++) beehive(b, -0.4 + i * 0.15, top, -0.32 + (i % 2) * 0.04, 0, rng);
  for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.6); b.add('sphere', '#ffd23a', x, top + 0.2 + rng() * 0.3, z, 0.03); }
}

function uniqueColumns(b, rng, top, ctx) {
  const ry = 0.3;
  const y = footing(b, ctx, 0, 0, 0.94, 0.44, ry, '#b3a68e');
  b.add('box', '#d8cdb5', 0, y, 0, 0.94, 0.05, 0.44, ry);
  b.add('box', '#e0d6c2', 0, y + 0.05, 0, 0.86, 0.04, 0.36, ry);
  for (let i = 0; i < 4; i++) {
    const p = loc(0, 0, ry, -0.33 + i * 0.22, 0);
    const h = i === 3 ? 0.28 : 0.7;
    b.add('cyl16', '#e3dccb', p.x, y + 0.09, p.z, 0.13, 0.03, 0.13);
    b.add('cyl16', '#ece7dc', p.x, y + 0.12, p.z, 0.095, h, 0.095);
    for (let f = 1; f < 4; f++) b.add('cyl16', '#d9d2c2', p.x, y + 0.12 + h * f / 4, p.z, 0.098, 0.006, 0.098);
    if (i < 3) { b.add('cyl16', '#e3dccb', p.x, y + 0.1 + h, p.z, 0.12, 0.025, 0.12); b.add('box', '#e3dccb', p.x, y + 0.12 + h, p.z, 0.14, 0.03, 0.14, ry); }
  }
  const a = loc(0, 0, ry, -0.11, 0);
  b.add('box', '#e3dccb', a.x, y + 0.85, a.z, 0.6, 0.07, 0.16, ry);
  b.add('box', '#d0c6b2', a.x, y + 0.92, a.z, 0.6, 0.04, 0.17, ry);
  // umgestürzte Säule (zerbrochen in Trommeln), Kapitell im Gras
  for (let k = 0; k < 3; k++) { const p = loc(0.2, 0.42, 1.1, k * 0.13 - 0.12, k * 0.02); lying(b, 'cyl16', '#e6e0d3', p.x, gh(ctx, p.x, p.z) + 0.045, p.z, 0.095, 0.11, 1.1 + k * 0.15); }
  { const p = { x: -0.3, z: 0.4 }; b.add('box', '#e3dccb', p.x, gh(ctx, p.x, p.z), p.z, 0.15, 0.06, 0.15, 0.6); }
  { const p = { x: -0.45, z: -0.42 }; oliveTree(b, p.x, gh(ctx, p.x, p.z), p.z, 0.8, rng); }
  { const p = { x: 0.5, z: -0.3 }; agave(b, p.x, gh(ctx, p.x, p.z), p.z, 0.8, rng); }
}

// ---------- Umgebung: warme Luft mit Staubkörnchen und Schmetterlingen ----------
function moteTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const ctx = cv.getContext('2d');
  const grd = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(255,246,225,.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function warmAir(scene, opts = {}) {
  const amount = opts.amount ?? 1;
  const tex = moteTexture();
  const layers = [
    { n: Math.round(110 * amount), W: 40, H: 1.4, size: 0.02, speed: [-0.02, 0.05], sway: 0.25, opacity: 0.5, color: '#ffe7b0', flutter: 0 },
    { n: Math.round(18 * amount), W: 24, H: 1.0, size: 0.055, speed: [-0.02, 0.02], sway: 0.6, opacity: 0.85, color: '#fff8e8', flutter: 1 },
  ].filter((l) => l.n > 0);
  const objs = layers.map((L) => {
    const pos = new Float32Array(L.n * 3), speed = new Float32Array(L.n);
    for (let i = 0; i < L.n; i++) {
      pos[i * 3] = (Math.random() - 0.5) * L.W;
      pos[i * 3 + 1] = 0.35 + Math.random() * L.H;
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
    update(dt, center, spread = 1) {
      t += dt;
      for (const o of objs) {
        const { L, pos, speed } = o;
        for (let i = 0; i < L.n; i++) {
          // Schmetterlinge flattern auf und ab, Staub steigt langsam
          pos[i * 3 + 1] += dt * speed[i] + (L.flutter ? Math.sin(t * 9 + i * 2.3) * dt * 0.35 : 0);
          pos[i * 3] += (Math.sin(t * 0.5 + i) * 0.5 + 0.3) * dt * L.sway;
          pos[i * 3 + 2] += Math.cos(t * 0.4 + i * 1.3) * dt * L.sway * 0.6;
          if (pos[i * 3 + 1] > L.H + 0.5) pos[i * 3 + 1] = 0.35;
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

export default {
  id: 'mittelmeer',
  name: 'Mittelmeer',
  blurb: 'Oliven, Lavendel, türkises Meer',
  badge: ['#fcd9a5', '#d9772f', '#8a3b1d'],
  glyph: 'amphora',
  ink: '#FFFFFF',
  background: '#78ade6',
  frontierColor: '#ffffff',
  slotColor: '#fff1d0',
  frameColor: '#d2b48c',
  defaultType: 'wheat',
  start: ['wheat', 'olive', 'village', 'wheat', 'sea', 'rock', 'lavender'],
  waterType: 'sea',
  mountainType: 'rock',
  relief: { low: '#959763', rock: '#bdb09a', dark: '#968873', snow: '#d4c9b4', wet: '#56503f', flower: '#7f63b0', lush: '#76883e' },
  // Gebirge passt sich den Nachbarn an: grüne Hänge neben Hain und Feld, nasser Fels am Meer, Lavendel an den Hängen
  affinity: { olive: 'green', wheat: 'green', sea: 'wet', lavender: 'flower' },
  shore: '#d8c391',
  terrains: {
    wheat: { surface: 'grass', name: 'Kornfeld', glyph: 'wheat', ink: '#FFF7DC', rough: 0.95, color: '#ccaa52', side: '#8f6e44', ui: '#c99a2e', weight: 21, deco: decoWheat },
    olive: { surface: 'moss', name: 'Olivenhain', glyph: 'olive', ink: '#F1F7E4', rough: 0.92, color: '#949c62', side: '#6e5a40', ui: '#6f8a3a', weight: 21, deco: decoOlive },
    village: { surface: 'dirt', name: 'Dorf', glyph: 'house', ink: '#FFF1E6', rough: 0.88, color: '#d2bf98', side: '#a08158', ui: '#c8643b', weight: 18, deco: decoVillage },
    sea: { surface: 'sand', name: 'Meer', glyph: 'wave', ink: '#D9FBFF', rough: 0.1, color: SEA, side: '#1f6f8a', ui: '#1f8fb0', height: 0.14, weight: 16, deco: decoSea },
    rock: { surface: 'rock', name: 'Kalkfels', glyph: 'mountain', ink: '#FBF8F1', rough: 0.82, color: '#c0b49e', side: '#9a8f7c', ui: '#a39780', weight: 12, deco: decoRock },
    lavender: { surface: 'dirt', name: 'Lavendel', glyph: 'lavender', ink: '#F4ECFF', rough: 0.92, color: '#968aa8', side: '#7a6a58', ui: '#8063c0', weight: 10, deco: decoLavender },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { wheat: 'Weizenmeer', olive: 'Uralter Hain', village: 'Altstadt', sea: 'Blaue Bucht', rock: 'Felsmassiv', lavender: 'Lavendelmeer' },
  uniqueBase: { color: '#c9b78a', side: '#8f6e44' },
  uniques: [
    { id: 'trullo', name: 'Trullo', likes: 'olive', mult: 2, build: uniqueTrullo },
    { id: 'windmill', name: 'Windmühle', likes: 'wheat', mult: 2, build: uniqueWindmill },
    { id: 'fountain', name: 'Stadtbrunnen', likes: 'village', mult: 2, build: uniqueFountain },
    { id: 'lighthouse', name: 'Leuchtturm', likes: 'sea', mult: 2, build: uniqueLighthouse },
    { id: 'chapel', name: 'Weiße Kapelle', likes: 'rock', mult: 2, build: uniqueChapel, pad: 0.56 },
    { id: 'beehouse', name: 'Bienenhaus', likes: 'lavender', mult: 2, build: uniqueBeehouse },
    { id: 'columns', name: 'Säulenruine', likes: 'rock', mult: 3, build: uniqueColumns },
  ].map(withRim),
  ambient: warmAir,
  // Himmel/Licht: tiefblauer Mittag mit warmem Dunst am Horizont
  // Klares, warmes Wasser über hellem Sand: Rot wird gedämpft, Grün und Blau kommen durch -> Türkis
  water: { absorb: [17, 4.2, 5.2], deep: '#0e8fa6', mix: 0.3, gain: 0.42 },
  sky: { top: '#2a66c2', mid: '#78ade6', horizon: '#f2e6c8', fog: '#cddbe6', sun: '#fff0c8', fill: '#b3c8ea', rim: '#ffe8c4', clouds: '#ffffff' },
  // Oberfläche je Farbe: [Rauheit, Metall, Leuchten]
  surfaces: {
    // Fenster, Leuchtfeuer, Feuer
    '#ffd45e': [0.5, 0, 1], '#fff3a0': [0.4, 0, 1.2], '#ff9a2b': [0.5, 0, 1.1],
    // Wasser, Glas
    '#2a9bb5': [0.1, 0, 0], '#5fb8cf': [0.1, 0, 0], '#cfeef7': [0.15, 0, 0],
    // glasierte Kuppeln, Lack, Honig
    '#2f62b0': [0.3, 0.1, 0], '#d94a4a': [0.45, 0, 0], '#3f6bd9': [0.45, 0, 0], '#e0952a': [0.2, 0, 0.1],
    // Metall: Kupfer, Gold, Stahl
    '#b87333': [0.35, 0.8, 0], '#e8c25a': [0.3, 1, 0], '#b88a3a': [0.35, 0.9, 0], '#5a5f6a': [0.4, 0.7, 0],
    // Marmor
    '#eeeae2': [0.35, 0, 0],
  },
  en: {
    name: 'Mediterranean',
    blurb: 'Olives, lavender, turquoise sea',
    terrains: { wheat: 'Wheat field', olive: 'Olive grove', village: 'Village', sea: 'Sea', rock: 'Limestone', lavender: 'Lavender' },
    clusters: { wheat: 'Sea of wheat', olive: 'Ancient grove', village: 'Old town', sea: 'Blue bay', rock: 'Massif', lavender: 'Sea of lavender' },
    supers: {
      vineyard: 'Winery', cypressroad: 'Cypress Avenue', windmills: 'Windmills', sunflowers: 'Sunflower Field',
      oilmill: 'Olive Mill', trulli: 'Trulli Farm', citrus: 'Lemon Garden', monastery: 'Grove Monastery',
      piazza: 'Piazza', domechurch: 'Blue Domes', amphitheater: 'Amphitheatre', aqueduct: 'Aqueduct',
      fishingport: 'Fishing Harbour', dolphins: 'Dolphins', regatta: 'Sailing Regatta', seaarch: 'Sea Arch',
      cliffmonastery: 'Cliff Monastery', temple: 'Temple Ruin', fortress: 'Hill Fortress', quarry: 'Marble Quarry',
      distillery: 'Lavender Distillery', apiary: 'Apiary', abbey: 'Lavender Abbey', balloons: 'Hot-Air Balloons',
    },
    uniques: { trullo: 'Trullo', windmill: 'Windmill', fountain: 'Town Fountain', lighthouse: 'Lighthouse', chapel: 'White Chapel', beehouse: 'Bee House', columns: 'Column Ruin' },
  },
};
