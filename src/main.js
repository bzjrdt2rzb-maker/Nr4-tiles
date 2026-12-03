import * as THREE from 'three';
import { key, parseKey, hexToWorld, worldToHex, rotate, neighbors, DIRS, edgeAngle, rotateSides } from './hex.js';
import { Builder, mulberry32, hexBaseGeometry, wedgeSampler } from './geo.js';
import { THEMES, getTheme, pickRandomTheme } from './themes/index.js';
import { drawPiece, pieceLabel } from './ui.js';

const LAND_H = 0.3;
const MAX_OPEN_BLUEPRINTS = 2;
const START_ENERGY = 20;
const REWARD_FIRST = 50;
const CORE_BONUS = 3;     // Bonus, wenn ein Feld rundum von seiner Art umgeben ist
const PERFECT_BONUS = 2;  // Bonus, wenn alle Kanten eines Teils passen
const $ = (id) => document.getElementById(id);

// ---------------- Speicher (robust gegen blockierten localStorage) ----------------
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* egal */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* egal */ } },
};

// ---------------- Three.js Grundgerüst ----------------
const IS_TOUCH = window.matchMedia?.('(pointer: coarse)').matches ?? false;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
let pixelRatio = Math.min(window.devicePixelRatio, IS_TOUCH ? 1.5 : 2);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('app').appendChild(renderer.domElement);
const dom = renderer.domElement;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);

const hemi = new THREE.HemisphereLight('#ffffff', '#8796b8', 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(IS_TOUCH ? 1024 : 2048, IS_TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

const world = new THREE.Group();
scene.add(world);
const decoMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
const baseMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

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
const clampDist = (d) => Math.min(45, Math.max(5, d));
const clampPolar = (p) => Math.min(1.2, Math.max(0.3, p));
function updateCamera() {
  const s = Math.sin(rig.polar);
  camera.position.set(
    rig.target.x + s * Math.sin(rig.az) * rig.dist,
    rig.target.y + Math.cos(rig.polar) * rig.dist,
    rig.target.z + s * Math.cos(rig.az) * rig.dist,
  );
  camera.lookAt(rig.target);
  camera.updateMatrixWorld();
}
function setRig(o) {
  if (o.target) { rig.target.copy(o.target); rig.tTarget.copy(o.target); }
  if (o.dist != null) rig.dist = rig.tDist = clampDist(o.dist);
  if (o.az != null) rig.az = rig.tAz = o.az;
  if (o.polar != null) rig.polar = rig.tPolar = clampPolar(o.polar);
  updateCamera();
}
function stepRig(dt) {
  if (!pointers.size || mode === 'idle') {
    if (rig.vel.lengthSq() > 1e-4) { rig.tTarget.addScaledVector(rig.vel, dt); rig.vel.multiplyScalar(Math.exp(-dt * 4)); }
    if (Math.abs(rig.azVel) > 1e-3) { rig.tAz += rig.azVel * dt; rig.azVel *= Math.exp(-dt * 5); }
  }
  const k = 1 - Math.exp(-dt * 20);
  rig.target.lerp(rig.tTarget, k);
  rig.dist += (rig.tDist - rig.dist) * k;
  rig.az += (rig.tAz - rig.az) * k;
  rig.polar += (rig.tPolar - rig.polar) * k;
  updateCamera();
}

// ---------------- Theme-abhängige Ressourcen ----------------
let T = null;
let baseGeoCache = new Map();
let ambient = null;
const iconTex = {};

const heightOf = (type) => (T.terrains[type]?.height ?? LAND_H);
function typeInfo(type) {
  if (type === 'unique') { const ub = T.uniqueBase || { color: '#e6eef8', side: '#7a5a4c' }; return { h: LAND_H, top: ub.color, side: ub.side }; }
  if (type === 'rainbow') return { h: LAND_H, top: '#ffffff', side: '#e0e0e0' };
  if (type === 'slot') return { h: LAND_H, top: T.slotColor, side: T.frameColor };
  const t = T.terrains[type];
  return { h: t.height ?? LAND_H, top: t.color, side: t.side };
}
function baseGeometry(sides) {
  const k = sides.join('|');
  if (!baseGeoCache.has(k)) baseGeoCache.set(k, hexBaseGeometry(sides, typeInfo, 1));
  return baseGeoCache.get(k);
}

function applyTheme(theme) {
  T = theme;
  scene.background = new THREE.Color(theme.background);
  scene.fog = new THREE.Fog(theme.background, 40, 90);
  for (const g of baseGeoCache.values()) g.dispose();
  baseGeoCache = new Map();
  if (ambient) ambient.dispose();
  ambient = theme.ambient ? theme.ambient(scene) : null;
  slotMat.color.set(theme.slotColor || '#ffffff');
  frontierMat.color.set(theme.frontierColor || '#ffffff');
}

function iconTexture(emoji) {
  if (iconTex[emoji]) return iconTex[emoji];
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,.92)';
  ctx.beginPath(); ctx.arc(64, 64, 58, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = '#5b7fc0'; ctx.stroke();
  ctx.font = '70px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 64, 70);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  iconTex[emoji] = new THREE.SpriteMaterial({ map: tex, depthWrite: false });
  return iconTex[emoji];
}

const slotMat = new THREE.MeshBasicMaterial({ color: '#e9f7ff', transparent: true, opacity: 0.75, depthWrite: false });
const frontierMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false });
const frontierGeom = new THREE.CylinderGeometry(0.9, 0.9, 0.02, 6);
const slotGeom = new THREE.CylinderGeometry(0.88, 0.88, 0.05, 6).translate(0, 0.025, 0);

// ---------------- Spielzustand ----------------
// Feld: { q, r, type, seed }                     reines Feld
//       { q, r, type: 'split', sides: [6], seed } geteiltes Feld (Seiten in DIRS-Reihenfolge)
//       { q, r, type: 'unique', uid, seed }      einzigartiges Feld
//       { q, r, type: null, slot: {bp, need} }   leeres Bauplan-Feld
let G = null;
const vis = { cells: new Map(), bps: new Map(), supers: new Map(), frontier: null, ghost: null };
let ghostHex = null;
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
  return weighted(Object.entries(T.terrains).filter(([k]) => k !== except).map(([k, t]) => [k, t.weight]));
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

function newGame(mode, theme, preview = false) {
  applyTheme(theme);
  G = {
    themeId: theme.id, mode, score: 0, energy: START_ENERGY, placed: 0, over: false,
    cells: new Map(), blueprints: {}, queue: [], sinceBp: 0, nextBpIn: 8, bpCounter: 0, rot: 0, history: [],
    nextReward: REWARD_FIRST, rewardStep: 0, uniquesGot: [],
  };
  const ring = [[0, 0], ...DIRS];
  ring.forEach(([q, r], i) => G.cells.set(key(q, r), { q, r, type: T.start[i % T.start.length], seed: rint(1e9) }));
  for (let i = 0; i < 3; i++) G.queue.push(genPiece());
  ghostHex = null;
  rebuildAll();
  setRig({ target: new THREE.Vector3(0, 0, 0), dist: 16, az: 0, polar: 0.8 });
  if (!preview) { updateHUD(); save(); }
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
  deserialize(G.history.pop(), true);
  rebuildAll();
  updateHUD();
  save();
}
function save() { if (G) store.set('hexwelt-save-' + G.mode, serialize()); }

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
  o.traverse((c) => { if (c.isMesh && c.geometry && c.userData.ownGeo) c.geometry.dispose(); });
}

function cellSides(cell) {
  if (cell.type === 'unique') return specSides('unique');
  return cell.sides || specSides(cell.type);
}

function buildCellDeco(b, cell) {
  const rng = mulberry32(cell.seed);
  if (cell.type === 'unique') { uniqueById(cell.uid).build(b, rng, LAND_H); return; }
  if (cell.sup) return;
  const sides = cellSides(cell);
  const groups = {};
  sides.forEach((t, i) => { (groups[t] = groups[t] || []).push(i); });
  const level = levelOf(cell);
  for (const [type, idxs] of Object.entries(groups)) {
    T.terrains[type].deco(b, { rng, top: heightOf(type), frac: idxs.length / 6, level: idxs.length === 6 ? level : 0, pt: wedgeSampler(rng, idxs) });
  }
  // Kanten-Deko: verbindet gleiche Nachbarn (Gebirge, Waldränder, Wege)
  for (let d = 0; d < 3; d++) {
    const nb = G.cells.get(key(cell.q + DIRS[d][0], cell.r + DIRS[d][1]));
    if (!nb || nb.sup || nb.type === 'unique') continue;
    const s = sides[d];
    if (s !== sideOf(nb, (d + 3) % 6) || !T.edgeDeco?.[s]) continue;
    const o = hexToWorld(DIRS[d][0], DIRS[d][1]);
    const big = levelOf(cell) >= 3 && levelOf(nb) >= 3;
    T.edgeDeco[s](b, mulberry32(cell.seed + d * 7919), o.x / 2, o.z / 2, edgeAngle(d), heightOf(s), big);
  }
}

function makeCellVisual(cell) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(baseGeometry(cellSides(cell)), baseMat);
  base.receiveShadow = true;
  g.add(base);
  const b = new Builder();
  buildCellDeco(b, cell);
  const geo = b.build();
  if (geo) {
    const m = new THREE.Mesh(geo, decoMat);
    m.castShadow = true; m.receiveShadow = true; m.userData.ownGeo = true;
    g.add(m);
  }
  const { x, z } = hexToWorld(cell.q, cell.r);
  g.position.set(x, 0, z);
  return g;
}

function setCellVisual(cell, animate) {
  const k = key(cell.q, cell.r);
  const old = vis.cells.get(k);
  if (old) { world.remove(old); disposeObj(old); }
  if (cell.type == null) { vis.cells.delete(k); return; }
  const g = makeCellVisual(cell);
  world.add(g);
  vis.cells.set(k, g);
  if (animate) anims.push({ obj: g, t: 0, dur: 0.45, kind: 'drop' });
}

function makeBlueprintVisual(bp) {
  const g = new THREE.Group();
  const set = new Set(bp.cells.map(([q, r]) => key(q, r)));
  const b = new Builder();
  const def = T.supers.find((s) => s.id === bp.superId);
  for (const [q, r, need] of bp.cells) {
    const { x, z } = hexToWorld(q, r);
    for (const [dq, dr] of DIRS) {
      if (set.has(key(q + dq, r + dr))) continue;
      const o = hexToWorld(dq, dr);
      const a = Math.atan2(o.z, o.x);
      const mx = x + o.x / 2, mz = z + o.z / 2;
      b.add('box', T.frameColor, mx, 0, mz, 1.0, 0.42, 0.07, -(a + Math.PI / 2));
      const px = -Math.sin(a) * 0.5, pz = Math.cos(a) * 0.5;
      b.add('cyl8', T.frameColor, mx + px, 0, mz + pz, 0.12, 0.48, 0.12);
      b.add('cyl8', T.frameColor, mx - px, 0, mz - pz, 0.12, 0.48, 0.12);
    }
    const cell = G.cells.get(key(q, r));
    if (cell && cell.type == null) {
      const disc = new THREE.Mesh(slotGeom, slotMat);
      disc.position.set(x, 0, z);
      g.add(disc);
      const sp = new THREE.Sprite(iconTexture(T.terrains[need].icon));
      sp.scale.set(0.7, 0.7, 1);
      sp.position.set(x, 0.75, z);
      sp.userData.bob = Math.random() * 6;
      g.add(sp);
    }
  }
  const frame = new THREE.Mesh(b.build(), decoMat);
  frame.castShadow = true; frame.receiveShadow = true; frame.userData.ownGeo = true;
  g.add(frame);
  const c = centroid(bp.cells);
  const sp = new THREE.Sprite(iconTexture(def.icon));
  sp.scale.set(0.95, 0.95, 1);
  sp.position.set(c.x, 1.6, c.z);
  sp.userData.bob = 0;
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

function makeSuperVisual(bp) {
  const def = T.supers.find((s) => s.id === bp.superId);
  const c = centroid(bp.cells);
  const pts = bp.cells.map(([q, r, need]) => {
    const p = hexToWorld(q, r);
    return { x: p.x - c.x, z: p.z - c.z, type: need, top: heightOf(need) };
  });
  const b = new Builder();
  def.build(b, pts, mulberry32(bp.seed));
  const m = new THREE.Mesh(b.build(), decoMat);
  m.castShadow = true; m.receiveShadow = true; m.userData.ownGeo = true;
  m.position.set(c.x, 0, c.z);
  return m;
}

function setSuperVisual(bp, animate) {
  const m = makeSuperVisual(bp);
  world.add(m);
  vis.supers.set(bp.id, m);
  if (animate) anims.push({ obj: m, t: 0, dur: 0.9, kind: 'pop' });
}

function refreshFrontier() {
  if (vis.frontier) { scene.remove(vis.frontier); vis.frontier.dispose(); }
  const fr = new Set();
  for (const c of G.cells.values()) {
    for (const [nq, nr] of neighbors(c.q, c.r)) {
      const k = key(nq, nr);
      if (!G.cells.has(k)) fr.add(k);
    }
  }
  const im = new THREE.InstancedMesh(frontierGeom, frontierMat, Math.max(1, fr.size));
  im.count = fr.size;
  const m = new THREE.Matrix4();
  let i = 0;
  for (const k of fr) {
    const [q, r] = parseKey(k);
    const { x, z } = hexToWorld(q, r);
    m.makeTranslation(x, 0.01, z);
    im.setMatrixAt(i++, m);
  }
  im.instanceMatrix.needsUpdate = true;
  scene.add(im);
  vis.frontier = im;
}

function rebuildAll() {
  for (const o of [...world.children]) { world.remove(o); disposeObj(o); }
  vis.cells.clear(); vis.bps.clear(); vis.supers.clear();
  anims = [];
  for (const c of G.cells.values()) if (c.type != null) setCellVisual(c, false);
  for (const bp of Object.values(G.blueprints)) {
    if (bp.done) setSuperVisual(bp, false);
    else setBlueprintVisual(bp);
  }
  refreshFrontier();
  rebuildGhost();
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
      if (ex) return { ok: false, cells, edges, reason: 'Der Bauplan braucht freie Felder' };
    } else if (ex) {
      if (ex.type != null) return { ok: false, cells, edges, reason: 'Feld ist schon belegt' };
      const need = ex.slot.need;
      // es reicht, wenn die verlangte Feldart irgendwo auf dem Feld ist (auch auf einem halben Feld)
      const fits = c.spec === 'rainbow' || c.spec === need || (Array.isArray(c.spec) && c.spec.includes(need));
      if (!fits) return { ok: false, cells, edges, reason: `Hier muss ${T.terrains[need].icon} ${T.terrains[need].name} auf dem Feld sein` };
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
  if (!touching) return { ok: false, cells, edges, reason: 'Muss an dein Land angrenzen' };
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

function tryPlace() {
  if (!G || G.over || !ghostHex) return;
  const piece = G.queue[0];
  const res = validate(piece, ghostHex[0], ghostHex[1], G.rot);
  if (!res.ok) { toast(res.reason); shakeGhost(); return; }
  pushHistory();

  let points = 0, bonus = 0, bonusEnergy = 0, mismatches = 0, external = 0;
  const center = centroid(res.cells.map((c) => [c.q, c.r]));
  const texts = [];

  if (piece.kind === 'blueprint') {
    const id = ++G.bpCounter;
    const bp = { id, superId: piece.superId, seed: rint(1e9), cells: res.cells.map((c) => [c.q, c.r, c.spec]), done: false };
    G.blueprints[id] = bp;
    for (const c of res.cells) G.cells.set(key(c.q, c.r), { q: c.q, r: c.r, type: null, slot: { bp: id, need: c.spec }, seed: rint(1e9) });
    setBlueprintVisual(bp);
  } else {
    const newKeys = new Set(res.cells.map((c) => key(c.q, c.r)));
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
        if (!p) mismatches++;
      }
    }
    if (external >= 2 && mismatches === 0) { bonus += PERFECT_BONUS; bonusEnergy += 1; texts.push('✨ Perfekt!'); }

    // Gruppen-Kerne (rundum gleiche Art) belohnen
    for (const k of affected) {
      const cell = G.cells.get(k);
      if (!cell || cell.core) continue;
      if (levelOf(cell) === 6 && (levelsBefore.get(k) ?? 0) < 6) {
        cell.core = true;
        bonus += CORE_BONUS;
        texts.push(T.clusterNames?.[cell.type] || 'Kern!');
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
          for (const [nq, nr] of neighbors(q, r)) if (G.cells.get(key(nq, nr))?.type) affected.add(key(nq, nr));
        }
        const def = T.supers.find((s) => s.id === bp.superId);
        for (const [q, r] of bp.cells) G.cells.get(key(q, r)).sup = id;
        setBlueprintVisual(bp);
        setSuperVisual(bp, true);
        bonus += def.bonus;
        bonusEnergy += 5;
        const cc = centroid(bp.cells);
        confetti(cc.x, cc.z);
        banner(`${def.icon} ${def.name} entstanden! +${def.bonus}`);
      } else {
        setBlueprintVisual(bp);
      }
    }
    for (const k of affected) {
      const cell = G.cells.get(k);
      if (cell && cell.type != null) setCellVisual(cell, newKeys.has(k));
    }
  }

  G.score += points + bonus;
  if (points + bonus > 0) floatText(center.x, center.z, `+${points + bonus}`);
  texts.forEach((t, i) => setTimeout(() => floatText(center.x, center.z, t, 'label'), 250 + i * 350));
  if (G.mode === 'score') {
    const divisor = 2 + Math.floor(G.placed / 50);
    const gain = Math.floor(points / divisor) + bonusEnergy;
    G.energy += gain - 1;
    if (gain > 0) floatText(center.x, center.z, `+${gain}⚡`, 'energy');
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
  if (lastPointerType !== 'mouse') ghostHex = null;
  refreshFrontier();
  rebuildGhost();
  updateHUD();
  if (G.mode === 'score' && G.energy <= 0) gameOver();
  else {
    save();
    if (reward) setTimeout(() => showRewardCard(reward), bonus >= 20 ? 1600 : 500);
  }
}

function rotatePiece(dir = 1) {
  if (!G || G.over) return;
  G.rot = (G.rot + dir + 6) % 6;
  rebuildGhost();
  updateHUD();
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
  return u;
}

let card3d = null;
function showRewardCard(u) {
  $('rwName').textContent = u.name;
  $('rwMult').textContent = '×' + u.mult;
  $('rwLikes').textContent = T.terrains[u.likes].icon;
  $('rwDesc').textContent = `Jede Kante zu ${T.terrains[u.likes].icon} ${T.terrains[u.likes].name} gibt ⭐${u.mult} statt ⭐1. Das Feld ist dein nächstes Teil.`;
  $('reward').classList.remove('hidden');
  const cv = $('rwCanvas');
  if (!card3d) {
    const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight('#ffffff', '#8796b8', 1.7));
    const dl = new THREE.DirectionalLight('#fff4e0', 2.2);
    dl.position.set(3, 6, 4);
    sc.add(dl);
    const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    cam.position.set(1.95, 2.05, 2.35);
    cam.lookAt(0, 0.3, 0);
    card3d = { r, sc, cam, obj: null };
  }
  if (card3d.obj) { card3d.sc.remove(card3d.obj); disposeObj(card3d.obj); }
  const obj = makeCellVisual({ q: 9999, r: 9999, type: 'unique', uid: u.id, seed: 7 });
  obj.position.set(0, 0, 0);
  card3d.sc.add(obj);
  card3d.obj = obj;
  const w = cv.clientWidth || 260, h = cv.clientHeight || 220;
  card3d.r.setSize(w, h, false);
  card3d.cam.aspect = w / h;
  card3d.cam.updateProjectionMatrix();
  const el = $('rwCard'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
}
function closeReward() { $('reward').classList.add('hidden'); }

// ---------------- Vorschau ("Geist") ----------------
let ghostRainbowMats = [];
let ghostSet = new Set();
const edgeBarGeo = new THREE.BoxGeometry(0.7, 0.06, 0.09);
const edgeOkMat = new THREE.MeshBasicMaterial({ color: '#2fe36b' });
const edgeBadMat = new THREE.MeshBasicMaterial({ color: '#ff3b3b' });

function rebuildGhost() {
  if (vis.ghost) {
    scene.remove(vis.ghost);
    vis.ghost.traverse((o) => { if (o.material && o.userData.ownMat) o.material.dispose(); if (o.geometry && o.userData.ownGeo) o.geometry.dispose(); });
    vis.ghost = null;
  }
  ghostRainbowMats = [];
  ghostSet = new Set();
  const touchGhost = !!(ghostHex && lastPointerType !== 'mouse' && G && !G.over);
  $('btnPlace').classList.toggle('hidden', !touchGhost);
  $('btnCancel').classList.toggle('hidden', !touchGhost);
  if (!G || G.over || !ghostHex) return;
  const piece = G.queue[0];
  const res = validate(piece, ghostHex[0], ghostHex[1], G.rot);
  const g = new THREE.Group();
  ghostCenter = hexToWorld(ghostHex[0], ghostHex[1]);
  for (const c of res.cells) {
    ghostSet.add(key(c.q, c.r));
    const w = hexToWorld(c.q, c.r);
    const x = w.x - ghostCenter.x, z = w.z - ghostCenter.z;
    let sides;
    if (piece.kind === 'blueprint') sides = specSides('slot');
    else sides = specSides(c.spec);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.88, side: THREE.DoubleSide, emissive: res.ok ? '#000000' : '#aa0000', emissiveIntensity: 0.6 });
    const mesh = new THREE.Mesh(baseGeometry(sides), mat);
    mesh.userData.ownMat = true;
    mesh.position.set(x, 0, z);
    g.add(mesh);
    if (c.spec === 'rainbow') ghostRainbowMats.push(mat);
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = (Math.PI / 180) * (60 * i + 30);
      pts.push(new THREE.Vector3(x + Math.cos(a), LAND_H + 0.02, z + Math.sin(a)));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: res.ok ? '#ffffff' : '#ff3b3b' }));
    line.userData.ownGeo = true; line.userData.ownMat = true;
    g.add(line);
    const icon = piece.kind === 'blueprint' ? T.terrains[c.spec].icon : c.spec === 'rainbow' ? '🌈' : c.spec === 'unique' ? uniqueById(piece.uniqueId).icon : null;
    if (icon) {
      const sp = new THREE.Sprite(iconTexture(icon));
      sp.scale.set(0.6, 0.6, 1);
      sp.position.set(x, LAND_H + 0.5, z);
      g.add(sp);
    }
  }
  // grüne/rote Markierungen an jeder Kante zum bestehenden Land
  if (res.ok) {
    for (const e of res.edges) {
      const w = hexToWorld(e.q, e.r);
      const x = w.x - ghostCenter.x, z = w.z - ghostCenter.z;
      const o = hexToWorld(DIRS[e.d][0], DIRS[e.d][1]);
      const bar = new THREE.Mesh(edgeBarGeo, e.match ? edgeOkMat : edgeBadMat);
      bar.position.set(x + o.x * 0.47, LAND_H + 0.05, z + o.z * 0.47);
      bar.rotation.y = -(edgeAngle(e.d) + Math.PI / 2);
      g.add(bar);
    }
  }
  scene.add(g);
  vis.ghost = g;
}

let shakeT = 0;
let ghostCenter = { x: 0, z: 0 };
let twistVis = 0; // sichtbare Zwischendrehung beim Drehen mit zwei Fingern
function shakeGhost() { shakeT = 0.35; }

// ---------------- Effekte ----------------
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

const confettiGeo = new THREE.PlaneGeometry(0.12, 0.07);
const confettiMats = ['#ff5e5e', '#ffd84a', '#5ab8ff', '#6bdc7a', '#c77bff', '#ffffff'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
function confetti(x, z) {
  for (let i = 0; i < 70; i++) {
    const m = new THREE.Mesh(confettiGeo, confettiMats[i % confettiMats.length]);
    m.position.set(x + (Math.random() - 0.5), 1 + Math.random(), z + (Math.random() - 0.5));
    const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5;
    m.userData.v = new THREE.Vector3(Math.cos(a) * s, 3 + Math.random() * 4, Math.sin(a) * s);
    m.userData.spin = new THREE.Vector3(Math.random() * 10, Math.random() * 10, 0);
    scene.add(m);
    anims.push({ obj: m, t: 0, dur: 1.8, kind: 'confetti' });
  }
}

function updateAnims(dt) {
  anims = anims.filter((a) => {
    a.t += dt;
    const p = Math.min(1, a.t / a.dur);
    if (a.kind === 'drop') {
      a.obj.position.y = (1 - easeOutCubic(p)) * 1.4;
      const s = 0.7 + 0.3 * easeOutBack(p);
      a.obj.scale.set(s, s, s);
    } else if (a.kind === 'pop') {
      const s = Math.max(0.01, easeOutBack(p));
      a.obj.scale.set(s, s, s);
    } else if (a.kind === 'confetti') {
      const v = a.obj.userData.v;
      v.y -= 9 * dt;
      v.multiplyScalar(0.985);
      a.obj.position.addScaledVector(v, dt);
      a.obj.rotation.x += a.obj.userData.spin.x * dt;
      a.obj.rotation.y += a.obj.userData.spin.y * dt;
      if (p >= 1) scene.remove(a.obj);
    }
    return p < 1;
  });
}

function floatText(x, z, text, cls = '') {
  const v = new THREE.Vector3(x, 1, z).project(camera);
  const el = document.createElement('div');
  el.className = 'float ' + cls;
  el.textContent = text;
  el.style.left = ((v.x + 1) / 2) * window.innerWidth + 'px';
  el.style.top = ((1 - v.y) / 2) * window.innerHeight + (cls === 'energy' ? 28 : cls === 'label' ? -34 : 0) + 'px';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

let toastTimer = 0;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
}

function banner(msg) {
  const el = $('banner');
  el.textContent = msg;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// ---------------- HUD ----------------
function bestKey() { return 'hexwelt-best-' + G.themeId; }
function updateHUD() {
  if (!G) return;
  $('score').textContent = G.score;
  const prevGoal = G.rewardStep === 0 ? 0 : G.nextReward - (REWARD_FIRST + 25 * G.rewardStep);
  $('rewardProg').textContent = `${G.score}/${G.nextReward}`;
  $('rewardBar').style.width = Math.max(0, Math.min(100, ((G.score - prevGoal) / (G.nextReward - prevGoal)) * 100)) + '%';
  $('themeName').textContent = `${T.icon} ${T.name}`;
  $('energyBox').classList.toggle('hidden', G.mode !== 'score');
  $('energy').textContent = G.energy;
  $('energyBox').classList.toggle('low', G.energy <= 5);
  const best = Number(store.get(bestKey()) || 0);
  $('bestBox').classList.toggle('hidden', G.mode !== 'score');
  $('best').textContent = Math.max(best, G.mode === 'score' ? G.score : 0);
  $('modeLabel').textContent = G.mode === 'score' ? 'Highscore' : 'Sandbox';
  drawPiece($('cur'), G.queue[0], G.rot, T);
  drawPiece($('next1'), G.queue[1], 0, T);
  drawPiece($('next2'), G.queue[2], 0, T);
  $('curLabel').textContent = pieceLabel(G.queue[0], T);
  $('btnUndo').classList.toggle('hidden', G.mode !== 'sandbox');
  $('btnUndo').disabled = !G.history.length;
}

function gameOver() {
  G.over = true;
  const best = Number(store.get(bestKey()) || 0);
  const isNew = G.score > best;
  if (isNew) store.set(bestKey(), String(G.score));
  store.del('hexwelt-save-score');
  $('goScore').textContent = G.score;
  $('goBest').textContent = Math.max(best, G.score);
  $('goNew').classList.toggle('hidden', !isNew);
  $('goPlaced').textContent = G.placed;
  rebuildGhost();
  setTimeout(() => $('gameover').classList.remove('hidden'), 700);
}

// ---------------- Menü ----------------
let menuTheme = pickRandomTheme();
function openMenu() {
  if (!G) menuTheme = pickRandomTheme();
  $('menuTheme').textContent = `${menuTheme.icon} ${menuTheme.name}`;
  $('menuThemeCount').textContent = THEMES.length > 1 ? `(zufällig aus ${THEMES.length} Ländern)` : '(weitere Länder folgen)';
  const list = $('recipes');
  list.innerHTML = '';
  for (const s of menuTheme.supers) {
    const li = document.createElement('li');
    li.innerHTML = `<span class="ri">${s.icon}</span><b>${s.name}</b><span class="rc">${s.cells.map((c) => menuTheme.terrains[c[2]].icon).join('')}</span><span class="rb">+${s.bonus}</span>`;
    list.appendChild(li);
  }
  const ul = $('uniques');
  ul.innerHTML = '';
  for (const u of menuTheme.uniques || []) {
    const li = document.createElement('li');
    li.innerHTML = `<span class="ri">${u.icon}</span><b>${u.name}</b><span class="rc">⭐×${u.mult} neben ${menuTheme.terrains[u.likes].icon}</span><span></span>`;
    ul.appendChild(li);
  }
  for (const mode of ['sandbox', 'score']) {
    const has = !!store.get('hexwelt-save-' + mode);
    $('cont-' + mode).classList.toggle('hidden', !has || (G && G.mode === mode && !G.over));
  }
  $('btnResume').classList.toggle('hidden', !G || G.over);
  $('menuBest').textContent = store.get('hexwelt-best-' + menuTheme.id) || 0;
  $('menu').classList.remove('hidden');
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
function closeMenu() { $('menu').classList.add('hidden'); }

function startNew(mode) {
  const theme = pickRandomTheme();
  menuTheme = theme;
  newGame(mode, theme);
  closeMenu();
  $('gameover').classList.add('hidden');
  toast(`Neues Land: ${theme.icon} ${theme.name}`);
}
function continueSaved(mode) {
  const s = store.get('hexwelt-save-' + mode);
  if (!s) return;
  deserialize(s, false);
  applyTheme(getTheme(G.themeId));
  migrateSave();
  ghostHex = null;
  rebuildAll();
  updateHUD();
  closeMenu();
}

function cancelGhost() { ghostHex = null; rebuildGhost(); }

$('btnSandbox').onclick = () => startNew('sandbox');
$('btnScore').onclick = () => startNew('score');
$('cont-sandbox').onclick = () => continueSaved('sandbox');
$('cont-score').onclick = () => continueSaved('score');
$('btnResume').onclick = closeMenu;
$('btnMenu').onclick = openMenu;
$('btnRotate').onclick = () => rotatePiece(1);
$('btnUndo').onclick = undo;
$('btnPlace').onclick = tryPlace;
$('btnCancel').onclick = cancelGhost;
$('goAgain').onclick = () => startNew('score');
$('goMenu').onclick = () => { $('gameover').classList.add('hidden'); openMenu(); };
$('curWrap').onclick = () => rotatePiece(1);
$('rwClaim').onclick = closeReward;

// ---------------- Eingabe ----------------
// Touch:  Feld antippen = Vorschau · Vorschau antippen oder mit 2 Fingern drehen = Teil drehen ·
//         Vorschau ziehen = verschieben · ✓ = setzen · sonst: 1 Finger verschieben, 2 Finger zoomen/drehen
// Maus:   Vorschau folgt der Maus · Klick = setzen · Ziehen = verschieben · Rechts ziehen = Kamera drehen ·
//         Rechtsklick / R = Teil drehen · Mausrad = Zoom · Q/E = Kamera drehen
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAND_H);
const ndc = new THREE.Vector2();
let lastPointerType = 'mouse';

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
let mode = null;      // 'tap' | 'orbitTap' | 'pan' | 'orbit' | 'ghost' | 'gesture' | 'idle'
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
  // mit Vorschau: erst erkennen, ob gedreht oder gezoomt wird
  mode = ghostHex && lastPointerType !== 'mouse' ? 'decide' : 'gesture';
}
const normAng = (a) => Math.atan2(Math.sin(a), Math.cos(a));

dom.addEventListener('pointerdown', (e) => {
  if (!G) return;
  try { dom.setPointerCapture(e.pointerId); } catch { /* egal */ }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  lastPointerType = e.pointerType;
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
    if (e.pointerType === 'mouse' && !G.over && $('reward').classList.contains('hidden')) {
      lastPointerType = 'mouse';
      const h = hexAt(e.clientX, e.clientY);
      if (h && (!ghostHex || h[0] !== ghostHex[0] || h[1] !== ghostHex[1])) { ghostHex = h; rebuildGhost(); }
    }
    return;
  }
  const px = p.x, py = p.y;
  p.x = e.clientX; p.y = e.clientY;
  const now = performance.now();

  if ((mode === 'tap' || mode === 'orbitTap') && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
    if (mode === 'orbitTap') mode = 'orbit';
    else if (start.onGhost) mode = 'ghost';
    else { mode = 'pan'; start.anchor = groundAtT(start.x, start.y); velT = now; }
  }
  if (mode === 'pan' && start.anchor) {
    const d = keepUnder(start.anchor, e.clientX, e.clientY);
    if (d) trackVel(d, 0);
  } else if (mode === 'orbit') {
    rig.tAz -= (e.clientX - px) * 0.008;
    rig.tPolar = clampPolar(rig.tPolar - (e.clientY - py) * 0.005);
  } else if (mode === 'ghost') {
    const h = hexAt(e.clientX, e.clientY);
    if (h && start.hex && start.ghost) {
      const nh = [start.ghost[0] + h[0] - start.hex[0], start.ghost[1] + h[1] - start.hex[1]];
      if (!ghostHex || nh[0] !== ghostHex[0] || nh[1] !== ghostHex[1]) { ghostHex = nh; rebuildGhost(); }
    }
  } else if ((mode === 'decide' || mode === 'twist') && pointers.size === 2) {
    const m = midAndSpan();
    const da = normAng(m.ang - start.prevAng);
    start.prevAng = m.ang;
    start.total += da;
    if (mode === 'decide') {
      const scale = Math.abs(Math.log(m.d / Math.max(20, start.d)));
      const moved = Math.hypot(m.mx - start.mx, m.my - start.my);
      if (Math.abs(start.total) > 0.12) { mode = 'twist'; start.twist = start.total; }
      else if (scale > 0.15 || moved > 30) { mode = 'gesture'; start.noRotate = true; start.prevAng = m.ang; start.anchor = groundAtT(m.mx, m.my); start.d = m.d; start.dist = rig.tDist; }
    } else {
      // Teil dreht sich sichtbar mit den Fingern und rastet in 60°-Schritten ein
      start.twist += da;
      while (Math.abs(start.twist) > 0.5236) { const s = Math.sign(start.twist); rotatePiece(s); start.twist -= s * 1.0472; }
    }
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
  if (e.pointerType === 'mouse' && ghostHex && pointers.size === 0) { ghostHex = null; rebuildGhost(); }
});
dom.addEventListener('contextmenu', (e) => e.preventDefault());
dom.addEventListener('wheel', (e) => {
  e.preventDefault();
  // zur Mausposition hin zoomen
  const a = groundAtT(e.clientX, e.clientY);
  rig.tDist = clampDist(rig.tDist * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0015));
  keepUnder(a, e.clientX, e.clientY);
}, { passive: false });

function handleTap(e) {
  if (G.over) return;
  const h = hexAt(e.clientX, e.clientY);
  if (!h) return;
  if (e.pointerType === 'mouse') { ghostHex = h; tryPlace(); return; }
  if (ghostHex && onGhost(e.clientX, e.clientY)) rotatePiece(1);
  else { ghostHex = h; rebuildGhost(); }
}

// iOS: Zoomen der ganzen Seite verhindern (sonst wird das HUD abgeschnitten)
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || e.target === dom) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - lastTouchEnd < 300 && e.target === dom) e.preventDefault(); lastTouchEnd = n; }, { passive: false });

window.addEventListener('keydown', (e) => {
  if (!G) return;
  if (!$('reward').classList.contains('hidden')) { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') closeReward(); return; }
  if (e.key === 'r' || e.key === 'R') rotatePiece(e.shiftKey ? -1 : 1);
  else if (e.key === 'q' || e.key === 'Q') rig.tAz += Math.PI / 6;
  else if (e.key === 'e' || e.key === 'E') rig.tAz -= Math.PI / 6;
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  else if (e.key === 'Escape') ($('menu').classList.contains('hidden') ? openMenu() : G.over || closeMenu());
  else if (e.key === 'Enter' || e.key === ' ') tryPlace();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (G) updateHUD();
});

// ---------------- Schleife ----------------
const clock = new THREE.Clock();
const perf = { acc: 0, n: 0 };
let time = 0;
renderer.setAnimationLoop(() => {
  const rawDt = clock.getDelta();
  const dt = Math.min(rawDt, 0.05);
  time += dt;
  if (time > 3 && rawDt < 0.25) { perf.acc += rawDt; perf.n++; }
  if (perf.acc > 2) {
    const avg = perf.acc / perf.n;
    if (avg > 1 / 40 && pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); renderer.setSize(window.innerWidth, window.innerHeight); }
    perf.acc = 0; perf.n = 0;
  }
  stepRig(dt);
  updateAnims(dt);
  const tgt = rig.target;
  sun.position.set(tgt.x + 10, 22, tgt.z + 8);
  sun.target.position.copy(tgt);
  if (ambient) ambient.update(dt, tgt);
  if (card3d && card3d.obj && !$('reward').classList.contains('hidden')) {
    card3d.obj.rotation.y += dt * 0.6;
    card3d.r.render(card3d.sc, card3d.cam);
  }
  slotMat.opacity = 0.55 + Math.sin(time * 3) * 0.2;
  if (vis.ghost) {
    let ox = 0;
    if (shakeT > 0) { shakeT -= dt; ox = Math.sin(shakeT * 60) * 0.12; }
    vis.ghost.position.set(ghostCenter.x + ox, 0.3 + Math.sin(time * 4) * 0.05, ghostCenter.z);
    const tw = mode === 'twist' && start ? start.twist : 0;
    twistVis += (tw - twistVis) * (1 - Math.exp(-dt * 25));
    vis.ghost.rotation.y = -twistVis;
    ghostRainbowMats.forEach((m) => m.color.setHSL((time * 0.4) % 1, 0.8, 0.7));
  }
  for (const g of vis.bps.values()) for (const o of g.children) if (o.isSprite) o.position.y = (o.userData.bob === 0 ? 1.6 : 0.75) + Math.sin(time * 2.5 + o.userData.bob) * 0.08;
  renderer.render(scene, camera);
});

// Start: Hintergrund-Land anzeigen und Menü öffnen
newGame('sandbox', menuTheme, true);
G = null; // Menü zeigt noch kein laufendes Spiel
openMenu();

// Kleine Debug-Schnittstelle (für Tests in der Browser-Konsole)
window.hexwelt = {
  get state() { return G; },
  camera, rig, setRig,
  validate: (q, r, rot) => validate(G.queue[0], q, r, rot),
  reward() { const u = grantUnique(); updateHUD(); showRewardCard(u); },
  placeAt(q, r, rot = 0) { G.rot = rot; ghostHex = [q, r]; tryPlace(); },
};
