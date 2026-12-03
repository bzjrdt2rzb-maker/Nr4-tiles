import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { key, parseKey, hexToWorld, worldToHex, rotate, neighbors, DIRS } from './hex.js';
import { Builder, mulberry32 } from './geo.js';
import { THEMES, getTheme, pickRandomTheme } from './themes/index.js';
import { drawPiece, pieceLabel } from './ui.js';

const LAND_H = 0.3;
const MAX_OPEN_BLUEPRINTS = 2;
const START_ENERGY = 20;
const REWARD_FIRST = 50;
const $ = (id) => document.getElementById(id);

// ---------------- Speicher (robust gegen blockierten localStorage) ----------------
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* egal */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* egal */ } },
};

// ---------------- Three.js Grundgerüst ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('app').appendChild(renderer.domElement);
const dom = renderer.domElement;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 14, 12);

const controls = new MapControls(camera, dom);
controls.enableDamping = true;
controls.dampingFactor = 0.12;
controls.minDistance = 6;
controls.maxDistance = 45;
controls.minPolarAngle = 0.35;
controls.maxPolarAngle = 1.15;
controls.screenSpacePanning = false;

const hemi = new THREE.HemisphereLight('#ffffff', '#8796b8', 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 });
sun.shadow.bias = -0.0005;
scene.add(sun, sun.target);

const world = new THREE.Group();
scene.add(world);
const decoMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

// ---------------- Theme-abhängige Ressourcen ----------------
let T = null;          // aktuelles Land
let terrainMats = {};
const hexGeoms = {};
let ambient = null;
const iconTex = {};

function hexGeom(h) {
  if (!hexGeoms[h]) hexGeoms[h] = new THREE.CylinderGeometry(0.97, 0.97, h, 6).translate(0, h / 2, 0);
  return hexGeoms[h];
}
const heightOf = (type) => (T.terrains[type]?.height ?? LAND_H);

function applyTheme(theme) {
  T = theme;
  scene.background = new THREE.Color(theme.background);
  scene.fog = new THREE.Fog(theme.background, 40, 90);
  for (const m of Object.values(terrainMats)) m.forEach((x) => x.dispose());
  terrainMats = {};
  for (const [k, t] of Object.entries(theme.terrains)) {
    const top = new THREE.MeshLambertMaterial({ color: t.color });
    const side = new THREE.MeshLambertMaterial({ color: t.side });
    terrainMats[k] = [side, top, side];
  }
  const ub = theme.uniqueBase || { color: '#e6eef8', side: '#7a5a4c' };
  terrainMats.unique = [new THREE.MeshLambertMaterial({ color: ub.side }), new THREE.MeshLambertMaterial({ color: ub.color }), new THREE.MeshLambertMaterial({ color: ub.side })];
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

const SHAPES = [
  [[[0, 0]], 18],
  [[[0, 0], [1, 0]], 30],
  [[[-1, 0], [0, 0], [1, 0]], 18],
  [[[0, 0], [1, 0], [0, 1]], 20],
  [[[-1, 0], [0, 0], [1, -1]], 14],
];

function randomType() {
  return weighted(Object.entries(T.terrains).map(([k, t]) => [k, t.weight]));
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
  if (Math.random() < 0.07) return { kind: 'rainbow', cells: [[0, 0, 'rainbow']] };
  const shape = weighted(SHAPES);
  const main = randomType();
  const mixed = shape.length > 1 && Math.random() < 0.25;
  return {
    kind: 'terrain',
    cells: shape.map(([q, r], i) => [q, r, mixed && i === shape.length - 1 ? randomType() : main]),
  };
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
  controls.target.set(0, 0, 0);
  camera.position.set(0, 14, 12);
  if (!preview) { updateHUD(); save(); }
}

// ---------- Serialisierung (Undo + Speichern) ----------
function serialize() {
  return JSON.stringify({
    themeId: G.themeId, mode: G.mode, score: G.score, energy: G.energy, placed: G.placed, over: G.over,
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
  if (G.mode !== 'sandbox' || !G.history.length) return;
  deserialize(G.history.pop(), true);
  rebuildAll();
  updateHUD();
  save();
}
function save() { if (G) store.set('hexwelt-save-' + G.mode, serialize()); }

// ---------------- Visuals ----------------
function disposeObj(o) {
  o.traverse((c) => { if (c.isMesh && c.geometry && c.userData.ownGeo) c.geometry.dispose(); });
}

function makeCellVisual(cell) {
  const t = cell.type === 'unique' ? T.uniques.find((u) => u.id === cell.uid) : T.terrains[cell.type];
  const g = new THREE.Group();
  const h = heightOf(cell.type);
  const base = new THREE.Mesh(hexGeom(h), terrainMats[cell.type]);
  base.receiveShadow = true;
  g.add(base);
  if (!cell.sup) {
    const b = new Builder();
    if (cell.type === 'unique') t.build(b, mulberry32(cell.seed), h); else t.deco(b, mulberry32(cell.seed), h);
    const geo = b.build();
    if (geo) {
      const m = new THREE.Mesh(geo, decoMat);
      m.castShadow = true; m.receiveShadow = true; m.userData.ownGeo = true;
      g.add(m);
    }
  }
  const { x, z } = hexToWorld(cell.q, cell.r);
  g.position.set(x, 0, z);
  return g;
}

function setCellVisual(cell, animate) {
  const k = key(cell.q, cell.r);
  const old = vis.cells.get(k);
  if (old) { world.remove(old); disposeObj(old); }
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
  const geo = b.build();
  const frame = new THREE.Mesh(geo, decoMat);
  frame.castShadow = true; frame.receiveShadow = true; frame.userData.ownGeo = true;
  g.add(frame);
  // Symbol des Bauplan-Ziels über dem Bauplan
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
  return piece.cells.map(([dq, dr, t]) => {
    const [a, b] = rotate(dq, dr, rot);
    return { q: q + a, r: r + b, type: t };
  });
}

function validate(piece, q, r, rot) {
  const cells = placedCells(piece, q, r, rot);
  const own = new Set(cells.map((c) => key(c.q, c.r)));
  let touching = false;
  for (const c of cells) {
    const ex = G.cells.get(key(c.q, c.r));
    if (piece.kind === 'blueprint') {
      if (ex) return { ok: false, cells, reason: 'Der Bauplan braucht freie Felder' };
    } else if (ex) {
      if (ex.type != null) return { ok: false, cells, reason: 'Feld ist schon belegt' };
      const need = ex.slot.need;
      if (c.type !== 'rainbow' && c.type !== need) return { ok: false, cells, reason: `Hier passt nur ${T.terrains[need].icon} ${T.terrains[need].name}` };
      c.slot = true;
      touching = true;
    }
    for (const [nq, nr] of neighbors(c.q, c.r)) {
      const nk = key(nq, nr);
      if (!own.has(nk) && G.cells.has(nk)) touching = true;
    }
  }
  if (!touching) return { ok: false, cells, reason: 'Muss an dein Land angrenzen' };
  return { ok: true, cells };
}

const uniqueDef = (cell) => T.uniques.find((u) => u.id === cell.uid);
// Punkte für eine Kante zwischen zwei Feldern
function edgePoints(a, b) {
  if (a.type == null || b.type == null) return 0;
  if (a.type === 'unique' && b.type === 'unique') return 0;
  if (a.type === 'unique') { const u = uniqueDef(a); return u && u.likes === b.type ? u.mult : 0; }
  if (b.type === 'unique') { const u = uniqueDef(b); return u && u.likes === a.type ? u.mult : 0; }
  return a.type === b.type ? 1 : 0;
}

function resolveRainbow(c) {
  const ex = G.cells.get(key(c.q, c.r));
  if (ex && ex.slot) return ex.slot.need;
  const counts = {};
  for (const [nq, nr] of neighbors(c.q, c.r)) {
    const n = G.cells.get(key(nq, nr));
    if (n && n.type && n.type !== 'unique') counts[n.type] = (counts[n.type] || 0) + 1;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best ? best[0] : T.defaultType;
}

function tryPlace() {
  if (!G || G.over || !ghostHex) return;
  const piece = G.queue[0];
  const res = validate(piece, ghostHex[0], ghostHex[1], G.rot);
  if (!res.ok) { toast(res.reason); shakeGhost(); return; }
  pushHistory();

  let points = 0, bonus = 0, bonusEnergy = 0;
  const center = centroid(res.cells.map((c) => [c.q, c.r]));

  if (piece.kind === 'blueprint') {
    const id = ++G.bpCounter;
    const bp = { id, superId: piece.superId, seed: rint(1e9), cells: res.cells.map((c) => [c.q, c.r, c.type]), done: false };
    G.blueprints[id] = bp;
    for (const c of res.cells) G.cells.set(key(c.q, c.r), { q: c.q, r: c.r, type: null, slot: { bp: id, need: c.type }, seed: rint(1e9) });
    setBlueprintVisual(bp);
  } else {
    const newKeys = new Set(res.cells.map((c) => key(c.q, c.r)));
    const touched = new Set();
    for (const c of res.cells) {
      const type = c.type === 'rainbow' ? resolveRainbow(c) : c.type;
      c.final = type;
      const k = key(c.q, c.r);
      const ex = G.cells.get(k);
      if (ex) { ex.type = type; touched.add(ex.slot.bp); } else G.cells.set(k, { q: c.q, r: c.r, type, seed: rint(1e9), ...(piece.kind === 'unique' ? { uid: piece.uniqueId } : {}) });
      setCellVisual(G.cells.get(k), true);
    }
    for (const c of res.cells) {
      for (const [nq, nr] of neighbors(c.q, c.r)) {
        const nk = key(nq, nr);
        if (newKeys.has(nk)) continue;
        const n = G.cells.get(nk);
        if (n) points += edgePoints(G.cells.get(key(c.q, c.r)), n);
      }
    }
    for (const id of touched) {
      const bp = G.blueprints[id];
      const complete = bp.cells.every(([q, r]) => G.cells.get(key(q, r)).type != null);
      if (complete) {
        bp.done = true;
        const def = T.supers.find((s) => s.id === bp.superId);
        for (const [q, r] of bp.cells) { const cell = G.cells.get(key(q, r)); cell.sup = id; setCellVisual(cell, false); }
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
  }

  G.score += points + bonus;
  if (points + bonus > 0) floatText(center.x, center.z, `+${points + bonus}`);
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
    if (reward) setTimeout(() => showRewardCard(reward), bonus ? 1600 : 500);
  }
}

// ---------------- Einzigartige Felder (Belohnungen) ----------------
function grantUnique() {
  const all = T.uniques || [];
  if (!all.length) return null;
  const fresh = all.filter((u) => !G.uniquesGot.includes(u.id));
  const u = (fresh.length ? fresh : all)[rint(fresh.length ? fresh.length : all.length)];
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
  const obj = makeCellVisual({ q: 0, r: 0, type: 'unique', uid: u.id, seed: 7 });
  card3d.sc.add(obj);
  card3d.obj = obj;
  const w = cv.clientWidth || 260, h = cv.clientHeight || 220;
  card3d.r.setSize(w, h, false);
  card3d.cam.aspect = w / h;
  card3d.cam.updateProjectionMatrix();
  confettiCard();
}
function confettiCard() { const el = $('rwCard'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function closeReward() { $('reward').classList.add('hidden'); }

function rotatePiece(dir = 1) {
  if (!G || G.over) return;
  G.rot = (G.rot + dir + 6) % 6;
  rebuildGhost();
  updateHUD();
}

// ---------------- Geist-Vorschau ----------------
const ghostMats = { valid: null, invalid: null };
let ghostRainbowMats = [];
function rebuildGhost() {
  if (vis.ghost) { scene.remove(vis.ghost); vis.ghost.traverse((o) => { if (o.material && o.userData.ownMat) o.material.dispose(); if (o.geometry && o.userData.ownGeo) o.geometry.dispose(); }); vis.ghost = null; }
  ghostRainbowMats = [];
  $('btnPlace').classList.toggle('hidden', !(ghostHex && lastPointerType !== 'mouse' && G && !G.over));
  if (!G || G.over || !ghostHex) return;
  const piece = G.queue[0];
  const res = validate(piece, ghostHex[0], ghostHex[1], G.rot);
  const g = new THREE.Group();
  for (const c of res.cells) {
    const { x, z } = hexToWorld(c.q, c.r);
    let color;
    if (piece.kind === 'blueprint') color = T.slotColor;
    else if (c.type === 'rainbow') color = '#ff8080';
    else if (c.type === 'unique') color = '#ffd86b';
    else color = T.terrains[c.type].color;
    const mat = new THREE.MeshLambertMaterial({ color, transparent: true, opacity: 0.82, emissive: res.ok ? '#000000' : '#aa0000', emissiveIntensity: 0.6 });
    const mesh = new THREE.Mesh(hexGeom(LAND_H), mat);
    mesh.userData.ownMat = true;
    mesh.position.set(x, 0, z);
    g.add(mesh);
    if (c.type === 'rainbow') ghostRainbowMats.push(mat);
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = (Math.PI / 180) * (60 * i + 30);
      pts.push(new THREE.Vector3(x + Math.cos(a) * 0.97, LAND_H + 0.02, z + Math.sin(a) * 0.97));
    }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: res.ok ? '#2fe36b' : '#ff3b3b' }));
    line.userData.ownGeo = true; line.userData.ownMat = true;
    g.add(line);
    const icon = piece.kind === 'blueprint' ? T.terrains[c.type].icon : c.type === 'rainbow' ? '🌈' : c.type === 'unique' ? T.uniques.find((u) => u.id === piece.uniqueId).icon : null;
    if (icon) {
      const sp = new THREE.Sprite(iconTexture(icon));
      sp.scale.set(0.6, 0.6, 1);
      sp.position.set(x, LAND_H + 0.5, z);
      g.add(sp);
    }
  }
  g.userData.ok = res.ok;
  scene.add(g);
  vis.ghost = g;
}

let shakeT = 0;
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
  el.style.top = ((1 - v.y) / 2) * window.innerHeight + (cls ? 28 : 0) + 'px';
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

$('btnSandbox').onclick = () => startNew('sandbox');
$('btnScore').onclick = () => startNew('score');
$('cont-sandbox').onclick = () => continueSaved('sandbox');
$('cont-score').onclick = () => continueSaved('score');
$('btnResume').onclick = closeMenu;
$('btnMenu').onclick = openMenu;
$('btnRotate').onclick = () => rotatePiece(1);
$('btnUndo').onclick = undo;
$('btnPlace').onclick = tryPlace;
$('goAgain').onclick = () => startNew('score');
$('goMenu').onclick = () => { $('gameover').classList.add('hidden'); openMenu(); };
$('curWrap').onclick = () => rotatePiece(1);
$('rwClaim').onclick = closeReward;

// ---------------- Eingabe ----------------
const raycaster = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -LAND_H);
const ndc = new THREE.Vector2();
const hit = new THREE.Vector3();
let lastPointerType = 'mouse';

function hexAt(clientX, clientY) {
  const r = dom.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  if (!raycaster.ray.intersectPlane(plane, hit)) return null;
  return worldToHex(hit.x, hit.z);
}

const pointers = new Set();
let down = null;
dom.addEventListener('pointerdown', (e) => {
  pointers.add(e.pointerId);
  lastPointerType = e.pointerType;
  down = pointers.size === 1 ? { x: e.clientX, y: e.clientY, button: e.button, moved: false } : null;
});
dom.addEventListener('pointermove', (e) => {
  if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down.moved = true;
  if (e.pointerType === 'mouse' && pointers.size === 0 && G && !G.over) {
    lastPointerType = 'mouse';
    const h = hexAt(e.clientX, e.clientY);
    if (h && (!ghostHex || h[0] !== ghostHex[0] || h[1] !== ghostHex[1])) { ghostHex = h; rebuildGhost(); }
  }
});
function endPointer(e) {
  pointers.delete(e.pointerId);
  if (e.type !== 'pointerup' || !down || down.moved || !G || G.over) { if (pointers.size === 0) down = null; return; }
  const d = down;
  down = null;
  if (d.button === 2) { rotatePiece(1); return; }
  const h = hexAt(e.clientX, e.clientY);
  if (!h) return;
  if (e.pointerType === 'mouse') {
    ghostHex = h;
    tryPlace();
  } else if (ghostHex && ghostHex[0] === h[0] && ghostHex[1] === h[1]) {
    tryPlace();
  } else {
    ghostHex = h;
    rebuildGhost();
  }
}
dom.addEventListener('pointerup', endPointer);
dom.addEventListener('pointercancel', endPointer);
dom.addEventListener('pointerleave', (e) => {
  if (e.pointerType === 'mouse' && ghostHex && pointers.size === 0) { ghostHex = null; rebuildGhost(); }
});
dom.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  if (!G) return;
  if (!$('reward').classList.contains('hidden')) { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') closeReward(); return; }
  if (e.key === 'r' || e.key === 'R') rotatePiece(e.shiftKey ? -1 : 1);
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
let time = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;
  controls.update();
  updateAnims(dt);
  const tgt = controls.target;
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
    vis.ghost.position.set(ox, 0.35 + Math.sin(time * 4) * 0.06, 0);
    ghostRainbowMats.forEach((m) => m.color.setHSL((time * 0.4) % 1, 0.8, 0.65));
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
  camera, controls,
  validate: (q, r, rot) => validate(G.queue[0], q, r, rot),
  reward() { const u = grantUnique(); updateHUD(); showRewardCard(u); },
  placeAt(q, r, rot = 0) { G.rot = rot; ghostHex = [q, r]; tryPlace(); },
};
