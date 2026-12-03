// 2D-Vorschau der Teile im Stapel (inkl. halber Felder)
import { rotate, rotateSides, SQRT3 } from './hex.js';

function rainbowFill(ctx, x, y, s) {
  const g = ctx.createLinearGradient(x - s, y - s, x + s, y + s);
  ['#ff5e5e', '#ffb347', '#ffe66b', '#6bdc7a', '#5ab8ff', '#a77bff'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
  return g;
}

// Kantenwinkel im 2D-Canvas (gleiche Formel wie in der 3D-Welt, y entspricht z)
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const edgeAng = (i) => Math.atan2(1.5 * DIRS[i][1], SQRT3 * (DIRS[i][0] + DIRS[i][1] / 2));

function hexPath(ctx, cx, cy, s) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30);
    const x = cx + s * Math.cos(a), y = cy + s * Math.sin(a);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}

const EMOJI_FONT = 'system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
function icon(ctx, txt, x, y, size) {
  ctx.font = `${Math.round(size)}px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y + size * 0.06);
}

export function drawPiece(cv, piece, rot, theme) {
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = cv.clientWidth || 80, cssH = cv.clientHeight || 80;
  if (cv.width !== Math.round(cssW * dpr)) { cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); }
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  if (!piece) return;

  const cells = piece.cells.map(([q, r, t]) => {
    const [a, b] = rotate(q, r, rot);
    return { x: SQRT3 * (a + b / 2), y: 1.5 * b, t: Array.isArray(t) ? rotateSides(t, rot) : t };
  });
  const xs = cells.map((c) => c.x), ys = cells.map((c) => c.y);
  const minX = Math.min(...xs) - SQRT3 / 2, maxX = Math.max(...xs) + SQRT3 / 2;
  const minY = Math.min(...ys) - 1, maxY = Math.max(...ys) + 1;
  const s = Math.min(W / (maxX - minX), H / (maxY - minY), W / 2.4) * 0.9;
  const ox = W / 2 - ((minX + maxX) / 2) * s, oy = H / 2 - ((minY + maxY) / 2) * s;
  const bp = piece.kind === 'blueprint';

  for (const c of cells) {
    const cx = ox + c.x * s, cy = oy + c.y * s, r = s * 0.95;
    if (Array.isArray(c.t)) {
      // halbes Feld: 6 Keile in den Farben der Seiten
      for (let i = 0; i < 6; i++) {
        const a = edgeAng(i);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a - Math.PI / 6) * r, cy + Math.sin(a - Math.PI / 6) * r);
        ctx.lineTo(cx + Math.cos(a + Math.PI / 6) * r, cy + Math.sin(a + Math.PI / 6) * r);
        ctx.closePath();
        ctx.fillStyle = theme.terrains[c.t[i]].ui;
        ctx.fill();
        ctx.strokeStyle = theme.terrains[c.t[i]].ui;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      hexPath(ctx, cx, cy, r);
      ctx.lineWidth = Math.max(1, s * 0.06);
      ctx.strokeStyle = 'rgba(30,50,90,.35)';
      ctx.stroke();
      const groups = {};
      c.t.forEach((t, i) => { (groups[t] = groups[t] || []).push(i); });
      for (const [t, idxs] of Object.entries(groups)) {
        let vx = 0, vy = 0;
        for (const i of idxs) { vx += Math.cos(edgeAng(i)); vy += Math.sin(edgeAng(i)); }
        const len = Math.hypot(vx, vy) || 1;
        const d = idxs.length === 6 ? 0 : r * 0.5;
        icon(ctx, theme.terrains[t].icon, cx + (vx / len) * d, cy + (vy / len) * d, s * 0.55);
      }
      continue;
    }
    hexPath(ctx, cx, cy, r);
    if (bp) {
      ctx.fillStyle = '#eaf6ff';
      ctx.fill();
      ctx.setLineDash([s * 0.18, s * 0.12]);
      ctx.lineWidth = Math.max(1.5, s * 0.08);
      ctx.strokeStyle = '#5b7fc0';
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.fillStyle = c.t === 'rainbow' ? rainbowFill(ctx, cx, cy, s) : c.t === 'unique' ? '#ffd86b' : theme.terrains[c.t].ui;
      ctx.fill();
      ctx.lineWidth = Math.max(1, s * 0.06);
      ctx.strokeStyle = 'rgba(30,50,90,.35)';
      ctx.stroke();
    }
    const txt = c.t === 'rainbow' ? '🌈' : c.t === 'unique' ? theme.uniques.find((u) => u.id === piece.uniqueId).icon : theme.terrains[c.t].icon;
    icon(ctx, txt, cx, cy, s * 0.85);
  }
}

export function pieceLabel(piece, theme) {
  if (!piece) return '';
  if (piece.kind === 'blueprint') {
    const sup = theme.supers.find((s) => s.id === piece.superId);
    return `${sup.icon} Bauplan: ${sup.name}`;
  }
  if (piece.kind === 'unique') {
    const u = theme.uniques.find((x) => x.id === piece.uniqueId);
    return `✨ ${u.name} (⭐×${u.mult} neben ${theme.terrains[u.likes].icon})`;
  }
  if (piece.kind === 'rainbow') return '🌈 Joker (passt überall)';
  const t = piece.cells[0][2];
  if (Array.isArray(t)) {
    const n = {};
    t.forEach((x) => { n[x] = (n[x] || 0) + 1; });
    return 'Geteilt: ' + Object.entries(n).map(([x, k]) => `${theme.terrains[x].name} ${k === 3 ? '½' : k + '/6'}`).join(' | ');
  }
  return `${theme.terrains[t].name}${piece.cells.length > 1 ? ' ×' + piece.cells.length : ''}`;
}
