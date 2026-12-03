// 2D-Vorschau der Teile im Stapel
import { rotate, hexCorners2D, SQRT3 } from './hex.js';

function rainbowFill(ctx, x, y, s) {
  const g = ctx.createLinearGradient(x - s, y - s, x + s, y + s);
  ['#ff5e5e', '#ffb347', '#ffe66b', '#6bdc7a', '#5ab8ff', '#a77bff'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
  return g;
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
    return { x: SQRT3 * (a + b / 2), y: 1.5 * b, t };
  });
  const xs = cells.map((c) => c.x), ys = cells.map((c) => c.y);
  const minX = Math.min(...xs) - SQRT3 / 2, maxX = Math.max(...xs) + SQRT3 / 2;
  const minY = Math.min(...ys) - 1, maxY = Math.max(...ys) + 1;
  const s = Math.min(W / (maxX - minX), H / (maxY - minY), W / 2.4) * 0.9;
  const ox = W / 2 - ((minX + maxX) / 2) * s, oy = H / 2 - ((minY + maxY) / 2) * s;

  const bp = piece.kind === 'blueprint';
  for (const c of cells) {
    const cx = ox + c.x * s, cy = oy + c.y * s;
    const pts = hexCorners2D(cx, cy, s * 0.94);
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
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
    const icon = c.t === 'rainbow' ? '🌈' : c.t === 'unique' ? theme.uniques.find((u) => u.id === piece.uniqueId).icon : theme.terrains[c.t].icon;
    ctx.font = `${Math.round(s * 0.85)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(icon, cx, cy + s * 0.05);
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
  const counts = {};
  for (const [, , t] of piece.cells) counts[t] = (counts[t] || 0) + 1;
  return Object.entries(counts).map(([t, n]) => `${theme.terrains[t].name}${n > 1 ? ' ×' + n : ''}`).join(' + ');
}
