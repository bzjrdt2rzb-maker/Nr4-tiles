// Eigenes Symbol-System (keine Emoji).
// - UI-Symbole: 24er-Raster, Strich 2px, runde Enden, currentColor (Stil angelehnt an Lucide)
// - Spielsymbole: mehrschichtig (Verlauf, Facetten, Glanzlicht, Kontur)
// - Landschafts-Glyphen: Ebenen, die sowohl als SVG als auch per Path2D im Canvas gezeichnet werden

const UI = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  rotate: '<path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.9 1 6.7 2.7L21 8"/><path d="M21 3v5h-5"/>',
  rotateCcw: '<path d="M3 12a9 9 0 1 0 9-9 9.7 9.7 0 0 0-6.7 2.7L3 8"/><path d="M3 3v5h5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  play: '<path d="M7 4.6v14.8a1 1 0 0 0 1.5.9l12.2-7.4a1 1 0 0 0 0-1.8L8.5 3.7A1 1 0 0 0 7 4.6Z"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/>',
  autoBuild: '<path d="M12 3.2 19.6 7.6v8.8L12 20.8l-7.6-4.4V7.6Z"/><path d="M10 9v6l5-3Z"/>',
  fast: '<path d="M3.5 6.5v11l7.5-5.5Z"/><path d="M12.5 6.5v11l7.5-5.5Z"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M9 7h6"/>',
  hexes: '<path d="M7.5 3 11 5v4l-3.5 2L4 9V5Z"/><path d="M16.5 3 20 5v4l-3.5 2L13 9V5Z"/><path d="M12 12.5l3.5 2v4l-3.5 2-3.5-2v-4Z"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  vibrate: '<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M3 9v6M21 9v6"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  gamepad: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.4L2 14.6A3 3 0 0 0 7.2 17L9 15h6l1.8 2a3 3 0 0 0 5.2-2.4l-.7-6.2A4 4 0 0 0 17.3 5Z"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4"/>',
  hand: '<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10"/><path d="M12 10V4.5a1.5 1.5 0 0 1 3 0V10"/><path d="M15 10V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.8a6 6 0 0 1-4.8-2.4L3.6 14.4a1.6 1.6 0 0 1 2.5-2L9 15v-4"/>',
  lang: '<path d="M4 5h8M8 3v2M5.5 5c.8 3.5 3 6 6.5 7.5M10.5 5c-.8 3.5-3 6-6.5 7.5"/><path d="m13 21 4-9 4 9M14.5 17.5h5"/>',
  access: '<circle cx="12" cy="4.5" r="1.6"/><path d="M5 8.5 12 10l7-1.5M12 10v4.5L9 21M12 14.5l3 6.5"/>',
  cloud: '<path d="M7 18a5 5 0 1 1 .9-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18Z"/><path d="m9.5 13 2 2 3.5-3.5"/>',
  wifiOff: '<path d="M2 8.8a15 15 0 0 1 4.2-2.7M22 8.8A15 15 0 0 0 10.7 5M5 12.5a10 10 0 0 1 3.2-2.2M19 12.5a10 10 0 0 0-2.3-1.6M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4.5M12 8h.01"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M17 5h2.5A1.5 1.5 0 0 1 21 6.5c0 2.2-1.8 4-4 4M7 5H4.5A1.5 1.5 0 0 0 3 6.5c0 2.2 1.8 4 4 4"/>',
  infinity: '<path d="M12 12c-2-2.5-4-4-6-4a4 4 0 0 0 0 8c2 0 4-1.5 6-4Zm0 0c2 2.5 4 4 6 4a4 4 0 0 0 0-8c-2 0-4 1.5-6 4Z"/>',
  sparkles: '<path d="M11 3l1.8 4.7 4.7 1.8-4.7 1.8L11 16l-1.8-4.7-4.7-1.8 4.7-1.8Z"/><path d="M18.5 14.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8Z"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="7.8" cy="10.5" r="1.1"/><circle cx="11" cy="7" r="1.1"/><circle cx="15.5" cy="8.2" r="1.1"/><path d="M12 21a2.5 2.5 0 0 1 0-5h2a3 3 0 0 0 3-3"/>',
  text: '<path d="M4 7V5h10v2M9 5v14M7 19h4M14 13v-1h7v1M17.5 12v7M16 19h3"/>',
  move: '<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
  zoom: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m21 21-5.5-5.5M10.5 8v5M8 10.5h5"/>',
  orbit: '<ellipse cx="12" cy="12" rx="9.5" ry="4.5"/><path d="M18.5 8.4 21 7.2l-.3 2.8"/><circle cx="12" cy="12" r="2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
  shake: '<rect x="8" y="5" width="8" height="14" rx="2"/><path d="M4.5 8.5 3 12l1.5 3.5M19.5 8.5 21 12l-1.5 3.5"/>',
  hex: '<path d="M12 2.5 20.2 7.2v9.6L12 21.5l-8.2-4.7V7.2Z"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
};

// ---------- mehrschichtige Spielsymbole ----------
function starPath(cx, cy, R, r) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * Math.PI / 180, rr = i % 2 ? r : R;
    p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return p;
}
const f = (n) => +n.toFixed(2);
function starSymbol() {
  const pts = starPath(12, 12.6, 10, 4.5);
  const d = 'M' + pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + 'Z';
  let facets = '';
  for (let i = 0; i < 10; i++) {
    const a = pts[i], b = pts[(i + 1) % 10];
    const light = i % 2 === 0;
    facets += `<path d="M12 12.6L${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}Z" fill="${light ? '#FFF1B8' : '#F59E0B'}" opacity="${light ? 0.55 : 0.45}"/>`;
  }
  return `<path d="${d}" fill="url(#gr-star)"/>${facets}<path d="${d}" fill="none" stroke="#9A4A00" stroke-width="1.3" stroke-linejoin="round"/><path d="M9.2 7.6 10.4 4.9" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>`;
}

const GAME = {
  star: starSymbol(),
  energy: '<path d="M13.6 1.8 4.6 13.6h6.2L9.6 22.2l9.6-12.6h-6.4Z" fill="url(#gr-energy)"/><path d="M13.6 1.8 10.8 13.6H4.6Z" fill="#E0FBFF" opacity=".45"/><path d="M13.6 1.8 4.6 13.6h6.2L9.6 22.2l9.6-12.6h-6.4Z" fill="none" stroke="#0B4F63" stroke-width="1.3" stroke-linejoin="round"/><path d="M11.6 5.6 8.8 9.4" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>',
  gift: '<path d="M5 12h14v8.3a1.2 1.2 0 0 1-1.2 1.2H6.2A1.2 1.2 0 0 1 5 20.3Z" fill="url(#gr-gift)"/><path d="M12 12h7v8.3a1.2 1.2 0 0 1-1.2 1.2H12Z" fill="#7E22CE" opacity=".35"/><rect x="3.4" y="8" width="17.2" height="4.4" rx="1" fill="url(#gr-gift)"/><path d="M10.7 8h2.6v13.5h-2.6z" fill="url(#gr-ribbon)"/><path d="M12 8C10 3.8 6.4 4 6.4 6.2 6.4 8 12 8 12 8Zm0 0c2-4.2 5.6-4 5.6-1.8C17.6 8 12 8 12 8Z" fill="url(#gr-ribbon)" stroke="#9A4A00" stroke-width="1" stroke-linejoin="round"/><path d="M3.4 9a1 1 0 0 1 1-1h15.2a1 1 0 0 1 1 1v3.4H19v8a1.2 1.2 0 0 1-1.2 1.2H6.2A1.2 1.2 0 0 1 5 20.4v-8H3.4Z" fill="none" stroke="#5B1478" stroke-width="1.2" stroke-linejoin="round"/><path d="M5.2 9.6h3.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>',
  blueprint: '<path d="M4 4.5h12.5L20 8v11.5H4Z" fill="url(#gr-blue)"/><path d="M16.5 4.5V8H20Z" fill="#BFDBFE"/><path d="M12 8.2l3 1.7v3.5L12 15l-3-1.6V9.9Z" fill="none" stroke="#E0F2FE" stroke-width="1.3"/><path d="M6.5 17.2h11" stroke="#E0F2FE" stroke-width="1.2" stroke-dasharray="1.6 1.4"/><path d="M4 4.5h12.5L20 8v11.5H4Z" fill="none" stroke="#1E3A8A" stroke-width="1.3" stroke-linejoin="round"/>',
  joker: '<path d="M12 2.4 20.3 7.2v9.6L12 21.6l-8.3-4.8V7.2Z" fill="url(#gr-joker)"/><path d="M12 2.4v9.6l8.3-4.8Z" fill="#fff" opacity=".3"/><path d="M12 7.2l1.3 3.5 3.5 1.3-3.5 1.3-1.3 3.5-1.3-3.5-3.5-1.3 3.5-1.3Z" fill="#fff"/><path d="M12 2.4 20.3 7.2v9.6L12 21.6l-8.3-4.8V7.2Z" fill="none" stroke="#3B0764" stroke-width="1.2" stroke-linejoin="round"/>',
  perfect: '<path d="M12 1.8l2.4 7.8 7.8 2.4-7.8 2.4L12 22.2l-2.4-7.8L1.8 12l7.8-2.4Z" fill="url(#gr-perfect)"/><path d="M12 1.8 14.4 9.6 12 12Z" fill="#fff" opacity=".7"/><path d="M12 1.8l2.4 7.8 7.8 2.4-7.8 2.4L12 22.2l-2.4-7.8L1.8 12l7.8-2.4Z" fill="none" stroke="#0E7490" stroke-width="1.1" stroke-linejoin="round"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5Z" fill="url(#gr-star)"/><path d="M12 5l4.5 7L21 8l-2 11h-7Z" fill="#D97706" opacity=".35"/><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5Z" fill="none" stroke="#9A4A00" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="14.5" r="1.6" fill="#F0ABFC" stroke="#9A4A00" stroke-width=".8"/>',
  bolt0: '<path d="M13.6 1.8 4.6 13.6h6.2L9.6 22.2l9.6-12.6h-6.4Z" fill="#94A3B8"/><path d="M13.6 1.8 4.6 13.6h6.2L9.6 22.2l9.6-12.6h-6.4Z" fill="none" stroke="#334155" stroke-width="1.3" stroke-linejoin="round"/>',
};

const DEFS = `
<linearGradient id="gr-star" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE580"/><stop offset=".55" stop-color="#FBBF24"/><stop offset="1" stop-color="#EA8A0C"/></linearGradient>
<linearGradient id="gr-energy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A5F3FC"/><stop offset=".5" stop-color="#22D3EE"/><stop offset="1" stop-color="#0891B2"/></linearGradient>
<linearGradient id="gr-gift" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F5A3FF"/><stop offset="1" stop-color="#B42AD9"/></linearGradient>
<linearGradient id="gr-ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE580"/><stop offset="1" stop-color="#F59E0B"/></linearGradient>
<linearGradient id="gr-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#60A5FA"/><stop offset="1" stop-color="#1D4ED8"/></linearGradient>
<linearGradient id="gr-joker" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FB7185"/><stop offset=".3" stop-color="#FBBF24"/><stop offset=".55" stop-color="#34D399"/><stop offset=".8" stop-color="#60A5FA"/><stop offset="1" stop-color="#A78BFA"/></linearGradient>
<linearGradient id="gr-perfect" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ECFEFF"/><stop offset=".6" stop-color="#67E8F9"/><stop offset="1" stop-color="#22D3EE"/></linearGradient>`;

// ---------- Landschafts-Glyphen ----------
// Ebene: { d, tone: 'base'|'light'|'dark'|'hi', w?: Strichbreite (dann Linie statt Fläche) }
function snowflakeLayers() {
  let main = '', ticks = '';
  for (let i = 0; i < 6; i++) {
    const a = (i * 60 - 90) * Math.PI / 180;
    const ex = 12 + Math.cos(a) * 9.2, ey = 12 + Math.sin(a) * 9.2;
    main += `M12 12L${f(ex)} ${f(ey)}`;
    for (const [dist, len] of [[5.2, 2.6], [7.6, 1.8]]) {
      const bx = 12 + Math.cos(a) * dist, by = 12 + Math.sin(a) * dist;
      for (const s of [-1, 1]) {
        const ta = a + s * 0.85;
        ticks += `M${f(bx)} ${f(by)}L${f(bx + Math.cos(ta) * len)} ${f(by + Math.sin(ta) * len)}`;
      }
    }
  }
  return [
    { d: main + ticks, tone: 'dark', w: 3.4 },
    { d: main + ticks, tone: 'base', w: 2 },
    { d: 'M12 9.2l2.4 1.4v2.8L12 14.8l-2.4-1.4v-2.8Z', tone: 'light' },
  ];
}

// Kreis als Pfad
const circ = (x, y, r) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`;

// Margerite: fünf Blütenblätter, gelbe Mitte, Stiel mit Blatt
function flowerLayers() {
  let petals = '', shade = '';
  for (let i = 0; i < 5; i++) {
    const a = (i * 72 - 90) * Math.PI / 180;
    const x = 12 + Math.cos(a) * 3.9, y = 9.4 + Math.sin(a) * 3.9;
    petals += circ(x, y, 2.9);
    if (Math.cos(a) > 0.2) shade += circ(x, y, 2.9);
  }
  return [
    { d: 'M12 12.5v9.2', tone: 'dark', w: 2 },
    { d: 'M12 18.6c-1.2-2.6-3.6-3.4-5.8-3 .6 2.2 3 3.6 5.8 3Z', tone: 'dark' },
    { d: petals, tone: 'base' },
    { d: shade, tone: 'light' },
    { d: circ(12, 9.4, 2.4), tone: 'glow' },
    { d: 'M10.9 8.6a1.3 1.3 0 0 1 1.1-.7', tone: 'hi', w: 0.9 },
  ];
}

// Mitternachtssonne: Scheibe mit Strahlen
function sunLayers() {
  let rays = '';
  for (let i = 0; i < 8; i++) {
    const a = (i * 45) * Math.PI / 180;
    rays += `M${f(12 + Math.cos(a) * 6.6)} ${f(12 + Math.sin(a) * 6.6)}L${f(12 + Math.cos(a) * 9.8)} ${f(12 + Math.sin(a) * 9.8)}`;
  }
  return [
    { d: rays, tone: 'dark', w: 3.2 },
    { d: rays, tone: 'base', w: 1.9 },
    { d: circ(12, 12, 5.2), tone: 'glow' },
    { d: 'M9.4 10.2a3 3 0 0 1 2.2-1.6', tone: 'hi', w: 1.2 },
  ];
}

// spitzes Blatt / Korn von (x, y) in Richtung a (Grad), Länge len, Breite wid
function leaf(x, y, a, len, wid) {
  const r = (a * Math.PI) / 180, ux = Math.cos(r), uy = Math.sin(r), px = -uy * wid, py = ux * wid;
  const tx = x + ux * len, ty = y + uy * len, mx = x + ux * len * 0.5, my = y + uy * len * 0.5;
  return `M${f(x)} ${f(y)}Q${f(mx + px)} ${f(my + py)} ${f(tx)} ${f(ty)}Q${f(mx - px)} ${f(my - py)} ${f(x)} ${f(y)}Z`;
}

// Ähre: Halm mit Körnern links und rechts, Grannen
function wheatLayers() {
  let left = '', right = '', awns = '';
  for (let i = 0; i < 4; i++) {
    const y = 8.6 + i * 3;
    left += leaf(12, y + 1.6, 215, 4.4, 1.5);
    right += leaf(12, y + 1.6, 325, 4.4, 1.5);
    awns += `M${f(12 - 3.4)} ${f(y - 1)}l-1.6 -2.2M${f(12 + 3.4)} ${f(y - 1)}l1.6 -2.2`;
  }
  return [
    { d: 'M12 22V7', tone: 'dark', w: 1.6 },
    { d: awns, tone: 'light', w: 0.7 },
    { d: left + leaf(12, 7.4, 270, 5, 1.6), tone: 'base' },
    { d: right, tone: 'dark' },
    { d: 'M10.4 11.4 8.9 10', tone: 'hi', w: 0.9 },
  ];
}

// Olivenzweig mit Blättern und zwei Oliven
function oliveLayers() {
  const leaves = [[8.2, 16.4, 200], [10.6, 13.6, 290], [12.6, 11.2, 190], [15, 8.6, 280], [17.2, 6.4, 200]]
    .map(([x, y, a]) => leaf(x, y, a, 5.4, 1.7)).join('');
  return [
    { d: 'M3.6 21C8 16.6 12.4 11.6 20.4 3.6', tone: 'dark', w: 1.5 },
    { d: leaves, tone: 'base' },
    { d: leaf(15, 8.6, 280, 5.4, 1.7) + leaf(10.6, 13.6, 290, 5.4, 1.7), tone: 'light' },
    { d: circ(14.6, 14.8, 2.1) + circ(18.4, 11, 1.8), tone: 'shade' },
    { d: 'M13.9 14a.9.9 0 0 1 .9-.5M17.8 10.3a.8.8 0 0 1 .8-.4', tone: 'hi', w: 0.8 },
  ];
}

// Lavendel: drei Stängel mit Blütenähren
function lavenderLayers() {
  let buds = '', shade = '';
  for (const [x, top, lean] of [[8, 5, -0.18], [12, 3, 0], [16, 5.4, 0.18]]) {
    for (let k = 0; k < 4; k++) {
      const y = top + k * 2.2, cx = x + lean * (k * 2.2) - lean * 6;
      buds += circ(cx, y, 1.35 - k * 0.08);
      shade += circ(cx + 0.55, y + 0.3, 0.75);
    }
  }
  return [
    { d: 'M8.9 13.6 10.6 21.6M12 12.4V21.6M15.1 13.8 13.4 21.6', tone: 'dark', w: 1.3 },
    { d: buds, tone: 'base' },
    { d: shade, tone: 'dark' },
    { d: 'M6.6 21.6h10.8', tone: 'dark', w: 1.6 },
    { d: 'M11.3 2.6a1 1 0 0 1 .9-.3', tone: 'hi', w: 0.8 },
  ];
}

export const GLYPHS = {
  snowflake: snowflakeLayers(),
  flower: flowerLayers(),
  sun: sunLayers(),
  wheat: wheatLayers(),
  olive: oliveLayers(),
  lavender: lavenderLayers(),
  // Torii: zwei Pfosten, gebogener Querbalken mit schwarzer Kappe
  torii: [
    { d: 'M6.2 9.2h2.4V21H6.2zM15.4 9.2h2.4V21h-2.4z', tone: 'base' },
    { d: 'M15.4 9.2h2.4V21h-2.4z', tone: 'dark' },
    { d: 'M4.4 10.2h15.2v2H4.4z', tone: 'base' },
    { d: 'M1.8 5.4c3.4 1 6.8 1.4 10.2 1.4s6.8-.4 10.2-1.4l-.8 3.2c-3 .6-6.2.8-9.4.8s-6.4-.2-9.4-.8Z', tone: 'light' },
    { d: 'M1.6 4.2c3.4 1 6.8 1.4 10.4 1.4s7-.4 10.4-1.4l-.4 1.8c-3.4 1-6.6 1.4-10 1.4S5.4 7 2 6Z', tone: 'shade' },
    { d: 'M11 8.8h2v3.4h-2z', tone: 'dark' },
  ],
  // Kirschblüte: fünf eingekerbte Blütenblätter mit Staubgefäßen
  blossom: [
    { d: 'M12.0 12.0C9.4 9.8 9.0 5.2 10.6 3.0L12.0 4.6L13.4 3.0C15.0 5.2 14.6 9.8 12.0 12.0Z', tone: 'base' },
    { d: 'M12.0 12.0C13.3 8.8 17.5 7.0 20.1 7.9L19.0 9.7L21.0 10.6C19.4 12.8 14.9 13.8 12.0 12.0Z', tone: 'base' },
    { d: 'M12.0 12.0C15.4 12.3 18.4 15.7 18.4 18.5L16.3 18.0L16.2 20.1C13.6 19.3 11.2 15.3 12.0 12.0Z', tone: 'dark' },
    { d: 'M12.0 12.0C12.8 15.3 10.4 19.3 7.8 20.1L7.7 18.0L5.6 18.5C5.6 15.7 8.6 12.3 12.0 12.0Z', tone: 'dark' },
    { d: 'M12.0 12.0C9.1 13.8 4.6 12.8 3.0 10.6L5.0 9.7L3.9 7.9C6.5 7.0 10.7 8.8 12.0 12.0Z', tone: 'base' },
    { d: 'M12 9.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z', tone: 'glow' },
    { d: 'M10.6 5.8c-.2 1.4.2 2.8 1 3.8', tone: 'hi', w: 1 },
  ],
  // Bambus: drei Halme mit Knoten und Blättern
  bamboo: [
    { d: 'M5.4 22V3.4h2.6V22zM10.8 22V6h2.6v16zM16.4 22V2h2.6v20z', tone: 'base' },
    { d: 'M7 22V3.4h1V22zM12.4 22V6h1v16zM18 22V2h1v20z', tone: 'dark' },
    { d: 'M5 9h3.4M5 15.4h3.4M10.4 12h3.4M10.4 18h3.4M16 7.4h3.4M16 13.6h3.4', tone: 'shade', w: 1.1 },
    { d: 'M8 8.8c2-2.6 4.4-3.2 6.6-2.8-1.6 1.8-4 2.8-6.6 2.8ZM19 12.6c1.4-2 2.8-2.4 4-2.2-.8 1.6-2.2 2.4-4 2.2ZM5.4 13.6C3.6 12 2 12 1 12.4c1 1.4 2.6 1.8 4.4 1.2Z', tone: 'light' },
  ],
  // Reispflanze: gebogene Rispen über Wasserlinie
  rice: [
    { d: 'M2 18.6c3.2-.8 6.4-.8 10 0s6.8.8 10 0V22H2Z', tone: 'dark' },
    { d: 'M12 19V7.4M8 19c0-4 .6-7.6 2.6-10.4M16 19c0-4-.6-7.6-2.6-10.4M5 19c-.2-2.6.4-5 1.6-7M19 19c.2-2.6-.4-5-1.6-7', tone: 'base', w: 1.4 },
    { d: 'M12 7.4c-1.2-1.8-1-3.6.4-5.2 1 1.8.8 3.6-.4 5.2ZM10.6 8.6c-2-.4-3-1.8-3.2-3.6 2 .2 3 1.6 3.2 3.6ZM13.4 8.6c2-.4 3-1.8 3.2-3.6-2 .2-3 1.6-3.2 3.6ZM6.6 12c-1.8-.6-2.6-2-2.6-3.6 1.8.4 2.6 1.8 2.6 3.6ZM17.4 12c1.8-.6 2.6-2 2.6-3.6-1.8.4-2.6 1.8-2.6 3.6Z', tone: 'light' },
    { d: 'M3 20.4h4M14 20.6h5', tone: 'hi', w: 0.9 },
  ],
  // Vulkan mit Schneekrone und Rauchwolke
  volcano: [
    { d: 'M1.4 21.4 8.4 9.6h7.2l7 11.8Z', tone: 'base' },
    { d: 'M12 9.6h3.6l7 11.8H15Z', tone: 'dark' },
    { d: 'M8.4 9.6h7.2l1.6 2.8-1.6-.6-1.4 1.2-1.8-1-1.6 1-1.6-1.2-1.6.8Z', tone: 'light' },
    { d: 'M10.2 8.4C8.6 8 7.8 6.4 8.6 5c.6-1 1.8-1.2 2.6-.8.4-1.6 2.2-2.4 3.6-1.6 1.2.6 1.6 2 1 3 1.2.4 1.6 1.8.8 2.6-.6.6-1.6.6-2.2.2Z', tone: 'shade' },
  ],
  // Palme: gebogener Stamm, fünf Wedel, Datteln
  palm: [
    { d: 'M11 22c.6-5 1.4-9.6 2.8-12.6l1.6.6c-1.2 3-1.8 7.4-2.2 12Z', tone: 'dark' },
    { d: 'M14.4 9.6C12 6.4 7.6 5.6 3.6 7.6c3 .2 5.8 1 8 3ZM14.6 9.4c1.2-3.6 4.6-6 9-5.6-2.6 1.2-5 3-6.6 5.6ZM14.4 9.8c-3.6.4-6.6 3-8 6.8 2-2 4.6-3.6 7.6-4.4ZM14.8 9.8c3.4-.4 6.4 1.8 7.6 5.4-2-1.6-4.4-2.8-7.2-3.2ZM14.4 9.4C13.6 6 10.6 3.2 7 2.6c2 1.6 3.8 3.8 5 6.8Z', tone: 'base' },
    { d: 'M14.4 9.6C12 6.4 7.6 5.6 3.6 7.6c3 .2 5.8 1 8 3ZM14.4 9.8c-3.6.4-6.6 3-8 6.8 2-2 4.6-3.6 7.6-4.4Z', tone: 'dark' },
    { d: 'M13.2 11.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM15.4 11.2a1.1 1.1 0 1 1 0 2.2 1.1 1.1 0 0 1 0-2.2Z', tone: 'glow' },
    { d: 'M15.6 8.6c1.4-2.4 3.6-3.8 6-4.2', tone: 'hi', w: 0.9 },
  ],
  // Dünen: zwei geschwungene Sandrücken mit Schattenseite, Sonne
  dune: [
    { d: 'M1.6 20.4c2.6-5.6 6-8.6 9.4-8.6 2.6 0 4 1.6 5.4 3.2 1.6-1.4 3.4-2 5.8-1.6V21.6H1.6Z', tone: 'base' },
    { d: 'M11 11.8c2.6 0 4 1.6 5.4 3.2-2.4.6-4.6 2.8-6 6.6H7.2c1.6-4 2.8-7.6 3.8-9.8Z', tone: 'dark' },
    { d: 'M16.4 15c1.6-1.4 3.4-2 5.8-1.6v2.4c-2.6.2-4.4 1.6-5.6 3.4Z', tone: 'shade' },
    { d: 'M17.6 3.4a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z', tone: 'glow' },
    { d: 'M3.6 18.4c2-3.4 4.4-5.4 7-5.8', tone: 'hi', w: 1 },
  ],
  // Schirmakazie: flache Krone auf dünnem gegabeltem Stamm
  acacia: [
    { d: 'M11.2 21.4V14l-3.6-3.2 1-.8 3.2 2.6 3.4-3 .9.8-3.5 3.6v7.4Z', tone: 'dark' },
    { d: 'M2 9.4c1.6-2.6 5.6-4 10-4s8.4 1.4 10 4c-1.6 1.6-5.6 2.4-10 2.4S3.6 11 2 9.4Z', tone: 'base' },
    { d: 'M12 11.8c4.4 0 8.4-.8 10-2.4-.6-1-1.6-1.8-3-2.4-1 1.8-3.8 3-7 3.4Z', tone: 'dark' },
    { d: 'M4.6 8.4c2-1.4 4.6-2 7.4-2', tone: 'hi', w: 1 },
    { d: 'M5 21.6h14', tone: 'shade', w: 1.2 },
  ],
  // Tafelberg: flache Kuppe, geschichtete Felswand, Geröll
  mesa: [
    { d: 'M1.6 21.4 4.4 9.4h15.2l2.8 12Z', tone: 'base' },
    { d: 'M14 9.4h5.6l2.8 12h-6.2Z', tone: 'dark' },
    { d: 'M3.6 12.6h16.8M2.8 16.2h18.4', tone: 'shade', w: 1.1 },
    { d: 'M4.4 9.4h15.2l.4 1.6H4Z', tone: 'light' },
    { d: 'M6 8.2c1-.8 2.4-.8 3.4 0', tone: 'hi', w: 1 },
  ],
  // Kokospalme am Strand: stark geneigter Stamm, Kokosnüsse, Wellenlinie
  coconut: [
    { d: 'M2 19.4c3.4-1 6.6-1 10 0s6.6 1 10 0V22H2Z', tone: 'shade' },
    { d: 'M8.6 20c0-4.6 1.6-9 4.4-12.2l1.4 1c-2.4 3-3.6 7-3.6 11.2Z', tone: 'dark' },
    { d: 'M13.8 8.2C11.6 5 7.2 4.4 3.4 6.4c3 0 5.8.8 8 2.6ZM14 8c1.4-3.4 4.8-5.4 9-4.6-2.6 1-4.8 2.6-6.4 5ZM13.8 8.6c-3.4.6-6 3.2-7 6.8 1.8-2 4.2-3.4 7-4ZM14.4 8.4c3.2 0 6 2.2 7 5.6-1.8-1.6-4-2.6-6.6-3Z', tone: 'base' },
    { d: 'M13.8 8.2C11.6 5 7.2 4.4 3.4 6.4c3 0 5.8.8 8 2.6ZM13.8 8.6c-3.4.6-6 3.2-7 6.8 1.8-2 4.2-3.4 7-4Z', tone: 'dark' },
    { d: 'M12.6 9.4a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6ZM15 9.6a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z', tone: 'shade' },
    { d: 'M15.2 7.4c1.4-2.2 3.6-3.4 6-3.6', tone: 'hi', w: 0.9 },
  ],
  // Monstera-Blatt mit Schlitzen und Löchern
  monstera: [
    { d: 'M12 21.6c-.4-2-.6-3.8-.4-5.6C6 16 2.4 12.4 2.6 7.8 3 3.8 7 1.8 11 2.4c5.4.8 9.6 4.8 10.2 9.6.4 3.8-2.6 6.4-6.8 5.4-.8 1.4-1.4 2.8-1.6 4.2Z', tone: 'base' },
    { d: 'M11.6 16c.2-4.8 1-9.4 2.4-13.2 4 1.6 6.8 5.2 7.2 9.2.4 3.8-2.6 6.4-6.8 5.4Z', tone: 'dark' },
    { d: 'M6.2 6.6a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6ZM8.2 11.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM16.6 8.4a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Z', tone: 'shade' },
    { d: 'M12 16 3.4 12.4M12.2 12.4 3 7.6M13 8.6 7.4 3M12.6 13.6l8 .6M13.4 9.4l6.6-2.6', tone: 'shade', w: 0.9 },
    { d: 'M12 21.6c-.2-6.6.6-13 3-18.4', tone: 'light', w: 1.1 },
  ],
  // Pfahlhütte: hohes Strohdach, Bambuswand, Pfähle über dem Wasser
  hut: [
    { d: 'M5.6 15.4h2v6.2h-2zM16.4 15.4h2v6.2h-2z', tone: 'shade' },
    { d: 'M2 20.4c3.4-1 6.6-1 10 0s6.6 1 10 0V22H2Z', tone: 'dark' },
    { d: 'M4.2 13.6h15.6v2.2H4.2z', tone: 'dark' },
    { d: 'M6 9.6h12v4H6z', tone: 'light' },
    { d: 'M10.6 10.4h2.8v3.2h-2.8z', tone: 'shade' },
    { d: 'M12 2.2 1.6 10.8h20.8Z', tone: 'base' },
    { d: 'M12 2.2l10.4 8.6H12Z', tone: 'dark' },
    { d: 'M5 8.4h3M8 6h2.4M14 6h2.4M16 8.4h3', tone: 'shade', w: 0.8 },
  ],
  // Bananenstaude mit Fruchtstand
  banana: [
    { d: 'M11 22v-9.6h2V22Z', tone: 'dark' },
    { d: 'M12 12.6C9.4 9 5.4 7.6 1.6 8.6c3.4.8 6.6 2.4 9 5ZM12 12.6c2.6-3.6 6.6-5 10.4-4-3.4.8-6.6 2.4-9 5ZM12 12C10.6 7.6 11.4 4 14.4 1.8c-.8 3.4-1 6.6-.6 10Z', tone: 'base' },
    { d: 'M12 12.6c2.6-3.6 6.6-5 10.4-4-3.4.8-6.6 2.4-9 5Z', tone: 'dark' },
    { d: 'M13.4 14c1.8.2 3.6 1.2 4.4 3-1.8-.4-3.2-1.2-4.4-3ZM13.4 15.6c1.6.6 3 1.8 3.4 3.6-1.6-.6-2.8-1.8-3.4-3.6ZM13.2 17.2c1.4.8 2.2 2.2 2.2 3.6-1.2-.8-2-2-2.2-3.6Z', tone: 'glow' },
  ],
  // Ahornblatt: fünf spitze Lappen, Stiel, Blattadern
  mapleleaf: [
    { d: 'M12 1.8l1.6 3.4 1.8-.8-.6 4.4 2.8-2.6.6 1.8 3.4-.6-1.2 3.2 1.6.8-4.6 3.4.6 1.8-4.6-.6.2 4.6h-3.2l.2-4.6-4.6.6.6-1.8L1.8 11.4l1.6-.8-1.2-3.2 3.4.6.6-1.8 2.8 2.6-.6-4.4 1.8.8Z', tone: 'base' },
    { d: 'M12 1.8l1.6 3.4 1.8-.8-.6 4.4 2.8-2.6.6 1.8 3.4-.6-1.2 3.2 1.6.8-4.6 3.4.6 1.8-4.6-.6.2 4.6H12Z', tone: 'dark' },
    { d: 'M12 22.6v-5.8M12 16.8V5.4M12 13.4 6.4 9M12 13.4 17.6 9M12 15.6l-4.4 1.6M12 15.6l4.4 1.6', tone: 'shade', w: 0.9 },
    { d: 'M10.6 5.6 12 2.8', tone: 'hi', w: 1 },
  ],
  // Kürbis mit Rippen und Stiel
  pumpkin: [
    { d: 'M12 6.6c-2.2-1-6.2-.6-8 2.2-1.8 2.8-1.4 7.4.8 9.8 1.8 2 4.6 2.6 7.2 2.4 2.6.2 5.4-.4 7.2-2.4 2.2-2.4 2.6-7 .8-9.8-1.8-2.8-5.8-3.2-8-2.2Z', tone: 'base' },
    { d: 'M12 6.6c2.2-1 6.2-.6 8 2.2 1.8 2.8 1.4 7.4-.8 9.8-1.8 2-4.6 2.6-7.2 2.4Z', tone: 'dark' },
    { d: 'M12 7c-1.6 2.6-1.8 9.4 0 14M12 7c1.6 2.6 1.8 9.4 0 14M8 7.4c-2.2 3-2.4 9-.2 12.6M16 7.4c2.2 3 2.4 9 .2 12.6', tone: 'shade', w: 0.9 },
    { d: 'M11.4 7V3.6c0-.8.6-1.4 1.4-1.4h.8l-.4 1.4c-.4.2-.6.6-.6 1V7Z', tone: 'shade' },
    { d: 'M13.2 4.2c1.6-1.4 3.6-1.6 5-1-1.2 1.2-2.8 1.8-5 1Z', tone: 'light' },
    { d: 'M5.6 10.4c-.6 1.6-.6 3.6 0 5', tone: 'hi', w: 1 },
  ],
  // Kristall: drei sechseckige Spitzen, Lichtkante
  crystal: [
    { d: 'M12 1.8l3.2 4.4v11.4L12 21.6l-3.2-4V6.2Z', tone: 'base' },
    { d: 'M12 1.8l3.2 4.4v11.4L12 21.6Z', tone: 'dark' },
    { d: 'M5.4 9.6l2.4-1.4 1 2v8.4l-2.4 1.6-2-2.6V12Z', tone: 'light' },
    { d: 'M18.6 9.6l-2.4-1.4-1 2v8.4l2.4 1.6 2-2.6V12Z', tone: 'shade' },
    { d: 'M10.4 6.4v9.8', tone: 'hi', w: 1 },
    { d: 'M12 1.8l-1.6 4.6M12 1.8l1.6 4.6', tone: 'glow', w: 0.8 },
  ],
  // Pilz: gepunkteter Hut über hellem Stiel
  shroom: [
    { d: 'M9.6 12.6h4.8l.8 7.6c0 .8-1.4 1.4-3.2 1.4s-3.2-.6-3.2-1.4Z', tone: 'light' },
    { d: 'M12 12.6h2.4l.8 7.6c0 .8-1.4 1.4-3.2 1.4Z', tone: 'shade' },
    { d: 'M2.4 12.6C2.4 7 6.6 3 12 3s9.6 4 9.6 9.6c0 .8-.6 1.2-1.4 1.2H3.8c-.8 0-1.4-.4-1.4-1.2Z', tone: 'base' },
    { d: 'M12 3c5.4 0 9.6 4 9.6 9.6 0 .8-.6 1.2-1.4 1.2H12Z', tone: 'dark' },
    { d: 'M7.2 6.8a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8ZM12.4 5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM16.2 8.6a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2ZM10 10a1 1 0 1 1 0 2 1 1 0 0 1 0-2Z', tone: 'glow' },
  ],
  // Distel: stachliger Blütenkopf mit Kelch und Blättern
  thistle: [
    { d: 'M11.2 13.4h1.6V22h-1.6z', tone: 'shade' },
    { d: 'M12 18.6c-2.4-1.6-5.4-1.4-7.4.2 1.4.2 2.6.8 3.2 1.8 1.2-1.4 2.6-1.8 4.2-2ZM12 16.4c2.4-1.6 5.4-1.4 7.4.2-1.4.2-2.6.8-3.2 1.8-1.2-1.4-2.6-1.8-4.2-2Z', tone: 'light' },
    { d: 'M7.6 9.4c0 2.8 1.8 4.6 4.4 4.6s4.4-1.8 4.4-4.6Z', tone: 'dark' },
    { d: 'M8 9.6 7 11.2M10 12.6 9.4 14.2M14 12.6l.6 1.6M16 9.6l1 1.6', tone: 'dark', w: 1 },
    { d: 'M8.2 9.4C7.4 6.2 8 3.4 9 2.2l.8 2.4.8-3 1.4 3 1.4-3 .8 3 .8-2.4c1 1.2 1.6 4 .8 7.2Z', tone: 'base' },
    { d: 'M12 1.6l1.4 3 1.4-3 .8 3 .8-2.4c1 1.2 1.6 4 .8 7.2H12Z', tone: 'shade' },
    { d: 'M9.6 8.4c-.2-1.4 0-2.8.4-3.8', tone: 'hi', w: 1 },
  ],
  // Schaf: Wollknäuel mit dunklem Kopf und Beinen
  sheep: [
    { d: 'M7.4 16.4h1.6v4.4H7.4zM14.6 16.4h1.6v4.4h-1.6z', tone: 'shade' },
    { d: 'M5.6 12.2c-1.6-.4-2.4-2.4-1.4-3.8.6-1 1.8-1.2 2.8-.8.2-1.6 1.8-2.8 3.4-2.4.8-1.2 2.8-1.6 4-.6 1.4-.6 3.2.2 3.6 1.8 1.6.2 2.6 1.8 2 3.4 1 1 .8 2.8-.4 3.6.2 1.6-1.2 3-2.8 2.8-.8 1.2-2.6 1.6-3.8.8-1.2.8-3 .6-3.8-.6-1.6.2-3-1.2-2.8-2.8-.6-.2-1-.6-1.2-1.2Z', tone: 'light' },
    { d: 'M12 5.6c.8-1.2 2.8-1.6 4-.6 1.4-.6 3.2.2 3.6 1.8 1.6.2 2.6 1.8 2 3.4 1 1 .8 2.8-.4 3.6.2 1.6-1.2 3-2.8 2.8-.8 1.2-2.6 1.6-3.8.8-.6.4-1.6.6-2.6.4Z', tone: 'base' },
    { d: 'M3.4 10.4c0-1.6 1.2-2.8 2.6-2.8s2.4 1.2 2.4 2.8-1 3.4-2.4 3.4-2.6-1.8-2.6-3.4Z', tone: 'dark' },
    { d: 'M2.6 9.4 4 8.6M7.8 8.4l1.6-.4', tone: 'dark', w: 1.2 },
    { d: 'M9.6 7.4c1-.8 2.4-1 3.6-.4', tone: 'hi', w: 1 },
  ],
  // Tulpe: Kelch aus drei Blütenblättern, Stiel, zwei Blätter
  tulip: [
    { d: 'M11.2 12h1.6v10h-1.6z', tone: 'shade' },
    { d: 'M11.4 21.6C8 20.8 5.4 17.6 5.2 13.6c2.8.6 5.4 3 6.2 8ZM12.6 21.6c3.4-.8 6-4 6.2-8-2.8.6-5.4 3-6.2 8Z', tone: 'light' },
    { d: 'M6.8 4.2c1.4.6 2.4 1.8 3 3.2L12 3l2.2 4.4c.6-1.4 1.6-2.6 3-3.2.6 3.4.4 6.6-.8 8.6-1 1.6-2.6 2.4-4.4 2.4s-3.4-.8-4.4-2.4c-1.2-2-1.4-5.2-.8-8.6Z', tone: 'base' },
    { d: 'M12 3l2.2 4.4c.6-1.4 1.6-2.6 3-3.2.6 3.4.4 6.6-.8 8.6-1 1.6-2.6 2.4-4.4 2.4Z', tone: 'dark' },
    { d: 'M8.6 7.8c-.2 1.6 0 3.2.8 4.4', tone: 'hi', w: 1 },
  ],
  // Windmühle: Turm mit Kappe, vier Flügel mit Gitter
  windmill: [
    { d: 'M9.4 11h5.2l1.6 11H7.8Z', tone: 'base' },
    { d: 'M12 11h2.6l1.6 11H12Z', tone: 'dark' },
    { d: 'M8.8 11.4 12 7.6l3.2 3.8Z', tone: 'shade' },
    { d: 'M11 18.4h2V22h-2z', tone: 'shade' },
    { d: 'M12 9.2 3 2.6M12 9.2l9-6.6M12 9.2l-9 6.6M12 9.2l9 6.6', tone: 'light', w: 1.4 },
    { d: 'M4.4 2.2 8 6.6 9.4 5.2 6 1.2ZM19.6 16.2 16 11.8l-1.4 1.4 3.4 4Z', tone: 'light' },
    { d: 'M18.4 1.6 15 5.6l1.4 1.2 3.6-4ZM5.6 16.8 9 12.8l-1.4-1.2-3.6 4Z', tone: 'light' },
    { d: 'M12 8a1.2 1.2 0 1 1 0 2.4A1.2 1.2 0 0 1 12 8Z', tone: 'shade' },
  ],
  // Geysir: Dampfsäule aus Wolkenbällen über einem Becken
  geyser: [
    { d: 'M3 20.4c1.6-1.6 5-2.4 9-2.4s7.4.8 9 2.4c-1.6 1.2-5 1.8-9 1.8s-7.4-.6-9-1.8Z', tone: 'dark' },
    { d: 'M6.6 20c1.4-.8 3.2-1.2 5.4-1.2s4 .4 5.4 1.2c-1.4.6-3.2.9-5.4.9s-4-.3-5.4-.9Z', tone: 'glow' },
    { d: 'M10.4 19.2 11 9h2l.6 10.2Z', tone: 'light' },
    { d: 'M7.4 9.6a3 3 0 0 1 1.2-5.2 3.8 3.8 0 0 1 6.8 0 3 3 0 0 1 1.2 5.2 2.4 2.4 0 0 1-2.4 1.8H9.8a2.4 2.4 0 0 1-2.4-1.8Z', tone: 'base' },
    { d: 'M12 2.4a3.8 3.8 0 0 1 3.4 2 3 3 0 0 1 1.2 5.2 2.4 2.4 0 0 1-2.4 1.8H12Z', tone: 'dark' },
    { d: 'M9 6.2c.4-1 1.2-1.6 2.2-1.8', tone: 'hi', w: 1 },
  ],
  // Marokkanische Laterne: Kuppel mit Spitze, Glaskörper mit Gitter, Fuß
  lantern: [
    { d: 'M11.4 1.6h1.2v2.6h-1.2z', tone: 'shade' },
    { d: 'M7.6 8.2C8 5.6 9.8 4 12 4s4 1.6 4.4 4.2Z', tone: 'base' },
    { d: 'M12 4c2.2 0 4 1.6 4.4 4.2H12Z', tone: 'dark' },
    { d: 'M7 8.2h10l-1.2 9.4H8.2Z', tone: 'glow' },
    { d: 'M9.8 8.4 9.4 17.4M12 8.4v9M14.2 8.4l.4 9M7.6 12.6h8.8', tone: 'dark', w: 0.9 },
    { d: 'M8.2 17.6h7.6l-1.4 2.4H9.6Z', tone: 'base' },
    { d: 'M10 20h4v1.8h-4z', tone: 'dark' },
  ],
  // Massai-Schild: Oval mit Mittelgrat und Mustern, Speer dahinter
  shield: [
    { d: 'M18.6 1.6 5.4 22.4', tone: 'shade', w: 1.2 },
    { d: 'M18.2 1.4l1.4-.6-.2 1.6-1 1Z', tone: 'light' },
    { d: 'M12 2.6c3.6 0 6 4.2 6 9.4s-2.4 9.4-6 9.4-6-4.2-6-9.4 2.4-9.4 6-9.4Z', tone: 'base' },
    { d: 'M12 2.6c3.6 0 6 4.2 6 9.4s-2.4 9.4-6 9.4Z', tone: 'dark' },
    { d: 'M11 3.4h2v17.2h-2z', tone: 'light' },
    { d: 'M7.6 8.6c1.4 1 2.6 1.2 3.4 1M16.4 8.6c-1.4 1-2.6 1.2-3.4 1M7.6 15.4c1.4-1 2.6-1.2 3.4-1M16.4 15.4c-1.4-1-2.6-1.2-3.4-1', tone: 'light', w: 1.1 },
  ],
  // Teeblatt: zwei Blätter mit Knospe an einem Zweig
  tealeaf: [
    { d: 'M12 22v-9', tone: 'shade', w: 1.4 },
    { d: 'M12 14C8.8 14 5 11.6 4 7.4c3.6-.6 7.4 1.4 8 6.6Z', tone: 'base' },
    { d: 'M12 12c.6-4.6 4-7.6 8-7.4-.4 4.4-3.8 7.6-8 7.4Z', tone: 'dark' },
    { d: 'M12 9.6c-1-2-.8-4.8.8-7 1.2 2.2 1 5-.8 7Z', tone: 'light' },
    { d: 'M5.6 8.4C8 9.6 10.2 11.4 12 14M19 5.6c-2.6 1.6-5 3.8-7 6.4', tone: 'shade', w: 0.8 },
  ],
  // Lotusblüte auf dem Wasser
  lotus: [
    { d: 'M3 18.4c2.8 1.6 15.2 1.6 18 0-2.4 2.6-15.6 2.6-18 0Z', tone: 'dark' },
    { d: 'M12 17.6C9.6 15.6 3.4 14.4 2.6 10.4c3.6-.4 7.2 2 9.4 7.2Z', tone: 'base' },
    { d: 'M12 17.6c2.4-2 8.6-3.2 9.4-7.2-3.6-.4-7.2 2-9.4 7.2Z', tone: 'base' },
    { d: 'M12 17.6c-2.6-2-4.4-5.6-3.4-9.6 2 1 3.4 4.6 3.4 9.6Z', tone: 'light' },
    { d: 'M12 17.6c2.6-2 4.4-5.6 3.4-9.6-2 1-3.4 4.6-3.4 9.6Z', tone: 'light' },
    { d: 'M12 17.6c-1.8-3-1.8-8.2 0-12.6 1.8 4.4 1.8 9.6 0 12.6Z', tone: 'hi' },
    { d: 'M12 8v8', tone: 'shade', w: 0.7 },
  ],
  // Zwiebelkuppel auf einem Bau mit Torbogen
  dome: [
    { d: 'M4 21V13h16v8Z', tone: 'base' },
    { d: 'M9.6 21v-3.4a2.4 2.4 0 0 1 4.8 0V21Z', tone: 'shade' },
    { d: 'M5.6 13c0-3.6 2.8-5.6 4.8-7 .6-.4 1-1.2 1.6-2.4.6 1.2 1 2 1.6 2.4 2 1.4 4.8 3.4 4.8 7Z', tone: 'light' },
    { d: 'M12 13c0-3.6 1-5.6 1.6-7 2 1.4 4.8 3.4 4.8 7Z', tone: 'dark' },
    { d: 'M12 3.6V1.6', tone: 'glow', w: 1.2 },
    { d: 'M3.4 13h17.2M3.4 21h17.2', tone: 'shade', w: 0.9 },
  ],
  // Pagode mit drei geschwungenen Dächern
  pagoda: [
    { d: 'M9.4 21v-4h5.2v4ZM10 15.4v-3.2h4v3.2ZM10.6 10.6V8h2.8v2.6Z', tone: 'base' },
    { d: 'M3.6 17.4c2.6-.4 4.8-1.2 6-2.4h4.8c1.2 1.2 3.4 2 6 2.4Z', tone: 'dark' },
    { d: 'M5.4 12.6c2.2-.4 3.8-1 4.8-2h3.6c1 1 2.6 1.6 4.8 2Z', tone: 'light' },
    { d: 'M7 8.2c1.8-.4 3-1.2 4-2.6h2c1 1.4 2.2 2.2 4 2.6Z', tone: 'dark' },
    { d: 'M12 5.6V2', tone: 'glow', w: 1.2 },
    { d: 'M3.4 21h17.2', tone: 'shade', w: 0.9 },
  ],
  // Lama im Profil mit langem Hals
  llama: [
    { d: 'M6 21v-6.4c0-2 1.4-3.2 3.4-3.2h4.4V6.6c0-1.6.6-2.8 1.8-3.4l.4-1.4.8 1.4c1 .2 2 .8 2.4 1.8l-2.2.8V12c.8.6 1.2 1.6 1.2 2.6V21h-1.8v-4.6h-6V21h-1.8v-4.6H8V21Z', tone: 'base' },
    { d: 'M9.4 11.4h4.4v2.8c-1.6.6-3.6.6-5.6 0 .2-1.6.6-2.8 1.2-2.8Z', tone: 'light' },
    { d: 'M14 11.6c-2.2 1-5.6 1-7.6 0', tone: 'shade', w: 0.8 },
    { d: 'M17 4.6h.01', tone: 'shade', w: 1.4 },
    { d: 'M10 16.4h4.4', tone: 'dark', w: 1.6 },
  ],
  // Säulenkaktus mit zwei Armen
  cactus: [
    { d: 'M10 21V5.4a2 2 0 0 1 4 0V21Z', tone: 'base' },
    { d: 'M10 13.6H7.6A2.2 2.2 0 0 1 5.4 11.4V8.6a1.2 1.2 0 0 1 2.4 0v2.6H10ZM14 11.2h2.2V7a1.2 1.2 0 0 1 2.4 0v4.4a2.2 2.2 0 0 1-2.2 2.2H14Z', tone: 'light' },
    { d: 'M12 4.4V21', tone: 'dark', w: 0.8 },
    { d: 'M12 3.4c.8-.8 1.6-.8 2 0', tone: 'glow', w: 1.1 },
    { d: 'M3.4 21h17.2', tone: 'shade', w: 0.9 },
  ],
  // Agave: spitze Blätter aus einer Rosette
  agave: [
    { d: 'M12 20 10.6 4.6 12.8 20ZM12 20 4 8.4 13 19.6ZM12 20 20 8.4 11 19.6Z', tone: 'base' },
    { d: 'M12 20 2.6 13.6 12.4 20.6ZM12 20 21.4 13.6 11.6 20.6Z', tone: 'dark' },
    { d: 'M12 20 7 6 12.8 19.8ZM12 20 17 6 11.2 19.8Z', tone: 'light' },
    { d: 'M3.4 21h17.2', tone: 'shade', w: 0.9 },
  ],
  // Känguru im Sprung
  kangaroo: [
    { d: 'M5.4 20.6c1.6-.4 3.6-1.6 5-3.4 1.2.6 2.8.6 4-.2l2.4 3.4h2l-2.4-4.4c1.2-1.6 1.4-4 .4-6l1.6-2.4c1.2.2 2.2-.2 2.8-1L19 4.4 18 2.2l-.6 2c-1.4-.4-2.6.2-3.4 1.4l-1 1.8c-2.6-.4-5.2 1-6.2 3.6-.8 2-.4 4.2.8 5.6-1.4 1.6-2.6 2.8-3.6 3.4Z', tone: 'base' },
    { d: 'M8 11.2c1-1.8 2.8-2.8 4.8-2.6-.6 2-.4 4.4.8 6.4-1.6.6-3.6.2-4.8-.8-.8-.8-1.2-2-.8-3Z', tone: 'light' },
    { d: 'M14.6 10.4l-2 2.6', tone: 'dark', w: 1.2 },
    { d: 'M17.8 4.8h.01', tone: 'shade', w: 1.4 },
    { d: 'M3.4 21h17.2', tone: 'shade', w: 0.9 },
  ],
  // Welle mit Gischtkrone über ruhigem Wasser
  wave: [
    { d: 'M2 13.6c2.4-4.6 7.4-6.4 11-3.4 1.6 1.4 1.6 3.6-.2 4.2-1.4.4-2.2-.8-1.6-1.8 1.8.2 1.4-1.8-.6-1.8-2.6 0-4.4 2.4-5 5.2 3.4.6 7.6.6 11.6-.4 2.2-.6 4-1.6 5.8-2.8V21H2Z', tone: 'base' },
    { d: 'M2 18.4c4 1 8.4 1 12.6-.2 3-.8 5.4-2.2 7.4-3.6V21H2Z', tone: 'dark' },
    { d: 'M4.4 12.2c2-2.8 5.2-4 8-2.6', tone: 'hi', w: 1.1 },
    { d: 'M3.4 21h17.2', tone: 'shade', w: 0.9 },
  ],
  // Amphore mit Henkeln und Zierband
  amphora: [
    { d: 'M9 5.6h6v1.8c2.6 1.4 4 3.9 4 6.6 0 3.4-2.4 6-4.8 7.2h-4.4C7.4 20 5 17.4 5 14c0-2.7 1.4-5.2 4-6.6Z', tone: 'base' },
    { d: 'M12 5.6h3v1.8c2.6 1.4 4 3.9 4 6.6 0 3.4-2.4 6-4.8 7.2H12Z', tone: 'dark' },
    { d: 'M8.2 3.4h7.6v2.4H8.2z', tone: 'light' },
    { d: 'M9 7.6C6.2 7.4 5.6 10.6 7.4 11.8M15 7.6c2.8-.2 3.4 3 1.6 4.2', tone: 'dark', w: 1.3 },
    { d: 'M5.6 13.4h12.8', tone: 'shade', w: 1.4 },
    { d: 'M7.6 15.6c.2 1.2.8 2.2 1.6 3', tone: 'hi', w: 1 },
  ],
  pine: [
    { d: 'M10.4 18.5h3.2v3.5h-3.2z', tone: 'dark' },
    { d: 'M12 1.8 6.6 8.6h2.7L5.6 13.6h3.2L4.6 19.2h14.8l-4.2-5.6h3.2l-3.7-5h2.7Z', tone: 'base' },
    { d: 'M12 1.8 17.4 8.6h-2.7l3.7 5h-3.2l4.2 5.6H12Z', tone: 'dark' },
    { d: 'M12 1.8 9.4 5.1', tone: 'hi', w: 1.4 },
  ],
  house: [
    { d: 'M4.5 11 12 4.6l7.5 6.4v9.2a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1Z', tone: 'base' },
    { d: 'M12 4.6l7.5 6.4v9.2a1 1 0 0 1-1 1H12Z', tone: 'dark' },
    { d: 'M2.6 11.6 12 3.4l9.4 8.2', tone: 'light', w: 2.4 },
    { d: 'M10 21.2v-4.6a2 2 0 0 1 4 0v4.6Z', tone: 'shade' },
    { d: 'M15.4 12.4h2.2v2.2h-2.2z', tone: 'glow' },
    { d: 'M6.4 12.4h2.2v2.2H6.4z', tone: 'glow' },
  ],
  drop: [
    { d: 'M12 2.4c3.6 4.7 6.6 8.4 6.6 12A6.6 6.6 0 0 1 5.4 14.4c0-3.6 3-7.3 6.6-12Z', tone: 'base' },
    { d: 'M12 2.4c3.6 4.7 6.6 8.4 6.6 12A6.6 6.6 0 0 1 12 21Z', tone: 'dark' },
    { d: 'M8.6 13.8a3.6 3.6 0 0 0 2.2 3.4', tone: 'hi', w: 1.6 },
  ],
  mountain: [
    { d: 'M1.6 20.6 9 7.2l3.7 6.2L15.6 9l6.8 11.6Z', tone: 'base' },
    { d: 'M9 7.2 13.8 20.6H9Z', tone: 'dark' },
    { d: 'M15.6 9l6.8 11.6h-5.2Z', tone: 'dark' },
    { d: 'M9 7.2l2.2 3.7-1.3-.6-1.4 1.2-1.3-1.1-1.1.5Z', tone: 'hi' },
  ],
};

function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t));
  return '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
}
export function toneColor(ink, tone) {
  switch (tone) {
    case 'light': return mixHex(ink, '#ffffff', 0.4);
    case 'dark': return mixHex(ink, '#0b1530', 0.22);
    case 'shade': return mixHex(ink, '#0b1530', 0.55);
    case 'hi': return '#ffffff';
    case 'glow': return '#FFD45E';
    default: return ink;
  }
}

function glyphSvg(name, ink) {
  return (GLYPHS[name] || []).map((l) => {
    const c = toneColor(ink, l.tone);
    return l.w
      ? `<path d="${l.d}" fill="none" stroke="${c}" stroke-width="${l.w}" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<path d="${l.d}" fill="${c}"/>`;
  }).join('');
}

// Glyphe als eigenständiges SVG (z. B. für die Land-Auswahl im Menü)
export const glyphMarkup = (name, ink, cls = 'ti') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${glyphSvg(name, ink)}</svg>`;

// Canvas: Glyphe zentriert bei (x, y) in Größe size (Pixel)
const pathCache = new Map();
const p2d = (d) => { if (!pathCache.has(d)) pathCache.set(d, new Path2D(d)); return pathCache.get(d); };
export function drawGlyph(ctx, name, x, y, size, ink, shadow = true) {
  const layers = GLYPHS[name];
  if (!layers) return;
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (shadow) { ctx.shadowColor = 'rgba(10,20,50,.35)'; ctx.shadowBlur = 2.5; ctx.shadowOffsetY = 1; }
  layers.forEach((l, i) => {
    if (i > 0) ctx.shadowColor = 'transparent';
    const c = toneColor(ink, l.tone);
    if (l.w) { ctx.strokeStyle = c; ctx.lineWidth = l.w; ctx.stroke(p2d(l.d)); } else { ctx.fillStyle = c; ctx.fill(p2d(l.d)); }
  });
  ctx.restore();
}

// Spiel-Symbol im Canvas (über ein Bild aus dem SVG)
const imgCache = new Map();
export function gameIconImage(name) {
  if (imgCache.has(name)) return imgCache.get(name);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><defs>${DEFS}</defs>${GAME[name]}</svg>`;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  imgCache.set(name, img);
  return img;
}

// ---------- Sprite ins Dokument ----------
let spriteEl = null;
export function mountIcons() {
  if (spriteEl) return;
  const sym = (id, body, ui) => `<symbol id="${id}" viewBox="0 0 24 24"${ui ? ' fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' : ''}>${body}</symbol>`;
  const html = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>${DEFS}</defs>`
    + Object.entries(UI).map(([k, v]) => sym('i-' + k, v, true)).join('')
    + Object.entries(GAME).map(([k, v]) => sym('g-' + k, v, false)).join('')
    + '<g id="terrainSyms"></g></svg>';
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  spriteEl = wrap.firstChild;
  document.body.prepend(spriteEl);
}

// Glyphen der Feldarten eines Landes als Symbole t-<typ>
export function mountTerrainIcons(theme) {
  mountIcons();
  const g = spriteEl.querySelector('#terrainSyms');
  g.innerHTML = Object.entries(theme.terrains)
    .map(([k, t]) => `<symbol id="t-${k}" viewBox="0 0 24 24">${glyphSvg(t.glyph, t.ink)}</symbol>`).join('')
    + `<symbol id="t-theme" viewBox="0 0 24 24">${glyphSvg(theme.glyph, theme.ink || '#ffffff')}</symbol>`;
  // Symbole in <g> werden nicht von <use> gefunden, wenn sie nicht direkt im <svg> stehen -> verschieben
  for (const s of [...g.children]) { const old = spriteEl.querySelector(':scope > #' + s.id); if (old) old.remove(); spriteEl.appendChild(s); }
}

export const ic = (name, cls = '') => `<svg class="i ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;
export const gi = (name, cls = '') => `<svg class="gi ${cls}" aria-hidden="true" focusable="false"><use href="#g-${name}"></use></svg>`;
export const ti = (type, cls = '') => `<svg class="ti ${cls}" aria-hidden="true" focusable="false"><use href="#t-${type}"></use></svg>`;
