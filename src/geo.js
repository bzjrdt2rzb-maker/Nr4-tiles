// Low-Poly-Geometrie-Baukasten: viele kleine Teile werden zu EINEM Mesh verschmolzen.
// Jeder Eckpunkt trägt Farbe + Oberfläche (Rauheit, Metall, Leuchten) -> ein Material, wenige Draw Calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { edgeAngle } from './hex.js';
import { patchTerrain, patchDeco, detailUniforms, morphUniforms, MORPH_VERT_PARS, MORPH_VERT_MAIN, MORPH_FRAG_PARS, MORPH_FRAG_MAIN } from './detail.js';

// smooth: weiche Normalen (runde Körper), sonst eine Normale je Dreieck (Facetten)
function prep(g, smooth = false) {
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  if (smooth) {
    const m = mergeVertices(g, 1e-4);
    m.computeVertexNormals();
    const ng = m.index ? m.toNonIndexed() : m;
    return ng;
  }
  const ng = g.index ? g.toNonIndexed() : g;
  ng.computeVertexNormals();
  return ng;
}

// feste Zufallszahl je Ort (für Verformungen)
const h3 = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
// Kugel mit Beulen: Blätterwerk (weich) und Felsbrocken (kantig)
function lumpy(detail, amp, freq, seed) {
  const g = new THREE.IcosahedronGeometry(0.5, detail);
  const m = mergeVertices(g, 1e-4);
  const p = m.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const k = 1 + amp * (Math.sin(n.x * freq + seed) * Math.sin(n.y * freq * 1.3 + seed * 2) * Math.sin(n.z * freq * 0.9 + seed * 3) + (h3(n.x, n.y, n.z + seed) - 0.5) * 0.6);
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  return m;
}
// Nadelbaum-Etage: Kegel mit gezacktem, leicht hängendem Rand (Zweigspitzen) und eingezogener Unterseite
function pineLayerGeometry(seg) {
  const pos = [0, 1, 0, 0, 0.16, 0], idx = [];
  const n = seg * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, tip = i % 2 === 0;
    const r = (tip ? 0.5 : 0.37) * (0.92 + 0.16 * h3(i, seg, 1));
    pos.push(Math.cos(a) * r, tip ? 0 : 0.09, Math.sin(a) * r);
  }
  for (let i = 0; i < n; i++) {
    const a = 2 + i, b = 2 + ((i + 1) % n);
    idx.push(0, b, a, 1, a, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

// Felsschichten: Punkte nach Höhe leicht treppig verschieben (Sedimentbänke)
function strata(g) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), band = Math.round(y * 9) / 9;
    const k = 1 + 0.06 * Math.sin(band * 37.1);
    p.setXYZ(i, p.getX(i) * k, y + (band - y) * 0.35, p.getZ(i) * k);
  }
  return g;
}
// Bogen: Wandstück mit halbrunder Öffnung (Öffnung = 60 % der Breite)
function archGeometry(seg) {
  const sh = new THREE.Shape();
  sh.moveTo(-0.5, 0); sh.lineTo(-0.3, 0); sh.lineTo(-0.3, 0.55);
  for (let i = 0; i <= seg; i++) { const a = Math.PI - (i / seg) * Math.PI; sh.lineTo(Math.cos(a) * 0.3, 0.55 + Math.sin(a) * 0.3); }
  sh.lineTo(0.3, 0); sh.lineTo(0.5, 0); sh.lineTo(0.5, 1); sh.lineTo(-0.5, 1); sh.lineTo(-0.5, 0);
  return new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, curveSegments: seg }).translate(0, 0, -0.5);
}

// Quader mit angefasten Kanten (Fase c im Einheitsmaß)
export function chamferBoxGeometry(c = 0.09) {
  const pts = [];
  const a = 0.5, b = 0.5 - c;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    pts.push(new THREE.Vector3(sx * a, sy * b, sz * b), new THREE.Vector3(sx * b, sy * a, sz * b), new THREE.Vector3(sx * b, sy * b, sz * a));
  }
  return new ConvexGeometry(pts);
}
// Zylinder mit Fase oben und unten
function bevelCylinder(seg, c = 0.07) {
  const pts = [[0, 0], [0.5 - c, 0], [0.5, c], [0.5, 1 - c], [0.5 - c, 1], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(pts, seg);
}

// Grundformen, alle mit Boden bei y = 0 (außer Kugeln/Steine: zentriert)
// DETAIL 0: Low-Poly mit Facetten · 1: mehr Segmente, weiche Rundungen, Beulen (Grafikstufen Hoch/Ultra)
const P = {};
let DETAIL = 0;
export const geoDetail = () => DETAIL;
export function setGeoDetail(d) {
  if (d === DETAIL && P.box) return false;
  DETAIL = d;
  for (const k of Object.keys(P)) { P[k].dispose(); delete P[k]; }
  initPrims();
  return true;
}
function initPrims() {
  if (P.box) return;
  const hi = DETAIL > 0;
  P.box = prep(chamferBoxGeometry(0.09).translate(0, 0.5, 0));
  P.cyl6 = prep(bevelCylinder(hi ? 12 : 6), hi);
  P.cyl8 = prep(bevelCylinder(hi ? 24 : 10), hi);
  P.cone4 = prep(new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0));
  P.cone5 = prep(new THREE.ConeGeometry(0.5, 1, 5).translate(0, 0.5, 0));
  P.cone6 = prep(new THREE.ConeGeometry(0.5, 1, hi ? 12 : 6).translate(0, 0.5, 0), hi);
  P.cone8 = prep(new THREE.ConeGeometry(0.5, 1, hi ? 24 : 10).translate(0, 0.5, 0), hi);
  P.sphere = prep(new THREE.IcosahedronGeometry(0.5, hi ? 2 : 1), hi);
  P.rock = hi ? prep(lumpy(1, 0.22, 4.1, 1.7)) : prep(new THREE.DodecahedronGeometry(0.5, 0));
  P.leaves = hi ? prep(lumpy(2, 0.2, 7.3, 0.4), true) : P.sphere;
  P.pineLayer = hi ? prep(pineLayerGeometry(9), true) : P.cone6;
  // Formen für Speziallandschaften (Hoch/Ultra mit deutlich mehr Polygonen)
  // Kuppel: Halbkugel, Boden bei y = 0, Durchmesser 1, Höhe 0.5
  P.dome = prep(new THREE.SphereGeometry(0.5, hi ? 28 : 10, hi ? 12 : 5, 0, Math.PI * 2, 0, Math.PI / 2), true);
  // Ring (liegend): Außendurchmesser 1, Rohr 0.1 – Brunnenränder, Räder, Becken
  P.torus = prep(new THREE.TorusGeometry(0.45, 0.05, hi ? 10 : 4, hi ? 36 : 12).rotateX(Math.PI / 2).translate(0, 0.05, 0), true);
  // Bogen: halber Ring als Wand (Breite x 1, Höhe y 1, Tiefe z 1) mit Öffnung unten – Tore, Brücken, Aquädukte
  P.arch = prep(archGeometry(hi ? 16 : 6));
  // Felsblock mit vielen Facetten und Schichtung (Hoch/Ultra), sonst wie rock
  P.boulder = hi ? prep(strata(lumpy(3, 0.26, 3.3, 5.1))) : P.rock;
  // weiche Wolke (Dampf, Rauch, Gischt)
  P.puff = hi ? prep(lumpy(2, 0.3, 5.2, 2.3), true) : P.sphere;
  // Rohr / Säule mit vielen Segmenten
  P.cyl16 = prep(new THREE.CylinderGeometry(0.5, 0.5, 1, hi ? 32 : 10, 1).translate(0, 0.5, 0), true);
  const roof = new THREE.CylinderGeometry(1, 1, 1, 3);
  roof.rotateX(-Math.PI / 2);
  roof.translate(0, 0.5, 0);
  roof.scale(1 / 1.732, 1 / 1.5, 1);
  P.roof = prep(roof); // Satteldach: Breite x=1, Höhe y=1 (Boden 0), Länge z=1
}

// Oberflächen-Hinweise pro Farbe: [Rauheit, Metall, Leuchten]
const SURF_DEFAULT = [0.82, 0, 0];
let SURF = {};
export function setSurfaceHints(map) { SURF = {}; for (const [k, v] of Object.entries(map || {})) SURF[k.toLowerCase()] = v; }
const surfOf = (color) => SURF[String(color).toLowerCase()] || SURF_DEFAULT;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
// kleine, feste Farbvariation je Position (sieht nach Undo/Laden gleich aus)
const jitter = (x, y, z) => { const h = Math.sin(x * 12.9898 + y * 37.719 + z * 78.233) * 43758.5453; return h - Math.floor(h); };

const _lc = new THREE.Color();
const leafyCache = new Map();
function isLeafy(color) {
  let v = leafyCache.get(color);
  if (v === undefined) { _lc.set(color); v = _lc.g > _lc.r * 1.05 && _lc.g > _lc.b * 1.15; leafyCache.set(color, v); }
  return v;
}

// Farbabstimmung der ganzen Welt: gedeckter und natürlicher als die reinen Theme-Farben.
// Helle Pastelltöne werden dunkler, knallige Farben matter, Grün zieht leicht ins Oliv (wie echtes Laub).
const _hsl = { h: 0, s: 0, l: 0 };
const gradeCache = new Map();
export function gradeColor(color) {
  const k = typeof color === 'string' ? color : '#' + new THREE.Color(color).getHexString();
  let c = gradeCache.get(k);
  if (!c) {
    c = new THREE.Color(color);
    c.getHSL(_hsl);
    let { h, s, l } = _hsl;
    l = l * (1 - 0.2 * l) - 0.02 * l;
    s = Math.min(s * 0.84, 0.7);
    if (h > 0.2 && h < 0.45) { h -= 0.025 * Math.sin(((h - 0.2) / 0.25) * Math.PI); s *= 0.9; }
    c.setHSL(h, s, Math.max(0, l));
    gradeCache.set(k, c);
  }
  return c;
}

export class Builder {
  // grade: false für Bedien-Elemente (Bauplan-Rahmen), die ihre Farben genau behalten sollen
  constructor({ grade = true } = {}) { initPrims(); this.parts = []; this.grade = grade; }

  // add(form, farbe, x, y, z, sx, sy, sz, ry, rx, rz)
  add(name, color, x, y, z, sx, sy = sx, sz = sx, ry = 0, rx = 0, rz = 0) {
    // grüne Kugeln sind Baumkronen und Büsche: in hoher Detailstufe als Blätterwerk mit Beulen
    if (name === 'sphere' && DETAIL && isLeafy(color)) name = 'leaves';
    const g = P[name].clone();
    _e.set(rx, ry, rz);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    g.applyMatrix4(_m);
    const surf = surfOf(color);
    if (surf[2] || !this.grade) _c.set(color); else _c.copy(gradeColor(color));
    const v = surf[2] ? 1 : 0.94 + jitter(x, y, z) * 0.1;
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3), sa = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = _c.r * v; arr[i * 3 + 1] = _c.g * v; arr[i * 3 + 2] = _c.b * v;
      sa[i * 3] = surf[0]; sa[i * 3 + 1] = surf[1]; sa[i * 3 + 2] = surf[2];
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g.setAttribute('aSurf', new THREE.BufferAttribute(sa, 3));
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

// Standard-Material, das Rauheit/Metall/Leuchten aus den Eckpunkten liest.
// kind 'terrain' | 'deco': welcher Detail-Shader (detail.js) in den Stufen Hoch/Ultra dazukommt
// morph: Variante für weiche Übergänge (MORPH, siehe detail.js) – nur solange ein Feld sich verwandelt
export function surfaceMaterial(opts = {}, emiUniform = { value: 3 }, kind = 'deco', morph = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...opts });
  if (morph) m.defines = { MORPH: '' };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uEmi = emiUniform;
    sh.uniforms.uNoise = detailUniforms.uNoise;
    morphUniforms(sh);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSurf;\nvarying vec3 vSurf;' + MORPH_VERT_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf;' + MORPH_VERT_MAIN);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurf;\nuniform float uEmi;' + MORPH_FRAG_PARS)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + MORPH_FRAG_MAIN)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vSurf.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vSurf.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vSurf.z * uEmi;')
      // Leuchtstärke im Alphakanal: nur leuchtende Flächen bekommen Bloom (siehe render.js)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        #ifdef USE_FOG
          gl_FragColor.a = 1.0 + vSurf.z * (1.0 - fogFactor);
        #else
          gl_FragColor.a = 1.0 + vSurf.z;
        #endif`);
    if (kind === 'terrain') patchTerrain(sh); else patchDeco(sh);
  };
  m.customProgramCacheKey = () => 'surf-' + kind + (morph ? '-m' : '');
  return m;
}
// Detail-Shader an- oder ausschalten (baut die Shader neu)
export function setMaterialDetail(mats, on) {
  for (const m of mats) {
    const has = 'DETAIL' in (m.defines || {});
    if (has === on) continue;
    m.defines = { ...(m.defines || {}) };
    if (on) m.defines.DETAIL = ''; else delete m.defines.DETAIL;
    m.needsUpdate = true;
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
  const turn = rng() * 3;
  if (DETAIL) {
    rng(); // gleich viele Zufallszahlen wie unten: die übrige Deko bleibt in allen Stufen gleich
    // vier Etagen mit Zweigspitzen, nach oben schmaler; Stamm schaut unten heraus
    b.add('cyl6', '#5e4330', x, y, z, 0.085 * s, 0.34 * s, 0.085 * s);
    const L = [[0.12, 0.8, 0.42, g1], [0.32, 0.64, 0.36, g2], [0.5, 0.47, 0.3, g1], [0.66, 0.3, 0.26, g2]];
    L.forEach(([ly, w, hgt, c], i) => b.add('pineLayer', c, x, y + ly * s, z, w * s, hgt * s, w * s, turn + i * 0.9));
    if (snow) b.add('cone6', snow, x, y + 0.74 * s, z, 0.2 * s, 0.2 * s, 0.2 * s);
    return;
  }
  b.add('cyl6', '#6b4a33', x, y, z, 0.1 * s, 0.2 * s, 0.1 * s);
  b.add('cone6', g1, x, y + 0.12 * s, z, 0.75 * s, 0.6 * s, 0.75 * s, turn);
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
  const pos = [], col = [], srf = [], det = [];
  const top = new THREE.Color(), mid = new THREE.Color(), side = new THREE.Color(), low = new THREE.Color(), bev = new THREE.Color();
  const B = 0.07;                 // Fase an der Oberkante
  const k = (R - B) / R;
  let S = [0.85, 0, 0], D = [0, 0, 0, 0];
  const push = (p, c) => { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); srf.push(S[0], S[1], S[2]); det.push(D[0], D[1], D[2], D[3]); };
  const tri = (a, b, c, ca, cb = ca, cc = ca) => { push(a, ca); push(b, cb); push(c, cc); };
  const hs = sides.map((sd) => info(sd).h);
  for (let i = 0; i < 6; i++) {
    const t = info(sides[i]);
    S = [t.rough ?? 0.85, 0, 0];
    D = t.det || [0, 0, 0, 0];
    top.set(t.top); mid.copy(top).multiplyScalar(1.04);
    side.set(t.side); low.copy(side).multiplyScalar(0.62);
    bev.copy(top).lerp(side, 0.35);
    const [[x1, z1], [x2, z2]] = wedgeCorners(i, R);
    const h = t.h, hb = Math.max(0.02, h - B);
    const ix1 = x1 * k, iz1 = z1 * k, ix2 = x2 * k, iz2 = z2 * k;
    tri([0, h, 0], [ix2, h, iz2], [ix1, h, iz1], mid, top, top);                     // Deckfläche (Mitte etwas heller)
    tri([ix1, h, iz1], [ix2, h, iz2], [x2, hb, z2], top, top, bev);                 // Fase
    tri([ix1, h, iz1], [x2, hb, z2], [x1, hb, z1], top, bev, bev);
    tri([x1, hb, z1], [x2, hb, z2], [x2, 0, z2], side, side, low);                  // Seite, unten dunkler (AO)
    tri([x1, hb, z1], [x2, 0, z2], [x1, 0, z1], side, low, low);
    // Innenwände nur bei Höhenunterschied (sonst sieht man feine Nähte)
    if (hs[(i + 1) % 6] < h) {
      tri([0, h, 0], [ix1, h, iz1], [x1, hb, z1], side);
      tri([0, h, 0], [x1, hb, z1], [x1, 0, z1], side, side, low);
      tri([0, h, 0], [x1, 0, z1], [0, 0, 0], side, low, low);
    }
    if (hs[(i + 5) % 6] < h) {
      tri([0, h, 0], [x2, hb, z2], [ix2, h, iz2], side);
      tri([0, h, 0], [x2, 0, z2], [x2, hb, z2], side, low, side);
      tri([0, h, 0], [0, 0, 0], [x2, 0, z2], side, low, low);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aSurf', new THREE.Float32BufferAttribute(srf, 3));
  g.setAttribute('aDet', new THREE.Float32BufferAttribute(det, 4));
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
