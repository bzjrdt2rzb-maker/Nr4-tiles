// Land Mexiko: blaue Agavenfelder, Kakteenwüste mit Haciendas, Dschungel mit Stufenpyramiden und Cenoten,
// bunte Pueblos mit Mariachis, die Karibikküste und die Sierra mit rauchenden Vulkanen und Monarchfaltern.
import { pick, inHex, loc } from '../geo.js';
import { rod, gh, footing, shade, lying, steam } from './kit.js';
import { makeAmbient } from './ambient.js';
import {
  count, spreadIn, placeSpread, mid, centroid, axis, TRI, LINE3, RHOMB, L, withRimOf, flatPad,
  person, quad, flatHouse, broadTree, palm, bush, boat, townDeco, mountainDeco,
} from './common.js';

const AGAVE = ['#6a9aa0', '#5a8a94', '#7aa8aa'], CACTUS = ['#4a7a44', '#5a8a4a', '#3e6e3c'], JUNGLE = ['#2e6a34', '#3a7a3a', '#2a5a2e', '#4a8a40'];
const WALLS = ['#e0306a', '#f0a020', '#2a9ab0', '#7ac040', '#e8d8b8', '#c83a2a', '#8a4ab0'];
const SERAPE = ['#c8202a', '#e07020', '#2a8a5a', '#e0b020', '#2a6ab0', '#e0306a'];
const SEA = '#2aa0b0', LIME = '#e8dcc0', MARIGOLD = '#f09a10', PAPEL = ['#e0306a', '#f0a020', '#2a9ab0', '#7ac040', '#8a4ab0'];
const local = (b, x, y, z, rng, s = 0.75) => person(b, x, y, z, rng, s, { bodies: SERAPE, hat: pick(rng, ['#d8c080', '#e8d8a8', '#3a2a22']), hatShape: rng() < 0.5 ? 'wide' : 'cap', skin: '#b8885a' });

function agave(b, x, y, z, s, rng) {
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.283 + rng() * 0.3, t = 0.35 + (k % 3) * 0.25; b.add('cone4', pick(rng, AGAVE), x, y, z, 0.05 * s, 0.26 * s, 0.025 * s, a, 0, t); }
  b.add('cone4', AGAVE[0], x, y, z, 0.05 * s, 0.22 * s, 0.05 * s);
}
function cactus(b, x, y, z, s, rng) {
  // Säulenkaktus mit Armen
  const C = pick(rng, CACTUS), h = (0.4 + rng() * 0.25) * s;
  b.add('cyl8', C, x, y, z, 0.07 * s, h, 0.07 * s); b.add('dome', C, x, y + h, z, 0.07 * s, 0.04 * s, 0.07 * s);
  const n = rng() < 0.3 ? 0 : 1 + (rng() < 0.6 ? 1 : 0), a0 = rng() * 6;
  for (let k = 0; k < n; k++) {
    const a = a0 + k * Math.PI, e = loc(x, z, a, 0.1 * s, 0), ay = y + h * (0.35 + 0.15 * k);
    rod(b, C, x, ay, z, e.x, ay, e.z, 0.05 * s, 'cyl8');
    b.add('cyl8', C, e.x, ay - 0.02 * s, e.z, 0.05 * s, h * 0.35, 0.05 * s); b.add('dome', C, e.x, ay + h * 0.35 - 0.02 * s, e.z, 0.05 * s, 0.03 * s, 0.05 * s);
  }
  if (rng() < 0.3) b.add('sphere', '#f0d040', x, y + h + 0.04 * s, z, 0.03 * s);
}
function prickly(b, x, y, z, s, rng) {
  // Feigenkaktus aus flachen Scheiben
  const C = pick(rng, CACTUS);
  b.add('sphere', C, x, y + 0.06 * s, z, 0.1 * s, 0.13 * s, 0.03 * s, rng() * 6);
  for (let k = 0; k < 3; k++) { const a = rng() * 6, e = loc(x, z, a, 0.04 * s, 0); b.add('sphere', C, e.x, y + 0.15 * s, e.z, 0.08 * s, 0.1 * s, 0.025 * s, a + 1.5, 0, (rng() - 0.5)); if (rng() < 0.5) b.add('sphere', '#c8304a', e.x, y + 0.2 * s, e.z, 0.025 * s); }
}
function casita(b, ctx, x, z, ry, rng, s = 1, y0) {
  const C = pick(rng, WALLS), w = (0.24 + rng() * 0.06) * s, h = (0.15 + rng() * 0.06) * s;
  const y = flatHouse(b, ctx, x, z, w, 0.2 * s, h, ry, { wall: C, door: pick(rng, ['#5a3a2a', '#2a6ab0', '#2a8a5a']), glass: '#3a2a22', y: y0 });
  b.add('box', shade(C, 1.25), x, y + h * 0.92, z, w + 0.02, 0.02, 0.2 * s + 0.02, ry);
  if (rng() < 0.4) { const p = loc(x, z, ry, w * 0.3, 0.1 * s + 0.02); b.add('sphere', '#3a8a3a', p.x, y + h * 0.5, p.z, 0.05, 0.05, 0.03); }
  return y;
}
function papelPicado(b, ax, ay, az, bx, by, bz, rng) {
  rod(b, '#f0f0f0', ax, ay, az, bx, by, bz, 0.003);
  for (let k = 1; k < 10; k++) { const t = k / 10, x = ax + (bx - ax) * t, z = az + (bz - az) * t, y = ay + (by - ay) * t - Math.sin(t * Math.PI) * 0.03; b.add('box', pick(rng, PAPEL), x, y - 0.035, z, 0.05, 0.06, 0.003, -Math.atan2(bz - az, bx - ax)); }
}
function stepPyramid(b, x, y, z, s, ry, tiers = 6) {
  const STONE = '#b8ac94', STONE_D = '#9a8e78';
  for (let k = 0; k < tiers; k++) { const w = (1 - k * 0.13) * s; b.add('box', k % 2 ? STONE : STONE_D, x, y + k * 0.1 * s, z, w, 0.1 * s, w, ry); }
  const st = loc(x, z, ry, 0, 0.26 * s);
  b.add('box', '#c8bca4', st.x, y, st.z, 0.16 * s, tiers * 0.1 * s * 0.98, 0.5 * s, ry, -0.0);
  for (let k = 0; k < tiers; k++) { const q = loc(x, z, ry, 0, (0.5 - k * 0.065) * s); b.add('box', '#d8ccb4', q.x, y, q.z, 0.15 * s, (k + 1) * 0.1 * s, 0.06 * s, ry); }
  const ty = y + tiers * 0.1 * s;
  b.add('box', STONE, x, ty, z, 0.3 * s, 0.16 * s, 0.26 * s, ry);
  b.add('box', '#3a2a22', loc(x, z, ry, 0, 0.131 * s).x, ty, loc(x, z, ry, 0, 0.131 * s).z, 0.08 * s, 0.1 * s, 0.006, ry);
  b.add('box', STONE_D, x, ty + 0.16 * s, z, 0.32 * s, 0.04 * s, 0.28 * s, ry);
}

// ---------- Deko pro Feldart ----------
function decoAgave(b, c) {
  const { rng, top } = c;
  // Agaven in geraden Reihen (weltweit gleich ausgerichtet)
  if (c.frac === 1) { for (let r = -3; r <= 3; r++) for (let i = -4; i <= 4; i++) { const x = i * 0.17 + (r % 2) * 0.085, z = r * 0.19; if (Math.hypot(x, z) < 0.72) agave(b, x, top, z, 0.9 + 0.3 * c.grow, rng); } }
  else for (let i = 0; i < count(c, 18); i++) { const [x, z] = c.pt(); agave(b, x, top, z, 0.9, rng); }
  if (c.level === 6) { const [x, z] = c.pt(); local(b, x, top, z, rng); }
}
function decoDesert(b, c) {
  const { rng, top } = c;
  for (const [x, z] of spreadIn(c, rng() < 0.55 ? count(c, 1 + c.grow) : 0, 0.45)) cactus(b, x, top, z, 1 + 0.3 * c.grow, rng);
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.pt(); prickly(b, x, top, z, 1, rng); }
  for (let i = 0; i < count(c, 4); i++) { const [x, z] = c.pt(); b.add('boulder', pick(rng, ['#c8946a', '#b8845a']), x, top - 0.01, z, 0.07, 0.05, 0.06, rng() * 6); }
  if (c.level === 6) { const [x, z] = c.pt(); quad(b, x, top, z, rng() * 6, 0.8, { body: '#8a7a6a', head: '#8a7a6a', ears: '#7a6a5a', len: 0.2, tall: 0.08, tail: '#5a4a3a' }); }
}
function decoJungle(b, c) {
  const { rng, top } = c;
  const n = c.level === 6 ? 5 : count(c, c.level >= 3 ? 5 : 4);
  for (const [x, z] of spreadIn(c, n, 0.3)) if (rng() < 0.25) palm(b, x, top, z, 1, rng, { frond: '#3a7a34' }); else broadTree(b, x, top, z, 1.1 + 0.3 * c.grow, rng, { crowns: JUNGLE, h: 0.45, w: 0.48 });
  for (let i = 0; i < count(c, 5); i++) { const [x, z] = c.pt(); bush(b, x, top, z, 0.9, rng, JUNGLE); }
  if (rng() < 0.25) { const [x, z] = c.pt(); b.add('boulder', '#9a9480', x, top - 0.02, z, 0.16, 0.12, 0.14, rng() * 6); b.add('puff', JUNGLE[0], x, top + 0.08, z, 0.14, 0.05, 0.12); }
  if (c.level === 6) { const [x, z] = c.pt(); b.add('sphere', '#e0302a', x, top + 0.45, z, 0.05, 0.05, 0.08); b.add('box', '#2a6ab0', x, top + 0.42, z - 0.07, 0.03, 0.01, 0.1); }
}
function decoPueblo(b, c) {
  townDeco(b, c, 'pueblo', {
    road: '#c8b08a', edge: '#a8906a',
    house: (b2, x, y, z, ry, g, rng) => casita(b2, null, x, z, ry, rng, 1 + 0.3 * g, y),
    plaza: (b2, x, y, z) => { b2.add('box', LIME, x, y, z, 0.22, 0.12, 0.22); b2.add('box', '#c8b898', x, y + 0.12, z, 0.06, 0.22, 0.06); b2.add('cone4', '#c8b898', x, y + 0.34, z, 0.08, 0.06, 0.08, 0.785); rod(b2, '#3a3a3a', x, y + 0.4, z, x, y + 0.48, z, 0.006); },
    street: (b2, x, y, z, rng) => (rng() < 0.3 ? quad(b2, x, y, z, rng() * 6, 0.7, { body: '#8a7a6a', head: '#8a7a6a', ears: '#7a6a5a', len: 0.2, tall: 0.08, tail: '#5a4a3a' }) : local(b2, x, y, z, rng, 0.65)),
  });
}
function decoCoast(b, c) {
  const { rng, top } = c;
  if (c.level === 6) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 1.2, { hull: pick(rng, WALLS), inner: '#e8e0d0', sail: '#f4f4f0' }); return; }
  if (c.frac >= 0.5 && rng() < 0.4) { const [x, z] = c.pt(); boat(b, x, top, z, rng() * 6, 0.9, { hull: pick(rng, WALLS), person: pick(rng, SERAPE), rng }); }
  for (let i = 0; i < count(c, 2); i++) { const [x, z] = c.raw(), g = c.ground(x, z); if (g.s < 0.5 && g.s > 0.05) palm(b, x, g.h, z, 0.8, rng, { frond: '#3a8a3a' }); }
}
function decoSierra(b, c) {
  mountainDeco(b, c, {
    near: ['jungle', 'desert', 'agave'],
    foot: (b2, x, y, z, rng) => (rng() < 0.5 ? broadTree(b2, x, y, z, 0.7, rng, { crowns: ['#3a5a34', '#4a6a3a'] }) : cactus(b2, x, y, z, 0.7, rng)),
    rock: (b2, x, y, z, rng) => { const s = 0.07 + rng() * 0.1; b2.add('boulder', pick(rng, ['#7a6a5a', '#6a5a4a', '#8a7a6a']), x, y - 0.02, z, s, s * 0.7, s, rng() * 6); },
  });
}
const edgeDeco = {
  jungle(b, rng, x, z, ang, top, big, ctx) { if (rng() < 0.5) return; const g = ctx.ground(x, z); if (g.s > 0.05 || g.e > 0.05) return; broadTree(b, x, g.h, z, big ? 1 : 0.85, rng, { crowns: JUNGLE, h: 0.4, w: 0.45 }); },
};

// ---------- Speziallandschaften ----------
function buildTequila(b, pts, rng, ctx) {
  // Destillerie: Hacienda-Halle, Kupferkessel, Steinofen mit Schornstein, Fässer, Agavenherzen
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  { const y = footing(b, ctx, m.x, m.z, 0.7, 0.4, ry, '#8a7a6a'); b.add('box', LIME, m.x, y, m.z, 0.7, 0.24, 0.4, ry); b.add('roof', '#b05a3a', m.x, y + 0.24, m.z, 0.46, 0.12, 0.76, ry + Math.PI / 2); for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.24 + k * 0.16, 0.202); b.add('box', '#5a3a2a', q.x, y, q.z, 0.08, 0.16, 0.01, ry); b.add('dome', '#5a3a2a', q.x, y + 0.16, q.z, 0.08, 0.03, 0.01, ry); } const ch = loc(m.x, m.z, ry, 0.3, -0.12); b.add('cyl16', '#a8584a', ch.x, y, ch.z, 0.1, 0.62, 0.1); steam(b, ch.x, y + 0.66, ch.z, rng, 4, 0.8, '#d8d8d8'); }
  { const p = loc(m.x, m.z, ry, -0.2, 0.42), y = gh(ctx, p.x, p.z); for (let k = 0; k < 2; k++) { const q = loc(p.x, p.z, ry, k * 0.22, 0); b.add('cyl16', '#c87a4a', q.x, y, q.z, 0.16, 0.18, 0.16); b.add('dome', '#c87a4a', q.x, y + 0.18, q.z, 0.16, 0.08, 0.16); rod(b, '#a85a3a', q.x, y + 0.26, q.z, q.x + 0.1, y + 0.3, q.z, 0.02); } }
  for (let k = 0; k < 6; k++) { const q = loc(m.x, m.z, ry, 0.15 + (k % 3) * 0.1, 0.45 + Math.floor(k / 3) * 0.08); lying(b, 'cyl16', '#8a5a3a', q.x, gh(ctx, q.x, q.z) + 0.04, q.z, 0.08, 0.1, ry); }
  for (const p of [pts[0], pts[2]]) { for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const x = p.x - 0.3 + i * 0.2 + (r % 2) * 0.1, z = p.z - 0.3 + r * 0.2; agave(b, x, gh(ctx, x, z), z, 0.9, rng); } }
  for (let k = 0; k < 8; k++) { const q = loc(m.x, m.z, ry, -0.4 + (k % 4) * 0.06, 0.5 + Math.floor(k / 4) * 0.06); b.add('sphere', '#d8c890', q.x, gh(ctx, q.x, q.z) + 0.03, q.z, 0.07, 0.06, 0.07); }
}
function buildJimadores(b, pts, rng, ctx) {
  // Agavenernte: Jimadores mit Coa schälen die Herzen, Esel mit Körben, Lastwagen
  for (const p of pts) for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) { const x = p.x - 0.3 + i * 0.2 + (r % 2) * 0.1, z = p.z - 0.3 + r * 0.2; if (rng() < 0.75) agave(b, x, gh(ctx, x, z), z, 1, rng); else b.add('sphere', '#d8c890', x, gh(ctx, x, z) + 0.03, z, 0.08, 0.07, 0.08); }
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, ry, -0.5 + k * 0.33, 0.12 * (k % 2 ? 1 : -1)), y = gh(ctx, p.x, p.z); person(b, p.x, y, p.z, rng, 0.8, { body: '#f0ece4', hat: '#d8c080', hatShape: 'wide', skin: '#a8784a' }); rod(b, '#8a6a4a', p.x + 0.05, y + 0.16, p.z, p.x + 0.12, y, p.z + 0.05, 0.008); }
  { const d = loc(m.x, m.z, ry, 0.2, -0.4), y = gh(ctx, d.x, d.z); quad(b, d.x, y, d.z, ry, 1, { body: '#8a7a6a', head: '#8a7a6a', ears: '#7a6a5a', len: 0.2, tall: 0.08, tail: '#5a4a3a' }); for (const k of [-1, 1]) { const s = loc(d.x, d.z, ry + Math.PI / 2, k * 0.07, 0); b.add('cyl8', '#b8945a', s.x, y + 0.1, s.z, 0.08, 0.08, 0.08); } }
}
function buildHacienda(b, pts, rng, ctx) {
  // Hacienda: ockerfarbenes Haupthaus mit Arkaden, Innenhof mit Brunnen, Pferdekoppel, Vaqueros
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 0.9, 0.9, ry, '#8a6a4a');
  b.add('box', '#c8a47a', m.x, y, m.z, 0.9, 0.02, 0.9, ry);
  for (let s = 0; s < 3; s++) { const a = ry + (s * Math.PI) / 2, p = loc(m.x, m.z, a, 0, -0.34); b.add('box', '#d8a050', p.x, y + 0.02, p.z, 0.86, 0.2, 0.2, a); b.add('box', '#b05a3a', p.x, y + 0.22, p.z, 0.9, 0.02, 0.24, a); for (let k = 0; k < 5; k++) { const q = loc(p.x, p.z, a, -0.32 + k * 0.16, 0.102); b.add('box', '#3a2a22', q.x, y + 0.06, q.z, 0.06, 0.1, 0.006, a); b.add('dome', '#3a2a22', q.x, y + 0.16, q.z, 0.06, 0.03, 0.006, a); } }
  { b.add('cyl8', '#c8b898', m.x, y + 0.02, m.z + 0.05, 0.22, 0.06, 0.22); b.add('cyl8', '#2a9ab0', m.x, y + 0.081, m.z + 0.05, 0.18, 0.004, 0.18); b.add('cyl8', '#c8b898', m.x, y + 0.08, m.z + 0.05, 0.04, 0.12, 0.04); }
  { const p = pts[2], py = gh(ctx, p.x, p.z), ring = Array.from({ length: 10 }, (_, k) => loc(p.x, p.z, (k / 10) * 6.283, 0.45, 0)); for (let k = 0; k < 10; k++) { const a = ring[k], e = ring[(k + 1) % 10]; rod(b, '#6a4a2a', a.x, gh(ctx, a.x, a.z) + 0.08, a.z, e.x, gh(ctx, e.x, e.z) + 0.08, e.z, 0.012); rod(b, '#6a4a2a', a.x, gh(ctx, a.x, a.z), a.z, a.x, gh(ctx, a.x, a.z) + 0.1, a.z, 0.014); } for (let k = 0; k < 3; k++) { const q = loc(p.x, p.z, k * 2.1, 0.2, 0); quad(b, q.x, py, q.z, rng() * 6, 1, { body: pick(rng, ['#6a3a22', '#2a2420', '#c8a880']), len: 0.26, tall: 0.14, neck: 0.06, tail: '#2a2420', ears: '#3a2a22' }); } person(b, p.x, py, p.z, rng, 0.8, { body: '#3a2a22', hat: '#d8c080', hatShape: 'wide' }); }
  for (let k = 0; k < 4; k++) { const p = pick(rng, [pts[0], pts[1]]), [x, z] = inHex(rng, 0.6); if (Math.hypot(p.x + x - m.x, p.z + z - m.z) > 0.55) cactus(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1, rng); }
}
function buildCactusForest(b, pts, rng, ctx) {
  // Kakteenwald: Riesenkandelaber, Felsbögen, Kojote auf dem Felsen, rote Erde
  for (const p of pts) for (const [x, z] of placeSpread(rng, 4, 0.3, 0.6)) cactus(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.8 + rng() * 0.6, rng);
  const m = centroid(pts), y = gh(ctx, m.x, m.z);
  { const ry = axis(pts[0], pts[1]); for (const k of [-1, 1]) { const p = loc(m.x, m.z, ry, k * 0.2, 0); b.add('boulder', '#b8644a', p.x, y - 0.02, p.z, 0.16, 0.5, 0.18, k); } b.add('boulder', '#b8644a', m.x, y + 0.42, m.z, 0.56, 0.14, 0.2, ry); quad(b, m.x, y + 0.5, m.z, ry, 0.8, { body: '#b8a07a', head: '#b8a07a', ears: '#8a6a4a', tail: '#a88a6a', len: 0.2, tall: 0.08 }); }
  for (let k = 0; k < 8; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6); prickly(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1, rng); }
}
function buildPyramid(b, pts, rng, ctx) {
  // Stufenpyramide im Dschungel mit Treppe und Tempel, Ballspielplatz, Stelen
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 1.1, 1.1, ry, '#8a8270') - 0.02;
  stepPyramid(b, m.x, y, m.z, 1.1, ry);
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, ry, -0.5 + k * 0.5, 0.75); b.add('box', '#a89c84', p.x, gh(ctx, p.x, p.z), p.z, 0.1, 0.3, 0.06, ry); b.add('box', '#8a7e68', p.x, gh(ctx, p.x, p.z) + 0.1, loc(p.x, p.z, ry, 0, 0.031).z, 0.08, 0.12, 0.006, ry); }
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, ry, -0.2 + k * 0.13, 0.95); local(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.6); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.62, (x2, z2) => Math.hypot(p.x + x2 - m.x, p.z + z2 - m.z) > 0.75)) broadTree(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.2, rng, { crowns: JUNGLE, h: 0.45, w: 0.5 });
}
function buildCenote(b, pts, rng, ctx) {
  // Cenote: runde Kalksteinöffnung mit türkisem Wasser tief unten, Lianen, Holzleiter, Schwimmer
  const m = centroid(pts), y = gh(ctx, m.x, m.z);
  b.add('cyl16', '#c8bca4', m.x, y - 0.02, m.z, 1.1, 0.04, 1.1);
  b.add('cyl16', '#5a5448', m.x, y - 0.4, m.z, 0.86, 0.42, 0.86);
  b.add('cyl16', '#2ab0c0', m.x, y - 0.3, m.z, 0.82, 0.006, 0.82);
  for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283, p = loc(m.x, m.z, a, 0.42, 0); rod(b, '#3a6a2a', p.x, y + 0.02, p.z, p.x * 0.98 + m.x * 0.02, y - 0.2 - rng() * 0.1, p.z * 0.98 + m.z * 0.02, 0.008); b.add('puff', pick(rng, JUNGLE), loc(m.x, m.z, a, 0.55, 0).x, y + 0.02, loc(m.x, m.z, a, 0.55, 0).z, 0.2, 0.08, 0.16); }
  { const p = loc(m.x, m.z, 0.5, 0.38, 0); rod(b, '#8a6a44', p.x, y + 0.04, p.z, p.x, y - 0.3, p.z, 0.04, 'box'); }
  for (let k = 0; k < 3; k++) { const p = loc(m.x, m.z, k * 2.1, 0.18, 0); b.add('sphere', '#c8986a', p.x, y - 0.29, p.z, 0.05); }
  for (const p of pts) for (const [x, z] of placeSpread(rng, 2, 0.4, 0.62, (x2, z2) => Math.hypot(p.x + x2 - m.x, p.z + z2 - m.z) > 0.7)) broadTree(b, p.x + x, gh(ctx, p.x + x, p.z + z), p.z + z, 1.1, rng, { crowns: JUNGLE, h: 0.42, w: 0.48 });
}
function buildMariachi(b, pts, rng, ctx) {
  // Fiesta: Mariachi-Kapelle mit Sombreros, Papel-picado-Girlanden, Tänzerinnen in weiten Röcken, Piñata
  const masts = pts.map((p) => ({ x: p.x, z: p.z, y: gh(ctx, p.x, p.z) + 0.42 }));
  for (const p of masts) rod(b, '#6a4a2a', p.x, p.y - 0.42, p.z, p.x, p.y, p.z, 0.015);
  for (let k = 1; k < masts.length; k++) papelPicado(b, masts[k - 1].x, masts[k - 1].y, masts[k - 1].z, masts[k].x, masts[k].y, masts[k].z, rng);
  const m = mid(pts), ry = axis(pts[0], pts[2]);
  for (let k = 0; k < 6; k++) { const p = loc(m.x, m.z, ry, -0.3 + k * 0.12, -0.25), y = gh(ctx, p.x, p.z); person(b, p.x, y, p.z, rng, 0.8, { body: '#1a1a1e', hat: '#1a1a1e', hatShape: 'wide', skin: '#b8885a' }); if (k % 2) b.add('sphere', '#c88a3a', p.x + 0.04, y + 0.12, p.z + 0.05, 0.06, 0.08, 0.03, ry); else b.add('box', '#d8b030', p.x + 0.04, y + 0.17, p.z + 0.04, 0.02, 0.02, 0.1, ry); }
  for (let k = 0; k < 4; k++) { const p = loc(m.x, m.z, ry, -0.2 + k * 0.14, 0.15), y = gh(ctx, p.x, p.z), C = pick(rng, WALLS); b.add('cone8', C, p.x, y, p.z, 0.22, 0.14, 0.22); person(b, p.x, y + 0.02, p.z, rng, 0.7, { body: C, hat: '#1a1614', hatShape: 'cap', skin: '#b8885a' }); }
  { const p = loc(m.x, m.z, ry, 0, 0.45), y = gh(ctx, p.x, p.z) + 0.5; rod(b, '#f0f0f0', p.x, y + 0.2, p.z, p.x, y + 0.08, p.z, 0.003); b.add('sphere', '#e0306a', p.x, y, p.z, 0.14); for (let k = 0; k < 7; k++) b.add('cone8', pick(rng, PAPEL), loc(p.x, p.z, (k / 7) * 6.283, 0.07, 0).x, y, loc(p.x, p.z, (k / 7) * 6.283, 0.07, 0).z, 0.04, 0.12, 0.04, (k / 7) * 6.283, 0, Math.PI / 2); }
}
function buildZocalo(b, pts, rng, ctx) {
  // Zócalo: Kathedrale mit Doppeltürmen und Kuppel, Platz mit Fahne, Kiosk, Marktstände
  const m = centroid(pts), ry = axis(pts[0], pts[1]), y = footing(b, ctx, m.x, m.z, 1.1, 1.1, ry, '#8a7a6a');
  b.add('box', '#c8b898', m.x, y, m.z, 1.1, 0.02, 1.1, ry);
  { const c = loc(m.x, m.z, ry, 0, -0.3); b.add('box', '#c8a88a', c.x, y + 0.02, c.z, 0.5, 0.32, 0.36, ry); b.add('dome', '#d8a050', loc(c.x, c.z, ry, 0, -0.06).x, y + 0.34, loc(c.x, c.z, ry, 0, -0.06).z, 0.22, 0.2, 0.22); rod(b, '#3a3a3a', loc(c.x, c.z, ry, 0, -0.06).x, y + 0.54, loc(c.x, c.z, ry, 0, -0.06).z, loc(c.x, c.z, ry, 0, -0.06).x, y + 0.62, loc(c.x, c.z, ry, 0, -0.06).z, 0.008); for (const k of [-1, 1]) { const t = loc(c.x, c.z, ry, k * 0.28, 0.15); b.add('box', '#c8a88a', t.x, y + 0.02, t.z, 0.14, 0.56, 0.14, ry); b.add('box', '#b8987a', t.x, y + 0.58, t.z, 0.12, 0.14, 0.12, ry); b.add('dome', '#c8a88a', t.x, y + 0.72, t.z, 0.12, 0.1, 0.12); } const d = loc(c.x, c.z, ry, 0, 0.181); b.add('box', '#5a3a2a', d.x, y + 0.02, d.z, 0.1, 0.16, 0.01, ry); b.add('dome', '#5a3a2a', d.x, y + 0.18, d.z, 0.1, 0.05, 0.01, ry); }
  { const f = loc(m.x, m.z, ry, 0, 0.15); rod(b, '#d8d8d8', f.x, y + 0.02, f.z, f.x, y + 0.75, f.z, 0.012); for (let k = 0; k < 3; k++) b.add('box', ['#2a8a4a', '#f4f4f0', '#c8202a'][k], loc(f.x, f.z, ry, 0.06 + k * 0.08, 0).x, y + 0.64, loc(f.x, f.z, ry, 0.06 + k * 0.08, 0).z, 0.08, 0.12, 0.004, ry); }
  { const k = loc(m.x, m.z, ry, 0.32, 0.3); b.add('cyl8', '#c8b898', k.x, y + 0.02, k.z, 0.24, 0.04, 0.24); for (let i = 0; i < 6; i++) { const q = loc(k.x, k.z, (i * Math.PI) / 3, 0.1, 0); rod(b, '#2a6a4a', q.x, y + 0.06, q.z, q.x, y + 0.22, q.z, 0.01); } b.add('cone8', '#2a6a4a', k.x, y + 0.22, k.z, 0.3, 0.1, 0.3); }
  for (let k = 0; k < 4; k++) { const q = loc(m.x, m.z, ry, -0.4 + k * 0.12, 0.42), qy = y + 0.02; b.add('box', '#8a6a4a', q.x, qy, q.z, 0.1, 0.06, 0.08, ry); b.add('box', pick(rng, PAPEL), q.x, qy + 0.18, q.z, 0.12, 0.008, 0.12, ry); rod(b, '#6a5a4a', q.x, qy, q.z, q.x, qy + 0.18, q.z, 0.006); }
  for (let k = 0; k < 6; k++) { const [x, z] = inHex(rng, 0.3); local(b, m.x + x, y + 0.02, m.z + z + 0.1, rng, 0.6); }
}
function buildTrajineras(b, pts, rng) {
  // bunte Trajineras mit Bögen und Namen, Musiker auf einem Boot, Blumenverkäuferin im Kanu
  const top = pts[0].top, ry = axis(pts[0], pts[2]);
  for (let k = 0; k < 5; k++) {
    const p = pts[k % 3], q = loc(p.x, p.z, ry, (k > 2 ? 0.3 : -0.2), (k % 2 ? 0.25 : -0.2)), C = WALLS[k % WALLS.length];
    b.add('box', '#2a6a3a', q.x, top - 0.02, q.z, 0.22, 0.06, 0.6, ry + Math.PI / 2);
    for (const sd of [-1, 1]) for (const lz of [-0.2, 0.2]) { const s = loc(q.x, q.z, ry + Math.PI / 2, sd * 0.09, lz); rod(b, C, s.x, top + 0.04, s.z, s.x, top + 0.24, s.z, 0.012); }
    b.add('box', C, q.x, top + 0.24, q.z, 0.22, 0.02, 0.5, ry + Math.PI / 2);
    b.add('box', shade(C, 1.2), loc(q.x, q.z, ry + Math.PI / 2, 0, 0.25).x, top + 0.26, loc(q.x, q.z, ry + Math.PI / 2, 0, 0.25).z, 0.24, 0.08, 0.02, ry + Math.PI / 2);
    for (let i = 0; i < 2; i++) local(b, loc(q.x, q.z, ry + Math.PI / 2, 0, -0.1 + i * 0.2).x, top + 0.04, loc(q.x, q.z, ry + Math.PI / 2, 0, -0.1 + i * 0.2).z, rng, 0.5);
  }
  boat(b, pts[1].x, top, pts[1].z + 0.4, ry, 0.7, { hull: '#6a4a2a', person: '#e0306a', rng });
  for (let k = 0; k < 6; k++) b.add('sphere', MARIGOLD, pts[1].x + (rng() - 0.5) * 0.1, top + 0.06, pts[1].z + 0.4 + (rng() - 0.5) * 0.1, 0.03);
}
function buildCliffDivers(b, pts, rng) {
  // Klippenspringer: Felswand aus dem Meer, Kapelle oben, Springer in der Luft, Zuschauer
  const top = pts[0].top, m = pts[1], ry = axis(pts[0], pts[2]);
  const c = loc(m.x, m.z, ry, 0, -0.2);
  b.add('boulder', '#8a6a4a', c.x, top - 0.2, c.z, 0.7, 1.0, 0.5, ry);
  b.add('box', '#8a6a4a', c.x, top - 0.2, c.z, 0.5, 0.95, 0.3, ry);
  b.add('box', LIME, c.x, top + 0.75, c.z, 0.16, 0.12, 0.12, ry); b.add('dome', LIME, c.x, top + 0.87, c.z, 0.12, 0.08, 0.12); rod(b, '#3a3a3a', c.x, top + 0.95, c.z, c.x, top + 1.0, c.z, 0.006);
  person(b, loc(c.x, c.z, ry, 0.1, 0.16).x, top + 0.75, loc(c.x, c.z, ry, 0.1, 0.16).z, rng, 0.55, { body: '#c8986a', hat: '#2a2420', skin: '#c8986a' });
  { const d = loc(c.x, c.z, ry, 0, 0.45); b.add('cone8', '#c8986a', d.x, top + 0.4, d.z, 0.04, 0.16, 0.04, ry, Math.PI * 0.85); b.add('sphere', '#2a2420', d.x, top + 0.35, loc(d.x, d.z, ry, 0, 0.05).z, 0.035); }
  for (let k = 0; k < 3; k++) { const [x, z] = inHex(rng, 0.25); b.add('cyl16', '#f4f8fa', m.x + x, top + 0.002, m.z + 0.5 + z, 0.1, 0.004, 0.1); }
  for (const p of [pts[0], pts[2]]) { for (let k = 0; k < 2; k++) boat(b, p.x + (rng() - 0.5) * 0.4, top, p.z + (rng() - 0.5) * 0.4, rng() * 6, 0.8, { hull: pick(rng, WALLS), person: pick(rng, SERAPE), rng }); }
}
function buildMonarchs(b, pts, rng, ctx) {
  // Monarchfalterwald: Tannen dicht mit orangefarbenen Faltern behängt, Falterwolken, Besucher
  for (const p of pts) for (const [x, z] of placeSpread(rng, 3, 0.34, 0.58)) {
    const X = p.x + x, Z = p.z + z, y = gh(ctx, X, Z), h = 0.6 + rng() * 0.3;
    b.add('cyl6', '#5a4a3a', X, y, Z, 0.05, h * 0.4, 0.05);
    for (let k = 0; k < 4; k++) { const t = k / 4, r = 0.32 * (1 - t * 0.7); b.add('cone8', '#2a4a34', X, y + h * (0.15 + t * 0.6), Z, r, h * 0.35, r); for (let i = 0; i < 4; i++) { const a = rng() * 6.28, q = loc(X, Z, a, r * 0.42, 0); b.add('box', '#f08a10', q.x, y + h * (0.2 + t * 0.6), q.z, 0.05, 0.03, 0.006, a); } }
  }
  for (let k = 0; k < 30; k++) { const p = pick(rng, pts), [x, z] = inHex(rng, 0.6), y = gh(ctx, p.x + x, p.z + z) + 0.3 + rng() * 0.8; b.add('box', pick(rng, ['#f08a10', '#e07a10', '#1a1a1a']), p.x + x, y, p.z + z, 0.04, 0.003, 0.03, rng() * 6, rng()); }
  for (let k = 0; k < 3; k++) { const p = mid(pts), q = loc(p.x, p.z, k * 2, 0.3, 0); local(b, q.x, gh(ctx, q.x, q.z), q.z, rng, 0.65); }
}
function buildVolcano(b, pts, rng, ctx) {
  // rauchender Vulkan mit Schneekappe und Aschewolke, Dorfkirche am Fuß
  const m = centroid(pts), y = gh(ctx, m.x, m.z) - 0.05;
  b.add('cone8', '#5a4a44', m.x, y, m.z, 1.4, 1.1, 1.3);
  b.add('cone8', '#f4f4f6', m.x, y + 0.78, m.z, 0.42, 0.32, 0.4);
  b.add('cyl16', '#3a302c', m.x, y + 1.04, m.z, 0.2, 0.04, 0.2);
  steam(b, m.x, y + 1.15, m.z, rng, 7, 2.2, '#8a8480');
  { const p = pts[0], py = gh(ctx, p.x, p.z); b.add('box', '#e8c070', p.x, py, p.z, 0.2, 0.22, 0.3); b.add('box', '#e8c070', p.x + 0.06, py, p.z - 0.18, 0.1, 0.4, 0.1); b.add('dome', '#d84a2a', p.x + 0.06, py + 0.4, p.z - 0.18, 0.1, 0.08, 0.1); b.add('dome', '#d84a2a', p.x, py + 0.22, p.z + 0.03, 0.18, 0.12, 0.18); }
}

const LANDMARKS = [
  L('tequila', 'Destillerie', LINE3, 'agave', buildTequila),
  L('jimadores', 'Agavenernte', LINE3, 'agave', buildJimadores),
  L('hacienda', 'Hacienda', TRI, 'desert', buildHacienda),
  L('cactusforest', 'Kakteenwald', TRI, 'desert', buildCactusForest),
  L('pyramid', 'Stufenpyramide', RHOMB, 'jungle', buildPyramid),
  L('cenote', 'Cenote', TRI, 'jungle', buildCenote),
  L('mariachi', 'Fiesta', LINE3, 'pueblo', buildMariachi),
  L('zocalo', 'Zócalo', TRI, 'pueblo', buildZocalo),
  L('trajineras', 'Trajineras', TRI, 'coast', buildTrajineras),
  L('cliffdivers', 'Klippenspringer', LINE3, 'coast', buildCliffDivers),
  L('monarchs', 'Monarchfalterwald', TRI, 'sierra', buildMonarchs),
  L('volcano', 'Feuerberg', TRI, 'sierra', buildVolcano),
];
for (const d of LANDMARKS) if (d.cells[0][2] === 'sierra') d.pads = flatPad(0.6, 0.5);

// ---------- einzigartige Felder ----------
function uniqueDonkey(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0), ry = 0.6;
  quad(b, 0, y, 0, ry, 2, { body: '#8a7a6a', head: '#8a7a6a', ears: '#7a6a5a', len: 0.2, tall: 0.08, tail: '#5a4a3a' });
  for (const k of [-1, 1]) { const s = loc(0, 0, ry + Math.PI / 2, k * 0.13, 0); lying(b, 'cyl16', '#8a5a3a', s.x, y + 0.3, s.z, 0.14, 0.18, ry); }
  b.add('box', pick(rng, SERAPE), 0, y + 0.34, 0, 0.24, 0.02, 0.26, ry);
  for (let k = 0; k < 6; k++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.35) agave(b, x, gh(ctx, x, z), z, 1, rng); }
}
function uniqueBigCactus(b, rng, top, ctx) { cactus(b, 0, gh(ctx, 0, 0), 0, 2.6, () => 0.5); prickly(b, 0.35, gh(ctx, 0.35, 0.25), 0.25, 1.5, rng); b.add('boulder', '#b8644a', -0.35, gh(ctx, -0.35, 0.2) - 0.02, 0.2, 0.2, 0.14, 0.18); }
function uniqueOlmecHead(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  b.add('sphere', '#8a8270', 0, y + 0.3, 0, 0.62, 0.66, 0.56);
  b.add('dome', '#7a7262', 0, y + 0.45, -0.02, 0.64, 0.24, 0.58);
  for (const k of [-1, 1]) { b.add('sphere', '#6a6252', k * 0.12, y + 0.36, 0.25, 0.1, 0.05, 0.04); b.add('sphere', '#7a7262', k * 0.3, y + 0.3, 0, 0.08, 0.16, 0.1); }
  b.add('sphere', '#7a7262', 0, y + 0.26, 0.27, 0.14, 0.1, 0.08); b.add('box', '#6a6252', 0, y + 0.13, 0.25, 0.2, 0.05, 0.04);
  for (let k = 0; k < 4; k++) { const [x, z] = inHex(rng, 0.6); if (Math.hypot(x, z) > 0.45) bush(b, x, gh(ctx, x, z), z, 1, rng, JUNGLE); }
}
function uniquePinata(b, rng, top, ctx) {
  const y = gh(ctx, 0, 0);
  rod(b, '#6a4a2a', -0.4, y, 0, -0.4, y + 0.8, 0, 0.02); rod(b, '#6a4a2a', 0.4, y, 0, 0.4, y + 0.8, 0, 0.02); rod(b, '#f0f0f0', -0.4, y + 0.8, 0, 0.4, y + 0.8, 0, 0.004);
  rod(b, '#f0f0f0', 0, y + 0.8, 0, 0, y + 0.66, 0, 0.004);
  b.add('sphere', '#e0306a', 0, y + 0.55, 0, 0.26);
  for (let k = 0; k < 7; k++) { const a = (k / 7) * 6.283; b.add('cone8', PAPEL[k % PAPEL.length], Math.cos(a) * 0.12, y + 0.55 + Math.sin(a) * 0.12, 0, 0.07, 0.2, 0.07, 0, 0, -a + Math.PI / 2); }
  local(b, 0.15, y, 0.25, rng, 0.8); rod(b, '#8a6a4a', 0.2, y + 0.18, 0.25, 0.08, y + 0.4, 0.1, 0.01);
  for (let k = 0; k < 4; k++) { const p = loc(0, 0, k * 1.5 + 2, 0.45, 0); local(b, p.x, gh(ctx, p.x, p.z), p.z, rng, 0.6); }
}
function uniqueTurtle(b, rng, top) {
  b.add('dome', '#5a6a3a', 0, top - 0.04, 0, 0.6, 0.18, 0.7);
  for (let k = 0; k < 6; k++) b.add('cyl8', '#6a7a44', Math.cos(k) * 0.14, top + 0.08, Math.sin(k) * 0.16, 0.12, 0.02, 0.12);
  b.add('sphere', '#7a8a5a', 0, top, 0.42, 0.16, 0.12, 0.18);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add('box', '#7a8a5a', sx * 0.3, top - 0.01, sz * 0.2 + 0.05, 0.3, 0.03, 0.12, sx * sz * 0.6);
  for (let k = 0; k < 6; k++) { const [x, z] = inHex(rng, 0.5); b.add('sphere', '#f0d040', x, top - 0.05, z, 0.03, 0.02, 0.05); }
}
function uniqueSunStone(b, rng, top, ctx) {
  const y = footing(b, ctx, 0, 0, 0.7, 0.3, 0, '#8a7a6a');
  lying(b, 'cyl16', '#a89a84', 0, y + 0.36, 0, 0.7, 0.12, Math.PI / 2);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 8 + r * 4; k++) { const a = (k / (8 + r * 4)) * 6.283, rr = 0.06 + r * 0.075; b.add('box', '#7a6e5a', Math.cos(a) * rr, y + 0.36 + Math.sin(a) * rr, 0.062, 0.03, 0.03, 0.01, 0, 0, a); }
  b.add('cyl16', '#7a6e5a', 0, y + 0.36, 0.06, 0.1, 0.01, 0.1, 0, Math.PI / 2);
  b.add('box', '#8a7a6a', 0, y, 0, 0.4, 0.04, 0.2);
}

const RIM = (b) => ({
  agave: (x, y, z, rng, s) => agave(b, x, y, z, 0.6 * s, rng),
  desert: (x, y, z, rng, s) => (rng() < 0.5 ? prickly(b, x, y, z, 0.6 * s, rng) : b.add('boulder', '#c8946a', x, y - 0.01, z, 0.06 * s, 0.04 * s, 0.06 * s)),
  jungle: (x, y, z, rng, s) => bush(b, x, y, z, 0.8 * s, rng, JUNGLE),
  pueblo: (x, y, z, rng, s) => { if (rng() < 0.3) b.add('sphere', MARIGOLD, x, y + 0.03, z, 0.05 * s); },
  coast: (x, y, z, rng, s, g) => { if (g.s < 0.6 && rng() < 0.3) palm(b, x, y, z, 0.5 * s, rng, { frond: '#3a8a3a' }); },
  sierra: (x, y, z, rng, s) => b.add('boulder', '#7a6a5a', x, y - 0.02, z, 0.1 * s, 0.07 * s, 0.1 * s, rng() * 6),
});
const withRim = withRimOf(RIM);

const mexAir = makeAmbient([
  { n: 40, W: 36, H: 1.4, size: 0.04, speed: [-0.01, 0.01], sway: 1.2, opacity: 0.85, color: '#f08a10', flutter: 1.4, y0: 0.2 },
]);

export default {
  id: 'mexiko',
  name: 'Mexiko',
  blurb: 'Agaven, Pyramiden, Fiesta',
  badge: ['#86efac', '#16a34a', '#14532d'],
  glyph: 'cactus',
  ink: '#FFFFFF',
  background: '#d8c8b0',
  frontierColor: '#ffffff',
  slotColor: '#fbf4e8',
  frameColor: '#a0603a',
  defaultType: 'desert',
  start: ['desert', 'agave', 'jungle', 'pueblo', 'coast', 'sierra', 'desert'],
  waterType: 'coast',
  mountainType: 'sierra',
  relief: { low: '#a88a5a', rock: '#7a6a5a', dark: '#5a4a40', snow: '#f4f4f6', wet: '#5a4a3a', flower: '#8a7448', lush: '#4a6a34' },
  affinity: { jungle: 'green', agave: 'flower', desert: 'flower', coast: 'wet' },
  shore: '#e0d0a8',
  terrains: {
    agave: { surface: 'dirt', name: 'Agavenfeld', glyph: 'agave', ink: '#EEFAFF', rough: 0.9, color: '#a8845a', side: '#7a5a3a', ui: '#5a9aa8', weight: 17, deco: decoAgave },
    desert: { surface: 'sand', name: 'Kakteenwüste', glyph: 'cactus', ink: '#FFF6E8', rough: 0.95, color: '#c8a070', side: '#9a7048', ui: '#c88a4a', weight: 19, deco: decoDesert },
    jungle: { surface: 'moss', name: 'Dschungel', glyph: 'monstera', ink: '#E8FFE8', rough: 0.92, color: '#3a5a2e', side: '#4a3a2a', ui: '#2e7a3a', weight: 17, deco: decoJungle },
    pueblo: { surface: 'dirt', name: 'Pueblo', glyph: 'house', ink: '#FFF0F4', rough: 0.88, color: '#c8a888', side: '#8a6a4a', ui: '#e0306a', weight: 16, deco: decoPueblo },
    coast: { surface: 'sand', name: 'Karibik', glyph: 'wave', ink: '#E0FCFF', rough: 0.1, color: SEA, side: '#2a5a5a', ui: '#2aa0b0', height: 0.14, weight: 16, deco: decoCoast },
    sierra: { surface: 'rock', name: 'Sierra Madre', glyph: 'mountain', ink: '#FFF4F0', rough: 0.85, color: '#7a6a5a', side: '#4a4038', ui: '#7a5a4a', weight: 12, deco: decoSierra },
  },
  supers: LANDMARKS,
  edgeDeco,
  clusterNames: { agave: 'Agavenland', desert: 'Sonora', jungle: 'Yucatán', pueblo: 'Pueblo Mágico', coast: 'Riviera', sierra: 'Sierra Madre' },
  uniqueBase: { color: '#c8a070', side: '#9a7048' },
  uniques: [
    { id: 'donkey', name: 'Lastesel', likes: 'agave', mult: 2, build: uniqueDonkey },
    { id: 'bigcactus', name: 'Riesenkaktus', likes: 'desert', mult: 2, build: uniqueBigCactus },
    { id: 'olmechead', name: 'Kolossalkopf', likes: 'jungle', mult: 3, build: uniqueOlmecHead },
    { id: 'pinata', name: 'Piñata', likes: 'pueblo', mult: 2, build: uniquePinata },
    { id: 'turtle', name: 'Meeresschildkröte', likes: 'coast', mult: 2, build: uniqueTurtle },
    { id: 'sunstone', name: 'Sonnenstein', likes: 'sierra', mult: 2, build: uniqueSunStone, pad: 0.55 },
  ].map(withRim),
  ambient: mexAir,
  water: { absorb: [4, 1.2, 1.0], deep: '#0a5a6a', mix: 0.28, gain: 0.44 },
  // Himmel/Licht: kräftige Sonne, warmes Gelb, klares Blau
  sky: { top: '#2a70c8', mid: '#90c0e8', horizon: '#f4e4c8', fog: '#ecdcc0', sun: '#fff0c8', fill: '#d8ccb8', rim: '#ffc890', clouds: '#ffffff' },
  surfaces: {
    '#2aa0b0': [0.1, 0, 0], '#2a9ab0': [0.1, 0, 0], '#2ab0c0': [0.1, 0, 0], '#f08a10': [0.4, 0.2, 0], '#d8b030': [0.3, 1, 0],
  },
  en: {
    name: 'Mexico',
    blurb: 'Agave, pyramids, fiesta',
    terrains: { agave: 'Agave field', desert: 'Cactus desert', jungle: 'Jungle', pueblo: 'Pueblo', coast: 'Caribbean', sierra: 'Sierra Madre' },
    clusters: { agave: 'Agave land', desert: 'Sonora', jungle: 'Yucatán', pueblo: 'Magic town', coast: 'Riviera', sierra: 'Sierra Madre' },
    supers: {
      tequila: 'Distillery', jimadores: 'Agave Harvest', hacienda: 'Hacienda', cactusforest: 'Cactus Forest',
      pyramid: 'Step Pyramid', cenote: 'Cenote', mariachi: 'Fiesta', zocalo: 'Zócalo',
      trajineras: 'Trajineras', cliffdivers: 'Cliff Divers', monarchs: 'Monarch Forest', volcano: 'Fire Mountain',
    },
    uniques: { donkey: 'Pack Donkey', bigcactus: 'Giant Cactus', olmechead: 'Colossal Head', pinata: 'Piñata', turtle: 'Sea Turtle', sunstone: 'Sun Stone' },
  },
};
