// Gemeinsame Bausteine für die Länder ab Schottland: Verteilen von Punkten, Menschen, Tiere, Häuser, Bäume,
// Boote, Zäune, Mauern, Dorfwege und Gebirgs-/Seedeko. Alle Teile sind so gesetzt, dass sie sich berühren
// (Formen: Quader, Zylinder, Kegel, Kuppel und Dach stehen mit dem Boden auf y, Kugel und Bausch sind mittig).
import { pick, inHex, loc } from '../geo.js';
import { edgeAngle } from '../hex.js';
import { rod, gh, footing, windowAt, adaptiveRim, shade, nearType } from './kit.js';

// ---------- Verteilen ----------
export const count = (c, base) => Math.max(1, Math.round(base * c.frac));
export function spreadIn(c, n, minD, ok = () => true) {
  const pts = [];
  let tries = 0;
  while (pts.length < n && tries++ < 140) {
    const [x, z] = c.pt();
    if (!ok(x, z)) continue;
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > minD)) pts.push([x, z]);
  }
  return pts;
}
export function placeSpread(rng, n, minD, rad, ok = () => true) {
  const pts = [];
  let tries = 0;
  while (pts.length < n && tries++ < 90) {
    const [x, z] = inHex(rng, rad);
    if (!ok(x, z)) continue;
    if (pts.every((p) => Math.hypot(p[0] - x, p[1] - z) > minD)) pts.push([x, z]);
  }
  return pts;
}
export const segDist = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};
export const mid = (pts) => pts[Math.floor(pts.length / 2)];
export const centroid = (pts) => ({ x: pts.reduce((s, p) => s + p.x, 0) / pts.length, z: pts.reduce((s, p) => s + p.z, 0) / pts.length });
// Drehung, bei der die lokale x-Achse von a nach e zeigt
export const axis = (a, e) => -Math.atan2(e.z - a.z, e.x - a.x);
// Drehung, bei der die Vorderseite (lokal +z, Tür) von p zu q schaut
export const faceTo = (p, q) => Math.atan2(q.x - p.x, q.z - p.z);
export const lerpP = (a, e, t) => ({ x: a.x + (e.x - a.x) * t, z: a.z + (e.z - a.z) * t });

// ---------- Speziallandschaften: Formen ----------
export const TRI = [[0, 0], [1, 0], [0, 1]];
export const LINE3 = [[-1, 0], [0, 0], [1, 0]];
export const BENT = [[-1, 0], [0, 0], [1, -1]];
export const RHOMB = [[0, 0], [1, 0], [0, 1], [1, 1]];
export const L = (id, name, s, t, build) => ({ id, name, bonus: s.length >= 4 ? 30 : 20, cells: s.map(([q, r]) => [q, r, t]), build });
export const withRimOf = (RIM) => (u) => ({ ...u, build: (b, rng, top, ctx) => { u.build(b, rng, top, ctx); adaptiveRim(b, ctx, rng, RIM(b)); } });
// Gebirgs-Speziallandschaft: Platz in der Mitte einebnen
export const flatPad = (r = 0.6, rel = 0.5) => (pts) => [{ x: mid(pts).x, z: mid(pts).z, r, e: 0.3, rel, fall: 0.35 }];

// ---------- Menschen ----------
// o.body (Farbe) oder o.bodies (Liste), o.skin, o.hat: Farbe für Hut/Kopftuch, o.hatShape: 'cap' | 'cone' | 'wide' | 'scarf'
export function person(b, x, y, z, rng, s = 1, o = {}) {
  const c = o.body || pick(rng, o.bodies || ['#3f6fb0', '#b04a3a', '#3f8a5a', '#d0a03a', '#6a4a8a']);
  b.add('cone8', c, x, y, z, 0.15 * s, 0.23 * s, 0.13 * s, rng() * 6);
  b.add('sphere', o.skin || '#e8c4a8', x, y + 0.25 * s, z, 0.066 * s);
  const hc = o.hat || shade(o.hair || '#4a3424', 1);
  const hs = o.hatShape || 'cap';
  if (hs === 'cone') b.add('cone8', hc, x, y + 0.27 * s, z, 0.13 * s, 0.09 * s, 0.13 * s);
  else if (hs === 'wide') { b.add('cyl16', hc, x, y + 0.27 * s, z, 0.16 * s, 0.008 * s, 0.16 * s); b.add('cyl16', hc, x, y + 0.27 * s, z, 0.07 * s, 0.05 * s, 0.07 * s); }
  else if (hs === 'scarf') b.add('dome', hc, x, y + 0.235 * s, z, 0.08 * s, 0.09 * s, 0.08 * s);
  else b.add('dome', hc, x, y + 0.258 * s, z, 0.07 * s, 0.06 * s, 0.07 * s);
}

// ---------- Tiere ----------
// Vierbeiner: o.body, o.head, o.leg, o.len (Rumpflänge), o.tall (Beinlänge), o.neck (Hals nach oben, z. B. Lama/Giraffe),
// o.horns, o.ears, o.tail, o.wool (Bausch-Rumpf)
export function quad(b, x, y, z, ry, s, o = {}) {
  const body = o.body || '#e8e4dc', head = o.head || body, leg = o.leg || shade(body, 0.6);
  const len = (o.len ?? 0.22) * s, tall = (o.tall ?? 0.07) * s, w = (o.w ?? 0.11) * s, hgt = (o.h ?? 0.1) * s;
  const by = y + tall + hgt * 0.4;
  b.add(o.wool ? 'puff' : 'sphere', body, x, by, z, w, hgt, len, ry);
  for (const fx of [-1, 1]) for (const fz of [-1, 1]) {
    const p = loc(x, z, ry, fx * w * 0.28, fz * len * 0.32);
    b.add('cyl6', leg, p.x, y, p.z, 0.022 * s, tall + hgt * 0.3, 0.022 * s, ry);
  }
  const neck = (o.neck ?? 0) * s;
  const hp = loc(x, z, ry, 0, len * 0.48 + (neck ? 0.01 * s : 0.02 * s));
  const hy = by + hgt * 0.15 + neck;
  if (neck) rod(b, o.neckColor || body, hp.x, by, hp.z, hp.x, hy, hp.z, 0.04 * s, 'cyl8');
  const hf = loc(hp.x, hp.z, ry, 0, 0.03 * s);
  b.add('sphere', head, hf.x, hy, hf.z, 0.06 * s, 0.06 * s, 0.09 * s, ry);
  if (o.ears) for (const k of [-1, 1]) { const e = loc(hp.x, hp.z, ry, k * 0.025 * s, 0.01 * s); b.add('cone4', o.ears, e.x, hy + 0.02 * s, e.z, 0.018 * s, 0.05 * s, 0.012 * s, ry); }
  if (o.horns) for (const k of [-1, 1]) { const e = loc(hp.x, hp.z, ry, k * 0.025 * s, 0.01 * s); b.add('cone4', o.horns, e.x, hy + 0.015 * s, e.z, 0.014 * s, 0.05 * s, 0.014 * s, ry, 0, k * 0.8); }
  if (o.tail) { const t = loc(x, z, ry, 0, -len * 0.5); b.add('cone4', o.tail, t.x, by - hgt * 0.35, t.z, 0.02 * s, hgt * 0.7, 0.02 * s, ry); }
}

// ---------- Häuser ----------
// Satteldachhaus. o: wall, roof, trim, door, glass, shutter, plinth, roofH, chimney (Farbe | false), y (feste Höhe), eave
export function gable(b, ctx, x, z, w, d, h, ry, o = {}) {
  const wall = o.wall || '#efe8da', roof = o.roof || '#5a4a44', trim = o.trim || '#f4f0e8', glass = o.glass || '#ffd45e';
  const y = o.y ?? (ctx ? footing(b, ctx, x, z, w, d, ry, o.plinth || '#7a756d') : 0);
  b.add('box', wall, x, y, z, w, h, d, ry);
  const nWin = Math.max(1, Math.round(w / 0.18));
  for (const side of [1, -1]) for (let i = 0; i < nWin; i++) {
    if (side === 1 && i === Math.floor(nWin / 2)) continue;
    const p = loc(x, z, ry, (i - (nWin - 1) / 2) * (w / nWin), side * (d / 2 + 0.006));
    windowAt(b, p.x, y + h * 0.5, p.z, ry, 0.06, 0.08, trim, glass, o.shutter || null);
  }
  { const p = loc(x, z, ry, nWin > 1 ? 0 : w * 0.2, d / 2 + 0.006); b.add('box', o.door || '#5a3d2b', p.x, y, p.z, 0.07, Math.min(0.14, h * 0.75), 0.012, ry); }
  const rh = o.roofH ?? h * 0.7, ow = w * 1.16, od = d * 1.2;
  if (o.eave !== false) b.add('roof', o.eave || shade(roof, 0.7), x, y + h - 0.015, z, ow * 1.01, rh * 1.01, od * 1.01, ry + Math.PI / 2);
  b.add('roof', roof, x, y + h, z, ow, rh, od, ry + Math.PI / 2);
  if (o.chimney !== false) { const p = loc(x, z, ry, w * 0.3, -d * 0.15); b.add('box', o.chimney || '#7a6e66', p.x, y + h + rh * 0.2, p.z, 0.05, rh * 0.95, 0.05, ry); }
  return y;
}
// Flachdachhaus (Lehm, Kalk): Brüstung, kleine Fenster, Tür. o: wall, trim, door, glass, parapet, y
export function flatHouse(b, ctx, x, z, w, d, h, ry, o = {}) {
  const wall = o.wall || '#d8b890', y = o.y ?? (ctx ? footing(b, ctx, x, z, w, d, ry, o.plinth || shade(wall, 0.8)) : 0);
  b.add('box', wall, x, y, z, w, h, d, ry);
  if (o.parapet !== false) b.add('box', shade(wall, 0.92), x, y + h, z, w + 0.012, 0.03, d + 0.012, ry);
  const nWin = Math.max(1, Math.round(w / 0.2));
  for (let i = 0; i < nWin; i++) {
    const p = loc(x, z, ry, (i - (nWin - 1) / 2) * (w / nWin), d / 2 + 0.005);
    if (i === Math.floor(nWin / 2)) b.add('box', o.door || '#6a4a2e', p.x, y, p.z, 0.07, Math.min(0.14, h * 0.7), 0.012, ry);
    else b.add('box', o.glass || '#3a3430', p.x, y + h * 0.55, p.z, 0.05, 0.07, 0.012, ry);
  }
  for (const k of [-1, 1]) { const p = loc(x, z, ry, k * (w / 2 + 0.004), 0); b.add('box', o.glass || '#3a3430', p.x, y + h * 0.55, p.z, 0.05, 0.07, 0.012, ry + Math.PI / 2); }
  return y;
}

// ---------- Bäume ----------
// Laubbaum: Stamm mit Ästen, mehrere Bausche. o.trunk, o.crowns (Farben), o.h (Stammhöhe), o.w (Kronenbreite)
export function broadTree(b, x, y, z, s, rng, o = {}) {
  const tr = o.trunk || '#6b4a33', C = pick(rng, o.crowns || ['#4a8a3a', '#5a9a44', '#3f7a34']), h = (o.h ?? 0.32) * s, w = (o.w ?? 0.5) * s, ry = rng() * 6;
  rod(b, tr, x, y, z, x, y + h + 0.06 * s, z, 0.07 * s, 'cyl8');
  for (let k = 0; k < 3; k++) { const e = loc(x, z, ry + k * 2.1, w * 0.22, 0); b.add('puff', k % 2 ? C : shade(C, 1.08), e.x, y + h + w * 0.25, e.z, w * 0.62, w * 0.5, w * 0.6, rng() * 6); }
  b.add('puff', shade(C, 1.15), x, y + h + w * 0.45, z, w * 0.55, w * 0.45, w * 0.52, ry);
}
// Nadelbaum: Stamm und drei überlappende Kegel. o.greens, o.trunk, o.snow
export function conifer(b, x, y, z, s, rng, o = {}) {
  const G = o.greens || ['#2e5e3a', '#3a6e44', '#28543a'], g1 = pick(rng, G), g2 = pick(rng, G), t = rng() * 3;
  b.add('cyl6', o.trunk || '#5e4330', x, y, z, 0.07 * s, 0.2 * s, 0.07 * s);
  b.add('cone6', g1, x, y + 0.12 * s, z, 0.5 * s, 0.42 * s, 0.5 * s, t);
  b.add('cone6', g2, x, y + 0.34 * s, z, 0.38 * s, 0.36 * s, 0.38 * s, t + 0.5);
  b.add('cone6', g1, x, y + 0.53 * s, z, 0.26 * s, 0.32 * s, 0.26 * s, t + 1);
  if (o.snow) b.add('cone6', o.snow, x, y + 0.66 * s, z, 0.14 * s, 0.19 * s, 0.14 * s, t + 1);
}
// Palme: gebogener Stamm aus Stücken, Wedel als schräge Blätter, Krone sitzt auf dem Stammende
export function palm(b, x, y, z, s, rng, o = {}) {
  const ry = rng() * 6, lean = 0.1 + rng() * 0.12, H = (o.h ?? 0.7) * s;
  let px = x, pz = z, py = y;
  for (let i = 1; i <= 4; i++) {
    const t = i / 4, q = loc(x, z, ry, lean * H * t * t, 0), ny = y + H * t;
    rod(b, i % 2 ? (o.trunk || '#8a6a4a') : shade(o.trunk || '#8a6a4a', 1.12), px, py, pz, q.x, ny, q.z, (0.055 - t * 0.015) * s, 'cyl8');
    px = q.x; pz = q.z; py = ny;
  }
  const F = o.frond || '#4a8a3a';
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9 + rng() * 0.3, e = loc(px, pz, a, 0.16 * s, 0);
    b.add('box', k % 2 ? F : shade(F, 1.12), e.x, py - 0.03 * s, e.z, 0.34 * s, 0.012 * s, 0.08 * s, a, 0, -0.35);
  }
  b.add('sphere', shade(F, 0.8), px, py, pz, 0.08 * s);
  if (o.fruit) for (let k = 0; k < 3; k++) { const e = loc(px, pz, k * 2.1, 0.035 * s, 0); b.add('sphere', o.fruit, e.x, py - 0.04 * s, e.z, 0.045 * s); }
}
export function bush(b, x, y, z, s, rng, colors = ['#4a7a3a', '#5a8a44']) {
  b.add('puff', pick(rng, colors), x, y + 0.04 * s, z, 0.18 * s, 0.13 * s, 0.17 * s, rng() * 6);
}

// ---------- Wasser ----------
// Boot: Rumpf, spitzer Bug, Sitzbank, optional Mast mit Segel. o.hull, o.sail, o.inner
export function boat(b, x, y, z, ry, s = 1, o = {}) {
  const hull = o.hull || '#8a5a3a';
  b.add('box', hull, x, y - 0.02 * s, z, 0.13 * s, 0.05 * s, 0.26 * s, ry);
  const bow = loc(x, z, ry, 0, 0.13 * s);
  b.add('cone4', hull, bow.x, y + 0.005 * s, bow.z, 0.13 * s, 0.1 * s, 0.05 * s, ry + Math.PI / 4, Math.PI / 2);
  b.add('box', o.inner || shade(hull, 1.3), x, y + 0.025 * s, z, 0.1 * s, 0.006, 0.22 * s, ry);
  if (o.sail) {
    rod(b, '#6a4a2e', x, y, z, x, y + 0.42 * s, z, 0.012 * s);
    const sp = loc(x, z, ry, 0, -0.06 * s);
    b.add('box', o.sail, sp.x, y + 0.1 * s, sp.z, 0.006, 0.3 * s, 0.12 * s, ry);
  }
  if (o.person) person(b, loc(x, z, ry, 0, -0.06 * s).x, y + 0.02 * s, loc(x, z, ry, 0, -0.06 * s).z, o.rng, 0.55 * s, o.person);
}
export function reeds(b, x, y, z, rng, s = 1, color = '#6a8a4a') {
  for (let k = 0; k < 4; k++) { const a = rng() * 6, r = rng() * 0.05 * s; b.add('cyl6', color, x + Math.cos(a) * r, y - 0.02, z + Math.sin(a) * r, 0.012 * s, (0.14 + rng() * 0.1) * s, 0.012 * s, a, 0.1, 0.1); }
}

// ---------- Zäune und Mauern ----------
export function fence(b, ctx, ax, az, bx, bz, color = '#8a6a4a', n = 0) {
  const len = Math.hypot(bx - ax, bz - az), m = n || Math.max(2, Math.round(len / 0.14));
  for (let i = 0; i <= m; i++) { const t = i / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t; b.add('box', color, x, gh(ctx, x, z) - 0.01, z, 0.018, 0.1, 0.018); }
  for (let i = 0; i < m; i++) {
    const t0 = i / m, t1 = (i + 1) / m, x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
    for (const hh of [0.04, 0.075]) rod(b, color, x0, gh(ctx, x0, z0) + hh, z0, x1, gh(ctx, x1, z1) + hh, z1, 0.01, 'box');
  }
}
export function wall(b, ctx, ax, az, bx, bz, color = '#8a8680', h = 0.08, th = 0.05) {
  const len = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(len / 0.12)), ang = -Math.atan2(bz - az, bx - ax);
  for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t; b.add('box', i % 2 ? color : shade(color, 0.92), x, gh(ctx, x, z) - 0.03, z, len / m + 0.01, h + 0.03, th, ang); }
}

// ---------- Deko für ganze Feldarten ----------
// Dorf: Wege zu Nachbardörfern, Häuser an den Wegen, Platz in der Mitte.
// o.road, o.edge, o.house(b, x, y, z, ry, g, rng), o.plaza(b, x, y, z, rng) bei Stufe 6, o.street(b, x, y, z, rng) am Weg
export function townDeco(b, c, type, o) {
  const { rng, top } = c;
  let hx = 0, hz = 0;
  if (c.frac < 1) {
    for (const i of c.idxs) { const a = edgeAngle(i); hx += Math.cos(a); hz += Math.sin(a); }
    const l = Math.hypot(hx, hz) || 1;
    hx = (hx / l) * 0.42; hz = (hz / l) * 0.42;
  }
  const need = c.frac >= 1 ? 2 : 1;
  let exits = c.idxs.filter((i) => c.nbSides[i] === type);
  if (exits.length < need) exits = exits.concat(c.idxs.filter((i) => !exits.includes(i)).slice(0, need - exits.length));
  const roads = [], rw = 0.1 + 0.04 * c.grow;
  for (const i of exits) {
    const a = edgeAngle(i), ex = Math.cos(a) * 0.866, ez = Math.sin(a) * 0.866, len = Math.hypot(ex - hx, ez - hz), ang = -Math.atan2(ez - hz, ex - hx);
    if (o.edge) b.add('box', o.edge, (hx + ex) / 2, top - 0.004, (hz + ez) / 2, len, 0.014, rw + 0.05, ang);
    b.add('box', o.road, (hx + ex) / 2, top, (hz + ez) / 2, len, 0.014, rw, ang);
    roads.push([hx, hz, ex, ez]);
  }
  b.add('cyl16', o.road, hx, top, hz, rw + 0.1, 0.014, rw + 0.1);
  const nearRoad = (x, z) => roads.reduce((m, r) => Math.min(m, segDist(x, z, ...r)), Math.hypot(x - hx, z - hz));
  // nächster Punkt am Weg, damit die Häuser zum Weg schauen
  const roadPoint = (x, z) => {
    let best = { x: hx, z: hz }, bd = Math.hypot(x - hx, z - hz);
    for (const [ax, az, bx, bz] of roads) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < bd) { bd = d; best = { x: px, z: pz }; }
    }
    return best;
  };
  if (c.level === 6 && o.plaza) o.plaza(b, hx, top, hz, rng);
  const g = c.grow, n = c.level === 6 ? 4 : count(c, 3 + rng() + g);
  const pts = spreadIn(c, n, 0.28 + 0.12 * g, (x, z) => { const d = nearRoad(x, z); return d > rw / 2 + 0.13 + 0.08 * g && d < 0.48 + 0.1 * g; });
  for (const [x, z] of pts) o.house(b, x, top, z, faceTo({ x, z }, roadPoint(x, z)), g, rng);
  for (let i = 0; i < 3; i++) { const [x, z] = c.pt(); if (nearRoad(x, z) < rw / 2 + 0.06 && Math.hypot(x - hx, z - hz) > rw + 0.12 && o.street) o.street(b, x, top, z, rng); }
  return { hx, hz, nearRoad };
}
// Gebirge: o.foot(b, x, y, z, rng, fo) am Fuß neben Wald/Wiese, o.rock(b, x, y, z, rng, e), o.near: Feldarten, o.top(b, c) einmalig
export function mountainDeco(b, c, o) {
  const { rng } = c;
  for (let i = 0; i < count(c, o.n ?? 8); i++) {
    const [x, z] = c.raw();
    const g = c.ground(x, z);
    if (g.s > 0.05) continue;
    const fo = o.near ? nearType(c, x, z, o.near) : 0;
    if (o.foot && g.e < 0.8 + 0.5 * fo && rng() < 0.3 + 0.4 * fo) o.foot(b, x, g.h - 0.02, z, rng, fo);
    else if (o.rock) o.rock(b, x, g.h, z, rng, g.e);
  }
  if (o.top) o.top(b, c);
}
