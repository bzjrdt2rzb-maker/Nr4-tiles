import * as THREE from 'three';
import { key, parseKey, hexToWorld, worldToHex, rotate, neighbors, DIRS, edgeAngle, rotateSides } from './hex.js';
import { Builder, gradeColor, mulberry32, hexBaseGeometry, wedgeSampler, surfaceMaterial, setSurfaceHints, chamferBoxGeometry, setGeoDetail, setMaterialDetail } from './geo.js';
import { noiseTexture, detailUniforms, waterMaterials, grassMaterial, morphDepthMaterial } from './detail.js';
import { grassGeometry } from './grass.js';
import { THEMES, getTheme, pickRandomTheme } from './themes/index.js';
import { drawPiece } from './ui.js';
import { mountIcons, mountTerrainIcons, drawGlyph, ic, gi, ti } from './icons.js';
import { settings, onSettings, store, keyMatches } from './settings.js';
import { t, nm, applyStatic } from './i18n.js';
import { sfx, haptic, unlockAudio } from './audio.js';
import { createGfx, TIER_ORDER, autoTier, skyEnvironment } from './render.js';
import { createFx } from './fx.js';
import { createThumbs } from './thumbs.js';
import { createMenu } from './screens.js';
import { createTerrain } from './terrain.js';

const LAND_H = 0.3;
const MAX_OPEN_BLUEPRINTS = 2;
const START_ENERGY = 20;
const REWARD_FIRST = 50;
const CORE_BONUS = 3;     // Bonus, wenn ein Feld rundum von seiner Art umgeben ist
const PERFECT_BONUS = 2;  // Bonus, wenn alle Kanten eines Teils passen
const $ = (id) => document.getElementById(id);
const IS_TOUCH = window.matchMedia?.('(pointer: coarse)').matches ?? false;
const load = (v, step) => window.__load?.(v, step);

mountIcons();
applyStatic();
load(72, t('loadWorld'));

// ---------------- Grafik ----------------
const gfx = createGfx($('app'));
const { renderer, scene, camera } = gfx;
const dom = renderer.domElement;
const fx = createFx(scene, camera, renderer);
const emiUniform = { value: 3.2 };
const decoMat = surfaceMaterial({ envMapIntensity: 0.9 }, emiUniform, 'deco');
const baseMat = surfaceMaterial({ side: THREE.DoubleSide, envMapIntensity: 0.9 }, emiUniform, 'terrain');
// Varianten für weiche Übergänge (nur während ein Feld sich verwandelt)
const decoMorphMat = surfaceMaterial({ envMapIntensity: 0.9 }, emiUniform, 'deco', true);
const baseMorphMat = surfaceMaterial({ side: THREE.DoubleSide, envMapIntensity: 0.9 }, emiUniform, 'terrain', true);
// Vorschaubilder (Sammlung, Belohnung): Gelände ohne Detail-Shader, Wasser direkt im Boden gemalt
const previewTerMat = surfaceMaterial({ side: THREE.DoubleSide, envMapIntensity: 0.9 }, emiUniform, 'terrain');
const depthMorphMat = morphDepthMaterial();
detailUniforms.uNoise.value = noiseTexture(renderer);
const grassMat = grassMaterial();
let waterMats = null;
const world = new THREE.Group();
scene.add(world);
// jede Änderung an der Welt erneuert die Schattenkarte (sonst bleibt sie stehen, siehe render.js)
for (const fn of ['add', 'remove']) {
  const orig = world[fn].bind(world);
  world[fn] = (...o) => { gfx.shadowsDirty(); return orig(...o); };
}

// dynamische Auflösung (siehe dynamicResolution): ceil = Anteil, bei dem es zuletzt ruckelte
const dyn = { acc: 0, times: [], good: 0, ceil: 1, calm: 0 };
function resolvedTier() { return settings.quality === 'auto' ? autoTierNow : settings.quality; }
let autoTierNow = autoTier();
let ambient = null;
function applyQuality() {
  gfx.setTier(resolvedTier());
  Object.assign(dyn, { acc: 0, times: [], good: 0, ceil: 1, calm: 0 });
  fx.setAmount(gfx.tier.fx * (settings.reduceMotion ? 0.5 : 1));
  if (T) rebuildAmbient();
  applyDetail();
}
// Hoch/Ultra: realistische Oberflächen, feinere Modelle, Seegrund mit Wasserfläche, Gras
let grassNow = 0;
function applyDetail() {
  const tr = gfx.tier;
  setMaterialDetail([baseMat, decoMat, baseMorphMat, decoMorphMat], tr.detail > 0);
  baseMat.envMapIntensity = decoMat.envMapIntensity = baseMorphMat.envMapIntensity = decoMorphMat.envMapIntensity = tr.detail > 0 ? 0.75 : 0.9;
  let changed = setGeoDetail(tr.detail);
  if (terrain) changed = terrain.setDetail({ n: tr.n, water: tr.water }) || changed;
  if (changed || grassNow !== tr.grass) {
    grassNow = tr.grass;
    if (G) rebuildAll();
    thumbs?.clear();
  }
}
function rebuildAmbient() {
  if (ambient) ambient.dispose();
  ambient = T.ambient ? T.ambient(scene, { amount: gfx.tier.snow * (settings.reduceMotion ? 0.4 : 1) }) : null;
}

// ---------------- Kamera (eigene, flüssige Steuerung) ----------------
const rig = {
  target: new THREE.Vector3(), dist: 16, az: 0, polar: 0.8,          // aktuell
  tTarget: new THREE.Vector3(), tDist: 16, tAz: 0, tPolar: 0.8,       // Ziel (weich angenähert)
  vel: new THREE.Vector3(), azVel: 0,                                  // Schwung nach dem Loslassen
};
// unsichtbare Kamera in der Ziel-Stellung: damit bleibt der Punkt unter den Fingern exakt dort
const tcam = new THREE.PerspectiveCamera();
function syncTCam() {
  tcam.fov = camera.fov; tcam.aspect = camera.aspect; tcam.near = camera.near; tcam.far = camera.far;
  tcam.updateProjectionMatrix();
  const s = Math.sin(rig.tPolar);
  tcam.position.set(
    rig.tTarget.x + s * Math.sin(rig.tAz) * rig.tDist,
    rig.tTarget.y + Math.cos(rig.tPolar) * rig.tDist,
    rig.tTarget.z + s * Math.cos(rig.tAz) * rig.tDist,
  );
  tcam.lookAt(rig.tTarget);
  tcam.updateMatrixWorld();
}
// weit rauszoomen: Nebel, Schatten und Wolken wachsen mit (siehe render.js)
const MAX_DIST = 100;
const clampDist = (d) => Math.min(MAX_DIST, Math.max(5, d));
const clampPolar = (p) => Math.min(1.2, Math.max(0.3, p));
let trauma = 0;      // Bildschirmwackeln (0..1)
let breathe = 0;
function updateCamera() {
  const s = Math.sin(rig.polar);
  camera.position.set(
    rig.target.x + s * Math.sin(rig.az) * rig.dist,
    rig.target.y + Math.cos(rig.polar) * rig.dist + breathe,
    rig.target.z + s * Math.cos(rig.az) * rig.dist,
  );
  camera.lookAt(rig.target);
  if (trauma > 0) {
    const a = trauma * trauma * 0.22, tt = performance.now() * 0.05;
    camera.position.x += Math.sin(tt * 1.7) * a;
    camera.position.y += Math.sin(tt * 2.3 + 1) * a * 0.6;
    camera.position.z += Math.sin(tt * 1.9 + 2) * a;
  }
  camera.updateMatrixWorld();
}
function setRig(o) {
  if (o.target) { rig.target.copy(o.target); rig.tTarget.copy(o.target); }
  if (o.dist != null) rig.dist = rig.tDist = clampDist(o.dist);
  if (o.az != null) rig.az = rig.tAz = o.az;
  if (o.polar != null) rig.polar = rig.tPolar = clampPolar(o.polar);
  updateCamera();
}
function stepRig(dt, time) {
  if (!pointers.size || mode === 'idle') {
    if (rig.vel.lengthSq() > 1e-4) { rig.tTarget.addScaledVector(rig.vel, dt); rig.vel.multiplyScalar(Math.exp(-dt * 4)); }
    if (Math.abs(rig.azVel) > 1e-3) { rig.tAz += rig.azVel * dt; rig.azVel *= Math.exp(-dt * 5); }
  }
  // Startmenü: Welt dreht sich langsam im Hintergrund
  if (!G && !settings.reduceMotion) rig.tAz += dt * 0.06;
  const k = 1 - Math.exp(-dt * 20);
  rig.target.lerp(rig.tTarget, k);
  rig.dist += (rig.tDist - rig.dist) * k;
  rig.az += (rig.tAz - rig.az) * k;
  rig.polar += (rig.tPolar - rig.polar) * k;
  breathe = settings.reduceMotion ? 0 : Math.sin(time * 0.6) * 0.05;
  trauma = Math.max(0, trauma - dt * 1.6);
  updateCamera();
}
function shake(amount) { if (settings.shake && !settings.reduceMotion) trauma = Math.min(1, trauma + amount); }

// ---------------- Theme-abhängige Ressourcen ----------------
let T = null;
let baseGeoCache = new Map();
let thumbs = null;
let terrain = null;
const waterT = () => T.waterType || 'water';
const rockT = () => T.mountainType || 'rock';

const heightOf = (type) => (T.terrains[type]?.height ?? LAND_H);
function typeInfo(type) {
  if (type === 'unique') { const ub = T.uniqueBase || { color: '#e6eef8', side: '#7a5a4c' }; return { h: LAND_H, top: gradeColor(ub.color), side: gradeColor(ub.side) }; }
  if (type === 'rainbow') return { h: LAND_H, top: '#ffffff', side: '#e0e0e0', rough: 0.3 };
  if (type === 'slot') return { h: LAND_H, top: T.slotColor, side: T.frameColor };
  const tt = T.terrains[type];
  return { h: tt.height ?? LAND_H, top: gradeColor(tt.color), side: gradeColor(tt.side), rough: tt.rough, det: detOf(type) };
}
// Oberfläche für den Detail-Shader: Anteile [Gras, Fels, Sand, Schnee], Rest = Erde
const SURFACE_DET = { grass: [1, 0, 0, 0], moss: [0.55, 0, 0, 0], rock: [0, 1, 0, 0], sand: [0, 0, 1, 0], snow: [0, 0, 0, 1], dirt: [0, 0, 0, 0], meadow: [0.85, 0, 0, 0] };
function detOf(type) {
  if (type === 'unique') return SURFACE_DET[T.uniqueBase?.surface || 'meadow'];
  return SURFACE_DET[T.terrains[type]?.surface] || SURFACE_DET.dirt;
}
function baseGeometry(sides) {
  const k = sides.join('|');
  if (!baseGeoCache.has(k)) baseGeoCache.set(k, hexBaseGeometry(sides, typeInfo, 1));
  return baseGeoCache.get(k);
}

function applyTheme(theme) {
  if (T === theme) return;
  T = theme;
  setSurfaceHints(theme.surfaces);
  terrain = createTerrain(terrainEnv((q, r) => G?.cells.get(key(q, r)), worldSupFrame, true));
  previewTer = null;
  supFrames = new WeakMap();
  setDetailTerrain();
  waterMats?.dispose();
  waterMats = waterMaterials(theme.terrains[waterT()]?.color || '#3d79b0', theme.water);
  detailUniforms.uWaterLevel.value = heightOf(waterT());
  detailUniforms.uWaterCol.value.set(typeInfo(waterT()).top);
  gfx.setReflection(heightOf(waterT()), detailUniforms);
  gfx.applySky(theme.sky);
  mountTerrainIcons(theme);
  for (const g of baseGeoCache.values()) g.dispose();
  baseGeoCache = new Map();
  rebuildAmbient();
  slotMat.color.set(theme.slotColor || '#ffffff');
  for (const k of Object.keys(slotSpriteMats)) delete slotSpriteMats[k];
  for (const k of Object.keys(badgeMats)) delete badgeMats[k];
  thumbs?.clear();
  thumbs = createThumbs({ makeLandmark: landmarkModel, makeUnique: uniqueModel, sky: theme.sky });
}
function setDetailTerrain() { terrain.setDetail({ n: gfx.tier.n, water: gfx.tier.water }); }

// ---------------- Gelände-Umgebung ----------------
// Feldart je Seite, Bauplätze und Gras – für die Spielwelt und (mit eigener Feldliste) für Vorschaubilder.
// Einzigartige Felder übernehmen an jeder Seite das Gelände des Nachbarn (sonst ihr eigenes: ground/likes);
// in der Mitte bleibt ein ebener Bauplatz.
const terrType = (t) => (t && T.terrains[t] ? t : null);
function uniqueGround(u) { return terrType(u?.ground) || terrType(u?.likes) || T.defaultType; }
function terrainEnv(cellAt, supFrameOf, world = false) {
  const uniqueSide = (c, i) => {
    const nb = cellAt(c.q + DIRS[i][0], c.r + DIRS[i][1]);
    if (nb && nb.type != null && nb.type !== 'unique') {
      const t = terrType(nb.sides ? nb.sides[(i + 3) % 6] : nb.type);
      if (t) return t;
    }
    return uniqueGround(uniqueById(c.uid));
  };
  const sideType = (c, i) => (c.type === 'unique' ? uniqueSide(c, i) : c.sides ? c.sides[i] : c.type);
  return {
    cellAt, sideType,
    // große zusammenhängende Gebirge wachsen höher (nur in der Spielwelt, nicht in Vorschauen)
    growOf: world ? rockGrow : null,
    shapeAt(c, x, z) {
      if (c.type === 'unique') {
        const u = uniqueById(c.uid);
        const o = hexToWorld(c.q, c.r);
        const R = u?.pad ?? 0.6, F = u?.padFall ?? 0.24;
        const d = Math.hypot(x - o.x, z - o.z);
        if (d >= R + F && !(u?.paint && d < u.paint.r + 0.15)) return null;
        const P = { w: 1 - smooth01(R, R + F, d), e: 0, rel: u?.rel ?? 0.8, cx: o.x, cz: o.z };
        if (u?.paint) { P.paint = gradeColor(u.paint.color); P.pk = 1 - smooth01(u.paint.r, u.paint.r + 0.15, d); P.pdet = u.paint.det; }
        return P;
      }
      if (c.sup) {
        const fr = supFrameOf(c);
        if (!fr || !fr.pads.length) return null;
        const P = padAt(fr.pads, x - fr.cx, z - fr.cz);
        if (P && P.rel != null) { P.cx += fr.cx; P.cz += fr.cz; }
        return P;
      }
      return null;
    },
    grassOn: (c) => {
      if (!c.sup) return true;
      // Gras auch auf Spezialfeldern in offener Landschaft (Bauplätze bleiben frei, siehe terrain.js)
      const def = supFrameOf(c)?.def;
      if (!def) return false;
      if (def.grass != null) return !!def.grass;
      const t = def.cells[0][2];
      return t !== waterT() && t !== rockT() && !(T.urbanTypes || ['village']).includes(t);
    },
    info: typeInfo,
    land: LAND_H, water: heightOf(waterT()), waterType: waterT(), rockType: rockT(), rockScale: T.rockScale || 1,
    affinity: T.affinity || null,
    relief: Object.fromEntries(Object.entries(T.relief || {}).map(([k, v]) => [k, gradeColor(v)])), shore: gradeColor(T.shore || '#bcae8c'),
    detOf,
  };
}
const smooth01 = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Bauplätze einer Speziallandschaft (lokal zum Mittelpunkt): Kreise { x, z, r, e } oder Streifen { ax, az, bx, bz, r, e, e2 }
// (e2: Höhe am Ende b – Rampen; rel: Höhe als Anteil des Bergs an der Platzmitte, e ist dann die Mindesthöhe;
// paint: Bodenfarbe (Piste, Weg), det: Oberfläche [Gras, Fels, Sand, Schnee], flat: false = nur malen, nicht einebnen). fall = weicher Rand. Liefert den stärksten Platz an (x, z).
function padAt(pads, x, z) {
  let best = null, paint = null;
  for (const p of pads) {
    const f = p.fall ?? 0.2;
    let d, e = p.e || 0;
    if (p.ax !== undefined) {
      const vx = p.bx - p.ax, vz = p.bz - p.az, L2 = vx * vx + vz * vz || 1;
      const t = Math.max(0, Math.min(1, ((x - p.ax) * vx + (z - p.az) * vz) / L2));
      d = Math.hypot(x - p.ax - vx * t, z - p.az - vz * t);
      if (p.e2 !== undefined) e += (p.e2 - e) * t;
    } else d = Math.hypot(x - p.x, z - p.z);
    if (d >= p.r + f) continue;
    const w = 1 - smooth01(p.r, p.r + f, d);
    if (p.paint && (!paint || w > paint.pk)) paint = { paint: gradeColor(p.paint), pk: w, pdet: p.det };
    if (p.flat === false) continue;
    if (!best || w > best.w) best = { w, e, rel: p.rel, cx: p.x ?? p.ax, cz: p.z ?? p.az };
  }
  if (paint) { best = best || { w: 0, e: 0 }; Object.assign(best, paint); }
  return best;
}
// Rahmen einer Speziallandschaft: Mittelpunkt, Felder (lokal) und Bauplätze – je Bauplan zwischengespeichert
let supFrames = new WeakMap();
function supFrame(def, cells, seed) {
  const c = centroid(cells);
  const pts = cells.map(([q, r, need]) => {
    const p = hexToWorld(q, r);
    return { x: p.x - c.x, z: p.z - c.z, type: need, top: heightOf(need) };
  });
  const pads = def.pads ? def.pads(pts, mulberry32(seed ^ 0x9e3779b9)) : [];
  return { def, cx: c.x, cz: c.z, pts, pads, seed };
}
function bpFrame(bp) {
  let f = supFrames.get(bp);
  if (!f) { f = supFrame(T.supers.find((s) => s.id === bp.superId), bp.cells, bp.seed); supFrames.set(bp, f); }
  return f;
}
function worldSupFrame(c) { const bp = G?.blueprints[c.sup]; return bp ? bpFrame(bp) : null; }

// Gelände für Vorschaubilder: eigene kleine Feldliste, keine Nachbarn
let previewTer = null, previewCells = new Map(), previewFrame = null;
function previewTerrain(cells, frame = null) {
  if (!previewTer) previewTer = createTerrain(terrainEnv((q, r) => previewCells.get(key(q, r)), () => previewFrame));
  previewCells = new Map(cells.map((c) => [key(c.q, c.r), c]));
  previewFrame = frame;
  previewTer.setDetail({ n: 12, water: false });
  previewTer.invalidate();
  return previewTer;
}
const thumbCanvas = (id) => thumbs.get('unique', id).canvas;

// Bauplan-Feld: Glas-Scheibe mit Glyphe der verlangten Landschaft
const slotSpriteMats = {};
function slotSprite(type) {
  if (!slotSpriteMats[type]) {
    const tt = T.terrains[type];
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(52, 44, 6, 64, 64, 60);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#e8eeff'); g.addColorStop(1, '#b9c6f2');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(64, 64, 56, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = tt.ui; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(64, 64, 50, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
    ctx.fillStyle = tt.ui;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i - Math.PI / 6; ctx.lineTo(64 + Math.cos(a) * 36, 64 + Math.sin(a) * 36); }
    ctx.closePath(); ctx.fill();
    drawGlyph(ctx, tt.glyph, 64, 64, 50, tt.ink);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    slotSpriteMats[type] = new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false });
  }
  return slotSpriteMats[type];
}
// Abzeichen über einem Bauplan: 3D-Vorschau der Speziallandschaft im Goldring
const badgeMats = {};
function landmarkBadge(id) {
  if (!badgeMats[id]) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 192;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(80, 70, 10, 96, 96, 92);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#c7d2fe'); g.addColorStop(1, '#6366f1');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(96, 96, 84, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.clip(); ctx.drawImage(thumbs.get('super', id).canvas, 8, 4, 176, 176); ctx.restore();
    const rg = ctx.createLinearGradient(0, 0, 0, 192);
    rg.addColorStop(0, '#fde68a'); rg.addColorStop(1, '#d97706');
    ctx.lineWidth = 10; ctx.strokeStyle = rg;
    ctx.beginPath(); ctx.arc(96, 96, 86, 0, Math.PI * 2); ctx.stroke();
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    badgeMats[id] = new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false });
  }
  return badgeMats[id];
}

const slotMat = new THREE.MeshStandardMaterial({ color: '#e9f7ff', transparent: true, opacity: 0.75, depthWrite: false, roughness: 0.2, emissive: '#7dd3fc', emissiveIntensity: 0.25 });
const slotGeom = new THREE.CylinderGeometry(0.86, 0.86, 0.05, 6).translate(0, 0.025, 0);
// Bauplätze am Rand: weich leuchtende Hex-Ringe
function hexRing(inner, outer) {
  const sh = new THREE.Shape(), hole = new THREE.Path();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i + Math.PI / 6;
    i ? sh.lineTo(Math.cos(a) * outer, Math.sin(a) * outer) : sh.moveTo(Math.cos(a) * outer, Math.sin(a) * outer);
    i ? hole.lineTo(Math.cos(a) * inner, Math.sin(a) * inner) : hole.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
  }
  sh.holes.push(hole);
  return new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2);
}
const frontierRingGeo = hexRing(0.78, 0.86);
const frontierFillGeo = new THREE.CircleGeometry(0.8, 6).rotateX(-Math.PI / 2).rotateY(Math.PI / 6);
const frontierRingMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
const frontierFillMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.08, depthWrite: false });

// ---------------- Spielzustand ----------------
// Feld: { q, r, type, seed }                     reines Feld
//       { q, r, type: 'split', sides: [6], seed } geteiltes Feld (Seiten in DIRS-Reihenfolge)
//       { q, r, type: 'unique', uid, seed }      einzigartiges Feld
//       { q, r, type: null, slot: {bp, need} }   leeres Bauplan-Feld
let G = null;
const vis = { cells: new Map(), bps: new Map(), supers: new Map(), frontier: null, ghost: null, hints: null };
let ghostHex = null;
// Maus: erster Klick hält die Vorschau fest, Klick auf die festgehaltene Vorschau setzt
let ghostLocked = false, lockTime = 0, lockHex = null;
let lastGhostTap = 0, rotBeforeTap = 0;
let anims = [];

function rint(n) { return Math.floor(Math.random() * n); }
function weighted(entries) {
  const total = entries.reduce((s, e) => s + e[1], 0);
  let r = Math.random() * total;
  for (const [v, w] of entries) { if ((r -= w) < 0) return v; }
  return entries[entries.length - 1][0];
}

const sideOf = (cell, d) => (!cell || cell.type == null ? null : cell.sides ? cell.sides[d] : cell.type);
const isPure = (cell) => cell && cell.type && cell.type !== 'split' && cell.type !== 'unique';
const specSides = (spec) => (Array.isArray(spec) ? spec : [spec, spec, spec, spec, spec, spec]);

function randomType(except) {
  return weighted(Object.entries(T.terrains).filter(([k]) => k !== except).map(([k, tt]) => [k, tt.weight]));
}

function openBlueprintCount() {
  return Object.values(G.blueprints).filter((b) => !b.done).length + G.queue.filter((p) => p.kind === 'blueprint').length;
}

function genPiece() {
  G.sinceBp++;
  if (G.sinceBp >= G.nextBpIn && openBlueprintCount() < MAX_OPEN_BLUEPRINTS) {
    G.sinceBp = 0;
    G.nextBpIn = 14 + rint(8);
    const sup = T.supers[rint(T.supers.length)];
    return { kind: 'blueprint', superId: sup.id, cells: sup.cells.map((c) => [...c]) };
  }
  if (Math.random() < 0.06) return { kind: 'rainbow', cells: [[0, 0, 'rainbow']] };
  if (Math.random() < 0.38) {
    // geteiltes Feld: 3/3 (halb), 2/4 oder 1/5
    const a = randomType(), b = randomType(a);
    const nA = weighted([[3, 55], [2, 25], [4, 20]]);
    const start = rint(6);
    const sides = new Array(6).fill(b);
    for (let i = 0; i < nA; i++) sides[(start + i) % 6] = a;
    return { kind: 'terrain', cells: [[0, 0, sides]] };
  }
  // normale Teile sind immer EIN Feld
  return { kind: 'terrain', cells: [[0, 0, randomType()]] };
}

function newGame(gmode, theme, preview = false) {
  if (auto.on) setAuto(false, true);
  applyTheme(theme);
  G = {
    themeId: theme.id, mode: gmode, score: 0, energy: START_ENERGY, placed: 0, over: false,
    cells: new Map(), blueprints: {}, queue: [], sinceBp: 0, nextBpIn: 8, bpCounter: 0, rot: 0, history: [],
    nextReward: REWARD_FIRST, rewardStep: 0, uniquesGot: [],
  };
  const ring = [[0, 0], ...DIRS];
  ring.forEach(([q, r], i) => G.cells.set(key(q, r), { q, r, type: T.start[i % T.start.length], seed: rint(1e9) }));
  for (let i = 0; i < 3; i++) G.queue.push(genPiece());
  ghostHex = null;
  rebuildAll();
  setRig({ target: new THREE.Vector3(0, 0, 0), dist: 16, az: 0, polar: 0.8 });
  if (!preview) { hud.shownScore = 0; updateHUD(); save(); }
}

// ---------- Serialisierung (Undo + Speichern) ----------
function serialize() {
  return JSON.stringify({
    v: 2, themeId: G.themeId, mode: G.mode, score: G.score, energy: G.energy, placed: G.placed, over: G.over,
    cells: [...G.cells.values()], blueprints: G.blueprints, queue: G.queue,
    sinceBp: G.sinceBp, nextBpIn: G.nextBpIn, bpCounter: G.bpCounter, rot: G.rot,
    nextReward: G.nextReward, rewardStep: G.rewardStep, uniquesGot: G.uniquesGot,
  });
}
function deserialize(str, keepHistory) {
  const d = JSON.parse(str);
  const history = keepHistory && G ? G.history : [];
  G = { nextReward: REWARD_FIRST, rewardStep: 0, uniquesGot: [], ...d, cells: new Map(d.cells.map((c) => [key(c.q, c.r), c])), history };
}
function pushHistory() {
  G.history.push(serialize());
  if (G.history.length > 40) G.history.shift();
}
function undo() {
  if (!G || G.mode !== 'sandbox' || !G.history.length) return;
  autoYield();
  deserialize(G.history.pop(), true);
  rebuildAll();
  updateHUD();
  save();
  sfx('rotate');
}
let saveTimer = 0;
// Spielstand je Modus und Land: jedes Land behält seinen eigenen Fortschritt
const saveKey = (mode, themeId) => 'hexwelt-save-' + mode + '-' + themeId;
function save() {
  if (!G) return;
  const ok = store.set(saveKey(G.mode, G.themeId), serialize());
  if (ok) {
    const el = $('saveInd');
    el.classList.add('on');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => el.classList.remove('on'), 1100);
  }
}

// Sammlung (gebaute Speziallandschaften, gefundene Felder) je Land
function collection(themeId = T.id) {
  try { const c = JSON.parse(store.get('hexwelt-coll-' + themeId) || '{}'); return { supers: c.supers || [], uniques: c.uniques || [] }; } catch { return { supers: [], uniques: [] }; }
}
function addToCollection(kind, id) {
  const c = collection();
  if (c[kind].includes(id)) return false;
  c[kind].push(id);
  store.set('hexwelt-coll-' + T.id, JSON.stringify(c));
  return true;
}

// ---------------- Gruppen / Kanten ----------------
// Wie viele Nachbarn mit passender Kante an einem reinen Feld anliegen (0–6)
function levelOf(cell) {
  if (!isPure(cell) || cell.sup) return 0;
  let n = 0;
  for (let d = 0; d < 6; d++) {
    const nb = G.cells.get(key(cell.q + DIRS[d][0], cell.r + DIRS[d][1]));
    if (sideOf(nb, (d + 3) % 6) === cell.type) n++;
  }
  return n;
}

// Zusammenhängende Gruppen gleicher Feldart (über passende Kanten, halbe Felder zählen mit).
// Je größer die Gruppe, desto größer werden Bäume, Häuser und Berge.
let groupSizes = new Map();
const groupable = (c) => c && c.type != null && c.type !== 'unique' && !c.sup;
function computeGroups() {
  const parent = new Map();
  const find = (a) => { let r = a; while (parent.get(r) !== r) r = parent.get(r); while (a !== r) { const n = parent.get(a); parent.set(a, r); a = n; } return r; };
  const node = (c, t) => key(c.q, c.r) + '|' + t;
  for (const c of G.cells.values()) if (groupable(c)) for (const t of new Set(cellSides(c))) parent.set(node(c, t), node(c, t));
  for (const c of G.cells.values()) {
    if (!groupable(c)) continue;
    for (let d = 0; d < 3; d++) {
      const nb = G.cells.get(key(c.q + DIRS[d][0], c.r + DIRS[d][1]));
      if (!groupable(nb)) continue;
      const s = sideOf(c, d);
      if (s !== sideOf(nb, (d + 3) % 6)) continue;
      const a = find(node(c, s)), b = find(node(nb, s));
      if (a !== b) parent.set(a, b);
    }
  }
  const count = new Map();
  for (const n of parent.keys()) { const r = find(n); count.set(r, (count.get(r) || 0) + 1); }
  const out = new Map();
  for (const n of parent.keys()) out.set(n, count.get(find(n)));
  return out;
}
const groupSize = (cell, type) => groupSizes.get(key(cell.q, cell.r) + '|' + type) || 1;
// Wachstum des Gebirges an einem Feld; Spezial- und einzigartige Felder übernehmen das größte angrenzende Gebirge (sonst Stufe am Rand)
function rockGrow(c) {
  if (!c) return 0;
  if (groupable(c)) return growBucket(groupSize(c, rockT())) / 8;
  let g = 0;
  for (const [dq, dr] of DIRS) { const nb = G.cells.get(key(c.q + dq, c.r + dr)); if (groupable(nb)) g = Math.max(g, growBucket(groupSize(nb, rockT())) / 8); }
  return g;
}
// Wachstum 0..1 in Stufen (ab 14 Feldern voll), damit nicht bei jedem Teil die ganze Gruppe neu gebaut wird
const growBucket = (n) => Math.round(Math.min(1, Math.log2(Math.max(1, n)) / 4) * 8);

// Nach einer Änderung: Gelände und Deko der betroffenen Felder neu bauen.
// Ring 1 immer (Ufer, Kerne, Wege), Ring 2 bei Bergen (Gebirge reicht weiter), dazu gewachsene Gruppen.
function refreshAround(changedKeys, animateKeys = new Set()) {
  terrain.invalidate();
  const before = groupSizes;
  groupSizes = computeGroups();
  const redo = new Set();
  for (const k of changedKeys) {
    const [q, r] = parseKey(k);
    for (let dq = -2; dq <= 2; dq++) for (let dr = Math.max(-2, -dq - 2); dr <= Math.min(2, -dq + 2); dr++) {
      const c = G.cells.get(key(q + dq, r + dr));
      if (!c || c.type == null) continue;
      const dist = Math.max(Math.abs(dq), Math.abs(dr), Math.abs(dq + dr));
      if (dist <= 1 || terSides(c).includes(rockT())) redo.add(key(c.q, c.r));
    }
  }
  for (const [n, size] of groupSizes) {
    if (growBucket(before.get(n) || 1) === growBucket(size)) continue;
    const k = n.slice(0, n.lastIndexOf('|'));
    redo.add(k);
    // gewachsenes Gebirge: angrenzende Spezial- und einzigartige Felder wachsen mit
    if (n.endsWith('|' + rockT())) { const [q, r] = parseKey(k); for (const [dq, dr] of DIRS) { const nb = G.cells.get(key(q + dq, r + dr)); if (nb && nb.type != null && !groupable(nb)) redo.add(key(nb.q, nb.r)); } }
  }
  // neue Felder fallen; alle anderen verwandeln sich weich, sobald das neue Teil aufsetzt
  for (const k of redo) { const c = G.cells.get(k); if (c && c.type != null) setCellVisual(c, animateKeys.has(k), true, animateKeys.size ? 0.18 : 0); }
  // Speziallandschaften stehen im Gelände: ändert es sich (Gebirge wächst, Ufer wandert), neu aufstellen
  const sups = new Set();
  for (const k of redo) { const c = G.cells.get(k); if (c?.sup && !freshSupers.has(c.sup) && G.blueprints[c.sup]?.done) sups.add(c.sup); }
  for (const id of sups) setSuperVisual(G.blueprints[id], false);
  freshSupers.clear();
  // neues Wasser in der Nähe: diese Felder erscheinen jetzt (wieder) im Spiegelbild
  for (const k of changedKeys) {
    const [q, r] = parseKey(k);
    for (let dq = -2; dq <= 2; dq++) for (let dr = Math.max(-2, -dq - 2); dr <= Math.min(2, -dq + 2); dr++) {
      const nk = key(q + dq, r + dr), g = vis.cells.get(nk), c = G.cells.get(nk);
      if (g && c && !redo.has(nk)) setReflLayer(g, c);
    }
  }
}
// Nur Felder in Wassernähe (bis zwei Felder weit) zeichnen wir ins Spiegelbild – der Rest spiegelt sich nirgends
// und kostet dort nur Zeit. Ebene 1 = nur Hauptbild (Schatten wirft sie trotzdem, siehe render.js).
function setReflLayer(g, cell) {
  const layer = terrain.nearWater(cell.q, cell.r) ? 0 : 1;
  for (const o of g.children) if (o.userData.role === 'ter' || o.userData.role === 'deco') o.layers.set(layer);
}

const uniqueById = (id) => T.uniques.find((u) => u.id === id);
// Punkte für eine Kante; a/b: Seitentyp, ca/cb: Feld (für einzigartige Felder)
function edgePoints(a, ca, b, cb) {
  if (a == null || b == null) return 0;
  if (a === 'unique' && b === 'unique') return 0;
  if (a === 'unique') { const u = uniqueById(ca.uid); return u && u.likes === b ? u.mult : 0; }
  if (b === 'unique') { const u = uniqueById(cb.uid); return u && u.likes === a ? u.mult : 0; }
  return a === b ? 1 : 0;
}

// ---------------- Visuals ----------------
function disposeObj(o) {
  o.traverse((c) => {
    if ((c.isMesh || c.isLine) && c.geometry && c.userData.ownGeo) c.geometry.dispose();
    if (c.userData.ownMat && c.material) c.material.dispose();
  });
}

// Feldarten des Geländes (einzigartige Felder: abgeleitet von den Nachbarn)
const terSides = (c) => [0, 1, 2, 3, 4, 5].map((i) => terrain.sideType(c, i));
function cellSides(cell) {
  if (cell.type === 'unique') return specSides('unique');
  return cell.sides || specSides(cell.type);
}

// ter: Gelände, aus dem das Feld gebaut ist (Spielwelt oder Vorschau)
function buildCellDeco(b, cell, ter = terrain) {
  const rng = mulberry32(cell.seed);
  if (cell.type === 'unique') {
    const u = uniqueById(cell.uid);
    const ground = (x, z) => ter.heightAt(cell.q, cell.r, x, z);
    const sides = [0, 1, 2, 3, 4, 5].map((i) => ter.sideType(cell, i));
    // Bodenhöhe des Bauplatzes in der Mitte (im Gebirge eine Terrasse, sonst Landhöhe)
    u.build(b, rng, ground(0, 0).h, { ground, sides, pad: u.pad ?? 0.6 });
    return;
  }
  if (cell.sup) return;
  const sides = cellSides(cell);
  const groups = {};
  sides.forEach((tp, i) => { (groups[tp] = groups[tp] || []).push(i); });
  const inWorld = !!G && G.cells.get(key(cell.q, cell.r)) === cell;
  const level = inWorld ? levelOf(cell) : 0;
  // Seite des Nachbarn an jeder Kante (null = noch leer)
  const nbSides = DIRS.map(([dq, dr], d) => (inWorld ? sideOf(G.cells.get(key(cell.q + dq, cell.r + dr)), (d + 3) % 6) ?? null : null));
  for (const [type, idxs] of Object.entries(groups)) {
    const top = heightOf(type), isWater = type === waterT();
    // Geländehöhe an einem Punkt des Feldes (lokal): { h, s (Wasseranteil), e (Gebirgshöhe) }
    const ground = inWorld ? (x, z) => terrain.heightAt(cell.q, cell.r, x, z) : () => ({ h: top, s: isWater ? 1 : 0, e: 0 });
    const flatAt = (x, z) => { const g = ground(x, z); return isWater ? g.s > 0.95 : g.s < 0.04 && g.e < 0.03; };
    const raw = wedgeSampler(rng, idxs);
    // bevorzugt ebene Stellen (nicht auf Ufern und Hängen)
    const pt = () => { let p = raw(); for (let t = 0; t < 10 && !flatAt(p[0], p[1]); t++) p = raw(); return p; };
    const size = inWorld ? groupSize(cell, type) : 1;
    T.terrains[type].deco(b, {
      rng, top, frac: idxs.length / 6, level: idxs.length === 6 ? level : 0, pt, raw, ground, flatAt,
      idxs, sides, nbSides, group: size, grow: growBucket(size) / 8,
    });
  }
  if (!inWorld) return;
  // Kanten-Deko: verbindet gleiche Nachbarn (Waldränder, Wiesen)
  for (let d = 0; d < 3; d++) {
    const nb = G.cells.get(key(cell.q + DIRS[d][0], cell.r + DIRS[d][1]));
    if (!nb || nb.sup || nb.type === 'unique') continue;
    const s = sides[d];
    if (s !== sideOf(nb, (d + 3) % 6) || !T.edgeDeco?.[s]) continue;
    const o = hexToWorld(DIRS[d][0], DIRS[d][1]);
    const big = levelOf(cell) >= 3 && levelOf(nb) >= 3;
    const ground = (x, z) => terrain.heightAt(cell.q, cell.r, x, z);
    T.edgeDeco[s](b, mulberry32(cell.seed + d * 7919), o.x / 2, o.z / 2, edgeAngle(d), heightOf(s), big, { ground, grow: growBucket(Math.min(groupSize(cell, s), groupSize(nb, s))) / 8 });
  }
}

// prev: Vorschau-Gelände (Sammlung, Belohnung) – sonst Spielwelt bzw. einfacher Sockel
function makeCellVisual(cell, prev = null) {
  const g = new THREE.Group();
  // Felder im Spiel: Gelände aus der gemeinsamen Höhenfunktion; Vorschaubilder: eigenes kleines Gelände oder Sockel
  const inWorld = !prev && !!G && cell.type != null && G.cells.get(key(cell.q, cell.r)) === cell;
  const geo = prev ? prev.cellGeometry(cell) : inWorld ? terrain.cellGeometry(cell) : baseGeometry(cellSides(cell));
  const base = new THREE.Mesh(geo, prev ? previewTerMat : baseMat);
  base.userData.role = 'ter';
  if (inWorld || prev) base.userData.ownGeo = true;
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);
  // Hoch/Ultra: Wasserfläche über dem Seegrund und Grasbüschel
  const wg = base.geometry.userData.water;
  if (wg) {
    // zwei Durchgänge (detail.js): erst Durchlicht, dann Oberfläche; Ebene 1 = nicht im Spiegelbild
    const wa = new THREE.Mesh(wg, waterMats.absorb);
    const ws = new THREE.Mesh(wg, waterMats.surface);
    wa.renderOrder = -2; ws.renderOrder = -1;
    ws.receiveShadow = true;
    ws.userData.ownGeo = true;
    ws.onBeforeRender = gfx.markWater;
    for (const w of [wa, ws]) { w.userData.noAO = true; w.layers.set(1); g.add(w); }
  }
  const gt = base.geometry.userData.grass;
  if (gt && grassNow > 0) {
    const gg = grassGeometry(gt, grassNow, cell.seed ^ 0x5bd1e995);
    if (gg) {
      const gm = new THREE.Mesh(gg, grassMat);
      gm.receiveShadow = true;
      gm.userData.ownGeo = true;
      gm.userData.noAO = true;   // dünne Halme: sonst schwarze Sprenkel in der Umgebungsverdeckung
      gm.layers.set(1);          // nicht im Spiegelbild (spart Zeit)
      gm.userData.role = 'grass';
      g.add(gm);
    }
  }
  const b = new Builder();
  buildCellDeco(b, cell, prev || terrain);
  const dgeo = b.build();
  if (dgeo) {
    const m = new THREE.Mesh(dgeo, decoMat);
    m.castShadow = true; m.receiveShadow = true; m.userData.ownGeo = true;
    m.userData.role = 'deco';
    g.add(m);
  }
  const { x, z } = hexToWorld(cell.q, cell.r);
  g.position.set(x, 0, z);
  if (inWorld) setReflLayer(g, cell);
  return g;
}

// morph: das Feld gab es schon und es ändert sich nur (Nachbar gesetzt, Gruppe gewachsen) -> weich verwandeln
function setCellVisual(cell, animate, morph = false, delay = 0) {
  const k = key(cell.q, cell.r);
  const old = vis.cells.get(k);
  if (cell.type == null) {
    if (old) { endMorphOf(old); world.remove(old); disposeObj(old); }
    vis.cells.delete(k);
    return;
  }
  const g = makeCellVisual(cell);
  if (old && morph && !animate) morphCell(old, g, delay);
  if (old) { endMorphOf(old); world.remove(old); disposeObj(old); }
  world.add(g);
  vis.cells.set(k, g);
  if (animate) anims.push({ obj: g, t: 0, dur: 0.62, kind: 'drop' });
}

// ---------------- Weiche Übergänge ----------------
// Die ersten 6·N²·3 Eckpunkte des Geländes liegen bei jedem Neubau gleich (terrain.js). Die neue Fläche startet
// mit den alten Höhen, Normalen, Farben und Oberflächen und wandert auf der Grafikkarte in die neue Form; Deko folgt dem Boden.
// Geänderte Deko löst sich in einem Rauschmuster auf, während die neue an denselben Stellen erscheint.
let morphs = [];
const morphNow = () => detailUniforms.uMorphT.value;
function morphK(start) {
  const k = Math.min(1, Math.max(0, (morphNow() - start) / detailUniforms.uMorphDur.value));
  return k * k * (3 - 2 * k);
}
const roleOf = (g, role) => g.children.find((c) => c.userData.role === role);
// aktuell sichtbare Höhen und Normalen eines Geländes (auch mitten in einer Verwandlung)
function shownTerrain(ter) {
  const geo = ter.geometry, P = geo.attributes.position.array, Nn = geo.attributes.normal.array;
  const n = P.length / 3, y = new Float32Array(n), nrm = new Float32Array(Nn);
  const M = geo.attributes.aMorph, MN = geo.attributes.aMorphN;
  const k = M ? morphK(M.array[1]) : 1;
  for (let i = 0; i < n; i++) {
    y[i] = P[i * 3 + 1] + (M ? M.array[i * 3] * (1 - k) : 0);
    if (MN && k < 1) {
      let x = MN.array[i * 3] + (Nn[i * 3] - MN.array[i * 3]) * k, yy = MN.array[i * 3 + 1] + (Nn[i * 3 + 1] - MN.array[i * 3 + 1]) * k, z = MN.array[i * 3 + 2] + (Nn[i * 3 + 2] - MN.array[i * 3 + 2]) * k;
      const l = Math.hypot(x, yy, z) || 1;
      nrm[i * 3] = x / l; nrm[i * 3 + 1] = yy / l; nrm[i * 3 + 2] = z / l;
    }
  }
  return { y, nrm };
}
const sameArray = (a, b) => {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1e-5) return false;
  return true;
};
function morphCell(oldG, newG, delay) {
  const oT = roleOf(oldG, 'ter'), nT = roleOf(newG, 'ter');
  if (!oT || !nT) return;
  const top = nT.geometry.userData.topCount;
  if (!top || oT.geometry.userData.topCount !== top) return;   // andere Stufe: einfach tauschen
  const start = morphNow() + delay;
  const shown = shownTerrain(oT);
  const P = nT.geometry.attributes.position.array, Nn = nT.geometry.attributes.normal.array;
  const n = P.length / 3;
  const aM = new Float32Array(n * 3), aN = new Float32Array(Nn);
  let maxDy = 0, maxDn = 0;
  const rim = new Map();
  const rk = (x, z) => Math.round(x * 2048) + ',' + Math.round(z * 2048);
  for (let i = 0; i < top; i++) {
    const dy = shown.y[i] - P[i * 3 + 1];
    aM[i * 3] = dy; aM[i * 3 + 1] = start; aM[i * 3 + 2] = 1;
    aN[i * 3] = shown.nrm[i * 3]; aN[i * 3 + 1] = shown.nrm[i * 3 + 1]; aN[i * 3 + 2] = shown.nrm[i * 3 + 2];
    maxDy = Math.max(maxDy, Math.abs(dy));
    maxDn = Math.max(maxDn, Math.abs(aN[i * 3] - Nn[i * 3]) + Math.abs(aN[i * 3 + 1] - Nn[i * 3 + 1]) + Math.abs(aN[i * 3 + 2] - Nn[i * 3 + 2]));
    rim.set(rk(P[i * 3], P[i * 3 + 2]), dy);
  }
  // Wände am offenen Rand: oben wie der Rand, unten fest
  for (let i = top; i < n; i++) {
    aM[i * 3] = P[i * 3 + 1] > 1e-6 ? rim.get(rk(P[i * 3], P[i * 3 + 2])) || 0 : 0;
    aM[i * 3 + 1] = start; aM[i * 3 + 2] = 1;
  }
  const terMoves = maxDy > 2e-3 || maxDn > 0.03;
  // Grundfarbe und Oberfläche (weiche Übergänge zum neuen Nachbarn): von der gerade sichtbaren zur neuen
  const oG = oT.geometry.attributes, nG = nT.geometry.attributes;
  const nC = nG.color.array, nD = nG.aDet.array, oC = oG.color.array, oD = oG.aDet.array;
  const oMC = oG.aMorphC?.array, oMD = oG.aMorphD?.array, kO = oMC ? morphK(oG.aMorph.array[1]) : 1;
  const aC = new Float32Array(nC), aD = new Float32Array(nD);
  let maxDc = 0;
  for (let i = 0; i < top * 3; i++) {
    aC[i] = oMC ? oMC[i] + (oC[i] - oMC[i]) * kO : oC[i];
    maxDc = Math.max(maxDc, Math.abs(aC[i] - nC[i]));
  }
  for (let i = 0; i < top * 4; i++) {
    aD[i] = oMD ? oMD[i] + (oD[i] - oMD[i]) * kO : oD[i];
    maxDc = Math.max(maxDc, Math.abs(aD[i] - nD[i]));
  }
  const colMoves = maxDc > 4e-3;
  // Höhenänderung an beliebiger Stelle: nächster Gitterpunkt (Raster mit Kantenlänge eines Dreiecks)
  const cs = 1 / Math.sqrt(top / 18), grid = new Map();
  if (terMoves) for (let i = 0; i < top; i++) {
    const gk = Math.floor(P[i * 3] / cs) + ',' + Math.floor(P[i * 3 + 2] / cs);
    let a = grid.get(gk); if (!a) grid.set(gk, a = []);
    a.push(i);
  }
  const dyAt = (x, z) => {
    if (!terMoves) return 0;
    const gx = Math.floor(x / cs), gz = Math.floor(z / cs);
    let best = Infinity, dy = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const list = grid.get((gx + a) + ',' + (gz + b));
      if (list) for (const i of list) {
        const d = (P[i * 3] - x) ** 2 + (P[i * 3 + 2] - z) ** 2;
        if (d < best) { best = d; dy = aM[i * 3]; }
      }
    }
    return dy;
  };
  const deco = roleOf(newG, 'deco'), oDeco = roleOf(oldG, 'deco');
  const decoSame = deco && oDeco && sameArray(deco.geometry.attributes.position.array, oDeco.geometry.attributes.position.array)
    && sameArray(deco.geometry.attributes.color.array, oDeco.geometry.attributes.color.array);
  if (!terMoves && !colMoves && (decoSame || (!deco && !oDeco))) return;
  const rec = { g: newG, end: start + detailUniforms.uMorphDur.value, ter: null, deco: null, oldDeco: null, grass: null };
  if (terMoves || colMoves) {
    nT.geometry.setAttribute('aMorph', new THREE.BufferAttribute(aM, 3));
    nT.geometry.setAttribute('aMorphN', new THREE.BufferAttribute(aN, 3));
    nT.geometry.setAttribute('aMorphC', new THREE.BufferAttribute(aC, 3));
    nT.geometry.setAttribute('aMorphD', new THREE.BufferAttribute(aD, 4));
    nT.material = baseMorphMat;
    nT.customDepthMaterial = depthMorphMat;
    nT.userData.noAO = true;
    rec.ter = nT;
    // Gras erst zeigen, wenn der Boden liegt
    const gr = roleOf(newG, 'grass');
    if (gr && maxDy > 0.02) { gr.visible = false; rec.grass = gr; }
  }
  const tagDeco = (m, mode, sign) => {
    const DP = m.geometry.attributes.position.array, cnt = DP.length / 3, a = new Float32Array(cnt * 3);
    for (let i = 0; i < cnt; i++) { a[i * 3] = sign * dyAt(DP[i * 3], DP[i * 3 + 2]); a[i * 3 + 1] = start; a[i * 3 + 2] = mode; }
    m.geometry.setAttribute('aMorph', new THREE.BufferAttribute(a, 3));
    m.material = decoMorphMat;
    m.customDepthMaterial = depthMorphMat;
    m.userData.noAO = true;
  };
  if (deco && (terMoves || !decoSame)) { tagDeco(deco, decoSame ? 1 : 2, 1); rec.deco = deco; }
  if (oDeco && !decoSame) {
    // die alte Deko wandert ins neue Feld und löst sich dort auf (sie gehört jetzt dem neuen Feld)
    endMorphOf(oldG);
    oldG.remove(oDeco);
    if (oDeco.geometry.attributes.aMorph) oDeco.geometry.deleteAttribute('aMorph');
    tagDeco(oDeco, 3, -1);
    oDeco.userData.role = 'oldDeco';
    newG.add(oDeco);
    rec.oldDeco = oDeco;
  }
  morphs.push(rec);
}
function finishMorph(r) {
  gfx.shadowsDirty();
  if (r.ter) {
    r.ter.material = baseMat; r.ter.customDepthMaterial = undefined; r.ter.userData.noAO = false;
    for (const n of ['aMorph', 'aMorphN', 'aMorphC', 'aMorphD']) r.ter.geometry.deleteAttribute(n);
  }
  if (r.deco) {
    r.deco.material = decoMat; r.deco.customDepthMaterial = undefined; r.deco.userData.noAO = false;
    r.deco.geometry.deleteAttribute('aMorph');
  }
  if (r.oldDeco) { r.oldDeco.parent?.remove(r.oldDeco); r.oldDeco.geometry.dispose(); }
  if (r.grass) r.grass.visible = true;
}
function endMorphOf(g) {
  const i = morphs.findIndex((r) => r.g === g);
  if (i < 0) return;
  finishMorph(morphs[i]);
  morphs.splice(i, 1);
}
function updateMorphs(dt) {
  detailUniforms.uMorphT.value += dt;
  detailUniforms.uMorphDur.value = settings.reduceMotion ? 0.35 : 0.75;
  if (!morphs.length) return;
  const now = morphNow();
  morphs = morphs.filter((r) => { if (now < r.end) return true; finishMorph(r); return false; });
}

function makeBlueprintVisual(bp) {
  const g = new THREE.Group();
  const set = new Set(bp.cells.map(([q, r]) => key(q, r)));
  const b = new Builder({ grade: false });
  for (const [q, r, need] of bp.cells) {
    const { x, z } = hexToWorld(q, r);
    for (const [dq, dr] of DIRS) {
      if (set.has(key(q + dq, r + dr))) continue;
      const o = hexToWorld(dq, dr);
      const a = Math.atan2(o.z, o.x);
      const mx = x + o.x / 2, mz = z + o.z / 2;
      b.add('box', T.frameColor, mx, 0, mz, 1.0, 0.42, 0.07, -(a + Math.PI / 2));
      b.add('box', '#8fa6cc', mx, 0.42, mz, 1.04, 0.05, 0.1, -(a + Math.PI / 2));
      const px = -Math.sin(a) * 0.5, pz = Math.cos(a) * 0.5;
      b.add('cyl8', T.frameColor, mx + px, 0, mz + pz, 0.13, 0.5, 0.13);
      b.add('cyl8', T.frameColor, mx - px, 0, mz - pz, 0.13, 0.5, 0.13);
      b.add('sphere', '#fbbf24', mx + px, 0.54, mz + pz, 0.09);
      b.add('sphere', '#fbbf24', mx - px, 0.54, mz - pz, 0.09);
    }
    const cell = G.cells.get(key(q, r));
    if (cell && cell.type == null) {
      const disc = new THREE.Mesh(slotGeom, slotMat);
      disc.position.set(x, 0, z);
      g.add(disc);
      const sp = new THREE.Sprite(slotSprite(need).clone());
      sp.material.transparent = true;
      sp.userData.ownMat = true;
      sp.userData.need = need;
      sp.scale.set(0.62, 0.62, 1);
      sp.position.set(x, 0.75, z);
      sp.userData.bob = Math.random() * 6;
      sp.userData.y = 0.75;
      g.add(sp);
    }
  }
  const frame = new THREE.Mesh(b.build(), decoMat);
  frame.castShadow = true; frame.receiveShadow = true; frame.userData.ownGeo = true;
  g.add(frame);
  const c = centroid(bp.cells);
  const sp = new THREE.Sprite(landmarkBadge(bp.superId));
  sp.scale.set(1.15, 1.15, 1);
  sp.position.set(c.x, 1.7, c.z);
  sp.userData.bob = 0;
  sp.userData.y = 1.7;
  g.add(sp);
  return g;
}

function setBlueprintVisual(bp) {
  const old = vis.bps.get(bp.id);
  if (old) { world.remove(old); disposeObj(old); vis.bps.delete(bp.id); }
  if (bp.done) return;
  const g = makeBlueprintVisual(bp);
  world.add(g);
  vis.bps.set(bp.id, g);
}

function centroid(cells) {
  let x = 0, z = 0;
  for (const [q, r] of cells) { const p = hexToWorld(q, r); x += p.x; z += p.z; }
  return { x: x / cells.length, z: z / cells.length };
}

// Speziallandschaft bauen. build(b, pts, rng, ctx): pts = Felder lokal zum Mittelpunkt;
// ctx.ground(x, z) -> { h, s, e, w } Gelände an einem lokalen Punkt, ctx.pads = Bauplätze (aus def.pads)
function landmarkMesh(fr, ter) {
  const b = new Builder();
  const ground = (x, z) => ter.groundAt(fr.cx + x, fr.cz + z);
  fr.def.build(b, fr.pts, mulberry32(fr.seed), { ground, pads: fr.pads });
  const m = new THREE.Mesh(b.build(), decoMat);
  m.castShadow = true; m.receiveShadow = true; m.userData.ownGeo = true;
  m.position.set(fr.cx, 0, fr.cz);
  return m;
}
function makeSuperVisual(bp) { return landmarkMesh(bpFrame(bp), terrain); }
// Modell für Vorschaubilder: eigenes kleines Gelände + Speziallandschaft
function landmarkModel(id) {
  const def = T.supers.find((s) => s.id === id);
  const fr = supFrame(def, def.cells, 4242);
  const cells = def.cells.map(([q, r, need]) => ({ q, r, type: need, sup: 'preview', seed: 4242 + q * 31 + r }));
  const pt = previewTerrain(cells, fr);
  const g = new THREE.Group();
  for (const c of cells) {
    const m = new THREE.Mesh(pt.cellGeometry(c), previewTerMat);
    m.userData.ownGeo = true;
    const p = hexToWorld(c.q, c.r);
    m.position.set(p.x, 0, p.z);
    g.add(m);
  }
  g.add(landmarkMesh(fr, pt));
  return g;
}
// Modell für Vorschaubilder: einzigartiges Feld auf seinem eigenen Gelände
function uniqueModel(id) {
  const cell = { q: 0, r: 0, type: 'unique', uid: id, seed: 7 };
  return makeCellVisual(cell, previewTerrain([cell]));
}

// Speziallandschaften, die gerade gebaut wurden (refreshAround baut sie nicht gleich noch einmal)
const freshSupers = new Set();
function setSuperVisual(bp, animate) {
  const old = vis.supers.get(bp.id);
  if (old) { world.remove(old); disposeObj(old); }
  terrain.invalidate();
  const m = makeSuperVisual(bp);
  world.add(m);
  vis.supers.set(bp.id, m);
  if (animate) { anims.push({ obj: m, t: 0, dur: 0.9, kind: 'pop' }); freshSupers.add(bp.id); }
}

function refreshFrontier() {
  if (vis.frontier) { for (const m of vis.frontier) { scene.remove(m); m.dispose(); } }
  const fr = new Set();
  for (const c of G.cells.values()) {
    for (const [nq, nr] of neighbors(c.q, c.r)) {
      const k = key(nq, nr);
      if (!G.cells.has(k)) fr.add(k);
    }
  }
  const ring = new THREE.InstancedMesh(frontierRingGeo, frontierRingMat, Math.max(1, fr.size));
  const fill = new THREE.InstancedMesh(frontierFillGeo, frontierFillMat, Math.max(1, fr.size));
  ring.count = fill.count = fr.size;
  const m = new THREE.Matrix4();
  let i = 0;
  for (const k of fr) {
    const [q, r] = parseKey(k);
    const { x, z } = hexToWorld(q, r);
    m.makeTranslation(x, 0.015, z);
    ring.setMatrixAt(i, m);
    fill.setMatrixAt(i++, m);
  }
  ring.instanceMatrix.needsUpdate = fill.instanceMatrix.needsUpdate = true;
  ring.renderOrder = fill.renderOrder = 1;
  scene.add(fill, ring);
  vis.frontier = [ring, fill];
}

// Ganze Welt neu bauen, Schritt für Schritt (liefert den Fortschritt 0..1). Von der Mitte nach außen:
// beim Laden eines großen Spielstands wächst das Land so sichtbar. Ein neuer Neubau bricht einen laufenden ab.
let rebuildGen = 0;
function* rebuildSteps() {
  const gen = ++rebuildGen;
  for (const o of [...world.children]) { world.remove(o); disposeObj(o); }
  vis.cells.clear(); vis.bps.clear(); vis.supers.clear();
  anims = [];
  morphs = [];
  terrain.invalidate();
  groupSizes = computeGroups();
  spotGen++;
  const ring = (c) => Math.abs(c.q) + Math.abs(c.r) + Math.abs(c.q + c.r);
  const cells = [...G.cells.values()].filter((c) => c.type != null).sort((a, b) => ring(a) - ring(b));
  const bps = Object.values(G.blueprints);
  const total = cells.length + bps.length + 1;
  let n = 0;
  for (const c of cells) {
    setCellVisual(c, false);
    yield ++n / total;
    if (gen !== rebuildGen) return;
  }
  for (const bp of bps) {
    if (bp.done) setSuperVisual(bp, false);
    else setBlueprintVisual(bp);
    yield ++n / total;
    if (gen !== rebuildGen) return;
  }
  refreshFrontier();
  rebuildGhost();
}
function rebuildAll() {
  const it = rebuildSteps();
  while (!it.next().done) { /* alles auf einmal */ }
}
const nextFrame = () => new Promise((res) => requestAnimationFrame(() => res()));
// dasselbe, aber verteilt auf mehrere Bilder (je ~70 ms Arbeit): die Anzeige bleibt flüssig und zeigt den Fortschritt
async function rebuildAllAsync(progress) {
  let t0 = performance.now();
  for (const p of rebuildSteps()) {
    if (performance.now() - t0 > 70) { progress(p); await nextFrame(); t0 = performance.now(); }
  }
  progress(1);
}

// ---------------- Regeln ----------------
function placedCells(piece, q, r, rot) {
  return piece.cells.map(([dq, dr, spec]) => {
    const [a, b] = rotate(dq, dr, rot);
    return { q: q + a, r: r + b, spec: Array.isArray(spec) ? rotateSides(spec, rot) : spec };
  });
}

// Seite eines (noch nicht gesetzten) Teil-Feldes
function specSide(spec, d) { return Array.isArray(spec) ? spec[d] : spec; }

function validate(piece, q, r, rot) {
  const cells = placedCells(piece, q, r, rot);
  const own = new Set(cells.map((c) => key(c.q, c.r)));
  let touching = false;
  const edges = [];
  for (const c of cells) {
    const ex = G.cells.get(key(c.q, c.r));
    if (piece.kind === 'blueprint') {
      if (ex) return { ok: false, cells, edges, reason: t('errFree') };
    } else if (ex) {
      if (ex.type != null) return { ok: false, cells, edges, reason: t('errTaken') };
      const need = ex.slot.need;
      // es reicht, wenn die verlangte Feldart irgendwo auf dem Feld ist (auch auf einem halben Feld)
      const fits = c.spec === 'rainbow' || c.spec === need || (Array.isArray(c.spec) && c.spec.includes(need));
      if (!fits) return { ok: false, cells, edges, reason: t('errNeed', { t: tchip(need) }) };
      c.slot = need;
      touching = true;
    }
    for (let d = 0; d < 6; d++) {
      const nk = key(c.q + DIRS[d][0], c.r + DIRS[d][1]);
      if (own.has(nk)) continue;
      const nb = G.cells.get(nk);
      if (!nb) continue;
      touching = true;
      if (piece.kind === 'blueprint' || nb.type == null) continue;
      const mine = c.spec === 'rainbow' && c.slot ? c.slot : specSide(c.spec, d), theirs = sideOf(nb, (d + 3) % 6);
      const match = mine === 'rainbow' || edgePoints(mine, { uid: piece.uniqueId }, theirs, nb) > 0;
      edges.push({ q: c.q, r: c.r, d, match });
    }
  }
  if (!touching) return { ok: false, cells, edges, reason: t('errTouch') };
  return { ok: true, cells, edges };
}

// Joker: jede Seite übernimmt die Seite des Nachbarn
function resolveRainbow(c) {
  const ex = G.cells.get(key(c.q, c.r));
  if (ex && ex.slot) return ex.slot.need;
  const sides = [];
  const counts = {};
  for (let d = 0; d < 6; d++) {
    const nb = G.cells.get(key(c.q + DIRS[d][0], c.r + DIRS[d][1]));
    const s = sideOf(nb, (d + 3) % 6);
    sides[d] = s && s !== 'unique' ? s : null;
    if (sides[d]) counts[sides[d]] = (counts[sides[d]] || 0) + 1;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const fill = best ? best[0] : T.defaultType;
  const out = sides.map((s) => s || fill);
  return out.every((s) => s === out[0]) ? out[0] : out;
}

let hitstop = 0;
function tryPlace() {
  autoYield();
  if (!G || G.over || !ghostHex) return;
  const piece = G.queue[0];
  const res = validate(piece, ghostHex[0], ghostHex[1], G.rot);
  if (!res.ok) { toast(res.reason, 'err'); shakeGhost(); sfx('invalid'); haptic([18, 40, 18]); return; }
  pushHistory();

  let points = 0, bonus = 0, bonusEnergy = 0, mismatches = 0, external = 0;
  const center = centroid(res.cells.map((c) => [c.q, c.r]));
  const texts = [];
  let landmark = null;

  if (piece.kind === 'blueprint') {
    const id = ++G.bpCounter;
    const bp = { id, superId: piece.superId, seed: rint(1e9), cells: res.cells.map((c) => [c.q, c.r, c.spec]), done: false };
    G.blueprints[id] = bp;
    for (const c of res.cells) G.cells.set(key(c.q, c.r), { q: c.q, r: c.r, type: null, slot: { bp: id, need: c.spec }, seed: rint(1e9) });
    setBlueprintVisual(bp);
    fx.puff(center.x, LAND_H, center.z, '#dbeafe', 22);
  } else {
    const newKeys = new Set(res.cells.map((c) => key(c.q, c.r)));
    const changed = new Set(newKeys);
    const touched = new Set();
    const levelsBefore = new Map();
    const affected = new Set(newKeys);
    for (const c of res.cells) for (const [nq, nr] of neighbors(c.q, c.r)) if (G.cells.get(key(nq, nr))?.type) affected.add(key(nq, nr));
    for (const k of affected) { const cell = G.cells.get(k); if (cell) levelsBefore.set(k, levelOf(cell)); }

    for (const c of res.cells) {
      const spec = c.spec === 'rainbow' ? resolveRainbow(c) : c.spec;
      const k = key(c.q, c.r);
      const ex = G.cells.get(k);
      const cell = ex || { q: c.q, r: c.r, seed: rint(1e9) };
      if (Array.isArray(spec)) { cell.type = 'split'; cell.sides = spec; } else { cell.type = spec; delete cell.sides; }
      if (piece.kind === 'unique') cell.uid = piece.uniqueId;
      if (ex) touched.add(ex.slot.bp); else G.cells.set(k, cell);
    }
    const matchedNeighbors = [];
    for (const c of res.cells) {
      const cell = G.cells.get(key(c.q, c.r));
      for (let d = 0; d < 6; d++) {
        const nk = key(c.q + DIRS[d][0], c.r + DIRS[d][1]);
        if (newKeys.has(nk)) continue;
        const nb = G.cells.get(nk);
        if (!nb || nb.type == null) continue;
        external++;
        const p = edgePoints(sideOf(cell, d), cell, sideOf(nb, (d + 3) % 6), nb);
        points += p;
        if (!p) mismatches++; else matchedNeighbors.push(nk);
      }
    }
    if (external >= 2 && mismatches === 0) { bonus += PERFECT_BONUS; bonusEnergy += 1; texts.push({ html: `${gi('perfect')}<span>${t('perfect')}</span>`, sfx: 'perfect' }); }

    // Gruppen-Kerne (rundum gleiche Art) belohnen
    for (const k of affected) {
      const cell = G.cells.get(k);
      if (!cell || cell.core) continue;
      if (levelOf(cell) === 6 && (levelsBefore.get(k) ?? 0) < 6) {
        cell.core = true;
        bonus += CORE_BONUS;
        texts.push({ html: `${ti(cell.type)}<span>${nm(T, 'cluster', cell.type) || t('core')}</span>`, sfx: 'core' });
        const p = hexToWorld(cell.q, cell.r);
        fx.sparkle(p.x, LAND_H + 0.3, p.z, '#fde68a', 22, 0.9);
      }
    }

    for (const id of touched) {
      const bp = G.blueprints[id];
      const complete = bp.cells.every(([q, r]) => G.cells.get(key(q, r)).type != null);
      if (complete) {
        bp.done = true;
        // die Speziallandschaft füllt ihre Felder ganz aus
        for (const [q, r, need] of bp.cells) {
          const sc = G.cells.get(key(q, r));
          sc.type = need; delete sc.sides;
          affected.add(key(q, r));
          changed.add(key(q, r));
          for (const [nq, nr] of neighbors(q, r)) if (G.cells.get(key(nq, nr))?.type) affected.add(key(nq, nr));
        }
        const def = T.supers.find((s) => s.id === bp.superId);
        for (const [q, r] of bp.cells) G.cells.get(key(q, r)).sup = id;
        setBlueprintVisual(bp);
        setSuperVisual(bp, true);
        bonus += def.bonus;
        bonusEnergy += 5;
        landmark = { def, bp, isNew: addToCollection('supers', def.id) };
      } else {
        setBlueprintVisual(bp);
      }
    }
    refreshAround(changed, newKeys);
    // passende Nachbarn hüpfen kurz mit
    for (const k of matchedNeighbors) { const o = vis.cells.get(k); if (o) anims.push({ obj: o, t: -0.32, dur: 0.35, kind: 'bump' }); }
  }

  const gained = points + bonus;
  G.score += gained;
  // Rückmeldung: Ton, Vibration, Staub, Funkeln
  sfx('place', points);
  haptic(10);
  setTimeout(() => fx.puff(center.x, LAND_H, center.z, '#ffffff', 16), 300);
  if (points > 0) setTimeout(() => fx.sparkle(center.x, LAND_H + 0.2, center.z, '#bdf4ff', 6 + points * 3), 320);
  if (gained > 0) setTimeout(() => floatText(center.x, center.z, `<span>+${gained}</span>${gi('star')}`), 280);
  texts.forEach((tx, i) => setTimeout(() => { floatText(center.x, center.z, tx.html, 'label'); sfx(tx.sfx); }, 520 + i * 380));
  if (texts.some((x) => x.sfx === 'perfect')) setTimeout(() => fx.ring(center.x, LAND_H + 0.05, center.z, '#bdf4ff', 2.2), 330);
  if (landmark) celebrateLandmark(landmark);

  if (G.mode === 'score') {
    const divisor = 2 + Math.floor(G.placed / 50);
    const gain = Math.floor(points / divisor) + bonusEnergy;
    G.energy += gain - 1;
    if (gain > 0) setTimeout(() => floatText(center.x, center.z, `<span>+${gain}</span>${gi('energy')}`, 'energy'), 420);
  }
  G.placed++;
  G.queue.shift();
  let reward = null;
  if (G.score >= G.nextReward) {
    G.rewardStep++;
    G.nextReward += REWARD_FIRST + 25 * G.rewardStep;
    reward = grantUnique();
    if (G.mode === 'score') G.energy += 3;
  }
  while (G.queue.length < 3) G.queue.push(genPiece());
  G.rot = 0;
  ghostLocked = false; lockHex = null;
  if (lastPointerType !== 'mouse' && lastPointerType !== 'key' && lastPointerType !== 'pad') ghostHex = null;
  refreshFrontier();
  rebuildGhost();
  updateHUD({ swap: true });
  tutorial.event('place');
  if (G.mode === 'score' && G.energy <= 0) gameOver();
  else {
    save();
    if (reward) {
      setTimeout(() => showRewardCard(reward), landmark ? 2200 : 600);
      // Auto-Bau: auf die Belohnungskarte warten, statt das neue Feld schon vorher zu setzen
      if (auto.on) auto.wait = Math.max(auto.wait, landmark ? 2.5 : 0.9);
    }
  }
}

function celebrateLandmark({ def, bp, isNew }) {
  const cc = centroid(bp.cells);
  if (auto.on) auto.wait = 1.6; // Auto-Bau: kurz innehalten und feiern
  hitstop = 0.07;
  shake(0.55);
  gfx.flashAt(cc.x, 2.2, cc.z, 40);
  fx.burst(cc.x, 1.2, cc.z);
  fx.ring(cc.x, LAND_H + 0.05, cc.z, '#fde68a', 4.5, 0.9);
  setTimeout(() => fx.ring(cc.x, LAND_H + 0.05, cc.z, '#ffffff', 3, 0.7), 140);
  fx.confetti(cc.x, cc.z);
  sfx('landmark');
  haptic([30, 50, 60]);
  const sub = t('landmarkSub', { p: def.bonus, e: 5 }).split(' · ');
  banner(`<img src="${thumbs.get('super', def.id).url}" alt=""><div><b>${t('landmarkDone', { n: nm(T, 'super', def.id) })}</b><small>${G.mode === 'score' ? sub.join(' · ') : sub[0]}${isNew ? ' · ' + t('rwNew') : ''}</small></div>`);
}

function rotatePiece(dir = 1) {
  if (!G || G.over) return;
  autoYield();
  G.rot = (G.rot + dir + 6) % 6;
  rebuildGhost();
  updateHUD({ spin: true });
  sfx('rotate');
  haptic(4);
  tutorial.event('rotate');
}

// ---------------- Einzigartige Felder (Belohnungen) ----------------
function grantUnique() {
  const all = T.uniques || [];
  if (!all.length) return null;
  const fresh = all.filter((u) => !G.uniquesGot.includes(u.id));
  const pool = fresh.length ? fresh : all;
  const u = pool[rint(pool.length)];
  G.uniquesGot.push(u.id);
  G.queue.unshift({ kind: 'unique', uniqueId: u.id, cells: [[0, 0, 'unique']] });
  u._new = addToCollection('uniques', u.id);
  return u;
}

let card3d = null;
function showRewardCard(u) {
  $('rwName').textContent = nm(T, 'unique', u.id);
  $('rwMult').innerHTML = `${gi('star')}×${u.mult}`;
  $('rwLikes').innerHTML = tchip(u.likes);
  $('rwRarity').textContent = t(u.mult >= 3 ? 'rarity3' : 'rarity2');
  $('rwRarity').className = 'rarity ' + (u.mult >= 3 ? 'r3' : 'r2');
  $('rwNew').classList.toggle('hidden', !u._new);
  $('rwDesc').innerHTML = t('rwDesc', { t: tchip(u.likes), n: u.mult });
  openOverlay('reward');
  const cv = $('rwCanvas');
  if (!card3d) {
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#eef3ff', '#8796b8', 1.1));
    const dl = new THREE.DirectionalLight('#fff1dc', 2.8);
    dl.position.set(3, 6, 4);
    const rl = new THREE.DirectionalLight('#c4b5fd', 1.6);
    rl.position.set(-4, 2, -4);
    sc.add(dl, rl);
    const pm = new THREE.PMREMGenerator(r);
    sc.environment = skyEnvironment(pm, T.sky);
    pm.dispose();
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    cam.position.set(1.95, 2.05, 2.35);
    cam.lookAt(0, 0.3, 0);
    card3d = { r, sc, cam, obj: null };
  }
  if (card3d.obj) { card3d.sc.remove(card3d.obj); disposeObj(card3d.obj); }
  const obj = uniqueModel(u.id);
  obj.position.set(0, 0, 0);
  card3d.sc.add(obj);
  card3d.obj = obj;
  const w = cv.clientWidth || 260, h = cv.clientHeight || 220;
  card3d.r.setSize(w, h, false);
  card3d.cam.aspect = w / h;
  card3d.cam.updateProjectionMatrix();
  const el = $('rwCard'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  sfx('reward');
  haptic([15, 30, 15, 30, 40]);
  setTimeout(() => $('rwClaim').focus({ preventScroll: true }), 50);
}
function closeReward() { closeOverlay('reward'); sfx('ui'); }

// ---------------- Vorschau ("Geist") ----------------
let ghostRainbowMats = [];
let ghostSet = new Set();
const edgeOkGeo = chamferBoxGeometry(0.2).scale(0.66, 0.07, 0.11);
const edgeBadGeo = (() => {
  const a = chamferBoxGeometry(0.2).scale(0.32, 0.07, 0.08);
  const g1 = a.clone().rotateY(Math.PI / 4), g2 = a.clone().rotateY(-Math.PI / 4);
  const pos = new Float32Array([...g1.attributes.position.array, ...g2.attributes.position.array]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
})();
const edgeOkMat = new THREE.MeshBasicMaterial({ color: '#34f08a', toneMapped: false });
const edgeBadMat = new THREE.MeshBasicMaterial({ color: '#ff4d6a', toneMapped: false });
const ghostRingGeo = hexRing(0.9, 1.02);
const ghostRingOk = new THREE.MeshBasicMaterial({ color: '#c9f6ff', transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
const ghostRingBad = new THREE.MeshBasicMaterial({ color: '#ff5d73', transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
const ghostRingLocked = new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false });
function applyColorblind() {
  const cb = settings.colorblind === 'on';
  edgeOkMat.color.set(cb ? '#38bdf8' : '#34f08a');
  edgeBadMat.color.set(cb ? '#fb923c' : '#ff4d6a');
  ghostRingBad.color.set(cb ? '#fb923c' : '#ff5d73');
}

function rebuildGhost() {
  gfx.shadowsDirty();
  if (vis.ghost) {
    scene.remove(vis.ghost);
    vis.ghost.traverse((o) => { if (o.material && o.userData.ownMat) o.material.dispose(); if (o.geometry && o.userData.ownGeo) o.geometry.dispose(); });
    vis.ghost = null;
  }
  ghostRainbowMats = [];
  ghostSet = new Set();
  const touchGhost = !!(ghostHex && (lastPointerType !== 'mouse' || ghostLocked) && G && !G.over);
  $('btnPlace').classList.toggle('hidden', !touchGhost);
  $('btnCancel').classList.toggle('hidden', !touchGhost);
  refreshHints();
  if (!G || G.over || !ghostHex) return;
  tutorial.event('ghost');
  const piece = G.queue[0];
  const res = validate(piece, ghostHex[0], ghostHex[1], G.rot);
  $('btnPlace').disabled = !res.ok;
  const g = new THREE.Group();
  ghostCenter = hexToWorld(ghostHex[0], ghostHex[1]);
  for (const c of res.cells) {
    ghostSet.add(key(c.q, c.r));
    const w = hexToWorld(c.q, c.r);
    const x = w.x - ghostCenter.x, z = w.z - ghostCenter.z;
    const sides = piece.kind === 'blueprint' ? specSides('slot') : specSides(c.spec);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide, roughness: 0.5, emissive: res.ok ? '#3b4a80' : '#aa1030', emissiveIntensity: res.ok ? 0.25 : 0.7 });
    const mesh = new THREE.Mesh(baseGeometry(sides), mat);
    mesh.userData.ownMat = true;
    mesh.position.set(x, 0, z);
    mesh.castShadow = true;
    g.add(mesh);
    if (c.spec === 'rainbow') ghostRainbowMats.push(mat);
    const ring = new THREE.Mesh(ghostRingGeo, !res.ok ? ghostRingBad : ghostLocked && lastPointerType === 'mouse' ? ghostRingLocked : ghostRingOk);
    ring.position.set(x, LAND_H + 0.03, z);
    g.add(ring);
    let spMat = null;
    if (piece.kind === 'blueprint') spMat = slotSprite(c.spec);
    else if (c.spec === 'unique') spMat = uniqueSpriteMat(piece.uniqueId);
    if (spMat) {
      const sp = new THREE.Sprite(spMat);
      sp.scale.set(0.6, 0.6, 1);
      sp.position.set(x, LAND_H + 0.55, z);
      g.add(sp);
    }
  }
  // Markierungen an jeder Kante zum bestehenden Land: Strich = passt, Kreuz = passt nicht
  if (res.ok) {
    for (const e of res.edges) {
      const w = hexToWorld(e.q, e.r);
      const x = w.x - ghostCenter.x, z = w.z - ghostCenter.z;
      const o = hexToWorld(DIRS[e.d][0], DIRS[e.d][1]);
      const bar = new THREE.Mesh(e.match ? edgeOkGeo : edgeBadGeo, e.match ? edgeOkMat : edgeBadMat);
      bar.position.set(x + o.x * 0.47, LAND_H + 0.07, z + o.z * 0.47);
      bar.rotation.y = -(edgeAngle(e.d) + Math.PI / 2);
      g.add(bar);
    }
  }
  scene.add(g);
  vis.ghost = g;
}
const uniqueSprites = {};
function uniqueSpriteMat(id) {
  if (!uniqueSprites[id]) {
    const tex = new THREE.CanvasTexture(thumbCanvas(id));
    tex.colorSpace = THREE.SRGBColorSpace;
    uniqueSprites[id] = new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false });
  }
  return uniqueSprites[id];
}

// ---------------- Beste Drehung und beste Plätze ----------------
// Vorhersage der Punkte für ein Teil an (q, r) in Drehung rot – ohne den Spielstand zu ändern.
// Rückgabe: { pts, rank } oder null, wenn das Teil dort nicht passt
function scorePlacement(piece, q, r, rot) {
  const res = validate(piece, q, r, rot);
  if (!res.ok) return null;
  if (piece.kind === 'blueprint') {
    // Baupläne bringen erst später Punkte: Plätze mit passenden Nachbarn bevorzugen
    const own = new Set(res.cells.map((c) => key(c.q, c.r)));
    let fit = 0, touch = 0;
    for (const c of res.cells) for (let d = 0; d < 6; d++) {
      const nk = key(c.q + DIRS[d][0], c.r + DIRS[d][1]);
      if (own.has(nk)) continue;
      const nb = G.cells.get(nk);
      if (!nb || nb.type == null) continue;
      touch++;
      if (sideOf(nb, (d + 3) % 6) === c.spec) fit++;
    }
    return { pts: 0, rank: fit + touch * 0.1, ext: touch };
  }
  const specs = res.cells.map((c) => (c.spec === 'rainbow' ? resolveRainbow(c) : c.spec));
  const newKeys = new Set(res.cells.map((c) => key(c.q, c.r)));
  const affected = new Set(newKeys);
  for (const c of res.cells) for (const [nq, nr] of neighbors(c.q, c.r)) if (G.cells.get(key(nq, nr))?.type) affected.add(key(nq, nr));
  const before = new Map();
  for (const k of affected) { const cell = G.cells.get(k); before.set(k, cell && cell.type != null ? levelOf(cell) : 0); }
  // vorübergehend einsetzen
  const saved = [];
  const bpTouched = new Set();
  res.cells.forEach((c, i) => {
    const k = key(c.q, c.r), ex = G.cells.get(k), spec = specs[i];
    saved.push([k, ex]);
    const cell = { q: c.q, r: c.r, seed: 0 };
    if (Array.isArray(spec)) { cell.type = 'split'; cell.sides = spec; } else cell.type = spec;
    if (piece.kind === 'unique') cell.uid = piece.uniqueId;
    if (ex && ex.slot) bpTouched.add(ex.slot.bp);
    G.cells.set(k, cell);
  });
  let pts = 0, external = 0, miss = 0, extra = 0;
  try {
    for (const c of res.cells) {
      const cell = G.cells.get(key(c.q, c.r));
      for (let d = 0; d < 6; d++) {
        const nk = key(c.q + DIRS[d][0], c.r + DIRS[d][1]);
        if (newKeys.has(nk)) continue;
        const nb = G.cells.get(nk);
        if (!nb || nb.type == null) continue;
        external++;
        const p = edgePoints(sideOf(cell, d), cell, sideOf(nb, (d + 3) % 6), nb);
        pts += p;
        if (!p) miss++;
      }
    }
    if (external >= 2 && miss === 0) pts += PERFECT_BONUS;
    for (const k of affected) {
      const cell = G.cells.get(k);
      if (!cell || cell.core) continue;
      if (levelOf(cell) === 6 && (before.get(k) ?? 0) < 6) pts += CORE_BONUS;
    }
    for (const id of bpTouched) {
      const bp = G.blueprints[id];
      if (bp && bp.cells.every(([bq, br]) => G.cells.get(key(bq, br))?.type != null)) pts += T.supers.find((x) => x.id === bp.superId)?.bonus || 0;
      else extra += 0.5; // Bauplan-Feld füllen ist auch ohne Punkte ein guter Zug
    }
  } finally {
    for (const [k, ex] of saved) { if (ex) G.cells.set(k, ex); else G.cells.delete(k); }
  }
  return { pts, rank: pts + extra, ext: external };
}

// Drehungen, die sich wirklich unterscheiden
function rotationsOf(piece) {
  if (piece.cells.length === 1 && !Array.isArray(piece.cells[0][2])) return [0];
  return [0, 1, 2, 3, 4, 5];
}
// beste Drehung an (q, r); bei Gleichstand die aktuelle bzw. die nächstgelegene
function bestRotation(piece, q, r, cur = 0) {
  let best = null;
  for (const rot of rotationsOf(piece)) {
    const sc = scorePlacement(piece, q, r, rot);
    if (!sc) continue;
    const step = Math.min((rot - cur + 6) % 6, (cur - rot + 6) % 6);
    if (!best || sc.rank > best.rank + 1e-9 || (Math.abs(sc.rank - best.rank) < 1e-9 && step < best.step)) best = { rot, step, ...sc };
  }
  if (best && rotationsOf(piece).length === 1) best.rot = cur;
  return best;
}

// Teil optimal drehen (Doppeltippen/Doppelklick auf die Vorschau, Taste T). Ohne Vorschau: zum besten Platz springen
function autoRotate() {
  if (!G || G.over) return;
  autoYield();
  const piece = G.queue[0];
  if (!ghostHex) {
    const h = bestSpots()[0];
    if (!h) { toast(t('noSpot')); return; }
    ghostHex = [h.q, h.r];
    G.rot = h.rot;
    if (lastPointerType === 'mouse') { ghostLocked = true; lockHex = [...ghostHex]; lockTime = 0; }
    rebuildGhost();
    updateHUD({ spin: true });
    sfx('hover');
    return;
  }
  const best = bestRotation(piece, ghostHex[0], ghostHex[1], G.rot);
  if (!best) {
    const res = validate(piece, ghostHex[0], ghostHex[1], G.rot);
    toast(res.reason || t('noFit'), 'err'); shakeGhost(); sfx('invalid'); haptic([18, 40, 18]);
    return;
  }
  const changed = best.rot !== G.rot;
  G.rot = best.rot;
  rebuildGhost();
  updateHUD({ spin: changed });
  sfx(changed ? 'rotate' : 'hover');
  haptic(changed ? [6, 30, 6] : 4);
  const c = hexToWorld(ghostHex[0], ghostHex[1]);
  fx.sparkle(c.x, LAND_H + 0.5, c.z, '#fde68a', changed ? 10 : 4, 0.6);
  floatText(c.x, c.z, `${gi('perfect')}<span>${changed ? t('bestRot', { n: best.pts }) : t('alreadyBest')}</span>`, 'label');
  tutorial.event('rotate');
}

// alle gültigen Plätze für das aktuelle Teil, bester zuerst (gecacht, bis sich das Land oder das Teil ändert)
// Rangfolge: Punkte, dann viele Nachbarn (kompaktes Land), dann nah an der Mitte
let spotCache = { key: '', list: [], all: [] }, spotGen = 0;
function rankedSpots() {
  if (!G || G.over || !G.queue[0]) return [];
  const piece = G.queue[0];
  const ck = spotGen + '|' + G.placed + '|' + G.cells.size + '|' + G.bpCounter + '|' + JSON.stringify(piece);
  if (spotCache.key === ck) return spotCache.all;
  const cand = new Set();
  for (const c of G.cells.values()) {
    if (c.type == null && piece.kind !== 'blueprint') cand.add(key(c.q, c.r));
    if (c.type == null) continue;
    for (const [nq, nr] of neighbors(c.q, c.r)) {
      const k = key(nq, nr);
      if (G.cells.has(k)) continue;
      cand.add(k);
      // mehrteilige Teile (Baupläne) dürfen auch eine Reihe weiter draußen ansetzen
      if (piece.cells.length > 1) for (const [mq, mr] of neighbors(nq, nr)) if (!G.cells.has(key(mq, mr))) cand.add(key(mq, mr));
    }
  }
  const all = [];
  for (const k of cand) {
    const [q, r] = parseKey(k);
    const b = bestRotation(piece, q, r, 0);
    if (b) all.push({ q, r, rot: b.rot, pts: b.pts, rank: b.rank, ext: b.ext || 0, d: (Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2 });
  }
  all.sort((a, b) => b.rank - a.rank || b.ext - a.ext || a.d - b.d);
  const top = all.length ? all[0].rank : 0;
  // Hervorhebung: nur wirklich gute Plätze, höchstens vier (bei Bauplänen nur der beste)
  const bp = piece.kind === 'blueprint';
  const list = all.filter((x) => x.rank > 0 && x.rank >= Math.max(bp ? 0 : 0.5, top * 0.75)).slice(0, bp ? 1 : 4);
  spotCache = { key: ck, list, all };
  return all;
}
function bestSpots() {
  if (!G || G.over || !G.queue[0]) return [];
  rankedSpots();
  return spotCache.list;
}

const hintRingGeo = hexRing(0.6, 0.86);
const hintRingMat = new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false });
const hintFillMat = new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false });
const hintLabelMats = {};
function hintLabel(n) {
  const k = String(n);
  if (!hintLabelMats[k]) {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 64;
    const ctx = cv.getContext('2d');
    const grd = ctx.createLinearGradient(0, 8, 0, 56);
    grd.addColorStop(0, '#ffe58a'); grd.addColorStop(1, '#f5b82e');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.roundRect(10, 8, 108, 48, 24); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
    ctx.fillStyle = '#5a3b00';
    ctx.font = '800 36px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(n > 0 ? '+' + n : '★', 64, 34);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    // feste Bildschirmgröße: auch weit herausgezoomt lesbar
    hintLabelMats[k] = new THREE.SpriteMaterial({ map: tex, depthWrite: false, depthTest: false, toneMapped: false, transparent: true, sizeAttenuation: false });
  }
  return hintLabelMats[k];
}
// Hervorhebung zeigen, solange noch keine Vorschau festgelegt ist
function hintsWanted() {
  if (!G || G.over || !settings.hints || auto.on) return false;
  if (!ghostHex) return true;
  return lastPointerType === 'mouse' && !ghostLocked;
}
let hintsKey = '', hintClock = 0;
function refreshHints() {
  const want = hintsWanted();
  const list = want ? bestSpots() : [];
  const k = want ? spotCache.key : '';
  if (k === hintsKey && (vis.hints != null) === want) return;
  hintsKey = k;
  if (vis.hints) { scene.remove(vis.hints); vis.hints = null; }
  if (!list.length) return;
  const g = new THREE.Group();
  const blueprint = G.queue[0]?.kind === 'blueprint';
  for (const h of list) {
    const cells = blueprint ? placedCells(G.queue[0], h.q, h.r, h.rot) : [{ q: h.q, r: h.r }];
    for (const c of cells) {
      const { x, z } = hexToWorld(c.q, c.r);
      const y = G.cells.has(key(c.q, c.r)) ? 0.08 : 0.025;
      const fill = new THREE.Mesh(frontierFillGeo, hintFillMat);
      fill.position.set(x, y, z);
      const ring = new THREE.Mesh(hintRingGeo, hintRingMat);
      ring.position.set(x, y + 0.005, z);
      fill.renderOrder = ring.renderOrder = 2;
      g.add(fill, ring);
    }
    if (!blueprint) {
      const { x, z } = hexToWorld(h.q, h.r);
      const sp = new THREE.Sprite(hintLabel(h.pts));
      sp.scale.set(0.066, 0.033, 1);
      sp.position.set(x, 0.6, z);
      sp.userData.y = 0.6;
      sp.renderOrder = 3;
      g.add(sp);
    }
  }
  scene.add(g);
  vis.hints = g;
}
const hintAt = (q, r) => (hintsWanted() ? bestSpots().find((h) => h.q === q && h.r === r) : null);

// Welche Bauplan-Felder kann das aktuelle Teil füllen?
function slotFits(need) {
  const piece = G?.queue[0];
  if (!piece || piece.kind === 'blueprint' || piece.kind === 'unique') return false;
  return piece.cells.some(([, , spec]) => spec === 'rainbow' || spec === need || (Array.isArray(spec) && spec.includes(need)));
}
const openSlotFits = () => !!G && [...G.cells.values()].some((c) => c.type == null && c.slot && slotFits(c.slot.need));

let shakeT = 0;
let ghostCenter = { x: 0, z: 0 };
let twistVis = 0; // sichtbare Zwischendrehung beim Wischen mit einem Finger
function shakeGhost() { shakeT = 0.35; }

// ---------------- Animationen ----------------
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
// gedämpfte Feder: 0 -> 1 mit Überschwingen
const spring = (x, k = 9, w = 18) => 1 - Math.exp(-k * x) * Math.cos(w * x);

function updateAnims(dt) {
  anims = anims.filter((a) => {
    a.t += dt;
    if (a.t < 0) return true;
    const p = Math.min(1, a.t / a.dur);
    if (a.kind === 'drop') {
      // Fallen (gestreckt), Aufsetzen (gestaucht), Nachfedern
      const fall = 0.38;
      if (p < fall) {
        const u = p / fall;
        a.obj.position.y = (1 - u * u) * 1.5;
        a.obj.scale.set(0.94, 1.08, 0.94);
      } else {
        a.obj.position.y = 0;
        const u = (p - fall) / (1 - fall);
        const s = spring(u * 0.6, 7, 16);
        const sq = 1 - (1 - s) * 0.9;
        a.obj.scale.set(1 + (1 - sq) * 0.35, sq < 1 ? 0.82 + 0.18 * sq : 1 + (sq - 1) * 0.6, 1 + (1 - sq) * 0.35);
        if (p >= 1) a.obj.scale.set(1, 1, 1);
      }
    } else if (a.kind === 'pop') {
      const s = Math.max(0.01, easeOutBack(p));
      a.obj.scale.set(s, s, s);
    } else if (a.kind === 'bump') {
      a.obj.position.y = Math.sin(p * Math.PI) * 0.1;
      if (p >= 1) a.obj.position.y = 0;
    }
    return p < 1;
  });
}

// ---------------- Rückmeldungen ----------------
function floatText(x, z, html, cls = '') {
  const v = new THREE.Vector3(x, 1, z).project(camera);
  const el = document.createElement('div');
  el.className = 'float ' + cls;
  el.innerHTML = html;
  el.style.left = ((v.x + 1) / 2) * window.innerWidth + 'px';
  el.style.top = ((1 - v.y) / 2) * window.innerHeight + (cls === 'energy' ? 30 : cls === 'label' ? -36 : 0) + 'px';
  $('floats').appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

let toastTimer = 0;
function toast(msg, kind = '') {
  const el = $('toast');
  el.innerHTML = (kind === 'err' ? ic('info') : '') + `<span>${msg}</span>`;
  el.className = 'toast show ' + kind;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2000);
}

function banner(html) {
  const el = $('banner');
  el.innerHTML = html;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

const tchip = (type, label = true) => `<span class="tchip"><span class="hexbg" style="--c:${T.terrains[type].ui}">${ti(type)}</span>${label ? nm(T, 'terrain', type) : ''}</span>`;

function pieceLabel(piece) {
  if (!piece) return '';
  if (piece.kind === 'blueprint') {
    const counts = {};
    piece.cells.forEach((c) => { counts[c[2]] = (counts[c[2]] || 0) + 1; });
    return `${gi('blueprint')}<span>${t('pieceBlueprint', { n: nm(T, 'super', piece.superId) })}</span>` + Object.entries(counts).map(([k, n]) => `<span>${n}×</span>${tchip(k, false)}`).join('');
  }
  if (piece.kind === 'unique') {
    const u = uniqueById(piece.uniqueId);
    return `${gi('perfect')}<span>${nm(T, 'unique', u.id)}</span><span class="mult">${gi('star', 'tiny')}×${u.mult}</span>${tchip(u.likes, false)}`;
  }
  if (piece.kind === 'rainbow') return `${gi('joker')}<span>${t('pieceJoker')}</span>`;
  const tp = piece.cells[0][2];
  if (Array.isArray(tp)) {
    const n = {};
    tp.forEach((x) => { n[x] = (n[x] || 0) + 1; });
    return Object.entries(n).map(([x, k]) => `${tchip(x)}<span class="muted">${k === 3 ? t('half') : k + '/6'}</span>`).join('');
  }
  return tchip(tp);
}

// ---------------- HUD ----------------
const hud = { shownScore: 0, energyMax: START_ENERGY, numAnim: 0, lastEnergy: null };
function bestKey() { return 'hexwelt-best-' + G.themeId; }
function animateScore(to) {
  const el = $('score');
  const from = hud.shownScore;
  if (from === to) { el.textContent = to; return; }
  cancelAnimationFrame(hud.numAnim);
  const t0 = performance.now(), dur = Math.min(900, 300 + Math.abs(to - from) * 25);
  const step = (now) => {
    const u = Math.min(1, (now - t0) / dur);
    const v = Math.round(from + (to - from) * (1 - Math.pow(1 - u, 3)));
    el.textContent = v;
    hud.shownScore = v;
    if (u < 1) hud.numAnim = requestAnimationFrame(step);
  };
  hud.numAnim = requestAnimationFrame(step);
  if (to > from) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
}
function updateHUD(o = {}) {
  if (!G) return;
  animateScore(G.score);
  const prevGoal = G.rewardStep === 0 ? 0 : G.nextReward - (REWARD_FIRST + 25 * G.rewardStep);
  $('rewardProg').textContent = `${G.score}/${G.nextReward}`;
  $('rewardBar').style.transform = `scaleX(${Math.max(0, Math.min(1, (G.score - prevGoal) / (G.nextReward - prevGoal)))})`;
  $('themeName').textContent = nm(T, 'theme');
  $('modeLabel').textContent = G.mode === 'score' ? t('highscore') : t('sandbox');
  // Energie: Balken mit nachlaufendem Geisterbalken und Aufblitzen
  const eb = $('energyBox');
  eb.classList.toggle('hidden', G.mode !== 'score');
  if (G.mode === 'score') {
    hud.energyMax = Math.max(START_ENERGY, G.energy);
    const f = Math.max(0, G.energy) / hud.energyMax;
    $('energy').textContent = G.energy;
    $('energyFill').style.transform = `scaleX(${f})`;
    $('energyGhost').style.transform = `scaleX(${f})`;
    eb.classList.toggle('low', G.energy <= 5);
    if (hud.lastEnergy != null && G.energy > hud.lastEnergy) { eb.classList.remove('flash'); void eb.offsetWidth; eb.classList.add('flash'); setTimeout(() => eb.classList.remove('flash'), 500); }
    hud.lastEnergy = G.energy;
  }
  const best = Number(store.get(bestKey()) || 0);
  $('bestBox').classList.toggle('hidden', G.mode !== 'score');
  $('best').textContent = Math.max(best, G.mode === 'score' ? G.score : 0);
  drawPiece($('cur'), G.queue[0], G.rot, T, { thumb: thumbCanvas });
  drawPiece($('next1'), G.queue[1], 0, T, { thumb: thumbCanvas });
  drawPiece($('next2'), G.queue[2], 0, T, { thumb: thumbCanvas });
  const cw = $('curWrap');
  if (o.spin || o.swap) { cw.classList.remove('spin', 'swap'); void cw.offsetWidth; cw.classList.add(o.spin ? 'spin' : 'swap'); }
  $('curLabel').innerHTML = pieceLabel(G.queue[0]) + (openSlotFits() ? `<span class="fitslot">${gi('blueprint')}${t('fitsSlot')}</span>` : '');
  $('btnUndo').classList.toggle('hidden', G.mode !== 'sandbox');
  $('btnUndo').disabled = !G.history.length;
  updateAutoUI();
}

function gameOver() {
  G.over = true;
  if (auto.on) setAuto(false, true);
  updateAutoUI();
  const best = Number(store.get(bestKey()) || 0);
  const isNew = G.score > best;
  if (isNew) store.set(bestKey(), String(G.score));
  store.del(saveKey('score', G.themeId));
  $('goBest').textContent = Math.max(best, G.score);
  $('goNew').classList.toggle('hidden', !isNew);
  $('goPlaced').textContent = G.placed;
  $('goLand').textContent = Object.values(G.blueprints).filter((b) => b.done).length;
  rebuildGhost();
  setTimeout(() => {
    openOverlay('gameover');
    sfx('gameover');
    const el = $('goScore'), to = G.score, t0 = performance.now();
    const step = (now) => { const u = Math.min(1, (now - t0) / 900); el.textContent = Math.round(to * (1 - Math.pow(1 - u, 3))); if (u < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    if (isNew) { const c = rig.target; fx.burst(c.x, 1, c.z); fx.confetti(c.x, c.z, 90); }
    $('goAgain').focus({ preventScroll: true });
  }, 700);
}

// ---------------- Auto-Bau ----------------
// Das Spiel setzt selbst: Vorschau zeigt kurz den gewählten Platz in bester Drehung, dann wird gesetzt.
// Pause jederzeit (Knopf, Taste P, Controller Back) – jede eigene Eingabe übernimmt ebenfalls wieder.
const AUTO_SPEEDS = [1, 2, 4, 8, 16];
const auto = { on: false, speed: AUTO_SPEEDS.includes(Number(store.get('hexwelt-auto-speed'))) ? Number(store.get('hexwelt-auto-speed')) : 1, t: 0, target: null, wait: 0, claim: 0 };
let autoPlacing = false;
function setAuto(on, quiet = false) {
  if (on && (!G || G.over)) return;
  if (auto.on === on) return;
  auto.on = on;
  auto.t = 0.15; auto.target = null; auto.wait = 0; auto.claim = 0;
  document.body.classList.toggle('auto-on', on);
  if (on) { ghostLocked = false; lockHex = null; }
  updateAutoUI();
  rebuildGhost();
  if (!quiet) { sfx('ui'); haptic(8); toast(t(on ? 'autoOn' : 'autoOff')); }
}
function updateAutoUI() {
  const b = $('btnAuto');
  b.setAttribute('aria-pressed', String(auto.on));
  b.querySelector('use').setAttribute('href', auto.on ? '#i-pause' : '#i-autoBuild');
  const sp = b.querySelector('span');
  sp.dataset.t = auto.on ? 'autoPause' : 'auto';
  sp.textContent = t(sp.dataset.t);
  b.dataset.tTitle = auto.on ? 'autoPauseTitle' : 'autoTitle';
  b.title = t(b.dataset.tTitle); b.setAttribute('aria-label', b.title);
  b.disabled = !G || G.over;
  const s = $('btnAutoSpeed');
  s.classList.toggle('hidden', !auto.on);
  s.querySelector('b').textContent = auto.speed + '×';
}
function cycleAutoSpeed() {
  auto.speed = AUTO_SPEEDS[(AUTO_SPEEDS.indexOf(auto.speed) + 1) % AUTO_SPEEDS.length];
  store.set('hexwelt-auto-speed', String(auto.speed));
  // schneller geschaltet: nicht erst die alte, lange Wartezeit absitzen
  auto.t = Math.min(auto.t, 0.3);
  updateAutoUI();
  sfx('ui'); haptic(4);
}
// eigene Eingabe während des Auto-Baus: Spieler übernimmt
function autoYield() { if (auto.on && !autoPlacing) setAuto(false); }
const _autoP = new THREE.Vector3();
// Kamera nachführen, wenn der gewählte Platz aus dem Bild läuft
function autoFollow(q, r) {
  const p = hexToWorld(q, r);
  _autoP.set(p.x, LAND_H, p.z).project(camera);
  if (_autoP.z < 1 && Math.abs(_autoP.x) < 0.72 && _autoP.y > -0.62 && _autoP.y < 0.5) return;
  rig.tTarget.x += (p.x - rig.tTarget.x) * 0.6;
  rig.tTarget.z += (p.z - rig.tTarget.z) * 0.6;
}
function autoTick(dt) {
  if (!auto.on) return;
  if (!G || G.over || !$('menu').classList.contains('hidden')) { setAuto(false, true); return; }
  if (!$('reward').classList.contains('hidden')) {
    // einzigartiges Feld: kurz zeigen, dann selbst einsammeln
    if ((auto.claim += dt) > (0.5 + 1.8) / auto.speed) { auto.claim = 0; closeReward(); auto.t = Math.max(auto.t, 0.3); }
    return;
  }
  auto.claim = 0;
  if (anyOverlay()) return;
  if (auto.wait > 0) { auto.wait -= dt * auto.speed; return; }
  if ((auto.t -= dt * auto.speed) > 0) return;
  if (!auto.target) {
    // zielen: Vorschau an den besten Platz in bester Drehung
    const s = rankedSpots()[0];
    if (!s) { setAuto(false, true); toast(t('autoStuck'), 'err'); return; }
    auto.target = s;
    ghostHex = [s.q, s.r];
    const spin = G.rot !== s.rot;
    G.rot = s.rot;
    rebuildGhost();
    updateHUD({ spin });
    sfx('hover');
    autoFollow(s.q, s.r);
    auto.t = 0.7;
    if (auto.speed < 8) return;
  }
  {
    // setzen (ab 8× im selben Bild wie das Zielen, damit es auch bei wenigen Bildern pro Sekunde schnell geht)
    const s = auto.target;
    auto.target = null;
    ghostHex = [s.q, s.r];
    G.rot = s.rot;
    autoPlacing = true;
    try { tryPlace(); } finally { autoPlacing = false; }
    if (G && !G.over && ghostHex == null) rebuildGhost();
    auto.t = 0.6;
  }
}

// ---------------- Overlays ----------------
function openOverlay(id) {
  $(id).classList.remove('hidden');
  document.body.classList.add('modal');
}
function closeOverlay(id) {
  $(id).classList.add('hidden');
  if (!document.querySelector('.overlay:not(.hidden)')) document.body.classList.remove('modal');
}
const anyOverlay = () => document.querySelector('.overlay:not(.hidden)');

function confirmDialog(title, text, yes, no) {
  return new Promise((res) => {
    $('cfTitle').textContent = title;
    $('cfText').textContent = text;
    $('cfYes').textContent = yes;
    $('cfNo').textContent = no;
    openOverlay('confirm');
    const done = (v) => { closeOverlay('confirm'); $('cfYes').onclick = $('cfNo').onclick = null; res(v); };
    $('cfYes').onclick = () => done(true);
    $('cfNo').onclick = () => done(false);
    $('cfNo').focus({ preventScroll: true });
  });
}

// ---------------- Spiel starten / fortsetzen ----------------
function startNew(gmode, theme = menu.theme || pickRandomTheme()) {
  menu.theme = theme;
  store.set('hexwelt-lastland', theme.id);
  newGame(gmode, theme);
  menu.close();
  closeOverlay('gameover');
  toast(t('newLandToast', { n: nm(T, 'theme') }));
  sfx('start');
  tutorial.maybeStart();
}
// Spielstand aus einer früheren Version des Landes: Kennungen auf die neuen umstellen
function upgradeLegacy() {
  const th = THEMES.find((x) => x.legacy?.id === G.themeId);
  if (!th) return;
  const L = th.legacy, sup = (id) => L.supers?.[id] || id, uni = (id) => L.uniques?.[id] || id;
  G.themeId = th.id;
  for (const bp of Object.values(G.blueprints)) bp.superId = sup(bp.superId);
  for (const p of G.queue) {
    if (p.kind === 'blueprint') p.superId = sup(p.superId);
    if (p.kind === 'unique') p.uniqueId = uni(p.uniqueId);
  }
  for (const c of G.cells.values()) if (c.uid) c.uid = uni(c.uid);
  G.uniquesGot = (G.uniquesGot || []).map(uni);
  G.history = [];
}
// Sammlung und Bestwert eines alten Landes einmalig übernehmen
function upgradeLegacyStore() {
  for (const th of THEMES) {
    const L = th.legacy;
    if (!L) continue;
    const oldColl = store.get('hexwelt-coll-' + L.id);
    if (oldColl && !store.get('hexwelt-coll-' + th.id)) {
      try {
        const c = JSON.parse(oldColl);
        const map = (arr, m) => [...new Set((arr || []).map((id) => m?.[id] || id))];
        store.set('hexwelt-coll-' + th.id, JSON.stringify({ ...c, supers: map(c.supers, L.supers), uniques: map(c.uniques, L.uniques) }));
      } catch { /* kaputte Daten ignorieren */ }
    }
    const oldBest = store.get('hexwelt-best-' + L.id);
    if (oldBest && !store.get('hexwelt-best-' + th.id)) store.set('hexwelt-best-' + th.id, oldBest);
  }
}

// Alte Spielstände: Baupläne, die es im Land nicht mehr gibt, sauber entfernen
function migrateSave() {
  const known = (id) => T.supers.some((s) => s.id === id);
  G.queue = G.queue.filter((p) => p.kind !== 'blueprint' || known(p.superId));
  while (G.queue.length < 3) G.queue.push(genPiece());
  for (const [id, bp] of Object.entries(G.blueprints)) {
    if (known(bp.superId)) continue;
    for (const [q, r] of bp.cells) {
      const k = key(q, r), c = G.cells.get(k);
      if (!c) continue;
      if (c.type == null) G.cells.delete(k);
      else { delete c.slot; delete c.sup; }
    }
    delete G.blueprints[id];
  }
}
// Laden: sofort eine Anzeige mit Fortschritt, dann die Welt in Häppchen aufbauen (große Länder brauchen
// auf Tablets sonst mehrere Sekunden, in denen sich scheinbar nichts tut)
let loading = false;
const busy = {
  show(text) { $('busyText').textContent = text; this.set(0); openOverlay('busy'); document.body.classList.add('is-loading'); },
  set(p) {
    $('busyBar').style.transform = `scaleX(${p})`;
    $('busyPct').textContent = Math.round(p * 100) + ' %';
    $('busy').querySelector('.progress').setAttribute('aria-valuenow', Math.round(p * 100));
  },
  hide() { closeOverlay('busy'); document.body.classList.remove('is-loading'); },
};
async function continueSaved(gmode, theme = menu.theme || T) {
  const s = store.get(saveKey(gmode, theme.id));
  if (!s || loading) return;
  store.set('hexwelt-lastland', theme.id);
  loading = true;
  if (auto.on) setAuto(false, true);
  busy.show(t('loadSave'));
  // erst die Anzeige zeichnen lassen, dann rechnen
  await nextFrame();
  await nextFrame();
  try {
    deserialize(s, false);
    upgradeLegacy();
    applyTheme(getTheme(G.themeId));
    migrateSave();
    ghostHex = null;
    hud.shownScore = G.score;
    hud.lastEnergy = null;
    updateHUD();
    menu.close();
    await rebuildAllAsync((p) => busy.set(p));
  } catch (e) {
    console.error(e);
    loading = false;
    busy.hide();
    toast(t('loadSaveFail'), 'err');
    const th = theme;
    menu.theme = th;
    newGame('sandbox', th, true);
    G = null;
    menu.open();
    return;
  }
  loading = false;
  perf.acc = perf.n = 0;
  busy.hide();
  sfx('start');
}
// Land im Menü wählen: ein laufendes Spiel ist schon gespeichert und wird nur beiseitegelegt;
// im Hintergrund erscheint das gewählte Land
function selectLand(id) {
  const th = THEMES.find((x) => x.id === id);
  if (!th || (menu.theme === th && T === th)) return;
  store.set('hexwelt-lastland', th.id);
  menu.theme = th;
  if (T === th && !G) return;
  if (auto.on) setAuto(false, true);
  closeOverlay('gameover');
  newGame('sandbox', th, true);
  G = null;
}
// Spielstände aus der Zeit vor der Land-Auswahl (ein Stand je Modus) dem richtigen Land zuordnen
function migrateSaves() {
  for (const m of ['sandbox', 'score']) {
    const old = store.get('hexwelt-save-' + m);
    if (!old) continue;
    let id = null;
    try { id = getTheme(JSON.parse(old).themeId).id; } catch { continue; }
    if (!store.get(saveKey(m, id)) && !store.set(saveKey(m, id), old)) continue;
    store.del('hexwelt-save-' + m);
  }
}
// Start: zuletzt gespieltes Land, sonst das Land mit einem Spielstand, sonst Zufall
function startLand() {
  const th = THEMES.find((x) => x.id === store.get('hexwelt-lastland'));
  if (th) return th;
  const mode = store.get('hexwelt-lastmode') || 'sandbox';
  return THEMES.find((x) => store.get(saveKey(mode, x.id))) || THEMES.find((x) => store.get(saveKey('sandbox', x.id)) || store.get(saveKey('score', x.id))) || pickRandomTheme();
}
function cancelGhost() { autoYield(); ghostHex = null; ghostLocked = false; lockHex = null; rebuildGhost(); }

// ---------------- Menü ----------------
const menu = createMenu({
  get G() { return G; }, get T() { return T; }, THEMES, pickRandomTheme, store, collection, thumbs: () => thumbs, applyTheme,
  startNew, continueSaved, selectLand, saveKey, confirmDialog, openOverlay, closeOverlay, toast, tchip,
  restartTutorial: () => tutorial.restart(),
  resetProgress() {
    let keys = [];
    try { keys = Object.keys(localStorage); } catch { /* blockiert */ }
    for (const k of keys) if (k.startsWith('hexwelt-') && k !== 'hexwelt-settings') store.del(k);
  },
});

$('btnMenu').onclick = () => { sfx('ui'); menu.open(); };
$('btnRotate').onclick = () => rotatePiece(1);
$('btnUndo').onclick = undo;
$('btnPlace').onclick = tryPlace;
$('btnAuto').onclick = () => setAuto(!auto.on);
$('btnAutoSpeed').onclick = cycleAutoSpeed;
$('btnCancel').onclick = () => { cancelGhost(); sfx('ui'); };
$('goAgain').onclick = () => startNew('score');
$('goMenu').onclick = () => { closeOverlay('gameover'); menu.open(); };
$('curWrap').onclick = () => rotatePiece(1);
$('rwClaim').onclick = closeReward;

// ---------------- Einführung (Schritt für Schritt) ----------------
const tutorial = (() => {
  let step = -1, timer = 0;
  const steps = [
    { id: 'ghost', icon: 'hand', text: () => (lastPointerType === 'mouse' ? t('tut1m') : lastPointerType === 'key' || lastPointerType === 'pad' ? t('tut1k') : t('tut1t')) },
    { id: 'rotate', icon: 'rotate', text: () => (lastPointerType === 'mouse' ? t('tut2m') : t('tut2t')) },
    { id: 'edges', icon: 'check', text: () => t('tut3'), button: true },
    { id: 'place', icon: 'check', text: () => (lastPointerType === 'mouse' ? t('tut4m') : t('tut4t')) },
    { id: 'done', icon: 'sparkles', text: () => t('tut5') },
  ];
  const el = $('coach');
  function render() {
    if (step < 0 || step >= steps.length) { el.classList.add('hidden'); document.body.classList.remove('coaching'); return; }
    const s = steps[step];
    el.innerHTML = `<span class="ci">${ic(s.icon)}</span><p>${s.text()}</p><div class="row"><span>${t('tutStep', { a: Math.min(step + 1, 4), b: 4 })}</span>`
      + (s.button ? `<button class="btn small primary" type="button" data-act="next">${t('tutNext')}</button>` : step < 4 ? `<button class="btn small secondary" type="button" data-act="skip">${t('tutSkip')}</button>` : '') + '</div>';
    el.classList.remove('hidden');
    document.body.classList.add('coaching');
    document.body.style.setProperty('--coach-h', el.offsetHeight + 'px');
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  }
  el.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'next') go(step + 1);
    if (act === 'skip') finish();
  });
  function go(n) {
    step = n;
    clearTimeout(timer);
    render();
    if (steps[step]?.id === 'done') timer = setTimeout(finish, 4500);
  }
  function finish() { step = -1; store.set('hexwelt-tut', 'done'); render(); }
  return {
    maybeStart() { if (store.get('hexwelt-tut') !== 'done') go(0); },
    restart() { store.del('hexwelt-tut'); menu.close(); if (!G) startNew('sandbox'); else go(0); },
    event(ev) {
      if (step < 0) return;
      const id = steps[step].id;
      if (ev === 'ghost' && id === 'ghost') go(1);
      else if (ev === 'rotate' && id === 'rotate') go(2);
      else if (ev === 'place' && (id === 'place' || id === 'edges' || id === 'rotate' || id === 'ghost')) go(4);
    },
    rerender: render,
  };
})();

// ---------------- Eingabe ----------------
// Touch:  Feld antippen = Vorschau · Vorschau antippen oder mit 2 Fingern drehen = Teil drehen ·
//         Vorschau ziehen = verschieben · Setzen-Knopf · sonst: 1 Finger verschieben, 2 Finger zoomen/drehen
// Maus:   Vorschau folgt der Maus · Klick = setzen · Ziehen = verschieben · Rechts ziehen = Kamera drehen ·
//         Rechtsklick / R = Teil drehen · Mausrad = Zoom · Q/E = Kamera drehen
// Tastatur: Pfeile = Vorschau bewegen · WASD = Karte · alles frei belegbar
// Controller: Stick = Vorschau · rechter Stick = Kamera · A setzen · B weg · LB/RB drehen · LT/RT Zoom
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAND_H);
const ndc = new THREE.Vector2();
let lastPointerType = IS_TOUCH ? 'touch' : 'mouse';

function groundAt(clientX, clientY) {
  const r = dom.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  return raycaster.ray.intersectPlane(groundPlane, p) ? p : null;
}
function groundAtT(clientX, clientY) {
  syncTCam();
  const r = dom.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, tcam);
  const p = new THREE.Vector3();
  return raycaster.ray.intersectPlane(groundPlane, p) ? p : null;
}
// verschiebt das Ziel so, dass der Weltpunkt anchor wieder unter (x, y) liegt
function keepUnder(anchor, x, y) {
  if (!anchor) return null;
  const g = groundAtT(x, y);
  if (!g) return null;
  const d = anchor.clone().sub(g).setY(0);
  rig.tTarget.add(d);
  return d;
}
let velT = 0;
function trackVel(delta, dAz) {
  const now = performance.now();
  const dt = Math.max(8, now - velT) / 1000;
  velT = now;
  if (delta) rig.vel.lerp(delta.clone().divideScalar(dt), 0.4);
  rig.azVel += ((dAz || 0) / dt - rig.azVel) * 0.4;
}
function hexAt(clientX, clientY) {
  const p = groundAt(clientX, clientY);
  return p ? worldToHex(p.x, p.z) : null;
}
const ghostPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(LAND_H + 0.3));
function onGhost(clientX, clientY) {
  if (!ghostHex) return false;
  const h = hexAt(clientX, clientY);
  if (h && ghostSet.has(key(h[0], h[1]))) return true;
  const r = dom.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const p = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(ghostPlane, p)) return false;
  const g = worldToHex(p.x, p.z);
  return ghostSet.has(key(g[0], g[1]));
}

const pointers = new Map();
let mode = null;      // 'tap' | 'orbitTap' | 'pan' (Maus) | 'orbit' | 'swipe' (Teil drehen) | 'gesture' (2 Finger) | 'idle'
let start = null;     // Startdaten der aktuellen Geste
let lastMove = 0;

function midAndSpan() {
  const [a, b] = [...pointers.values()];
  return { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x) };
}
function startGesture() {
  const m = midAndSpan();
  start = { ...m, dist: rig.tDist, prevAng: m.ang, twist: 0, total: 0, anchor: groundAtT(m.mx, m.my) };
  rig.vel.set(0, 0, 0); rig.azVel = 0;
  // zwei Finger: immer die Karte (verschieben, zoomen, drehen) – gedreht wird das Teil mit einem Finger
  mode = 'gesture';
}
const normAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));

window.addEventListener('pointerdown', unlockAudio, { once: false, capture: true });
window.addEventListener('keydown', unlockAudio, { capture: true });

window.addEventListener('pointerdown', () => document.documentElement.classList.remove('pad-nav'), true);
dom.addEventListener('pointerdown', (e) => {
  if (!G) return;
  try { dom.setPointerCapture(e.pointerId); } catch { /* egal */ }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (lastPointerType !== e.pointerType) { lastPointerType = e.pointerType; tutorial.rerender(); }
  rig.vel.set(0, 0, 0); rig.azVel = 0;
  if (pointers.size === 1) {
    const h = hexAt(e.clientX, e.clientY);
    start = { x: e.clientX, y: e.clientY, hex: h, ghost: ghostHex ? [...ghostHex] : null, onGhost: e.pointerType !== 'mouse' && onGhost(e.clientX, e.clientY) };
    mode = e.pointerType === 'mouse' && e.button === 2 ? 'orbitTap' : 'tap';
  } else if (pointers.size === 2) {
    startGesture();
  } else {
    mode = 'idle';
  }
});

dom.addEventListener('pointermove', (e) => {
  if (!G) return;
  const p = pointers.get(e.pointerId);
  if (!p) {
    // Maus ohne gedrückte Taste: Vorschau folgt
    if (e.pointerType === 'mouse' && !G.over && !anyOverlay()) {
      if (lastPointerType !== 'mouse') { lastPointerType = 'mouse'; tutorial.rerender(); }
      if (ghostLocked || auto.on) return;
      const h = hexAt(e.clientX, e.clientY);
      if (h && (!ghostHex || h[0] !== ghostHex[0] || h[1] !== ghostHex[1])) { ghostHex = h; rebuildGhost(); sfx('hover'); }
    }
    return;
  }
  const px = p.x, py = p.y;
  p.x = e.clientX; p.y = e.clientY;
  const now = performance.now();

  if ((mode === 'tap' || mode === 'orbitTap') && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
    if (mode === 'orbitTap') mode = 'orbit';
    else if (e.pointerType !== 'mouse') {
      // Touch: ein Finger wischt das Teil herum, die Karte bewegt sich nur mit zwei Fingern
      mode = ghostHex && G && !G.over ? 'swipe' : 'idle';
      start.twist = 0; start.sx = e.clientX;
    } else { mode = 'pan'; start.anchor = groundAtT(start.x, start.y); velT = now; }
  }
  if (mode === 'swipe') {
    // nach links/rechts wischen: das Teil dreht sichtbar mit und rastet in 60°-Schritten ein
    const STEP = Math.max(48, Math.min(90, innerWidth * 0.13));
    start.twist += ((e.clientX - start.sx) / STEP) * 1.0472;
    start.sx = e.clientX;
    while (Math.abs(start.twist) > 0.5236) { const sg = Math.sign(start.twist); rotatePiece(sg); start.twist -= sg * 1.0472; }
  } else if (mode === 'pan' && start.anchor) {
    const d = keepUnder(start.anchor, e.clientX, e.clientY);
    if (d) trackVel(d, 0);
  } else if (mode === 'orbit') {
    rig.tAz -= (e.clientX - px) * 0.008;
    rig.tPolar = clampPolar(rig.tPolar - (e.clientY - py) * 0.005);
  } else if (mode === 'gesture' && pointers.size === 2) {
    const m = midAndSpan();
    // Zoom und Drehung um den Punkt zwischen den Fingern
    rig.tDist = clampDist(start.dist * (start.d / Math.max(20, m.d)));
    const da = start.noRotate ? 0 : normAng(m.ang - start.prevAng);
    start.prevAng = m.ang;
    rig.tAz += da;
    const d = keepUnder(start.anchor, m.mx, m.my);
    trackVel(d, da);
  }
  lastMove = now;
});

function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (!G) return;
  // Schwung nur, wenn die Finger beim Loslassen noch in Bewegung waren
  const fresh = e.type === 'pointerup' && performance.now() - lastMove < 70;
  rig.azVel = Math.max(-5, Math.min(5, rig.azVel));
  if (pointers.size === 0) {
    if (e.type === 'pointerup' && mode === 'tap') handleTap(e);
    else if (e.type === 'pointerup' && mode === 'orbitTap') rotatePiece(1);
    if (!(fresh && mode === 'pan')) rig.vel.set(0, 0, 0);
    if (mode !== 'idle' && !(fresh && mode === 'gesture')) rig.azVel = 0;
    mode = null;
  } else {
    // ein Finger bleibt liegen: nichts springen lassen, Drehschwung darf auslaufen
    rig.vel.set(0, 0, 0);
    if (!(fresh && mode === 'gesture')) rig.azVel = 0;
    mode = 'idle';
  }
}
dom.addEventListener('pointerup', endPointer);
dom.addEventListener('pointercancel', endPointer);
dom.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'mouse' && ghostHex && !ghostLocked && !auto.on && pointers.size === 0) { ghostHex = null; rebuildGhost(); }
});
dom.addEventListener('contextmenu', (e) => e.preventDefault());
dom.addEventListener('wheel', (e) => {
  e.preventDefault();
  // zur Mausposition hin zoomen
  const a = groundAtT(e.clientX, e.clientY);
  rig.tDist = clampDist(rig.tDist * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0015));
  keepUnder(a, e.clientX, e.clientY);
}, { passive: false });

const DOUBLE_MS = 350;
// Vorschau an einen Platz setzen; auf einem hervorgehobenen Platz gleich in der besten Drehung
function showGhostAt(h, hint = hintAt(h[0], h[1])) {
  ghostHex = h;
  if (hint) G.rot = hint.rot;
  rebuildGhost();
  if (hint) updateHUD({ spin: true });
}
function handleTap(e) {
  if (G.over) return;
  autoYield();
  const h = hexAt(e.clientX, e.clientY);
  if (!h) return;
  // Zeitpunkt der Eingabe selbst (nicht der Verarbeitung) – Doppeltippen bleibt auch bei Rucklern erkennbar
  const now = e.timeStamp || performance.now();
  if (e.pointerType === 'mouse') {
    // wie am Handy: 1. Klick hält die Vorschau fest, Doppelklick dreht optimal, Klick auf die Vorschau setzt
    const onLocked = ghostLocked && ghostHex && onGhost(e.clientX, e.clientY);
    if (onLocked && now - lockTime < DOUBLE_MS) { lockTime = 0; autoRotate(); return; }
    if (onLocked) { tryPlace(); return; }
    const hint = hintAt(h[0], h[1]);
    ghostLocked = true; lockHex = h; lockTime = now;
    showGhostAt(h, hint);
    sfx('hover');
    return;
  }
  if (ghostHex && onGhost(e.clientX, e.clientY)) {
    // Doppeltippen auf die Vorschau: optimal drehen (einfaches Tippen dreht weiter)
    // (das erste Tippen hat schon weitergedreht – die beste Drehung wird von der Drehung davor aus gesucht)
    if (now - lastGhostTap < DOUBLE_MS) { lastGhostTap = 0; G.rot = rotBeforeTap; autoRotate(); return; }
    lastGhostTap = now;
    rotBeforeTap = G.rot;
    rotatePiece(1);
  } else { lastGhostTap = 0; showGhostAt(h); sfx('hover'); haptic(5); }
}

// iOS: Zoomen der ganzen Seite verhindern (sonst wird das HUD abgeschnitten)
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || e.target === dom) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - lastTouchEnd < 300 && e.target === dom) e.preventDefault(); lastTouchEnd = n; }, { passive: false });

// Vorschau in Bildschirmrichtung bewegen (Tastatur, Controller)
function moveGhost(sx, sy) {
  if (!G || G.over) return;
  autoYield();
  if (!ghostHex) {
    const c = rig.tTarget;
    ghostHex = worldToHex(c.x, c.z);
    // nächsten freien Randplatz nehmen
    if (G.cells.has(key(ghostHex[0], ghostHex[1]))) {
      let best = null, bd = 1e9;
      for (const cell of G.cells.values()) for (const [nq, nr] of neighbors(cell.q, cell.r)) {
        if (G.cells.has(key(nq, nr))) continue;
        const p = hexToWorld(nq, nr), d = (p.x - c.x) ** 2 + (p.z - c.z) ** 2;
        if (d < bd) { bd = d; best = [nq, nr]; }
      }
      if (best) ghostHex = best;
    }
  } else {
    // Bildschirm-Richtung in Welt-Richtung umrechnen
    const fx2 = -Math.sin(rig.az), fz = -Math.cos(rig.az), rx = Math.cos(rig.az), rz = -Math.sin(rig.az);
    const wx = rx * sx + fx2 * sy, wz = rz * sx + fz * sy;
    let bi = 0, bd = -1e9;
    DIRS.forEach(([dq, dr], i) => { const o = hexToWorld(dq, dr); const d = o.x * wx + o.z * wz; if (d > bd) { bd = d; bi = i; } });
    ghostHex = [ghostHex[0] + DIRS[bi][0], ghostHex[1] + DIRS[bi][1]];
  }
  rebuildGhost();
  sfx('hover');
  // Kamera folgt, wenn die Vorschau den Rand erreicht
  const p = hexToWorld(ghostHex[0], ghostHex[1]);
  const dx = p.x - rig.tTarget.x, dz = p.z - rig.tTarget.z;
  if (Math.hypot(dx, dz) > rig.tDist * 0.28) { rig.tTarget.x += dx * 0.5; rig.tTarget.z += dz * 0.5; }
}
function panCam(sx, sy, amount) {
  const fx2 = -Math.sin(rig.az), fz = -Math.cos(rig.az), rx = Math.cos(rig.az), rz = -Math.sin(rig.az);
  rig.tTarget.x += (rx * sx + fx2 * sy) * amount;
  rig.tTarget.z += (rz * sx + fz * sy) * amount;
}

window.addEventListener('keydown', (e) => {
  if (menu.capturingKey) return;
  if (anyOverlay()) {
    if (!$('reward').classList.contains('hidden')) { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { e.preventDefault(); closeReward(); } return; }
    if (!$('confirm').classList.contains('hidden')) { if (e.key === 'Escape') $('cfNo').click(); return; }
    if (!$('menu').classList.contains('hidden')) {
      if (keyMatches('menu', e) && G && !G.over) { e.preventDefault(); menu.close(); return; }
      if (e.key.startsWith('Arrow') && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); spatialFocus(e.key); }
    }
    return;
  }
  if (!G) return;
  const k = (a) => keyMatches(a, e);
  if ((e.ctrlKey || e.metaKey) && k('undo')) { e.preventDefault(); undo(); return; }
  if (k('auto')) setAuto(!auto.on);
  else if (k('autoRotate')) autoRotate();
  else if (k('rotate')) rotatePiece(e.shiftKey ? -1 : 1);
  else if (k('rotateBack')) rotatePiece(-1);
  else if (k('camLeft')) rig.tAz += Math.PI / 6;
  else if (k('camRight')) rig.tAz -= Math.PI / 6;
  else if (k('zoomIn')) rig.tDist = clampDist(rig.tDist * 0.85);
  else if (k('zoomOut')) rig.tDist = clampDist(rig.tDist / 0.85);
  else if (k('menu')) { menu.open(); }
  else if (k('place')) { e.preventDefault(); tryPlace(); }
  else if (k('cancel')) cancelGhost();
  else if (k('moveUp') || k('moveDown') || k('moveLeft') || k('moveRight')) {
    e.preventDefault();
    if (lastPointerType !== 'key') { lastPointerType = 'key'; tutorial.rerender(); }
    moveGhost(k('moveRight') ? 1 : k('moveLeft') ? -1 : 0, k('moveUp') ? 1 : k('moveDown') ? -1 : 0);
  } else if (k('panUp') || k('panDown') || k('panLeft') || k('panRight')) {
    panCam(k('panRight') ? 1 : k('panLeft') ? -1 : 0, k('panUp') ? 1 : k('panDown') ? -1 : 0, rig.tDist * 0.12);
  }
});

// Fokus mit Pfeiltasten / Steuerkreuz räumlich bewegen (Menüs)
function spatialFocus(dir) {
  const root = anyOverlay();
  if (!root) return;
  const els = [...root.querySelectorAll('button:not([disabled]), input, [tabindex="0"]')].filter((el) => el.offsetParent !== null);
  const cur = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null;
  if (!cur) { (els.find((el) => el.matches('.btn.primary')) || els[0])?.focus(); return; }
  if (cur instanceof HTMLInputElement && cur.type === 'range' && (dir === 'ArrowLeft' || dir === 'ArrowRight')) {
    cur.value = Number(cur.value) + (dir === 'ArrowRight' ? 1 : -1) * Number(cur.step || 1);
    cur.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  const v = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[dir];
  let best = null, bs = 1e9;
  for (const el of els) {
    if (el === cur) continue;
    const b = el.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
    const along = dx * v[0] + dy * v[1];
    if (along <= 4) continue;
    const across = Math.abs(dx * v[1] - dy * v[0]);
    const s = along + across * 2.2;
    if (s < bs) { bs = s; best = el; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); sfx('hover'); }
}

// ---------------- Controller ----------------
const pad = { prev: [], repeat: 0, lastDir: '' };
function pollPad(dt) {
  const gp = [...(navigator.getGamepads?.() || [])].find((g) => g && g.connected);
  if (!gp) return;
  const pressed = (i) => !!gp.buttons[i]?.pressed;
  const edge = (i) => pressed(i) && !pad.prev[i];
  const ax = (i) => (Math.abs(gp.axes[i] || 0) > 0.25 ? gp.axes[i] : 0);
  // Richtung aus Steuerkreuz oder linkem Stick (mit Wiederholung)
  let sx = (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0) || Math.sign(ax(0)) * (Math.abs(ax(0)) > 0.5 ? 1 : 0);
  let sy = (pressed(12) ? 1 : 0) - (pressed(13) ? 1 : 0) || -Math.sign(ax(1)) * (Math.abs(ax(1)) > 0.5 ? 1 : 0);
  const dirKey = sx || sy ? `${sx},${sy}` : '';
  let fire = false;
  if (dirKey && dirKey !== pad.lastDir) { fire = true; pad.repeat = 0.38; } else if (dirKey) { pad.repeat -= dt; if (pad.repeat <= 0) { fire = true; pad.repeat = 0.14; } }
  pad.lastDir = dirKey;
  if (gp.buttons.some((b) => b.pressed) || dirKey) { unlockAudio(); document.documentElement.classList.add('pad-nav'); }

  if (anyOverlay()) {
    if (fire) spatialFocus(sy > 0 ? 'ArrowUp' : sy < 0 ? 'ArrowDown' : sx > 0 ? 'ArrowRight' : 'ArrowLeft');
    if (edge(0)) { document.activeElement?.click?.(); }
    if (edge(1) || edge(9)) {
      if (!$('reward').classList.contains('hidden')) closeReward();
      else if (!$('confirm').classList.contains('hidden')) $('cfNo').click();
      else if (!$('menu').classList.contains('hidden') && G && !G.over) menu.close();
    }
    if (edge(4)) menu.cycleTab(-1);
    if (edge(5)) menu.cycleTab(1);
  } else if (G) {
    if ((dirKey || gp.buttons.some((b) => b.pressed)) && lastPointerType !== 'pad') { lastPointerType = 'pad'; tutorial.rerender(); }
    if (fire) moveGhost(sx, sy);
    const rx = ax(2), ry = ax(3);
    if (rx) rig.tAz -= rx * dt * 2.2;
    if (ry) rig.tPolar = clampPolar(rig.tPolar + ry * dt * 1.4);
    const lt = gp.buttons[6]?.value || 0, rt = gp.buttons[7]?.value || 0;
    if (lt > 0.1 || rt > 0.1) rig.tDist = clampDist(rig.tDist * Math.exp((lt - rt) * dt * 1.6));
    if (edge(0)) tryPlace();
    if (edge(1)) cancelGhost();
    if (edge(4)) rotatePiece(-1);
    if (edge(5) || edge(2)) rotatePiece(1);
    if (edge(3)) undo();
    if (edge(10) || edge(11)) autoRotate();
    if (edge(8)) setAuto(!auto.on);
    if (edge(9)) menu.open();
  }
  pad.prev = gp.buttons.map((b) => b.pressed);
}

// ---------------- Einstellungen anwenden ----------------
function applySetting(k) {
  const root = document.documentElement;
  if (!k || k === 'uiScale') root.style.setProperty('--ui', settings.uiScale);
  if (!k || k === 'reduceMotion') { document.body.classList.toggle('reduce-motion', settings.reduceMotion); if (k) applyQuality(); }
  if (!k || k === 'contrast') document.body.classList.toggle('high-contrast', settings.contrast);
  if (!k || k === 'colorblind') applyColorblind();
  if (!k || k === 'fps') $('fpsBox').classList.toggle('hidden', !settings.fps);
  if (k === 'quality') { if (settings.quality === 'auto') autoTierNow = autoTier(); applyQuality(); }
  if (k === 'lang') { applyStatic(); if (G) { updateHUD(); rebuildGhost(); } tutorial.rerender(); }
}
onSettings((k) => applySetting(k));

// ---------------- Online / Offline ----------------
function onlineState() {
  $('offline').classList.toggle('hidden', navigator.onLine !== false);
}
window.addEventListener('offline', onlineState);
window.addEventListener('online', () => { onlineState(); toast(t('online')); });

// ---------------- Schleife ----------------
const clock = new THREE.Clock();
const perf = { acc: 0, n: 0, fpsAcc: 0, fpsN: 0, fpsT: 0 };
let time = 0;
let loadDrawn = 0;
// Dynamische Auflösung: schafft das Gerät keine ~50 Bilder/s, zeichnen wir mit etwas weniger Pixeln (alle Effekte
// bleiben); mit genug Luft geht es wieder hoch. ceil merkt sich, ab welcher Auflösung es zuletzt ruckelte.
function dynamicResolution(rawDt) {
  if (loading || document.hidden || rawDt > 1 || time < 3) return;
  dyn.acc += rawDt; dyn.times.push(rawDt);
  dyn.calm += rawDt;
  if (dyn.calm > 20) { dyn.calm = 0; dyn.ceil = Math.min(1, dyn.ceil + 0.1); }   // Lage kann sich ändern (Zoom, Weltgröße)
  if (dyn.acc < 1.2) return;
  // Median statt Mittel: einzelne Hänger (Feld setzen, Shader bauen) senken die Auflösung nicht
  const avg = dyn.times.sort((a, b) => a - b)[dyn.times.length >> 1];
  dyn.acc = 0; dyn.times = [];
  const sc = gfx.renderScale;
  if (avg > 1 / 50) {
    dyn.good = 0; dyn.calm = 0;
    dyn.ceil = Math.min(dyn.ceil, sc);
    gfx.setRenderScale(sc * (avg > 1 / 35 ? 0.8 : 0.9));
  } else if (avg < 1 / 57 && sc < dyn.ceil * 0.97) {
    if (++dyn.good >= 3) { dyn.good = 0; gfx.setRenderScale(Math.min(sc / 0.9, dyn.ceil * 0.95)); }
  } else dyn.good = 0;
}
renderer.setAnimationLoop(() => {
  // Während ein Spielstand lädt, nur ab und zu ein 3D-Bild (das Land wächst sichtbar) – die Zeit gehört dem Aufbau
  // (gezählt ab dem Ende des letzten Bildes: auf langsamen Geräten wird so nicht jedes zweite Bild gezeichnet)
  if (loading && performance.now() - loadDrawn < 400) return;
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  time += dt;
  // Bildrate messen; Auto-Qualität senkt die Stufe, wenn es ruckelt
  perf.fpsAcc += rawDt; perf.fpsN++;
  if (perf.fpsAcc > 0.5) {
    if (settings.fps) $('fpsBox').textContent = `${t('fps')} ${Math.round(perf.fpsN / perf.fpsAcc)} · ${t('q' + gfx.tierName[0].toUpperCase() + gfx.tierName.slice(1))}${gfx.renderScale < 0.99 ? ' · ' + Math.round(gfx.renderScale * 100) + ' %' : ''}`;
    perf.fpsAcc = 0; perf.fpsN = 0;
  }
  // (nicht während des Ladens: da sind die Bilder absichtlich voll ausgelastet)
  if (time > 4 && rawDt < 0.25 && !document.hidden && !loading) { perf.acc += rawDt; perf.n++; }
  dynamicResolution(rawDt);
  if (perf.acc > 2.5) {
    const avg = perf.acc / perf.n;
    if (settings.quality === 'auto' && avg > 1 / 42) {
      const i = TIER_ORDER.indexOf(autoTierNow);
      if (i > 0) { autoTierNow = TIER_ORDER[i - 1]; applyQuality(); toast(t('autoQuality', { q: t('q' + autoTierNow[0].toUpperCase() + autoTierNow.slice(1)) })); }
    }
    perf.acc = 0; perf.n = 0;
  }
  pollPad(dt);
  stepRig(dt, time);
  // Hitstop: Spielwelt hält kurz an, Kamera läuft weiter
  let gdt = dt;
  if (hitstop > 0) { hitstop -= dt; gdt = 0; }
  // bewegt sich etwas, das Schatten wirft? (auch im letzten Bild einer Animation)
  const moving = anims.length || morphs.length;
  updateAnims(gdt);
  updateMorphs(dt);
  if (moving || anims.length || morphs.length) gfx.shadowsDirty();
  autoTick(Math.min(rawDt, 0.25));   // Auto-Bau läuft nach der Uhr, auch wenn die Bildrate sinkt
  fx.update(gdt);
  if (ambient) ambient.update(dt, rig.target, Math.max(1, rig.dist / 22));
  detailUniforms.uTime.value += dt * (settings.reduceMotion ? 0.3 : 1);
  // weit draußen sind Halme kleiner als ein Pixel: ausblenden spart Leistung und verhindert Flimmern
  grassMat.visible = rig.dist < 42;
  if (card3d && card3d.obj && !$('reward').classList.contains('hidden')) {
    card3d.obj.rotation.y += dt * 0.6;
    card3d.r.render(card3d.sc, card3d.cam);
  }
  slotMat.opacity = 0.55 + Math.sin(time * 3) * 0.2;
  frontierRingMat.opacity = 0.3 + Math.sin(time * 2) * 0.1;
  if (vis.ghost) {
    let ox = 0;
    if (shakeT > 0) { shakeT -= dt; ox = Math.sin(shakeT * 60) * 0.12; }
    const bob = settings.reduceMotion ? 0 : Math.sin(time * 4) * 0.05;
    vis.ghost.position.set(ghostCenter.x + ox, 0.3 + bob, ghostCenter.z);
    const tw = mode === 'swipe' && start ? start.twist : 0;
    twistVis += (tw - twistVis) * (1 - Math.exp(-dt * 25));
    vis.ghost.rotation.y = -twistVis;
    // Schatten der Vorschau nur bei Wackeln und Drehen erneuern (nicht fürs leichte Schweben)
    if (ox || Math.abs(tw - twistVis) > 1e-3) gfx.shadowsDirty();
    ghostRainbowMats.forEach((m) => m.color.setHSL((time * 0.4) % 1, 0.8, 0.7));
  }
  for (const g of vis.bps.values()) for (const o of g.children) {
    if (!o.isSprite) continue;
    o.position.y = o.userData.y + (settings.reduceMotion ? 0 : Math.sin(time * 2.5 + o.userData.bob) * 0.08);
    if (o.userData.need) {
      // Bauplan-Feld: passt das aktuelle Teil hinein? Dann groß und pulsierend, sonst blass
      const fit = slotFits(o.userData.need);
      const op = fit ? 1 : 0.32;
      o.material.opacity += (op - o.material.opacity) * Math.min(1, dt * 8);
      const sc = fit ? 0.66 * (1 + (settings.reduceMotion ? 0 : Math.sin(time * 5) * 0.08)) : 0.5;
      o.scale.set(sc, sc, 1);
    }
  }
  if ((hintClock += dt) > 0.25) { hintClock = 0; refreshHints(); }
  if (vis.hints) {
    const pulse = settings.reduceMotion ? 0.5 : 0.5 + Math.sin(time * 3.5) * 0.5;
    hintRingMat.opacity = 0.65 + pulse * 0.35;
    hintFillMat.opacity = 0.16 + pulse * 0.18;
    for (const o of vis.hints.children) if (o.isSprite) o.position.y = o.userData.y + (settings.reduceMotion ? 0 : Math.sin(time * 2.5) * 0.05);
  }
  gfx.frame(dt, rig.target, rig.dist);
  loadDrawn = performance.now();
});

// ---------------- Start ----------------
upgradeLegacyStore();
migrateSaves();
applySetting();
applyQuality();
onlineState();
load(86, t('loadLook'));
const menuTheme = startLand();
menu.theme = menuTheme;
newGame('sandbox', menuTheme, true);
G = null; // Menü zeigt noch kein laufendes Spiel
// Erst zeigen, wenn die ersten Bilder fertig sind (kein Flackern)
requestAnimationFrame(() => requestAnimationFrame(() => {
  load(100, t('loadReady'));
  setTimeout(() => {
    $('loader').classList.add('out');
    setTimeout(() => $('loader').remove(), 600);
    menu.open();
  }, 250);
}));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Kleine Debug-Schnittstelle (für Tests in der Browser-Konsole)
window.hexwelt = {
  get state() { return G; },
  camera, rig, setRig, gfx,
  groundAt: (x, z) => terrain.groundAt(x, z).h,
  validate: (q, r, rot) => validate(G.queue[0], q, r, rot),
  reward() { const u = grantUnique(); updateHUD(); showRewardCard(u); },
  placeAt(q, r, rot = 0) { G.rot = rot; ghostHex = [q, r]; tryPlace(); },
  get ghost() { return ghostHex ? [...ghostHex] : null; },
  bestSpots: () => bestSpots(),
  bestRotation: (q, r) => (G ? bestRotation(G.queue[0], q, r, G.rot) : null),
  score: (q, r, rot) => (G ? scorePlacement(G.queue[0], q, r, rot) : null),
  thumbs: () => thumbs,
  terrain: () => terrain,
  morphs: () => morphs.length,
  auto: { set: (on) => setAuto(on), get on() { return auto.on; }, get speed() { return auto.speed; }, cycle: cycleAutoSpeed },
  rankedSpots: () => rankedSpots(),
};
