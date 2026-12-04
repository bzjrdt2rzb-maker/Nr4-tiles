// Werkzeugkiste für Speziallandschaften und einzigartige Felder, die im echten Gelände stehen.
// ctx.ground(x, z) -> { h, s, e, w }: Geländehöhe (h), Wasseranteil (s), Gebirgshöhe (e), Bauplatz (w)
import { pick, loc, geoDetail } from '../geo.js';
import { edgeAngle } from '../hex.js';

export const gh = (ctx, x, z) => ctx.ground(x, z).h;
const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Stab zwischen zwei Punkten (Seile, Streben, Masten)
export function rod(b, color, x1, y1, z1, x2, y2, z2, th, form = 'cyl6') {
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, len = Math.hypot(dx, dy, dz);
  if (len < 1e-5) return;
  b.add(form, color, x1, y1, z1, th, len, th, Math.atan2(dz, -dx), 0, Math.acos(Math.max(-1, Math.min(1, dy / len))));
}

// Grundfläche w x d (gedreht um ry) auf das Gelände stellen: liefert die Bodenhöhe (höchste Ecke) und
// mauert am Hang einen Natursteinsockel bis zur tiefsten Ecke auf
export function footing(b, ctx, x, z, w, d, ry, color = '#77716a') {
  let lo = Infinity, hi = -Infinity;
  for (const [sx, sz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0, 0]]) {
    const p = loc(x, z, ry, sx * w, sz * d);
    const h = gh(ctx, p.x, p.z);
    lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  if (hi - lo > 0.012) b.add('box', color, x, lo - 0.03, z, w * 1.06, hi - lo + 0.05, d * 1.06, ry);
  return hi;
}

// Band, das dem Gelände folgt (Piste, Weg, Gleis-Schotter): n Stücke zwischen a und b
export function drape(b, ctx, ax, az, bx, bz, width, color, th = 0.02, n = 8, lift = 0.004) {
  let px = ax, pz = az, py = gh(ctx, ax, az) + lift;
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = gh(ctx, x, z) + lift;
    const dx = x - px, dz = z - pz, L = Math.hypot(dx, dz), dy = y - py;
    b.add('box', color, (px + x) / 2, (py + y) / 2 - th / 2, (pz + z) / 2, Math.hypot(L, dy) + width * 0.15, th, width, -Math.atan2(dz, dx), 0, Math.atan2(dy, L));
    px = x; pz = z; py = y;
  }
}
// Band entlang einer Punktliste [[x, z], ...] (Kurven, Serpentinen)
export function drapePath(b, ctx, path, width, color, th = 0.02, sub = 3, lift = 0.004) {
  for (let i = 1; i < path.length; i++) drape(b, ctx, path[i - 1][0], path[i - 1][1], path[i][0], path[i][1], width, color, th, sub, lift);
}

// durchhängendes Seil zwischen zwei Punkten
export function cable(b, p1, p2, sag = 0.06, n = 10, color = '#2a2c30', th = 0.012) {
  let prev = p1;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const p = { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t - Math.sin(t * Math.PI) * sag, z: p1.z + (p2.z - p1.z) * t };
    rod(b, color, prev.x, prev.y, prev.z, p.x, p.y, p.z, th);
    prev = p;
  }
}
// Punkt auf demselben Seil (für Gondeln und Sessel)
export function cableAt(p1, p2, t, sag = 0.06) {
  return { x: p1.x + (p2.x - p1.x) * t, y: p1.y + (p2.y - p1.y) * t - Math.sin(t * Math.PI) * sag, z: p1.z + (p2.z - p1.z) * t };
}

// Gitterstütze (Seilbahn, Lift): vier schräge Beine, Querstreben, Traverse oben. Liefert die Höhe der Traverse.
export function pylon(b, ctx, x, z, h, ry, color = '#6d737b', spread = 0.08) {
  const y0 = footing(b, ctx, x, z, spread * 2.4, spread * 2.4, ry, '#8a8f95');
  const top = y0 + h;
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => [loc(x, z, ry, sx * spread, sz * spread), loc(x, z, ry, sx * spread * 0.28, sz * spread * 0.28)]);
  for (const [lo, up] of legs) rod(b, color, lo.x, y0, lo.z, up.x, top, up.z, 0.016, 'box');
  const rings = geoDetail() ? 4 : 2;
  for (let k = 1; k <= rings; k++) {
    const f = k / (rings + 1), y = y0 + h * f, s = spread * (1 - 0.72 * f);
    const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz]) => loc(x, z, ry, sx * s, sz * s));
    for (let i = 0; i < 4; i++) rod(b, color, c[i].x, y, c[i].z, c[(i + 1) % 4].x, y, c[(i + 1) % 4].z, 0.009, 'box');
  }
  b.add('box', color, x, top, z, 0.05, 0.035, 0.42, ry);
  for (const s of [-1, 1]) { const p = loc(x, z, ry, 0, s * 0.19); b.add('cyl16', '#3a3d42', p.x, top + 0.035, p.z, 0.05, 0.015, 0.05, ry, Math.PI / 2); }
  return top + 0.05;
}

// Dampf oder Rauch: weiche, nach oben größer und lichter werdende Wolken
export function steam(b, x, y, z, rng, n = 5, s = 1, color = '#e9edf0') {
  let cx = x, cz = z;
  for (let i = 0; i < n; i++) {
    const t = i / Math.max(1, n - 1);
    cx += (rng() - 0.4) * 0.05 * s; cz += (rng() - 0.5) * 0.05 * s;
    b.add('puff', color, cx, y + (0.05 + t * 0.55) * s, cz, (0.12 + t * 0.16) * s, (0.09 + t * 0.12) * s, (0.12 + t * 0.16) * s, rng() * 6);
  }
}

// Felsblöcke im Gelände (halb eingesunken), meiden Punkte in avoid [[x, z, r], ...]
export function boulders(b, ctx, rng, cx, cz, rad, n, colors = ['#7e858c', '#8d939a', '#6f767d'], size = 0.22, avoid = []) {
  for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
    const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * rad;
    const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
    if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue;
    const g = ctx.ground(x, z);
    if (g.s > 0.3) continue;
    const s = size * (0.55 + rng() * 0.7);
    b.add('boulder', pick(rng, colors), x, g.h + s * 0.18, z, s, s * (0.55 + rng() * 0.35), s * (0.8 + rng() * 0.3), rng() * 6);
    i++;
  }
}

// Fenster mit Rahmen, Sprossen und (optional) Fensterläden in einer Wand. (x, z) = Wandmitte außen, ry = Hausdrehung
export function windowAt(b, x, y, z, ry, w = 0.08, h = 0.1, frame = '#f1ede4', glass = '#ffd45e', shutter = null) {
  b.add('box', frame, x, y - 0.008, z, w + 0.022, h + 0.022, 0.012, ry);
  b.add('box', glass, x, y, z, w, h - 0.008, 0.016, ry);
  if (geoDetail()) {
    b.add('box', frame, x, y, z, 0.008, h, 0.02, ry);
    b.add('box', frame, x, y + h * 0.42, z, w, 0.007, 0.02, ry);
    b.add('box', frame, x, y - 0.018, z, w + 0.04, 0.012, 0.03, ry);
  }
  if (shutter) for (const s of [-1, 1]) { const p = loc(x, z, ry, s * (w / 2 + 0.03), 0); b.add('box', shutter, p.x, y - 0.006, p.z, 0.045, h + 0.012, 0.01, ry); }
}

// Holzhaus im Bergstil: Steinsockel am Hang, Blockwände (Hoch/Ultra mit Balkenfugen), Fenster mit Rahmen,
// Tür, Dach mit Überstand und Dicke, Kamin; optional Schnee auf dem Dach und Balkon.
export function chalet(b, ctx, x, z, w, d, h, ry, o = {}) {
  const wall = o.wall || '#8a3a2b', roof = o.roof || '#3c4148', trim = o.trim || '#efe9dc', glass = o.glass || '#ffd45e';
  const y = o.y ?? footing(b, ctx, x, z, w, d, ry, o.plinth || '#7a756d');
  b.add('box', o.plinth || '#7a756d', x, y - 0.01, z, w + 0.03, 0.05, d + 0.03, ry);
  b.add('box', wall, x, y + 0.04, z, w, h - 0.04, d, ry);
  if (geoDetail()) {
    // Blockbau: dunkle Fugen und vorstehende Balkenköpfe an den Ecken
    for (let k = 1; k < 6; k++) b.add('box', o.seam || '#4a2b22', x, y + 0.04 + (h - 0.04) * k / 6, z, w + 0.006, 0.006, d + 0.006, ry);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const p = loc(x, z, ry, sx * (w / 2 + 0.012), sz * (d / 2 + 0.012)); b.add('box', o.seam || '#4a2b22', p.x, y + 0.04, p.z, 0.03, h - 0.04, 0.03, ry); }
  }
  // Fenster an der Längsseite vorne und hinten, Giebelseite
  const nWin = Math.max(1, Math.round(w / 0.2));
  for (const side of [1, -1]) for (let i = 0; i < nWin; i++) {
    const lx = (i - (nWin - 1) / 2) * (w / nWin);
    if (side === 1 && nWin > 1 && i === Math.floor(nWin / 2)) continue;   // Platz für die Tür
    const p = loc(x, z, ry, lx, side * (d / 2 + 0.006));
    windowAt(b, p.x, y + h * 0.5, p.z, ry, 0.07, 0.09, trim, glass, o.shutter || null);
  }
  for (const side of [1, -1]) { const p = loc(x, z, ry, side * (w / 2 + 0.006), 0); windowAt(b, p.x, y + h * 0.5, p.z, ry + Math.PI / 2, 0.07, 0.09, trim, glass, o.shutter || null); }
  { const p = loc(x, z, ry, nWin > 1 ? 0 : w * 0.25, d / 2 + 0.008); b.add('box', o.door || '#4c3326', p.x, y + 0.04, p.z, 0.08, 0.15, 0.012, ry); b.add('box', trim, p.x, y + 0.19, p.z, 0.1, 0.014, 0.016, ry); }
  // Dach: Überstand, sichtbare Dicke (Traufe), First
  const rh = o.roofH ?? h * 0.75, ow = w * 1.22, od = d * 1.28;
  b.add('roof', o.eave || '#5b3a2a', x, y + h - 0.02, z, ow * 1.01, rh * 1.01, od * 1.01, ry + Math.PI / 2);
  b.add('roof', roof, x, y + h, z, ow, rh, od, ry + Math.PI / 2);
  if (o.snow) b.add('roof', '#eef2f6', x, y + h + 0.028, z, ow * 0.96, rh * 0.93, od * 0.97, ry + Math.PI / 2);
  if (geoDetail()) b.add('box', o.snow ? '#eef2f6' : roof, x, y + h + rh - 0.01, z, 0.03, 0.025, od * 0.98, ry + Math.PI / 2);
  // Kamin
  { const p = loc(x, z, ry, w * 0.28, -d * 0.18); b.add('box', '#6e6862', p.x, y + h + rh * 0.3, p.z, 0.06, rh * 0.85, 0.06, ry); b.add('box', '#4f4a45', p.x, y + h + rh * 1.13, p.z, 0.08, 0.02, 0.08, ry); }
  // Balkon auf der Giebelseite
  if (o.balcony) {
    const p = loc(x, z, ry, w / 2 + 0.06, 0);
    b.add('box', o.eave || '#5b3a2a', p.x, y + h * 0.62, p.z, 0.12, 0.02, d * 0.9, ry);
    b.add('box', o.wall2 || wall, p.x + Math.cos(ry) * 0.05, y + h * 0.64, p.z - Math.sin(ry) * 0.05, 0.015, 0.09, d * 0.9, ry);
  }
  return y;
}

// Rand eines einzigartigen Feldes: in jedem Keil etwas, das zur Nachbar-Landschaft passt (deco[type](x, y, z, rng, s))
export function adaptiveRim(b, ctx, rng, deco, from = 0.66, to = 0.8) {
  if (!ctx?.sides) return;
  for (let i = 0; i < 6; i++) {
    const f = deco[ctx.sides[i]];
    if (!f) continue;
    const base = -(Math.PI / 3) * i;   // Mitte von Keil i (wie wedgeIndex in terrain.js)
    const n = 2;
    for (let k = 0; k < n; k++) {
      const a = base + (k - 0.5) * 0.5 + (rng() - 0.5) * 0.25, r = from + rng() * (to - from);
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const g = ctx.ground(x, z);
      f(x, g.h, z, rng, 0.7 + rng() * 0.4, g);
    }
  }
}

export const lerp = (a, b, t) => a + (b - a) * clamp01(t);

// Farbe abdunkeln (Fugen, Schatten in Schalungen): f < 1 dunkler
export function shade(hex, f = 0.82) {
  const n = parseInt(hex.slice(1, 7), 16);
  const c = (v) => Math.round(Math.max(0, Math.min(255, v * f))).toString(16).padStart(2, '0');
  return '#' + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
}

// liegender Zylinder (Stamm, Säulentrommel), zentriert bei (x, z), Achse entlang lokal x von ry; y = Höhe der Achse
export function lying(b, form, color, x, y, z, diam, len, ry) {
  const p = loc(x, z, ry, len / 2, 0);
  b.add(form, color, p.x, y, p.z, diam, len, diam, ry, 0, Math.PI / 2);
}

// Blumenteppich für große Gebiete: Flecken aus je einer Blütenfarbe (wie echte Lupinen-, Mohn- oder Margeritenwiesen).
// c: Deko-Kontext (pt(), rng, top, ground), n: Zahl der Flecken, colors: Blütenfarben, o: { stem, size, tall }
export function flowerPatches(b, c, n, colors, o = {}) {
  const { rng } = c, stem = o.stem || '#4f7a34', s = o.size || 1;
  for (let p = 0; p < n; p++) {
    const [cx, cz] = c.pt(), col = pick(rng, colors), k = 6 + Math.floor(rng() * 8), rad = 0.08 + rng() * 0.1;
    for (let i = 0; i < k; i++) {
      const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * rad, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const y = c.ground ? c.ground(x, z).h : c.top;
      if (o.tall) {   // Lupine: hohe Blütenkerze
        const h = (0.1 + rng() * 0.08) * s;
        b.add('cyl6', stem, x, y, z, 0.014 * s, h, 0.014 * s);
        b.add('cone6', col, x, y + h * 0.6, z, 0.045 * s, (0.14 + rng() * 0.06) * s, 0.045 * s);
      } else {        // Schalenblüte: Mohn, Margerite, Butterblume
        const h = (0.06 + rng() * 0.07) * s;
        b.add('cyl6', stem, x, y, z, 0.01 * s, h, 0.01 * s);
        b.add('sphere', col, x, y + h, z, 0.05 * s, 0.025 * s, 0.05 * s);
      }
    }
  }
}

// Wie nah liegt (x, z) an einer Kante, hinter der eine der Feldarten beginnt (Nachbarfeld oder andere Hälfte
// des eigenen Feldes)? 1 = direkt an der Kante, 0 = weit weg. Damit passen sich Wald und Berg der Umgebung an.
const EDGE_ANG = [0, 1, 2, 3, 4, 5].map(edgeAngle);
export function nearType(c, x, z, types) {
  let best = 0;
  for (let i = 0; i < 6; i++) {
    const t = c.nbSides?.[i], own = c.sides?.[i];
    const hit = types.includes(t) ? 1 : types.includes(own) ? 0.8 : 0;
    if (!hit) continue;
    const d = 0.866 - (x * Math.cos(EDGE_ANG[i]) + z * Math.sin(EDGE_ANG[i]));
    const t01 = Math.max(0, Math.min(1, (1.15 - d) / 1.05));
    best = Math.max(best, hit * t01 * t01 * (3 - 2 * t01));
  }
  return best;
}
