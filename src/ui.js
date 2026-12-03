// 2D-Vorschau der Teile im Stapel: kleine "Spielsteine" mit Seitenfläche, Fase, Verlauf und Glyphe
import { rotate, rotateSides, SQRT3 } from './hex.js';
import { drawGlyph } from './icons.js';

const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const edgeAng = (i) => Math.atan2(1.5 * DIRS[i][1], SQRT3 * (DIRS[i][0] + DIRS[i][1] / 2));

function shade(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const c = [16, 8, 0].map((s) => (n >> s) & 255).map((v) => Math.round(t < 0 ? v * (1 + t) : v + (255 - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

function hexPath(ctx, cx, cy, s) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const x = cx + s * Math.cos(a), y = cy + s * Math.sin(a);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
const corner = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];

function sparkle(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.15, y - s * 0.15, x + s, y);
  ctx.quadraticCurveTo(x + s * 0.15, y + s * 0.15, x, y + s);
  ctx.quadraticCurveTo(x - s * 0.15, y + s * 0.15, x - s, y);
  ctx.quadraticCurveTo(x - s * 0.15, y - s * 0.15, x, y - s);
  ctx.fill();
}

// opts: { thumb(id) -> Canvas|null, dim }
export function drawPiece(cv, piece, rot, theme, opts = {}) {
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cssW = cv.clientWidth || 80, cssH = cv.clientHeight || 80;
  if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) { cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); }
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  if (!piece) return;

  const cells = piece.cells.map(([q, r, t]) => {
    const [a, b] = rotate(q, r, rot);
    return { x: SQRT3 * (a + b / 2), y: 1.5 * b, t: Array.isArray(t) ? rotateSides(t, rot) : t };
  });
  const xs = cells.map((c) => c.x), ys = cells.map((c) => c.y);
  const minX = Math.min(...xs) - SQRT3 / 2, maxX = Math.max(...xs) + SQRT3 / 2;
  const minY = Math.min(...ys) - 1, maxY = Math.max(...ys) + 1.22;
  const s = Math.min(W / (maxX - minX), H / (maxY - minY), W / 2.3) * 0.86;
  const ox = W / 2 - ((minX + maxX) / 2) * s, oy = H / 2 - ((minY + maxY) / 2) * s;
  const bp = piece.kind === 'blueprint';
  const r = s * 0.94, depth = r * 0.2;

  // Bodenschatten
  for (const c of cells) {
    const cx = ox + c.x * s, cy = oy + c.y * s;
    ctx.save();
    ctx.filter = `blur(${Math.max(1, r * 0.08)}px)`;
    ctx.fillStyle = 'rgba(8,14,40,.35)';
    hexPath(ctx, cx + r * 0.04, cy + depth + r * 0.08, r * 0.96);
    ctx.fill();
    ctx.restore();
  }

  for (const c of cells.sort((a, b) => a.y - b.y)) {
    const cx = ox + c.x * s, cy = oy + c.y * s;
    const sides = Array.isArray(c.t) ? c.t : new Array(6).fill(c.t);
    const colorOf = (t) => (bp ? '#dbeafe' : t === 'rainbow' ? '#f5f5ff' : t === 'unique' ? '#f6c453' : theme.terrains[t].ui);

    // Seitenflächen (nur die nach vorn zeigenden Kanten)
    for (let i = 0; i < 6; i++) {
      const a = edgeAng(i);
      if (Math.sin(a) < 0.05) continue;
      const [x1, y1] = corner(cx, cy, r, a - Math.PI / 6), [x2, y2] = corner(cx, cy, r, a + Math.PI / 6);
      const g = ctx.createLinearGradient(0, Math.min(y1, y2), 0, Math.max(y1, y2) + depth);
      const base = colorOf(sides[i]);
      g.addColorStop(0, shade(base.startsWith('#') ? base : '#cccccc', -0.28));
      g.addColorStop(1, shade(base.startsWith('#') ? base : '#cccccc', -0.5));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x2, y2 + depth); ctx.lineTo(x1, y1 + depth); ctx.closePath();
      ctx.fill();
    }

    // Deckfläche
    ctx.save();
    hexPath(ctx, cx, cy, r);
    ctx.clip();
    if (c.t === 'rainbow') {
      const g = ctx.createConicGradient ? ctx.createConicGradient(0, cx, cy) : ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      ['#fb7185', '#fbbf24', '#34d399', '#38bdf8', '#a78bfa', '#fb7185'].forEach((col, i, arr) => g.addColorStop(i / (arr.length - 1), col));
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    } else {
      for (let i = 0; i < 6; i++) {
        const a = edgeAng(i);
        const [x1, y1] = corner(cx, cy, r * 1.05, a - Math.PI / 6), [x2, y2] = corner(cx, cy, r * 1.05, a + Math.PI / 6);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.closePath();
        ctx.fillStyle = colorOf(sides[i]);
        ctx.fill();
      }
    }
    // Licht von oben links + leichte Körnung über Verlauf
    const lg = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.6, cy + r);
    lg.addColorStop(0, 'rgba(255,255,255,.38)');
    lg.addColorStop(0.5, 'rgba(255,255,255,.05)');
    lg.addColorStop(1, 'rgba(10,20,60,.18)');
    ctx.fillStyle = lg;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (bp) {
      // Bauplan: Rasterlinien auf blauem Papier
      ctx.strokeStyle = 'rgba(37,99,235,.22)';
      ctx.lineWidth = Math.max(1, r * 0.03);
      for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(cx + k * r * 0.25, cy - r); ctx.lineTo(cx + k * r * 0.25, cy + r); ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - r, cy + k * r * 0.25); ctx.lineTo(cx + r, cy + k * r * 0.25); ctx.stroke(); }
    }
    ctx.restore();

    // Fase: helle Oberkante, dunkle Unterkante
    hexPath(ctx, cx, cy, r * 0.97);
    ctx.lineWidth = Math.max(1, r * 0.06);
    const eg = ctx.createLinearGradient(cx, cy - r, cx, cy + r);
    eg.addColorStop(0, 'rgba(255,255,255,.75)');
    eg.addColorStop(0.55, 'rgba(255,255,255,.08)');
    eg.addColorStop(1, 'rgba(0,10,40,.25)');
    ctx.strokeStyle = eg;
    ctx.stroke();
    if (bp) {
      hexPath(ctx, cx, cy, r * 0.84);
      ctx.setLineDash([r * 0.16, r * 0.1]);
      ctx.lineWidth = Math.max(1.5, r * 0.06);
      ctx.strokeStyle = '#2563eb';
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Symbol(e)
    if (c.t === 'rainbow') {
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(60,0,90,.45)'; ctx.shadowBlur = r * 0.15;
      sparkle(ctx, cx, cy, r * 0.42);
      ctx.shadowColor = 'transparent';
    } else if (c.t === 'unique') {
      const th = opts.thumb && opts.thumb(piece.uniqueId);
      if (th) ctx.drawImage(th, cx - r * 0.95, cy - r * 1.05, r * 1.9, r * 1.9);
    } else if (bp) {
      const t = theme.terrains[c.t];
      ctx.save();
      ctx.fillStyle = t.ui;
      hexPath(ctx, cx, cy, r * 0.5);
      ctx.fill();
      ctx.restore();
      drawGlyph(ctx, t.glyph, cx, cy, r * 0.62, t.ink);
    } else {
      const groups = {};
      sides.forEach((t, i) => { (groups[t] = groups[t] || []).push(i); });
      for (const [t, idxs] of Object.entries(groups)) {
        let vx = 0, vy = 0;
        for (const i of idxs) { vx += Math.cos(edgeAng(i)); vy += Math.sin(edgeAng(i)); }
        const len = Math.hypot(vx, vy) || 1;
        const d = idxs.length === 6 ? 0 : r * 0.48;
        const size = idxs.length === 6 ? r * 0.95 : r * (idxs.length >= 3 ? 0.62 : 0.5);
        drawGlyph(ctx, theme.terrains[t].glyph, cx + (vx / len) * d, cy + (vy / len) * d, size, theme.terrains[t].ink);
      }
    }
  }
}
