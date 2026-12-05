// Land Australien: rotes Outback mit Spinifex und Kängurus, Eukalyptuswälder mit Koalas, weite Schaf-Stationen mit Windpumpen,
// Kleinstädte mit Veranda und Wellblech, das türkise Riff und rote Felsketten mit Schluchten.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, shade, lying, steam } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, lerpP, TRI, LINE3, BENT, RHOMB, L, withRimOf, flatPad,
  person, quad, palm, bush, boat, fence, townDeco, mountainDeco,
} from './common.js';

const RED = ['#b8582e', '#a84a26', '#c8683a'], SPINIFEX = ['#b8a860', '#a89a54', '#c8b870'], GUM = ['#7a9a7a', '#6a8a6a', '#8aa88a', '#5e7e60'];
const GUM_TRUNK = '#e8e0d4', TIN = '#a8b0b4', TIN_D = '#8a9296', REEF = '#28b8c0', CORAL = ['#f07a6a', '#f0b040', '#c050a0', '#6ac0e0', '#f0e0a0'];
const SHIRTS = ['#3a6a9a', '#c8a050', '#6a8a4a', '#e8e0d0', '#a84a3a', '#2a4a6a'];
const aussie = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: SHIRTS, hat: pick(rng, ['#8a6a44', '#c8a878', '#5a4a3a']), hatShape: 'wide' });

function gumTree(b, x, y, z, s, rng) {
  // Eukalyptus: heller, glatter Stamm mit Gabelungen, lockere graugrüne Kronenballen
  const h = (0.45 + rng() * 0.2) * s, a0 = rng() * 6;
  rod(b, GUM_TRUNK, x, y, z, x, y + h * 0.6, z, 0.05 * s, 'cyl8');
  for (let k = 0; k < 3; k++) {
    const a = a0 + k * 2.1, e = loc(x, z, a, 0.12 * s, 0), ey = y + h * (0.9 + 0.15 * k);
    rod(b, GUM_TRUNK, x, y + h * 0.55, z, e.x, ey, e.z, 0.03 * s, 'cyl6');
    b.add('puff', pick(rng, GUM), e.x, ey + 0.04 * s, e.z, 0.22 * s, 0.13 * s, 0.2 * s, rng() * 6);
  }
}
function kangaroo(b, x, y, z, ry, s) {
  const C = '#b8805a';
  b.add('sphere', C, x, y + 0.11 * s, z, 0.1 * s, 0.17 * s, 0.12 * s, ry, -0.4);
  const h = loc(x, z, ry, 0, 0.05 * s); b.add('sphere', C, h.x, y + 0.24 * s, h.z, 0.055 * s, 0.06 * s, 0.08 * s, ry);
  for (const k of [-1, 1]) { const e = loc(h.x, h.z, ry, k * 0.02 * s, -0.01 * s); b.add('cone4', C, e.x, y + 0.26 * s, e.z, 0.02 * s, 0.05 * s, 0.012 * s, ry); const f = loc(x, z, ry, k * 0.04 * s, 0.01 * s); b.add('box', shade(C, 0.8), f.x, y, f.z, 0.025 * s, 0.02 * s, 0.1 * s, ry); }
  const t = loc(x, z, ry, 0, -0.06 * s), te = loc(x, z, ry, 0, -0.2 * s); rod(b, C, t.x, y + 0.06 * s, t.z, te.x, y + 0.01 * s, te.z, 0.03 * s, 'cyl6');
}
function koala(b, x, y, z, ry, s) {
  b.add('sphere', '#8a8a8a', x, y, z, 0.09 * s, 0.11 * s, 0.08 * s, ry);
  const h = loc(x, z, ry, 0, 0.02 * s); b.add('sphere', '#9a9a9a', h.x, y + 0.09 * s, h.z, 0.08 * s, 0.07 * s, 0.07 * s, ry);
  for (const k of [-1, 1]) { const e = loc(h.x, h.z, ry, k * 0.045 * s, -0.01 * s); b.add('sphere', '#b8b8b8', e.x, y + 0.12 * s, e.z, 0.04 * s, 0.04 * s, 0.02 * s, ry); }
  const n = loc(h.x, h.z, ry, 0, 0.04 * s); b.add('sphere', '#2a2a2a', n.x, y + 0.085 * s, n.z, 0.025 * s, 0.03 * s, 0.02 * s, ry);
}
function emu(b, x, y, z, ry, s) {
  for (const k of [-1, 1]) { const f = loc(x, z, ry, k * 0.025 * s, 0); rod(b, '#5a4a3a', f.x, y, f.z, f.x, y + 0.14 * s, f.z, 0.012 * s); }
  b.add('puff', '#5a4a3a', x, y + 0.17 * s, z, 0.12 * s, 0.1 * s, 0.16 * s, ry);
  const n = loc(x, z, ry, 0, 0.06 * s), hp = loc(x, z, ry, 0, 0.08 * s);
  rod(b, '#6a7a8a', n.x, y + 0.19 * s, n.z, hp.x, y + 0.32 * s, hp.z, 0.02 * s);
  b.add('sphere', '#4a4a4a', hp.x, y + 0.33 * s, hp.z, 0.03 * s, 0.03 * s, 0.045 * s, ry);
}
function queenslander(b, x, y, z, ry, rng, s = 1) {
  // Holzhaus auf Stelzen mit umlaufender Veranda und Wellblechdach
  const C = pick(rng, ['#f0ece0', '#e8e0c8', '#d8e4e0', '#f4e8d0']), w = (0.28 + rng() * 0.06) * s, d = 0.24 * s, st = 0.05 * s, h = 0.14 * s;
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = loc(x, z, ry, lx * w * 0.5, lz * d * 0.5); rod(b, '#8a7a6a', p.x, y, p.z, p.x, y + st, p.z, 0.02 * s, 'box'); }
  b.add('box', '#8a6a4a', x, y + st, z, w + 0.06 * s, 0.015, d + 0.06 * s, ry);
  b.add('box', C, x, y + st + 0.015, z, w * 0.8, h, d * 0.75, ry);
  for (let k = 0; k <= 4; k++) { const p = loc(x, z, ry, -w / 2 - 0.02 + (w + 0.04) * k / 4, d / 2 + 0.025); rod(b, '#f4f4f0', p.x, y + st + 0.015, p.z, p.x, y + st + h + 0.01, p.z, 0.008); }
  { const p = loc(x, z, ry, 0, d / 2 + 0.025); b.add('box', '#f4f4f0', p.x, y + st + 0.05, p.z, w + 0.04, 0.008, 0.008, ry); }
  { const p = loc(x, z, ry, 0, d * 0.375 + 0.003); b.add('box', pick(rng, ['#2a6a4a', '#8a3a2a', '#2a4a6a']), p.x, y + st + 0.015, p.z, 0.06, 0.1 * s, 0.01, ry); }
  b.add('cone4', pick(rng, [TIN, '#a83a2a', '#3a6a4a']), x, y + st + h + 0.012, z, (w + 0.08 * s) * 1.414, 0.12 * s, (d + 0.08 * s) * 1.414, ry + Math.PI / 4);
  { const t = loc(x, z, ry, 0.12 * s, -0.2 * s); b.add('cyl16', '#6a8a7a', t.x, y, t.z, 0.08, 0.14, 0.08); }
}
function windpump(b, x, y, z, s, rng) {
  const H = 0.62 * s;
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(b, '#8a8a8a', x + lx * 0.07 * s, y, z + lz * 0.07 * s, x, y + H, z, 0.01 * s);
  for (let k = 1; k < 4; k++) { const r = 0.07 * s * (1 - k / 4); b.add('box', '#8a8a8a', x, y + H * k / 4, z, r * 2, 0.006, r * 2); }
  const a = rng() * 6, hub = loc(x, z, a, 0, 0.04 * s);
  for (let k = 0; k < 14; k++) { const t = (k / 14) * 6.283; b.add('box', '#c8ccd0', hub.x, y + H + Math.cos(t) * 0.07 * s, hub.z, 0.012, 0.13 * s, 0.035 * s, a + Math.PI / 2, 0, t); }
  const tl = loc(x, z, a, 0, -0.14 * s); b.add('box', '#c8ccd0', tl.x, y + H, tl.z, 0.006, 0.08 * s, 0.14 * s, a);
  b.add('cyl16', '#9a9a9a', x + 0.18 * s, y, z, 0.24 * s, 0.08 * s, 0.24 * s); b.add('cyl16', '#5a8a9a', x + 0.18 * s, y + 0.081 * s, z, 0.22 * s, 0.004, 0.22 * s);
}
function ute(b, x, y, z, ry, s, rng) {
  const C = pick(rng, ['#e8e8e8', '#c83a2a', '#3a5a8a', '#d8b040']);
  b.add('box', C, x, y + 0.04 * s, z, 0.14 * s, 0.06 * s, 0.32 * s, ry);
  const c = loc(x, z, ry, 0, 0.04 * s); b.add('box', C, c.x, y + 0.1 * s, c.z, 0.13 * s, 0.06 * s, 0.11 * s, ry); b.add('box', '#3a4a5a', loc(c.x, c.z, ry, 0, 0.056 * s).x, y + 0.11 * s, loc(c.x, c.z, ry, 0, 0.056 * s).z, 0.11 * s, 0.04 * s, 0.004, ry);
  const bb = loc(x, z, ry, 0, 0.16 * s); b.add('box', '#3a3a3a', bb.x, y + 0.03 * s, bb.z, 0.15 * s, 0.05 * s, 0.03 * s, ry);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = loc(x, z, ry, sx * 0.07 * s, sz * 0.1 * s); lying(b, 'cyl16', '#1a1a1a', w.x, y + 0.03 * s, w.z, 0.06 * s, 0.025 * s, ry); }
}

// ---------- Deko pro Feldart ----------
function decoOutback(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 12 + 4 * c.grow); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, SPINIFEX), x, top - 0.01, z, 0.12, 0.07, 0.11, rng() * 6); }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); b.add('boulder', pick(rng, RED), x, top - 0.01, z, 0.07, 0.05, 0.06, rng() * 6); }
  if (rng() < 0.5) { const [x, z] = c.pt(); b.add('cone8', '#c87a4a', x, top, z, 0.12, 0.3, 0.12); }
  if (c.frac >= 0.5 && rng() < 0.5) { const [x, z] = c.pt(); kangaroo(b, x, top, z, rng() * 6, 1); }
  if (c.level === 6) { const [x, z] = c.pt(); gumTree(b, x, top, z, 0.8, rng); }
}
function decoGum(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 5 : count(c, c.level >= 3 ? 5 : 4);
  for (const [x, z] of spreadIn(c, n, 0.32)) gumTree(b, x, top, z, 1.1 + 0.3 * c.grow, rng);
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); bush(b, x, top, z, 0.8, rng, GUM); }
  for (let i = 0; i < count(c, 3); i++) { const [x, z] = c.pt(); b.add('box', '#d8ccb8', x, top + 0.01, z, 0.18, 0.02, 0.03, rng() * 6); }
}
function decoStation(b, c) {
  const { rng, top } = c;
  for (let i = 0; i < count(c, 2 + c.grow); i++) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.8, { body: '#ecebe4', head: '#d8d4cc', wool: true }); }
  for (let i = 0; i < count(c, 6); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, ['#b8a860', '#a89a50']), x, top, z, 0.08, 0.04, 0.08); }
  if (c.frac === 1) { fence(b, c, -0.6, 0.3, 0.6, 0.3, '#8a7a6a', 6); if (rng() < 0.5) { const [x, z] = c.pt(); windpump(b, x, top, z, 1, rng); } }
  if (c.level === 6) { const [x, z] = c.pt(); aussie(b, x, top, z, rng); }
}
function decoTown(b, c) {
  townDeco(b, c, 'town', {
    road: '#5a5654', edge: '#b8946a',
    house: (b2, x, y, z, ry, g, rng) => queenslander(b2, x, y, z, ry, rng, 1 + 0.3 * g),
    plaza: (b2, x, y, z) => { rod(b2, '#8a8a8a', x, y, z, x, y + 0.5, z, 0.012); b2.add('box', '#2a3a8a', x + 0.06, y + 0.44, z, 0.12, 0.07, 0.004); },
    street: (b2, x, y, z, rng) => (rng() < 0.4 ? ute(b2, x, y, z, rng() * 6, 0.9, rng) : aussie(b2, x, y, z, rng, 0.65)),
  });
}
function decoReef(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 1.3, { hull: '#f4f4f0', inner: '#d8d0c0', sail: '#f4f4f0' }); return; }
  for (let i = 0; i < count(c, 5); i++) { const [x, z] = c.pt(); b.add('puff', pick(rng, CORAL), x, top - 0.06, z, 0.12, 0.06, 0.1, rng() * 6); }
  if (c.frac >= 0.5 && rng() < 0.3) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 0.9, { hull: '#f4f4f0', person: pick(rng, SHIRTS), rng }); }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.raw(), g = c.ground(x, z); if (g.s < 0.5 && g.s > 0.05) palm(b, x, g.h, z, 0.75, rng, { frond: '#3a8a3a' }); }
}
function decoRanges(b, c) {
  mountainDeco(b, c, {
    near: ['gum', 'outback'],
    foot: (b2, x, y, z, rng) => (rng() < 0.5 ? gumTree(b2, x, y, z, 0.7, rng) : b2.add('puff', pick(rng, SPINIFEX), x, y, z, 0.12, 0.07, 0.11)),
    rock: (b2, x, y, z, rng) => { const s = 0.07 + rng() * 0.1; b2.add('boulder', pick(rng, RED), x, y - 0.02, z, s, s * 0.7, s, rng() * 6); },
  });
}
const edgeDeco = {
  gum(b, rng, x, z, ang, top, big, ctx) { if (rng() < 0.5) return; const g = ctx.ground(x, z); if (g.s > 0.05 || g.e > 0.05) return; gumTree(b, x, g.h, z, big ? 1 : 0.85, rng); },
};

// ---------- Speziallandschaften ----------
function buildMonolith(b, pts, rng, ctx) {
  // roter Inselberg: gewaltiger abgerundeter Felsblock, Wasserlöcher am Fuß, Kängurus im Abendlicht
  const m = centroid(pts), y = gh(ctx, m.x, m.z) - 0.1;
  b.add('sphere', '#b8582e', m.x, y + 0.1, m.z, 1.6, 0.8, 0.9, axis(pts[0], pts[1]));
  b.add('box', '#b8582e', m.x, y - 0.05, m.z, 1.4, 0.3, 0.8, axis(pts[0], pts[1]));
  for (let k = 0; k < 8; k++) { const p = loc(m.x, m.z, axis(pts[0], pts[1]), -0.6 + k * 0.17, 0.38); b.add('box', '#9a4a26', p.x, y + 0.08, p.z, 0.03, 0.3, 0.06, axis(pts[0], pts[1])); }
  { const w = loc(m.x, m.z, axis(pts[0], pts[1]), 0.4, 0.62); b.add('cyl16', '#4a7a8a', w.x, gh(ctx, w.x, w.z) + 0.002, w.z, 0.3, 0.006, 0.2); }
  for (let k = 0; k < 4; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6); if (Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.7) kangaroo(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 1.1); }
  for (let k = 0; k < 14; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.62); if (Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.75) b.add('puff', pick(rng, SPINIFEX), p.x + x, gh(ctx, p.x + x, p.z + z) - 0.01, p.z + z, 0.12, 0.07, 0.11); }
}
function buildRoadTrain(b, pts, rng, ctx) {
  // Road Train: Zugmaschine mit Kuhfänger und drei Anhängern auf roter Piste, Staubwolke, Raststation
  const a = loc(pts[0].x, pts[0].z, axis(pts[0], pts[2]), -0.6, 0), e = loc(pts[2].x, pts[2].z, axis(pts[0], pts[2]), 0.6, 0), ry = axis(a, e);
  for (let k = 0; k < 10; k++) { const q = lerpP(a, e, (k + 0.5) / 10); b.add('box', '#c8784a', q.x, gh(ctx, q.x, q.z) + 0.003, q.z, Math.hypot(e.x - a.x, e.z - a.z) / 10 + 0.02, 0.006, 0.22, ry); }
  const C = pick(rng, ['#c83a2a', '#2a5a9a', '#e8e8e8']);
  { const q = lerpP(a, e, 0.78), y = gh(ctx, q.x, q.z); b.add('box', C, q.x, y + 0.04, q.z, 0.22, 0.16, 0.13, ry); b.add('box', '#3a4a5a', loc(q.x, q.z, ry, 0.111, 0).x, y + 0.13, loc(q.x, q.z, ry, 0.111, 0).z, 0.004, 0.06, 0.11, ry); b.add('box', '#c8c8c8', loc(q.x, q.z, ry, 0.13, 0).x, y + 0.02, loc(q.x, q.z, ry, 0.13, 0).z, 0.03, 0.1, 0.15, ry); for (const sd of [-1, 1]) rod(b, '#c8c8c8', loc(q.x, q.z, ry, -0.08, sd * 0.06).x, y + 0.1, loc(q.x, q.z, ry, -0.08, sd * 0.06).z, loc(q.x, q.z, ry, -0.08, sd * 0.06).x, y + 0.32, loc(q.x, q.z, ry, -0.08, sd * 0.06).z, 0.012); }
  for (let k = 0; k < 3; k++) { const q = lerpP(a, e, 0.6 - k * 0.2), y = gh(ctx, q.x, q.z); b.add('box', k % 2 ? '#c8c8c8' : '#a8a8a8', q.x, y + 0.04, q.z, 0.36, 0.14, 0.13, ry); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = loc(q.x, q.z, ry, sx * 0.12, sz * 0.07); lying(b, 'cyl16', '#1a1a1a', w.x, y + 0.03, w.z, 0.06, 0.02, ry + Math.PI / 2); } }
  { const q = lerpP(a, e, 0.08), y = gh(ctx, q.x, q.z); for (let k = 0; k < 5; k++) b.add('puff', '#c89a7a', q.x + (rng() - 0.5) * 0.2, y + 0.06 + k * 0.05, q.z + (rng() - 0.5) * 0.2, 0.22, 0.12, 0.2); }
  { const p = loc(pts[1].x, pts[1].z, ry, 0, -0.45), y = footing(b, ctx, p.x, p.z, 0.34, 0.24, ry); b.add('box', '#e8e0d0', p.x, y, p.z, 0.34, 0.14, 0.24, ry); b.add('box', TIN, p.x, y + 0.14, p.z, 0.44, 0.02, 0.34, ry, 0.08); rod(b, '#c8c8c8', loc(p.x, p.z, ry, 0, 0.25).x, y, loc(p.x, p.z, ry, 0, 0.25).z, loc(p.x, p.z, ry, 0, 0.25).x, y + 0.16, loc(p.x, p.z, ry, 0, 0.25).z, 0.03, 'box'); }
}
function buildKoalas(b, pts, rng, ctx) {
  // Koala-Reservat: Eukalyptusriesen mit Koalas in den Astgabeln, Holzsteg, Besucher
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.55)) {
    const X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z);
    gumTree(b, X, y, Z, 1.7, rng);
    const a = rng() * 6, e = loc(X, Z, a, 0.04, 0); koala(b, e.x, y + 0.6, e.z, a, 1.1);
  }
  const a = loc(pts[0].x, pts[0].z, axis(pts[0], pts[2]), 0, 0.4), e = loc(pts[2].x, pts[2].z, axis(pts[0], pts[2]), 0, 0.4), ry = axis(a, e);
  for (let k = 0; k < 8; k++) { const q = lerpP(a, e, (k + 0.5) / 8), y = gh(ctx, q.x, q.z) + 0.06; b.add('box', '#8a6a44', q.x, y, q.z, Math.hypot(e.x - a.x, e.z - a.z) / 8 + 0.01, 0.02, 0.14, ry); for (const sd of [-1, 1]) rod(b, '#6a4a2a', loc(q.x, q.z, ry, 0, sd * 0.07).x, y - 0.06, loc(q.x, q.z, ry, 0, sd * 0.07).z, loc(q.x, q.z, ry, 0, sd * 0.07).x, y + 0.1, loc(q.x, q.z, ry, 0, sd * 0.07).z, 0.008); }
  for (let k = 0; k < 4; k++) { const q = lerpP(a, e, 0.2 + k * 0.2); aussie(b, q.x, gh(ctx, q.x, q.z) + 0.07, q.z, rng, 0.6); }
}
function buildCampfire(b, pts, rng, ctx) {
  // Buschcamp: Wohnwagen, Zelt, Lagerfeuer mit Teekessel, Campingstühle, Geländewagen
  const m = centroid(pts), y = gh(ctx, m.x, m.z);
  for (let k = 0; k < 7; k++) { const p = loc(m.x, m.z, k * 0.9, 0.1, 0); b.add('boulder', '#7a6a5a', p.x, y, p.z, 0.05, 0.04, 0.05); }
  b.add('cone8', '#ff9a30', m.x, y, m.z, 0.1, 0.16, 0.1); b.add('cone8', '#ffd060', m.x, y, m.z, 0.06, 0.1, 0.06);
  rod(b, '#3a3a3a', m.x - 0.1, y, m.z, m.x - 0.1, y + 0.2, m.z, 0.008); rod(b, '#3a3a3a', m.x - 0.1, y + 0.2, m.z, m.x, y + 0.2, m.z, 0.008); b.add('cyl16', '#5a5a5a', m.x, y + 0.13, m.z, 0.06, 0.06, 0.06);
  steam(b, m.x, y + 0.2, m.z, rng, 4, 0.6, '#b8b8b8');
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, k * 2.1 + 0.5, 0.25, 0); b.add('box', pick(rng, SHIRTS), p.x, y + 0.04, p.z, 0.07, 0.01, 0.07); aussie(b, p.x, y + 0.04, p.z, rng, 0.55); }
  { const p = loc(m.x, m.z, 1, 0.65, 0), py = gh(ctx, p.x, p.z), ry = 1; b.add('box', '#f0ece4', p.x, py + 0.05, p.z, 0.2, 0.18, 0.4, ry); b.add('dome', '#f0ece4', p.x, py + 0.23, p.z, 0.2, 0.04, 0.4, ry); b.add('box', '#3a6a9a', p.x, py + 0.12, p.z, 0.205, 0.03, 0.41, ry); for (const k of [-1, 1]) lying(b, 'cyl16', '#1a1a1a', loc(p.x, p.z, ry, k * 0.1, 0).x, py + 0.04, loc(p.x, p.z, ry, k * 0.1, 0).z, 0.08, 0.03, ry); }
  { const p = loc(m.x, m.z, 3.3, 0.6, 0), py = gh(ctx, p.x, p.z); b.add('roof', '#2a6a4a', p.x, py, p.z, 0.3, 0.2, 0.36, 3.3); }
  { const p = loc(m.x, m.z, 5, 0.65, 0); ute(b, p.x, gh(ctx, p.x, p.z), p.z, 5.5, 1.3, rng); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 1, 0.4, 0.6, (x2, z2) => Math.hypot(p.x + x2 - m.x, p.z + z2 - m.z) > 0.85)) gumTree(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.2, rng);
}
function buildShearing(b, pts, rng, ctx) {
  // Schurschuppen: langer Wellblechschuppen auf Stelzen, Pferch voller Schafe, Wollballen, Scherer
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  { const y = footing(b, ctx, m.x, m.z, 0.8, 0.4, ry); for (let k = 0; k < 5; k++) for (const sd of [-1, 1]) { const p = loc(m.x, m.z, ry, -0.38 + k * 0.19, sd * 0.18); rod(b, '#6a5a4a', p.x, y, p.z, p.x, y + 0.08, p.z, 0.02, 'box'); } b.add('box', '#8a8a86', m.x, y + 0.08, m.z, 0.8, 0.2, 0.4, ry); b.add('roof', TIN, m.x, y + 0.28, m.z, 0.48, 0.16, 0.86, ry + Math.PI / 2); for (let k = 0; k < 6; k++) { const p = loc(m.x, m.z, ry, -0.34 + k * 0.14, 0.202); b.add('box', '#3a3430', p.x, y + 0.18, p.z, 0.05, 0.05, 0.004, ry); } }
  { const p = pts[0], R = 0.45, ring = Array.from({ length: 8 }, (_, k) => loc(p.x, p.z, (k / 8) * 6.283, R, 0)); for (let k = 0; k < 8; k++) fence(b, ctx, ring[k].x, ring[k].z, ring[(k + 1) % 8].x, ring[(k + 1) % 8].z, '#8a7a6a', 2); for (const [x, z] of placeSpread(rng, 9, 0.13, 0.35)) quad(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 0.8, { body: '#ecebe4', head: '#d8d4cc', wool: true }); }
  { const p = pts[2]; for (let k = 0; k < 6; k++) { const q = loc(p.x, p.z, ry, -0.15 + (k % 3) * 0.15, Math.floor(k / 3) * 0.15); b.add('box', '#e8e0c8', q.x, gh(ctx, q.x, q.z), q.z, 0.12, 0.12, 0.12, ry); } for (let k = 0; k < 2; k++) aussie(b, loc(p.x, p.z, ry, 0.3, -0.1 + k * 0.2).x, gh(ctx, loc(p.x, p.z, ry, 0.3, -0.1 + k * 0.2).x, loc(p.x, p.z, ry, 0.3, -0.1 + k * 0.2).z), loc(p.x, p.z, ry, 0.3, -0.1 + k * 0.2).z, rng); }
}
function buildWindpump(b, pts, rng, ctx) {
  // Windpumpe mit Tränke, Rinderherde, Viehtreiber zu Pferd, Hunde
  const m = centroid(pts), y = gh(ctx, m.x, m.z);
  windpump(b, m.x, y, m.z, 1.8, rng);
  for (const p of pts) for (const [x, z] of placeSpread(rng, 3, 0.25, 0.55, (x2, z2) => Math.hypot(p.x + x2 - m.x, p.z + z2 - m.z) > 0.45)) quad(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, rng() * 6, 1, { body: pick(rng, ['#8a4a2a', '#c8a880', '#3a2a22']), horns: '#e8e0d0', len: 0.26, w: 0.12, h: 0.12, tall: 0.08, tail: '#3a2a22' });
  { const p = loc(m.x, m.z, 2, 0.7, 0), py = gh(ctx, p.x, p.z); quad(b, p.x, py, p.z, 1, 1.1, { body: '#6a3a22', len: 0.26, tall: 0.14, neck: 0.06, tail: '#2a2420', ears: '#3a2a22' }); person(b, p.x, py + 0.24, p.z, rng, 0.7, { body: '#3a6a9a', hat: '#8a6a44', hatShape: 'wide' }); }
  for (let k = 0; k < 2; k++) { const p = loc(m.x, m.z, 3 + k * 0.5, 0.55, 0); quad(b, p.x, gh(ctx, p.x, p.z), p.z, rng() * 6, 0.6, { body: '#3a2a22', head: '#3a2a22', ears: '#c8804a', tail: '#3a2a22', len: 0.2, tall: 0.07 }); }
}
function buildPub(b, pts, rng, ctx) {
  // Outback-Pub: zweistöckiger Bau mit doppelter Veranda und gusseisernem Geländer, Utes davor, Wassertank
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = footing(b, ctx, m.x, m.z, 0.7, 0.36, ry);
  b.add('box', '#d8b880', m.x, y, m.z, 0.66, 0.36, 0.32, ry);
  b.add('cone4', TIN, m.x, y + 0.36, m.z, 0.72 * 1.414, 0.14, 0.38 * 1.414, ry + Math.PI / 4);
  for (const fy of [0.15, 0.32]) { const f = loc(m.x, m.z, ry, 0, 0.24); b.add('box', fy < 0.2 ? '#8a6a44' : TIN_D, f.x, y + fy, f.z, 0.7, 0.015, 0.16, ry); }
  for (let k = 0; k <= 6; k++) { const p = loc(m.x, m.z, ry, -0.33 + k * 0.11, 0.31); rod(b, '#2a4a3a', p.x, y, p.z, p.x, y + 0.32, p.z, 0.01); }
  { const f = loc(m.x, m.z, ry, 0, 0.31); b.add('box', '#2a4a3a', f.x, y + 0.2, f.z, 0.68, 0.04, 0.008, ry); }
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, ry, -0.24 + k * 0.16, 0.162); b.add('box', '#3a3430', p.x, y + 0.2, p.z, 0.06, 0.08, 0.006, ry); }
  { const s = loc(m.x, m.z, ry, 0, 0.165); b.add('box', '#c83a2a', s.x, y + 0.3, s.z, 0.3, 0.05, 0.006, ry); }
  for (let k = 0; k < 2; k++) { const p = loc(m.x, m.z, ry, -0.25 + k * 0.5, 0.6); ute(b, p.x, gh(ctx, p.x, p.z), p.z, ry, 1, rng); }
  { const p = loc(m.x, m.z, ry, 0.45, -0.1); b.add('cyl16', TIN, p.x, gh(ctx, p.x, p.z) + 0.15, p.z, 0.2, 0.2, 0.2); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(b, '#8a7a6a', p.x + lx * 0.07, gh(ctx, p.x, p.z), p.z + lz * 0.07, p.x + lx * 0.07, gh(ctx, p.x, p.z) + 0.15, p.z + lz * 0.07, 0.015, 'box'); }
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, ry, -0.3 + k * 0.2, 0.42); aussie(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.65); }
}
function buildCricket(b, pts, rng, ctx) {
  // Cricket am Dorfrand: ovales Spielfeld, helles Pitch-Rechteck mit Stäben, Spieler in Weiß, Holztribüne
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = gh(ctx, m.x, m.z);
  b.add('cyl16', '#5a9a44', m.x, y - 0.006, m.z, 1.5, 0.012, 1.2, ry);
  b.add('cyl16', '#f4f4f0', m.x, y - 0.007, m.z, 1.54, 0.01, 1.24, ry);
  b.add('box', '#d8c8a0', m.x, y, m.z, 0.08, 0.008, 0.5, ry);
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, ry, -0.02 + k * 0.02, sd * 0.24); rod(b, '#e8d8b0', p.x, y, p.z, p.x, y + 0.08, p.z, 0.008); }
  for (let k = 0; k < 8; k++) { const p = loc(m.x, m.z, ry + k * 0.8, 0.3 + (k % 3) * 0.12, 0); person(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.6, { body: '#f4f4f0', hat: k % 2 ? '#1a3a6a' : '#f4f4f0', hatShape: 'cap' }); }
  { const p = loc(m.x, m.z, ry, 0, 0.85), py = footing(b, ctx, p.x, p.z, 0.5, 0.2, ry); for (let k = 0; k < 3; k++) b.add('box', '#8a6a44', loc(p.x, p.z, ry, 0, -0.06 + k * 0.06).x, py + k * 0.05, loc(p.x, p.z, ry, 0, -0.06 + k * 0.06).z, 0.5, 0.05, 0.06, ry); b.add('box', TIN, p.x, py + 0.3, p.z, 0.56, 0.015, 0.24, ry, 0.15); for (const sd of [-1, 1]) rod(b, '#6a6a6a', loc(p.x, p.z, ry, sd * 0.24, 0.1).x, py, loc(p.x, p.z, ry, sd * 0.24, 0.1).z, loc(p.x, p.z, ry, sd * 0.24, 0.1).x, py + 0.3, loc(p.x, p.z, ry, sd * 0.24, 0.1).z, 0.01); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 1, 0.4, 0.6, (x2, z2) => Math.hypot(p.x + x2 - m.x, p.z + z2 - m.z) > 0.85)) gumTree(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.1, rng);
}
function buildCoralReef(b, pts, rng) {
  // Korallenriff: bunte Korallenstöcke dicht unter der Oberfläche, Fischschwärme, Schnorchler, Ausflugsboot
  const top = pts[0].top;
  for (const p of pts) for (let k = 0; k < 14; k++) { const [x, z] = inHex(rng, 0.6), C = pick(rng, CORAL); if (k % 3) b.add('puff', C, p.x + x, top - 0.08, p.z + z, 0.16, 0.08, 0.14, rng() * 6); else for (let i = 0; i < 4; i++) rod(b, C, p.x + x, top - 0.1, p.z + z, p.x + x + (rng() - 0.5) * 0.1, top - 0.03, p.z + z + (rng() - 0.5) * 0.1, 0.015); }
  for (let k = 0; k < 3; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.45), C = pick(rng, ['#f08a30', '#f0d040', '#4ab0f0']); for (let i = 0; i < 10; i++) b.add('sphere', C, p.x + x + (rng() - 0.5) * 0.2, top - 0.04, p.z + z + (rng() - 0.5) * 0.2, 0.02, 0.015, 0.035, rng()); }
  for (let k = 0; k < 4; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.5); b.add('sphere', pick(rng, SHIRTS), p.x + x, top + 0.005, p.z + z, 0.05, 0.03, 0.14, rng() * 6); rod(b, '#f0c020', p.x + x, top, p.z + z, p.x + x, top + 0.05, p.z + z, 0.008); }
  { const p = pts[1], ry = axis(pts[0], pts[2]); b.add('box', '#f4f4f0', p.x, top - 0.02, p.z, 0.3, 0.1, 0.7, ry); b.add('box', '#2a6a9a', p.x, top + 0.08, p.z, 0.24, 0.1, 0.3, ry); b.add('box', '#f4f4f0', p.x, top + 0.18, p.z, 0.28, 0.02, 0.34, ry); }
}
function buildSurfBeach(b, pts, rng) {
  // Surfstrand: Brandungswellen, Surfer auf Brettern, Rettungsturm mit Flaggen, Sandstreifen
  const top = pts[0].top, ry = axis(pts[0], pts[2]), m = pts[1];
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, 0, -0.5 + k * 0.28); b.add('box', '#f4faff', q.x, top + 0.005, q.z, 2.2, 0.02, 0.05, ry); b.add('box', '#c8ecf0', loc(q.x, q.z, ry, 0, 0.04).x, top + 0.002, loc(q.x, q.z, ry, 0, 0.04).z, 2.2, 0.01, 0.06, ry); }
  for (let k = 0; k < 5; k++) { const q = loc(m.x, m.z, ry, -0.8 + k * 0.4, -0.3 + (k % 2) * 0.25), C = pick(rng, ['#f0d040', '#e05030', '#40a0e0', '#f4f4f0']); b.add('box', C, q.x, top + 0.005, q.z, 0.05, 0.01, 0.22, ry + 1.4); if (k % 2) person(b, q.x, top + 0.015, q.z, rng, 0.55, { bodies: ['#1a1a1a', '#2a4a6a'], hat: '#c8a050' }); else b.add('sphere', '#1a1a1a', q.x, top + 0.02, q.z, 0.04, 0.03, 0.1, ry + 1.4); }
  { const t = loc(m.x, m.z, ry, 0, 0.6); for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(b, '#f4f4f0', loc(t.x, t.z, ry, lx * 0.08, lz * 0.08).x, top - 0.05, loc(t.x, t.z, ry, lx * 0.08, lz * 0.08).z, loc(t.x, t.z, ry, lx * 0.06, lz * 0.06).x, top + 0.35, loc(t.x, t.z, ry, lx * 0.06, lz * 0.06).z, 0.015); b.add('box', '#f0c020', t.x, top + 0.35, t.z, 0.18, 0.12, 0.18, ry); b.add('box', '#c83a2a', t.x, top + 0.47, t.z, 0.2, 0.015, 0.2, ry); for (const k of [-1, 1]) { const f = loc(m.x, m.z, ry, k * 0.6, 0.55); rod(b, '#c8c8c8', f.x, top, f.z, f.x, top + 0.3, f.z, 0.006); b.add('box', '#c83a2a', f.x + 0.04, top + 0.27, f.z, 0.07, 0.025, 0.004, ry); b.add('box', '#f0c020', f.x + 0.04, top + 0.245, f.z, 0.07, 0.025, 0.004, ry); } }
}
function buildGorge(b, pts, rng, ctx) {
  // Schlucht mit Wasserloch: rote Steilwände, grünes Becken, Gespensterbäume, Badende
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = gh(ctx, m.x, m.z);
  for (const sd of [-1, 1]) { const w = loc(m.x, m.z, ry, 0, sd * 0.4); b.add('box', '#a84a26', w.x, y - 0.1, w.z, 1.8, 0.6, 0.3, ry); for (let k = 0; k < 6; k++) { const q = loc(w.x, w.z, ry, -0.75 + k * 0.3, -sd * 0.151); b.add('box', k % 2 ? '#c8683a' : '#8a3a1e', q.x, y - 0.05 + rng() * 0.2, q.z, 0.28, 0.08, 0.004, ry); } }
  b.add('cyl16', '#3a7a6a', m.x, y - 0.02, m.z, 1.1, 0.006, 0.5, ry);
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, k * 2.1, 0.15, 0); b.add('sphere', '#c8986a', p.x, y - 0.015, p.z, 0.045); }
  for (const sd of [-1, 1]) { const p = loc(m.x, m.z, ry, sd * 0.5, sd * 0.4); gumTree(b, p.x, y + 0.5, p.z, 1, rng); }
  { const p = loc(m.x, m.z, ry, 0.75, 0); b.add('box', '#c8e0e8', p.x, y + 0.02, p.z, 0.06, 0.48, 0.18, ry); }
}
function buildLookout(b, pts, rng, ctx) {
  // Aussichtspunkt auf dem Grat: Plattform mit Geländer, Wanderer, Felsnadeln, Keilschwanzadler
  const m = mid(pts), ry = axis(pts[0], pts[2]), y = footing(b, ctx, m.x, m.z, 0.5, 0.4, ry, '#8a4a2a');
  b.add('box', '#8a6a44', m.x, y, m.z, 0.5, 0.03, 0.4, ry);
  for (let k = 0; k <= 5; k++) { const p = loc(m.x, m.z, ry, -0.24 + k * 0.096, 0.19); rod(b, '#6a6a6a', p.x, y + 0.03, p.z, p.x, y + 0.13, p.z, 0.008); }
  { const p = loc(m.x, m.z, ry, 0, 0.19); b.add('box', '#6a6a6a', p.x, y + 0.13, p.z, 0.5, 0.01, 0.01, ry); }
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, ry, -0.12 + k * 0.12, 0.05); aussie(b, p.x, y + 0.03, p.z, rng, 0.6); }
  for (const p of [pts[0], pts[2]]) for (let k = 0; k < 3; k++) { const [x, z] = inHex(rng, 0.4), X = p.x + x, Z = p.z + z; b.add('cone8', pick(rng, RED), X, gh(ctx, X, Z) - 0.03, Z, 0.16, 0.4 + rng() * 0.3, 0.14, rng() * 6); }
  { const p = loc(m.x, m.z, ry, 0.3, 0.6), ey = y + 0.8; b.add('sphere', '#3a2a22', p.x, ey, p.z, 0.05, 0.04, 0.12, ry); for (const k of [-1, 1]) b.add('box', '#3a2a22', loc(p.x, p.z, ry, k * 0.14, 0).x, ey, loc(p.x, p.z, ry, k * 0.14, 0).z, 0.26, 0.008, 0.08, ry, 0, k * 0.15); }
}

const LANDMARKS = [
  L('monolith', 'Roter Inselberg', TRI, 'outback', buildMonolith),
  L('roadtrain', 'Road Train', LINE3, 'outback', buildRoadTrain),
  L('koalas', 'Koala-Reservat', LINE3, 'gum', buildKoalas),
  L('campfire', 'Buschcamp', TRI, 'gum', buildCampfire),
  L('shearing', 'Schurschuppen', LINE3, 'station', buildShearing),
  L('windpump', 'Wasserstelle', TRI, 'station', buildWindpump),
  L('pub', 'Outback-Pub', LINE3, 'town', buildPub),
  L('cricket', 'Cricketplatz', RHOMB, 'town', buildCricket),
  L('coralreef', 'Korallenriff', TRI, 'reef', buildCoralReef),
  L('surfbeach', 'Surfstrand', LINE3, 'reef', buildSurfBeach),
  L('gorge', 'Felsschlucht', LINE3, 'ranges', buildGorge),
  L('lookout', 'Aussichtspunkt', BENT, 'ranges', buildLookout),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'ranges') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniqueKangaroo(b, rng, top, ctx) { kangaroo(b, 0, gh(ctx, 0, 0), 0, 0.6, 2.6); kangaroo(b, 0.35, gh(ctx, 0.35, 0.25), 0.25, 1, 1.1); for (let i = 0; i < 10; i++) { const [x, z] = inHex(rng, 0.62); if (Math.hypot(x, z) > 0.35) b.add('puff', pick(rng, SPINIFEX), x, gh(ctx, x, z) - 0.01, z, 0.12, 0.07, 0.11); } }
function uniqueKoala(b, rng, top, ctx) { const y = gh(ctx, 0, 0); gumTree(b, 0, y, 0, 2.2, rng); koala(b, 0.03, y + 0.75, 0.02, 0.5, 2.4); }
function uniqueUte(b, rng, top, ctx) { ute(b, 0, gh(ctx, 0, 0), 0, 0.6, 2.4, rng); quad(b, 0.3, gh(ctx, 0.3, 0.35), 0.35, 2, 0.8, { body: '#3a2a22', head: '#3a2a22', ears: '#c8804a', tail: '#3a2a22', len: 0.2, tall: 0.07 }); }
function uniqueBBQ(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('box', '#9a8a7a', 0, y, 0, 0.4, 0.2, 0.24); b.add('box', '#2a2a2a', 0, y + 0.2, 0, 0.36, 0.015, 0.2);
  for (let k = 0; k < 5; k++) lying(b, 'cyl8', '#8a3a2a', -0.12 + k * 0.06, y + 0.225, 0, 0.03, 0.14, 0);
  steam(b, 0, y + 0.3, 0, rng, 4, 0.7, '#c8c8c8');
  b.add('box', '#8a6a44', 0, y, 0.45, 0.6, 0.12, 0.2); for (const sd of [-1, 1]) b.add('box', '#8a6a44', 0, y, 0.45 + sd * 0.2, 0.6, 0.06, 0.07);
  for (let k = 0; k < 3; k++) aussie(b, -0.25 + k * 0.25, y, 0.25, rng, 0.75);
  gumTree(b, -0.45, gh(ctx, -0.45, -0.3), -0.3, 1, rng);
}
function uniqueYacht(b, rng, top) {
  const ry = 0.6;
  b.add('box', '#f4f4f0', 0, top - 0.03, 0, 0.26, 0.1, 0.8, ry);
  const bow = loc(0, 0, ry, 0, 0.4); b.add('cone4', '#f4f4f0', bow.x, top - 0.03, bow.z, 0.26, 0.2, 0.1, ry + Math.PI / 4, Math.PI / 2);
  rod(b, '#c8c8c8', 0, top + 0.07, 0, 0, top + 1.0, 0, 0.015);
  b.add('cone4', '#f4f4f0', loc(0, 0, ry, 0, -0.14).x, top + 0.1, loc(0, 0, ry, 0, -0.14).z, 0.02, 0.85, 0.32, ry);
  b.add('cone4', '#2a6a9a', loc(0, 0, ry, 0, 0.18).x, top + 0.12, loc(0, 0, ry, 0, 0.18).z, 0.02, 0.75, 0.3, ry);
  aussie(b, loc(0, 0, ry, 0, -0.3).x, top + 0.07, loc(0, 0, ry, 0, -0.3).z, rng, 0.6);
}
function uniqueEmu(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.5, 0.5, 0, '#8a4a2a');
  emu(b, 0, y, 0, 0.6, 2.6); emu(b, 0.3, gh(ctx, 0.3, 0.3), 0.3, 1.4, 1.3); emu(b, -0.3, gh(ctx, -0.3, 0.25), 0.25, 2, 1.1);
}

const RIM = (b) => ({
  outback: (x, y, z, rng, s) => b.add('puff', pick(rng, SPINIFEX), x, y - 0.01, z, 0.11 * s, 0.06 * s, 0.1 * s),
  gum: (x, y, z, rng, s) => bush(b, x, y, z, 0.8 * s, rng, GUM),
  station: (x, y, z, rng, s) => b.add('puff', '#b8a860', x, y, z, 0.08 * s, 0.04 * s, 0.08 * s),
  town: (x, y, z, rng, s) => { if (rng() < 0.3) bush(b, x, y, z, 0.6 * s, rng, GUM); },
  reef: (x, y, z, rng, s, g) => { if (g.s > 0.4) b.add('puff', pick(rng, CORAL), x, y - 0.05, z, 0.08 * s, 0.04 * s, 0.07 * s); },
  ranges: (x, y, z, rng, s) => b.add('boulder', pick(rng, RED), x, y - 0.02, z, 0.1 * s, 0.07 * s, 0.1 * s, rng() * 6),
});
const withRim = withRimOf(RIM);

const ozAir = makeAmbient([
  { n: 60, W: 36, H: 1.0, size: 0.03, speed: [-0.01, 0.01], sway: 0.6, opacity: 0.5, color: '#d8a070', flutter: 0.4, y0: 0.05 },
]);

export default {
  id: 'australien',
  name: 'Australien',
  blurb: 'Outback, Koalas, Riff',
  badge: ['#fdba74', '#c2410c', '#7c2d12'],
  glyph: 'kangaroo',
  ink: '#FFFFFF',
  background: '#d8c0a8',
  frontierColor: '#ffffff',
  slotColor: '#fbf2e8',
  frameColor: '#a0502a',
  defaultType: 'outback',
  start: ['outback', 'gum', 'station', 'town', 'reef', 'ranges', 'outback'],
  waterType: 'reef',
  mountainType: 'ranges',
  rockScale: 0.7,
  relief: { low: '#a86a40', rock: '#a84a26', dark: '#7a3418', snow: '#d8a070', wet: '#6a4a3a', flower: '#a8683a', lush: '#6a7a4a' },
  affinity: { gum: 'green', outback: 'flower', station: 'flower', reef: 'wet' },
  shore: '#f0e0b8',
  terrains: {
    outback: { surface: 'sand', name: 'Outback', glyph: 'kangaroo', ink: '#FFF0E8', rough: 0.95, color: '#c06a3a', side: '#8a4422', ui: '#c8582a', weight: 20, deco: decoOutback },
    gum: { surface: 'grass', name: 'Eukalyptuswald', glyph: 'olive', ink: '#F0FFF4', rough: 0.92, color: '#7a8a5a', side: '#6a4a32', ui: '#6a9a7a', weight: 18, deco: decoGum },
    station: { surface: 'grass', name: 'Schaf-Station', glyph: 'sheep', ink: '#FFFBE8', rough: 0.9, color: '#a89a5a', side: '#7a5a3a', ui: '#b8a050', weight: 16, deco: decoStation },
    town: { surface: 'dirt', name: 'Kleinstadt', glyph: 'house', ink: '#F4F8FF', rough: 0.88, color: '#b8946a', side: '#8a6040', ui: '#5a7a9a', weight: 14, deco: decoTown },
    reef: { surface: 'sand', name: 'Riff', glyph: 'wave', ink: '#E0FCFF', rough: 0.1, color: REEF, side: '#2a6a6a', ui: '#20b0c0', height: 0.14, weight: 16, deco: decoReef },
    ranges: { surface: 'rock', name: 'Felsketten', glyph: 'mountain', ink: '#FFF0E8', rough: 0.85, color: '#a84a26', side: '#6a2e18', ui: '#9a4a2a', weight: 12, deco: decoRanges },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { outback: 'Rotes Zentrum', gum: 'Blaue Berge', station: 'Große Station', town: 'Landstadt', reef: 'Großes Riff', ranges: 'Felsketten' },
  uniqueBase: { color: '#c06a3a', side: '#8a4422' },
  uniques: [
    { id: 'kangaroo', name: 'Riesenkänguru', likes: 'outback', mult: 2, build: uniqueKangaroo },
    { id: 'koala', name: 'Koala', likes: 'gum', mult: 3, build: uniqueKoala },
    { id: 'ute', name: 'Pick-up', likes: 'station', mult: 2, build: uniqueUte },
    { id: 'bbq', name: 'Grillplatz', likes: 'town', mult: 2, build: uniqueBBQ },
    { id: 'yacht', name: 'Segeljacht', likes: 'reef', mult: 2, build: uniqueYacht },
    { id: 'emu', name: 'Emus', likes: 'ranges', mult: 2, build: uniqueEmu, pad: 0.55 },
  ].map(withRim),
  ambient: ozAir,
  water: { absorb: [3.5, 1.0, 0.8], deep: '#0a6a7a', mix: 0.26, gain: 0.46 },
  // Himmel/Licht: grelle Sonne, tiefes Blau, rotgoldener Horizont
  sky: { top: '#1a68c8', mid: '#80b8e8', horizon: '#f4dcc0', fog: '#ecd4b8', sun: '#fff0d0', fill: '#d8c4b0', rim: '#ffb070', clouds: '#ffffff' },
  surfaces: {
    '#28b8c0': [0.1, 0, 0], '#4a7a8a': [0.1, 0, 0], '#3a7a6a': [0.1, 0, 0], '#5a8a9a': [0.1, 0, 0], '#a8b0b4': [0.35, 0.8, 0], '#c8c8c8': [0.3, 0.8, 0],
  },
  en: {
    name: 'Australia',
    blurb: 'Outback, koalas, reef',
    terrains: { outback: 'Outback', gum: 'Eucalyptus forest', station: 'Sheep station', town: 'Country town', reef: 'Reef', ranges: 'Rock ranges' },
    clusters: { outback: 'Red Centre', gum: 'Blue Mountains', station: 'Great station', town: 'Country town', reef: 'Great reef', ranges: 'Rock ranges' },
    supers: {
      monolith: 'Red Monolith', roadtrain: 'Road Train', koalas: 'Koala Sanctuary', campfire: 'Bush Camp',
      shearing: 'Shearing Shed', windpump: 'Water Hole', pub: 'Outback Pub', cricket: 'Cricket Ground',
      coralreef: 'Coral Reef', surfbeach: 'Surf Beach', gorge: 'Rock Gorge', lookout: 'Lookout',
    },
    uniques: { kangaroo: 'Big Kangaroo', koala: 'Koala', ute: 'Ute', bbq: 'Barbecue', yacht: 'Yacht', emu: 'Emus' },
  },
};
